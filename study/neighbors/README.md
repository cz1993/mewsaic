# Four different pets in every 2 × 2 block

[Open the comparison](https://mewsaic-studio.ci-zhu.workers.dev/#placement) and choose **Four faces**. Compare it with **Matched** on the same photo. To try your own picture, close the comparison, select a photo, then open **Behind the mosaic → Compare layouts on this photo**. The experiment runs on your device. Your saved portrait keeps the original layout from the [Kaggle notebook](https://www.kaggle.com/code/zhuci1993/my-rescue-mosaic-one-portrait-64-stories).

At a distance the mosaics look similar. Move closer. In the left column, the same animal sometimes appears diagonally across from itself. The two alternatives give each 2 × 2 block four different rescue profiles. Every animal still has exactly 36 tiles. Different animals can look very similar, especially in dark areas.

![Biscuit, a dog. Three layouts of the same portrait and their central 36 tiles. The original has 672 identical diagonal pairs. The alternatives have zero.](Biscuit.jpg)

[See Pip the cat at the same scale](Pip.jpg) · [View aggregate results and paired intervals](results.json) · [Read the earlier placement study](../ablation/)

**When the gallery changes.** In a [follow-up with historical rescue photos](../transfer/), the no-repeat rule held, but the original portrait came through less clearly than with the synthetic gallery. The advantage of changing the layout was small.

## What changed in the downloaded image?

We used 96 new photos from 96 rescuer accounts, half dogs and half cats. For each photo, we exported all three layouts through the same full-size JPEG renderer. The studio layout repeated a profile in **59,846 of 212,064** overlapping 2 × 2 blocks. Both alternatives brought that count to **zero**. No layout repeated a profile across a shared edge on this panel.

| Layout | Repeated diagonal pairs | Luma SSIM ↑ | Dogs | Cats | Tile RGB error ↓ | Template recovered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Studio | 15.99% | 0.6288 | 0.6347 | 0.6230 | 34.88 | 97.22% |
| RGB repair | 0% | 0.6266 | 0.6325 | 0.6206 | 34.97 | 97.19% |
| Tone groups, shown as Four faces | 0% | 0.6331 | 0.6391 | 0.6272 | 35.38 | 97.19% |

**Why preview tone groups?** Light and dark structure in the decoded file matched the source more closely on 91 of 96 photos. Mean SSIM increased by 0.00430, with a paired 95% interval of 0.00362 to 0.00507. The largest drop was 0.00130. RGB repair decreased mean SSIM by 0.00226, with an interval of −0.00257 to −0.00195. Tone groups beat RGB repair on that measure for all 96 photos.

**What did we give up?** Both methods increased tile color error on all 96 photos. Tone groups added 0.494 RGB levels on average and up to 1.361 on one photo. RGB repair added 0.085 on average. We measured color error before blending, using each tile’s average color. An image can improve in brightness structure and lose color precision at the same time. This small SSIM difference does not tell us which portrait a person prefers, how many stories they will read or whether they will donate.

## How it works

**[Tone groups](../../site/luma.mjs).** Start with the darkest and lightest parts of the photo and alternate inward. At each cell, choose the first available profile from that end of the brightness ranking that none of its neighbors uses. Ties between equally bright photo cells use the studio assignment and position. If every remaining profile would repeat, move a safe earlier profile here and fill its old cell with one of the remaining profiles.

Why is there always a place to move it? A cell has at most eight neighbors. If all remaining profiles are blocked, at most 8 × 36 = 288 tiles remain. At least 1,008 cells on the same end of the ranking are already filled. At most 288 of those have a profile blocked at the new cell. At most 288 touch a copy of the profile waiting for a place. That leaves a safe cell, even if the two sets never overlap.

Next, split the grid by even or odd row and column into four sets. Cells in one set never touch. Within a set we can trade two profiles between eligible cells without changing their counts or introducing a repeat. Three passes consider profiles up to ten ranks apart and favor local light and dark differences resembling the photo. Each target includes 65% of the neighbors’ average brightness residual. The objective also weights squared RGB error by 0.18.

**[RGB repair](rgb.mjs).** Start from the [studio assignment](../../site/matcher.mjs). For each conflict, use the safe swap with the lowest color cost. One sweep removes the conflicts. For any offending cell, at most 36 positions share its profile, 288 use a profile touching it and 288 touch its profile. Even excluding all three groups leaves at least 1,692 safe partners among the 2,304 cells. A second sweep accepts only swaps that improve RGB error without increasing squared brightness error. Neither method guarantees the best possible picture.

## How we tested it

- [Panel selection](panel.py) uses the first image from single-animal listings with a positive photo count in the authorized [competition files](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data). It excludes the earlier panels by rescuer account. We also checked for duplicate file hashes against all earlier local panels. Different accounts could photograph the same animal. We publish only synthetic examples and group measurements.
- [The evaluator](evaluate.py) reuses the [placement study](../ablation/evaluate.py) and [studio renderer](../../site/render.mjs). Each centered 1,152 px square uses the same synthetic gallery and 53% photo layer. We decoded the 3,072 px JPEG at quality 0.96 and measured luma SSIM at 192 px. Template recovery chooses the strongest normalized correlation against the 64 clean tile templates at 16 px per tile. RGB error is the root mean square over all 6,912 pre-blend channel differences on a 0–255 scale.
- We checked all 4,512 shared edges, 4,418 diagonal pairs and 2,209 overlapping squares per photo, without wrapping. We resampled whole photos in pairs within each species 5,000 times with seed 1326. The intervals describe sampling uncertainty on this panel. Reversing method order reproduced every quality measurement. All four studio control JPEGs matched the reference exports byte for byte.
- We required exact quotas, no repeats, mean RGB error increase ≤1, SSIM decrease ≤0.005, template recovery loss ≤1 percentage point and 95th percentile extra computation under 200 ms. Both passed. We chose the higher mean SSIM for the optional preview. In Chrome on one Mac, the first run took about 7.6 ms at the 95th percentile for tone groups and 20.2 ms for RGB repair, excluding the initial match, rendering and encoding. Phones may differ.

## Reproduce locally

Run from the repository root with Node, Python 3.12 and Google Chrome installed. The first three commands use only synthetic examples. We used Node 26.5.0 and Chrome 159.0.8154.113. Browser image processing can change the exact scores.

```sh
node study/neighbors/stress.mjs
python -m pip install numpy==2.5.5 scikit-image==0.26.0 playwright==1.66.1
python study/neighbors/evaluate.py
python study/neighbors/evaluate.py --root /path/to/petfinder-adoption-prediction --output my-results.json
python study/neighbors/evaluate.py --root /path/to/petfinder-adoption-prediction --reverse --output reverse.json
```

The last two commands require your own authorized local test/test.csv and test_images/ under the supplied root. The browser reads only intercepted local resources. Timing varies from run to run.

To try all four synthetic examples, run `python -m http.server 8026 --bind 127.0.0.1` from the repository root and open [the comparison page](http://127.0.0.1:8026/study/neighbors/examples.html). The screenshots above show the full canvas and its center before JPEG encoding. The table uses decoded JPEGs from the separate validation panel.
