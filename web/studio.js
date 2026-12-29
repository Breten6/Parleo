'use strict';
const studio=(()=>{
 const t=(en,zh)=>locale==='en'?en:zh;
 const node=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
 const choice=(labels,fn)=>{
  const s=node('select');
  labels.forEach(([id,name])=>s.add(new Option(name,id)));
  s.onchange=()=>fn(s.value);return s;
 };
 const labels=[];
 function label(el,en,zh){labels.push([el,en,zh]);el.textContent=t(en,zh);return el}
 function remember(key,value){
  try{save(key,value);return true}catch{notice.textContent=msg('storageFail');notice.hidden=false;return false}
 }
 const head=document.querySelector('header'),nav=$('sections'),notice=node('div','','notice');
 notice.hidden=true;notice.setAttribute('role','alert');head.after(notice);
 const menu=node('dialog');menu.id='preferences';document.body.append(menu);
 const toggle=button('',()=>menu.showModal());toggle.id='settingsButton';
 const close=button('×',()=>menu.close());close.setAttribute('aria-label','Close / 关闭');
 const title=node('div','','bar');title.append(label(node('h2'),'Settings','设置'),close);
 menu.append(title,...head.querySelectorAll('button'),$('syncLearner'),$('historySync'),$('voiceUsage'));
 head.append(label(toggle,'Settings','设置'));
 // Keep the loaded version visible until the learner explicitly reloads.
 const badge=$('buildVersion'),loaded=badge.textContent;
 let checked=0;
 async function checkRelease(){
  if(document.hidden||!navigator.onLine||Date.now()-checked<60000)return;
  checked=Date.now();
  try{
   const response=await fetch('/health',{cache:'no-store',signal:AbortSignal.timeout(5000)});
   if(!response.ok)return;
   const {version}=await response.json();
   if(!/^v\d+\.\d+\.\d+$/.test(version))return;
   badge.textContent=loaded;
   if(version===loaded)return;
   const reload=node('a',' ↻ '+version);
   reload.href=location.href;
   reload.title=t('Reload to update','刷新以更新');
   reload.onclick=e=>{
    e.preventDefault();
    if(confirm(t('Reload for the new version? Save any drafts first.','刷新到新版本？请先保存草稿。')))location.reload();
   };
   badge.append(reload);
  }catch{/* Keep the loaded version when offline. */}
 }
 window.addEventListener('focus',checkRelease);
 document.addEventListener('visibilitychange',checkRelease);
 window.addEventListener('online',checkRelease);
 const theme=choice([['system',''],['light',''],['dark','']],apply);
 theme.id='theme';
 function apply(value){
  document.documentElement.classList.toggle('night',value==='dark'||value==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
  remember('theme',value);
 }
 theme.value=read('theme')||'system';apply(theme.value);
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>apply(theme.value));
 const themes=node('label');themes.append(label(node('span'),'Appearance','外观'),theme);menu.append(themes);
 menu.append(label(node('small'),'Alt + 1–6 · Switch sections    /    Ctrl or ⌘ + Enter · Read','Alt + 1–6 切换栏目 · Ctrl 或 ⌘ + Enter 朗读'));
 notice.onclick=()=>menu.showModal();
 function network(){
  const error=/not synced|未同步|冲突|sync conflict/i.test($('syncLearner').textContent+$('historySync').textContent);
  notice.hidden=navigator.onLine&&!error;
  notice.textContent=!navigator.onLine?t('Offline · Changes stay on this device','网络断开 · 更改暂存本机'):t('Sync paused · Open settings','同步暂停 · 查看设置');
 }
 const observer=new MutationObserver(network);
 for(const el of [$('historySync'),$('syncLearner')])observer.observe(el,{childList:true});
 for(const ev of ['online','offline'])window.addEventListener(ev,network);
 network();
 const home=node('section','','panel');home.id='today';nav.after(home);
 const link=node('a');link.href='#today';nav.prepend(link);
 const titles=[['Progress','进度'],['Reader','阅读'],['Lessons','教材'],['Words','词库'],['Listen','听力'],['Chat','对话']];
 const paths=['M3 11L12 3L21 11V21H15V14H9V21H3Z','M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20','M4 4H18V20H4ZM8 4V20M11 9H15','M5 3H19V21L12 16L5 21Z','M3 16V11A9 9 0 0 1 21 11V16M3 13H7V20H3ZM21 13H17V20H21Z','M3 4H21V17H10L5 21V17H3ZM8 9H16M8 12H13'];
 [...nav.children].forEach((a,i)=>{
  delete a.dataset.msg;
  a.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>';
  a.append(label(node('span'),...titles[i]));
 });
 nav.prepend(nav.querySelector('[href="#chat"]'));nav.append(link);
 function language(){
  labels.forEach(([n,en,zh])=>n.textContent=t(en,zh));
  [t('System','系统'),t('Light','浅色'),t('Dark','深色')].forEach((v,i)=>theme.options[i].text=v);
 }
 language();window.addEventListener('parleo-language',language);
 document.addEventListener('keydown',e=>{
  if(e.isComposing||document.querySelector('dialog[open]'))return;
  if(e.altKey&&/^[1-6]$/.test(e.key)){e.preventDefault();nav.children[+e.key-1].click()}
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!$('read').hidden){e.preventDefault();$('readNow').click()}
 });
 $('read').prepend($('reader'));
 $('reader').append($('readLines'));
 showPanel();
 return {node,choice,t,label,remember,home};
})();
