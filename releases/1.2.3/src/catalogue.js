function go(id){
 if(id==='stats'&&current==='stats'&&section8==='soul')section8='reading';
 if(id==='add'){
  if(current==='add')return;
  last=current;current=id;changeNav(id);openAdd(last==='manga'?{genre:'Manga'}:{});return;
 }
 last=current;current=id;filter7='all';$('search').value='';changeNav(id);render('main');window.scrollTo(0,0);
}
function cover(b){
 const picture=displayPicture(b),c=plate(b);retryJackets.set(c,b);
 if(!picture){watchJacket(b,c);return c}
 const img=make('img');img.alt='Couverture de '+b.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
 img.onerror=()=>{failedJackets.add(picture);forgetBadCover(picture);img.remove();watchJacket(b,c)};
 img.onload=()=>{if(img.naturalWidth<16)img.onerror();else c.title='Couverture de '+b.title};
 setJacketImage(img,picture);c.append(img);return c
}
// Keep the cover on the detail page small until the user opens it.
function detailCover(b){
 const thumb=cover(b);
 const trigger=action('',()=>enlargeCover(thumb,b),'coverTrigger');
 trigger.setAttribute('aria-label','Agrandir la couverture de '+b.title);
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.setAttribute('aria-controls','coverViewer');
 trigger.title='Agrandir la couverture';
 trigger.innerHTML=icon('enlargeView');
 trigger.prepend(thumb);
 return trigger
}
function enlargeCover(thumb,b){
 const viewer=$('coverViewer'),stage=$('coverStage');
 if(viewer.open)return;
 // A native close event may still be queued when another cover opens.
 viewer.stopCover?.();
 viewer.setAttribute('aria-label','Couverture de '+b.title);
 const close=()=>viewer.close();
 $('coverExit').onclick=stage.onclick=close;
 const art=plate(b);
 let active=true,source='',cancel=null;
 function place(node,w,h){
  viewer.style.setProperty('--cover-limit',Math.max(180,Math.round(w*1.15))+'px');
  viewer.style.setProperty('--cover-ratio',String(w/h));
  stage.replaceChildren(node)
 }
 // Each illustration occupies one cell of the offline 4 x 4 sheet.
 place(art,256,384);
 function load(src){
  return new Promise(resolve=>{
   const image=new Image();
   image.alt='Couverture de '+b.title;image.referrerPolicy='no-referrer';image.decoding='async';
   function finish(ok){
    clearTimeout(timer);image.onload=image.onerror=cancel=null;
    if(!ok)image.removeAttribute('src');
    resolve(ok?image:null)
   }
   const timer=setTimeout(()=>finish(false),6500);
   cancel=()=>finish(false);
   image.onload=()=>finish(true);image.onerror=()=>finish(false);image.src=src
  })
 }
 async function improve(src,w,h){
  const live=()=>active&&viewer.open&&source===src;
  const local=src.startsWith('data:')&&b.cover===src&&!storedCovers.includes(src);
  const candidates=local?[]:largeJacketSources(b,src);
  if(!local&&!candidates.length)return;
  stage.setAttribute('aria-busy','true');
  let objectUrl;
  try{
   if(local){
    const blob=await localJacket(b.id,src);
    if(!blob||!live())return;
    objectUrl=URL.createObjectURL(blob);candidates.push(objectUrl)
   }
   for(const url of candidates){
    const allowed=()=>live()&&(!url.startsWith('https:')||coverMode==='on');
    if(!allowed())return;
    const image=await load(url);
    if(!allowed())return;
    if(!image){if(!local)forgetBadCover(url);continue}
    const width=image.naturalWidth,height=image.naturalHeight;
    // Ignore empty responses, smaller variants and unrelated placeholder art.
    if(width<=w||height<=h||Math.abs(width*h/(height*w)-1)>.2)continue;
    place(image,width,height);return
   }
  }finally{
   if(objectUrl)URL.revokeObjectURL(objectUrl);
   if(live())stage.removeAttribute('aria-busy')
  }
 }
 function display(){
  const photo=thumb.querySelector('img');
  if(!active||!photo||photo.naturalWidth<16||!photo.naturalHeight)return;
  const src=photo.currentSrc||photo.src;
  if(!src||src===source)return;
  cancel?.();source=src;stage.removeAttribute('aria-busy');
  const image=photo.cloneNode(false);
  image.loading='eager';image.alt=photo.alt;
  image.onerror=()=>{if(active&&stage.firstChild===image)place(art,256,384)};
  place(image,photo.naturalWidth,photo.naturalHeight);
  improve(src,photo.naturalWidth,photo.naturalHeight).catch(()=>{})
 }
 const observer=new MutationObserver(display),parent=thumb.closest('dialog');
 function cleanup(){
  active=false;cancel?.();observer.disconnect();
  stage.removeAttribute('aria-busy');
  thumb.removeEventListener('load',display,true);
  parent?.removeEventListener('close',close);
  viewer.removeEventListener('close',onClose);
  viewer.stopCover=null
 }
 function onClose(){
  if(viewer.open)return;
  cleanup();
  setTimeout(()=>{if(!viewer.open)stage.replaceChildren()},200)
 }
 viewer.stopCover=cleanup;
 observer.observe(thumb,{childList:true});
 thumb.addEventListener('load',display,true);
 parent?.addEventListener('close',close);
 viewer.addEventListener('close',onClose);
 viewer.showModal();display()
}
function action(txt,fn,cls='secondary'){const b=make('button',cls,txt);b.type='button';b.onclick=fn;return b}
const isReading=b=>b.collection==='owned'&&b.status==='reading';
const reading=()=>books.filter(isReading);
function card(b){
 const button=make('button','book'),text=make('div');
 if(b.favorite)text.append(make('span','faved','♥'));
 text.append(make('strong','',b.title),make('small','',b.author));
 const state=activeLoan(b)?'Prêté à '+activeLoan(b).who:b.status==='read'?'Terminé'+(b.rating?' · '+b.rating+'/5':''):isReading(b)?'Page '+b.page+(b.pages?' / '+b.pages:''):status7[b.status];
 text.append(make('span','action',b.uncertain?'À vérifier':b.collection==='owned'?b.status==='unknown'?(b.genre||'Voir la fiche'):state:b.genre||b.publisher||'Voir la fiche'));
 if(isReading(b)&&b.pages)text.append(progress(b.page,b.pages));
 button.append(cover(b),text);button.onclick=()=>openBook(b);return button;
}
function librarySections(){
 const row=make('div','librarySections');
 row.setAttribute('role','group');row.setAttribute('aria-label','Contenu de la bibliothèque');
 const chosen=current==='manga'?'manga':shelfKind;
 for(const [key,name] of [['all','Tous'],['books','Livres'],['manga','Mangas']]){
  const btn=action(name,()=>{
   if(key==='manga'){go('manga');return}
   shelfKind=key;
   if(current!=='owned')return go('owned');
   filter7='all';render('results',btn)
  });
  btn.setAttribute('aria-pressed',String(key===chosen));row.append(btn)
 }
 return row
}
function libraryList(entries,kind){
 return kind==='books'?entries.filter(b=>!isManga(b)):entries
}
function filters7(container,personal){
 const toolbar=make('div','filters'),pills=make('div','pills'),select=make('select','select');
 if(current==='owned')toolbar.append(librarySections());
 const options=current==='owned'?[['reading','En cours'],['unread','À lire'],['read','Terminés'],['favorite','Favoris'],['uncertain','À vérifier · '+personal.filter(b=>b.uncertain).length]]:[['all','Tous'],['favorite','Favoris'],['uncertain','À vérifier · '+personal.filter(b=>b.uncertain).length]];
 for(const [k,name]of options){
  const btn=action(name,()=>{if(filter7===k&&current!=='owned')return;filter7=filter7===k?'all':k;render('results',btn)});btn.setAttribute('aria-pressed',String(filter7===k));btn.dataset.filter=k;pills.append(btn);
 }
 select.id='sort7';select.setAttribute('aria-label','Trier les livres');
 for(const [k,name]of [['latest',current==='suggestion'?'Recommandés':'Ajouts récents'],['title','Titre A–Z'],['author','Auteur A–Z'],['rating','Mieux notés']])select.append(new Option(name,k));
 select.value=sort7;select.onchange=()=>{sort7=select.value;render('results')};
 const menu=make('select','select');menu.id='filter7';menu.setAttribute('aria-label','Filtrer les livres');
 if(current==='owned')menu.append(new Option('Tous les statuts','all'));
 for(const [k,name]of options)menu.append(new Option(k==='all'?'Tous les livres':name,k));
 menu.value=filter7;menu.classList.toggle('filtered',filter7!=='all');menu.onchange=()=>{filter7=menu.value;render('results')};
 if(current==='suggestion'&&sourceRC==='ai')toolbar.classList.add('onlyFeed');else toolbar.append(pills,menu);if(view8!=='tree')toolbar.append(select);else toolbar.classList.add('byAuthor');toolbar.append(views8());container.append(toolbar);
}
let searchIndex8=new WeakMap();
function searchText8(b){
 if(b.searchRC)return b.searchRC;
 let text=searchIndex8.get(b);
 if(!text){text=norm([b.title,b.author,b.isbn,b.genre,b.edition,b.series,b.volume,b.publisher,b.notes,b.summary,...b.quotes.map(q=>q.text),...b.loans.map(l=>l.who)].join(' '));searchIndex8.set(b,text)}
 return text
}
function render(animate=false,control){
 if(current==='add')return;
 const focus=control?.matches(':focus-visible');
 drawCatalogue();
 if(animate)uiMotion?.catalogue(animate,control,focus)
}
function drawCatalogue(){
 clearTimeout(searchClock8);
 const query=norm($('search').value);
 visibleJackets?.disconnect();autoCoverQueue.length=0;
 const container=$('content');container.replaceChildren();
 if(current==='manga')return drawMangas(container,query);
 if(rankingUnavailable&&(current==='suggestion'||query)){
  const warn=make('div','jacketNudge','Catalogue des suggestions indisponible. Tes livres restent accessibles.');
  warn.append(action('Réessayer',()=>{releaseRanking();render()}));container.append(warn)
 }
 $('heading').textContent=query?'Recherche':tabs.find(t=>t[0]===current)[3];
 if(query){
  const words=query.split(' '),code=query.replace(/\s/g,''),isCode=/^\d{6,}$/.test(code);
  const hits=[...visibleShelfRC(books),...visibleFeed()].filter(b=>{
   const haystack=searchText8(b);
   return words.every(w=>haystack.includes(w))||(isCode&&b.isbn&&canonical(b.isbn).includes(code));
  });
  $('count').textContent=quantity(hits.length,'résultat');
  if(hits.length)container.append(views8());
  for(const [id,label] of Object.entries(group)){
   const m=hits.filter(b=>b.collection===id);if(!m.length)continue;
   container.append(make('h3','group-title',label+' · '+m.length));grid(m,container)
  }
  const audioHits=listens.filter(a=>{const s=norm([a.title,a.author,a.narrator].join(' '));return words.every(w=>s.includes(w))});
  if(audioHits.length){
   container.prepend(make('h3','group-title','Livres audio · '+audioHits.length));
   const audioBox=make('div','audioHits');container.firstElementChild.after(audioBox);
   pageSlice8(audioBox,audioHits,rows=>rows.forEach(a=>audioBox.append(action(a.title+' · '+a.author,()=>listenForm(a),'secondary audibleYear'))),7);
   $('count').textContent=quantity(hits.length+audioHits.length,'résultat')
  }
  if(!feedCache)container.append(make('p','muted','Recherche dans les recommandations…'));
  if(!hits.length&&!audioHits.length&&feedCache){
   const el=make('div','empty','Aucun livre trouvé dans tes trois listes.');
   el.append(action('Chercher un livre à ajouter',()=>{const q=$('search').value;go('add');$('q7').value=q}));container.append(el);
  }
 }else if(current==='stats')journal(container);
 else{
  const personal=current==='owned'?libraryList(books.filter(b=>b.collection==='owned'),shelfKind):visibleShelfRC(books).filter(b=>b.collection===current);
  if(current==='suggestion'&&!feedCache){
   prepareRanking();$('count').textContent='Sélection en cours…';
   const wait=make('p','muted','Préparation des recommandations…');wait.setAttribute('role','status');container.append(wait);return
  }
  const list=current==='suggestion'?discoveryPanel(container,personal,feedCache):personal;
  const items=list.filter(b=>filter7==='all'||(filter7==='uncertain'?!!b.uncertain:filter7==='favorite'?b.favorite:filter7==='unread'?['unread','unknown'].includes(b.status):b.status===filter7));
  if(sort7!=='latest')items.sort((a,b)=>sort7==='rating'?b.rating-a.rating:treeCollator.compare(a[sort7]||'￿',b[sort7]||'￿'));
  $('count').textContent=quantity(items.length,current==='owned'&&shelfKind==='all'?'ouvrage':'livre')+(list.length===items.length?'':' sur '+list.length);
  if(current==='owned')loanReminder(container);
  if(current==='owned'&&reading().length){
   const sec=make('div','shortcut'),txt=make('div');
   txt.append(make('h3','','Mes lectures en cours'),make('p','',quantity(reading().length,'livre')+' à reprendre'));
   sec.append(txt,action('Mon carnet',()=>{section8='reading';go('stats')}));container.append(sec);
  }
  if(list.length||current==='owned')filters7(container,personal);
  if(current==='owned'&&coverMode==='ask'&&filter7==='all'&&list.some(needsPicture)){
   const banner=make('div','jacketNudge');
   banner.append(make('span','','Afficher les couvertures des éditeurs quand elles sont disponibles ?'),action('Régler les couvertures',askCovers));
   const close=action('×',()=>{coverMode='off';keep8('edition-images','off');banner.remove()});
   close.setAttribute('aria-label','Masquer cette proposition');banner.append(close);container.append(banner)
  }
  if(filter7==='uncertain')return reviewList(items,container);
  grid(items,container)
 }
}
function grid(list,container){
 if(!list.length){
  if(current==='suggestion'&&filter7==='all'){
   const empty=make('div','empty','Aucune suggestion pour cette sélection.');empty.append(action('Tout afficher',()=>{sourceRC='all';genreRC='';render('results')}));container.append(empty);return
  }
  const msg=make('div','empty',filter7==='all'?'Cette liste est vide.':'Aucun livre avec ce filtre.');
  msg.append(filter7==='all'?action('Ajouter un livre',()=>go('add')):action('Tout afficher',()=>{filter7='all';render('results')}));
  container.append(msg);return;
 }
 if(view8==='tree')return authorTree(list,container);
 if(view8==='gallery')return jacketGallery(list,container);
 const compact=view8==='compact',g=make('div',compact?'compactList8':'bookgrid');container.append(g);
 pageSlice8(container,list,chunk=>{const frag=document.createDocumentFragment();for(const b of chunk)frag.append(compact?compact8(b):card(b));g.append(frag)},compact?75:42)
}
function notice(s){
 const toast=$('toast');clearTimeout(toastTimer);toast.hidden=false;toast.textContent=s;
 const undo=typeof recentUndo==='function'&&recentUndo();
 if(undo)toast.append(action('Annuler',()=>undoEdit(undo),'undoLink'));
 toastTimer=setTimeout(()=>toast.hidden=true,undo?5500:3000)
}
function move(b,to,verb='Livre déplacé'){
 if(activeLoan(b)&&to!=='owned'){alert('Note le retour de ce livre avant de le déplacer.');return}
 b.collection=to;
 if(to==='suggestion'){
  sourceRC='saved';
  if(genreRC!==b.genre)genreRC=''
 }
 save7();
 if($('dialog').open)$('dialog').close();
 go(to==='owned'&&isManga(b)?'manga':to);notice(verb+' · '+group[to])
}
function progress(b,max){const track=make('div','progress'),fill=make('span');fill.style.width=Math.max(0,Math.min(100,max?b/max*100:0))+'%';track.append(fill);return track}
