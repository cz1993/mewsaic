// Extend the earlier intercepted browser study without changing its export path.
import './instrument.mjs'
import {refine as rgb} from './rgb.mjs'
import {refine as luma} from './luma.mjs'

const baseline = window.prepare
window.compare = async (image, reverse) => {
  const {target, rgb: cells, palette, layouts: {matched}} = await baseline(image)
  for (const colors of [cells, palette]) {
    colors.forEach(Object.freeze)
    Object.freeze(colors)
  }
  Object.freeze(matched)
  const elapsed = {}
  const methods = Object.entries({rgb, luma})
  if (reverse) methods.reverse()
  for (const [name, refine] of methods) {
    const t = performance.now()
    const ids = refine(cells, palette, matched)
    elapsed[name] = performance.now() - t
    if (!Array.isArray(ids) || ids === matched || ids.length !== 2304 ||
        !Array.from(ids).every(Number.isInteger)) throw Error('invalid output')
    const again = refine(cells, palette, matched)
    if (again === ids || JSON.stringify(again) !== JSON.stringify(ids)) throw Error('unstable result')
    window.layouts[name] = ids
  }
  return {target, cells, palette, elapsed, layouts: {matched, rgb: window.layouts.rgb, luma: window.layouts.luma}}
}
