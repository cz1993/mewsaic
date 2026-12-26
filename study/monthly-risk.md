# Two gifts cover costs. How often will they arrive?

Open the [shelter calculator](https://mewsaic-studio.ci-zhu.workers.dev/shelter/#funding) and choose **Two gifts**. At RM15 per portrait, the shelter keeps RM13.55 per gift after the assumed fee. With a RM25 reserve and no other costs, two gifts leave RM2.10.

An average of two can still mean a shortfall in about **41% of months**. If each of 1,000 independent visitors gives with probability 0.002, the probability of receiving zero or one gift is `0.998^1000 + 1000 × 0.002 × 0.998^999`. The calculator uses the same idea for more complicated months.

All rates are examples. We have no measured conversion rate. These probabilities describe variation at fixed assumptions. They leave out uncertainty in the rates themselves, repeat donors, dependence between visitors and seasonal changes.

[Could a 1,000-visitor pilot detect a real gain?](pilot/README.md) The follow-up study compares portrait sales with total settled gifts when people can still give the ordinary way.

## Different ways to lose a gift

A donor might switch from an ordinary RM30 donation to a RM15 portrait. Another might leave without giving anything. Counting only portrait receipts misses both effects. A [randomized study of optional gifts in a radio fundraising campaign](https://pmc.ncbi.nlm.nih.gov/articles/PMC5514700/) found that giving could fall. A separate online comparison with a more desirable gift found no detectable drop. We use the possibility of harm to shape the test. We take no response rates from that study.

| Average monthly scenario per 1,000 visitors | Change after costs | Chance of raising less |
|---|---:|---:|
| Two new portrait gifts | +RM2.10 | 40.6% |
| Ten new portrait gifts | +RM110.50 | 0.048% |
| Ten portraits, three replace ordinary gifts | +RM26.20 | 29.2% |
| Ten portraits, four replace ordinary gifts | −RM1.90 | 54.1% |
| Ten new portraits, four other donors walk away | −RM1.90 | 51.8% |

The final two rows have the same mean. They differ because switching requires a portrait sale, while abandonment happens among other visitors. The examples assume RM30 ordinary gifts, no refunds or additional staff expense, and the same monthly reserve. The [fee assumption](https://stripe.com/en-my/pricing) is 3% plus RM1 per successful domestic card payment. The demo has no payment processor and moves no money.

## Reproduce the calculation

Run these commands at the repository root. The first uses Node 24 or later. The second uses Node and Python with NumPy and SciPy. Both run locally without network access or payment records.

```sh
node tests/monthly-risk.mjs
python study/check_monthly_risk.py
```

The [browser function](../site/shelter/risk.mjs) takes expected monthly counts of portraits, switches, refunds and abandoned gifts, followed by the ordinary amount and labor in sen. Call the four counts G, S, R and D. Every visitor independently takes a portrait with probability G/1,000. Conditional on taking one, the visitor switches with probability S/G and receives a refund with probability R/G. Those two events are independent and may overlap. A nonbuyer abandons a gift with probability D/(1,000−G). With no portraits, switches and refunds must both be zero. All other ordinary gifts cancel out of the comparison.

For each possible number of portraits, the calculator sums the conditional probabilities of losing money after switches, refunds and abandoned gifts. The shelter keeps 1,355 sen per portrait before refunds and loses 1,500 sen for each full refund, assuming the fee is retained. Both a switch and an abandoned donation cost the net value of the ordinary gift. The calculation subtracts labor and the 2,500 sen reserve once. Covering costs exactly counts as breaking even.

The two counts capped at 160 in the numerical sum have conditional means no greater than 52.632 in the allowed input range. The combined probability of either exceeding 160 is below 2 × 10⁻³¹ by the binomial Chernoff bound. Floating-point error is larger. The [independent Python check](check_monthly_risk.py) instead builds all six possible visitor outcomes, sums their distributions across 1,000 visitors by Fourier convolution, and tests the actual JavaScript. Across 151 constructed scenarios, all mean amounts matched to the sen and the largest probability difference was below 3 × 10⁻¹³ on the test machine.

## What would justify a pilot?

Keep the existing donation page available in both groups. Randomly offer the portrait to half the eligible visitors before they choose what to do. Measure all settled contributions per assigned visitor across channels over 30 days, including zeroes, fees and refunds. Allow time for refunds to mature. Track extra staff costs and permission withdrawals. Make the decision on additional net support, including ordinary giving. Simulated orders cannot show whether anyone would donate.
