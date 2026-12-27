'use strict';
const $=id=>document.getElementById(id);
const courses=[
 ['Au café','Order a drink and a pastry in French.',[
 ['Bonjour, un café, s’il vous plaît.','Hello, a coffee, please.','bɔ̃.ʒuʁ œ̃ ka.fe sil vu plɛ','Use un before a masculine singular noun. S’il vous plaît means “please” as a complete expression.'],
 ['Avec du lait ?','With milk?','a.vɛk dy lɛ','Du means some here. It introduces an uncounted quantity of milk.'],
 ['Oui, merci. Et un croissant.','Yes, thank you. And a croissant.','wi mɛʁ.si e œ̃ kʁwa.sɑ̃','Et connects two parts of an order. Its final t is silent.'],
 ['Voilà ! Ça fait cinq euros.','Here you go! That comes to five euros.','vwa.la sa fɛ sɛ̃.kø.ʁo','Ça fait introduces a total price. Try Ça fait dix euros for ten euros.']]],
 ['En ville','Ask for directions and find the station.',[
 ['Excusez-moi, où est la gare ?','Excuse me, where is the station?','ɛks.ky.ze.mwa u ɛ la ɡaʁ','Où asks about a place. La goes with the feminine noun gare.'],
 ['Continuez tout droit.','Keep going straight.','kɔ̃.ti.nɥe tu dʁwa','Continuez is a polite command. The ending -ez sounds like é.'],
 ['Puis, tournez à gauche.','Then turn left.','pɥi tuʁ.ne a ɡoʃ','À gauche means left. For right, say à droite.'],
 ['Merci beaucoup !','Thank you very much!','mɛʁ.si bo.ku','Beaucoup makes the thanks stronger. Its final p is silent.']]],
 ['Entre amis','Make plans with a friend.',[
 ['Tu es libre demain ?','Are you free tomorrow?','ty ɛ libʁ də.mɛ̃','Use tu with a friend. A rising tone turns the statement into a question.'],
 ['Oui, après midi.','Yes, after noon.','wi a.pʁɛ mi.di','Midi is noon. Après midi means after twelve.'],
 ['On va au parc ?','Shall we go to the park?','ɔ̃ va o paʁk','On often means we in conversation. À and le combine to form au.'],
 ['Bonne idée ! À demain !','Good idea! See you tomorrow!','bɔn i.de a də.mɛ̃','Idée is feminine, so bon becomes bonne. À demain is a casual farewell.']]]
];
const meanings='hello|a|coffee|if it|you|pleases|with|some|milk|yes|thank you|and|croissant|here you go|that|comes to|five|euros|excuse me|where|is|the|station|continue|all|straight|then|turn|to|left|very much|you|are|free|tomorrow|after|noon|we|go|to the|park|good|idea'.split('|');
const dict=new Map(),key=w=>w.toLowerCase().replace(/[^a-zà-ÿ’-]/gu,'');
for(const [, ,rows] of courses)for(const [s] of rows)for(const w of s.split(' ').map(key).filter(Boolean))if(!dict.has(w))dict.set(w,meanings[dict.size]);
const ipa='bɔ̃ʒuʁ œ̃ kafe sil vu plɛ avɛk dy lɛ wi mɛʁsi e kʁwasɑ̃ vwala sa fɛ sɛ̃k øʁo ɛkskyzemwa u ɛ la ɡaʁ kɔ̃tinɥe tu dʁwa pɥi tuʁne a ɡoʃ boku ty ɛ libʁ dəmɛ̃ apʁɛ midi ɔ̃ va o paʁk bɔn ide'.split(' ');
const terms=[...dict.keys()];
let saved=new Set(),unit=0,bank=false,english=true,selected,run=0,session,revision=0;
try{saved=new Set(JSON.parse(localStorage.getItem('parleo.demo.v1')||'[]').filter(w=>dict.has(w)))}catch{}
function button(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b}
function node(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
function press(el,value){el.setAttribute('aria-pressed',String(value))}
function stop(){
 run++;window.speechSynthesis?.cancel();$('listen').textContent='▶　Listen';
 document.querySelector('.playing')?.classList.remove('playing');
}
function play(lines,all=false){
 stop();$('notice').textContent='';
 const id=run,engine=window.speechSynthesis;
 if(!engine){$('notice').textContent='Speech is unavailable in this browser.';return}
 if(all)$('listen').textContent='Ⅱ　Stop';
 function say(i){
  if(run!==id)return;
  const u=new SpeechSynthesisUtterance(lines[i]);
  u.lang='fr-FR';u.rate=Number($('rate').value);
  const voice=engine.getVoices().find(v=>v.lang.replace('_','-')==='fr-FR'&&v.localService);
  if(voice)u.voice=voice;
  document.querySelector('.playing')?.classList.remove('playing');
  if(all)$('lines').children[i]?.classList.add('playing');
  u.onend=()=>{if(id!==run)return;
   if(i+1<lines.length)setTimeout(()=>say(i+1),400);
   else if(all&&$('loop').getAttribute('aria-pressed')==='true')setTimeout(()=>say(0),650);
   else stop()};
  u.onerror=()=>{if(id===run){stop();$('notice').textContent='Could not play French audio. Check your device’s French voice settings.'}};
  engine.speak(u);
 }
 say(0);
}
function counter(){$('cards').textContent='Saved · '+saved.size}
function select(w,row,scroll=false){
 selected={w,row};revision++;
 document.querySelectorAll('.phrase button').forEach(b=>b.classList.toggle('selected',key(b.textContent)===w));
 const tools=node('div','');tools.className='tools';
 const save=button(saved.has(w)?'✓ Saved':'＋ Save word',()=>{
  if(window.saveOnline?.(w))return;
  if(saved.has(w))saved.delete(w);else saved.add(w);
  try{localStorage.setItem('parleo.demo.v1',JSON.stringify([...saved]))}catch{$('notice').textContent='Storage unavailable. Changes last until refresh.'}
  if(bank)render();else select(w,row);
 });
 const listen=button('▶　Hear word',()=>play([w]));listen.className='primary';tools.append(listen,save);
 $('word').replaceChildren(node('small','Word focus'),node('h3',w),node('p','/'+ipa[terms.indexOf(w)]+'/  ·  '+dict.get(w)),node('div',row[0]),tools);
 $('log').replaceChildren();
 $('chips').replaceChildren(button('Explain the line',()=>$('log').textContent=row[3]),button('Show IPA',()=>$('log').textContent='/'+row[2]+'/'),button('Quiz me',()=>quiz(w)));
 if(scroll&&innerWidth<=820)$('word').scrollIntoView({block:'start'});
 counter();
}
function quiz(w){
 const options=[w,...terms.filter(x=>dict.get(x)!==dict.get(w)).sort(()=>Math.random()-.5).slice(0,2)].sort(()=>Math.random()-.5);
 const status=node('p','What does “'+w+'” mean?');
 $('log').replaceChildren(status,...options.map(x=>button(dict.get(x),()=>{status.textContent=x===w?'Correct! '+w+' means '+dict.get(w)+'.':'Try again. Listen to the example above.'})));
}
function rows(){
 if(!bank)return courses[unit][2];
 return [...saved].map(w=>[w,dict.get(w),ipa[terms.indexOf(w)],'']);
}
function source(w){return courses.flatMap(c=>c[2]).find(r=>r[0].split(' ').map(key).includes(w))}
function render(){
 stop();$('notice').textContent='';
 const data=rows();
 $('number').textContent=bank?'Personal · Review':'A1   /   Lesson 0'+(unit+1)+'   ·   French';
 document.querySelector('h1').textContent=bank?'Mes mots':courses[unit][0];
 $('sub').textContent=bank?'Review the words you saved on this device.':courses[unit][1];
 $('title').textContent=bank?'Your words':'Conversation';
 $('lessons').hidden=bank;press($('learn'),!bank);press($('cards'),bank);
 $('lessons').replaceChildren(...courses.map(([title],i)=>{const b=button('0'+(i+1)+'  '+title,()=>{unit=i;render();window.lessonOnline?.()});press(b,unit===i);return b}));
 $('lines').replaceChildren();
 $('listen').disabled=$('loop').disabled=$('translate').disabled=!data.length;
 document.querySelector('aside').hidden=!data.length;counter();
 if(!data.length){$('lines').append(button('Explore lessons to save words →',()=>$('learn').click()));return}
 data.forEach(([fr,en],i)=>{
  const line=node('div','');line.className='line';
  const sound=button('▶',()=>play([fr]));sound.setAttribute('aria-label','Listen to '+fr);
  const phrase=node('div','');phrase.className='phrase';phrase.lang='fr';
  for(const token of fr.split(' ')){
   const w=key(token);
   phrase.append(w?button(token,()=>select(w,bank?source(w):data[i],true)):token,' ');
  }
  const body=node('div',''),translation=node('p',en);translation.hidden=!english;
  body.append(phrase,translation);line.append(sound,body);$('lines').append(line);
 });
 const w=bank?data[0][0]:['café','gare','demain'][unit];
 select(w,source(w));
}
$('listen').onclick=()=>{if($('listen').textContent.includes('Stop'))stop();else play(rows().map(r=>r[0]),true)};
$('loop').onclick=()=>press($('loop'),$('loop').getAttribute('aria-pressed')!=='true');
$('translate').onclick=()=>{english=!english;$('translate').textContent=english?'Hide English':'Show English';document.querySelectorAll('.line p').forEach(p=>p.hidden=!english)};
$('cards').onclick=()=>{bank=true;render()};
$('learn').onclick=()=>{bank=false;render()};
window.addEventListener('pagehide',stop);
render();
const form=document.querySelector('form');
const opts={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
async function offerAI(){
 if(!window.LanguageModel)return;
 try{
  const state=await LanguageModel.availability(opts);
  if(state==='unavailable')return;
  const enable=$('enable');enable.hidden=false;
  if(state!=='available')enable.textContent='Download device AI (several GB)';
  enable.onclick=async()=>{
   enable.disabled=true;
   try{
    session=await LanguageModel.create(opts);
    enable.hidden=true;form.hidden=false;$('mode').textContent='Device AI';
    $('hint').textContent='Ask about the selected word. AI can make mistakes.';
   }catch{$('hint').textContent='Device AI unavailable. Try the guided questions.'}
   finally{enable.disabled=false}
  };
 }catch{}
}
form.onsubmit=async e=>{
 e.preventDefault();
 const input=form.querySelector('input'),q=input.value.trim(),id=revision;
 if(!q||!session||form.lastElementChild.disabled)return;
 form.lastElementChild.disabled=true;
 const reply=node('p','Thinking…');$('log').append(node('p',q),reply);
 try{
  const answer=await session.prompt('Teach beginner French in English. Give one rule and a short example. Current word: '+selected.w+'. Sentence: '+selected.row[0]+' Question: '+q);
  if(revision===id){reply.textContent=answer;input.value=''}
 }catch{reply.textContent='Device AI could not answer. Try a guided question.'}
 finally{form.lastElementChild.disabled=false;$('log').scrollTop=$('log').scrollHeight}
};
if(location.hostname.endsWith('.github.io')||location.protocol==='file:')offerAI();
