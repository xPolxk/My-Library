function recordProgress(b,p,n,state,date=day7()){
 const old=b.page||0,wasFinished=b.status==='read',done=state==='read';
 b.pages=n;b.page=p;b.status=state;
 if(p<old||wasFinished&&!done){
  let toRemove=Math.max(0,old-p);
  for(let i=log.length-1;i>=0;i--){
   const e=log[i];if(e.id!==b.id)continue;
   const remove=Math.min(toRemove,e.pages);toRemove-=remove;e.pages-=remove;
   if(!done)e.finished=false;
  }
  log=log.filter(e=>e.pages>0||e.finished);
 }
 if(p>old||done&&!wasFinished)log.push({id:b.id,date:date===day7()?new Date().toISOString():new Date(date+'T12:00:00').toISOString(),pages:Math.max(p-old,0),finished:done&&!wasFinished});
}
function openPage(b){
 $('pageTitle').textContent=b.title;$('pageAuthor').textContent=b.author;
 const field=$('pageCurrent'),max=$('pageTotal'),date=$('readDate');
 field.value=b.page||0;max.value=b.pages||'';date.max=date.value=day7();
 max.oninput=()=>{field.max=max.value||99999;$('finish7').disabled=!max.value};max.oninput();
 attachPageLookup(b,field,max);
 $('finish7').onclick=()=>{field.value=max.value;field.focus()};
 $('pageForm').onsubmit=e=>{
  e.preventDefault();const p=Number(field.value),n=Number(max.value);
  if(p<0||n<=0||p>n||!date.value||date.value>day7()){$('pageError').textContent='Vérifie la date et les pages de ta lecture.';return}
  if(!books.includes(b)){$('pageError').textContent='La fiche a changé sur un autre appareil. Rouvre-la avant de continuer.';return}
  recordProgress(b,p,n,p===n?'read':p?'reading':'unread',date.value);save7();$('pageDialog').close();render();notice(p===n?'Livre terminé !':'Progression mise à jour');
 };
 backdropDismiss.watchForm($('pageForm'));
 $('pageError').textContent='';$('pageDialog').showModal()
}
$('pageClose').onclick=()=>$('pageDialog').close();
function listSelect(id,value,label='Collection'){
 const sel=make('select','select');sel.id=id;sel.setAttribute('aria-label',label);
 for(const [key,n]of Object.entries(group))sel.append(new Option(n,key));sel.value=value;return sel
}
function openBook(b){
 if(b.discovery)return openDiscovery(b);
 if(!books.includes(b))return notice('Cette fiche n’est plus disponible.');
 if($('dialog').open&&$('modalBody').querySelector('.edit-form'))uiMotion?.reveal($('modalBody'),-1);
 $('modalHeading').textContent='Fiche du livre';
 const d=$('modalBody');d.replaceChildren();
 const top=make('div','detail'),meta=make('div');
 meta.append(make('h2','',b.title),make('p','',b.author));
 for(const parts of [[b.edition||b.publisher,b.year||b.published,b.pages&&b.pages+' pages'],[b.genre],[b.isbn&&'ISBN '+b.isbn],[b.rating&&'★'.repeat(b.rating)]]){
  const text=parts.filter(Boolean).join(' · ');if(text)meta.append(make('p','muted',text));
 }
 top.append(detailCover(b),meta);d.append(top);if(coverHint(b))d.append(make('p','muted editionCredit',coverHint(b)));
 const fav=action(b.favorite?'♥ Favori':'♡ Favori',()=>{b.favorite=!b.favorite;save7();render();openBook(b)});
 fav.setAttribute('aria-pressed',String(b.favorite));
 const line=make('div','dialog-row quickbar');
 const edit=action('Modifier la fiche',()=>editor7(b));edit.id='edit7';line.append(fav,edit,action(needsPicture(b)?'Ajouter la couverture':'Changer la couverture',()=>chooseJacket(b)));const listen=linkedAudio(b);line.append(action(listen?'Voir mon écoute':'Ajouter une écoute',()=>listenForm(listen,b)));
 const part=pastelRecord(b)?.part;
 if(part)meta.append(make('p','muted',part));
 if(b.extraCopies?.length)meta.append(make('p','muted',quantity(b.extraCopies.length+1,'exemplaire')+' · '+mangaConditions(b).map(c=>c||'État à préciser').join(' / ')));
 else if(b.condition)meta.append(make('p','muted','État · '+b.condition));
 if(b.series)meta.append(make('p','muted',b.series+' · Tome '+b.volume));
 d.append(line);extras8(b,d);
 if(b.collection==='owned'){
  const read=make('div','readDetails');
  if(b.pages)read.append(progress(b.page,b.pages));
  read.append(make('span','muted',(b.status==='read'?'Terminé · ':'')+'Page '+b.page+(b.pages?' sur '+b.pages:'')));
  const update=action(b.page?'Mettre à jour ma lecture':'Commencer la lecture',()=>{$('dialog').close();openPage(b)},'primary');update.id='read7';read.append(update);d.append(read)
 }else d.append(action('J’ai acquis ce livre',()=>move(b,'owned'),'primary'));
 d.append(make('label','dialog-label','Collection actuelle · '+group[b.collection]));
 const sel=listSelect('destination7',b.collection,'Choisir la collection'),row=make('div','dialog-row combine');
 const change=action('Déplacer',()=>move(b,sel.value));change.disabled=true;change.id='move7';sel.onchange=()=>change.disabled=sel.value===b.collection;
 row.append(sel,change);d.append(row);
 if(isManga(b)&&b.collection==='owned')d.append(action('Mes exemplaires',()=>manageMangaCopies(b)));
 if(b.notes)d.append(make('p','noteText',b.notes));
 if(b.uncertain)d.append(make('p','detailHelp','À vérifier · '+b.uncertain));
 const h=make('h3','','Résumé');h.style.marginTop='20px';d.append(h,make('p','detailtext',b.summary||'Aucun résumé pour le moment.'));
 if(b.source)d.append(make('p','sourceNote','Source · '+b.source));
 if(!b.summary||!b.cover||!b.pages){
  const search=action('Compléter en ligne',async()=>{
   search.disabled=true;search.textContent='Recherche…';
   try{const changes=await repair(b);if(changes&&books.includes(b)){save7();render();if(search.isConnected&&$('dialog').open)openBook(b);notice('Fiche complétée')}else search.textContent='Aucune information supplémentaire'}
   catch{search.textContent='Réessayer la recherche';search.disabled=false}
  });
  search.style.marginTop='12px';d.append(search);
 }
 const del=action('Supprimer',async()=>{
  if(activeLoan(b)){alert('Note le retour avant de supprimer ce livre.');return}
  if(await confirm7('Supprimer « '+b.title+' » et ses séances du catalogue ?','Supprimer')){
   const i=books.indexOf(b);if(i<0)return;books.splice(i,1);log=log.filter(e=>e.id!==b.id);
   if(b.cover?.startsWith('data:'))localJacket(b.id,'',null);
   save7();$('dialog').close();render();notice('Livre supprimé')
  }
 },'secondary danger7');del.id='delete7';
 const bottom=make('div','dialog-row');bottom.append(del);d.append(bottom);
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;
}
function same7(a,b,strict=false){
 const isbn=canonical(a.isbn);
 if(isbn&&isbn===canonical(b.isbn))return true;
 const left=mangaVolumeKey(a),right=mangaVolumeKey(b);
 if(left&&right){
  if(left===right)return true;
  if(mangaEdition(a)&&mangaEdition(b)&&mangaEdition(a)!==mangaEdition(b))return false
 }
 if(workKeyRC(a)===workKeyRC(b))return !a.volume||!b.volume||a.volume===b.volume;
 if(strict||(a.collection==='owned')===(b.collection==='owned'))return false;
 const title=titleKeyRC(a.title);
 return !!title&&title===titleKeyRC(b.title)&&sameEditionCreditsRC(a,b)
}
// A secondary record can block a new purchase only for an exact match.
// Never overwrite a distinct edition using the display-only comparison.
function additionMatch7(candidate,old=null){
 return visibleShelfRC(books).find(b=>b!==old&&
  same7(b,candidate,candidate.collection==='owned')&&(!old||!same7(old,b,true)))
}
function saveNew(info,to,batch=false){
 const old=additionMatch7({...info,collection:to});
 if(old){
  if(old.collection==='owned'&&to!=='owned'){notice('Tu possèdes déjà ce livre.');return}
  if(old.collection==='wish'&&to==='suggestion'){notice('Déjà dans ta wishlist.');return}
  if(activeLoan(old)&&to!=='owned')return;
  if(!old.isbn||!info.isbn||canonical(old.isbn)===canonical(info.isbn))merge(old,info);
  old.collection=to;if(batch)save7();else move(old,to);return;
 }
 if(books.length>=3000){notice('Limite de 3 000 livres atteinte.');return}
 const b=cleanBook({...info,id:uid7(),collection:to});books.unshift(b);
 if(batch)save7();else move(b,to,'Livre ajouté');
}
function openAdd(info={}){editor7(null,info)}
function editor7(old=null,info={}){
 const b=old||info;
 if($('dialog').open)uiMotion?.reveal($('modalBody'),1);
 $('modalHeading').textContent=old?'Modifier la fiche':isManga(b)?'Ajouter un manga':'Ajouter un livre';
 const d=$('modalBody');d.replaceChildren();
 const form=make('form','edit-form'),fields={};
 const wrap=(text,input)=>{const label=make('label','',text);label.append(input);return label};
 const pair=(a,b)=>{const row=make('div','pair7');row.append(a,b);return row};
 function field(key,title,kind='text',limit=250){
  const el=make(kind==='textarea'?'textarea':'input');el.name=key;el.id='field-'+key;el.maxLength=limit;el.setAttribute('aria-label',title);
  if(kind!=='textarea')el.type=kind;
  el.value=b[key]||'';fields[key]=el;
  return wrap(title,el);
 }
 const summary=field('summary','Résumé','textarea',10000),isbn=field('isbn','ISBN'),pages=field('pages','Nombre de pages','number'),edition=field('edition','Édition'),year=field('year','Publication'),genre=field('genre','Genre'),notes=field('notes','Notes et citations','textarea',10000),coverURL=field('cover','Couverture (lien HTTPS)','url',4000);
 fields.pages.min=Math.max(1,b.page||0);fields.pages.max=99999;fields.pages.inputMode='numeric';
 fields.cover.value=safeCover(b.cover).startsWith('https:')?b.cover:'';
 fields.edition.value=b.edition||b.publisher||'';fields.year.value=b.year||b.published||'';
 const destination=listSelect('collection7',old?.collection||info.collection||(isManga(b)?'owned':'')||(['wish','suggestion'].includes(last)?last:'owned'));
 const rating=make('select','select');
 for(let i=0;i<6;i++)rating.append(new Option(i?'★'.repeat(i):'Non noté',i));rating.value=b.rating||0;
 const fav=make('input');fav.type='checkbox';fav.checked=!!b.favorite;const favorite=wrap('Coup de cœur',fav);favorite.className='check7';
 const extra=make('details');extra.append(make('summary','','Édition, couverture et notes'),pair(edition,year),genre,coverURL,summary,notes,pair(wrap('Ma note',rating),favorite));
 const series=field('series','Série','text',150),volume=field('volume','Nº du tome','number');
 fields.volume.min=1;fields.volume.max=9999;fields.volume.inputMode='numeric';
 const seriesNames=make('datalist');seriesNames.id='seriesNames';
 for(const name of new Set(books.map(b=>b.series).filter(Boolean)))seriesNames.append(new Option(name,name));
 fields.series.setAttribute('list',seriesNames.id);extra.querySelector('summary').after(pair(series,volume),seriesNames);
 extra.querySelector('summary').textContent='Édition, série, couverture et notes';
 const physical=make('div','mangaFields');
 fields.condition=mangaConditionSelect(b.condition,'État de l’exemplaire');
 const total=field('seriesSize','Total des tomes (facultatif)','number');
 fields.seriesSize.min=1;fields.seriesSize.max=9999;fields.seriesSize.inputMode='numeric';
 physical.append(wrap('État de l’exemplaire',fields.condition),total);
 seriesNames.after(physical);
 const showPhysical=()=>{physical.hidden=!isManga({genre:fields.genre.value});fields.seriesSize.disabled=physical.hidden};
 fields.genre.addEventListener('input',showPhysical);showPhysical();
 if(isManga(b))extra.open=true;
 const verified=make('input');verified.type='checkbox';
 if(old?.uncertain){
  const check=wrap('J’ai vérifié cette fiche',verified);check.className='check7';
  extra.append(make('p','detailHelp',old.uncertain),check)
 }
 if(old)extra.open=true;
 form.append(field('title','Titre','text',500),field('author','Auteur','text',500),wrap('Collection',destination),pair(pages,isbn),extra);
 fields.title.required=fields.author.required=true;
 if(!old){
  const hint=make('p','detailHelp soulHint');hint.hidden=true;form.append(hint);
  function showThemes(){
   const topics=destination.value==='owned'?[...soulHits({title:fields.title.value,copies:[{summary:fields.summary.value}]},false).keys()]:[];
   hint.hidden=!topics.length;
   hint.textContent=topics.length?'Mon âme littéraire · '+topics.slice(0,3).join(' · '):''
  }
  fields.title.addEventListener('input',showThemes);fields.summary.addEventListener('input',showThemes);
  destination.addEventListener('change',showThemes);showThemes()
 }
 const error=make('div','formError');error.setAttribute('role','status');
 const btn=make('button','primary',old?'Enregistrer les modifications':'Ajouter le livre');btn.type='submit';btn.id='saveBook7';
 form.append(error,btn);form.id='bookForm7';
 if(old)form.append(action('Retour à la fiche',()=>openBook(old)));
 let selected=b;
 if(!old){
  const scan=action('Scanner un code-barres',start5,'primary');scan.id='scanStart';
  scan.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8"/></svg>');
  const line=make('form','find7'),q=make('input','online-input'),results=make('div'),find=make('button','secondary','Chercher');
  q.type='search';q.id='q7';q.placeholder='Titre, auteur ou ISBN';q.value=b.title||'';q.setAttribute('aria-label','Recherche en ligne');q.required=true;
  line.append(q,find);results.id='onlineResults';results.setAttribute('aria-live','polite');
  line.onsubmit=async e=>{
   e.preventDefault();if(!q.value.trim())return;
   find.disabled=true;results.textContent='Recherche dans les catalogues…';
   try{
    const code=canonical(q.value),hits=code?[await edition5(code)].filter(Boolean):await catalog(q.value);
    results.replaceChildren();
    if(!hits.length){results.textContent='Aucun résultat. Complète la fiche ci-dessous.';if(code)fields.isbn.value=code}
    for(const x of hits){
     const result=make('button','catalog-result'),m=make('div');m.append(make('strong','',x.title),make('small','',x.author+' · '+x.source));result.append(cover(x),m);
     result.onclick=()=>{
      selected=x;
      for(const key of ['title','author','pages','isbn','cover','summary'])fields[key].value=x[key]||'';
      fields.edition.value=x.publisher||'';fields.year.value=x.published||'';
      fields.title.dispatchEvent(new Event('input'));results.textContent='Notice sélectionnée · '+x.title;fields.title.focus();
     };results.append(result)
    }
   }catch{results.textContent='Catalogues indisponibles. Tu peux ajouter ce livre à la main.'}
   finally{find.disabled=false}
  };
  if(isManga(b)){
   q.placeholder='Titre, série, auteur ou ISBN';
   const byTitle=make('div','inlineSearch');
   fields.title.parentElement.after(byTitle);
   const preview=make('div','mangaChosen');preview.hidden=true;
   form.prepend(preview);
   let fromPick=false,autoVolume=false;
   const populate=x=>{
    fromPick=true;
    selected=x;
    const series=x.series||'';
    autoVolume=!!series;
    for(const key of ['title','author','pages','isbn','cover','summary','series','volume','seriesSize'])fields[key].value=x[key]||'';
    fields.genre.value='Manga';fields.edition.value=x.edition||x.publisher||'';fields.year.value=x.published?.slice(0,4)||'';
    showPhysical();extra.open=true;
    fields.title.dispatchEvent(new Event('input'));
    fromPick=false;
    preview.replaceChildren();preview.hidden=false;
    if(x.cover){
     const img=make('img');img.alt='Couverture de '+x.title;img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();setJacketImage(img,x.cover);preview.append(img)
    }
    const meta=make('div');
    meta.append(make('strong','',x.title),make('small','muted',x.part||x.author));
    if(series&&!x.volume)meta.append(make('small','muted','Précise le tome que tu possèdes.'));
    preview.append(meta);
    if(series&&!x.volume)fields.volume.focus({preventScroll:true})
   };
   const showResult=x=>{
    quick.clear();inline.clear();q.value=x.title;populate(x);
    preview.scrollIntoView({block:'nearest',behavior:'instant'})
   };
   const quick=mangaFinder(q,results,false,showResult);
   const inline=mangaFinder(fields.title,byTitle,false,showResult,()=>fromPick);
   line.onsubmit=e=>{e.preventDefault();quick.lookup(true)};
   fields.title.addEventListener('input',()=>{if(!fromPick)autoVolume=false});
   fields.volume.addEventListener('input',()=>{
    const n=+fields.volume.value;
    if(!autoVolume||!Number.isInteger(n)||n<1||n>9999)return;
    const series=fields.series.value.trim();
    const item={series,author:fields.author.value.trim(),edition:fields.edition.value.trim(),seriesSize:+fields.seriesSize.value};
    populate(volumeNotice(item,n))
   })
  }
  const check=action('En librairie · vérifier sans ajouter',()=>start5('check'),'secondary quickScan');
  d.append(scan,check,line,results,make('p','detailHelp',isManga(b)?'Recherche automatique dans ton catalogue, Google Books et Open Library.':'Recherche facultative dans Google Books et Open Library. Tu peux aussi saisir le livre directement.'));
 }
 d.append(form);backdropDismiss.watchForm(form);
 form.onsubmit=async e=>{
  e.preventDefault();error.replaceChildren();
  const values=Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x.value.trim()]));
  if(!values.title||!values.author){error.textContent='Renseigne le titre et l’auteur.';return}
  if(!!values.series!==!!values.volume){error.textContent='Renseigne à la fois la série et son numéro de tome.';extra.open=true;return}
  if(isManga(values)&&values.volume&&isPastel(values))values.seriesSize=String(pastelSeries.seriesSize);
  if(isManga(values)&&values.seriesSize&&(!values.volume||+values.seriesSize<+values.volume)){
   error.textContent='Vérifie le numéro du tome et le total de la série.';extra.open=true;return
  }
  if(!isManga(values)){values.condition='';values.seriesSize=''}
  if(values.isbn&&values.isbn!==old?.isbn&&!canonical(values.isbn)){error.textContent='Vérifie l’ISBN à 10 ou 13 chiffres.';return}
  if(values.cover&&!values.cover.startsWith('https://')){error.textContent='Choisis une adresse HTTPS.';extra.open=true;return}
  if(old?.page&&+values.pages<old.page){error.textContent='Le nombre de pages doit atteindre ta dernière page lue.';return}
  const to=destination.value;if(old&&activeLoan(old)&&to!=='owned'){error.textContent='Note le retour avant de changer de collection.';return}
  if(!old&&books.length>=3000){error.textContent='Limite de 3 000 livres atteinte.';return}
  const next=cleanBook({...selected,...values,isbn:canonical(values.isbn)||values.isbn,cover:values.cover||((selected.cover||'').startsWith('data:')?selected.cover:''),collection:to,rating:+rating.value,favorite:fav.checked,id:old?.id||uid7()});
  if(verified.checked)next.uncertain='';
  const dup=additionMatch7(next,old);
  if(dup){
   error.textContent='Ce livre est déjà dans « '+group[dup.collection]+' ». ';
   error.append(action('Voir sa fiche',()=>{if(current==='add'){current=last;changeNav(current)}openBook(dup)}));
   if(!old&&dup.collection!==to&&dup.collection!=='owned'&&!(dup.collection==='wish'&&to==='suggestion'))error.append(action('Déplacer vers '+group[to],()=>move(dup,to)));
   return;
  }
  if(old){
   if(next.pages!==old.pages){
    const p=old.page||0;
    recordProgress(old,p,next.pages,p===next.pages&&p?'read':p&&old.status==='read'?'reading':old.status);
    next.page=old.page;next.status=old.status;
   }
   if(!next.series){delete old.series;delete old.volume}
   if(!next.condition)delete old.condition;
   if(!next.seriesSize)delete old.seriesSize;
   Object.assign(old,next);
   if(current==='stats'&&section8==='series'){save7('Fiche modifiée · '+old.title,old);$('dialog').close();render();return}
   move(old,to,'Fiche modifiée')
  }else saveNew(next,to);
 };
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;
}
