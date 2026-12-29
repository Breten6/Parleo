const assert=require('node:assert/strict');
const E=require('../web/coach-core.js');
const snapshot=[];
const q=E.conjugate('jouer',['joue','joues','joue','jouons'])[3];
const add=(n,input,hint=false,retry=false,exam=false)=>{
 const time=Date.UTC(2026,6,n);
 let s=E.create('ex'+n,'study',[{...q,retry}],{exam},time);
 if(hint)s=E.step(s,{version:0,kind:'hint'},time);
 snapshot.push(E.step(s,{kind:'check',input,version:s.version},time));
};
const state=()=>E.learningSignal(snapshot,'Nous jouons.');
add(1,'jouons',true);
add(2,'jouons',false,true);
assert.equal(state(),undefined);
add(3,'joue');
assert.equal(state(),'review');
add(4,'jouons',true);
assert.equal(state(),'review');
add(5,'jouons');
assert.equal(state(),'emerging');
add(6,'jouons');
assert.equal(state(),'retained');
add(7,'joue',false,false,true);
assert.equal(state(),'retained');
add(8,'joue');
assert.equal(state(),'review');
assert.equal(E.learningSignal(snapshot,'New topic: explain manger.'),undefined);
assert.equal(E.learningSignal(snapshot,'Why?',[{question:'Nous jouons.'}]),'review');
assert.equal(E.learningSignal([], 'Nous jouons.'),undefined);

// Same prompt across changing histories. A chat exposure, a retry and a hidden exam never count.
for(const [verb,forms] of Object.entries({
 aller:['vais','vas','va','allons','allez','vont'],
 faire:['fais','fais','fait','faisons','faites','font'],
 parler:['parle','parles','parle','parlons','parlez','parlent']
})){
 const item=E.conjugate(verb,forms)[3], log=[{type:'chat',text:item.answer}];
 const ask='Check: Nous '+item.answer+' souvent.';
 const verify=(expected)=>{
  const before=JSON.stringify(log);
  assert.equal(E.learningSignal(log,ask,[],{[verb]:forms}),expected);
  assert.equal(E.learningSignal(log,'Explain le and la.',[],{[verb]:forms}),undefined);
  assert.equal(JSON.stringify(log),before);
 };
 verify(undefined);
 for(const [i,caseType,expected] of [
  [1,'miss','review'],[2,'hint','review'],[3,'retry','review'],
  [4,'clean','emerging'],[5,'clean','retained'],[6,'miss','review']
 ]){
  const now=Date.UTC(2026,6,i);
  let s=E.create('round'+i,'Session',[caseType==='retry'?E.variant(item):item],{},now);
  if(caseType==='hint')s=E.step(s,{kind:'hint',version:s.version},now);
  log.push(E.step(s,{kind:'check',input:caseType==='miss'?'unknown':item.answer,version:s.version},now));
  verify(expected);
 }
}
