import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {setup,transact,fee} from '../worker/ledger.mjs'
const db=new DatabaseSync(':memory:')
const sql={exec:(q,...args)=>db.prepare(q).all(...args)}
setup(sql)
const id=crypto.randomUUID(), clock=100000000
const run=(a='give',i=id,n=1500,t=clock)=>transact(sql,a,i,n,t)
assert.equal(fee(1500),145)
assert.equal(run('reverse').error,404)
for(const n of [1,0,1499,1.5,'1500',-1500,1500000]) assert.equal(run('give',id,n).error,400)
assert.equal(run('charge').error,400)
assert.equal(run('give','bad').error,400)
assert.equal(run().net,1355)
assert.deepEqual(run(),run())
assert.equal(sql.exec('SELECT SUM(amount) AS n FROM gifts')[0].n,1500)
assert.equal(run('give',id,3000).error,409)
assert.equal(run('reverse').net,0)
assert.equal(run('reverse').net,0)
assert.equal(run().error,409)
for(let i=1;i<90;i++) assert.equal(run('give',crypto.randomUUID(),3000).charged,0)
assert.equal(run('give',crypto.randomUUID()).error,429)
assert.equal(run('reverse',id,1500,clock+86400001).error,404)
assert.equal(sql.exec('SELECT COUNT(*) AS n FROM gifts')[0].n,0)
console.log('PASS · integer pricing, replay, conflict, reversal, invalid inputs, limits and expiry')
