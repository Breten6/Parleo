'use strict';
(()=>{
  const message=$('storyMessage'),report=$('storyReport');
  const forms=value=>[...new Set(words(value))];
  let last=read('lastStory'), loaded, pending=false;
  let saved=read('longDraft'),pause=false;
  $('storySize').value=read('storySize')||'long';
  function lengthHint(){
    $('draftTime').hidden=$('storySize').value!=='extended';
  }
  $('storySize').onchange=lengthHint;
  lengthHint();
  $('discardDraft').onclick=()=>{
    if(!confirm(msg('confirmDiscard')))return;
    save('longDraft',null);saved=null;draftButtons();$('hearDraft').hidden=true;
    if(loaded?.data.status==='continue')release();
    $('draftView').hidden=true;clearText(message);
  };
  function draftButtons(){
    $('discardDraft').hidden=$('resumeDraft').hidden=!saved||pending;
    if(saved)localText($('resumeDraft'),'resumeDraft',saved.result.metrics.total);
  }
  draftButtons();
  $('pauseDraft').onclick=()=>{pause=true;$('pauseDraft').hidden=true;};
  $('resumeDraft').onclick=()=>generate(saved.data,saved.result);
  function preview(result){
    $('hearDraft').hidden=result.status!=='continue';
    $('hearDraft').onclick=()=>prepare({...result,topic:saved?.data.topic||$('storyTopic').value});
    $('draftView').hidden=false;
    $('draftView').lastElementChild.textContent=result.lines.map(row=>row[0]).join(' ');
  }

  $('storyTopic').value=read('lastTopic')||'';
  $('storyFocus').value=read('lastFocus')||'';
  function labels(){
    localText($('masterCount'),'mastered',bank.mastered().length);
    $('restoreRow').hidden=!last;
  }
  let lastPosition,pick;
  const scopeInfo=document.createElement('small');scopeInfo.id='listeningScope';
  $('chapterLabel').parentElement.after(scopeInfo);
  const functions=words("le la les l un une des de d du au aux à et ou mais je j tu il elle on nous vous ils elles ce c ça ne n pas en pour avec dans qui que qu est sont a ai");
  window.addEventListener('lesson-listen',()=>{
    pick=structuredClone(window.chapterRange);
    $('useChapter').checked=true;chapter();
  });
  $('useChapter').onchange=chapter;
  window.addEventListener('parleo-language',chapter);
  function chapter(){
    const pos=JSON.stringify(textbook.current());
    if(lastPosition&&pos!==lastPosition)pick=null;
    const terms=pick?.terms||[...(window.chapterTermsSet||[])];
    $('useChapter').disabled=!terms.length;
    const position=JSON.stringify(textbook.current());
    if(position!==lastPosition||!terms.length)$('useChapter').checked=!!terms.length;
    lastPosition=terms.length?position:null;
    if(terms.length)localText($('chapterLabel'),'chapterOpt',terms.length,textbook.label(textbook.current())+' '+window.lessonTitle);
    else localText($('chapterLabel'),'chapterOff');
    const name=$('chapterScope').querySelector('[value="'+(pick?.key||'all')+'"]')?.textContent;
    scopeInfo.textContent=$('useChapter').checked?name+' · '+terms.length+(locale==='en'?' allowed entries + basic function words. Required targets below.':' 个可用词条，另含基础功能词。必用词见下方。'):'';
    scopeInfo.title=terms.join(', ');
  }
  function measureScope(result,data){
    if(!data.chapter)return;
    const allowed=new Set(words(data.chapter)),basic=new Set(functions),target=new Set(words(data.practice));
    const tokens=words(result.lines.map(row=>row[0]).join(' ')),seen=new Set(tokens);
    const matches=tokens.filter(w=>allowed.has(w)).length;
    const extra=tokens.filter(w=>!allowed.has(w)&&!basic.has(w)&&!target.has(w));
    result.chapterWords=data.chapter;result.rangeMetrics={name:data.rangeName,entries:data.chapter.split(', ').length,matches,total:tokens.length,outside:[...new Set(extra)],targets:[...target].filter(w=>seen.has(w)).length,required:target.size};
    showRange(result.rangeMetrics);
  }
  function showRange(m){
    report.append(Object.assign(document.createElement('p'),{textContent:m.name+' · '+(locale==='en'?'In range ':'范围内 ')+m.matches+'/'+m.total+(locale==='en'?' · Targets ':' · 必用词 ')+m.targets+'/'+m.required+(locale==='en'?' · Outside scope ':' · 范围外 ')+(m.outside.join(', ')||'0')}));

  }
  labels();chapter();
  window.addEventListener('parleo-terms',chapter);
  window.addEventListener('parleo-bank',labels);
  function showReport(data){
    report.replaceChildren();
    const m=data.metrics;
    if(!m.total)return;
    const summary=document.createElement('p');
    localText(summary,'storyStats',m.hits,m.total,(100*m.coverage).toFixed(1),m.unknown_forms.length,data.attempts);
    report.append(summary);if(data.rangeMetrics)showRange(data.rangeMetrics);
    if(m.missing_targets.length){
      const missing=document.createElement('p');
      localText(missing,'storyMissing',m.missing_targets.join(', '));
      report.append(missing);
    }
    if(m.unknown_forms.length){
      const label=document.createElement('small');
      localText(label,'storyOutside');
      report.append(label,document.createElement('br'));
      for(const term of m.unknown_forms.slice(0,40)){
        report.append(button(term,()=>window.dispatchEvent(new CustomEvent('parleo-term',{detail:term}))));
      }
    }
  }
  function busy(value){
    pending=value;draftButtons();
    $('useDraft').disabled=value;
    $('storyFields').disabled=$('restoreStory').disabled=$('forgetStory').disabled=value;
  }
  function release(){
    if(!loaded)return;
    if(lesson===loaded)activate(null);
    loaded.controller.abort();
    loaded.urls.forEach(url=>URL.revokeObjectURL(url));
    loaded=null;
  }
  window.openListening=prepare;
  window.restoreListening=record=>{
    last=record;labels();
    if(!saved)prepare(last,false);
  };
  window.releaseResult=key=>{
    if(loaded?.data.id===key)release();
    if(last?.id===key){last=null;labels();report.replaceChildren();clearText(message)}
  };
  function prepare(data,scroll=true,original=data){
    storePlayback();
    release();
    const controller=new AbortController(),urls=[],requests=new Map();

    async function sound(index){
      if(urls[index])return urls[index];
      if(requests.has(index))return requests.get(index);
      const task=(async()=>{
        const res=await voices.speech({text:data.lines[index][0],rate:120},$('error'),controller.signal);
        if(!res)return null;
        if(res.headers.get('X-Parleo-Speech')==='limit'){localText($('error'),'cloudLimit');return null;}
        if(!res.ok)throw Error();
        const blob=await res.blob();
        if(controller.signal.aborted)return null;
        return urls[index]=URL.createObjectURL(blob);
      })();
      requests.set(index,task);
      try{return await task;}finally{requests.delete(index);}
    }
    loaded={data,original,controller,voice:voices.cloud?voices.current:undefined,urls,sound,
      lines:data.lines,title:data.topic,metrics:data.metrics};
    hidden=false;translated=false;
    activate(loaded);
    $('trimStory').hidden=['role','dialogue'].includes(data.type);
    $('localVoice').hidden=!voices.cloud;
    localText($('trimStory'),original===data?'trimStory':'originalStory');
    clearText($('trimInfo'));
    if(original!==data)localText($('trimInfo'),'trimmed',original.lines.length-data.lines.length);
    if(scroll&&!$('listen').hidden)$('player').scrollIntoView({block:'start'});
  }
  $('localVoice').onclick=()=>{
    const picker=$('storyVoice').querySelector('select');
    picker.value='Thomas';
    picker.dispatchEvent(new Event('change'));
  };
  $('trimStory').onclick=async()=>{
    const current=loaded;
    if(!current)return;
    if(current.original!==current.data){prepare(current.original,false);return;}
    $('trimStory').disabled=true;
    try{
      const res=await fetch('/listening/trim',{method:'POST',headers:{'X-Parleo':'listening',
        'Content-Type':'application/json'},body:JSON.stringify({
          lines:current.lines.map(([fr,zh])=>({fr,zh})),known:current.metrics.known_forms||[]})});
      if(!res.ok)throw Error();
      const trimmed=await res.json();
      if(current===loaded)prepare({...current.data,...trimmed},false,current.data);
    }catch{if(current===loaded)localText($('trimInfo'),'trimFailed');}
    finally{$('trimStory').disabled=false;}
  };
  window.addEventListener('parleo-voice',()=>{if(loaded)prepare(loaded.data,false,loaded.original);});
  if(saved){preview(saved.result);prepare({...saved.result,topic:saved.data.topic},false);}
  else if(last)prepare(last,false);
  $('storyForm').onsubmit=async e=>{
    e.preventDefault();
    if(pending)return;
    const strict=$('storyLimits').value==='strict';
    const data={requestId:crypto.randomUUID(),scope:$('useChapter').checked?textbook.current():null,topic:$('storyTopic').value.trim(),known:bank.mastered().join(' '),
      practice:$('storyFocus').value,short:$('storySize').value==='short',
      extended:$('storySize').value==='extended',
      chapter:$('useChapter').checked?(pick?.terms||[...window.chapterTermsSet]).join(', '):'',rangeName:scopeInfo.textContent.split(' · ')[0],
      coverage:strict?95:0,new_limit:strict?3:100};
    if(!data.topic||!forms(data.known+data.practice+data.chapter).length){
      localText(message,'storyEmpty');return;
    }
    if(strict&&!forms(data.known).length){localText(message,'storyLimitError');return;}
    try{
      save('storySize',$('storySize').value);save('lastTopic',data.topic);save('lastFocus',data.practice);
    }catch{localText(message,'storyStorage');return;}
    if(data.extended&&saved&&!confirm(msg('replaceDraft')))return;
    await generate(data);
  };
  async function publish(result,data){
    const record=window.learning.archive({...result,id:data.requestId,type:'article',title:data.topic,topic:data.topic,
      prompt:data.topic,scope:data.scope||null,strict:data.coverage>0,
      size:data.short?'short':data.extended?'extended':'long'},true);
    if(!record){localText(message,'storyStorage');return}
    last=record;
    labels();prepare(last);localText(message,'storyReady');
    return true;
  }
  async function generate(data,previous=null){
    if(pending)return;
    data.requestId??=crypto.randomUUID();
    pause=false;
    busy(true);report.replaceChildren();localText(message,'storyWait');
    $('pauseDraft').hidden=!data.extended;
    $('useDraft').hidden=true;$('hearDraft').hidden=true;
    $('draftView').hidden=true;
    if(previous)preview(previous);
    let result=previous;
    try{
      do{
        if(data.extended)localText(message,'writingLong',result?.metrics.total||0);
        const lines=result?.lines.map(([fr,zh])=>({fr,zh}))||[];
        const res=await debugTrace.request('/listening',{method:'POST',headers:{'X-Parleo':'listening',
          'Content-Type':'application/json'},body:JSON.stringify({...data,previous:lines})});
        const next=await res.json();
        if(!res.ok){
          const reason=({size:'storySizeError',empty:'storyEmpty',limits:'storyLimitError'})[next.detail];
          localText(message,reason||(res.status===429?'storyBusy':result?'draftFail':'storyFailed'));
          return;
        }
        next.attempts+=result?.attempts||0;
        result=next;
        if(result.status==='continue'){
          preview(result);
          saved={data,result};
          if(!loaded||mode==='idle'&&loaded.data.status==='continue')prepare({...result,topic:data.topic},false);
          try{save('longDraft',saved);}catch{localText(message,'storyStorage');return;}
          if(pause){localText(message,'pausedDraft');return;}
        }
      }while(result.status==='continue');
      $('pauseDraft').hidden=true;
      showReport(result);if(!result.rangeMetrics)measureScope(result,data);
      if(result.status!=='ready'){
        const m=result.metrics,reasons=[];
        const [lo,hi]=data.extended?[1000,1200]:data.short?[20,45]:[60,100];
        if(m.total<lo||m.total>hi)reasons.push(msg('lengthFail',m.total,lo,hi));
        if(m.coverage*100<data.coverage)reasons.push(msg('coverageFail',(m.coverage*100).toFixed(1)));
        if(data.coverage&&m.unknown_forms.length>data.new_limit)reasons.push(msg('newFail',m.unknown_forms.length));
        if(m.missing_targets.length)reasons.push(msg('targetFail',m.missing_targets.join(', ')));
        localText(message,'storyRetry',reasons.join(' · '));
        preview(result);
        $('useDraft').hidden=false;
        $('useDraft').onclick=async()=>{
          busy(true);
          try{await prepare({...result,topic:msg('draftView')+' · '+data.topic});}
          finally{busy(false);}
        };
        return;
      }
      preview(result);
      if(await publish(result,data)&&data.extended){
        saved=null;save('longDraft',null);
      }
    }catch{localText(message,result?.status==='continue'?'draftFail':'storyFailed');}
    finally{busy(false);$('pauseDraft').hidden=true;}
  }
  $('restoreStory').onclick=async()=>{
    if(!last||pending)return;
    busy(true);
    try{
      showReport(last);
      if(lesson===loaded&&loaded?.lines===last.lines){
        $('player').scrollIntoView();
      }else await prepare(last);
    }finally{busy(false);}
  };
  $('forgetStory').onclick=()=>{
    if(!window.learning.confirmRemoval(last))return;
    if(last?.id&&!window.learning.removeResult(last))return;
    if(!saved)$('draftView').hidden=true;last=null;save('lastStory',null);labels();report.replaceChildren();clearText(message);
  };
})();
