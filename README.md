# My Rescue Mosaic

*I chose you. Together, we can help them.*

[Make a portrait](https://mewsaic-studio.ci-zhu.workers.dev/) · [Try a smaller shelter gallery](https://mewsaic-studio.ci-zhu.workers.dev/shelter/) · [Reproduce the study on Kaggle](https://www.kaggle.com/code/zhuci1993/my-rescue-mosaic-one-portrait-64-stories)

One favorite pet photo becomes a downloadable mosaic made of 64 rescue animals. Tap a tile to learn about that animal. Try a gift, save a 3,072 × 3,072 JPEG, and optionally reverse the gift. The English and Bahasa Melayu demo works without a login. All gallery animals and the shelter are fictional. **No money moves.**

![My Rescue Mosaic with a sample dog and cat](preview.png)

## A first step for a smaller shelter

Only 12 of 4,154 rescuer accounts with a qualifying listing in the historical training file had 64 or more such listings. At four, 501 accounts met the threshold. Historical listings are an imperfect indication of a current, permissioned gallery.

The [shelter preview](https://mewsaic-studio.ci-zhu.workers.dev/shelter/) lets a team explore 4–64 images **before** committing to a campaign. Try a sample, tap an animal to highlight its tiles and switch to the unblended view. For your own test, choose multiple photos together. Use one per animal and only images you have permission to include in a downloadable keepsake. The preview works in browser memory, makes a 1,536 px proof and resets on reload. It does not publish your gallery or collect payments. The [separate transfer study](study/README.md) includes source, aggregate evidence and an offline reproduction command.

Use the [funding scenario](https://mewsaic-studio.ci-zhu.workers.dev/shelter/#funding) to test whether portrait gifts could replace existing donations. For example, ten RM15 gifts leave RM110.50 after fees and reserve. If four replace existing RM30 gifts, RM112.40 of other net receipts disappear, so the change is **−RM1.90**. This is a sensitivity check. Real demand, displacement and refund rates are unknown.

## Try it locally

Use Node 24 or later with npm. From this directory run the following commands. The local worker uses local SQLite storage. No account credentials, API keys, external font requests or model services are needed to run it.

```sh
node tests/ledger.mjs
node tests/placement.mjs
node tests/shelter.mjs
npx --yes wrangler@4.177.0 dev --local
```

Choose your own JPG, PNG or WebP, or try one of the four samples. Drag and zoom in the crop dialog. Tap the mosaic to identify a tile, then use the arrow keys and Enter with the image focused. Compare the original, cycle through stories and check the calculator at zero and ten gifts. Try RM15, RM30 or RM60. Save the JPEG before changing the photo. No payment details are requested.

### Slow connections

The rescue gallery must load before a photo can be cropped. The sample photos load separately. If only the samples fail, you can still choose a photo. Use **Try again** to restore the missing gallery or examples. A late sample will never replace your portrait.

You can close and reopen checkout while the simulated gift or its reversal is pending. If confirmation is lost, retry the same order. The amount is locked until the response arrives or you change photos. As with all demo receipts, save your file before switching portraits or leaving the page.

With Python Playwright and Chrome available, run `python tests/connection.py` to test these cases offline. Use `python tests/connection.py --webkit` with Playwright WebKit. The test reads the local site files and intercepts every demo request.

## How it works

The browser takes a square crop, averages the RGB channels in 2,304 patches and sorts these colors and the gallery by brightness. Assigning 36 positions per portrait guarantees equal area. Eight passes swap non-neighboring tiles when the combined color and repetition objective improves. No upload or pretrained model is involved. In the display, 53% of the original restores detail. The lens reveals the actual underlying tile selection. This is computational photography and optimization. The only calibration inputs are historical competition photos and a synthetic gallery.

The [notebook](notebook/mewsaic.ipynb) implements the baselines, the competing checkerboard algorithm, the deployed algorithm and the economic scenarios. Run it offline in a Kaggle CPU notebook with the AI Fur Good data attached. It exports the same matcher.mjs and atlas.mjs as the site. For local execution use Python 3.12 with numpy, pandas, pillow, scikit-image, matplotlib, ipykernel and Jupyter. Place authorized adoption files under data/raw/petfinder-adoption-prediction with the original directory structure. The sampling procedure is in the notebook. No restricted photos are included in this repository. Run `python tests/parity.py` for a synthetic cross-runtime test using Node and Python.

## What the test found

One photo per rescuer, 96 for development and 192 for evaluation. The holdout deliberately includes 96 cats and 96 dogs. All 64 gallery profiles appear 36 times in each quota-constrained result. Mean per-photo RGB RMSE measures the original patch means before blending. The composite adds 50 times the fraction of repeated horizontal and vertical pairs. SSIM uses a coarse 192 px approximation of the blended preview.

| Approach | RGB RMSE ↓ | Repeated sides ↓ | Repeated diagonals ↓ | Animals per image | Blended SSIM ↑ |
|---|---:|---:|---:|---:|---:|
| Nearest color |12.70|44.60%|37.44%|50.30|0.685|
| Shuffle with quotas |86.70|1.33%|1.11%|64|0.257|
| Brightness sort |36.99|15.60%|10.99%|64|0.654|
| Swaps, deployed |35.83|0%|15.31%|64|0.644|
| Checkerboard |36.04|0%|4.07%|64|0.639|

The average improvement in composite loss over brightness sort was 8.95 points with a 95% paired bootstrap interval of 8.64–9.27. The algorithm eliminated side repeats on these photos. Diagonals got worse, SSIM fell by 0.010 versus brightness sort and very dark or bright subjects can lose contrast. No effect on donations has been measured.

## Fund flow, privacy and limits

A real deployment would ask a verified shelter to supply 64 photos licensed for download, their stories and permission to include them in keepsakes. The shelter would receive funds directly in its own merchant account. The entire pool supports care. Clicks and placement never earn money. Rotate only with consent and a process to remove withdrawn images. Rebuild the palette, alignment, stories and notebook features and repeat the evaluation for each new gallery.

The browser sends a random UUID and an integer amount in sen to a same-origin Worker. No photos or card data enter the ledger. The network provider necessarily handles request metadata such as IP addresses. An approximate per-location rate limit of 15 requests per minute per IP and a second quota of 90 new orders per minute across the demo protect storage. A single SQLite Durable Object applies atomic checks, ignores duplicate events, rejects price changes and prevents replay after reversal within the retention window. Rows older than 24 hours are removed on the next valid transaction. Demo references authorize simulated reversals, so keep them private. The client can render its own JPEG. This is an honor-based thank-you, with no DRM or claim of payment enforcement.

**Before accepting real payments** remove the simulation routes. Use a shelter-owned hosted checkout with authenticated merchant onboarding, server-set prices, signed provider events, persistent event IDs, refund and dispute reconciliation, consent review, access controls, audit logs and monitoring. Never treat a browser callback as settled income. Retain an ordinary donation path. Pilot against that path with net settled funds per randomized visitor as the primary measure.

At 1,000 visitors and ten RM15 gifts, modeled gross is RM150. [Domestic card fees](https://stripe.com/en-my/pricing) of 3% plus RM1 leave RM135.50. With [free-tier hosting](https://developers.cloudflare.com/workers/platform/pricing/) and local processing, a separate RM25 monthly operating reserve leaves RM110.50. This excludes human time, tax, refunds and disputes. There is no observed conversion rate. A host exceeding free allocations should reprice using actual usage.

## Deployment and credits

The public site runs on Cloudflare Workers with a SQLite Durable Object and a rate limit binding. To deploy a separate demonstration, choose an unused name and rate-limit namespace in wrangler.json, verify billing and account settings, and use Wrangler's deploy command. Keep the demo warning visible. The Worker serves only site/. Original PNG contact sheets are retained for feature extraction and excluded from hosting.

[Asset sources and prompts](ASSETS.md) · [MIT license for original code](LICENSE) · [CC BY 4.0 for documentation](https://creativecommons.org/licenses/by/4.0/). PetFinder.my supplied the validation data under its competition terms. No live PetFinder.my site or API is used. Codex assisted in development.
