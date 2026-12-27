'use strict';
function ordinal(value){
  if(!value)return null;
  if(/^\d+$/.test(value))return String(Number(value));
  const digit=x=>'零一二三四五六七八九'.indexOf(x);
  if(value.includes('百')){const [a,b]=value.split('百');return String(100*digit(a)+Number(ordinal(b.replace(/^零/,''))))}
  if(!value.includes('十'))return String(digit(value));
  const [a,b]=value.split('十');
  return String(10*(a?digit(a):1)+(b?digit(b):0));
}
function scopeNumbers(text){
  const number='([0-9零一二三四五六七八九十百]+)';
  function get(zh,en){
    const m=text.match(new RegExp('(?:第?\\s*'+number+'\\s*'+zh+'|(?:'+en+')\\s*'+number+')','iu'));
    return m?ordinal(m[1]||m[2]):null;
  }
  const phonetic=text.match(/0\s*[-–]\s*([1-4])\s*(?:课|$)/);
  return {volume:get('册','volume|book'),unit:phonetic||/语音|phonetics/i.test(text)?'0':get('单元','unit[ée]?'),
    number:phonetic?.[1]||get('课','lesson|leçon')};
}
const freeTopic=text=>/自由主题|不参考教材|不要用教材|free[ -]topic|without (the )?book/i.test(text);
function resolveScope(text,lessons,reference,current){
  if(freeTopic(text))return null;
  const p=scopeNumbers(text);
  const named=lessons.filter(x=>x.title?.length>4&&text.toLowerCase().includes(x.title.toLowerCase()));
  const base=reference||current;
  const possible=lessons.filter(x=>{
    const volume=x.volume.match(/\d+$/)?.[0]||'1';
    return (!p.volume||volume===p.volume)&&(!p.unit||x.unit===p.unit)&&
      (!p.number||x.number===p.number)&&(!named.length||named.includes(x));
  });
  if(!p.unit&&p.number&&base?.unit!=='0'&&possible.some(x=>x.unit!=='0')){
    for(let i=possible.length-1;i>=0;i--)if(possible[i].unit==='0')possible.splice(i,1);
  }
  if(possible.length===1)return possible[0];
  if(!base)return null;
  const same=possible.filter(x=>x.volume===base.volume&&x.unit===base.unit);
  if(same.length===1)return same[0];
  return same.find(x=>x.number===base.number)||null;
}
function locator(text){
  const match=text.match(/(PDF|练习册|workbook|印刷|书中)?\s*第?\s*([0-9一二三四五六七八九十百]+)\s*页|(?:(PDF|workbook)\s*)?page\s*(\d+)/i);
  if(!match)return null;
  return {pdf:/pdf/i.test(match[0]),page:Number(ordinal(match[2]||match[4])),work:/练习册|workbook/i.test(text)};
}
function findEvidence(scope,text,notes=[],only=false){
  if(!scope)return [];
  const page=locator(text);
  const key=x=>JSON.stringify([x.volume,x.unit,x.number]);
  let sources=[...(scope.sources||[])];
  if(/练习册|workbook/i.test(text))sources=sources.filter(s=>s.source==="workbook");
  else if(!only&&!page)notes.forEach((c,i)=>{
    if(!c.position||key(c.position)!==key(scope))return;
    c.pages.forEach((body,j)=>sources.push({id:'note:'+(c.created||i)+':'+j,
      kind:'note',title:c.name,part:j+1,text:body}));
  });
  if(page)return sources.filter(s=>s.kind==='book'&&s[page.pdf?'pdf':'printed']===page.page&&
    (page.work?s.source==='workbook':s.source==='student'));
  const words=text.toLowerCase().match(/[a-zà-ÿœ]{3,}/g)||[];
  const rank=s=>words.reduce((n,w)=>n+Number(s.text.toLowerCase().includes(w)),0)
    +Number(/练习册|workbook/i.test(text)===(s.source==='workbook'));
  return sources.sort((a,b)=>rank(b)-rank(a));
}
if(typeof module!=='undefined')module.exports={resolveScope,findEvidence,scopeNumbers,locator};
