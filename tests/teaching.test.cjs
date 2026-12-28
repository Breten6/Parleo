// Synthetic classroom cases. Pure functions only, no server, model, or account.
const {isDeepStrictEqual:same}=require('node:util');
const {intent,teachingTool,recentTurns,teachingStyle}=require('../web/intents.js');
const {findEvidence,columnPractice,exerciseNumbers,teachWorkbook}=require('../web/grounding.js');
const E=require('../web/coach-core.js');
const counts={},failed=[],times=[];
function check(group,label,run,expected){
 const started=performance.now();
 let actual;
 try{actual=run()}catch(e){actual=String(e)}
 times.push(performance.now()-started);
 const score=counts[group]??={passed:0,total:0};
 score.total++;
 if(same(actual,expected))score.passed++;
 else failed.push({group,label,expected,actual});
}
for(const [q,expected,imported] of [
 ['查一下 âge','lookup'],['保存 bonjour','save'],['朗读 Salut','read'],['翻译 bonsoir','read'],
 ['解释练习册第七页第二题','course'],['P31 左边单词','course'],['做作业','homework'],
 ['编成一段对话','dialogue'],['写一篇 A1 文章','article'],['咖啡店角色扮演','turn'],
 ['不要帮我保存 oui','chat'],['怎么生成文章','chat'],['保存 merci','homework',true],
 ['what is the meaning of bon','chat'],['conjugate parler','homework']
])check('intent',q,()=>intent(q,null,null,imported),expected);
for(const [q,expected] of [
 ['请继续上一轮练习','resume'],['resume my quiz','resume'],['再练一次','again'],['quiz me again','again'],
 ['把刚才错的整理出来','mistakes'],['review my mistakes','mistakes'],['重练错题','mistakes'],
 ['今天学什么','plan'],['五分钟快练','plan'],['开始模拟考试','exam'],['mock exam','exam'],
 ['开始语法专项','grammar'],['grammar practice','grammar'],['再考我 aller 的变位',null],
 ['不要继续上次练习',null],['“继续练习”是什么意思',null],['练习册第七页',null],['模拟考试\n保存 bon',null]
])check('tool',q,()=>teachingTool(q),expected);
const student={kind:'book',source:'student',pdf:33,printed:31,id:'s',vocabulary:{left:[['mot']],right:[['clé']]}};
const workbook={kind:'book',source:'workbook',printed:7,pdf:10,id:'w',exercises:{
 2:{question:'Transformez\n1. A → Son mari est ___\n2. B → ___',answer:'1. A\n2. B',en:'Transform',zh:'改写'}
}};
const scope={sources:[student,workbook]};
for(const [q,expected] of [
 ['教材 P31','s'],['workbook page 7','w'],['练习册第七页第二题','w'],['练习册 PDF 10','w'],
 ['教材 PDF 33','s'],['教材第七页',null],['练习册 P31',null],['workbook PDF 7',null],
 ['PDF 31',null],['教材第九十九页',null]
])check('retrieval',q,()=>findEvidence(scope,q)[0]?.id||null,expected);
for(const [q,expected] of [['第1. 2题',['1','2']],['第2至4题',['2','3','4']],['第三题',['3']],['exercise 2',['2']]])
 check('retrieval',q,()=>exerciseNumbers(q),expected);
for(const [q,expected] of [['教材 P31 单词表左列','mot'],['P31 right vocabulary','clé']])
 check('retrieval',q,()=>columnPractice(q,[student],true).drill[0][0],expected);
const anchor=teachWorkbook('Workbook page 7 exercise 2',workbook,'en','explain',null,false).task;
for(const q of ['再解释一下','为什么这里用这个','第二个呢','换个例子','再简单一点','用中文讲','用英语解释','another example'])
 check('context',q,()=>E.focus(q,anchor)?.page,7);
for(const q of ['换个话题','workbook page 8','练习册第九页','考我 aller 的变位','继续上一轮练习','解释一下 avoir 的变位'])
 check('context',q,()=>E.focus(q,anchor),null);
for(const only of [true,false])check('context','book only '+only,()=>{
 let result={task:anchor};
 for(const q of ['解释详细一些','第二个呢','用英语解释']){
  result=teachWorkbook('Workbook page 7 exercise 2',workbook,'en',q,E.focus(q,result.task),only);
 }
 return [result.task.depth,result.task.index,result.solutions,result.extension];
},[3,2,'2. B',only?undefined:'Agreement']);
const cases=[
 [{answer:'âge'},'age','accent'],[{answer:'âge'},'âgé','accent'],[{answer:'âge',skill:'spelling'},'agee','spelling'],
 [{answer:'j’ai'},"J'ai.",'correct'],[{answer:'à'},'a','accent'],[{answer:'où'},'ou','accent'],
 [{answer:'un'},'une','grammar'],[{answer:'chat',skill:'meaning'},'chien','meaning'],
 [{answer:'je vais'},' je  vais !','correct'],[{answer:'je vais'},'','empty'],
 [{answer:'Bonjour',open:true},'Salut','unverified'],[{answer:'Bonjour',accepted:['Salut'],open:true},'Salut','correct'],
 [{answer:'café',skill:'listening'},'cafe','accent'],[{answer:'a|b',multiple:true},'b|a','correct'],
 [{answer:'a|b',multiple:true},'b','grammar']
];
for(const [q,a,expected] of cases)check('grading',q.answer+' / '+a,()=>E.evaluate(q,a),expected);
const date=new Date(2026,1,9,12).valueOf();
const day=86400000;
const make=(id,at=date,options={})=>E.create(id,'age',[{key:'âge',answer:'âge',skill:'spelling',...options}],{},at);
const test=(s,input,at=date)=>E.step(s,{kind:'check',input,version:s.version},at);
const wrong=test(make('one'),'age'),right=test(make('two'),'âge');
for(const [name,records] of [
 ['pasted prose',[{type:'chat',attempts:wrong.attempts}]],['model output',[{...wrong,type:'article'}]],
 ['unanswered',[make('unanswered')]],['skip',[E.step(make('skip'),{kind:'skip',version:0})]],
 ['reveal',[E.step(make('reveal'),{kind:'reveal',version:0})]],
 ['unknown',[test(make('open',date,{open:true}),'autre')]],
 ['helped',[test(E.step(make('hint'),{kind:'hint',version:0}),'age')]],
 ['other account',[]],['correct only',[right]],['retry only',[test(make('retry',date,{retry:true}),'age')]]
])check('falseError',name,()=>E.history(records).reduce((n,g)=>n+g.errors,0),0);
check('isolation','different conversation',()=>recentTurns({messages:[{id:'B',prompt:'B',answer:{text:'B'}}]}, {},'A'),[]);
check('isolation','no inherited material',()=>E.focus('再讲一下',undefined),null);
check('isolation','two profiles',()=>teachingStyle('bonjour',{depth:'brief'}).style!==teachingStyle('bonjour',{depth:'detailed'}).style,true);
check('personalization','dedup',()=>E.history([wrong,wrong])[0].errors,1);
check('personalization','not same day',()=>E.schedule([wrong],date).length,0);
check('personalization','next day',()=>E.schedule([wrong],date+day)[0].reason,'error');
check('personalization','same day misses',()=>E.schedule([wrong,test(make('b'),'age')],date+day)[0].reason,'error');
check('personalization','independent days',()=>E.schedule([wrong,test(make('b'),'age',date+day)],date+day*2)[0].reason,'pattern');
check('personalization','recall later',()=>E.history([right,test(make('b'),'âge',date+day)])[0].retained,1);
times.sort((a,b)=>a-b);
console.log(JSON.stringify({total:times.length,counts,failed,modelCalls:0,medianMs:times[Math.floor(times.length/2)],p95Ms:times[Math.ceil(times.length*.95)-1]}));
if(failed.length)process.exitCode=1;
