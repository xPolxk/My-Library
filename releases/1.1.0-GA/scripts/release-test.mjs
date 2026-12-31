import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {database} from './sqlite.mjs';
import {readFileSync as read} from 'node:fs';

const DB=database();
const base='https://test.example';
function call(user,route,body){
 const headers={'content-type':'application/json','x-ml-trial':'8',origin:base};
 if(user)headers['oai-authenticated-user-id']=user;
 return worker.fetch(new Request(base+route,{headers,method:body?'PUT':'GET',body:body?JSON.stringify(body):undefined}),{DB})
}
const shelf='/api/rc1/shelf',versions='/api/rc1/versions',release=versions+'?release=1';
const seed={format:'my-library-8',books:['owned','wish','suggestion'].map((collection,i)=>({
 title:'Exemple '+i,author:'Auteur',id:String(i),page:1,pages:20,collection,
 quotes:[{text:'Citation '+i}],loans:[{who:'Exemple'}],notes:'Référence avec accents'
})),log:[{id:'0',date:'2026-01-03',pages:1}],listens:[{id:'x',date:'2026-01-03',author:'Auteur',title:'Livre lu',duration:20,position:20,finished:true}],
 dismissedRC:['test'],changes:[{text:'Création'}],goal:8,unknownField:{preserve:true}};
const raw=JSON.stringify(seed);
await DB.prepare('INSERT INTO trial_shelf(owner,revision,data,updated_at) VALUES(?,?,?,?)').bind('rc1:one',17,raw,'2026-01-03T08:30:00Z').first();
const v=await Promise.all([call('one',versions),call('one',versions)]);
for(const res of v){
 const x=await res.json();
 assert.equal(x.release.revision,17);assert.equal(x.release.owned,1);assert.equal(x.release.count,3);
 assert(!JSON.stringify(x).includes('Référence avec accents'));
}
const download=await call('one',release+'&download=1');
assert.match(download.headers.get('Content-Disposition'),/^attachment;/);
assert.match(download.headers.get('Cache-Control'),/no-store/);
assert.equal(await download.text(),raw);assert.deepEqual((await (await call('one',release)).json()).data,seed);
console.log('PASS — 1.0 parallel initial requests, unaltered JSON download including lists, journal, notes, audio and extensions');
assert.equal((await call(null,release)).status,401);
assert.equal((await call('other',release+'&download=1')).status,403);
assert.equal((await call('one',release,{revision:17,data:seed})).status,405);
assert.equal((await call('one',shelf).then(r=>r.json())).revision,17);
console.log('PASS — 1.0 archive is private, cannot be edited or used to change the live revision');
for(let i=17;i<42;i++){
 const response=await call('one',shelf,{revision:i,data:{...seed,goal:i}});
 assert.equal(response.status,200)
}
const list=await call('one',versions).then(r=>r.json());
assert.equal(list.items.length,20);assert(!list.items.find(v=>v.revision===17));
assert.equal(list.release.revision,17);assert.equal((await call('one',shelf).then(r=>r.json())).data.goal,41);
assert.equal(await (await call('one',release+'&download=1')).text(),raw);
console.log('PASS — 1.0 fixed archive survives 25 changes independently of rolling snapshots');
const restored=await call('one',release).then(r=>r.json());
const result=await call('one',shelf,{revision:42,data:restored.data});
assert.equal(result.status,200);assert.deepEqual((await (await call('one',shelf)).json()).data,seed);
assert.equal((await (await call('one',versions+'?rev=42')).json()).data.goal,41);
console.log('PASS — 1.0 restore keeps the pre-restore revision for rollback');
const html=await (await call(null,'/')).text();
assert(html.includes('My Library — 1.1.0 GA'));assert(!html.includes('RC7.2'));
assert(html.includes('Sauvegarde 1.0'));assert(!html.includes('Référence avec accents'));
assert.equal(JSON.parse(read('package.json','utf8')).version,'1.1.0');
const manifest=await call(null,'/manifest.webmanifest').then(r=>r.json());assert.equal(manifest.id,'./');
assert(html.includes('my-library-beta8'));assert(html.includes('my-library-7-appearance'));
console.log('PASS — 1.1.0 stable application identity, legacy local database names and data-free shell')
