import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const src=f=>file('src/'+f,'utf8');
const page=await(await worker.fetch(new Request('https://test.example/'),{})).text();
const extract=(s,e)=>page.slice(page.indexOf(s),page.indexOf(e,page.indexOf(s)));
assert(page.includes('id="toneEditor"')&&!page.includes('id="theme"'));
assert(!page.includes('<dialog id="themeMenu"'));
assert.equal(extract('<section id="colorsRC">','</section>').match(/data-mode=/g).length,3);
const tones=runInNewContext([page.match(/const rgb=.+/)[0],src('tone.js').split('const toneEditor=')[0],'({toneToHSV,toneFromHSV})'].join('\n'));
for(const hex of ['#aa995a','#ffffff','#000000','#808080','#ffdcee','#360832','#08ffff','#ff0000','#00ff00','#0000ff']){
 assert.equal(tones.toneFromHSV(...tones.toneToHSV(hex)),hex)
}
assert.equal(tones.toneFromHSV(360,1,1),'#ff0000');
console.log('PASS — RC6.9 theme placement, exact HEX, hue wrap, neutral and saturated colours');
const {loanDue,loanWhen}=runInNewContext([page.match(/const quantity=.+/)[0],extract('function loanDue(','function loanReminder('),'({loanDue,loanWhen})'].join('\n'));
const due=date=>loanDue({due:date},'2026-03-28');
assert.equal(due('2026-03-27'),-1);assert.equal(due('2026-03-28'),0);
assert.equal(due('2026-03-31'),3);assert.equal(due('2026-04-01'),null);
assert.equal(due(''),null);assert.equal(loanDue({back:'2026-03-28',due:'2026-03-28'},'2026-03-28'),null);
assert.equal(loanWhen(1),'Retour prévu demain');
console.log('PASS — RC6.9 reminders at D−3, today, overdue, returned and undated loans');
const {readingMonths,soulModel}=runInNewContext([src('identity.js'),page.match(/const day7=.+/)[0],src('priority.js'),src('tree.js'),src('soul-model.js'),'({readingMonths,soulModel})'].join('\n'));
const book={collection:'owned',title:'Souvenir',author:'Exemple',id:'a',notes:'guerre'};
const history=[{id:'a',date:'2026-03-14T12:00:00Z',pages:50},{id:'a',date:'2026-03-18T12:00:00Z',pages:5},{id:'a',date:'2026-04-01T12:00:00Z',pages:0,finished:true}];
const audio=[{...book,date:'2026-04-12',finished:true},{title:'Solitude',author:'Deux',date:'2026-05-04'}];
const months=scope=>readingMonths(soulModel([book],audio,history,scope),history);
assert.deepEqual(Array.from(months('all'),m=>m.key),['2026-05','2026-04','2026-03']);
assert.equal(months('all')[1].items.length,1);assert.equal(months('owned').length,2);
assert.equal(months('audio').length,2);assert.equal(months('owned')[1].topics.size,1);
assert.equal(months('owned')[1].topics.get('Mémoire et nostalgie').length,1);
assert.equal(readingMonths(soulModel([book],[],[]),[]).length,0);
console.log('PASS — RC6.9 dated reading and listening by month, scope, theme privacy and deduplication');
// Exercise the actual export click and import preview against the two sizes
// previously rejected in 6.8. No disk or account data is used.
const shelfCode=[extract('const group={owned:','const make=(tag'),extract('const ONLINE=true;','function changeInfo('),extract('function canonical(value)','function stop5()'),extract("$('exportData').onclick=", 'function replaceTest(')].join('\n');
for(const [online,summarySize] of [[true,1550],[false,4900]]){
 const controls={};const $=id=>controls[id]??={focus(){}};
 let result;
 const backup=runInNewContext(shelfCode.replace('const ONLINE=true;', 'const ONLINE='+online+';')+`
  loadShelf({books:Array.from({length:1000},(_,i)=>({id:String(i),title:'Exemple '+i,author:'Auteur',summary:'z'.repeat(summarySize),collection:'owned'}))});
  $('exportData').onclick();
  (async file=>{await $('importFile').onchange({target:{files:[file]}});return importDraft})
 `,{crypto,$,summarySize,make:()=>({click(){}}),TextEncoder,Blob,setTimeout:()=>0,URL:{createObjectURL:f=>{result=f;return 'blob:'}}});
 assert(result.size>(online?1700000:5000000));
 const restored=await backup(result);
 assert.equal(controls.fileAlert.textContent,'');
 assert.equal(restored.books.length,1000);assert.equal(restored.books[999].summary.length,summarySize);
}
console.log('PASS — RC6.9 restores test backups above the former 1.7 MB connected and 5 MB standalone limits');
