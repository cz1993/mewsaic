// No photographs required. Exercise unusual inputs as well as ordinary seeds.
import assert from 'node:assert/strict'
import {assign} from '../../site/matcher.mjs'
import {palette} from '../../site/atlas.mjs'
import {refine as rgb} from './rgb.mjs'
import {refine as luma} from '../../site/luma.mjs'

const cells = f => Array.from({length: 2304}, (_, i) => f(i, i%48, Math.floor(i/48)))
function freeze(a) {
  a.forEach(Object.freeze)
  return Object.freeze(a)
}
function verify(ids) {
  assert(Array.isArray(ids) && ids.length === 2304)
  const count = Array(64).fill(0)
  for (const id of ids) {
    assert(Number.isInteger(id) && id >= 0 && id < 64)
    count[id]++
  }
  assert.deepEqual(count, Array(64).fill(36))
  for (let y=0; y<47; y++) for (let x=0; x<47; x++) {
    const p = y*48+x
    assert.equal(new Set([ids[p], ids[p+1], ids[p+48], ids[p+49]]).size, 4)
  }
}
const packed = cells((i,x,y) => Math.floor(y/6)*8 + Math.floor(x/6))
const stripes = cells(i => Math.floor(i/36))
const clean = cells((i,x,y) => (y%8)*8+x%8)
verify(clean)
assert.throws(() => verify(stripes))
const diagonal = clean.slice()
;[diagonal[49], diagonal[8]] = [diagonal[8], diagonal[49]]
assert.throws(() => verify(diagonal))
let state = 1326
function channel() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return state >>> 24
}
const random = () => [channel(), channel(), channel()]
const cases = [
  [cells(() => [0,0,0]), palette],
  [cells(() => [255,255,255]), palette],
  [cells(() => [99,99,99]), palette.map(() => [99,99,99])],
  [cells((i,x,y) => (x+y)%2 ? [255,0,0] : [0,100,100]), palette],
  [cells((i,x,y) => [x*5,y*5,140]), palette],
  [cells(i => palette[packed[i]]), palette],
  [cells(random), palette],
  [cells(random), palette.map(random)]
]
for (const [name, refine] of Object.entries({rgb, luma})) {
  let n = 0
  for (const [colors, bank] of cases) {
    freeze(colors)
    freeze(bank)
    for (const initial of [packed, stripes, clean, assign(colors, bank)]) {
      Object.freeze(initial)
      const first = refine(colors, bank, initial)
      verify(first)
      const second = refine(colors, bank, initial)
      assert.notEqual(first, initial)
      assert.notEqual(first, second)
      assert.deepEqual(first, second)
      n++
    }
  }
  console.log(name, n, 'balanced plans passed twice, including all 2,209 windows')
}
