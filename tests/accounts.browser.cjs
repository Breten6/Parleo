const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const url='http://127.0.0.1:18766/#chat';
  const open=async width=>{
   const p=await b.newPage({viewport:{width,height:810}});
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>console.error(e.message));
   await p.goto(url);
   await p.waitForSelector('form input[name=name]');
   return p;
  };
  let code;
  const login=async(p,name='owner')=>{
   if(name!=='owner'){
    await p.goto(new URL('/#invite='+code,url).href);
    await p.waitForSelector('[name=invite]');
    assert.equal(await p.inputValue('[name=invite]'),code);
    assert.ok(!p.url().includes(code));
    await p.fill('[name=invite]',' '+code.slice(0,10)+'\u200b'+code.slice(10)+' ');
   }
   await p.fill('[name=name]',name);
   await p.fill('[name=password]','disposable-test');
   await p.click('form button');
   await p.waitForFunction(()=>/已同步|Synced/.test(document.querySelector('#syncLearner')?.textContent)&&/已同步|synced/.test(document.querySelector('#historySync')?.textContent));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  const a=await open(1200);
  assert.equal((await a.request.get(new URL('/learner',url).href)).status(),401);
  await a.evaluate(()=>{
   localStorage.setItem('parleo.wordBank',JSON.stringify([['bonjour','master']]));
   localStorage.setItem('parleo.position',JSON.stringify({volume:'A1',unit:'1',number:'4'}));
   localStorage.setItem('parleo.learning',JSON.stringify({results:{},threads:[{id:'one',messages:[{id:'first',prompt:'Bonjour',answer:{text:'Hello'}}]}],active:'one'}));
  });
  await login(a);
  const phone=await open(375);
  await login(phone);
  await phone.waitForSelector('#msg-first');
  assert.deepEqual(await phone.evaluate(()=>[bank.mastered(),textbook.current().number]),[['bonjour'],'4']);
  await phone.evaluate(()=>{save('wordBank',[...bank.snapshot(),['salut','revise']]);textbook.setPosition({...textbook.current(),number:'5'})});
  await phone.waitForFunction(()=>read('syncBase').position.number==='5');
  await a.bringToFront();
  await a.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await a.waitForFunction(()=>bank.all().includes('salut')&&textbook.current().number==='5');

  await a.click('#settingsButton');await a.click('#createInvite');
  await a.waitForFunction(()=>!document.querySelector('#createInvite').disabled);
  code=await a.inputValue('#inviteCode');
  const link=await a.inputValue('#inviteLink');
  assert.equal(code.length,24);
  assert.equal(link,new URL('/#invite='+code,url).href);
  await a.keyboard.press('Escape');
  await a.click('#preferences > button:first-of-type');
  await a.waitForSelector('[name=name]');
  assert.equal((await a.request.get(new URL('/learner',url).href)).status(),401);
  await login(a,'second');
  assert.equal(await a.locator('#createInvite').count(),0);
  assert.deepEqual(await a.evaluate(()=>bank.all()),[]);
  assert.equal(await a.locator('#msg-first').count(),0);
  assert.equal((await a.request.get(new URL('/learner',url).href,{headers:{'X-Profile':'personal','X-Parleo':'sync'}})).status(),403);
  console.log('PASS private login, legacy import, two-way sync, logout, registration and profile isolation');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
