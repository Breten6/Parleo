'use strict';
// The server separately authorizes every log read. The gesture is only a UI shortcut.
const debugTrace=(()=>{
 const owner=profile==='personal',events=[];
 const routes=new Set(['/reader/ipa','/reader/translation','/reader/speech','/slides/ocr','/chat/images','/tutor/catalog','/tutor/reply','/listening','/learner','/learner/history']);
 const add=event=>{
  if(!owner)return;
  events.push({at:Date.now(),...event});
  if(events.length>100)events.shift();
 };
 async function request(path,options){
  if(!owner||!routes.has(path))return fetch(path,options);
  const start=performance.now(),event={route:path};
  try{
   const res=await fetch(path,options);
   event.status=res.status;
   const id=res.headers.get('X-Parleo-Trace');
   if(/^[a-f0-9]{12}$/.test(id))event.id=id;
   const speech=res.headers.get('X-Parleo-Speech');
   if(['saved','limit','confirm'].includes(speech))event.speech=speech;
   return res;
  }catch(e){
   event.status=e.name==='AbortError'?'cancelled':e.name==='TimeoutError'?'timeout':'network';
   throw e;
  }finally{
   event.ms=Math.round(performance.now()-start);
   add(event);
  }
 }
 const allowed=(x,set)=>set.split(' ').includes(x)?x:'unknown';
 function describe(m){
  return {
   intent:allowed(m.type,'read lookup save homework chat article dialogue glossary course bankImport turn'),
   source:allowed(m.readSource||(m.imported?'ocr':m.quote?'quote':m.quoteRef?'quoteRef':'prompt'),
    'ocr prompt quote quoteRef explicit previous reading missing list invalid index'),
   language:allowed(m.replyLanguage,'en fr zh-CN'),hasParent:!!m.parent,bookOnly:!!m.only,
   scope:(m.scopes||[]).slice(0,50).map(s=>[s?.unit,s?.number].every(x=>/^\d{1,2}$/.test(x))?'U'+s.unit+'L'+s.number:'?'),
   chars:m.prompt?.length||0,readingChars:m.word?.length||0
  };
 }
 const trace={
  request,
  route(m,side=false){if(owner)add({route:side?'side':'chat',...describe(m)})},
  cached(action){if(['ipa','translation'].includes(action))add({route:'/reader/'+action,status:'browser-cache'})},
  playback(state){if(['playing','blocked','failed','replay'].includes(state))add({route:'audio',status:state})}
 };
 if(!owner)return trace;
 const t=(en,zh)=>locale==='en'?en:zh;
 const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 let openPanel,clicks=[];
 function open(){
  if(openPanel?.open)return;
  const panel=openPanel=node('dialog');panel.id='developerTools';
  panel.setAttribute('aria-labelledby','devTitle');
  const title=node('h2',t('Developer mode','开发者模式'));title.id='devTitle';
  const close=button(t('Close','关闭'),()=>panel.close());
  const note=node('small',t('Last 30 min · Owner only. Review before copying. Nothing is sent automatically.',
   '近 30 分钟 · 仅站主可见。复制前请检查内容，不会自动发送。'));
  const state=node('div');state.setAttribute('role','status');
  const output=node('textarea');output.readOnly=true;
  output.setAttribute('aria-label',t('Report preview','报告预览'));
  const select=node('select'),include=node('input'),label=node('label'),issue=node('textarea');
  select.setAttribute('aria-label',t('Chat turn','选择对话轮次'));
  issue.rows=2;issue.maxLength=1500;
  issue.placeholder=t('Optional · What went wrong?','可选 · 描述哪里出了问题');issue.setAttribute('aria-label',issue.placeholder);
  include.type='checkbox';label.append(include,t(' Include selected question and answer',' 附上选中问题和回答原文'));
  const controls=node('div');controls.className='bar';
  const heading=node('div');heading.className='bar';heading.append(title,close);
  const copy=button(t('Copy report','复制报告'),async()=>{
   try{await navigator.clipboard.writeText(output.value);state.textContent=t('Copied','已复制')}
   catch{output.focus();output.select();state.textContent=t('Select Copy on your device','请手动复制选中内容')}
  });copy.className='primary';
  const refresh=button(t('Refresh','刷新'),load);
  let probe;
  const test=button(t('Check IPA','音标自检'),async()=>{
   test.disabled=true;
   try{
    const res=await request('/reader/ipa',{method:'POST',headers:{'Content-Type':'application/json','X-Parleo':'reader'},
     body:JSON.stringify({text:'Bonjour'}),signal:AbortSignal.timeout(9000)});
    const value=res.ok?(await res.json()).value:'';
    probe=value==='bɔ̃ʒuʁ'?'ok':'unavailable';
   }catch{probe='network'}
   finally{test.disabled=false;preview()}
  });
  controls.append(copy,refresh,test);
  panel.append(heading,note,select,label,issue,output,controls,state);
  document.body.append(panel);
  panel.addEventListener('close',()=>{panel.remove();openPanel=null},{once:true});
  panel.showModal();
  let server=[],rows=[],verified=false,loading=false;
  const scrub=s=>String(s||'').slice(0,4000)
   .replace(/(?:https?:\/\/|www\.)\S+/gi,'[URL]')
   .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,'[email]')
   .replace(/(?:password|api[_ -]?key|secret|token|bearer|cookie|密码|邀请码|密钥)\s*[:=：]?\s*\S+/gi,'[private]')
   .replace(/[A-Za-z0-9_-]{24,}/g,'[private]');
  function preview(){
   const current=rows[select.selectedIndex],voice=voices.current;
   const time=Date.now()-1800000;
   const entries=[...server.map(e=>({...e,layer:'server'})),...events.filter(e=>e.at>=time).map(e=>({...e,layer:'browser'}))];
   const report={app:'Parléo',language:locale==='en'?'en':'zh-CN',online:navigator.onLine,
    voice:$('readerMode').value==='forvo'?'Forvo':/^Thomas$|^fr-(FR|CA)-Chirp3-HD-(Aoede|Kore|Charon|Puck)$/.test(voice)?voice:'unknown',
    server:verified?'connected':'unavailable',ipaCheck:probe,turn:current&&describe(current.m)};
   if(current?.candidate)report.readingCandidate={source:current.candidate.source,chars:current.candidate.text?.length||0};
   if(issue.value.trim())report.issue=scrub(issue.value.trim());
   if(verified&&current&&include.checked){
    report.question=scrub(current.m.prompt);
    report.answer=scrub(current.r?.text);
   }
   const lines=entries.sort((a,b)=>b.at-a.at).map(({at,layer,route,status,ms,id,...extra})=>
    [new Date(at).toISOString(),layer,route,status,ms==null?'':ms+'ms',id,Object.keys(extra).length?JSON.stringify(extra):''].filter(Boolean).join(' '));
   output.value=JSON.stringify(report,null,2)+'\n\n'+lines.join('\n');
   copy.textContent=include.checked?t('Copy with text','含原文复制'):t('Copy report','复制报告');
   state.textContent=loading?t('Checking…','检查中…'):verified?t('Server connected','服务器已连接'):t('Browser events only','仅含本页事件');
   if(probe)state.textContent+=' · '+(probe==='ok'?t('IPA passed','音标正常'):t('IPA check failed','音标检查失败'));
  }
  async function load(){
   if(loading)return;
   loading=refresh.disabled=true;verified=false;
   rows=[];server=[];include.checked=false;include.disabled=true;select.replaceChildren();
   preview();
   try{
    const res=await fetch('/account/diagnostics',{headers:{'X-Parleo':'account'},cache:'no-store',signal:AbortSignal.timeout(6000)});
    if([401,403].includes(res.status)){panel.close();return}
    if(!res.ok)throw Error();
    server=await res.json();verified=true;
    const d=read('learning');
    const thread=d?.threads.find(x=>x.id===d.active);
    rows=(thread?.messages||[]).slice(-30).reverse().map(m=>{
     const history={messages:thread.messages.slice(m.contextStart||0)};
     const candidate=!m.only&&['chat','read','homework'].includes(m.type)&&
      phraseRequest(m.prompt,history,d.results,m.parent,m.quote||'',m.imported);
     return {m,r:d.results[m.resultId]||m.answer,candidate};
    });
    rows.forEach(({m},i)=>select.add(new Option('#'+(thread.messages.length-i)+' · '+describe(m).intent+' · '+m.prompt.length+t(' chars',' 字'),String(i))));
   }catch{verified=false}
   finally{
    select.hidden=label.hidden=!rows.length;
    include.disabled=!verified||!rows.length;
    loading=refresh.disabled=false;preview();
   }
  }
  select.onchange=()=>{include.checked=false;preview()};
  issue.oninput=include.onchange=preview;
  load();
 }
 document.addEventListener('click',e=>{
  if(!e.target.closest('#preferences h2'))return;
  clicks=clicks.filter(x=>Date.now()-x<3500);clicks.push(Date.now());
  if(clicks.length>=5){clicks=[];open()}
 });
 document.addEventListener('keydown',e=>{
  if(e.altKey&&e.shiftKey&&e.code==='KeyD'&&!e.repeat){e.preventDefault();open()}
 });
 return trace;
})();
