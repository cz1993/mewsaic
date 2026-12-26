// The intercepted study page serves the site modules and this file at one origin.
import {load, square, extract, draw, tile} from './render.mjs'
import {palette} from './atlas.mjs'
import {assign} from './matcher.mjs'

const original = await load('./assets/rescues.jpg')
const samples = await load('./assets/samples.jpg')
let atlas, colors, source, plan

// Use the same hundredth-level luma transport as the placement study.
function luma(canvas,n){
  const w=canvas.width,q=w/n,d=canvas.getContext('2d').getImageData(0,0,w,w).data
  if(!Number.isInteger(q)) throw Error('incorrect scale')
  const a=new Float64Array(n*n)
  for(let y=0,p=0;y<w;y++){
    const row=Math.floor(y/q)*n
    for(let x=0;x<w;x++,p+=4){
      if(d[p+3]!==255) throw Error('unexpected transparency')
      a[row+Math.floor(x/q)]+=299*d[p]+587*d[p+1]+114*d[p+2]
    }
  }
  const values=new Uint16Array(n*n)
  for(let i=0;i<values.length;i++)values[i]=Math.round(a[i]/(1000*q*q)*100)
  const bytes=new Uint8Array(values.buffer)
  let s=''
  for(let k=0;k<bytes.length;k+=16384)s+=String.fromCharCode(...bytes.subarray(k,k+16384))
  return btoa(s)
}

function centered(img, side) {
  const c = square(side), ctx = c.getContext('2d')
  const w = Math.min(img.width, img.height)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,side,side)
  ctx.drawImage(img, (img.width-w)/2, (img.height-w)/2, w,w, 0,0,side,side)
  return c
}

window.gallery = async function(images) {
  if (!images.length) {
    atlas = original
    colors = palette
  } else {
    if (images.length !== 64) throw Error('expected 64 profiles')
    atlas = square(8*150)
    const ctx = atlas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0,0,1200,1200)
    colors = []
    for (let i=0; i<64; i++) {
      const photo = centered(await load(images[i]),144)
      const d = photo.getContext('2d').getImageData(0,0,144,144).data
      const sum = [0,0,0]
      for (let k=0; k<d.length; k+=4) for (let j=0;j<3;j++) sum[j] += d[k+j]
      colors.push(sum.map(v=>Math.round(v/(144*144))))
      ctx.drawImage(photo,(i%8)*150+3,Math.floor(i/8)*150+3)
    }
  }
  colors.forEach(Object.freeze)
  Object.freeze(colors)
  const ref = square(512), ctx = ref.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  for (let t=0;t<64;t++) tile(ctx,atlas,t,(t%8)*64,Math.floor(t/8)*64,64)
  return {colors, ref:luma(ref,128)}
}

window.prepare = async function(input) {
  if (typeof input === 'number') {
    source = square(1152)
    const c = source.getContext('2d'), k = samples.width/2
    c.fillStyle = '#fff'
    c.fillRect(0,0,1152,1152)
    c.drawImage(samples,input%2*k+2,Math.floor(input/2)*k+2,k-4,k-4,0,0,1152,1152)
  } else {
    source = centered(await load(input),1152)
  }
  const rgb = extract(source)
  rgb.forEach(Object.freeze)
  Object.freeze(rgb)
  const ids = Object.freeze(assign(rgb, colors))
  plan = Object.freeze({rgb, ids})
  return {ids, target:luma(source,192)}
}

import {render as detail} from './detail.mjs'
import {render as adaptive} from './adaptive.mjs'
const methods = {
  shipped: c => draw(c, source, atlas, plan, .53),
  stronger: c => draw(c, source, atlas, plan, .65),
  detail: c => detail(c, source, atlas, plan, draw),
  adaptive: c => adaptive(c, source, atlas, plan, draw)
}

window.measure = async function(name) {
  const canvas = square(3072)
  const t = performance.now()
  methods[name](canvas)
  const ctx = canvas.getContext('2d')
  // Read back before timing ends to include deferred drawing work.
  const bytes = ctx.getImageData(0,0,3072,3072).data
  const drawMs = performance.now()-t
  // Endpoint frequency is diagnostic. A true black or white can also hit an endpoint.
  let edge = 0
  for (let i=0;i<bytes.length;i+=4) {
    if (bytes[i+3]!==255) throw Error('non-opaque output')
    for (let c=i; c<i+3; c++) if (!bytes[c] || bytes[c]===255) edge++
  }
  const blob = await new Promise(done=>canvas.toBlob(done,'image/jpeg',.96))
  if (!blob || blob.type!=='image/jpeg') throw Error('export failed')
  const im = await createImageBitmap(blob)
  if (im.width!==3072 || im.height!==3072) throw Error('unexpected image dimensions')
  ctx.drawImage(im,0,0)
  im.close()
  const pixels = luma(canvas,768)
  canvas.width = canvas.height = 1
  const digest = await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return {pixels, drawMs, endpoint:edge/(3072*3072*3), size:blob.size, hash:[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')}
}
window.ready = true
