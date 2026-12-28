'use strict';
Object.assign(messages,{
  voicePicker:['合成语音','Synthetic voice'],
  franceVoice:['法国法语','French (France)'], canadaVoice:['加拿大法语','French (Canada)'],
  localOnce:['用 Thomas 朗读这段','Play this with Thomas'],
  switchLocal:['切换到 Thomas（免费）','Switch to Thomas (free)'],
  cloudLimit:['已达本地用量限制，未发送。可选择 Thomas。','Local limit reached. Nothing sent. Select Thomas to continue.'],
  cloudBudget:['Google HD · 已用 {0} · 剩余 {1} 字符 · 缓存 {2} 条','Google HD · {0} used · {1} characters left · {2} cached'],
  cloudInfo:['Parléo 近 32 天共用上限 {0} 字符。Google HD 官方免费档为 100 万字符。这里只统计本应用，含失败预留，不代表 Google 账单余额。','Parléo caps shared use at {0} characters over 32 days. Google HD lists 1 million free characters. Local counts include failed reservations and exclude other apps. Check Google for actual billing.'],
  cloudUnavailable:['Google HD · 用量暂不可用','Google HD · Usage unavailable'],
  cloudOff:['Google Cloud 尚未配置。可听官方样本或选择 Thomas。','Google Cloud is not configured. Try official samples or select Thomas.'],
  cloudWarn:['优先播放已缓存的录音。','Saved recordings play first.'],
  cloudAsk:['今天允许 Google HD 合成你选择朗读的内容吗？未缓存的文字会发送给 Google，超出免费额度可能收费。此账号今天不再提示（按 Mac 日期）。本次人声为 {0}。','Allow Google HD for your selected speech today? Uncached text goes to Google and may incur charges beyond the free tier. This applies across your account until midnight on the Mac. Voice: {0}.'],
  cloudFail:['Google 朗读失败，请检查令牌、服务和配额。','Google speech failed. Check token, service and quota.'],
  cloudCancel:['已取消 Google 朗读。','Google speech cancelled.'],
  samples:['Google 官方试听 ↗','Google voice samples ↗'],
  googleCredit:['Google 合成语音 · 法国法语参考音标 · 中文机译','Google speech · France French IPA · Machine translation']
});
const voices=(()=>{
  const names=['Aoede','Charon','Kore','Puck'];
  let current=read('voice')||'fr-FR-Chirp3-HD-Aoede',ready=false,usage,version=0;
  const meter=document.createElement('details'),summary=document.createElement('summary'),info=document.createElement('div');
  meter.id='voiceUsage';
  meter.style.cssText='font-size:13px;color:#245444;margin:6px 0;overflow-wrap:anywhere';
  meter.append(summary,info);
  document.querySelector('header').after(meter);
  function paint(){
    const fmt=n=>n.toLocaleString(locale);
    summary.textContent=usage?msg('cloudBudget',fmt(usage.used),fmt(usage.remaining),fmt(usage.cached)):msg('cloudUnavailable');
    info.textContent=usage?msg('cloudInfo',fmt(usage.limit)):'';
  }
  window.addEventListener('parleo-language',paint);
  paint();
  const panels=['readVoice','storyVoice'].map(id=>{
    const box=$(id);
    box.innerHTML='<div class="tools"><select aria-label="合成语音 / Synthetic voice"><option value="Thomas">Thomas · Mac</option><option value="fr-FR" data-msg="franceVoice"></option><option value="fr-CA" data-msg="canadaVoice"></option></select><select aria-label="Google Chirp 3 HD"></select></div><small hidden><span></span> <a href="https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types" target="_blank" rel="noreferrer" data-msg="samples"></a></small>';
    const [region,name]=box.querySelectorAll('select');
    const local=button('',()=>{
      region.value='Thomas';
      region.dispatchEvent(new Event('change'));
    });
    local.dataset.msg='switchLocal';
    box.querySelector('small').append(local);
    for(const n of names)name.add(new Option('Google HD · '+n,n));
    region.onchange=name.onchange=()=>{
      current=region.value==='Thomas'?'Thomas':region.value+'-Chirp3-HD-'+name.value;
      sync();
      window.dispatchEvent(new Event('parleo-voice'));
      save('voice',current);
    };
    return {box,region,name};
  });
  function sync(){
    for(const {box,region,name} of panels){
      region.value=current.slice(0,5)==='fr-CA'?'fr-CA':current==='Thomas'?'Thomas':'fr-FR';
      name.hidden=box.querySelector('small').hidden=current==='Thomas';
      if(!name.hidden)name.value=current.split('-').pop();
      box.querySelector('small button').hidden=ready;
      localText(box.querySelector('span'),ready?'cloudWarn':'cloudOff');

    }
  }
  applyLanguage();sync();
  async function update(changed=true){
    const ticket=++version;
    if(changed)window.dispatchEvent(new Event('parleo-recording'));
    try{
      const res=await fetch('/reader/voices',{cache:'no-store'});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(ticket===version){
        usage=Number.isFinite(data.used)?data:null;
        ready=data.google===true;
        sync();paint();
      }
      return data;
    }catch{if(ticket===version){usage=null;paint()}return null}
  }
  update(false);
  window.addEventListener('focus',()=>update(false));
  setInterval(()=>{if(!document.hidden)update(false)},30000);
  const headers={'X-Parleo':'reader','X-Profile':profile||'personal','Content-Type':'application/json'};
  async function speech(item,out,signal,playLocal){
    const voice=item.voice||current;
    const send=extra=>debugTrace.request('/reader/speech',{method:'POST',headers,signal,
      body:JSON.stringify({...item,voice,...extra})});
    if(voice==='Thomas')return send({});
    const initial=await send({});
    if(initial.headers.get('X-Parleo-Speech')!=='confirm'){
      if(initial.headers.get('X-Parleo-Speech')!=='saved')update();
      return initial;
    }
    const data=await update(false);
    signal.throwIfAborted();
    if(!data?.google){
      localText(out,'cloudOff');
      if(playLocal)out.append(button(msg('localOnce'),playLocal));
      return null;
    }
    if(data.remaining<item.text.trim().replace(/\s+/g,' ').length){
      localText(out,'cloudLimit');return null;
    }
    if(!data.approved&&!confirm(msg('cloudAsk',voice)+'\n\n'+item.text)){
      localText(out,'cloudCancel');return null;
    }
    const result=await send(data.approved?{}:{cloud_consent:true,daily:true});
    update();
    return result;
  }
  function select(value){
    current=value;sync();save('voice',current);
    window.dispatchEvent(new Event('parleo-voice'));
  }
  window.addEventListener('parleo-voice',()=>{
    document.querySelectorAll('.glossary select').forEach(el=>el.value=current);
  });
  return {speech,update,select,names,get current(){return current},get cloud(){return current!=='Thomas';}};
})();

(()=>{
 const t=(zh,en)=>locale==='en'?en:zh;
 const box=document.createElement('details'),title=document.createElement('summary');
 const list=document.createElement('div'),player=document.createElement('audio');
 box.className='archive';player.controls=true;player.hidden=true;player.style.maxWidth='100%';
 const label=()=>title.textContent=t('Google 语音历史 · 原音重播','Google recordings · Replay');
 label();window.addEventListener('parleo-language',label);
 box.append(title,player,list);$('read').prepend(box);
 let version=0;
 async function load(before=0){
  const ticket=++version;
  try{
   const res=await fetch('/reader/recordings?before='+before);
   if(!res.ok)throw Error();
   const {items,more}=await res.json();
   if(ticket!==version)return;
   if(!before)list.replaceChildren();
   list.querySelector('[data-more]')?.remove();
   if(!before&&!items.length)list.textContent=t('新生成的 Google 语音会保存在这里。','New Google recordings will appear here.');
   for(const item of items){
    const row=document.createElement('p'),meta=document.createElement('small');
    const path='/reader/recordings/'+item.id;
    meta.textContent=item.voice+' · '+new Date(item.created*1000).toLocaleString();
    row.append(item.text,document.createElement('br'),meta,document.createElement('br'),
     button(t('重播','Replay'),()=>{
      player.src=path;player.hidden=false;
      player.play().catch(()=>{meta.textContent=t('播放失败，请刷新后重试。','Playback failed. Refresh to retry.')});
     }),button(t('删除','Delete'),async()=>{
      if(!confirm(t('从所有设备删除这条录音？','Delete this recording on all devices?')))return;
      const r=await fetch(path,{method:'DELETE',headers:{'X-Parleo':'reader'}}).catch(()=>null);
      if(!r?.ok){alert(t('删除失败','Delete failed'));return}
      if(player.getAttribute('src')===path){player.removeAttribute('src');player.load();player.hidden=true}
      voices.update();
     }));
    list.append(row);
   }
   if(more){const b=button(t('更多','More'),()=>load(items.at(-1).id));b.dataset.more='';list.append(b)}
  }catch{if(ticket===version)list.textContent=t('加载失败，请重新展开。','Reopen to retry.')}
 }
 box.ontoggle=()=>{if(box.open)load()};
 for(const e of ['focus','parleo-recording'])window.addEventListener(e,()=>{if(box.open)load()});
})();
