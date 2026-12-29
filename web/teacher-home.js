'use strict';
window.teacherHome=(()=>{
 const {t,node}=studio;
 const go=key=>()=>{location.hash=key};
 const active=new Set();
 let frame,open=false;
 function refresh(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   const host=$('teacherWelcome');
   if(!host||$('chat').hidden)return;
   const name=document.documentElement.dataset.name;
   host.replaceChildren(node('small',t('FRENCH TEACHER','法语老师')),node('h1',name?'Bonjour, '+name+' !':'Bonjour !'));
   const today=new Date().toDateString(),data=read('homeSeen');
   const seen=new Set(data?.day===today?data.ids:[]);
   const stats=practice.pool(),{due,snapshot}=stats,pos=textbook.current();
   const session=coach.sessions(snapshot).find(s=>s.phase!=='done');
   const plan=coach.study(6,stats),first=plan.tasks[0];
   let count=0,changed=false;
   function suggest(key,title,detail,fn){
    if(count>=2||seen.has(key)&&!active.has(key))return;
    count++;active.add(key);
    if(!seen.has(key)){seen.add(key);changed=true}
    const row=node('div','','suggestion'),action=button(title,()=>{hide();fn()});
    function hide(){active.delete(key);row.remove()}
    action.append(node('small',detail));
    const remove=button('×',hide);
    remove.setAttribute('aria-label',t('Dismiss','忽略')+' · '+title);
    row.append(action,remove);host.append(row);
   }
   if(session)suggest('resume/'+session.id+'/'+session.index,t('Resume practice','继续练习'),session.title,()=>coach.draw(session));
   if(window.courseUI){
    const missed=courseEngine.retest(snapshot,bank.snapshot());
    if(missed.length)suggest('retest/'+missed.length,t('Independent retest','隔天复测')+' · '+missed.length,
     t('Unresolved exam mistakes','尚未独立答对的测验题'),()=>courseUI.retest());
   }
   if(first)suggest('plan/'+plan.title+'/'+first.key+'/'+first.reason,t('Your study plan','今日学习计划')+' · '+plan.tasks.length,
    first.key+' · '+first.detail,()=>coach.preview());
   if(due.length)suggest('due/'+due.length+'/'+due.slice(0,5).join('|'),t('Quick review','快速复习'),
    t(due.length+' due · up to 5 cards',due.length+' 个待复习 · 每次最多 5 个'),()=>practice.start(due,'cards',5));
   if(pos&&!session&&!due.length&&window.courseLessons?.some(x=>positionKey(x)===positionKey(pos)))
    suggest('guided/'+positionKey(pos),t('Guided lesson · 25 min','带学一课 · 25 分钟'),textbook.label(pos)+' '+(window.lessonTitle||''),()=>courseUI.plan());
   if(pos)suggest('book/'+[pos.volume,pos.unit,pos.number].join('/'),t('Continue lesson','继续本课'),textbook.label(pos)+' '+(window.lessonTitle||''),go('textbook'));
   if(changed)try{save('homeSeen',{day:today,ids:[...seen].slice(-60)})}catch{/* Storage may be disabled. */}
  });
 }
 const narrow=matchMedia('(max-width:660px)');
 function sync(){
  $('drawer').setAttribute('aria-controls','rail');
  $('drawer').setAttribute('aria-expanded',String(getComputedStyle($('rail')).display!=='none'));
 }
 function collapse(){if(narrow.matches)$('rail').classList.remove('shown')}
 function navigation(list,sounds,home){
  const nav=node('div'),links=node('details');
  nav.className='teacherNav';nav.setAttribute('role','navigation');nav.setAttribute('aria-label',t('Study','学习'));
  links.open=open;links.append(node('summary',t('Study tools','学习工具')));
  links.ontoggle=()=>{if(links.isConnected)open=links.open};
  const add=(root,key,en,zh,fn=go(key))=>{
   const control=button(t(en,zh),()=>{collapse();fn()});control.dataset.nav=key;root.append(control);
  };
  add(nav,'chat','Teacher','老师',()=>{if($('teacherWelcome'))$('ask').focus();else home()});
  add(nav,'textbook','Textbook','教材');add(nav,'library','Vocabulary','词库');
  nav.append(links);
  add(links,'grammar','Grammar','语法',()=>coach.grammar());
  add(links,'sounds','Pronunciation','发音',sounds);
  add(links,'read','Reading','阅读');add(links,'listen','Listening','听力');
  add(links,'speak','Speaking','口语',()=>{
   if(!$('ask').value)$('ask').value=t('Role play in French: ','用法语角色扮演：');
   $('ask').focus();
  });
  add(links,'practice','Practice & homework','练习与作业',()=>{
   $('rail').classList.toggle('shown',narrow.matches);
   const archive=$('rail').querySelector('.archive');archive.open=true;archive.scrollIntoView({block:'start'});
  });
  add(links,'mistakes','Mistakes','错题',()=>coach.memory());
  add(links,'exam','A1 exam','A1 测验',()=>coach.launch(coach.tool('exam',null,locale),{origin:'Teacher',messageId:crypto.randomUUID()}));
  add(links,'today','Progress','进度');add(links,'settings','Settings','设置',()=>$('settingsButton').click());
  list.children[1].after(nav);
  if(nav.nextElementSibling)nav.after(node('small',t('Recent chats','最近对话'),'recentTitle'));
  sync();
 }
 new MutationObserver(sync).observe($('rail'),{attributes:true,attributeFilter:['class']});
 narrow.addEventListener('change',sync);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&narrow.matches&&$('rail').classList.contains('shown')){
   collapse();$('drawer').focus();
  }
 });
 for(const ev of ['parleo-bank','parleo-terms','parleo-history-loaded','practice-change','parleo-history-change','parleo-language','hashchange','pageshow'])window.addEventListener(ev,refresh);
 refresh();
 return {refresh,navigation,reset:()=>active.clear()};
})();
window.dispatchEvent(new Event('teacher-ready'));

// Only start recognizers that can guarantee device-only processing.
(async()=>{
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech?.available)return;
 try{
  if(await Speech.available({langs:['fr-FR'],processLocally:true})!=='available')return;
  const input=$('ask'),{t}=studio;
  let recording;
  const mic=button('',()=>{
   if(recording){stop();return}
   const rec=new Speech();
   if(!('processLocally' in rec))return;
   rec.lang='fr-FR';rec.processLocally=true;
   const before=input.value,thread=read('learning')?.active;
   rec.onresult=e=>{
    if(recording!==rec||input.value!==before||thread!==read('learning')?.active||$('chat').hidden)return;
    input.value=[before,e.results[0][0].transcript].filter(Boolean).join(' ').slice(0,input.maxLength);
    input.dispatchEvent(new Event('input'));input.focus();
   };
   rec.onend=()=>{if(recording===rec){recording=null;labels()}};
   rec.onerror=()=>{
    if(recording===rec)$('warning').textContent=t('Dictation unavailable. Type or use keyboard dictation.','语音输入不可用，请打字或使用键盘听写。');
    rec.onend();
   };
   recording=rec;labels();
   try{rec.start()}catch{rec.onerror()}
  });
  function stop(){const r=recording;recording=null;r?.abort();labels()}
  function labels(){
   mic.textContent=recording?'■':'';
   if(!recording)mic.innerHTML='<svg width="18" height="21" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2" width="8" height="13" rx="4"/><path d="M3 11a7 7 0 0014 0M10 18v5"/></svg>';
   mic.title=recording?t('Stop dictation','停止听写'):t('Dictate in French on device','本机法语听写');
   mic.setAttribute('aria-label',mic.title);mic.setAttribute('aria-pressed',!!recording);
  }
  mic.id='teacherMic';labels();input.after(mic);
  window.addEventListener('parleo-language',labels);
  for(const event of ['hashchange','pagehide','parleo-history-change','teacher-stop'])window.addEventListener(event,stop);
 }catch{/* The platform may restrict access to language packs. */}
})();

// Capture only an explicit selection or the current learning object.
(()=>{
 const {t}=studio;
 function capture(){
  const panel=document.querySelector('main > section.panel:not([hidden])');
  if(!panel||panel.id==='chat')return;
  const s=getSelection();
  const selected=s?.rangeCount&&panel.contains(s.anchorNode)&&panel.contains(s.focusNode)?s.toString().trim():'';
  const kind=panel.id;
  if(kind==='read'){
   if(selected)return {kind,text:selected,id:'selection',label:t('Reader · Selection','阅读 · 选文')};
   return window.readerSelection();
  }
  if(kind==='textbook'){
   const pos=textbook.current();
   if(!pos)return;
   const pdf=Number(document.querySelector('#references a[href*="student.pdf"]')?.hash.split('=')[1])||undefined;
   const label=textbook.label(pos)+(pdf?' · PDF '+pdf:'');
   return {kind,id:positionKey(pos),selection:[positionKey(pos)],lesson:pos.unit+':'+pos.number,pdf,label,text:selected||window.lessonTitle||''};
  }
  if(kind==='library'){
   const terms=bank.checked();
   return {kind,id:'selection',label:t('Vocabulary','词库'),text:selected||terms.join(', ')};
  }
  if(kind==='listen'&&lesson?.lines?.length){
   const index=line??0;
   return {kind,id:(lesson.data?.id||'current')+'/'+index,label:t('Listening · ','听力 · ')+(index+1),text:selected||lesson.lines[index]?.[0]||''};
  }
  if(selected)return {kind,id:'selection',label:t('Selection','选文'),text:selected};
 }
 window.askTeacher=()=>{
  const {text='',...resource}=capture()||{};
  studyChat.side(text,null,text||resource.pdf?resource:{kind:'general',id:'empty'});
 };
 const key=button('',()=>askTeacher());key.id='askTeacher';
 key.onpointerdown=e=>e.preventDefault();
 document.body.append(key);
 function update(){
  key.textContent=t('Ask teacher','问老师');
  key.hidden=!$('chat').hidden||!!window.assessment?.active();
 }
 for(const ev of ['hashchange','parleo-language','teacher-stop','exam-change'])window.addEventListener(ev,update);
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey&&e.shiftKey&&e.code==='KeyK'&&!key.hidden&&!document.querySelector('dialog[open]')){
   e.preventDefault();askTeacher();
  }
 });
 update();
})();
