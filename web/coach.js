'use strict';
window.coach=(()=>{
 const {node,t}=studio,E=tutorEngine,D=$('recallSession');
 function records(){
  try{return Object.values(read('learning')?.results||{})}
  catch{return []} // Writes still require a successful read in learning.tutorSave.
 }
 const sessions=(snapshot=records())=>snapshot.filter(r=>r.type==='tutorial').sort((a,b)=>b.updated-a.updated);
 const history=()=>E.history(sessions());
 const preferences=(snapshot=records())=>snapshot.filter(r=>r.type==='preferences').sort((a,b)=>b.created-a.created)[0]||{};
 const text=(q,key)=>locale==='en'?q[key]:q[key+'Zh']||q[key];
 const grid=()=>node('div','','tools');
 const b=(root,title,fn,id,primary=false)=>{
  const key=button(title,fn);key.type='button';if(id)key.id=id;if(primary)key.className='primary';root.append(key);return key;
 };
 let audio,controller;
 function stopAudio(){
  controller?.abort();
  if(audio){audio.pause();URL.revokeObjectURL(audio.src);audio=null}
 }
 D.addEventListener('close',stopAudio);
 function play(root,phrase){
  const status=node('small');
  const key=b(root,t('▶ Listen','▶ 朗读'),async()=>{
   stopAudio();key.disabled=true;
   const signal=(controller=new AbortController()).signal;
   try{
    const response=await voices.speech({text:phrase},status,signal);
    if(!response)return;
    if(!response.ok)throw Error();
    const blob=await response.blob();signal.throwIfAborted();
    audio=new Audio(URL.createObjectURL(blob));await audio.play();
   }catch{if(!signal.aborted)status.textContent=t('Audio unavailable. Try again.','音频不可用，请重试。')}
   finally{key.disabled=false}
  },'hearCard');
  root.append(status);
 }
 function shell(title,active=false){
  stopAudio();D.replaceChildren();D.scrollTop=0;
  if(!D.open)D.showModal();
  const head=node('div','','bar');head.append(node('strong',title));
  b(head,active?t('Pause','暂停'):t('Close','关闭'),()=>D.close(),'endPractice');
  D.append(head);
 }
 function start(title,items,source={}){
  if(!items.length){shell(title);D.append(node('p',t('No eligible items in this scope.','此范围没有可练习内容。')));return}
  const s=E.create(crypto.randomUUID(),title,items,{lesson:textbook.current(),origin:'Tutor',...source});
  if(!learning.tutorSave(s)){shell(msg('storageFail'));return}
  draw(s);practice.refresh();
 }
 function verb(name,shuffle=false,source){
  const forms=practice.verbs[name];if(!Array.isArray(forms))return;
  const items=E.conjugate(name,forms);
  if(shuffle)for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[j],items[i]]=[items[i],items[j]]}
  start(name+' · présent',items,source);
 }
 function draw(s){
  if(s.source?.exam)return assessment.draw(s);
  const active=s.phase!=='done',q=s.items[s.index];
  shell(s.title,active);
  let sent=false;
  const act=(kind,input)=>{
   if(sent)return;
   const next=E.step(s,{kind,input,version:s.version});
   if(next===s)return;
   sent=true;
   if(!learning.tutorSave(next,s.version)){
    const latest=sessions().find(r=>r.id===s.id);
    shell(t('Could not save. Check sync or storage.','未能保存，请检查同步或存储。'));
    if(latest)b(D,t('Reload session','读取最新进度'),()=>draw(latest));return;
   }
   draw(next);practice.refresh();
  };
  if(!active){
   const stats=E.score(s);
   D.append(node('h2',t('Independent','独立答对')+' · '+stats.independent+' / '+stats.total),
    node('p',t('With hints','提示后答对')+' '+stats.helped+' · '+t('Missed','答错')+' '+stats.missed+' · '+t('Ungraded','未评分')+' '+stats.ungraded));
   const missed=s.attempts.filter(a=>!a.retry&&(E.wrong(a)||a.hint||a.grade==='reveal'));
   for(const a of missed)D.append(node('p',a.key+' · '+a.input+' → '+a.answer));
   if(missed.length){
    D.append(node('small',t('Scheduled for review tomorrow.','已安排明天复习。')));
    b(D,t('Retry difficult items','重练难题'),()=>start(s.title,missed.map(a=>({...E.variant(s.items[a.index]),retry:false})),s.source),'retryMissed');
   }
   return;
  }
  const step=node('small',(s.index+1)+' / '+s.items.length+' · '+q.key.split(' · ')[0]);
  if(['listening','spelling','reading','situational'].includes(q.skill))step.textContent=(s.index+1)+' / '+s.items.length;
  if(q.retry)step.textContent+=t(' · Extra practice',' · 加练');
  const progress=node('progress');progress.max=s.items.length;progress.value=s.index+(s.phase==='feedback'?1:0);
  D.append(step,progress,node('h2',q.prompt,'face'));
  const tools=grid(),actions=grid(),info=node('div','','notice');info.setAttribute('role','status');
  if(q.skill==='listening')play(tools,q.answer);
  D.append(tools);
  if(s.phase==='feedback'){
   const a=s.attempts.at(-1);
   const tag={correct:a.hint?t('Correct with help','提示后答对'):t('Correct','正确'),meaning:t('Meaning','词义'),accent:t('Accent','重音'),spelling:t('Spelling','拼写'),grammar:t('Grammar','语法'),skip:t('Skipped','跳过'),reveal:t('Revealed','查看答案'),unverified:t('Other wording · not graded','其他表达，暂不评分')};
   info.append(node('strong',tag[a.grade]),node('p',(a.input?a.input+' → ':'')+a.answer));
   if(text(q,'why'))info.append(node('p',text(q,'why')));
   if(q.skill==='conjugation'&&E.wrong(a)){
    const forms=practice.verbs[q.key.split(' · ')[0]];
    const other=forms?.indexOf(E.norm(a.input));
    if(other>=0)info.append(node('p',t('Your form goes with ','你写的变位对应 ')+tutorEngine.conjugate(q.key.split(' · ')[0],forms)[other].key.split(' · ')[1]+'.'));
   }
   const miss=E.wrong(a)&&E.missedWord(q,a.input);
   if(miss&&!a.hint&&!a.retry)info.append(node('p',t('Word to review','待复习单词')+' · '+miss.input+' → '+miss.word));
   if(s.added)info.append(node('small',t('Extra practice queued.','已追加一道加练题。')));
   D.append(info,actions);
   const next=b(actions,s.index+1<s.items.length?t('Next','下一题'):t('Finish','完成'),()=>act('next'),'nextCard',true);
   if(!s.added)b(actions,t('One more','再练一道'),()=>act('more'),'moreCard');
   if(q.skill!=='listening'&&!q.multiple&&/^[a-zÀ-ÿœ’' .?!,-]+$/i.test(q.example||q.answer))play(actions,q.example||q.answer);
   next.focus();
  }else{
   const form=node('form'),input=node('input');input.id='recall';input.maxLength=600;input.autocomplete='off';input.spellcheck=false;input.autocapitalize='none';
   input.placeholder=t('Your answer','你的答案');input.setAttribute('aria-label',input.placeholder);
   const selected=new Set();
   if(q.options){
    for(const option of q.options){
     const opt=b(tools,option,()=>{
      if(!q.multiple){act('check',option);return}
      if(selected.has(option))selected.delete(option);else selected.add(option);
      opt.setAttribute('aria-pressed',String(selected.has(option)));
     });
    }
   }else form.append(input);
   if(s.hinted)D.append(node('p',q.hint||t('Starts with ','首字母 ')+q.answer[0]+'…'));
   if(!q.options||q.multiple){
    const check=node('button',t('Check','检查'),'primary');check.id='checkCard';
    form.append(check);form.onsubmit=e=>{e.preventDefault();act('check',q.multiple?[...selected].join('|'):input.value)};
    D.append(form);
   }
   D.append(actions);
   if(!s.hinted)b(actions,t('Hint','提示'),()=>{const value=input.value;act('hint');if($('recall'))$('recall').value=value},'hintCard');
   b(actions,t('Reveal','查看答案'),()=>act('reveal'),'flipCard');
   b(actions,t('Skip','跳过'),()=>act('skip'),'skipCard');
   if(!q.options)input.focus();
  }
  b(D,t('End session','结束本轮'),()=>act('finish'),'finishTutor');
 }
 function wordItem(w,i=0){
  const card=Object.hasOwn(wordCards,w)?wordCards[w]:null;
  if(!card||i%3===2)return {key:w,prompt:t('Listen and write','听音写法语'),skill:'listening',answer:w,why:card?.[3]};
  if(i%3===1){
   const other=Object.values(wordCards).map(row=>row[2]).filter(x=>x!==card[2]);
   const options=other.slice(i%10,i%10+2);options.splice(Math.floor(Math.random()*3),0,card[2]);
   return {key:w,prompt:w,answer:card[2],options,skill:'meaning',why:card[3]};
  }
  return {key:w,prompt:card[2],answer:w,skill:'spelling',why:card[3]};
 }
 function today(lead,stats){
  const profile=preferences(stats.snapshot),past=sessions(stats.snapshot),unfinished=past.filter(r=>r.phase!=='done');
  const plan=node('section','','lessonPlan'),actions=grid(),summary=node('p'),list=node('div');
  const duration=node('select');duration.id='minutes';duration.setAttribute('aria-label',t('Minutes','分钟'));
  for(const m of [5,10,20,30,0])duration.add(new Option(m?m+' min':t('Custom','自定义'),m));
  duration.value=read('minutes')||'5';
  const custom=node('input');custom.type='number';custom.min=1;custom.max=60;custom.value=read('customMinutes')||5;
  const startBtn=b(actions,t("Start today's session",'开始今日学习'),()=>start(t('Daily practice','今日练习'),tasks,{origin:'Today',minutes:minutes()}),'startToday',true);
  actions.append(duration,custom);
  const minutes=()=>Math.max(1,Math.min(60,+duration.value||+custom.value||5));
  let tasks=[];
  function build(){
   custom.hidden=duration.value!=='0';
   const due=E.schedule(past),bankDue=stats.due;
   const candidates=[...new Set([...bankDue,...(window.currentLessonTerms||[])])];
   const n=minutes(),seen=new Set();
   tasks=[];
   function take(q){if(tasks.length<n&&!seen.has(q.key)){tasks.push(q);seen.add(q.key)}}
   due.forEach(take);
   candidates.slice(0,Math.ceil(n*.6)).forEach((w,i)=>take({...wordItem(w,i),reason:bankDue.includes(w)?'due':'lesson'}));
   const recent=E.history(past).filter(g=>g.lastError&&g.last.grade!=='correct'&&g.due>E.day(Date.now()));
   if(recent.length)take({...E.variant(recent[0].last.item),retry:false,reason:'error'});
   for(const q of [...grammarTopics.slice(1),...E.conjugate('aller',practice.verbs.aller),...candidates.map(wordItem)])take({...q,reason:'starter'});
   renderPlan();
  }
  function renderPlan(){
   list.replaceChildren();
   summary.textContent=(past.length||stats.week.length?t('Suggested','建议'):t('Starter plan','初始建议'))+' · '+tasks.length+t(' prompts',' 题');
   const reasons={pattern:t('Missed on multiple days','多天答错'),error:t('Recent mistake','近期错题'),due:t('Due for recall','到期复习'),lesson:t('Current lesson','当前课'),starter:t('A1 practice','A1 巩固')};
   tasks.forEach((q,i)=>{
    const row=grid();row.append(node('span',q.key+' · '+reasons[q.reason]));
    b(row,t('Replace','替换'),()=>{const pick=grammarTopics.find(x=>!tasks.some(y=>y.key===x.key));if(pick){tasks[i]={...pick,reason:'starter'};renderPlan()}});
    list.append(row);
   });
   startBtn.disabled=!tasks.length;
  }
  duration.onchange=custom.onchange=()=>{studio.remember('minutes',duration.value);studio.remember('customMinutes',minutes());build()};
  build();
  const details=node('details'),heading=node('summary');heading.append(summary);details.append(heading,list);
  plan.append(actions,details);
  for(const session of unfinished.slice(0,3))b(plan,t('Resume · ','继续 · ')+session.title+' '+(session.index+1)+' / '+session.items.length,()=>draw(session),'resume-'+session.id);
  const more=grid();
  const difficult=stats.errors.slice(0,8);
  if(difficult.length)b(more,t('Listen to mistakes','错词听力'),()=>{
   $('storyFocus').value=difficult.join(', ');
   $('storyTopic').value=t('A short A1 scene using the words I missed','用我答错的词写一个简短 A1 场景');
   location.hash='listen';showPanel();$('storyTopic').focus();
  },'listenMistakes');
  b(more,t('Learning memory','学习记忆'),memory,'openMemory');
  b(more,t('Grammar','语法'),grammar,'openGrammar');
  plan.append(more);lead.append(plan);
  lead.prepend(node('small',(profile.level||'A1')+' → '+(profile.goal||'NCLC 7')+'   ·   '));
  lead.querySelector('h1').after(plan);
 }
 function memory(){
  shell(t('Learning memory','学习记忆'));
  const profile=preferences(),form=node('form');
  for(const [key,en,zh,value] of [['level','Level','水平','A1'],['goal','Goal','目标','NCLC 7'],['interest','Interests','兴趣','']]){
   const field=node('input');field.name=key;field.maxLength=80;field.value=profile[key]??value;
   const l=node('label',t(en,zh));l.append(field);form.append(l);
  }
  for(const [key,en,zh,items] of [['language','Explanations','讲解语言',[['auto','Auto'],['zh-CN','中文'],['en','English'],['fr','Français']]],['depth','Detail','详细程度',[['normal',t('Standard','标准')],['brief',t('Brief','简短')],['detailed',t('Detailed','详细')]]]]){
   const field=studio.choice(items,()=>{});field.name=key;field.value=profile[key]||items[0][0];
   const l=node('label',t(en,zh));l.append(field);form.append(l);
  }
  const language=node('label',t('English word meanings + IPA','单词英文释义与音标'));
  const english=node('input');english.type='checkbox';english.checked=!!profile.englishGloss;
  language.prepend(english);form.append(language);
  const submit=node('button',t('Save','保存'),'primary');form.append(submit);D.append(form);
  form.onsubmit=e=>{
   e.preventDefault();
   if(learning.tutorSave({...Object.fromEntries(new FormData(form)),englishGloss:english.checked,type:'preferences',id:profile.id||crypto.randomUUID(),created:Date.now(),origin:'Learner'})){D.close();practice.refresh()}
   else D.append(node('p',msg('storageFail')));
  };
  const forget=r=>{
   if(confirm(t('Delete this record?','删除这条记录？'))&&learning.forgetTutor(r.id)){memory();practice.refresh()}
  };
  if(profile.id){
   D.append(node('small',t('Set by you · ','你设置于 ')+new Date(profile.created).toLocaleString()));
   b(D,t('Clear preferences','清除偏好'),()=>forget(profile));
  }
  const terms=teacherCore.vocabulary(read('learning')||{},bank.snapshot()).filter(x=>x.encounters);
  if(terms.length){
   const seen=node('details');seen.append(node('summary',t('Encountered in Chat','对话中见过')+' · '+terms.length));
   for(const row of terms.slice(0,50)){
    const line=grid();line.append(node('span',row.term+' × '+row.encounters));
    if(!row.saved)b(line,t('Save','保存'),e=>{
     try{bank.importTerms([row.term]);e.target.disabled=true;e.target.textContent=t('Saved','已保存')}
     catch{e.target.textContent=msg('storageFail')}
    });
    seen.append(line);
   }
   D.append(seen);
  }
  D.append(node('h3',t('Practice evidence','练习记录')));
  for(const g of history()){
   const row=node('details');row.append(node('summary',g.key+' · '+g.skill+' · '+t('Due ','复习 ')+g.due));
   row.append(node('p',t('Independent errors / correct / retained','独立答错 / 答对 / 间隔后答对')+' · '+[g.errors,g.correct,g.retained].join(' / ')));
   if(g.lastError)row.append(node('p',g.lastError.input+' → '+g.lastError.answer+' · '+g.lastError.grade+' · '+new Date(g.lastError.at).toLocaleString()));
   if(g.lastError)b(row,t('Ask teacher','问老师'),()=>studyChat.side(
    g.key+' · '+g.lastError.input+' → '+g.lastError.answer,null,{kind:'mistake',id:g.lastError.id,label:t('Mistake','错题')+' · '+g.key}));
   b(row,t('Practise','再练'),()=>start(g.key,[{...E.variant(g.last.item),retry:false}]));
   D.append(row);
  }
  for(const r of sessions()){
   const box=node('details'),pos=r.source.lesson;
   box.append(node('summary',r.title+' · '+new Date(r.created).toLocaleString()));
   box.append(node('small',r.source.origin+' · '+(pos?textbook.label(pos):'')));
   for(const a of r.attempts)box.append(node('p',a.key+' · '+a.input+' → '+a.answer+' · '+a.grade));
   const note=node('input');note.placeholder=t('Add a reflection','添加学习备注');note.value=r.note||'';note.maxLength=240;box.append(note);
   b(box,t('Save note','保存备注'),()=>{
    if(learning.tutorSave({...r,note:note.value,notedAt:Date.now(),version:r.version+1},r.version)){memory();practice.refresh()}
    else box.append(node('p',msg('storageFail')));
   });
   b(box,t('Open','打开'),()=>draw(r));b(box,t('Delete','删除'),()=>forget(r));D.append(box);
  }
 }
 function grammar(){
  shell(t('Grammar','语法'));
  const search=node('input'),list=node('div');
  search.placeholder=t('Find a rule or verb','搜索语法或动词');search.type='search';
  D.append(search,list);
  const past=history();
  search.oninput=()=>{
   list.replaceChildren();
   const match=x=>foldFrench(x).includes(foldFrench(search.value));
   for(const [verb,forms] of Object.entries(practice.verbs)){
    if(!match(verb))continue;
    const row=node('details');row.append(node('summary',verb+' · présent'));
    for(const q of E.conjugate(verb,forms)){
     const line=grid();line.append(node('span',q.key.split(' · ')[1]));
     b(line,'•••',e=>{e.target.textContent=e.target.textContent==='•••'?q.answer:'•••'});row.append(line);
    }
    b(row,t('Ask teacher','问老师'),()=>studyChat.side(verb+' · présent',null,{kind:'grammar',id:verb,label:t('Grammar','语法')+' · '+verb}));
    b(row,t('Shuffle & practise','随机默写'),()=>window.coach.verb(verb,true));list.append(row);
   }
   for(const q of grammarTopics){
    if(!match([q.en,q.zh,q.example].join(' ')))continue;
    const row=node('details'),actions=grid(),g=past.find(g=>g.key===q.key);
    row.append(node('summary',t(q.en,q.zh)),node('p',text(q,'why')),node('strong',q.example),actions);
    b(actions,t('Ask teacher','问老师'),()=>studyChat.side(q.example+'\n'+text(q,'why'),null,{kind:'grammar',id:q.key,label:t('Grammar','语法')+' · '+t(q.en,q.zh)}));
    const matches=window.learning.courseMatches?.(q.example)||[];
    if(matches.length)row.append(node('p',t('Related words · ','相关词汇 · ')+matches.join(', ')));
    row.append(node('small',g?t('Missed · ','答错 · ')+g.errors+t(' · Due ',' · 复习 ')+g.due:t('Not practised','未练习')));
    const key=b(actions,'IPA',async()=>{
     try{key.textContent=await readerAPI.analyze('ipa',q.example,new AbortController().signal)}
     catch{key.textContent=t('Retry IPA','重试音标')}
    });
    b(actions,t('Practise','练习'),()=>start(t(q.en,q.zh),[q],{origin:'Grammar'}));
    row.ontoggle=()=>{if(row.open){stopAudio();play(actions,q.example);row.ontoggle=null}};
    list.append(row);
   }
  };
  search.oninput();
 }
 function dictate(lines,source){
  start(t('Dictation','听写'),lines.filter(Boolean).map(answer=>({key:answer,answer,prompt:t('Listen and write','听音写法语'),skill:'listening'})),source);
 }
 function comprehension(lines,source){
  const pool=lines.filter(([fr,zh])=>fr&&zh);
  const prompts=[];
  for(const [fr,zh] of pool){
   const options=[...new Set(pool.filter(x=>x[0]!==fr&&x[1]!==zh).map(x=>x[1]))].slice(0,2);
   if(!options.length)continue;
   options.splice(Math.floor(Math.random()*(options.length+1)),0,zh);
   prompts.push({skill:'reading',key:fr,prompt:fr,answer:zh,options});
   if(prompts.length===5)break;
  }
  if(!prompts.length){
   shell(t('Reading','阅读'));D.append(node('p',t('Use bilingual view first. Two different translations are required.','请先开启逐句对照，需要两条不同译文。')));return;
  }
  start(t('Check meaning','理解练习'),prompts,source);
 }
 function tool(name,threadId,lang){
  const zh=lang==='zh-CN';
  const pick=(en,cn)=>zh?cn:en;
  if(name==='plan')return {tool:name,text:pick('Open your current plan and choose a duration.','打开今日计划，选择练习时长。')};
  if(name==='exam')return {tool:name,text:pick('A1 grammar exam','A1 语法测验')+' · 10'};
  if(name==='grammar'){
   const topics=history().filter(g=>g.errors).map(g=>g.key);
   const items=grammarTopics.slice().sort((a,b)=>Number(topics.includes(b.key))-Number(topics.includes(a.key))).slice(0,5);
   return {tool:name,text:pick('Grammar','语法专项')+' · '+items.length,topics:items.map(q=>q.key)};
  }
  const session=sessions().find(s=>s.source?.threadId===threadId&&(name!=='resume'||s.phase!=='done'));
  if(!session)return {text:pick('No matching practice in this chat. Check Today for other sessions.','此对话没有对应练习。其他任务可在今日查看。')};
  const result={tool:name,session:session.id,text:session.title};
  if(name==='resume')result.text+=' · '+(session.index+1)+' / '+session.items.length;
  if(name==='mistakes'){
   const missed=session.attempts.filter(a=>!a.retry&&E.wrong(a));
   if(!missed.length)return {text:pick('No graded mistakes in this practice.','这一轮还没有已判定的错题。')};
   result.text+='\n'+missed.map(a=>a.key+' · '+a.input+' → '+a.answer).join('\n');
   result.indices=missed.map(a=>a.index);
  }
  return result;
 }
 function launch(r,source){
  if(r.tool==='plan'){location.hash='today';showPanel();return}
  const prior=sessions().find(s=>s.source?.messageId===source.messageId&&s.phase!=='done');
  if(prior){draw(prior);return}
  if(r.tool==='exam'){assessment.start(r.text,source);return}
  if(r.topics){start(r.text,r.topics.map(k=>grammarTopics.find(q=>q.key===k)).filter(Boolean),source);return}
  const session=sessions().find(s=>s.id===r.session&&s.source?.threadId===source.threadId);
  if(!session){shell(t('Session unavailable','原练习不可用'));return}
  if(r.tool==='resume'){draw(session);return}
  const items=r.indices?r.indices.map(i=>session.items[i]).filter(Boolean):session.items.filter(q=>!q.retry);
  start(session.title,items.map(q=>({...E.variant(q),retry:false})),{...source,lesson:session.source.lesson});
 }
 return {tool,launch,dictate,comprehension,today,verb,start,draw,sessions,history,memory,preferences,wordItem,grammar};
})();
practice.refresh();
