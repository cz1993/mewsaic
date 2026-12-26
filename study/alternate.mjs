// Transfer experiment. Four independent cell sets share the entire palette.
export function assign(rgb, atlas) {
  const n = atlas.length;
  const ids = new Array(2304);
  const cells = Array.from({length:4}, () => []);
  const tone = c => c[0]+c[1]+c[2];
  const tiles = atlas.map((_, i) => i).sort((a,b) => tone(atlas[a])-tone(atlas[b]) || a-b);
  const penalty = new Float64Array(2304*n);
  const score = new Float64Array(2304);
  for (let p=0; p<2304; p++) cells[2*((p/48|0)%2)+p%2].push(p);
  for (const [s,list] of cells.entries()) {
    list.sort((a,b) => tone(rgb[a])-tone(rgb[b]) || (a*997%2303)-(b*997%2303));
    // Interleave the four sorted streams. Each profile gets one contiguous
    // interval of ranks and exactly floor or ceil of the overall quota.
    list.forEach((p,k) => { ids[p] = tiles[Math.floor((4*k+s)*n/2304)]; });
  }
  function rmse(y) {
    let sum = 0;
    for (let p=0; p<2304; p++) {
      const a=rgb[p], b=atlas[y[p]];
      sum += (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
    }
    return Math.sqrt(sum/6912);
  }
  // Compare to global luminance sorting with the same total quotas.
  const light = c => 299*c[0]+587*c[1]+114*c[2];
  const rank = xs => xs.map((_,i)=>i).sort((a,b)=>light(xs[a])-light(xs[b]) || a-b);
  const fallback = new Array(2304), byLight = rank(atlas);
  rank(rgb).forEach((p,k)=>{ fallback[p] = byLight[Math.floor(k*n/2304)]; });
  const bound = rmse(fallback) + 2.85;
  function finish(y) {
    if (n !== 4) return y;
    // For four profiles a 2x2 repeating layout has exactly zero repeats.
    // Accept it only when it improves the objective within the same cap.
    const pattern = Array.from({length:2304}, (_,p) => p%2 + 2*((p/48|0)%2));
    const error = rmse(pattern);
    if (error > bound) return y;
    let edges = 0, corners = 0;
    for (let p=0;p<2304;p++) {
      if (p%48 && y[p]===y[p-1]) edges++;
      if (p>=48 && y[p]===y[p-48]) edges++;
      if (p>=48 && p%48 && y[p]===y[p-49]) corners++;
      if (p>=48 && p%48<47 && y[p]===y[p-47]) corners++;
    }
    return error <= rmse(y)+50*edges/4512+10*corners/4418 ? pattern : y;
  }
  let pressure = Math.min(1, (n+2)/12);
  for (let pass=0; pass<8; pass++) {
    // Linearize RMSE in total squared error, using half-squared distances.
    const scale = pressure*3*2304*Math.max(1,rmse(ids));
    const edge = 50*scale/4512, corner = 10*scale/4418;
    for (const list of cells) {
      // No two members of this set touch. All neighbor costs stay fixed.
      const groups = Array.from({length:n}, () => []);
      for (const p of list) {
        groups[ids[p]].push(p);
        penalty.fill(0,p*n,p*n+n);
        const r=p/48|0, c=p%48;
        for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) {
          if ((!dx && !dy) || r+dy<0 || c+dx<0 || r+dy>=48 || c+dx>=48) continue;
          penalty[p*n+ids[p+dy*48+dx]] += dx && dy ? corner : edge;
        }
      }
      // Select the most favorable cells for i, preserving both capacities.
      for (let a=0; a<n; a++) for (let b=a+1; b<Math.min(a+12,n); b++) {
        const i=tiles[a], j=tiles[b];
        const x=atlas[j][0]-atlas[i][0], y=atlas[j][1]-atlas[i][1], z=atlas[j][2]-atlas[i][2];
        const all=groups[i].concat(groups[j]), cut=groups[i].length;
        for (const p of all) {
          const v=rgb[p];
          score[p]=v[0]*x+v[1]*y+v[2]*z+penalty[p*n+i]-penalty[p*n+j];
        }
        all.sort((u,v)=>score[u]-score[v]);
        groups[i]=all.slice(0,cut);
        groups[j]=all.slice(cut);
      }
      for (let t=0;t<n;t++) for (const p of groups[t]) ids[p]=t;
    }
    if (pass >= 2) {
      const current = rmse(ids);
      if (current <= bound) return finish(ids);
      pressure *= Math.min(.9,Math.pow(2.7/(current-bound+2.85),.7));
    }
  }
  return finish(fallback);
}
