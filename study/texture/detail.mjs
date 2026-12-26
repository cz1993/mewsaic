// Build one detail layer for each distinct gallery tile, at the actual crop.
// The local average is confined to the tile so another face cannot bleed in.
function relief(pixels, size) {
  const count = size * size, stride = size + 1;
  const table = new Float64Array(stride * stride);
  const detail = new Float32Array(count * 4);
  const mean = [0, 0, 0], offset = [0, 0, 0];
  let before = 0, after = 0;
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < size; y++) {
      let row = 0;
      for (let x = 0; x < size; x++) {
        row += pixels[4 * (y * size + x) + c];
        table[(y+1)*stride+x+1] = table[y*stride+x+1] + row;
      }
    }
    mean[c] = table[table.length - 1] / count;
    for (let y = 0; y < size; y++) {
      const t = Math.max(0, y-8), b = Math.min(size, y+9);
      for (let x = 0; x < size; x++) {
        const l = Math.max(0, x-8), r = Math.min(size, x+9);
        const sum = table[b*stride+r] - table[b*stride+l] - table[t*stride+r] + table[t*stride+l];
        const i = 4 * (y*size + x) + c, base = pixels[i] - mean[c];
        detail[i] = base + .5 * (pixels[i] - sum/((r-l)*(b-t)));
        offset[c] += detail[i];
        before += base * base;
      }
    }
    offset[c] /= count;
    for (let i = c; i < detail.length; i += 4) {
      detail[i] -= offset[c];
      after += detail[i] * detail[i];
    }
  }
  const gain = after ? .52 * Math.sqrt(before / after) : 0;
  for (let c = 0; c < 3; c++) for (let i = c; i < detail.length; i += 4) {
    detail[i] = .15 * mean[c] + gain * detail[i];
  }
  return detail;
}

export function render(canvas, source, atlas, plan, draw) {
  const n = canvas.width, size = n/48;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  draw(canvas, source, atlas, plan, 0);
  const cached = new Map();
  plan.ids.forEach((id, p) => {
    if (cached.has(id)) return;
    const tile = ctx.getImageData((p%48)*size, Math.floor(p/48)*size, size, size);
    cached.set(id, relief(tile.data, size));
  });
  ctx.drawImage(source, 0, 0, n, n);
  const image = ctx.getImageData(0, 0, n, n), out = image.data;
  for (let p = 0; p < plan.ids.length; p++) {
    const face = cached.get(plan.ids[p]), rgb = plan.rgb[p];
    const r = .37*rgb[0], g = .37*rgb[1], b = .37*rgb[2];
    const start = 4*size*(Math.floor(p/48)*n + p%48);
    let k = 0;
    for (let y = 0; y < size; y++) {
      let i = start + 4*y*n;
      for (let x = 0; x < size; x++, i += 4, k += 4) {
        out[i]   = .48*out[i]   + r + face[k];
        out[i+1] = .48*out[i+1] + g + face[k+1];
        out[i+2] = .48*out[i+2] + b + face[k+2];
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
