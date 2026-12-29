'use strict';
const voicePractice=(()=>{
 const corrections={
  l:['舌尖轻碰上齿后方，气流从舌头两侧通过。词尾也要轻轻收住。','Touch just behind the upper teeth with your tongue tip. Let air flow along the sides.'],
  n:['舌尖抵住上齿后方，让声音从鼻腔出来。','Touch behind your upper teeth and let the sound pass through your nose.'],
  m:['双唇闭合，让鼻腔持续共鸣。','Close the lips gently and hum through the nose.'],
  ɲ:['舌面贴近硬腭，气流走鼻腔。先练 montagne。','Press the middle of your tongue against the hard palate. Practise montagne.'],
  ŋ:['舌后部抬起，气流走鼻腔，不另加 /ɡ/。','Raise the back of the tongue and let air through the nose without adding /ɡ/.'],
  p:['闭合双唇，轻轻放开气流，避免强送气。','Close both lips and release with little puff of air.'],
  b:['闭合双唇再放开，同时振动声带。','Close and release both lips while voicing the sound.'],
  t:['舌尖轻贴上齿背后，松开时少送气。','Place your tongue just behind the upper teeth and release with little air.'],
  d:['舌尖轻触上齿背，松开时发声。','Touch the back of the upper teeth with your tongue tip and release with voice.'],
  ɡ:['舌后部短暂封住气流，带声放开。','Block briefly with the back of the tongue and release with voice.'],
  ə:['嘴唇微圆，舌头放松，只短暂发声。','Relax your tongue, round the lips slightly and keep the sound brief.'],
  o:['嘴唇收圆，舌后部抬高，下巴少打开一点。','Round the lips and lift the back of the tongue, with a smaller jaw opening.'],
  ɔ:['双唇微圆，下巴比读 /o/ 时再低一点。','Round the lips and open your jaw a bit more than for /o/.'],
  ɥ:['从 /y/ 的圆唇口型直接滑向下一个元音。','Glide from rounded /y/ directly into the next vowel.'],
  ɔ̃:['嘴唇收圆，保持鼻腔共鸣，末尾不要补 n。','Round the lips and keep the vowel nasal without adding a final n.'],
  ɛ̃:['嘴角略展开，空气也从鼻腔通过，末尾不要补 n。','Spread the lips slightly. Keep the vowel nasal without adding n.'],
  ɑ̃:['放低下巴，气流也通过鼻腔，末尾不要补 n。','Lower the jaw and keep the vowel nasal without adding n.'],
  y:['舌头保持 /i/ 的位置，双唇收圆。对比 tu 和 tout。','Keep the tongue forward as in /i/ and round your lips. Compare tu and tout.'],
  u:['双唇收圆，舌身向后抬高。对比 tout 和 tu。','Round the lips with the tongue high and back. Compare tout and tu.'],
  i:['舌面向前抬高，嘴角微微展开。','Raise the front of the tongue and spread the lips slightly.'],
  z:['轻轻发 /s/，再让声带振动，保持气流。','Start with /s/ and add voice without stopping the airflow.'],
  s:['舌尖靠近下齿，气流从舌面中央通过，不振动声带。','Keep the tongue tip low. Send air over the center of the tongue without voicing.'],
  ʃ:['双唇微圆，舌面稍后移，气流连续。','Round the lips slightly, draw the tongue back and keep air moving.'],
  ʒ:['从 /ʃ/ 的口型开始，加上声带振动。','Shape /ʃ/ and add voice.'],
  ʁ:['放松舌尖，舌根向后靠近软腭，轻轻摩擦。','Relax the tip of the tongue. Make light friction near the back of the mouth.'],
  ɛ:['保持嘴角展开，下巴比读 /e/ 时放低一点。','Spread the lips and lower the jaw a little more than for /e/.'],
  e:['嘴角略向两边展开，比 /ɛ/ 少张一点嘴。','Spread the lips and close the jaw a little more than for /ɛ/.'],
  ø:['保持 /e/ 的舌位，嘴唇变圆。','Hold the tongue as for /e/ and round your lips.'],
  œ:['保持 /ɛ/ 的舌位，嘴唇变圆。','Hold the tongue as for /ɛ/ and round your lips.'],
  a:['自然张口，放低舌面，嘴唇不要收圆。','Open your mouth and lower the tongue without rounding the lips.'],
  k:['用舌后部短暂封住气流，再轻轻放开。','Briefly stop the airflow with the back of the tongue, then release.'],
  v:['上齿轻触下唇，送气时让声带振动。','Touch the lower lip with the upper teeth and add voice.'],
  f:['上齿轻触下唇，轻轻吹气。','Touch the lower lip with the upper teeth and let air pass without voicing.'],
  w:['从 /u/ 的口型迅速滑向后面的元音。','Glide quickly from /u/ to the following vowel.'],
  j:['从 /i/ 迅速滑向下一个元音，不另加音节。','Glide from /i/ into the next vowel without adding a syllable.']
 };
 function node(tag,txt='',cls=''){return Object.assign(document.createElement(tag),{textContent:txt,className:cls})}
 function btn(label,fn,cls=''){const b=node('button',label,cls);b.type='button';b.onclick=fn;return b}
 let dispose;
 const close=()=>dispose?.();
 function open({lines,index,lookup,play,stop,t}){
  close();stop();
  const dialog=node('dialog','','voiceLab'),top=node('div','','voiceNav'),phrase=node('div','','voicePhrase');
  const ipa=node('div','','voiceIPA'),note=node('div','','voiceNote'),actions=node('div','','voiceActions');
  const status=node('div','','voiceStatus'),feedback=node('div','','voiceFeedback');
  const position=node('b'),sessions=new Map();
  let worker,ready=false,recording,alive=true,context,source,timer,seq=0;
  const count=lines.length;
  function shutdown(){
   if(!alive)return;
   alive=false;dispose=null;seq++;finishCapture();stop();source?.stop();context?.close().catch(()=>{});
   worker?.terminate();clearTimeout(timer);sessions.clear();dialog.close();dialog.remove();
   window.removeEventListener('hashchange',close);
   window.removeEventListener('pagehide',close);
   document.removeEventListener('visibilitychange',hide);
  }
  function hide(){if(document.hidden)shutdown()}
  dispose=shutdown;
  window.addEventListener('hashchange',close);
  window.addEventListener('pagehide',close);
  document.addEventListener('visibilitychange',hide);
  dialog.addEventListener('cancel',shutdown);
  const prev=btn(t('上一句','Previous'),()=>select(index-1));
  const next=btn(t('下一句','Next'),()=>select(index+1));
  const exit=btn('×',shutdown,'voiceExit');
  exit.setAttribute('aria-label',t('结束练习','End practice'));
  top.append(node('strong',t('逐句跟读','Shadowing')),position,exit);
  phrase.lang='fr';ipa.lang='fr';
  const demo=btn(t('▶ 示范','▶ Listen'),()=>listen(false));
  const slow=btn(t('慢速','Slow'),()=>listen(true));
  slow.hidden=document.getElementById('readerMode').value==='forvo';
  async function hear(at){
   stop();source?.stop();
   const sample=sessions.get(index)?.buffer;
   if(!sample)return;
   if(!context||context.state==='closed')context=new AudioContext();
   await context.resume();if(!alive||sample!==sessions.get(index)?.buffer||recording)return;
   source=context.createBufferSource();source.buffer=sample;source.connect(context.destination);
   if(at==null)source.start();
   else{source.playbackRate.value=.8;source.start(0,Math.max(0,at-.38),.84)}
  }
  const replay=btn(t('听自己','My take'),()=>hear());
  const mic=btn('',()=>recording?finish():ready?record():prepare(),'voiceMic');
  const nav=node('div','','voiceNav');nav.append(prev,next);nav.hidden=count<2;
  const ask=btn(t('问老师','Ask teacher'),()=>{
   if(recording)return;
   window.studyChat.side(lines[index],null,{kind:'speaking',id:String(index),label:t('跟读 · ','Shadowing · ')+(index+1)});
  },'askAboutSpeech');
  ask.hidden=!window.studyChat;
  actions.append(demo,slow,replay,ask);
  status.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
  dialog.setAttribute('aria-label',t('跟读练习','Pronunciation practice'));
  note.textContent=t('录音只在本机分析，关闭后清除。首次加载约 134 MB，建议用 Wi-Fi。','Audio stays on this device and clears on close. First load about 134 MB. Wi-Fi recommended.');
  dialog.append(top,phrase,ipa,actions,mic,status,feedback,nav,note);
  const notices=node('small');
  for(const [url,label] of [['/study/speech-licenses.txt',t('开源许可','Licenses')],['/speech-engine/ThirdPartyNotices.txt',t('第三方声明','Third-party notices')]]){
   const link=node('a',label);link.href=url;link.target='_blank';link.rel='noopener';
   notices.append(link,' ');
  }
  dialog.append(notices);
  document.body.append(dialog);dialog.showModal();select(index);
  function listen(slow){source?.stop();stop();play(index,slow)}
  function controls(busy=false){
   const take=sessions.get(index);
   ask.disabled=busy||!!recording;
   replay.disabled=busy||!take?.buffer;demo.disabled=slow.disabled=busy;
   prev.disabled=busy||index===0;next.disabled=busy||index===count-1;
   mic.disabled=busy&&!recording;
   mic.classList.toggle('isRecording',!!recording);
   mic.textContent=recording?t('■ 结束并评分','■ Stop and score'):!ready?t('加载本机评分','Load on-device scoring'):
    take?.buffer?t('● 再读一次','● Try again'):t('● 开始录音','● Record');
  }
  async function select(i){
   if(i<0||i>=count)return;
   stop();source?.stop();index=i;
   const token=++seq;
   position.textContent=(i+1)+' / '+count;
   phrase.textContent=lines[i];status.textContent='';ipa.textContent='…';feedback.replaceChildren();
   controls(true);
   let value;
   try{value=await lookup(i)}catch{}
   if(!alive||token!==seq)return;
   const phones=value&&phoneScore.target(value);
   if(!phones?.length||phones.length>110){
    ipa.textContent='';status.textContent=t('音标不完整或句子太长，请选短句。','Incomplete IPA or sentence too long. Choose a shorter line.');
    controls();mic.disabled=true;return;
   }
   const take=sessions.get(i)||{attempts:0};
   take.ipa=value;sessions.set(i,take);ipa.textContent='/'+value+'/';
   controls();render(take);dialog.scrollTop=0;
  }
  function failed(){
   worker?.terminate();worker=null;ready=false;clearTimeout(timer);
   if(!alive)return;
   const take=sessions.get(index);if(take)take.pcm=null;
   controls();status.textContent=t('评分组件未能运行。请检查连接、可用内存后重试。','Scorer unavailable. Check your connection and memory, then retry.');
  }
  function prepare(){
   if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode){
    status.textContent=t('需使用 HTTPS 或本机地址，并允许使用麦克风。','Use HTTPS or localhost with microphone access.');return;
   }
   controls(true);status.textContent=t('正在加载…','Loading…');
   try{
    worker=new Worker('/study/phone-worker.js?v=1',{type:'module'});
    worker.onerror=failed;
    timer=setTimeout(failed,240000);
    worker.onmessage=({data})=>{
     if(!alive)return;
     if(data.failed)return failed();
     if(data.percent!=null){status.textContent=data.percent<100?t('加载评分组件 ','Loading scorer ')+data.percent+'%':t('正在初始化…','Preparing…');return}
     clearTimeout(timer);
     if(data.ready){
      ready=true;note.textContent=t('录音只在浏览器内分析。每句最长 15 秒，退出即清除。','On-device only. Up to 15 seconds per take. Cleared on close.');
      status.textContent=t('准备好了，点录音后读上面的句子。','Ready. Tap Record and read the sentence.');controls();return;
     }
     if(data.id!==seq)return;
     try{
      const take=sessions.get(index),phones=phoneScore.decode(data.values,data.labels);
      take.result=phoneScore.align(take.ipa,phones,lines[index],take.pcm);take.pcm=null;
      controls();render(take);
     }catch{failed()}
    };
    worker.postMessage({load:true});
   }catch{failed()}
  }
  function finishCapture(){
   const r=recording;
   if(!r)return;
   recording=null;clearInterval(r.clock);
   r.stream.getTracks().forEach(track=>track.stop());r.input.disconnect();
   r.node.port.onmessage=null;r.node.disconnect();
   return r;
  }
  async function record(){
   stop();source?.stop();controls(true);feedback.replaceChildren();
   status.textContent=t('等待麦克风授权…','Waiting for microphone…');
   let stream;
   try{
    if(!context||context.state==='closed'||!context.hasCapture){
     if(context&&context.state!=='closed')await context.close();
     context=new AudioContext();
     await context.audioWorklet.addModule('/study/capture.js');context.hasCapture=true;
    }
    await context.resume();
    if(!alive)return;
    stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
    if(!alive){stream.getTracks().forEach(tr=>tr.stop());return}
    const input=context.createMediaStreamSource(stream),worklet=new AudioWorkletNode(context,'practice-capture');
    const r=recording={stream,input,node:worklet,chunks:[],start:performance.now()};
    worklet.port.onmessage=e=>{if(recording===r&&r.chunks.length<16000)r.chunks.push(e.data)};
    input.connect(worklet);worklet.connect(context.destination);
    const tick=()=>{
     const sec=Math.floor((performance.now()-r.start)/1000);
     status.textContent=t('录音中 ','Recording ')+sec+' / 15 s';
     if(sec>=15)finish();
    };
    r.clock=setInterval(tick,250);tick();controls(true);
   }catch(e){
    stream?.getTracks().forEach(tr=>tr.stop());finishCapture();context?.close().catch(()=>{});context=null;
    if(!alive)return;
    controls();status.textContent=e.name==='NotAllowedError'?t('未获麦克风权限，请在网站设置中允许后重试。','Allow microphone access in site settings and try again.'):t('未能启动麦克风，请检查设备后重试。','Could not start the microphone. Check your device and retry.');
   }
  }
  async function finish(){
   const r=finishCapture();if(!r)return;
   controls(true);status.textContent=t('正在比对音素…','Comparing sounds…');
   const take=sessions.get(index),n=r.chunks.reduce((s,x)=>s+x.length,0);
   try{
    if(n<context.sampleRate*.35)throw Error();
    const buffer=context.createBuffer(1,n,context.sampleRate);
    let offset=0;
    for(const chunk of r.chunks){buffer.copyToChannel(chunk,0,offset);offset+=chunk.length}
    const offline=new OfflineAudioContext(1,Math.ceil(n*16000/context.sampleRate),16000);
    const src=offline.createBufferSource();src.buffer=buffer;src.connect(offline.destination);src.start();
    const pcm=(await offline.startRendering()).getChannelData(0).slice();
    if(!alive)return;
    take.buffer=buffer;take.attempts++;
    if(take.result?.score!=null)take.previous=take.result.score;
    take.result=null;
    if(!phoneScore.signal(pcm))throw Error();
    take.pcm=pcm.slice();timer=setTimeout(failed,45000);worker.postMessage({pcm,id:++seq},[pcm.buffer]);
   }catch{
    controls();status.textContent=t('音频太短、太轻或失真。请靠近麦克风再读一次。','Too short, quiet or distorted. Move closer and try again.');
   }
  }
  function render(take){
   feedback.replaceChildren();if(!take.attempts)return;
   const result=take.result;
   if(!result){status.textContent=t('没能可靠对齐，暂不评分。请安静地重读整句。','No reliable match. Read the whole line again in a quiet place.');return}
   status.textContent=t('第 '+take.attempts+' 次 · 音素匹配 ','Take '+take.attempts+' · Sound match ')+
    (result.score==null?t('待复听','Review needed'):result.score+'%')+
    (take.previous==null?'':t(' · 上次 ',' · Last ')+take.previous+'%');
   const strip=node('div','','soundStrip');feedback.append(strip);
   const errors=[];
   for(const s of result.steps){
    if(s.kind==='variant')continue;
    const bad=['extra','swap','miss'].includes(s.kind);
    strip.append(node('span',s.want||'+'+s.got,bad?'needsWork':s.kind));
    if(bad||s.kind==='uncertain')errors.push(s);
   }
   feedback.append(node('small',result.ok+' / '+result.total+t(' 个可判断位置匹配',' positions matched')+
    (result.unsure?t(' · '+result.unsure+' 处不确定，未计分',' · '+result.unsure+' uncertain, excluded'):'')+
    t('。结果仅供练习。','. Practice estimate.')));
   if(!errors.length)feedback.append(node('div',t('没有发现明显偏差。听听自己的节奏，再跟读一遍。','No clear mismatch. Replay your rhythm and try once more.')));
   for(const s of errors.slice(0,3)){
    const title=s.kind==='uncertain'?t('请复听 ','Check ')+ '/'+(s.want||s.got)+'/ · '+t('未能听清','Unclear'):
     s.kind==='miss'?t('可能漏读 ','Possibly missing ')+'/'+s.want+'/':
     s.kind==='extra'?t('可能多读 ','Possible extra ')+'/'+s.got+'/':
     '/'+s.want+'/ · '+t('听起来像 ','Heard as ')+'/'+s.got+'/';
    const line=node('div','','soundIssue');line.append(node('strong',title));
    const cue=s.want==='z'&&/chez elle/i.test(lines[index])&&result.steps[result.steps.indexOf(s)+1]?.want==='ɛ'?t('chez 末尾的 z 要接到后面的元音。先练 /ʃe.zɛl/。','Connect the z in chez to the next vowel. Practise the link slowly.'):
     corrections[s.want]?t(...corrections[s.want]):s.want.includes('̃')?t('让气流也通过鼻腔，不在末尾补一个 n。','Let air pass through your nose without adding a final n.'):
     s.kind==='extra'?t('听一遍慢速示范，把前后音连起来，不要加音。','Play the slow example. Join the surrounding sounds without adding one.'):
     t('先慢速听这个音和它的前后音，再放回整句。','Listen for this sound and its neighbors at slow speed, then repeat the line.');
    line.append(node('div',cue));
    const at=s.at??result.steps[result.steps.indexOf(s)+1]?.at;
    if(at!=null)line.append(btn(t('听这一处','Replay this part'),()=>hear(at)));
    feedback.append(line);
   }
  }
 }
 return {open,close};
})();
