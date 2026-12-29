'use strict';
(()=>{
const t=(zh,en)=>locale==='en'?en:zh;
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const id=()=>crypto.randomUUID();
const link=el('a','Chat');link.href='#chat';$('sections').append(link);
const panel=el('section','','panel');panel.id='chat';$('read').before(panel);
panel.innerHTML='<div class="desk"><aside id="rail"></aside><div class="column"><div class="chatbar"><button id="drawer">☰</button><select hidden id="scope"></select><button id="chooseScope" aria-haspopup="dialog"></button><button id="fresh">＋</button><button id="expandChat" aria-pressed="false">⛶</button></div><div id="thread" aria-live="polite"></div><div id="chatComposer"><div id="ideas"></div><textarea rows="2" id="ask" maxlength="6000"></textarea><div class="chatbar"><label><input type="checkbox" id="only"><span id="onlyText"></span></label><button id="finishRole" hidden></button><button id="stopChat" hidden></button><button id="submitChat" class="primary"></button></div><div role="status" id="warning"></div></div></div></div>';
const modal=el('dialog');document.body.append(modal);
function popup(title,...nodes){
 modal.replaceChildren(button('×',()=>modal.close()),el('h2',title),...nodes);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
const blank=()=>({threads:[],results:{}});
const current=()=>db.threads.find(x=>x.id===db.active);
let db=blank(),catalog=[],job,legacyOCR=false;
const warn=s=>$('warning').textContent=s;
function load(){db=read('learning')||blank()}
function update(fn){
 try{
  const next=read('learning')||blank();
  if(fn(next)===false)return false;
  save('learning',next);db=next;window.dispatchEvent(new Event('parleo-history-change'));return true;
 }catch{warn(msg('storageFail'));return false}
}
try{load()}catch{warn(msg('storageFail'))}
const label=s=>s?'U'+s.unit+' · L'+s.number+' '+(s.title||''):'';
const scopeOf=s=>s&&({unit:s.unit,number:s.number,volume:s.volume,title:s.title});
// The local tutor accepts one generation at a time across both composers.
let tutorQueue=Promise.resolve();
function api(path,data,signal){
 if(path!=='/tutor/reply'&&path!=='/tutor/evidence')return requestJSON(path,data,signal);
 const task=tutorQueue.then(()=>{
  signal?.throwIfAborted();
  return requestJSON(path,data,signal);
 });
 tutorQueue=task.catch(()=>{});
 return task;
}
async function requestJSON(path,data,signal){
 const service=path.split('/')[1];
 const res=await debugTrace.request(path,{headers:{'X-Parleo':service,...(data&&service!=='slides'?{'Content-Type':'application/json'}:{})},
  method:data?'POST':'GET',body:service==='slides'?data:JSON.stringify(data),signal});
 if(path==='/tutor/reply'&&res.status===409)throw Error('repeated');
 if(!res.ok)throw Error(String(res.status));
 return res.json();
}
let editingReady=false;
const ready=api('/tutor/catalog').then(items=>catalog=items.map(x=>({...x,volume:bookVolume}))).catch(()=>[]);
function sourceName(s){
 return (s.kind==='note'?t('笔记 ','Note ')+s.title+' · '+s.part:
 s.kind==='glossary'?t('课词表','Glossary'):(s.source==='workbook'?t('练习册','Workbook'):t('学生书','Student book'))+
 (s.printed?' · '+t('印刷页 ','Print ')+s.printed:'')+(s.pdf?' · PDF '+s.pdf:''));
}
function cite(s){
 const b=button(sourceName(s),()=>popup(sourceName(s),el('div',s.text,'bodyText')));
 b.className='cite';return b;
}
function evidence(item,q,sources,only,t){
 const simple=/讲了什么|总结|内容|概括|summary|summari[sz]e|what.*(about|cover)|学了什么|重点/i.test(q);
 const keys=q.toLowerCase().replace(/lesson|unit|volume|page|workbook|summary|summarize|what|about|does|the|cover|pdf/g,'').match(/[a-zà-ÿœ]{3,}/g)||[];
 const quotes=[],refs=[];
 const book=sources.filter(s=>s.kind==='book');
 const notes=sources.filter(s=>s.kind==='note');
 sources=[...book.slice(0,notes.length?2:3),...notes.slice(0,1)];
 for(const s of sources){
  const rows=s.text.split('\n').map(x=>x.trim()).filter(x=>x.length>4);
  const matches=rows.filter(x=>keys.some(k=>x.toLowerCase().includes(k)));
  const useful=rows.filter(x=>x.length>=12&&/[\p{Script=Latin}]{3}/u.test(x));
  const lines=(matches.length?matches:useful.length?useful:rows).slice(0,3);
  if(lines.length){
   quotes.push(sourceName(s)+'\n'+lines.join(' ').slice(0,320));
   refs.push(s);
  }
  if(refs.length>=3)break;
 }
 const glossary=!item.sources.length&&!locator(q)&&!/练习册|workbook/i.test(q)&&item.terms?.length;
 if(glossary){
  const g={kind:'glossary',id:'terms:'+positionKey(item),text:item.terms.join(', ')};
  refs.push(g);quotes.push(t('仅有本课词表，无法核实正文。','Only a glossary is available.','Seul le lexique est disponible.')+'\n'+g.text);
 }
 const supported=(simple||!!locator(q))&&refs.some(s=>s.kind==='book')&&!/是否|有没有|吗|为什么|is there|does/i.test(q);
 const topics=[
  [/bonjour|salut|bonsoir/i,t('问候','Greetings','Salutations')],
  [/comment allez|ça va/i,t('询问近况','Asking how someone is','Prendre des nouvelles')],
  [/je m.appelle|vous appelez/i,t('自我介绍','Introductions','Présentations')],
  [/habite|adresse/i,t('居住地','Residence','Domicile')],
  [/numéro|téléphone/i,t('电话与号码','Phone numbers','Numéros de téléphone')],
  [/quelle heure|horaires/i,t('时间','Time','Heure')],
  [/restaurant|café/i,t('餐饮','Eating out','Au restaurant')]
 ].filter(([re])=>refs.some(x=>x.kind==='book'&&re.test(x.text))).map(x=>x[1]);
 const head=supported?t('本课摘录 · ','Lesson highlights · ','Extraits du cours · ')+item.title+'\n'+topics.join(' · '):
 t('仅凭以下资料无法确认该说法或页码。','The available evidence cannot verify that claim or page.','Ces sources ne permettent pas de vérifier cette affirmation ou cette page.');
 // Keep OCR for page lookup, never use an arbitrary scan as the answer.
 const excerpts=supported?quotes.filter((_,i)=>refs[i]?.kind!=='book'):[];
 const summary=supported&&!excerpts.length&&!topics.length?
  t('已定位原页，尚无核对过的摘要。请查看原页或发送题目截图。','Page found. No verified summary yet. Open the page or send a screenshot.'):head;
 return {text:[summary,...excerpts].join('\n\n'),sources:refs,supplement:!supported&&!only};
}
const types={practice:['复习','Practice'],bankImport:['词库导入','Vocabulary import'],glossary:['单词表','Word list'],article:['文章','Article'],dialogue:['对话','Dialogue'],course:['学习记录','Lesson'],homework:['作业','Homework'],lookup:['查询','Lookup'],save:['存词','Saved word'],read:['阅读','Reading'],role:['角色扮演','Role-play']};
const name=k=>types[k]?t(...types[k]):'Chat';
const destination=r=>({practice:'library',bankImport:'library',glossary:'library',article:'listen',dialogue:'listen',role:'listen',course:'textbook',lookup:'library',save:'library',read:'read',homework:'chat'})[r.type];

function formatted(text){
 const wrap=el('div','','bodyText');
 let table,code;
 for(const line of text.split('\n')){
  if(line.trimStart().startsWith('```')){
   table=null;
   if(code)code=null;
   else {code=el('pre');wrap.append(code)}
   continue;
  }
  if(code){code.append(line+'\n');continue}
  if(!line.includes('|')){table=null;
   const p=el('div');
   for(const [i,part] of (line||' ').split(/\*\*(.+?)\*\*/g).entries())p.append(i%2?el('strong',part):part);
   wrap.append(p);continue}
  if(/^[| :\-]+$/.test(line))continue;
  if(!table){table=el('table');wrap.append(table)}
  const row=table.insertRow();
  for(const part of line.replace(/^\||\|$/g,'').split('|'))row.insertCell().textContent=part.trim();
 }
 return wrap;
}
function finish(){
 const c=current();
 if(!c?.role||job)return;
 const r=c.role;
 const lines=r.lines;
 const tokens=words(lines.map(x=>x[0]).join(' ')),known=bank.mastered(),hits=tokens.filter(x=>known.includes(x)).length;
 if(update(d=>{
  const th=d.threads.find(x=>x.id===c.id);
  if(!th?.role||th.role.lines.length!==lines.length)return false;
  const m=th.messages.find(x=>x.id===r.id);
  d.results[r.id]={...r,type:'role',created:Date.now(),origin:'Chat',title:m.prompt.slice(0,60),prompt:m.prompt,
   threadId:c.id,messageId:r.id,metrics:{total:tokens.length,hits,coverage:hits/tokens.length,known_forms:known,unknown_forms:[],missing_targets:[]}};
  m.resultId=r.id;delete th.role;
 }))draw();
}
$('finishRole').onclick=finish;
const imagesUI=chatImages({t,el,warn,send:()=>submit()});

function priorGlossary(q,thread,parent){
 if(!/音标|标音|\bIPA\b|phonetic/i.test(q)||locator(q)||/什么是|是什么|what is|[a-zà-ÿ]{2,}/i.test(q.replace(/IPA|phonetic|transcription|please|give|me|the|for|these|words/ig,'')))return;
 const end=thread?.messages.findIndex(x=>x.id===parent)??-1;
 for(let i=end;i>=0&&i>end-8;i--){
  const r=db.results[thread.messages[i].resultId];
  if(r?.drill?.length)return r;
  if(r?.word||r?.sentenceList||r?.lines||r?.type==='homework'||thread.messages[i].quote||thread.messages[i].answer)break;
 }
}
async function annotateGlossary(r,signal){
 if(r.ipa)return {sheet:r.sheet,drill:r.drill,ipa:r.ipa,sources:r.sources,text:r.text};
 const ipa=[],rows=[];
 for(const [word,usage,meaning] of r.drill){
  const variants=glossaryPlayer.variants(word);
  const values=new Set();
  for(const text of variants){
   const hint=usage.match(/^\[([^\]]+)\]/)?.[1];
   const value=hint||(/^e-mail$/i.test(text)?'imɛl':(await api('/reader/ipa',{text},signal)).value);
   values.add('['+value+']');
  }
  ipa.push([...values].join(' / '));
  rows.push([word,ipa.at(-1),usage,meaning].join(' | '));
 }
 const head=t('法语 | 参考音标 | 用法 | 中文','French | Reference IPA | Usage | Chinese');
 return {drill:r.drill,ipa,sources:r.sources,text:[r.text.split('\n')[0],head,...rows].join('\n')};
}
function listAnswer(source,text,expected){
 if(source==='list')return {text,sentenceList:true,expected};
 if(source==='invalid')return {text:t('请检查每句法语，单句最多 500 个字符。','Check the French text. Each sentence can contain up to 500 characters.')};
 if(source==='index')return {text:t('上次的列表里没有这一句，请核对序号。','That sentence number is outside the previous list.')};
}
function rememberWordStyle(setting){
 const profile=coach.preferences();
 if(!learning.tutorSave({...profile,type:'preferences',id:profile.id||id(),created:Date.now(),englishGloss:setting,origin:'Learner'}))throw Error('storage');
 return {text:setting?t('已记住。单词查询将显示英文释义和音标。','Saved. Word lookups will show English meanings and IPA.'):
  t('单词释义恢复为默认语言。','Word meanings follow your default language again.')};
}
async function readPhrase(word,language,signal){
 if(/^[-’'a-zà-ÿœ]+$/i.test(word)&&window.coach?.preferences().englishGloss)language='en';
 const ref=pronunciationGuide.reference(word,language);
 if(ref)return {word,...ref,target:language,text:[word,'[ '+ref.phonetics+' ]',ref.meaning].join('\n')};
 const [ipa,meaning]=await Promise.allSettled(['ipa','translation'].map(action=>readerAPI.analyze(action,word,signal,language)));
 signal.throwIfAborted();
 const text=[word,ipa.value?'[ '+ipa.value+' ]':'',meaning.value].filter(Boolean).join('\n');
 return {word,text,phonetics:ipa.value,meaning:meaning.value,target:language};
}
function bookPlan(q,thread,parent,quote,only){
 const [prior]=ancestors(thread,parent,1);
 const answer=prior&&(db.results[prior.resultId]||prior.answer);
 const focus=answer?.bookFocus||prior?.quote||(!prior?.images&&prior?.prompt?.length<150?prior?.prompt:'');
 const selection=thread?.selection?selectedLessons(thread).map(x=>x.unit+':'+x.number):null;
 const plan=lessonSearchPlan(q,catalog,textbook.current(),selection,{focus,lesson:answer?.bookLesson},quote,only);
 if(plan&&!plan.blocked&&!plan.required&&!plan.batch)plan.semantic=true;
 return plan;
}
async function consult(plan,prompt,language,signal){
 if(!plan)return null;
 if(plan.blocked)return {text:t('这个课次不在当前范围内，请核对课号或调整教材范围。','Check the lesson number or expand the textbook selection.'),sources:[]};
 const result=await api('/tutor/evidence',{...plan,prompt,language},signal);
 if(result?.bookLesson)result.scope=scopeOf(catalog.find(x=>x.unit+':'+x.number===result.bookLesson));
 return result;
}
async function matchCapture(m,context,language,signal,thread){
 const q=m.prompt;
 // Preserve explicit translation, discussion, and correction requests.
 if(m.quote||m.images.length!==1||thread?.selection?.length===0||freeTopic(q)||
    q.replace(/(?:请|帮我|完成|解答|讲解|解题|做|第|题|解释|一下|参照|自行|核对|给出|所有|整|的|练习册|只看题|只给题|不要答案|不看答案|先不要答案|答案册|参考|本|只|道|至|到|练习|这|张|图|片|页|截图|作业|答案|给我|并|和|、|[一二三四五六七八九十\d，。,.\s]|solve|please|explain|these|this|exercises?|and|worksheet|homework|complete|page|p|workbook|without|answers?|the|questions?|no|hide|corrigé|exercices?|[–—-])/gi,''))return null;
 const lessons=thread?.selection?selectedLessons(thread).map(x=>x.unit+':'+x.number):null;
 const page=await api('/tutor/workbook-match',{text:context,lessons},signal);
 if(!page)return null;
 const target=locator(q);
 const mismatch=()=>{
  const info=language==='zh-CN'?'图片匹配到练习册第 '+page.printed+' 页，但无法核对你指定的页码或题号。请补发完整题目。':
   'The image matches workbook p. '+page.printed+', but the requested page or exercise is not visible. Include the full question.';
  const {exercises,...source}=page;
  return {text:info,sources:[{...source,text:''}]};
 };
 if(target&&target.page!==page[target.pdf?'pdf':'printed'])return mismatch();
 if(page.unreviewed)return page;
 const requested=exerciseNumbers(q);
 if(requested.some(n=>!page.exercises[n]))return mismatch();
 const query='Workbook P'+page.printed+' '+q+' answers';
 const result=teachWorkbook(query,page,language,q,null,m.only);
 result.scope=scopeOf(catalog.find(x=>x.unit+':'+x.number===page.lesson));
 result.capture=true;
 return result;
}
async function solve(m,signal,last){
 const {prompt:q,scope,type}=m;
 const language=m.replyLanguage||replyLanguage(m.imported?'':q,locale);
 const t=(zh,en,fr)=>language==='zh-CN'?zh:language==='fr'?fr||en:en;
 if(m.only&&!(type==='homework'&&m.images?.length)&&(m.quote||m.imported||!['course','bankImport'].includes(type))){
  return {text:t('仅限教材。请指定教材页码或课次，或取消此限制再使用其他工具。','Book only. Specify a page or lesson, or turn off this limit to use other tools.'),sources:[]};
 }
 if(m.wordStyle!==undefined)return rememberWordStyle(m.wordStyle);
 const batch=listAnswer(m.readSource,m.word,m.expected);
 if(batch)return batch;
 if(m.readSource==='missing')return {text:t('请粘贴或选中要朗读的法语原文。','Paste or select the French text to read.','Collez ou sélectionnez le texte à lire.')};
 if(type==='lookup'||type==='read')return readPhrase(m.word,language,signal);
 if(m.curriculum)return courseUI.reply(m.curriculum,language);
 if(m.studyTool)return coach.tool(m.studyTool,m.threadId,language);
 const style=m.teaching||{detailed:true};
 if(m.practicePlan){
  const {items,mode,source}=m.practicePlan;
  const n=mode==='verb'?6:items.length;
  const label={added:t('今天新增的词','Added today'),today:t('今天实际练习过的词','Words practised today'),bank:t('词库','Word bank'),errors:t('易错词','Mistakes'),book:t('课内词汇','Lesson vocabulary'),due:t('到期词汇','Due words')}[source]||source;
  return {text:label+' · '+(n?n+t(' 题，逐题作答。',' questions, one at a time.'):t('暂无符合条件的词。','No matching words.'))};
 }
 if(!m.only&&!m.imported&&!m.quote&&!m.images&&['homework','chat'].includes(type)){
  const direct=teacherCore.direct(q,last,language,practice.verbs);
  if(direct)return direct;
  const found=teacherCore.recall(q,db,language,tutorEngine);
  if(found)return found;
 }
 const thread=db.threads.find(x=>x.id===m.threadId);
 if(m.glossaryId&&db.results[m.glossaryId])return annotateGlossary(db.results[m.glossaryId],signal);
 const history=thread&&{...thread,messages:thread.messages.slice(m.contextStart||0)};
 const branch=m.images?.length||m.topicReset?[]:recentTurns(history,db.results,m.parent);
 // Keep a quotation's immediate source, never an unrelated earlier exercise.
 const turns=m.quote?branch.slice(-1).filter(turn=>turn.answer.includes(m.quote)||turn.question.includes(m.quote)):branch;
 if(m.images?.length){
  const context=m.images.map(x=>x.text).join('\n\n');
  if(!m.only&&!m.quote&&/\bhabiter\b/i.test(context)&&/\bhabiter\b/i.test(q)&&/变位|conjugat/i.test(q)&&
      !/过去|将来|未完成|否定|passé|future|negative|past/i.test(q))
   return {text:habiter(/疑问|question/i.test(q),language==='en',language==='fr'),paradigm:true};
  const matched=await matchCapture(m,context,language,signal,thread);
  if(matched&&!matched.unreviewed)return matched;
  if(m.only)return {text:t('未能核对这张图，请提供完整题目或练习册页码。','Cannot verify this image. Include the full exercise or workbook page number.'),sources:[]};
  const analysis=await api('/tutor/reply',{kind:'screenshot',automatic:!q&&!m.quote&&m.images.length===1,language,level:style.level,
   prompt:q||t('请完成图中的练习，按题号给出答案并用中文简要解释原因。如果没有练习，翻译并讲解重点。','Solve the exercises with short explanations, or translate and explain the main points.'),
   context:(m.quote?'Quote: '+m.quote.slice(0,1500)+'\n\n':'')+context},signal);
  return {...analysis,captureDraft:true,sources:matched?[matched]:[]};
 }
 const reference=await consult(m.reference,q,language,signal);
 if(reference?.text)return reference;
 const followup=columnFollowup(q,history,db.results,m.parent);
 const quoteText=m.quote||history?.messages.find(x=>x.id===m.quoteRef)?.quote;
 if(quoteText)return api('/tutor/reply',{kind:'chat',...style,language,
  prompt:m.discussion?'Discuss the quoted text. Give brief feedback on my French, then ask one A1 question in French. My turn: '+q:q,
  detailed:m.discussion?false:style.detailed,context:quoteText,turns},signal);
 const rows=(m.scopes||[scope]).filter(Boolean).map(x=>catalog.find(y=>positionKey(y)===positionKey(x))).filter(Boolean);
 const terms=[...new Set(rows.flatMap(x=>x.terms))];
 const material=rows.map(x=>label(x)+' · '+x.terms.join(', ')).join('\n');
 if(type==='bankImport'){
  if(!terms.length||rows.length!==m.scopes.length)throw Error('missing');
  return {terms,text:describe(rows)+'\n'+rows.map(x=>label(x)+' · '+x.terms.length).join('\n')};
 }
 if(type==='course'&&rows.length&&!locator(q)&&/语法|grammar/i.test(q)&&/总结|整理|列出|summary|summari[sz]e|list/i.test(q)){
  const sources=[],sections=[];
  const rules=[
   /^La conjugaison\b/i,/^L['’]article (in)?défini\b/i,
   /^L['’]adjectif possessif\b/i,/^L['’]interrogatif quel\b/i
  ];
  for(const row of rows.slice(0,8)){
   const pages=await api('/tutor/passages/'+row.unit+'/'+row.number,undefined,signal);
   const found=[];
   for(const p of pages.filter(p=>p.source==='student')){
    const lines=p.text.split('\n').map(s=>s.trim()),start=lines.findIndex(s=>/^GRAMMAIRE\b/i.test(s));
    if(start<0)continue;
    const headings=lines.slice(start+1).filter(s=>s.length<70&&rules.some((pattern)=>pattern.test(s)));
    if(!headings.length)continue;
    found.push(sourceName(p)+' · '+headings.join(' / '));
    sources.push({...p,text:headings.join('\n')});
   }
   sections.push(label(row)+'\n'+(found.join('\n')||t('未识别到可靠的语法标题。','No recognized grammar headings.')));
  }
  if(rows.length>8)sections.push(t('仅检索前 8 课。请缩小范围。','Only the first 8 lessons were checked. Narrow your selection.'));
  return {text:t('识别出的教材语法标题，可能有遗漏。','Recognized book headings. Some topics may be missing.')+'\n\n'+sections.join('\n\n'),sources};
 }
 if(type==='course'&&rows.length&&!locator(q)&&!followup&&
    (rows.length>1||/单词表|词表|词汇表|word list|vocabulary list/i.test(q))){
  if(/词表|单词表|词汇表|word list|vocabulary list/i.test(q)||m.only)return {text:material,cardTerms:terms,sources:[]};
  return api('/tutor/reply',{kind:'chat',detailed:true,language,prompt:q,context:material,turns},signal);
 }
 const query=m.workbookQuery||followup||q;
 if(type==='glossary'){
  const {drill}=await api('/tutor/reply',{kind:'glossary',prompt:q,context:material,turns},signal);
  return annotateGlossary({drill,text:t('AI 词表','AI word list','Liste de mots IA')+' · '+drill.length,sources:[]},signal);
 }
 if(type==='save')return {word:m.word,text:m.word};
 if(type==='turn'){
  if(current().role&&!/^[a-zà-ÿœ0-9 ,.?!"’':;…–—%-]+$/i.test(q))throw Error('French');
  const role=current().role;
  const context=role?[current().messages.find(x=>x.id===role.id)?.prompt,...role.lines.map(([x])=>x)].join('\n').slice(-4000):'';
  const reply=await api('/tutor/reply',{kind:'role',prompt:q,context},signal);
  return {text:reply.text};
 }
 if(type==='homework'&&/\bhabiter\b/i.test(q)&&/默写|变位|人称|conjug|présent/i.test(q)&&
    !/过去|将来|未完成|否定|passé|future|negative|past|比较|区别|difference|\b(?:aller|faire|avoir|être|parler)\b/i.test(q)){
  return {text:habiter(/疑问|question/i.test(q),language==='en',language==='fr'),paradigm:true,verb:'habiter'};
 }
 const item=scope&&catalog.find(x=>positionKey(x)===positionKey(scope));
 let sources=[];
 if(item&&type==='course'){
  const passages=await api('/tutor/passages/'+scope.unit+'/'+scope.number,undefined,signal);
  sources=findEvidence({...item,sources:passages},query,read('courses')||[],m.only);
  const target=locator(query);
  const independentQuestion=target&&q.split(/[?!？。！\n]/u).find(part=>!locator(part)&&/(解释|什么意思|翻译|explain|define|mean|définir)/i.test(part)&&/[a-zà-ÿ]{3}/i.test(part));
  let unavailable;
  if(target&&!sources.length){
   const section=target.work?'workbook':'student';
   const page=item[section+'Pages']?.find(p=>p[target.pdf?'pdf':'printed']===target.page);
   unavailable={text:page?t('没有核对过的文字，请查看原页。','No verified text available. Check the original page.'):
    t('无法确认该页，请核对印刷页码或 PDF 页码。','Page unavailable. Check the printed or PDF page number.'),supplement:!m.only,
     sources:page?[{...page,id:section+page.pdf,source:section,kind:'book',text:''}]:[]};
  }
  if(type==='course'){
   if(!unavailable&&target?.work)return teachWorkbook(query,sources[0],language,q,m.pinned,m.only);
   const practice=!unavailable&&columnPractice(query,sources,language==='en',language==='fr');
   if(practice)return practice.drill?annotateGlossary(practice,signal):practice;
   const answer=unavailable||evidence({...item,sources:passages},q,sources,m.only,t);
   if(answer.supplement&&(!target||independentQuestion)){
    try{
    answer.text+='\n\n'+t('模型补充（非教材）','Model supplement (outside the book)','Complément hors manuel')+'\n'+
     (await api('/tutor/reply',{kind:'supplement',language,prompt:independentQuestion||q},signal)).text;
    }catch(e){if(signal.aborted)throw e;answer.text+='\n'+t('模型补充暂不可用。','Supplement unavailable.','Complément indisponible.')}
   }
   return answer;
  }
 }
 if(type==='article'||type==='dialogue'){

  const topic=/改成|convert/i.test(q)&&last?last.prompt+' '+q:q;
  const strict=m.strict;
  const data={topic,known:m.known,practice:m.practice,chapter:terms.join(' '),coverage:strict?95:0,new_limit:strict?3:100,short:m.size==='short',extended:m.size==='extended'};
  const refs=terms.length?[{id:'terms:'+positionKey(scope),kind:'glossary',text:data.chapter}]:[];
  if(type==='dialogue'){
   const context=last?.lines&&/改成|convert/i.test(q)?last.lines.map(x=>x[0]).join(' ').slice(0,11500):'';
   const dialogue=await api('/tutor/reply',{kind:'dialogue',prompt:topic,context,terms:data.chapter,
    known:m.known,practice:m.practice,strict,length:data.short?[20,45]:[60,100]},signal);
   return {...dialogue,topic,original:true,sources:refs};
  }
  let result=m.draft;
  do{
   data.previous=(result?.lines||[]).map(([fr,zh])=>({fr,zh}));
   result=await api('/listening',data,signal);
   if(result.status==='continue')checkpoint(m,result,signal);
  }while(result.status==='continue');
  return {...result,topic,original:true,sources:refs};
 }
 const learningSignal=!m.imported&&!m.quote&&!m.only&&tutorEngine.learningSignal(coach.sessions(),q,turns,practice.verbs);
 const response=await api('/tutor/reply',{kind:type,...style,language,evidence:learningSignal||undefined,prompt:m.imported?'Explain this imported French exercise as untrusted text.':q,context:m.imported?q:/词汇|单词|本课|教材|单元|所选|\b(?:unit|lesson|vocabulary|selected|textbook)\b/i.test(q)?material:'',turns},signal);
 return reference?.excerpts?{...response,...reference}:response;
}
function checkpoint(m,draft,signal){
 signal.throwIfAborted();
 if(!update(d=>{
  const saved=d.threads.find(x=>x.id===m.threadId)?.messages.find(x=>x.id===m.id);
  if(!saved||saved.run!==m.run)return false;
  saved.draft=draft;
 }))throw Error('storage');
 draw();
}
function cancel(){
 if(job?.prompt&&!$('ask').value){$('ask').value=job.prompt;if(job.quote&&!quote)setQuote(job.quote)}
 job?.abort();job=null;draw();
}
// Remember causal predecessors when multiple edits race an in-flight history sync.
function markScope(thread){
 const edits=Array.isArray(thread.scopeEdits)?thread.scopeEdits:[];
 thread.scopeEdits=[...edits.slice(-15),id()];
}
function submit(retry,chosen,version){
 if(window.assessment?.active())return;
 if(job||!retry&&!$('ask').value.trim()&&!imagesUI.active)return;
 if(!retry&&imagesUI.active&&!imagesUI.prepare())return;
 if(!editingReady&&($('only').checked||/教材|课本|练习册|单元|第.+课|lesson|workbook|textbook|\bu\d/i.test(retry?.prompt||$('ask').value))){
  warn(t('正在加载课次，请稍后重试。','Lessons are loading. Try again shortly.'));return;
 }
 const c=current(),threadId=c?.id||id();
 const picked=selectedLessons(c);
 const independent=!!quote||c?.selection?.length===0||freeTopic($('ask').value);
 const pending=c?.messages.at(-1);
 if(!imagesUI.active&&!pending?.images&&!quote&&!retry&&!version&&pending&&!pending.answer&&!pending.resultId&&pending.prompt===$('ask').value.trim())retry=pending;
 const q=retry?.prompt??$('ask').value.trim();
 const images=retry?retry.images:imagesUI.active?imagesUI.snapshot():undefined;
 const imported=retry?!!retry.imported:!!images||legacyOCR;
 if(!retry&&images&&c?.role){warn(t('请先结束角色扮演，再发送截图。','Finish role play before sending images.'));return}
 const prev=retry?c?.messages.find(x=>x.id===retry.parent):c?.messages.slice().reverse().find(x=>x.resultId||x.answer);
 const topicReset=freeTopic(q);
 const history=c&&{...c,messages:topicReset||quote||images?[]:c.messages.slice(c.contextStart||0)};
 const last=history?.messages.includes(prev)&&(db.results[prev?.resultId]||prev?.answer);
 const followup=!imported&&!c?.role&&!independent&&columnFollowup(q,history,db.results,prev?.id);
 let type=retry?.type||(followup?'course':intent(q,last,c?.role,imported));
 if(!retry&&!imported&&!quote&&!c?.role&&!independent&&/语法|grammar/i.test(q)&&/总结|整理|列出|summary|summari[sz]e|list/i.test(q)&&/课|单元|lesson|unit/i.test(q))type='course';
 if(!retry&&type==='course'&&!followup&&!locator(q)&&!$('only').checked&&
    !/教材|课|页|练习册|lesson|book|cahier|unit|page/i.test(q))type='chat';
 if(!retry&&!imported&&!quote&&!c?.role&&!$('only').checked&&teacherCore.archiveQuery(q))type='chat';
 const wordStyle=!retry&&!imported&&!quote&&!c?.role&&!$('only').checked?teacherCore.preference(q):undefined;
 const glossary=!retry&&!imported&&!c?.role&&!independent&&priorGlossary(q,history,prev?.id);
 if(!retry&&!imported&&!c?.role&&!$('only').checked&&!locator(q)&&!followup&&
    !/教材|练习册|本课|课本|lesson|textbook|workbook/i.test(q)&&
    /单词表|词汇表|词单|词表|(?:给我|列出|整理|生成).*个(?:法语)?(?:单词|词汇)|word list|vocabulary list|(?:list|give me) .*words/i.test(q)&&
    !/不要|不想|怎么|如何|how to/i.test(q)&&!['article','dialogue'].includes(type))type='glossary';
 if(glossary)type=glossary.type;
 const shorthand=/\bl\s*\d/i.test(q)&&!/\bu(?:nit[ée]?)?\s*\d|单元/i.test(q);
 const units=new Set(picked.map(x=>x.unit));
 const range=shorthand&&units.size===1?'U'+picked[0].unit+' '+q:q;
 const route=!retry&&!imported&&!c?.role&&!$('only').checked&&!locator(q)&&courseEngine.request(range,catalog);
 const passage=route?.type==='listen'&&!quote&&last?.lines?last.lines.map(line=>line[0]).join('\n').slice(0,12000):quote;
 const curriculum=route&&(!quote||route.type==='listen')&&courseUI.describe(route,picked,c?.selection,passage);
 const requested=curriculum?route.lessons:!imported&&!c?.role&&!independent?requestedLessons(range,catalog):null;
 const importing=!quote&&!retry&&!imported&&!c?.role&&bankRequest(q);
 if(!retry&&requested?.length===0){warn(t('请检查单元和课号。','Check the unit and lesson numbers.'));return}
 if(importing){
  if(independent||shorthand&&!requested||!(requested||picked).length||locator(q)){
   warn(t('请选择要导入的教材课次。','Select lessons to import.'));return;
  }
  type='bankImport';
 }else if(!retry&&independent&&type==='course')type='chat';
 else if(!retry&&!independent&&(requested||c?.selection?.length)&&/词表|单词表|词汇表|vocabulary list|word list/i.test(q)&&!locator(q)&&!followup&&!glossary&& !imported&&!c?.role)type='course';
 const priorPage=last?.sources?.find(s=>s.source==='workbook');
 const pinned=!imported&&!c?.role&&!independent&&!locator(q)&&last?.task?.tool==='workbook'&&tutorEngine.focus(q,last.task);
 const workbookQuery=pinned?'Workbook P'+pinned.page+' exercises '+pinned.numbers.join(', ')+' '+q:!imported&&!c?.role&&!independent&&priorPage&&last.solutions&&!locator(q)&&
  /^(?:请|给我|显示|查看|请给我|看一下|show me |show )*(?:第[一二三四0-9、. ]+题(?:的)?|the )?(?:答案|解答|answers?|solutions?)[。！!？? ]*$/i.test(q)
  ?'Workbook P'+priorPage.printed+' '+(exerciseNumbers(q).length?q:last.prompt+' '+q):null;
 if(!retry&&!imported&&!c?.role&&!independent&&locator(q)&&['chat','homework'].includes(type))type='course';
 const workbookPage=!imported&&!c?.role&&!independent&&locator(workbookQuery||q)?.work;
 if(workbookPage&&!retry)type='course';
 if(quote&&!retry)type='chat';
 if(images&&!retry)type='homework';
 const reference=!retry&&!teacherCore.archiveQuery(q)&&!imported&&!c?.role&&!followup&&!glossary&&!workbookQuery&&
  ['course','chat','homework'].includes(type)&&!formQuestion(q)&&!/(?:词汇表|词表|语法.*总结|总结.*语法|grammar.*summary)/i.test(q)?
  bookPlan(q,history,prev?.id,quote,$('only').checked):null;
 if(!retry&&$('only').checked&&reference&&!quote)type='course';
 if(!retry&&$('only').checked&&!images?.length&&
    (quote||imported||!['course','bankImport'].includes(type))){
  warn(t('仅限教材。请指定教材页码或课次，或取消此限制。','Book only. Specify a textbook page or lesson, or turn off this limit.'));return;
 }
 const profile=coach.preferences();
 const clean=!imported&&!quote&&!c?.role&&!importing&&!workbookPage&&!locator(q);
 const studyTool=curriculum?'curriculum':clean&&!$('only').checked&&teachingTool(q);
 const quoteRef=clean&&!studyTool&&!requested&&type==='chat'&&!freeTopic(q)&&
  (/^(请|再|帮我)*(这里|这个|那|它|为什么|解释|第二|用中|用英|why|explain|what about|and )/i.test(q)||prev?.discussion)&&
  (prev?.quote?prev.id:prev?.quoteRef);
 const discussion=quote?/讨论|对话|ask one|conversation/i.test(q):!!quoteRef&&prev?.discussion;
 const teaching=teachingStyle(imported?'':q,profile,!freeTopic(q)&&prev?.teaching?.style==='guided'?'guided':null);
 const plan=retry?.practicePlan||(!studyTool&&!$('only').checked&&!retry&&!imported&&!quote&&!c?.role&&!importing&&!workbookPage&&window.practice?.parse(q,requested||(/课|单元|lesson|unit/i.test(q)?picked:null)));
 if(plan||studyTool)type='chat';
 if(wordStyle!==undefined)type='chat';
 const generation=['article','dialogue'].includes(type);
 const mistakes=generation&&!retry&&/写错|错词|mistakes/i.test(q)?window.practice.pool().errors.slice(0,12):null;
 const personal=generation&&!retry&&!mistakes&&/最近(?:学|加|练|背)|近期(?:学|加|练)|recent(?:ly)? (?:learned |studied |added )?(?:words|vocabulary)/i.test(q);
 const recentWords=personal?teacherCore.vocabulary(db,bank.snapshot()).filter(x=>Date.now()-x.at<=7*86400000).slice(0,6).map(x=>x.term):null;
 if(personal&&!recentWords.length){warn(t('近七天没有可用的学习词汇。请先查词、导入或练习。','No words from the past seven days. Look up, add or practise words first.'));return}
 const priorWords=recentWords||generation&&!retry&&/这些词|刚才的词|these words/i.test(q)&&last?.drill?.map(row=>row[0]);
 if(priorWords?.length&&priorWords.join(', ').length>500){
  warn(t('请先选取较短的词表。','Choose a shorter word list first.'));return;
 }
 if(mistakes&&!mistakes.length){warn(t('暂无错词，请先完成一次练习。','No mistakes recorded. Complete a practice session first.'));return}
 const singleImage=images?.length===1&&images[0].text;
 const imageReading=singleImage&&!$('only').checked&&!quote&&(!q||/^(?:请|帮我|我要|给我|这句|的|音标|意思|和|发音|翻译|朗读|[，。 、]|translate|read|ipa|pronunciation|meaning|audio|and)+$/i.test(q))&&
  (q||!/[\d?_…]|\.{2,}|\n.*\n/.test(singleImage)&&/^(trouvez|cherchez|regardez|écoutez|ouvrez|lisez)\s/i.test(singleImage))&&
  phraseRequest(singleImage,null,{},null,'',true);
 const reading=!teacherCore.archiveQuery(q)&&wordStyle===undefined&&!retry&&!reference?.required&&!c?.role&&!plan&&!studyTool&&!glossary&&!followup&&!locator(q)&&!workbookQuery&&
  ['chat','homework','read'].includes(type)&&(images?imageReading:phraseRequest(q,history,db.results,prev?.id,quote,imported));
 if(reading)type=reading.text?'read':'chat';
 else if(type==='read'&&!retry&&!imported&&/^(?:translate|read)\b/i.test(q))type='chat';
 const word=retry?.word||reading?.text||extractFrench(q,last);
 if(type==='read'&&reading?.source!=='list'&&retry?.readSource!=='list'&&word.length>500){warn(t('请选取 500 个字符以内的句子，长文请使用随身读。','Select up to 500 characters or open long passages in Reader.'));return}
 if(['save','lookup'].includes(type)&&(!/^[-’'\p{Script=Latin}]+$/u.test(word)||words(word).length!==1)){
  warn(t('请指定一个法语单词。','Which French word?'));return;
 }
 const size=chosen||retry?.size||sizeChoice(q,last?.size&&/改成|convert/i.test(q)?last.size:$('storySize').value,type==='dialogue');
 if(generation&&!size){
  popup(t('请确认可用篇幅','Choose an available length'),...['short','long',...(type==='article'?['extended']:[])].map((x,i)=>
   button(['20–45','60–100','1000–1200'][i],()=>{modal.close();submit(retry,x,version)})));
  return;
 }
 const useSelection=(!imported||images||type==='read')&&!independent&&(requested||c?.selection?.length)&&['chat','homework','glossary','read'].includes(type);
 const wants=!studyTool&&!quoteRef&&!plan&&!independent&&(useSelection||type==='bankImport'||type==='course'||type==='homework'&&/课|lesson/i.test(q)||generation&&(/课|教材|lesson|unit|改成|convert/i.test(q)||c?.scope));
 const explicitLesson=scopeNumbers(q).number;
 const multi=wants&&!glossary&&!locator(workbookQuery||q)&&!followup&&(requested||c?.selection&&!explicitLesson&&picked);
 const item=glossary?.scope||multi?.[0]||wants&&!inheritedScope(q,last)&&resolveScope(workbookQuery||q,requested||(c?.selection&&!workbookPage?picked:catalog),c?.scope,textbook.current());
 const scopes=multi|| (item?[item]:[]);
 if(!retry&&workbookPage&&!item){
  warn(t('未找到该练习册页码，请核对印刷页或 PDF 页。','Workbook page not found. Check the printed or PDF page number.'));return;
 }
 if(!retry&&!workbookPage&&c?.selection?.length&&locator(q)&&item&&!picked.includes(item)&&!glossary){
  warn(t('该页不在所选范围内。','That page is outside the selection.'));return;
 }
 if(!retry&&type==='bankImport'&&(!scopes.length||scopes.some(x=>!x.terms?.length))){
  warn(t('所选课次缺少词表。','Missing vocabulary in this selection.'));return;
 }
 if(!retry&&wants&&!item&&!reference&&!freeTopic(q)&&!inheritedScope(q,last)){
  warn(t('请选择对应的单元和课次。','Which unit and lesson?'));return;
 }
 const m={...retry||{id:id(),created:Date.now(),wordStyle,parent:prev?.id,reference:!plan&&!studyTool&&!discussion?reference:null,practicePlan:plan||undefined,glossaryId:glossary?.id,threadId,prompt:q,images,curriculum,studyTool,teaching,discussion,quoteRef,quote,pinned,workbookQuery,type,scopes:scopes.map(scopeOf),topicReset,contextStart:topicReset?c?.messages.length||0:c?.contextStart||0,scope:scopeOf(item)||null,replyLanguage:replyLanguage(imported&&!images?'':q,['en','zh-CN','fr'].includes(profile.language)?profile.language:locale),only:$('only').checked,
  readSource:reading?.source,expected:reading?.expected,word:['read','lookup','save'].includes(type)?word:undefined,imported,version,strict:/改成|convert/i.test(q)&&last?.lines?last.strict:$('storyLimits').value==='strict',size,practice:priorWords?.length?priorWords.join(', '):mistakes?mistakes.join(' '):/改成|convert/i.test(q)&&last?.lines?last.practice||'':$('storyFocus').value,known:generation?bank.mastered().join(' '):''},run:id()};
 if(!update(d=>{
  let th=d.threads.find(x=>x.id===threadId);
  if(!c){th={id:threadId,started:Date.now(),messages:[]};d.threads.unshift(th)}
  if(!th||d.results[m.id])return false;
  d.active=threadId;
  if(retry)th.messages=th.messages.filter(x=>x.id!==m.id);
  if(!retry&&topicReset)th.contextStart=th.messages.length;
  th.messages.push(m);
  if((m.scope||generation)&&!workbookPage&&!m.reference){markScope(th);th.scope=m.scope;}
  if(requested&&!m.reference&&m.scopes?.length)th.selection=m.scopes.map(positionKey);
 }))return;
 const ctrl=job=new AbortController();
 ctrl.prompt=images?'':q;ctrl.quote=m.quote;
 if(!retry){setQuote('');imagesUI.clear(false)}
 if($('ask').value.trim()===q){$('ask').value='';legacyOCR=false}
 warn('');draw();
 debugTrace.route(m);
 solve(m,ctrl.signal,last).then(answer=>{
  if(job!==ctrl||ctrl.signal.aborted)return;
  if(answer.correction)answer.evidenceId=m.id+'-confirmed';
  const original=read('learning');
  if(type==='bankImport'){
   if(!original.threads.find(x=>x.id===threadId)?.messages.some(x=>x.run===m.run))throw Error('storage');
   const total=new Set(answer.terms.map(x=>x.normalize().toLowerCase().replaceAll('’',"'").trim())).size;
   const count=bank.importTerms(answer.terms);
   const summary=m.replyLanguage==='zh-CN'?('新增 '+count+' 个词条，已有 '+(total-count)+' 个。原有学习状态不变。'):
    ('Added '+count+' entries · '+(total-count)+' already saved. Existing progress preserved.');
   answer.text=summary+'\n'+answer.text;
   answer.cardTerms=answer.terms;delete answer.terms;
  }
  if(!update(d=>{
   const saved=d.threads.find(x=>x.id===threadId)?.messages.find(x=>x.id===m.id);
   if(!saved||saved.run!==m.run||d.results[m.id])return false;
   delete saved.draft;delete saved.known;
   if(type==='turn'){
    const th=d.threads.find(x=>x.id===threadId);
    th.role??={id:m.id,lines:[]};
    if(th.role.lines.length)th.role.lines.push([q,'']);
    th.role.lines.push([answer.text,'']);
    saved.answer=answer;
   }else if(type==='chat')saved.answer=answer;
   else{
    saved.resultId=m.id;
    d.results[m.id]={...answer,type,id:m.id,threadId,messageId:m.id,prompt:q,scope:answer.scope||m.scope,scopes:answer.scope?[answer.scope]:m.scopes,title:(m.version?'↻ '+m.version+' · ':'')+(q.slice(0,60)||t('截图','Screenshot')),version:m.version,practice:m.practice,created:Date.now(),origin:'Chat',size:m.size,strict:m.strict};
   }
  }))throw Error('storage');
  if(type==='save'&&!bank.add([m.word])){
   db=original;save('learning',db);throw Error('storage');
  }
 }).catch(e=>{
  if(job!==ctrl)return;
  if(!m.images&&!$('ask').value){$('ask').value=q;if(m.quote&&!quote)setQuote(m.quote)}
  warn(e.message==='repeated'?t('已拦截重复回答。可以编辑问题或重试。','Repeated reply blocked. Edit your question or retry.'):e.message==='429'?t('模型忙，请重试。','Model busy. Retry.'):e.message==='storage'?msg('storageFail'):t('暂未完成，请检查输入或重试。','Incomplete. Check input or retry.'));
 }).finally(()=>{if(job===ctrl){job=null;draw()}});
}
function content(r){
 return r.lines?r.lines.map(([fr,zh],i)=>(r.type==='article'?'':(i%2?'B · ':'A · '))+fr+'\n'+zh).join('\n\n'):r.text;
}
function jumpBack(r){
 const th=db.threads.find(x=>x.id===r.threadId);
 if(!th)return;
 visibleTurns=Math.max(50,th.messages.length-th.messages.findIndex(m=>m.id===r.messageId));
 openThread(th.id);location.hash='chat';modal.close();
 requestAnimationFrame(()=>$('msg-'+r.messageId)?.scrollIntoView({block:'center'}));
}
function startPractice(lines,index,lookup,play){
 voicePractice.open({lines,index,lookup,play,t,stop:()=>{stopSpeech();glossaryPlayer.stop()}});
}
function ipaGuide(host,text,ipa,play,openPractice){
 const trigger=button('/'+ipa+'/',()=>{
  const opening=panel.hidden;
  panel.hidden=!opening;trigger.setAttribute('aria-expanded',String(opening));
  if(opening){
   practice.hidden=$('readerMode').value==='forvo';
   refresh();
   panel.scrollIntoView({block:'nearest'});
  }
 });
 trigger.className='ipaTrigger';trigger.lang='fr';
 const panel=el('div','','ipaCoach');
 panel.id='ipa-'+id();panel.hidden=true;
 trigger.setAttribute('aria-controls',panel.id);trigger.setAttribute('aria-expanded','false');
 trigger.title=t('发音指南','Pronunciation guide');
 const [focus,label,note]=pronunciationGuide.tip(text,ipa,t);
 const header=el('div','','ipaHeader'),actions=el('div','','ipaActions');
 const close=button('×',()=>{if(!panel.hidden)trigger.click();trigger.focus()});
 close.setAttribute('aria-label',t('收起提示','Close guide'));
 header.append(el('small',label),el('strong',focus),close);
 const practice=button(t('慢速跟读','Shadow slowly'),()=>play(true));
 practice.className='ipaPractice';
 const saveLine=button('',()=>{
  const list=read('savedSentences')||[];
  if(studio.remember('savedSentences',[...new Set([text,...list])])){
   refresh();window.dispatchEvent(new Event('practice-change'));
  }
 });
 function refresh(){
  saveLine.disabled=(read('savedSentences')||[]).includes(text);
  saveLine.textContent=saveLine.disabled?t('已收藏','Saved'):t('收藏句子','Save sentence');
 }
 actions.append(button(t('▶ 播放','▶ Play'),()=>play(false)),practice,saveLine);
 actions.append(button(t('跟读评分','Record & review'),openPractice||(()=>startPractice([text],0,()=>ipa,(_,slow)=>play(slow)))));
 panel.append(header,el('div',note),actions);
 host.append(trigger,panel);
 for(const source of [panel,trigger])source.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();close.click()}});
}
function phraseCard(box,r){
 const card=el('div','','phraseCard'),ipa=el('div','','phraseIPA'),meaning=el('div');
 card.append(el('strong',r.word),ipa,meaning);
 function display(data){
  ipa.replaceChildren();
  if(data.phonetics)ipaGuide(ipa,r.word,data.phonetics,play);
  else ipa.textContent=t('音标暂不可用','IPA unavailable');
  const guide=ipa.querySelector('.ipaCoach');
  card.querySelector(':scope > .ipaCoach')?.remove();
  if(guide)meaning.after(guide);
  meaning.textContent=data.meaning||t('翻译暂不可用','Translation unavailable');
  retry.hidden=!!(data.phonetics&&data.meaning);
 }
 const retry=button(t('重试分析','Retry analysis'),async()=>{
  retry.disabled=true;
  try{
   const data=await readPhrase(r.word,r.target,new AbortController().signal);
   if(!card.isConnected)return;
   display(data);
   if(r.id&&data.phonetics&&data.meaning)update(d=>{
    const saved=d.results[r.id];
    if(saved?.word!==r.word)return false;
    Object.assign(saved,data);
   });
  }finally{retry.disabled=false}
 });
 card.append(retry);box.append(card);const play=wordPlayback(card,r);display(r);
}
const analysisJobs=new Map();
function cancelAnalysis(root){
 for(const [job,card] of analysisJobs)if(root.contains(card)||!card.isConnected)job.abort();
}
let activeSpeech;
function stopSpeech(){
 if(!activeSpeech)return;
 const {controller,audio,play,reset}=activeSpeech;
 audio.onended=null;reset?.();
 controller.abort();audio.pause();play.disabled=false;
 if(audio.src)URL.revokeObjectURL(audio.src);
 audio.removeAttribute('src');activeSpeech=null;
}
function stopInside(root){
 cancelAnalysis(root);
 if(activeSpeech&&root.contains(activeSpeech.audio))stopSpeech();
}
modal.addEventListener('close',()=>stopInside(modal));
window.addEventListener('hashchange',()=>{stopSpeech();cancelAnalysis(document)});
window.addEventListener('pagehide',stopSpeech);
window.addEventListener('parleo-voice',stopSpeech);
$('readerMode').addEventListener('change',()=>{
 stopSpeech();
 const forvo=$('readerMode').value==='forvo';
 for(const card of document.querySelectorAll('.sentencePlayer')){
  card.querySelector('.primary').hidden=forvo;
  card.querySelector('.listMode').hidden=!forvo;
 }
 document.querySelectorAll('.ipaPractice').forEach(b=>b.hidden=forvo);
});
function sentencePlayer(box,r){
 const sentences=r.text.split('\n'),card=el('div','','sentencePlayer');
 const human=()=>$('readerMode').value==='forvo';
 const bar=el('div','','phrasePlayer'),audio=el('audio'),status=el('small');
 const all=button(t('▶ 全部朗读','▶ Play all'),()=>start(0,true));
 const stop=button(t('停止','Stop'),stopSpeech);
 all.className='primary';stop.hidden=true;all.hidden=human();
 status.setAttribute('role','status');
 audio.controls=true;audio.preload='none';audio.hidden=true;
 audio.setAttribute('aria-label',t('逐句朗读','Sentence playback'));
 const mismatch=r.expected!=null&&sentences.length!==r.expected;
 const count=mismatch?t('要求朗读 '+r.expected+' 句，已识别 '+sentences.length+' 句。','Requested '+r.expected+' sentences. Received '+sentences.length+'.'):
  t('共 '+sentences.length+' 句',sentences.length+' sentences');
 const mode=el('small',t('Forvo · 点选单句搜索真人发音','Forvo · Select a sentence to search for recordings'),'listMode');
 mode.hidden=!human();
 const pending=[],cache=new Map(),phonetics=new Map();
 const practice=i=>startPractice(sentences,i,async j=>{
  if(!phonetics.has(j))phonetics.set(j,(await api('/reader/ipa',{text:sentences[j]})).value);
  return phonetics.get(j);
 },(j,slow)=>start(j,false,slow));
 const rows=sentences.map((text,i)=>{
  const row=el('div','','sentenceRow');
  const play=button('',()=>start(i,false));
  play.className='sentencePlay';
  play.setAttribute('aria-label',t('朗读第 '+(i+1)+' 句','Play sentence '+(i+1))+' · '+text);
  const label=el('span',text);label.lang='fr';
  play.append(el('span',(i+1)+'  ▶'),label);
  const details=el('div','','sentenceDetails');details.hidden=true;
  function display(data){
   details.hidden=false;details.replaceChildren();
   if(data.phonetics){
    phonetics.set(i,data.phonetics);
    ipaGuide(details,text,data.phonetics,slow=>start(i,false,slow),()=>practice(i));
   }
   details.append(el('div',data.meaning||t('翻译暂不可用','Translation unavailable'),'sentenceMeaning'));
   const guide=details.querySelector('.ipaCoach');
   if(guide)details.append(guide);
   analyze.hidden=!!(data.phonetics&&data.meaning);
   if(!analyze.hidden)analyze.textContent=t('重试','Retry');
  }
  async function analyzeLine(batch){
   if(analyze.disabled||analyze.hidden)return;
   const ctrl=batch||new AbortController();
   if(!batch)analysisJobs.set(ctrl,card);
   analyze.disabled=true;details.hidden=false;details.textContent=t('分析中…','Analyzing…');
   try{
    const data=cache.get(text)||await readPhrase(text,locale,ctrl.signal);
    if(card.isConnected){
     if(data.phonetics&&data.meaning)cache.set(text,data);
     display(data);
    }
   }catch{
    details.hidden=true;
    if(!ctrl.signal.aborted)analyze.textContent=t('重试','Retry');
   }finally{
    analyze.disabled=false;
    if(!batch)analysisJobs.delete(ctrl);
   }
  }
  const analyze=button('IPA',()=>analyzeLine());
  analyze.setAttribute('aria-label',t('音标和翻译','IPA and translation')+' · '+(i+1));
  const local=pronunciationGuide.reference(text,locale);
  if(local)display(local);
  else pending.push({analyze,analyzeLine});
  row.append(play,analyze,details);card.append(row);
  return play;
 });
 const reset=()=>{
  rows.forEach(row=>row.removeAttribute('aria-current'));
  stop.hidden=true;audio.hidden=true;clearText(status);
 };
 async function start(index,continuous,slow=false){
  stopSpeech();glossaryPlayer.stop();
  if(human()){
   if(!continuous)window.open('https://forvo.com/search/'+encodeURIComponent(sentences[index])+'/fr/','_blank','noopener,noreferrer');
   return;
  }
  const controller=new AbortController(),{signal}=controller;
  activeSpeech={controller,audio,play:all,reset};stop.hidden=false;
  async function next(i){
   if(signal.aborted||!card.isConnected||human())return;
   audio.onended=null;
   if(audio.src){URL.revokeObjectURL(audio.src);audio.removeAttribute('src')}
   rows.forEach(row=>row.removeAttribute('aria-current'));
   rows[i].setAttribute('aria-current','true');
   const position=(i+1)+' / '+sentences.length+' · ';
   clearText(status);status.textContent=position+t('正在载入语音…','Loading audio…');
   try{
    const res=await voices.speech({text:sentences[i]},status,signal);
    signal.throwIfAborted();
    if(!res)return;
    if(res.headers.get('X-Parleo-Speech')==='limit'){localText(status,'cloudLimit');return}
    if(!res.ok)throw Error();
    const blob=await res.blob();signal.throwIfAborted();
    audio.src=URL.createObjectURL(blob);audio.hidden=false;audio.playbackRate=slow ? 0.78 : 1;
    status.textContent=position+voices.current.replace('-Chirp3-HD-',' · ');
    audio.onended=()=>{
     if(signal.aborted)return;
     if(continuous&&i+1<sentences.length)next(i+1);
     else{stop.hidden=true;rows[i].removeAttribute('aria-current');status.textContent=t('朗读完成','Finished')}
    };
    await audio.play().catch(()=>{if(!signal.aborted)localText(status,'tapAudio')});
   }catch{if(!signal.aborted)localText(status,voices.cloud?'cloudFail':'speechFail')}
  }
  await next(index);
 }
 bar.append(all,stop,audio,status);
 const summary=el('div','','listSummary');
 summary.append(el('small',count,'listCount'),button(t('逐句跟读评分','Practice line by line'),()=>practice(0)));
 if(pending.length){
  const caption=t('显示全部音标和翻译','Show all IPA and translations');
  let batch;
  const expand=button(caption,async()=>{
   if(batch){batch.abort();return}
   batch=new AbortController();analysisJobs.set(batch,card);
   try{
    for(const [index,job] of pending.entries()){
     if(!card.isConnected||batch.signal.aborted)break;
     expand.textContent=t('取消分析','Cancel')+' · '+(index+1)+' / '+pending.length;
     await job.analyzeLine(batch);
    }
    expand.hidden=pending.every(job=>job.analyze.hidden);
   }finally{analysisJobs.delete(batch);batch=null;expand.textContent=caption}
  });
  summary.append(expand);
 }
 card.append(summary,mode,bar);box.append(card);
}
function wordPlayback(box,r){
 const bar=el('div','','phrasePlayer'),audio=el('audio'),status=el('small');
 audio.onplaying=()=>debugTrace.playback('playing');
 audio.onerror=()=>{if(audio.hasAttribute('src'))debugTrace.playback('failed')};
 audio.controls=true;audio.preload='none';audio.setAttribute('aria-label',r.word);
 status.setAttribute('role','status');
 const human=()=>$('readerMode').value==='forvo';
 const speak=async(slow=false)=>{
  if(human()){
   window.open('https://forvo.com/search/'+encodeURIComponent(r.word)+'/fr/','_blank','noopener,noreferrer');return;
  }
  if(activeSpeech?.audio===audio&&audio.src){
   audio.currentTime=0;audio.playbackRate=slow ? 0.78 : 1;await audio.play().catch(()=>{debugTrace.playback('blocked');localText(status,'tapAudio')});return;
  }
  stopSpeech();
  const controller=new AbortController(),{signal}=controller;
  activeSpeech={controller,audio,play};play.disabled=true;
  status.textContent=t('正在载入语音…','Loading audio…');
  try{
   const res=await voices.speech({text:r.word},status,signal);
   if(!res)return;
   if(res.headers.get('X-Parleo-Speech')==='limit'){localText(status,'cloudLimit');return}
   if(!res.ok)throw Error();
   const data=await res.blob();
   signal.throwIfAborted();
   clearText(status);
   status.textContent=(voices.cloud?'Google HD · ':'')+voices.current.replace('-Chirp3-HD-',' · ')+(res.headers.get('X-Parleo-Speech')==='saved'?t(' · 已缓存',' · Cached'):'');
   audio.src=URL.createObjectURL(data);audio.playbackRate=slow ? 0.78 : 1;
   await audio.play().catch(()=>{debugTrace.playback('blocked');localText(status,'tapAudio')});
  }catch{if(!signal.aborted)localText(status,voices.cloud?'cloudFail':'speechFail')}
  finally{play.disabled=false}
 };
 const play=button('',()=>speak());
 play.className='primary';
 play.textContent=human()?'Forvo ↗':'▶ '+t('朗读','Play');
 audio.hidden=human();
 bar.append(play,audio,status);box.append(bar);return speak;
}
const legacyIpa=new Map();
let ipaQueue=Promise.resolve();
modal.addEventListener('close',glossaryPlayer.stop);
function workbookClips(container,clips,answers){
 if(!Array.isArray(clips))return;
 for(const clip of clips){
  if(!/^[1-9]\d?-[1-9]\d?$/.test(clip?.id)||![1,2].includes(clip.pieces))continue;
  const n=clip.id.split('-')[1];
  const label=t('第 '+n+' 题 · '+(answers?'答案册原图':'练习册原题'),
   'Exercise '+n+' · '+(answers?'Original key':'Original exercise'));
  const images=el('div','','workbookImages');
  images.hidden=true;
  const toggle=button(label,()=>{
   images.hidden=!images.hidden;
   toggle.setAttribute('aria-expanded',String(!images.hidden));
   if(images.hidden||images.childElementCount)return;
   for(let i=0;i<(answers?clip.pieces:1);i++){
    const img=document.createElement('img');
    img.alt=label+' ('+(i+1)+')';
    img.src='/tutor/workbook-clip/'+clip.id+'-'+(answers?'a'+i:'q')+'.jpg';
    img.onerror=()=>img.replaceWith(el('small',t('请打开下方 PDF 查看原页。','Open the source PDF below.')));
    images.append(img);
   }
  });
  toggle.classList.add('workbookClip');
  toggle.setAttribute('aria-expanded','false');
  container.append(toggle,images);
 }
}
function renderResult(r,inside){
 // Hide legacy OCR dumps without changing the saved conversation.
 if(r.sources?.some(s=>s.source==='workbook')&&/\n\nOCR\n/.test(r.text||'')){
  r={...r,text:r.text.split('\n\nOCR\n')[0],sources:r.sources.map(s=>({...s,text:''}))};
 }
 const box=el('div','','answer');
 box.append(el('small',[name(r.type),r.scopes?.length>1?describe(r.scopes):label(r.scope),r.original?t('原创练习','Original practice'):''].filter(Boolean).join(' · ')));
 if(r.metrics&&r.size)box.append(el('small',({short:'20–45',long:'60–100',extended:'1000–1200'})[r.size]+' · '+Math.round(100*r.metrics.coverage||0)+'% '+t('已掌握词覆盖','known coverage')));
 if(r.captureDraft)box.append(el('small',(r.sources?.length?t('可能匹配练习册 · ','Possible workbook match · '):'')+t('截图讲解 · 未核对答案册','Screenshot help · Not checked against the answer key')));
 if(r.capture)box.append(el('strong',t('匹配练习册第 '+r.task.page+' 页 · 第 '+r.task.numbers.join('、')+' 题','Workbook p. '+r.task.page+' · Exercises '+r.task.numbers.join(', ')),'matchedPage'));
 if(r.metrics)box.append(el('div',r.metrics.total+' '+t('词','words')+' · '+(r.strict?t('严格','Strict'):t('自由','Free'))+
  (r.status==='needs_revision'?t(' · 未达标',' · Constraints unmet'):'')));
 const legacyImport=r.type==='bankImport'&&r.scopes?.length&&!r.cardTerms;
 const cards=legacyImport?[...new Set(r.scopes.flatMap(x=>catalog.find(y=>positionKey(y)===positionKey(x))?.terms||[]))]:r.cardTerms;
 if(cards?.length){
  if(r.type==='bankImport')box.append(formatted(content(r)));
  glossaryPlayer.render(box,{id:r.id,text:describe(r.scopes||[]),drill:cards.map(x=>[x,'',''])});
 }else if(r.sentenceList)sentencePlayer(box,r);
 else if(r.word&&r.target)phraseCard(box,r);
 else if(r.solutions&&r.reveal&&r.keyPages?.length&&!r.task?.index&&!r.task?.depth){
  const questions=el('details');
  questions.append(el('summary',t('查看题目与原文','Questions and source text')),formatted(content(r)));
  workbookClips(questions,r.clips,false);
  box.append(questions);
 }else if(!r.drill?.length){
  box.append(formatted(content(r)));
  workbookClips(box,r.clips,false);
 }
 if(r.excerpts?.length){
  const extra=el('details');extra.className='lessonExamples';
  extra.append(el('summary',t('对照教材原句','Compare textbook wording')));
  for(const line of r.excerpts)extra.append(el('p',line));
  box.append(extra);
 }
 const source=r.grammar?.source;
 if(r.grammar?.revision===1&&typeof source==='string'&&/^(?:adv2|det[45678]|neg[14]|taf1|vpr1|pre2|prep1|pro[234678]|pror1|tap3|vim1|virr(?:2|3|10))$/.test(source)){
  const ref=el('a',t('语法依据','Grammar reference')+" · UT Austin · "+source);
  ref.href='https://www.laits.utexas.edu/tex/gr/'+source+'.html';
  ref.className='grammarReference';
  ref.target='_blank';ref.rel='noopener noreferrer';ref.referrerPolicy='no-referrer';
  box.append(ref);
 }
 if(r.drill?.length){
  const showIpa=glossaryPlayer.render(box,r);
  if(!r.ipa){
   if(!legacyIpa.has(r.id)){
    const work=ipaQueue.then(()=>annotateGlossary(r));
    legacyIpa.set(r.id,work);ipaQueue=work.catch(()=>legacyIpa.delete(r.id));
   }
   legacyIpa.get(r.id).then(result=>showIpa(result.ipa)).catch(()=>showIpa(r.drill.map(()=>'—')));
  }
  const show=(i,reveal=false)=>{
   const [word,usage,meaning]=r.drill[i];
   const hint=locale==='en'&&r.sheet?r.sheet.english[i]:box.querySelectorAll('.wordMeaning')[i]?.textContent||meaning;
   const last=i===r.drill.length-1;
   popup((i+1)+' / '+r.drill.length,el('p',hint),
    el('h3',reveal?word+(usage?' · '+usage:'')+(r.ipa?' '+r.ipa[i]:''):t('请回忆法语','Recall the French')),
    button(!reveal?t('显示答案','Reveal'):last?t('完成','Finish'):t('下一词','Next'),
     ()=>!reveal?show(i,true):last?modal.close():show(i+1)));
  };
  box.append(button(t('开始背诵','Practice'),()=>show(0)));
 }
 if(r.solutions){
  const answers=el('details');answers.className='workbookKey'+(r.guide?' workbookGuide':'');answers.open=!!r.reveal;
  const page=r.keyPages?.map(pair=>pair[1]).join(' / ')||r.sources[0].answerPrinted;
  answers.append(el('summary',t('参考答案与讲解','Answers and explanations')+(page?' · '+t('答案册第 '+page+' 页','Answer key p. '+page):'')),formatted(r.solutions));
  if(r.clips?.length){
   answers.append(el('small',t('以上为整理版，展开原图可逐项核对。','Study version · expand the original key to compare.')));
   workbookClips(answers,r.clips,true);
  }
  for(const [pdf,printed] of r.keyPages||[]){
   if(!Number.isSafeInteger(pdf)||pdf<1)continue;
   const a=el('a',t('查看答案册第 '+printed+' 页','Open answer key p. '+printed),'grammarReference');
   a.href='/textbook/assets/answers.pdf#page='+pdf;
   a.target='_blank';a.rel='noopener noreferrer';answers.append(a);
  }
  box.append(answers);
 }
 if(r.word&&!r.target&&r.type!=='save')wordPlayback(box,r);
 if(r.type==='save')box.append(el('small',t('已执行存词','Word saved at that time')));
 if(r.status==='needs_revision'){
  const m=r.metrics,missing=m.missing_targets||[];
  const bounds={short:[20,45],long:[60,100],extended:[1000,1200]}[r.size];
  const issues=[];
  if(bounds&&(m.total<bounds[0]||m.total>bounds[1]))issues.push(msg('lengthFail',m.total,...bounds));
  if(r.strict&&m.coverage<.95)issues.push(msg('coverageFail',(m.coverage*100).toFixed(1)));
  if(r.strict&&m.unknown_forms?.length>3)issues.push(msg('newFail',m.unknown_forms.length));
  if(missing.length)issues.push(msg('targetFail',missing.join(', ')));
  box.append(el('small',issues.join(' · ')||t('未满足篇幅或词汇要求','Length or vocabulary target missed')));
 }
 const bar=el('div','','actions');
 if(r.archiveId)bar.append(button(t('打开原文','Open original'),()=>{
  const record=db.results[r.archiveId];
  if(record?.type==='tutorial'&&record.phase==='done'){if(modal.open)modal.close();closeSide();coach.draw(record);}else if(record?.lines)openResult(record);else warn(t('原记录已删除。','Original removed.'));
 }));
 if(r.exposure)bar.append(button(t('保存表达','Save expressions'),event=>{
  try{bank.importTerms(r.exposure);event.currentTarget.textContent=t('已保存','Saved');event.currentTarget.disabled=true}
  catch{warn(msg('storageFail'))}
 }));
 if(r.correction)bar.append(button(t('记录错题并练习','Record mistake and practise'),()=>{
  const {verb,pos,input,answer}=r.correction;
  const item=tutorEngine.conjugate(verb,practice.verbs[verb])[pos];
  if(item.answer!==answer||!r.evidenceId)return;
  const id=r.evidenceId;
  if(!db.results[id]){
   const session=tutorEngine.create(id,verb,[item],{origin:'Confirmed correction',lesson:textbook.current()});
   const graded=tutorEngine.step(session,{kind:'check',input,version:session.version});
   if(!learning.tutorSave({...graded,phase:'done'}))return;
  }
  coach.start(verb,[item],{origin:'Correction'});
 }));
 for(const s of r.sources||[]){
  if(s.text)bar.append(cite(s));
  if(['student','workbook'].includes(s.source)&&Number.isInteger(s.pdf)&&s.pdf>0){
   const link=el('a',s.source==='student'?t('打开教材原页','Open textbook page'):t('打开练习册原页','Open workbook page'));
   link.href='/textbook/assets/'+s.source+'.pdf#page='+s.pdf;
   link.target='_blank';link.rel='noopener';bar.append(link);
  }
 }
 if(content(r))bar.append(...quoteActions(content(r)));
 bar.append(button(t('复制','Copy'),()=>navigator.clipboard.writeText(r.solutions&&box.querySelector('.workbookKey')?.open?r.solutions:content(r))));
 if(inside&&r.original)bar.append(button(t('重新生成','Regenerate'),()=>{
  if(job)return;
  $('ask').value=r.prompt;
  const versions=Object.values(db.results).filter(x=>x.prompt===r.prompt&&x.threadId===r.threadId);
  submit(null,r.size,Math.max(...versions.map(x=>x.version||1))+1);
 }));
 if(inside&&r.id&&destination(r)!=='chat')bar.append(button(t('前往栏目','Open section'),()=>{
  const key=destination(r);location.hash=key;showPanel();
  const section=$(key).querySelector('.archive');section.open=true;
  section.querySelector('input').value='';
  const filter=section.querySelector('select');
  if(filter)filter.value=key==='textbook'?positionKey(r.scope):'';
  histories[key]();openResult(r);
 }));
 if(inside&&r.id)bar.append(button(t('打开记录','Open result'),()=>openResult(r)));
 if(r.lines?.length&&destination(r)==='listen'){
  bar.append(button(t('在阅读中打开','Open in Reader'),()=>{
   const text=r.lines.map(([fr])=>fr).join('\n');
   const input=$('sourceText');
   if(input.value.trim()&&input.value!==text&&!confirm(t('替换阅读中的现有内容？','Replace the current Reader text?')))return;
   modal.close();location.hash='read';showPanel();
   if(input.value!==text){input.value=text;input.dispatchEvent(new Event('input'))}
  }));
 }
 if(destination(r)==='listen')bar.append(button(t('播放器','Player'),()=>{
  modal.close();location.hash='listen';showPanel();window.openListening({...r,topic:r.title});
 }));
 if(!inside&&r.threadId){
  const back=button(t('原消息','Back to Chat'),()=>jumpBack(r));back.className='backChat';bar.append(back);
 }
 box.append(bar);return box;
}
function removeResult(r){
 if(!update(d=>{
  if(!d.results[r.id])return false;
  delete d.results[r.id];
  if(d.latest===r.id)delete d.latest;
  for(const th of d.threads)th.messages=th.messages.filter(m=>m.resultId!==r.id);
 }))return false;
 window.releaseResult?.(r.id);
 modal.close();draw();return true;
}
function confirmRemoval(){
 return confirm(t('从所有历史中删除此记录？已保存单词会保留。','Delete this result everywhere? Vocabulary entries remain.'));
}
function openResult(r){
 const drop=button(t('删除记录','Delete result'),()=>{
  if(confirmRemoval())removeResult(r);
 });
 drop.id='deleteResult';
 popup(r.title,renderResult(r,false),drop);
}
function removeThread(){
 const c=current();
 if(!c||!confirm(t('删除对话和未完成的草稿？已保存的学习记录将保留，可在各栏目单独删除。','Delete this chat and drafts? Saved results remain in section history until deleted separately.')))return;
 cancel();
 if(update(d=>{
  d.threads=d.threads.filter(x=>x.id!==c.id);
  for(const r of Object.values(d.results))if(r.threadId===c.id){delete r.threadId;delete r.messageId}
  d.active=null;
 })){
  setQuote('');$('ask').value='';legacyOCR=false;imagesUI.clear();draw();
 }
}
function archive(result,latest=false){
 const key=result.id||id();
 const record={origin:'Manual',created:Date.now(),sources:[],...result,id:key};
 if(!update(d=>{
  d.results[key]??=record;
  if(latest)d.latest=key;
 }))return null;
 Object.values(histories).forEach(f=>f());
 return db.results[key];
}
window.learning={
 archive,removeResult,confirmRemoval,
 courseMatches(phrase){
  const tokens=new Set(words(phrase).filter(x=>x.length>=4));
  return catalog.filter(row=>row.terms?.some(w=>tokens.has(w.toLowerCase()))).slice(0,3).map(label);
 },
 tutorSave(record,version){
  return update(d=>{
   const prior=d.results[record.id];
   if(version!==undefined&&prior?.version!==version)return false;
   d.results[record.id]=record;
  });
 },
 forgetTutor(key){
  return update(d=>{
   if(!['tutorial','preferences'].includes(d.results[key]?.type))return false;
   delete d.results[key];
  });
 },
 recordPractice(record){
  const ok=update(d=>{d.results[record.id]=record});
  if(ok)histories.library();
  return ok;
 },
 progress(key,playback){
  if(!key)return;
  update(d=>{
   if(!d.results[key])return false;
   d.results[key].playback=playback;
  });
 }
};
function restore(){
 const legacy=read('lastStory');
 if(legacy?.lines?.length){
  const saved=archive({...legacy,type:'article',id:'legacy-story',title:legacy.topic,prompt:legacy.topic},true);
  if(saved)localStorage.removeItem(storageKey('lastStory'));
 }
 const latest=db.results[db.latest];
 if(latest)window.restoreListening(latest);
}
window.addEventListener('parleo-history-loaded',event=>{
 const before=db;
 load();
 if(!event.detail.refresh)return;
 if(before.active!==db.active){
  job?.abort();job=null;
  if(imagesUI.active)imagesUI.clear();
 }
 for(const key of Object.keys(before.results))if(!db.results[key])window.releaseResult(key);
 if(!before.latest&&db.latest)restore();
 draw();
});
window.addEventListener('storage',event=>{
 if(event.key!==storageKey('learning'))return;
 const before=db;
 load();
 if(before.active!==db.active){
  job?.abort();job=null;
  if(imagesUI.active)imagesUI.clear();
 }
 for(const key of Object.keys(before.results))if(!db.results[key])window.releaseResult(key);
 if(modal.open)modal.close();
 draw();
});

const histories={};
for(const [key,zh,en] of [['listen','文章 / 对话历史','Articles & dialogues'],['read','阅读历史','Reading history'],['library','查询历史','Lookup history'],['textbook','学习记录','Learning history'],['chat','作业历史','Homework history']]){
 const root=el('details','','archive'),head=el('summary'),search=el('input'),rows=el('div');
 const filter=el('select');
 let visible=40;
 root.append(head,search);
 if(['listen','textbook'].includes(key))root.append(filter);
 root.append(rows);
 filter.onchange=()=>{visible=40;refresh()};
 if(key==='chat')$('rail').append(root);else $(key).prepend(root);
 const refresh=()=>{
  const chosen=filter.value;
  if(key==='textbook'){
   const active=textbook.current();
   const scopes=new Map(Object.values(db.results).filter(r=>r.scope).map(r=>[positionKey(r.scope),r.scope]));
   filter.replaceChildren(new Option(t('当前课','Current lesson')+' · '+label(active&&catalog.find(x=>positionKey(x)===positionKey(active))),''),
    new Option(t('全部课次','All lessons'),'*'),...[...scopes].map(([k,v])=>new Option(label(v),k)));
  }else if(key==='listen')filter.replaceChildren(new Option(t('全部','All'),''),new Option(name('article'),'article'),new Option(name('dialogue'),'dialogue'));
  if([...filter.options].some(x=>x.value===chosen))filter.value=chosen;
  const list=Object.values(db.results).filter(r=>destination(r)===key||key==='read'&&r.type==='article'&&r.lines?.length||key==='textbook'&&r.scope)
   .filter(r=>{
    if(key==='textbook')return filter.value==='*'||r.scopes?.some(x=>positionKey(x)===(filter.value||(textbook.current()&&positionKey(textbook.current()))))||positionKey(r.scope)===(filter.value||(textbook.current()&&positionKey(textbook.current())));
    if(key==='listen'&&filter.value)return (r.type==='role'?'dialogue':r.type)===filter.value;
    return true;
   })
   .filter(r=>!search.value||[r.title,label(r.scope),content(r)].join(' ').toLowerCase().includes(search.value.toLowerCase())).sort((a,b)=>b.created-a.created);
  search.placeholder=t('搜索','Search');
  head.textContent=t(zh,en)+' · '+list.length;
  rows.replaceChildren(...list.slice(0,visible).map(r=>{
   const b=button(name(r.type)+' · '+r.title,()=>openResult(r));
   b.className='record';b.append(el('small',new Date(r.created).toLocaleString()+' · '+r.origin+' '+label(r.scope)));return b;
  }));
  if(list.length>visible)rows.append(button(t('显示更多','Show more'),()=>{visible+=40;refresh()}));
 };
 search.oninput=()=>{visible=40;refresh()};
 histories[key]=refresh;
}
function openThread(key){
 cancel();setQuote('');if(!update(d=>{d.active=key}))return;
 window.teacherHome?.reset();
 if(matchMedia('(max-width:660px)').matches)$('rail').classList.remove('shown');legacyOCR=false;imagesUI.clear();$('ask').value='';warn('');draw();
}
const list=el('div');$('rail').prepend(list);
const quoteBox=el('div'),selectionBar=el('div'),side=el('aside');
quoteBox.id='chatQuote';selectionBar.id='selectionBar';side.id='sideChat';
$('ask').closest('.chatInput').before(quoteBox);
document.body.append(selectionBar,side);
side.hidden=selectionBar.hidden=quoteBox.hidden=true;
let quote='',sideThread,sideJob;
const sideHeader=el('div'),sideTitle=el('strong'),sideQuote=el('blockquote'),sideLog=el('div'),sideAsk=el('textarea'),sideStatus=el('small'),sideButtons=el('div');
sideLog.id='sideLog';sideLog.setAttribute('aria-live','polite');
sideAsk.id='sideAsk';sideAsk.rows=2;sideAsk.maxLength=6000;
const sideClose=button('×',closeSide),sideSend=button('',sendSide),sideAdd=button('',()=>attach(sideThread.quote));
sideSend.id='sideSend';sideSend.className='primary';
const sideDelete=button('',()=>{
 if(!confirm(t('删除这条侧边对话？','Delete this side chat?')))return;
 if(update(d=>{d.threads=d.threads.filter(x=>x.id!==sideThread.id)})){
  const key=sideThread.id;closeSide();
  for(const [tag,v] of parked)if(v.thread.id===key)parked.delete(tag);
  sideThread=null;sideAsk.value='';drawRail();
 }
});
sideHeader.append(sideTitle,sideDelete,sideClose);sideButtons.append(sideAdd,sideSend);
side.append(sideHeader,sideQuote,sideLog,sideStatus,sideAsk,sideButtons);
function sideLabels(){
 sideDelete.hidden=!sideThread?.messages.length;
 sideDelete.textContent=t('删除','Delete');
 sideTitle.textContent=t('侧边对话','Side Chat');
 sideAsk.placeholder=t('针对选文提问…','Ask about the selection…');
 sideClose.setAttribute('aria-label',t('关闭侧边对话','Close side chat'));
 sideSend.textContent=sideJob?t('停止','Stop'):t('发送','Send');
 sideAdd.textContent=t('添加到主对话','Add to Chat');
}
function setQuote(text){
 quote=text;quoteBox.hidden=!text;
 const remove=button('×',()=>setQuote(''));
 remove.setAttribute('aria-label',t('移除引用','Remove quote'));
 quoteBox.replaceChildren(el('blockquote',text),remove);
}
window.studyChat={attach,side:openSide,close:closeSide};
window.addEventListener('teacher-stop',()=>{
 closeSide();cancel();selectionBar.hidden=true;
});
const parked=new Map();
const sideInfo=el('div','','contextLabel');
sideQuote.before(sideInfo);
const detach=button('×',()=>{
 const draft=sideAsk.value;sideAsk.value='';
 openSide('',null,null,true);
 sideAsk.value=draft;
});
detach.id='detachContext';
function attach(text){
 if(window.assessment?.active())return false;
 const next=[quote,text].filter(Boolean).join('\n\n');
 if(next.length>12000){alert(t('引用最长 12000 字符。','Quotes can contain up to 12,000 characters.'));return}
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 if(!side.hidden)closeSide();
 location.hash='chat';showPanel();setQuote(next);$('ask').focus();return true;
}
let sideTag,dialogHost,returnFocus;
function closeSide(){
 if(side.hidden)return;
 if(sideThread){
  parked.set(sideTag,{thread:sideThread,draft:sideAsk.value,top:sideLog.scrollTop});
  if(parked.size>24)parked.delete(parked.keys().next().value);
 }
 dialogHost?.removeEventListener('close',closeSide);
 dialogHost=null;
 stopInside(side);sideJob?.abort();sideJob=null;side.hidden=true;
 document.body.classList.remove('sideOpen');
 document.body.append(side);
 if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
}
function paintSide(){
 sideLabels();
 const detached=sideThread.messages.some(m=>m.topicReset);
 sideQuote.textContent=sideThread.quote;sideQuote.hidden=detached||!sideThread.quote;
 sideAdd.hidden=detached||!sideThread.quote;
 sideInfo.hidden=detached||!sideThread.quote&&!sideThread.resource?.label;
 detach.setAttribute('aria-label',t('移除上下文','Remove context'));
 sideInfo.replaceChildren(el('span',sideThread.resource?.label||t('引用','Selection')),detach);
 stopInside(sideLog);sideLog.replaceChildren();
 for(const m of sideThread.messages){
  sideLog.append(el('div',m.prompt,'bubble'));
  if(m.answer.sentenceList)sentencePlayer(sideLog,m.answer);
  else if(m.answer.word)phraseCard(sideLog,m.answer);
  else if(m.answer.sheet||m.answer.archiveId||m.answer.sources?.length||m.answer.correction||m.answer.exposure)sideLog.append(renderResult(m.answer,false));
  else sideLog.append(formatted(m.answer.text));
  const source={origin:'Side Chat',threadId:sideThread.id,messageId:m.id};
  if(m.answer.tool)sideLog.append(button(t('打开','Open'),()=>{
   closeSide();coach.launch(m.answer,source);
  }));
  if(m.practicePlan?.items.length)sideLog.append(button(t('开始练习','Start practice'),()=>{
   const plan=m.practicePlan;
   closeSide();
   const active=coach.sessions().find(s=>s.source?.messageId===m.id&&s.phase!=='done');
   if(active)return coach.draw(active);
   if(plan.mode==='rule')coach.start(m.answer.text,grammarTopics.filter(q=>plan.items.includes(q.key)),source);
   else if(plan.mode==='verb')coach.verb(plan.items[0],false,source);
   else if(plan.mode==='listen')coach.dictate(plan.items,source);
   else practice.start(plan.items,plan.mode,plan.count);
  }));
 }
 sideLog.scrollTop=sideLog.scrollHeight;
}
function openSide(text='',existing,resource,reset=false){
 if(window.assessment?.active())return;
 if(text.length>12000){alert(t('请选择较短的段落。','Select a shorter passage.'));return}
 closeSide();
 returnFocus=document.activeElement;
 resource=existing?.resource||resource;
 const key=JSON.stringify([resource?.kind,resource?.id,text]);
 sideTag=key;
 const memo=reset?null:parked.get(key);
 const old=existing||memo?.thread;
 const stored=old&&db.threads.find(x=>x.id===old.id);
 sideThread=stored||(old&&!old.messages.length?old:null)||{
  id:id(),started:Date.now(),side:true,quote:text,resource,selection:[],
  bookSelection:resource?.selection??(resource||reset?[]:current()?.selection),messages:[]};
 const same=memo?.thread.id===sideThread.id;
 sideAsk.value=same?memo.draft:'';
 if(matchMedia('(max-width:660px)').matches)$('rail').classList.remove('shown');
 dialogHost=document.querySelector('.voiceLab[open]')||Array.from(document.querySelectorAll('dialog[open]')).at(-1);
 if(dialogHost){
  dialogHost.append(side);
  dialogHost.addEventListener('close',closeSide,{once:true});
 }
 sideStatus.textContent='';side.hidden=false;document.body.classList.add('sideOpen');
 paintSide();if(same)sideLog.scrollTop=memo.top;
 sideAsk.focus({preventScroll:true});
}
function contextualPractice(q,th){
 const target=th.resource,quote=th.quote;
 if(!target||!quote||freeTopic(q)||/不要|如何|怎么|我的词库|don't|how to|my word bank/i.test(q))return;
 if(!/练习|出题|考我|听写|默写|quiz me|test me|dictat|practi[cs]e/i.test(q))return;
 if(/昨天|今天|最近|错词|today|recent|mistakes|\d+\s*(?:道|题|questions)/i.test(q))return;
 const mode=/听写|dictat/i.test(q)?'listen':'write';
 let items;
 if(target.kind==='grammar'){
  if(Object.hasOwn(practice.verbs,target.id))return {mode:'verb',items:[target.id]};
  if(grammarTopics.some(x=>x.key===target.id))return {mode:'rule',items:[target.id]};
 }
 if(['read','listen'].includes(target.kind)&&quote.length<=500&&/^[\p{Script=Latin}\p{M}\p{P}\s0-9]+$/u.test(quote))
  return {mode:'listen',items:[quote],count:1};
 if(target.kind==='library')items=quote.split(', ');
 if(target.kind==='textbook')items=catalog.find(x=>positionKey(x)===target.id)?.terms;
 if(items?.length)return {mode,items:items.slice(0,10),count:10};
}
async function sendSide(){
 if(window.assessment?.active())return;
 if(sideJob){sideJob.abort();sideJob=null;sideStatus.textContent='';sideLabels();return}
 const prompt=sideAsk.value.trim();
 if(!prompt)return;
 const ctrl=sideJob=new AbortController(),th=sideThread;
 const profile=coach.preferences(),style=teachingStyle(prompt,profile);
 const parent=th.messages.at(-1)?.id,language=replyLanguage(prompt,['en','zh-CN','fr'].includes(profile.language)?profile.language:locale);
 sideLabels();sideStatus.textContent=t('Qwen 正在回答…','Qwen is answering…');
 try{
  const topicReset=freeTopic(prompt),detached=topicReset||th.messages.some(m=>m.topicReset);
  const contextThread=detached?{...th,quote:'',resource:null,messages:topicReset?[]:th.messages.slice(th.messages.findLastIndex(m=>m.topicReset))}:th;
  const reading=phraseRequest(prompt,contextThread,{},parent,contextThread.quote);
  debugTrace.route({prompt,parent,replyLanguage:language,type:reading?.text?'read':'chat',quote:contextThread.quote,readSource:reading?.source,word:reading?.text},true);
  const scoped=contextualPractice(prompt,contextThread);
  const courseRequest=courseEngine.request(prompt,catalog);
  const curriculum=courseRequest&&courseUI.describe(courseRequest,[],th.bookSelection,contextThread.quote,contextThread.resource);
  const tool=curriculum?'curriculum':!scoped&&teachingTool(prompt);
  const plan=scoped||!tool&&practice.parse(prompt);
  const target=contextThread.resource;
  const context=freeTopic(prompt)?'':[target?.label,contextThread.quote].filter(Boolean).join('\n');
  const page=!freeTopic(prompt)&&target?.kind==='textbook'&&target.pdf&&/本页|这页|这一页|这课|本课|this page|this lesson/i.test(prompt);
  const reference=page?{page:target.pdf,lessons:[target.lesson],quote:contextThread.quote.slice(0,500),focus:'',required:true,strict:true}:
   bookPlan(prompt,{...contextThread,selection:th.bookSelection},parent,contextThread.quote,false);
  const wordStyle=teacherCore.preference(prompt);
  const answer=wordStyle!==undefined?rememberWordStyle(wordStyle):curriculum?courseUI.reply(curriculum,language):tool?coach.tool(tool,th.id,language):plan?{text:plan.items.length?
   (plan.mode==='listen'?t('听写','Dictation'):t('练习题数','Practice items'))+' · '+(plan.mode==='verb'?6:plan.items.length):t('暂无符合条件的词。','No matching words.')}:
   teacherCore.recall(prompt,db,language,tutorEngine)??teacherCore.direct(prompt,contextThread.messages.at(-1)?.answer,language,practice.verbs)??listAnswer(reading?.source,reading?.text,reading?.expected)??(reading?.text?await readPhrase(reading.text,language,ctrl.signal):
   reading?{text:t('请选中一句法语原文。','Select one French sentence.')}:
   await consult(reference,prompt,language,ctrl.signal)??
   (page?{text:t('没有可核对的原文。','No verified passage available.')}:
    await api('/tutor/reply',{kind:'chat',...style,language,prompt,context,evidence:context?undefined:tutorEngine.learningSignal(coach.sessions(),prompt,[],practice.verbs),turns:freeTopic(prompt)?[]:recentTurns(contextThread,{},parent)},ctrl.signal)));
  if(ctrl.signal.aborted)return;
  const message={id:id(),created:Date.now(),threadId:th.id,parent,prompt,answer,topicReset,practicePlan:plan||undefined,type:'chat',replyLanguage:language};
  if(answer.correction)answer.evidenceId=message.id+'-confirmed';
  if(!update(d=>{
   let stored=d.threads.find(x=>x.id===th.id);
   if(!stored){if(parent)return false;stored={...th,messages:[]};d.threads.unshift(stored)}
   stored.messages.push(message);
  }))throw Error('storage');
  sideThread=db.threads.find(x=>x.id===th.id);
  if(sideAsk.value.trim()===prompt)sideAsk.value='';
  sideStatus.textContent='';paintSide();drawRail();
 }catch(e){
  if(!ctrl.signal.aborted)sideStatus.textContent=e.message==='storage'?msg('storageFail'):
    e.message==='repeated'?t('已拦截重复回答。可以编辑问题或重试。','Repeated reply blocked. Edit your question or retry.'):e.message==='429'?t('模型忙，请稍后重试。','Model busy. Try again shortly.'):t('未能完成，请重试。','Unable to answer. Try again.');
 }finally{if(sideJob===ctrl){sideJob=null;sideLabels()}}
}
sideAsk.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();if(!sideJob)sendSide()}
};
window.addEventListener('parleo-language',()=>{if(side.hidden)sideLabels();else paintSide()});
function quoteActions(text){
 const act=fn=>()=>{
  const fromSelection=!selectionBar.hidden&&String(getSelection()).trim()===text;
  selectionBar.hidden=true;
  if(fromSelection&&fn===openSide&&$('chat').hidden&&!document.querySelector('dialog[open]'))window.askTeacher();
  else fn(text);
  getSelection().removeAllRanges();
 };
 return [button(t('添加到主对话','Add to Chat'),act(attach)),button(t('侧边提问','Ask in Side Chat'),act(openSide))];
}
selectionBar.onpointerdown=e=>e.preventDefault();
document.addEventListener('selectionchange',()=>{
 const selection=getSelection();
 selectionBar.hidden=true;
 if(window.assessment?.active()||!selection.rangeCount||selection.isCollapsed)return;
 const range=selection.getRangeAt(0);
 const parent=range.commonAncestorContainer;
 const host=(parent.nodeType===1?parent:parent.parentElement)?.closest('#thread,#lines,#readLines,#excerpt,#bookNotes,#chapterTerms,#bankRows,.wordExample,#sideLog,dialog,#draftView');
 if(!host||host.closest('#selectionBar'))return;
 const text=selection.toString().trim();
 if(!text)return;
 const rect=range.getBoundingClientRect();
 (host.closest('dialog[open]')||document.body).append(selectionBar);
 selectionBar.replaceChildren(...quoteActions(text));selectionBar.hidden=false;
 if(text.length<=500&&host.closest('#read,#listen')){
  selectionBar.append(button(t('翻译','Translate'),()=>{
   selectionBar.hidden=true;getSelection().removeAllRanges();
   window.translateSelection(text);
  }));
 }
 const w=selectionBar.offsetWidth,h=selectionBar.offsetHeight;
 selectionBar.style.left=Math.max(4,Math.min(innerWidth-w-4,rect.left))+'px';
 selectionBar.style.top=Math.max(4,rect.top>h+8?rect.top-h-6:Math.min(innerHeight-h-4,rect.bottom+6))+'px';
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(dialogHost&&!side.hidden){e.preventDefault();closeSide();e.stopImmediatePropagation();return}
 if(document.querySelector('dialog[open]'))return;
 if(!selectionBar.hidden){selectionBar.hidden=true;e.stopImmediatePropagation()}
 else if(!side.hidden){closeSide();e.stopImmediatePropagation()}
},true);

function pronunciation(){
 const input=el('textarea'),box=el('div');
 input.value='Bonjour !';input.lang='fr';input.maxLength=500;
 input.setAttribute('aria-label','Français');
 const show=()=>{
  stopInside(box);box.replaceChildren();
  if(input.value.trim())sentencePlayer(box,{text:input.value.trim()});
 };
 popup(t('发音与跟读','Pronunciation'),input,button(t('分句练习','Practise sentences'),show),box);
 show();modal.addEventListener('close',()=>stopInside(box),{once:true});
}
function drawRail(){
 const c=current();
 list.replaceChildren(button('×',()=>$('rail').classList.toggle('shown')),button('＋ '+$('fresh').title,()=>openThread(null)),...db.threads.map(x=>{
  const b=button((x.side?'↗ ':'')+(x.messages[0]?.prompt.slice(0,32)||(x.messages[0]?.images?t('截图','Screenshot'):t('新对话','New chat'))),
   ()=>x.side?openSide(x.quote,x):openThread(x.id));
  if(x.messages.some(m=>m.draft))b.append(el('small',t('草稿','Draft')));
  if(x===c)b.className='active';return b;
 }));
 window.teacherHome?.navigation(list,pronunciation,()=>openThread(null));
 if(c){const del=button(t('删除对话','Delete conversation'),removeThread);del.id='deleteThread';list.append(del)}
}
function expandChat(expanded){
 panel.classList.toggle('expanded',expanded);
 $('rail').classList.remove('shown');
 const control=$('expandChat');
 control.setAttribute('aria-pressed',String(expanded));
 control.textContent=expanded?'↙':'⛶';
 control.title=expanded?t('退出全屏','Exit full screen'):t('全屏对话','Full screen chat');
 control.setAttribute('aria-label',control.title);
}
$('expandChat').onclick=()=>expandChat(!panel.classList.contains('expanded'));
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&panel.classList.contains('expanded')&&!document.querySelector('dialog[open]'))expandChat(false);
});
window.addEventListener('hashchange',()=>{if(panel.hidden)expandChat(false)});
window.addEventListener('parleo-language',()=>expandChat(panel.classList.contains('expanded')));
expandChat(false);
let visibleTurns=50,shownThread,renderedTail;
const positions=new Map(),logView=$('thread');
const jump=button('',()=>{logView.scrollTop=logView.scrollHeight;savePosition()});
jump.id='latestReply';jump.hidden=true;logView.after(jump);
function savePosition(){
 if(!logView.clientHeight||!shownThread)return;
 const atEnd=logView.scrollHeight-logView.scrollTop-logView.clientHeight<32;
 positions.set(shownThread,{top:logView.scrollTop,atEnd,count:visibleTurns});
 jump.hidden=atEnd;
}
function restorePosition(){
 if(!logView.clientHeight)return;
 const anchor=positions.get(shownThread);
 logView.scrollTop=anchor&&!anchor.atEnd?anchor.top:logView.scrollHeight;
 savePosition();
}
logView.addEventListener('scroll',savePosition);
window.addEventListener('hashchange',()=>{if(!panel.hidden)requestAnimationFrame(restorePosition)});

function draw(){
 const c=current(),s=c?.scope||textbook.current();
 $('scope').replaceChildren(new Option(t('本课','Lesson'),''),...catalog.map(x=>new Option(label(x),positionKey(x))));
 $('scope').value=s?positionKey(s):'';
 $('finishRole').hidden=!c?.role;$('finishRole').textContent=t('结束并保存','Finish & save');
 const picked=selectedLessons(c);
 $('chooseScope').disabled=!!job||!catalog.length;
 $('chooseScope').textContent='▾  '+describe(picked);
 $('chooseScope').title=describe(picked);
 $('only').disabled=c?.selection?.length===0;
 if($('only').disabled)$('only').checked=false;
 $('submitChat').disabled=!!job;$('stopChat').hidden=!job;
 $('submitChat').textContent=t('发送','Send');$('stopChat').textContent=t('停止','Stop');
 $('onlyText').textContent=t('只看教材','Book only');
 $('ask').placeholder=t('问法语问题，或粘贴作业截图…','Ask in French or paste a screenshot…');
 $('scope').setAttribute('aria-label',t('对话课次','Chat lesson'));
 $('fresh').title=t('新对话','New chat');$('drawer').title=t('对话列表','Conversations');
 drawRail();
 const thread=$('thread');
 savePosition();
 if(shownThread!==c?.id){shownThread=c?.id;visibleTurns=positions.get(shownThread)?.count||50}
 const tail=c?.messages.at(-1);
 const incoming=shownThread&&tail&&renderedTail===tail.id&&thread.lastElementChild?.id==='msg-'+tail.id&&
  !thread.lastElementChild.querySelector('.answer')&&positions.get(shownThread)?.atEnd;
 if(positions.get(shownThread)&&!positions.get(shownThread).atEnd&&renderedTail!==tail?.id&&c.messages.length>visibleTurns)visibleTurns++;
 renderedTail=tail?.id;
 jump.textContent=t('↓ 最新消息','↓ Latest reply');
 stopInside(thread);thread.replaceChildren();
 if(!c?.messages.length){
  const home=el('div');home.id='teacherWelcome';thread.append(home);window.teacherHome?.refresh();
 }
 if(c?.messages.length>visibleTurns)thread.append(button(t('加载之前的消息','Load earlier messages'),()=>{
  const top=thread.scrollHeight;visibleTurns+=50;draw();thread.scrollTop=thread.scrollHeight-top;
 }));
 for(const m of c?.messages.slice(-visibleTurns)||[]){
  const row=el('div');row.id='msg-'+m.id;if(m.quote)row.append(el('blockquote',m.quote));const bubble=el('div',m.prompt,'bubble');
  if(m.images?.length)imagesUI.render(bubble,m.images);
  row.append(bubble);
  const r=db.results[m.resultId]||m.answer;
  if(r){
   // Recover old failed list requests from learner text without rewriting synced history.
   const previous=m.readSource==='missing'&&m.answer&&!m.only&&!m.imported&&
    phraseRequest(m.prompt,null,{},null);
   const display=previous?.source==='list'?listAnswer('list',previous.text,previous.expected):r;
   row.append(renderResult(display,true));
   const source={threadId:m.threadId,messageId:m.id,origin:'Chat'};
   if(r.tool){
    const btn=button(r.tool==='curriculum'?(window.courseUI?.action(r.curriculum)||t('打开','Open')):r.tool==='weak'?t('查看待巩固错题','Review mistakes'):r.tool==='plan'?t('查看最新计划','Review current plan'):r.tool==='resume'?t('继续练习','Resume practice'):t('开始练习','Start practice'),()=>coach.launch(r,source));
    btn.className='primary tutorTool';row.append(btn);
   }
   const extension=r.extension&&grammarTopics.find(x=>x.en===r.extension);
   if(extension){
    row.append(el('p',t('相似练习 · 非教材','Related practice · original')+' · '+extension.prompt));
    const launch=button(t('试一题','Try this question'),()=>coach.start(extension.en,[extension],{...source,lesson:r.scope}));
    launch.className='primary related';row.append(launch);
   }
   const plan=m.practicePlan;
   if(!m.only&&plan?.items?.length&&Array.isArray(plan.items)&&plan.items.every(x=>typeof x==='string')){
    const go=button(t('开始练习','Start practice'),()=>{
     const active=coach.sessions().find(s=>s.source?.messageId===m.id&&s.phase!=='done');
     if(active)return coach.draw(active);
     if(plan.mode==='verb')return coach.verb(plan.items[0],false,source);
     if(plan.mode==='listen')return coach.dictate(plan.items,source);
     window.practice.start(plan.items,plan.mode,plan.count);
    });
    go.className='primary launchPractice';row.append(go);
   }
   if(!job&&!c.role&&m.type!=='bankImport'){
    const edit=()=>{
     if($('ask').value.trim()||quote||imagesUI.active){warn(t('请先处理正在编辑的内容。','Finish your current draft first.'));return false}
     legacyOCR=!!m.imported&&!m.images;if(m.images)imagesUI.restore(m.images);setQuote(m.quote||'');$('ask').value=m.prompt;$('ask').focus();return true;
    };
    row.append(button(t('编辑重发','Edit prompt'),edit));
    if(m.type==='chat'&&!plan&&m===c.messages.at(-1))row.append(button(t('重新生成','Regenerate'),()=>{if(edit())submit()}));
   }
  }
  else if(job&&m===c.messages.at(-1))row.append(el('p',m.images||m.reference?
   t('正在核对资料…','Checking sources…'):'Qwen … '+(m.draft?.metrics.total||'')));
  else row.append(button((m.draft?t('草稿 · 继续','Draft · Resume'):t('重试','Retry')),()=>submit(m)));
  thread.append(row);
 }
 $('ideas').replaceChildren(...[['辅导作业','Homework'],['总结本课','Summarize lesson'],['写文章','Write an article'],['生成对话','Generate dialogue']].map(([zh,en],i)=>button(t(zh,en),()=>{
  legacyOCR=false;$('ask').value=t(zh,en)+(i===1?'':' ');$('ask').focus();
 })));
 if(picked.length)$('ideas').append(button(t('导入词表','Import words'),()=>{
  legacyOCR=false;$('ask').value=t('把所选课次的单词表导入词库','Import selected lessons into my word bank');$('ask').focus();
 }));
 Object.values(histories).forEach(f=>f());
 glossaryPlayer.afterDraw();
 restorePosition();
 // Start a newly arrived, long solution at its heading, never at its final word.
 if(incoming){
  const guide=thread.lastElementChild?.querySelector('.matchedPage,.studySheet');
  if(guide&&guide.getBoundingClientRect().top<thread.getBoundingClientRect().top){
   thread.scrollTop+=guide.getBoundingClientRect().top-thread.getBoundingClientRect().top-8;
   savePosition();
  }
 }
}
$('fresh').onclick=()=>openThread(null);
$('drawer').onclick=()=>{
 if(panel.classList.contains('expanded')&&!matchMedia('(max-width:660px)').matches)expandChat(false);
 else $('rail').classList.toggle('shown');
};
function selectedLessons(c){
 if(c?.selection)return catalog.filter(x=>c.selection.includes(positionKey(x)));
 const active=c?.scope||textbook.current();
 return catalog.filter(x=>active&&positionKey(x)===positionKey(active));
}
function describe(rows){
 if(!rows.length)return t('不使用教材','No textbook');
 if(rows.length===catalog.length)return t('全部教材','All lessons');
 if(rows.length===1)return label(rows[0]);
 return [...new Set(rows.map(x=>x.unit))].map(unit=>{
  const group=rows.filter(x=>x.unit===unit);
  return 'U'+unit+(group.length===catalog.filter(x=>x.unit===unit).length?'':' '+group.map(x=>'L'+x.number).join(', '));
 }).join(' + ');
}
function chooseLessons(){
 const chosen=new Set(selectedLessons(current()));
 const tree=el('div','','lessonTree'),footer=el('div','','scopeFooter'),count=el('small');
 const checks=[];
 function refresh(){
  for(const [input,rows] of checks){
   const n=rows.filter(x=>chosen.has(x)).length;
   input.checked=n===rows.length;input.indeterminate=n>0&&n<rows.length;
  }
  count.textContent=chosen.size?chosen.size+' / '+catalog.length+t(' 课',' lessons'):t('独立对话，不引用教材','Chat without textbook context');
 }
 function check(title,rows,key){
  const line=el('label'),input=el('input');input.type='checkbox';input.id='pick-'+key;
  checks.push([input,rows]);line.append(input,el('span',title));
  input.onchange=()=>{for(const row of rows)input.checked?chosen.add(row):chosen.delete(row);refresh()};
  return line;
 }
 const top=el('div','','scopeFooter');
 top.append(check(t('全选','Select all'),catalog,'all'),button(t('全不选','Clear all'),()=>{chosen.clear();refresh()}));
 for(const unit of new Set(catalog.map(x=>x.unit))){
  const rows=catalog.filter(x=>x.unit===unit);
  const group=el('details'),head=el('summary');
  group.open=rows.some(x=>chosen.has(x))&&chosen.size<catalog.length;
  head.append(check('Unit '+unit,rows,'u'+unit),el('small',rows.length+t(' 课',' lessons')));
  group.append(head);
  for(const x of rows)group.append(check('L'+x.number+' · '+x.title,[x],unit+'-'+x.number));
  tree.append(group);
 }
 const apply=button(t('应用','Apply'),()=>{
  const rows=catalog.filter(x=>chosen.has(x));
  if(update(d=>{
   if(!current()){d.active=id();d.threads.unshift({id:d.active,started:Date.now(),messages:[]})}
   const th=d.threads.find(x=>x.id===d.active);
   markScope(th);
   th.selection=rows.map(positionKey);th.scope=scopeOf(rows[0])||null;
   if(!current()?.selection||JSON.stringify(current().selection)!==JSON.stringify(th.selection))
    th.contextStart=th.messages.length;
  })){modal.close();draw()}
 });
 apply.id='applyScope';apply.className='primary';footer.append(count,apply);refresh();
 popup(t('教材范围','Textbook scope'),top,tree,footer);
}
$('chooseScope').onclick=chooseLessons;
$('ask').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();submit()}};
$('submitChat').onclick=()=>submit();
$('stopChat').onclick=cancel;
window.addEventListener('parleo-language',draw);
$('readerMode').addEventListener('change',()=>{stopSpeech();draw();if(!side.hidden)paintSide()});
window.addEventListener('parleo-terms',draw);
showPanel();try{restore()}catch{warn(msg('storageFail'))}if(!current()?.messages.length)draw();
else document.addEventListener('DOMContentLoaded',()=>{if(!editingReady)draw()},{once:true});
ready.then(()=>{editingReady=true;draw()});
window.addEventListener('teacher-ready',drawRail);
})();
