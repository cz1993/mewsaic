"""Paired test of two balanced 48 by 48 layouts on local JPEGs."""
import argparse
import base64
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

from panel import panel

HERE = Path(__file__).resolve().parent
OLD = HERE.parent/'ablation'
spec = spec_from_file_location('ablation', OLD/'evaluate.py')
base = module_from_spec(spec)
spec.loader.exec_module(base)
NAMES = ('matched', 'rgb', 'luma')


def validate(ids):
    a = np.asarray(ids)
    assert a.shape == (2304,) and a.dtype.kind in 'iu' and 0 <= a.min() and a.max() < 64
    assert np.array_equal(np.bincount(a), np.full(64, 36))
    return a


def check_windows(ids, metrics):
    grid = ids.reshape(48, 48)
    patches = np.lib.stride_tricks.sliding_window_view(grid, (2, 2)).reshape(-1, 4)
    assert len(patches) == 2209
    bad = (np.diff(np.sort(patches, axis=1), axis=1) == 0).any(1)
    assert bad.any() == bool(metrics['sides'] or metrics['diagonal'])
    return float(bad.mean())


def summarize(rows):
    rng = np.random.default_rng(1326)
    species = np.array([r['species'] for r in rows])
    assert list(species) == ['1']*48 + ['2']*48
    indices = np.hstack([rng.choice(np.flatnonzero(species == s), (5000, 48)) for s in ('1', '2')])
    cols = list(rows[0]['matched'])
    table = {n: np.array([[r[n][k] for k in cols] for r in rows]) for n in NAMES}
    means = {n: {k: dict(zip(cols, x.mean(0).tolist()))
                 for k, x in [('all', a), ('dogs', a[:48]), ('cats', a[48:])]}
             for n, a in table.items()}
    gaps = {}
    for first, second in [('rgb', 'matched'), ('luma', 'matched'), ('luma', 'rgb')]:
        delta = table[first] - table[second]
        ci = np.percentile(delta[indices].mean(1), [2.5, 97.5], axis=0)
        gaps[first+'_minus_'+second] = {
            k: dict(mean=float(d.mean()), ci95=ci[:, j].tolist(),
                    positive=int((d > 0).sum()), negative=int((d < 0).sum()),
                    min=float(d.min()), max=float(d.max()))
            for j, (k, d) in enumerate(zip(cols, delta.T))}
    return dict(means=means, paired=gaps)


def run(root=None, reverse=False):
    items = panel(root) if root else []
    files = {n: base.SITE/n for n in ('render.mjs', 'atlas.mjs', 'matcher.mjs', 'brightness.mjs', 'luma.mjs',
                                       'assets/rescues.jpg', 'assets/samples.jpg')}
    files.update({n: OLD/n for n in ('instrument.mjs', 'matched.mjs')})
    files.update({n: HERE/n for n in ('compare.mjs', 'rgb.mjs')})
    origin = 'http://127.0.0.1:8826/'

    def serve(route):
        name = route.request.url.removeprefix(origin)
        if name == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="compare.mjs"></script>')
        if name not in files:
            return route.abort()
        mime = 'image/jpeg' if name.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[name], content_type=mime)

    seen, rows, hashes = set(), [], []
    times = {n: [] for n in NAMES[1:]}
    order = NAMES[::-1] if reverse else NAMES
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        version = browser.version
        page = browser.new_page(service_workers='block')
        page.on('pageerror', lambda e: print('Page error', str(e)[:120]))
        page.route('**/*', serve)
        page.goto(origin)
        page.wait_for_function("typeof window.compare === 'function'")
        ref = base.patches(base.unpack(page.evaluate('window.ref'), 128))
        assert np.all(ref[1] > 0)
        for i in range(-4, len(items)):
            if i < 0:
                raw, species = i+4, 'synthetic'
            else:
                species, _, path = items[i]
                photo = path.read_bytes()
                h = sha256(photo).digest()
                assert h not in seen
                seen.add(h)
                raw = base64.b64encode(photo).decode()
            data = page.evaluate('([im, rev])=>compare(im, rev)', [raw, reverse])
            target = base.unpack(data['target'], 192)
            row = dict(species=species)
            cells, palette = np.array(data['cells']), np.array(data['palette'])
            for name in order:
                ids = validate(data['layouts'][name])
                jpg = page.evaluate('name=>measure(name)', name)
                if i < 0 and name == 'matched':
                    assert jpg['hash'] == page.evaluate("async()=> (await measure('shipped')).hash")
                    hashes.append(jpg['hash'])
                row[name] = base.score(jpg, ref, ids, target)
                row[name]['rgb_rmse'] = np.sqrt(np.mean((cells-palette[ids])**2))
                row[name]['windows_with_repeats'] = check_windows(ids, row[name])
                if name != 'matched':
                    assert row[name]['windows_with_repeats'] == 0
                    if i >= 0:
                        times[name].append(data['elapsed'][name])
            if i == -1:
                print('Four synthetic JPEGs matched the studio byte for byte.', flush=True)
            if i >= 0:
                rows.append(row)
                if len(rows) % 8 == 0:
                    print(len(rows), 'portraits', flush=True)
        browser.close()
    out = dict(chrome=version, synthetic_matched_sha256=hashes, n=len(rows))
    if rows:
        out.update(summarize(rows))
        out['runtime_ms'] = {n: dict(zip(('median', 'p95'), np.percentile(v, [50, 95]).tolist()))
                             for n, v in times.items()}
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, help='Authorized petfinder-adoption-prediction directory')
    parser.add_argument('--reverse', action='store_true', help='Reverse refinement and rendering order')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    result = json.dumps(run(args.root, args.reverse), indent=2, allow_nan=False) + '\n'
    if args.output:
        args.output.write_text(result)
    else:
        print(result)
