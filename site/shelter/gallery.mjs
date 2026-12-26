// Stable brightness allocation and local color swaps with weighted edge counts.
export function assign(rgb, atlas) {
  const tone = c => 299*c[0] + 587*c[1] + 114*c[2];
  const rank = colors => colors.map((_, i) => i)
    .sort((a, b) => tone(colors[a]) - tone(colors[b]) || a - b);
  const order = rank(rgb), tiles = rank(atlas), n = atlas.length;
  const ids = new Array(2304);
  let error = 0;
  for (let k = 0; k < 2304; k++) {
    const i = order[k], t = tiles[Math.floor(k*n/2304)];
    ids[i] = t;
    for (let c = 0; c < 3; c++) error += (rgb[i][c] - atlas[t][c]) ** 2;
  }
  const initial = Math.sqrt(error/6912);
  // 15.3 is roughly 6912 channels times 10 loss units divided by 4512 sides.
  const allowed = (initial + 2.95) ** 2 * 6912;
  const maxPenalty = Math.max(1, Math.round(15.3 * initial));

  // Histograms count a neighboring duplicate five times for a side, once for a corner.
  const hist = new Uint8Array(2304*n);
  const around = ids.map((_, i) => {
    const row = Math.floor(i/48), col = i%48, edges = [];
    for (let y = Math.max(0, row-1); y <= Math.min(47, row+1); y++) {
      for (let x = Math.max(0, col-1); x <= Math.min(47, col+1); x++) {
        if (x === col && y === row) continue;
        const weight = x === col || y === row ? 5 : 1;
        edges.push((48*y + x)*n, weight);
      }
    }
    return edges;
  });
  function update(i, a, b) {
    const edges = around[i];
    for (let k = 0; k < edges.length; k += 2) {
      const at = edges[k], weight = edges[k+1];
      if (a >= 0) hist[at+a] -= weight;
      hist[at+b] += weight;
    }
    ids[i] = b;
  }
  for (let i = 0; i < 2304; i++) update(i, -1, ids[i]);

  // Start with color only. Increase the reward for removing repeats gradually.
  const stride = Math.max(1, 8/n);
  let jumps = [41, -23, 79, -61, 151, -127, 263, -227, 389, -353].map(d => Math.round(d*stride));
  for (let pass = 0; pass < 10; pass++) {
    const penalty = Math.round(maxPenalty * (pass / 9));
    for (let pos = 0; pos < 2304; pos++) {
      const k = pass%2 ? 2303-pos : pos;
      const i = order[k], a = ids[i], p = rgb[i], t = atlas[a];
      let best = 0, dest = -1, win = 0;
      for (const jump of jumps) {
        const h = k + jump;
        if (h < 0 || h >= 2304) continue;
        const j = order[h], b = ids[j];
        if (a === b) continue;
        if (Math.abs(i-j) <= 49 && Math.abs(i%48-j%48) <= 1) continue;
        const q = rgb[j], u = atlas[b];
        // Half the drop in total squared RGB error. Never exceed the color budget.
        const gain = (p[0]-q[0])*(u[0]-t[0]) + (p[1]-q[1])*(u[1]-t[1]) + (p[2]-q[2])*(u[2]-t[2]);
        if (error - 2*gain > allowed) continue;
        const saved = hist[i*n+a] + hist[j*n+b] - hist[i*n+b] - hist[j*n+a];
        const score = gain + penalty * saved;
        if (score > best) { best = score; dest = j; win = gain; }
      }
      if (dest >= 0) {
        const b = ids[dest];
        update(i, a, b);
        update(dest, b, a);
        error -= 2*win;
      }
    }
    jumps = jumps.map(d => -d + 7*(pass+1));
  }
  return ids;
}
