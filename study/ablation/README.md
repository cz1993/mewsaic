# How much do the tiles contribute?

[Compare the layouts on one photo](https://mewsaic-studio.ci-zhu.workers.dev/#placement) · [See all aggregate measurements](results.json)

A mosaic here contains 64 rescue faces, each used 36 times. A translucent copy of the original photo sits on top at 53% opacity. Could we place those faces anywhere and let the top layer do all the work?

**Placement matters.** Turn the tile grid around while keeping each little face upright. The same faces still touch. The photo on top stays exactly where it was. The downloaded image now follows the original subject less closely on all 96 photos we tested. This was true for cats and dogs.

**The extra swaps have a different purpose.** Sorting by brightness alone preserved slightly more light and dark detail on every photo. The swaps in the studio eliminated identical faces touching along an edge in this test. They increased diagonal repeats. We kept the studio layout so that a visitor exploring adjacent tiles meets different animals.

**Follow-up.** Can we remove diagonal repeats too? [Four faces](../neighbors/) tests two methods on 96 new photos. Try the optional preview in the same comparison.

## What we measured

We made four 3,072 × 3,072 JPEGs per subject with the [studio renderer](../../site/render.mjs) at quality 0.96 and decoded each file. The comparison in the studio uses the smaller, on-device preview. It leaves your saved portrait alone. To try your own picture, close the comparison, choose a photo, then open **Behind the mosaic → Compare layouts on this photo**.

| Layout | Luma SSIM ↑ | Dogs | Cats | Cell error ↓ | Side repeats | Diagonal repeats | Tile template recovered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Matched in the studio | 0.6262 | 0.6410 | 0.6113 | 15.19 | 0% | 15.27% | 96.74% |
| Brightness alone | 0.6380 | 0.6527 | 0.6233 | 14.88 | 16.59% | 11.23% | 96.66% |
| Rotated grid | 0.4769 | 0.4852 | 0.4687 | 40.84 | 0% | 15.27% | 96.47% |
| Fixed shuffle | 0.2481 | 0.2641 | 0.2321 | 40.47 | 1.24% | 1.20% | 96.50% |

- **Overall structure.** SSIM measures how closely the light and dark patterns in the JPEG follow those in the original crop. We used area averages at 192 × 192, luma weights 0.299, 0.587 and 0.114, and scikit-image defaults with range 255. Cell error is the root mean squared difference in mean luma at 48 × 48 on the 0–255 scale.
- **Neighbors.** We counted each adjacent pair once, without wrapping the grid. There are 4,512 shared edges and 4,418 diagonal pairs. A repeat means both positions show the same face.
- **Up close.** We reduced each decoded tile to 16 × 16 luma samples and compared it with the 64 clean gallery templates by zero-mean normalized correlation. The last column is the fraction where the strongest match is the assigned tile. This checks whether the tile signal survived export. It cannot tell us whether a person recognizes an animal.

### Paired comparisons

| Matched minus control | Mean SSIM change | 95% interval | Photos with higher matched SSIM |
| --- | ---: | ---: | ---: |
| Rotated grid, primary comparison | +0.1492 | +0.1419 to +0.1564 | 96 of 96 |
| Fixed shuffle | +0.3780 | +0.3685 to +0.3866 | 96 of 96 |
| Brightness alone | −0.0119 | −0.0154 to −0.0094 | 0 of 96 |

Before scoring we set a practical threshold of +0.02 SSIM with a positive lower interval bound. We resampled whole photos in pairs across methods, separately within the 48 dogs and 48 cats, for 5,000 bootstrap draws with seed 726. Intervals describe sampling variation within this panel. Rotation is the most informative control because it preserves which tiles touch. One fixed shuffle is a rough reference. It also changes the neighbors.

We checked mean tile correlation, template recovery and contrast relative to a clean tile. None dropped by more than our respective thresholds of 0.01, 0.01 and 0.03 across the matched-minus-control comparisons. Results depend on the gallery, crop, blend, browser and viewing scale. The earlier [notebook](../../notebook/mewsaic.ipynb) used a different panel and an approximation. These numerical tests do not establish preferences, donations, equal attention or real shelter outcomes.

## Reproduce locally

Use Python 3.12 and a local installation of Google Chrome. We ran Chrome 159.0.8154.113 on macOS. Browser rendering and JPEG encoding can vary. From the repository root, the following runs four synthetic examples and compares the matched JPEGs byte for byte with the studio export path.

```sh
python -m pip install numpy==2.5.5 scikit-image==0.26.0 playwright==1.66.1
python study/ablation/evaluate.py
```

For the full test, use your own authorized local copy of the PetFinder.my Adoption Prediction files provided for [AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data). The root directory contains test/test.csv and test_images/. No training labels are needed.

```sh
python study/ablation/evaluate.py --root /path/to/petfinder-adoption-prediction --output my-results.json
```

[Panel selection](panel.py) reconstructs and excludes the two earlier test panels of 192 and 64 rescuer accounts. It takes the first photo from a single-animal listing with a positive photo count, sampling in salted hash order and using each account once. We checked the 96 accounts and file hashes against all earlier local panels. The selection does not guarantee that two different accounts never photographed the same animal.

[Browser code](instrument.mjs) runs on an intercepted local page. [The evaluator](evaluate.py) checks each quota, independently verifies [brightness order](../../site/brightness.mjs), checks the [deployed layout](../../site/matcher.mjs) against the studio and verifies both neighbor counts after rotation. It keeps the private photos and exports in memory and writes only aggregate scores and synthetic control hashes. The gallery is fictional. Competition photos are used only for validation.
