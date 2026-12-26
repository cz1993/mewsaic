"""Hold the target, positions, gallery and JPEG codec fixed while comparing blends."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

import numpy as np
from playwright.sync_api import sync_playwright

from subjects import subjects

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/'transfer'))
from panel import NAMES, panel
from importlib.util import module_from_spec, spec_from_file_location
spec = spec_from_file_location('ablation', HERE.parent/'ablation'/'evaluate.py')
base = module_from_spec(spec)
spec.loader.exec_module(base)

METHODS = ('shipped', 'stronger', 'detail', 'adaptive')
COLS = ('ssim', 'correlation', 'contrast', 'nearest', 'endpoint')


def score(page, info, ref, order):
    ids = np.asarray(info['ids'])
    assert ids.dtype.kind in 'iu' and ids.shape == (2304,)
    assert np.array_equal(np.bincount(ids), np.full(64, 36))
    target = base.unpack(info['target'], 192)
    row = {}
    for name in order:
        jpg = page.evaluate('name=>measure(name)', name)
        metrics = base.score(jpg, ref, ids, target)
        metrics['endpoint'] = jpg['endpoint']
        patches, _ = base.patches(base.unpack(jpg['pixels'], 768))
        best = (patches @ ref[0].T).argmax(1)
        hits = np.bincount(ids[best == ids], minlength=64)
        assert metrics['nearest'] == hits.sum()/2304
        row[name] = dict(metrics=[metrics[k] for k in COLS], hits=hits, size=jpg['size'],
                         ms=jpg['drawMs'], digest=jpg['hash'])
    return row


def report(rows):
    rng = np.random.default_rng(1526)
    ix = np.hstack([rng.integers(start, start+12, (5000, 12)) for start in (0, 12)])
    matrices = {}
    profiles = {}
    for g in ['synthetic', *NAMES]:
        matrices[g] = {m: np.array([r[m]['metrics'] for r in rows[g]]) for m in METHODS}
        profiles[g] = {m: np.sum([r[m]['hits'] for r in rows[g]], axis=0)/(24*36) for m in METHODS}
    matrices['historical'] = {m: np.mean([matrices[g][m] for g in NAMES], axis=0) for m in METHODS}

    def compare(x, y):
        gap = x-y
        ci = np.percentile(gap[ix].mean(1), [2.5, 97.5], axis=0)
        return {k: dict(mean=float(v.mean()), ci95=ci[:, j].tolist(),
                        wins=int((v > 0).sum()), losses=int((v < 0).sum()))
                for j, (k, v) in enumerate(zip(COLS, gap.T))}

    result = {}
    for g, mat in matrices.items():
        result[g] = {}
        for m, x in mat.items():
            assert x.shape == (24, len(COLS))
            res = dict(zip(COLS, x.mean(0).tolist()))
            res.update(dogs=float(x[:12, 0].mean()), cats=float(x[12:, 0].mean()))
            if m != 'shipped':
                res['vs_shipped'] = compare(x, mat['shipped'])
            if m in ('detail', 'adaptive'):
                res['vs_stronger'] = compare(x, mat['stronger'])
            if g in profiles:
                rates, current = profiles[g][m], profiles[g]['shipped']
                assert abs(rates.mean() - res['nearest']) < 1e-12
                res.update(worst=float(rates.min()), floor_delta=float(rates.min()-current.min()),
                           worst_delta=float((rates-current).min()), below_90=int((rates < .9).sum()))
            result[g][m] = res

    eligible, flags, elapsed, sizes = {}, {}, {}, {}
    for m in METHODS:
        real = [r for g in NAMES for r in rows[g]]
        ratios = [r[m]['size']/r['shipped']['size'] for r in real]
        elapsed[m] = dict(zip(('median', 'p95'), np.percentile([r[m]['ms'] for r in real], [50, 95]).tolist()))
        sizes[m] = dict(median_bytes=float(np.median([r[m]['size'] for r in real])),
                        median_ratio=float(np.median(ratios)))
        flags[m] = dict(draw_ms=elapsed[m]['p95'] > 1500, size=sizes[m]['median_ratio'] > 1.5)
        if m == 'shipped':
            continue
        gap = result['historical'][m]['vs_shipped']['ssim']
        eligible[m] = dict(primary=gap['mean'] >= .02 and gap['ci95'][0] > 0)
        for g in NAMES:
            v = result[g][m]
            d = v['vs_shipped']
            failures = [key for key, passed in [
                ('ssim', d['ssim']['mean'] > 0), ('correlation', d['correlation']['mean'] >= -.01),
                ('contrast', d['contrast']['mean'] >= -.03), ('nearest', d['nearest']['mean'] >= -.01),
                ('floor', v['floor_delta'] >= -.03), ('individual', v['worst_delta'] >= -.05)]
                if not passed]
            eligible[m][g] = failures
        eligible[m]['passes'] = eligible[m]['primary'] and not any(eligible[m][g] for g in NAMES)
    return dict(scores=result, size=sizes, time_ms=elapsed, flags=flags, eligibility=eligible)


def run(root, reverse):
    groups = panel(root)[0] if root else {}
    targets = subjects(root) if root else []
    if root:
        assert [s for s, _, _ in targets] == ['1']*12 + ['2']*12
        assert len({k for _, k, _ in targets} - {k for v in groups.values() for _, k, _ in v}) == 24
    files = {n: base.SITE/n for n in ('render.mjs', 'atlas.mjs', 'matcher.mjs',
                                       'assets/rescues.jpg', 'assets/samples.jpg')}
    files.update({n: HERE/n for n in ('measure.mjs', 'detail.mjs', 'adaptive.mjs')})
    paths, seen = {}, set()
    for records in [*groups.values(), targets]:
        for _, _, path in records:
            digest = sha256(path.read_bytes()).digest()
            assert digest not in seen
            seen.add(digest)
            name = f'local/{len(paths)}.jpg'
            files[name] = path
            paths[path] = name
    origin = 'http://127.0.0.1:8827/'
    blocked = []

    def serve(route):
        key = route.request.url.removeprefix(origin)
        if key == '':
            return route.fulfill(content_type='text/html', body='<script type=module src="measure.mjs"></script>')
        if key not in files:
            blocked.append(key)
            return route.abort()
        mime = 'image/jpeg' if key.endswith('.jpg') else 'text/javascript'
        return route.fulfill(path=files[key], content_type=mime)

    controls, rows = [], {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        page = browser.new_page(service_workers='block')
        page.route('**/*', serve)
        page.on('pageerror', lambda e: print('Page error', str(e)[:120]))
        page.goto(origin)
        page.wait_for_function('window.ready === true')
        version = browser.version
        order = METHODS[::-1] if reverse else METHODS
        for g, items in {'synthetic': [], **groups}.items():
            reference = page.evaluate('v=>gallery(v)', [paths[p] for _, _, p in items])
            ref = base.patches(base.unpack(reference['ref'], 128))
            assert np.all(ref[1] > 0)
            if g == 'synthetic':
                for i in range(4):
                    info = page.evaluate('v=>prepare(v)', i)
                    r = score(page, info, ref, order)
                    controls.append({m: r[m]['digest'] for m in METHODS})
                expected = json.loads((HERE.parent/'ablation'/'results.json').read_text())
                if version == expected['chrome']:
                    assert [r['shipped'] for r in controls] == expected['synthetic_matched_sha256']
                print('Four synthetic JPEG controls scored.', flush=True)
            rows[g] = []
            for _, _, path in targets:
                info = page.evaluate('v=>prepare(v)', paths[path])
                rows[g].append(score(page, info, ref, order))
                if len(rows[g]) % 8 == 0:
                    print(g, len(rows[g]), 'subjects', flush=True)
        assert not blocked
        browser.close()
    return dict(chrome=version, synthetic_sha256=controls, subjects=len(targets),
                **(report(rows) if targets else {}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, help='Authorized petfinder-adoption-prediction directory')
    parser.add_argument('--reverse', action='store_true')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    result = json.dumps(run(args.root, args.reverse), indent=2, allow_nan=False) + '\n'
    if args.output:
        args.output.write_text(result)
    else:
        print(result)
