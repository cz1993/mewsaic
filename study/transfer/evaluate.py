"""Cross real gallery and subject panels offline. Only aggregates leave the process."""
import argparse
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

from panel import NAMES, panel

HERE = Path(__file__).resolve().parent
OLD = HERE.parent/'ablation'
spec = spec_from_file_location('ablation', OLD/'evaluate.py')
base = module_from_spec(spec)
spec.loader.exec_module(base)
METHODS = ('studio', 'four')
METRICS = ('ssim', 'rgb_rmse', 'nearest', 'sides', 'diagonal', 'bad_windows')


def audit(ids):
    assert ids.shape == (2304,) and ids.dtype.kind in 'iu' and 0 <= ids.min() <= ids.max() < 64
    assert np.all(np.bincount(ids, minlength=64) == 36)
    g = ids.reshape(48, 48)
    cells = np.lib.stride_tricks.sliding_window_view(g, (2, 2)).reshape(2209, 4)
    repeated = (np.diff(np.sort(cells, axis=1), axis=1) == 0).any(1)
    return dict(sides=int((g[:, 1:] == g[:, :-1]).sum() + (g[1:] == g[:-1]).sum()),
                diagonal=int((cells[:, 0] == cells[:, 3]).sum() + (cells[:, 1] == cells[:, 2]).sum()),
                badWindows=int(repeated.sum()))


def measure(page, info, bank, colors, order):
    row = {}
    target = base.unpack(info['target'], 192)
    for method in order:
        ids = np.asarray(info['layouts'][method])
        counts = audit(ids)
        assert info['audits'][method] == [counts, counts]
        if method == 'four':
            assert sum(counts.values()) == 0
        export = page.evaluate('name=>measure(name)', method)
        m = base.score(export, bank, ids, target)
        assert m['sides'] == counts['sides']/4512 and m['diagonal'] == counts['diagonal']/4418
        m['rgb_rmse'] = np.sqrt(np.mean((np.array(info['rgb']) - colors[ids])**2))
        m['bad_windows'] = counts['badWindows']/2209
        # Keep only totals across uses for each profile. No raw hits are published.
        patches, _ = base.patches(base.unpack(export['pixels'], 768))
        best = (patches @ bank[0].T).argmax(1)
        hits = np.bincount(ids[best == ids], minlength=64)
        assert hits.sum()/2304 == m['nearest']
        row[method] = (np.array([m[k] for k in METRICS]), hits, export['hash'])
    return row


def summarize(rows):
    rng = np.random.default_rng(1426)
    ix = np.hstack([rng.integers(start, start+12, (5000, 12)) for start in (0, 12)])
    values = {}
    profiles = {}

    def report(data):
        out = {}
        for name, v in data.items():
            assert v.shape == (24, len(METRICS))
            out[name] = dict(zip(METRICS, v.mean(0).tolist()))
            out[name].update(dog_ssim=float(v[:12, 0].mean()), cat_ssim=float(v[12:, 0].mean()))
        delta = data['four'] - data['studio']
        ci = np.percentile(delta[ix].mean(1), [2.5, 97.5], axis=0)
        out['four_minus_studio'] = {
            k: dict(mean=float(x.mean()), ci95=ci[:, j].tolist(),
                    subjects_positive=int((x > 0).sum()), subjects_negative=int((x < 0).sum()))
            for j, (k, x) in enumerate(zip(METRICS, delta.T))}
        return out

    for gallery in ['synthetic', *NAMES]:
        v = rows[gallery]
        values[gallery] = {m: np.array([r[m][0] for r in v]) for m in METHODS}
        profiles[gallery] = {}
        for m in METHODS:
            rates = np.sum([r[m][1] for r in v], axis=0)/(36*24)
            assert abs(rates.mean() - values[gallery][m][:, 2].mean()) < 1e-12
            profiles[gallery][m] = dict(worst=float(rates.min()), median=float(np.median(rates)),
                                         below_90=int((rates < .9).sum()), fraction_below_90=float((rates < .9).mean()))
    average = {m: np.mean([values[g][m] for g in NAMES], axis=0) for m in METHODS}
    stats = {n: report(v) for n, v in values.items()}
    primary = report(average)
    passed = {}
    for n in NAMES:
        gap = stats[n]['four_minus_studio']
        passed[n] = dict(ssim_positive=gap['ssim']['mean'] > 0,
                         color_ok=gap['rgb_rmse']['mean'] <= 1,
                         recovery_ok=gap['nearest']['mean'] >= -.01)
    lower = primary['four_minus_studio']['ssim']['ci95'][0]
    return dict(real_average=primary, galleries=stats, profile_recovery=profiles,
                thresholds=passed, replicated=lower > 0 and all(all(x.values()) for x in passed.values()))


def run(root, reverse):
    inputs, subjects = panel(root) if root else ({}, [])
    files = {n: base.SITE/n for n in ('render.mjs', 'atlas.mjs', 'matcher.mjs', 'luma.mjs',
                                       'assets/rescues.jpg', 'assets/samples.jpg')}
    files.update({n: HERE/n for n in ('measure.mjs', 'studio.mjs', 'four.mjs')})
    paths, seen = {}, set()
    for records in [*inputs.values(), subjects]:
        for _, _, path in records:
            digest = sha256(path.read_bytes()).digest()
            assert digest not in seen
            seen.add(digest)
            name = f'local/{len(paths)}.jpg'
            files[name] = path
            paths[path] = name
    if root:
        assert len(seen) == 280
        assert [s for s, _, _ in subjects] == ['1']*12 + ['2']*12
    origin = 'http://127.0.0.1:8827/'
    blocked = []

    def serve(route):
        name = route.request.url.removeprefix(origin)
        if name == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="measure.mjs"></script>')
        if name not in files:
            blocked.append(name)
            return route.abort()
        mime = 'image/jpeg' if name.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[name], content_type=mime)

    stats, rows = {}, {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        page = browser.new_page(service_workers='block')
        page.route('**/*', serve)
        page.on('pageerror', lambda e: print('Page error', str(e)[:120]))
        page.goto(origin)
        page.wait_for_function('window.ready === true')
        hashes = []
        order = METHODS[::-1] if reverse else METHODS
        for name, records in {'synthetic': [], **inputs}.items():
            data = page.evaluate('imgs=>gallery(imgs)', [paths[p] for _, _, p in records])
            ref = base.patches(base.unpack(data['ref'], 128))
            assert np.all(ref[1] > 0)
            colors = np.array(data['colors'])
            assert colors.shape == (64, 3)
            tone = colors @ [0.299, 0.587, 0.114]
            stats[name] = dict(mean_luma=float(tone.mean()), sd_luma=float(tone.std()),
                               median_template_sd=float(np.median(ref[1])))
            if name == 'synthetic':
                for i in range(4):
                    info = page.evaluate('a=>prepare(...a)', [i, reverse])
                    hashes.append(measure(page, info, ref, colors, order)['studio'][2])
                expected = json.loads((OLD/'results.json').read_text())
                if browser.version == expected['chrome']:
                    assert hashes == expected['synthetic_matched_sha256']
                print('Four synthetic JPEG controls scored.', flush=True)
            rows[name] = []
            for _, _, path in subjects:
                info = page.evaluate('a=>prepare(...a)', [paths[path], reverse])
                rows[name].append(measure(page, info, ref, colors, order))
            print(name, len(subjects), 'paired subjects', flush=True)
        assert not blocked
        version = browser.version
        browser.close()
    return dict(chrome=version, synthetic_matched_sha256=hashes, subjects=len(subjects),
                gallery_summary=stats, **(summarize(rows) if subjects else {}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, help='Authorized petfinder-adoption-prediction directory')
    parser.add_argument('--reverse', action='store_true', help='Swap placement and export order')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    result = json.dumps(run(args.root, args.reverse), indent=2, allow_nan=False) + '\n'
    if args.output:
        args.output.write_text(result)
    else:
        print(result)
