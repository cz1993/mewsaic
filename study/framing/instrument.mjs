import {load,square,draw,compose} from './render.mjs'
import {matte as uniform} from './uniform.mjs'
import {fit,matte as soft} from './framing.mjs'
const atlas=await load('./assets/rescues.jpg')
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
window.run=async (input,reverse)=>{
  const img=await load('data:image/jpeg;base64,'+input)
  const results={}
  for(const key of (reverse?['soft','uniform']:['uniform','soft'])){
    const fitted=square(1152)
    let ms
    const box=fit(fitted,img,(canvas,frame)=>{
      const {x,y,w,h}=frame
      const c=canvas.getContext('2d')
      const before=c.getImageData(x,y,w,h).data
      const start=performance.now()
      ;({uniform,soft})[key](canvas,Object.freeze(frame))
      c.getImageData(0,0,1,1)
      ms=performance.now()-start
      const after=c.getImageData(x,y,w,h).data
      if(before.length!==after.length||before.some((v,i)=>v!==after[i]))throw Error('Changed foreground '+key)
    })
    const source=square(1152)
    source.getContext('2d',{willReadFrequently:true}).drawImage(fitted,0,0)
    const plan=compose(source)
    const canvas=square(3072)
    draw(canvas,source,atlas,plan)
    const jpeg=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.96))
    if(!jpeg||jpeg.type!=='image/jpeg')throw Error('JPEG export')
    const url=URL.createObjectURL(jpeg)
    try{
      const decoded=await load(url)
      if(decoded.naturalWidth!==3072||decoded.naturalHeight!==3072)throw Error('Size')
      canvas.getContext('2d').drawImage(decoded,0,0)
      results[key]={box,ms,bytes:jpeg.size,source:luma(source,192),decoded:luma(canvas,192)}
      decoded.removeAttribute('src')
    }finally{
      URL.revokeObjectURL(url)
      fitted.width=source.width=canvas.width=1
    }
  }
  return {width:img.naturalWidth,height:img.naturalHeight,...results}
}
window.ready=true
