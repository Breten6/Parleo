'use strict';
const glossaryPlayer=(()=>{
 const t=(zh,en)=>locale==='en'?en:zh;
 let active;
 function stop(){
  if(!active)return;
  active.controller.abort();
  active.audio.pause();
  active.audio.removeAttribute('src');
  active.audio.load();
  active.urls.forEach(url=>URL.revokeObjectURL(url));
  active.clear();
  active=null;
 }
 for(const event of ['hashchange','pagehide','parleo-language','parleo-voice'])window.addEventListener(event,stop);
 function variants(word){
  return [...new Set(word.includes('(')?[word.replace(/\(.*?\)/g,''),word.replace(/[()]/g,'')]:[word])];
 }
 function render(box,r){
  if(active&&active.id===r.id&&!active.root.isConnected){
   box.append(active.root);
   return active.showIpa;
  }
  const root=document.createElement('div'),bar=document.createElement('div');
  root.className='glossary';bar.className='tools';
  const label=document.createElement('strong'),status=document.createElement('small');
  label.textContent=r.text.split('\n')[0];status.setAttribute('role','status');
  const voice=document.createElement('select');
  voice.setAttribute('aria-label',t('词表人声','Word list voice'));
  voice.add(new Option('Thomas · Mac','Thomas'));
  for(const region of ['fr-FR','fr-CA'])for(const name of voices.names){
   voice.add(new Option('Google HD · '+name+' · '+region,region+'-Chirp3-HD-'+name));
  }
  voice.value=voices.current;
  voice.onchange=()=>voices.select(voice.value);
  const loop=button(t('↻ 整列循环','↻ Loop list'),()=>play(items,true));
  const cancel=button(t('停止','Stop'),stop);cancel.hidden=true;
  bar.append(voice,loop,cancel);root.append(label,bar,status);
  const items=[],ipaCells=[];
  for(const [i,[word,usage,meaning]] of r.drill.entries()){
   const row=document.createElement('div'),details=document.createElement('div'),ipa=document.createElement('span');
   row.className='wordRow';ipa.className='wordIpa';ipaCells.push(ipa);
   const names=variants(word),values=r.ipa?.[i]?.split(' / ');
   for(const [j,text] of names.entries()){
    if(j&&values?.length===1)continue;
    const item={text,row};
    const b=button('▶ '+(names.length===1||values?.length===1?word:text),()=>play([item],false));
    b.lang='fr';b.setAttribute('aria-label',t('播放 ','Play ')+text);
    row.append(b);items.push(item);
   }
   ipa.textContent=r.ipa?.[i]||'…';
   details.append(usage+' · '+meaning);row.append(ipa,details);root.append(row);
  }
  box.append(root);
  function showIpa(values){ipaCells.forEach((cell,i)=>cell.textContent=values[i])}
  async function play(sequence,repeat){
   stop();
   const audio=new Audio(),controller=new AbortController(),signal=controller.signal;
   const urls=new Map(),chosen=voice.value,cloud=chosen!=='Thomas';
   const clear=()=>{
    cancel.hidden=true;loop.hidden=false;status.textContent='';
    for(const {row} of items)row.classList.remove('playing');
   };
   active={audio,controller,urls,clear,id:r.id,root,showIpa};loop.hidden=true;cancel.hidden=false;
   status.textContent=t('准备播放…','Preparing…');
   const headers={'Content-Type':'application/json','X-Parleo':'reader','X-Profile':profile};
   try{
    const texts=[...new Set(sequence.map(i=>i.text))];
    const saved=new Map();
    if(cloud){
     const res=await fetch('/reader/recordings/match',{method:'POST',headers,signal,
      body:JSON.stringify({items:texts.map(text=>({text,voice:chosen}))})});
     if(!res.ok)throw Error();
     const ids=await res.json();
     signal.throwIfAborted();
     texts.forEach((word,i)=>{if(ids[i])saved.set(word,ids[i])});
     const missing=texts.filter(text=>!saved.has(text));
     if(missing.length&&!voices.approve(missing.join('\n'),status)){
      const reason=status.textContent;stop();status.textContent=reason;return;
     }
    }
    let index=0;
    async function next(){
     try{
      signal.throwIfAborted();
      if(!root.isConnected){stop();return}
      const {text,row}=sequence[index];
      for(const item of items)item.row.classList.toggle('playing',item.row===row);
      status.textContent=(index+1)+' / '+sequence.length+' · '+text;
      if(!urls.has(text)){
       const path=saved.has(text)?'/reader/recordings/'+saved.get(text):'/reader/speech';
       const res=await fetch(path,saved.has(text)?{signal}:{method:'POST',signal,headers,
        body:JSON.stringify({text,voice:chosen,cloud_consent:cloud})});
       if(res.headers.get('X-Parleo-Speech')==='limit')throw Error('limit');
       if(!res.ok)throw Error();
       const blob=await res.blob();signal.throwIfAborted();
       urls.set(text,URL.createObjectURL(blob));
       if(cloud&&!saved.has(text))voices.update();
      }
      audio.src=urls.get(text);
      await audio.play();
     }catch(e){fail(e)}
    }
    audio.onended=()=>{
     if(signal.aborted)return;
     if(++index===sequence.length){if(!repeat){stop();return}index=0}
     setTimeout(next,650);
    };
    audio.onerror=fail;
    await next();
   }catch(e){fail(e)}
   function fail(e){
    if(signal.aborted)return;
    stop();status.textContent=msg(e.message==='limit'?'cloudLimit':cloud?'cloudFail':'speechFail');
   }
  }
  return showIpa;
 }
 function afterDraw(){
  if(active&&!active.root.isConnected)stop();
 }
 return {render,stop,variants,afterDraw};
})();
