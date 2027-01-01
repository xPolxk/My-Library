import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {rankSource} from './rank-build.mjs';
const src=f=>file('src/'+f,'utf8');
const read=path=>worker.fetch(new Request('https://test.example/'+path),{});
const home=await read(''),page=await home.text(),path=page.match(/src="\.\/(story-[a-f0-9]+\.js)"/)?.[1];
assert(path&&home.headers.get('Content-Security-Policy').includes('https://fr.wikipedia.org'));
const story=await (await read(path)).text();
assert(story.includes(src('story-search.js'))&&story.includes(src('story-ui.js')));
assert((await (await read('sw.js')).text()).includes(path));
assert(Buffer.byteLength(page)<1e6);
console.log('PASS — separately cached search script, CSP and size budget');
const claim=id=>[{mainsnak:{datavalue:{value:{id}}}}];
const data=(name,desc,claims={})=>({labels:{fr:{value:name}},descriptions:{fr:{value:desc}},claims});
const calls=[];
const privateItem={title:'Privé',author:'Sans rapport',summary:'Ceci reste confidentiel',notes:'données secrètes',collection:'owned'};
const books=[privateItem],shelf=[],messages=[],controls={storyAuto:{checked:true},storyNotice:{},storyOption:{}};
let scenario='wiki',result,credit,lookup,localPrompt;
function sample(){
 result='Roman '+randomUUID();credit='Auteur '+randomUUID();
 lookup={
  Q1:data('Le héros','personnage de fiction',{P1441:claim('Q2')}),
  Q2:data(result,'série de romans',{P50:claim('Q3')}),
  Q3:data(credit,'romancier'),
  Q4:data('Adaptation','film français',{P50:claim('Q5'),P144:claim('Q2')}),
  Q5:data('Cinéaste','réalisateur')
 }
}
const stub=async(url,config)=>{
 const u=new URL(url),q=u.searchParams;
 calls.push(u);
 assert.equal(config.credentials,'omit');assert.equal(config.referrerPolicy,'no-referrer');
 assert(!/privé|confidentiel|secrètes|sans rapport/i.test(decodeURIComponent(u.href)));
 if(config.signal.aborted||scenario==='offline')throw Error('offline');
 const ok=x=>({ok:true,json:async()=>x});
 if(u.hostname==='www.googleapis.com'){
  if(scenario==='books')return ok({items:[{id:'volume_01',volumeInfo:{title:result,authors:[credit],description:'Un marin se bat contre une énorme pieuvre.'}}]});
  throw Error('catalogue unavailable')
 }
 if(u.hostname==='fr.wikipedia.org'){
  assert.equal(q.get('origin'),'*');assert.equal(q.get('generator'),'search');
  if(scenario==='empty'||scenario==='books')return ok({query:{pages:[]}});
  return ok({query:{pages:[
   {title:'Film',terms:{description:['film français']},pageid:11,pageprops:{wikibase_item:'Q4'},index:1},
   {title:'Héros',terms:{description:['personnage de fiction']},pageid:12,pageprops:{wikibase_item:'Q1'},index:2},
   {title:'Confusion',terms:{description:['roman']},pageid:13,pageprops:{disambiguation:''},index:3}
  ]}})
 }
 assert.equal(u.hostname,'www.wikidata.org');
 if(scenario==='incomplete')throw Error('metadata unavailable');
 return ok({entities:Object.fromEntries(q.get('ids').split('|').map(k=>[k,lookup[k]]))})
};
const elem=(tag,cls,text)=>({tag,cls,text,children:[],isConnected:true,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}});
const box={lastElementChild:null};
const run=runInNewContext([
 rankSource(src),'const referencesRC=[];let feedCache=shelf;',page.match(/const stop=new Set\(.+/)[0],src('literary.js'),src('conversation.js'),
 src('advisor.js').replace(/checkAI8\(\);\s*$/,''),src('assistant-web.js'),story,
 'showIdentification=(d,r)=>{lastIdentification=r.identified;d.status=r.states};',
 '({plan:storySearch.plan,search:storySearch.search,advise8,enable:model=>brain8=model,reset:storyUI.reset})'
].join('\n'),{books,shelf,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:stub,
 window:{addEventListener(){}},navigator:{onLine:true},localStorage:{getItem(){return null},setItem(){}},
 $:id=>controls[id],assistant:{open:true,addEventListener(){}},askForPicks:()=>null,
 make:elem,action:(txt,fn)=>({...elem('button','',txt),onclick:fn}),chat:box,
 message:text=>{const el=elem('div','',text);messages.push(el);box.lastElementChild=el;return el}
});
const vague="c'était quoi le livre avec des magiciens, le gamin a une cicatrice sur la tête";
const first=run.plan(vague);
assert(first.queries.some(q=>q.includes('sorcier')&&q.includes('cicatrice')));
assert(!first.queries.some(q=>q.includes('le livre')));
assert(run.plan('Et il a aussi un hibou',first).queries.some(q=>q.includes('hibou')));
for(const q of ['hey','mon mot de passe est 1234 dans le livre','je cherche un roman, voici mon adresse toto@example.com','Quels sont mes livres de Camus ?'])assert(!run.plan(q));
console.log('PASS — clue extraction, follow-up, greetings and privacy');
for(const [i,question] of [vague,'Je cherche un roman avec une baleine et un capitaine obsédé','Un garçon qui trouve un cahier qui tue les gens'].entries()){
 sample();calls.length=0;
 const collection=['owned','wish','suggestion'][i];
 const record={title:result+' – tome 2',author:credit,collection};
 const list=i===2?shelf:books;list.push(record);
 await run.advise8(question);
 const d=messages.at(-1);
 assert.equal(d.children[1]?.text,result,JSON.stringify(d));assert.equal(d.children[2].text,credit);
 assert.equal(d.status.join(),collection);
 assert(calls.some(u=>u.searchParams.get('gsrsearch')));assert(calls.some(u=>u.hostname==='www.googleapis.com'));
 const count=calls.length;list.pop();
 await run.advise8('Et je l’ai ?');assert.equal(messages.at(-1).status.length,0);assert.equal(calls.length,count);
}
console.log('PASS — automatic searches resolve unseen title and author via simulated character and film links, rechecking three live states');
sample();scenario='books';await run.advise8('Quel roman avec un marin contre une pieuvre ?');
assert.equal(messages.at(-1).children[1].text,result);
scenario='empty';await run.advise8('Un roman avec des pyramides et des pinsons');
assert.match(messages.at(-1).children[0].text,/pas trouvé de titre/);
scenario='incomplete';await run.advise8('Le pirate avec une carte et un tatouage');
assert(messages.at(-1).children.some(e=>e.href==='https://fr.wikipedia.org/?curid=12'));
assert(!messages.at(-1).status);
scenario='offline';await run.advise8('Je cherche une histoire de bateaux et de pirates');
assert.match(messages.at(-1).children[0].text,/indisponibles/);
console.log('PASS — independent book search, empty evidence, services down');
calls.length=0;controls.storyAuto.checked=false;controls.storyAuto.onchange();
books.push({title:'Récit inconnu',author:'Alice',summary:'Un équipage de bateaux et des pirates',collection:'owned'});
await run.advise8('Je cherche une histoire de bateaux et de pirates');
assert.equal(messages.at(-1).children[1].text,'Récit inconnu');assert.equal(calls.length,0);
run.enable({clone:async()=>({prompt:async p=>{localPrompt=p;return JSON.stringify({titre:result,auteur:credit})},destroy(){}})});
await run.advise8('Je cherche le livre avec un piano et un cratère');
assert(localPrompt.includes('piano')&&!localPrompt.includes('confidentiel'));
assert.equal(messages.at(-1).children[1].text,result);assert.equal(calls.length,0);
console.log('PASS — offline summary search and optional model without data transmission');
