import {DurableObject} from 'cloudflare:workers'
import {setup,transact} from './ledger.mjs'
export class DemoFund extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env)
    setup(ctx.storage.sql)
  }
  record(action,id,amount) {
    return this.ctx.storage.transactionSync(() => transact(this.ctx.storage.sql,action,id,amount,Date.now()))
  }
}
function reply(body, status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}
export default {
 async fetch(request,env) {
   const url=new URL(request.url)
   if (!['/api/give','/api/reverse'].includes(url.pathname)) return reply({},404)
   if (request.method!=='POST') return reply({},405)
   if (request.headers.get('Origin')!==url.origin) return reply({},403)
   const length=Number(request.headers.get('Content-Length'))
   if (!length || length>160 || request.headers.get('Content-Type')!=='application/json') return reply({},400)
   const {success}=await env.LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'})
   if(!success) return reply({},429)
   const data=await request.json().catch(()=>null)
   if(!data || Object.keys(data).sort().join(',')!=='amount,id') return reply({},400)
   const fund=env.FUND.getByName('rumah-teduh-demo-v1')
   const result=await fund.record(url.pathname.slice(5),data.id,data.amount)
   return reply(result,result.error||200)
 }
}
