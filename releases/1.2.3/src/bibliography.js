// Bibliographies are a view over the shelf. Only an explicit addition creates a book.
// The unranked reference list also contains titles below the suggestions cut-off.
const moreTitles={
 'Émile Zola':['La Fortune des Rougon','Nana','La Joie de vivre','Le Capitaine Burle','Madeleine Férat','La Confession de Claude'],
 'Hiro Arikawa':['Les Mémoires d’un chat','Au prochain arrêt'],
 'Jane Austen':['Emma','Lady Susan','Les Watson','Sanditon','Amour et amitié'],
 'Samuel Beckett':['Molloy','Malone meurt','L’Innommable','Murphy','Watt','Mercier et Camier','Premier amour','Comment c’est','Compagnie','Mal vu mal dit','Cap au pire','Pas moi','La Dernière Bande','Fin de partie'],
 'Frédéric Beigbeder':['Mémoires d’un jeune homme dérangé','Vacances dans le coma','L’amour dure trois ans','99 francs','Windows on the World','L’Égoïste romantique','Au secours pardon','Un roman français','Oona & Salinger','Une vie sans fin','L’Homme qui pleure de rire','Un barrage contre l’Atlantique','Un homme seul','Bibliothèque de survie','Premier bilan après l’apocalypse','La Frivolité est une affaire sérieuse','Conversations d’un enfant du siècle'],
 'Pierre Boulle':['Le Pont de la rivière Kwaï','La Planète des singes','Le Jardin de Kanashima','Le Photographe','Les Jeux de l’esprit','Les Oreilles de jungle','Les Vertus de l’enfer','Le Bon Léviathan','Les Coulisses du ciel','L’Énergie du désespoir','Miroitements','La Baleine des Malouines','Pour l’amour de l’art','À nous deux, Satan !','Aux sources de la rivière Kwaï','Contes de l’absurde','Histoires charitables','Histoires perfides'],
 'Whitney Hanson':['Home','Climate','Harmony','The Love of My Life','In Poetry We Say'],
 'Marguerite Duras':['Les Impudents','Des journées entières dans les arbres','Les Viaducs de la Seine-et-Oise','L’Après-midi de Monsieur Andesmas','L’Amante anglaise','Détruire dit-elle','Abahn Sabana David','L’Amour','India Song','Le Camion','L’Éden Cinéma','L’Homme assis dans le couloir','L’Homme atlantique','La Maladie de la mort','Yann Andréa Steiner','Le Monde extérieur','C’est tout'],
 'Paul Éluard':['Mourir de ne pas mourir','La Rose publique','Les Yeux fertiles','Cours naturel','Le Livre ouvert','Poésie ininterrompue','Corps mémorable','Les Dessous d’une vie ou la Pyramide humaine','La Jarre peut-elle être plus belle que l’eau ?'],
 'Charles Bukowski':['Pulp','Journal d’un vieux dégueulasse','Contes de la folie ordinaire','Hollywood'],
 'Albert Camus':['L’Envers et l’Endroit','Lettres à un ami allemand','La Postérité du soleil','L’État de siège','La Peste','Les Justes','L’Exil et le Royaume','Le Premier Homme']
};
// Known alternative titles. Keys are scoped to a single author.
const equivalentTitles={
 'Jane Austen':[['Raison et sentiments','Raison et sensibilité, ou les deux manières d’aimer','Sense and Sensibility'],['Orgueil et Préjugés','Pride and Prejudice'],['Amour et amitié','Amour ou amitié','Love and Freindship','Love and Friendship'],['Northanger Abbey','L’Abbaye de Northanger']],
 'Albert Camus':[['L’Étranger','The Stranger','The Outsider'],['La Peste','The Plague'],['La Chute','The Fall'],['L’Homme révolté','Homme révolté','The Rebel'],['Le Mythe de Sisyphe','The Myth of Sisyphus']],
 'Jules Verne':[['De la Terre à la Lune','De la terre à la lune: trajet direct en 97 heures 20 minutes'],['Michel Strogoff','Michel Strogoff: De Moscou a Irkoutsk'],['La Jangada','La Jangada: Huit cent lieues sur l’Amazone'],['La maison à vapeur','La maison à vapeur: Voyage à travers l’Inde septentrionale'],['Vingt mille lieues sous les mers','20 000 lieues sous les mers','Twenty Thousand Leagues Under the Sea'],['Voyage au centre de la Terre','Journey to the Center of the Earth','Journey to the Centre of the Earth'],['Le tour du monde en quatre-vingts jours','Le tour du monde en 80 jours','Around the World in Eighty Days']],
 'Hiro Arikawa':[['Les Mémoires d’un chat','The Travelling Cat Chronicles','The Traveling Cat Chronicles','Tabineko ripōto']],
 'Marguerite Duras':[['Hiroshima mon amour','Hiroshima My Love'],['L’Amant','The Lover']],
 'Antoine de Saint-Exupéry':[['Le Petit Prince','The Little Prince']],
 'Victor Hugo':[['Les Contemplations','Les contemplations: Autrefois, 1830','Les contemplations: Aujourd’hui, 1843'],['Notre-Dame de Paris','The Hunchback of Notre Dame'],['Les Misérables','Les Miserables']]
};
function authorIdentity(name){
 const credit=treeName(String(name||'')).first;
 if(!credit||/^(collectif|auteur inconnu|inconnu|divers auteurs|anonyme|auteurs divers|sans auteur|divers)$/u.test(norm(credit)))return '';
 return creditRC(credit).replace(/œ/g,'oe').replace(/æ/g,'ae')
}
let otherWorksIndex;
function knownWorks(){
 if(otherWorksIndex)return otherWorksIndex;
 const index=new Map();
 function add(title,author,genre='',ref=''){
  for(const name of splitCredits(author)){
   const key=authorIdentity(name);if(!key)continue;
   if(!index.has(key))index.set(key,[]);
   index.get(key).push({title,author,genre,ref})
  }
 }
 for(const entry of referencesRC)add(...entry);
 for(const [name,works] of [...Object.entries(bibliographies8),...Object.entries(moreTitles)])for(const title of works)add(title,name);
 return otherWorksIndex=index
}
// Always exclude the complete owned collection, even when the visible tree is filtered.
function booksByWriter(shelf){
 const map=new Map();
 for(const entry of visibleShelfRC(shelf)){
  for(const name of splitCredits(entry.author)){
   const id=authorIdentity(name);
   if(!id)continue;
   if(!map.has(id))map.set(id,[]);
   map.get(id).push(entry)
  }
 }
 return map
}
function matchTitles(key){
 const aliases=new Map();
 const simplify=t=>titleKeyRC(String(t).replace(/\s*\((?:français|french edition|english edition)\)\s*$/iu,'').replace(/\s*:\s+(?:roman|poèmes|poésie|théâtre|drame|récit|essai|nouvelle[s]?)$/iu,''));
 for(const [name,sets] of Object.entries(equivalentTitles)){
  if(key!==authorIdentity(name))continue;
  for(const set of sets)for(const t of set)aliases.set(simplify(t),simplify(set[0]))
 }
 return function identity(title){
  const short=simplify(title);
  return aliases.get(short)||short
 }
}
function missingWorks(name,shelf,remote=[]){
 const key=authorIdentity(name),mine=shelf.get(key)||[];
 if(!key||!mine.some(b=>b.collection==='owned'))return [];
 remote=remote.filter(b=>splitCredits(b.author).some(credit=>authorIdentity(credit)===key));
 const canon=matchTitles(key),matched=new Set(),rows=[];
 // Join translated and original titles before subtracting the owned books.
 const related=new Map();
 function primary(t){
  while(related.has(t))t=related.get(t);
  return t
 }
 for(const b of remote){
  const original=primary(canon(b.original||b.title)),shown=primary(canon(b.title));
  if(original&&shown&&original!==shown)related.set(original,shown)
 }
 function add(b){
  const id=primary(canon(b.title));
  if(b.work&&matched.has('work:'+b.work))return;
  if(b.work)matched.add('work:'+b.work);
  if(b.source?.startsWith('Open Library · '))matched.add('work:'+b.source.split(' · ')[1]);
  if(!id)return;
  const variant=b.volume?id+'|'+b.volume:id;
  if(matched.has(variant)||b.volume&&matched.has(id))return;
  matched.add(variant);
  if(b.volume)matched.add(id+'|series');
  if(b.collection==='owned'||(!b.volume&&matched.has(id+'|series')))return;
  rows.push(b)
 }
 for(const collection of ['owned','wish','suggestion'])for(const b of mine)if(b.collection===collection)add(b);
 for(const b of knownWorks().get(key)||[])add(b);
 for(const b of remote)add(b);
 return rows.sort((a,b)=>Number(b.collection==='wish')-Number(a.collection==='wish')||Number(!!a.foreign)-Number(!!b.foreign)||treeCollator.compare(a.title,b.title))
}

// Resolve the full credit first, then query works by a single Open Library author ID.
// No shelf, titles, notes, or private credentials are part of these requests.
const authorArchives=new Map(),authorRequests=new Map();
const archiveMaxAge=7*86400000;
let nextArchiveTime=0;
function onlineAuthors(){return local8('author-online')==='yes'}
function exactAuthors(name,result){
 const id=authorIdentity(name),candidates=new Map();
 for(const a of result.docs||[]){
  const key=String(a.key||'').replace(/^\/authors\//,'');
  if(!/^OL\d+A$/.test(key)||!id||!a.name)continue;
  const labels=[a.name,...(Array.isArray(a.alternate_names)?a.alternate_names:[])];
  if(!labels.some(v=>typeof v==='string'&&authorIdentity(v)===id))continue;
  candidates.set(key,{key,name:a.name,dates:[a.birth_date,a.death_date].filter(Boolean).join(' – '),example:a.top_work||'',count:+a.work_count||0})
 }
 return [...candidates.values()]
}
function worksPage(name,key,response,offset=0){
 if(!Array.isArray(response.docs))throw Error('catalogue');
 const works=[];
 for(const doc of response.docs){
  const work=String(doc.key||'').replace(/^\/works\//,'');
  if(!/^OL\d+W$/.test(work)||!Array.isArray(doc.author_key))continue;
  // Skip collective anthologies. Keep explicit two-author collaborations with full credits.
  const keys=doc.author_key.map(k=>String(k).replace(/^\/authors\//,''));
  if(!keys.includes(key)||keys.length>2)continue;
  let author=name;
  if(keys.length===2&&keys[0]!==keys[1]){
   const other=doc.author_name?.[keys.indexOf(key)===0?1:0];
   if(typeof other!=='string'||!authorIdentity(other))continue;
   if(authorIdentity(name)!==authorIdentity(other))author+=' et '+treeName(other).first
  }
  const inFrench=languages=>Array.isArray(languages)&&languages.some(lang=>lang==='fre'||lang==='fra');
  const fr=doc.editions?.docs?.find(ed=>inFrench(ed.language)&&ed.title);
  const title=String(fr?.title||doc.title||'').trim().normalize('NFC');
  if(!title||title.length>500)continue;
  works.push({title,original:String(doc.title||'').slice(0,500),author,work,foreign:!fr&&!inFrench(doc.language),
   year:Number.isInteger(doc.first_publish_year)?String(doc.first_publish_year):'',source:'Open Library · '+work})
 }
 const next=offset+response.docs.length,total=Number(response.numFound??response.num_found??next);
 return {works,next:response.docs.length&&next<total?next:null}
}
async function cachedAuthor(key){
 if(authorArchives.has(key))return authorArchives.get(key);
 try{
  const db=await cache8;
  if(db){
   const data=await request8(db.transaction('library').objectStore('library').get('works-v2:'+key));
   if(data&&Array.isArray(data.works)&&!authorArchives.has(key))authorArchives.set(key,data)
  }
 }catch{}
 return authorArchives.get(key)
}
async function rememberAuthor(id,data){
 authorArchives.set(id,data);
 try{
  const db=await cache8;
  if(db)await request8(db.transaction('library','readwrite').objectStore('library').put(data,'works-v2:'+id))
 }catch{} // In-memory results are still usable without persistent storage.
 return data
}
async function libraryRequest(path,active){
 const slot=Math.max(Date.now(),nextArchiveTime);
 nextArchiveTime=slot+1150;
 if(slot>Date.now())await new Promise(r=>setTimeout(r,slot-Date.now()));
 if(!active()||!onlineAuthors())throw Error('closed');
 return json('https://openlibrary.org/'+path,20000)
}
async function lookupWriter(name,old,active,choice='',more=false){
 const id=authorIdentity(name);
 if(!id)throw Error('author');
 if(authorRequests.has(id))return authorRequests.get(id);
 const job=(async()=>{
  let key=choice||old?.key;
  if(!key){
   const result=await libraryRequest('search/authors.json?limit=30&q='+encodeURIComponent(name),active);
   if(!Array.isArray(result.docs))throw Error('catalogue');
   const authors=exactAuthors(name,result);
   if(authors.length!==1)return rememberAuthor(id,{authors,works:[],time:Date.now()});
   key=authors[0].key
  }
  if(!/^OL\d+A$/.test(key))throw Error('author');
  const start=more?old.next:0;
  const path='search.json?q=author_key%3A'+key+'&lang=fr&fields=key,title,author_key,author_name,language,first_publish_year,editions,editions.title,editions.language&limit=100&offset='+start;
  const page=worksPage(name,key,await libraryRequest(path,active),start);
  return rememberAuthor(id,{key,time:Date.now(),next:page.next,works:more?[...old.works,...page.works]:page.works})
 })();
 authorRequests.set(id,job);
 try{return await job}finally{authorRequests.delete(id)}
}

function completionControls(tools,pane,enabled){
 const toggle=action('À compléter',()=>{
  keep8('tree-complete',enabled?'off':'on');render('tree');
  $('content').querySelector('.completionToggle')?.focus({preventScroll:true})
 },'secondary completionToggle');
 toggle.insertAdjacentHTML('afterbegin',icon('book'));
 toggle.setAttribute('aria-pressed',String(enabled));
 toggle.title='Afficher les autres livres de mes auteurs';
 tools.append(toggle);
 if(!enabled)return;
 const info=make('div','archiveInfo'),online=onlineAuthors();
 const description=make('span','',online?'Catalogue intégré et Open Library · Selon les titres référencés':'Bibliographies partielles · Sur cet appareil');
 const option=action(online?'Désactiver la recherche en ligne':'Enrichir en ligne',async()=>{
  if(!online&&!await confirm7('À l’ouverture d’un auteur, son nom sera envoyé à Open Library pour chercher ses autres livres. Les résultats restent sur cet appareil. Tu peux désactiver cette option ici.','Activer'))return;
  keep8('author-online',online?'no':'yes');render()
 },'archiveLink');
 info.append(description,option);pane.append(info)
}
function showOtherBook(b,add){
 if(b.collection){openBook(b);return}
 const d=$('modalBody');d.replaceChildren();$('modalHeading').textContent='Pour compléter';
 const top=make('div','detail'),text=make('div');
 text.append(make('h2','',b.title),make('p','',b.author));
 if(b.genre||b.year)text.append(make('p','muted',[b.genre,b.year].filter(Boolean).join(' · ')));
 top.append(detailCover(b),text);d.append(top);
 if(b.work||b.ref){
  const a=make('a','pgSource',b.work?'Voir sur Open Library':'Voir sur le Projet Gutenberg');
  a.href=b.work?'https://openlibrary.org/works/'+b.work:'https://www.gutenberg.org/ebooks/'+b.ref;
  a.rel='noopener noreferrer';a.target='_blank';d.append(a)
 }
 d.append(action('Ajouter à ma wishlist',()=>add(b,'wish'),'primary'),action('Je le possède',()=>add(b,'owned')));
 $('dialog').showModal();$('dialog').scrollTop=0
}
function addOtherBook(record,to){
 const existing=visibleShelfRC(books).find(b=>same7(record,b));
 if(existing?.collection==='owned'||existing?.collection===to)return false;
 if(existing)existing.collection=to;
 else{
  if(books.length>=3000){notice('La bibliothèque personnelle est pleine.');return false}
  books.unshift(cleanBook({title:record.title,author:record.author,source:record.source||(record.ref?'Projet Gutenberg · '+record.ref:'Bibliographie My Library'),
   genre:record.genre||'',year:record.year||'',collection:to,status:'unread'}))
 }
 save7();
 if($('dialog').open)$('dialog').close();
 notice(to==='wish'?'Ajouté à la wishlist':'Ajouté à la bibliothèque');
 return true
}
function writerBranch(group,el,children,shelf,automatic){
 const name=group.first,id=authorIdentity(name);
 if(!id)return;
 const section=make('section','otherWorks');
 section.setAttribute('aria-label','Autres livres · '+name);
 children.append(section);
 let data=authorArchives.get(id),busy=false,failed=false,limit=5,disposed=false;
 const active=()=>!disposed&&el.isConnected&&el.open&&current==='owned'&&(!libraryPane.hidden||loginPane.classList.contains('validating'));
 const refresh=(record,to)=>{
  if(!addOtherBook(record,to))return;
  if(to==='owned'){render();return}
  // Keep the open branch, its scroll position and any co-author branches in sync.
  shelf.clear();for(const [k,v] of booksByWriter(books))shelf.set(k,v);
  for(const node of el.closest('.authorTree').querySelectorAll('.otherWorks'))node.dispatchEvent(new Event('shelfchange'))
 };
 function paint(){
  const titles=missingWorks(name,shelf,data?.works);
  section.replaceChildren();
  const head=make('div','worksHead');
  head.append(make('h3','','Pour compléter'),make('span','worksCount',String(titles.length)));
  section.append(head);
  for(const b of titles.slice(0,limit)){
   const row=make('div','otherWork'),details=action('',()=>showOtherBook(b,refresh),'treeBook');
   const mark=make('i','branchGlyph');mark.innerHTML=icon('book');
   details.append(mark,make('span','branchTitle',b.title+(b.volume?' · Tome '+b.volume:'')));
   if(b.year)details.append(make('small','branchGenre',b.year));
   const wish=b.collection==='wish';
   const heart=action(wish?'Dans ma wishlist':'Wishlist',()=>wish?openBook(b):refresh(b,'wish'),'workWish');
   heart.insertAdjacentHTML('afterbegin',icon('heart'));heart.classList.toggle('saved',wish);
   heart.title=(wish?'Dans ma wishlist · ':'Ajouter à la wishlist · ')+b.title;
   heart.setAttribute('aria-label',heart.title);
   row.append(details,heart);section.append(row)
  }
  if(titles.length>limit){
   const next=action('Afficher la suite · '+(titles.length-limit),()=>{
    const old=limit;limit+=25;paint();
    section.querySelectorAll('.treeBook')[old]?.focus({preventScroll:true})
   },'archiveLink');
   section.append(next)
  }
  const foot=make('div','worksFoot'),msg=make('span');
  msg.setAttribute('role','status');foot.append(msg);
  if(busy)msg.textContent='Recherche dans Open Library…';
  else if(onlineAuthors()&&failed){
   msg.textContent='Recherche indisponible. Les titres locaux restent accessibles.';
   foot.append(action('Réessayer',()=>load('',!!data?.next),'archiveLink'))
  }else if(onlineAuthors()&&data?.authors?.length){
   msg.textContent='Plusieurs auteurs portent ce nom. Lequel est-ce ?';
   for(const a of data.authors)foot.append(action([a.name,a.dates,a.example||a.key].filter(Boolean).join(' · '),()=>load(a.key),'archiveLink'))
  }else if(onlineAuthors()&&data?.authors?.length===0){
   msg.textContent='Aucun auteur identifié avec certitude sur Open Library.'
  }else if(onlineAuthors()&&!data){
   foot.append(action('Chercher sur Open Library',()=>load(),'archiveLink'))
  }else if(data?.key){
   msg.textContent=titles.length?(onlineAuthors()?'Open Library · Liste indicative':'Open Library · Titres en mémoire'):'Aucun autre titre trouvé dans les références consultées.';
   if(onlineAuthors()&&data.next)foot.append(action('Explorer la suite sur Open Library',()=>load('',true),'archiveLink'))
  }else if(!titles.length)msg.textContent='Aucun autre titre dans le catalogue intégré.';
  if(foot.textContent)section.append(foot)
 }
 async function load(choice='',more=false){
  if(!active()||!onlineAuthors()||busy)return;
  busy=true;failed=false;paint();
  try{data=await lookupWriter(name,data,active,choice,more)}
  catch(e){failed=e.message!=='closed'}
  finally{busy=false;if(!disposed&&section.isConnected)paint()}
 }
 if(!suggestionData.ready())suggestionData.read().then(ok=>{
  if(ok&&!disposed&&section.isConnected)paint()
 });
 section.addEventListener('shelfchange',paint);
 paint();
 cachedAuthor(id).then(found=>{
  if(disposed||!section.isConnected||busy)return;
  if(found&&data!==found){data=found;paint()}
  if(onlineAuthors()&&automatic&&navigator.onLine&&(!data||Date.now()-data.time>archiveMaxAge))load()
 });
 return ()=>{disposed=true}
}

// A first acquisition can be an addition or a move from the wishlist.
let acquiredWriter='';
function trackFirstWriter(before,after){
 if(!before||local8('tree-complete')!=='on')return;
 const prior=new Set(before.filter(b=>b.collection==='owned').flatMap(b=>splitCredits(b.author).map(authorIdentity)));
 for(const b of after){
  if(b.collection!=='owned')continue;
  const fresh=splitCredits(b.author).find(n=>authorIdentity(n)&&!prior.has(authorIdentity(n)));
  if(fresh){
   acquiredWriter=norm(treeName(fresh).first);
   folderState.set('owned|'+acquiredWriter,true);return
  }
 }
}
