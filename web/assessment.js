'use strict';
// A self-assessment. No remote invigilation, ability estimate or official exam score.
window.assessment=(()=>{
 const {node,t}=studio,D=$('recallSession');
 const variants={
  'Pronouns':['elles','nous'],'Être':['avons','êtes'],'Aller':['allons','vont'],
  'Faire':['fait','fais'],'Regular -er':['parlent','parles'],'Gender':['masculin'],
  'Articles':['une','le'],'Partitives':['du','de la'],'Agreement':['française','françaises'],
  'Places':['à','en','aux']
 };
 let live;
 const active=()=>!!live;
 function pending(){return coach.sessions().find(s=>s.source?.exam&&s.phase!=='done')}
 function start(title,source,supplied){
  const existing=pending();
  if(existing)return draw(existing);
  const items=supplied||Object.entries(variants).map(([key,errors])=>{
   const q=grammarTopics.find(x=>x.key===key);
   const options=errors.slice();
   options.splice(Math.floor(Math.random()*(options.length+1)),0,q.answer);
   return {...q,options};
  });
  const s=tutorEngine.create(crypto.randomUUID(),title,items,{lesson:textbook.current(),...source,exam:true});
  s.responses=items.map(()=>'');
  if(!learning.tutorSave(s)){alert(msg('storageFail'));return}
  draw(s);
 }
 function save(s,changes){
  const next={...s,...changes,version:s.version+1,updated:Date.now()};
  if(learning.tutorSave(next,s.version)){draw(next);return}
  alert(t('The record changed or could not be saved. Check the latest attempt.','记录已更改或未能保存，请检查最新进度。'));
  restore(true);
 }
 function finish(s){
  const at=Date.now();
  const attempts=s.items.map((q,index)=>{
   const input=s.responses[index].trim();
   return {id:s.id+'-'+index,key:q.key,skill:q.skill,at,input,answer:q.answer,
    grade:!input?'skip':s.source.course?tutorEngine.evaluate(q,input):input===q.answer?'correct':'grammar',hint:false,retry:false,index};
  });
  save(s,{attempts,phase:'done'});
  practice.refresh();
 }
 function draw(s){
  const done=s.phase==='done';
  if(live&&live.id!==s.id)return;
  if(!live&&!done)window.dispatchEvent(new Event('teacher-stop'));
  live=done?null:s;
  window.dispatchEvent(new Event('exam-change'));
  coach.stopAudio();D.replaceChildren();D.scrollTop=0;
  if(!D.open)D.showModal();
  const head=node('div','','bar');head.append(node('strong',s.title));D.append(head);
  if(done){
   const close=button(t('Close','关闭'),()=>D.close());close.id='endPractice';head.append(close);
   const n=s.attempts.filter(a=>a.grade==='correct').length;
   const score=node('h2',t('Correct','正确')+' · '+n+' / '+s.items.length);score.id='examResults';D.append(score);
   if(s.source.course)courseUI.results(s);
   for(const [i,q] of s.items.entries()){
    const row=node('details'),a=s.attempts[i];
    const why=t(q.why,q.whyZh||q.why)||'';
    row.append(node('summary',(i+1)+'. '+(a.grade==='correct'?'✓ ':a.grade==='skip'?'— ':'× ')+q.prompt),
     node('p',(a.input||t('Skipped','未作答'))+' → '+a.answer),node('p',why));
    if(q.ref)courseUI.reference(row,q);
    row.append(button(t('Ask teacher','问老师'),()=>studyChat.side(
     [q.prompt,a.input+' → '+a.answer,why].join('\n'),null,
     {kind:'exam',id:s.id+'/'+i,label:t('Exam · Question ','测验 · 题目 ')+(i+1)})));
    D.append(row);
   }
   close.focus();return;
  }
  const i=s.index,q=s.items[i],picked=s.responses[i];
  const count=node('span',(i+1)+' / '+s.items.length);head.append(count);
  D.append(node('p',s.source.course?t('Exam · answers after submission','测验中 · 交卷后查看解析'):t('Select one answer per question. Feedback is available after submission.',
   '每题选一项。交卷后查看答案并向老师提问。')),node('h2',q.prompt));
  const answers=node('div','','tools');answers.id='examOptions';D.append(answers);
  if(q.skill==='listening'||q.audio)coach.play(answers,q.audio||q.answer);
  let input;
  if(!q.options||q.multiple){
   input=node('input');input.id='examInput';input.value=picked;input.autocomplete='off';input.spellcheck=false;
   input.autocapitalize='none';input.maxLength=600;input.placeholder=t('Your answer','你的答案');
   input.setAttribute('aria-label',input.placeholder);
   answers.append(input);
  }
  for(const option of q.multiple?[]:q.options||[]){
   const b=button(option,()=>{
    const responses=s.responses.slice();responses[i]=option;save(s,{responses});
   });
   b.setAttribute('aria-pressed',option===picked);answers.append(b);
  }
  const controls=node('div','','tools');
  const prev=button(t('Back','上一题'),()=>save(s,{index:i-1}));prev.disabled=i===0;
  const next=button(t('Next','下一题'),()=>save(s,{index:i+1}));next.disabled=i===s.items.length-1;next.id='examNext';
  const submit=button(t('Submit','交卷')+' · '+s.responses.filter(Boolean).length+'/'+s.items.length,()=>finish(s));
  submit.id='submitExam';submit.className='primary';controls.append(prev,next,submit);D.append(controls);
  if(input){
   input.oninput=()=>{
    const responses=s.responses.slice();responses[i]=input.value;
    const next={...s,responses,version:s.version+1,updated:Date.now()};
    if(!learning.tutorSave(next,s.version)){alert(msg('storageFail'));restore(true);return}
    live=s=next;
    submit.textContent=t('Submit','交卷')+' · '+responses.filter(Boolean).length+'/'+s.items.length;
   };
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)next.click()};
   input.focus();return;
  }
  (answers.querySelector('[aria-pressed=true]')||answers.firstElementChild).focus();
 }
 D.addEventListener('cancel',e=>{if(live)e.preventDefault()});
 D.addEventListener('close',()=>{if(live&&!D.open)draw(live)});
 function restore(force=false){
  const s=pending();
  if(s&&(!live||force||s.version!==live.version||s.id!==live.id)){
   live=null;draw(s);
  }else if(!s&&live){
   const record=coach.sessions().find(r=>r.id===live.id);
   if(record)draw(record);
   else{live=null;D.close();window.dispatchEvent(new Event('exam-change'))}
  }
 }
 window.addEventListener('parleo-history-loaded',()=>restore());
 window.addEventListener('storage',e=>{if(e.key===storageKey('learning'))restore()});
 return {active,start,draw,restore};
})();
assessment.restore();
