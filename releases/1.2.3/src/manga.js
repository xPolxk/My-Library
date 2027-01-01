// A template describes an edition, never an acquisition. The only source
// for owned volumes is the normal book list, including in offline mode.
const pastelSeries={series:'Dragon Ball',author:'Akira Toriyama',edition:'Glénat · Pastel',seriesSize:42};
const isPastel=b=>mangaSeriesKey(b)===mangaSeriesKey(pastelSeries);
const mangaConditions=b=>[b.condition||'',...(b.extraCopies||[])];
const wornManga=b=>mangaConditions(b).some(value=>mangaStates.slice(-2).includes(value));
function mangaConditionSelect(value,name){
 const select=make('select','select mangaState');
 select.setAttribute('aria-label',name);
 select.append(new Option('État à préciser',''));
 for(const label of mangaStates)select.append(new Option(label,label));
 select.value=value||'';
 return select
}
function mangaGroups(records){
 const groups=new Map();
 for(const b of records){
  if(!isManga(b)||b.collection!=='owned')continue;
  const key=mangaSeriesKey(b);
  if(!groups.has(key))groups.set(key,{series:b.series||b.title,author:b.author,edition:b.edition||'',seriesSize:0,items:[],volumes:new Set()});
  const group=groups.get(key);
  group.items.push(b);
  if(b.volume){
   group.volumes.add(b.volume);
   group.seriesSize=Math.max(group.seriesSize,b.seriesSize||0)
  }
 }
 for(const g of groups.values()){
  g.items.sort((a,b)=>(a.volume||0)-(b.volume||0));
  const top=g.items.at(-1)?.volume||0;
  if(top&&isPastel(g))g.seriesSize=pastelSeries.seriesSize;
  if(top>g.seriesSize)g.seriesSize=0;
  g.gaps=[];
  for(let n=1;n<=(g.seriesSize||top);n++)if(!g.volumes.has(n))g.gaps.push(n)
 }
 return [...groups.values()].sort((a,b)=>treeCollator.compare(a.series,b.series)||treeCollator.compare(a.edition,b.edition))
}
function mangaMatches(b,filter,query){
 if(filter==='worn'&&!wornManga(b)||filter==='ungraded'&&mangaConditions(b).every(Boolean))return false;
 const text=norm([b.title,b.author,b.series,b.volume&&'tome '+b.volume,b.edition,b.publisher,b.isbn,...mangaConditions(b)].join(' '));
 return !query||query.split(' ').every(w=>text.includes(w))
}
function mangaSpines(){
 const art=make('div','mangaSpines');art.setAttribute('aria-hidden','true');
 for(const [number,color,h] of [['01','#e9ad8b',84],['02','#9bc4bc',96],['03','#e6ce89',90],['04','#a7bbd9',100],['05','#c9afd2',88]]){
  const spine=make('i');spine.style.setProperty('--tint',color);spine.style.height=h+'%';
  spine.append(make('b','',number),make('span','','MANGA'),make('em'));art.append(spine)
 }
 return art
}
function drawMangas(container,query){
 const all=books.filter(b=>b.collection==='owned'&&isManga(b)),groups=mangaGroups(all);
 $('heading').textContent='Mes mangas';
 const copies=all.reduce((total,b)=>total+(b.extraCopies?.length||0),0);
 $('count').textContent=quantity(all.length,'manga')+(copies?' · '+quantity(all.length+copies,'exemplaire'):'')+' · '+quantity(groups.filter(g=>g.volumes.size).length,'série');
 const header=make('div','mangaBar'),filters=make('div','mangaFilters'),add=make('div','mangaTools');
 for(const [key,name] of [['all','Tous'],['worn','Abîmés'],['ungraded','État à préciser']]){
  const n=all.filter(b=>mangaMatches(b,key,'')).length;
  const button=action(name+' · '+n,()=>{filter7=key;render('results',button)});
  button.setAttribute('aria-pressed',String(filter7===key));filters.append(button)
 }
 if(all.length)add.append(action('Compléter les fiches',()=>mangaReviewDialog(all),'secondary completeManga'));
 add.append(action('Ajouter un manga',()=>editor7(null,{genre:'Manga',collection:'owned'})),
  action('+ Ajouter une série',()=>mangaBatch({}),'primary mini'));
 header.append(librarySections());
 if(all.length)header.append(filters);
 header.append(add);container.append(header);
 if(!all.length&&!query){
  const tile=make('section','journal-card mangaIntro'),copy=make('div');
  copy.append(make('span','mangaKicker','Série prête à compléter'),make('h2','','Dragon Ball'),
    make('p','','Akira Toriyama · Glénat · Édition Pastel'),
    make('p','muted','Choisis tes exemplaires parmi les 42 tomes et précise leur état à ton rythme.'),
    action('Choisir mes tomes',()=>mangaBatch(pastelSeries),'primary mini'));
  tile.append(copy,mangaSpines());container.append(tile);return
 }
 let shown=0;
 for(const g of groups){
  const items=g.items.filter(b=>mangaMatches(b,filter7,query));
  if(!items.length)continue;
  shown++;
  const tile=make('section','journal-card mangaGroup'),head=make('div','mangaHead'),copy=make('div');
  const label=g.volumes.size?(g.seriesSize?g.volumes.size+' / '+g.seriesSize+' tomes':quantity(g.volumes.size,'tome')):'Volume unique';
  copy.append(make('span','mangaKicker',label),make('h2','',g.series),make('p','muted',[g.author,g.edition].filter(Boolean).join(' · ')));
  head.append(copy);
  if(g.volumes.size){
   if(!g.seriesSize||g.gaps.length)head.append(action('+ Tomes',()=>mangaBatch(g)));
   else head.append(make('span','mangaDone','Série complète'))
  }
  const panel=make('div','mangaFold'),body=make('div','mangaBody');
  panel.append(body);
  if(g.volumes.size){
   const key='manga-fold-'+jacketId({title:mangaSeriesKey(g),author:g.author});
   const toggle=action('',()=>show(toggle.getAttribute('aria-expanded')!=='true',true),'secondary seriesToggle');
   toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
   panel.id='manga-panel-'+shown;
   toggle.setAttribute('aria-controls',panel.id);
   function show(expanded,remember){
    toggle.setAttribute('aria-label',(expanded?'Replier ':'Déplier ')+g.series);
    toggle.setAttribute('aria-expanded',String(expanded));
    panel.inert=!expanded;
    panel.classList.toggle('folded',!expanded);
    if(remember)keep8(key,expanded?'open':'closed')
   }
   show(!!query||filter7!=='all'||local8(key)!=='closed',false);
   head.append(toggle)
  }
  tile.append(head);
  if(g.seriesSize)tile.append(progress(g.volumes.size,g.seriesSize));
  if(g.gaps.length){
   const gaps=make('div','mangaGaps');
   gaps.append(make('span','muted',g.seriesSize?'À compléter':'Manquants entre les tomes'));
   for(const n of g.gaps.slice(0,8)){
    const gap=action(String(n),()=>mangaBatch(g,n),'mangaGap');
    gap.setAttribute('aria-label','Compléter '+g.series+' · tome '+n);gaps.append(gap)
   }
   if(g.gaps.length>8)gaps.append(action('+'+(g.gaps.length-8),()=>mangaBatch(g),'mangaGap'));
   body.append(gaps)
  }
  const list=make('div','mangaRows');
  for(const book of items){
   const row=make('div','mangaRow'),details=make('div');
   const open=action('',()=>openBook(book),'mangaOpen');
   const title=book.volume?'Tome '+book.volume:book.title;
   const note=book.volume&&norm(book.title)!==norm(g.series+' Tome '+book.volume)?book.title:pastelRecord(book)?.part;
   details.append(make('strong','',title),make('small','muted',note||status7[book.status]));
   open.setAttribute('aria-label','Ouvrir '+g.series+' · '+title);
   open.append(cover(book),details);
   const state=mangaConditionSelect(book.condition,(book.extraCopies?.length?'État du premier exemplaire de ':'État de ')+book.title);
   state.classList.toggle('worn',wornManga(book));
   state.onchange=()=>{
    if(!books.includes(book))return render();
    if(state.value)book.condition=state.value;else delete book.condition;
    save7();render();notice('État enregistré · '+book.title)
   };
   const copies=action(book.extraCopies?.length?'× '+(1+book.extraCopies.length):'+',()=>manageMangaCopies(book),'secondary moreCopies');
   const detail=book.extraCopies?.length?quantity(book.extraCopies.length+1,'exemplaire'):'Ajouter un exemplaire';
   copies.setAttribute('aria-label',detail+' · '+book.title);copies.title=detail;
   if(book.extraCopies?.length){
    details.append(make('small','muted',quantity(1+book.extraCopies.length,'exemplaire')));
    if(book.extraCopies.some(c=>mangaStates.slice(-2).includes(c)))details.append(make('small','muted','Double abîmé'))
   }
   row.append(open,state,copies);list.append(row)
  }
  body.append(list);tile.append(panel);container.append(tile)
 }
 if(!shown){
  const empty=make('div','empty',query?'Aucun manga ne correspond à ta recherche.':filter7==='worn'?'Aucun exemplaire signalé comme abîmé.':'Tous tes exemplaires ont un état.');
  empty.append(action('Tout afficher',()=>go('manga')));container.append(empty)
 }
 if(!groups.some(g=>g.volumes.size&&isPastel(g))&&!query&&filter7==='all')container.append(action('Dragon Ball · Édition Pastel',()=>mangaBatch(pastelSeries),'secondary mangaShortcut'))
}
function parseMangaVolumes(raw,total){
 const numbers=new Set();
 if(!raw.trim())return [];
 for(const token of raw.trim().replace(/\s*[-–—]\s*/g,'-').split(/[,;\s]+/)){
  if(!token)continue;
  const match=token.match(/^(\d{1,4})(?:-(\d{1,4}))?$/);
  if(!match)throw Error('Indique des numéros ou des plages, par exemple 1, 3, 5-8.');
  const from=+match[1],to=+(match[2]||match[1]);
  if(!from||to<from||to>(total||9999))throw Error('Vérifie les numéros de tomes et le total de la série.');
  if(to-from>=100)throw Error('Choisis au maximum 100 tomes à la fois.');
  for(let n=from;n<=to;n++)numbers.add(n);
  if(numbers.size>100)throw Error('Choisis au maximum 100 tomes à la fois.')
 }
 return [...numbers].sort((a,b)=>a-b)
}
// Prepare the entire selection before changing anything. Updates from a
// wishlist preserve the same id, cover, notes, loans and reading sessions.
function planMangaBatch(records,series,numbers,conditions){
 const add=[],promote=[],skipped=[];
 const index=new Map();
 for(const b of records){
  const key=mangaVolumeKey(b);
  if(key&&(!index.has(key)||b.collection==='owned'||(index.get(key).collection==='suggestion'&&b.collection==='wish')))index.set(key,b)
 }
 for(const n of new Set(numbers)){
  const next=cleanBook({...series,genre:'Manga',volume:n,title:series.series+' · Tome '+n,author:series.author,condition:conditions.get(n),status:'unread',collection:'owned'});
  if(typeof mangaNotice==='function')Object.assign(next,missingMangaFields(next,mangaNotice(next)));
  const existing=index.get(mangaVolumeKey(next))||records.find(b=>same7(b,next,true));
  if(existing?.collection==='owned'){skipped.push(n);continue}
  if(existing)promote.push({existing,next});else add.push(next)
 }
 if(records.length+add.length>3000)throw Error('La limite de 3 000 fiches serait dépassée.');
 return {add,promote,skipped}
}
function applyMangaBatch(plan){
 for(const {existing,next} of plan.promote){
  Object.assign(existing,{collection:'owned',series:next.series,volume:next.volume,genre:'Manga'});
  if(next.seriesSize)existing.seriesSize=next.seriesSize;
  if(next.edition)existing.edition=next.edition;
  if(next.condition)existing.condition=next.condition;
  if(typeof mangaNotice==='function')Object.assign(existing,missingMangaFields(existing,mangaNotice(existing)));
  if(existing.status==='unknown')existing.status='unread'
 }
 books.unshift(...plan.add);
 save7()
}
function mangaBatch(preset,initial){
 const dialog=$('dialog'),root=$('modalBody'),form=make('form','edit-form mangaBatch');
 const fixed=!!preset.series;
 const controls={},conditions=new Map();
 function field(name,label,value='',max=150){
  const element=make('input'),wrap=make('label','',label);
  element.name=name;element.value=value||'';element.maxLength=max;
  element.setAttribute('aria-label',label);
  controls[name]=element;wrap.append(element);return wrap
 }
 const series=field('series','Série',preset.series),author=field('author','Auteur',preset.author,500),
  edition=field('edition','Édition',preset.edition,250),size=field('seriesSize','Nombre de tomes',preset.seriesSize,4);
 controls.seriesSize.type='number';controls.seriesSize.min='1';controls.seriesSize.max='9999';
 controls.seriesSize.placeholder='Facultatif';controls.seriesSize.inputMode='numeric';
 const volumes=field('volumes','Numéros des tomes',initial,600);
 controls.volumes.placeholder='Ex. 1, 3, 5-8';
 $('modalHeading').textContent=fixed?'Choisir mes tomes':'Ajouter une série';
 root.replaceChildren(form);
 if(fixed){
  const heading=make('div','mangaSummary');
  heading.append(make('strong','',preset.series),make('span','muted',[preset.author,preset.edition,preset.seriesSize&&preset.seriesSize+' tomes'].filter(Boolean).join(' · ')));
  form.append(heading)
 }else{
  controls.series.required=controls.author.required=true;
  const pair=make('div','pair7');pair.append(edition,size);
  const finder=make('div','seriesSearch');
  controls.series.placeholder='Nom de la série ou ISBN';
  form.append(series,finder,author,pair);
  const tip=make('small','muted searchTip','Recherche automatique dans ton catalogue, Google Books et Open Library.');
  finder.before(tip);
  mangaFinder(controls.series,finder,true,row=>{
   controls.series.value=row.series;
   controls.author.value=row.author;
   controls.edition.value=row.edition||'';
   controls.seriesSize.value=row.seriesSize||'';
   if(row.volume&&!controls.volumes.value)controls.volumes.value=row.volume;
   tip.textContent='Série sélectionnée · '+row.series;
   update();controls.volumes.focus({preventScroll:true})
  })
 }
 const numbered=fixed&&preset.seriesSize>0&&preset.seriesSize<=60;
 const summary=make('p','muted mangaHint'),grid=make('div','mangaNumbers'),list=make('div','mangaSelection');
 const error=make('div','formError'),submit=make('button','primary','Ajouter à ma bibliothèque');
 error.setAttribute('role','alert');summary.setAttribute('aria-live','polite');submit.type='submit';
 const selected=new Set(initial?[initial]:[]);
 const existing=new Set(books.filter(b=>isManga(b)&&b.collection==='owned'&&mangaSeriesKey(b)===mangaSeriesKey(preset)).map(b=>b.volume));
 function numbers(){
  return numbered?[...selected].sort((a,b)=>a-b):parseMangaVolumes(controls.volumes.value,+controls.seriesSize.value)
 }
 function update(){
  error.textContent='';list.replaceChildren();
  let ns;
  try{ns=numbers()}catch(e){error.textContent=e.message;summary.textContent='';submit.disabled=true;return}
  const picked=ns.filter(n=>!fixed||!existing.has(n));
  summary.textContent=(picked.length?quantity(picked.length,'tome sélectionné','tomes sélectionnés')+' · État facultatif':
   numbered?'Touche les numéros que tu possèdes.':'Choisis les tomes que tu possèdes.')+
   (fixed&&existing.size?' Déjà dans ta bibliothèque · '+existing.size:'');
  submit.disabled=!picked.length;
  submit.textContent=picked.length?'Ajouter '+quantity(picked.length,'tome'):'Ajouter à ma bibliothèque';
  for(const n of picked){
   const label=make('label','mangaSelectRow','Tome '+n),condition=mangaConditionSelect(conditions.get(n),'État du tome '+n);
   condition.onchange=()=>conditions.set(n,condition.value);
   label.append(condition);list.append(label)
  }
 }
 if(numbered){
  grid.setAttribute('role','group');grid.setAttribute('aria-label','Tomes à ajouter');
  for(let n=1;n<=preset.seriesSize;n++){
   const have=existing.has(n);
   const button=action(String(n),()=>{
    if(selected.has(n))selected.delete(n);else selected.add(n);
    button.setAttribute('aria-pressed',String(selected.has(n)));update()
   },'mangaNumber');
   button.disabled=have;
   button.setAttribute('aria-label','Tome '+n+(have?' déjà possédé':''));
   button.setAttribute('aria-pressed',String(selected.has(n)));
   grid.append(button)
  }
  form.append(grid)
 }else{
  controls.volumes.addEventListener('input',update);controls.seriesSize.addEventListener('input',update);
  form.append(volumes)
 }
 form.append(summary,list,error,submit);
 backdropDismiss.watchForm(form);
 if(numbered)backdropDismiss.guard(form,()=>selected.size>0);
 form.onsubmit=e=>{
  e.preventDefault();
  try{
   const data={series:controls.series.value.trim(),author:controls.author.value.trim(),edition:controls.edition.value.trim(),seriesSize:+controls.seriesSize.value};
   if(!data.series||!data.author)throw Error('Indique le nom de la série et son auteur.');
   if(isPastel(data))data.seriesSize=pastelSeries.seriesSize;
   const ns=numbers();
   if(data.seriesSize&&ns.some(n=>n>data.seriesSize))throw Error('Cette édition compte '+data.seriesSize+' tomes.');
   const plan=planMangaBatch(books,data,ns,conditions),count=plan.add.length+plan.promote.length;
   if(!count)throw Error('Ces tomes sont déjà dans ta bibliothèque.');
   if(ONLINE&&!fitsShelf({...snapshot(),books:[...books,...plan.add].map(packBook)},revision))throw Error('Ta sauvegarde serait trop volumineuse. Essaie une sélection plus petite.');
   applyMangaBatch(plan);dialog.close();go('manga');
   notice(quantity(count,'tome ajouté','tomes ajoutés')+(plan.skipped.length?' · '+quantity(plan.skipped.length,'déjà présent','déjà présents'):''))
  }catch(err){error.textContent=err.message}
 };
 update();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0
}

// Physical copies share the reading record. Ownership and the sequence of
// missing volumes count the title once, whatever the number of copies.
function manageMangaCopies(book){
 const dialog=$('dialog'),root=$('modalBody'),form=make('form','copyForm');
 $('modalHeading').textContent='Mes exemplaires';
 const copies=[book.condition||'',...(book.extraCopies||[])],original=JSON.stringify(copies);
 const list=make('div'),another=action('+ Ajouter un exemplaire',()=>{copies.push('');draw()});
 const save=make('button','primary','Enregistrer'),warning=make('p','formError');
 save.type='submit';warning.setAttribute('role','alert');
 const changed=()=>JSON.stringify(copies)!==original;
 const reflect=()=>{save.disabled=!changed();another.disabled=copies.length>=100};
 function draw(){
  list.replaceChildren();
  copies.forEach((value,i)=>{
   const row=make('div','copyRow');
   const label='Exemplaire '+(i+1),select=mangaConditionSelect(value,'État · '+label);
   select.onchange=()=>{copies[i]=select.value;reflect()};
   row.append(make('span','',label),select);
   if(i){
    const remove=action('×',()=>{copies.splice(i,1);draw()});
    remove.setAttribute('aria-label','Retirer l’exemplaire '+(i+1));row.append(remove)
   }
   list.append(row)
  });reflect()
 }
 form.append(make('h3','',book.title),make('p','muted','Les exemplaires partagent la même fiche de lecture. Chaque exemplaire a son propre état.'),list,another,warning,save);
 form.onsubmit=e=>{
  e.preventDefault();
  if(!changed())return;
  if(!books.includes(book)||JSON.stringify([book.condition||'',...(book.extraCopies||[])])!==original){
   warning.textContent='La fiche a changé. Rouvre-la pour voir la dernière version.';return
  }
  if(copies[0])book.condition=copies[0];else delete book.condition;
  if(copies.length>1)book.extraCopies=copies.slice(1);else delete book.extraCopies;
  save7();dialog.close();render();notice(quantity(copies.length,'exemplaire')+' · '+book.title)
 };
 draw();root.replaceChildren(form);backdropDismiss.guard(form,changed);
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
function mangaReviewDialog(records){
 const dialog=$('dialog'),root=$('modalBody'),panel=make('div','editionPanel');
 $('modalHeading').textContent='Compléter les fiches';
 const intro=make('p','muted','Seules les informations manquantes seront ajoutées. Tes photos, tes notes et ta progression sont conservées.');
 const status=make('p','editionProgress'),results=make('div','editionResults'),foot=make('div','editionFoot');
 status.setAttribute('role','status');
 const search=action('Rechercher en ligne',lookup),bulk=action('Tout décocher',()=>{
  const all=selected.size!==suggestions.length;selected.clear();
  for(const entry of suggestions){entry.check.checked=all;if(all)selected.add(entry)}
  refresh()
 });
 const apply=action('Enregistrer',commit,'primary'),skip=make('div','missingEditions');
 const choices=make('div','editionChoices'),feedback=make('p','formError');
 choices.append(status,bulk);feedback.setAttribute('role','alert');
 foot.append(feedback,apply);
 const info=make('p','muted editionInfo'),pending=[],suggestions=[],selected=new Set();
 const alive=()=>dialog.open&&panel.isConnected;
 let busy=false;
 function refresh(){
  status.textContent=suggestions.length?quantity(suggestions.length,'fiche à compléter','fiches à compléter'):'Aucune nouvelle information';
  bulk.hidden=!suggestions.length;bulk.textContent=selected.size===suggestions.length?'Tout décocher':'Tout cocher';
  apply.disabled=busy||!selected.size;
  apply.textContent=selected.size?'Enregistrer '+quantity(selected.size,'fiche'):'Enregistrer';
  foot.hidden=!suggestions.length;
 }
 function propose(b,x,confirmSeries=''){
  const patch=missingMangaFields(b,x);if(!Object.keys(patch).length)return false;
  const row=make('label','editionPick'),text=make('div'),check=make('input');
  check.type='checkbox';check.checked=true;check.setAttribute('aria-label','Compléter '+b.title);
  check.checked=!confirmSeries;
  const entry={b,x,check,confirmSeries,signature:JSON.stringify(packBook(b))};
  check.onchange=()=>{if(check.checked)selected.add(entry);else selected.delete(entry);refresh()};
  text.append(make('strong','',b.title),make('small','muted',[x.part,b.edition||x.publisher,patch.pages&&patch.pages+' pages',patch.isbn&&'ISBN '+patch.isbn,patch.cover&&'Couverture',patch.summary&&'Résumé'].filter(Boolean).join(' · ')));
  if(confirmSeries)text.prepend(make('small','muted','À confirmer · '+confirmSeries+' · Tome '+b.volume));
  row.append(check);
  const url=b.cover||patch.cover;
  if(url){
   const image=make('img');image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';
   image.onerror=()=>image.hidden=true;setJacketImage(image,url);row.append(image)
  }
  row.append(text);results.append(row);suggestions.push(entry);if(!confirmSeries)selected.add(entry);return true
 }
 function showUnresolved(items){
  skip.replaceChildren();if(!items.length)return;
  skip.append(make('p','muted','Édition à confirmer. Ajoute l’ISBN de ton exemplaire ou renseigne sa fiche.'));
  for(const b of items)skip.append(action(b.title,()=>editor7(b)))
 }
 for(const b of records){
  const x=mangaNotice(b);
  if(x)propose(b,x);
  else if(!b.isbn&&titleKeyRC(b.series)==='swordartonline'&&creditRC(b.author)===creditRC('Reki Kawahara')&&norm(b.edition)==='ototo'&&b.seriesSize===2&&b.volume<=2){
   const series=mangaEditions[0].series;
   propose(b,mangaNotice({...b,series}),series)
  }
  else if(!b.isbn||!b.publisher||!b.cover||!b.pages||!b.summary||!b.published)pending.push(b)
 }
 const remote=pending.filter(b=>canonical(b.isbn)||(!b.isbn&&!isPastel(b)&&norm(b.edition||b.publisher)));
 const unresolved=pending.filter(b=>!remote.includes(b));
 search.hidden=!remote.length;
 info.textContent=remote.length?'Pour les autres éditions, la recherche envoie l’ISBN ou le titre, l’auteur et l’édition à Google Books ou Open Library. Les résultats incertains restent à confirmer.':suggestions.length?'Les couvertures Pastel et les notices sont disponibles hors ligne. Vérifie la pagination de ton tirage.':'';
 async function lookup(){
  if(busy)return;
  busy=true;search.disabled=true;refresh();let i=0;
  const unmatched=[];
  for(const b of remote){
   if(!alive())return;
   search.textContent='Recherche · '+(++i)+' / '+remote.length;
   let x;try{x=await resolveManga(b,true)}catch{}
   if(!alive())return;
   if(!x||!propose(b,x))unmatched.push(b);
   refresh()
  }
  busy=false;search.hidden=true;
  info.textContent=unmatched.length?'Les notices non confirmées restent inchangées.':'Recherche terminée.';
  showUnresolved([...unresolved,...unmatched]);refresh()
 }
 function commit(){
  if(!selected.size||busy||!alive())return;
  const updates=new Map();
  for(const {b,x,signature,confirmSeries} of selected){
   if(!books.includes(b)||signature!==JSON.stringify(packBook(b))){
    feedback.textContent='Une fiche a changé. Relance la vérification.';return
   }
   if(confirmSeries&&books.some(other=>other!==b&&mangaVolumeKey(other)===mangaVolumeKey({...b,series:confirmSeries}))){
    feedback.textContent='Ce tome existe déjà dans cette série.';return
   }
   const patch=missingMangaFields(b,x);
   if(confirmSeries){
    patch.series=confirmSeries;
    if(titleKeyRC(b.title)===titleKeyRC(b.series+' Tome '+b.volume))patch.title=confirmSeries+' · Tome '+b.volume
   }
   updates.set(b,patch)
  }
  if(ONLINE&&!fitsShelf({...snapshot(),books:books.map(b=>packBook({...b,...updates.get(b)}))},revision)){
   feedback.textContent='Sélection trop volumineuse. Essaie moins de fiches.';return
  }
  for(const [b,patch] of updates)Object.assign(b,patch);
  save7();dialog.close();render();notice(quantity(updates.size,'fiche complétée','fiches complétées'))
 }
 refresh();showUnresolved(unresolved);
 panel.append(intro,choices,results,info,search,skip,foot);
 root.replaceChildren(panel);dialog.showModal();dialog.scrollTop=0
}
