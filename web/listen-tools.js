'use strict';
(()=>{
 const {node,label,t}=studio;
 const controls=node('div','','tools'),tools=node('div','','tools');
 $('player').append(controls);$('lines').before(tools);
 const add=(root,id,en,zh,fn)=>{
  const b=label(button('',fn),en,zh);b.id=id;root.append(b);return b;
 };
 const field=(en,zh)=>{
  const l=node('label'),s=node('select');l.append(label(node('span'),en,zh),s);controls.append(l);return s;
 };
 const a=field('From','起句'),b=field('To','末句');
 a.id='fromLine';b.id='toLine';
 function sync(){
  if(!lesson)return;
  for(const select of [a,b])select.replaceChildren(...lesson.lines.map((_,i)=>new Option(i+1,i)));
  a.value=interval?.start??0;b.value=interval?.end??lesson.lines.length-1;
  range.setAttribute('aria-pressed',String(!!interval));
  $('loop').disabled=!!interval;
 }
 function apply(active){
  storePlayback();stop();
  interval=active?{start:+a.value,end:+b.value}:null;
  if(active){
   line=interval.start;pass=1;
   if(lesson.data)delete lesson.data.playback;
  }
  sync();paint();storePlayback();
 }
 const range=add(controls,'rangeLoop','Loop A–B','区间循环',()=>apply(!interval));
 a.onchange=()=>{if(+a.value>+b.value)b.value=a.value;if(interval)apply(true)};
 b.onchange=()=>{if(+b.value<+a.value)a.value=b.value;if(interval)apply(true)};
 $('loop').addEventListener('change',()=>{if(interval)apply(false)});
 window.addEventListener('listen-reset',sync);sync();
 function pause(){
  if(['waiting','playing','loading'].includes(mode))$('play').click();
 }
 window.addEventListener('parleo-term',pause);
 add(tools,'revealLine','Reveal current','仅看当前句',()=>{
  hidden=true;
  if(revealed.has(line))revealed.clear();else {revealed.clear();revealed.add(line)}
  render();
 });
 add(tools,'dictateLine','Dictate','听写本句',()=>{
  pause();hidden=true;revealed.clear();render();
  coach.dictate([lesson.lines[line][0]],{origin:'Listening',article:lesson.data?.id,line});
 });
 add(tools,'discussLine','Discuss','讨论本篇',()=>{
  pause();
  const text=lesson.lines.map(x=>x[0]).join(' ');
  window.studyChat.attach(text.length<=12000?text:lesson.lines[line][0]);
  if(!$('ask').value)$('ask').value=t('Practise an A1 conversation with me about this text. Ask one question at a time in French. Correct my replies.','请用这段材料和我进行 A1 法语对话。每次只问一个问题，并纠正我的回答。');
 });
 const quiz=node('dialog');document.body.append(quiz);
 const shuffle=rows=>{
  for(let i=rows.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
  }
  return rows;
 };
 add(tools,'meaningQuiz','Check meaning','理解练习',()=>{
  pause();
  const pool=lesson.lines.filter(([fr,zh])=>fr&&zh);
  const turns=shuffle(pool).slice(0,5);
  let count=0,score=0;
  function show(){
   const close=button(t('Close','关闭'),()=>quiz.close());
   quiz.replaceChildren(close);
   const row=turns[count];
   if(!row||new Set(pool.map(x=>x[1])).size<2){
    quiz.append(node('p',count?score+' / '+count:t('Use bilingual view in Reader first. Two different translations are required.','请先在阅读中开启逐句对照，至少需要两条不同译文。')));return;
   }
   const [fr,zh]=row;
   const alternatives=shuffle([...new Set(pool.filter(x=>x[0]!==fr&&x[1]!==zh).map(x=>x[1]))]).slice(0,2);
   quiz.append(node('h3',fr));
   const choices=node('div','','tools');quiz.append(choices);
   for(const text of shuffle([zh,...alternatives])){
    choices.append(button(text,()=>{
     count++;if(text===zh)score++;
     choices.replaceChildren(node('p',text===zh?t('Correct','正确'):t('Translation · ','参考译文 · ')+zh));
     const next=button(t('Next','下一步'),show);quiz.append(next);next.focus();
    }));
   }
  }
  show();quiz.showModal();
 });
})();
