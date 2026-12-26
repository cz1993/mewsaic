// Run with Node 22+ from the validation folder. Never export profile or listing identifiers.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [bankFile,simpleFile,firstFile,secondFile,outFile]=process.argv.slice(2)
const read=p=>readFileSync(p,'utf8')
const {bank,targets}=JSON.parse(read(bankFile))
const load=async(path)=>(await import(pathToFileURL(path))).assign
const models={sort,nearest,scaled:await load(simpleFile),operator:await load(firstFile),challenger:await load(secondFile)}
const ranks=colors=>colors.map(([r,g,b],i)=>[299*r+587*g+114*b,i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1])
function sort(rgb,atlas) {
  const pos=ranks(rgb), ids=[], a=ranks(atlas)
  for(let k=0;k<2304;k++)ids[pos[k]]=a[Math.floor(k*a.length/2304)]
  return ids
}
const sq=(x,y)=>(x[0]-y[0])**2+(x[1]-y[1])**2+(x[2]-y[2])**2
function nearest(rgb,atlas){
  return rgb.map(x=>atlas.reduce((j,y,k)=>sq(x,y)<sq(x,atlas[j])?k:j,0))
}
function validate(ids,n){
  assert(Array.isArray(ids) && ids.length===2304)
  const counts=Array(n).fill(0)
  for(const id of ids){
    assert(Number.isInteger(id)&&id>=0&&id<n)
    counts[id]++
  }
  return counts
}
// Fixtures on all legal sizes. No reading the held-out bank to decide on a method.
for (const fn of [models.operator,models.challenger,models.scaled,sort]) {
  for(let n=4;n<=64;n++){
    const x=Array.from({length:2304},(_,i)=>n%3?[i%56,100,75]:[100,100,100])
    const a=Array.from({length:n},(_,i)=>n%2?[i%7,0,0]:[255,255,255])
    const old=JSON.stringify([x,a])
    const ids=fn(x,a)
    assert.deepEqual(ids,fn(x,a));assert.equal(old,JSON.stringify([x,a]))
    const v=validate(ids,n)
    assert(Math.max(...v)-Math.min(...v)<=1)
  }
}
assert.equal(targets.length,64);assert.equal(Object.keys(bank).length,20)
const lines=['roster,group,subject,species,method,rmse,side,diag,coverage,loss,ms,hash']
for (const [group,atlas] of Object.entries(bank)){
  const n=atlas.length
  assert.equal(n,Number(group.split('_')[0]))
  for(const [i,{rgb,species}] of targets.entries()) {
    const signature=JSON.stringify([rgb,atlas])
    for(const [name,fn] of Object.entries(models)){
      const t=performance.now(),ids=fn(rgb,atlas),ms=performance.now()-t
      assert.equal(signature,JSON.stringify([rgb,atlas]))
      const counts=validate(ids,n)
      if(name!=='nearest')assert(Math.max(...counts)-Math.min(...counts)<=1)
      let side=0,diag=0,sse=0
      for(let p=0;p<2304;p++){
        sse+=sq(rgb[p],atlas[ids[p]])
        if(p%48>0)side+=Number(ids[p]===ids[p-1])
        if(p>=48){
          side+=Number(ids[p]===ids[p-48])
          if(p%48>0)diag+=Number(ids[p]===ids[p-49])
          if(p%48<47)diag+=Number(ids[p]===ids[p-47])
        }
      }
      const rmse=Math.sqrt(sse/6912)
      side/=4512;diag/=4418
      const hash=createHash('sha256').update(Buffer.from(ids)).digest('hex')
      lines.push([n,group,i,species,name,rmse,side,diag,counts.filter(Boolean).length,rmse+50*side+10*diag,ms,hash].join(','))
    }
  }
  console.log(group,lines.length-1)
}
writeFileSync(outFile,lines.join('\n')+'\n')
