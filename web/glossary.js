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
 const normalize=text=>text.normalize().toLowerCase().replaceAll('’',"'").replace(/[!?.,]+$/,'').trim();
 const cache=new Map();
 let queue=Promise.resolve();
 function request(action,text){
  const key=action+':'+text;
  if(!cache.has(key)){
   const work=fetch('/reader/'+action,{method:'POST',headers:{'X-Parleo':'reader','Content-Type':'application/json'},
    body:JSON.stringify({text})}).then(res=>{if(!res.ok)throw Error();return res.json()});
   cache.set(key,work);
   work.catch(()=>cache.delete(key));
  }
  return cache.get(key);
 }
 function visible(node,run){
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(x=>x.isIntersecting))return;
   observer.disconnect();
   queue=queue.then(async()=>{
    if(!node.isConnected)return;
    const rect=node.getBoundingClientRect();
    if(!node.getClientRects().length||rect.bottom<0||rect.top>innerHeight){visible(node,run);return}
    await run();
   }).catch(()=>{});
  });
  observer.observe(node);
 }
 function fill(row,word,meaning,ipa,details,example){
  const text=variants(word)[0].trim(),key=normalize(text);
  const entry=Object.hasOwn(wordCards,key)?wordCards[key]:null;
  const language=locale;
  function paint(en,zh,sentence){
   details.textContent=language==='en'?en:meaning||zh;
   example.textContent=sentence;
  }
  if(entry){
   const [phonetic,en,zh,sentence]=entry;
   if(ipa.textContent==='…')ipa.textContent='['+phonetic+']';
   paint(en,zh,sentence);return;
  }
  details.textContent=language==='en'?'…':meaning||'…';
  const load=async()=>{
   if(ipa.textContent==='…'||ipa.textContent==='—'){
    try{ipa.textContent='['+(await request('ipa',text)).value+']'}catch{ipa.textContent='—'}
   }
   try{
    const data=await request('cards/notes',text);
    paint(data.en,data.zh,data.example);
    const badge=document.createElement('small');badge.textContent=' · AI';details.append(badge);
   }catch{
    details.replaceChildren(language==='en'?'':meaning,button(t('重试释义','Retry definition'),()=>{details.textContent='…';load()}));
   }
  };
  if(row.closest('#wordPopup'))load();else visible(row,load);
 }
 function render(box,r,bankRows){
  if(!bankRows&&r.id&&active&&active.id===r.id&&!active.root.isConnected){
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
  const loop=button(r.drill.length===1?t('↻ 循环','↻ Repeat'):t('↻ 整列循环','↻ Loop list'),()=>play(items,true));
  const cancel=button(t('停止','Stop'),stop);cancel.hidden=true;
  bar.append(voice,loop,cancel);root.append(label,bar,status);
  const items=[],ipaCells=[];
  const saved=new Set(bank.snapshot().map(([key])=>key));
  box.append(root);
  function saveButton(word){
   const key=normalize(word);
   const saveTerm=button('＋',()=>{
    try{bank.importTerms([key]);saveTerm.textContent='✓';saveTerm.disabled=true}
    catch{saveTerm.textContent=msg('storageFail')}
   });
   if(saved.has(key)){saveTerm.textContent='✓';saveTerm.disabled=true}
   saveTerm.setAttribute('aria-label',t('加入词库 ','Save ')+word);
   return saveTerm;
  }
  const human=()=>r.sheet&&$('readerMode').value==='forvo';
  if(r.sheet){
   const {headers,english,heading,examples,note,generated}=r.sheet;
   root.classList.add('studySheet');
   if(human()){
    voice.hidden=loop.hidden=true;
    bar.append(t('Forvo · 点击搜索真人发音','Forvo · Search for recordings'));
   }
   const table=document.createElement('table'),head=table.createTHead().insertRow();
   table.setAttribute('aria-label',label.textContent);
   for(const name of [...headers,t('词库','Save')]){
    const th=document.createElement('th');th.scope='col';th.textContent=name;head.append(th);
   }
   function speaker(text,row,example=false){
    const item={text,row};
    if(!example)items.push(item);
    const b=button('▶ '+text,()=>play([item],false));
    b.lang='fr';b.setAttribute('aria-label',(human()?'Forvo · ':t('播放 ','Play '))+text);
    return b;
   }
   const body=table.createTBody();
   for(const [i,[word,,zh]] of r.drill.entries()){
    const row=body.insertRow();
    row.insertCell().append(speaker(word,row));
    const ipa=row.insertCell();ipa.textContent=r.ipa[i];ipa.className='wordIpa';ipaCells.push(ipa);
    const meaning=row.insertCell();meaning.textContent=zh;meaning.lang='zh-CN';meaning.className='wordMeaning';
    const en=row.insertCell();en.lang='en';en.textContent=english[i];
    row.insertCell().append(saveButton(word));
    if(generated.includes(word))en.append(' · AI');
   }
   root.append(table);
   if(examples.length){
    const title=document.createElement('strong'),list=document.createElement('ol');
    title.textContent=heading;root.append(title,list);
    for(const example of examples){
     const row=document.createElement('li'),translation=document.createElement('div');
     translation.textContent=example.zh;translation.lang='zh-CN';
     row.append(speaker(example.fr,row,true),translation);list.append(row);
    }
   }
   if(note){const warning=document.createElement('p');warning.textContent=note;root.append(warning)}
  }else for(const [i,[word,usage,meaning]] of r.drill.entries()){
   const row=document.createElement('div'),details=document.createElement('div'),ipa=document.createElement('span');
   row.className='wordRow';ipa.className='wordIpa';ipaCells.push(ipa);
   const names=variants(word),values=r.ipa?.[i]?.split(' / ');
   for(const [j,text] of names.entries()){
    if(j&&values?.length===1)continue;
    const spoken=text.normalize().replaceAll('’',"'");
    const item={text:/^\p{Lu}\p{Ll}+$/u.test(spoken)?spoken.toLowerCase():spoken,row};
    const b=button('▶ '+(names.length===1||values?.length===1?word:text),()=>play([item],false));
    if(bankRows)b.textContent='▶';else b.lang='fr';b.setAttribute('aria-label',t('播放 ','Play ')+text);
    row.append(b);items.push(item);
   }
   ipa.textContent=r.ipa?.[i]||'…';
   const translation=document.createElement('span'),example=document.createElement('p');
   translation.className='wordMeaning';example.className='wordExample';example.lang='fr';
   if(usage)details.append(usage+' · ');
   details.append(translation);row.append(ipa,details,example);
   if(bankRows)bankRows[i].append(row);else root.append(row);
   if(!bankRows&&box.id!=='wordPopup'){
    row.insertBefore(saveButton(names[0]),example);
   }
   fill(row,word,meaning,ipa,translation,example);
  }
  function showIpa(values){ipaCells.forEach((cell,i)=>cell.textContent=values[i])}
  async function play(sequence,repeat){
   stop();
   if(human()){
    window.open('https://forvo.com/search/'+encodeURIComponent(sequence[0].text)+'/fr/','_blank','noopener,noreferrer');
    return;
   }
   const audio=new Audio(),controller=new AbortController(),signal=controller.signal;
   const urls=new Map(),chosen=voice.value,cloud=chosen!=='Thomas';
   const clear=()=>{
    cancel.hidden=true;loop.hidden=false;status.textContent='';
    for(const {row} of sequence)row.classList.remove('playing');
   };
   active={audio,controller,urls,clear,id:r.id,root,showIpa};loop.hidden=true;cancel.hidden=false;
   status.textContent=t('准备播放…','Preparing…');
   const headers={'Content-Type':'application/json','X-Parleo':'reader','X-Profile':profile};
   try{
    const texts=[...new Set(sequence.map(i=>i.text))];
    const saved=new Map();
    if(cloud&&texts.length<=200){
     const res=await fetch('/reader/recordings/match',{method:'POST',headers,signal,
      body:JSON.stringify({items:texts.map(text=>({text,voice:chosen}))})});
     if(!res.ok)throw Error();
     const ids=await res.json();
     signal.throwIfAborted();
     texts.forEach((word,i)=>{if(ids[i])saved.set(word,ids[i])});
    }
    let index=0;
    async function next(){
     try{
      signal.throwIfAborted();
      if(!root.isConnected){stop();return}
      const {text,row}=sequence[index];
      for(const item of sequence)item.row.classList.toggle('playing',item.row===row);
      status.textContent=(index+1)+' / '+sequence.length+' · '+text;
      if(!urls.has(text)){
       const res=saved.has(text)?await fetch('/reader/recordings/'+saved.get(text),{signal}):
        await voices.speech({text,voice:chosen},status,signal);
       if(!res){const reason=status.textContent;stop();status.textContent=reason;return}
       if(res.headers.get('X-Parleo-Speech')==='limit')throw Error('limit');
       if(!res.ok)throw Error();
       const blob=await res.blob();signal.throwIfAborted();
       urls.set(text,URL.createObjectURL(blob));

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
 function list(box,terms,bankRows){
  box.replaceChildren();
  if(terms.length)render(box,{id:crypto.randomUUID(),text:'',drill:terms.map(x=>[x,'',''])},bankRows);
  afterDraw();
 }
 return {render,stop,variants,afterDraw,list};
})();
