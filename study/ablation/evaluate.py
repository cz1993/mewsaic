"""Ablation-v1. Read authorized local files, export in Chrome, return aggregate metrics."""
import argparse
import base64
import json
from hashlib import sha256
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright
from skimage.metrics import structural_similarity

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]/'site'
NAMES = ['matched', 'brightness', 'reversed', 'shuffled']


def unpack(encoded, n):
    a = np.frombuffer(base64.b64decode(encoded), dtype='<u2').reshape(n, n)/100
    assert a.min() >= 0 and a.max() <= 255
    return a


def patches(x):
    k = len(x)//16
    m = x.reshape(k, 16, k, 16).transpose(0, 2, 1, 3).reshape(-1, 256)
    z = m - m.mean(1, keepdims=True)
    return z / np.maximum(np.linalg.norm(z, axis=1, keepdims=True), 1e-10), m.std(1)


def score(z, ref, ids, target):
    x = unpack(z['pixels'], 768)
    m, s = patches(x)
    bank, amplitude = ref
    table = m @ bank.T
    actual = table[np.arange(len(ids)), ids]
    reduced = x.reshape(192, 4, 192, 4).mean((1, 3))
    delta = (reduced-target).reshape(48, 4, 48, 4).mean((1, 3))
    g = ids.reshape(48, 48)
    sides = np.sum(g[1:] == g[:-1]) + np.sum(g[:, 1:] == g[:, :-1])
    diagonal = np.sum(g[1:, 1:] == g[:-1, :-1]) + np.sum(g[1:, :-1] == g[:-1, 1:])
    return dict(ssim=structural_similarity(target, reduced, data_range=255),
                rmse=np.sqrt(np.mean(delta**2)), correlation=actual.mean(),
                contrast=(s/amplitude[ids]).mean(), nearest=(table.argmax(1) == ids).mean(),
                sides=sides/(2*47*48), diagonal=diagonal/(2*47*47))


def check_layouts(data):
    ids = {name: np.array(data['layouts'][name]) for name in NAMES}
    for a in ids.values():
        assert a.shape == (2304,) and np.array_equal(np.bincount(a), np.full(64, 36))
    assert np.array_equal(ids['matched'][::-1], ids['reversed'])

    def ranks(rows):
        return np.argsort(np.array(rows) @ [299, 587, 114], kind='stable')

    expected = np.repeat(ranks(data['palette']), 36)
    assert np.array_equal(ids['brightness'][ranks(data['rgb'])], expected)
    return ids


def summarize(rows):
    cols = list(rows[0]['matched'])
    values = {name: np.array([[r[name][k] for k in cols] for r in rows]) for name in NAMES}
    species = np.array([r['species'] for r in rows])
    rng = np.random.default_rng(726)
    ix = np.hstack([rng.choice(np.flatnonzero(species == v), (5000, 48)) for v in ['1', '2']])
    stats = {}
    for key, arr in values.items():
        stats[key] = {k: dict(zip(cols, a.mean(0).tolist())) for k, a in
                      [('all', arr), ('dogs', arr[species == '1']), ('cats', arr[species == '2'])]}
    gaps = {}
    for key in NAMES[1:]:
        delta = values['matched'] - values[key]
        ci = np.percentile(delta[ix].mean(1), [2.5, 97.5], axis=0)
        gaps[key] = {k: dict(mean=float(delta[:, i].mean()), ci95=ci[:, i].tolist(),
                             positive=int(sum(delta[:, i] > 0)), negative=int(sum(delta[:, i] < 0)))
                     for i, k in enumerate(cols)}
    return {'means': stats, 'matched_minus': gaps}


def run(root):
    from panel import panel
    inputs = panel(root) if root else []
    files = {n: SITE/n for n in ('render.mjs', 'atlas.mjs', 'matcher.mjs', 'brightness.mjs',
                                 'assets/rescues.jpg', 'assets/samples.jpg')}
    files.update({n: HERE/n for n in ('instrument.mjs', 'matched.mjs')})
    origin = 'http://127.0.0.1:8826/'

    def serve(route):
        path = route.request.url.removeprefix(origin)
        if path == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="instrument.mjs"></script>')
        if path not in files:
            return route.abort()
        mime = 'image/jpeg' if path.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[path], content_type=mime)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel='chrome')
        page = browser.new_page()
        page.route('**/*', serve)
        page.goto(origin)
        page.wait_for_function('window.ready===true')
        ref = patches(unpack(page.evaluate('window.ref'), 128))
        assert np.all(ref[1] > 0)
        rows, hashes, seen = [], [], set()
        for i in range(-4, len(inputs)):
            if i < 0:
                raw, species = i+4, 'synthetic'
            else:
                species, _, path = inputs[i]
                photo = (root/path).read_bytes()
                h = sha256(photo).digest()
                assert h not in seen
                seen.add(h)
                raw = base64.b64encode(photo).decode()
            data = page.evaluate('x=>prepare(x)', raw)
            target = unpack(data['target'], 192)
            layouts = check_layouts(data)
            row = dict(species=species)
            for name, ids in layouts.items():
                export = page.evaluate('x=>measure(x)', name)
                if i < 0 and name == 'matched':
                    assert export['hash'] == page.evaluate("async()=> (await measure('shipped')).hash")
                    hashes.append(export['hash'])
                row[name] = score(export, ref, ids, target)
            for k in ('sides', 'diagonal'):
                assert row['matched'][k] == row['reversed'][k]
            if i == -1:
                print('Four synthetic exports match the studio byte for byte.', flush=True)
            if i >= 0:
                rows.append(row)
                if len(rows) % 8 == 0:
                    print(len(rows), 'portraits', flush=True)
        version = browser.version
        browser.close()
    return dict(chrome=version, synthetic_matched_sha256=hashes, n=len(rows),
                **(summarize(rows) if rows else {}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, help='Authorized petfinder-adoption-prediction directory')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    results = json.dumps(run(args.root), indent=2, allow_nan=False) + '\n'
    if args.output:
        args.output.write_text(results)
    else:
        print(results)
