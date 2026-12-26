// Mewsaic placement v1. Stable sort, then local search with an exact tile quota.
export function assign(rgb, atlas) {
  const tone = c => 299*c[0] + 587*c[1] + 114*c[2];
  const ranks = colors => colors.map((_, i) => i)
    .sort((i, j) => tone(colors[i]) - tone(colors[j]) || i - j);
  const order = ranks(rgb), tiles = ranks(atlas);
  const ids = new Array(2304);
  for (let k = 0; k < 2304; k++) ids[order[k]] = tiles[Math.floor(k * atlas.length / 2304)];

  // hist[i][t] counts the neighbors of i currently assigned tile t.
  const hist = ids.map(() => new Uint8Array(atlas.length));
  const around = ids.map((_, i) => {
    const neighbors = [i-48, i+48, i-1, i+1].filter(p =>
      p >= 0 && p < 2304 && (Math.abs(p-i) === 48 || (p/48|0) === (i/48|0)));
    for (const p of neighbors) hist[p][ids[i]]++;
    return neighbors;
  });

  // Search in rank space with offsets spanning several tile quotas.
  let jumps = [41, -23, 79, -61, 151, -127, 263, -227, 389, -353];
  for (let step = 0; step < 8; step++) {
    for (let pos = 0; pos < 2304; pos++) {
      const k = step % 2 === 0 ? pos : 2303 - pos;
      const i = order[k], a = ids[i], target = rgb[i], tile = atlas[a];
      let best = 0, dest = -1;
      for (const off of jumps) {
        const h = k + off;
        if (h < 0 || h >= 2304) continue;
        const j = order[h], d = ids[j];
        if (a === d || around[i].includes(j)) continue;
        const other = rgb[j], alt = atlas[d];
        // Half the drop in squared RGB error, plus a reward for each repeat removed.
        const gain = (target[0]-other[0])*(alt[0]-tile[0])
                   + (target[1]-other[1])*(alt[1]-tile[1])
                   + (target[2]-other[2])*(alt[2]-tile[2]);
        const repeats = hist[i][a] + hist[j][d] - hist[i][d] - hist[j][a];
        const score = gain + 2700 * repeats;
        if (score > best) { best = score; dest = j; }
      }
      if (dest >= 0) {
        const d = ids[dest];
        ids[i] = d;
        ids[dest] = a;
        for (const p of around[i]) { hist[p][a]--; hist[p][d]++; }
        for (const p of around[dest]) { hist[p][d]--; hist[p][a]++; }
      }
    }
    jumps = jumps.map(off => -off + 7*(step+1));
  }
  return ids;
}
