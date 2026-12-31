// Device-only, independent of the synced books and of the optional local model.
const storyUI=(()=>{
 const pref='my-library-auto-story-v1',toggle=$('storyAuto'),hint=$('storyNotice');
 let previous=null,current=null;
 try{toggle.checked=localStorage.getItem(pref)!=='off'}catch{toggle.checked=true}
 function label(){
  hint.textContent=!toggle.checked?'Recherche locale. Internet sur demande.':navigator.onLine===false?'Hors connexion · Recherche locale.':'Indices envoyés à Wikipédia, Wikidata et Google Livres.'
 }
 function cancel(){current?.abort();current=null}
 function reset(){cancel();previous=null}
 toggle.onchange=()=>{
  if(!toggle.checked)cancel();
  try{localStorage.setItem(pref,toggle.checked?'on':'off')}catch{}
  label()
 };
 $('storyOption').hidden=false;label();window.addEventListener('online',label);window.addEventListener('offline',label);
 assistant.addEventListener('close',cancel);
 function planFor(question,direct,picks){
  if(picks||direct?.identified||direct&&!direct.searchWeb)return null;
  const p=storySearch.plan(question,previous);
  if(!p||(!p.more&&p.words.length<2))return null;
  if(/\b(mes|mon|ma|moi aussi|combien|ou est|je possede|je l ai|tous les|livres de|quels livres|quelle page|ce soir|choisir|recommander)\b/.test(norm(question)))return null;
  return p
 }
 function source(d,w){
  if(w.url){
   const a=make('a','storyLink',w.source);a.href=w.url;a.target='_blank';a.rel='noopener noreferrer';d.append(a)
  }else d.append(make('small','muted',w.source))
 }
 function check(w){
  const res=identifyBooks([w]);
  if(!w.series)return res;
  // Do not infer ownership of every volume from one series hit.
  const key=norm(w.title)+' ';
  const copies=[...visibleShelfRC(books),...(feedCache||[])].filter(b=>
   (literary.matches(b,w)||norm(b.title).startsWith(key))&&literary.sameAuthor(b.author,w.author));
  if(!copies.length){
   res.text='Je n’ai trouvé aucune fiche de cette série sous ce nom dans tes trois listes.';
   return res
  }
  res.items=copies;
  res.states=[...new Set(copies.map(b=>b.collection))];
  res.text='Voici les titres de la série retrouvés dans tes listes.';
  return res
 }
 function present(d,w,turn){
  if(turn!==chatTurn)return;
  const res=check(w);
  const position=w.series?res.text:res.text.split('\n').at(-1);
  res.identified.story=true;
  const title=make('strong','storyTitle',w.title);
  d.replaceChildren(make('small','storyTag',w.series?'Série possible · Tome à préciser':'Piste à confirmer'),title,make('span','storyAuthor',w.author));
  if(w.hits?.length)d.append(make('span','storyHits','Indices retrouvés · '+w.hits.join(', ')));
  source(d,w);
  d.append(make('span','storyPlace',position));
  showIdentification(d,res,turn)
 }
 function render(d,results,turn,p,online,blocked,timeout){
  const [best,...others]=results.candidates;
  d.replaceChildren();
  if(best){
   present(d,best,turn);
   if(others.length){
    const details=make('details','storyOthers');
    details.append(make('summary','',others.length===1?'Une autre piste':'Autres pistes'));
    for(const w of others){
     const choice=action(w.title+' · '+w.author,()=>{
      if(turn!==chatTurn){ask(w.title);return}
      present(d,w,turn);chat.scrollTop=d.offsetTop-chat.offsetTop
     });
     details.append(choice)
    }
    d.append(details)
   }
  }else{
   const status=!online?(blocked?'Tu es hors ligne. Je n’ai pas identifié ce livre sur cet appareil.':'Je n’ai pas identifié ce livre en local.'):
    !results.ok?'Les recherches en ligne sont indisponibles pour le moment.':
    'Je n’ai pas trouvé de titre assez fiable avec ces indices.';
   d.append(make('span','',status+' Tu te souviens d’un lieu, d’un personnage ou d’une autre scène ?'));
   for(const item of results.evidence)source(d,{url:item.url,source:'Piste Wikipédia · '+item.title});
  }
  if(online&&(results.failed||timeout)&&results.ok)d.append(make('small','muted','Certaines sources n’ont pas répondu.'));
  if(!best||!online||results.failed){
   const retry=action(online?'Relancer la recherche':'Chercher en ligne · '+p.term,async()=>{
    if(navigator.onLine===false){retry.textContent='Hors connexion · Réessayer';return}
    if(assistantBusy||current)return;
    const t=++chatTurn;
    const box=d===chat.lastElementChild?d:message('','assistant result');
    previous=p;lastIdentification=null;
    await run(p,t,true,box)
   });
   d.append(retry)
  }
  if(!best){
   const link=make('a','storyLink','Voir sur Google');
   link.href='https://www.google.com/search?q='+encodeURIComponent('livre '+p.words.join(' '));
   link.target='_blank';link.rel='noopener noreferrer';d.append(link)
  }
  chat.scrollTop=d.offsetTop-chat.offsetTop
 }
 async function run(p,turn,enable=toggle.checked,d=message('','assistant result')){
  cancel();
  const controller=current=new AbortController();
  const blocked=navigator.onLine===false,online=enable&&!blocked;
  let timeout=false;
  const timer=setTimeout(()=>{timeout=true;controller.abort()},10000);
  const end=action('Arrêter',()=>controller.abort(),'storyStop');
  d.replaceChildren(make('span','',online?'Je recoupe tes indices…':'Je cherche sur cet appareil…'),make('small','storyHits',p.words.join(' · ')),end);
  chat.scrollTop=d.offsetTop-chat.offsetTop;
  try{
   const result=await storySearch.search(p,{online,signal:controller.signal,records:[...visibleShelfRC(books),...(feedCache||[])]});
   if(turn!==chatTurn||!d.isConnected)return;
   if(controller.signal.aborted&&!timeout){
    d.replaceChildren(make('span','muted','Recherche arrêtée.'));return
   }
   render(d,result,turn,p,online,blocked,timeout)
  }catch{
   if(turn===chatTurn)d.textContent='La recherche a été interrompue. Réessaie avec un autre indice.'
  }finally{clearTimeout(timer);if(current===controller)current=null}
 }
 async function answer(question,turn,direct,picks){
  cancel();
  if(lastIdentification?.story&&/^(et |alors |du coup )?(?:je l ai( deja)?( ou pas)?|il est ou|dans quelle liste|je le possede|l ai je|je l ai dans ma bibliotheque)$/.test(norm(question))){
   const d=message('','assistant result');present(d,lastIdentification.works[0],turn);return true
  }
  const p=planFor(question,direct,picks);
  previous=p;
  if(!p)return false;
  lastIdentification=null;
  await run(p,turn);
  return true
 }
 return {answer,reset}
})();
