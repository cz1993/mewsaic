"""Post-study cross-check. Sum the count probabilities across all 66 designs."""
from math import sqrt
from statistics import NormalDist
import csv
import sys

import numpy as np
from scipy.stats import beta, binom

from simulate import METHODS, MONTHS, SCENARIOS, SEEDS, TRIALS, expected


def grid(months):
    n = 500 * months
    # Neglect at most 3e-17 of total mass per scenario, before floating point error.
    end = int(n * .02) + 1
    while binom.sf(end, n, .02) > 1e-17:
        end += 1
    assert end < n / 2
    k = np.arange(end + 1)
    t, p = k[:, None], k[None, :]
    # For each combination of offer outcomes, find the first control count
    # at which expansion would be refused. The control mean and variance
    # both increase on the retained interval, where c/n < 1/2.
    margin = 1000 * (2810 * t + 1355 * p) - 2500 * n
    stop_point = np.searchsorted(2810000 * k, margin, side="left")
    z = NormalDist().inv_cdf(.95)
    value = (28.10 * t + 13.55 * p) / n
    var = (28.10**2 * t + 13.55**2 * p) / n - value**2
    start = np.zeros_like(margin)
    stop = np.full_like(start, end + 1)
    while np.any(start < stop):
        mid = (start + stop) // 2
        q = mid / n
        se = np.sqrt((var + 28.10**2 * q * (1 - q)) / (n - 1))
        expand = value - 28.10 * q - z * se > .025
        start = np.where(expand & (start < stop), mid + 1, start)
        stop = np.where(expand, stop, mid)
    a = .05 / 3
    lo = np.r_[0, beta.ppf(a, k[1:], n - k[1:] + 1)]
    upper = beta.ppf(1 - a, k + 1, n - k)
    stop_both = np.searchsorted(28.10 * upper, 28.10 * lo[t] + 13.55 * lo[p] - .025)
    for case, rates in SCENARIOS.items():
        qc, qt, qp = np.array(rates) / 1000
        assert 0 <= min(qc, qt, qp) <= max(qc, qt, qp) <= .02
        # Integrate treatment ordinary first, then portraits among the rest.
        w = binom.pmf(t, n, qt) * binom.pmf(p, n - t, qp / (1 - qt))
        cumulative = np.r_[0, binom.cdf(k, n, qc)]
        assert abs(w.sum() - 1) < 1e-11
        yield case, [w[:, 1000 * 1355 * k > 2500 * n].sum(),
                     *(np.sum(w * cumulative[idx]) for idx in (stop_point, stop, stop_both))]


if __name__ == "__main__":
    with open(sys.argv[1], newline="", encoding="utf-8") as f:
        obs = {(int(r["seed"]), int(r["months"]), r["case"], r["method"]):
               int(r["expand"]) for r in csv.DictReader(f)}
    out = csv.writer(sys.stdout, lineterminator="\n")
    out.writerow(["months", "case", "net_rm_per_1000", *METHODS])
    for h in MONTHS:
        for case, rates in grid(h):
            for method, v in zip(METHODS, rates):
                assert -1e-12 <= v <= 1 + 1e-12
                for seed in SEEDS:
                    diff = abs(obs[seed, h, case, method] - v * TRIALS)
                    assert diff <= 6 * sqrt(TRIALS * abs(v * (1 - v))) + 5
            out.writerow([h, case, expected(case), *(f"{np.clip(v, 0, 1):.12f}" for v in rates)])
