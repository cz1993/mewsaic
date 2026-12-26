// Repair side and corner collisions while preserving all 64 tile counts.
export function refine(rgb, palette, seed) {
  const ids = new Array(2304);
  const near = new Uint8Array(2304 * 64);

  // near[64*i + t] counts neighbors of position i that use tile t.
  function set(i, next) {
    const row = Math.floor(i / 48), col = i % 48;
    for (let y = Math.max(0, row-1); y <= Math.min(47, row+1); y++) {
      for (let x = Math.max(0, col-1); x <= Math.min(47, col+1); x++) {
        if (x === col && y === row) continue;
        const base = 64 * (48*y + x);
        if (ids[i] !== undefined) near[base + ids[i]]--;
        near[base + next]++;
      }
    }
    ids[i] = next;
  }
  for (let i = 0; i < ids.length; i++) set(i, seed[i]);

  const tone = c => 299*c[0] + 587*c[1] + 114*c[2];
  const light = rgb.map(tone), tones = palette.map(tone);

  // Precompute each color error once, including for immutable input rows.
  const cost = new Int32Array(2304 * 64);
  for (let i = 0; i < 2304; i++) {
    const p = rgb[i];
    for (let a = 0; a < 64; a++) {
      const t = palette[a];
      cost[64*i+a] = (p[0]-t[0])**2 + (p[1]-t[1])**2 + (p[2]-t[2])**2;
    }
  }

  // Pass 1 chooses the least costly safe swap for each remaining conflict.
  // Pass 2 accepts only RGB improvements that preserve or improve luma error.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 2304; i++) {
      const a = ids[i], old = cost[64*i+a];
      if (!pass && !near[64*i+a]) continue;
      let best = pass ? 0 : -Infinity, dest = -1;
      for (let j = 0; j < 2304; j++) {
        const b = ids[j];
        if (a === b) continue;
        const gain = old + cost[64*j+b] - cost[64*i+b] - cost[64*j+a];
        if (gain <= best) continue;
        if (pass && (light[i]-light[j])*(tones[b]-tones[a]) < 0) continue;
        // When the endpoints touch, their old colors both leave that edge.
        const atI = near[64*i+b], atJ = near[64*j+a];
        if (atI || atJ) {
          if (atI !== 1 || atJ !== 1) continue;
          if (Math.abs(i-j) > 49 || Math.abs(i%48-j%48) > 1) continue;
        }
        best = gain;
        dest = j;
      }
      if (dest >= 0) {
        set(i, ids[dest]);
        set(dest, a);
      }
    }
  }
  return ids;
}
