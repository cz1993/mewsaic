// Integer sen, hypothetical only. The card fee is assumed to remain after a full refund.
export function netChange(gifts, replaced, refunds, ordinary, labor, skipped=0) {
  if (![gifts,replaced,refunds,ordinary,labor,skipped].every(Number.isInteger) ||
      skipped<0 || skipped+gifts>1000 || gifts<0 || gifts>1000 || replaced<0 || replaced>gifts || refunds<0 || refunds>gifts ||
      ![1500,3000,6000].includes(ordinary) || labor<0 || labor>1e8) throw RangeError('Invalid scenario')
  const items=[1500*gifts,-145*gifts,-1500*refunds,-(replaced+skipped)*(ordinary-100-3*ordinary/100),-labor,-2500]
  const net=items.reduce((a,b)=>a+b)
  return {items,net,needed:Math.max(0,Math.ceil(-net/1355))}
}
