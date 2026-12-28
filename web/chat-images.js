'use strict';

// Draft URLs never enter history. Saved messages only carry an account-scoped ID and OCR text.
function chatImages({t,el,warn,send}){
 const input=$('ask'),composer=$('chatComposer'),picker=el('input'),tray=el('div');
 const headers={'X-Parleo':'chat','X-Profile':profile||'personal'};
 const path=id=>'/chat/images/'+id;
 const valid=id=>/^[a-f0-9]{32}$/.test(id);
 let items=[],serial=Promise.resolve(),queued=false;
 picker.type='file';picker.multiple=true;picker.hidden=true;picker.accept='image/png,image/jpeg,image/webp';picker.id='chatFiles';
 const attach=button('',()=>picker.click());attach.id='attachChat';
 attach.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-4 3 3 5-6 5 6"/></svg>';
 tray.id='chatImages';tray.hidden=true;tray.setAttribute('aria-live','polite');
 const tools=el('div','','chatInput');input.before(tray,tools);tools.append(attach,input,picker);

 function view(item,editable){
  const viewer=el('dialog','','chatViewer'),pic=el('img'),frame=el('div','','imageFrame');
  viewer.setAttribute('aria-label',t('截图原图','Full screenshot'));
  const bar=el('div','','bar'),zoom=button(t('原始大小','Actual size'),()=>{
   zoom.textContent=frame.classList.toggle('zoom')?t('适应屏幕','Fit screen'):t('原始大小','Actual size');
  });
  const close=button('×',()=>viewer.close());close.setAttribute('aria-label',t('关闭','Close'));
  bar.append(zoom,close);frame.append(pic);viewer.append(bar,frame);
  pic.alt=t('截图','Screenshot');pic.src=item.url||path(item.id);
  pic.onerror=()=>frame.replaceChildren(el('p',t('无法加载原图，请检查网络后重试。','Image unavailable. Check the connection and retry.')));
  if(item.id){
   const details=el('details'),text=el(editable?'textarea':'p');
   details.append(el('summary',editable?t('校对识别文字','Review recognized text'):t('查看识别文字','View recognized text')),text);
   if(editable){
    text.value=item.text;text.maxLength=10000;text.setAttribute('aria-label',t('识别文字','Recognized text'));
    text.oninput=()=>{item.text=text.value;paint()};
    details.open=!item.text.trim();
   }else text.textContent=item.text;
   viewer.append(details);
  }
  viewer.onclose=()=>viewer.remove();
  viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
  document.body.append(viewer);viewer.showModal();
 }
 function thumb(item,editable=false){
  const b=button('',()=>view(item,editable)),pic=el('img');
  b.className='chatThumb';b.setAttribute('aria-label',t('查看原图','Open full image'));
  pic.alt=t('截图','Screenshot');pic.loading='lazy';pic.src=item.url||path(item.id)+'?thumbnail=true';
  pic.onerror=()=>b.replaceChildren(el('small',t('查看原图','View image')));
  b.append(pic);return b;
 }
 function paint(){
  attach.title=t('添加截图（PNG、JPEG 或 WebP）','Attach screenshots (PNG, JPEG or WebP)');
  attach.setAttribute('aria-label',attach.title);
  attach.disabled=items.length>=4||queued;
  input.readOnly=queued;
  tray.hidden=!items.length;
  composer.classList.toggle('hasImages',!!items.length);
  tray.replaceChildren();
  if(queued)tray.append(button(t('取消发送','Cancel send'),()=>{queued=false;paint()}));
  for(const item of items){
   const cell=el('div','','chatDraft');
   const remove=button('×',()=>{
    queued=false;drop(item,true);items=items.filter(x=>x!==item);warn('');paint();
   });
   remove.className='dropImage';remove.setAttribute('aria-label',t('移除截图','Remove screenshot'));
   cell.append(thumb(item,true),remove);
   if(item.error){
    cell.append(button(t('重试','Retry'),()=>process(item)));
   }else if(!item.id)cell.append(el('small',queued?t('识别后发送…','Sending when ready…'):t('识别中…','Reading…')));
   else if(!item.text.trim())cell.append(button(t('补充文字','Add text'),()=>view(item,true)));
   tray.append(cell);
  }
 }
 function drop(item,discard){
  item.ctrl?.abort();
  if(item.url)URL.revokeObjectURL(item.url);
  if(discard&&item.file&&valid(item.id))fetch(path(item.id),{method:'DELETE',headers}).catch(()=>{});
 }
 function clear(discard=true){
  queued=false;
  items.forEach(x=>drop(x,discard));items=[];paint();
 }
 function process(item){
  item.error=false;warn('');paint();
  const ctrl=item.ctrl=new AbortController();
  serial=serial.then(async()=>{
   if(ctrl.signal.aborted)return;
   const timer=setTimeout(()=>ctrl.abort(),65000);
   try{
    const response=await debugTrace.request('/chat/images',{method:'POST',headers,body:item.file,signal:ctrl.signal});
    if(!response.ok)throw Error(String(response.status));
    const data=await response.json();
    if(!items.includes(item)||ctrl.signal.aborted)return;
    if(!valid(data.id)||!Array.isArray(data.lines))throw Error();
    item.id=data.id;item.text=data.lines.join('\n').trim();
    if(!item.text){
     queued=false;warn(t('没有识别到文字。点开截图补充文字，或换一张更清晰的图。','No text detected. Open the image to add text or try a clearer screenshot.'));
    }
   }catch(e){
    if(!items.includes(item))return;
    queued=false;item.error=true;
    warn(e.message==='507'?t('截图空间已满，请先清理旧截图。','Screenshot storage full. Remove old images first.'):
     t('未能读取图片，请检查网络或更换清晰的 PNG / JPEG / WebP 后重试。','Could not read image. Check the connection or retry with a clear PNG, JPEG or WebP.'));
   }finally{clearTimeout(timer);paint()}
   if(queued&&items.length&&items.every(x=>x.id)){
    queued=false;paint();send();
   }
  });
 }
 function add(files){
  if(queued)return;
  for(const file of files){
   if(items.length>=4){warn(t('每条消息最多 4 张截图。','Attach up to four images per message.'));break}
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024){
    warn(t('请选择不超过 12 MB 的 PNG、JPEG 或 WebP。','Choose a PNG, JPEG or WebP up to 12 MB.'));continue;
   }
   const item={file,url:URL.createObjectURL(file)};
   items.push(item);process(item);
  }
 }
 picker.onchange=()=>{add(picker.files);picker.value=''};
 input.onpaste=e=>{
  const files=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'));
  if(files.length){e.preventDefault();add(files)}
 };
 composer.ondragover=e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()};
 composer.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();add(e.dataTransfer.files)}};
 window.addEventListener('parleo-language',paint);paint();
 return {
  get active(){return !!items.length},
  prepare(){
   if(items.some(x=>x.error||x.id&&!x.text.trim())){
    warn(t('请重试、补充文字或移除无法识别的截图。','Retry, add text or remove the unreadable screenshot.'));return false;
   }
   if(items.some(x=>!x.id)){queued=true;paint();return false}
   if(items.reduce((n,x)=>n+x.text.length,0)>10000){
    warn(t('截图文字过长，请分开发送或点开截图精简文字。','Too much text. Split the images or edit their text.'));return false;
   }
   return true;
  },
  clear,
  snapshot:()=>items.map(({id,text})=>({id,text:text.trim()})),
  restore(images){
   clear();items=images.filter(x=>valid(x?.id)).map(({id,text})=>({id,text}));paint();
  },
  render(bubble,images){
   const group=el('div','','sentImages');
   for(const item of images)if(valid(item?.id))group.append(thumb({id:item.id,text:item.text}));
   bubble.prepend(group);
  }
 };
}
