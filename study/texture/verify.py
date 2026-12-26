"""Secondary check on the first subject of each species, fixed galleries and shuffled labels."""
import argparse
import base64
import json
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright
from scipy.spatial.distance import cdist
from skimage.util import view_as_blocks

from evaluate import HERE, base, panel, subjects


def blocks(encoded, width):
    pixels = np.frombuffer(base64.b64decode(encoded), '<u2').reshape(width, width).astype(float)/100
    return view_as_blocks(pixels, (16, 16)).reshape(-1, 256)


def run(root, webkit):
    pictures = [subjects(root)[i] for i in [0, 12]]
    assert [r[0] for r in pictures] == ['1', '2']
    groups = panel(root)[0]
    files = {n: base.SITE/n for n in ('render.mjs', 'atlas.mjs', 'matcher.mjs',
                                       'assets/rescues.jpg', 'assets/samples.jpg')}
    files.update({n: HERE/n for n in ('measure.mjs', 'detail.mjs', 'adaptive.mjs')})
    lookup = {}
    for group in [*groups.values(), pictures]:
        for _, _, path in group:
            key = f'local/{len(lookup)}.jpg'
            files[key] = path
            lookup[path] = key
    origin = 'http://127.0.0.1:8827/'

    def serve(route):
        key = route.request.url.removeprefix(origin)
        if key == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="measure.mjs"></script>')
        if key not in files:
            return route.abort()
        mime = 'image/jpeg' if key.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[key], content_type=mime)

    rng = np.random.default_rng(1527)
    exact, shuffled, total = 0, 0, 0
    with sync_playwright() as p:
        browser = p.webkit.launch(executable_path=webkit or None)
        version = browser.version
        page = browser.new_page()
        page.route('**/*', serve)
        page.goto(origin)
        page.wait_for_function('window.ready === true')
        for gallery, records in groups.items():
            ref = page.evaluate('xs=>gallery(xs)', [lookup[path] for _, _, path in records])['ref']
            clean = blocks(ref, 128)
            for _, _, path in pictures:
                ids = np.array(page.evaluate('x=>prepare(x)', lookup[path])['ids'])
                pixels = page.evaluate("async()=> (await measure('adaptive')).pixels")
                x = blocks(pixels, 768)
                dist = cdist(x, clean, metric='correlation')
                assert np.isfinite(dist).all()
                found = dist.argmin(1)
                main = base.patches(base.unpack(pixels, 768))[0] @ base.patches(base.unpack(ref, 128))[0].T
                assert np.array_equal(found, main.argmax(1))
                exact += int((ids == found).sum())
                shuffled += int((rng.permutation(ids) == found).sum())
                total += len(ids)
            print(gallery, 'verified', flush=True)
        browser.close()
    return dict(webkit=version, subjects=2, galleries=4, tiles=total, correct=exact, shuffled_correct=shuffled,
                recovery=exact/total, shuffled_recovery=shuffled/total)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', required=True, type=Path)
    parser.add_argument('--webkit', help='Optional local Playwright WebKit executable')
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(run(args.root, args.webkit), indent=2)+'\n')
