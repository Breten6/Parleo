// Keep all authentication, rendering, study data and model calls on the original server.
function offlinePage(){
 const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Parléo · Offline</title>
<style>
body{font:17px/1.6 system-ui;margin:12vh auto;padding:24px;max-width:30rem;background:#f4f6f2;color:#164a3d}
h1{font:bold 42px Georgia}a{display:inline-block;padding:12px 20px;border-radius:12px;background:#12624f;color:white}
@media(prefers-color-scheme:dark){body{background:#10231d;color:#edf6ef}}
</style><h1>Parléo</h1>
<p>The study server is temporarily unavailable. Try again in a moment.</p>
<p lang="zh-CN">学习服务暂时无法连接，请稍后重试。</p>
<a href="">Retry · 重试</a></html>`
 return new Response(html,{status:503,headers:{
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Retry-After':'30',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  'Referrer-Policy':'no-referrer'
 }})
}
export default {
 async fetch(request, env) {
  const url = new URL(request.url)
  const landing = request.method==='GET' && url.pathname==='/' && request.headers.get('accept')?.includes('text/html')
  const reject = status => status===503&&landing?offlinePage():new Response(status===503?'Parléo is offline. Please try again shortly.':'Request denied.',{status,headers:{'Cache-Control':'no-store'}})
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
   if(upstream.status>=500 && (landing||upstream.status!==503))return reject(503)
   const response = new Response(upstream.body,upstream)
   response.headers.set('Cache-Control','private, no-store')
   response.headers.set('Strict-Transport-Security','max-age=31536000')
   return response
  }catch{return reject(503)}
 }
}
