"""Independent formula checks and one-month probability sums for the pilot."""
import csv
import sys
from functools import lru_cache
from math import sqrt
from statistics import NormalDist

import numpy as np
from scipy.optimize import brentq
from scipy.stats import binom

from simulate import (METHODS, MONTHS, SCENARIOS, SEEDS, TRIALS, decisions,
                      expected, normal, simultaneous)


@lru_cache(None)
def limit(n, k, upper):
    """Invert binomial tails directly, including zero and full counts."""
    if upper:
        if k == n:
            return 1.0
        tail = lambda q: binom.cdf(k, n, q)
    else:
        if k == 0:
            return 0.0
        tail = lambda q: binom.sf(k - 1, n, q)
    return brentq(lambda q: tail(q) - .05 / 3, 0, 1, xtol=1e-15)


def formulas():
    checked = 0
    # Complete small samples, plus larger boundary and mixed examples.
    for n in [2, 3, 7, 12, 500, 12000]:
        ks = range(n + 1) if n < 20 else [0, 1, 5, n // 2, n - 1, n]
        pairs = [(c, t, p) for c in ks for t in ks for p in ks if t + p <= n]
        inputs = np.array(pairs).T
        a, b = [], []
        for c, t, p in pairs:
            control = np.repeat([28.10, 0.0], [c, n - c])
            offer = np.repeat([28.10, 13.55, 0.0], [t, p, n - t - p])
            se = sqrt((control.var(ddof=1) + offer.var(ddof=1)) / n)
            a.append(1000 * (offer.mean() - control.mean() -
                             NormalDist().inv_cdf(.95) * se) - 25)
            b.append(28100 * (limit(n, t, False) - limit(n, c, True)) +
                     13550 * limit(n, p, False) - 25)
        for method, reference in [(normal, a), (simultaneous, b)]:
            got = method.lower(n, *inputs)
            assert got.shape == (len(pairs),) and got.dtype == np.float64
            assert np.all(np.isfinite(got))
            np.testing.assert_allclose(got, reference, rtol=0, atol=1e-8)
        checked += len(pairs)
    assert [expected(k) for k in SCENARIOS] == [110.5, 110.5, 42.75, -25,
                                                -25, -1.9, -58.1, 0, 0, 0, 0]
    print(f"{checked} formula checks per method and all 11 population values passed")


def one_month():
    # Enumerate up to 60 of each gift. Bound omission by three marginal tails.
    n = 500
    c, t, p = np.indices((61, 61, 61), dtype=np.int64)
    masks = decisions(n, c, t, p)
    k = np.arange(61)
    for case, rates in SCENARIOS.items():
        qc, qt, qp = np.array(rates) / 1000
        assert sum(binom.sf(60, n, q) for q in (qc, qt, qp)) < 1e-15
        pc, pp = binom.pmf(k, n, qc), binom.pmf(k, n, qp)
        pt = binom.pmf(k[:, None], n - k, qt / (1 - qp))
        weights = pc[:, None, None] * pp * pt
        assert abs(weights.sum() - 1) < 1e-12
        yield case, {m: weights[masks[m]].sum() for m in METHODS}


def verify(path):
    formulas()
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    grid = {(s, h, k, m) for s in SEEDS for h in MONTHS for k in SCENARIOS for m in METHODS}
    counts = {}
    for r in rows:
        key = (int(r["seed"]), int(r["months"]), r["case"], r["method"])
        grid.remove(key)
        hits = counts[key] = int(r["expand"])
        assert float(r["net_rm_per_1000"]) == expected(key[2])
        assert int(r["per_arm"]) == key[1] * 500 and int(r["trials"]) == TRIALS
        assert 0 <= hits <= TRIALS and float(r["rate"]) == hits / TRIALS
    assert not grid
    print(f"{len(rows)} panel rows checked")
    print("one month".ljust(18), "  ".join(f"{m:>17}" for m in METHODS))
    for case, rates in one_month():
        print(f"{case:18}", "  ".join(f"{v:17.8%}" for v in rates.values()))
        for method, v in rates.items():
            for seed in SEEDS:
                diff = abs(counts[seed, 1, case, method] - v * TRIALS)
                # Generous diagnostic tolerance, separate from the decision rule.
                assert diff <= 6 * sqrt(TRIALS * v * (1 - v)) + 5
    print("One-month simulations agree with probability sums in both panels")


if __name__ == "__main__":
    verify(sys.argv[1])
