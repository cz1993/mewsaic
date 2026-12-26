# Keep both pets in the picture

[Open the studio](https://mewsaic-studio.ci-zhu.workers.dev/) and choose a rectangular photo. **Fill square** lets you zoom, drag and use the arrow keys to frame a close-up. **Whole photo** keeps the entire scene and fills the margins with softened colors from its edges. Switch back to recover your previous crop. Reset returns to the center at the original zoom. All of this runs on the device.

A square crop of a 16:9 photo keeps only 56.25% of its area. Moving the square cannot bring both far ends into view. Fitting the whole photo makes the subject smaller, especially in a panorama. Neither mode can recover missing detail.

## Comparing two ways to fill the margins

We used one first photo from each of 48 [PetFinder.my Adoption Prediction](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) test listings with more than one animal listed, half dog and half cat. All came from different rescuer accounts outside the earlier test panels. Listing quantity does not tell us how many animals actually appear in a picture. We recorded geometry and image measurements. We did not identify faces or measure viewer preferences.

At minimum zoom a square crop retained **75.8% of the frame on average**. Eight photos were already square. The remaining 40 had margins in Whole photo mode. Each method received the same scaled image. We checked every pixel inside the photo rectangle before placing tiles. Neither changed any of those pixels.

- The [flat border](uniform.mjs) uses the photo’s average red, green and blue values.
- The [soft border](../../site/framing.mjs) samples a strip up to five pixels deep along each edge. The farther it travels from the photograph, the wider the averaging window becomes. The colors gradually approach the average of that edge. The algorithm draws no new faces.

We ran the same 64-pet matcher, 53% overlay and 3,072-pixel JPEG export at quality 0.96 for both. Measurements use decoded downloads.

| Browser | Mean boundary step, flat → soft ↓ | Relative reduction | In-photo SSIM, flat → soft ↑ |
| --- | ---: | ---: | ---: |
| Chrome 159 | 48.34 → 10.53 | 78.2% | 0.6642 → 0.6740 |
| WebKit 27.2 | 48.38 → 10.46 | 78.4% | 0.6640 → 0.6745 |

For the boundary step, we averaged luma over 16 × 16 blocks of the JPEG, giving a 192 × 192 grid on a 0–255 scale. We measured the absolute jump between the two neighboring rows or columns across each margin boundary, snapping to the nearest grid line. Each photo contributes one mean across its two boundaries. The test requires at least 12 source pixels of margin on each side of the 1,152-pixel canvas. All 40 non-square photos qualified, with 20 per species.

The soft border reduced the step on all 40 measured photos in both browsers. Mean reductions were 37.81 levels in Chrome and 37.91 in WebKit. Paired 95% bootstrap intervals were 32.71–42.67 and 32.79–42.82, respectively, using 5,000 draws within species with seed 926. The browsers used the same photos on the same Mac. The intervals describe photo sampling variation only.

We checked structural similarity inside the photo on all 48 inputs, using only grid cells wholly inside its rectangle. Full-frame geometry stays fixed, but different margins can change which rescue tiles the matcher places inside the picture. The soft border cleared our criteria of a greater than 15% reduction with a positive lower bound, at most 0.02 mean SSIM loss and less than 25 ms at the 95th percentile for border drawing alone. Performance varies by device. A smaller brightness jump can still leave distracting colors or bands, especially if the input has its own frame.

## Reproduce locally

Use Python 3.12, Chrome and your own authorized copy of the competition files. The directory passed to the script contains test/test.csv and test_images/. The [panel code](panel.py) reconstructs the previous three test selections and excludes their accounts before selecting the new panel. [The instrument](instrument.mjs) runs in a browser with local requests intercepted. It uses the deployed renderer and writes no photographs. From the repository root run the following.

```sh
python -m pip install numpy==2.5.5 scikit-image==0.26.0 playwright==1.66.1
python study/framing/evaluate.py --root /path/to/petfinder-adoption-prediction
```

For the WebKit check use an installed Playwright WebKit build and add `--engine webkit`. Browser and codec versions can affect the values. For a check without competition files, run `python tests/connection.py` with Chrome. It uses synthetic assets to test switching, resetting, a missing helper and an interrupted photo choice.
