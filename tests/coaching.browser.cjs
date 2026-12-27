const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu','--disable-background-networking']})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(15000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.route('**/reader/translation',r=>r.fulfill({json:{value:'学校'}}))
 await p.goto('http://127.0.0.1:18766/#chat')
 await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button')
 await p.waitForSelector('#ask')
 await p.waitForFunction(()=>/Synced|已同步/.test(document.querySelector('#syncLearner').textContent))
 const ai=[]
 p.on('request',r=>{if(r.url().includes('/tutor/reply'))ai.push(r.url())})
 await p.click('#fresh')
 await p.fill('#ask','考我 aller 的六个人称变位。')
 await p.click('#submitChat')
 await p.click('.launchPractice')
 for(const word of ['vais','vas','va','allons','allez','vont']){
  await p.fill('#recall',word);await p.click('#checkCard');await p.click('#nextCard')
 }
 assert.match(await p.innerText('#recallSession'),/6 \/ 6/)
 await p.click('#endPractice')
 assert.equal(ai.length,0)
 await p.reload();await p.waitForSelector('.launchPractice')
 await p.screenshot({path:'private/screens/coach.png'})
 assert.deepEqual(errors,[])
 console.log('PASS Chat conjugation, six interactive turns, reload, no model call')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
