'use strict';
(()=>{
 const t=(zh,en)=>locale==='en'?en:zh;
 const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const bar=make('div'),study=make('details'),summary=make('summary'),chapter=make('div');
 $('bankRows').before(bar);
 study.append(summary,chapter);$('chapterTerms').after(study);
 function library(){
  const rows=[...$('bankRows').children];
  for(const row of rows)row.querySelector('.wordRow')?.remove();
  glossaryPlayer.list(bar,rows.map(row=>row.querySelector('button[lang]').textContent),rows);
 }
 function lessons(){
  summary.textContent=t('查看释义、音标和例句','Definitions, IPA and examples');
  if(study.open)glossaryPlayer.list(chapter,[...$('chapterTerms').children].map(b=>b.textContent));
  else chapter.replaceChildren();
 }
 study.ontoggle=lessons;
 new MutationObserver(lessons).observe($('chapterTerms'),{childList:true});
 window.addEventListener('parleo-bank-render',library);
 library();lessons();

 const hint=make('small');
 function describe(){hint.textContent=t('点法语单词查词，点行首序号播放整句。','Tap a French word to look it up, or the line number to play the sentence.')}
 describe();$('lines').before(hint);
 window.addEventListener('parleo-language',describe);
 const popup=make('dialog');popup.id='wordPopup';document.body.append(popup);
 popup.addEventListener('close',glossaryPlayer.stop);
 popup.onclick=e=>{if(e.target===popup){
  const r=popup.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close();
 }};
 window.addEventListener('hashchange',()=>popup.close());
 window.addEventListener('parleo-language',()=>{lessons();popup.close()});
 function lookup(term){
  glossaryPlayer.stop();
  $('readAudio').pause();
  const key=term.normalize().toLowerCase().replaceAll('’',"'");
  const saved=()=>bank.snapshot().some(([word])=>word===key);
  const add=button('',()=>{
   try{bank.importTerms([term]);refresh()}
   catch{add.textContent=msg('storageFail')}
  });
  function refresh(){
   add.disabled=saved();add.className='primary';
   add.textContent=add.disabled?t('已在词库','Already saved'):t('＋ 加入词库','＋ Add to vocabulary');
  }
  const close=button('×',()=>popup.close());
  close.setAttribute('aria-label',t('关闭','Close'));
  const title=make('h2',term);title.id='lookupTitle';
  popup.setAttribute('aria-labelledby',title.id);
  const morphology=make('small');
  morphology.hidden=true;
  popup.replaceChildren(close,title,morphology);
  // Keep definitions, IPA and playback available if the dictionary is offline.
  readerAPI.analyze('morphology',term,new AbortController().signal).then(info=>{
   if(!info||!morphology.isConnected)return;
   morphology.textContent=info+' · Grammalecte';
   morphology.hidden=false;
  }).catch(()=>{});
  glossaryPlayer.render(popup,{id:crypto.randomUUID(),text:'',drill:[[term,'','']]});
  refresh();popup.append(add);
  const grammar=button(t('分析词性、性别和原形','Check part of speech, gender and lemma'),()=>{
   popup.close();
   window.studyChat.side(term);
   const ask=document.querySelector('#sideChat textarea');
   ask.value=t('请解释该词的词性、适用的阴阳性、动词原形和例句。存在歧义请列出可能性。','Explain the part of speech, gender or infinitive where applicable. Give an example and flag ambiguous forms.');
   ask.focus();
  });
  popup.append(grammar);
  if(!popup.open)popup.showModal();
 }
 window.lookupCourseTerm=term=>{
  if(!window.assessment?.active())lookup(term);
 };
 function atPoint(x,y){
  const pos=document.caretPositionFromPoint?.(x,y);
  const caret=pos?null:document.caretRangeFromPoint?.(x,y);
  const node=pos?.offsetNode||caret?.startContainer,offset=pos?.offset??caret?.startOffset;
  if(node?.nodeType!==Node.TEXT_NODE)return;
  for(const match of node.data.matchAll(/[\p{Script=Latin}\p{M}]+(?:[-'’][\p{Script=Latin}\p{M}]+)*/gu)){
   const end=match.index+match[0].length;
   if(offset<match.index||offset>end)continue;
   const range=new Range();range.setStart(node,match.index);range.setEnd(node,end);
   if([...range.getClientRects()].some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)){
    return match[0].replace(/^(?:l|d|j|qu|c|n|m|t)['’]/i,'');
   }
  }
 }
 document.addEventListener('click',e=>{
  if(window.assessment?.active())return;
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||!e.detail||!getSelection().isCollapsed)return;
  const target=e.target;
  if(!target.closest('.phraseCard>strong,.bodyText,.bubble,.wordExample,.sentenceText,#excerpt,#bookNotes,#trackName,#lines .row,#draftView [lang=fr],#player h1,dialog p,dialog h3,.answer td'))return;
  if(target.closest('input,select,textarea,a,summary,[contenteditable],#lines span,#lines small,button:not(.row)'))return;
  const term=atPoint(e.clientX,e.clientY);
  if(!term)return;
  if(target.closest('#lines .row')){
   e.stopPropagation();
   if(['playing','waiting'].includes(mode))$('play').click();
  }
  lookup(term);
 },true);
})();
