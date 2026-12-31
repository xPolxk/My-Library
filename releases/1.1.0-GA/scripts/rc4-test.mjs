import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=n=>read('src/'+n,'utf8');
const range=(s,from,to)=>s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)));
const html=src('index.html');
const suite=[read('src/identity.js','utf8'),range(html,'function canonical(value)','function stop5()'),src('priority.js'),src('scoring.js'),src('tree.js'),src('recommend.js').replace('__SUGGESTIONS__',()=>src('discover.json'))].join('\n');
const {joinCollections,makeRecommendations,workKeyRC}=runInNewContext(suite+'\n({joinCollections,makeRecommendations,workKeyRC})');
const b=(id,title,author,collection)=>({id,title,author,collection,notes:'',rating:0,loans:[],quotes:[]});
const mine=b('o','Hiroshima mon amour','Marguerite Duras','owned'),dup=b('s','Hiroshima, mon amour','Duras, Marguerite','suggestion'),wish=b('w','HIROSHIMA MON AMOUR','Marguerite Duras','wish');
dup.notes='Une note';wish.favorite=true;
const rows=[dup,wish,mine,b('z','Nana','Émile Zola','owned'),b('n','Nana','Ai Yazawa','wish')];
const history=[{id:'s'}],events=[{id:'w',date:'2020-01-02',pages:19}];
events.push({...events[0],id:'s'});
assert.equal(joinCollections(rows,events,history),2);
assert.equal(events.length,1);
assert.equal(rows.length,3);assert.equal(rows[0],mine);assert.equal(mine.notes,dup.notes);assert(mine.favorite);
assert.equal(history[0].id,'o');assert.equal(events[0].id,'o');
assert.equal(joinCollections(rows,events,history),0);
const own=[...rows,b('u','Monster','Naoki Urasawa','owned'),b('fitz','Tendre est la nuit','Francis Scott Fitzgerald','wish')];
const list=makeRecommendations(own,[]),ids=new Set(list.map(x=>x.id)),works=new Set(list.map(workKeyRC));
assert.equal(list.length,3000);assert.equal(works.size,3000);assert.equal(ids.size,3000);
assert(!own.some(x=>works.has(workKeyRC(x))));
assert(list.filter(x=>x.genre==='Manga').length>300);
assert(!list.some(x=>x.title==='Tendre est la nuit'||x.title==='Monster'));
const changed=makeRecommendations([...own,{...list[0],collection:'owned'}],[list[1].id]);
assert.equal(changed.length,3000);assert(!changed.some(x=>x.id===list[0].id||x.id===list[1].id));
const interest=makeRecommendations([b('1','Titre de test','Naoki Urasawa','owned')],[]);
assert(interest.slice(0,12).some(x=>x.author==='Naoki Urasawa'));
console.log('PASS — merged lists, annotations, author aliases, homonyms, 3,000 unique suggestions and replacement');
const data=new Map(),elements={};
function element(){
 const e={dataset:{},children:[],classList:{toggle(){}},lastChild:{},focus(){},setAttribute(){},addEventListener(key,fn){this[key+'Handler']=fn},replaceChildren(...args){this.children=args},showModal(){this.open=true},close(status){this.open=false;this.returnValue=status;this.closeHandler()}};
 return e
}
const $=id=>elements[id]??=element();
const lock=runInNewContext(src('access.js')+'\n({lockScreen,readLock})',{
 crypto,TextEncoder,Uint8Array,btoa,atob,make:element,$,window:element(),setInterval:()=>0,clearInterval(){},
 localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
});
const submit=async input=>{
 $('pinEntry').value=input;await $('pinForm').onsubmit({preventDefault(){}})
};
const pin=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
const other=pin.split('').map(n=>(+n+1)%10).join('');
assert(!lock.readLock());
const setup=lock.lockScreen('configure');
await submit(pin);await submit(other);assert(!lock.readLock());
await submit(pin);await submit(pin);assert(await setup);
assert(lock.readLock().hash);assert(!('pin' in lock.readLock()));
const attempt=lock.lockScreen('unlock');
await submit(other);assert.equal(lock.readLock().fails,1);assert($('localLock').open);
await submit(pin);assert(await attempt);assert.equal(lock.readLock().fails,0);
const change=lock.lockScreen('configure');await submit(pin);await submit(other);await submit(other);assert(await change);
const remove=lock.lockScreen('remove');await submit(other);assert(await remove);assert(!lock.readLock());
console.log('PASS — local PIN setup, confirmation mismatch, rejection, unlock, change and removal');
const refs=[['Les Fleurs du mal','Charles Baudelaire','Poésie'],['Les Fleurs du mal','Autre Auteur','Roman'],
 ['Le recueil','Autre Auteur, Même Éditeur','Poésie']];
const rank=runInNewContext(src('identity.js')+'\n'+src('scoring.js')+'\nmakeRecommendations',{referencesRC:refs});
const retained=rank([{title:'Les Fleurs du Mal',author:'Charles Baudelaire, Claude Pichois',collection:'owned'},
 {title:'Le recueil',author:'Autrice A, Même Éditeur',collection:'owned'}],[]);
assert.equal(retained.length,2);
assert(retained.every(b=>b.author.startsWith('Autre Auteur')));
console.log('PASS — 1.0.1 suggestions suppress an owned work without suppressing a shared editor');
