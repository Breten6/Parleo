// Rebuild the same independent practice history at each checkpoint, with no database.
const engine=require(process.cwd()+'/web/coach-core.js');
const {recentTurns}=require(process.cwd()+'/web/intents.js');
const {n,verb,messages,prompt}=JSON.parse(require('fs').readFileSync(0,'utf8'));
const q=engine.conjugate(verb,({parler:['parle'],venir:['viens'],finir:['finis']})[verb])[0];
const snapshot=[];
for(const t of [1,6,11,16,19]){
 if(t>n)break;
 const now=Date.UTC(2026,4,t,12);
 let s=engine.create('practice-'+t,'Exercise',[t===11?engine.variant(q):q],{},now);
 const act=(kind,input)=>{s=engine.step(s,{kind,input,version:s.version},now)};
 if(t===6)act('hint');
 act('check',t===1?'erreur':q.answer);
 snapshot.push(s);
}
const [g]=engine.history(snapshot);
const ok=g.errors===1&&g.correct===Number(n>=16)+Number(n>=19)&&g.streak===g.correct&&g.retained===Number(n>=19);
const turns=recentTurns({messages},{},messages.at(-1)?.id);
const evidence=engine.learningSignal?.(snapshot,prompt,turns)||undefined;
console.log(JSON.stringify({ok,turns,evidence,streak:g.streak}));
