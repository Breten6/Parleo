const $=s=>document.querySelector(s), main=$('main'), statusBar=$('#status')
const syncKey='parleo.sync.v1', guest='parleo.local.v2'
let token=localStorage.getItem(syncKey), state, rev=0, tab=0, busy=false, failed=false
const note=t=>statusBar.textContent=t
function el(parent,tag,text='',cls=''){
 const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n
}
function btn(p,t,f,c=''){
 const b=el(p,'button',t,c)
 b.onclick=async()=>{try{await f()}catch(e){note(e.message)}}
 return b
}
function select(p,options,current,change){
 const n=el(p,'select')
 options.forEach((v,i)=>n.add(new Option(v,i)))
 n.selectedIndex=current;n.onchange=()=>change(n.selectedIndex);return n
}
const row=p=>el(p,'div','','row')
async function api(path,data,auth=token){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(data)})
 const body=await r.json()
 if(!r.ok)throw Error(body.error)
 return body
}
function fresh(words=[],lesson=0){
 return {bank:words.map(w=>({w,info:'/'+ipa[terms.indexOf(w)]+'/ · '+dict.get(w),level:0})),chat:[],reads:[],stories:[],lessons:[],lesson,zh:false}
}
async function start(){
 if(token){
  const r=await api('state',{})
  rev=r.rev;state=r.state||fresh(terms.filter((_,i)=>r.legacy[i]),r.lesson)
 }else state=JSON.parse(localStorage.getItem(guest))||fresh(JSON.parse(localStorage.getItem('parleo.demo.v1')||'[]').filter(w=>dict.has(w)))
 render();note(token?'Synced · '+rev:'Saved on this device')
}
let queue=Promise.resolve()
function save(){
 if(!token){localStorage.setItem(guest,JSON.stringify(state));return}
 note('Syncing…')
 const snapshot=structuredClone(state)
 queue=queue.then(async()=>{
  if(failed)return
  try{rev=(await api('state',{rev,state:snapshot})).rev;note('Synced · '+rev)}
  catch(e){failed=true;note(e.message)}
 })
}
window.addEventListener('beforeunload',e=>{if(failed){e.preventDefault();e.returnValue=true}})
function settings(){
 const p=$('#settings');p.replaceChildren()
 el(p,'h2',token?'Your account':'Study across devices')
 el(p,'small','AI requests send the selected text and relevant context to Cloudflare. Signing in syncs your study data. Keep private material offline.')
 if(token){
  btn(p,'Reveal private sign-in key',()=>el(p,'article',token))
  btn(p,'Sign out',async()=>{await queue;if(!failed){localStorage.removeItem(syncKey);location.reload()}})
 }else{
  const field=el(p,'input');field.type='password';field.placeholder='Private sign-in key'
  const login=async code=>{await api('state',{},code);localStorage.setItem(syncKey,code);location.reload()}
  btn(p,'Sign in',()=>login(field.value.trim()))
  btn(p,'Create account with current data',async()=>{
   const {code}=await api('register',{words:[]})
   await api('state',{rev:0,state},code)
   prompt('Save this key to sign in on another device. Anyone with it can access your account.',code)
   await login(code)
  })
 }
 btn(p,'Export my data',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.download='parleo.json';a.click()
 })
 el(p,'small','Translation language')
 select(p,['English','中文'],+state.zh,i=>{state.zh=!!i;save()})
 el(p,'small','Device speech · French')
 const voices=window.speechSynthesis?.getVoices().filter(v=>v.lang.startsWith('fr'))||[]
 select(p,['Automatic',...voices.map(v=>v.name+' · '+v.lang)],1+voices.findIndex(v=>v.voiceURI===localStorage.voice),i=>localStorage.voice=voices[i-1]?.voiceURI||'')
 $('dialog').showModal()
}
$('#account').onclick=settings
let generation=0
function stop(){generation++;window.speechSynthesis?.cancel();$('#player').hidden=true}
$('#stop').onclick=stop
function play(lines,loop=false){
 stop();if(!lines.length)return
 if(!window.speechSynthesis)return note('Speech unavailable on this device.')
 const id=generation
 function next(i){
  if(id!==generation)return
  if(i===lines.length){if(!loop)return stop();i=0}
  $('#player').hidden=false;$('#playing').textContent=(i+1)+' / '+lines.length+' · '+lines[i].slice(0,44)
  const u=new SpeechSynthesisUtterance(lines[i]);u.lang='fr-FR';u.rate=.88
  u.voice=speechSynthesis.getVoices().find(v=>v.voiceURI===localStorage.voice&&v.lang.startsWith('fr'))||null
  u.onend=()=>setTimeout(()=>next(i+1),380)
  u.onerror=()=>{if(id===generation){stop();note('Check the French voice in your device settings.')}}
  speechSynthesis.speak(u)
 }
 next(0)
}
async function run(fn){
 if(busy)return note('A request is already running.')
 busy=true;note('Working with Qwen…')
 try{await fn();save();render();if(!token)note('Saved on this device')}finally{busy=false}
}
async function ai(task,input){
 const {text}=await api('study',{task,input,zh:state.zh},null)
 if(task!=='read')return text
 const parts=text.split('\n')
 if(/^vous\s+êtes(?:\s|$|[?!.,])/iu.test(input)){
  parts[0]=parts[0].replace(/([/\[])vu[z‿.\s]*[eɛ][.\s]*t[ɛeə]?/u,'$1vu.zɛt')
 }
 return parts.join('\n')
}
function add(w,info=''){
 if(!state.bank.some(x=>x.w.toLowerCase()===w.toLowerCase())){
  state.bank.unshift({w,info,level:0});save()
 }
 note('In vocabulary · '+w)
}
function actions(p,w,info=''){
 const r=row(p)
 btn(r,'▶ Listen',()=>play([w]))
 btn(r,'+ Vocabulary',()=>add(w,info))
 btn(r,'Ask about this',()=>{tab=0;render();$('textarea').value=w+'\n';$('textarea').focus()})
}
function input(hint){
 const n=el(main,'textarea');n.placeholder=hint;n.maxLength=3000;return n
}
function read(w){
 if(!w)return
 return run(async()=>{const info=await ai('read',w);state.reads.unshift({w,info});tab=1})
}
function chat(){
 const log=el(main,'div')
 for(const [q,a] of state.chat){
  el(log,'article',q,'user');el(log,'article',a)
 }
 const n=input('Ask about French, paste a sentence or continue your conversation…')
 const r=row(main)
 btn(r,'Send',()=>{
  const q=n.value.trim();if(!q)return
  return run(async()=>{const a=await ai('chat','Prior turns: '+JSON.stringify(state.chat.slice(-5)).slice(-4900)+'\nQuestion: '+q);state.chat.push([q,a])})
 },'primary')
 btn(r,'Clear conversation',()=>{if(confirm('Delete conversation?')){state.chat=[];save();render()}})
 if(state.chat.length)n.scrollIntoView({block:'center'})
}
function reader(){
 const n=input('Enter your French text for IPA, translation and an example.')
 const r=row(main)
 const value=()=>n.value.slice(n.selectionStart,n.selectionEnd).trim()||n.value.trim()
 btn(r,'Analyze',()=>read(value()),'primary');btn(r,'▶ Listen',()=>play([value()]))
 el(main,'small','Select a word or phrase in a result to look it up. AI transcriptions may contain errors.')
 for(const {w,info} of state.reads){const p=el(main,'article',w+'\n'+info);actions(p,w,info)}
}
function book(){
 const all=[...courses,...state.lessons]
 select(main,all.map(x=>x[0]),state.lesson,i=>{state.lesson=i;save();render()})
 btn(main,'+ New lesson',()=>{
  const title=prompt('Lesson title');if(!title)return
  const n=input('One French phrase per line. Optional translation after |')
  btn(main,'Save lesson',()=>{
   if(!n.value.trim())return
   state.lessons.push([title,'',n.value.trim().split(/\n+/).map(l=>l.split('|'))]);state.lesson=courses.length+state.lessons.length-1;save();render()
  });n.focus()
 })
 const [,intro,lines]=all[state.lesson]
 el(main,'small',intro)
 btn(main,'↻ Repeat lesson',()=>play(lines.map(l=>l[0]),true))
 for(const [w,...rest] of lines){const p=el(main,'article',[w,...rest].join('\n'));actions(p,w,rest.join('\n'));btn(p,'Analyze',()=>read(w))}
}
let filter=0
function bank(){
 const levels=['Learning','Review','Mastered']
 select(main,['All',...levels],filter,i=>{filter=i;render()})
 const list=state.bank.filter(x=>!filter||filter===x.level+1)
 btn(main,'↻ Repeat list',()=>play(list.map(x=>x.w),true))
 const n=el(main,'input');n.placeholder='Add words separated by commas'
 btn(main,'Add words',()=>{n.value.split(/[,，]/).map(s=>s.trim()).filter(Boolean).forEach(w=>add(w));render()})
 for(const item of list){
  const p=el(main,'article',item.w+'\n'+item.info),r=row(p)
  btn(r,'▶',()=>play([item.w]))
  select(r,levels,item.level,i=>{item.level=i;save();render()})
  btn(r,'IPA & translation',()=>run(async()=>item.info=await ai('read',item.w)))
  btn(r,'Remove',()=>{state.bank.splice(state.bank.indexOf(item),1);save();render()})
 }
}
function listening(){
 const n=input('Describe a story. Vocabulary from your list will be included in the prompt.')
 const r=row(main),size=select(r,['150 words','400 words','1000 words'],0,()=>{})
 const source=select(r,['All vocabulary','Mastered','Review'],0,()=>{})
 btn(r,'Generate',()=>run(async()=>{
  const target=[150,400,1000][size.selectedIndex]
  const words=state.bank.filter(x=>!source.selectedIndex||x.level===[0,2,1][source.selectedIndex]).slice(0,60).map(x=>x.w)
  const story={title:n.value.trim()||'La vie quotidienne',lines:[]}
  const seen=new Set()
  let count=0
  for(let i=0;i<6&&count<target*.95;i++){
   note('Writing · '+count+' / '+target)
   const text=await ai('story',JSON.stringify({topic:story.title,words:words.join(', ').slice(0,1600),previous:story.lines.join(' ').slice(-3000),wordCount:Math.min(350,target-count),endStory:target-count<=350}))
   for(const line of text.match(/[^.!?\n]+[.!?]+(?:[ \t]*[»”])?/g)||[]){
    const id=line.trim().toLowerCase().replace(/\s+/g,' ')
    if(seen.has(id))continue
    seen.add(id);story.lines.push(line.trim());count+=id.split(' ').length
   }
   if(!count)throw Error('No complete sentences. Retry.')
   if(!i)state.stories.unshift(story)
   save()
  }
 }),'primary')
 for(const {title,lines} of state.stories){
  const p=el(main,'article',title+' · '+lines.join(' ').split(/\s+/).length+' words')
  const controls=row(p)
  btn(controls,'▶ Play',()=>play(lines),'primary');btn(controls,'↻ Loop',()=>play(lines,true))
  lines.forEach(line=>el(p,'p',line))
 }
}
function render(){
 main.replaceChildren();$('nav').replaceChildren()
 const tabs=['Chat','Reader','Lessons','Vocabulary','Listening']
 tabs.forEach((name,i)=>btn($('nav'),name,()=>{tab=i;render()},tab===i?'active':''))
 el(main,'h1',['French tutor','Read in French','My lessons','My vocabulary','Listening studio'][tab])
 ;[chat,reader,book,bank,listening][tab]()
 el(main,'small','Qwen · AI text may contain errors. Requests use Cloudflare. Signed-in study data syncs online. Avoid private content.')
}
document.addEventListener('selectionchange',()=>{clearTimeout(window.selectionDelay);window.selectionDelay=setTimeout(lookup,500)})
function lookup(){
 const w=getSelection().toString().trim()
 if(!w||w.length>150||!getSelection().anchorNode?.parentElement?.closest('article'))return
 $('#lookup')?.remove()
 const r=row(main);r.id='lookup';main.prepend(r)
 btn(r,'Analyze “'+w+'”',()=>read(w));actions(r,w)
 r.scrollIntoView({block:'nearest'})
}
start().catch(e=>{note(e.message);if(token)settings()})

window.addEventListener('focus',async()=>{
 if(!token||!state||busy||failed||$('dialog').open)return
 await queue
 try{
  const r=await api('state',{})
  if(r.rev<=rev||busy||failed||$("dialog").open)return
  if([...main.querySelectorAll('input,textarea')].some(n=>n.value)){
   note('Newer work on another device. Copy your draft before reloading.')
   return
  }
  state=r.state;rev=r.rev;render();note('Synced · '+rev)
 }catch(e){note(e.message)}
})
