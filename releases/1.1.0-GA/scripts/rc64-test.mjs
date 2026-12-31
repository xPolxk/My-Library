import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const page=await(await worker.fetch(new Request('https://test.example/'),{})).text();
const src=f=>file('src/'+f,'utf8');
assert(page.includes(src('bibliography.js')));
assert(page.includes('function writerBranch(')&&page.includes('completionToggle'));
assert(page.includes('completionControls(tools,pane,completing)'));
const part=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));
const books=[],sent=[];
let saves=0;
const sample=(title,author='Marguerite Duras',collection='owned')=>({title,author,collection});
const api=runInNewContext([
 src('identity.js'),src('priority.js'),src('tree.js'),
 part(src('advisor.js'),'const bibliographies8=','const moods8='),
 'const referencesRC='+src('discover.json')+';',
 part(src('books.js'),'function same7','function saveNew'),src('bibliography.js'),
 '({authorIdentity,booksByWriter,missingWorks,trackFirstWriter,exactAuthors,worksPage,lookupWriter,cachedAuthor,addOtherBook,fresh:()=>acquiredWriter})'
].join('\n'),{books,canonical:()=>'',cleanBook:b=>({...b}),notice(){},save7(){saves++},$:()=>({open:false}),
 local8:key=>key==='tree-complete'?'on':'yes',cache8:Promise.resolve(null),setTimeout,
 json:async path=>{
  sent.push(path);
  if(path.includes('search/authors'))return {docs:[{key:'OL42A',name:'Auteur Démo'}]};
  return {numFound:1,docs:[{title:'Ouvrage',key:'/works/OL71W',author_key:['OL42A']}]}
 }});
const missing=(name,remote=[])=>api.missingWorks(name,api.booksByWriter(books),remote);
books.push(sample('Hiroshima, mon amour'),sample('L’Amour'),sample('La douleur','Duras, Marguerite','wish'),
 sample('Autre roman','Marguerite Duras','suggestion'),sample('Germinal','Émile Zola','wish'),
 sample('1984','George Orwell','suggestion'));
assert.equal(missing('Émile Zola').length+missing('George Orwell').length,0);
const first=missing('Marguerite Duras',[sample('Autre ouvrage','Un autre auteur')]);
assert(first.length>10);
assert(!first.some(b=>/hiroshima|^l’amour$|autre ouvrage/i.test(b.title)));
assert.equal(first.filter(b=>/douleur/i.test(b.title)).length,1);assert.equal(first[0].collection,'wish');
const nouveau=first.find(b=>b.title==='L’Amant');
assert(nouveau);assert(api.addOtherBook(nouveau,'wish'));assert(!api.addOtherBook(nouveau,'wish'));
assert.equal(books.filter(b=>b.title==='L’Amant').length,1);
assert(api.addOtherBook(nouveau,'owned'));assert(!api.addOtherBook(nouveau,'wish'));
assert.equal(saves,2);assert(!missing('Marguerite Duras').some(b=>b.title==='L’Amant'));
const previous=structuredClone(books);
books.find(b=>b.title==='Germinal').collection='owned';api.trackFirstWriter(previous,books);
assert.equal(api.fresh(),'emile zola');
assert(missing('Émile Zola').some(b=>b.title==='Nana'));
assert(!missing('Émile Zola').some(b=>b.title==='Germinal'));
books.find(b=>b.title==='Germinal').collection='wish';
assert.equal(missing('Émile Zola').length,0);
console.log('PASS — owned writers only, first purchase, wishlist, no duplication and last book removed');
books.push(sample('Les Mains libres','Paul Éluard et Man Ray'),sample('Les Misérables','Hugo, Victor'),sample('Inconnu','Collectif'),sample('L’Étranger','Albert Camus'));
assert(!missing('Paul Eluard',[{title:'Les Mains libres',author:'Paul Éluard'}]).some(b=>b.title==='Les Mains libres'));
assert(missing('Paul Éluard').some(b=>b.title==='Les Yeux fertiles'));
assert(!missing('Victor Hugo').some(b=>b.title.toLowerCase()==='les misérables'||b.author==='Hugo Grotius'));
assert.equal(missing('Collectif').length,0);
const results=api.exactAuthors('Albert Camus',{docs:[{key:'OL1A',name:'Alfred Camus'},{key:'OL2A',name:'Camus, Albert'},{key:'OL3A',name:'Albert Camus'}]});
assert.equal(results.length,2);
const page1=api.worksPage('Albert Camus','OL2A',{numFound:170,docs:[
 {title:'The Stranger',author_key:['OL2A'],key:'/works/OL1W'},
 {title:'The Plague',author_key:['OL2A'],key:'/works/OL2W',editions:{docs:[{title:'La Peste',language:['fre']}]}},
 {title:'Intrus',author_key:['OL3A'],key:'/works/OL3W'}]},0);
assert.equal(page1.next,3);assert.equal(page1.works.length,2);assert.equal(page1.works[1].title,'La Peste');
assert.equal(missing('Albert Camus',page1.works).filter(b=>b.title==='La Peste').length,1);
assert(!missing('Albert Camus',page1.works).some(b=>b.title==='The Stranger'));
console.log('PASS — coauthors, homonyms, translated titles, exact author identity and paged results');
const both=await Promise.all([1,2].map(()=>api.lookupWriter('Auteur Démo',null,()=>true)));
assert.equal(sent.length,2);assert.equal(both[0].works[0].title,'Ouvrage');
assert.equal((await api.cachedAuthor(api.authorIdentity('Auteur Démo'))).works.length,1);
assert(sent.every(p=>p.startsWith('https://openlibrary.org/')&&!p.includes('Hiroshima')));
assert.equal(sent[0].split('q=')[1],encodeURIComponent('Auteur Démo'));
console.log('PASS — on-demand bibliography simulation, request coalescing, author-only lookup and cache');
const mixed=api.worksPage('Albert Camus','OL2A',{numFound:4,docs:[
 {title:'Collectif',author_key:['OL2A','OL3A','OL4A'],key:'/works/OL5W'},
 {title:'Correspondance',author_key:['OL3A','OL2A'],author_name:['René Char','Albert Camus'],key:'/works/OL6W'},
 {title:'The Outsider',author_key:['/authors/OL2A'],key:'/works/OL7W'},
 {title:'Homme Révolté (Français)',author_key:['OL2A'],key:'/works/OL8W'}
]});
assert.equal(mixed.works.length,3);
assert.equal(mixed.works[0].author,'Albert Camus et René Char');
const camus=missing('Albert Camus',mixed.works);
assert(camus.some(b=>b.title==='Correspondance'));
assert(!camus.some(b=>b.title==='The Outsider'));
assert.equal(camus.filter(b=>/homme révolté/i.test(b.title)).length,1);
const roman=sample('Titre personnel','Auteur Démo');
books.push(roman);
assert.equal(missing(roman.author,[{title:'Titre personnel',original:'Original',author:roman.author},{title:'Autre traduction',original:'Original',author:roman.author}]).length,0);
console.log('PASS — skip collective anthologies, retain coauthors, group translated editions');
