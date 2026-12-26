// Scale the complete photo once. Both the preview and final crop use these pixels.
export function fit(canvas,img,paint=matte){
  const n=canvas.width, ctx=canvas.getContext('2d',{willReadFrequently:true})
  const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height
  const scale=n/Math.max(width,height)
  const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale))
  const x=Math.floor((n-w)/2), y=Math.floor((n-h)/2)
  ctx.save()
  ctx.fillStyle='#fff';ctx.fillRect(0,0,n,n)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,0,0,width,height,x,y,w,h)
  ctx.restore()
  const box={x,y,w,h}
  paint(canvas,box)
  return box
}
// Extend only the edge colors. Widen the blur and reduce local contrast
// further into each margin, without repeating or reflecting the photograph.
export function matte(canvas, box) {
  const {x,y,w,h} = box;
  const n = canvas.width;
  if (w === n && h === n) return;
  const ctx = canvas.getContext('2d');
  const horizontal = w === n;
  const start = horizontal ? y : x;
  const end = start + (horizontal ? h : w);
  const depth = Math.min(5, end-start);

  function band(leading, width) {
    if (!width) return;
    const edge = leading ? start : end-depth;
    const pixels = horizontal
      ? ctx.getImageData(0,edge,n,depth).data
      : ctx.getImageData(edge,0,depth,n).data;

    // Prefix sums of a narrow strip let each wider blur take constant time.
    const red = new Uint32Array(n+1);
    const green = new Uint32Array(n+1);
    const blue = new Uint32Array(n+1);
    for (let i=0; i<n; i++) {
      let r=red[i], g=green[i], b=blue[i];
      for (let j=0; j<depth; j++) {
        const k = 4*(horizontal ? j*n+i : i*depth+j);
        r += pixels[k]; g += pixels[k+1]; b += pixels[k+2];
      }
      red[i+1]=r; green[i+1]=g; blue[i+1]=b;
    }

    const image = ctx.createImageData(horizontal ? n : width, horizontal ? width : n);
    const out = image.data;
    for (let d=0; d<width; d++) {
      const radius = 4+d;
      const local = Math.exp(-3*d/n);
      const global = (1-local)/(depth*n);
      const r = global*red[n], g = global*green[n], b = global*blue[n];
      const t = leading ? width-1-d : d;
      let k = 4*(horizontal ? t*n : t);
      const stride = horizontal ? 4 : width*4;
      for (let i=0; i<n; i++, k+=stride) {
        const lo = Math.max(0,i-radius), hi = Math.min(n,i+radius+1);
        const gain = local/(depth*(hi-lo));
        out[k]   = r + gain*(red[hi]-red[lo]);
        out[k+1] = g + gain*(green[hi]-green[lo]);
        out[k+2] = b + gain*(blue[hi]-blue[lo]);
        out[k+3] = 255;
      }
    }
    // putImageData ignores transform, clipping, alpha and compositing.
    const offset = leading ? 0 : end;
    ctx.putImageData(image, horizontal ? 0 : offset, horizontal ? offset : 0);
  }
  band(true, start);
  band(false, n-end);
}
