'use strict';
// CTC best path, then edit alignment. Never infer phones from a word transcript.
const phoneScore=(()=>{
 const alias={'g':'ɡ','r':'ʁ','ɾ':'ʁ','ɑ':'a','ã':'ɑ̃','ã':'ɑ̃','œ̃':'ɛ̃','ɐ':'a'};
 const canon=s=>alias[s]||s;
 function target(ipa){
  const clean=ipa.normalize('NFD').replace(/[.\s‿|ˈˌː/\[\](),!?\-]/gu,'');
  const units=clean.match(/.̃?/gu)||[];
  if(!units.length||units.some(x=>!/^([abdefɡgijklmnoprstuvwyzøœɑɔəɛɲʁʃʒŋɥ]|[ɑaɛɔœ]̃)$/u.test(x)))return [];
  return units;
 }
 function decode(output,vocab){
  const phones=[],width=vocab.length;
  let prev=-1;
  for(let i=0;i<output.length;i+=width){
   let top=0;
   for(let k=1;k<width;k++)if(output[i+k]>output[i+top])top=k;
   let mass=0;
   for(let k=0;k<width;k++)mass+=Math.exp(output[i+k]-output[i+top]);
   const value=vocab[top],p=1/mass;
   if(top!==58&&value&&value!=='|'){
    const last=phones.at(-1);
    if(top===prev&&last)last.p=Math.max(last.p,p);
    else if(value==='̃'&&last&&/^[aɑɛɔœ]$/.test(last.sound)){
     last.sound+=value;last.p=Math.min(last.p,p);
    }else if(value!=='ː'&&value!=='̃')phones.push({sound:value,p,at:i/width*.02+.0125});
   }
   prev=top;
  }
  return phones;
 }
 // Common variants and distinctions the acoustic alphabet cannot resolve.
 function same(a,b){
  return canon(a)===canon(b)||['eɛ','oɔ','øœə','ɥy'].some(group=>a.length===1&&b.length===1&&group.includes(a)&&group.includes(b));
 }
 // Cross-check a predicted sibilant against short high-frequency transients.
 // A missing cue is inconclusive, never proof of a deletion. Only use this
 // check where other speech in the same take establishes usable bandwidth.
 function inspectFriction(pcm,phones){
  if(!pcm||!phones.some(p=>p.sound==='z'))return;
  const ratios=[];
  for(let start=0;start+320<=pcm.length;start+=160){
   let e=0,h=0;
   for(let i=start+2;i<start+320;i++){
    e+=pcm[i]**2;h+=(pcm[i]-2*pcm[i-1]+pcm[i-2])**2;
   }
   ratios.push(e>.001?Math.sqrt(h/e):0);
  }
  const peak=at=>Math.max(0,...ratios.slice(Math.max(0,Math.round(at*100)-5),Math.round(at*100)+5));
  if(!phones.some(p=>['ʃ','s'].includes(p.sound)&&peak(p.at)>1))return;
  for(const p of phones)if(p.sound==='z'&&peak(p.at)<.4)p.weak=true;
 }
 function align(ipa,phones,text='',pcm){
  inspectFriction(pcm,phones);
  const wanted=target(ipa);
  if(!wanted.length||wanted.length>110||!phones.length||phones.length>210)return null;
  const dp=Array.from({length:wanted.length+1},()=>[]);
  dp[0][0]={cost:0};
  for(let i=0;i<=wanted.length;i++)for(let j=0;j<=phones.length;j++){
   if(i+j===0)continue;
   const a=wanted[i-1],b=phones[j-1],alts=[];
   function add(x,y,penalty,kind){alts.push({cost:dp[x][y].cost+penalty,x,y,kind})}
   if(i&&j)add(i-1,j-1,same(a,b.sound)?0:1,same(a,b.sound)?'ok':'swap');
   if(i)add(i-1,j,a==='ə'?0:1,a==='ə'?'variant':'miss');
   if(j){
    const optional=b.sound==='z'&&((/sommes avec/i.test(text)&&wanted.slice(0,i).join('').endsWith('sɔm'))||
     (/chinois,? et/i.test(text)&&wanted.slice(0,i).join('').endsWith('ʃinwa')));
    add(i,j-1,optional?0:1,optional?'variant':'extra');
   }
   dp[i][j]=alts.reduce((a,b)=>a.cost<=b.cost?a:b);
  }
  let i=wanted.length,j=phones.length;
  const steps=[];
  while(i||j){
   const {x,y,kind}=dp[i][j];
   steps.unshift({kind,want:i>x?wanted[x]:'',got:j>y?phones[y].sound:'',at:j>y?phones[y].at:null,weak:j>y&&phones[y].weak,p:j>y?phones[y].p:0});
   i=x;j=y;
  }
  const strong=s=>s?.p>=.65&&!s.weak&&!(s.got||s.sound).startsWith('[');
  const ok=steps.filter(s=>s.kind==='ok'&&strong(s)&&canon(s.want)===canon(s.got)).length;
  const total=steps.filter(s=>s.kind!=='variant').length;
  if(!total||ok/total<.5||phones.filter(strong).length<phones.length*.65)return null;
  let unsure=0;
  for(const [k,s] of steps.entries()){
   if(s.kind==='variant')continue;
   if(s.weak||(s.kind==='ok'&&canon(s.want)!==canon(s.got))){s.kind='uncertain'}else if(s.kind==='miss'){
    // Never diagnose a clipped onset or ending as a learner error.
    if(![steps[k-1],steps[k+1]].every(n=>n?.kind==='ok'&&strong(n)))s.kind='uncertain';
   }else if(!strong(s)||(s.kind!=='ok'&&s.p<.84))s.kind='uncertain';
   if(s.kind==='uncertain')unsure++;
  }
  if(unsure>total*.3||unsure===total)return null;
  return {steps,score:unsure&&ok===total-unsure?null:Math.round(100*ok/(total-unsure)),ok,total:total-unsure,unsure};
 }
 function signal(x){
  if(x.length<5600||x.length>16*16000)return false;
  let clipped=0,active=0;
  for(let i=0;i<x.length;i+=320){
   let energy=0;
   for(let j=i;j<Math.min(i+320,x.length);j++){
    energy+=x[j]*x[j];if(Math.abs(x[j])>.99)clipped++;
   }
   if(energy>320*.006**2)active++;
  }
  return active>=10&&clipped<x.length*.025;
 }
 return {target,align,decode,signal};
})();
if(typeof module!=='undefined')module.exports=phoneScore;
