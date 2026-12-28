const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(8000);
  await p.route('**/tutor/reply',r=>r.fulfill({json:{text:'aller'}}));
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||8765)+'/#chat');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>$('submitChat').textContent);
  await p.click('#fresh');
  await p.fill('#ask','解释一下 aller');await p.click('#submitChat');
  await p.locator('#thread .bodyText div').last().click({position:{x:12,y:10}});
  const add=p.locator('#wordPopup .primary');
  assert.equal(await p.innerText('#lookupTitle'),'aller');
  if(await add.isEnabled())await add.click();
  assert(await add.isDisabled());
  assert.equal(await add.textContent(),'已在词库');
  for(const dark of [false,true]){
   const ratios=await p.evaluate(dark=>{
    document.documentElement.classList.toggle('night',dark);
    const lum=color=>color.match(/[0-9]+/g).slice(0,3).reduce((n,v,i)=>{
     const x=v/255;
     return n+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    },0);
    const buttons=[$('wordPopup').querySelector('.primary'),...document.querySelectorAll('button.primary,button.active,#filters button')];
    return buttons.map(btn=>{
     const was=btn.disabled;btn.disabled=true;
     const style=getComputedStyle(btn),a=lum(style.color),b=lum(style.backgroundColor);
     const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
     btn.disabled=was;return ratio;
    });
   },dark);
   assert(Math.min(...ratios)>=4.5);
   console.log(dark?'dark':'light',ratios.length,'controls, minimum contrast',Math.min(...ratios).toFixed(2));
   if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/saved-'+(dark?'dark':'light')+'.png'});
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
