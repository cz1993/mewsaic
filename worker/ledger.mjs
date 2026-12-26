// All amounts are integer sen. Only fictional demo events can enter this ledger.
export const gifts = [1500, 3000, 6000]
export const fee = n => 100 + Math.round(n*3/100)
export function setup(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, created INTEGER NOT NULL, amount INTEGER NOT NULL CHECK(amount IN (1500,3000,6000)), status TEXT NOT NULL CHECK(status IN (\'simulated\',\'reversed\')))')
  sql.exec('CREATE INDEX IF NOT EXISTS expiry ON gifts (created)')
}
// Called inside one synchronous storage transaction, with no intervening awaits.
export function transact(sql, action, id, amount, now) {
  if (!gifts.includes(amount) || !['give','reverse'].includes(action) ||
      typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)) {
    return {error:400}
  }
  sql.exec('DELETE FROM gifts WHERE created < ?',now-86400000)
  const prior = [...sql.exec('SELECT * FROM gifts WHERE id=?',id)][0]
  if (prior && prior.amount !== amount) return {error:409}
  if (action === 'give') {
    if (prior?.status === 'reversed') return {error:409}
    if (!prior) {
      if ([...sql.exec('SELECT count(*) AS n FROM gifts WHERE created>=?',now-60000)][0].n >= 90) return {error:429}
      sql.exec("INSERT INTO gifts VALUES (?,?,?,'simulated')",id,now,amount)
    }
  } else {
    if (!prior) return {error:404}
    sql.exec("UPDATE gifts SET status='reversed' WHERE id=? AND status='simulated'",id)
  }
  return {id, status:action==='give'?'simulated':'reversed', amount, fee:fee(amount),
          net:action==='give'?amount-fee(amount):0, created:prior?.created??now,
          beneficiary:'Rumah Teduh Demo', currency:'MYR', charged:0}
}
