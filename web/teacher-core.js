'use strict';
// These decisions run before retrieval. A detected topic is valid for one turn only.
const teacherCore=(()=>{
 const clean=q=>q.normalize().trim().replace(/[。？！?.!]+$/u,'').trim();
 const places=new Map([
  ['健身房','à la salle de sport'],['体育馆','au gymnase'],['电影院','au cinéma'],
  ['超市','au supermarché'],['学校','à l’école'],['图书馆','à la bibliothèque'],
  ['厕所','aux toilettes'],['游泳池','à la piscine'],['公园','au parc'],
  ['咖啡馆','au café'],['医院','à l’hôpital'],['银行','à la banque']
 ]);
 const people=['je','tu','il','nous','vous','ils'];
 function direct(prompt,last,language,verbs){
  const q=clean(prompt),zh=language==='zh-CN';
  const follow=last?.verb&&q.match(/^(?:那\s*|what about |and |et )?([a-zà-ÿœ]+)\s*(呢|怎么样)?$/i);
  const next=follow&&(follow[2]||/^(那|what about |and |et )/i.test(q))&&follow[1].toLowerCase();
  const questions=/^(?:请|帮我)?(?:改成|改为|换成|变成)?(?:疑问句|问句)$|^(?:turn (?:them|these) into |as )?questions?$/i;
  const prior=last?.verb||(last?.paradigm?'habiter':null);
  if(prior&&Object.hasOwn(verbs,prior)&&questions.test(q)){
   if(prior==='habiter')return {verb:prior,paradigm:true,text:habiter(true,language==='en',language==='fr')};
   const extra=({aller:'au parc',faire:'du sport',être:'ici',avoir:'un vélo',parler:'français'})[prior];
   if(extra){
    const examples=verbs[prior].map((form,i)=>{
     const subject=i===0&&/^[aeioué]/.test(form)?'j’':people[i]+' ';
     return (i===2||i===5?'Est-ce qu’':'Est-ce que ')+subject+form+' '+extra+' ?';
    });
    return {verb:prior,text:examples.join('\n')};
   }
  }
  const verb=formQuestion(q)||(next&&Object.hasOwn(verbs,next)?next:null);
  if(verb){
   const answer=formAnswer(verb,language,verbs);
   if(answer)return Object.hasOwn(verbs,verb)?{...answer,verb}:answer;
  }
  const trip=q.match(/^(?:(?:请|帮我)?(?:翻译|用法语说|翻译成法语)[：: ]*)?(我|你|他|她|我们|你们|您|他们|她们)(经常|常常|有时|总是|偶尔|很少|每天)?去(.+?)(?:用法语)?(?:怎么说|怎么翻译|如何表达)$/);
  if(trip&&places.has(trip[3])){
   const subject=({我:'je',你:'tu',他:'il',她:'elle',我们:'nous',你们:'vous',您:'vous',他们:'ils',她们:'elles'})[trip[1]];
   const index=people.indexOf(subject.replace('elle','il'));
   const adverb=({经常:'souvent',常常:'souvent',有时:'parfois',总是:'toujours',偶尔:'parfois',很少:'rarement'})[trip[2]];
   const place=places.get(trip[3]),form=verbs.aller[index];
   const sentence=[subject[0].toUpperCase()+subject.slice(1),form,adverb,place,trip[2]==='每天'?'tous les jours':''].filter(Boolean).join(' ')+'.';
   return {text:sentence+'\n'+[form+' ← aller',adverb&&adverb+' · '+trip[2],place+' · '+trip[3]].filter(Boolean).join('   /   '),
    exposure:['aller',adverb,place.replace(/^(?:à la |à l’|au |aux )/,'')].filter(Boolean)};
  }
  const countries=new Map([['法国','France'],['中国','Chine'],['加拿大','Canada'],['日本','Japon'],['德国','Allemagne']]);
  const gender=q.match(/^(?:为什么)?(法国|中国|加拿大|日本|德国)(?:为什么)?(?:是|为)(?:阴性|阳性)(?:的|名词)?$/);
  if(gender){
   const name=countries.get(gender[1]),f=name.endsWith('e');
   return {text:(f?(name==='Allemagne'?'l’':'la '):'le ')+name+' · '+(f?'阴性':'阳性')+'\n法语国名的性别是约定俗成的。以 -e 结尾的国名多数是阴性，也有例外，如 le Mexique。\n'+(f?'en ':'au ')+name};
  }
  // Only an unquoted assertion counts as a possible production error.
  const attempt=q.match(/^(je|tu|il|elle|on|nous|vous|ils|elles) (vais|vas|va|allons|allez|vont)( (?:au|à|aux|en|chez|dans) [\p{L} ’'-]+)$/iu);
  if(attempt){
   const subject=attempt[1].toLowerCase().replace('elle','il').replace(/^on$/,'il');
   const pos=people.indexOf(subject),correct=verbs.aller[pos];
   if(correct&&correct!==attempt[2].toLowerCase()){
    const text=attempt[1]+' '+correct+attempt[3]+'.';
    return {text:text+'\n'+attempt[1]+' → '+correct+' ('+(zh?'aller 的直陈式现在时':language==='fr'?'aller, indicatif présent':'aller, present indicative')+')',correction:{verb:'aller',pos,input:attempt[2],answer:correct}};
   }
  }
  return null;
 }
 function archiveQuery(prompt){
  const q=clean(prompt).replaceAll('’',"'");
  const zh=q.match(/^(?:帮我|请)?(?:找一下|找|找出|看看|找到|打开|调出|再看|重读|播放|继续读)?(?:你)?(昨天|今天|上次|最近)(?:你)?(?:帮我|给我)?(?:写|生成)?(?:的)?(?:那篇|一篇|那段|那一篇)?(文章|对话|故事|短文)$/);
  const en=q.match(/^(?:please )?(?:show(?: me)?|open|find|read|replay|play|continue reading) (?:(?:my|the) )?(?:(today's|yesterday's|last|latest|most recent) )?(article|story|conversation|dialogue|dialog)(?: from (today|yesterday))?$/i);
  if(!zh&&(!en||!!en[1]===!!en[3]))return;
  const when=zh?.[1]||en[1]||en[3],kind=zh?.[2]||en[2];
  return {offset:/昨天|yesterday/i.test(when)?-1:/今天|today/i.test(when)?0:null,
          type:/对话|conversation|dialog/i.test(kind)?'dialogue':'article'};
 }
 function recent(prompt,records,now=new Date()){
  const request=archiveQuery(prompt);
  if(!request)return;
  const date=new Date(now);date.setDate(date.getDate()+request.offset);
  let found=null;
  for(const r of Object.values(records)){
   if(r.type!==request.type||!r.lines?.length||!Number.isFinite(r.created)||r.created>+now)continue;
   if(request.offset!==null&&new Date(r.created).toDateString()!==date.toDateString())continue;
   if(!found||r.created>found.created)found=r;
  }
  return found;
 }
 // Only submitted records may support a score. Never use the conversation as a ledger.
 function recall(q,db,language,engine){
  const t=(zh,en,fr)=>language==='zh-CN'?zh:language==='fr'?fr:en;
  const record=recent(q,db.results);
  if(record!==undefined)return record?{text:record.title,archiveId:record.id}:
   {text:t('没有找到对应的已保存材料。','No saved material matched.','Aucun document enregistré ne correspond.')};
  const request=clean(q).match(/^(?:(?:请|帮我)?(?:查看|告诉我|显示)?我?(?:上次|最近一次)(?:的)?(语法自测|考试|练习|测试)(?:的)?(?:成绩|分数|得分|错了几题|结果)(?:是多少)?|(?:show(?: me)?|what was) my (?:last|latest) (exam|practice|quiz|test) (?:score|result|results)|quel était mon dernier résultat (de test|d’examen))$/i);
  if(!request)return;
  const exam=/考试|自测|exam/i.test(q);
  const session=Object.values(db.results).filter(r=>r.type==='tutorial'&&r.phase==='done'&&
   !!r.source?.exam===exam&&Array.isArray(r.attempts)&&r.attempts.length).sort((a,b)=>b.updated-a.updated)[0];
  if(!session)return {text:t('没有找到已提交的对应记录。','No matching submitted attempt.','Aucune tentative terminée.')};
  const score=engine.score(session);
  const label=t('独立答对','Independent','Sans aide');
  const detail=t('提示后答对','With help','Avec aide')+' '+score.helped+' · '+t('答错','Incorrect','Erreurs')+' '+score.missed+
   ' · '+t('未评分','Ungraded','Non noté')+' '+score.ungraded;
  return {text:[session.title,new Date(session.updated).toLocaleDateString(language),label+' '+score.independent+' · '+detail].join('\n'),archiveId:session.id};
 }
 // Derive exposure from retained messages. Removing a thread removes its contribution.
 function vocabulary(db,bank,now=Date.now()){
  const words=new Map(),seen=new Set(),saved=new Set(bank.map(([w])=>w));
  function add(value,at,source){
   if(typeof value!=='string'||!Number.isFinite(at))return;
   const key=value.trim().normalize().toLowerCase().replaceAll('’',"'");
   if(!key||key.length>65||!/^[-a-zà-ÿœ' ]+$/i.test(key))return;
   const entry=words.get(key)||{term:key,encounters:0,at:0,source,saved:saved.has(key)};
   if(at>now)return;
   if(source==='chat'){
    entry.encounters++;
    if(at>=now-30*86400000)entry.recent=(entry.recent||0)+1;
   }
   if(at>=entry.at)Object.assign(entry,{source,at});
   words.set(key,entry);
  }
  for(const r of Object.values(db.results||{})){
   if(r.type==='intake')for(const term of r.terms||[]){if(saved.has(term))add(term,r.created,'intake')}
   if(r.type==='tutorial'&&(!r.source?.exam||r.phase==='done'))for(const a of r.attempts||[]){
    if(['meaning','spelling'].includes(a.skill)&&saved.has(a.key)&&a.grade!=='skip')add(a.key,a.at,'practice');
   }
  }
  for(const th of db.threads||[])for(const m of th.messages||[]){
   if(m.studyTool||m.practicePlan||seen.has(m.id))continue;
   seen.add(m.id);
   const r=m.answer||db.results?.[m.resultId];
   if(r?.tool||r?.source?.exam)continue;
   const terms=Array.isArray(r?.exposure)?r.exposure:r?.word&&!/\s/.test(r.word)?[r.word]:[];
   for(const term of new Set(terms))add(term,m.created||r.created||th.started,'chat');
  }
  return [...words.values()].filter(x=>x.at<=now).sort((a,b)=>b.at-a.at);
 }
 function preference(prompt){
  const q=clean(prompt);
  if(/^(?:请)?(?:取消|关闭|忘记)(?:单词|词汇)?(?:英文|英语)(?:意思|释义)?(?:和|及|与)?(?:音标|IPA)(?:偏好)?$/i.test(q))return false;
  if(/^(?:请)?(?:以后|今后|从现在起).{0,12}(?:单词|词汇).{0,12}(?:英文|英语)(?:意思|释义)?(?:和|及|与|、)\s*(?:音标|IPA)$/i.test(q)&&!/不|别|如果|是否|能否/.test(q))return true;
  if(/^always (?:include|show|give me) english (?:definitions|meanings) and ipa (?:for|when explaining) (?:french )?words$/i.test(q))return true;
 }
 return {direct,recent,archiveQuery,recall,vocabulary,preference};
})();
if(typeof module!=='undefined')module.exports=teacherCore;
