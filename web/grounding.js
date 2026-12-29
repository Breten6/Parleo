'use strict';
function ordinal(value){
  if(!value)return null;
  if(/^\d+$/.test(value))return String(Number(value));
  const digit=x=>'零一二三四五六七八九'.indexOf(x);
  if(value.includes('百')){const [a,b]=value.split('百');return String(100*digit(a)+Number(ordinal(b.replace(/^零/,''))))}
  if(!value.includes('十'))return String(digit(value));
  const [a,b]=value.split('十');
  return String(10*(a?digit(a):1)+(b?digit(b):0));
}
function scopeNumbers(text){
  const number='([0-9零一二三四五六七八九十百]+)';
  function get(zh,en){
    const m=text.match(new RegExp('(?:第?\\s*'+number+'\\s*'+zh+'|(?:'+en+')\\s*'+number+')','iu'));
    return m?ordinal(m[1]||m[2]):null;
  }
  const phonetic=text.match(/0\s*[-–]\s*([1-4])\s*(?:课|$)/);
  return {volume:get('册','volume|book'),unit:phonetic||/语音|phonetics/i.test(text)?'0':get('单元','unit[ée]?'),
    number:phonetic?.[1]||get('课','lesson|leçon')};
}
const freeTopic=text=>/^\s*(?:换个?话题|另一个话题|new topic\b|change (?:the )?topic\b|changeons de sujet\b)|自由主题|不参考教材|不要用教材|free[ -]topic|without (the )?book/i.test(text);
function resolveScope(text,lessons,reference,current){
  if(freeTopic(text))return null;
  const p=scopeNumbers(text);
  const named=lessons.filter(x=>x.title?.length>4&&text.toLowerCase().includes(x.title.toLowerCase()));
  const base=reference||current;
  const possible=lessons.filter(x=>{
    const volume=x.volume.match(/\d+$/)?.[0]||'1';
    return (!p.volume||volume===p.volume)&&(!p.unit||x.unit===p.unit)&&
      (!p.number||x.number===p.number)&&(!named.length||named.includes(x));
  });
  if(!p.unit&&p.number&&base?.unit!=='0'&&possible.some(x=>x.unit!=='0')){
    for(let i=possible.length-1;i>=0;i--)if(possible[i].unit==='0')possible.splice(i,1);
  }
  const loc=locator(text);
  if(loc){
    const hits=possible.filter(x=>x[loc.work?'workbookPages':'studentPages']?.some(y=>y[loc.pdf?'pdf':'printed']===loc.page));
    if(hits.length===1)return hits[0];
    if(loc.work)return null;
  }
  if(possible.length===1)return possible[0];
  if(!base)return null;
  const same=possible.filter(x=>x.volume===base.volume&&x.unit===base.unit);
  if(same.length===1)return same[0];
  return same.find(x=>x.number===base.number)||null;
}
function locator(text){
  const normalized=text.normalize('NFKC').replace(/(?:印刷|打印|书本|教材|正文|学生书|练习册)页(?:码)?\s*[:：]?\s*(\d+)/g,'第$1页');
  const match=normalized.match(/(PDF|练习册|workbook|印刷|书中)?\s*第?\s*([0-9一二三四五六七八九十百]+)\s*页|(?:(PDF|workbook)\s*)?(?:page|\bp\.?|pdf)\s*(\d+)/i);
  if(!match)return null;
  return {pdf:/pdf/i.test(text),page:Number(ordinal(match[2]||match[4])),work:/练习册|workbook|\bcahier\b/i.test(text)};
}
function findEvidence(scope,text,notes=[],only=false){
  if(!scope)return [];
  const page=locator(text);
  const key=x=>JSON.stringify([x.volume,x.unit,x.number]);
  let sources=[...(scope.sources||[])];
  if(/练习册|workbook|cahier/i.test(text))sources=sources.filter(s=>s.source==="workbook");
  else if(!only&&!page)notes.forEach((c,i)=>{
    if(!c.position||key(c.position)!==key(scope))return;
    c.pages.forEach((body,j)=>sources.push({id:'note:'+(c.created||i)+':'+j,
      kind:'note',title:c.name,part:j+1,text:body}));
  });
  if(page)return sources.filter(s=>s.kind==='book'&&s[page.pdf?'pdf':'printed']===page.page&&
    (page.work?s.source==='workbook':s.source==='student'));
  const words=text.toLowerCase().match(/[a-zà-ÿœ]{3,}/g)||[];
  const rank=s=>words.reduce((n,w)=>n+Number(s.text.toLowerCase().includes(w)),0)
    +Number(/练习册|workbook|cahier/i.test(text)===(s.source==='workbook'));
  return sources.sort((a,b)=>rank(b)-rank(a));
}
if(typeof module!=='undefined')module.exports={resolveScope,findEvidence,scopeNumbers,locator};

function columnPractice(q,sources,en,fr=false){
  if(!locator(q)||!/词表|词汇表|vocabulaire|vocabulary|(?:左|右|left|right).*(?:单词|词汇|words)/i.test(q))return null;
  const side=/左|left/i.test(q)?'left':/右|right/i.test(q)?'right':'both';
  const page=sources[0],cols=page?.vocabulary;
  const rows=side==='both'?(cols?.left&&cols.right?[...cols.left,...cols.right]:null):cols?.[side];
  if(!rows?.length)return {sources:Number.isInteger(page?.pdf)?[page]:[],text:fr?'Aucun lexique vérifié pour cette colonne.':en?'No verified glossary for this page and column.':'该页对应栏位还没有核对过的词表。'};
  const title=(fr?{left:'Gauche',right:'Droite',both:'Deux colonnes'}:en?{left:'Left',right:'Right',both:'Both columns'}:{left:'左栏',right:'右栏',both:'两栏'})[side];
  const text=title+' · '+rows.length+(fr?' entrées':en?' entries':' 个词条')+'\n'+
    (fr?'Français | Usage | Chinois':en?'French | Usage | Chinese':'法语 | 词性或用法 | 中文')+'\n'+rows.map(row=>row.join(' | ')).join('\n');
  return {text,drill:rows,sources:[{...page,vocabulary:undefined,id:page.id+':vocabulary:'+side,text}]};
}
if(typeof module!=='undefined')module.exports.columnPractice=columnPractice;

// Lesson numbers in this edition are global except for the introductory unit.
function requestedLessons(text,catalog){
 const input=text.normalize('NFKC')
  .replace(/第\s*\d+(?:[、,.，\s–—至到-]+\d+)*\s*[页题]/g,' ')
  .replace(/第([零一二三四五六七八九十]+)课/g,(_,n)=>' L'+ordinal(n)).replace(/第?([0-9零一二三四五六七八九十]+)单元/g,(_,n)=>' U'+ordinal(n))
  .replace(/第?([0-9零一二三四五六七八九十]+)\s*[-–—至到]\s*第?([0-9零一二三四五六七八九十]+)课/g,(_,a,b)=>' L'+ordinal(a)+'-L'+ordinal(b));
 const groups=[...input.matchAll(/\b(?:unit[ée]?|u)\s*(\d+)/gi)];
 if(!groups.length)return null;
 const selected=new Set();
 for(const [i,match] of groups.entries()){
  const unit=catalog.filter(x=>x.unit===String(+match[1]));
  if(!unit.length)return [];
  const tail=input.slice(match.index+match[0].length,groups[i+1]?.index);
  const prefix=tail.match(/^\s*(?:前\s*([一二三四五六七八九十0-9]+)\s*课|first\s+(\d+)\s+lessons?)/i);
  if(prefix){
   const count=+ordinal(prefix[1]||prefix[2]);
   if(!count||count>unit.length)return [];
   unit.slice(0,count).forEach(x=>selected.add(x));
   continue;
  }
  const numbers=[...tail.matchAll(/(?:lessons?|leçon|chapters?|l|第)\s*(\d+)(?:\s*(?:[-–—至到]|to)\s*(?:l|lesson|第)?\s*(\d+))?/gi)];
  if(/(?:^|\s)(?:l|lesson|chapter)\s*[-–—]/i.test(tail)||/\d\s*[,、]\s*\d/.test(tail))return [];
  if(!numbers.length)unit.forEach(x=>selected.add(x));
  if(!numbers.length&&/[-–—至到]\s*\d/.test(tail))return [];
  for(const [,first,last=first] of numbers){
   const rows=unit.filter(x=>+x.number>=+first&&+x.number<=+last);
   if(!rows.length||rows.length!==+last- +first+1)return [];
   rows.forEach(x=>selected.add(x));
  }
 }
 return catalog.filter(x=>selected.has(x));
}
function bankRequest(q){
 return !/不要|别|如何|怎么|能否|能不能|是否|[?？]|不能|不想|不需要|不导入|不加入|不录入|为什么|例如|比如|\b(?:how|can|don't|not|why)\b/i.test(q)&&
  /录入|导入|添加到|加入|存入|保存到|\b(?:add|import|save)\b/i.test(q)&&
  /词汇表|词库|生词本|单词本|word bank|my vocabulary|my words/i.test(q)&&
  /单词表|所选|选中|本课|这些课|教材词表|全部词表|单元|\bu\s*\d|selected|lessons?|unit/i.test(q)&&
  !/左栏|右栏|左边|右边|只要|仅限|部分|除了|排除|第.{1,3}个词|\b(?:except|only|exclude)\b/i.test(q);
}
if(typeof module!=='undefined')Object.assign(module.exports,{requestedLessons,bankRequest,ordinal});

function exerciseNumbers(text){
 const n='[0-9零一二三四五六七八九十]+';
 const sequence=n+'(?:\\s*(?:[.、,，和及与&–—-]|and|to|至|到)\\s*第?\\s*'+n+')*';
 const input=text.normalize('NFKC').replace(/第?([0-9一二三四五六七八九十]+)题(?=[、,，和及与]\s*第?\s*[0-9一二三四五六七八九十])/g,'第$1');
 const matched=input.match(new RegExp('(?:第\\s*)?('+sequence+')\\s*(?:道)?题|(?:exercises?|questions?|ex\\.)\\s*('+sequence+')','i'));
 if(!matched)return [];
 const parts=(matched[1]||matched[2]).split(/\s*([.、,，和及与&–—至到-]|and|to)\s*第?\s*/i);
 const ids=[Number(ordinal(parts[0]))];
 for(let i=1;i<parts.length;i+=2){
  const end=Number(ordinal(parts[i+1]));
  if(/^[–—至到-]$|^to$/i.test(parts[i])&&end-ids.at(-1)<100)
   for(let k=ids.at(-1)+1;k<end;k++)ids.push(k);
  ids.push(end);
 }
 return [...new Set(ids.map(String))];
}
function workbookReply(query,page,language){
 const zh=language==='zh-CN',fr=language==='fr';
 const requested=exerciseNumbers(query);
 const available=page?.exercises||{};
 const keys=requested.length?requested:Object.keys(available);
 const sections=[],solutions=[],missing=[],keyPages=new Map();
 for(const number of keys){
  const row=available[number];
  if(!row?.question?.trim()||!row.answer?.trim()){missing.push(number);continue}
  for(const pair of row.keyPages||[[page.answerPdf,page.answerPrinted]]){
   if(Array.isArray(pair)&&pair.length===2&&pair.every(n=>Number.isSafeInteger(n)&&n>0))
    keyPages.set(pair[0],pair[1]);
  }
  const title=zh?'第 '+number+' 题':(fr?'Exercice ':'Exercise ')+number;
  sections.push([title,fr?'':zh?row.zh:row.en,row.question].filter(Boolean).join('\n'));
  const mode=row.clip?.mode;
  const kind=mode==='example'?(zh?'参考示例':fr?'Exemple':'Sample answer'):
   mode==='open'?(zh?'开放题':fr?'Réponse libre':'Open response'):'';
  solutions.push([title+(kind?' · '+kind:''),row.answer,fr?'':zh?row.hintZh:row.hintEn].filter(Boolean).join('\n'));
 }
 if(!page)return {text:zh?'没有找到该练习册页面，请核对印刷页码或 PDF 页码。':'Workbook page not found. Check the print or PDF page number.',sources:[]};
 if(missing.length||!sections.length){
  const ids=missing.join(', ');
  sections.push(zh?(ids?'第 '+ids+' 题':'本页')+'还没有核对过的题目和答案。请打开练习册原页，或发题目截图让我帮你分析。':
   fr?'Exercice(s) '+ids+' sans corrigé vérifié. Consulte la page ou envoie une capture.':
   (ids?'Exercise(s) '+ids:'This page')+' — no verified solution yet. Open the page or send a screenshot for help.');
 }
 const {exercises,vocabulary,...source}=page;
 return {text:sections.join('\n\n'),solutions:solutions.join('\n\n'),reveal:!/不要.{0,5}答案|不看答案|先不.{0,4}答案|只[给看]题|without answers|no answers|hide answers|sans (?:les )?réponses/i.test(query)&&/答案|解答|完成|核对|answers?|solutions?|corrigé/i.test(query),
  keyPages:[...keyPages],sources:[{...source,text:sections.join('\n\n')}]};
}
// Compare aligned tokens only. Insertions and changes of meaning are not accent fixes.
function workbookChanges(row){
 const tokens=s=>s.normalize('NFC').match(/\p{L}+|\d+/gu)||[];
 const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const before=tokens(row.question),after=tokens(row.answer);
 if(!after.length||after.length>before.length)return [];
 const original=before.slice(-after.length);
 const starts=new Set([0]);
 let count=0;
 for(const sentence of row.answer.split(/[.!?]+/)){
  count+=tokens(sentence).length;
  starts.add(count);
 }
 if(after.some((v,i)=>fold(v)!==fold(original[i])))return [];
 return after.flatMap((v,i)=>original[i]!==v&&
  (!starts.has(i)||original[i].toLowerCase()!==v.toLowerCase()||row.study?.changes?.[v])?
  [[original[i],v,row.study?.changes?.[v]]]:[]);
}
function workbookGuide(row,title,language){
 const zh=language==='zh-CN',choose=(a,b)=>zh?a:b,note=row.study;
 const mode=row.clip?.mode;
 const kind=mode==='example'?choose(' · 参考示例',' · Sample answer'):
  mode==='open'?choose(' · 开放题',' · Open response'):'';
 const lines=['**'+title+' · '+(zh?row.zh:row.en)+kind+'**'];
 const answers=row.answer.split('\n');
 if(note?.labels?.length===answers.length){
  lines.push(choose('根据原文 | 中文','From the passage | Meaning'));
  answers.forEach((line,i)=>{
   const override=note.reading?.[String(i+1)];
   lines.push((override?.[0]||line.replace(/^\d+\. /,''))+' | '+note.labels[i][zh?0:1]);
  });
  for(const pair of Object.values(note.reading||{}))
   lines.push('**'+choose('答案册另列','Answer key')+'** · '+pair[1]);
 }else lines.push(row.answer);
 if(note?.[zh?'zh':'en'])lines.push('**'+choose('中文翻译','Translation')+'**',note[zh?'zh':'en']);
 if(zh?row.hintZh:row.hintEn)lines.push(zh?row.hintZh:row.hintEn);
 const changes=workbookChanges(row);
 if(changes.length){
  lines.push('**'+choose('需要修改的单词','Word corrections')+'**',choose('原文 | 正确写法 | 中文','Original | Correction | Meaning'));
  for(const [before,after,gloss] of changes)
   lines.push([before,after,gloss?.[zh?0:1]||'—'].join(' | '));
 }
 if(note?.tipZh)lines.push(note[zh?'tipZh':'tipEn']);
 return lines.join('\n');
}
function addWorkbookGuide(reply,page,numbers,language){
 const rows=numbers.map(k=>page.exercises[k]);
 if(!rows.every(Boolean)||!rows.some(r=>r.study||workbookChanges(r).length))return;
 const zh=language==='zh-CN';
 const parts=rows.map((r,i)=>workbookGuide(r,zh?'第 '+numbers[i]+' 题':'Exercise '+numbers[i],language));
 const vocab=rows.flatMap(r=>r.study?.vocabulary||[]);
 if(vocab.length)parts.push((zh?'**重点词汇**\n法语 | 中文 | 英文':'**Key vocabulary**\nFrench | English')+'\n'+
  vocab.map(v=>(zh?v:[v[0],v[2]]).join(' | ')).join('\n'));
 reply.solutions=parts.join('\n\n');
 reply.guide=true;
}
if(typeof module!=='undefined')Object.assign(module.exports,{workbookChanges,addWorkbookGuide});
function teachWorkbook(query,page,language,prompt,pinned,only){
 const reply=workbookReply(query,page,language);
 if(!reply.solutions)return reply;
 if(only){
  const rows=Object.fromEntries(Object.entries(page.exercises).map(([key,row])=>[key,{...row,hintZh:'',hintEn:''}]));
  reply.solutions=workbookReply(query,{...page,exercises:rows},language).solutions;
 }
 const ids=exerciseNumbers(query),depth=pinned?.depth||0;
 const numbers=ids.length?ids:Object.keys(page.exercises);
 const part=prompt.match(/第\s*([一二三四五六七八九十\d]+)\s*个/);
 const index=part?Number(ordinal(part[1])):pinned?.index;
 const zh=language==='zh-CN',fr=language==='fr';
 const label=(cn,en,fn)=>zh?cn:fr?fn:en;
 reply.task={tool:'workbook',page:page.printed,pdf:page.pdf,numbers,depth,index};
 const clips=numbers.map(n=>page.exercises[n]?.clip).filter(Boolean);
 if(clips.length)reply.clips=clips;
 if(!only&&!depth&&!index&&!fr&&!/只要答案|只给答案|just the answer|answers only/i.test(query))
  addWorkbookGuide(reply,page,numbers,language);
 if(numbers.length!==1)return reply;
 const row=page.exercises[numbers[0]];
 if(!row)return reply;
 const hint=only?'':zh?row.hintZh:fr?'':row.hintEn;
 if(hint&&(!row.clip||depth||index)&&!/简单|simpler/i.test(prompt))reply.text+='\n\n'+hint;
 if(index){
  const line=s=>s.split('\n').find(x=>x.startsWith(index+'. '));
  const question=line(row.question),answer=line(row.answer);
  if(!question||!answer)return {...reply,text:label('没有校对过这一小题，请查看原页。','No verified item. Open the original.','Consultez la page originale.'),solutions:''};
  reply.text=reply.text.split('\n')[0]+' · '+question+'\n'+(hint||'');
  reply.solutions=answer;
 }
 if(only)return reply;
 const agreement=/Son mari est/.test(row.question);
 const topic=agreement?'Agreement':/aller ou avoir/.test(row.question)?'Avoir':/adresse/.test(row.question)?'Gender':null;
 if(agreement&&(depth||/详细|为什么|detail|why/i.test(prompt))){
  const short=/简单|simpler/i.test(prompt);
  const tip=short?label('跟着 mari 变。','Match mari.','Accord avec mari.'):
   label('先找主语。Son 表示“她的”，主语中心词是 mari。形容词描述丈夫，所以用阳性单数。常见的 -ienne 变 -ien，-aine 变 -ain。','Find the subject. Son marks possession. The adjective describes mari, so use masculine singular. Often -ienne becomes -ien and -aine becomes -ain.','L’adjectif décrit le mari. On utilise le masculin singulier. Souvent, -ienne devient -ien et -aine devient -ain.');
  const example=/换|another/i.test(prompt)?'Elle est canadienne. → Son mari est canadien.':'Elle est américaine. → Son mari est américain.';
  reply.text+='\n\n'+label('辅导示例','Tutor example','Exemple du tuteur')+' · '+tip+'\n'+example;
 }
 if(topic&&(depth>=3||/类似|similar/i.test(prompt)))reply.extension=topic;
 return reply;
}
if(typeof module!=='undefined')Object.assign(module.exports,{exerciseNumbers,workbookReply,teachWorkbook});

// Resolve a search from learner-authored state, independently of model history.
// An empty selection is a persistent opt-out. A named lesson temporarily narrows
// a multi-selection without mutating the learner's saved progress.
function lessonSearchPlan(q,catalog,progress,selection,previous,quote,only=false){
 if(/考我|出题|quiz me|test me/i.test(q))return null;
 if(selection?.length===0||freeTopic(q)||/练习册|workbook|cahier|单词表|语法总结|总结语法|grammar summary|词表|词汇表|背诵|vocabulary list|word list|讲了什么|学了什么|总结|概括|summary|summari[zs]e|what.*(?:cover|about)|课的内容|主要内容/i.test(q))return null;
 const loc=locator(q);
 const p=scopeNumbers(q);
 const exact=p.number||q.match(/\bl\s*(\d+)\b/i)?.[1];
 const unit=p.unit||q.match(/\bu\s*(\d+)\b/i)?.[1];
 const here=/这(?:一)?课|本课|当前课|当前进度|this lesson|current lesson|cette leçon/i.test(q);
 const named=!!(exact||unit||here||/课本|教材|书里|书上|这课|本课|课文|课里|原文|你好[！!]?法语|textbook|this lesson|manuel/i.test(q));
 const reform=/简单|简洁|简短|换个|换一|另一种|别的说法|说法|更短|改写|还能怎么说|simpler|shorter|another way|plus simple|autrement/i.test(q);
 const related=reform||/^(?:就是|那|这句|这个|用|是|还有|再来|how about|what about)|呢[?？]?$|你好[！!]?法语/i.test(q);
 const batch=!named&&!only&&/^(?:请帮我|请|帮我|用法语|就)*(?:写句子|造句|翻译|最简单的)/.test(q)&&/我喜欢/.test(q);
 const expression=/我喜欢|怎么说|怎样说|怎么问|如何说|怎么表达|如何表达|how (?:do (?:you|i)|to) (?:say|ask)|comment (?:dire|demander)|i like/i.test(q);
 if(!named&&!reform&&!batch&&!expression&&!only&&!loc)return null;
 if(loc&&!/说法|原句|原文|怎么|表达|例句|find|sentence|phrase|how (?:do|to)/i.test(q))return null;
 if(!named&&!only&&!batch&&!expression&&!loc&&!(reform&&(quote||previous?.focus||/[a-zà-ÿ]{3}/i.test(q))))return null;
 if(!catalog.length)return named||only||loc?{blocked:true}:null;
 const id=x=>x.unit+':'+x.number;
 let pool=selection?catalog.filter(x=>selection.includes(id(x))):catalog.slice();
 if(exact){
  pool=pool.filter(x=>x.number===exact);
  if(!unit&&pool.length>1)pool=pool.filter(x=>progress?.unit==='0'?x.unit==='0':x.unit!=='0');
 }
 if(unit)pool=pool.filter(x=>x.unit===unit);
 if(loc)pool=pool.filter(x=>x.studentPages?.some(y=>y[loc.pdf?'pdf':'printed']===loc.page));
 const prior=related&&!quote&&!here&&previous?.lesson;
 if(here&&!exact&&!unit&&!loc&&pool.length!==1)
  pool=pool.filter(x=>progress&&id(x)===id(progress));
 const target=prior||progress&&id(progress);
 if(!here&&!exact&&!unit&&!loc&&!selection){
  const limit=pool.findIndex(x=>id(x)===target);
  if(limit<0)return named||only?{blocked:true}:null;
  pool=pool.slice(0,limit+1).filter(x=>x.unit===pool[limit].unit||x.unit!=='0').reverse();
 }
 if(!pool.length)return {blocked:true};
 if(prior&&!unit&&!exact&&!loc&&!expression&&pool.some(x=>id(x)===prior))pool=pool.filter(x=>id(x)===prior);
 const page=loc?pool[0].studentPages.find(y=>y[loc.pdf?'pdf':'printed']===loc.page).pdf:null;
 return {lessons:pool.map(id),focus:related&&!quote?(previous?.focus||'').slice(0,500):'',
  quote:(quote||'').slice(0,500),page,required:!!(only||named||loc||prior),strict:only,batch};
}
if(typeof module!=='undefined')module.exports.lessonSearchPlan=lessonSearchPlan;
