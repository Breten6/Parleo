const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
try{
const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{window.spoken=[];speechSynthesis.speak=u=>{spoken.push(u.text);setTimeout(()=>u.onend(),20)}});
await p.goto(process.argv[2]);p.setDefaultTimeout(5000);
assert(await p.evaluate(()=>terms.length===43&&ipa.length===43&&meanings.length===43));
for(const width of [1366,375,320,768]){
await p.setViewportSize({width,height:850});
await p.screenshot({path:'private/p0/screens/showcase-'+width+'.png',fullPage:true});
for(let i=0;i<3;i++){
await p.locator('#lessons button').nth(i).click();
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}}
await p.locator('#lessons button').first().click();
await p.locator('.phrase button').first().click();await p.click('#word button:last-child');
await p.click('#chips button:last-child');await p.click('#log button');
await p.click('#loop');await p.click('#listen');await p.waitForFunction(()=>spoken.length>=5);await p.click('#listen');
await p.reload();await p.click('#cards');assert.equal(await p.locator('.phrase button').innerText(),'bonjour');
await p.click('#word button:last-child');assert.equal(await p.innerText('#cards'),'Saved · 0');
assert.deepEqual(errors,[]);console.log('PASS',process.argv[2]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
