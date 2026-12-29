const assert=require('node:assert/strict');
Object.assign(global,require('../web/intents.js'));
const {direct,recent}=require('../web/teacher-core.js');
const verbs={aller:['vais','vas','va','allons','allez','vont']};
const ask=(s,last)=>direct(s,last,'zh-CN',verbs);
assert.equal(ask('aller 呢',{}),null);
assert.equal(ask('疑问句里为什么要用 est-ce que',{verb:'aller'}),null);
assert.match(ask('改成疑问句',{verb:'aller'}).text,/Est-ce que je vais au parc/);
assert.match(ask('那 aller 呢',{verb:'avoir'}).text,/ils \/ elles vont/);
assert.equal(ask('我昨天去游泳池怎么说？'),null);
assert.match(ask('她们每天去图书馆怎么说？').text,/Elles vont à la bibliothèque tous les jours/);
assert.equal(ask('Je vais à Paris.'),null);
assert.equal(ask('“Je vas à Paris.”'),null);
assert.equal(ask('Tu vont au parc.').correction.answer,'vas');
assert.equal(recent('打开昨天的文章',[]),null);
const row={id:'one',type:'article',created:Date.now(),lines:[['A','B']]};
assert.equal(recent('打开今天的文章',[row]).id,'one');
assert.equal(recent('写一篇文章',[row]),undefined);
const {vocabulary,preference}=require('../web/teacher-core.js');
const db={threads:[{started:1,messages:[{id:'a',answer:ask('我经常去健身房怎么说？')},{id:'b',answer:ask('她经常去电影院怎么说？')}]}]};
const words=vocabulary(db,[['aller','studied']]);
assert.equal(words.find(x=>x.term==='aller').encounters,2);
assert.equal(words.find(x=>x.term==='salle de sport').saved,false);
assert.equal(preference('以后解释法语单词的时候，都给我英文意思和 IPA。'),true);
assert.equal(preference('以后不要显示英文意思和 IPA。'),undefined);
assert.equal(preference('取消单词英文释义和音标偏好'),false);
console.log('PASS teacher topic boundaries, grammar and lookup');

{
 const {recall}=require('../web/teacher-core.js');
 const engine=require('../web/coach-core.js');
 const submitted={type:'tutorial',phase:'done',source:{exam:true},id:'done',title:'Grammar',
  updated:Date.now()-100,attempts:[{grade:'correct'},{grade:'grammar'},{grade:'skip'},{grade:'correct',retry:true}]};
 const results={done:submitted,other:{...submitted,source:{},id:'practice',updated:Date.now()},
  active:{...submitted,phase:'answer',id:'active',updated:Date.now()}};
 const answer=recall('What was my last exam score?',{results},'en',engine);
 assert.equal(answer.archiveId,'done');
 assert.match(answer.text,/Independent 1 .*Incorrect 1 .*Ungraded 1/);
 assert.equal(recall('上次练习的得分',{results},'zh-CN',engine).archiveId,'practice');
 assert.equal(recall('上次考试的成绩',{results:{}},'zh-CN',engine).archiveId,undefined);
 assert.equal(recall('How can I improve my exam score?',{results},'en',engine),undefined);
 assert.equal(recent("Open yesterday’s story",[row]),null);
 assert.equal(recent("Show me today's article",[row]).id,row.id);
 assert.equal(recent('Show my last story',[{...row,created:Date.now()+1e7}]),null);
 for(const q of ['How to start a mock exam?', '不要开始模拟考试', '“语法练习”是什么意思？'])assert.equal(teachingTool(q),null,q);
 for(const q of ['Do not pronounce «salut»','Why is my pronunciation wrong?', 'Translate a ticket into French'])
  assert.equal(phraseRequest(q,null,{}),null,q);
 assert.equal(phraseRequest('Que signifie une auberge ?',null,{}).text,'une auberge');
}
