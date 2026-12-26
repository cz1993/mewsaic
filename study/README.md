# How small can a gallery be?

The [main Kaggle study](https://www.kaggle.com/code/zhuci1993/mewsaic-64-rescue-stories-in-one-portrait) tests a fixed 64-animal, synthetic gallery. This supplementary comparison asks whether a shelter with fewer photos could make a preview. The public portrait studio retains its original 64-profile matcher. [Try the smaller gallery preview](https://mewsaic-studio.ci-zhu.workers.dev/shelter/).

## Reason for testing

We counted historical PetFinder.my Adoption Prediction listings with one animal and an available photo. The [summary](inventory.json) counts distinct rescuer accounts with at least that many qualifying listings.

| Historical split | One or more | At least four | At least 13 | At least 64 |
|---|---:|---:|---:|---:|
| Train | 4,154 | 501 | 110 | 12 |
| Test | 1,120 | 133 | 24 | 5 |

This is an inventory test. A listing can be old or repeated. The data do not establish current availability, photo rights, willingness to participate, or fundraising potential. Most accounts had fewer than four qualifying listings. Smaller groups could pool an approved gallery with a partner.

## Test before deployment

We excluded all 288 rescuers in the original study. Sampling used deterministic hashes on the remaining listings, larger galleries first, one gallery per training account. Each of 20 accounts contributed 4, 7, 13 or 29 first photos, with five accounts per size. From the separate test split we selected 64 new subjects from 64 new accounts, half cats and half dogs. We checked for exact duplicate files. No one checked for the same animal depicted in different photos. Real images were used only for validation. The live examples are synthetic.

We paired every gallery with every subject. The 1,280 combinations share their inputs. A paired bootstrap drew gallery accounts within size and subjects within species independently, 5,000 draws with seed 20261226. Uncertainty is conditional on the four sizes and this sampling scheme. Color RMSE uses 48 × 48 target patch means and the mean of each 144 px square gallery crop, before adding 53% of the original photo. The live browser uses canvas resampling, so tiny decoder differences are expected.

Each animal must appear floor(2,304 / gallery size) or one more times. We compare feasible methods using **color RMSE + 50 × identical side fraction + 10 × identical diagonal fraction**. Diagonals matter because reducing side repeats in the original study made diagonal repeats worse. We chose these weights before evaluation. No claim about human taste or conversion follows from the loss. Lower is better.

| Method | Color RMSE | Same side | Same diagonal | Loss |
|---|---:|---:|---:|---:|
| Nearest color, unequal counts | 42.15 | 75.50% | 70.33% | 86.94 |
| Brightness sort | 51.99 | 52.78% | 45.03% | 82.88 |
| Existing swaps with variable quotas | 52.76 | 2.16% | 44.24% | 58.27 |
| Weighted swaps, shelter preview | 53.23 | 2.26% | 20.65% | 56.43 |
| Four interleaved sets | 53.47 | 2.42% | 17.32% | 56.42 |

[Weighted swaps](../site/shelter/gallery.mjs) start from a quota-preserving brightness sort. Ten passes search a changing set of offsets in brightness order. The penalty for identical neighbors increases over the passes, with side repeats weighted five times as much as diagonals. A color budget prevents the algorithm from exceeding its starting RMSE by more than 2.95. The [alternative](alternate.mjs) splits the grid by row and column parity, then reassigns pairs of profiles within each set by sorting their relative cost.

Both beat the brightness sort in every pairing. Weighted swaps gained 26.45 points over sorting (paired 95% interval 25.28–27.64) and 1.84 over the scaled original swaps (1.63–2.07). The original scaled swaps retained slightly better color and side repeat rates. The loss difference between weighted swaps and the alternative was 0.007 (−0.044 to 0.064). Within our 0.25 tie band we preferred the shorter, faster module. Node p95 was 4.98 versus 9.09 ms for placement on the development machine. No mobile latency guarantee.

**Remaining limitation.** With four photos the weighted matcher still repeated the same face across 45.5% of diagonals, compared with 10.2% at 13 and 2.1% at 29. Try more distinct photos if the result looks repetitive. Exact coverage is per input photo. The preview rejects identical decoded square crops, but cannot detect two different photos of one animal. [Full breakdown](by-size.csv) · [Paired results](results.json)

## Reproduce offline

Use authorized [competition files](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data). The input parent contains petfinder-adoption-prediction with train, train_images, test and test_images underneath. The program uses local files and temporary intermediate features. Only aggregate summaries are saved. Do not distribute source photos or intermediate features.

From the repository root with Node and Python on PATH, run the following command. Tested with Node 26.5.0, Python 3.12.13, NumPy 2.5.5, pandas 3.1.2 and Pillow 13.0.0.

```sh
python study/reproduce.py /path/to/input-parent /path/to/results
```

The evaluator calls the exact shelter module. In the outputs, sort denotes the brightness control, nearest the unconstrained reference, scaled the original swaps adapted for gallery size, operator the weighted swaps and challenger the four-set alternative. Elapsed times depend on the computer. Original software is MIT licensed and documentation is CC BY 4.0. Data credit goes to PetFinder.my.
