"""Compare flat and soft margins in decoded studio JPEGs. Use authorized local photos."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright
from skimage.metrics import structural_similarity
from panel import panel

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]/'site'
METHODS = ('uniform', 'soft')


def unpack(data):
    return np.frombuffer(base64.b64decode(data), dtype='<u2').reshape(192, 192)/100


def seam(img, box):
    x, y, w, h = [box[k] for k in 'xywh']
    if h == 1152:
        img, y, h = img.T, x, w
    if y < 12 or 1152-y-h < 12:
        return None
    a, b = (y+3)//6, (y+h+3)//6
    return float(np.abs(img[[a, b]] - img[[a-1, b-1]]).mean())


def measure(result, species):
    w, h = result['width'], result['height']
    box = result['uniform']['box']
    assert box == result['soft']['box']
    x, y, u, v = [box[k] for k in 'xywh']
    assert max(u, v) == 1152 and abs(min(u, v)-1152*min(w, h)/max(w, h)) <= .5000001
    assert x == (1152-u)//2 and y == (1152-v)//2
    region = np.s_[(y+5)//6:(y+v)//6, (x+5)//6:(x+u)//6]
    record = {'species': species, 'retained': min(w, h)/max(w, h)}
    inside = None
    for key in METHODS:
        z = result[key]
        src, dst = unpack(z['source']), unpack(z['decoded'])
        if inside is not None:
            np.testing.assert_array_equal(inside, src[region])
        inside = src[region]
        record[key] = dict(step=seam(dst, box), pre=seam(src, box), ms=z['ms'], bytes=z['bytes'],
                           ssim=float(structural_similarity(inside, dst[region], data_range=255)))
    return record


def summarize(stats):
    valid = [r for r in stats if r['uniform']['step'] is not None]
    counts = [sum(r['species'] == s for r in valid) for s in ('1', '2')]
    assert min(counts) > 0
    rng = np.random.default_rng(926)
    ix = np.hstack([rng.choice([i for i, r in enumerate(valid) if r['species'] == s], (5000, n))
                    for s, n in zip(('1', '2'), counts)])
    output = dict(n=len(stats), n_seams=len(valid), dogs_cats=counts,
                  mean_retained=float(np.mean([r['retained'] for r in stats])),
                  square=sum(r['retained'] == 1 for r in stats))

    def col(k, field, table):
        return np.array([r[k][field] for r in table])

    for method in METHODS:
        output[method] = {m: float(col(method, m, valid).mean()) for m in ['step', 'pre']}
        output[method].update({m: float(col(method, m, stats).mean()) for m in ['ssim', 'bytes']})
        output[method]['p95_ms'] = float(np.percentile(col(method, 'ms', stats), 95))
    diff = col('uniform', 'step', valid)-col('soft', 'step', valid)
    fraction = float(diff.mean()/output['uniform']['step'])
    low, high = np.percentile(diff[ix].mean(1), [2.5, 97.5]).tolist()
    output['improvement'] = dict(mean=float(diff.mean()), relative=fraction, ci95=[low, high],
                                 wins=int(sum(diff > 0)), ties=int(sum(diff == 0)))
    output['gate'] = bool(fraction > .15 and low > 0 and output['soft']['ssim'] >= output['uniform']['ssim']-.02
                          and output['soft']['p95_ms'] < 25)
    return output


def run(args):
    files = {k: SITE/k for k in ['render.mjs', 'atlas.mjs', 'matcher.mjs', 'framing.mjs', 'assets/rescues.jpg']}
    files.update({k: HERE/k for k in ['instrument.mjs', 'uniform.mjs']})
    origin = 'http://127.0.0.1:8834/'

    def serve(route):
        if route.request.url.startswith('blob:'+origin):
            return route.continue_()
        name = route.request.url.removeprefix(origin)
        if name == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="instrument.mjs"></script>')
        if name not in files:
            return route.abort()
        mime = 'image/jpeg' if name.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[name], content_type=mime)

    with sync_playwright() as p:
        if args.engine == 'chrome':
            browser = p.chromium.launch(channel='chrome')
        else:
            browser = p.webkit.launch(executable_path=args.webkit_path)
        page = browser.new_page()
        page.route('**/*', serve)
        page.goto(origin)
        page.wait_for_function('window.ready===true')
        stats, seen = [], set()
        for i, (species, path) in enumerate(panel(args.root)):
            photo = path.read_bytes()
            digest = hashlib.sha256(photo).digest()
            assert digest not in seen
            seen.add(digest)
            result = page.evaluate('([data,flip])=>run(data,flip)',
                                   [base64.b64encode(photo).decode(), bool(i % 2)])
            stats.append(measure(result, species))
        version = browser.version
        browser.close()
    return dict(engine=args.engine, version=version, **summarize(stats))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, required=True)
    parser.add_argument('--engine', choices=['chrome', 'webkit'], default='chrome')
    parser.add_argument('--webkit-path')
    print(json.dumps(run(parser.parse_args()), indent=2, allow_nan=False))
