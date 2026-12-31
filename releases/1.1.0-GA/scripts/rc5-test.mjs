import worker from '../dist/server/index.js';
import {database} from './sqlite.mjs';
import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const DB=database();
const root='https://test.example';
const get=async path=>await (await worker.fetch(new Request(root+path),{DB})).text();
const page=await get('/');
const between=(a,b)=>{const i=page.indexOf(a),j=page.indexOf(b,i);assert(i>=0&&j>i,a);return page.slice(i,j)};
assert(Buffer.byteLength(page)<1000000);
assert(!page.includes('/*! @zxing/library'));assert((await get('/barcode-rc5.js')).includes('/*! @zxing/library'));
const codes=await get(page.match(/editions-[a-f0-9]+\.json/)[0].replace(/^/,'/'));
assert.deepEqual(JSON.parse(codes),JSON.parse(file('src/editions.json','utf8')));
const code=[
 between('const group={owned:','const make=(tag'),
 between('const ONLINE=true;','function changeInfo('),
 between('function canonical(value)','function stop5()'),
 between('const treeCollator','function treeName'),
 between('function minutesLabel','function listenForm'),
 between('function seriesGroups','function seriesPanel'),
 between('const editionIndex=','function plate('),'Object.assign(editionIndex,'+codes+');',
 between('function automaticSources','function runCoverQueue')
].join('\n');
const demo={format:'my-library-8',books:[1,3].map(n=>({id:String(n),title:'Cycle',author:'Auteur',series:'Exemple',volume:n,page:0,pages:0,collection:'owned',status:'unknown',uncertain:'À revoir'})),listens:[{id:'one',title:'Un test',author:'Une autrice',narrator:'Voix',duration:205,position:205,finished:true,note:'',date:'2025-03-22'},{id:'two',title:'Un roman',author:'Nom',note:'',narrator:'',finished:false,duration:172,position:81,date:'2026-02-02'}],goal:12,log:[],changes:[]};
const doc=runInNewContext(code+`
loadShelf(JSON.parse(JSON.stringify(demo)));
assert.equal(books.length,2);
assert.equal(books[0].uncertain,'À revoir');
assert.equal(listens.length,2);
const groups=seriesGroups(books);
assert.equal(groups.length,1);assert.equal(groups[0].next,2);
assert.equal(minutesLabel(listens[0].duration),'3 h 25');
assert.equal(listens[1].position,81);
assert.equal(log.length,0);
assert.equal(automaticSources({isbn:'0-306-40615-2'}).length,2);
assert.equal(automaticSources({author:'Victor Hugo',title:'Les Misérables',volume:5}).length,0);
assert(jacketCodes({author:'Victor Hugo',title:'Les Misérables'}).length);
assert(Object.values(editionIndex).flat().every(v=>canonical(v)===v));
assert.throws(()=>decodeListens([{date:'bad date'}]));
assert.equal(decode7({books:[]}).listens.length,0);
const snap=snapshot();
loadShelf(JSON.parse(JSON.stringify(snap)));
assert.deepEqual(snap,snapshot());
snapshot()`,{demo,assert});
const req=(method='GET',data=null)=>worker.fetch(new Request(root+'/api/shelf',{method,headers:{'oai-authenticated-user-id':'audio-test','content-type':'application/json','x-ml-trial':'8','origin':root},body:data&&JSON.stringify(data)}),{DB});
const value=JSON.parse(JSON.stringify(doc));
assert.equal((await req('PUT',{revision:0,data:value})).status,200);
const saved=await (await req()).json();
assert.deepEqual(saved.data,value);
value.listens[1].position=9999;
assert.equal((await req('PUT',{revision:1,data:value})).status,422);
const legacy=JSON.parse(JSON.stringify(saved.data));
delete legacy.listens;
for(const b of legacy.books){delete b.series;delete b.volume}
assert.equal((await req('PUT',{revision:1,data:legacy})).status,200);
const cross=(await (await req()).json()).data;
assert.equal(cross.books[1].volume,3);assert.equal(cross.listens[1].position,81);
console.log('PASS — audio is independent of ownership, saves, restores and validates. Series keep distinct volumes. Cover codes and offline scanner are present.');
const refs=JSON.parse(file('src/discover.json','utf8'));
let rows;const self={postMessage:r=>rows=r};
runInNewContext(await get('/rank-rc5.js'),{self});
self.onmessage({data:{own:demo.books,hidden:[],refs}});
assert.equal(rows.length,3000);assert(rows.every(r=>r.searchRC.includes(' ')));
const own=[{...rows[0],collection:'owned'}],old=rows[1].id;
self.onmessage({data:{own,refs,hidden:[old]}});
assert(!rows.some(r=>r.title===own[0].title&&r.author===own[0].author||r.id===old));
assert.equal(rows.length,3000);
console.log('PASS — actual worker ranks and pre-indexes 3,000 recommendations, respects new ownership and dismissals.');
