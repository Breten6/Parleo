const assert=require('node:assert/strict'),split=require('../web/passage.js')
assert.deepEqual(split('M. Blanc arrive. Ça va ?\nTrès bien !').map(x=>x.text),['M. Blanc arrive.','Ça va ?','Très bien !'])
for(const text of ['a'.repeat(1600),'Une longue phrase '.repeat(150),'Ça va ? '.repeat(150)]){
 const pieces=split(text)
 assert(pieces.every(x=>x.text.length<=500&&x.text.length))
 assert.equal(pieces.map(x=>x.text).join('').replaceAll(' ',''),text.replaceAll(' ',''))
}
console.log('PASS sentence and paragraph splitting, long chunks')
