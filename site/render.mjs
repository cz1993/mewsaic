import { assign } from './matcher.mjs'
import { palette } from './atlas.mjs'

export function square(n) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  return canvas
}
export async function load(path) {
  const img=new Image()
  img.src=path
  await img.decode()
  return img
}
// Average disjoint 24 × 24 patches in the on-device square crop.
export function extract(source) {
  const n=source.width, k=n/48, pixels=source.getContext('2d').getImageData(0,0,n,n).data
  const rgb=[]
  for(let j=0;j<48;j++) for(let i=0;i<48;i++){
    let r=0,g=0,b=0
    for(let y=j*k;y<(j+1)*k;y++) for(let x=i*k;x<(i+1)*k;x++){
      const p=4*(y*n+x)
      r+=pixels[p]; g+=pixels[p+1]; b+=pixels[p+2]
    }
    rgb.push([r,g,b].map(v=>Math.round(v/(k*k))))
  }
  return rgb
}
export function compose(source){
  const t=performance.now()
  const rgb=extract(source), ids=assign(rgb,palette)
  const counts=palette.map(()=>0)
  for(const id of ids) counts[id]++
  if(ids.length!==2304 || counts.some(n=>n!==36)) throw Error('Invalid portrait')
  return {ids,rgb,ms:performance.now()-t}
}
export function tile(context,atlas,id,x,y,w){
  const step=atlas.width/8
  context.drawImage(atlas,(id%8)*step+3,Math.floor(id/8)*step+3,step-6,step-6,x,y,w,w)
}
export function draw(canvas,source,atlas,plan,blend=.53){
  const n=canvas.width, ctx=canvas.getContext('2d'), k=n/48
  ctx.imageSmoothingQuality='high'
  for(let p=0;p<2304;p++) tile(ctx,atlas,plan.ids[p],p%48*k,Math.floor(p/48)*k,k)
  // A fixed transparent layer returns fine features and colors absent in the gallery.
  ctx.globalAlpha=blend
  ctx.drawImage(source,0,0,n,n)
  ctx.globalAlpha=1
}
export function magnify(canvas,atlas,plan,idx){
  const ctx=canvas.getContext('2d'), k=canvas.width/3
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
    const x=(idx%48+i+48)%48, y=(Math.floor(idx/48)+j+48)%48
    tile(ctx,atlas,plan.ids[y*48+x],(i+1)*k,(j+1)*k,k)
  }
}
