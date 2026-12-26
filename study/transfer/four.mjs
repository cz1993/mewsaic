// Keep both stages identical to the public Four faces comparison.
export function place(rgb, palette, assign, refine) {
  return refine(rgb, palette, assign(rgb, palette));
}

export function audit(ids) {
  if (!Array.isArray(ids) || ids.length !== 2304) throw new RangeError('Expected a 48 × 48 grid');
  const counts = new Uint16Array(64);
  for (const id of ids) {
    if (!Number.isInteger(id) || id < 0 || id >= 64) throw new RangeError('Invalid profile ID');
    counts[id]++;
  }
  if (counts.some(n => n !== 36)) throw new RangeError('Expected 36 copies of each profile');

  let sides = 0, diagonal = 0, badWindows = 0;
  for (let y = 0; y < 47; y++) for (let x = 0; x < 47; x++) {
    const i = 48*y + x;
    const a = ids[i], b = ids[i+1], c = ids[i+48], d = ids[i+49];
    // Own top and left edges, plus bottom and right only on the perimeter.
    sides += (a === b) + (a === c);
    if (y === 46 && c === d) sides++;
    if (x === 46 && b === d) sides++;
    diagonal += (a === d) + (b === c);
    if (a === b || a === c || a === d || b === c || b === d || c === d) badWindows++;
  }
  return {sides, diagonal, badWindows};
}
