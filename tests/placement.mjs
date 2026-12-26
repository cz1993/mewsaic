import assert from 'node:assert/strict'
import {assign} from '../site/matcher.mjs'
import {palette} from '../site/atlas.mjs'
import {names,story} from '../site/stories.mjs'
assert.equal(new Set(names).size,64)
for (let i=0;i<64;i++) assert(!story(i,true).includes('undefined') && !story(i,false).includes('undefined'))
for (const c of [0,1,127,255]){
 const rgb=Array.from({length:2304},(_,i)=>c===1?[i%256,255-i%256,i%93]:[c,c,c])
 const result=assign(rgb,palette)
 assert.deepEqual(result,assign(rgb,palette))
 assert.equal(result.length,2304)
 for (let i=0;i<64;i++) assert.equal(result.filter(x=>x===i).length,36)
}
console.log('PASS · uniform, tied and varied images. All profiles and quotas present.')
