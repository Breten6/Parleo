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
  function update(){return fetch('/reader/voices',{cache:'no-store'}).then(r=>r.json()).then(data=>{remaining=data.remaining;ready=data.google===true;sync();}).catch(()=>{});}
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
  return {approve,update,get cloud(){return current!=='Thomas';}};
})();
