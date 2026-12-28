'use strict';
const $ = id => document.getElementById(id);
const button = (text, action) => {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = action;
  return b;
};
const words = s => s.normalize().toLowerCase().replaceAll('’',"'").match(/\p{L}+(?:['-]\p{L}+)*/gu) || [];
const profile=document.documentElement.dataset.profile;
const storageKey=key=>!profile||profile==='personal'?'parleo.'+key:'parleo.profile.'+profile+'.'+key;
if(profile){
  const logout=button(document.documentElement.dataset.name+' · '+(locale==='en'?'Sign out':'退出'),async()=>{
    const response=await fetch('/account/logout',{method:'POST',headers:{'X-Parleo':'account'}}).catch(()=>null);
    if(!response?.ok){alert(locale==='en'?'Sign out failed':'退出失败，请重试');return}
    try{localStorage.setItem('parleo.sessionChange',Date.now())}catch{}
    location.reload();
  });
  window.addEventListener('parleo-language',()=>logout.textContent=document.documentElement.dataset.name+' · '+(locale==='en'?'Sign out':'退出'));
  logout.style.overflowWrap='anywhere';
  document.querySelector('header').append(logout);
  if(profile==='personal'){
    const label=()=>locale==='en'?'Invite':'邀请';
    const invite=button(label(),async()=>{
      invite.disabled=true;
      try{
        const response=await fetch('/account/invite',{method:'POST',headers:{'X-Parleo':'account'}});
        if(!response.ok)throw Error();
        const {code}=await response.json();
        const en=locale==='en', dialog=document.createElement('dialog');
        dialog.style.cssText='width:min(92vw,410px);border:0;border-radius:18px;padding:22px;color:#193f37';
        const title=document.createElement('h3'), hint=document.createElement('p');
        title.textContent=en?'One-time invitation':'一次性邀请';
        hint.textContent=en?'Share privately with one person. Expires in 24 hours.':'请私发给一位朋友，24 小时内有效。';
        dialog.append(title,hint);
        const link=new URL('/',location.origin);
        if(['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8765'){
          link.href='https://parleo-practice.parleo.workers.dev/';
        }
        link.hash='invite='+code;
        const status=document.createElement('p');
        status.setAttribute('role','status');
        for(const [value,label,id] of [[link.href,en?'Copy invitation link':'复制邀请链接','inviteLink'],[code,en?'Copy code':'复制邀请码','inviteCode']]){
          const field=document.createElement('input');
          field.readOnly=true;field.value=value;field.id=id;
          field.setAttribute('aria-label',label);
          field.style.cssText='width:100%;margin:12px 0 6px;font:15px monospace';
          field.onclick=()=>field.select();
          dialog.append(field,button(label,async()=>{
            field.select();
            try{await navigator.clipboard.writeText(value);status.textContent=en?'Copied':'已复制'}
            catch{status.textContent=en?'Selected. Copy manually.':'已选中，请手动复制。'}
          }));
        }
        dialog.append(status,button(en?'Close':'关闭',()=>dialog.close()));
        dialog.onclose=()=>dialog.remove();
        document.body.append(dialog);dialog.showModal();
      }catch{alert(locale==='en'?'Could not create invitation.':'邀请码生成失败。')}
      finally{invite.disabled=false}
    });
    invite.id='createInvite';
    window.addEventListener('parleo-language',()=>invite.textContent=label());
    document.querySelector('header').append(invite);
  }
  window.addEventListener('storage',event=>{if(event.key==='parleo.sessionChange')location.reload()});
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
}
function read(key){
  try{return JSON.parse(localStorage.getItem(storageKey(key))||'null')}
  catch(error){if(key==='learning')throw error;return null}
}
const save = (key, value) => localStorage.setItem(storageKey(key), JSON.stringify(value));
let lesson, line, pass, hidden=false, translated=false, interval=null;
const revealed=new Set();
function advanceLine(){
  if(interval&&line>=interval.end)return interval.start;
  return (line+1)%lesson.lines.length;
}
let audio, timer, deadline, remaining, mode='idle', generation=0;

for (let n=1;n<=10;n++){
  $('repeat').add(new Option(msg('times',n),n));
  $('gap').add(new Option(msg('seconds',n/2),n*500,n===3,n===3));
}
function paint(){
  if(!lesson)return;
  $('play').textContent=msg(mode==='loading'?'loadingLine':['playing','waiting'].includes(mode)?'pause':mode==='paused'?'resume':'play');
  $('state').textContent=mode==='finished'?msg('done'):
    (mode==='waiting'?msg('waiting'):'')+(line+1)+' / '+lesson.lines.length+' · '+msg('pass',pass);
  [...$('lines').children].forEach((b,i)=>b.classList.toggle('current',i===line));
}
function storePlayback(){
  if(!lesson?.data?.id||mode==='loading')return;
  const playback={line,pass,time:mode==='waiting'||mode==='finished'?0:(audio?.currentTime??lesson.data.playback?.time??0)};
  for(const key of ['speed','repeat','gap'])playback[key]=$(key).value;
  playback.loop=$('loop').checked;playback.interval=interval;
  lesson.data.playback=playback;
  window.learning?.progress(lesson.data.id,playback);
}
function stop(){
  generation++;
  clearTimeout(timer);
  if(audio){audio.pause();audio=null;}
  mode='idle';
  remaining=null;
  $('progress').value=0;
}
function wait(ms){
  const token=generation;
  mode='waiting';
  deadline=performance.now()+ms;
  paint();
  timer=setTimeout(()=>{
    if(token!==generation || mode!=='waiting')return;
    if(pass<+$('repeat').value)pass++;
    else {pass=1;line=advanceLine();}
    start(line);
  },ms);
}
function playAudio(){
  const token=generation;
  audio.play().catch(()=>{
    if(token!==generation||mode==='paused')return;
    stop();paint();localText($('error'),'playError');
  });
}
async function start(index){
  window.dispatchEvent(new Event("parleo-play"));
  stop();
  clearText($('error'));
  mode='loading';paint();
  const token=generation;
  const current=lesson;
  try{
    const url=await current.sound(index);
    if(token!==generation)return;
    if(!url){stop();paint();return;}
    audio=new Audio(url);
    const mark=current.data?.playback;
    if(mark?.line===index&&mark.time>0&&mark.pass===pass){
      audio.currentTime=mark.time;
    }
    mode='playing';
    storePlayback();
    if(index+1<current.lines.length&&!current.voice)current.sound(index+1).catch(()=>{});
  }catch{
    if(token!==generation)return;
    stop();paint();localText($('error'),current.voice?'cloudFail':'retryLine');return;
  }
  audio.playbackRate=+$('speed').value;
  audio.ontimeupdate=()=>{
    if(token===generation && audio.duration)
      $('progress').value=(line+audio.currentTime/audio.duration)/lesson.lines.length;
  };
  audio.onended=()=>{
    if(token!==generation)return;

    if(!interval && line===lesson.lines.length-1 && pass>=+$('repeat').value && !$('loop').checked){
      stop();mode='finished';paint();$('progress').value=1;return;
    }
    wait(+$('gap').value);
  };
  paint();playAudio();
}
$('play').onclick=()=>{
  if(mode==='loading'){stop();}
  else if(mode==='playing'){audio.pause();mode='paused';}
  else if(mode==='waiting'){clearTimeout(timer);remaining=Math.max(0,deadline-performance.now());mode='paused';}
  else if(mode==='paused'){
    if(remaining!==null){const ms=remaining;remaining=null;wait(ms);}
    else {mode='playing';playAudio();}
  }else{if(mode==='finished'){line=0;pass=1;}start(line);}
  storePlayback();paint();
};
function jump(i){
 if(interval&&(i<interval.start||i>interval.end)){
  interval=null;window.dispatchEvent(new Event('listen-reset'));
 }
 if(lesson.data)delete lesson.data.playback;line=i;pass=1;start(i);}
$('prev').onclick=()=>jump(Math.max(interval?.start||0,line-1));
$('next').onclick=()=>jump(advanceLine());
$('speed').onchange=()=>{if(audio)audio.playbackRate=+$('speed').value;};
$('repeat').onchange=()=>{stop();pass=1;paint();};
function render(){
  $('lines').replaceChildren(...lesson.lines.map(([fr,zh],i)=>{
    const b=button('',()=>jump(i));
    b.className='row';
    const n=document.createElement('span');
    n.textContent=(['dialogue','role'].includes(lesson.data?.type)?(i%2?'B · ':'A · '):'')+String(i+1).padStart(2,'0');
    const visible=!hidden||revealed.has(i);
    b.append(n,visible?fr:'•••');
    if(translated&&visible){const t=document.createElement('small');t.textContent=zh;b.append(t);}
    return b;
  }));
  localText($('translate').firstElementChild,'storyZh');
  $('blind').textContent=msg(hidden?'show':'hide');
  $('translate').classList.toggle('active',translated);
  paint();
}
$('blind').onclick=()=>{revealed.clear();hidden=!hidden;render();};
$('translate').onclick=()=>{translated=!translated;hidden=false;render();};
function vocabulary(){
  if(!lesson)return;
  const stats=lesson.metrics;
  const known=new Set(stats.known_forms);

  const tokens=words(lesson.lines.map(r=>r[0]).join(' '));
  const chapter=lesson.data?.chapterWords?new Set(words(lesson.data.chapterWords)):window.chapterTermsSet;
  $('chapterCoverage').hidden=!chapter?.size;
  if(chapter?.size){
    const matches=tokens.filter(w=>chapter.has(w)).length;
    $('chapterCoverage').textContent=msg('chapterCoverage',matches,tokens.length);
  }
  localText($('coverage'),'snapshot',stats.hits,stats.total,(100*stats.coverage).toFixed(1));
  $('tokens').replaceChildren(...[...new Set(tokens)].map(w=>button((known.has(w)?'':'＋')+w,()=>{
    window.dispatchEvent(new CustomEvent('parleo-term',{detail:w}));
  })));
}
for(const key of ['speed','repeat','gap','loop'])$(key).addEventListener('change',storePlayback);
window.onpagehide=()=>{storePlayback();stop()};
function activate(next){
  stop();
  lesson=next;line=0;pass=1;interval=null;revealed.clear();
  $('listeningPlayer').hidden=!lesson;
  clearText($('error'));clearText($('credit'));
  $('lines').replaceChildren();$('tokens').replaceChildren();
  $('title').textContent=lesson?.title||'';
  if(!lesson)return;
  const mark=lesson.data?.playback;
  if(mark){
    line=Math.min(mark.line,lesson.lines.length-1);pass=mark.pass;
    for(const key of ['speed','repeat','gap'])$(key).value=mark[key];
    $('loop').checked=mark.loop;
    const r=mark.interval;
    if(r&&Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=0&&r.start<=line&&line<=r.end&&r.end<lesson.lines.length)interval=r;
  }
  window.dispatchEvent(new Event('listen-reset'));
  localText($('caption'),lesson.data?.origin==='Reader'?'importVoice':'storyVoice',lesson.voice||'Thomas');
  render();vocabulary();
}
window.addEventListener('parleo-language',()=>{
  [...$('repeat').options].forEach(o=>o.text=msg('times',o.value));
  [...$('gap').options].forEach(o=>o.text=msg('seconds',o.value/1000));
  if(!lesson)return;
  render();vocabulary();
});
