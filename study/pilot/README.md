# Would portraits bring a shelter more support?

**A 1,000-visitor pilot could test the experience. It would give weak evidence about extra funding in these scenarios.** This study uses invented rates and simulated gifts throughout. No people took part and no money moved.

Imagine ten RM15 portrait gifts for every 1,000 visitors offered the mosaic. After a hypothetical RM1 plus 3% fee per gift and a RM25 monthly reserve, they leave RM110.50. If ordinary RM30 gifts fall from ten to six, the shelter loses RM112.40 in other net receipts. That changes the answer to **−RM1.90**.

In both cases, a pilot that checks only whether portrait receipts will cover the reserve would recommend expansion **99.34% of the time**. It sees the same portrait sales in both worlds. [Try the funding calculator](https://mewsaic-studio.ci-zhu.workers.dev/shelter/#funding) or [see how a single month can vary](../monthly-risk.md).

## A trial that could distinguish the two

Keep the ordinary donation page available to everyone. Randomly assign half of eligible visitors to see an optional portrait alongside it. Follow each person for 30 days, including people who leave immediately. Compare **all settled gifts per assigned visitor** after fees and refunds. Subtract incremental support and operating costs once when projecting the difference to a full rollout.

For a first test, check whether people can finish on their own phone, understand how the gift works and tell which animals appear in their portrait. Check that both groups can still donate normally. Verify the settlement records, staff time and privacy safeguards before attempting to measure a financial effect. Do not turn on real payments or track participants without the necessary agreements and consent.

## What one month might tell us

In the simulation, 500 people see each version. A positive decision means the rule would expand. A negative decision can mean the trial has too little information.

| Decision rule | Ten extra portraits, no loss of ordinary gifts | Same portraits, four ordinary gifts lost |
|---|---:|---:|
| Portrait receipts exceed reserve after scaling | 99.34% | 99.34% |
| Estimated all-channel gain is positive | 72.29% | 49.30% |
| Normal lower bound is positive | 15.47% | 5.77% |
| Simultaneous lower bound is positive | 0.064% | 0.0034% |

The first two rules ignore sampling uncertainty. The normal rule sometimes has too much confidence when few people give. The simultaneous rule guards against three separate sources of error and rarely detects even the positive case in a small trial.

## Would more traffic help?

We considered six separate designs with 1,000 new visitors a month. Choose **one** duration in advance. Checking repeatedly and stopping after a favorable result changes the error rates. Each row shows the probability of recommending expansion under a genuine RM110.50 gain, then the highest such probability across eight scenarios that break even or lose money.

| Total visitors | Normal, gain | Normal, worst false expansion | Simultaneous, gain | Simultaneous, worst false expansion |
|---:|---:|---:|---:|---:|
| 1,000 | 15.47% | 5.88% | 0.06% | 0.018% |
| 3,000 | 27.16% | 5.94% | 0.43% | 0.037% |
| 6,000 | 42.61% | 7.01% | 1.51% | 0.040% |
| 12,000 | 66.02% | 6.35% | 6.19% | 0.057% |
| 18,000 | 80.87% | 5.99% | 14.32% | 0.071% |
| 24,000 | 89.63% | 5.70% | 25.15% | 0.075% |

**Neither rule met both targets at any tested size.** We set a minimum 80% chance of detecting the main gain and targeted at most 5% false expansion, allowing 0.5 percentage points of tolerance in each simulation panel. At 24,000 visitors the normal method still fails a break-even case with one ordinary gift per 1,000 controls and none in the offer arm. The conservative method misses three quarters of genuine gains. Doubling the baseline ordinary gift rate while preserving the same gain reduces normal detection from 89.63% to 68.28%.

These examples cannot establish a universal sample size. Before drawing up a real study, obtain permission to use aggregate baseline traffic and the distribution of settled amounts. Account for repeat visitors, multiple or variable gifts, refunds, seasonal patterns, shared campaigns and staff time. Predefine a worthwhile improvement and an analysis appropriate to that population. A small test can reveal a broken experience even when it cannot reliably measure net revenue.

## Methods and reproduction

The model assumes independent visitors, a stable rate over time and at most one gift each. A control visitor contributes RM28.10 or zero. An offer visitor contributes RM28.10, RM13.55 or zero. The simulation has no refunds or labor cost. If the three probabilities of an ordinary control gift, ordinary offer gift and portrait gift are c, t and p, the projected net gain per 1,000 monthly visitors is

```text
1,000 × [28.10 × (t − c) + 13.55 × p] − 25
```

The [normal method](normal.py) uses the sample variance of the full per-visitor outcome in each group and a one-sided nominal 95% bound. This accounts for the fact that the two gift types are mutually exclusive here. The [simultaneous method](simultaneous.py) uses [exact binomial limits](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm), upper for c and lower for t and p. [Bonferroni's method](https://www.itl.nist.gov/div898/handbook/prc/section4/prc473.htm) allocates a one-sided error budget of 0.05/3 to each limit, without requiring independence between the two offer counts.

The tables use [direct probability sums](probabilities.csv), calculated as a cross-check after the [simulation](results.csv). Two seeds, 11 cases, six sizes and 100,000 trials per cell give 13.2 million simulated trials. All four rules use the same counts in each trial. At 24,000 visitors the two simulated panels gave 89.577% and 89.486% detection for the normal method, and 25.105% and 25.017% for the simultaneous method. A simulated rate has at most 0.159 percentage points of standard error per panel. The probability calculation sums the offer distribution and integrates out control counts with a binomial CDF. The omitted tail mass per case is below 3 × 10⁻¹⁷ before floating point rounding.

From this directory with Python 3.12.13, NumPy 2.5.5 and SciPy 1.18.1, run the following commands. No network or competition data are needed once the dependencies are installed.

```sh
python simulate.py > replay.csv
python check.py replay.csv
python sum_grid.py replay.csv > sums.csv
diff -u results.csv replay.csv
diff -u probabilities.csv sums.csv
```

The [checks](check.py) recompute the two bounds using reconstructed visitor values and direct binomial tail inversion on 1,793 count combinations each. They test one month by a second sum over all three counts. The [full calculation](sum_grid.py) checks every simulation panel against its probability sum. Very small probabilities may display as zero in the CSV. Software versions can affect random streams or final digits.
