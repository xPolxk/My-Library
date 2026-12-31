import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const get=async path=>(await worker.fetch(new Request('https://test.example'+path),{})).text();
const page=await get('/');
assert(page.includes('Mon âme littéraire'));
assert(page.includes('function renderSoul(container)'));
assert(page.includes('src=')&&!page.includes('__SOUL_JS__'));
assert.match(await get('/sw.js'),/ml-personal-v100-[0-9a-f]{12}/);
const source=name=>file('src/'+name,'utf8');
const lib=runInNewContext([source('identity.js'),page.match(/const quantity=.+/)[0],source('priority.js'),source('tree.js'),source('soul-model.js'),source('soul.js'), '({soulModel,soulDuos,soulStory,soulPair,soulDraw})'].join('\n'),{});
const {soulModel,soulDuos,soulStory,soulPair,soulDraw}=lib;
const example=(id,title,author,genre,extra={})=>({id,title,author,genre,collection:'owned',quotes:[],...extra});
const rows=[
 example(1,'Une fenêtre','Alice Exemple et Bob Exemple','Roman',{summary:'Amour, amour, amour. Un voyage.',favorite:true,rating:5,notes:'Ma famille',quotes:[{text:'Doute'}]}),
 example(2,'Ici','Charles Exemple','Poésie',{summary:'Une histoire d’amour'}),
 example(3,'Une fenêtre','Alice Exemple et Bob Exemple','Roman'),
 example(4,'Sans titre','D. Exemple','Conte',{collection:'wish',summary:'Une enfance.'}),
 example(5,'Une liste','D. Exemple','Théâtre',{collection:'suggestion'}),
 example(6,'Lointain','Ève Exemple','Poésie',{summary:'Quelques mots',rating:1})
];
const audio=[{id:'a',title:'UNE FENÊTRE',author:rows[0].author,finished:true},{id:'b',title:'Écoute',author:'E. Audio',finished:true,note:'Souvenirs'},{id:'c',title:'Écoute',author:'E. Audio',finished:true}];
const before=JSON.stringify([rows,audio]);
const m=soulModel(rows,audio,[]);
assert.equal(m.rows.length,3);assert.equal(m.authors.length,4);assert.equal(m.finished,1);
assert.equal(m.authors[0].score,10);assert.equal(m.authors[1].score,10);
assert.equal(m.authors.at(-1).score,-1);assert.equal(m.authors.at(-1).shared.length,0);
assert.equal(m.matched,2);assert.equal(m.themes[0].items.length,2);
assert.equal(m.rows[0].hits.get('Amour et absence').source,'Résumé');
assert(!m.rows[0].hits.has('Famille et origines'));
const all=soulModel(rows,audio,[],'all',true);
assert.equal(all.rows.length,4);assert.equal(all.finished,2);
assert.equal(all.rows[0].hits.get('Famille et origines').source,'Note');
assert.equal(all.rows[0].hits.get('Foi et doute').source,'Citation');
assert.equal(all.rows.at(-1).hits.get('Mémoire et nostalgie').source,'Note audio');
assert.equal(soulModel(rows,audio,[],'audio').rows.length,2);
assert.equal(soulModel(rows,audio,[],'favorites').rows.length,1);
assert.equal(soulModel(rows,audio,[{id:2,finished:true}],'finished').rows.length,3);
assert.equal(soulModel(rows,audio,[],'owned',true).signature.id,m.signature.id);
assert.equal(soulModel([...rows].reverse(),audio,[]).signature.id,m.signature.id);
assert.notEqual(m.signature.id,all.signature.id);
assert.notEqual(m.signature.id,soulModel([...rows,example(99,'Autre','Isidore','Roman')],audio,[]).signature.id);
assert.equal(soulDuos(m).length,1);assert.equal(soulDuos(m,m.rows[2]).length,0);
assert.equal(soulPair(m,m.rows[1],m.rows[2]).shared.length,0);
assert.equal(soulDuos(m)[0].shared[0].name,'Amour et absence');
assert(!soulStory(m).phrases.join(' ').includes('aux 1 titre'));
assert(soulStory(soulModel(rows.slice(0,2),[],[])).phrases.join(' ').includes('se partagent'));
assert.equal(soulModel([1,2].map(volume=>({...rows[1],volume})),[],[]).rows.length,2);
assert.equal(soulModel([rows[1],{...rows[1],author:'Autre Auteur'}],[],[]).rows.length,2);
assert.equal(JSON.stringify([rows,audio]),before);
assert.equal(soulDuos(soulModel([],[],[])).length,0);
const canvas={getContext:()=>new Proxy({},{get:(obj,key)=>String(key).endsWith('Gradient')?()=>({addColorStop(){}}):(...args)=>{for(const n of args)if(typeof n==='number')assert(Number.isFinite(n))}})};
soulDraw(canvas,m,true);assert.equal(canvas.width,2160);assert.equal(canvas.height,3840);
console.log('PASS — RC6 portrait, audio, evidence, scoring, privacy defaults, fingerprint and theme comparisons');
const big=Array.from({length:3000},(_,i)=>example(i,'Titre '+i,'Auteur '+i,'Genre '+(i%8),{summary:'Un voyage. Une rencontre. Un souvenir.'}));
const large=soulModel(big,[],[]);
assert.equal(large.authors.length,3000);assert.equal(soulDuos(large,large.rows[0]).length,1);
assert(soulDuos(large).length>0);
console.log('PASS — RC6 3,000 titles with overlapping themes');

const signature=page.match(/<svg class="sequence" aria-hidden="true"[^>]*>([\s\S]*?)<\/svg>/)[1];
const symbols=[...signature.matchAll(/<g class="digit" data-symbol="(.)"><(path|circle) /gu)];
assert.equal(symbols.map(m=>m[1]).join(''),'•LIRE•');
assert.deepEqual(symbols.map(m=>m[2]),['circle','path','path','path','path','circle']);
assert.equal(signature.match(/class="greenLine"/g).length,6);
assert(signature.includes('class="complete"'));
assert(!page.includes('fakeDigits'));
assert(page.includes("loginIntro.textContent=quantity(books.filter(b=>b.collection==='owned').length,'livre')"));
console.log('PASS — decorative login signature, six confirmations and welcome count');

{
 const listeners={},forms=[];
 let allow=false,asked=0,blocked=false;
 const dialog={
  open:true,addEventListener(type,fn){listeners[type]=fn},
  getBoundingClientRect:()=>({left:100,right:500,top:50,bottom:400}),
  querySelectorAll:()=>forms,
  dispatchEvent:e=>e.type==='cancel'&&!blocked,
  close(value){assert.equal(value,'cancel');this.open=false;listeners.close()},
  requestClose(value){this.close(value)}
 };
 const sourceFile=source('dialogs.js');
 assert(page.includes(sourceFile));
 const ui=runInNewContext(sourceFile+'\nbackdropDismiss',{
  document:{querySelectorAll:()=>[dialog]},Event,Math,
  confirm7:async()=>{asked++;return allow}
 });
 const fire=(type,x=40,override={})=>listeners[type]({
  target:dialog,clientX:x,clientY:120,button:0,pointerId:4,isPrimary:true,...override
 });
 function tap(x=40,opts={}){
  fire('pointerdown',x,opts);fire('pointerup',x,opts);return fire('click',x,opts)
 }
 tap(105);tap(40,{button:2});tap(40,{isPrimary:false});tap(40,{target:{}});
 fire('pointerdown',115);fire('pointerup');fire('click');
 fire('pointerdown');fire('pointermove',12);fire('pointerup');fire('click');
 fire('pointerdown');fire('pointercancel');fire('pointerup');fire('click');
 fire('pointerdown');fire('pointerup',145);fire('click');
 assert(dialog.open);
 tap();assert(!dialog.open);
 dialog.open=true;
 const item={value:'Avant'},check={type:'checkbox',checked:false};
 forms.push({querySelectorAll:()=>[item,check]});
 ui.watchForm(forms[0]);item.value='Après';
 await tap();assert(dialog.open);assert.equal(asked,1);
 item.value='Avant';check.checked=true;allow=true;
 await tap();assert(!dialog.open);assert.equal(asked,2);
 dialog.open=true;check.checked=false;delete dialog.requestClose;
 blocked=true;tap();assert(dialog.open);blocked=false;tap();
 assert(!dialog.open);assert.equal(asked,2);
 console.log('PASS — backdrop taps, inside clicks, drags, pointer cancellation, draft protection and cancel fallback');
}
