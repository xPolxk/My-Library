import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {database} from './sqlite.mjs';
import {rankSource} from './rank-build.mjs';
const src=f=>file('src/'+f,'utf8');
const page=await(await worker.fetch(new Request('https://test.example/'),{})).text();
for(const f of ['literary.js','conversation.js','assistant-web.js'])assert(page.includes(src(f)));
const books=[{title:'Andromaque',author:'Jean Racine',collection:'owned'},{title:'Les Mains sales',author:'Jean-Paul Sartre',collection:'wish'}];
const example={title:'Les Misérables',author:'Victor Hugo',collection:'owned'};
let promptCount=0;
const messages=[];
const api=runInNewContext([
 rankSource(src),'const referencesRC='+src('discover.json')+';let feedCache=[];',
 page.match(/const stop=new Set\(.+/)[0],src('literary.js'),src('conversation.js'),
 src('advisor.js').replace(/checkAI8\(\);\s*$/,''),
 src('assistant-web.js'),
 `brain8={clone(){promptCount();throw Error('unexpected inference')}};
 showIdentification=(d,r)=>{lastIdentification=r.identified||lastIdentification};
 ({answer8,advise8,clueFrom,webResult,wikiWorks,roles:literary.rolesIn,
  feed:f=>feedCache=f,related:()=>makeRecommendations(books,[]),current:()=>lastIdentification})`
].join('\n'),{books,URLSearchParams,askForPicks:()=>null,message:text=>{messages.push(text);return {offsetTop:2}},chat:{offsetTop:0},promptCount(){promptCount++},
 json:async url=>{
  const u=new URL(url),ids=u.searchParams.get('ids');
  if(!ids)return {search:[{label:'Test Fiction',id:'Q1'}]};
  const claim=id=>[{mainsnak:{datavalue:{value:{id}}}}];
  if(ids==='Q1')return {entities:{Q1:{id:'Q1',labels:{fr:{value:'Test Fiction'}},claims:{P1441:[...claim('Q2'),...claim('Q3')]}}}};
  if(ids==='Q2|Q3')return {entities:{Q2:{labels:{fr:{value:'Le Roman'}},claims:{P50:claim('Q4')}},Q3:{labels:{fr:{value:'Le Film'}},claims:{P50:claim('Q4')},descriptions:{fr:{value:'film'}}}}};
  if(ids==='Q4')return {entities:{Q4:{labels:{fr:{value:'Artiste Démo'}}}}};
  throw Error('unexpected call')
 }});
for(const t of ['hey','Hey !','coucou','Bonjour','Salut !','hello ça va','merci','yo','aide']){
 const r=api.answer8(t);assert(!r.lookup&&r.items.length===0&&r.text.length>7,t)
}
await api.advise8('hey');
await api.advise8('jean val jean');
await api.advise8("c'est quel livre Jean Valjean");
await api.advise8("et je l'ai ?");
assert.equal(promptCount,0);
for(const message of messages.slice(1)){
 assert.match(message,/Les Misérables.*Victor Hugo/);assert.match(message,/aucune/);assert.doesNotMatch(message,/Andromaque|Sartre|Mains sales/)
}
console.log('PASS — exact replay of greeting, Jean Valjean and follow-up with browser AI enabled');
for(const collection of ['wish','suggestion','owned']){
 books.push({...example,collection,title:'Les Miserables – tome 1 : Fantine',author:'Hugo, Victor'});
 for(const q of ['Jean Valjean','hey, Jean Valjean, il est dans quel livre ?','C’était quel livre Jean Valjean ?','Fantine','Je l’ai ?','Les Misérables','Quel est le livre avec Jean Valjean ?']){
  const result=api.answer8(q);assert.equal(result.items.length,1,q);assert.equal(result.items[0].collection,collection,q);
  assert.equal(result.states.join(),collection);
 }
 books.pop()
}
const seed={title:'Notre-Dame de Paris',author:'Victor Hugo',genre:'Roman',collection:'owned',favorite:true};
books.push(seed);const feed=api.related();books.pop();
api.feed(feed);assert.equal(api.answer8('jean valjean').items[0].discovery,true);
books.push({...example,collection:'wish'});
assert.equal(api.answer8('Cosette').states.join(),'wish');
books.pop();api.feed([]);
assert.equal(api.answer8('Hercule Poirot').items.length,3);
assert.equal(api.answer8('Quel livre avec Hercule Poirot et Linnet Ridgeway ?').items[0].title,'Mort sur le Nil');
await api.advise8('Hercule Poirot');
assert.equal(api.answer8('le deuxième').items[0].title,'Mort sur le Nil');
assert.equal(api.answer8('Light Yagami').items[0].title,'Death Note');
assert.equal(api.answer8('Jean Autreinconnu').items.length,0);
assert(!api.answer8('Dans quel livre apparaît Jean Autreinconnu ?').items.length);
assert.equal(api.clueFrom("c'est quel livre Lisbeth Salander ?"),'lisbeth salander');
assert.equal(api.clueFrom("Lisbeth Salander c'est dans quel livre ?"),'lisbeth salander');
assert.equal(api.clueFrom('Dans quel livre apparaît Lisbeth Salander ?'),'lisbeth salander');
console.log('PASS — each list, live recommendations, absent title, spelling, multi-novel characters and manga');
const wd=await api.wikiWorks('Test Fiction');assert.equal(wd.length,1);
assert.equal(wd[0].title,'Le Roman');assert.equal(wd[0].author,'Artiste Démo');
assert(api.webResult('Test Fiction',wd,[]).text.includes('aucune'));
books.push({title:'Le Roman',author:'Artiste Démo',collection:'suggestion'});
assert(api.webResult('Test Fiction',wd,[]).text.includes('enregistrées'));
assert(!api.webResult('Jean Inconnu',[],books.slice(0,1)).identified);
console.log('PASS — evidence-based lookup, screen adaptation excluded, unconfirmed results labelled');
const DB=database();
const mine=[{...example,notes:'PRIVÉ',quotes:[{text:'PRIVÉ'}],loans:[{who:'PRIVÉ'}],summary:'PRIVÉ',isbn:'PRIVÉ'}];
const put=async(name,books,dismissedRC=[])=>DB.prepare('INSERT INTO trial_shelf(owner,revision,data,updated_at) VALUES(?,?,?,?)').bind('rc1:'+name,1,JSON.stringify({books,dismissedRC}),new Date().toISOString()).execute();
await put('a',mine);await put('b',[{...example,collection:'wish'}]);await put('c',[seed]);await put('d',[seed],['rc4-g17489']);
async function rpc(method,user='a',args={recherche:'Les Misérables'},name='verifier_livre'){
 const response=await worker.fetch(new Request('https://exemple.fr/mcp',{method:'POST',
  headers:{'content-type':'application/json','oai-authenticated-user-id':user},
  body:JSON.stringify({jsonrpc:'2.0',id:19,method,params:{name,arguments:args}})}),{DB});
 if(!user){assert.equal(response.status,401);return}
 const json=await response.json();assert.equal(json.id,19);assert(!JSON.stringify(json).includes('PRIVÉ'));return json
}
await rpc('tools/call','');
assert((await rpc('server/discover')).result.supportedVersions.includes('2026-07-28'));
const tools=(await rpc('tools/list')).result.tools;assert.deepEqual(tools.map(t=>t.name),['verifier_livre','derniers_ajouts','statistiques_lecture']);
assert(tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.destructiveHint));
for(const [user,list] of [['a','Bibliothèque'],['b','Wishlist'],['c','Suggestions personnalisées'],['d',null]]){
 const x=await rpc('tools/call',user,{recherche:'Jean Valjean'});
 const data=JSON.parse(x.result.content[0].text);
 if(list)assert.equal(data.correspondances[0].liste,list);else assert.equal(data.total,0)
}
assert((await rpc('tools/call','inconnu')).result.isError);
assert((await rpc('tools/call','a',{recherche:'Les Misérables',owner:'b'})).error);
assert((await rpc('tools/call','a',{recherche:'   '})).error);
assert((await rpc('tools/call','a',{},'modifier')).error);
assert.equal((await DB.prepare('SELECT revision FROM trial_shelf WHERE owner=?').bind('rc1:a').first()).revision,1);
console.log('PASS — private read-only ChatGPT lookup, per-user scope, dismissed feed, no private fields or mutations');

// RC6.6. A remembered first name and a film are not enough to assert one work.
const loose='salut, je cherche un livre marjane jsp quoi il en ont fait un film';
for(const q of [loose,'Coucou, je cherche un livre de Marjanne je sais plus quoi ils en ont fait un film','Une BD de Marjane adaptée au cinéma','Un film d’une certaine Marjane','le film de satrapi']){
 const result=api.answer8(q);
 assert.equal(result.choices?.map(w=>w.title).join('|'),'Persepolis|Poulet aux prunes',q);
 assert(result.choices.every(w=>!w.listed));assert(!result.lookup);
}
await api.advise8(loose);
for(const [q,title] of [['le dessin animé','Persepolis'],['en noir et blanc','Persepolis'],['le 2e','Poulet aux prunes'],['celui avec le violon','Poulet aux prunes'],['c’était le musicien','Poulet aux prunes']]){
 assert.equal(api.answer8(q).items[0].title,title,q)
}
assert.equal(api.answer8('aucun des deux').lookup,'Marjane Satrapi');
await api.advise8('en noir et blanc');
assert.equal(api.answer8('je l’ai ?').items[0].title,'Persepolis');
assert.equal(api.answer8('Une animation sur l’enfance en Iran').items[0].title,'Persepolis');
assert.equal(api.answer8('Un livre de Jules Verne jsp quoi ils en ont fait un film').lookup,'jules verne');
assert(!api.answer8('un film de Marjane Dupont').choices);
assert(!api.answer8('c’était un film').choices);
assert.equal(api.answer8('un film de Stephen King avec un clown').items[0].title,'Ça');
books.push({title:'Persépolis, tome 2',author:'Satrapi, Marjane',collection:'owned'},{title:'Poulet aux prunes',author:'Marjane Satrapi',collection:'wish'});
assert.equal(api.answer8(loose).choices.map(x=>x.status).join(','),'Bibliothèque,Wishlist');
assert.equal(api.answer8('Persepolis').states[0],'owned');
assert.equal(api.answer8('Poulet aux prunes').states[0],'wish');
console.log('PASS — informal clues, first names, spelling slips, multiple films, disambiguation and live states');
await put('e',books.slice(-2));
const liveLookup=JSON.parse((await rpc('tools/call','e',{recherche:loose})).result.content[0].text);
assert.equal(liveLookup.pistes_a_confirmer.length,2);
assert.equal(liveLookup.correspondances.length,2);
assert.equal(liveLookup.correspondances[0].liste,'Bibliothèque');
assert.equal(liveLookup.correspondances[1].liste,'Wishlist');
console.log('PASS — shared film clues and verified list positions through the private connector');

const extra={title:'Les Fleurs du Mal',author:'Charles Baudelaire, Claude Pichois',collection:'owned',notes:'PRIVÉ'};
const saved={title:'Les Fleurs du mal',author:'Charles Baudelaire',collection:'suggestion'};
await put('credits',[saved,extra]);
const query={recherche:saved.title,auteur:saved.author};
const lookup=JSON.parse((await rpc('tools/call','credits',query)).result.content[0].text);
assert.deepEqual(lookup.correspondances,[{titre:extra.title,auteur:extra.author,liste:'Bibliothèque'}]);
const unmodified=await DB.prepare('SELECT revision,data FROM trial_shelf WHERE owner=?').bind('rc1:credits').first();
assert.equal(unmodified.revision,1);assert.deepEqual(JSON.parse(unmodified.data).books,[saved,extra]);
books.splice(0,books.length,saved,extra);
const directAnswer=api.answer8('Les Fleurs du mal');
assert.equal(directAnswer.items.length,1);assert.equal(directAnswer.items[0].collection,'owned');
assert(!api.answer8('Que me manque-t-il de Baudelaire ?',true).items.some(b=>b.title===saved.title));
console.log('PASS — 1.0.1 assistant and private lookup prefer the owned edition with no data writes');
