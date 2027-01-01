import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import worker from '../dist/server/index.js';
import {database} from './sqlite.mjs';
const DB=database();
const root='https://test.example/';
import {previewBucket} from './preview-bucket.mjs';
const BUCKET=previewBucket();
const serve=async(path,init)=>worker.fetch(new Request(new URL(path,root),init),{DB,BUCKET});
const page=await (await serve('/')).text();
const href=page.match(/rel="manifest" href="([^"]+)" crossorigin="use-credentials"/)[1];
const manifest=await serve(href);assert(manifest.headers.get('content-type').includes('manifest+json'));
const meta=await manifest.json();
assert.equal(new URL(meta.start_url,root+href).href,root);
assert.equal(new URL(meta.id,root+href).href,root);
assert.equal(meta.display,'standalone');
const events={},assets=new Map();
const self={location:new URL('sw.js',root),addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
const cache={put:async(a,r)=>assets.set(a,r),match:async a=>assets.get(a)?.clone()};
const fetchPrivate=async (arg,init)=>{
 if(init?.credentials!=='include')return new Response('Access denied',{status:401});
 return serve(arg,init)
};
runInNewContext(await (await serve('sw.js')).text(),{URL,self,caches:{open:async()=>cache,keys:async()=>[]},fetch:fetchPrivate});
let result;
events.install({waitUntil:v=>result=v});await result;
assert(assets.size>=8);assert(assets.has('./barcode-rc5.js'));assert(assets.has(href));assert(assets.has('./rank-rc5.js'));assert(assets.has('./plates-rc5.webp'));
events.activate({waitUntil:v=>result=v});await result;
// These originals predate RC5. A single changed byte can spoil most of a decoded frame.
for(const [file,ref] of [
 ['wall-wide.webp','86f2ccf128c8668fa7abeb6ba29d63d87b7444461ec2e858884b4354db3fc23b'],
 ['wall-tall.webp','27d0bf46c52696c58dade984cf7fafac19098d20fdf800a2b9ab3a7c399139dd'],
 ['journal.jpeg','ee053725e03391ca81d942cf09157ecec5b801660685f47d04216a4355b64a13']
]){
 const [stem,ext]=file.split('.');
 const url='./'+stem+'-'+ref.slice(0,12)+'.'+ext;
 const original=read('src/'+file);
 assert.equal(createHash('sha256').update(original).digest('hex'),ref);
 assert(page.includes('url("'+url+'")'));assert(assets.has(url));
 if(stem.startsWith('wall-'))assert(page.includes('--'+stem+':url("'+url+'")'));
 const online=await serve(url);
 assert.equal(online.headers.get('content-type'),'image/'+ext);
 assert.deepEqual(Buffer.from(await online.arrayBuffer()),original);
 events.fetch({request:new Request(new URL(url,root)),respondWith:v=>result=v});
 assert.deepEqual(Buffer.from(await (await result).arrayBuffer()),original);
}
assert(!page.includes('scene-2-rc5.webp'));
console.log('PASS — landscape and portrait wallpapers and journal artwork match originals online and offline');
for(const n of [192,512]){
 const item=meta.icons.find(k=>k.sizes===n+'x'+n&&k.purpose==='any');
 assert(item);assert(assets.has(item.src));
 events.fetch({request:new Request(new URL(item.src,root),{credentials:'omit'}),respondWith:v=>result=v});
 const response=await result;
 assert.equal(response.status,200);
 const icon=Buffer.from(await response.arrayBuffer());
 assert.equal(icon.readUInt32BE(16),n);assert.equal(icon.readUInt32BE(20),n)
}
events.fetch({request:new Request(new URL('/api/rc1/style',root)),respondWith:()=>assert.fail('Private data cached')});
console.log('PASS — protected manifest, scope and icons, fresh install and service worker cache, API exclusion');
const pref=['wall-format','wall-parts','wall-transfer','preferences'].map(f=>read('src/'+f+'.js','utf8')).join('\n');
const wallpaperLogic=page.slice(page.indexOf(' const basePhoto=k=>'),page.indexOf(' // A single atomic save keeps'));
const header=page.slice(page.indexOf('async function request7('),page.indexOf('function markError('));
const wallpaperWrite=page.slice(page.indexOf(' walls8={ready,read:'),page.indexOf(" if(ONLINE&&location.protocol!=='file:')ready.then"));
function device({prefs={},wall,connection=true,owner='recipient',tracks={},partial=new Map()}={}){
 const traffic={send:0,receive:0,fail:false,unreadable:false};
 const motion={ready:Promise.resolve(),read:()=>tracks,commit:t=>{tracks=t},async preview(){if(traffic.unreadable)throw Error();return 'test'}};
 const wallHost8={motion,dbPromise:Promise.resolve({
  transaction:()=>({objectStore:()=>({
   get:k=>partial.get(k),put:(v,k)=>partial.set(k,v),delete:k=>partial.delete(k),
   getAllKeys:()=>{const req={result:[...partial.keys()]};queueMicrotask(()=>req.onsuccess());return req}
  })})
 })};
 const elements={};const $=id=>elements[id]??={checked:false,open:false,addEventListener:()=>{}};
 const store=new Map(Object.entries(prefs));
 const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const navigator={onLine:connection};
 let recorded,lastPush;
 const fetch=async (path,init)=>{
  const headers=new Headers(init.headers);headers.set('oai-authenticated-user-id',owner);
  if(path.includes('/media/')){
   if(init.body){traffic.send++;headers.set('content-length',init.body.size)}else if(init.method==='HEAD')traffic.head=(traffic.head||0)+1;else traffic.receive++;
   if(traffic.fail||traffic.failAt===traffic.receive||traffic.failSend===traffic.send)return new Response(null,{status:503})
  }else if(init.body)lastPush=JSON.parse(init.body);
  const response=await serve(path,{...init,headers});
  if(traffic.lost&&init.method==='PUT'&&path.endsWith('/style')&&response.ok){
   traffic.lost=false;throw Error('Interrupted after commit')
  }
  return response
 };
 const d=runInNewContext("const ONLINE=true;"+pref+'\n'+header+'\n'+
 "const names={lock:'Lock',home:'Home'},effects={plain:'Original',soft:'Flou'},paletteOptions={warm:{}};let prefs={theme:'system',glass:'on',palette:'warm',custom:'#9b83b9'},view8='grid',current='owned',loginPane={hidden:true};const applyAppearance=()=>{},render=()=>{},redraw=()=>{},applyRims=()=>{},trimImages=()=>{},hub={open:false},ready=Promise.resolve();\n"+
 wallpaperLogic+"\nif(wall)saved.home=wall;\n"+wallpaperWrite+
 "\n({manual:chooseStyle8,update:()=>{keep8('pending-motion',1);styleChanged8()},tones:()=>tones8(),palette:()=>[prefs.theme,prefs.custom],tint:()=>{prefs.custom='#aa995a';prefs.palette='custom';prefs.theme='light';keep8('nightWarm',1);keep8('night-level',65);keep8('wallAccent',0);styleChanged8()},appearance:()=>[view8,prefs.rc],setAppearance:(view,rc)=>{view8=view;prefs.rc=rc;styleChanged8()},send:()=>syncAppearance8('push'),read:()=>syncAppearance8('pull'),auto:()=>syncAppearance8(),edit:(obj)=>{Object.assign(saved.home,obj);styleChanged8()},state:()=>walls8.read(),enable:()=>{outboundPolicy(true,true);styleChanged8()},change:()=>styleChanged8(),rev:()=>styleRev,conflict:()=>styleMismatch})",
 {$,fetch,AbortController,AbortSignal,crypto,Blob,wallHost8,finish8:async()=>{},request8:async x=>x,confirm7:async()=>true,document:{},localStorage,navigator,queueMicrotask,wall,matchMedia:()=>({matches:false}),record:async v=>{if(traffic.tight&&partial.size){traffic.retried=true;throw Error('mediaStore')}recorded=v},setTimeout:()=>0,clearTimeout:()=>{}});
 return {...d,navigator,traffic,motion,prefs:()=>Object.fromEntries(store),message:()=>$('wallStateRC').textContent,view:()=>recorded,push:()=>lastPush}
}
const photo='data:image/png;base64,'+read('src/icon-192.png').toString('base64');
const privatePicture={source:'photo',photo,vis:73,blur:4,fx:'soft',zoom:116,x:.3,y:.1,rim:true,size:98,color:'#b8b1a7'};
const pc=device({wall:privatePicture});await pc.auto();
const mobile=device();await mobile.auto();
assert.notEqual(mobile.state().home.source,'photo');
pc.enable();await pc.auto();await mobile.auto();
assert.equal(mobile.state().home.photo,photo);
assert.equal(mobile.view().home.vis,73);assert.equal(mobile.state().home.fx,'soft');
assert(mobile.state().home.fromAccount);
const local={...privatePicture,photo:'data:image/png;base64,AAAA'};
const phone=device({wall:local});await phone.auto();
assert.equal(phone.state().home.photo,local.photo);
await phone.read();assert.equal(phone.state().home.photo,photo);
pc.edit({vis:62});pc.navigator.onLine=false;await pc.auto();await mobile.auto();
assert.equal(mobile.state().home.vis,73);
pc.navigator.onLine=true;await pc.auto();await mobile.auto();
assert.equal(mobile.state().home.vis,62);
const startRev=pc.rev();mobile.change();await mobile.auto();
pc.edit({vis:41});await pc.auto();assert(pc.conflict());assert.equal(pc.rev(),startRev);
await pc.send();await mobile.auto();assert.equal(mobile.state().home.vis,41);assert(!pc.conflict());
const legacy=device({prefs:{'ml8-style-rev':String(pc.rev())}});await legacy.auto();assert.equal(legacy.state().home.photo,photo);
const refused=device({prefs:{'ml8-photos':'0'}});await refused.auto();assert.notEqual(refused.state().home.source,'photo');
await refused.read();assert.equal(refused.state().home.photo,photo);
console.log('PASS — opt-in, automatic photo delivery, previous RC device, local photo protection, explicit pull, offline retry, conflicts and recovery');

const origin=device(),destination=device();
await origin.auto();await origin.send();await destination.auto();
assert.equal(destination.state().lock.artwork,'wide');
assert.equal(destination.state().home.source,'photo');
console.log('PASS — one matching built-in illustration when explicitly sent across screen sizes');

const studio={mode:'liquid',light:'#56438a',dark:'#dfccff',textSize:120,liquid:{clearRC:62,blurRC:14,edgeRC:32,shineRC:23}};
const desktop3=device();await desktop3.auto();desktop3.setAppearance('tree',studio);await desktop3.auto();
const mobile3=device();await mobile3.auto();
assert.deepEqual(JSON.parse(JSON.stringify(mobile3.appearance())),['tree',studio]);
mobile3.setAppearance('gallery',{...studio,textSize:135});await mobile3.auto();await desktop3.auto();
assert.equal(desktop3.appearance()[1].textSize,135);assert.equal(desktop3.appearance()[0],'gallery');
assert.equal(desktop3.appearance()[1].dark,'#dfccff');
console.log('PASS — RC3 view, text scale, light and dark font colours and Liquid Glass round-trip');

const c1=device(),c2=device();
await c1.auto();await c2.auto();
const prior=c1.state().home.photo;
assert(prior);c1.tint();await c1.auto();
assert(c1.push().keepWalls);
assert(!JSON.stringify(c1.push()).includes('base64'));
await c2.auto();
assert.deepEqual([...c2.palette()],['light','#aa995a']);
assert.equal(c2.tones().night,true);assert.equal(c2.tones().level,65);
assert.equal(c2.state().home.photo,prior);
console.log('PASS — RC6.9 custom accent, system mode and night settings transfer without re-uploading unchanged photos');

const owner='demo-media';
const gifFile=new Blob([Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64')],{type:'image/gif'});
const fixture=new Blob([Buffer.from('000000206674797069736f6d','hex'),new Uint8Array(3145729)],{type:'video/mp4'});
const track=(file,vis)=>({file,kind:file.type==='image/gif'?'gif':'video',active:true,vis,blur:4,poster:'test'});
const sender=device({owner,tracks:{home:track(gifFile,73),lock:track(gifFile,92)},prefs:{'ml8-photos':'1'}});
await sender.auto();assert.equal(sender.traffic.send,0);
await sender.manual('push');
assert.equal(sender.traffic.send,1,sender.message());assert(sender.push().data.motion);
const target=device({owner});await target.auto();
assert.equal(target.traffic.receive,1,target.message());
assert.equal(target.motion.read().home.vis,73);assert.equal(target.motion.read().lock.vis,92);
assert.equal(target.motion.read().home.file,target.motion.read().lock.file);
assert.deepEqual(await target.motion.read().lock.file.arrayBuffer(),await gifFile.arrayBuffer());
sender.tint();await sender.auto();await target.auto();
assert.equal(sender.traffic.send,1);assert.equal(target.traffic.receive,1);
assert(!sender.push().data.motion);
console.log('PASS — RC7 one upload and one download for two GIFs, legacy consent, automatic reception, colour-only update');
const launch=target.rev();
sender.motion.read().home=track(fixture,65);sender.update();
sender.traffic.fail=true;await sender.auto();await target.auto();
assert.equal(target.rev(),launch);assert.equal(target.motion.read().home.vis,73);
sender.traffic.fail=false;await sender.auto();
target.traffic.fail=true;await target.manual('pull');assert.equal(target.rev(),launch);
target.traffic.fail=false;target.traffic.unreadable=true;await target.manual('pull');
assert.equal(target.rev(),launch);assert.equal(target.motion.read().home.vis,73);
target.traffic.unreadable=false;await target.manual('pull');
assert.equal(target.rev(),launch+1,target.message());
assert.equal(target.motion.read().home.vis,65);
assert.deepEqual(await target.motion.read().home.file.arrayBuffer(),await fixture.arrayBuffer());
assert.deepEqual(await target.motion.read().lock.file.arrayBuffer(),await gifFile.arrayBuffer());
sender.motion.read().home.active=false;sender.update();await sender.auto();await target.auto();
assert.equal(target.motion.read().home.active,false);assert.equal(target.motion.read().lock.active,true);
console.log('PASS — RC7 multi-block video, failed send and receive, incompatible decoder, retry, separate screens, deactivate one');
const part=sender.push().data.motion.lock.parts[0],route='/api/rc1/media/'+part;
const headers={'x-ml-trial':'8','oai-authenticated-user-id':owner};
assert.equal((await serve(route,{})).status,401);
assert.equal((await serve(route,{headers:{...headers,'oai-authenticated-user-id':'another'}})).status,404);
assert.equal((await serve(route,{headers:{...headers,origin:'https://another.example'}})).status,403);
const bad=await serve(route,{method:'PUT',body:'abc',headers:{...headers,'content-length':'3','content-type':'application/octet-stream'}});
assert.equal(bad.status,422);
const invalid=structuredClone(sender.push());invalid.revision=sender.rev();invalid.data.motion.lock.parts[0]='a'.repeat(64);
assert.equal((await serve('/api/rc1/style',{method:'PUT',headers:{...headers,'content-type':'application/json'},body:JSON.stringify(invalid)})).status,422);
console.log('PASS — RC7 media isolation, invalid block and incomplete manifest rejected');
const receiver=device({owner,prefs:{'ml8-photos':'0'}});
await receiver.auto();assert.equal(receiver.traffic.receive,0);
await receiver.manual('pull');assert.equal(receiver.motion.read().lock.vis,92);
sender.motion.read().lock.vis=51;sender.update();await sender.auto();await receiver.auto();
assert.equal(receiver.motion.read().lock.vis,51);assert.equal(receiver.traffic.send,0);
console.log('PASS — RC7 explicit recovery resumes automatic reception without turning on uploads');
const bigOwner='restart-wall',pcTracks={home:track(fixture,70),lock:track(fixture,80)};
let a=device({owner:bigOwner,tracks:pcTracks});
await a.auto();a.traffic.failSend=2;await a.manual('push');
assert.equal(a.traffic.send,2);assert.equal(a.prefs()['ml8-push-style'],'1');
a=device({owner:bigOwner,tracks:pcTracks,prefs:a.prefs()});
await a.auto();assert.equal(a.traffic.head,1);assert.equal(a.traffic.send,1);
assert.equal(a.prefs()['ml8-push-style'],'0');
const partial=new Map();
let b=device({owner:bigOwner,partial});
b.traffic.failAt=2;await b.auto();assert.equal(b.rev(),0);assert.equal(partial.size,1);
b=device({owner:bigOwner,partial,prefs:b.prefs()});await b.auto();
assert.equal(b.traffic.receive,1);assert.equal(b.rev(),a.rev());assert.equal(partial.size,0);
assert.deepEqual(await b.motion.read().lock.file.arrayBuffer(),await fixture.arrayBuffer());
assert.equal(b.motion.read().home.file,b.motion.read().lock.file);
console.log('PASS — RC7.2 upload and download restart reuse verified blocks, shared video, staging cleanup');
{
 const tmp=new Map(),receiver=device({owner:bigOwner,partial:tmp});
 receiver.traffic.failAt=2;await receiver.auto();
 const [key,blob]=tmp.entries().next().value;
 tmp.set(key,new Blob([new Uint8Array(blob.size)]));
 const restarted=device({owner:bigOwner,partial:tmp,prefs:receiver.prefs()});await restarted.auto();
 assert.equal(restarted.traffic.receive,2);assert.equal(restarted.rev(),a.rev());assert.equal(tmp.size,0);
 console.log('PASS — RC7.2 corrupted partial video rejected and fetched again')
}
{
 const lost=device({owner:'lost-style'});await lost.auto();lost.tint();lost.traffic.lost=true;await lost.auto();
 assert.equal(lost.prefs()['ml8-push-style'],'1');
 const recovered=device({owner:'lost-style',prefs:lost.prefs()});await recovered.auto();
 assert(!recovered.conflict());assert.equal(recovered.rev(),lost.rev()+1);assert.equal(recovered.push(),undefined);
 assert.equal(recovered.prefs()['ml8-push-style'],'0');
 console.log('PASS — RC7.2 appearance write survived a lost acknowledgement without a repeat write')
}
{
 const post=async data=>{
  let answer,job;events.message({data,ports:[{postMessage:v=>answer=v}],waitUntil:p=>job=p});await job;return answer
 };
 assert.equal(await post({type:'check-shell'}),true);
 const icon='./icon-192.png?v=v100',deleted=assets.get(icon);assets.delete(icon);
 assert.equal(await post({type:'check-shell'}),false);assets.set(icon,deleted);
 const navTest=async status=>{
  const hooks={},net=async()=>{if(!status)throw Error('offline');return new Response('network',{status})};
  runInNewContext(await(await serve('sw.js')).text(),{URL,Response,self:{location:self.location,addEventListener:(k,fn)=>hooks[k]=fn},fetch:net,caches:{open:async()=>cache}});
  let out;hooks.fetch({request:{method:'GET',mode:'navigate',url:root},respondWith:p=>out=p});return out
 };
 for(const code of [401,403])assert.equal((await navTest(code)).status,code);
 for(const code of [0,503])assert.equal(await (await navTest(code)).text(),page);
 console.log('PASS — RC7.2 installed shell reports missing assets, serves offline and preserves account challenges')
}
{
 const hooks={},images=new Map(),storage={
  match:async r=>images.get(r.url)?.clone(),put:async(r,v)=>images.set(r.url,v),
  keys:async()=>[...images.keys()],delete:async key=>images.delete(key)
 };
 let calls=0;
 runInNewContext(await(await serve('sw.js')).text(),{URL,Response,self:{location:self.location,addEventListener:(k,fn)=>hooks[k]=fn},
  fetch:async()=>new Response('cover '+ ++calls),caches:{open:async()=>storage}});
 const url='https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=9781234567897&couverture=1';
 const jacket=async()=>{
  let response;
  hooks.fetch({request:{method:'GET',destination:'image',url},respondWith(p){response=p}});
  return (await response).text()
 };
 assert.equal(await jacket(),'cover 1');assert.equal(await jacket(),'cover 1');
 let cleared;
 hooks.message({data:{type:'cover-failed',url},waitUntil(p){cleared=p}});await cleared;
 assert.equal(await jacket(),'cover 2');
 console.log('PASS — RC7.2 BnF jacket cache reuse, invalidation and recovery')
}
{
 const tmp=new Map(),receiver=device({owner:bigOwner,partial:tmp});
 receiver.traffic.tight=true;await receiver.auto();
 assert(receiver.traffic.retried);assert.equal(tmp.size,0);
 assert.equal(receiver.rev(),a.rev());assert.equal(receiver.traffic.receive,2);
 assert.deepEqual(await receiver.motion.read().home.file.arrayBuffer(),await fixture.arrayBuffer());
 console.log('PASS — RC7.2 storage pressure releases staging before retry, no extra transfer')
}
// Transport only. Video decoding is simulated by the device fixture.
{
 const MiB=1024*1024,size=50*MiB,blocks=[];
 for(let offset=0;offset<size;offset+=3*MiB){
  const block=new Uint8Array(Math.min(size-offset,3*MiB));
  block[16]=blocks.length;
  if(!offset)block.set(Buffer.from('000000206674797069736f6d','hex'));
  blocks.push(new Blob([block]))
 }
 const big=new Blob(blocks,{type:'video/mp4'}),owner='limit-check';
 const pc=device({owner,tracks:{home:track(big,78),lock:track(big,65)}});
 await pc.auto();await pc.manual('push');
 assert.equal(pc.traffic.send,17,pc.message());
 const phone=device({owner});await phone.auto();
 assert.equal(phone.traffic.receive,17,phone.message());
 const pair=phone.motion.read();assert.equal(pair.lock.file,pair.home.file);assert.equal(pair.home.file.size,size);
 for(let i=0;i<blocks.length;i++){
  const part=pair.lock.file.slice(i*3*MiB,(i+1)*3*MiB);
  assert.deepEqual(await part.arrayBuffer(),await blocks[i].arrayBuffer())
 }
 const before=pc.rev();
 pc.motion.read().home=track(new Blob([big,'!'],{type:big.type}),80);
 await pc.manual('push');assert.match(pc.message(),/50 Mo/);assert.equal(pc.rev(),before);
 await phone.auto();assert.equal(phone.rev(),before);assert.equal(pc.traffic.send,17);
 console.log('PASS — RC7.2 shared 50 MiB media in 17 blocks, limit + 1 byte refused without replacing active files')
}
