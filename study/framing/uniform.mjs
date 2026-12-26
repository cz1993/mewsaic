// Fill only the two margins with the photo's rounded sRGB channel means.
export function matte(canvas, {x, y, w, h}) {
  const horizontal = w === canvas.width;
  const start = horizontal ? y : x;
  const end = start + (horizontal ? h : w);
  const size = horizontal ? canvas.height : canvas.width;
  if (start === 0 && end === size) return;

  const ctx = canvas.getContext('2d');
  const strip = 96;
  let r = 0, g = 0, b = 0;
  for (let row = 0; row < h; row += strip) {
    const pixels = ctx.getImageData(x, y + row, w, Math.min(strip, h - row)).data;
    for (let i = 0; i < pixels.length; i += 4) {
      r += pixels[i];
      g += pixels[i + 1];
      b += pixels[i + 2];
    }
  }
  const count = w * h;
  const color = [Math.round(r/count), Math.round(g/count), Math.round(b/count), 255];

  // Pixel writes bypass transforms, alpha and the clipping path without changing state.
  const band = ctx.createImageData(horizontal ? w : strip, horizontal ? strip : h);
  const data = band.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = color[0];
    data[i + 1] = color[1];
    data[i + 2] = color[2];
    data[i + 3] = 255;
  }
  function fill(from, to) {
    for (let p = from; p < to; p += strip) {
      const length = Math.min(strip, to - p);
      if (horizontal) ctx.putImageData(band, 0, p, 0, 0, w, length);
      else ctx.putImageData(band, p, 0, 0, 0, length, h);
    }
  }
  fill(0, start);
  fill(end, size);
}
