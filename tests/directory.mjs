import assert from 'node:assert/strict'
import {order,names,story} from '../site/stories.mjs'

const ids=Array.from({length:64},(_,i)=>i)
assert.equal(names.length,64)
assert.equal(new Set(names).size,64)
for(const ms of [false,true]){
  const lines=ids.map(i=>story(i,ms))
  assert.equal(new Set(lines.map(s=>s.split('.')[0])).size,64)
  assert(lines.every(s=>s.length>25&&s.length<160))
}
for(const val of [-1,64,'0',true,undefined,{},null,NaN,Infinity,0.3]){
  assert.throws(()=>order(val),RangeError)
}
const pages=ids.map(order)
for(const phase of ids){
  const page=pages[phase]
  assert.deepEqual(page,order(phase))
  assert.deepEqual([...page].sort((a,b)=>a-b),ids)
  for(let i=0;i<64;i+=8){
    const block=page.slice(i,i+8)
    assert.equal(new Set(block.map(id=>id>>3)).size,8)
    assert.equal(new Set(block.map(id=>id%8)).size,8)
  }
  for(let i=1;i<64;i++)assert.notEqual(page[i]%2,page[i-1]%2)
  assert.deepEqual(pages.map(p=>p[phase]).sort((a,b)=>a-b),ids)
}
console.log('PASS · 64 starts × 64 positions, distinct bilingual stories, eight source rows, alternating cats and dogs')

// Compare the same starting ID across both methods.
const {palette}=await import('../site/atlas.mjs')
const light=palette.map(([r,g,b])=>(299*r+587*g+114*b)/1000)
function summarize(name,orders){
  let rows=0, span=0
  for(const order of orders){
    const first=order.slice(0,8)
    const values=first.map(i=>light[i])
    rows+=new Set(first.map(i=>i>>3)).size
    span+=Math.max(...values)-Math.min(...values)
  }
  console.log(name, '· mean source rows',rows/orders.length,'· mean luma span',(span/orders.length).toFixed(2))
}
summarize('Circular',ids.map(start=>ids.map(i=>(start+i)%64)))
summarize('Directory',pages)
