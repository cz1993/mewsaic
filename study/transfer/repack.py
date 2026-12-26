"""Post-hoc control. Send the fictional gallery through the historical tile packing path."""
import argparse
import json
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

from evaluate import HERE, METHODS, base, measure
from panel import panel

REPACK = """async () => {
    const {load, square, tile} = await import('./render.mjs')
    const photos = await load('./assets/rescues.jpg')
    const urls = Array.from({length:64}, (_, i) => {
        const c = square(144)
        tile(c.getContext('2d'), photos, i, 0, 0, 144)
        return c.toDataURL('image/png')
    })
    return await gallery(urls)
}"""


def run(root):
    _, subjects = panel(root)
    files = {n: base.SITE/n for n in ('render.mjs', 'atlas.mjs', 'matcher.mjs', 'luma.mjs',
                                       'assets/rescues.jpg', 'assets/samples.jpg')}
    files.update({n: HERE/n for n in ('measure.mjs', 'studio.mjs', 'four.mjs')})
    files.update({f'{i}.jpg': item[2] for i, item in enumerate(subjects)})
    origin = 'http://127.0.0.1:8827/'

    def serve(route):
        name = route.request.url.removeprefix(origin)
        if name == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="measure.mjs"></script>')
        if name not in files:
            return route.abort()
        mime = 'image/jpeg' if name.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[name], content_type=mime)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        page = browser.new_page(service_workers='block')
        page.route('**/*', serve)
        page.goto(origin)
        page.wait_for_function('window.ready === true')
        results = dict(chrome=browser.version, subjects=len(subjects))
        for condition, prepare in [('native', 'async()=>await gallery([])'), ('repacked', REPACK)]:
            data = page.evaluate(prepare)
            ref = base.patches(base.unpack(data['ref'], 128))
            colors = np.array(data['colors'])
            scores = []
            for i in range(len(subjects)):
                info = page.evaluate('url=>prepare(url, false)', f'{i}.jpg')
                row = measure(page, info, ref, colors, METHODS)
                scores.append([row[k][0][0] for k in METHODS])
            results[condition] = dict(zip(METHODS, np.mean(scores, axis=0).tolist()))
            print(condition, results[condition], flush=True)
        browser.close()
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.write_text(json.dumps(run(args.root), indent=2, allow_nan=False) + '\n')
