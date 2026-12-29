const assert=require('node:assert/strict'),C=require('../web/course'),T=require('../web/coach-core');
const lessons=Array.from({length:4},(_,i)=>({number:String(i+1),unit:'1',volume:'Book 1',
 words:[{term:'rose',gender:'f',article:'la rose',tags:'n.',source:{text:'Une rose rouge.',pdf:4,printed:1}},
 {term:'manger',forms:['mange','manges','mange','mangeons','mangez','mangent'],
 phrases:['je mange','tu manges','il mange','nous mangeons','vous mangez','ils mangent']},
 {term:'pomme',en:'apple',zh:'苹果',ipa:'pɔm'},{term:'badocr'}]}));
assert.equal(C.path(lessons,{unit:1,number:1}).next.number,'2');
assert.equal(C.path(lessons,{unit:1,number:4}).next,null);
assert.equal(C.path(lessons,{unit:1,number:2,volume:'Book 2'}),null);
const req=q=>C.request(q,lessons);
assert.equal(req('考我第一单元前两课，十二道题')?.count,12);
assert.equal(req('考我第一单元前两课，十二道题').lessons.length,2);
assert.equal(req('考我第一单元前四课，20 道题').lessons.length,4);
assert.deepEqual(req('Test me on unit 1 lessons 3 to 4, 6 questions').lessons,lessons.slice(2));
assert.equal(req('只考最近一周经常错的知识点').repeat,true);
assert.equal(req('来一次A1阶段性考试').level,true);
assert.equal(req('模拟 TCF Canada 口语第一部分').type,'oral');
assert.equal(req('Plan a 15-minute lesson').minutes,15);
assert.equal(req('帮我安排十分钟复习').minutes,10);
assert.equal(req('安排90分钟学习').type,'invalid');
assert.equal(req('U1 出80道题').type,'invalid');
for(const q of ['不要考我第一单元','Explain the A1 exam','请解释“U1 出十道题”','I have two minutes'])assert.equal(req(q),null);
const paper=C.paper(lessons,40,true);
assert.equal(paper.length,new Set(paper.map(q=>q.skill+q.key)).size);
assert(!paper.some(q=>q.key==='badocr'));
for(const q of paper){
 assert.equal(T.evaluate(q,q.answer),'correct');
 if(q.options)assert.equal(q.options.filter(x=>x===q.answer).length,1);
}
assert(paper.some(q=>q.skill==='conjugation')&&paper.some(q=>q.ref.pdf===4));
const mixed=C.allocate(14,{repair:paper.slice(0,1),audio:paper.slice(1,4),lesson:paper});
assert.equal(mixed.reduce((n,x)=>n+x.minutes,0),14);
assert.equal(mixed[0].minutes,2);
assert.deepEqual(C.allocate(20,{lesson:[]}),[]);
assert.equal(C.allocate(1,{repair:paper,lesson:paper}).length,1);
const now=+new Date(2026,11,28,11),attempt=(term,n,extra={})=>({term,grade:'miss',at:now-n*86400000,...extra});
const records=[{type:'practice',attempts:[attempt('chat',6),attempt('chat',0),attempt('gros',7),attempt('eau',1),
 attempt('eau',0,{retry:true}),attempt('parc',2),attempt('parc',1,{grade:'correct'}),attempt('abri',1,{hint:true})]}];
assert.deepEqual(C.weak(records,[],true,now).map(x=>x.key),['chat']);
assert.deepEqual(C.weak(records,[['chat','master']],false,now).map(x=>x.key),['eau']);
const attemptExam={type:'tutorial',source:{course:true,exam:true},phase:'done',items:[paper[0]],
 attempts:[{index:0,key:paper[0].key,skill:paper[0].skill,at:now,grade:'grammar',input:'zzz'}]};
assert.equal(C.retest([attemptExam],[],now).length,0);
const tomorrow=now+86400000;
assert.equal(C.retest([attemptExam],[],tomorrow).length,1);
assert.equal(C.retest([attemptExam],[[paper[0].key,'master']],tomorrow).length,0);
const success={...attemptExam,attempts:[{...attemptExam.attempts[0],grade:'correct',at:tomorrow}]};
assert.equal(C.retest([attemptExam,success],[],tomorrow).length,0);
assert.equal(C.retest([{...attemptExam,phase:'asking'}],[],tomorrow).length,0);
console.log('Course planning, eligibility, scope and answer invariants passed.');
