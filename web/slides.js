'use strict';
function extractSlides(pages){
  const terms=new Map(), topics=[], examples=[], titles=[];
  const skip=new Set('le la les de des un une du à au aux et ou en que pour avec dans sur il elle je tu ils elles nous vous est ce se leçon cours page vocabulaire grammaire exercice exercices chapitre unité exemple exemples traduction français'.split(' '));
  pages.forEach((page,i)=>{
    const lines=page.split(/\n/).map(l=>l.trim()).filter(Boolean);
    if(lines.length)titles.push(lines[0]);
    for(const line of lines){
      if(/grammaire|conjugaison|présent|passé composé|imparfait|futur|pronoms?|articles?|adjectifs?|négation|prépositions?|语法|变位|时态|句型/i.test(line)) topics.push(line);
      if(/[.!?…]$/.test(line)&&line.split(/\s+/).length>=3)examples.push(line);
      const tokens=line.normalize().toLowerCase().replaceAll('’',"'").match(/[a-zàâäæçéèêëîïôöœùûüÿ]+(?:['-][a-zàâäæçéèêëîïôöœùûüÿ]+)*/gu)||[];
      for(const raw of tokens){
        const term=raw.replace(/^(?:l|j|qu|d|c|s|m|t|n)'/,'');
        if(skip.has(term)||term.length<2)continue;
        if(!terms.has(term))terms.set(term,new Set());
        terms.get(term).add(i+1);
      }
    }
  });
  return {titles,topics:[...new Set(topics)],examples:[...new Set(examples)],terms};
}
if(typeof module!=='undefined')module.exports=extractSlides;
else (()=>{
  let busy=false, excluded=new Set(), courses=read('courses')||[];
  const source=()=>[...$('pages').querySelectorAll('textarea')].map(el=>el.value);
  function summary(data){
    return [[msg('topics'),data.titles],[msg('grammar'),data.topics],[msg('examples'),data.examples]]
      .filter(([,rows])=>rows.length).map(([title,rows])=>title+'\n'+rows.join('\n')).join('\n\n');
  }
  function update(){
    const pages=source(), data=extractSlides(pages), known=new Set(bank.all());
    $('draft').hidden=!pages.length;
    $('outline').textContent=summary(data);
    $('courseName').placeholder=data.titles[0]||msg('name');
    $('confirm').disabled=busy||!data.titles.length;
    $('wordCount').textContent=msg('candidates',data.terms.size);
    $('choices').replaceChildren();
    for(const [term,refs] of data.terms){
      const b=button(term+(known.has(term)?' · '+msg('known'):'')+' · P'+[...refs].join('/'),()=>{
        if(excluded.has(term))excluded.delete(term);else excluded.add(term);
        mark();
      });
      function mark(){b.classList.toggle('active',!excluded.has(term));b.setAttribute('aria-pressed',!excluded.has(term));}
      mark();$('choices').append(b);
    }
  }
  function page(text,label,error){
    if(!source().length)$('linkCourse').checked=Boolean(textbook.current());
    const box=document.createElement('div'), area=document.createElement('textarea');
    area.rows=5;area.value=text;area.dataset.placeholder='paste';area.placeholder=msg('paste');area.oninput=update;
    const caption=document.createElement('p'), name=document.createElement('span');
    if(label)name.textContent=label;else localText(name,'manualPage');
    caption.append(name,' ');
    if(error){
      const warning=document.createElement('span');
      localText(warning,error);caption.append(warning,' ');
    }
    const remove=button(msg('remove'),()=>{box.remove();update();});
    remove.dataset.msg='remove';caption.append(remove);
    box.append(caption,area);$('pages').append(box);update();return area;
  }
  async function scan(files){
    if(busy||!files.length)return;
    busy=true;let failed=0;
    for(const key of ['pictures','manual','discard','confirm'])$(key).disabled=true;
    try{
      for(const [i,f] of files.entries()){
        localText($('ocrStatus'),'scanning',i+1,files.length);
        try{
          if(f.size>12582912)throw Error('limit');
          const r=await fetch('/slides/ocr',{method:'POST',headers:{'X-Parleo':'slides'},body:f});
          const result=await r.json();
          if(!r.ok)throw Error(({413:'limit',415:'format',422:'image',429:'busy'})[r.status]||'ocr');
          if(!result.lines.length)throw Error('blank');
          page(result.lines.join('\n'),f.name);
        }catch(e){failed++;page('',f.name,['limit','blank','format','image','busy'].includes(e.message)?e.message:'ocr');}
      }
    }finally{
      busy=false;
      for(const key of ['pictures','manual','discard'])$(key).disabled=false;
      localText($('ocrStatus'),'scanned',files.length-failed,failed);update();
    }
  }
  $('pictures').onchange=e=>{scan([...e.target.files]);e.target.value='';};
  $('drop').ondragover=e=>e.preventDefault();
  $('drop').ondrop=e=>{e.preventDefault();scan([...e.dataTransfer.files]);};
  document.addEventListener('paste',e=>{
    if(e.defaultPrevented||!$("imports").open||!e.clipboardData.files.length)return;
    e.preventDefault();scan([...e.clipboardData.files]);
  });
  $('manual').onclick=()=>page('').focus();
  $('allWords').onclick=()=>{excluded.clear();update();};
  $('noWords').onclick=()=>{excluded=new Set(extractSlides(source()).terms.keys());update();};
  function clear(){
    $('pages').replaceChildren();$('courseName').value='';$('merge').checked=false;
    excluded.clear();clearText($('ocrStatus'));update();
  }
  $('discard').onclick=clear;
  function display(){
    textbook.refresh(courses);
    $('courses').replaceChildren();
    for(const course of courses){
      const item=document.createElement('details'), title=document.createElement('summary'),body=document.createElement('p');
      title.textContent=course.name+' · '+msg('count',course.terms.length)+' · '+(course.created?new Date(course.created).toLocaleDateString(locale):course.date);
      if(course.position)title.textContent=textbook.label(course.position)+' · '+title.textContent;
      body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';
      body.textContent=course.terms.join(' · ')+'\n\n'+summary(extractSlides(course.pages))+'\n\n'+course.pages.map((p,i)=>'P'+(i+1)+'\n'+p).join('\n\n');
      item.style.marginTop='16px';item.append(title,body,button(msg('delete'),()=>{
        if(!confirm(msg('deletePrompt')))return;
        courses=courses.filter(c=>c!==course);save('courses',courses);display();
      }));
      const current=textbook.current();
      if(current){
        const linked=course.position && positionKey(course.position)===positionKey(current);
        item.append(button(msg(linked?'unlink':'assign'),()=>{
          if(!linked&&!confirm(msg('movePrompt',textbook.label(current))))return;
          const next=courses.map(c=>c===course?{...c,position:linked?null:current}:c);
          save('courses',next);courses=next;display();
        }));
      }
      $('courses').append(item);
    }
  }
  $('confirm').onclick=()=>{
    const pages=source(), data=extractSlides(pages);
    if(!data.titles.length||busy)return;
    const terms=[...data.terms.keys()].filter(t=>!excluded.has(t));
    const course={name:$('courseName').value.trim()||data.titles[0],pages,terms,created:Date.now()};
    if($('linkCourse').checked&&textbook.current())course.position=textbook.current();
    try{
      const next=[course,...courses];save('courses',next);courses=next;
      if($('merge').checked){
        bank.add(terms);
      }
      clear();display();localText($('ocrStatus'),'saved',course.name,terms.length);
    }catch{localText($('ocrStatus'),'quota');}
  };
  window.addEventListener('parleo-position',()=>{
    $('linkCourse').checked=false;
    display();
  });
  window.addEventListener('parleo-language',()=>{
    const open=[...$('courses').children].map(item=>item.open);
    update();display();
    [...$('courses').children].forEach((item,i)=>item.open=open[i]);
  });
  display();
})();
