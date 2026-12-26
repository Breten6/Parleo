const assert=require('node:assert/strict');
const {lessonMaterial}=require('../web/book.js');
const extract=require('../web/slides.js');
const position={volume:'A',unit:'0',number:'2'};
const notes={position,terms:['café','hôtel'],pages:["Je vais à l’hôtel.","Je prends un café."]};
const courses=[notes,notes,...['volume','unit','number'].map(key=>({
  position:{...position,[key]:'3'},terms:['gare'],pages:['Voici la gare.']
})),{terms:['gare'],pages:['Voici la gare.']}];
const result=lessonMaterial(courses,position,extract);
assert.equal(result.count,2);
assert.deepEqual(result.terms,['café','hôtel']);
assert.deepEqual(result.questions,[{prompt:'Je vais à l’____.',answer:'hôtel'},{prompt:'Je prends un ____.',answer:'café'}]);
assert.equal(lessonMaterial([],position,extract).questions.length,0);

const {chapterVocabulary}=require('../web/book.js');
const course=(unit,number,...terms)=>({position:{volume:'A',unit,number},terms});
const history=[
  course('1','10','demain'),course('1','2','Café','gare'),course('1','3','cafe\u0301','été'),
  course('0','12','été'),course('2','1','soir'),course('1','3','café','lune'),
  {...notes,position:{...position,volume:'B'}},{terms:['autre']}
];
const at=(unit,number)=>chapterVocabulary(history,{volume:'A',unit,number});
assert.deepEqual(at('1','3').fresh,['lune']);
assert.deepEqual(at('1','3').repeated,['café','été']);
assert.deepEqual(at('1','3').all,['café','été','gare','lune']);
assert.deepEqual(at('1','2').all,['café','été','gare']);
assert.equal(at('1','10').all.length,5);
assert.equal(at('Intro','1').ordered,false);
assert.equal(at('1','03').skipped,true);

const {catalogScope}=require('../web/book.js');
const catalog=[course('0','1','pape'),course('1','1','vous')];
assert.equal(catalogScope(catalog,position).length,0);
for(const [unit,expected] of [['0','pape'],['1','vous']]){
  const selected=catalogScope(catalog,{volume:'你好！法语 1',unit});
  assert.deepEqual(selected.flatMap(c=>c.terms),[expected]);
}
