const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const url='http://127.0.0.1:18766/#today';
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(8500);
  const go=async id=>{await p.click('a[href="#'+id+'"]');await p.waitForSelector('#'+id)};
  const shot=async key=>p.screenshot({path:'private/screens/'+key+'.png'});
  await p.goto(url);
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>window.practice&&textbook.current()&&/synced/i.test(document.querySelector('#historySync').textContent));
  await go('library');
  const report=await p.evaluate(()=>{
   bank.importTerms(['âge','aller','adresse','garage','ami','français']);
   const initial=read('learning')||{threads:[],results:{}};
   initial.threads.push({id:'load',messages:Array.from({length:90},(_,i)=>({id:'m'+i,prompt:'bonjour',answer:{text:'Un exemple. '.repeat(150)}}))});
   save('learning',initial);
   const get=Storage.prototype.getItem,delays=[];let reads=0;
   Storage.prototype.getItem=function(k){if(k===storageKey('learning'))reads++;return get.call(this,k)};
   try{
    for(let i=0;i<20;i++){
     const a=performance.now();$('bankSearch').value=['a','ag','age',''][i%4];$('bankSearch').oninput();delays.push(performance.now()-a);
    }
   }finally{Storage.prototype.getItem=get}
   return {reads,medianMs:delays.sort((a,b)=>a-b)[10],events:delays.length};
  });
  console.log(JSON.stringify(report));assert.ok(report.reads<=report.events);
  assert.deepEqual(errors,[]);
  console.log('PASS search_perf');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
