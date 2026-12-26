import {assign} from '../site/shelter/gallery.mjs'
import {netChange} from '../site/shelter/cash.mjs'
import assert from 'node:assert/strict'

for (let n=4;n<=64;n++){
  for(const uniform of [true,false]){
    const x=Array.from({length:2304},(_,i)=>uniform?[80,80,80]:[i%256,i%9*27,i%231])
    const a=Array.from({length:n},(_,i)=>uniform?[140,140,140]:[i*3,i%7*22,255-4*i])
    const before=JSON.stringify([x,a])
    const ids=assign(x,a)
    assert.equal(ids.length,2304)
    assert.deepEqual(ids,assign(x,a))
    assert.equal(before,JSON.stringify([x,a]))
    const counts=Array(n).fill(0)
    for(const id of ids){
      assert(Number.isInteger(id)&&id>=0&&id<n)
      counts[id]++
    }
    assert(Math.max(...counts)-Math.min(...counts)<=1)
  }
}
console.log('PASS · balanced deterministic placement on tied and varied inputs at all 61 gallery sizes')
let tested=0
for (let g=0;g<=50;g++)for(let d=0;d<=g;d++)for(let r=0;r<=g;r++){
  for (const [b,afterFee] of [[1500,1355],[3000,2810],[6000,5720]])for (const labor of [0,2000,25000]){
    const {items,net,needed}=netChange(g,d,r,b,labor)
    assert.equal(net,(g-r)*1355-145*r-d*afterFee-labor-2500)
    assert.equal(items.reduce((a,b)=>a+b),net)
    assert(net+needed*1355>=0 && (!needed||net+(needed-1)*1355<0))
    tested++
  }
}
for (const x of [[1,2,0,1500,0],[0,0,1,1500,0],[1,0,0,25,0],[1,0,0,1500,-5],[true,0,0,1500,0],[2.5,0,0,1500,0]])assert.throws(()=>netChange(...x),RangeError)
console.log('PASS ·',tested,'accounting combinations and six invalid input tests')
