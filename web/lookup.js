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

 window.addEventListener('parleo-language',lessons);
})();
