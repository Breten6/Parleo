'use strict';
function intent(q,last,role,imported){
 if(imported)return 'homework';
 if(role)return 'turn';
 if(/怎么|怎样|what happens|how would|如何|功能|怎么生成|怎么写|怎么保存|how (?:can|do|should|would|to|does)|不要|别帮|不想|what is the/i.test(q))return 'chat';
 if(/^(?:请|帮我|请帮我)?(?:把\s*)?(?:保存|收藏|加入词库|(?:save|add)(?=\s|[:：]|$))\s*[:：]?\s*(?:这个词|它|到词库|this word|[\p{Script=Latin}’'-]+)?[。！!]?$/iu.test(q)||
 /^(?:请)?把\s*(?:这个词|它|[\p{Script=Latin}’'-]+)\s*(?:加入词库|存入词库|保存到词库)[。！!]?$/iu.test(q))return 'save';
 if(/^(请|帮我|请帮我)?(查询|查一下|查词|查|(?:lookup|look up)(?=\s|[:：]|$))\s*[:：]?/i.test(q))return 'lookup';
 if(/^(请|帮我|请帮我)?(翻译|朗读|读一下|读|(?:translate|read)(?=\s|[:：]|$))\s*[:：]?/i.test(q))return 'read';
 if(/角色扮演|role[ -]?play|陪我练习对话/i.test(q))return 'turn';
 if(/词表|词汇表|单词|vocabulaire|vocabulary|words/i.test(q)&&/(?:\bp\.?|page)\s*\d|页/i.test(q))return 'course';
 if(/作业|默写|变位|homework|conjugat/i.test(q))return 'homework';
 if(/对话|dialogue|dialog\b/i.test(q)&&/生成|改成|写|create|generate|write|convert|make/i.test(q))return 'dialogue';
 if(/(?:写|生成|创作).*(?:文章|短文|故事)|(?:write|generate).*(article|story)/i.test(q))return 'article';
 if(/课|教材|练习册|页|lesson|workbook|textbook|page|unit\s*\d/i.test(q))return 'course';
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
function habiter(question,english){
 const rows=[
 ["J’habite","à Paris"],["Tu habites","près de la gare"],["Il / Elle / On habite","dans un petit village"],
 ["Nous habitons","en France"],["Vous habitez","à Lyon"],["Ils / Elles habitent","près de l’école"]
 ];
 const intro=english?'Regular -er verb. Drop -er and add -e, -es, -e, -ons, -ez, -ent. Elide je before silent h.':
 'habiter 是规则第一组动词。去掉 -er，依次加 -e、-es、-e、-ons、-ez、-ent。h 不发音，je 省音成 j’。';
 return intro+(question?(english?' Use est-ce que to ask a question.':' 用 est-ce que 提问，元音前写成 est-ce qu’。'):'')+
 '\n'+(english?'Form | Example':'变位 | 例句')+'\n'+rows.map(([form,end])=>{
  const phrase=form.replace(/(Il|Ils) .*? habit/,'$1 habit')+' '+end;
  return form+' | '+(question?'Est-ce '+(/^I/.test(phrase)?"qu’":'que ')+phrase[0].toLowerCase()+phrase.slice(1)+' ?':phrase+'.');
 }).join('\n');
}
if(typeof module!=='undefined')module.exports={inheritedScope,intent,extractFrench,sizeChoice,habiter};

function recentTurns(thread,results,parent){
 const end=thread?.messages.findIndex(m=>m.id===parent)??-1;
 const turns=[];
 for(let i=end;i>=0&&turns.length<8;i--){
  const m=thread.messages[i],answer=results[m.resultId]||m.answer;
  if(!answer)continue;
  const text=answer.text||answer.lines?.map(row=>row.join(' ')).join('\n');
  if(text)turns.unshift({question:m.prompt.slice(0,600),answer:text.slice(0,turns.length?900:2400)});
 }
 return turns;
}
function columnFollowup(q,thread,results,parent){
 if(!/(?:左|右)(?:边|侧|列|栏)|(?:left|right) (?:column|side)/i.test(q)||/页|教材|课|\d|page|lesson/i.test(q))return '';
 const end=thread?.messages.findIndex(m=>m.id===parent)??-1;
 for(let i=end;i>=0&&i>end-8;i--){
  const r=results[thread.messages[i].resultId];
  if(r?.type!=='course')continue;
  const page=r.drill&&r.sources?.[0]?.printed;
  return page?'P'+page+' vocabulary '+q:'';
 }
 return '';
}
if(typeof module!=='undefined')Object.assign(module.exports,{recentTurns,columnFollowup});
