// Imported on an intercepted local page by evaluate.py.
import {load, square, draw, compose, tile} from './render.mjs'
import {assign} from './matcher.mjs'
import {palette} from './atlas.mjs'
import {place as matched} from './matched.mjs'
import {place as brightness} from './brightness.mjs'

function shuffled(){
  const ids=Array.from({length:2304},(_,i)=>Math.floor(i/36))
  let state=726
  for(let i=ids.length-1;i>0;i--){
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    const j=Math.floor((state>>>0)/4294967296*(i+1))
    const v=ids[i]; ids[i]=ids[j]; ids[j]=v
  }
  return ids
}
const atlas=await load('./assets/rescues.jpg'), samples=await load('./assets/samples.jpg')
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
const ref=square(512),ctx=ref.getContext('2d')
ctx.imageSmoothingQuality='high'
for(let t=0;t<64;t++)tile(ctx,atlas,t,(t%8)*64,Math.floor(t/8)*64,64)
window.ref=luma(ref,128)
let source,plan
window.prepare=async function(input){
  source=square(1152)
  const c=source.getContext('2d')
  c.fillStyle='#fff';c.fillRect(0,0,1152,1152)
  if(typeof input==='number'){
    const k=samples.width/2
    c.drawImage(samples,input%2*k+2,Math.floor(input/2)*k+2,k-4,k-4,0,0,1152,1152)
  }else{
    const im=await load('data:image/jpeg;base64,'+input)
    const k=Math.min(im.width,im.height)
    c.drawImage(im,(im.width-k)/2,(im.height-k)/2,k,k,0,0,1152,1152)
  }
  plan=compose(source)
  const ids=matched(plan.rgb,palette,assign)
  if(JSON.stringify(plan.ids)!==JSON.stringify(ids))throw Error('placement mismatch')
  const sorted=brightness(plan.rgb,palette)
  window.layouts={matched:ids,brightness:sorted,reversed:ids.slice().reverse(),shuffled:shuffled()}
  return {target:luma(source,192),layouts:window.layouts,rgb:plan.rgb,palette}
}
window.measure=async function(name){
  const canvas=square(3072)
  if(name==='shipped') draw(canvas,source,atlas,plan)
  else draw(canvas,source,atlas,{ids:window.layouts[name]},.53)
  const c=canvas.getContext('2d')
  const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.96))
  if(!blob||blob.type!=='image/jpeg')throw Error('export failed')
  const im=await createImageBitmap(blob)
  if(im.width!==3072||im.height!==3072) throw Error('unexpected dimensions')
  c.drawImage(im,0,0);im.close()
  const pixels=luma(canvas,768)
  canvas.width=canvas.height=1
  const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return {pixels,hash:[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')}
}
window.ready=true
