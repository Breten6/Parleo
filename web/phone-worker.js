// Only inference assets are fetched. Audio stays inside this dedicated worker.
import * as ort from '/speech-engine/ort.wasm.min.mjs';
let model,labels;
const base=location.origin+'/speech-engine/';
async function prepare(){
 const url=base+'phones.onnx?model=fr-12cd9d-int8-v1';
 let cache,response;
 try{cache=await caches.open('parleo-public-model-v1');response=await cache.match(url)}catch{}
 if(!response){
  response=await fetch(url);
  if(!response.ok)throw Error('model');
 }
 const size=Number(response.headers.get('Content-Length'))||122377753;
 const stream=response.body.getReader();
 if(!Number.isSafeInteger(size)||size<100000000||size>150000000)throw Error('size');
 const bytes=new Uint8Array(size);
 let count=0,percent=-1;
 for(;;){
  const {value,done}=await stream.read();
  if(done)break;
  bytes.set(value,count);count+=value.length;
  const next=Math.floor(count*100/(size||bytes.length));
  if(next!==percent){percent=next;postMessage({percent})}
 }
 if(count!==bytes.length)throw Error('incomplete');
 ort.env.wasm.numThreads=1;
 ort.env.wasm.wasmPaths=base;
 labels=await (await fetch(base+'labels.json')).json();
 if(response.url&&cache)try{await cache.put(url,new Response(bytes,{headers:{'Content-Length':String(size)}}))}catch{}
 try{
  model=await ort.InferenceSession.create(bytes,{executionProviders:['wasm'],enableCpuMemArena:false});
 }catch(e){await cache?.delete(url);throw e}
 postMessage({ready:true});
}
onmessage=async({data})=>{
 try{
  if(!data.pcm)return await prepare();
  const x=data.pcm;
  if(x.length>256000)throw Error('length');
  let mean=0,variance=0;
  for(const a of x)mean+=a;
  mean/=x.length;
  for(const a of x)variance+=(a-mean)**2;
  const scale=Math.sqrt(variance/x.length+1e-7);
  for(let i=0;i<x.length;i++)x[i]=(x[i]-mean)/scale;
  const {logits}=await model.run({pcm:new ort.Tensor('float32',x,[1,x.length])});
  postMessage({labels,values:logits.data,id:data.id},[logits.data.buffer]);
 }catch{postMessage({failed:true})}
};
