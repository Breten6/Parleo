import assert from 'node:assert/strict'
import gateway from '../public-service/gateway.mjs'
const url='https://unit.invalid/'
const env={ORIGIN_URL:'https://offline.invalid',PARLEO_GATE:'fixture'}
const page=()=>new Request(url,{headers:{Accept:'text/html'}})
for(const response of [undefined,new Response('internal',{status:503}),new Response('proxy',{status:502})]){
 globalThis.fetch=async()=>{if(!response)throw Error('offline');return response}
 const r=await gateway.fetch(page(),env)
 assert.equal(r.status,503)
 assert.equal(r.headers.get('Cache-Control'),'no-store')
 assert.match(await r.text(),/Retry · 重试/)
}
const api=await gateway.fetch(new Request(url+'learner'),{})
assert.equal(api.status,503)
assert.doesNotMatch(await api.text(),/html/)
assert.equal((await gateway.fetch(new Request(url,{method:'POST'}),env)).status,403)
globalThis.fetch=async()=>new Response('login')
assert.equal(await (await gateway.fetch(page(),env)).text(),'login')
console.log('PASS offline fallback, API separation and origin checks')
