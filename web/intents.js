'use strict';
function vocabularyAssignment(q){
 return /背诵|抄写|熟记|记忆|记住|造句|例句|\b(?:memori[sz]e|copy|recopiez|mémorisez)\b/i.test(q)&&
  !/教材|课本|练习册|本课|这课|第.{1,5}[课页]|不要|不想|如何|怎么|只要|只给|原文|官方答案|答案册|改错|纠错|解释例句|为什么|\b(?:textbook|workbook|lesson|how to)\b/i.test(q)&&
  /[«“「"]\s*\p{Script=Latin}|[\p{Script=Latin}]\s*[,，、;；\n]\s*\p{Script=Latin}/u.test(q);
}
function intent(q,last,role,imported){
 if(imported)return 'homework';
 if(role)return 'turn';
 if(formQuestion(q)||sentenceWriting(q)||vocabularyAssignment(q))return 'homework';
 if(/怎么|怎样|what happens|how would|如何|功能|怎么生成|怎么写|怎么保存|how (?:can|do|should|would|to|does)|不要|别帮|不想|what is the/i.test(q))return 'chat';
 if(/^(?:请|帮我|请帮我)?(?:把\s*)?(?:保存|收藏|加入词库|(?:save|add)(?=\s|[:：]|$))\s*[:：]?\s*(?:这个词|它|到词库|this word|[\p{Script=Latin}’'-]+)?[。！!]?$/iu.test(q)||
 /^(?:请)?把\s*(?:这个词|它|[\p{Script=Latin}’'-]+)\s*(?:加入词库|存入词库|保存到词库)[。！!]?$/iu.test(q))return 'save';
 if(/^(请|帮我|请帮我)?(查询|查一下|查词|查|(?:lookup|look up)(?=\s|[:：]|$))\s*[:：]?/i.test(q))return 'lookup';
 if(/\btranslate\b.*\b(?:into|to) french\b/i.test(q))return 'chat';
 if(/^(请|帮我|请帮我)?(翻译|朗读|读一下|读|(?:translate|read)(?=\s|[:：]|$))\s*[:：]?/i.test(q))return 'read';
 if(/角色扮演|role[ -]?play|陪我练习对话/i.test(q))return 'turn';
 if(/词表|词汇表|单词|vocabulaire|vocabulary|words/i.test(q)&&/(?:\bp\.?|page)\s*\d|页/i.test(q))return 'course';
 if(/作业|默写|变位|homework|conjugat/i.test(q))return 'homework';
 if(/对话|dialogue|dialog\b/i.test(q)&&/生成|改成|编成|写|create|generate|write|convert|make/i.test(q))return 'dialogue';
 if(/(?:写|生成|创作).*(?:文章|短文|故事)|(?:write|generate).*(article|story)/i.test(q))return 'article';
 if(/课|教材|练习册|页|lesson|workbook|textbook|cahier|page|unit\s*\d/i.test(q))return 'course';
 if(last?.type==='homework'||last?.type==='course')return last.type;
 return 'chat';
}
function extractFrench(q,last){
 const text=q.replace(/^(?:请帮我|请|帮我)?(?:翻译|朗读|读一下|读|查询|查一下|查词|查|(?:translate|read)(?=\s|[:：]|$)|(?:lookup|look up)(?=\s|[:：]|$)|保存|收藏|加入词库|(?:save|add)(?=\s|[:：]|$)|把)\s*[:：]?\s*/i,'')
  .replace(/(?:加入词库|存入词库|保存到词库|到词库)?[。！]?$/,'').trim();
 if(!text||/^(这个词|它|this word)$/i.test(text))return last?.word||'';
 return text;
}
function inheritedScope(q,last){
 return !!last&&!last.scope&&/改成|convert/i.test(q)&&!/课|教材|lesson|unit/i.test(q);
}
function sizeChoice(q,standard,dialogue){
 const count=q.match(/([0-9,]+|(?:one|two|three|four|five|six|seven|eight|nine|ten|a) (?:hundred|thousand)|[零一二三四五六七八九十百千两上]+)\s*[- ]?(?:个?(?:单)?词|字|words?)/i);
 if(count){
  const n=count[1].replaceAll(',','');
  if(!dialogue&&/^(1000|一千|上千)$/.test(n))return 'extended';
  return null;
 }
 return dialogue&&standard==='extended'?null:standard;
}
// A newly named word takes priority over the model's previous explanation.
function formQuestion(input){
 const q=input.normalize().trim().toLowerCase().replace(/[。？！?.!]+$/,'').trim();
 const zh=q.replace(/\s/g,'').match(/^(?:请|帮我|列出|给出|给我|看看|解释|写出|说说|一下|动词|法语)*([a-zà-öø-ÿœ]+)(?:的|有|怎么|如何|有哪些|都有|各种|多种|不同|所有|几种|哪些|什么|动词|现在时|六个|六种|人称|各个)*(?:形态|形式|变位|变形|变化)(?:表|列表|有哪些|是什么|呢|吗|一下)?$/);
 const other=q.match(/^(?:forms of|present tense of|conjugate|les formes de|conjuguez?|conjugaison de)\s+([a-zà-öø-ÿœ]+)(?: au présent| in the present tense)?$/)
  ||q.match(/^([a-zà-öø-ÿœ]+) (?:forms|conjugation|au présent)$/);
 const word=(zh||other)?.[1];
 return word&&/^(habit|habits|habitude|habiter|aller|avoir|faire|être|parler)$/.test(word)?word:null;
}
function formAnswer(word,language,verbs){
 const zh=language==='zh-CN',fr=language==='fr';
 if(['habit','habits','habitude'].includes(word)){
  return {text:zh?'un habit → des habits（衣服，阳性名词）。\nune habitude → des habitudes（习惯，阴性名词）。\n如果你想问“居住”的动词变位，原形是 habiter。例如 J’habite à Paris.（我住在巴黎。）':
   fr?'Un habit → des habits (vêtements). Une habitude → des habitudes (ce que l’on fait régulièrement). Pour le lieu de résidence, on emploie habiter. J’habite à Paris.':
   'Un habit → des habits (clothes). Une habitude → des habitudes (a habit). For “to live somewhere”, use habiter. J’habite à Paris.'};
 }
 if(word==='habiter'){
  const heading=zh?'habiter（居住）· 直陈式现在时':fr?'Habiter · présent de l’indicatif':'Habiter (to live) · present indicative';
  const extra=zh?'现在分词 habitant · 过去分词 habité':fr?'Participe présent habitant · participe passé habité':'Present participle habitant · past participle habité';
  return {text:heading+'\n'+habiter(false,!zh&&!fr,fr)+'\n\n'+extra,paradigm:true};
 }
 if(!Object.hasOwn(verbs,word))return null;
 const subjects=['je','tu','il / elle / on','nous','vous','ils / elles'];
 const title=zh?'直陈式现在时':fr?'présent de l’indicatif':'present indicative';
 const header=zh?'人称 | 变位':fr?'Sujet | Forme':'Subject | Form';
 return {text:word+' · '+title+'\n'+header+'\n'+verbs[word].map((v,i)=>{
  const subject=subjects[i];
  return subject+' | '+(i===0&&/^[aeioué]/.test(v)?'j’':subject+' ')+v;
 }).join('\n')};
}
function habiter(question,english,fr=false){
 const rows=[
 ["J’habite","à Paris"],["Tu habites","près de la gare"],["Il / Elle / On habite","dans un petit village"],
 ["Nous habitons","en France"],["Vous habitez","à Lyon"],["Ils / Elles habitent","près de l’école"]
 ];
 const intro=fr?'Verbe régulier en -er. Remplacez -er par -e, -es, -e, -ons, -ez, -ent. Devant le h muet, je devient j’.':english?'Regular -er verb. Drop -er and add -e, -es, -e, -ons, -ez, -ent. Elide je before silent h.':
 'habiter 是规则第一组动词。去掉 -er，依次加 -e、-es、-e、-ons、-ez、-ent。h 不发音，je 省音成 j’。';
 return intro+(question?(fr?' Utilisez est-ce que pour poser une question.':english?' Use est-ce que to ask a question.':' 用 est-ce que 提问，元音前写成 est-ce qu’。'):'')+
 '\n'+(fr?'Forme | Exemple':english?'Form | Example':'变位 | 例句')+'\n'+rows.map(([form,end])=>{
  const phrase=form.replace(/(Il|Ils) .*? habit/,'$1 habit')+' '+end;
  return form+' | '+(question?'Est-ce '+(/^I/.test(phrase)?"qu’":'que ')+phrase[0].toLowerCase()+phrase.slice(1)+' ?':phrase+'.');
 }).join('\n');
}
if(typeof module!=='undefined')module.exports={inheritedScope,intent,extractFrench,sizeChoice,habiter,formQuestion,formAnswer};

// Old imports have no parent links. Only wholly linear archives may use position.
function ancestors(thread,parent,limit=8){
 const all=thread?.messages||[];
 const end=parent==null?-1:all.findIndex(m=>m.id===parent);
 if(end<0)return [];
 const linked=all.some(m=>m.parent!=null),chain=[];
 let key=parent;
 for(let i=end;i>=0&&chain.length<limit;i--){
  const m=all[i];
  if(linked&&m.id!==key)continue;
  chain.push(m);
  if(linked&&m.parent==null)break;
  key=m.parent;
 }
 return chain;
}
function recentTurns(thread,results,parent){
 const turns=[];
 for(const m of ancestors(thread,parent)){
  const answer=results[m.resultId]||m.answer;
  if(m.studyTool||m.practicePlan||answer?.tool||answer?.archiveId||answer?.type==='tutorial'||answer?.type==='practice')break;
  if(!answer)continue;
  const text=answer.text||answer.lines?.map(row=>row.join(' ')).join('\n');
  if(text)turns.unshift({question:(m.prompt.slice(0,450)+(m.images?'\nScreenshot: '+m.images.map(x=>x.text).join('\n').slice(0,500):'')+(m.quote?'\nQuote: '+m.quote.slice(0,140):'')).slice(0,600),answer:text.slice(0,turns.length?900:2400)});
  if(m.quote||m.images?.length||m.topicReset)break;
 }
 return turns;
}
function columnFollowup(q,thread,results,parent){
 if(!/(?:左|右)(?:边|侧|列|栏)|(?:left|right) (?:column|side)/i.test(q)||/页|教材|课|\d|page|lesson/i.test(q))return '';
 for(const m of ancestors(thread,parent)){
  const r=results[m.resultId];
  if(r?.type!=='course'){
   if(!m.studyTool&&!m.quote&&!m.topicReset&&/^(?:why|为什么|为啥|解释一下|继续|音标|给我音标|explain|ipa)[?？。!！ ]*$/i.test(m.prompt))continue;
   break;
  }
  const page=r.drill&&r.sources?.[0]?.printed;
  return page?'P'+page+' vocabulary '+q:'';
 }
 return '';
}
if(typeof module!=='undefined')Object.assign(module.exports,{recentTurns,columnFollowup});

// Only the current request can override the account preference.
function replyLanguage(prompt, fallback){
 const q=prompt.replace(/“[^”]*”|"[^"]*"|«[^»]*»|「[^」]*」|`[^`]*`/g,' ').trim().toLowerCase();
 const names={'中文':'zh-CN','汉语':'zh-CN','普通话':'zh-CN','英文':'en','英语':'en','法语':'fr','法文':'fr',english:'en',anglais:'en',french:'fr',français:'fr',chinese:'zh-CN',chinois:'zh-CN'};
 const requested=q.match(/^(?:请)?只(?:给我|给|要|用|看|保留|输出)(中文|汉语|普通话|英文|英语|法语|法文)(?:的)?(?:例句|句子|答案|译文|原文|版)?[!。！. ]*$/)
  ||q.match(/(?:用|以|换成|切换到|^)(?:简体)?(中文|汉语|普通话|英文|英语|法语|法文)(?=(?:来|重新|再|重)?\s*(?:答|回答|回复|说|讲|解释|说明|写|输出|解答|介绍|分析|总结|翻译|[，,。！!]|$))/)
  ||q.match(/(中文|汉语|英文|英语|法语|法文)\s*(?:回答|回复|解答|解释)/)
  ||q.match(/(?:\b(?:answer|reply|respond|explain|write|réponds?|répondez|explique[rz]?)(?:\s+\w+){0,4}\s+|^|[,，。.!?]\s*)(?:in|en)\s+(english|french|chinese|anglais|français|chinois)\b/);
 if(requested)return names[requested[1]];
 if(/^(?:请)?(?:用|以)(?:中文|汉语)[，,：: ]/.test(q))return 'zh-CN';
 if(/^(?:请)?(?:用|以)(?:英语|英文)[，,：: ]/.test(q))return 'en';
 if(/^(?:请)?(?:用|以)(?:法语|法文)[，,：: ]/.test(q))return 'fr';
 if(/\p{Script=Han}/u.test(q))return 'zh-CN';
 // A preceding sentence can be the example, followed by the actual question.
 const question=q.split(/[.!?]\s+/).at(-1);
 if(/^(?:why|which|where|who|what|how)\b.*\?$/.test(question))return 'en';
 if(/^(?:pourquoi|quels?|quelles?|où|qui|que|comment|est-ce|faut-il)\s.*\?$/.test(question))return 'fr';
 if(/^(?:now (?:make|change|use)|switch to|make (?:it|this|that)|change the subject|new subject)\b/.test(q))return 'en';
 if(/^(?:un autre exemple|peux-tu|une autre phrase)\b/.test(q))return 'fr';
 if(/^(?:in |for |now |given ).{0,120}\b(?:do|does|did|can|should|how|why|what|ask me)\b.*[?.!]$/.test(q))return 'en';
 if(/^(?:dans |avec |pour |en ).{0,120}\b(?:pourquoi|comment|quelle?|est-ce|faut-il)\b.*\?/.test(q))return 'fr';
 if(/^(?:in (?:one|two|a single) sentences?|briefly|please |hi,? )?\s*(?:quiz me|test me|what|where|why|which|when|who|how|can|could|would|do|does|is|are|explain|give|tell|show|help|list|write|conjugate|translate|look up|summari[sz]e|i |my |the )\b|\b(?:gender of|meaning|means|pronunciation|pronounce|difference between|in english|please|word list)\b/i.test(q))return 'en';
 if(/^(?:bonjour[, !]+)?(?:qu[’']|quel(?:le)?s?\b|que |qui |pourquoi\b|où\b|quand\b|comment(?=\s)|combien\b|est-ce|peux|pouvez|explique|donne|conjugue|traduis|je |j[’']|c[’']est|ça va|tu |vous |est |fais )/i.test(q)||/\b(?:veux|suis|signifie|veut dire|sont|voudrais)\b.*[?？]/.test(q))return 'fr';
 return fallback;
}
if(typeof module!=='undefined')module.exports.replyLanguage=replyLanguage;

// Only explicit learner requests can start a local study tool.
function teachingTool(prompt){
 // Match the whole command. A discussion about an action is not permission to start it.
 if(/[\n“”「」«»"\x60]/.test(prompt))return null;
 const q=prompt.trim().replace(/[.?!？！。]+$/,'').trim()
  .replace(/^(?:(?:请|帮我|给我|来一轮|来一次|开始)|(?:please|start|give me|a) )+/i,'')
  .replace(/(?:吧|一下| please)$/i,'');
 if(/不要|不想|怎么|如何|什么意思|为什么|(?:do not|don't|how to|why)\b/i.test(q))return null;
 if(/^(?:(?:继续|接着)(?:上次|上一轮|刚才|未完成的)?的?(?:练习|训练|测试)|(?:resume|continue) (?:my |the )?(?:last |previous )?(?:quiz|practice|session))$/i.test(q))return 'resume';
 if(/^(?:再考我|再练一次|相同练习|quiz me again|test me again)$/i.test(q))return 'again';
 if(/^(?:把刚才错的(?:再练一遍|整理出来)|整理.{0,6}错题|(?:复习|重练)(?:一下)?(?:我的)?错题|(?:review|show|practi[cs]e) (?:my )?(?:last )?mistakes)$/i.test(q))return 'mistakes';
 if(/^(?:(?:先|只|专门)?(?:练|复习|巩固)(?:一下)?(?:我的)?(?:历史|所有|反复答错的)错题|(?:我|我的)?(?:有哪些|哪些|哪里)(?:地方)?(?:还|比较)?薄弱|我的薄弱点(?:有哪些|是什么)?|(?:show|review|practi[cs]e) (?:my )?(?:weak points|unresolved mistakes)|what are my weaknesses|quels sont mes points faibles|只练错题|先练错题)$/i.test(q))return 'weak';
 if(/^(?:今日计划|我?今天我?(?:应该|该|要)?(?:学|复习|练习)什么好?|(?:根据我的?(?:学习记录|进度|错题|词库)[，, ]*)?(?:帮我)?(?:安排|规划|制定)(?:一下)?(?:今天|今日)(?:的)?(?:学习|复习)(?:计划)?|今天的?(?:学习|复习)计划|what should i (?:study|review|practi[cs]e) today|(?:plan my|my daily) (?:study|review)(?: session)?|que dois-je (?:réviser|étudier) aujourd['’]hui|五分钟快练|制定.{0,4}学习计划|today['’]s plan|quick practice)$/i.test(q))return 'plan';
 if(/^(?:模拟(?:考试|测验|测试)|mock exam)$/i.test(q))return 'exam';
 if(/^(?:语法专项(?:练习)?|语法练习|练习语法|grammar practice)$/i.test(q))return 'grammar';
 return null;
}
// Keep Chinese writing requests out of the French audio/IPA extractor.
function sentenceWriting(q){
 return /^(?:请帮我|请|帮我)?(?:用法语)?(?:写(?:法语)?句子|造句|翻译成法语|翻成法语|逐句翻译|翻译|(?:就|只要)?最简单的|简单一点|只给法语|只要答案)[：:，,\s]*[«“「"]?\s*[\u4e00-\u9fff]/.test(q.trim())
  && !/[a-zà-öø-ÿœ]|发音|音标|朗读|怎么读|教材|练习册|第\d+页|如何|怎么翻译|不要|英文|英语/i.test(q);
}
function teachingStyle(q,profile,prior){
 const level=/^[ABC][12]$/.test(profile.level)?profile.level:'A1';
 const guided=/苏格拉底|引导我|不要直接给答案|socratic|guide me/i.test(q);
 const brief=/最简单|再简单点|只给法语|只要答案|简单一点|简短|简洁|brief|simpler/i.test(q);
 const detail=/详细|detail/i.test(q);
 const style=guided?'guided':brief?'brief':detail?'detailed':/普通问答|直接回答|normal mode/i.test(q)?'normal':prior||profile.depth||'normal';
 return {style,level,detailed:style!=='guided'&&style!=='brief'};
}
if(typeof module!=='undefined')Object.assign(module.exports,{teachingTool,teachingStyle});

// Resolve a reading from learner text only. Never mine generated answers or a unit glossary.
function phraseRequest(prompt,history,results,parent,quote='',imported=false){
 const clean=s=>(s||'').normalize().replace(/\s+/g,' ').trim().replace(/^[“"«「]\s*|\s*[”"»」]$/g,'');
 const valid=s=>s.length<=500&&!/\b(?:pronunciation|meaning|pronounce|in french|in english|in chinese|phonetics?)\b/i.test(s)&&/[a-zà-ÿœ]/i.test(s)&&/^[a-zA-ZÀ-ÖØ-öø-ÿŒœŸ0-9 '’‘".,;:?!…«»()/–—%€&-]+$/.test(s)
  &&! /^(?:ipa|hello|what|how|why|please|can you|give me|explain|help|translate|read|show|tell|this|the|pronounce|it|that|and|meaning|audio|play|lesson|unit|workbook|page|vocabulary|quiz|conjugate|write|generate|find|repeat|i want|u\d+|p\d+)\b/i.test(s);
 function explicit(s){
  const zh=s.replace(/\bipa\b/ig,'').match(/[a-zÀ-ÿœŒ][a-zÀ-ÿœŒ0-9 ’'.,;:?!…–—-]*/gi);
  if(/\p{Script=Han}/u.test(s))return zh?.length===1?clean(zh[0]).replace(/[,:;]$/,''):'';
  const quoted=s.match(/[“"«「](.*?)[”"»」]/);
  if(quoted)return clean(quoted[1]);
  // Strip the language qualifier only inside a recognized request. Keep French
  // words such as "français" and interior punctuation in the actual target.
  const target=text=>clean(text).replace(/^['‘](.+)['’]$/,'$1');
  const body=s.replace(/\?+$/,'').trim().replace(/[, ]+please[.!]?$/i,'')
   .replace(/\s+in (?:french|english|chinese)[.!]?$/i,'').trim();
  const french=body.match(/^(?:que (?:signifie|veut dire)|(?:la )?prononciation de|comment (?:on |se )?prononce|comment lire|lis(?:ez)? à voix haute|tradui[st])\s+(.+)$/i);
  if(french)return target(french[1].replace(/ en (?:anglais|chinois)$/i,''));
  const passive=body.match(/^how (?:is|are) (.+?) pronounced$/i);
  if(passive)return target(passive[1]);
  const meaning=body.match(/^what does (.+) mean[.!]?$/i);
  if(meaning)return target(meaning[1]);
  const prefix=body.match(/^(?:(?:please|can you|could you|how (?:do (?:i|you|we)|to)|give me(?: the)?|show me(?: the)?|tell me the|what(?:['’]s| is)(?: the)?)\s+)*(?:pronounce|play|read(?: aloud)?|translate|(?:french )?(?:pronunciation|audio|ipa|meaning)(?: and (?:audio|ipa|meaning|pronunciation))*(?: of| for)?|comment prononcer|prononce[rz]?|lis|lire)(?:\s*[:：]\s*|\s+|$)(.*)$/i);
  if(prefix)return target(prefix[1].replace(/ (?:for me|aloud|again)$/i,''));
  const suffix=body.replace(/[.!]+$/,'').match(/^(.+?)(?:\s*[,;:–—-]\s*|\s+)(?:(?:french|in) )?(?:pronunciation|ipa|meaning|audio|phonetics?|phonetic transcription)(?:\s+(?:and|&)\s+(?:pronunciation|ipa|meaning|audio|phonetics?))*$/i);
  if(suffix)return target(suffix[1]);
  // Unparsed English prose or an explanation request is never a safe audio payload.
  if(/\b(?:pronounced?|pronunciation|meaning|phonetics?|audio|ipa|read aloud|prononciation|prononcer)\b/i.test(s))return s==='IPA'?'':null;
  return s;
 }
 const ask=s=>/音标|标音|发音|语音|朗读|怎么读|念一下|读一下|读出来|怎么念|意思|翻译|读音|听一下|读一遍|播放|怎么连读|翻成中文|读给我听|再听一遍|再念一次|^que (?:signifie|veut dire)|^ça veut dire quoi|^comment lire|^tradui[st] |\b(?:ipa|phonetics?|pronounc\w*|pronunciation|audio|read aloud|meaning|prononcer|prononciation)\b|^what does .+ mean\b|^(?:play|read|translate)\s/i.test(s);
 const q=clean(prompt);
 if(!imported&&(sentenceWriting(prompt)||vocabularyAssignment(prompt)))return null;
 const reject=s=>/不要|不想|别读|为什么|区别|规则|什么是音标|教材|练习册|单词表|词表|词汇表|选择题|怎么设置|设置|切换|语音额度|不能|不了|没有|出错|失败|doesn.t work|\b(?:why|rules?|settings|quota|error|don.t|what is ipa)\b/i.test(s);
 // Reject negative requests, diagnostics and metalinguistic questions before
 // trying a quote or an earlier French target.
 const discussion=/不对|怎么关|无法|没听懂|错误|坏了|按钮|这不是|不是我要|^ne (?:lis|prononce)|^pourquoi|^comment améliorer|\b(?:do not|cannot|can't|not working|doesn't|slowly|quota|speed|stopped|broken|change the voice|guide|feedback|difference|compare|improve|my pronunciation|réglages|cassé|différence)\b/i;
 if(!imported&&(discussion.test(q)||/\btranslate\b.*\b(?:into|to) french\b/i.test(q)))return null;
 const readingCue=ask(q);
 const instruction=/^(?:trouvez|cherchez|regardez|écoutez|ouvrez|lisez)\s/i.test(q);
 if(imported||(instruction&&!readingCue&&valid(q))){
  // A single OCR instruction is a phrase. Keep multi-question assignments in Homework.
  return valid(q)&&q.length<=180&&!/[.!?]\s+\S|\d|^(?:conjugu|complét|répond|écri|transform|associez|choisi|mettez)/i.test(q)
    ?{text:q,source:imported?'ocr':'explicit'}:null;
 }
 if(reject(q)||/怎么翻译成法语|用法语怎么说|翻译成法语|translate .* into french/i.test(q))return null;
 // Parse before clean() removes the last closing guillemet. Each row is a separate TTS request.
 const list=(sentences,expected)=>({source:'list',text:sentences.join('\n'),expected});
 const aloud=/朗读|读一下|读一遍|读出来|念一下|发音|语音|听一下|大声读|读第|^(?:请)?读(?:以下|下面)|\b(?:read|pronounce|play|lis|lisez|prononcez)\b/i.test(q);
 if(aloud){
  const raw=prompt.normalize().trim();
  const groups=[...raw.matchAll(/«([^«»]*)»|“([^“”]*)”|「([^「」]*)」|"([^"]*)"/g)];
  const header=raw.split(/[«“「"\n：:]/,1)[0];
  const count=header.match(/(\d+)\s*(?:个)?(?:句|sentences?|phrases?)/i);
  const expected=count?Number(count[1]):undefined;
  const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  let sentences=[];
  if(groups.length>1||groups.length===1&&expected){
   sentences=groups.map(m=>clean(m.slice(1,5).find(x=>x!==undefined)));
  }else if(!groups.length&&lines.length>=3&&/朗读|读一下|大声读|以下|下面|read|play|lisez/i.test(lines[0])){
   sentences=lines.slice(1).map(x=>clean(x.replace(/^\d+\s*[.)、:：]\s*/,'')));
  }
  if(sentences.length){
   if(!sentences.every(valid))return {source:'invalid'};
   return list(sentences,expected);
  }
 }
 const correction=/的(?:啊|呀|呢|啦)[！。？!?.]*$/.test(q);
 const requested=readingCue||aloud;
 if(!requested&&!correction)return null;
 const referent=/^(?:how (?:is|are) (?:it|they|that|this) pronounced|what about (?:its|the) pronunciation|(?:please )?(?:read|play|pronounce) (?:it|that|this)(?: again| aloud)?|what does (?:this|that|it) mean)(?: in french)?[.!?]*$/i.test(q);
 const text=referent?'':explicit(q);
 if(text===null)return null;
 if(valid(text)&&(!correction||requested||history?.messages.some(m=>m.id===parent&&ask(m.prompt))))return {text,source:'explicit'};
 if(correction)return null;
 if(text&&!/^(?:it|this|that|this (?:phrase|sentence|word)|that (?:phrase|sentence|word))\??$/i.test(text)
    &&!/^(?:(?:the|give|me|its|and|ipa|pronunciation|meaning|audio|please|phonetics?|for|this|that|word|sentence|phrase|of|it)[ ,.!?]*)+$/i.test(q))return null;
 if(quote)return valid(clean(quote))?{text:clean(quote),source:'quote'}:{source:'missing'};
 const messages=history?.messages||[];
 let key=parent;
 for(let i=0;i<8&&key;i++){
  const m=messages.findLast(x=>x.id===key);
  if(!m)break;
  const r=results[m.resultId]||m.answer;
  if(r?.tool||r?.archiveId||r?.drill||r?.lines||m.practicePlan||m.studyTool||m.type==='course'||m.type==='bankImport')return null;
  if(r?.sentenceList){
   const sentences=r.text.split('\n');
   if(!sentences.every(valid))return {source:'invalid'};
   const index=q.match(/第\s*(\d+)\s*(?:个)?句|(?:sentence|phrase)\s*(\d+)/i);
   if(index){
    const text=sentences[Number(index[1]||index[2])-1];
    return text?{text,source:'reading'}:{source:'index'};
   }
   return aloud?list(sentences):null;
  }
  // Re-resolve legacy cards whose saved word still includes the English request.
  if(r?.word){
   const text=valid(r.word)?r.word:ask(r.word)?explicit(r.word):'';
   if(text&&valid(text))return {text,source:'reading'};
  }
  const prior=clean(m.images?.length===1?m.images[0].text:m.prompt);
  const target=ask(prior)||/的[啊呀呢啦]$/.test(prior)?explicit(prior):prior;
  if(target&&valid(target)&&!reject(prior))return {text:target,source:m.imported?'ocr':'previous'};
  if(m.quote&&valid(clean(m.quote)))return {text:clean(m.quote),source:'quote'};
  if(!ask(prior)||reject(prior))break;
  key=m.parent;
 }
 // A meaning question with no safe reading target belongs in the conversation.
 if(/意思|翻译|meaning|translate/i.test(q)&&!/音标|发音|朗读|读音|语音|IPA|audio|pronunc/i.test(q)&&!aloud)return null;
 return {source:'missing'};
}
if(typeof module!=='undefined')module.exports.phraseRequest=phraseRequest;
