const {grade,plan,calendar}=require('../web/review.js'),assert=require('node:assert/strict');
assert.equal(grade('Ecole','école'),'accent');
assert.equal(grade('ecolee','école'),'miss');
assert.equal(grade('ÉCOLE','école'),'correct');
const now=Date.now(),attempts=[];
const test=()=>plan([{type:'practice',attempts}],now);
for(const [result,retry,days] of [['miss',false,0],['correct',true,1],['correct',false,1]]){
 attempts.push({term:'école',at:now,grade:result,retry});
 assert.equal(test().cards.get('école').due,calendar(now,days))
}
assert.deepEqual(test().week,['miss','correct']);
console.log('PASS accents, retry queue, due dates and first-attempt stats')
