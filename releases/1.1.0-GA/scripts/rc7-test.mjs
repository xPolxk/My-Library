import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const source=name=>file('src/'+name,'utf8');
const serve=async(path='/')=>worker.fetch(new Request(new URL(path,'https://test.example/')),{});
const page=await(await serve()).text();
const sw=await(await serve('/sw.js')).text();
for(const name of ['discover','editions']){
 const path=page.match(new RegExp(name+'-[0-9a-f]{12}\\.json'))[0];
 assert(sw.includes(path));assert(!page.includes(source(name+'.json')));
 const r=await serve(path);assert.equal(r.status,200);assert.deepEqual(await r.json(),JSON.parse(source(name+'.json')))
}
assert(Buffer.byteLength(page)<700000);
console.log('PASS — RC7 separate catalogues, offline cache and connected page size',Buffer.byteLength(page));
function tab(type,stored=null,expired=false){
 const listeners={},doc={},buttons={search:{value:'Jack'},content:{querySelector:()=>null},back:{addEventListener:(k,fn)=>listeners.back=fn}};
 const view={},classList={add(){},remove(){}};
 let pulls=0,opened=null,scroll=0,dialog=false;
 const nodes={window:{scrollY:132,scrollTo:(x,y)=>{scroll=y},addEventListener:(name,fn)=>listeners[name]??=fn,removeEventListener(){}},
  document:{querySelector:()=>dialog,documentElement:{classList,scrollHeight:1200},body:{append(){}},addEventListener:(key,fn)=>doc[key]=fn},
  $:key=>buttons[key],sessionStorage:{getItem:()=>stored,setItem:(k,v)=>{stored=v},removeItem:()=>stored=null},
  localStorage:{getItem:()=>expired?'1':null},performance:{getEntriesByType:()=>[{type}]},
  requestAnimationFrame:fn=>fn(),make:()=>({setAttribute(){}}),scrollY:0,innerHeight:500,
  setTimeout:()=>0,clearTimeout(){},async pull7(){pulls++},async prepareRanking(){},
  readLock:()=>false,
  view,ONLINE:true,loginPane:{hidden:true,style:{}},ready7:true,accessRefused:false,
  conflict:false,readingRemote:false,syncing:false,dirty:false,waiting:null,current:'stats',last:'owned',
  sort7:'rating',filter7:'favorite',sourceRC:'all',genreRC:'',folderState:new Map([['a',true]]),
  section8:'loans',soulState:{tab:'evolution',scope:'owned'},soulScopes:[['owned','Bibliothèque']]
 };
 const runRestore=runInNewContext(source('resume.js')+'\n;(v)=>{restoreView(v);viewOpened(v)}',{...nodes,showLibrary:async v=>{opened=v}});
 if(opened)runRestore(opened);
 return {opened,stored:()=>stored,pulls:()=>pulls,listeners,scroll:()=>scroll,dialog:v=>dialog=v,buttons}
}
const first=tab('navigate');first.listeners.pagehide();
const remembered=first.stored(),resumed=tab('reload',remembered);
assert.equal(resumed.opened.section,'loans');assert.equal(resumed.opened.page,'stats');assert.equal(resumed.scroll(),132);
assert.equal(resumed.buttons.search.value,'Jack');assert.equal(tab('navigate',remembered).opened,null);
assert.equal(tab('reload',remembered,true).opened,null);
first.listeners.back();assert.equal(tab('reload',first.stored()).opened,null);
console.log('PASS — RC7 reload restores view and scroll, navigation, lock and revoked session do not reopen');
const gesture=async(x,y)=>{
 const e=(x,y)=>({touches:[{clientX:x,clientY:y}],target:{closest:()=>false}});
 const l=resumed.listeners;l.touchstart(e(0,0));l.touchmove(e(x,y));await l.touchend()
};
await gesture(2,30);await gesture(160,105);await gesture(0,-90);
resumed.dialog(true);await gesture(0,100);resumed.dialog(false);assert.equal(resumed.pulls(),0);
await gesture(0,100);assert.equal(resumed.pulls(),1);
console.log('PASS — RC7 pull-to-refresh gesture threshold, direction, dialogs and cancellation');
const between=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b,page.indexOf(a)));
const core=[between('const group={owned:','const make=(tag'),between('const ONLINE=true;','function changeInfo('),between('function canonical(value)','function stop5()')].join('\n');
runInNewContext(core+`
 loadShelf(examples()); const base=snapshot(),here=snapshot(),remote=snapshot();
 here.books[0].notes='téléphone';remote.books[0].notes='PC';
 here.books[1].notes='seulement ici';remote.books[2].notes='ailleurs';
 assert.equal(combineShelves(base,here,remote),null);
 const rows=[];
 const merged=combineShelves(base,here,remote,x=>{rows.push(x);return 'remote'});
 assert.equal(rows.length,1);assert.equal(merged.books[0].notes,'PC');
 assert.equal(merged.books[1].notes,'seulement ici');assert.equal(merged.books[2].notes,'ailleurs');
 here.books.pop();const dropped=combineShelves(base,here,remote,()=> 'local');
 assert.equal(dropped.books.length,base.books.length-1);
 assert.equal(combineShelves(base,here,remote,()=> 'remote').books.length,base.books.length);
`,{assert,crypto});
console.log('PASS — RC7 per-book resolution preserves unopposed edits and requires choices for deletions');
const saved={};
const rec=source('recovery.js').split("$('undo7').onclick")[0];
runInNewContext('let lastState={id:1};let conflict=false,fullReplace=false;'+rec+`
 const before={id:0};offerUndo(before);assert(undoAvailable());
 conflict=true;assert(!undoAvailable());conflict=false;
 lastState={id:2};assert(!undoAvailable());offerUndo(before);undoEdit(recentUndo());
 assert.equal(restored.id,0);assert(!undoAvailable());
`,{assert,$:()=>({}),loadShelf:v=>Object.assign(saved,v),save7(){},notice(){},render(){},restored:saved});
console.log('PASS — RC7 one-step undo invalidated on concurrent edits');
{
 const jobs=new Map(),events={};let now=0,key=0,reads=0;
 const surface={hidden:false,addEventListener:(k,fn)=>events[k]=fn};
 const drive=async ms=>{
  const limit=now+ms;
  while(true){
   const next=[...jobs].sort((a,b)=>a[1].when-b[1].when)[0];
   if(!next||next[1].when>limit)break;
   now=next[1].when;jobs.delete(next[0]);await next[1].fn()
  }
  now=limit
 };
 const idle=runInNewContext(source('sync-loop.js')+';syncLoop()',{
  window:surface,document:surface,ready7:true,loginPane:{hidden:true},navigator:{onLine:true},dirty:false,stylePending:false,
  Date:{now:()=>now},setTimeout:(fn,delay)=>{jobs.set(++key,{fn,when:now+delay});return key},clearTimeout:id=>jobs.delete(id),
  pull7:async()=>reads++
 });
 idle.start();await drive(60000);assert.equal(reads,10);await drive(60000);assert.equal(reads,12);
 surface.hidden=true;events.visibilitychange();await drive(60000);assert.equal(reads,12);assert.equal(jobs.size,0);
 surface.hidden=false;events.visibilitychange();events.focus();events.pageshow({persisted:true});await drive(200);assert.equal(reads,13);
 idle.stop();assert.equal(jobs.size,0);
 console.log('PASS — RC7.2 sync cycles per minute: active 10, idle 2, hidden 0, one on foreground')
}
