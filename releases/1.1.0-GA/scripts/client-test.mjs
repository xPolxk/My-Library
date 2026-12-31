import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const page=await (await worker.fetch(new Request('https://test.example/'),{})).text();
const extract=(s,e)=>page.slice(page.indexOf(s),page.indexOf(e,page.indexOf(s)));
const code=[extract('const group={owned:','const make=(tag'),extract('const ONLINE=true;','function changeInfo('),extract('function canonical(value)','function stop5()'),extract('function recordProgress(','function openPage('),extract('function same7(','function saveNew(')].join('\n');
runInNewContext(code+`
loadShelf(examples());
assert.equal(books.length,9);assert.equal(log.length,5);
const start=snapshot();
loadShelf(JSON.parse(JSON.stringify(start)));
assert.deepEqual(snapshot(),start);
assert(books[0].cover.startsWith('data:image/'));assert(!JSON.stringify(start).includes('data:image'));
assert.equal(canonical('0-306-40615-2'),'9780306406157');
assert.equal(canonical('9780306406158'),'');
const original={title:'À rebours',author:'Joris-Karl Huysmans',id:'book42',description:'Résumé de test',favorite:true,notes:'Mon carnet',edition:'Poche',location:'A3',rating:5,collection:'wish',history:[{date:'2026-03-15',pages:22,done:false}],page:22,pages:120,genre:'Roman',isbn:'0-306-40615-2'};
let imported=decode7([original,{...original,id:'b',title:'A rebours',collection:'owned',isbn:'9780306406157'}],true);
assert.equal(imported.skipped,1);loadShelf(imported);
assert.equal(books.length,1);assert.equal(log.length,1);
const a=books[0];assert.equal(a.location,'A3');assert.equal(a.summary,original.description);assert.equal(a.notes,original.notes);assert(a.favorite);assert.equal(a.rating,5);
assert(same7(a,{title:'A REBOURS',author:original.author}));
a.collection='owned';recordProgress(a,50,120,'reading');
assert.equal(log.at(-1).pages,28);recordProgress(a,120,120,'read');recordProgress(a,120,120,'read');
assert.equal(log.filter(x=>x.finished).length,1);assert.equal(log.reduce((v,e)=>v+e.pages,0),120);
recordProgress(a,65,120,'reading');assert.equal(log.filter(x=>x.finished).length,0);assert.equal(log.reduce((v,e)=>v+e.pages,0),65);
const backup=snapshot();loadShelf(JSON.parse(JSON.stringify(backup)));assert.deepEqual(snapshot(),backup);
assert.throws(()=>decode7({books:[{title:'',collection:'owned'}]}));
assert.throws(()=>decode7({books:[{title:'Test',collection:'invalid'}]}));
assert.throws(()=>decode7({}));
`,{assert,crypto});
console.log('PASS — 9 examples, JSON import/export, legacy fields, duplicates, ISBN-10 and ISBN-13, page rollback, finished count, invalid data');
const analysis=[

 extract('const isReading=','function card('),
 extract('const activeLoan=','const friendlyDate='),
 extract('const stop=new Set(\'je cherche','const aiConfig8='),
 extract('function historic8(','async function copies8('),
 extract('function searchText8(','function render(animate')
].join('\n');
runInNewContext(code+'\n'+analysis+`
let lastState,searchIndex8=new WeakMap();
loadShelf(examples());lastState=snapshot();
assert.equal(answer8('Quels sont mes livres de Camus ?').items.length,2);
assert.equal(answer8('Dans quelle rangée se trouve Hiroshima mon amour ?').items[0].location,'Rangée 2');
assert.equal(answer8('Que lire ce soir ? Je me sens mélancolique').items[0].title,'Hiroshima mon amour');
assert(answer8('Que me manque-t-il de Camus ?').items.some(x=>x.title==='La Chute'));
assert(!answer8('Que me manque-t-il de Camus ?').items.some(x=>x.title==='La Peste'));
const first=books[0];first.quotes.unshift({page:44,text:'Citation de test',at:'2026-03-20'});
first.loans.unshift({who:'Lecteur',out:'2026-03-21',due:'2026-03-25',back:''});
capture8('Prêt',first);
const savedBeforeReturn=snapshot();
first.loans[0].back='2026-03-26';first.quotes[0].text='Modifiée';
assert.equal(savedBeforeReturn.books[0].loans[0].back,'');
assert.equal(savedBeforeReturn.books[0].quotes[0].text,'Citation de test');
loadShelf(savedBeforeReturn);
loadShelf(snapshot());
assert.equal(books[0].quotes[0].page,44);
assert.equal(activeLoan(books[0]).who,'Lecteur');
assert.equal(answer8('Quels livres ai-je prêtés ?').items.length,1);
assert.equal(changes[0].text,'Prêt');
assert.equal(searchText8(books[0]).includes('citation de test'),true);
const longList=Array.from({length:1000},(_,i)=>({id:String(i),title:'Exemple '+i,author:'Auteur '+(i%31),collection:'owned',location:'Rangée '+(i%23),pages:422,page:i%400,summary:'Une histoire de voyage'}));
loadShelf({books:longList});
assert.equal(books.filter(x=>searchText8(x).includes('exemple 998')).length,1);
const snap=snapshot();assert(JSON.stringify(snap).length<1750000);
loadShelf(snap);assert.equal(books.length,1000);assert.equal(books[998].page,198);
`,{assert,crypto});
console.log('PASS — reading suggestions, missing works, row location, loans, quotes, history, import/search/export of 1,000 books');
// Feed the real sync code through disposable browser stores and the local Worker.
import {database} from './sqlite.mjs';
const store=()=>{
 const obj=new Map();
 return {getItem:k=>obj.get(k)??null,setItem:(k,v)=>obj.set(k,v),removeItem:k=>obj.delete(k)};
};
const DB=database();
await DB.prepare('INSERT INTO trial_shelf(owner,revision,data,updated_at) VALUES(?,?,?,?)').bind('rc1:offline-test',1,JSON.stringify({format:'my-library-8',books:[{title:'Fiche de test',author:'Auteur',collection:'owned',id:'1',page:0,pages:0}],log:[],goal:12}),new Date().toISOString()).execute();
let lostReply=false,gate;
const fetch=async (url,options)=>{
 if(gate)await gate;
 const headers=new Headers(options.headers);
 headers.set('oai-authenticated-user-id','offline-test');
 const response=await worker.fetch(new Request('https://test.example'+url,{...options,headers}),{DB});
 if(lostReply&&response.ok&&options.method==='PUT'){lostReply=false;throw Error('Network interrupted')}
 return response;
};
const syncCode=[
 code,extract('async function request7(','async function init7('),
 extract('function clearPending()','function confirm7('),
 extract('const cache8=new Promise','async function copies8('),
 read('src/startup.js','utf8')
].join('\n');
function open(localStorage,onLine){
 const navigator={onLine};
 return runInNewContext(syncCode+`
 let searchIndex8=new WeakMap(),assistantBusy=false;
 const info7=()=>{},syncAppearance8=()=>{},notice=()=>{},render=()=>{};
 const document={querySelector:()=>null};
 const edit=t=>{books[0].title=t;save7();return persistChain};
 ({boot8:async()=>{await boot8();await openingWork;await persistChain},start:boot8,verified:()=>openingWork,edit,
  add:(id,title)=>{books.unshift(cleanBook({id,title,collection:'owned',author:'Auteur'}));save7();return persistChain},
  progress:(id,n)=>{recordProgress(books.find(b=>b.id===id),n,300,'reading');save7();return persistChain},
  restore:input=>{loadShelf(decode7(JSON.parse(input)));fullReplace=true;save7('Restauration');return persistChain},
  data:()=>snapshot(),offline:()=>{navigator.onLine=false},pull:()=>pull7(true),flush:()=>persistChain,
  online:()=>{navigator.onLine=true},read:()=>({title:books[0].title,dirty,conflict,revision})})
 `,{crypto,TextEncoder,navigator,localStorage,sessionStorage:store(),fetch,AbortController,clearTimeout:()=>{},setTimeout:()=>0});
}
const aStore=store(),bStore=store();
await assert.rejects(open(aStore,false).boot8());
let aDevice=open(aStore,true);
await aDevice.boot8();
await aDevice.edit('Avant la coupure');await aDevice.pull();await aDevice.flush();
assert.equal(aDevice.read().revision,2);
aDevice=open(aStore,false);await aDevice.boot8();
assert.equal(aDevice.read().title,'Avant la coupure');
await aDevice.edit('Hors connexion');await aDevice.pull();
aDevice=open(aStore,false);await aDevice.boot8();
assert.equal(aDevice.read().title,'Hors connexion');assert(aDevice.read().dirty);
aDevice.online();await aDevice.pull();await aDevice.flush();
assert.equal(aDevice.read().revision,3);assert(!aDevice.read().dirty);
let bDevice=open(bStore,true);await bDevice.boot8();
assert.equal(bDevice.read().title,'Hors connexion');
aDevice=open(aStore,false);await aDevice.boot8();
await aDevice.edit('Brouillon mobile');
await bDevice.edit('Modification PC');await bDevice.pull();await bDevice.flush();
aDevice.online();await aDevice.pull();
assert(aDevice.read().conflict);assert(aDevice.read().dirty);assert.equal(aDevice.read().title,'Brouillon mobile');
const reopened=open(aStore,true);await reopened.boot8();
assert(reopened.read().conflict);assert.equal(reopened.read().title,'Brouillon mobile');
const other=open(store(),true);await other.boot8();
assert.equal(other.read().title,'Modification PC');assert.equal(other.read().revision,4);
console.log('PASS — offline restart, reconnect, two-device transfer, concurrent offline conflict and recovery');
// The same server history is used when reconnecting mid-session or starting
// with an unsent local copy. Edits to one title still require a human choice.
const phoneStore=store(),pcStore=store();
let pc=open(pcStore,true),phone=open(phoneStore,true);
await pc.boot8();await pc.add('2','Second livre');await pc.pull();await pc.flush();
await phone.boot8();phone.offline();
await phone.progress('2',27);await pc.progress('1',41);await pc.pull();await pc.flush();
phone.online();await phone.pull();await phone.flush();
assert.equal(phone.read().conflict,false);assert.equal(phone.read().dirty,false);
await pc.pull();await pc.flush();
for(const d of [pc,phone]){
 const check=d.data();
 assert.equal(check.books.find(b=>b.id==='1').page,41);
 assert.equal(check.books.find(b=>b.id==='2').page,27);
 assert.equal(check.log.length,2);
 assert.equal(check.log.reduce((n,e)=>n+e.pages,0),68)
}
phone.offline();await phone.add('3','Ajout mobile');
await pc.add('4','Ajout ordinateur');await pc.pull();await pc.flush();
phone=open(phoneStore,true);await phone.boot8();assert(!phone.read().conflict);
await phone.pull();await phone.flush();await pc.pull();await pc.flush();
for(const d of [pc,phone])assert.equal(d.data().books.length,4);
await phone.add('5','Titre simultané');await pc.add('6','Titre simultané');
await pc.pull();await pc.flush();await phone.pull();assert(phone.read().conflict);
assert.equal(phone.data().books.length,5);
console.log('PASS — RC6.9 two devices, independent progress and logs, offline additions across restart, ambiguous duplicates held for review');

const retryStore=store(),retry=open(retryStore,true);await retry.boot8();
const initialRev=retry.read().revision;
await retry.progress('4',45);lostReply=true;await retry.pull();await retry.flush();
assert.equal(retry.read().dirty,true);
const restored=open(retryStore,true);await restored.boot8();await restored.pull();
assert.equal(restored.read().conflict,false);assert.equal(restored.read().dirty,false);
assert.equal(restored.read().revision,initialRev+1);
assert.equal(restored.data().log.filter(e=>e.id==='4').length,1);
console.log('PASS — RC6.9 interrupted acknowledgement, offline draft recovered without duplicate sessions or extra writes');
const fastStore=store(),before=open(fastStore,true);
await before.boot8();
let resume;
gate=new Promise(resolve=>{resume=resolve});
const fast=open(fastStore,true);
let done=false;
await Promise.race([fast.start(),new Promise((_,fail)=>setTimeout(()=>fail(Error('Slow boot')),500).unref())]);
fast.verified().then(()=>{done=true});
assert(fast.read().revision>0);assert(!done);
await fast.edit('Édition pendant la vérification');
gate=null;resume();await fast.verified();await fast.pull();await fast.flush();
assert.equal(fast.read().title,'Édition pendant la vérification');
assert(!fast.read().dirty);
console.log('PASS — RC7 cached opening before network and edit during background verification');
const stale=store(),rev=fast.read().revision;
stale.setItem('ml8-private-rc1',JSON.stringify({revision:rev+10,data:fast.data(),dirty:false}));
const ahead=open(stale,true);await ahead.boot8();
assert(ahead.read().conflict);assert.equal(ahead.read().revision,rev+10);
assert.equal(ahead.read().title,fast.read().title);
console.log('PASS — RC7 server rollback does not overwrite the newer local cache');
{
 const disk=store(),pc=open(disk,true);await pc.boot8();
 const backup=JSON.stringify(pc.data());
 await pc.edit('Test temporaire');await pc.pull();await pc.flush();
 pc.offline();await pc.restore(backup);assert.equal(pc.read().dirty,true);
 const reboot=open(disk,false);await reboot.boot8();assert.equal(reboot.read().dirty,true);
 reboot.online();await reboot.pull();await reboot.flush();assert(!reboot.read().dirty);
 const phone=open(store(),true);await phone.boot8();
 for(const key of ['books','log','listens'])assert.deepEqual(JSON.parse(JSON.stringify(phone.data()[key])),JSON.parse(backup)[key]);
 console.log('PASS — RC7.2 JSON restore offline, restart and delivery to a second device')
}

// Exercise the built PWA, including the original export format. A match on
// just the primary credit must never migrate an edition's private fields.
runInNewContext(code+`
const edition={id:'print',title:'Les Fleurs du Mal',author:'Charles Baudelaire, Claude Pichois',collection:'owned',
 notes:'Exemplaire annoté',cover:'https://example.org/print.jpg',quotes:[{text:'Extrait',at:'2026-03-01'}]};
const secondary={id:'pick',title:'Les fleurs du mal',author:'Charles Baudelaire',collection:'suggestion',notes:'Note indépendante'};
const other={id:'other',title:'Les Fleurs du mal',author:'Autre Auteur',collection:'wish'};
const volume={id:'v1',title:'Une série',author:'Premier Auteur, Second Nom',collection:'owned',series:'Une série',volume:1};
const v2={...volume,author:'Premier Auteur',collection:'wish',volume:2,id:'v2'};
const rows=[secondary,other,edition,volume,v2];
const original=JSON.stringify(rows);
const visible=rows=>visibleShelfRC(rows).map(b=>b.id).join(',');
assert.equal(visible(rows),'other,print,v1,v2');
assert.equal(visible([edition,{...secondary,collection:'wish',author:'Baudelaire, Charles'}]),'print');
assert.equal(visible([edition,{...secondary,collection:'owned'}]),'print,pick');
assert.equal(visible([edition,{...secondary,author:'Claude Pichois'}]),'print,pick');
assert.equal(visible([edition,{...secondary,author:'Charles Baudelaire, Autre Auteur'}]),'print,pick');
assert.equal(visible([volume,{...v2,volume:1,series:'Une autre série'}]),'v1,v2');
assert.equal(visible([volume,{...v2,volume:1}]),'v1');
assert.equal(visible([{...edition,author:'Anonyme, Autre Auteur'},{...secondary,author:'Anonyme'}]),'print,pick');
assert.equal(JSON.stringify(rows),original);
assert(same7(secondary,edition));assert(!same7(secondary,edition,true));
const data={format:'my-library-8',books:rows,log:[{id:'print',date:'2026-03-01',pages:8}]};
const imported=decode7(data,true);
assert.equal(imported.skipped,0);
loadShelf(data);
assert.equal(additionMatch7({...secondary,collection:'wish'}).id,'print');
const first=snapshot();
assert.equal(visible(books),'other,print,v1,v2');
assert.equal(first.books.length,5);assert.equal(first.books[0].notes,secondary.notes);
assert.equal(first.books[2].notes,edition.notes);assert.equal(first.books[2].cover,edition.cover);
assert.equal(first.books[2].quotes[0].text,'Extrait');assert.equal(first.log[0].id,'print');
loadShelf(JSON.parse(JSON.stringify(first)));
assert.deepEqual(snapshot(),first);
assert.equal(visible(books.filter(b=>b.id!=='print')),'pick,other,v1,v2');
loadShelf({books:[secondary]});assert(!additionMatch7(edition));
`,{assert,crypto});
console.log('PASS — 1.0.1 primary credit, alternate editions, homonyms, volumes and lossless restore');

const draw=[code,extract('const tabs=[','const group={owned:'),extract('const isReading=','function card('),
 extract('let searchIndex8=','function grid(list,container)')].join('\n');
runInNewContext(draw+`
const root={append(){},replaceChildren(){}},search={value:''},counter={};
const $=id=>id==='search'?search:id==='count'?counter:root;
const visibleJackets=null,autoCoverQueue=[],searchClock8=0,rankingUnavailable=false,coverMode='off';
const make=()=>({}),views8=()=>({}),loanReminder=()=>{},discoveryPanel=(_,personal)=>personal;
let shown=[];
function grid(list){shown.push(...list.map(b=>b.id))}
function visibleFeed(){return feedCache}
function inspect(tab,query=''){
 current=tab;search.value=query;shown=[];drawCatalogue();return shown.join(',')
}
const book={id:'copy',title:'Un roman',author:'Autrice A, Préface B',collection:'owned'};
for(const collection of ['wish','suggestion']){
 const pick={...book,id:'pick',author:'Autrice A',collection};
 loadShelf({books:[pick,book]});feedCache=[];
 const initial=JSON.stringify(snapshot());
 assert.equal(inspect(collection),'');assert.equal(counter.textContent,'0 livre');
 assert.equal(inspect(collection,'Un roman'),'copy');assert.equal(counter.textContent,'1 résultat');
 assert.equal(JSON.stringify(snapshot()),initial);
}
`,{assert,crypto,clearTimeout});
console.log('PASS — 1.0.1 saved suggestions, wishlist counters and global search render without duplicates');
{
 const phone=open(store(),true),desktop=open(store(),true);
 await Promise.all([phone.boot8(),desktop.boot8()]);
 const count=phone.data().books.filter(b=>b.collection==='owned').length;
 const query=async(name,args={})=>{
  const response=await fetch('/mcp',{method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({jsonrpc:'2.0',id:10,method:'tools/call',params:{name,arguments:args}})});
  const answer=await response.json();return JSON.parse(answer.result.content[0].text)
 };
 phone.offline();await phone.add('from-phone-ga','Un livre ajouté hors connexion');
 assert.equal((await query('statistiques_lecture')).bibliotheque,count);
 phone.online();await phone.pull();await phone.flush();await desktop.pull();await desktop.flush();
 assert(desktop.data().books.some(b=>b.id==='from-phone-ga'));
 const recent=await query('derniers_ajouts',{limite:1});
 assert.equal(recent.livres[0].titre,'Un livre ajouté hors connexion');
 assert.equal((await query('statistiques_lecture')).bibliotheque,count+1);
 await desktop.add('from-desktop-ga','Une acquisition sur ordinateur');await desktop.pull();await desktop.flush();
 await phone.pull();await phone.flush();
 assert(phone.data().books.some(b=>b.id==='from-desktop-ga'));assert.equal(phone.read().revision,desktop.read().revision);
 assert.equal((await query('statistiques_lecture')).bibliotheque,count+2);
 console.log('PASS — GA phone offline to PC, PC to phone, live assistant counts and acquisitions');
}
