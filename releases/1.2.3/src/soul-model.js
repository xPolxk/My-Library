// Read-only projection. Nothing here is written to a shelf or sent to a service.
const soulScopes=[['owned','Livres possédés'],['all','Livres et audio'],['finished','Lus ou écoutés en entier'],['favorites','Favoris'],['audio','Livres audio']];
const soulLexicon=[
 ['Mémoire et nostalgie','le souvenir','Que reste-t-il du passé quand on essaie de le raconter ?','mémoire mémoires souvenir souvient rappeler rappelle passé souvenirs enfance nostalgie nostalgique oublier oubli oublie oublié réminiscence traces remémore'],
 ['Amour et absence','les liens amoureux','L’autre prend-il plus de place quand il est là ou quand il manque ?','amour amoureux amoureuse aime aimer aimé aimée désir désire liaison séparation absence manque rupture passion amant amante tendresse retrouvailles jalousie chagrin infidélité couple séduction'],
 ['Liberté et révolte','la liberté','À quel moment un refus devient-il un acte de liberté ?','liberté révolte révolter rebelle rébellion résistance résiste résister échappe évasion émancipation libération révolté révolution désobéissance oppression répression révoltée insoumission interdit'],
 ['Temps et finitude','le temps qui passe','Qu’est-ce qui devient précieux quand le temps vient à manquer ?','temps finitude mort meurt mourir décès deuil vieillesse vieillir vieillissement éphémère éternité tombeau disparition funèbre agonie mortalité années lendemain durée'],
 ['Pouvoir et société','les rapports de pouvoir','Qui a le droit de décider de la vie des autres ?','pouvoir société social sociale sociaux politique dictature régime état gouvernement autorité surveillance censure justice injustice classe bourgeois bourgeoisie misère argent domination tyrannie prison loi peuple ouvrier pauvreté richesse'],
 ['Existence et absurdité','la question du sens','Comment continuer quand aucune réponse ne s’impose ?','absurde absurdité existence exister destinée destin existentiel existentielle désespoir néant suicide angoisse conscience lucidité désillusion morale sens'],
 ['Voyage et exil','le départ','Que transporte-t-on de chez soi en partant ?','voyage voyager voyageur départ exil exilé errance route aventure traversée frontière émigration migration exploration expédition retour fuite'],
 ['Famille et origines','les liens de famille','Que choisit-on de garder de ce qui nous est transmis ?','famille familial familiale parent père mère enfant fils fille frère sœur fratrie héritage génération origine naissance orphelin ancêtre maternité paternité'],
 ['Univers et connaissance','le besoin de comprendre','Jusqu’où va la curiosité quand les certitudes s’arrêtent ?','univers cosmologie étoile science scientifique connaissance astronomie physique planète comprendre savoir théorie recherche espace découverte chercheur matière hypothèse raison expérience'],
 ['Identité et solitude','la recherche de soi','Que découvre-t-on de soi loin du regard des autres ?','identité solitude seul seule isolement intime intimité soi isolé masque double miroir personnalité différence marginal solitaire secret honte'],
 ['Art et création','la création','Qu’est-ce que les mots ou les images rendent visible ?','écriture écrire création poète poésie poème verset littérature art artiste musique peinture peintre écrivain dessin œuvre cinéma langage pinceau aquarelle sculpture dessine'],
 ['Guerre et violence','la violence','Quelles traces la violence laisse-t-elle dans les gestes ordinaires ?','guerre conflit bataille soldat front armée occupation déportation camp combat massacre violence violent meurtre crime meurtrier meurtrière sang attentat terreur nazi bombardement'],
 ['Rêve et imaginaire','le rêve','Où la réalité commence-t-elle à vaciller ?','rêve rêver rêverie cauchemar imaginaire imagination fantastique fantôme surnaturel étrange vision merveilleux irréel hallucination magie mystère'],
 ['Foi et doute','le doute','Que devient une conviction quand l’expérience la contredit ?','foi doute dieu religion religieux religieuse prière croire croyance spiritualité sacré âme chrétien divin mystique']
];
let soulWords;
function soulHits(row,privateTexts){
 if(!soulWords){
  soulWords=new Map();
  for(const [key,,,words] of soulLexicon){
   for(const word of new Set(norm(words).split(' '))){
    for(const form of [word,word+'s']){
     if(!soulWords.has(form))soulWords.set(form,new Set());
     soulWords.get(form).add(key)
    }
   }
  }
 }
 const hits=new Map();
 function scan(source,raw){
  if(!raw)return;
  for(const m of raw.matchAll(/[\p{L}\p{M}]+/gu)){
   const found=soulWords.get(norm(m[0]));if(!found)continue;
   for(const key of found){
    if(hits.has(key))continue;
    const start=Math.max(m.index-58,0),end=m.index+m[0].length+76;
    hits.set(key,{source,word:m[0],before:(start?'…':'')+raw.slice(start,m.index),after:raw.slice(m.index+m[0].length,end)+(end<raw.length?'…':'')})
   }
  }
 }
 scan('Titre',row.title);
 for(const b of row.copies)scan('Résumé',b.summary);
 if(privateTexts){
  for(const b of row.copies){scan('Note',b.notes);for(const q of b.quotes||[])scan('Citation',q.text)}
  for(const a of row.audio)scan('Note audio',a.note)
 }
 return hits
}
function soulSignature(rows){
 const lines=rows.map(r=>JSON.stringify([r.key,norm(r.genre)])).sort();
 let seed=2166136261;
 for(const line of lines)for(let k=0;k<line.length;k++)seed=Math.imul(seed^line.charCodeAt(k),16777619);
 return {seed:seed>>>0,id:'ML–'+(seed>>>0).toString(16).padStart(8,'0').toUpperCase()}
}
function soulModel(books,audio,history,scope='owned',personal=false){
 const completed=new Set(history.filter(e=>e.finished).map(e=>e.id)),byKey=new Map();
 function group(b){
  const key=workKeyRC(b)+(b.volume?'|'+b.volume:'');
  if(!byKey.has(key))byKey.set(key,{key,title:b.title+(b.volume?' · T. '+b.volume:''),author:b.author,copies:[],audio:[]});
  return byKey.get(key)
 }
 for(const b of books)if(b.collection==='owned')group(b).copies.push(b);
 for(const a of audio)group(a).audio.push(a);
 const rows=[],genreMap=new Map();
 const themes=soulLexicon.map(([name,link,question])=>({name,link,question,items:[]}));
 const topics=new Map(themes.map(t=>[t.name,t]));
 for(const r of byKey.values()){
  r.credit=creditRC(r.author);r.book=r.copies[0];r.listen=r.audio.find(a=>a.finished)||r.audio[0];
  r.finished=r.copies.some(b=>b.status==='read'||completed.has(b.id))||r.audio.some(a=>a.finished);
  r.favorite=r.copies.some(b=>b.favorite);r.cited=r.copies.some(b=>b.quotes?.length);
  r.rating=Math.max(0,...r.copies.map(b=>b.rating||0));
  if(!({owned:r.book,all:true,finished:r.finished,favorites:r.favorite,audio:r.listen})[scope])continue;
  const genre=r.copies.find(b=>b.genre)?.genre||'Sans genre';
  const g=norm(genre)==='nouvelles'?'nouvelle':norm(genre);
  if(!genreMap.has(g))genreMap.set(g,{name:g==='nouvelle'?'Nouvelles':genre,items:[]});
  r.genre=genreMap.get(g).name;genreMap.get(g).items.push(r);
  r.hits=soulHits(r,personal);
  for(const key of r.hits.keys())topics.get(key).items.push(r);
  rows.push(r)
 }
 const ranked=(a,b)=>b.items.length-a.items.length||treeCollator.compare(a.name,b.name);
 const genres=[...genreMap.values()].sort(ranked);
 themes.sort(ranked);
 const authors=authorGroups(rows).filter(a=>!['auteur inconnu','inconnu'].includes(a.key));
 for(const a of authors){
  const frequency=new Map();
  for(const r of a.items)for(const k of r.hits.keys())frequency.set(k,1+(frequency.get(k)||0));
  a.shared=themes.filter(t=>frequency.has(t.name)&&frequency.get(t.name)<t.items.length);
  const count=fn=>a.items.filter(fn).length;
  a.points=[
   ['Titres',a.items.length],['Terminés',count(r=>r.finished)*2],['Favoris',count(r=>r.favorite)*3],
   ['Avec citation',count(r=>r.cited)],['Notes sur 5',a.items.reduce((s,r)=>s+(r.rating?r.rating-3:0),0)],
   ['Thèmes partagés',Math.min(3,a.shared.length)]
  ];
  a.score=a.points.reduce((s,p)=>s+p[1],0)
 }
 authors.sort((a,b)=>b.score-a.score||b.items.length-a.items.length||treeCollator.compare(a.last,b.last));
 const byPresence=[...authors].sort((a,b)=>b.items.length-a.items.length||treeCollator.compare(a.last,b.last));
 return {scope,rows,authors,byPresence,themes,genres,topics,signature:soulSignature(rows),matched:rows.filter(r=>r.hits.size).length,finished:rows.filter(r=>r.finished).length}
}
function soulPair(m,a,b){
 const shared=m.themes.filter(t=>a.hits.has(t.name)&&b.hits.has(t.name)).reverse();
 const score=shared.length?shared.reduce((n,t)=>n+Math.log2(1+m.rows.length/t.items.length),0)/Math.sqrt((1+a.hits.size)*(1+b.hits.size))+shared.length*.75
  +(a.genre!==b.genre&&![a.genre,b.genre].includes('Sans genre')?1:0)+(a.credit!==b.credit?1.5:0):0;
 return {a,b,shared,score}
}
function soulDuos(m,anchor){
 const best=new Map(),index=new Map(m.rows.map((r,i)=>[r,i]));
 for(const a of anchor?[anchor]:m.rows){
  const possible=new Set();
  for(const key of a.hits.keys()){
   const list=m.topics.get(key).items,n=anchor?list.length:Math.min(12,list.length);
   for(let i=0;i<n;i++)possible.add(list[Math.floor(i*list.length/n)])
  }
  let pick;
  for(const b of possible){
   if(b===a)continue;
   const pair=soulPair(m,a,b);
   if(!pick||pair.score>pick.score)pick=pair
  }
  if(pick)best.set([index.get(a),index.get(pick.b)].sort().join('-'),pick)
 }
 return [...best.values()].sort((a,b)=>b.score-a.score)
}

// Periods describe activity, never estimated acquisition dates. One work may
// appear in several months, but at most once in each month, across editions.
function readingMonths(model,history){
 const months=new Map(),byId=new Map();
 function add(date,row){
  const key=date.slice(0,7);
  if(!months.has(key))months.set(key,new Set());
  months.get(key).add(row)
 }
 for(const row of model.rows){
  if(model.scope!=='audio')for(const book of row.copies)byId.set(book.id,row);
  if(model.scope!=='owned')for(const listen of row.audio)add(listen.date,row)
 }
 for(const event of history){
  const row=byId.get(event.id);
  if(row&&(event.pages||event.finished))add(day7(new Date(event.date)),row)
 }
 return [...months].sort(([a],[b])=>b.localeCompare(a)).map(([key,set])=>{
  const items=[...set],topics=new Map();
  for(const row of items)for(const topic of row.hits.keys()){
   if(!topics.has(topic))topics.set(topic,[]);
   topics.get(topic).push(row)
  }
  return {key,items,topics}
 })
}
