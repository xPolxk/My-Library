// An audiobook may be borrowed or streamed. It never implies ownership.
function minutesLabel(value){
 return Math.floor(value/60)+' h '+String(value%60).padStart(2,'0')
}
function listenSummary(items){
 const finished=items.filter(a=>a.finished);
 const total=finished.reduce((n,a)=>n+a.position,0);
 return quantity(finished.length,'écoute terminée','écoutes terminées')+(total?' · '+minutesLabel(total)+' au total':'')
}
function linkedAudio(b){return listens.find(a=>workKeyRC(a)===workKeyRC(b))}
function listenForm(prior=null,book=null){
 const area=showFeature8(prior?'Modifier mon écoute':'Nouvelle écoute');
 const form=make('form','fields8 listenForm'),error=make('p','error8'),ok=make('button','primary','Enregistrer');
 error.setAttribute('role','status');
 const preset=prior||book||{};
 const title=field8('listenTitle','Titre','text',preset.title||''),author=field8('listenAuthor','Auteur','text',preset.author||'');
 title.el.required=author.el.required=true;title.el.maxLength=author.el.maxLength=500;
 const choices=make('datalist');choices.id='myAudioChoices';
 if(!book&&!prior){
  for(const b of visibleShelfRC(books))choices.append(new Option(b.author,b.title));
  title.el.setAttribute('list',choices.id);
  title.el.onchange=()=>{
   const matched=visibleShelfRC(books).filter(b=>norm(b.title)===norm(title.el.value));
   if(matched.length===1&&!author.el.value)author.el.value=matched[0].author
  }
 }
 const voice=field8('narrator','Lu par · facultatif','text',prior?.narrator||'');voice.el.maxLength=200;
 const date=field8('listenDate','Dernière écoute','date',prior?.date||day7());date.el.max=day7();date.el.required=true;
 const state=make('select','select'),label=make('label','field8','État de l’écoute');
 state.append(new Option('Terminé','end'),new Option('En cours','play'));state.value=prior&&!prior.finished?'play':'end';label.append(state);
 function duration(name,label,initial){
  const pair=make('div','clockPair'),box=make('fieldset','listenClock'),legend=make('legend','',label);
  const h=field8(name+'H','Heures','number',initial?Math.floor(initial/60):''),m=field8(name+'M','Minutes','number',initial?initial%60:'');
  for(const x of [h.el,m.el]){x.min=0;x.inputMode='numeric';x.placeholder='00'}
  h.el.max=999;m.el.max=59;pair.append(h.wrap,m.wrap);box.append(legend,pair);return {box,value:()=>60*Number(h.el.value)+Number(m.el.value)}
 }
 const total=duration('length','Durée totale · facultative',prior?.duration);
 const pos=duration('position','Où en es-tu ?',prior?.position);
 state.onchange=()=>{pos.box.hidden=pos.box.disabled=state.value==='end';date.wrap.firstChild.nodeValue=pos.box.hidden?'Terminé le':'Dernière écoute'};state.onchange();
 const note=field8('listenNotes','Note personnelle · facultative','textarea',prior?.note||'');note.el.maxLength=2000;
 form.append(title.wrap,choices,author.wrap,voice.wrap,label,date.wrap,total.box,pos.box,note.wrap,error,ok);
 area.append(form);backdropDismiss.watchForm(form);
 if(prior)area.append(action('Retirer cette écoute',async()=>{
  if(!await confirm7('Retirer cette écoute du carnet ? Ta bibliothèque restera intacte.','Retirer'))return;
  listens=listens.filter(a=>a.id!==prior.id);save7('Écoute retirée · '+prior.title);$('feature8').close();render()
 },'secondary removeListen'));
 form.onsubmit=event=>{
  event.preventDefault();
  const finished=state.value==='end',duration=total.value(),position=finished?duration:pos.value();
  const item={id:prior?.id||uid7(),title:title.el.value.trim(),author:author.el.value.trim(),date:date.el.value,narrator:voice.el.value.trim(),note:note.el.value.trim(),finished,duration,position};
  const warn=msg=>{error.textContent=msg;error.scrollIntoView({block:'nearest'})};
  if(!item.title||!item.author)return warn('Indique le titre et l’auteur.');
  if(!finished&&duration&&position>=duration)return warn('Vérifie ta position ou choisis « Terminé ».');
  if(!prior&&listens.length>=3000)return warn('Le carnet contient déjà 3 000 écoutes.');
  if(listens.some(a=>a!==prior&&workKeyRC(a)===workKeyRC(item)&&a.date===item.date&&a.narrator===item.narrator))return warn('Cette écoute existe déjà à cette date. Ouvre-la pour la modifier.');
  const old=listens;listens=[item,...old.filter(a=>a!==prior)];
  if(ONLINE&&new TextEncoder().encode(JSON.stringify(snapshot())).length>1700000){listens=old;return warn('Sauvegarde trop volumineuse. Réduis la note ou les photos.')}
  save7((finished?'Écoute terminée · ':'Écoute en cours · ')+item.title);
  $('feature8').close();if($('dialog').open)$('dialog').close();
  section8='audio';go('stats');notice('Écoute enregistrée')
 };
 if(!document.querySelector('#feature8 input:focus'))(book?state:title.el).focus({preventScroll:true})
}
function audioPanel(panel){
 const head=make('div','row8top'),intro=make('div'),groups=[false,true];
 $('count').textContent=quantity(listens.length,'livre audio','livres audio');
 intro.append(make('h2','','Mes livres audio'),make('p','muted',listens.length?listenSummary(listens):'Garde une trace de tes écoutes, même pour un livre emprunté.'));
 head.append(intro,action('Ajouter une écoute',()=>listenForm(),'primary'));panel.append(head);
 const index=new Map(books.map(b=>[workKeyRC(b),b]));
 for(const done of groups){
  const list=listens.filter(a=>a.finished===done).sort((a,b)=>b.date.localeCompare(a.date));
  if(!list.length)continue;
  const block=make('div','listenList');panel.append(make('h3','chapterLabel',(done?'Terminés':'En écoute')+' · '+list.length),block);
  pageSlice8(block,list,batch=>{
   for(const a of batch){
    const row=action('',()=>listenForm(a),'listenRow'),txt=make('div'),detail=make('div','audioTime'),b=index.get(workKeyRC(a));
    txt.append(make('strong','',a.title),make('small','',a.author+(a.narrator?' · Lu par '+a.narrator:'')));
    if(a.note)txt.append(make('small','audioNote',a.note));
    detail.append(make('span','',done?(a.duration?minutesLabel(a.duration):'Terminé'):minutesLabel(a.position)+(a.duration?' / '+minutesLabel(a.duration):'')),make('small','',friendlyDate(a.date)));
    if(!done&&a.duration)txt.append(progress(a.position,a.duration));
    row.append(cover(b||a),txt,detail);block.append(row)
   }
  },24)
 }
}
function reviewList(items,container){
 const panel=make('section','chapter8 reviewPanel');
 panel.append(make('h2','',items.length?'Références à confirmer':'Tout est vérifié'),make('p','muted',items.length?'Certaines références étaient incomplètes lors de l’import. Compare chaque fiche à ton exemplaire, puis coche « J’ai vérifié cette fiche » et enregistre.':'Aucune fiche de cette liste n’est signalée.'));
 for(const b of items){
  const row=action('',()=>editor7(b),'listenRow'),meta=make('div');
  meta.append(make('strong','',b.title),make('small','',b.author),make('small','reviewReason',b.uncertain));
  row.append(cover(b),meta,make('span','','Vérifier'));panel.append(row)
 }
 container.append(panel)
}
function seriesGroups(items){
 const groups=new Map();
 for(const b of items){
  if(!b.series||!b.volume||b.collection==='suggestion')continue;
  const manga=isManga(b),key=manga?mangaSeriesKey(b):norm(b.series);
  const name=manga&&b.edition?b.series+' · '+b.edition:b.series;
  if(!groups.has(key))groups.set(key,{name,owned:new Set(),wish:new Set(),items:[],total:0});
  const g=groups.get(key);g.items.push(b);g[b.collection].add(b.volume);
  if(manga)g.total=Math.max(g.total,b.seriesSize||0)
 }
 for(const g of groups.values()){
  g.items.sort((a,b)=>a.volume-b.volume);
  g.gaps=[];const top=g.items.at(-1).volume;
  if(top>g.total)g.total=0;
  for(let n=1;n<=(g.total||top-1);n++)if(!g.owned.has(n))g.gaps.push(n);
  g.next=g.gaps[0]||(g.total?null:top+(g.owned.has(top)?1:0))
 }
 return [...groups.values()].sort((a,b)=>treeCollator.compare(a.name,b.name))
}
function seriesPanel(panel){
 const list=seriesGroups(visibleShelfRC(books));
 $('count').textContent=quantity(list.length,'série');
 panel.append(make('h2','','Mes séries'),make('p','muted','Renseigne la série et le numéro du tome sur la fiche d’un livre. Les numéros manquants sont calculés à partir de tes volumes et de ta wishlist.'));
 const find=make('select','select');find.setAttribute('aria-label','Compléter une fiche');
 find.append(new Option('Choisir un livre à compléter…',''));
 for(const b of visibleShelfRC(books).filter(b=>b.collection!=='suggestion').sort((a,b)=>treeCollator.compare(a.title,b.title)))find.append(new Option(b.title+' · '+b.author,b.id));
 find.onchange=()=>{const b=books.find(b=>b.id===find.value);if(b)editor7(b);find.value=''};panel.append(find);
 for(const g of list){
  const tile=make('section','seriesItem');
  const next=g.next?(g.wish.has(g.next)?'Dans la wishlist':'Prochain numéro à vérifier')+' · '+g.next:'Série complète';
  tile.append(make('h3','',g.name),make('p','muted',quantity(g.owned.size,'tome possédé','tomes possédés')+(g.gaps.length?' · Manquants dans la série · '+g.gaps.slice(0,12).join(', ')+(g.gaps.length>12?'…':''):'')+' · '+next));
  const buttons=make('div','seriesChips');
  for(const b of g.items){
   const chip=action('Tome '+b.volume+(b.collection==='wish'?' · Wishlist':''),()=>openBook(b));
   chip.title=b.title;buttons.append(chip)
  }
  tile.append(buttons);panel.append(tile)
 }
}
