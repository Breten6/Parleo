const assert=require('node:assert/strict');
const {intent,extractFrench,sizeChoice,habiter}=require('../web/intents');
for(const q of ['怎么生成对话？','怎么保存单词','不要保存 bonjour','How do I write an article?','保存 bonjour 吗？'])assert.equal(intent(q),'chat');
assert.equal(intent('保存 bonjour',null,false,true),'homework');
assert.equal(intent('把这个词加入词库'),'save');
assert.equal(extractFrench('把这个词加入词库',{word:'ami'}),'ami');
assert.equal(sizeChoice('写两百词的文章','long'),null);
assert.match(habiter(true,false),/Est-ce qu’ils habitent/);
assert.match(habiter(false,false),/Il habite dans/);
assert.equal(intent('Generate a dialogue about shopping'),'dialogue');
assert.equal(intent('请问怎样生成对话？'),'chat');
assert.equal(intent('What happens when I write a story?'),'chat');
assert.equal(sizeChoice('写一篇500个单词的文章','short'),null);
assert.equal(sizeChoice('write a two hundred word story','short'),null);
assert.ok(require('../web/intents').inheritedScope('改成两人对话',{scope:null}));
for(const q of ['saveur','addiction','addition','savez-vous','reading']){
 assert.equal(intent(q),'chat');
 assert.equal(extractFrench(q),q);
}
assert.equal(intent('save bonjour'),'save');
assert.equal(extractFrench('save: bonjour'),'bonjour');
const {recentTurns,columnFollowup}=require('../web/intents');
const th={messages:[{id:'a',prompt:'P31',resultId:'a'},{id:'b',prompt:'Why?',answer:{text:'Because'}},{id:'c',prompt:'later',answer:{text:'future'}}]};
const results={a:{type:'course',text:'adresse',drill:[['adresse']],sources:[{printed:31}]}};
assert.deepEqual(recentTurns(th,results,'b'),[{question:'P31',answer:'adresse'},{question:'Why?',answer:'Because'}]);
assert.equal(columnFollowup('那右边呢',th,results,'b'),'P31 vocabulary 那右边呢');
assert.deepEqual(recentTurns(null,results,'b'),[]);
const {replyLanguage}=require('../web/intents');
for(const [prompt,expected] of [
 ['bon','en'],['bien ?','en'],['请用法语解释 bon','fr'],['英文回答，怎么读？','en'],
 ['Comment ça va ?','fr'],['What does “你好” mean?','en'],['Answer in Chinese: why?','zh-CN'],
 ['用中文回答，what is bon?','zh-CN'],['Réponds en anglais, pourquoi ?','en'],
 ['“Answer in French” 是什么意思？','zh-CN'],['bon 和 bien 有什么区别？','zh-CN']
])assert.equal(replyLanguage(prompt,'en'),expected,prompt);
assert.equal(replyLanguage('bien','zh-CN'),'zh-CN');
assert.equal(replyLanguage('Au musée il y a beaucoup de monde. Pourquoi de ici ?', 'zh-CN'),'fr');
assert.equal(replyLanguage('Je mange. Why is there no s?', 'zh-CN'),'en');
assert.equal(replyLanguage('Answer in English. Pourquoi du pain ?', 'zh-CN'),'en');
assert.equal(replyLanguage('How do I say bon?','zh-CN'),'en');

{
 const {phraseRequest:resolve}=require('../web/intents');
 const fr='Trouvez un ami français';
 const messages=[
  {id:1,imported:true,prompt:'Trouvez un ami\nfrançais',resultId:1},
  {id:2,parent:1,prompt:'我要意思和音标和发音',resultId:2}
 ];
 const results={1:{type:'homework',text:'Find a French friend'},2:{type:'homework',text:'ton adresse'}};
 assert.equal(resolve(messages[0].prompt,null,{},null,'',true).text,fr);
 assert.equal(resolve(messages[1].prompt,{messages},results,1).text,fr);
 for(const q of [fr+'的啊',fr+'的发音','给我音标','这句话的语音','How do I pronounce it?', 'IPA please']){
  assert.equal(resolve(q,{messages},results,2)?.text,fr,q);
 }
 assert.equal(resolve('请朗读 Vous êtes Madame Falco ?', {messages},results,2).text,'Vous êtes Madame Falco ?');
 assert.equal(resolve('给我发音',{messages:[]},results,2).source,'missing');
 assert.equal(resolve('什么意思？',{messages:[{id:2,prompt:'用法语解释 bien'}]},results,2),null);
 assert.equal(resolve('给我发音',{messages},results,2,'Ça va ?').text,'Ça va ?');
 assert.equal(resolve('我要发音',{messages},{1:{drill:[['ami']]}},1),null);
 assert.equal(resolve('为什么法语的发音规则是这样？',{messages},results,1),null);
 assert.equal(resolve('Conjuguer habiter au présent.',null,{},null,'',true),null);
}

{
 const {formQuestion,formAnswer}=require('../web/intents');
 for(const prompt of ['habiter的多种形态','请给我 habiter 的六个人称变位表','habiter怎么变形？','forms of habiter','Conjuguez habiter au présent']){
  assert.equal(intent(prompt,{type:'course'}),'homework');
  assert.equal(formQuestion(prompt),'habiter');
 }
 for(const prompt of ['habiter 的过去时变位','不要解释habiter的多种形态','翻译 habiter','写一篇含 habiter 的文章','habiter和habitude有什么区别','habiter的否定形式']){
  assert.equal(formQuestion(prompt),null);
 }
 const noun=formAnswer(formQuestion('habit的多种形态'),'zh-CN',{}).text;
 assert.match(noun,/un habit → des habits（衣服/);
 assert.match(noun,/une habitude → des habitudes（习惯/);
 const verb=formAnswer(formQuestion('habiter的多种形态'),'zh-CN',{}).text;
 for(const expected of ['J’habite','Tu habites','On habite','Nous habitons','Vous habitez','Elles habitent','habitant','habité'])assert(verb.includes(expected));
 assert.doesNotMatch(verb,/je habite|habitude|习惯/i);
 assert.equal(formQuestion('être的多种形式'),'être');
}

{
 const {phraseRequest,teachingStyle}=require('../web/intents');
 for(const q of ['写句子：« 我喜欢阅读» « 我喜欢舞蹈» 拍照',
                 '就最简单的« 我喜欢阅读» « 我喜欢舞蹈» « 我喜欢拍照»','翻译成法语：我喜欢唱歌、画画']){
  assert.equal(intent(q),'homework',q);
  assert.equal(phraseRequest(q,{messages:[]},{},null),null);
 }
 assert.equal(phraseRequest('翻译 Bonjour madame.',{messages:[]},{},null)?.text,'Bonjour madame.');
 assert.equal(teachingStyle('就最简单的«我喜欢阅读»',{}).style,'brief');
}

{
 const {phraseRequest:parse}=require('../web/intents');
 const sample="大声朗读以下8个句子« Moi, je m'appelle Marie » « Toi, tu t'appelles Hélène » « Nous sommes chinois, et vous? » « Il va au cinéma, et elle? » « Pascal aime la musique, et toi? » « Nous sommes avec eux. » « Ils vont chez elle. »";
 const old={messages:[{id:'a',prompt:'Bonjour',answer:{word:'Bonjour'}}]};
 const list=parse(sample,old,{},'a');
 assert.equal(list.source,'list');assert.equal(list.expected,8);
 assert.equal(list.text.split('\n').length,7);
 assert.equal(list.text.split('\n')[2],'Nous sommes chinois, et vous?');
 const history={messages:[{id:'b',prompt:sample,answer:{text:list.text,sentenceList:true}}]};
 assert.equal(parse('再读一遍',history,{},'b').text,list.text);
 assert.equal(parse('朗读第3句',history,{},'b').text,'Nous sommes chinois, et vous?');
 assert.equal(parse('朗读第8句',history,{},'b').source,'index');
 for(const q of ['朗读「Bonjour」“Merci”','Read aloud "Bonjour" «Merci»','大声读以下两句\n1. Bonjour\n2. Merci']){
  assert.equal(parse(q,null,{}).text,'Bonjour\nMerci',q);
 }
 assert.equal(parse('不要朗读«Bonjour» «Salut»',null,{}),null);
 assert.equal(parse('朗读«Bonjour» «中文»',old,{},'a').source,'invalid');
 const long='Bonjour '.repeat(42).trim();
 assert.equal(parse('朗读«'+long+'»«'+long+'»',null,{}).text.length,2*long.length+1);
}
{
 const edited={messages:[...th.messages,{id:'edit',parent:'a',prompt:'Edited',answer:{text:'New'}}]};
 assert.deepEqual(recentTurns(edited,results,'edit').map(v=>v.question),['P31','Edited']);
 assert.equal(columnFollowup('右边',edited,results,'c'),'');
 assert.equal(replyLanguage('Dans « Elle court », pourquoi ce verbe ?', 'en'),'fr');
}
assert.equal(replyLanguage('Switch to nous, please.', 'zh-CN'),'en');
assert.equal(replyLanguage('Un autre exemple avec un animal.', 'zh-CN'),'fr');

{
 const {phraseRequest:parse}=require('../web/intents');
 const past={messages:[{id:1,prompt:'je suis Bowen',answer:{text:'Bonjour Bowen !'}}]};
 for(const [query,target] of [
  ['un pronunciation in french','un'],
  ["What does 'l’école' mean in French?",'l’école'],
  ['Read Bonjour Léa !','Bonjour Léa !'],
  ['trouvez la question meaning in french','trouvez la question'],
  ['Écoutez bien — meaning in English?','Écoutez bien'],
  ['je m’appelle Léa, pronunciation and meaning in French please','je m’appelle Léa'],
  ['pronunciation of un ami in French','un ami'],
  ['How do you pronounce aujourd’hui in French?','aujourd’hui'],
  ['What does ça va bien mean in French?','ça va bien'],
  ['“chez eux” meaning in English','chez eux'],
  ['French pronunciation of l’école','l’école'],
  ['bonjour IPA in French','bonjour'],
  ['regardez la photo meaning','regardez la photo'],
  ['Trouvez la question.','Trouvez la question.'],
  ['Je parle français. 的意思','Je parle français.'],
  ['Prononcez bonjour','bonjour']
 ]) assert.equal(parse(query,past,{},1)?.text,target,query);
 for(const query of ['un pronunciation in french','trouvez la question meaning in french']){
  assert.equal(replyLanguage(query,'zh-CN'),'en');
  const old={messages:[{id:1,prompt:query,answer:{word:query}}]};
  assert.equal(parse('再读一遍',old,{},1)?.text,query.split(/ (?:pronunciation|meaning)/)[0]);
 }
 for(const query of ['What is the difference between un and une?', 'Why is un pronounced this way?', 'Translate I love you into French','un pronunciation in French is wrong','What does this mean in French?']){
  assert.equal(parse(query,null,{},null)?.text,undefined,query);
 }
 assert.equal(parse('pronunciation in French',null,{},null)?.source,'missing');
 assert.equal(parse('pronunciation in French',null,{},null,'le garçon')?.text,'le garçon');
}

for(const q of ['抄写单词：livre、stylo，任选两个造句，给出音标和翻译','背诵并抄写方位介词« sur » « sous »，任选2个造句']){
 assert.equal(intent(q,{type:'course'}),'homework');
 assert.equal(require('../web/intents').phraseRequest(q,null,{},null),null);
 assert.equal(intent(q,null,true),'turn');
}
