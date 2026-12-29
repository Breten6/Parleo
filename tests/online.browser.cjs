const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url='https://parleo-practice.parleo.workers.dev/'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  await page.goto(url)
  await page.locator('input[name=name]').waitFor()
  assert.ok(await page.locator('html[data-session-options]').count())
  assert.ok(await page.locator('[name=remember]').isChecked())
  assert.equal(await page.locator('[name=invite]').count(),1)
  assert.equal(await page.locator('[name=owner]').count(),0)
  assert.equal((await page.request.post(url+'account/invite',{headers:{Origin:url.slice(0,-1),'X-Parleo':'account'}})).status(),401)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await page.screenshot({path:'private/p0/screens/full-login.png'})
  const testCode='Test1234'.repeat(3)
  const guest=await browser.newPage({viewport:{width:375,height:812}})
  await guest.goto(url+'#invite='+testCode)
  assert.equal(await guest.isVisible('[name=invite]'),true)
  assert.equal(await guest.inputValue('[name=invite]'),testCode)
  assert.equal(guest.url(),url)
  assert.equal(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  for(const path of ['textbook/assets/student.pdf','textbook/one','tutor/catalog','tutor/workbook-clip/3-1-q.jpg','tutor/passages/1/1','learner','reader/recordings','study/app.js','speech-engine/phones.onnx','study/phone-worker.js']){
   const r=await page.request.get(url+path,{headers:{Range:'bytes=0-2','X-Profile':'personal'}})
   assert.equal(r.status(),401,path)
  }
  const status=await page.evaluate(async()=> (await fetch('/account/login',{method:'POST',headers:{'X-Parleo':'account','Content-Type':'application/json'},body:'{}'})).status)
  assert.equal(status,400)
  console.log('PASS public login, mobile layout, anonymous isolation and POST forwarding')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
