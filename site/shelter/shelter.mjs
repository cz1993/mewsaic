import {assign} from './gallery.mjs'
import {risk} from './risk.mjs'
import {netChange} from './cash.mjs'
import {square,load,extract,tile} from '../render.mjs'

const $=id=>document.getElementById(id)
const picture=$('picture'),ctx=picture.getContext('2d'), source=square(1152)
let ms=new URLSearchParams(location.search).get('lang')==='ms', samples, rescueSheet, gallery=[], assignment=[], counts=[], sampleSize=13, selected=-1, tilesOnly=false, busy=false
const t=(en,bm)=>ms?bm:en
const price=n=>(n<0?'−':'')+'RM'+(Math.abs(n)/100).toFixed(2)
const labels=[...document.querySelectorAll('[data-ms]')].map(el=>[el,el.textContent])
const presets=[...$('presets').children]
const buttons=[...document.querySelectorAll('[data-set]')]
$('jump').onclick=()=>{
  $('outcome').focus({preventScroll:true})
  $('outcome').scrollIntoView({block:'start'})
}
let activeCase='new'
function balance(){
  const read=k=>Number($(k).value)
  const gifts=read('gifts')
  $('lost').max=$('refunds').max=gifts
  const lost=read('lost'), refunds=read('refunds'), labor=100*read('labor')
  const skipped=read('skipped'), prior=read('prior')
  const {net,items,needed}=netChange(gifts,lost,refunds,prior,labor,skipped)
  const {loss}=risk(gifts,lost,refunds,skipped,prior,labor)
  $('nd').textContent=skipped
  $('chance').textContent=gifts===lost || gifts===refunds ? '100%' :
    loss<.001 ? '<0.1%' : loss>.999 ? '>99.9%' : (loss*100).toFixed(1)+'%'
  $('bar').style.width=loss*100+'%'
  $('ng').textContent=gifts
  $('nl').textContent=lost
  $('nr').textContent=refunds
  $('nw').textContent=price(labor)
  $('net').textContent=(net>0?'+':'')+price(net)
  $('net').classList.toggle('loss',net<0)
  $('compactNet').textContent=$('net').textContent
  $('compactLoss').textContent=$('chance').textContent
  $('next').textContent=needed ?
    t(needed+' more new, unrefunded RM15 '+(needed===1?'gift':'gifts')+' would cover the average gap.',needed+' lagi sumbangan baharu RM15 tanpa bayaran balik diperlukan untuk menampung purata kekurangan.') :
    net===0 ? t('The offer breaks even on average.','Secara purata, hasil dan kos seimbang.') :
    t('The shelter comes out ahead on average. Individual months can still fall short.','Dana bertambah secara purata. Namun, dana masih boleh berkurang pada bulan tertentu.')
  const names=t(['Gross portrait gifts','Processing fees','Refunds','Ordinary gifts lost, net','Extra staff cost','Operating reserve'],
                ['Sumbangan potret kasar','Caj pemprosesan','Bayaran balik','Sumbangan bersih yang hilang','Kos pekerja tambahan','Rizab operasi'])
  $('lines').replaceChildren(...items.map((n,i)=>{
    const row=document.createElement('div'), label=document.createElement('span'), value=document.createElement('strong')
    row.className='row';label.textContent=names[i];value.textContent=price(n);row.append(label,value)
    return row
  }))
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(activeCase===b.dataset.set)))
}
for(const b of buttons)b.onclick=()=>{
  activeCase=b.dataset.set
  $('gifts').value=$('lost').max=$('refunds').max=activeCase==='low'?2:10
  $('lost').value=activeCase==='shift'?4:activeCase==='cost'?3:0
  $('skipped').value=activeCase==='skip'?4:0
  $('refunds').value=activeCase==='cost'?1:0
  $('labor').value=activeCase==='cost'?20:0
  $('prior').value=3000
  balance()
}
for(const el of document.querySelectorAll('#funding input, #funding select'))el.oninput=()=>{activeCase='';balance()}

function setBusy(on){
  busy=on
  for(const el of [...presets,$('chooseGallery'),$('owner'),$('save'),$('tiles'),$('reset')])el.disabled=on||!rescueSheet||!samples
  $('builder').setAttribute('aria-busy',String(on))
}
function message(msg=''){
  $('error').hidden=!msg
  $('error').textContent=msg
}
function updateLabels(){
  document.documentElement.lang=ms?'ms':'en'
  for(const [el,en] of labels)el.textContent=t(en,el.dataset.ms)
  $('language').textContent=t('BM','EN')
  $('language').ariaLabel=t('Bahasa Melayu','English')
  $('faces').ariaLabel=t('Gallery profiles','Foto galeri')
  $('picture').ariaLabel=t('Portrait preview','Pratonton potret')
  balance()
  if(!assignment.length)return
  $('tiles').textContent=tilesOnly?t('Show portrait','Lihat potret'):t('Tiles only','Jubin sahaja')
  $('tiles').setAttribute('aria-pressed',String(tilesOnly))
  const low=Math.min(...counts), high=Math.max(...counts)
  const span=low===high?String(low):low+'–'+high
  $('stats').textContent=t(gallery.length+' photos  ·  '+span+' tiles each  ·  2,304 total',gallery.length+' foto  ·  '+span+' jubin setiap foto  ·  2,304 jumlah')
  $('selected').textContent=selected===-1?t('Select a face to see every place it appears.','Pilih wajah untuk melihat kedudukannya.'):
    t('Photo '+(selected+1)+' · '+counts[selected]+' tiles. Select again to clear.','Foto '+(selected+1)+' · '+counts[selected]+' jubin. Pilih sekali lagi untuk nyahpilih.')
  for(const [i,btn] of [...$('faces').children].entries()){
    btn.setAttribute('aria-pressed',String(selected===i))
    btn.ariaLabel=t('Photo '+(i+1)+', '+counts[i]+' tiles','Foto '+(i+1)+', '+counts[i]+' jubin')
  }
}
$('language').onclick=()=>{ms=!ms;updateLabels()}
function paint(context,side,plain=false,focus=-1){
  const w=side/48
  context.imageSmoothingQuality='high'
  for(let p=0;p<2304;p++)context.drawImage(gallery[assignment[p]],p%48*w,Math.floor(p/48)*w,w,w)
  if(!plain){
    context.globalAlpha=.53
    context.drawImage(source,0,0,side,side)
    context.globalAlpha=1
  }
  if(focus<0)return
  context.fillStyle='#102f2dba'
  context.fillRect(0,0,side,side)
  context.strokeStyle='#ffcf7a';context.lineWidth=2
  for(let p=0;p<2304;p++)if(assignment[p]===focus){
    const x=p%48*w,y=Math.floor(p/48)*w
    context.drawImage(gallery[focus],x,y,w,w)
    context.strokeRect(x+1,y+1,w-2,w-2)
  }
}
function refresh(){
  paint(ctx,1152,tilesOnly,selected)
  updateLabels()
}
function mean(canvas){
  const p=canvas.getContext('2d').getImageData(0,0,144,144).data
  const sums=[0,0,0]
  for(let i=0;i<p.length;i+=4){sums[0]+=p[i];sums[1]+=p[i+1];sums[2]+=p[i+2]}
  return sums.map(v=>Math.round(v/(144*144)))
}
function build(photos,example,target){
  const ids=assign(extract(target),photos.map(mean)),n=photos.length
  const totals=Array(n).fill(0)
  for(const id of ids)totals[id]++
  if(ids.length!==2304||Math.max(...totals)-Math.min(...totals)>1||totals.length!==n)throw Error('allocation')
  if(target!==source)source.getContext('2d').drawImage(target,0,0)
  gallery=photos;counts=totals;assignment=ids;sampleSize=example;selected=-1;tilesOnly=false
  presets.forEach(el=>el.setAttribute('aria-pressed',String(Number(el.textContent)===example)))
  $('faces').replaceChildren(...photos.map((face,i)=>{
    const b=document.createElement('button')
    b.append(face)
    b.onclick=()=>{selected=selected===i?-1:i;refresh()}
    return b
  }))
  refresh()
}
function sample(n){
  message()
  const photos=Array.from({length:n},(_,i)=>{
    const face=square(144)
    tile(face.getContext('2d'),rescueSheet,Math.round(i*63/(n-1)),0,0,144)
    return face
  })
  build(photos,n,source)
}
function start(){
  const w=samples.width/2
  source.getContext('2d').drawImage(samples,2,2,w-4,w-4,0,0,1152,1152)
  sample(13)
}
async function decode(file,side){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>12582912)throw Error('type')
  const url=URL.createObjectURL(file)
  try{
    const img=await load(url),w=Math.min(img.width,img.height)
    if(w<48||img.width*img.height>36000000)throw Error('dimensions')
    const canvas=square(side),c=canvas.getContext('2d')
    c.fillStyle='#fff';c.fillRect(0,0,side,side)
    c.drawImage(img,(img.width-w)/2,(img.height-w)/2,w,w,0,0,side,side)
    img.removeAttribute('src')
    return canvas
  }finally{URL.revokeObjectURL(url)}
}
async function receive(input,isGallery){
  const files=[...input.files];input.value=''
  if(!files.length||busy)return
  message()
  if(isGallery && (files.length<4||files.length>64)){
    message(t('Choose 4 to 64 photos together. Your current gallery is unchanged.','Pilih 4 hingga 64 foto serentak. Galeri asal dikekalkan.'));return
  }
  setBusy(true)
  try{
    if(isGallery){
      const faces=[],seen=new Set()
      for(const file of files){
        $('notice').textContent=t('Preparing photo ','Memproses foto ')+(faces.length+1)+' / '+files.length
        const face=await decode(file,144)
        const pixels=face.getContext('2d').getImageData(0,0,144,144).data
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).join(',')
        if(seen.has(digest))throw Error('duplicate')
        seen.add(digest);faces.push(face)
      }
      build(faces,0,source)
    }else build(gallery,sampleSize,await decode(files[0],1152))
  }catch(e){
    message(e.message==='duplicate'?t('Repeated photo. Use a different image for each profile.','Foto berulang. Pilih foto berlainan bagi setiap profil.'):
      t('Could not use this selection. Try valid JPG, PNG or WebP files, up to 12 MB and 36 megapixels each, at least 48 pixels per side.','Pilihan gagal. Cuba JPG, PNG atau WebP yang sah. Had setiap fail ialah 12 MB dan 36 megapiksel, sekurang-kurangnya 48 piksel setiap sisi.'))
  }finally{$('notice').textContent='';setBusy(false)}
}
$('owner').onclick=()=>$('photo').click()
$('photo').onchange=()=>receive($('photo'),false)
$('chooseGallery').onclick=()=>$('files').click()
$('files').onchange=()=>receive($('files'),true)
$('reset').onclick=start
$('tiles').onclick=()=>{tilesOnly=!tilesOnly;selected=-1;refresh()}
presets.forEach(el=>el.onclick=()=>sample(Number(el.textContent)))
$('save').onclick=()=>{
  const output=square(1536)
  paint(output.getContext('2d'),1536)
  output.toBlob(blob=>{
    if(!blob){message(t('Try saving again.','Cuba simpan semula.'));return}
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob);link.download='My-Rescue-Mosaic-shelter-preview.jpg';link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  },'image/jpeg',.94)
}
setBusy(true);updateLabels()
try{
  ;[samples,rescueSheet]=await Promise.all([load('../assets/samples.jpg'),load('../assets/rescues.jpg')])
  start();setBusy(false)
}catch{message(t('Could not load the examples. Please reload.','Galeri gagal dimuat. Sila muat semula.'))}
