'use strict';
Object.assign(messages,{
  voicePicker:['合成语音','Synthetic voice'],
  franceVoice:['法国法语','French (France)'], canadaVoice:['加拿大法语','French (Canada)'],
  localOnce:['用 Thomas 朗读这段','Play this with Thomas'],
  switchLocal:['切换到 Thomas（免费）','Switch to Thomas (free)'],
  cloudLimit:['已达本地用量限制，未发送。可选择 Thomas。','Local limit reached. Nothing sent. Select Thomas to continue.'],
  cloudBudget:['近 32 天本地额度剩余 {0} 字符 · 不含其他应用','Local 32-day allowance: {0} characters left · excludes other apps'],
  cloudOff:['Google Cloud 尚未配置。可听官方样本或选择 Thomas。','Google Cloud is not configured. Try official samples or select Thomas.'],
  cloudWarn:['朗读文本将发送给 Google，可能计费。','Spoken text goes to Google. Charges may apply.'],
  cloudAsk:['使用 {0}？将以下 {1} 个字符发给 Google 合成语音，可能产生费用。','Use {0}? Send these {1} characters to Google for speech. Charges may apply.'],
  cloudFail:['Google 朗读失败，请检查令牌、服务和配额。','Google speech failed. Check token, service and quota.'],
  cloudCancel:['已取消 Google 朗读。','Google speech cancelled.'],
  samples:['Google 官方试听 ↗','Google voice samples ↗'],
  googleCredit:['Google 合成语音 · 法国法语参考音标 · 中文机译','Google speech · France French IPA · Machine translation']
});
const voices=(()=>{
  const names=['Aoede','Charon','Kore','Puck'];
  let current=read('voice')||'Thomas',ready=false,remaining;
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
      if(ready&&Number.isFinite(remaining))box.querySelector('span').append(' · '+msg('cloudBudget',remaining));
    }
  }
  applyLanguage();sync();
  function update(){window.dispatchEvent(new Event('parleo-recording'));return fetch('/reader/voices',{cache:'no-store'}).then(r=>r.json()).then(data=>{remaining=data.remaining;ready=data.google===true;sync();}).catch(()=>{});}
  update();
  function approve(text,out,playLocal){
    if(current==='Thomas')return {};
    if(!ready){
      localText(out,'cloudOff');
      if(playLocal)out.append(button(msg('localOnce'),playLocal));
      return null;
    }
    if(!confirm(msg('cloudAsk',current,text.length)+'\n\n'+text)){
      localText(out,'cloudCancel');return null;
    }
    return {voice:current,cloud_consent:true};
  }
  function select(value){
    current=value;sync();save('voice',current);
    window.dispatchEvent(new Event('parleo-voice'));
  }
  window.addEventListener('parleo-voice',()=>{
    document.querySelectorAll('.glossary select').forEach(el=>el.value=current);
  });
  return {approve,update,select,names,get current(){return current},get cloud(){return current!=='Thomas';}};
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
      load();
     }));
    list.append(row);
   }
   if(more){const b=button(t('更多','More'),()=>load(items.at(-1).id));b.dataset.more='';list.append(b)}
  }catch{if(ticket===version)list.textContent=t('加载失败，请重新展开。','Reopen to retry.')}
 }
 box.ontoggle=()=>{if(box.open)load()};
 for(const e of ['focus','parleo-recording'])window.addEventListener(e,()=>{if(box.open)load()});
})();
