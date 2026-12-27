'use strict';
(async()=>{
 if(location.hostname.endsWith('.github.io')){  const link=node('a','Open cloud practice with AI and sync ↗');link.href='https://parleo-practice.parleo.workers.dev/';link.className='cloudLink';document.querySelector('main').prepend(link);return; }
 try{if(!(await (await fetch('/api/status')).json()).online)return}catch{return}
 const control=$('account'),dialog=$('access'),field=$('key'),feedback=$('feedback');
 let token='',pending=false;
 try{token=localStorage.getItem('parleo.sync.v1')||''}catch{}
 async function call(path,data={},key=token){
  const headers={'Content-Type':'application/json'};
  if(key)headers.Authorization='Bearer '+key;
  const response=await fetch('/api/'+path,{method:'POST',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(45000)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Service unavailable.');
  return result;
 }
 function labels(){
  control.textContent=token?'Account':'Sign in';control.hidden=false;
  $('join').hidden=$('enter').hidden=!!token;
  $('leave').hidden=$('erase').hidden=$('reveal').hidden=!token;
  field.hidden=!!token;field.readOnly=!!token;field.value='';
  $('info').textContent=token?'Your words and last lesson sync across devices. Keep your key private. Anyone with it can access or delete your account.':'Create a free account with your saved words or enter your private sync key. No email or password reset. Keep a copy of your key.';
 }
 control.onclick=()=>{labels();feedback.textContent='';dialog.showModal()};
 $('reveal').onclick=()=>{field.value=token;field.hidden=false;field.type='text';field.select()};
 dialog.onclose=()=>{field.value='';field.type='password'};
 function display(state,restore){
  saved=new Set(state.words.map(i=>terms[i]));
  if(restore)unit=state.lesson;
  if(bank||restore)render();else select(selected.w,selected.row);
 }
 async function locked(task){
  if(pending)return;
  pending=true;feedback.textContent='';$('notice').textContent='';
  try{await task()}catch(error){
   const msg=error.message||'Sync unavailable.';
   if(dialog.open)feedback.textContent=msg;else $('notice').textContent=msg;
  }finally{pending=false}
 }
 async function login(key,created){
  const state=await call('sync',created?{lesson:unit}:{},key);
  token=key;labels();display(state,true);
  try{localStorage.setItem('parleo.sync.v1',key)}catch{feedback.textContent='This session will not persist.'}
  if(created){$('reveal').click();feedback.textContent='Account created. Save your private key now.'}
  else dialog.close();
 }
 $('join').onclick=()=>locked(async()=>{
  const result=await call('register',{words:[...saved].map(w=>terms.indexOf(w))});
  await login(result.code,true);
 });
 $('enter').onclick=()=>locked(()=>login(field.value.trim(),false));
 function logout(){
  token='';try{localStorage.removeItem('parleo.sync.v1')}catch{}
  location.reload();
 }
 $('leave').onclick=()=>{if(!pending)logout()};
 $('erase').onclick=()=>locked(async()=>{
  if(!confirm('Delete this sync account and its cloud data permanently?'))return;
  await call('delete');logout();
 });
 window.saveOnline=w=>{
  if(!token)return false;
  locked(async()=>display(await call('sync',{word:terms.indexOf(w),saved:!saved.has(w)}),false));
  return true;
 };
 window.lessonOnline=()=>{if(token)locked(()=>call('sync',{lesson:unit}))};
 function refresh(){if(token&&!pending&&!dialog.open)locked(async()=>display(await call('sync'),true))}
 labels();refresh();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!form.querySelector('input').value&&!$('log').textContent)refresh()});
 $('privacy').textContent='Cloud sync stores saved word IDs and the last lesson. Your question, selection and previous exchange go to Cloudflare Workers AI when you press Ask. Do not include private information. AI can make mistakes.';
 $('mode').textContent='Cloud AI';$('enable').hidden=true;
 $('hint').textContent='5 AI questions per network daily. Guided practice is unlimited.';
 form.hidden=false;form.querySelector('input').placeholder='Ask about this line…';
 let previous='',last=-1;
 form.onsubmit=async e=>{
  e.preventDefault();
  const field=form.querySelector('input'),question=field.value.trim(),id=revision;
  if(!question||form.lastElementChild.disabled)return;
  if(last!==id)previous='';
  form.lastElementChild.disabled=true;
  const reply=node('p','Thinking…');$('log').append(node('p',question),reply);
  try{
   const result=await call('ask',{question,line:selected.w+' — '+selected.row[0],previous},'');
   if(id===revision){reply.textContent=result.text;field.value='';previous=(question+' '+result.text).slice(0,700);last=id}
  }catch(error){reply.textContent=error.message}
  finally{form.lastElementChild.disabled=false;reply.scrollIntoView({block:'nearest'})}
 };
})();
