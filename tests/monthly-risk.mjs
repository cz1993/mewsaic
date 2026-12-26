import assert from 'node:assert/strict'
import {risk} from '../site/shelter/risk.mjs'
import {netChange} from '../site/shelter/cash.mjs'

// All amounts in sen. Reference cases from an independent sum of
// per-visitor outcomes, with the full support retained (see study/monthly-risk.md).
const examples=[
  [[10,0,0,0,3000,0],11050,0.000479244453579],
  [[10,4,0,0,3000,0],-190,0.541273641825567],
  [[10,0,0,4,3000,0],-190,0.517660251739156],
  [[10,3,1,0,3000,2000],-880,0.567430272022161],
  [[0,0,0,1,3000,0],-5310,1],
  [[2,0,0,0,3000,0],210,0.40573490811138],
  [[4,2,0,1,1500,0],-1145,0.632638688406396],
  [[50,50,50,50,6000,25000],-606750,1]
]
for(const [args,expected,prob] of examples){
  const [g,s,r,d,prior,labor]=args
  const {net,loss}=risk(...args)
  const {items,net:lineTotal,needed}=netChange(g,s,r,prior,labor,d)
  assert.equal(net,expected)
  assert.equal(net,lineTotal)
  assert.equal(items.reduce((a,b)=>a+b),net)
  assert.equal(needed,Math.max(0,Math.ceil(-net/1355)))
  assert(Math.abs(loss-prob)<1e-10)
}
const p=.002
const underTwo=(1-p)**1000+1000*p*(1-p)**999
// With 210 sen of staff cost, two retained gifts break even exactly.
for(const labor of [0,209,210])assert(Math.abs(risk(2,0,0,0,1500,labor).loss-underTwo)<1e-12)
assert(risk(2,0,0,0,1500,211).loss>underTwo)
for(const row of [[3,4,0,0,3000,0],[3,1,4,0,3000,0],[1,0,0,51,3000,0],[1,0,0,0,100,0],[0,0,0,0,6000,25001],[1,0,0,true,3000,0]])assert.throws(()=>risk(...row),RangeError)
for(const d of [-1,991,1.1,null])assert.throws(()=>netChange(10,0,0,3000,0,d),RangeError)
console.log('PASS · monthly risk, exact break-even, lost ordinary gifts, refunds and invalid rates')
