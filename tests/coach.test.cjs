const E=require('../web/coach-core.js'),assert=require('node:assert/strict');
const forms=['vais','vas','va','allons','allez','vont'];
const questions=E.conjugate('aller',forms);
const start=new Date(2026,3,10,12).getTime(),next=start+86400000;
let s=E.create('one','aller',questions,{},start);
const fail={kind:'check',version:0,input:'vas'};
s=E.step(s,fail,start);
assert.equal(E.step(s,fail,start),s);
assert.equal(E.step(s,{...fail,version:1},start),s);
assert.equal(E.history([s,s])[0].errors,1);
assert.equal(E.history([s])[0].days.size,1);
assert.equal(E.schedule([s],start).length,0);
assert.equal(E.schedule([s],next)[0].key,'aller · je');
const second=E.step(E.create('two','aller',questions,{},next),fail,next);
assert.equal(E.schedule([s,second],next+86400000)[0].reason,'pattern');
assert.equal(E.history([s,{type:'chat',attempts:s.attempts}])[0].errors,1);
assert.equal(E.evaluate({answer:'J’ai 28 ans'},"j'ai 28 ans."),'correct');
assert.equal(E.evaluate({answer:'âge',skill:'spelling'},'age'),'accent');
assert.equal(E.evaluate({answer:'Salut',open:true},'Bonjour'),'unverified');
assert.equal(E.history([E.step(E.create('third','open',[{key:'x',answer:'oui',open:true}],{},next),fail)]).length,0);
console.log('PASS practice idempotency, dates, evidence and open responses');

const sentence={answer:'Tu vas au café.',skill:'listening'};
assert.deepEqual(E.missedWord(sentence,'Tu vas au cafe'),{word:'café',input:'cafe'});
assert.equal(E.missedWord(sentence,'Tu vas café'),null);
assert.equal(E.missedWord(sentence,'Tu va au cafe'),null);
assert.equal(E.missedWord(sentence,'tu vas au café !'),null);

{
 const q=E.conjugate('habiter',['habite','habites','habite','habitons','habitez','habitent'])[0];
 assert.deepEqual(q.accepted,['j’habite']);
 assert.equal(E.evaluate(q,"j'habite"),E.evaluate(q,"habite"));
 assert.notEqual(E.evaluate(q,"je habite"),E.evaluate(q,"habite"));
}
