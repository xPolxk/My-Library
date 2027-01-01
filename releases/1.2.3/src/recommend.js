// Bibliographic records stay out of user snapshots until explicitly saved.
// Rank locally by TF-IDF similarity to the user's reading profile.
const referencesRC=__SUGGESTIONS__;
let sourceRC='all',genreRC='',surpriseRC=0;
function discoverRC(){
 if(!feedCache)feedCache=makeRecommendations(books,dismissedRC);
 return feedCache
}
function askForPicks(question){
 const q=norm(question);
 if(!/suggestion|recommand|propose|decouvrir|suggere|conseille|que lire/.test(q))return null;
 if(!/manga|nouveau|nouvelle|decouvrir|suggestion|recommand|suggere/.test(q))return null;
 if(/mes livres|deja|possede|ma bibliotheque/.test(q))return null;
 const matches=discoverRC().filter(b=>q.includes('manga')?b.genre==='Manga':true);
 const genre=matches.find(b=>q.split(' ').some(word=>norm(b.genre)===word||norm(b.genre)+'s'===word))?.genre;
 const authorMatches=matches.filter(b=>norm(b.author).length>=4&&(' '+q+' ').includes(' '+norm(b.author)+' '));
 const picks=(authorMatches.length?authorMatches:genre?matches.filter(b=>b.genre===genre):matches).slice(0,5);
 return {text:'Voici ma sélection parmi les titres que tu n’as pas encore.',items:picks,meta:b=>b.genre}
}
function discoveryPanel(container,personal,feed){
 const row=make('div','discoveryPanel'),controls=make('div','sourceChoice'),genre=make('select','select');
 controls.setAttribute('role','group');controls.setAttribute('aria-label','Provenance des suggestions');
 for(const [key,name] of [['all','Toutes'],['ai','Pour toi · '+feed.length.toLocaleString('fr-FR')],['saved','Enregistrées · '+personal.length]]){
  const button=action(name,()=>{if(sourceRC===key&&filter7==='all'&&!genreRC)return;sourceRC=key;filter7='all';genreRC='';render('results',button)});
  button.setAttribute('aria-pressed',String(sourceRC===key));controls.append(button)
 }
 genre.setAttribute('aria-label','Genre des suggestions');
 genre.append(new Option('Tous les genres',''));
 const genres=new Set([...feed,...personal].map(b=>b.genre).filter(Boolean));
 for(const name of [...genres].sort((a,b)=>a.localeCompare(b,'fr')))genre.append(new Option(name,name));
 if(!genres.has(genreRC))genreRC='';
 genre.value=genreRC;genre.onchange=()=>{genreRC=genre.value;filter7='all';render('results')};
 const eligible=feed.filter(b=>!genreRC||b.genre===genreRC);
 const pick=action('Surprends-moi',()=>{
  const favourites=eligible.slice(0,Math.min(40,eligible.length));if(!favourites.length)return;
  surpriseRC=(surpriseRC+1+Math.floor(Math.random()*Math.max(1,favourites.length-1)))%favourites.length;
  openDiscovery(favourites[surpriseRC]);
 });
 pick.disabled=!eligible.length;pick.hidden=sourceRC==='saved';
 const options=make('div','discoverTools');
 options.append(genre,pick);row.append(controls,options);
 const info=make('details','recommendInfo');
 info.append(make('summary','','Comment sont choisies les suggestions ?'),make('p','','Le classement est calculé sur cet appareil à partir des auteurs, des genres, des titres, de tes favoris et de tes notes. La sélection associe livres et mangas à des références du catalogue du Projet Gutenberg. Tes lectures restent privées.'));
 if(dismissedRC.length)info.append(action('Réafficher les titres masqués ('+dismissedRC.length+')',()=>{dismissedRC=[];save7('Suggestions réinitialisées');render()}));
 row.append(info);container.append(row);
 const list=sourceRC==='saved'?personal:sourceRC==='ai'?feed:[...feed.slice(0,12),...personal,...feed.slice(12)];
 return list.filter(b=>!genreRC||b.genre===genreRC)
}
function openDiscovery(b){
 const d=$('modalBody');d.replaceChildren();$('modalHeading').textContent='Suggestion pour toi';
 const top=make('div','detail'),meta=make('div');meta.append(make('h2','',b.title),make('p','',b.author),make('p','muted',b.genre));
 top.append(detailCover(b),meta);d.append(top,make('p','reasonRC',b.reason));
 if(coverHint(b))d.append(make('p','muted editionCredit',coverHint(b)));
 const save=to=>{
  const duplicate=visibleShelfRC(books).find(x=>same7(x,b));
  if(duplicate){openBook(duplicate);return}
  if(books.length>=3000){notice('La bibliothèque personnelle est pleine.');return}
  saveNew({title:b.title,author:b.author,genre:b.genre,source:b.ref?'Projet Gutenberg · '+b.ref:'Sélection My Library',status:'unread'},to)
 };
 d.append(action('Ajouter à ma wishlist',()=>save('wish'),'primary'));
 const tools=make('div','studioFooter');
 tools.append(action('Je le possède',()=>save('owned')),action('Garder dans mes suggestions',()=>save('suggestion')));
 const skip=action('Pas pour moi',()=>{
  if(!dismissedRC.includes(b.id))dismissedRC.push(b.id);
  save7('Suggestion masquée');$('dialog').close();render();notice('Suggestion masquée')
 });
 d.append(tools,skip);
 if(b.ref){
  const link=make('a','pgSource','Voir la référence sur le Projet Gutenberg');
  link.href='https://www.gutenberg.org/ebooks/'+b.ref;link.target='_blank';link.rel='noopener noreferrer';d.append(link)
 }
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0
}
