// Requires local course files and an isolated test server with simulated speech.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],lookups=[],replies=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{
   if(r.url().endsWith('/tutor/evidence'))lookups.push(r.postDataJSON());
   if(r.url().endsWith('/tutor/reply'))replies.push(r.postDataJSON());
  });
  p.setDefaultTimeout(12000);
  await p.goto('http://127.0.0.1:'+process.env.QA_PORT+'/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');
  const send=async(q,pattern,pdf)=>{
   await p.fill('#ask',q);const n=await p.locator('#thread .bubble').count();
   await p.press('#ask','Enter');
   await p.waitForFunction(n=>document.querySelectorAll('#thread .bubble').length>n&&!$('submitChat').disabled,n,{timeout:42000});
   const result=p.locator('#thread .answer').last(), body=await result.innerText();
   assert.match(body,pattern);assert.doesNotMatch(body,/必须说|没有更简单|Bonjour de France|OCR/);
   if(pdf)assert.ok(await result.locator('a[href$="#page='+pdf+'"]').count(),body);
   console.log('PASS',q,pdf||'');
  };
  await p.click('#fresh');
  await send('怎么问对方的地址？',/Quelle est ton adresse/,32);
  assert.deepEqual(lookups.at(-1).lessons,['1:3','1:2','1:1']);
  await p.click('#fresh');await p.click('#chooseScope');
  await p.locator('.scopeFooter button').first().click();await p.check('#pick-u1');await p.click('#applyScope');
  await send('写句子：« 我喜欢阅读» « 我喜欢舞蹈» 拍照',/对照教材原句/);
  await p.locator('#thread .lessonExamples summary').last().click();
  assert.match(await p.locator('#thread .lessonExamples').last().innerText(),/la photo/);
  await p.evaluate(()=>window.studyChat.attach('J’aime prendre des photos.'));
  await send('换一种形式，用photographe',/摄影师/,36);
  await send('第四课里比较简单的说法是怎样的',/J’aime la photo/,36);
  await p.reload();await p.waitForSelector('#thread .cite');
  await send('就是你好法语啊',/J’aime la photo/,36);
  await send('我喜欢拍照呢',/J’aime la photo/,36);
  await send('没有更简单的说法吗',/J’aime la photo/,36);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/practice.png'});
  await p.evaluate(()=>window.studyChat.side('J’aime prendre des photos.'));
  await p.fill('#sideAsk','第四课里有什么简单说法？');await p.press('#sideAsk','Enter');
  await p.waitForSelector('#sideLog a[href$="#page=36"]');
  assert.match(await p.innerText('#sideLog'),/J’aime la photo/);
  await p.click('[aria-label="关闭侧边对话"]');
  await send('那我喜欢阅读呢',/J’aime la lecture/,36);
  await send('第二课里怎么问这是谁？',/Qui est-ce/,28);
  await send('第七课里怎么问价钱？',/范围/);
  await p.click('#fresh');
  await send('第七课里怎么问价钱？',/combien/,51);
  await send('第十课里我步行去怎么说？',/pied/,66);
  await send('第二课原文中有 « Je voyage sur Mars » 吗？',/没找到/);
  assert.equal(replies.length,1);
  assert.deepEqual(errors,[]);
  assert.equal(await p.evaluate(()=>textbook.current().number),'3');
  console.log('PASS isolated book search and progress');
 }catch(e){console.error(e);process.exitCode=1}finally{await browser.close()}
})()
