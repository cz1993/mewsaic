# Does the gallery change the portrait?

**Yes.** On the same 24 subjects, the original Studio layout averaged 0.632 in structural similarity with our fictional gallery and 0.378 across four galleries of historical rescue photos. The [Four faces preview](https://mewsaic-studio.ci-zhu.workers.dev/#placement) still prevented every horizontal, vertical and diagonal repeat. Changing the layout alone recovered very little of the gap.

For a shelter deciding whether to offer a mosaic, the practical test is to [preview the actual gallery](https://mewsaic-studio.ci-zhu.workers.dev/shelter/) with permission and inspect it both as a whole portrait and up close. The colorful sample gallery gives an optimistic impression of how closely light and dark details may match. The shelter tool uses its own variable-size matcher. This study tests the two fixed-size Studio layouts.

**Next test.** [Compare four ways to blend the photos](../texture/). Using the same gallery inventories on 24 new subjects, we tested both portrait structure and how well the weakest individual profile survived.

## Light and dark detail

| Gallery | Profiles | Luma spread | Studio SSIM | Four faces SSIM | Paired difference [95% interval] | Improved |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Single A | 64 cats | 18.2 | 0.4040 | 0.4081 | +0.00414 [+0.00302, +0.00534] | 23/24 |
| Single B | 64 dogs | 26.8 | 0.3694 | 0.3695 | +0.00003 [-0.00116, +0.00131] | 10/24 |
| Pool A | 37 dogs, 27 cats | 25.7 | 0.3639 | 0.3665 | +0.00259 [+0.00145, +0.00376] | 18/24 |
| Pool B | 35 dogs, 29 cats | 24.8 | 0.3748 | 0.3788 | +0.00396 [+0.00268, +0.00535] | 21/24 |
| Synthetic | Studio examples | 58.6 | 0.6317 | 0.6355 | +0.00375 [+0.00233, +0.00533] | 21/24 |

The average improvement on the four historical galleries was **+0.00268** with a paired 95% interval of **+0.00187 to +0.00359**. It was positive on 23 of 24 subjects after averaging across galleries. Dog subjects went from 0.4002 to 0.4032 on average and cat subjects from 0.3560 to 0.3583. The predeclared criteria passed, but the dog-only gallery illustrates how little that can mean for a specific gallery. Ten of its 24 portraits improved and the interval includes zero.

The historical galleries spanned less brightness variation between tiles and more variation within tiles. For example, the median within-tile standard deviation was 44.7–50.7 luma levels for the historical galleries and 30.1 for the synthetic set. Backgrounds, framing, contrast and subject matter also differ. We cannot attribute the gap to a single feature.

## Can the individual tiles still be distinguished?

| Gallery | Studio diagonal repeats | RGB error change | Template recovery, studio → Four faces | Worst profile, studio → Four faces | Profiles below 90%, studio → Four faces |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single A | 16.63% | +0.353 | 98.77% → 98.76% | 93.87% → 90.62% | 0 → 0 |
| Single B | 15.74% | +0.213 | 98.89% → 98.84% | 89.58% → 88.66% | 1 → 1 |
| Pool A | 16.36% | +0.485 | 98.98% → 98.93% | 92.59% → 93.17% | 0 → 0 |
| Pool B | 16.34% | +0.411 | 99.03% → 99.02% | 94.68% → 95.72% | 0 → 0 |
| Synthetic | 15.46% | +0.483 | 97.53% → 97.53% | 87.73% → 87.50% | 2 → 2 |

A matching algorithm recovered approximately 99% of historical tile assignments on average in both layouts. That average can conceal an individual photo that is harder to distinguish. In the dog-only gallery, the weakest profile in Four faces was recovered in 88.66% of its 864 appearances.

The Studio layout also repeated a profile across a shared edge on 28 of 433,152 pairs in the four historical galleries. Our [earlier synthetic-gallery result](../ablation/) of zero such repeats was an observation on that sample. Four faces had zero repeated edges or corners on every tested input. The color match before blending worsened on average in every gallery.

## Could resizing the tiles explain the difference?

After seeing the gap, we ran [an additional control](repack.py) on the same 24 subjects. We passed the original fictional tiles through the 144 px packing step, recalculated their colors and exported the mosaics again. Studio SSIM went from 0.63172 to 0.63126. Four faces went from 0.63547 to 0.63556. Repacking the synthetic gallery alone produced very little of the difference we saw with historical photos. This exploratory check does not isolate the effects of different cameras, backgrounds, crops or gallery composition.

[Full results](results.json) · [Repacking results](packing.json) · [Earlier synthetic comparison](../neighbors/)

## Why these galleries?

The [previous inventory](../inventory.json) found only 12 training accounts with at least 64 single-animal listings and a photo. After excluding accounts from earlier tests, two such accounts remained. We used both. We also formed two pools of 64 other accounts, each contributing a single listing. These are four historical examples. Each single-account gallery happens to contain only one species, so species, photographer, animal appearance and gallery type vary together. The comparison cannot tell a shelter whether pooling will help it.

[Panel selection](panel.py) reconstructs the 612 earlier account exclusions from the authorized [PetFinder.my Adoption Prediction files](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data). We sorted accounts and eligible listings by fixed salted hashes, took first images, and matched each gallery to the same 24 new subjects, 12 dogs and 12 cats from distinct test accounts. We checked all 280 files against previous image hashes and each other. None needed replacing. Distinct files or listing IDs do not ensure distinct animals.

## What the tests measure

- **At a distance.** We compared each original 1,152 px centered crop with the light and dark pattern in the decoded 3,072 px JPEG using luma SSIM at 192 px. Higher SSIM means closer structure under this measure. Luma spread is the standard deviation of the 64 average tile brightness values on a 0–255 scale.
- **Before blending.** Tile RGB error is the root mean square difference between average photo patch colors and assigned tile colors, across all 6,912 channels. Positive changes mean worse color matching. Both methods had the same 53% source-photo layer, export quality 0.96 and 36 positions per profile. The historical images replaced the studio gallery in a private, offline test. The public studio continues to use fictional examples.
- **Up close.** For each decoded tile we used the strongest zero-mean normalized correlation with the 64 clean gallery templates at 16 × 16 px. We counted how often that picked the assigned profile. The worst profile is the minimum of 64 recovery rates, each based on 36 positions × 24 subjects. A low score can reflect similar textures, low contrast, or interference from the subject photo. This procedure does not identify animals, measure human recognition or determine eligibility for a gallery.
- **Uncertainty.** Each paired change is Four faces minus Studio. We averaged over the four historical galleries per subject before estimating the primary mean. We used the same resampled subjects for every gallery, resampling separately within dogs and cats for 5,000 draws with seed 1426. The intervals describe subject sampling with these galleries fixed. Treating 96 combinations as independent photos would overstate the evidence.
- **Decision made before testing.** Require a positive lower 95% bound on the primary SSIM change and a positive mean in each historical gallery. In each gallery we also require exact counts, no repeated neighbors in Four faces, at most one extra RGB error level and no more than one percentage point lost in template recovery. The synthetic gallery is a control outside the primary estimate.

## Reproduce the comparison

Run from the repository root using Python 3.12 and Google Chrome. The [evaluator](evaluate.py) and [browser measurements](measure.mjs) use intercepted local requests. No shelter website or external image service is involved. Without a data root, the evaluator runs only the four synthetic controls. For the full test supply an authorized local directory containing train/train.csv, test/test.csv, train_images/ and test_images/.

```sh
python -m pip install numpy==2.5.5 scikit-image==0.26.0 playwright==1.66.1
python study/transfer/evaluate.py
python study/transfer/evaluate.py --root /path/to/petfinder-adoption-prediction --output forward.json
python study/transfer/evaluate.py --root /path/to/petfinder-adoption-prediction --reverse --output reverse.json
```

The [Studio adapter](studio.mjs) and [Four faces adapter](four.mjs) call the two published methods directly. They count neighbors independently using a flat scan and overlapping windows. Python checks both, verifies quotas and recomputes template recovery. Each gallery image is center-cropped to 144 px, with a three-pixel inset in the tile sheet to match the studio renderer. We used Chrome 159.0.8154.113 on macOS. Other versions can produce different downloads. The four synthetic control JPEGs matched our archived exports byte for byte. Reversing execution order reproduced identical aggregates.

For the additional packing control, run the following in the same environment.

```sh
python study/transfer/repack.py --root /path/to/petfinder-adoption-prediction --output packing.json
```
