'use strict';
// Pure planning & item construction. The model never supplies a key or a score.
const courseEngine=(()=>{
 const node=typeof module!=='undefined';
 const G=node?require('./grounding.js'):{requestedLessons,ordinal};
 const E=node?require('./coach-core.js'):tutorEngine;
 const id=x=>x.unit+':'+x.number;
 function path(list,pos){
  const i=pos?list.findIndex(x=>id(x)===id(pos)&&(!x.volume||!pos.volume||x.volume===pos.volume)):-1;
  if(i<0)return null;
  return {current:list[i],previous:list[i-1]||null,next:list[i+1]||null,index:i};
 }
 function request(input,list){
  const q=input.trim().normalize('NFKC').replace(/两(?=\s*(?:课|道|分钟))/g,'二');
  if(/不要|别给|不用|不想|取消|怎么|如何|解释|翻译|[“”«»"]|\b(?:not|avoid|explain|how|translate|don['’]t)\b/i.test(q))return null;
  if(/(?:-\d+|\d+\.\d+)\s*(?:分钟|minutes?|道|questions?)/i.test(q))return {type:'invalid'};
  const n=q.match(/([零一二三四五六七八九十\d]+)\s*(?:分钟|[- ]?min(?:ute)?s?\b)/i);
  if(n&&/安排|计划|学习|复习|\b(?:study|plan|lesson|review)\b/i.test(q)){
   const minutes=+G.ordinal(n[1]);
   return minutes>=1&&minutes<=60?{type:'plan',minutes}:{type:'invalid'};
  }
  if(/TCF/i.test(q)&&/口语|speaking|oral/i.test(q)&&/第一|part\s*(?:one|1)|tâche\s*1|第1/i.test(q))return {type:'oral'};
  if(/听力理解|listening comprehension/i.test(q)&&/出|生成|练习|考|quiz|test|questions/i.test(q))return {type:'listen'};
  const size=q.match(/([零一二三四五六七八九十\d]+)\s*(?:道|题|questions?\b|items?\b)/i);
  const count=size?+G.ordinal(size[1]):10;
  const weak=/错题|错的|错词|错误|mistakes|errors/i.test(q)&&/一周|七天|7\s*天|week|7 days/i.test(q);
  const level=/\bA1\b/i.test(q);
  const scope=G.requestedLessons(size?q.replace(size[0],' '):q,list);
  if(/知识地图|课次概览|课程地图|本课概览|lesson map|course map/i.test(q))return {type:'map',lessons:scope};
  if(!scope&&/\b(?:U|unit)\s*\d/i.test(q)&&/test me|quiz me|exam|考我|测试题/i.test(q))return {type:'exam',lessons:[]};
  if(!(scope||weak||level||/本课|当前课|this lesson/i.test(q))||
     !/考我|测验|考试|测试题|只考|出.{0,32}(?:题|道)|quiz me|test me|exam|mock test/i.test(q))return null;
  if(count<1||count>40||!Number.isInteger(count))return {type:'invalid'};
  return {type:'exam',lessons:scope,count,weak,repeat:/经常|反复|repeated|frequent/i.test(q),level,explicit:!!size};
 }
 function mix(arr){
  const copy=arr.slice();
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[j],copy[i]]=[copy[i],copy[j]]}
  return copy;
 }
 function interleave(pools){
  const result=[];
  for(let i=0;pools.some(p=>i<p.length);i++)for(const p of pools)if(i<p.length)result.push(p[i]);
  return result;
 }
 const signature=q=>q.skill+'|'+E.norm(q.key);
 const subjects=['je','tu','il','nous','vous','ils'];
 function questions(x,zh,offset){
  const t=(en,cn)=>zh?cn:en;
  const lanes=[[],[],[],[],[]];
  const language=zh?'zh':'en';
  for(const w of x.words){
   const word=w.term.trim();
   if(!x.reviewed&&!w.tags&&!w.ipa&&!w.source&&!w.forms&&!w.gender)continue;
   if(!/^[a-zà-öø-ÿœæ][a-zà-öø-ÿœæ '’\-]{1,65}$/i.test(word))continue;
   const meaning=w[language];
   const ref={lesson:id(x),pdf:w.source?.pdf,printed:w.source?.printed};
   const why=[word,w.ipa&&'/'+w.ipa+'/',meaning].filter(Boolean).join(' · ');
   const base={key:word,ref,why,example:word};
   if(w.gender&&!w.forms){
    lanes[0].push({...base,key:word+' · genre',skill:'grammar',prompt:word+' · '+t('noun gender','名词性别'),
     answer:w.gender==='m'?'masculin':'féminin',options:mix(['masculin','féminin']),why:w.article+' · '+why});
   }
   if(w.forms?.length===6&&w.forms.every(Boolean)){
    for(const [i,answer] of w.forms.entries()){
     const options=mix([...new Set(w.forms)]);
     const subject=subjects[i];
     lanes[1].push({...base,key:word+' · '+subject,skill:'conjugation',prompt:word+' · présent / '+subject+' …',
      answer,options:options.length>1?options:null,why:word+' → '+w.phrases[i],example:w.phrases[i]});
    }
   }
   if(meaning){
    lanes[2].push({...base,prompt:meaning+' · '+word[0]+'… ('+word.length+')',skill:'spelling',answer:word});
   }
   if(w.source&&word.length>2){
    const text=w.source.text;
    const at=text.toLowerCase().replaceAll('’',"'").indexOf(word.toLowerCase().replaceAll('’',"'"));
    const rest=text.slice(0,at)+'___'+text.slice(at+word.length);
    if(at>=0&&rest.length>8&&!rest.toLowerCase().includes(word.toLowerCase())){
     lanes[3].push({...base,key:word+' · texte',skill:'spelling',answer:word,
      prompt:t('Restore the indexed wording','还原索引原句')+' · '+word[0]+'… ('+word.length+')\n'+rest,why:text,example:text});
    }
   }
   lanes[4].push({...base,skill:'listening',answer:word,prompt:t('Listen and write in French','听音写法语')});
  }
  const first=offset%lanes.length;
  return interleave([...lanes.slice(first),...lanes.slice(0,first)].map(mix));
 }
 function paper(nodes,count,zh=false,recent=[],include=()=>true){
  const seen=new Set(),old=new Set(recent.map(signature));
  const pools=nodes.map((x,i)=>questions(x,zh,i).filter(include).sort((a,b)=>Number(old.has(signature(a)))-Number(old.has(signature(b)))));
  const items=[];
  for(const q of interleave(pools)){
   if(seen.has(signature(q)))continue;
   seen.add(signature(q));items.push(q);
   if(items.length>=count)break;
  }
  return items;
 }
 function weak(snapshot,bank,repeat,now=Date.now()){
  const {groups}=E.studyPlan({snapshot,bank,now,limit:0});
  const from=E.day(now,-6);
  return [...groups.values()].filter(g=>g.pending&&[...g.days].filter(d=>d>=from).length>=(repeat?2:1))
    .sort((a,b)=>b.days.size-a.days.size||b.lastDay.localeCompare(a.lastDay));
 }
 // A submitted miss becomes a closed-book retest on a later local day.
 // Practice with hints and same-session repeats cannot retire it.
 function retest(snapshot,bank,now=Date.now()){
  const {groups}=E.studyPlan({snapshot,bank,now,limit:0});
  const found=new Map();
  for(const s of snapshot){
   if(s.type!=='tutorial'||s.phase!=='done'||!s.source?.course||!s.source.exam)continue;
   for(const a of s.attempts){
    const q=s.items[a.index];
    if(!q||!E.wrong(a)||a.hint||a.retry||a.at>now)continue;
    const key=E.norm(E.missedWord(q,a.input)?.word||q.key),g=groups.get(key);
    if(!g?.pending||!g.item||g.lastDay>=E.day(now)||g.item.multiple||g.item.open)continue;
    found.set(key,{...E.variant(g.item),retry:false});
   }
  }
  return [...found.values()].slice(0,20);
 }
 // Allocate integer minute targets. Keep assisted retries out of the planned workload.
 function allocate(minutes,lanes){
  const seen=new Set(),stages=[];
  for(const [stage,items] of Object.entries(lanes)){
   if(stages.length>=minutes)break;
   const pool=items.filter(x=>{
    const k=signature(x);if(seen.has(k))return false;seen.add(k);return true;
   });
   if(pool.length)stages.push({stage,pool,minutes:1,weight:Math.min(pool.length,stage==='lesson'?6:4)});
  }
  if(!stages.length)return [];
  for(let i=stages.length;i<minutes;i++){
   stages.reduce((a,b)=>a.weight/a.minutes>=b.weight/b.minutes?a:b).minutes++;
  }
  return stages.map(({stage,pool,minutes})=>({stage,minutes,items:pool.slice(0,Math.ceil(minutes/1.5)).map(q=>({...q,stage,minutes}))}));
 }
 return {id,path,request,weak,retest,paper,allocate,mix};
})();
if(typeof module!=='undefined')module.exports=courseEngine;
