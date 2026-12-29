'use strict';
function splitFrench(raw){
 const segments=[];
 const tokenizer=typeof Intl.Segmenter==='function'?new Intl.Segmenter('fr',{granularity:'sentence'}):null;
 for(const [paragraph,line] of raw.normalize().split(/\r?\n/).entries()){
  const parts=tokenizer?[...tokenizer.segment(line)].map(x=>x.segment):line.split(/(?<=[.!?…])\s+/);
  let prefix='';
  for(let i=0;i<parts.length;i++){
   let text=(prefix+parts[i]).trim();prefix='';
   if(!text)continue;
   if(i+1<parts.length&&/\b(M|Mme|Dr|Mlle|Prof)\.$/.test(text)&&text.length<100){prefix=text+' ';continue}
   while(text.length>500){
    const boundary=text.slice(0,500).search(/[\s,;:][^\s,;:]*$/);
    const end=boundary>0?boundary+1:500;
    segments.push({text:text.slice(0,end).trim(),paragraph});text=text.slice(end).trim();
   }
   if(text)segments.push({text,paragraph});
  }
 }
 return segments;
}
if(typeof module!=='undefined')module.exports=splitFrench;
else (()=>{
 const {t,node,label,remember}=studio;
 const input=$('sourceText'),player=$('readAudio'),rows=$('readLines'),output=$('readOutput');
 const bar=node('div','','tools'),actions=node('div','','tools'),meter=node('small'),controls=node('div','','tools');
 bar.id='passageBar';actions.id='passageActions';meter.id='readPosition';
 output.before(bar);rows.before(actions);$('excerpt').before(controls);
 const action=(parent,en,zh,fn,id)=>{
  const b=label(button('',fn),en,zh);b.id=id;parent.append(b);return b;
 };
 const check=(parent,en,zh,fn,checked=false)=>{
  const wrap=node('label'),c=node('input');c.type='checkbox';c.checked=checked;c.onchange=()=>fn(c.checked);
  wrap.append(c,label(node('span'),en,zh));parent.append(wrap);return c;
 };
 let source='',list=[],cursor=0,playing=false,analysis,saveTimer,revision=0;
 const selected=()=>input.value.slice(input.selectionStart,input.selectionEnd).trim();
 function snapshot(){
  clearTimeout(saveTimer);remember('passage',{text:input.value,cursor:source===input.value?cursor:0});
 }
 const prev=action(bar,'←','←',()=>go(cursor-1),'readPrev');
 bar.append(meter);
 const next=action(bar,'→','→',()=>go(cursor+1),'readNext');
 prev.setAttribute('aria-label','Previous / 上一句');next.setAttribute('aria-label','Next / 下一句');
 const continuous=check(bar,'Continue','连续',()=>{},true);
 const repeat=check(bar,'Repeat','单句循环',()=>{});
 action(bar,'Stop','停止',()=>{playing=false;readerAPI.cancel();mark()},'stopReading');
 for(const [key,en,zh] of [['excerpt','French','原文'],['ipa','IPA','音标'],['translation','Chinese','中文']]){
  const visible=read('visible.'+key)!==false;
  $(key).hidden=!visible;
  check(controls,en,zh,v=>{$(key).hidden=!v;remember('visible.'+key,v)},visible);
 }
 function mark(){
  meter.textContent=(cursor+1)+' / '+list.length;
  prev.disabled=!cursor;next.disabled=cursor>=list.length-1;
  for(const el of rows.querySelectorAll('.reading'))el.classList.remove('reading');
  const el=rows.children[cursor];if(!el)return;
  el.classList.add('reading');
  if(playing){
   const top=el.offsetTop-rows.offsetTop;
   if(top<rows.scrollTop||top+el.offsetHeight>rows.scrollTop+rows.clientHeight)rows.scrollTop=Math.max(0,top-16);
  }
 }
 function go(i){
  if(!list[i])return;
  cursor=i;playing=$('readerMode').value!=='forvo';
  mark();snapshot();readerAPI.play(list[i].text,true);
 }
 player.addEventListener('ended',()=>{
  if(!playing||$('read').hidden)return;
  if(repeat.checked){player.currentTime=0;player.play().catch(()=>localText($('speech'),'tapAudio'))}
  else if(continuous.checked&&list[cursor+1])go(cursor+1);
  else playing=false;
 });
 function rebuild(value,at=0){
  analysis?.abort();playing=false;revision++;
  source=value;list=splitFrench(value);cursor=Math.min(at,Math.max(0,list.length-1));
  rows.replaceChildren();bar.hidden=actions.hidden=rows.hidden=!list.length;
  const frag=document.createDocumentFragment();
  list.forEach(({text,paragraph},i)=>{
   const row=node('div','','sentence'),b=button('▶ '+(i+1),()=>go(i));
   b.setAttribute('aria-label',t('Play sentence ','朗读第 ')+(i+1));
   const body=node('span',text,'sentenceText');body.lang='fr';
   row.append(b,body);
   if(i&&paragraph!==list[i-1].paragraph)row.classList.add('paragraph');
   row.onclick=e=>{if(e.target===row&&getSelection().isCollapsed)go(i)};
   frag.append(row);
  });
  rows.append(frag);mark();
  clearTimeout(saveTimer);saveTimer=setTimeout(snapshot,250);
 }
 let undo='';
 input.addEventListener('input',()=>rebuild(input.value));
 $('clearReader').addEventListener('click',()=>rebuild(''));
 const restore=action(input.parentElement,'Undo scan','撤销识别',()=>{
  input.value=undo;input.dispatchEvent(new Event('input'));restore.hidden=true;
 },'undoScan');
 input.after(restore);restore.hidden=true;
 window.addEventListener('reader-edit',e=>{
  if(e.detail?.scan){undo=e.detail.before;restore.hidden=false}
  rebuild(input.value);
 });
 $('readNow').onclick=()=>{
  const selection=selected();
  if(selection&&selection.length<=500){playing=false;readerAPI.play(selection);return}
  if(source!==(selection||input.value))rebuild(selection||input.value);
  if(!list.length){localText($('readStatus'),'readLimit');return}
  go(cursor);
 };
 const compare=action(actions,'Bilingual view','逐句对照',async()=>{
  if(analysis){analysis.abort();return}
  const controller=new AbortController(),version=revision;analysis=controller;
  compare.textContent=t('Cancel','取消');
  try{
   for(const [i,{text}] of list.entries()){
    const row=rows.children[i];
    if(row.querySelector('small'))continue;
    compare.textContent=t('Stop','停止')+' · '+(i+1)+'/'+list.length;
    const value=await readerAPI.analyze('translation',text,controller.signal);
    if(version!==revision||controller.signal.aborted)return;
    row.append(node('small',value));
   }
  }catch{if(!controller.signal.aborted)localText($('readStatus'),'translationFail')}
  finally{if(analysis===controller){analysis=null;compare.textContent=t('Bilingual view','逐句对照')}}
 },'compareRead');
 const focusText=()=>selected()||list[cursor]?.text||'';
 action(actions,'Save sentence','收藏句子',()=>{
  const saved=read('savedSentences')||[],text=focusText();
  if(text&&remember('savedSentences',[...new Set([text,...saved])])){
   $('readStatus').textContent=t('Saved for review','已收藏，稍后复习');window.dispatchEvent(new Event('practice-change'));
  }
 },'saveSentence');
 action(actions,'Ask Chat','发送到对话',()=>window.studyChat.attach(focusText()),'passageChat');
 window.readerSelection=()=>{
  const quote=selected();
  const text=quote||(source===input.value?focusText():splitFrench(input.value)[0]?.text)||'';
  const at=source===input.value?cursor+1:1;
  return {text,kind:'read',id:quote?'selection':String(at),label:quote?t('Reader · Selection','阅读 · 选文'):t('Reader · Sentence ','阅读 · 第 ')+at};
 };
 action(actions,'Side chat','侧边提问',()=>window.askTeacher(),'passageSide');
 const tutoring=node('details'),menu=node('div','','tools');
 tutoring.append(label(node('summary'),'Study passage','精读训练'),menu);actions.after(tutoring);
 const sourceInfo=()=>({origin:'Reader',line:cursor});
 action(menu,'Dictation','全文听写',()=>{playing=false;readerAPI.cancel();coach.dictate(list.map(x=>x.text),sourceInfo())},'passageDictate');
 action(menu,'Listen for details','听力细节题',()=>{playing=false;readerAPI.cancel();courseUI.listen(list.map(x=>x.text).join('\n'),sourceInfo())},'passageDetails');
 action(menu,'Check meaning','理解练习',()=>coach.comprehension(list.map(({text},i)=>[text,rows.children[i].querySelector('small')?.textContent]),sourceInfo()),'passageQuiz');
 for(const [key,en,zh,question] of [
  ['Grammar','Grammar','语法','Explain gender, articles, verb forms and infinitives in this sentence at A1.'],
  ['Speech','Pronunciation','发音','Explain IPA, liaison, elision and nasal vowels only where applicable in this sentence.'],
  ['Talk','Discuss','讨论本篇','Ask one simple question in French about the text. Wait for my answer and correct it before continuing.']
 ])action(menu,en,zh,()=>{
  const text=key==='Talk'?(selected()||input.value):focusText();
  if(!text||text.length>12000){$('readStatus').textContent=t('Select a shorter passage (up to 12,000 characters).','请选取不超过 12000 字的片段。');return}
  if(!window.studyChat.attach(text))return;
  if(!$('ask').value)$('ask').value=question+(locale==='en'?'':' Explain in Chinese.');
 },'passage'+key);
 action(actions,'Listen to passage','转到听力',()=>{
  if(!list.length)return;
  const lines=list.map(({text},i)=>[text,rows.children[i].querySelector('small')?.textContent||'']);
  const tokens=words(lines.map(x=>x[0]).join(' ')),known=new Set(bank.mastered());
  const hits=tokens.filter(w=>known.has(w)).length,total=tokens.length,forms=[...new Set(tokens)];
  const metrics={hits,total,coverage:total?hits/total:0,known_forms:forms.filter(w=>known.has(w)),unknown_forms:forms.filter(w=>!known.has(w)),missing_targets:[]};
  const topic=lines[0][0].slice(0,64);
  let latest;
  try{latest=read('learning')}catch{localText($('readStatus'),'storageFail');return}
  const previous=latest?.results?.[latest.latest];
  const saved=previous?.origin==='Reader'&&JSON.stringify(previous.lines)===JSON.stringify(lines)?previous:
   window.learning.archive({type:'article',origin:'Reader',title:topic,topic,prompt:topic,lines,metrics},true);
  if(!saved){$('readStatus').textContent=msg('storageFail');return}
  playing=false;readerAPI.cancel();snapshot();
  location.hash='listen';showPanel();window.openListening(saved);
 },'sendListening');
 window.addEventListener('pagehide',snapshot);
 window.addEventListener('hashchange',()=>{if($('read').hidden){playing=false;analysis?.abort();readerAPI.cancel()}});
 window.addEventListener('parleo-term',()=>playing=false);
 window.translateSelection=async text=>{
  const modal=node('dialog'),result=node('p'),controller=new AbortController();
  const close=button('×',()=>modal.close());
  modal.append(close,node('h3',text),result);document.body.append(modal);
  modal.onclose=()=>{controller.abort();modal.remove()};
  modal.showModal();result.textContent='…';
  try{result.textContent=(await Promise.all(['ipa','translation'].map(a=>readerAPI.analyze(a,text,controller.signal)))).join(' · ')}
  catch{localText(result,'translationFail')}
 };
 const old=read('passage');
 input.value=old?.text||'';rebuild(input.value,old?.cursor||0);
})();
