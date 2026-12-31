// Reproducible CPU measurements. No network, rendering time or account data.
import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {database} from './sqlite.mjs';
import {rankSource} from './rank-build.mjs';
const src=f=>file('src/'+f,'utf8');
const refs=JSON.parse(src('discover.json'));
const api=runInNewContext(rankSource(src)+'\n({visibleShelfRC,norm,makeRecommendations})',{referencesRC:refs});
const DB=database();
const root='https://bench.example';
const request=(path,body)=>worker.fetch(new Request(root+path,{method:body?'POST':'GET',body,
 headers:{'oai-authenticated-user-id':'bench','content-type':'application/json','x-ml-trial':'8'}}),{DB});
const page=await (await request('/')).text();
console.log('HTML bytes / gzip',Buffer.byteLength(page),gzipSync(page).length);
async function measure(name,work,count=40){
 for(let i=0;i<3;i++)await work();
 const samples=[];
 for(let i=0;i<count;i++){const start=performance.now();await work();samples.push(performance.now()-start)}
 samples.sort((a,b)=>a-b);
 const ms=p=>samples[Math.ceil(count*p)-1].toFixed(2);
 console.log(name,'p50',ms(.5),'ms | p95',ms(.95),'ms')
}
const records=Array.from({length:450},(_,i)=>({id:String(i),title:'Exemple '+i,author:'Autrice '+(i%90),
 collection:i<122?'owned':i<203?'wish':'suggestion',genre:'Roman',page:0,pages:198,summary:'Une aventure au bord de la mer. '.repeat(12)}));
const state={books:records,changes:[],log:[],goal:12,format:'my-library-8'};
await DB.prepare('INSERT INTO trial_shelf VALUES(?,?,?,?)').bind('rc1:bench',4,JSON.stringify(state),new Date().toISOString()).first();
const stats=JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'statistiques_lecture',arguments:{}}});
const feed=api.makeRecommendations(records,[]);
assert.equal(feed.length,3000);
const cache=new WeakMap();
await measure('Recherche indexée, 450 fiches et 3 000 suggestions',()=>{
 const list=[...api.visibleShelfRC(records),...feed].filter(b=>{
  if(!cache.has(b))cache.set(b,api.norm([b.title,b.author,b.summary].join(' ')));
  return cache.get(b).includes('exemple 117')
 });
 assert.equal(list.length,1)
});
await measure('Statistiques, Worker et SQLite en mémoire',async()=>{
 const result=await (await request('/mcp',stats)).json();
 assert.equal(JSON.parse(result.result.content[0].text).bibliotheque,122);
});
await measure('Synchronisation sans changement, Worker et SQLite en mémoire',async()=>{
 const r=await (await request('/api/rc1/shelf?rev=4')).json();
 assert.equal(r.data,null);assert.equal(r.revision,4)
});
await measure('Recalcul des recommandations hors de l’interface',()=>assert.equal(api.makeRecommendations(records,[]).length,3000),12);
