"""Fixed-horizon pilot sensitivity study. No donor inputs or external requests."""
import csv
import sys
from math import sqrt

import numpy as np

import normal
import simultaneous

# Expected event counts per 1,000 in each arm. "ordinary" always means RM30.
# Each triple gives ordinary on control, ordinary on offer, portraits on offer.
SCENARIOS = {
    "additive": (10, 10, 10),
    "higher_baseline": (20, 20, 10),
    "fewer_portraits": (10, 10, 5),
    "empty": (0, 0, 0),
    "ordinary_only": (10, 10, 0),
    "lost_four": (10, 6, 10),
    "lost_six": (10, 4, 10),
    "even_sparse": (0, 0, 25 / 13.55),
    "even_unchanged": (10, 10, 25 / 13.55),
    "even_switches": (10, 10 - 110.50 / 28.10, 10),
    "even_rare": (1, 0, 53.10 / 13.55),
}
MONTHS = (1, 3, 6, 12, 18, 24)
SEEDS = (1026, 20261226)
TRIALS = 100_000
METHODS = ("portrait_only", "all_channel_point", "normal", "simultaneous")


def expected(case):
    c, t, p = SCENARIOS[case]
    # All nonzero effects on this grid are whole sen. Remove roundoff at zero.
    return round(28.10 * (t - c) + 13.55 * p - 25, 2) + 0.0


def decisions(n, c, t, p):
    """First two rules ignore uncertainty. Integer sen protect exact ties."""
    return {
        "portrait_only": 1000 * 1355 * p > 2500 * n,
        "all_channel_point": 1000 * (2810 * (t - c) + 1355 * p) > 2500 * n,
        "normal": normal.lower(n, c, t, p) > 0,
        "simultaneous": simultaneous.lower(n, c, t, p) > 0,
    }


def run():
    for seed in SEEDS:
        rng = np.random.default_rng(seed)
        for months in MONTHS:
            n = 500 * months
            for case, rates in SCENARIOS.items():
                qc, qt, qp = np.asarray(rates) / 1000
                c = rng.binomial(n, qc, TRIALS)
                t, p, _ = rng.multinomial(n, [qt, qp, 1 - qt - qp], TRIALS).T
                for method, yes in decisions(n, c, t, p).items():
                    count = int(np.count_nonzero(yes))
                    rate = count / TRIALS
                    yield dict(seed=seed, months=months, per_arm=n, case=case,
                               net_rm_per_1000=expected(case), method=method,
                               expand=count, trials=TRIALS, rate=rate,
                               mc_se=round(sqrt(rate * (1 - rate) / TRIALS), 8))


def summarize(rows):
    """Worst nonpositive case and additive power, separately in each panel."""
    for method in METHODS:
        for months in MONTHS:
            block = [r for r in rows if r["months"] == months and r["method"] == method]
            power = [r["rate"] for r in block if r["case"] == "additive"]
            worst = max((r for r in block if r["net_rm_per_1000"] <= 0),
                        key=lambda r: r["rate"])
            passed = min(power) >= .80 and worst["rate"] <= .055
            print(f'{method:18} {months:2} mo   additive {sum(power)/len(power):7.3%}'
                  f'   worst {worst["rate"]:7.3%} ({worst["case"]})'
                  f'   {"passes grid" if passed else "falls short"}', file=sys.stderr)


if __name__ == "__main__":
    results = list(run())
    writer = csv.DictWriter(sys.stdout, fieldnames=list(results[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(results)
    summarize(results)
