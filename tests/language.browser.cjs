const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:375,height:800}});
  p.setDefaultTimeout(9000);
  await p.goto('http://127.0.0.1:18766/#chat');
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForFunction(()=>document.getElementById('scope')?.options.length>1&&textbook.current());
  const seen=[];
  await p.route('**/tutor/reply',route=>{
   const body=route.request().postDataJSON();
   seen.push(body.language);
   return route.fulfill({json:{text:'Mock reply '+body.language}});
  });
  for(const [q,expected] of [['bon','en'],['用法语解释 bien','fr'],['什么意思？','zh-CN'],['bien','en'],['Comment ça va ?','fr'],['How are you?','en'],['âge','zh-CN']]){
   if(q==='âge'){
    await p.selectOption('#language','zh-CN');
    await p.waitForFunction(()=>document.documentElement.lang==='zh-CN');
   }
   await p.fill('#ask',q);await p.press('#ask','Enter');
   await p.waitForFunction(n=>document.body.innerText.includes('Mock reply '+n)&&!$('submitChat').disabled,expected);
   assert.equal(seen.at(-1),expected,q);
  }
  assert.equal(seen.length,7);
  console.log('PASS per-message language and account fallback');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
