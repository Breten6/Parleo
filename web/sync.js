'use strict';
(()=>{
 const t=(zh,en)=>locale==='en'?en:zh;
 const control=button('',()=>run(true));
 control.id='syncLearner';
 document.querySelector('header').after(control);
 const enabled=()=>!!profile||read('syncEnabled')===true;
 const label=()=>control.textContent=enabled()?t('同步词库与课次','Sync now'):t('开启词库与课次同步','Enable learner sync');
 label();
 const initialPosition=read('position');
 const local=()=>({wordBank:bank.snapshot(),position:read('position')});
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const headers={'X-Parleo':'sync','X-Profile':profile||'personal','Content-Type':'application/json'};
 async function request(data){
  const response=await debugTrace.request('/learner',{headers,method:data?'PUT':'GET',body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(response.status===401||response.status===403)location.reload();
  if(!response.ok)throw Error(response.status);
  return response.json();
 }
 async function exchange(manual){
  const remote=await request();
  const base=read('syncBase')||{wordBank:[],position:null,revision:0};
  const here=local();
  if(base.revision>remote.revision)throw Error('revision');
  let conflict=false;
  function choose(old,a,b){
   if(equal(a,b)||equal(old,b))return a;
   if(equal(old,a))return b;
   conflict=true;
   return a;
  }
  function merge(preferRemote){
   const [old,a,b]=[base,here,remote].map(x=>new Map(x.wordBank));
   const pick=(o,x,y)=>preferRemote?choose(o,y,x):choose(o,x,y);
   const wordBank=[];
   for(const w of new Set([...b.keys(),...a.keys()])){
    const state=pick(old.get(w),a.get(w),b.get(w));
    if(state)wordBank.push([w,state]);
   }
   const useRemote=profile&&!base.revision&&remote.position&&!initialPosition;
   return {wordBank,position:useRemote?remote.position:pick(base.position,here.position,remote.position)};
  }
  let next=merge(false);
  if(conflict){
   control.textContent=t('同步冲突 · 点击处理','Resolve sync conflict');
   if(!manual)return;
   if(confirm(t('冲突项使用 Mac 同步库中的值？取消后可选择本机。','Use server values for conflicts? Cancel for local options.')))next=merge(true);
   else if(!confirm(t('冲突项保留此设备的值？取消会暂停本次同步。','Keep this device’s conflicting values? Cancel to defer.')))return;
  }
  if(!read('syncBackup'))save('syncBackup',here);
  const result=equal(next.wordBank,remote.wordBank)&&equal(next.position,remote.position)?remote:
    await request({...next,revision:remote.revision});
  if(!equal(here,local()))throw Error('local change');
  if(!equal(here.wordBank,result.wordBank)){
   save('wordBank',result.wordBank);
   window.dispatchEvent(new StorageEvent('storage',{key:storageKey('wordBank')}));
  }
  if(result.position&&!equal(here.position,result.position))textbook.setPosition(result.position);
  save('syncBase',result);
  save('syncEnabled',true);
  control.textContent=t('已同步 · ','Synced · ')+new Date().toLocaleTimeString();
 }
 async function run(manual=false){
  if(control.disabled||(!manual&&(!enabled()||document.hidden)))return;
  control.disabled=true;
  try{
   if(navigator.locks)await navigator.locks.request('parleo-sync',()=>exchange(manual));
   else await exchange(manual);
  }catch(error){
   control.textContent=t('未同步 · 点击重试','Not synced · Retry')+' ('+(error.name==='Error'?error.message:error.name)+')';
  }finally{control.disabled=false}
 }
 let timer;
 for(const event of ["parleo-bank","parleo-position"])window.addEventListener(event,()=>{
  clearTimeout(timer);timer=setTimeout(()=>run(),500);
 });
 window.addEventListener('focus',()=>run());
 window.addEventListener('online',()=>run());
 document.addEventListener('visibilitychange',()=>run());
 setInterval(()=>run(),15000);
 setTimeout(()=>run(),0);
})();
