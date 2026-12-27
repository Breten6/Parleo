const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:375,height:812}});
 p.setDefaultTimeout(7000);
 const lines=[["Je lui demande s'il a des amis en Italie.","意大利"],["Il dit qu'il a un ami italien qui parle italien.","回答"],["Je lui demande s'il a des amis en Suisse.","瑞士"],["Il dit qu'il a un ami suisse qui parle suisse.","回答"],["Nous quittons le café.","离开"]];
 await p.addInitScript(lines=>{
   localStorage.setItem('parleo.longDraft',JSON.stringify({data:{topic:'Paris'},result:{lines,status:'continue',metrics:{total:45,known_forms:[],hits:0,coverage:0}}}));
   localStorage.setItem('parleo.voice',JSON.stringify('fr-CA-Chirp3-HD-Aoede'));
 },lines);
 let calls=0;
 await p.route('**/reader/voices',r=>r.fulfill({json:{google:false}}));
 await p.route('**/reader/speech',r=>{const body=r.request().postDataJSON();if(!body.cloud_consent&&body.voice!=='Thomas')return r.fulfill({status:403,headers:{'X-Parleo-Speech':'confirm'}});return ++calls===1?r.fulfill({status:503}):r.continue()});
 await p.goto('http://127.0.0.1:8765/#listen');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>locale==='zh-CN');
 await p.waitForSelector('#player');
 await p.click('#play');
 assert.equal(calls,0);
 await p.click('#localVoice');
 await p.click('#trimStory');
 await p.waitForFunction(()=>document.querySelector('#lines').children.length===3);
 await p.click('#play');
 await p.waitForFunction(()=>document.querySelector('#error').innerText.includes('重试'));
 await p.click('#play');
 await p.waitForFunction(()=>document.querySelector('#progress').value>0);
 await p.click('#trimStory');
 assert.equal(await p.locator('#lines > *').count(),5);
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 console.log('PASS unfinished draft, cloud off, trim, failed line retry, Thomas playback and restore');
 }finally{await browser.close()}
})();
