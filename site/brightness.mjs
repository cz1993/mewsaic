// Brightness control. Ignore the supplied production matcher.
export function place(rgb, palette, assign) {
  function rank(rows) {
    const light = rows.map(([red, green, blue]) => 299*red + 587*green + 114*blue);
    return Array.from(light.keys()).sort((a, b) => light[a] - light[b] || a - b);
  }

  const cells = rank(rgb);
  const profiles = rank(palette);
  const result = new Array(2304);
  for (let k = 0; k < cells.length; k++) {
    result[cells[k]] = profiles[Math.floor(k / 36)];
  }
  return result;
}
