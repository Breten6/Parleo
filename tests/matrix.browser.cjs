const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu']})
 try{
 const c=await b.newContext({viewport:{width:390,height:844}})
 const errors=[],issues=[]
 c.setDefaultTimeout(18000)
 c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
 const p=await c.newPage()
 const url='http://127.0.0.1:18766/'
 await p.goto(url+'#read')
 await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button')
 await p.waitForSelector('#readNow')
 const sample='Bonjour, Madame Falco. Vous allez bien ?'
 await p.fill('#sourceText',sample)
 await p.waitForFunction(()=>/Synced|已同步/.test(document.getElementById('syncLearner').textContent))
 if(await p.evaluate(()=>window.currentLessonTerms?.length>0))assert.match(await p.textContent('#today'),/Mastered \d+\/\d+|已掌握 \d+\/\d+/)
 await p.waitForFunction(()=>document.querySelector('#historySync').textContent)
 for(const lang of ['zh-CN','en']){
  await p.selectOption('#language',lang)
  await p.waitForFunction(l=>locale===l,lang)
  for(const width of [320,375,390,430,768,1280,1440]){
   await p.setViewportSize({width,height:844})
   for(const theme of ['light','dark']){
    await p.evaluate(v=>{const el=document.querySelector('#theme');el.value=v;el.dispatchEvent(new Event('change'))},theme)
    for(const name of ['read','today','textbook','library','listen','chat']){
     const result=await p.evaluate(tab=>{
      location.hash=tab;showPanel()
      const y=document.getElementById('readNow').getBoundingClientRect().bottom
      return {wide:document.documentElement.scrollWidth-innerWidth,nav:new Set([...document.querySelectorAll('#sections a')].map(x=>x.offsetTop)).size,
       visible:document.getElementById(tab).getBoundingClientRect().width>0,y,
       night:document.documentElement.classList.contains('night')}
     },name)
     if(result.wide>0||result.nav!==1||!result.visible||name==='read'&&width<=430&&result.y>400||result.night!==(theme==='dark'))issues.push({width,lang,theme,name,...result})
     if([390,1280].includes(width)&&((theme==='light'&&lang==='en')||(theme==='dark'&&lang==='zh-CN')))await p.screenshot({path:'private/screens/'+lang+width+name+'.png'})
    }
   }
  }
 }
 await c.setOffline(true)
 await p.waitForSelector('main>.notice:not([hidden])')
 await p.click('a[href="#read"]')
 await p.fill('#sourceText',sample+' Très bien !')
 await p.close()
 await c.setOffline(false)
 const q=await c.newPage();await q.goto(url+'#read')
 await q.waitForSelector('#sourceText')
 assert.equal(await q.inputValue('#sourceText'),sample+' Très bien !')
 console.log('layout issues',issues.slice(0,8),issues.length,'errors',errors)
 assert.deepEqual(issues,[]);assert.deepEqual(errors,[])
 console.log('PASS 168 viewport, language, panel and theme checks, offline editing, close and reopen')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
