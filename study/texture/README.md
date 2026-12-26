# A clearer portrait without losing the small faces

In the [gallery transfer test](../transfer/), the same portrait looked much less like the source under four historical galleries than it did with the fictional studio gallery, according to a structural similarity measure. Changing tile positions made only a small difference. Here we held placement fixed and changed how the two images are combined.

**The simplest fix helped the portrait most and hurt the tiles most.** Raising the photo layer from 53% to 65% lifted average structural similarity from 0.378 to 0.510. But it also reduced the weakest profile’s template recovery to 77.20% in the dog gallery. A shelter wants the individual animals to remain visible.

**Adaptive gave the best portrait score among the methods that passed the close-up checks.** It brought structural similarity to 0.432 while the weakest profile across the four historical galleries reached 99.07% recovery. These measurements describe the JPEG. We have no data on what people recognize or want to keep. The [live studio](https://mewsaic-studio.ci-zhu.workers.dev/) still uses the original 53% blend.

![Biscuit at the same crop and placement, Studio on the left, Adaptive on the right. The close-ups below show the same 36 positions.](biscuit.jpg)

[Compare Pip the cat](pip.jpg) · [Read the measurements](results.json) · [Try all four recipes locally](#reproduce-locally)

## How much changed?

These are averages across 24 new subject photos crossed with four historical galleries. We give each subject and gallery equal weight. Only the separate synthetic control appears in the illustrations.

| Method | SSIM ↑ | Change vs Studio [95% interval] | Improved | Correlation ↑ | Contrast | Template recovery ↑ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Studio 53% | 0.3780 | — | — | 0.9519 | 0.5003 | 98.53% |
| Photo 65% | 0.5100 | +0.1320 [+0.1286, +0.1352] | 24/24 | 0.9049 | 0.4010 | 95.41% |
| Detail | 0.4154 | +0.0374 [+0.0330, +0.0419] | 24/24 | 0.9504 | 0.5191 | 99.11% |
| Adaptive | 0.4324 | +0.0544 [+0.0479, +0.0613] | 24/24 | 0.9611 | 0.5264 | 99.99% |

Averaging over galleries for each subject, Adaptive improved structural similarity on all 24 subjects. It scored 0.4351 on dog subjects and 0.4297 on cat subjects. Against Photo 65%, it gave up 0.0776 SSIM on average, with a 95% interval for Adaptive minus Photo 65% of −0.0839 to −0.0705. In exchange, its average template recovery was 99.99% versus 95.41%.

The synthetic gallery still made the overall portrait substantially easier to reconstruct. Adaptive scored 0.672 there and 0.432 on the four historical galleries. This method leaves a substantial gap. It can also produce brighter, more sharply defined blocks around a muzzle or eye. Use the close-ups when comparing.

## What happened to the hardest photos?

The minimum and the largest loss answer different questions. The minimum is the weakest profile after rendering. The largest loss compares each profile with itself under Studio. A zero in the change column means no profile lost a match and at least one stayed unchanged. For this test, 1 pp means one percentage point.

| Gallery | Method | SSIM | Worst recovery | Worst change for one profile | Below 90% | Close-up checks missed |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Single A | Studio 53% | 0.4058 | 92.48% | — | 0 | Reference |
| Single A | Photo 65% | 0.5428 | 83.33% | -9.14 pp | 5 | correlation, contrast, template matching, minimum, individual change |
| Single A | Detail | 0.4464 | 94.91% | +0.00 pp | 0 | None |
| Single A | Adaptive | 0.4693 | 100.00% | +0.00 pp | 0 | None |
| Single B | Studio 53% | 0.3699 | 91.20% | — | 0 | Reference |
| Single B | Photo 65% | 0.4991 | 77.20% | -14.00 pp | 9 | correlation, contrast, template matching, minimum, individual change |
| Single B | Detail | 0.4062 | 93.75% | +0.00 pp | 0 | None |
| Single B | Adaptive | 0.4284 | 99.19% | +0.00 pp | 0 | None |
| Pool A | Studio 53% | 0.3625 | 91.20% | — | 0 | Reference |
| Pool A | Photo 65% | 0.4931 | 82.41% | -9.95 pp | 6 | correlation, contrast, template matching, minimum, individual change |
| Pool A | Detail | 0.3984 | 93.40% | +0.00 pp | 0 | None |
| Pool A | Adaptive | 0.4068 | 99.07% | +0.00 pp | 0 | None |
| Pool B | Studio 53% | 0.3738 | 93.98% | — | 0 | Reference |
| Pool B | Photo 65% | 0.5049 | 84.72% | -9.26 pp | 4 | correlation, contrast, template matching, minimum, individual change |
| Pool B | Detail | 0.4108 | 95.49% | +0.00 pp | 0 | None |
| Pool B | Adaptive | 0.4252 | 100.00% | +0.00 pp | 0 | None |
| Synthetic | Studio 53% | 0.6215 | 89.70% | — | 1 | Reference |
| Synthetic | Photo 65% | 0.7382 | 76.27% | -13.43 pp | 16 | Control |
| Synthetic | Detail | 0.6654 | 92.01% | +0.00 pp | 0 | Control |
| Synthetic | Adaptive | 0.6715 | 99.42% | +0.23 pp | 0 | Control |

## Checking the unusually high recovery rate

Across 221,184 historical tile uses, the template test missed 19 assignments under Adaptive, 1,974 under Detail, 3,257 under Studio and 10,148 under Photo 65%. These are repeated uses of 256 profiles. They are not independent trials.

After seeing those numbers, we ran [a secondary check](verify.py) in WebKit on the first dog and first cat in the selection, each with all four historical galleries. A separate SciPy correlation-distance implementation agreed with the primary matcher on every selected template. It recovered 18,428 of 18,432 assignments, or 99.98%. Shuffling the expected labels within each grid with seed 1527 cut that to 268, or 1.45%. Uniform guessing would average 1.56%. The [negative control](verification.json) helps check the software. The matcher has access to all 64 clean reference images, an advantage people do not have.

## Rendering cost

| Method | Median JPEG | Median size ratio | Median draw | 95th percentile | Endpoint channels |
| --- | ---: | ---: | ---: | ---: | ---: |
| Studio 53% | 4.39 MB | 1.00× | 32 ms | 36 ms | 0.06% |
| Photo 65% | 3.83 MB | 0.87× | 30 ms | 34 ms | 0.06% |
| Detail | 4.90 MB | 1.12× | 114 ms | 135 ms | 3.35% |
| Adaptive | 4.55 MB | 1.04× | 139 ms | 159 ms | 0.00% |

The first Chrome run measured drawing through a full pixel readback. It excludes placement, JPEG encoding, writing and viewing. The median size ratio is computed file by file. No method exceeded the predeclared warnings of 1,500 ms at the 95th percentile or a 1.5× median size ratio. Results on this Mac do not establish mobile memory or speed.

Endpoint channels are red, green or blue values equal to 0 or 255 before JPEG encoding. The Detail recipe increased this fraction. Exact black or white can also occur naturally. Adaptive compresses tones near the ends of the range, so having no endpoint values still permits a loss of detail.

## What the four recipes do

All four use exactly the same 2,304 positions from the [original notebook matcher](../../site/matcher.mjs). Each profile occupies exactly 36 cells. No recipe changes the crop or moves a tile.

- **Studio 53%** overlays the owner photo at 53% opacity using the [deployed drawing code](../../site/render.mjs).
- **Photo 65%** increases just that opacity to 65%. This checks how much the owner view can gain from simply fading the tiles.
- **[Detail](detail.mjs)** separates a tile’s average color from its texture. It gives 48% weight to the owner pixel, 37% to the average color of that owner patch and 15% to the tile average. It adds sharpened gallery texture scaled to 52% of the tile’s original root mean square color variation. This is the archived alternative, unchanged.
- **[Adaptive](adaptive.mjs)** estimates broad lighting across each tile and reduces part of that gradient. It allocates more texture weight to low-contrast rescue photos and places where owner detail might compete with them. A smooth curve rolls off the darkest and brightest values. This can change colors and produce more visible square boundaries.

## How we made the comparison

The two illustrations are WebKit screenshots using only fictional examples. The main measurements used Chrome 159.0.8154.113 on macOS. We kept the [four historical galleries](../transfer/) and selected 24 new centered test photos, 12 cats and 12 dogs from distinct accounts. We checked the subject accounts against all 766 previous accounts and excluded duplicate file hashes. We used first images from single-animal listings with at least one photo. Only synthetic pictures are shown here. Historical photos were processed locally under the competition data access terms.

Every target appeared with all four historical galleries and with the fixed fictional gallery. Each of the 120 combinations produced four 3,072 × 3,072 JPEGs at quality 0.96. A second run reversed rendering order. We kept the synthetic gallery separate from the main estimate. Two galleries each came from one historical account. Two pooled one photo per account. They are fixed examples and differ in more than one way.

For the main estimate we averaged across the four historical galleries for each subject, then across subjects. We resampled subjects in pairs within species for 5,000 draws with seed 1526. The same indices were used across galleries and methods. The intervals represent variation across subjects with these galleries held fixed. This is new subject evidence on previously examined galleries.

- **Overall structure.** SSIM compares light and dark detail in the decoded JPEG with the source crop, using luma averages on a 192 × 192 grid. The paired change is relative to Studio. The count of improvements uses one four-gallery mean per subject.
- **Close-up detail.** We reduced each decoded tile to 16 × 16 luma samples. Correlation is the mean normalized correlation with its own clean template after removing average brightness. Contrast is the mean ratio of tile standard deviations to template standard deviations. Recovery counts how often the highest correlation among all 64 templates selected the assigned profile. An excellent match can still be too dim for a viewer.
- **Individual profiles.** Each profile contributes 864 appearances per gallery. We checked the minimum recovery rate among the 64 profiles and separately compared every profile with its own result under Studio. Different profiles can be the weakest for different methods. One percentage point is abbreviated pp.
- **Predeclared decision.** Require at least +0.02 mean SSIM with a positive lower 95% bound and a positive mean change in each historical gallery. In each one, allow losses of at most 0.01 in correlation, 0.03 in contrast ratio, one percentage point in template recovery, three points in the minimum recovery rate and five points for any one profile. Among methods meeting all conditions, prefer higher historical mean SSIM, then a higher minimum recovery rate. These are engineering tolerances. No owner preference or fundraising effect was measured.

## Reproduce locally

Use Python 3.12, Google Chrome and the same local [authorized dataset](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) layout as the [gallery study](../transfer/). The [evaluator](evaluate.py) serves the [browser instrument](measure.mjs) and all photographs from local files using intercepted requests. Run from the repository root. The command without a data root checks four synthetic controls.

```sh
python -m pip install numpy==2.5.5 scikit-image==0.26.0 playwright==1.66.1
python study/texture/evaluate.py
python study/texture/evaluate.py --root /path/to/petfinder-adoption-prediction --output forward.json
python study/texture/evaluate.py --root /path/to/petfinder-adoption-prediction --reverse --output reverse.json
```

For an interactive synthetic comparison run `python -m http.server 8026 --bind 127.0.0.1`, then open [the local viewer](http://127.0.0.1:8026/study/texture/compare.html). Choose a pet and two recipes. Tap either portrait or focus it and use the arrow keys to inspect the same 6 × 6 area of both decoded downloads. No votes or personal photos are collected.

To repeat the secondary check with SciPy 1.18.1 and Playwright WebKit, use the following commands. An existing local Playwright WebKit binary can also be supplied with `--webkit`.

```sh
python -m playwright install webkit
python study/texture/verify.py --root /path/to/petfinder-adoption-prediction --output webkit.json
```
