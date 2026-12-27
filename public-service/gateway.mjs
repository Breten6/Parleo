// Keep all authentication, rendering, study data and model calls on the original server.
export default {
 async fetch(request, env) {
  const url = new URL(request.url)
  const reject = status => new Response(status===503?'Parléo is offline. Please try again shortly.':'Request denied.',{status,headers:{'Cache-Control':'no-store'}})
  if (!env.ORIGIN_URL || !env.PARLEO_GATE) return reject(503)
  if (!['GET','HEAD','POST','DELETE','PUT'].includes(request.method)) return reject(405)
  if (!['GET','HEAD'].includes(request.method) && request.headers.get('origin')!==url.origin) return reject(403)
  if (Number(request.headers.get('content-length'))>16*1024*1024) return reject(413)
  const headers = new Headers()
  for(const name of ['accept','content-type','cookie','origin','range','if-range','sec-fetch-site','x-profile','x-parleo','x-parleo-speech']){
   if(request.headers.has(name)) headers.set(name,request.headers.get(name))
  }
  headers.set('x-parleo-gate',env.PARLEO_GATE)
  const target = new URL(env.ORIGIN_URL)
  target.pathname = url.pathname
  target.search = url.search
  try{
   const upstream = await fetch(target,{method:request.method,headers,body:request.body,redirect:'manual',cache:'no-store'})
   if(upstream.status>=500 && upstream.status!==503)return reject(503)
   const response = new Response(upstream.body,upstream)
   response.headers.set('Cache-Control','private, no-store')
   response.headers.set('Strict-Transport-Security','max-age=31536000')
   return response
  }catch{return reject(503)}
 }
}
