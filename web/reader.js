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
  function edit(){
    reset();
    const rows=$('readLines');
    rows.replaceChildren();
    if(!input.value.includes('\n'))return;
    for(const match of input.value.matchAll(/[^\n]+/g)){
      if(!/[a-zà-öø-ÿœ]/i.test(match[0]))continue;
      const b=button(match[0],()=>{
        input.focus();
        input.setSelectionRange(match.index,match.index+match[0].length);
        readSelected();
      });
      rows.append(b);
    }
  }
  async function scan(file){
    const signal=reset();
    localText(status,'readScan');
    try{
      if(file.size>12*1024*1024)throw Error();
      const response=await fetch('/slides/ocr',{method:'POST',headers:{'X-Parleo':'slides'},body:file,signal});
      if(!response.ok)throw Error();
      const {lines}=await response.json();
      if(signal.aborted)return;
      if(!lines.length)throw Error();
      const start=input.value.length;
      input.value+=(start?'\n':'')+lines.join('\n');
      edit();
      input.focus();
      input.setSelectionRange(start?start+1:0,input.value.length);
      localText(status,'readCheck');
    }catch{
      if(!signal.aborted)localText(status,'readFail');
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
      const response=action==='speech'?await voices.speech(JSON.parse(body),out,signal,playLocal):await fetch('/reader/'+action,{method:'POST',signal,body,
        headers:{'X-Parleo':'reader','Content-Type':'application/json'}});
      if(!response)return;
      if(response.headers.get('X-Parleo-Speech')==='limit'){localText(out,'cloudLimit');return;}
      if(!response.ok)throw Error();
      if(action==='speech'){
        const blob=await response.blob();
        if(signal.aborted)return;
        clearText(out);
        url=URL.createObjectURL(blob);
        player.src=url;
        player.hidden=false;
        if(autoplay)await player.play().catch(()=>{if(!signal.aborted)localText(out,'tapAudio');});
      }else{
        const {value}=await response.json();
        if(signal.aborted)return;
        clearText(out);
        out.textContent=action==='ipa'?'[ '+value+' ]':value;
        return out.textContent;
      }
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
  function readSelected(term){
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
      if(!window.learning?.archive({type:typeof term==='string'?'lookup':'read',
        word:text,title:text.slice(0,60),prompt:text,text:[text,...values].join('\n')}))localText(status,'storageFail');
    });
  }
  $('exampleRead').onclick=()=>{
    const sample='Vous êtes Madame Falco ?';
    input.value+=(input.value?'\n':'')+sample;
    edit();
    input.setSelectionRange(input.value.length-sample.length,input.value.length);
    readSelected();
  };
  player.onplay=()=>{stop();paint();clearText($('speech'));};
  window.addEventListener('parleo-play',()=>{autoplay=false;player.pause();});
  $('readNow').onclick=readSelected;
})();
