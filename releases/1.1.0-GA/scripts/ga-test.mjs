import assert from 'node:assert/strict';
import {database} from './sqlite.mjs';
import worker from '../dist/server/index.js';

const DB=database();
const base='https://test.example',shelf='/api/rc1/shelf',versions='/api/rc1/versions';
const ga=versions+'?release=ga',attachment=ga+'&download=1';
const headers={'content-type':'application/json','x-ml-trial':'8',origin:base};
const now='2026-01-05T00:00:00.000Z';
const privateText='CHAMP_CONFIDENTIEL';
const book=(id,collection='owned')=>({id,title:'Roman '+id,author:'Autrice '+id,collection,notes:privateText,page:0,pages:240,cover:'https://test.example/jacket.jpg'});
const recent=[book('1'),book('2'),book('3')];
recent[0].favorite=true;recent[0].status='reading';recent[1].loans=[{who:privateText,out:'2025-01-01'}];
recent[1].status='read';recent[2].genre='Essai';
const prior={format:'my-library-8',books:[book('0')],log:[],goal:9};
const record=(id,what,day)=>({id,text:what+' · '+privateText,at:'2026-01-0'+day+'T17:00:00Z'});
const state={...prior,books:[book('0'),book('4','wish'),...recent,book('5','suggestion')],changes:[
 record('1','Ajout dans Bibliothèque',1),record('2','Déplacement dans Bibliothèque',2),record('3','Ajout dans Bibliothèque',3),
 record('3','Ajout dans Bibliothèque',1),record('4','Ajout dans Bibliothèque',4),record('9','Ajout dans Bibliothèque',4),
 record('2','Ajout aux favoris',5),record('0','Fiche modifiée',6),record('0','Ajout dans Wishlist',7)],
 log:[{id:'0',date:'2026-01-02T10:00:00Z',pages:41}],listens:[{id:'a',title:'Un test',author:'A',date:'2026-01-01',duration:30,position:30,finished:true,note:privateText}],
 extension:{key:'préserver aussi les champs inconnus'}};
const raw=JSON.stringify(state,null,2);
await DB.prepare('INSERT INTO library_release_v1 VALUES(?,?,?,?,?,?)').bind('rc1:owner',9,now,1,1,JSON.stringify(prior)).first();
await DB.prepare('INSERT INTO trial_shelf VALUES(?,?,?,?)').bind('rc1:owner',12,raw,now).first();
const call=(path,user='owner',body=null,method=body?'PUT':'GET',extra={})=>worker.fetch(new Request(base+path,{
 method,headers:{...headers,...(user?{'oai-authenticated-user-id':user}:{}),...extra},body:body?JSON.stringify(body):undefined
}),{DB});
const rpc=async(name,args={},user='owner')=>{
 const r=await call('/mcp',user,{jsonrpc:'2.0',id:4,method:'tools/call',params:{name,arguments:args}},'POST');
 const text=await r.text();assert(!text.includes(privateText));return JSON.parse(text)
};
const ask=async(...args)=>JSON.parse((await rpc(...args)).result.content[0].text);
const [a,b]=await Promise.all([call(attachment),call(attachment)]);
for(const r of [a,b]){
 assert.equal(r.status,200);assert.equal(await r.text(),raw);
 assert.match(r.headers.get('content-disposition'),/1\.1\.0-GA-sauvegarde\.json/);
 assert.match(r.headers.get('cache-control'),/no-store/);
}
const list=await (await call(versions)).json();
assert.equal(list.release.owned,1);assert.equal(list.ga.owned,4);assert.equal(list.ga.count,6);assert.equal(list.ga.revision,12);
assert.deepEqual((await (await call(versions+'?release=1')).json()).data,prior);
assert.deepEqual((await (await call(ga)).json()).data,state);
assert.equal((await call(ga,'owner',{data:prior})).status,405);
assert.equal((await call(ga,null)).status,401);assert.equal((await call(ga,'other')).status,403);
assert.equal((await call(versions+'?release=other')).status,404);
console.log('PASS — GA distinct immutable checkpoints, complete download, no account crossover');
const latest=await ask('derniers_ajouts',{limite:3});
assert.deepEqual(latest.livres.map(x=>x.titre),['Roman 3','Roman 2','Roman 1']);
assert.equal(latest.livres[1].origine,'Transfert vers la bibliothèque');
assert.equal((await ask('derniers_ajouts',{limite:1})).livres.length,1);
assert.equal((await ask('derniers_ajouts')).livres.length,3);
assert.equal(latest.revision,12);
console.log('PASS — GA recent additions and transfers, edits ignored, removed records excluded, no invented dates');
const stats=await ask('statistiques_lecture');
assert.equal(stats.bibliotheque,4);assert.equal(stats.wishlist,1);assert.equal(stats.suggestions_enregistrees,1);
assert.equal(stats.favoris,1);assert.equal(stats.pretes,1);assert.equal(stats.lecture.termines,1);
assert.equal(stats.lecture.en_cours,1);assert.equal(stats.lecture.non_renseignes,2);
assert.equal(stats.ecoutes.terminees,1);assert.equal(stats.pages_consignees,41);
assert.deepEqual(stats.genres_principaux,[{genre:'Essai',livres:1}]);
assert(!JSON.stringify(stats).includes('Roman 1'));
for(const args of [null,[],{limite:0},{limite:31},{limite:2.5},{limite:'2'},{owner:'other'}])
 assert.equal((await rpc('derniers_ajouts',args)).error.code,-32602);
assert.equal((await rpc('statistiques_lecture',{owner:'owner'})).error.code,-32602);
assert((await rpc('statistiques_lecture',{},'other')).result.isError);
assert.equal((await call('/mcp',null,{},'POST')).status,401);
assert.equal((await call('/mcp','owner',{},'POST',{'sec-fetch-site':'cross-site'})).status,403);
const row=await DB.prepare('SELECT revision, data FROM trial_shelf WHERE owner=?').bind('rc1:owner').first();
assert.equal(row.revision,12);assert.equal(row.data,raw);
console.log('PASS — GA statistics, validation, owner scope and read-only access with no personal annotations');
for(let i=12;i<34;i++)assert.equal((await call(shelf,'owner',{revision:i,data:{...state,goal:i}})).status,200);
assert.equal(await (await call(attachment)).text(),raw);
assert.equal((await (await call(versions)).json()).items.length,20);
assert.equal((await (await call(shelf)).json()).revision,34);
console.log('PASS — GA backup survives rolling history after 22 changes');
const savedGA=await (await call(ga)).json();
assert.equal((await call(shelf,'owner',{revision:34,data:savedGA.data})).status,200);
assert.deepEqual((await (await call(shelf)).json()).data,state);
assert.equal((await (await call(versions+'?rev=34')).json()).data.goal,33);
assert.equal(await (await call(attachment)).text(),raw);
console.log('PASS — GA restoration with a recoverable pre-restore revision');
