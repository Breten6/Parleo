const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');

(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'parleo-browser-'));
 const url='http://127.0.0.1:18766/#read';
 let browser;
 async function reopen(){
  await browser?.close();
  browser=await chromium.launchPersistentContext(dir,{channel:'chrome',viewport:{width:390,height:844}});
  const page=browser.pages()[0];
  page.setDefaultTimeout(7000);
  await page.goto(url);
  return page;
 }
 async function login(page){
  await page.fill('[name=name]','owner');
  await page.fill('[name=password]','disposable-test');
  await page.click('form button');
  await page.waitForSelector('html[data-profile=personal]');
 }
 try{
  let page=await reopen();
  const check=page.locator('[name=remember]');
  assert.ok(await check.isChecked());
  await check.uncheck();
  await page.click('nav button:last-child');
  assert.equal(await check.isChecked(),false);
  await page.click('nav button:first-child');
  await check.check();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.PARLEO_LOGIN_SCREEN)await page.screenshot({path:process.env.PARLEO_LOGIN_SCREEN});
  const other=await browser.newPage();
  await other.goto(url);
  await login(page);
  await other.waitForSelector('html[data-profile=personal]',{timeout:5000});
  assert.ok(!(await page.evaluate(()=>document.cookie)).includes('parleo_session'));
  const [session]=await browser.cookies(url);
  assert.ok(session.httpOnly&&session.expires>Date.now()/1000+29*86400);
  assert.equal(session.sameSite,'Strict');
  page=await reopen();
  await page.waitForSelector('html[data-profile=personal]');
  await page.route('http://localhost/**',route=>route.fulfill({contentType:'text/html',body:'<a href="'+url+'">Study</a>'}));
  await page.goto('http://localhost/link');
  await page.click('a');
  await page.waitForSelector('html[data-profile=personal]');
  assert.equal(page.url(),url);
  await page.click('#settingsButton');
  await page.click('#preferences > button:first-of-type');
  await page.waitForSelector('[name=name]');
  assert.equal((await browser.cookies(url)).length,0);
  page=await reopen();
  await page.uncheck('[name=remember]');
  await login(page);
  assert.equal((await browser.cookies(url))[0].expires,-1);
  page=await reopen();
  await page.waitForSelector('[name=name]');
  console.log('PASS persistent restart, external link, multiple tabs, logout and temporary restart');
 }finally{
  await browser?.close();
  await fs.rm(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
