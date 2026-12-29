'use strict';
const memoryRules=(()=>{
 const normalize=s=>s.normalize().trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ').replace(/[.!?]+$/,'').trim();
 function grade(answer,target){
  const a=normalize(answer),b=normalize(target);
  const bare=s=>s.normalize('NFD').replace(/\p{M}/gu,'');
  return a===b?'correct':bare(a)===bare(b)?'accent':'miss';
 }
 function calendar(time,days=0){
  const d=new Date(time);d.setDate(d.getDate()+days);
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
 }
 function plan(records,now=Date.now()){
  const cards=new Map(),week=[],errors=new Set();
  const attempts=records.flatMap(r=>r.type==='practice'&&Array.isArray(r.attempts)?r.attempts:[]).sort((a,b)=>a.at-b.at);
  for(const {term,at,grade,retry} of attempts){
   if(!term||!Number.isFinite(at))continue;
   const prev=cards.get(term),ok=grade==='correct';
   if(!ok&&!term.includes(' · '))errors.add(term);
   else if(!retry&&calendar(at)!==prev?.last)errors.delete(term);
   const step=!ok?0:retry?1:prev?.last===calendar(at)?Math.max(1,prev.step):Math.min(6,(prev?.step||0)+1);
   cards.set(term,{step,last:calendar(at),due:calendar(at,[0,1,3,7,14,30,60][step])});
   if(calendar(at)>=calendar(now,-6)&&!retry)week.push(grade);
  }
  return {cards,week,errors:[...errors].reverse()};
 }
 return {grade,calendar,plan,normalize};
})();
if(typeof module!=='undefined')module.exports=memoryRules;
else (()=>{
 const {node,t,home,label,choice,remember}=studio;
 const {normalize,calendar,plan,grade}=memoryRules;
 const records=()=>{
  try{return Object.values(read('learning')?.results||{})}
  catch{return []}
 };
 const unique=items=>[...new Set(items.map(normalize).filter(Boolean))];
 const verbs={
  habiter:['habite','habites','habite','habitons','habitez','habitent'],
  aller:['vais','vas','va','allons','allez','vont'],être:['suis','es','est','sommes','êtes','sont'],
  avoir:['ai','as','a','avons','avez','ont'],faire:['fais','fais','fait','faisons','faites','font'],
  parler:['parle','parles','parle','parlons','parlez','parlent']
 };
 const dialog=node('dialog');dialog.id='recallSession';document.body.append(dialog);
 const settings=node('div','','tools');settings.id='studyActions';$('wordOptions').after(settings);
 const method=choice([],()=>{});method.id='practiceMode';settings.append(method);
 const act=(root,en,zh,fn,id='')=>{
  const b=button(t(en,zh),fn);if(id)b.id=id;root.append(b);return b;
 };
 function pool(){
  const snapshot=records();
  const {cards,week}=plan(snapshot);
  const list=bank.snapshot(),errors=[];
  const {groups,deferred}=tutorEngine.studyPlan({snapshot,bank:list,limit:0});
  for(const [key,g] of groups){
   if(g.item&&!['listening','spelling','meaning'].includes(g.item.skill))continue;
   if(g.pending&&g.key.length<=60)errors.unshift(g.key);
   if(g.lastDay)cards.set(key,{last:Number(g.lastDay.replaceAll('-','')),due:Number(g.due.replaceAll('-','')),step:g.step});
  }
  const due=list.filter(([w])=>!deferred.has(tutorEngine.norm(w)))
   .sort(([a],[b])=>(cards.get(a)?.due||Infinity)-(cards.get(b)?.due||Infinity)).map(([w])=>w);
  return {due,errors,week,cards,snapshot};
 }
 let sound,controller;
 function silence(){controller?.abort();if(sound){sound.pause();URL.revokeObjectURL(sound.src);sound=null}}
 dialog.addEventListener('close',silence);
 function start(items,mode='cards',count=20,origin=''){
  const queue=unique(items).slice(0,count).map(term=>({term,answer:term}));
  if(mode==='verb'&&window.coach)return window.coach.verb(items[0]);
  if(mode==='verb'){
   const verb=items[0];
   if(!Object.hasOwn(verbs,verb))return;
   queue.splice(0,queue.length,...verbs[verb].map((answer,i)=>({answer,term:verb+' · '+i,prompt:verb+' · '+['je','tu','il / elle','nous','vous','ils / elles'][i]+' …'})));
  }
  if(!dialog.open)dialog.showModal();
  const total=queue.length,attempts=[],id=crypto.randomUUID(),created=Date.now();
  const title=origin||t('Practice','复习');
  let first=0,correct=0;
  const shell=()=>{
   silence();dialog.replaceChildren();
   const top=node('div','','bar');dialog.append(top);
   top.append(node('strong',title+' · '+first+' / '+total));
   const close=act(top,'Close','关闭',()=>dialog.close(),'endPractice');
   close.autofocus=true;
  };
  function draw(){
   shell();
   if(!total){dialog.append(node('p',t('No matching cards. Add or select words first.','暂无匹配卡片，请先添加或勾选单词。')));return}
   if(!queue.length){
    dialog.append(node('h2',t('First attempt','首次作答')+' · '+correct+' / '+total+' · '+Math.round(correct/total*100)+'%'),
      node('p',correct===total?t('Come back on your next review date.','请在下个到期日继续。'):t('Review the difficult words again tomorrow.','明天再复习本轮错词。')));
    const missed=attempts.filter(a=>a.grade!=='correct').map(a=>a.term);
    if(missed.length&&mode!=='verb')act(dialog,'Retry mistakes','重练错词',()=>start(missed,mode));
    return;
   }
   const card=queue.shift(),{term,answer,retry}=card;
   const entry=Object.hasOwn(wordCards,term)?wordCards[term]:null;
   const face=node('h2',card.prompt||'','face'),hint=node('p'),feedback=node('div','','notice');
   feedback.hidden=true;feedback.setAttribute('role','status');
   const tools=node('div','','tools'),form=node('form'),input=node('input');
   input.autocomplete='off';input.spellcheck=false;input.autocapitalize='none';input.lang='fr';input.id='recall';
   input.placeholder=t('Type in French','输入法语');
   const accents=node('div','','tools accents'),actions=node('div','','tools');
   const status=node('small');
   dialog.append(node('small',retry?t('Try again','本轮重练'):t('Recall before revealing','先回忆，再查看答案')),face,tools,form,hint,feedback,actions,status);
   const ctrl=controller=new AbortController();
   let answered=false;
   if(mode==='cards')face.textContent=term;
   if(mode==='write'){
    face.textContent=entry?.[2]||'…';
    if(!entry)readerAPI.analyze('translation',term,ctrl.signal).then(value=>{if(!answered)face.textContent=value})
     .catch(()=>{if(!answered)face.textContent=t('Translation unavailable. Try listening.','翻译不可用，请听音。')});
   }
   if(mode==='cloze'){
    const example=entry?.[3];
    const i=example?.toLowerCase().indexOf(term)??-1;
    face.textContent=i>=0?example.slice(0,i)+' ____ '+example.slice(i+term.length):entry?.[2]||t('Listen and fill the blank','听音填空');
   }
   if(mode==='listen')face.textContent=t('Listen and write','听写');
   const play=act(tools,'▶ Listen','▶ 听音',async()=>{
    play.disabled=true;
    try{
     if(sound){sound.pause();URL.revokeObjectURL(sound.src);sound=null}
     const result=await voices.speech({text:answer},status,ctrl.signal);
     if(!result)return;
     if(!result.ok)throw Error();
     const blob=await result.blob();ctrl.signal.throwIfAborted();
     sound=new Audio(URL.createObjectURL(blob));await sound.play();
    }catch{if(!ctrl.signal.aborted)status.textContent=t('Audio unavailable. Retry or reveal.','无法播放，请重试或查看答案。')}
    finally{play.disabled=false}
   },'hearCard');
   play.hidden=mode==='verb';
   const reveal=()=>{
    answered=true;
    face.textContent=card.prompt?card.prompt.replace('…',answer):answer;
    hint.textContent=entry?'['+entry[0]+'] · '+entry[locale==='en'?1:2]+'  '+entry[3]:'';
    if(!entry&&mode==='cards')readerAPI.analyze('translation',answer,ctrl.signal).then(x=>hint.textContent=x).catch(()=>{hint.textContent=t('Translation unavailable','翻译暂不可用')});
    form.hidden=true;actions.replaceChildren();
   };
   function record(value){
    const ok=value==='correct';
    if(!retry){first++;if(ok)correct++}
    if(!ok)queue.push({...card,retry:true});
    attempts.push({term,at:Date.now(),grade:value,retry:!!retry});
    const summary=title+' · '+correct+' / '+first;
    const text=attempts.map(a=>a.term+' · '+a.grade).join('\n');
    if(!window.learning.recordPractice({type:'practice',origin:'Practice',id,created,sources:[],title:summary,prompt:title,text,attempts:[...attempts]})){
     status.textContent=msg('storageFail');
    }
    const due=pool().cards.get(term)?.due;
    if(ok&&due)hint.append(node('p',t('Next review · ','下次复习 · ')+new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(Math.floor(due/10000),Math.floor(due/100)%100-1,due%100))));
    feedback.hidden=false;
    feedback.textContent=ok?t('Correct','正确'):value==='accent'?t('Check the accents. Requeued.','注意重音符号，已加入重练。'):t('Try this again later in the round.','本轮稍后重练。');
    actions.replaceChildren();
    const next=act(actions,queue.length?'Next':'Finish',queue.length?'下一题':'完成',draw,'nextCard');
    next.className='primary';next.focus();refresh();
   }
   const flip=act(actions,'Reveal','查看答案',()=>{
    reveal();
    if(mode!=='cards'){record('miss');return}
    act(actions,'Again','再练',()=>record('miss'),'againCard');
    act(actions,'Recalled','记得',()=>record('correct'),'knownCard').className='primary';
   },'flipCard');
   if(mode!=='cards'){
    form.append(input,accents);
    for(const letter of 'éèêëàâçîïôœùûü’'){
     const key=act(accents,letter,letter,()=>{input.setRangeText(letter,input.selectionStart,input.selectionEnd,'end');input.focus()});
     key.type='button';
    }
    const submit=node('button',t('Check','检查'),'primary');submit.id='checkCard';form.append(submit);
    form.onsubmit=e=>{
     e.preventDefault();if(answered||!input.value.trim())return;
     const value=grade(input.value,answer);
     reveal();hint.prepend(node('p',t('Your answer · ','你的答案 · ')+input.value));record(value);
    };
    input.focus();
   }else flip.focus();
  }
  draw();
 }
 const lessonActions=node('div','','tools');$('chapterCount').after(lessonActions);
 function refresh(event){
  const summary=pool(),{due,week,errors}=summary;
  const chosen=method.value||'cards';
  method.replaceChildren(...[['cards','Flashcards','翻卡'],['write','Chinese → French','看中文写法语'],['listen','Dictation','听写'],['cloze','Fill the blank','填空']].map(([key,en,zh])=>new Option(t(en,zh),key)));
  method.value=chosen;
  method.setAttribute('aria-label',t('Practice mode','练习模式'));
  settings.replaceChildren(method);
  const visible=new Set(bank.matching()),subset=due.filter(w=>visible.has(w)),missed=errors.filter(w=>visible.has(w));
  const pick=bank.checked(),bulk=$('bulkWords');
  bulk.replaceChildren($('sendWords'));
  const source=$('wordOptions').querySelector('summary').textContent+($('bankSearch').value?' · '+$('bankSearch').value:'');
  function run(root,id,title,items,limit=20){
   const count=Math.min(limit,items.length),caption=title+' · '+(count<items.length?count+' / ':'')+items.length;
   const b=act(root,caption,caption,()=>start(items,method.value,limit,title+' · '+source),id);
   b.disabled=!count;return b;
  }
  run(settings,'duePractice',bank.filtered()?t('Due here','范围内到期'):t('Due','待复习'),subset).className='primary';
  if(bank.filtered())run(settings,'filterPractice',t('Results','结果'),bank.matching());
  if(missed.length)run(settings,'practiceErrors',t('Mistakes','错词'),missed);
  run(bulk,'practiceSelected',t('Selected','选中词'),pick, pick.length);
  act(bulk,'Mark for review · '+pick.length,'标为待复习 · '+pick.length,()=>bank.flag());
  if(bank.filtered()){
   const global=act(settings,'All due ↗ '+due.length,'全部到期 ↗ '+due.length,()=>location.hash='today','globalDue');
   global.title=t('Global review in Progress','前往进度查看全局复习');
  }
  if(missed.length)act(settings,'Listen · '+Math.min(12,missed.length),'错词听力 · '+Math.min(12,missed.length),()=>{
   $('storyFocus').value=missed.slice(0,12).join(' ');
   $('storyTopic').value=t('An A1 story using these difficult words','用这些易错词写一篇 A1 故事');
   location.hash='listen';$('storyTopic').focus();
  });
  if(event?.type==='bank-selection')return;
  lessonActions.replaceChildren();
  const terms=()=>[...$('chapterTerms').querySelectorAll('button')].map(b=>b.textContent);
  act(lessonActions,'Review','复习',()=>start(terms()));
  act(lessonActions,'Dictate','听写',()=>start(terms(),'listen'));
  act(lessonActions,'Fill gaps','填空',()=>start(terms(),'cloze'));
  const pos=textbook.current(),text=read('passage'),favorites=read('savedSentences')||[];
  home.replaceChildren();
  const lead=node('article','','daily'),line=node('div','','tools');
  lead.append(node('small',new Intl.DateTimeFormat(locale,{weekday:'long',month:'long',day:'numeric'}).format(new Date())),
   node('h1',t('Study progress','学习进度')),node('p',t(due.length+(due.length===1?' word':' words')+' to review',due.length+' 个待复习单词')),line);
  const quick=act(line,'Quick review','快速复习',()=>start(due,'cards',5),'quickStart');
  if(!due.length){
   const available=window.currentLessonTerms?.length;
   quick.textContent=available?t('Practise this lesson','复习本课'):t('Start reading','开始阅读');
   quick.onclick=()=>{if(available)start(window.currentLessonTerms,'cards',5);else location.hash='read'};
  }
  act(line,'Open words','打开词库',()=>location.hash='library');
  home.append(lead);window.coach?.today(lead,summary);
  const grid=node('div','','dailyGrid');home.append(grid);
  function tile(title,description,fn){
   const b=button('',fn);b.append(node('strong',title+'  ↗'),node('small',description));grid.append(b);
  }
  tile(t('Reader','阅读'),text?.text?t('Sentence ','第 ')+(text.cursor+1)+' · '+text.text.slice(0,56):t('Paste French or scan a page','粘贴法语或扫描图片'),()=>location.hash='read');
  const lessonWords=window.currentLessonTerms||[],mastered=new Set(bank.mastered());
  const masteredCount=lessonWords.filter(term=>mastered.has(term)).length;
  const courseInfo=pos?textbook.label(pos)+' '+(window.lessonTitle||''):t('Choose a lesson','选择课次');
  const count=lessonWords.length?' · '+t('Mastered ','已掌握 ')+masteredCount+'/'+lessonWords.length:'';
  tile(t('Lesson','教材'),courseInfo+count,()=>location.hash='textbook');
  tile(t('Listening','听力'),lesson?.title||read('lastTopic')||t('Choose a topic','选择主题'),()=>location.hash='listen');
  tile(t('Mistakes','易错词'),errors.slice(0,5).join(' · ')||t('No mistakes recorded','暂无错题'),()=>start(errors,'write'));
  const cutoff=new Date();cutoff.setHours(0,0,0,0);cutoff.setDate(cutoff.getDate()-6);
  for(const session of summary.snapshot.filter(s=>s.type==='tutorial'&&(!s.source?.exam||s.phase==='done'))){
   for(const a of session.attempts)if(!a.retry&&a.at>=cutoff&&(tutorEngine.wrong(a)||a.grade==='correct'))week.push(a.hint?'hint':a.grade);
  }
  const weekText=week.length?week.filter(x=>x==='correct').length+' / '+week.length:t('No attempts yet','暂无记录');
  home.append(node('p',t('Last 7 days · Correct first attempts · ','近七天 · 首次答对 · ')+weekText));
  if(favorites.length){
   const box=node('article');box.append(node('h2',t('Saved sentences','收藏句子')));
   act(box,'Dictate','听写',()=>start(favorites,'listen'),'savedPractice');
   for(const text of favorites.slice(0,12)){
    const r=node('div','','bar');r.append(node('p',text));
    act(r,'Remove','移除',()=>{remember('savedSentences',favorites.filter(x=>x!==text));refresh()});box.append(r);
   }
   home.append(box);
  }
 }
 function parse(q,lessons){
  if(/不要|不想|怎么|如何|翻译这|解释|don't|\bhow\b/i.test(q))return;
  const verb=q.toLowerCase().match(/(?:^|[^a-zéê])(aller|être|avoir|faire|parler|habiter)(?![a-z])/u)?.[1];
  if(verb&&/变位|变形|形态|conjugat/i.test(q)&&/考我|练习|测试|quiz|test me/i.test(q))
   return {mode:'verb',items:[verb],count:6,source:verb};
  if(/只(?:用|使用).{0,8}学过的?(?:单词|词汇).{0,3}出题|quiz me only on (?:my )?studied words/i.test(q)){
   const items=unique(bank.snapshot().filter(([,s])=>['studied','master'].includes(s)).map(([w])=>w));
   return {mode:'write',source:'bank',items:items.slice(0,10),count:10};
  }
  if(!/复习|考我|给我出|听写|默写|填空练习|quiz me|review my|dictation|test me/i.test(q)||locator(q)||/文章|对话|语法|变位|grammar|article|dialogue|conjugat/i.test(q))return;
  const n=q.match(/([一二三四五六七八九十0-9]+)\s*(?:道|个|题|questions?|words?)/i)?.[1];
  if(!n&&!/单词|词汇|生词|错词|听写|默写|填空|vocab|words?|dictation/i.test(q))return;
  const count=Math.max(1,Math.min(50,+ordinal(n)||10));
  const {due,errors,cards}=pool();
  const mode=/听写|dictation/i.test(q)?'listen':/填空|cloze/i.test(q)?'cloze':/复习|review/i.test(q)?'cards':'write';
  let items=unique([...due,...bank.snapshot().map(([w])=>w)]),source='bank';
  if(/今天.{0,5}(?:加|录入|导入)|added today/i.test(q)){
   const active=new Set(bank.snapshot().map(([w])=>w));
   items=[...new Set(records().filter(r=>r.type==='intake'&&calendar(r.created)===calendar(Date.now())).flatMap(r=>r.terms).filter(w=>active.has(w)))];
   source='added';
  }else if(/写错|错词|mistakes/i.test(q)){items=errors;source='errors'}
  else if(lessons?.length){items=unique(lessons.flatMap(x=>x.terms||[]));source='book'}
  else if(/今天学|studied today/i.test(q)){
   items=[...cards].filter(([term,c])=>c.last===calendar(Date.now())&&!term.includes(' · ')).map(([term])=>term);
   source='today';
  }else if(/到期|due today/i.test(q)){items=due;source='due'}
  return {mode,items:items.slice(0,count),count,source};
 }
 window.practice={start,pool,verbs,parse,refresh};bank.draw();
 for(const ev of ['parleo-language','parleo-bank','parleo-terms','parleo-history-loaded','practice-change','bank-selection','hashchange','focus'])window.addEventListener(ev,refresh);
 refresh();
})();
