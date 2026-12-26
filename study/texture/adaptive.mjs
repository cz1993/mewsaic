// Separate broad lighting from a tile's color and fine texture. Fit an
// affine plane to luma. Keep most of that slope to preserve natural shading.
function profile(image) {
  const {data, width: n} = image;
  const count = n*n, mid = (n-1)/2, mean = [0,0,0];
  let xx=0, xy=0, yy=0;
  for (let y=0, i=0; y<n; y++) for (let x=0; x<n; x++, i+=4) {
    const a=data[i], b=data[i+1], c=data[i+2];
    const value=.299*a+.587*b+.114*c;
    mean[0]+=a; mean[1]+=b; mean[2]+=c;
    xx+=(x-mid)*value; xy+=(y-mid)*value; yy+=value*value;
  }
  for (let c=0;c<3;c++) mean[c]/=count;
  const light=.299*mean[0]+.587*mean[1]+.114*mean[2];
  const variance=Math.max(0,yy/count-light*light);
  const moment=(n*n-1)/12;
  const dx=xx/(count*moment), dy=xy/(count*moment);
  // Removing 30% of the slope leaves 70%² of its variance.
  const remaining=variance-.51*moment*(dx*dx+dy*dy);
  const norm=remaining>1e-6 ? Math.sqrt(variance/remaining) : 1;
  const texture=new Float32Array(3*count);
  for (let y=0,i=0,k=0;y<n;y++) for (let x=0;x<n;x++,i+=4) {
    const tilt=.30*((x-mid)*dx+(y-mid)*dy);
    for (let c=0;c<3;c++) texture[k++]=norm*(data[i+c]-mean[c]-tilt);
  }
  return {mean, light, sigma:Math.sqrt(variance), texture};
}

// Soft shoulders approach black and white without hard clipping.
function shoulder(x) {
  if (x<12) return 144/(24-x);
  if (x>243) return 255-144/(x-231);
  return x;
}

export function render(canvas, source, atlas, plan, draw) {
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const n=canvas.width, tile=n/48;
  draw(canvas,source,atlas,plan,0);
  const faces=[];
  for (const [p,id] of plan.ids.entries()) {
    if (!faces[id]) faces[id]=profile(ctx.getImageData(p%48*tile,Math.floor(p/48)*tile,tile,tile));
  }
  ctx.drawImage(source,0,0,n,n);
  const owner=ctx.getImageData(0,0,n,n), pixels=owner.data;
  const patches=plan.ids.map((id,p)=>{
    const face=faces[id], start=4*tile*(p%48+n*Math.floor(p/48));
    let sum=0, squares=0;
    for (let y=0;y<tile;y++) {
      let i=start+4*n*y;
      for (let x=0;x<tile;x++,i+=4) {
        const value=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];
        sum+=value; squares+=value*value;
      }
    }
    const light=sum/(tile*tile);
    const sigma=Math.sqrt(Math.max(0,squares/(tile*tile)-light*light));
    // Favor faint profiles and areas where owner detail competes with them.
    const weight=(.45+sigma/(sigma+12)) * (48/(13+face.sigma))**1.25;
    return {face,start,light,sigma,weight};
  });

  // Set one contrast budget across the portrait. No profile may disappear.
  const strength = x => Math.max(.21,Math.min(.98,x));
  let low=0, high=16;
  for (let step=0;step<18;step++) {
    const scale=(low+high)/2;
    let total=0;
    for (const p of patches) total+=strength(scale*p.weight);
    if (total<.52*patches.length) low=scale;
    else high=scale;
  }

  for (const [p,patch] of patches.entries()) {
    const {face,start,light,sigma,weight}=patch;
    const g=strength(high*weight);
    // Keep the owner's fine detail from overwhelming low-contrast faces.
    const limit=face.sigma>0 ? .65*g*face.sigma/Math.max(.1,sigma) : 1;
    const h=Math.min(.72,.96*g,limit);
    const base=plan.rgb[p].map((v,c)=>(.76-h)*v+.24*face.mean[c]+.14*(light-face.light));
    let k=0;
    for (let y=0;y<tile;y++) {
      let i=start+4*n*y;
      for (let x=0;x<tile;x++,i+=4) {
        pixels[i]=shoulder(base[0]+h*pixels[i]+g*face.texture[k++]);
        pixels[i+1]=shoulder(base[1]+h*pixels[i+1]+g*face.texture[k++]);
        pixels[i+2]=shoulder(base[2]+h*pixels[i+2]+g*face.texture[k++]);
      }
    }
  }
  ctx.putImageData(owner,0,0);
}
