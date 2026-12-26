// Rebuild from the ends of the tone distribution, then jointly update
// eligible cells of two face classes at a time on independent grid sets.
export function refine(rgb, palette, seed) {
  const tone = ([r,g,b]) => (299*r + 587*g + 114*b)/1000;
  const light = rgb.map(tone), levels = palette.map(tone);
  const cells = rgb.map((_,i) => i).sort((i,j) => light[i]-light[j] || seed[i]-seed[j] || i-j);
  const faces = palette.map((_,i) => i).sort((i,j) => levels[i]-levels[j] || i-j);
  const groups = [[],[],[],[]];
  const neighbors = rgb.map((_,p) => {
    const x=p%48, y=p/48|0, near=[];
    groups[2*(y%2)+x%2].push(p);
    for (let r=Math.max(0,y-1);r<=Math.min(47,y+1);r++)
      for (let c=Math.max(0,x-1);c<=Math.min(47,x+1);c++)
        if (48*r+c!==p) near.push(48*r+c);
    return near;
  });
  const ids = new Array(2304).fill(-1), available = new Uint8Array(64).fill(36);
  const blocked = rgb.map(() => new Uint8Array(64));
  function set(p,t) {
    const old = ids[p];
    for (const q of neighbors[p]) {
      if (old>=0) blocked[q][old]--;
      blocked[q][t]++;
    }
    ids[p]=t;
  }

  for (let k=0;k<2304;k++) {
    const start = k%2 ? 63 : 0, step = k%2 ? -1 : 1;
    const i = k%2 ? 2303-(k>>1) : k>>1, p = cells[i];
    let a=start;
    while (!available[faces[a]]) a+=step;
    let b=a;
    while (b>=0 && b<64 && (!available[faces[b]] || blocked[p][faces[b]])) b+=step;
    if (b>=0 && b<64) {
      set(p, faces[b]);
      available[faces[b]]--;
    } else {
      // All remaining faces touch p. Move one nearby in tone to p,
      // then put the waiting face in its vacated position.
      const t=faces[a];
      for (let j=i-step; j>=0 && j<2304; j-=step) {
        const q=cells[j], u=ids[q];
        if (!blocked[p][u] && !blocked[q][t]) {
          set(p,u);
          set(q,t);
          available[t]--;
          break;
        }
      }
    }
  }

  const target = new Float64Array(2304), key = new Float64Array(2304);
  for (let pass=0;pass<3;pass++) for (const group of groups) {
    const buckets = palette.map(()=>[]);
    for (const p of group) {
      buckets[ids[p]].push(p);
      // Encourage local brightness differences to resemble the owner's.
      let residual=0;
      for (const q of neighbors[p]) residual += levels[ids[q]]-light[q];
      target[p]=light[p]+.65*residual/neighbors[p].length;
    }
    for (let i=0;i<64;i++) for (let j=i+1;j<Math.min(64,i+11);j++) {
      const a=faces[i], b=faces[j];
      const fromA=buckets[a].filter(p=>!blocked[p][b]);
      const fromB=buckets[b].filter(p=>!blocked[p][a]);
      if (!fromA.length || !fromB.length) continue;
      const free=fromA.concat(fromB);
      const dr=palette[b][0]-palette[a][0], dg=palette[b][1]-palette[a][1], db=palette[b][2]-palette[a][2];
      // Difference in squared costs up to a constant and a common factor.
      for (const p of free) {
        const v=rgb[p];
        key[p]=(levels[b]-levels[a])*target[p]+.18*(dr*v[0]+dg*v[1]+db*v[2]);
      }
      free.sort((p,q)=>key[p]-key[q]);
      buckets[a]=buckets[a].filter(p=>blocked[p][b]).concat(free.slice(0,fromA.length));
      buckets[b]=buckets[b].filter(p=>blocked[p][a]).concat(free.slice(fromA.length));
    }
    // No two cells of one group touch, so exclusions stayed valid.
    for (const t of faces) for (const p of buckets[t]) if (ids[p]!==t) set(p,t);
  }
  return ids;
}
