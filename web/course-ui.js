'use strict';
window.courseUI=(()=>{
 const {t,node}=studio,E=courseEngine,D=$('recallSession');
 const list=()=>window.courseLessons||[];
 const current=()=>E.path(list(),textbook.current());
 const label=x=>'U'+x.unit+' · L'+x.number;
 const tools=()=>node('div','','tools');
 const btn=(text,fn,id,primary=false)=>{
  const b=button(text,fn);if(id)b.id=id;if(primary)b.className='primary';return b;
 };
 const stage=k=>({lesson:t('Lesson','本课'),repair:t('Mistakes','错题'),recall:t('Recall','复习'),audio:t('Listening','听力')})[k]||k;
 const playbacks=new Set();
 function stop(){
  for(const v of playbacks)v.pause();
  playbacks.clear();
 }
 D.addEventListener('close',stop);
 function sourceLink(kind,pdf,text){
  const a=node('a',text);
  a.href='/textbook/assets/'+kind+'.pdf#page='+Number(pdf);a.target='_blank';a.rel='noopener';return a;
 }
 function reference(host,q){
  const {lesson,pdf,printed}=q.ref;
  host.append(node('small','U'+lesson.replace(':',' · L')+' '));
  if(pdf)host.append(sourceLink('student',pdf,'p. '+printed+' · PDF '+pdf));
 }
 function describe(route,picked=[],selection,quote,resource){
  const {lessons,...intent}=route;
  if(intent.type==='listen')return {...intent,quote};
  if(intent.type==='oral'||intent.weak||intent.type==='invalid')return intent;
  const target=list().find(x=>resource?.lesson===E.id(x)||resource?.id===positionKey(x));
  if(selection?.length===0&&!target)return {type:'disabled'};
  if(lessons&&!lessons.length)return {type:'disabled'};
  const rows=lessons||(target?[target]:intent.level?list():picked.length?picked:current()?[current().current]:[]);
  return {...intent,keys:rows.map(E.id)};
 }
 function action(a){
  return {exam:t('Start exam','开始测验'),oral:t('Simulate interview','模拟面试'),
   map:t('Open lesson','打开课程'),listen:t('Start listening','开始听力'),plan:t('See plan','查看安排')}[a.type];
 }
 function reply(a,language){
  const l=(en,cn)=>language==='zh-CN'?cn:en;
  if(a.type==='disabled')return {text:l('Choose a lesson to use the course.','请先选择教材范围。')};
  if(a.type==='invalid')return {text:l('Choose 1–60 minutes or 1–40 questions.','请选择 1–60 分钟或 1–40 道题。')};
  if(a.type==='listen'&&!a.quote)return {text:l('Attach a French passage first.','请先引用一段法语课文。')};
  if(a.keys&&!a.keys.length)return {text:l('Choose a course lesson first.','请先选择课次。')};
  const scope=a.weak?l('Pending mistakes · last 7 days','近 7 天待巩固错题'):a.level&&!a.lessons&&a.keys?.length===list().length?'A1':
   (a.keys||[]).slice(0,a.type==='exam'?8:1).map(k=>'U'+k.replace(':',' L')).join(' · ')+(a.keys?.length>8?' …':'');
  const text={
   plan:l('Guided lesson','带学一课')+' · '+scope+' · '+a.minutes+' min\n'+l('Review, lesson and listening based on available records.','根据现有记录安排复习、本课练习和听力。'),
   exam:scope+' · '+(a.weak&&!a.explicit?l('up to ','最多 '):'')+a.count+l(' questions. Submit for feedback.',' 题。交卷后查看解析。'),
   map:scope+' · '+l('Text, vocabulary, grammar, recordings and workbook','原文、词汇、语法、录音与练习册'),
   listen:l('Listen for details in the selected French text.','根据选中的法语原文听取细节。'),
   oral:l('TCF Canada · part 1 · guided rehearsal, no official score.','TCF Canada 口语第一部分 · 自主模拟，不提供官方评分。')
  }[a.type];
  return {tool:'curriculum',text,curriculum:a};
 }
 async function load(keys,render){
  if(assessment.active())return;
  if(!keys.length){coach.shell(t('Choose a lesson first','请先选择课次'));return}
  stop();coach.shell(t('Course','课程'));
  const marker=node('p',t('Opening lesson…','正在打开课程…'));
  marker.setAttribute('role','status');D.append(marker);
  const ctrl=new AbortController(),cancel=()=>ctrl.abort();
  const timer=setTimeout(cancel,12000);
  D.addEventListener('close',cancel);
  let rows;
  try{
   const res=await fetch('/tutor/course-map',{method:'POST',headers:{'Content-Type':'application/json','X-Parleo':'tutor'},
    body:JSON.stringify({lessons:keys}),signal:ctrl.signal});
   if(!res.ok)throw Error();
   rows=await res.json();
   if(rows.length!==keys.length||!rows.every(x=>keys.includes(E.id(x))))throw Error();
  }catch{
   if(D.open&&marker.isConnected){
    marker.textContent=t('Course unavailable. Check your connection and access.','教材暂不可用，请检查连接和访问权限。');
    D.append(btn(t('Retry','重试'),()=>load(keys,render),'courseRetry'));
   }
   return;
  }finally{clearTimeout(timer);D.removeEventListener('close',cancel)}
  if(D.open&&marker.isConnected&&!assessment.active())render(rows);
 }
 function section(title,items,draw){
  if(!items.length)return;
  const details=node('details','','coursePart');
  details.append(node('summary',title+' · '+items.length));
  details.ontoggle=()=>{
   if(!details.open){for(const v of details.querySelectorAll('video'))v.pause();return}
   if(details.children.length>1)return;
   for(const item of items){
    const box=node('div');draw(box,item);details.append(box);
   }
  };
  D.append(details);
 }
 function hub(x){
  const nav=E.path(list(),x);
  coach.shell(label(x)+' · '+x.title);
  const bar=tools();
  if(nav?.previous)bar.append(btn('‹ '+label(nav.previous),()=>map(nav.previous)));
  if(nav?.next)bar.append(btn(label(nav.next)+' ›',()=>map(nav.next),'previewNext'));
  if(nav&&nav.index!==current()?.index)bar.append(btn(t('Set current lesson','设为当前课'),()=>{
   textbook.setPosition({volume:bookVolume,unit:x.unit,number:x.number});hub(x);
  },'setCurrent'));
  D.append(bar);
  const band=tools();
  band.append(btn(t('Guided · 25 min','带学 · 25 分钟'),()=>plan(25,{},x),'planHere',true),
   btn(t('Test this lesson','本课测验'),()=>exam({keys:[E.id(x)],count:10},{}),'testHere'));
  D.append(band);
  const links=tools();
  for(const p of x.pages)links.append(sourceLink('student',p.pdf,'p. '+p.printed));
  D.append(links);
  function context(el,r,text=r.text){
   const group=tools();
   if(r.pdf)group.append(sourceLink('student',r.pdf,'p. '+r.printed));
   group.append(btn(t('Ask teacher','问老师'),()=>studyChat.side(text,null,
    {kind:'textbook',lesson:E.id(x),pdf:r.pdf,id:E.id(x)+'/'+r.pdf,label:label(x)})));
   el.append(group);
  }
  section(t('Indexed excerpts','原文索引'),x.examples,(el,r)=>{el.append(node('p',r.text));context(el,r)});
  section(x.reviewed?t('Reviewed terms','已校对词表'):t('Indexed terms','索引词表'),x.words,(el,w)=>{
   el.append(node('strong',w.term+(w.ipa?'  /'+w.ipa+'/':'')),node('p',[w.tags,w.article,t(w.en,w.zh)].filter(Boolean).join(' · ')));
   if(w.phrases)el.append(node('small',w.phrases.join(' · ')));
   if(w.example)el.append(node('p',t('Example · ','补充例句 · ')+w.example));
   if(w.source)el.append(node('p',w.source.text));
   context(el,w.source||{},[w.term,w.source?.text].filter(Boolean).join('\n'));
   el.lastChild.append(btn(t('Look up & save','查词与收藏'),()=>{coach.stopAudio();window.lookupCourseTerm(w.term)}));
   coach.play(el.lastChild,w.term);
  });
  section(t('Grammar matches','语法线索'),x.patterns,(el,r)=>{
   const topic=grammarTopics.find(q=>q.key===r.topic);
   el.append(node('strong',topic?t(topic.en,topic.zh):r.topic),node('p',r.source.text));
   if(topic){
    el.append(node('small',t(topic.why,topic.whyZh)),btn(t('Practice rule','练习规则'),()=>{
     stop();coach.start(topic.key,[topic],{origin:label(x),courseKey:E.id(x)});
    }));
   }
   context(el,r.source);
  });
  section(t('Recordings','教材录音'),x.tracks,(el,a)=>{
   const v=node('video');v.controls=true;v.playsInline=true;v.preload='none';
   v.src='/textbook/assets/'+a.id+'.mp4';playbacks.add(v);
   v.onplay=()=>{coach.stopAudio();for(const other of playbacks)if(other!==v)other.pause()};
   el.append(node('p',a.title),v);
  });
  section(t('Workbook','练习册'),x.workbook,(el,p)=>{
   el.append(sourceLink('workbook',p.pdf,'p. '+p.printed+' · PDF '+p.pdf));
   for(const a of p.exercises){
    const row=tools(),question='Workbook P'+p.printed+' · Exercice '+a.number;
    row.append(btn('Ex. '+a.number+' ↗',()=>{
     if($('ask').value.trim()){studyChat.attach(question);return}
     D.close();location.hash='chat';showPanel();$('ask').value=question;$('ask').focus();
    }));
    for(const [pdf,print] of a.keys)row.append(sourceLink('answers',pdf,t('Answer guide','答案参考')+' · '+(print||'PDF '+pdf)));
    el.append(row);
   }
  });
  D.append(node('small',t('Check indexed wording against the linked pages. Examples and drills are supplementary.',
   '索引可能含识别误差，请对照原页。例句与练习为补充材料。')));
 }
 function map(x=current()?.current){load(x?[E.id(x)]:[],rows=>hub(rows[0]))}
 const recent=()=>coach.sessions().filter(s=>s.phase==='done').slice(0,3).flatMap(s=>s.items);
 function plan(minutes=25,source={},x=current()?.current){
  load(x?[E.id(x)]:[],rows=>{
   const lesson=rows[0],old=recent();
   const pending=coach.study(24).tasks;
   const stages=E.allocate(minutes,{
    repair:pending.filter(q=>['error','pattern'].includes(q.reason)),
    recall:pending.filter(q=>['due','review','bank','chat'].includes(q.reason)),
    lesson:E.paper(rows,30,locale!=='en',old,q=>q.skill!=='listening'),
    audio:E.paper(rows,12,locale!=='en',old,q=>q.skill==='listening')
   });
   const title=label(lesson)+' · '+minutes+' min';
   coach.shell(title);
   D.append(node('h2',lesson.title));
   const nav=E.path(list(),lesson);
   if(nav?.next)D.append(node('small',t('Up next · ','下一课 · ')+label(nav.next)+' · '+nav.next.title));
   const lines=node('div','','studySteps');
   for(const item of stages){
    const row=node('div');
    row.append(node('strong',stage(item.stage)),node('small',item.items.length+t(' prompts',' 题')+' · '+item.minutes+' min'));
    lines.append(row);
   }
   D.append(lines,node('small',t('Suggested time. Audio plays on request. Pausing saves your place.','时间为建议值。点击才朗读，暂停后可继续。')));
   const bar=tools(),tasks=stages.flatMap(x=>x.items);
   if(tasks.length)bar.append(btn(t('Start lesson','开始带学'),()=>coach.start(title,tasks,{...source,guided:true,
    minutes,courseKey:E.id(x),lesson:{volume:bookVolume,unit:x.unit,number:x.number}}),'beginCourse',true));
   bar.append(btn(t('Explore lesson','查看课程'),()=>hub(lesson),'exploreLesson'));
   D.append(bar);
  });
 }
 function finish(s){
  const route=E.path(list(),s.source.lesson);
  const stats=tutorEngine.score(s);
  const n=s.items.filter(q=>!q.retry).length;
  const next=coach.study().next;
  if(next)D.append(node('p',t('Next scheduled review · ','下次复习 · ')+next));
  if(!route)return;
  const progress=stats.independent===n&&route.next;
  const target=progress?route.next:route.current;
  D.append(btn((progress?t('Preview next · ','预览下一课 · '):t('Consolidate · ','巩固 · '))+target.title,()=>map(target)));
 }
 function exam(a,source){
  const start=(items,scope)=>{
   const title=t('Self-test · ','自测 · ')+scope;
   if(items.length<a.count&&(!a.weak||a.explicit)||!items.length){
    coach.shell(title);
    D.append(node('p',t('Eligible questions in this scope: ','此范围的有效题目数为 ')+items.length));
    if(items.length)D.append(btn(t('Use available questions','按可用题数开始'),()=>startWith(items,title)));
    return;
   }
   startWith(items,title);
  };
  const startWith=(items,title)=>assessment.start(title,{...source,course:true,keys:a.keys,weak:a.weak},items);
  if(a.weak){
   const weak=E.weak(practice.pool().snapshot,bank.snapshot(),a.repeat);
   const items=weak.map(g=>g.item||coach.wordItem(g.key)).filter(q=>!q.open&&!q.multiple)
    .slice(0,a.count).map(q=>({...q,retry:false,stage:undefined}));
   start(items,t('Mistakes · 7 days','错题 · 近 7 天'));return;
  }
  load(a.keys,rows=>{
   const pool=a.level?E.mix(rows):rows;
   start(E.paper(pool,a.count,locale!=='en',recent()),a.level?'A1':rows.length<=4?rows.map(label).join(' / '):rows.length+t(' lessons',' 课'));
  });
 }
 function retest(){
  if(assessment.active())return;
  const items=E.retest(practice.pool().snapshot,bank.snapshot());
  if(!items.length){coach.shell(t('No pending retest','暂无复测任务'));return}
  assessment.start(t('Independent retest','隔天复测'),{course:true,retest:true,origin:'Teacher'},items);
 }
 function results(s){
  const summary=node('div','','courseScores'),skills=new Set(s.items.map(q=>q.skill));
  for(const skill of skills){
   const rows=s.attempts.filter(a=>a.skill===skill);
   const name={listening:t('Listening','听力'),grammar:t('Grammar','语法'),spelling:t('Spelling','拼写'),
    meaning:t('Meaning','词义'),conjugation:t('Verbs','变位'),reading:t('Reading','阅读')}[skill]||skill;
   summary.append(node('small',name+' · '+rows.filter(a=>a.grade==='correct').length+'/'+rows.length));
  }
  D.append(summary);
  const missed=s.attempts.filter(a=>a.grade!=='correct');
  if(missed.length){
   const missedAt=missed.find(a=>tutorEngine.wrong(a))?.at;
   if(missedAt)D.append(node('p',t('Review now. Unresolved mistakes can be retested from ','现在可以订正。未解决的错题可复测，最早日期为 ')+tutorEngine.day(missedAt,1)));
   if(E.retest(practice.pool().snapshot,bank.snapshot()).length)D.append(btn(t('Retest pending exam mistakes','复测到期错题'),retest));
   D.append(btn(t('Practice missed or skipped','练习错题与漏题'),()=>{
    const tasks=missed.map(a=>({...tutorEngine.variant(s.items[a.index]),retry:true}));
    coach.start(s.title,tasks,{origin:'Exam review',examId:s.id,correction:true});
   },'practiceExam'));
  }
 }
 // The answer is extracted from the learner's own passage, never inferred.
 function listen(quote,source){
  const tasks=[];
  for(const audio of quote.match(/[^.!?\n]+[.!?]?/gu)||[]){
   if(audio.length>480||!/^[-\p{Script=Latin}\p{M}\p{P}\s0-9]+$/u.test(audio))continue;
   const cues=[
    [/\b(?:habite|habites|habitons|vit|vis|vais|va|vont|allons) (?:à|en|au|aux) ([A-ZÀ-Ý][\p{L}-]+)/u,'Quelle ville ou quel pays ?'],
    [/\b(?:ai|as|a|avons|ont) ([\p{L}\d-]+) ans\b/u,'Quel âge ?'],
    [/(?:appelle|prénom est) ([A-ZÀ-Ý][\p{L}-]+)/u,'Quel prénom ?'],
    [/\b(\d+) (?:h|heures?)\b/,'Quelle heure (h) ?']
   ];
   const cue=cues.find(([re])=>re.test(audio));
   const word=cue?audio.match(cue[0])[1]:audio.match(/\p{L}{4,}/u)?.[0];
   if(!word)continue;
   const prompt=cue?cue[1]:audio.replace(word,'___');
   tasks.push({key:audio.trim(),audio:audio.trim(),answer:word,prompt,why:audio.trim(),skill:'listening'});
   if(tasks.length===10)break;
  }
  coach.start(t('Listening · details and gaps','听力 · 细节与填空'),tasks,source);
 }
 function oral(source){
  const prompts=['Bonjour ! Pouvez-vous vous présenter ?','Où habitez-vous ? Décrivez votre quartier.',
   'Que faites-vous dans la vie ?','Qu’aimez-vous faire pendant votre temps libre ?','Pourquoi apprenez-vous le français ?'];
  const title=t('Interview rehearsal · TCF Canada','口语面试模拟 · TCF Canada');
  const questions=prompts.map((prompt,i)=>({key:'Oral · '+(i+1),prompt,skill:'oral',open:true,
   audio:prompt,answer:t('Open response','开放回答'),why:t('Did you answer directly and add an example?','有没有直接回答，并补充一个例子？')}));
  coach.start(title,questions,{...source,oral:true});
 }
 function launch(a,source={}){
  if(assessment.active())return;
  if(a.type==='oral')return oral(source);
  if(a.type==='listen')return listen(a.quote,source);
  if(a.type==='exam')return exam(a,source);
  const x=list().find(x=>E.id(x)===a.keys?.[0]);
  if(!x){coach.shell(t('Lesson unavailable','课次暂不可用'));return}
  if(a.type==='map')map(x);else plan(a.minutes,source,x);
 }
 const bar=tools();bar.id='courseAccess';
 $('chapterCount').before(bar);
 function refresh(){
  bar.replaceChildren();
  const route=current();
  if(!route)return;
  bar.append(btn(t('Lesson map','课程地图')+' · '+label(route.current),()=>map(),'courseMap',true),
   btn(t('Guided lesson','带学一课'),()=>plan(),'coursePlan'),
   btn(t('Test this lesson','本课测验'),()=>exam({keys:[E.id(route.current)],count:10},{}),'courseExam'));
 }
 for(const event of ['parleo-position','course-ready','parleo-terms','parleo-history-loaded'])window.addEventListener(event,refresh);
 $('language').addEventListener('change',()=>queueMicrotask(refresh));refresh();
 return {action,describe,reply,retest,launch,plan,stage,reference,results,finish,listen};
})();
