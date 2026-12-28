'use strict';
(()=>{
 const status=document.createElement('small');
 status.id='historySync';
 $('syncLearner').after(status);
 const t=(zh,en)=>locale==='en'?en:zh;
 const empty=()=>({threads:[],results:{}});
 function flatten(db){
  const entries=new Map();
  for(const {messages,...thread} of db.threads){
   entries.set('thread:'+thread.id,thread);
   for(const message of messages)entries.set('message:'+message.id,{...message,threadId:thread.id});
  }
  for(const result of Object.values(db.results))entries.set('result:'+result.id,result);
  return entries;
 }
 async function fingerprints(entries){
  const encoder=new TextEncoder();
  return Object.fromEntries(await Promise.all([...entries].map(async ([key,item])=>{
   const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(item)));
   return [key,btoa(String.fromCharCode(...new Uint8Array(bytes)))];
  })));
 }
 function assemble(entries,db){
  const threads=new Map(),results={};
  for(const [key,item] of entries){
   if(key.startsWith('thread:'))threads.set(item.id,{...item,messages:[]});
   if(key.startsWith('result:'))results[item.id]=item;
  }
  for(const [key,item] of entries){
   if(key.startsWith('message:')&&(!item.resultId||results[item.resultId]))
    threads.get(item.threadId)?.messages.push(item);
  }
  for(const item of Object.values(results)){
   if(item.threadId&&!threads.has(item.threadId)){delete item.threadId;delete item.messageId}
  }
  const list=[...threads.values()];
  list.sort((a,b)=>(b.started||0)-(a.started||0));
  const active=db.active===undefined&&!$('ask').value&&!$('chatImages')?.childElementCount?list.find(x=>!x.side)?.id:threads.has(db.active)?db.active:null;
  const latest=Object.values(results).filter(x=>x.lines?.length&&['article','dialogue','role'].includes(x.type))
    .sort((a,b)=>b.created-a.created)[0]?.id;
  return {...db,threads:list,results,active,latest:results[db.latest]?db.latest:latest};
 }
 let busy=false,again=false,timer,cleanRaw,cleanRevision;
 function exchangeRequest(revision,changes){
  return debugTrace.request('/learner/history',{method:'POST',headers:{'X-Parleo':'sync','X-Profile':profile||'personal','Content-Type':'application/json'},
   body:JSON.stringify({revision,changes}),signal:AbortSignal.timeout(15000)});
 }
 function schedule(){
  clearTimeout(timer);
  timer=setTimeout(sync,250);
 }
 async function exchange(){
  const raw=localStorage.getItem(storageKey('learning'));
  const unchanged=raw===cleanRaw;
  const parse=()=>raw?JSON.parse(raw):empty();
  const db=unchanged?null:parse();
  const base=unchanged?{revision:cleanRevision,hashes:{}}:db.sync||{revision:0,hashes:{}};
  const entries=unchanged?new Map():flatten(db),hashes=unchanged?{}:await fingerprints(entries);
  const changes={};
  for(const [key,value] of entries)if(hashes[key]!==base.hashes[key])changes[key]=value;
  for(const key of Object.keys(base.hashes))if(!entries.has(key))changes[key]=null;
  const response=await exchangeRequest(base.revision,changes);
  if(response.status===401||response.status===403)location.reload();
  if(!response.ok)throw Error(String(response.status));
  const result=await response.json();
  if(result.revision!==base.revision||Object.keys(changes).length){
   const current=db||parse();
   const merged=unchanged?flatten(current):entries;
   for(const [key,value] of Object.entries(result.changes)){
    if(value===null)merged.delete(key);else merged.set(key,value);
   }
   const next=assemble(merged,current);
   next.sync={revision:result.revision,hashes:await fingerprints(flatten(next))};
   if(localStorage.getItem(storageKey('learning'))!==raw){again=true;return}
   save('learning',next);
   cleanRaw=JSON.stringify(next);cleanRevision=result.revision;
   window.dispatchEvent(new CustomEvent('parleo-history-loaded',{detail:{refresh:
    Object.keys(result.changes).some(k=>JSON.stringify(result.changes[k])!==JSON.stringify(changes[k]))}}));
  }else{cleanRaw=raw;cleanRevision=base.revision}
  status.textContent=t(' · 个人历史已同步',' · Personal history synced');
 }
 async function sync(){
  if(busy){again=true;return}
  busy=true;
  try{
   if(navigator.locks)await navigator.locks.request('parleo-history',exchange);
   else await exchange();
  }catch{
   status.textContent=t(' · 历史未同步，稍后重试',' · History not synced, retry pending');
  }finally{
   busy=false;
   if(again){again=false;schedule()}
  }
 }
 window.addEventListener('parleo-history-change',schedule);
 window.addEventListener('focus',schedule);
 window.addEventListener('online',schedule);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 setInterval(()=>{if(!document.hidden)sync()},15000);
 sync();
})();
