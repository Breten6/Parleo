'use strict';

function positionKey(position){
  return JSON.stringify([position.volume,position.unit,position.number]);
}

function lessonMaterial(courses,position,extract){
  const linked=courses.filter(c=>c.position && positionKey(c.position)===positionKey(position));
  const terms=[...new Set(linked.flatMap(c=>c.terms))];
  const {topics,examples}=extract(linked.flatMap(c=>c.pages));
  const questions=[];
  const used=new Set();
  for(const sentence of examples){
    if(!/^[\p{Script=Latin}\p{M}\d\s.,!?…:;«»’'–-]+$/u.test(sentence))continue;
    for(const token of sentence.matchAll(/[\p{Script=Latin}\p{M}]+(?:-[\p{Script=Latin}\p{M}]+)*/gu)){
      const answer=token[0].normalize().toLowerCase();
      if(!terms.includes(answer)||used.has(answer))continue;
      used.add(answer);
      questions.push({prompt:sentence.slice(0,token.index)+'____'+sentence.slice(token.index+token[0].length),answer});
    }
  }
  return {count:linked.length,terms,topics,examples,questions};
}

// Compare numeric positions only. Named chapters have no reliable order.
function chapterVocabulary(courses,position){
  const number=value=>{
    const match=value.trim().match(/^(?:第\s*|(?:unité|unite|leçon|lecon|unit|lesson)\s*)?(\d+)\s*(?:单元|课)?$/iu);
    return match?BigInt(match[1]):null;
  };
  const unit=number(position.unit), lessonNumber=number(position.number);
  const ordered=unit!==null&&lessonNumber!==null;
  const previous=new Set(), current=new Set();
  let skipped=false;
  for(const {position:p,terms} of courses){
    if(!p||p.volume!==position.volume)continue;
    let target;
    if(positionKey(p)===positionKey(position))target=current;
    else{
      const u=number(p.unit), n=number(p.number);
      if(!ordered||u===null||n===null||(unit===u&&lessonNumber===n)){
        skipped=true;continue;
      }
      if(u>unit||(u===unit&&n>lessonNumber))continue;
      target=previous;
    }
    for(const term of terms)target.add(term.normalize().toLowerCase().replaceAll('’',"'"));
  }
  const sorted=set=>[...set].sort((a,b)=>a.localeCompare(b,'fr'));
  return {current:sorted(current),fresh:sorted(current).filter(w=>!previous.has(w)),
    repeated:sorted(current).filter(w=>previous.has(w)),all:sorted(new Set([...previous,...current])),
    ordered,skipped};
}

const bookVolume='你好！法语 1';
function catalogScope(catalog,position){
  if(position.volume!==bookVolume)return [];
  return catalog.filter(c=>(c.position.unit==='0')===(position.unit==='0'));
}
if(typeof module!=='undefined')module.exports={lessonMaterial,positionKey,chapterVocabulary,catalogScope};
else {
  let position=read('position'), index=0, material, lastKey;
  let catalog=[],lastCourses=[];
  const unitPicker=$('bookUnit'),lessonPicker=$('bookLesson');
  function previewLesson(){
    $('bookPreview').textContent=[unitPicker,lessonPicker].map(p=>p.selectedOptions[0]?.text).filter(Boolean).join(' / ');
  }
  lessonPicker.onchange=previewLesson;
  function listLessons(){
    const options=catalog.filter(c=>c.position.unit===unitPicker.value).map(c=>{
      const n=c.position.unit==='0'?'0-'+c.position.number:c.position.number;
      return new Option('Leçon '+n+' · '+c.title,c.position.number);
    });
    lessonPicker.replaceChildren(...options);
    previewLesson();
  }
  unitPicker.onchange=listLessons;
  $('useLesson').onclick=()=>setPosition({volume:bookVolume,unit:unitPicker.value,number:lessonPicker.value});
  async function loadCatalog(){
    try{
      const response=await fetch('/textbook/one',{headers:{'X-Parleo':'textbook'}});
      if(!response.ok)return;
      const data=await response.json();
      window.courseTracks=data.tracks||[];
      window.courseLessons=data.lessons.map(x=>({...x,volume:bookVolume}));
      window.dispatchEvent(new Event('course-ready'));
      catalog=data.lessons.map(({unit,number,...rest})=>({...rest,position:{volume:bookVolume,unit,number}}));
      unitPicker.replaceChildren(...data.units.map((title,i)=>new Option('Unité '+i+' · '+title,i)));
      unitPicker.value='1';
      listLessons();
      $('catalog').hidden=false;
      const start=data.start;
      if(start && (!profile||(profile==='personal'&&!position)) && read('courseRevision')!==start.revision &&
         catalog.some(c=>c.position.unit===start.unit && c.position.number===start.number)){
        setPosition({volume:bookVolume,unit:start.unit,number:start.number});
        save('courseRevision',start.revision);
      }
      refresh(lastCourses);
    }catch{ $('catalog').hidden=true; }
  }
  const fields=['volume','unit','lessonNumber'];
  const label=p=>msg('position',p.volume,p.unit,p.number);
  function resetExercise(){
    index=0;$('guess').value='';clearText($('result'));
    $('notes').open=false;
  }
  function setPosition(next){
    save('position',next);position=next;
    [next.volume,next.unit,next.number].forEach((v,i)=>$(fields[i]).value=v);
    window.dispatchEvent(new Event('parleo-position'));
  }
  $('position').onsubmit=e=>{
    e.preventDefault();
    const [volume,unit,number]=fields.map(key=>$(key).value.trim().normalize());
    if(volume && unit && number)setPosition({volume,unit,number});
  };
  if(position)[position.volume,position.unit,position.number].forEach((v,i)=>$(fields[i]).value=v);
  $('history').onchange=e=>{
    const [volume,unit,number]=JSON.parse(e.target.value);
    setPosition({volume,unit,number});
  };
  function prompt(){
    const list=material.questions;
    $('cloze').hidden=!list.length;
    if(!list.length)return;
    $('counter').textContent=(index+1)+' / '+list.length;
    $('prompt').textContent=list[index].prompt;
    $('nextTerm').disabled=list.length===1;
  }
  $('fill').onsubmit=e=>{
    e.preventDefault();
    const match=$('guess').value.trim().normalize().toLowerCase()===material.questions[index].answer;
    localText($('result'),match?'exact':'retryTerm');
  };
  $('showTerm').onclick=()=>{
    clearText($('result'));$('result').textContent=material.questions[index].answer;
  };
  $('nextTerm').onclick=()=>{
    index=(index+1)%material.questions.length;
    $('guess').value='';clearText($('result'));prompt();
  };
  function showVocabulary(courses){
    const entries=catalogScope(catalog,position);
    const active=entries.find(c=>positionKey(c.position)===positionKey(position));
    clearText($('bookSource'));
    if(active){
      unitPicker.value=position.unit;
      listLessons();
      lessonPicker.value=position.number;
      previewLesson();
      localText($('bookSource'),'sourcePage',active.title,active.student?active.student-2:active.page,active.student??active.page+8);
    }
    window.showReferences?.(active);
    const next=active && entries[entries.indexOf(active)+1];
    $('advance').hidden=!next;
    $('advance').onclick=()=>{if(next)setPosition(next.position);};
    window.lessonTitle=active?.title||'';
    const phonetics=position.unit==='0';
    const linked=active?courses.filter(c=>c.position&&(c.position.unit==='0')===phonetics):courses;
    const list=chapterVocabulary(active?[...entries,...linked]:linked,position);
    if(active&&!material.count)$('bookStats').textContent='';
    $('chapter').hidden=false;
    $('chapterCount').textContent=list.ordered
      ?msg('chapterCount',list.current.length,list.fresh.length,list.repeated.length,list.all.length)
      :msg('chapterOnly',list.current.length);
    $('chapterHint').textContent=msg(active?(phonetics?'phoneticWords':'printedWords'):'chapterHint')+(!list.ordered||list.skipped?' '+msg('orderHint'):'');
    const spellings=new Map();
    if(active){
      for(const entry of entries)for(const term of entry.terms){
        spellings.set(term.normalize().toLowerCase().replaceAll('’',"'"),term);
      }
    }
    const scope=$('chapterScope');
    list.unit=[...new Set([...entries,...linked].filter(x=>x.position?.unit===position.unit&&x.position.volume===position.volume).flatMap(x=>x.terms).map(w=>w.toLowerCase().replaceAll('’',"'")))];
    for(const option of scope.options)option.disabled=!list.ordered&&!['current','custom'].includes(option.value);
    if(!list.ordered)scope.value='current';
    function draw(){
      const en=locale==='en';
      scope.querySelector('[value=unit]').text=en?'Whole unit':'本单元';
      scope.querySelector('[value=custom]').text=en?'Custom':'自选词';
      const field=$('customRange');
      field.hidden=scope.value!=='custom';
      const terms=field.hidden?list[scope.value]:[...new Set(words(field.value))];
      window.chapterRange={key:scope.value,terms};
      $('collectChapter').disabled=$('hearChapter').disabled=!terms.length;
      $('chapterTerms').replaceChildren(...terms.map(key=>spellings.get(key)||key).map(term=>button(term,()=>{
        window.dispatchEvent(new CustomEvent('parleo-term',{detail:term}));
      })));
      if(!terms.length)$('chapterTerms').textContent=msg('emptyScope');
    }
    scope.onchange=$('customRange').oninput=draw;
    draw();
    window.chapterTermsSet=new Set(list.all);
    window.unitTerms=list.unit;
    window.currentLessonTerms=list.current;
    window.dispatchEvent(new Event('parleo-terms'));
    if(lesson)vocabulary();
  }
  function refresh(courses){
    lastCourses=courses;
    $('current').textContent=position?msg('current',label(position)):msg('noPosition');
    $('linkRow').hidden=!position;
    if(!position)return;
    $('linkLabel').textContent=msg('linked',label(position));
    const options=new Map([position,...courses.map(c=>c.position).filter(Boolean)].map(p=>[positionKey(p),p]));
    $('history').replaceChildren(...[...options].map(([k,p])=>new Option(label(p),k)));
    $('history').hidden=options.size<2;
    material=lessonMaterial(courses,position,extractSlides);
    const key=JSON.stringify([position,material.questions]);
    if(key!==lastKey){resetExercise();lastKey=key;}
    $('bookStats').textContent=material.count?msg('stats',material.count,material.terms.length,material.questions.length):msg('noNotes');
    if(material.count&&!material.questions.length)$('bookStats').textContent+=' · '+msg('noExamples');
    showVocabulary(courses);
    $('notes').hidden=!material.count;
    $('bookNotes').textContent=[material.terms.join(' · '),...material.topics,...material.examples].join('\n');
    prompt();
  }
  loadCatalog();
  window.textbook={refresh,label,setPosition,current:()=>position};
}
