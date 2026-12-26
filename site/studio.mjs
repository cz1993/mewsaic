import {square,load,compose,draw,magnify} from './render.mjs'
import {palette} from './atlas.mjs'
import {names,story,order as directoryOrder} from './stories.mjs'
const $=id=>document.getElementById(id)
const art=$('art'), glass=$('glass'), source=square(1152), dialog=$('dialog')
const original=source.getContext('2d',{willReadFrequently:true})
// Reuse the existing crop canvas for comparison so a toggle never resamples the artwork.
source.id='originalCrop'
source.hidden=true
source.setAttribute('aria-hidden','true')
art.after(source)
const photoNames=['Biscuit','Pip','Teddy','Kiki']
let bm=false, plan, sample=0, atlas, samples, active=29*48+39, plain=false, order=null
let loading=false, displayedOrder=null, photoRequest=0
const t=(en,ms)=>bm?ms:en
const money=n=>'RM'+(n/100).toFixed(2)
const giftLabel=()=>{
  const amount=(order?.amount??1500)/100
  return t('Give RM'+amount+' & save','Sumbang RM'+amount+' & simpan')
}
function label(id,value){($(id).querySelector('span')||$(id)).textContent=value}
function localize(){
  document.documentElement.lang=bm?'ms':'en'
  $('language').textContent=bm?'EN':'BM'
  $('language').ariaLabel=bm?'English':'Bahasa Melayu'
  $('about').textContent=t('How it works','Cara ia berfungsi')
  $('impact').textContent=t('Impact & costs','Impak & kos')
  $('kicker').textContent=t('I chose you. Together, we can help them.','Saya pilih awak. Bersama, kita boleh bantu mereka.')
  $('title').innerHTML=t('One portrait.<br><em>64 little lives.</em>','Satu potret.<br><em>64 si comel.</em>')
  $('sub').textContent=t('Turn a photo of your pet into a mosaic of rescue cats and dogs. Take home the art and help fund their care.','Jadikan foto si manja anda mozek 64 kucing dan anjing yang diselamatkan. Simpan karya dan bantu biayai penjagaan mereka.')
  label('choose',t('Choose a pet photo','Pilih foto si manja'))
  $('private').textContent=t('Your photo stays on this device.','Foto kekal pada peranti ini.')
  $('retry').textContent=t('Try again','Cuba lagi')
  $('closeModal').ariaLabel=t('Close','Tutup')
  art.ariaLabel=t('Explore the portrait. Use arrow keys and Enter to meet a rescue pet.','Terokai potret. Gunakan kekunci anak panah dan Enter untuk mengenali haiwan.')
  galleryStatus()
  $('giftTitle').textContent=t('Your digital keepsake','Kenangan digital')
  $('demo').textContent=t('Demo checkout · No real charges','Bayaran simulasi · Tiada caj sebenar')
  $('fiction').textContent=t('All animals and shelters in this demo are fictional.','Semua haiwan dan pusat perlindungan dalam demo ini rekaan.')
  if($('shelter')){
    $('shelter').textContent=t('For shelters ↗','Untuk pusat perlindungan ↗')
    $('shelter').href=bm?'./shelter/?lang=ms':'./shelter/'
  }
  $('model').textContent=t('Behind the mosaic ↗','Di sebalik mozek ↗')
  label('give',order?.receipt?t('Save your portrait','Simpan potret anda'):giftLabel())
  label('meet',t('Meet the pets','Kenali mereka'))
  updateCaption()
}
function modal(tag,title,body){
  photoRequest++
  displayedOrder=null
  $('content').innerHTML='<div class="tag">'+tag+'</div><h2 id="dialogTitle">'+title+'</h2>'+body
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  $('closeModal').focus({preventScroll:true})
}
$('closeModal').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect()
  if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) dialog.close()
})
$('language').onclick=()=>{bm=!bm;localize()}
function updateCaption(){
  label('compare',plain?t('Mosaic','Mozek'):t('Original','Asal'))
  $('compare').setAttribute('aria-pressed',String(plain))
  if(plan)$('caption').textContent=plain?t('Your original crop · Tap Mosaic to explore','Foto asal · Tekan Mozek untuk meneroka'):t('Tap any tile to meet a rescue pet','Tekan mana-mana jubin untuk mengenali mereka')
}
function preview(){
  if(!plan)return
  source.hidden=!plain
  glass.hidden=plain
  art.style.cursor=plain?'pointer':'crosshair'
  updateCaption()
  showLens()
}
function showLens(){
  if(!plan||plain)return
  glass.style.left=(active%48+.5)/48*100+'%'
  glass.style.top=(Math.floor(active/48)+.5)/48*100+'%'
  magnify(glass,atlas,plan,active)
}
function locate(e){
  const r=art.getBoundingClientRect()
  const index=v=>Math.max(0,Math.min(47,Math.floor(48*v)))
  active=index((e.clientX-r.left)/r.width)+48*index((e.clientY-r.top)/r.height)
  showLens()
}
art.onpointermove=e=>{if(!plain&&e.pointerType==='mouse')locate(e)}
art.onpointerleave=()=>{active=29*48+39;showLens()}
art.onclick=e=>{if(!plan)return;if(plain){plain=false;preview();return}locate(e);meet(plan.ids[active])}
art.onkeydown=e=>{
  if(!plan)return
  let n={ArrowRight:1,ArrowLeft:-1,ArrowUp:-48,ArrowDown:48}[e.key]
  if(n || ['Enter',' '].includes(e.key)){
    e.preventDefault()
    if(plain){plain=false;preview();return}
    if(n){active=(active+n+2304)%2304;showLens()} else meet(plan.ids[active])
  }
}
$('compare').onclick=()=>{plain=!plain;preview()}
// Pick one starting position per page. No persistent ID or history of visited pets.
const phase=crypto.getRandomValues(new Uint8Array(1))[0]%64
const roster=directoryOrder(phase)
const species=id=>id%2?t('Dog','Anjing'):t('Cat','Kucing')
const facePosition=id=>id%8/7*100+'% '+Math.floor(id/8)/7*100+'%'
$('meet').onclick=()=>{if(plan)browse()}
function browse(state={kind:'all',term:'',scroll:0},focusId){
  const prompt=t('Find by name','Cari nama')
  modal(t('Fictional gallery','Galeri rekaan'),t('Meet the pets','Kenali mereka'),
    '<div id="directory"><p>'+t('Choose a face to read their story and find their 36 tiles in your portrait.','Pilih wajah untuk membaca kisahnya dan mencari 36 jubinnya dalam potret anda.')+'</p>'+
    '<div id="petFilters" role="group" aria-label="'+t('Filter pets','Tapis haiwan')+'">'+
    '<button data-kind="all">'+t('All','Semua')+'</button><button data-kind="cat">'+t('Cats','Kucing')+'</button><button data-kind="dog">'+t('Dogs','Anjing')+'</button></div>'+
    '<div class="nameSearch"><input type="search" id="petQuery" autocomplete="off" spellcheck="false" maxlength="40" aria-label="'+prompt+'" placeholder="'+prompt+'">'+
    '<span id="resultCount" role="status"></span></div>'+
    '<div id="roster" role="group" aria-label="'+t('Rescue profiles','Profil haiwan')+'"></div>'+
    '<p id="noMatches" hidden>'+t('No matches. Try a different name or filter.','Tiada padanan. Cuba nama atau pilihan lain.')+'</p></div>')
  const query=$('petQuery'),list=$('roster'),buttons=[...$('petFilters').children]
  query.value=state.term
  function filter(){
    state.term=query.value
    const key=state.term.trim().toLowerCase()
    const pets=roster.filter(i=>(state.kind==='all'||(i%2?'dog':'cat')===state.kind)&&names[i].toLowerCase().includes(key))
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.kind===state.kind))
    $('resultCount').textContent=pets.length+t(' of 64',' / 64')
    $('noMatches').hidden=pets.length!==0
    list.replaceChildren()
    for(const id of pets){
      const el=document.createElement('button')
      el.dataset.profile=id
      el.setAttribute('aria-label',names[id]+', '+species(id))
      const thumb=document.createElement('span')
      thumb.style.backgroundPosition=facePosition(id)
      el.append(thumb,names[id])
      el.onclick=()=>{
        state.scroll=list.scrollTop
        meet(id,state,pets)
      }
      list.append(el)
    }
    list.scrollTop=0
  }
  for(const b of buttons)b.onclick=()=>{state.kind=b.dataset.kind;filter()}
  query.oninput=filter
  filter()
  if(focusId!=null){
    list.scrollTop=state.scroll
    const target=list.querySelector('[data-profile="'+focusId+'"]')
    if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
  }
}

// Mark actual tile centers on a separate canvas. Never paint on the saved portrait.
function showTiles(id){
  const map=$('petMap'),ctx=map.getContext('2d'),k=map.width/48
  ctx.drawImage(art,0,0,map.width,map.height)
  ctx.fillStyle='rgba(5,29,28,.55)'
  ctx.fillRect(0,0,map.width,map.height)
  ctx.fillStyle='#ff8953';ctx.strokeStyle='#fffaf0';ctx.lineWidth=2.5
  plan.ids.forEach((pet,i)=>{
    if(pet!==id)return
    ctx.beginPath()
    ctx.arc((i%48+.5)*k,(Math.floor(i/48)+.5)*k,k*.39,0,2*Math.PI)
    ctx.fill();ctx.stroke()
  })
}
function meet(id,state,pets=roster){
  const position=pets.indexOf(id)
  modal(t('Fictional story','Kisah rekaan')+' · '+species(id),names[id],
    '<div class="petPair"><div class="story" role="img" aria-label="'+names[id]+'" style="background-position:'+facePosition(id)+'"></div>'+
    '<canvas id="petMap" role="img" aria-label="'+t('36 tiles in your mosaic for ','36 jubin dalam mozek anda untuk ')+names[id]+'" width="576" height="576"></canvas></div>'+
    '<div class="mapCaption">'+t('The dots show all 36 places you can find ','Titik menandakan kesemua 36 jubin untuk ')+names[id]+'.</div>'+
    '<p id="petStory"></p><p class="note">'+t('Gifts go to the shared care fund. Every pet gets the same space, regardless of popularity.','Sumbangan masuk ke dana penjagaan bersama. Setiap haiwan mendapat ruang yang sama tanpa mengira populariti.')+'</p>'+
    '<div class="petLinks"><button id="allPets">← '+(state?t('Back to results','Kembali ke senarai'):t('Meet the pets','Kenali mereka'))+'</button>'+
    (pets.length>1?'<button id="next">'+t('Next pet','Seterusnya')+' →</button>':'')+'</div>'+
    '<button class="primary" id="storyGift">'+(order?.receipt?t('Save portrait','Simpan potret'):giftLabel())+'</button>')
  $('petStory').textContent=story(id,bm)
  showTiles(id)
  $('allPets').onclick=()=>browse(state,id)
  if($('next'))$('next').onclick=()=>meet(pets[(position+1)%pets.length],state,pets)
  $('storyGift').onclick=checkout
}
function build(image,x,y,side,preset){
  photoRequest++
  original.fillStyle='#fff'
  original.fillRect(0,0,1152,1152)
  original.drawImage(image,x,y,side,side,0,0,1152,1152)
  releaseFile(order)
  sample=preset; plain=false; order=null; active=29*48+39
  plan=compose(source)
  for(const [i,el] of [...$('pets').children].entries())el.setAttribute('aria-pressed',String(i===sample))
  for(const id of ['give','compare','meet'])$(id).disabled=false
  art.tabIndex=0
  art.setAttribute('aria-disabled','false')
  $('error').hidden=true
  draw(art,source,atlas,plan)
  preview();localize()
}
function useSample(i){
  const size=samples.width/2
  build(samples,(i%2)*size+2,Math.floor(i/2)*size+2,size-4,i)
}
// Loading the optional frame helper must never block ordinary cropping or checkout.
const framingReady=import('./framing.mjs').then(m=>m.fit).catch(()=>null)
function crop(img){
  const width=img.naturalWidth,height=img.naturalHeight
  modal(t('Make it yours','Cipta potret anda'),t('Frame your photo','Bingkai foto anda'),
    '<div id="cropMode" class="options" role="group" aria-label="'+t('Framing','Bingkai')+'" hidden>'+
    '<button id="fill" aria-pressed="true">'+t('Fill square','Isi petak')+'</button>'+
    '<button id="whole" aria-pressed="false">'+t('Whole photo','Foto penuh')+'</button></div>'+
    '<canvas id="crop" width="576" height="576" tabindex="0" aria-label="'+t('Photo frame','Bingkai foto')+'" aria-describedby="cropTip"></canvas>'+
    '<div class="frameInfo"><span id="coverage"></span><button id="centerCrop">'+t('Reset','Set semula')+'</button></div>'+
    '<div id="cropTip" class="note"></div>'+
    '<label class="slider" id="zoomRow">'+t('Zoom','Zum')+'<input type="range" id="scale" min="100" max="300" value="100"></label>'+
    '<button class="solid" id="apply">'+t('Make my mosaic','Cipta mozek saya')+' →</button>')
  const c=$('crop'),ctx=c.getContext('2d',{willReadFrequently:true}),zoom=$('scale')
  const squareSide=Math.min(width,height)
  let x=width/2,y=height/2,s,drag=null,full=false,fitted=null
  function paint(){
    const z=Number(zoom.value)
    s=squareSide*100/z
    x=Math.min(width-s/2,Math.max(s/2,x));y=Math.min(height-s/2,Math.max(s/2,y))
    ctx.fillStyle='white';ctx.fillRect(0,0,576,576)
    if(full)ctx.drawImage(fitted,0,0,576,576)
    else ctx.drawImage(img,x-s/2,y-s/2,s,s,0,0,576,576)
    const percent=full?100:100*s*s/(width*height)
    const number=percent<1?'<1':percent<100?Math.min(99,Math.round(percent)):100
    $('coverage').textContent=number+t('% of photo in frame','% foto kelihatan')
  }
  function mode(whole){
    full=whole;drag=null
    $('fill').setAttribute('aria-pressed',String(!whole))
    $('whole').setAttribute('aria-pressed',String(whole))
    c.classList.toggle('fullPhoto',whole)
    c.tabIndex=whole?-1:0
    $('centerCrop').hidden=$('zoomRow').hidden=whole
    const narrow=squareSide/Math.max(width,height)<.25
    $('cropTip').textContent=!whole?
      t('Drag or use arrow keys to move the frame. Zoom in for a closer view.','Seret atau guna kekunci anak panah. Zum untuk lihat lebih dekat.'):
      narrow?t('This photo is very narrow. Try Fill square for a closer view.','Foto ini sangat sempit. Cuba Isi petak untuk lihat lebih dekat.'):
      t('The whole photo stays in view. Soft bands of color fill the extra space.','Seluruh foto kelihatan. Warna lembut mengisi ruang kosong.')
    paint()
  }
  if(width!==height)framingReady.then(fit=>{
    if(!fit || !c.isConnected || !dialog.open)return
    $('cropMode').hidden=false
    $('whole').onclick=()=>{
      if(!fitted){
        const next=square(1152)
        fit(next,img)
        fitted=next
      }
      mode(true)
    }
    $('fill').onclick=()=>mode(false)
  })
  function reset(){x=width/2;y=height/2;zoom.value=100;paint()}
  c.onkeydown=e=>{
    if(full)return
    const step=s*(e.shiftKey ? .2 : .05)
    if(e.key==='ArrowRight')x+=step
    else if(e.key==='ArrowLeft')x-=step
    else if(e.key==='ArrowUp')y-=step
    else if(e.key==='ArrowDown')y+=step
    else if(e.key==='Home')reset()
    else return
    e.preventDefault()
    paint()
  }
  c.onpointerdown=e=>{
    if(full||!e.isPrimary)return
    c.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,left:e.clientX,top:e.clientY,x,y}
  }
  c.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    x=drag.x-(e.clientX-drag.left)*s/c.clientWidth
    y=drag.y-(e.clientY-drag.top)*s/c.clientWidth
    paint()
  }
  c.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
  zoom.oninput=paint
  $('centerCrop').onclick=reset
  $('apply').onclick=()=>{
    if(full)build(fitted,0,0,1152,-1)
    else build(img,x-s/2,y-s/2,s,-1)
    dialog.close()
    if(innerWidth<791)$('frame').scrollIntoView({block:'center'})
  }
  // Release large source images and any cached frame on both Apply and Cancel.
  dialog.addEventListener('close',()=>{
    img.removeAttribute('src')
    if(fitted)fitted.width=fitted.height=1
    if(!dialog.open && c.isConnected)$('content').replaceChildren()
  },{once:true})
  mode(false)
}
$('choose').onclick=()=>$('file').click()
$('file').onchange=async e=>{
  const file=e.target.files[0]; e.target.value=''
  if(!file||!atlas)return
  const request=++photoRequest
  const url=URL.createObjectURL(file)
  try{
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error()
    const img=await load(url)
    if(request!==photoRequest){img.removeAttribute('src');return}
    if(Math.min(img.naturalWidth,img.naturalHeight)<48 || img.naturalWidth*img.naturalHeight>36000000)throw Error()
    $('error').hidden=true
    crop(img)
  }catch{
    if(request!==photoRequest)return
    $('error').textContent=t('Choose a valid JPG, PNG or WebP up to 12 MB, at least 48 pixels per side and up to 36 megapixels.','Pilih JPG, PNG atau WebP sah sehingga 12 MB. Setiap sisi sekurang-kurangnya 48 piksel. Maksimum 36 megapiksel.')
    $('error').hidden=false
  }finally{URL.revokeObjectURL(url)}
}
const row=(title,value,css='')=>'<div class="row '+css+'"><span>'+title+'</span><strong>'+value+'</strong></div>'
const newOrder=amount=>({amount,id:crypto.randomUUID()})
// Tie responses to the order, even if the dialog was closed and reopened.
function orderStatus(o){
  if(!dialog.open || displayedOrder!==o || order!==o)return
  const button=$('confirm')
  button.disabled=!!o.busy
  for(const b of dialog.querySelectorAll('[data-gift]'))b.disabled=!!(o.busy||o.retry)
  button.textContent=o.busy ? t('Waiting for confirmation…','Menunggu pengesahan…') :
    o.receipt ? t('Reverse demo gift','Batalkan sumbangan demo') :
    (o.retry ? t('Retry RM','Cuba lagi RM') : t('Simulate RM','Simulasi RM'))+o.amount/100+' →'
  $('warning').textContent=o.busy || !o.retry ? '' : o.retry==='limited' ?
    t('Too many attempts. Try again in one minute.','Terlalu banyak percubaan. Cuba lagi dalam seminit.') :
    t('No confirmation received. Retry this same demo order.','Tiada pengesahan. Cuba semula pesanan demo ini.')
}
async function send(action){
  const o=order
  if(!o||o.busy||displayedOrder!==o)return
  o.busy=true
  orderStatus(o)
  const abort=new AbortController()
  const timeout=setTimeout(()=>abort.abort(),15000)
  let r
  try{
    const res=await fetch('/api/'+action,{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({amount:o.amount,id:o.id})})
    if(!res.ok)throw Error(String(res.status))
    r=await res.json()
    const net=action==='give'?o.amount-100-Math.round(o.amount*.03):0
    if(r.id!==o.id || r.amount!==o.amount || r.net!==net || r.charged!==0 || r.status!==(action==='give'?'simulated':'reversed'))throw Error()
  }catch(e){
    o.retry=e.message==='429'?'limited':'unknown'
    return
  }finally{
    clearTimeout(timeout)
    o.busy=false
    orderStatus(o)
  }
  if(order!==o)return
  const showing=dialog.open && displayedOrder===o
  o.retry=null
  if(action==='reverse'){
    releaseFile(o)
    order=null
    if(showing)modal(t('Demo checkout','Simulasi'),t('Gift reversed','Sumbangan dibatalkan'),'<p>'+t('The demo balance for this receipt is RM0. Nothing was charged.','Baki simulasi untuk resit ini ialah RM0. Tiada caj dikenakan.')+'</p>')
  }else{
    o.receipt=r
    if(showing)receipt(o)
  }
  localize()
}
function checkout(){
  if(!plan)return
  if(!order)order=newOrder(1500)
  if(order.receipt){receipt(order);return}
  const {amount}=order,fee=100+Math.round(amount*.03)
  modal(t('Demo checkout · MYR','Bayaran simulasi · MYR'),t('Give together','Sumbang bersama'),
    '<div class="row"><img class="avatar" alt="" id="mini"><strong>'+t('Digital portrait','Potret digital')+'</strong><span>3,072 px</span></div><p>'+t('Choose a gift for Rumah Teduh, a fictional shelter. Every amount includes the same high-resolution download.','Pilih sumbangan untuk Rumah Teduh, pusat perlindungan rekaan. Semua amaun termasuk potret resolusi tinggi yang sama.')+'</p><div class="options">'+
    [1500,3000,6000].map(n=>'<button data-gift="'+n+'" aria-pressed="'+(n===amount)+'">RM'+n/100+'</button>').join('')+'</div>'+
    row(t('Estimated card fee','Anggaran caj kad'),money(fee))+
    row(t('For shared care','Dana penjagaan'),money(amount-fee),'total')+
    '<button id="confirm" class="primary">'+t('Simulate RM','Simulasi RM')+amount/100+' →</button><div id="warning" role="alert" class="error"></div><div class="note">'+t('No money moves. No card, personal details or photo is sent. Only the gift amount and a random order ID reach the demo ledger.','Wang sebenar tidak dipindahkan. Hanya amaun dan ID rawak dihantar. Foto, maklumat peribadi dan kad tidak dihantar.')+'</div>')
  const mini=square(120);draw(mini,source,atlas,plan);$('mini').src=mini.toDataURL()
  for(const b of document.querySelectorAll('[data-gift]'))b.onclick=()=>{
    if(order.busy||order.retry)return
    if(order.amount!==+b.dataset.gift)order=newOrder(+b.dataset.gift)
    checkout()
  }
  $('confirm').onclick=()=>send('give')
  displayedOrder=order;orderStatus(order)
}
// A fresh canvas is always released before the next attempt. The caller
// owns the preview and keeps it for display, even after a failed export.
export async function prepare({create, preview, current, timeout}) {
  for (const size of [3072, 1536, 1152]) {
    if (!current()) return null;
    let canvas, timer;
    try {
      canvas = size === 1152 ? preview : create(size);
      if (!current()) return null;
      if (canvas.width !== size || canvas.height !== size) continue;

      // Only the first completion counts. Wrapping the callback value
      // also prevents a malformed thenable from blocking the deadline.
      const {blob} = await new Promise(resolve => {
        timer = setTimeout(() => resolve({}), timeout);
        canvas.toBlob(value => resolve({blob:value}), 'image/jpeg', .96);
      });
      if (!current()) return null;
      if (blob instanceof Blob && blob.type === 'image/jpeg' && blob.size > 0) {
        return {blob, size};
      }
    } catch {
      // A failed allocation or synchronous encoder error permits retry.
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      if (canvas && canvas !== preview) canvas.width = canvas.height = 1;
    }
  }
  return null;
}

// Keep one URL per order. Closing the dialog should not re-render a large image.
function releaseFile(o){
  if(o?.file){URL.revokeObjectURL(o.file.url);o.file=null}
}
function exportStatus(o){
  if(!dialog.open || displayedOrder!==o || order!==o)return
  const box=$('exportBox'), file=o.file
  const active=box.contains(document.activeElement)
  box.replaceChildren()
  const note=document.createElement('p')
  if(o.encoding){
    note.textContent=t('Preparing your portrait…','Menyediakan potret…')
  }else if(!file){
    note.textContent=t('Could not make a JPG. Close other tabs and try again here. Your demo gift is saved.','JPG gagal dijana. Tutup tab lain dan cuba lagi di sini. Sumbangan demo anda sudah disimpan.')
  }else if(file.size<3072){
    note.textContent=t('Full size unavailable. Save a smaller copy or retry with the same receipt.','Saiz penuh tidak tersedia. Simpan salinan kecil atau cuba lagi dengan resit yang sama.')
  }
  if(note.textContent)box.append(note)
  if(file){
    const link=document.createElement('a')
    link.id='save';link.href=file.url;link.download='My-Rescue-Mosaic-'+file.size+'.jpg';link.className='download'
    const label=file.size===3072?t('Save portrait','Simpan potret'):t('Save','Simpan')+' '+file.size.toLocaleString('en')+' px'
    link.textContent=label+' · JPG ↓'
    box.append(link)
  }
  if(!o.encoding && (!file || file.size<3072)){
    const retry=document.createElement('button')
    retry.type='button';retry.id='retryExport'
    retry.textContent=t('Retry 3,072 px','Cuba lagi 3,072 px')
    retry.onclick=()=>exportPortrait(o)
    box.append(retry)
  }
  if(active){
    box.tabIndex=-1
    const focus=o.encoding?box:box.querySelector('a,button')
    focus?.focus({preventScroll:true})
  }
}
async function exportPortrait(o){
  if(o.encoding || o!==order || !o.receipt || o.file?.size===3072)return
  o.encoding=true
  exportStatus(o)
  const current=()=>o===order && !!o.receipt
  function create(size){
    const canvas=square(size)
    try{
      const ctx=canvas.getContext('2d')
      if(!ctx || ctx.isContextLost?.())throw Error('Canvas unavailable')
      draw(canvas,source,atlas,plan)
      if(ctx.isContextLost?.())throw Error('Canvas lost')
      return canvas
    }catch(error){
      canvas.width=canvas.height=1
      throw error
    }
  }
  try{
    const ctx=art.getContext('2d')
    const preview=ctx && !ctx.isContextLost?.()?art:null
    const result=await prepare({create,preview,current,timeout:6000})
    if(!current() || !result || result.size<=(o.file?.size||0))return
    const url=URL.createObjectURL(result.blob)
    releaseFile(o)
    o.file={url,size:result.size}
  }catch{
    // URL creation can fail too. Keep any previous download available.
  }finally{
    o.encoding=false
    o.attempted=true
    exportStatus(o)
  }
}
function receipt(o){
  const r=o.receipt
  modal(t('Demo receipt · RM0 charged','Resit demo · RM0 dicaj'),t('Made with care','Dengan kasih sayang'),
    '<p>'+t('Your simulated gift would leave','Sumbangan simulasi ini memberi')+' <strong>'+money(r.net)+'</strong> '+t('for the shared care fund after the estimated fee.','kepada dana penjagaan selepas anggaran caj.')+'</p><div class="receipt">DEMO · '+r.id+'</div><div id="exportBox" role="status" aria-atomic="true"></div><button id="confirm" class="outline">'+t('Reverse demo gift','Batalkan sumbangan demo')+'</button><div id="warning" role="alert" class="error"></div><p class="note">'+t('Save before changing photos. The file is created on this device.','Simpan sebelum menukar foto. Fail dijana pada peranti ini.')+'</p>')
  $('confirm').onclick=()=>send('reverse')
  displayedOrder=o;orderStatus(o)
  if(o.attempted || o.encoding)exportStatus(o)
  else exportPortrait(o)
}
$('give').onclick=checkout
$('about').onclick=()=>modal(t('How it works','Cara ia berfungsi'),t('From one to many','Dari satu ke banyak'),
 t('<p><strong>Choose a portrait.</strong> Use your own photo or a sample. Crop it close. Your phone or computer matches the colors to 64 fictional rescue pets.</p><p><strong>Look closer.</strong> Each animal gets 36 tiles. Tap a little face to meet the pet behind it. Switch to Original to compare.</p><p><strong>Keep it.</strong> Simulate a gift from RM15 to the shelter’s care fund. Download the full-size artwork immediately. No real payment or account required.</p>','<p>Pilih gambar sendiri atau contoh. Peranti anda memadankan warna gambar dengan 64 haiwan rekaan.</p><p>Setiap haiwan mendapat 36 jubin. Tekan wajah untuk mengetahui kisahnya.</p><p>Simulasikan sumbangan bermula RM15 kepada dana penjagaan dan muat turun potret. Tanpa akaun atau bayaran sebenar.</p>'))
$('impact').onclick=()=>{
  modal(t('Impact calculator','Kalkulator impak'),t('Where it goes','Ke mana dana pergi'),
  t('<p>A shelter would collect gifts in its own merchant account. Every RM15 gift leaves RM13.55 after the estimated domestic card fee. Tile taps never trigger payouts.</p>','<p>Pusat perlindungan menerima sumbangan melalui akaun pedagang sendiri. Setiap RM15 berbaki RM13.55 selepas anggaran caj kad. Menekan jubin tidak mencetuskan bayaran.</p>')+
  '<label class="slider"><b id="rate"></b><input id="conversion" type="range" min="0" max="50" value="10"></label><div id="projection"></div><div class="note">'+t('Illustration only. No measured conversion. Card fee assumption 3% + RM1. Browser inference and hosting within free limits. RM25 monthly reserve for extra operations. Excludes labour, returns and tax.','Contoh sahaja. Kadar sumbangan belum diukur. Caj kad 3% + RM1. Pemprosesan pada peranti dan pengehosan dalam had percuma. Rizab operasi RM25 sebulan. Tidak termasuk kos tenaga kerja, pulangan dan cukai.')+'</div>')
  function calculate(){
    const n=+$('conversion').value
    $('rate').textContent=n+t(' gifts per 1,000 monthly visitors',' sumbangan setiap 1,000 pelawat bulanan')+' ('+(n/10).toFixed(1)+'%)'
    $('projection').innerHTML=row(t('Gross gifts','Jumlah kasar'),money(n*1500))+row(t('Processing fees','Caj pemprosesan'),money(n*145))+row(t('Hosting + inference','Pengehosan + inferens'),'RM0')+row(t('Operating reserve','Rizab operasi'),'RM25')+row(t('Monthly balance','Baki bulanan'),money(n*1355-2500),'total')
  }
  const link=document.createElement('a')
  link.href=bm?'./shelter/?lang=ms#funding':'./shelter/#funding'
  link.className='outline shelterLink'
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.textContent=t('Test lost gifts and refunds →','Uji kesan penggantian dan bayaran balik →')
  $('content').append(link)
  $('conversion').oninput=calculate;calculate()
}
$('model').onclick=()=>{
  modal(t('Independent photo test','Ujian foto bebas'),t('Every face counts','Setiap wajah penting'),
    t('<p>Color matching alone missed about 14 pets per portrait. We sort by brightness, then swap nearby ranks to improve color and avoid identical neighbors. A 53% layer of the original keeps details sharp.</p>','<p>Padanan warna sahaja tertinggal kira-kira 14 haiwan. Kami susun mengikut kecerahan dan tukar jubin untuk memperbaik warna dan mengelakkan jiran sama. Lapisan foto asal 53% mengekalkan butiran.</p>')+
    row(t('Photos · distinct rescuers','Foto · penyelamat berbeza'),'192')+
    row(t('Pets per portrait','Haiwan setiap potret'),'64 / 64')+
    row(t('Color error vs brightness sort','Ralat warna berbanding asas'),'36.99 → 35.83')+
    row(t('Repeated side neighbors','Jiran sisi sama'),'15.6% → 0%')+
    row(t('This device · placement','Peranti ini · padanan'),plan?plan.ms.toFixed(1)+' ms':'—')+
    '<p class="note">'+t('Mean RGB error (RMSE) before blending. Diagonal repeats rose from 11% to 15%. Very light or dark photos can lose contrast. PetFinder.my Adoption Prediction photos used for validation only. Synthetic gallery. Equal space does not guarantee equal attention or donations.','Ralat warna purata (RMSE) sebelum lapisan. Ulangan pepenjuru meningkat daripada 11% kepada 15%. Foto terlalu terang atau gelap mungkin hilang kontras. Foto PetFinder.my untuk ujian sahaja. Galeri rekaan. Ruang sama tidak menjamin perhatian atau sumbangan sama.')+'</p>')
  if(plan && atlas){
    const button=document.createElement('button')
    button.id='showLayouts'
    button.className='outline'
    button.textContent=t('Compare layouts on this photo →','Bandingkan susunan pada foto ini →')
    button.onclick=showLayouts
    $('dialogTitle').after(button)
  }
}

// Optional control. The studio, exports and rotation test also work without this asset.
const brightnessReady=import('./brightness.mjs').then(m=>m.place).catch(()=>null)
function showLayouts(){
  if(!plan || !atlas)return
  const current=plan
  const views={
    matched:[current.ids,t('In 96 photos, swaps cut side repeats from 16.6% to zero. Diagonal repeats rose from 11.2% to 15.3%.','Dalam 96 foto, pertukaran jubin mengurangkan ulangan sisi daripada 16.6% kepada sifar. Ulangan pepenjuru meningkat daripada 11.2% kepada 15.3%.')],
    reversed:[current.ids.slice().reverse(),t('The grid turns 180°. Each face stays upright and keeps the same neighbors.','Grid diputar 180°. Setiap wajah kekal tegak dengan jiran yang sama.')]
  }
  modal(t('Tile placement','Susunan jubin'),t('What changes?','Apa yang berubah?'),
    '<p class="layoutIntro">'+t('The same photo stays on top at 53% opacity. Each of the 64 faces appears 36 times.','Foto yang sama kekal di atas pada kelegapan 53%. Setiap satu daripada 64 wajah muncul 36 kali.')+'</p>'+
    '<canvas id="layoutPreview" width="1152" height="1152" role="img"></canvas>'+
    '<div class="options" id="layouts" role="group" aria-label="'+t('Tile placement','Susunan jubin')+'">'+
    '<button data-layout="matched">'+t('Matched','Padanan')+'</button>'+
    '<button data-layout="reversed">'+t('Rotated','Putaran')+'</button>'+
    '<button data-layout="brightness" hidden>'+t('Brightness','Kecerahan')+'</button>'+
    '<button data-layout="four" hidden>'+t('Four faces','Empat wajah')+'</button></div>'+
    '<div role="status" aria-atomic="true"><div class="repeatCounts">'+
    '<span>'+t('Side repeats','Ulangan sisi')+' <strong id="sideCount"></strong></span>'+
    '<span>'+t('Diagonal repeats','Ulangan pepenjuru')+' <strong id="diagCount"></strong></span></div>'+
    '<p id="placementNote"></p></div>'+
    '<div class="layoutLinks"><button id="backToStudy">← '+t('Photo test','Ujian foto')+'</button>'+
    '<a id="layoutStudy" target="_blank" rel="noopener noreferrer">'+t('96-photo study ↗','Kajian 96 foto ↗')+'</a></div>')
  const preview=$('layoutPreview'),buttons=[...$('layouts').children]
  function select(button){
    const [ids,description]=views[button.dataset.layout]
    // Copy the visible mosaic exactly, including the browser's choice of image resampling.
    if(ids===current.ids)preview.getContext('2d').drawImage(art,0,0)
    else draw(preview,source,atlas,{ids})
    preview.setAttribute('aria-label',button.textContent+' · '+description)
    for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
    let side=0, diagonal=0
    for(let i=0;i<ids.length;i++){
      const left=i%48>0,right=i%48<47
      if(left && ids[i]===ids[i-1])side++
      if(i<48)continue
      if(ids[i]===ids[i-48])side++
      if(left && ids[i]===ids[i-49])diagonal++
      if(right && ids[i]===ids[i-47])diagonal++
    }
    $('sideCount').textContent=side+' / 4,512'
    $('diagCount').textContent=diagonal+' / 4,418'
    $('placementNote').textContent=description
    $('layoutStudy').href='https://github.com/cz1993/mewsaic/tree/main/study/'+(button.dataset.layout==='four'?'neighbors':'ablation')
  }
  for(const b of buttons)b.onclick=()=>select(b)
  $('backToStudy').onclick=()=>$('model').click()
  select(buttons[0])
  brightnessReady.then(place=>{
    if(!place || !preview.isConnected || plan!==current)return
    views.brightness=[place(current.rgb,palette),t('Brightness sorting scored slightly higher on light and dark detail in all 96 photos. Side repeats averaged 16.6%.','Susunan mengikut kecerahan mendapat skor lebih tinggi untuk butiran cerah dan gelap dalam kesemua 96 foto. Purata ulangan sisi ialah 16.6%.')]
    buttons[2].hidden=false
  })
  // This optional preview never replaces the studio plan or its saved JPEG.
  import('./luma.mjs').then(({refine})=>{
    if(!preview.isConnected || plan!==current)return
    const ids=refine(current.rgb,palette,current.ids)
    views.four=[ids,t('Preview only. Each 2 × 2 block has four different pets. In a new test, light and dark detail improved on 91 of 96 photos. Tile colors matched less closely on all 96.',
      'Pratonton sahaja. Setiap blok 2 × 2 memaparkan empat haiwan berbeza. Dalam ujian baharu, butiran cerah dan gelap bertambah baik pada 91 daripada 96 foto. Padanan warna jubin kurang tepat pada kesemua 96 foto.')]
    buttons[3].hidden=false
  }).catch(()=>{ /* Leave the other views usable if this module is unavailable. */ })
}
// The gallery is essential. The separate sample sheet must never replace an owner's crop.
function galleryStatus(){
  $('choose').disabled=$('file').disabled=!atlas
  $('retryRow').hidden=loading || !!(samples && atlas)
  $('try').textContent=atlas && samples ? t('Or try a sample','Cuba contoh') :
    loading ? t('Loading photos…','Memuatkan foto…') :
    !atlas ? t('The rescue gallery could not load.','Galeri haiwan gagal dimuatkan.') :
    t('Samples unavailable. You can use your own photo.','Contoh tidak tersedia. Anda boleh guna foto sendiri.')
  if(!plan)$('caption').textContent=atlas ? t('Choose a photo to start','Pilih foto untuk bermula') :
    loading ? t('Loading the rescue gallery…','Memuatkan galeri haiwan…') :
    t('Please retry the gallery.','Sila cuba muatkan galeri semula.')
}
async function init(){
  if(loading)return
  loading=true
  localize()
  await Promise.allSettled([
    atlas || load('assets/rescues.jpg').then(image=>{atlas=image;galleryStatus()}),
    samples || load('assets/samples.jpg').then(image=>{samples=image})
  ])
  loading=false
  if(atlas && samples){
    photoNames.forEach((name,i)=>{
      const btn=document.createElement('button')
      btn.style.backgroundPosition=(i%2*100)+'% '+(Math.floor(i/2)*100)+'%'
      btn.ariaLabel=name;btn.title=name;btn.onclick=()=>useSample(i);$('pets').append(btn)
      btn.setAttribute('aria-pressed',String(i===sample))
    })
    if(!plan)useSample(0)
  }
  galleryStatus()
}
$('retry').onclick=init
function openStudioLink(){
  if(!dialog.open && plan){
    if(location.hash==='#placement')showLayouts()
    if(location.hash==='#stories')browse()
  }
}
window.addEventListener('hashchange',openStudioLink)
init().then(openStudioLink)
