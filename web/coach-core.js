'use strict';
const tutorEngine=(()=>{
 const norm=s=>String(s).normalize().toLowerCase().trim().replace(/[’‘]/gu,"'").replace(/\s+/gu,' ').replace(/[。.?!！？，,]+$/u,'').trim();
 const bare=s=>norm(s).normalize('NFD').replace(/\p{M}/gu,'');
 const day=(at,offset=0)=>{
  const d=new Date(at);d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 };
 const pronouns=['je','tu','il','nous','vous','ils'];
 function conjugate(verb,forms){
  return forms.map((answer,i)=>{
   const subject=pronouns[i],join=i===0&&(verb==='habiter'||/^[aeioué]/.test(answer))?"j’":subject+' ';
   const sentence=join+answer;
   return {skill:'conjugation',key:verb+' · '+subject,prompt:verb+'  /  '+subject+' …',answer,
    accepted:[sentence],hint:subject+' · '+answer[0]+'…',why:verb+' → '+sentence+' (présent)',
    variant:verb+'  /  '+join+'___ '+({habiter:'à Paris.',aller:'au marché.',avoir:'un livre.',faire:'du vélo.',être:'ici.',parler:'français.'}[verb]||'')};
  });
 }
 function evaluate(q,input){
  const value=norm(input),targets=[q.answer,...(q.accepted||[])].map(norm);
  if(!value)return 'empty';
  if(q.multiple){
   const sequence=s=>s.split('|').map(norm).sort().join('|');
   return sequence(value)===sequence(q.answer)?'correct':'grammar';
  }
  if(targets.includes(value))return 'correct';
  if(targets.some(x=>bare(x)===bare(value)))return 'accent';
  if(q.open)return 'unverified';
  if(q.options||q.skill==='meaning')return 'meaning';
  if(['spelling','listening'].includes(q.skill))return 'spelling';
  return 'grammar';
 }
 function variant(q){
  const copy={...q,prompt:q.variant||q.prompt,variant:q.prompt,retry:true};
  if(q.options)copy.options=q.options.slice().reverse();
  return copy;
 }
 function create(id,title,items,source,at=Date.now()){
  if(!items.length||items.some(x=>!x.key||!x.answer))throw Error('Invalid practice items');
  return {id,title,type:'tutorial',source,created:at,updated:at,version:0,items,attempts:[],index:0,phase:'asking',hinted:false};
 }
 function step(session,event,at=Date.now()){
  if(event.version!==session.version||session.phase==='done')return session;
  const q=session.items[session.index],kind=event.kind;
  const s={...session,version:session.version+1,updated:at};
  if(kind==='finish')return {...s,phase:'done'};
  if(kind==='next'&&s.phase==='feedback'){
   s.index++;s.phase=s.index>=s.items.length?'done':'asking';s.hinted=false;
  }else if(kind==='hint'&&s.phase==='asking')s.hinted=true;
  else if(kind==='more'&&s.phase==='feedback'&&!s.added){
   s.items=[...s.items,variant(q)];s.added=true;
  }else if(['check','skip','reveal'].includes(kind)&&s.phase==='asking'){
   const input=String(event.input||'').trim().slice(0,600);
   const grade=kind==='check'?evaluate(q,input):kind;
   if(grade==='empty')return session;
   const result={id:s.id+'-'+s.index,key:q.key,skill:q.skill,at,input,answer:q.answer,grade,hint:s.hinted,retry:!!q.retry,index:s.index};
   s.attempts=[...s.attempts,result];s.phase='feedback';s.added=false;
   if(!q.retry&&(['accent','spelling','grammar','meaning','reveal'].includes(grade)||s.hinted)){
    s.items=[...s.items,variant(q)];s.added=true;
   }
  }else return session;
  return s;
 }
 const wrong=a=>['accent','spelling','grammar','meaning'].includes(a.grade);
 function score(s){
  const eligible=s.attempts.filter(a=>!a.retry&&(wrong(a)||a.grade==='correct'));
  return {total:eligible.length,independent:eligible.filter(a=>a.grade==='correct'&&!a.hint).length,
   helped:eligible.filter(a=>a.grade==='correct'&&a.hint).length,missed:eligible.filter(wrong).length,
   ungraded:s.attempts.filter(a=>!a.retry&&!eligible.includes(a)).length};
 }
 // Attribute one localized substitution only. An omission can shift the entire sentence.
 function missedWord(item,input){
  const parts=s=>norm(s).match(/\p{L}+(?:['-]\p{L}+)*/gu)||[];
  const target=parts(item.answer),actual=parts(input);
  if(item.skill!=='listening'||target.length<2||target.length!==actual.length)return null;
  const differences=target.map((word,i)=>({word,input:actual[i]})).filter(x=>x.word!==x.input);
  return differences.length===1?differences[0]:null;
 }
 function history(results){
  const seen=new Set(),groups=new Map(),attempts=[];
  for(const r of results){
   if(r.type!=='tutorial'||r.source?.exam&&r.phase!=='done'||!Array.isArray(r.attempts))continue;
   for(const a of r.attempts){
    if(!Number.isFinite(a.at)||!(wrong(a)||a.grade==='correct')||seen.has(a.id)||!r.items?.[a.index])continue;
    seen.add(a.id);
    const entry={...a,session:r.id,source:r.source,item:r.items[a.index]};
    const miss=wrong(a)&&missedWord(entry.item,a.input);
    if(miss){
     entry.sentence=a.answer;entry.key=entry.answer=miss.word;entry.input=miss.input;
     entry.item={key:miss.word,answer:miss.word,prompt:entry.item.prompt,skill:'listening',why:a.answer};
    }
    attempts.push(entry);
   }
  }
  for(const a of attempts.sort((a,b)=>a.at-b.at)){
   const id=JSON.stringify([a.skill,a.key]);
   const g=groups.get(id)||{key:a.key,skill:a.skill,errors:0,correct:0,days:new Set(),streak:0,retained:0};
   if(!a.retry&&!a.hint){
    if(wrong(a)){g.errors++;g.days.add(day(a.at));g.lastError=a;g.streak=0}
    else{
     g.correct++;
     if(g.lastDay&&day(a.at)>g.lastDay&&g.streak)g.retained++;
     if(day(a.at)!==g.lastDay)g.streak++;
    }
    g.lastDay=day(a.at);
   }
   g.due=day(a.at,wrong(a)||a.hint||a.retry?1:[1,1,3,7,14,30][Math.min(5,g.streak)]);
   g.last=a;groups.set(id,g);
  }
  return [...groups.values()].sort((a,b)=>a.due.localeCompare(b.due)||b.errors-a.errors);
 }
 // Use a closed signal for the current skill. Do not transmit answers, record IDs or grades.
 function learningSignal(results,prompt,turns=[],forms={}){
  const follow=/^(?:why|how|pourquoi|为什么|没懂|我不懂|再讲|复习|review|repeat|révis|i (?:still |am )?(?:don't|confused)|je ne comprends)/iu.test(prompt.trim());
  const words=new Set(norm(prompt+(follow?' '+(turns.at(-1)?.question||''):'')).match(/\p{L}+/gu)||[]);
  const matches=[];
  for(const g of history(results)){
   if(!g.errors&&!g.correct)continue;
   const [lemma,person]=norm(g.key).split(' · ');
   if(!/^\p{L}{3,}$/u.test(lemma))continue;
   const verb=g.skill==='conjugation', index=pronouns.indexOf(person);
   if(verb&&index>=0&&!words.has(person)&&!words.has(lemma))continue;
   const surface=verb&&index>=0&&(forms[lemma]?.[index]||g.last.item.answer);
   if(!words.has(lemma)&&!(surface&&words.has(norm(surface))))continue;
   matches.push(!g.streak?'review':g.streak>=2&&g.retained?'retained':'emerging');
  }
  return matches.length&&new Set(matches).size===1?matches[0]:undefined;
 }
 function schedule(results,at=Date.now()){
  return history(results).filter(g=>g.due<=day(at)).map(g=>({...variant(g.last.item),retry:false,reason:g.days.size>=2?'pattern':g.errors?'error':'due',errorDays:g.days.size}));
 }
 function focus(q,previous){
  if(!previous||/练习册|教材|workbook|第.{1,4}页|\bpage\s*\d|切换|换个话题|new topic/i.test(q))return null;
  const follow=/^(?:请|帮我|能不能|那|再|please )*(?:再|解释|讲|详细|简单|为什么|这里|这里的|用中|用英|用法|换个|换一|举个|第.{1,3}个|给我答案|继续|出一道|来一道|类似|举例|说得|why\b|what about|simpler|in (?:english|chinese)|explain|more detail|another example|similar|show (?:me )?the answer)/i;
  if(/继续上一轮|再考|解释一下(?:单词|法语|动词)|讲讲.{2,}|单词表|音标|变位|换成.{1,4}课/.test(q)||!follow.test(q.trim())||/\b(aller|faire|avoir|être)\b.*(?:变位|conjugat)/i.test(q))return null;
  return {...previous,depth:previous.depth+1};
 }
 // Rebuild from retained evidence. Never persist recommendations as new evidence.
 function studyPlan({snapshot=[],bank=[],terms=[],exposures=[],now=Date.now(),limit=6,errorsOnly=false}){
  const today=day(now),mastered=new Set(),blocked=new Set(),groups=new Map();
  const lanes={pattern:[],error:[],due:[],review:[],chat:[],lesson:[],bank:[]};
  const log=[];
  for(const [word,state] of bank)if(state==='master')mastered.add(norm(word));
  for(const r of snapshot){
   if(!Array.isArray(r.attempts))continue;
   if(r.type==='practice'){
    for(const a of r.attempts){
     if(!a.term||a.term.includes(' · ')||!['correct','miss','accent'].includes(a.grade))continue;
     log.push({...a,key:a.term,grade:a.grade==='miss'?'spelling':a.grade});
    }
   }
   if(r.type!=='tutorial')continue;
   if(r.phase!=='done'){
    for(const q of r.items||[])blocked.add(norm(q.key));
    continue;
   }
   for(const a of r.attempts){
    const item=r.items?.[a.index];
    if(!item?.answer||!item.key||(!wrong(a)&&a.grade!=='correct'))continue;
    const miss=wrong(a)&&missedWord(item,a.input);
    log.push({...a,key:miss?.word||item.key,item:miss?null:item});
   }
  }
  const seen=new Set();
  for(const a of log.sort((a,b)=>a.at-b.at)){
   const key=norm(a.key);
   if(!key||!Number.isFinite(a.at)||a.at>now||mastered.has(key)||blocked.has(key)||a.id&&seen.has(a.id))continue;
   if(a.id)seen.add(a.id);
   const g=groups.get(key)||{key:a.key,days:new Set(),step:0};
   if(!a.hint&&!a.retry){
    if(wrong(a)){
     g.step=0;g.days.add(day(a.at));g.pending=true;
    }else{
     if(day(a.at)!==g.lastDay||!g.step)g.step=Math.min(6,g.step+1);
     g.pending=false;
    }
    g.lastDay=day(a.at);
    g.due=day(a.at,[0,1,3,7,14,30,60][g.step]);
   }
   // Assisted success never clears an outstanding independent miss.
   g.item=a.item;g.due??=day(a.at,1);
   groups.set(key,g);
  }
  const future=[],deferred=new Set([...blocked,...mastered]);
  for(const g of groups.values()){
   if(g.due>today){future.push(g.due);deferred.add(norm(g.key));continue}
   const reason=g.pending?(g.days.size>1?'pattern':'error'):'due';
   lanes[reason].push({key:g.key,reason,item:g.item,days:g.days.size,due:g.due});
  }
  if(errorsOnly)lanes.due=[];
  for(const lane of Object.values(lanes))lane.sort((a,b)=>b.days-a.days||a.due.localeCompare(b.due));
  const offer=(key,reason,count)=>{
   const id=norm(key);
   if(id&&!groups.has(id)&&!blocked.has(id)&&!mastered.has(id)){
    lanes[reason].push({key,reason,count});blocked.add(id);
   }
  };
  if(!errorsOnly&&limit>0){
   for(const [w,state] of bank)if(state==='revise')offer(w,'review');
   for(const x of exposures.filter(x=>x.recent>=2).sort((a,b)=>b.recent-a.recent||b.at-a.at))offer(x.term,'chat',x.recent);
   for(const [w,state] of bank)if(state==='studied')offer(w,'bank');
   for(const w of terms)offer(w,'lesson');
  }
  // Reserve room for new material even with a large recall backlog.
  const entries=[],total=Object.values(lanes).reduce((n,lane)=>n+lane.length,0);
  for(let i=0;entries.length<Math.min(limit,total);i++){
   for(const lane of Object.values(lanes))if(lane[i]&&entries.length<limit)entries.push(lane[i]);
  }
  return {entries,total,next:future.sort()[0],groups,deferred};
 }
 return {learningSignal,studyPlan,missedWord,norm,day,conjugate,evaluate,create,step,variant,wrong,score,history,schedule,focus};
})();
if(typeof module!=='undefined')module.exports=tutorEngine;
