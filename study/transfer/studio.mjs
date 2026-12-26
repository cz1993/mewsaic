// The studio's submitted placement. Keep the exact production tie handling.
export function place(rgb, palette, assign, refine) {
  return assign(rgb, palette);
}

// Scan from left to right, counting each undirected edge at its later endpoint.
export function audit(ids) {
  if (!Array.isArray(ids) || ids.length !== 2304) throw new RangeError('Expected a 48 × 48 grid');
  const counts = new Uint16Array(64);
  let sides = 0, diagonal = 0, badWindows = 0;
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i], x = i % 48;
    if (!Number.isInteger(id) || id < 0 || id > 63) throw new RangeError('Invalid profile ID');
    counts[id]++;
    if (x > 0 && id === ids[i-1]) sides++;
    if (i < 48) continue;
    if (id === ids[i-48]) sides++;
    if (x < 47 && id === ids[i-47]) diagonal++;
    if (x === 0) continue;
    if (id === ids[i-49]) diagonal++;
    // One window ends here. Count it only once even if several pairs match.
    const a = ids[i-49], b = ids[i-48], c = ids[i-1];
    if (a === b || a === c || a === id || b === c || b === id || c === id) badWindows++;
  }
  if (counts.some(n => n !== 36)) throw new RangeError('Each profile must occupy 36 tiles');
  return {sides, diagonal, badWindows};
}
