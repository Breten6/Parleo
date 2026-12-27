const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(6000)
 const errors=[],speech=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().endsWith('/speech'))speech.push(r.postDataJSON())})
 await p.route('**/reader/translation',r=>r.fulfill({json:{value:'测试译文'}}))
 await p.route('**/reader/ipa',r=>r.fulfill({json:{value:'sal y'}}))
 await p.goto('http://127.0.0.1:18766/#read')
 await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button')
 await p.waitForSelector('#readNow')
 await p.waitForFunction(()=>document.querySelector('#historySync')?.textContent)
 const go=async name=>{await p.click('#sections a[href="#'+name+'"]');await p.waitForSelector('#'+name)}
 const shot=name=>p.screenshot({path:'private/screens/'+name+'.png'})
 const phase=process.argv[2]||'final'
 console.log(phase,await p.locator('#readNow').boundingBox())
 for(const w of [390,1280]){
 await p.setViewportSize({width:w,height:844})
 for(const tab of ['read','textbook','library','listen','chat']){
 await go(tab);await shot(phase+w+tab)
 }}
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
