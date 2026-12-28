'use strict';
(()=>{
  const input=$('sourceText'), player=$('readAudio'), status=$('readStatus');
  let task, url, autoplay=false;
  function reset(){
    task?.abort();
    task=new AbortController();
    autoplay=false;
    player.pause();
    player.removeAttribute('src');
    player.load();
    if(url) URL.revokeObjectURL(url);
    url=null;
    player.hidden=$('readOutput').hidden=true;
    clearText(status);
    return task.signal;
  }
  function edit(){reset()}
  const cache=new Map();
  const timed=signal=>AbortSignal.any?AbortSignal.any([signal,AbortSignal.timeout(60000)]):signal;
  async function analyze(action,text,signal,target='zh-CN'){
    const key=action+'|'+(action==='translation'?target:'')+'|'+text;
    if(cache.has(key)){debugTrace.cached(action);return cache.get(key)}
    const response=await debugTrace.request('/reader/'+action,{method:'POST',signal:timed(signal),
      body:JSON.stringify(action==='translation'?{text,target}:{text}),headers:{'X-Parleo':'reader','Content-Type':'application/json'}});
    if(!response.ok)throw Error();
    const {value}=await response.json();
    signal.throwIfAborted();
    if(cache.size>=200)cache.delete(cache.keys().next().value);
    cache.set(key,value);
    return value;
  }
  window.readerAPI={play:readSelected,analyze,cancel:reset};
  async function scan(file){
    const signal=reset();
    localText(status,'readScan');
    try{
      if(file.size>12*1024*1024)throw Error();
      const response=await debugTrace.request('/slides/ocr',{method:'POST',headers:{'X-Parleo':'slides'},body:file,signal:timed(signal)});
      if(!response.ok)throw Error();
      const {lines}=await response.json();
      if(signal.aborted)return;
      if(!lines.length)throw Error();
      const before=input.value,start=before.length;
      input.value+=(start?'\n':'')+lines.join('\n');
      edit();
      window.dispatchEvent(new CustomEvent("reader-edit",{detail:{scan:true,before}}));
      input.focus();
      input.setSelectionRange(start?start+1:0,input.value.length);
      localText(status,'readCheck');
    }catch{
      if(!signal.aborted){localText(status,'readFail');status.append(button(locale==='en'?'Retry':'重试',()=>scan(file)))}
    }
  }
  $('pickRead').onclick=()=>$('readImage').click();
  $('readImage').onchange=e=>{
    const file=e.target.files[0];
    if(file)scan(file);
    e.target.value='';
  };
  input.addEventListener('paste',e=>{
    const file=e.clipboardData.files[0];
    if(file){e.preventDefault();scan(file);}
  });
  input.oninput=edit;
  $("clearReader").onclick=()=>{input.value="";edit();input.focus();};
  $("readRate").onchange=()=>{
    if(!$("readOutput").hidden){
      const text=$("excerpt").textContent;
      readSelected(text);
    }
  };
  async function run(action,body,signal,playLocal){
    const out=$(action);
    localText(out,'readBusy');
    try{
      if(action!=='speech'){
        const value=await analyze(action,JSON.parse(body).text,signal);
        if(signal.aborted)return;
        clearText(out);
        out.textContent=action==='ipa'?'[ '+value+' ]':value;
        return out.textContent;
      }
      const response=await voices.speech(JSON.parse(body),out,signal,playLocal);
      if(!response||signal.aborted)return;
      if(response.headers.get('X-Parleo-Speech')==='limit'){localText(out,'cloudLimit');return;}
      if(!response.ok)throw Error();
      const blob=await response.blob();
      if(signal.aborted)return;
      clearText(out);
      url=URL.createObjectURL(blob);
      player.src=url;
      player.hidden=false;
      if(autoplay)await player.play().catch(()=>{if(!signal.aborted)localText(out,'tapAudio')});
    }catch{
      if(!signal.aborted)localText(out,action==='speech'&&voices.cloud?'cloudFail':action+'Fail');
    }
  }
  const mode=$('readerMode');
  function refreshMode(){
    reset();
    const human=mode.value==='forvo';
    $('readVoice').hidden=human;
    $('readRate').hidden=human||voices.cloud;
    $('forvoPanel').hidden=!human;
    localText($('readNow'),human?'forvoAction':'readNow');
    localText($('readOutput').lastElementChild,human?'forvoCredit':voices.cloud?'googleCredit':'readCredit');
  }
  mode.value=read('readerSource')==='forvo'?'forvo':'thomas';
  mode.onchange=()=>{refreshMode();save('readerSource',mode.value)};
  window.addEventListener('parleo-voice',refreshMode);
  refreshMode();

  function showForvo(text){
    const links=$('forvoLinks');
    links.replaceChildren();
    const words=text.match(/[a-zà-öø-ÿœŸ0-9]+(?:['’-][a-zà-öø-ÿœŸ0-9]+)*/gi)||[];
    const phrase=words.join(' ');
    const choices=new Set([phrase]);
    // Keep the liaison together even when the learner selects the full example.
    const liaison=phrase.match(/(?:^| )(vous êtes)(?: |$)/i);
    if(liaison)choices.add(liaison[1]);
    words.forEach(word=>choices.add(word));
    for(const choice of choices){
      const key=choice.toLowerCase().replaceAll('’',"'");
      const url=key.includes(' ')&&key!=='vous êtes'
        ? 'https://forvo.com/search/'+encodeURIComponent(key)+'/fr/'
        : 'https://forvo.com/word/'+encodeURIComponent(key.replaceAll(' ','_'))+'/#fr';
      links.append(button(choice+' ↗',()=>{
        stop();paint();
        window.open(url,'_blank','noopener,noreferrer');
      }));
    }
  }
  window.addEventListener('parleo-term',event=>{
    readSelected(event.detail);
    $('reader').scrollIntoView({block:'start'});
  });
  function readSelected(term,passage=false){
    const text=typeof term==='string'?term:(input.value.slice(input.selectionStart,input.selectionEnd)||input.value).normalize().trim();
    const signal=reset();
    if(text.length>500||!/[A-Za-zÀ-ÖØ-öø-ÿŒœ]/.test(text)||/[^A-Za-zÀ-ÖØ-öø-ÿŒœŸ0-9\s'’‘".,;:?!…«»()/–—%€&-]/.test(text)){
      localText(status,'readLimit');return;
    }
    $('excerpt').textContent=text;
    bank.offer(text);
    $('readOutput').hidden=false;
    autoplay=mode.value==='thomas';
    if(!autoplay)showForvo(text);
    const body=JSON.stringify({text,rate:Number($('readRate').value)});
    if(autoplay){
      run('speech',body,signal,()=>{
        localText($('readOutput').lastElementChild,'readCredit');
        run('speech',JSON.stringify({...JSON.parse(body),voice:'Thomas'}),signal);
      });

    }
    Promise.all(['ipa','translation'].map(action=>run(action,body,signal))).then(values=>{
      if(signal.aborted||!values.every(Boolean))return;
      if(!window.learning?.archive({type:!passage&&typeof term==='string'?'lookup':'read',
        word:text,title:text.slice(0,60),prompt:text,text:[text,...values].join('\n')}))localText(status,'storageFail');
    });
  }
  $('exampleRead').onclick=()=>{
    const sample='Vous êtes Madame Falco ?';
    input.value+=(input.value?'\n':'')+sample;
    edit();
    input.setSelectionRange(input.value.length-sample.length,input.value.length);
    window.dispatchEvent(new Event('reader-edit'));
  };
  player.onplay=()=>{storePlayback();stop();paint();clearText($('speech'));};
  window.addEventListener('parleo-play',()=>{autoplay=false;player.pause();});
  $('readNow').onclick=readSelected;
})();
