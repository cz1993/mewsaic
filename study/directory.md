# Which pets do visitors see first?

[Browse the 64 fictional profiles](https://mewsaic-studio.ci-zhu.workers.dev/#stories) · [Directory code](../site/stories.mjs) · [Run the checks](../tests/directory.mjs)

A pet can have 36 tiles in a mosaic and still be hard to find. The original studio opened one story at a time. Following the **Next** button to a particular animal could take another 63 presses. A direct tap on any tile still works. Now you can also open **Meet the pets**, scroll or search by name, and select any animal. The dots on each profile mark its actual positions in the portrait. Neither search nor story views determine where gifts go.

## How the first eight are chosen

This demo gallery is an eight-by-eight sheet, with cats and dogs in alternating columns. Upper rows tend to have darker photos. If we simply start at a different pet each time and read across the sheet, the first eight choices come from at most two rows. The next visitor gets a different starting face but much the same pattern.

Instead, each block of eight visits all eight rows and columns. We vary the starting row and column once per page load and keep that order while browsing. We test every possible start. The table describes the **unfiltered list**. A small screen can show fewer than eight faces at once.

| Across 64 possible starts | Circular order | Studio directory |
|---|---:|---:|
| Pets that can appear first | 64 | 64 |
| Times each pet appears in the first eight | 8 | 8 |
| Cats and dogs in the first eight | 4 each | 4 each |
| Mean gallery rows among the first eight | 1.875 | 8 |
| Mean brightness span among the first eight, on a 0–255 scale | 53.31 | 176.75 |

Brightness span is the difference between the lightest and darkest profile means, weighted by 0.299 red, 0.587 green and 0.114 blue. Because the test covers every start, these are exact summaries for this sheet. Run the following from the repository root with Node to check them.

```sh
node tests/directory.mjs
```

Every pet has the same chance of each position on a fresh page. Individual visits are independent, so a small number of visits may be uneven. We did not measure who reads a story, who gives or how much they give. No visitor history or tracking identifier is required.

This ordering depends on the [fictional gallery](../ASSETS.md). A shelter using different photos would need its own roster, explicit species labels, permission for downloadable images, and a fresh check of the ordering. Color and position tell us nothing about an animal’s needs. Gifts in the demo remain simulated and pooled.
