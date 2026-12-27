const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const url='https://parleo-practice.parleo.workers.dev/'
 const p=await browser.newPage({viewport:{width:390,height:844}})
 const click=s=>p.getByText(s,{exact:true}).first().click()
 const api=async(page,path,data,key)=>page.evaluate(async([path,data,key])=>{
  const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(data)})
  return [r.status,await r.json()]
 },[path,data,key])
 let key
 try{
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(url)
 const signup=await api(p,'register',{words:[2]})
 assert.equal(signup[0],200)
 key=signup[1].code
 await p.evaluate(k=>localStorage.setItem('parleo.sync.v1',k),key)
 await p.reload()
 await click('Vocabulary')
 await p.locator('article').first().waitFor()
 await p.locator('input').fill('bonjour');await click('Add words')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Synced · 1'))
 const q=await browser.newPage();await q.goto(url)
 const result=await api(q,'state',{},key)
 assert.equal(result[1].state.bank[0].w,'bonjour')
 assert.equal((await api(q,'state',{state:{},rev:0},key))[0],409)
 console.log('Sync, migration and conflict passed')
 for(const [tab,question,action] of [['Chat','Explain bonjour','Send'],['Reader','Vous êtes madame Falco ?','Analyze'],['Listening','A lost bicycle in Paris','Generate']]){
 await click(tab);await p.fill('textarea',question);await click(action)
 try{await p.locator('article').first().waitFor({timeout:60000})}catch(e){throw Error(await p.innerText('#status'))}
 console.log(tab,(await p.innerText('article:last-of-type')).slice(0,120))
 if(tab==="Listening"){await click("↻ Loop");await p.locator("#stop").waitFor();await click("■ Stop")}
 if(tab==="Reader")assert.match(await p.innerText("article:last-of-type"),/vu[. ‿]*zɛt/)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.screenshot({path:'/tmp/parleo-'+tab+'.png'})
 }
 }finally{if(key)await api(p,'delete',{},key);await browser.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
