'use strict';

function showPanel(){
  const links=[...$('sections').children];
  const active=links.find(a=>a.hash===location.hash)||links.find(a=>a.hash==='#chat')||links[0];
  for(const a of links){
    $(a.hash.slice(1)).hidden=a!==active;
    if(a===active)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',showPanel);
window.addEventListener('parleo-term',()=>{
  if(location.hash!=='#read')location.hash='read';
  showPanel();
});
showPanel();

const foldFrench=s=>s.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").replaceAll('œ','oe').trim();
const bank=(()=>{
  const states=['studied','master','revise'];
  const entries=new Map(read('wordBank')??[]);
  if(read('wordBank')===null){
    for(const w of words(read('vocabulary')||''))entries.set(w,'studied');
    for(const w of words(read('masteredForms')||''))entries.set(w,'master');
  }
  const selected=new Set();
  let matching=[];
  const visibleSelection=()=>matching.filter(term=>selected.has(term));
  let filter='bankAll',excerpt='';
  const note=$('bankNote');
  function options(select,value){
    select.replaceChildren(...states.map(key=>new Option(msg(key),key)));
    select.value=value;
  }
  function latestBank(){
    return new Map(read('wordBank')??entries);
  }
  window.addEventListener('storage',event=>{
    if(event.key!==storageKey('wordBank'))return;
    const latest=latestBank();
    entries.clear();
    for(const [word,state] of latest)entries.set(word,state);
    draw();offer(excerpt);
    window.dispatchEvent(new Event('parleo-bank'));
  });
  function persist(next){
    try{save('wordBank',[...next]);}
    catch{localText(note,'storageFail');return false;}
    const added=[...next.keys()].filter(term=>!entries.has(term));
    if(added.length&&window.learning){
      const created=Date.now();
      learning.tutorSave({type:'intake',id:crypto.randomUUID(),created,terms:added,origin:'Vocabulary'});
    }
    entries.clear();
    for(const [w,state] of next)entries.set(w,state);
    clearText(note);
    draw();offer(excerpt);
    window.dispatchEvent(new Event('parleo-bank'));
    return true;
  }
  function importTerms(terms){
    const next=latestBank(),before=next.size;
    for(const word of terms){
      const key=word.normalize().trim().toLowerCase().replaceAll('’',"'");
      if(key&&!next.has(key))next.set(key,'studied');
    }
    const count=next.size-before;
    if(count&&!persist(next))throw Error('storage');
    return count;
  }
  function add(terms,state='studied',target=note){
    const next=latestBank(),before=next.size;
    for(const w of words(terms.join(' ')))if(!next.has(w))next.set(w,state);
    const count=next.size-before;
    if(!persist(next)){localText(target,'storageFail');return false;}
    localText(target,'addedTerms',count);
    return true;
  }
  function selection(){
    const count=visibleSelection().length;
    localText($('sendWords'),'sendWords',count);
    $('bulkWords').hidden=!count;
    window.dispatchEvent(new Event('bank-selection'));
  }
  const order=document.createElement('select'),range=document.createElement('select');
  const more=button('',()=>{limit+=60;draw()});more.id='moreWords';
  let limit=60;
  $('wordOptions').append(range,order);$('bankRows').after(more);
  function labels(){
    const en=locale==='en',a=order.value,b=range.value;
    order.replaceChildren(new Option('A → Z','alpha'),new Option(en?'Newest':'最近添加','recent'),new Option(en?'Review first':'待复习优先','due'));
    range.replaceChildren(new Option(en?'All sources':'全部来源','all'),new Option(en?'Current lesson':'当前课','lesson'),new Option(en?'Current unit':'本单元','unit'),new Option(en?'Reading draft':'阅读草稿','reading'));
    order.value=a||'alpha';range.value=b||'all';
    order.setAttribute('aria-label',en?'Order':'排序');range.setAttribute('aria-label',en?'Source match':'来源匹配');
    more.textContent=en?'Show more':'显示更多';
  }
  labels();range.id='bankRange';order.id='bankOrder';
  range.onchange=order.onchange=()=>{limit=60;draw()};
  window.addEventListener('parleo-language',labels);
  function draw(){
    const query=foldFrench($('bankSearch').value);
    const related=new Set();
    if(query)for(const [verb,forms] of Object.entries(window.practice?.verbs||{})){
      const family=[verb,...forms].map(foldFrench);
      if(family.includes(query))family.forEach(x=>related.add(x));
    }
    const course=new Set(words([...(window.chapterTermsSet||[])].join(' ')));
    const list=[...entries];
    if(order.value==='recent')list.reverse();
    else if(order.value==='due'){
      const due=new Set(window.practice?.pool().due);
      list.sort(([a],[b])=>Number(due.has(b))-Number(due.has(a)));
    }else list.sort(([a],[b])=>a.localeCompare(b,'fr'));
    const pool=range.value==='lesson'?window.currentLessonTerms||[]:range.value==='unit'?window.unitTerms||[]:
      range.value==='reading'?words($('sourceText').value):null;
    const allowed=pool&&new Set([...pool,...words(pool.join(' '))].map(w=>w.toLowerCase()));
    const matches=w=>(!allowed||allowed.has(w))&&(!query||foldFrench(w).includes(query)||related.has(foldFrench(w)));
    const filtered=list.filter(([w])=>matches(w));
    const chapter=[...course].filter(matches);
    const filters=['bankAll',...states,...(course.size?['courseScope']:[])].map(key=>{
      const count=key==='courseScope'?chapter.length:key==='bankAll'?filtered.length:filtered.filter(([,s])=>s===key).length;
      const b=button(msg(key)+' '+count,()=>{filter=key;limit=60;draw();});
      b.dataset.filter=key;
      b.setAttribute('aria-pressed',String(filter===key));
      return b;
    });
    $('filters').replaceChildren(...filters);
    const rows=[];
    const source=filter==='courseScope'?chapter.sort((a,b)=>a.localeCompare(b,'fr')).map(w=>[w,entries.get(w)||'unrated']):filtered.filter(([,s])=>filter==='bankAll'||filter===s);
    if(query){
      const rank=w=>foldFrench(w)===query?0:foldFrench(w).includes(query)?1:2;
      source.sort(([a],[b])=>rank(a)-rank(b));
    }
    matching=source.map(([term])=>term);
    $('wordOptions').querySelector('summary').textContent=[range.selectedOptions[0].text,msg(filter),matching.length].join(' · ');
    more.hidden=true;
    for(const [term,state] of source){
      if(rows.length>=limit){more.hidden=false;break}
      const row=document.createElement('div');
      const checkbox=document.createElement('input');
      checkbox.type='checkbox';checkbox.checked=selected.has(term);
      checkbox.setAttribute('aria-label',msg('navListen')+' '+term);
      checkbox.onchange=()=>{
        if(checkbox.checked)selected.add(term);else selected.delete(term);
        selection();
      };
      const name=button(term,()=>window.dispatchEvent(new CustomEvent('parleo-term',{detail:term})));
      name.lang='fr';
      const select=document.createElement('select');
      options(select,state);
      if(state==='unrated'){
        const initial=new Option(msg('unrated'),'unrated',true,true);
        initial.disabled=true;select.add(initial);select.value='unrated';
      }
      select.dataset.state=state;select.setAttribute('aria-label',term);
      select.onchange=()=>{
        if(!persist(latestBank().set(term,select.value)))select.value=state;
      };
      const remove=button('×',()=>{
        const next=latestBank();next.delete(term);
        if(persist(next)){selected.delete(term);selection();}
      });
      remove.setAttribute('aria-label',msg('removeTerm')+' '+term);
      remove.disabled=state==='unrated';
      row.append(checkbox,name,select,remove);rows.push(row);
    }
    $('bankRows').replaceChildren(...rows);
    window.dispatchEvent(new Event('parleo-bank-render'));
    if(!rows.length)$('bankRows').textContent=msg('emptyBank');
    selection();
  }
  function offer(text){
    excerpt=text;
    const list=[...new Set(words(text))];
    const hint=document.createElement('small');localText(hint,'collectHint');
    $('collectWords').replaceChildren(hint,...list.map(w=>{
      const b=button((entries.has(w)?'✓ ':'＋ ')+w,()=>add([w]));
      b.disabled=entries.has(w);return b;
    }));
  }
  $('addWords').onsubmit=e=>{
    e.preventDefault();
    if(words($('words').value).length&&add([$('words').value],$('addState').value)){
      $('wordEntry').open=false;$('words').value='';$('bankSearch').value='';filter='bankAll';draw();
    }
  };
  window.addEventListener('hashchange',()=>{if(location.hash==='#library'&&range.value==='reading')draw()});
  $('bankSearch').oninput=()=>{limit=60;draw()};
  $('sendWords').onclick=()=>{
    const focus=$('storyFocus');
    const terms=[...new Set(visibleSelection())];
    if(terms.length>12||terms.join(', ').length>500){localText(note,'limitFocus');return;}
    focus.value=terms.join(', ');selected.clear();draw();clearText(note);
    location.hash='listen';
  };
  $('collectChapter').onclick=()=>add(window.chapterRange?.terms||[],'studied',$('chapterNotice'));
  $('hearChapter').onclick=()=>{
    if(window.chapterRange?.terms.length){window.dispatchEvent(new Event('lesson-listen'));location.hash='listen';}
  };
  window.addEventListener('parleo-terms',()=>{
    if(filter==='courseScope'&&!window.chapterTermsSet?.size)filter='bankAll';
    draw();
    clearText($('chapterNotice'));
    $('collectChapter').disabled=$('hearChapter').disabled=!window.chapterRange?.terms.length;
  });
  window.addEventListener('parleo-language',()=>{
    options($('addState'),$('addState').value);draw();offer(excerpt);
  });
  options($('addState'),'studied');draw();
  return {checked:visibleSelection,matching:()=>matching.slice(),filtered:()=>!!$('bankSearch').value.trim()||range.value!=='all'||filter!=='bankAll',draw,flag(){
    const all=latestBank();
    for(const term of visibleSelection())all.set(term,'revise');
    if(selected.size&&persist(all)){selected.clear();draw()}
  },importTerms,snapshot:()=>[...latestBank()],add,offer,all:()=>[...entries.keys()],mastered:()=>[...entries].filter(([,s])=>s==='master').map(([w])=>w)};
})();
