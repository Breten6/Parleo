const assert=require('node:assert/strict');
const {resolveScope,findEvidence}=require('../web/grounding.js');
const lessons=[1,2].map(u=>({volume:'V',unit:String(u),number:'3',title:'Test',terms:['basket'],sources:[{id:'s'+u,text:'The secret color is '+(u===1?'green':'purple'),kind:'book'}]}));
const [one,two]=lessons;
assert.equal(resolveScope('第三课讲了什么？',lessons,null,two).unit,'2');
assert.equal(resolveScope('第一单元第3课',lessons,two,two).unit,'1');
assert.equal(resolveScope('用这课的词写文章',lessons,one,two).unit,'1');
assert.equal(resolveScope('第三课',lessons,null,null),null);
assert.equal(resolveScope('自由主题写文章',lessons,one,two),null);
assert.equal(findEvidence(one,'color',[],false)[0].id,'s1');
assert.equal(findEvidence(one,'PDF 第999页',[],false).length,0);
assert.equal(resolveScope('语音第三课',[one,{...one,unit:'0'}],null,one).unit,'0');
assert.deepEqual(findEvidence(one,'练习册第三课'),[]);
assert.deepEqual(findEvidence(one,'第九页'),[]);

const {locator,columnPractice}=require('../web/grounding.js');
const query='背诵教材P31单词表左边一列的单词';
const indexed={...one,studentPages:[{printed:31,pdf:33}]};
assert.equal(resolveScope(query,[indexed,two],null,two),indexed);
assert.equal(locator('PDF page 33').pdf,true);
assert.equal(locator('p. 31').page,31);
const page={id:'sample',vocabulary:{left:[['a','b','c']],right:[['hidden','d','e']]}};
const drill=columnPractice(query,[page],false);
assert.deepEqual(drill.drill,page.vocabulary.left);
assert.ok(!JSON.stringify(drill).includes('hidden'));
assert.deepEqual(columnPractice(query,[],false).sources,[]);
assert.deepEqual(columnPractice(query,[{vocabulary:{right:[]}}],false).sources,[]);
const {requestedLessons,bankRequest}=require('../web/grounding');
const book=[1,2,3,4,5,6].map(n=>({unit:n<5?'1':'2',number:String(n)}));
for(const q of ['把u1 l1-l3的单词表录入词汇表','U1 L1–L3','第一单元第一至三课','Unit 1 lessons 1 to 3'])
 assert.deepEqual(requestedLessons(q,book),book.slice(0,3),q);
assert.deepEqual(requestedLessons('U1 + U2 L6',book),[...book.slice(0,4),book[5]]);
assert.deepEqual(requestedLessons('U1 L1-L8',book),[]);
assert.equal(bankRequest('把u1 l1-l3的单词表录入词汇表'),true);
for(const q of ['不要导入所选单词表到词库','怎么把所选单词表录入词汇表','把 bon 加入词汇表','如何导入词表到词库？'])assert.equal(bankRequest(q),false,q);
const {exerciseNumbers,workbookReply}=require('../web/grounding');
const wb={...two,workbookPages:[{printed:7,pdf:10}]};
for(const q of ['练习册 P7 第1. 2题','练习册第七页第1、2题','Workbook PDF page 10 exercises 1 and 2']){
 assert.equal(resolveScope(q,[one,wb],one,one),wb);
 assert.deepEqual(exerciseNumbers(q),['1','2']);
}
assert.equal(resolveScope('练习册 P99',[one,wb],one,one),null);
assert.deepEqual(exerciseNumbers('练习册 P7 第1-3题'),['1','2','3']);
const source={exercises:{1:{question:'First',answer:'A'},2:{question:'Second',answer:'B'}}};
const exercise=workbookReply('练习册 P7 第2题',source,'zh-CN');
assert.match(exercise.text,/Second/);assert.doesNotMatch(exercise.text,/First/);
assert.doesNotMatch(JSON.stringify(exercise.sources),/First/);
assert.equal(exercise.reveal,false);
