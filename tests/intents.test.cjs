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
