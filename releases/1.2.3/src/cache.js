// Keep a durable, origin-local copy and the last 12 pre-edit states.
const cache8=new Promise(resolve=>{
 try{
  const open=indexedDB.open('my-library-beta8',1);
  open.onupgradeneeded=()=>{open.result.createObjectStore('library');open.result.createObjectStore('copies',{autoIncrement:true})};
  open.onerror=open.onblocked=()=>resolve(null);
  open.onsuccess=()=>{open.result.onversionchange=()=>open.result.close();resolve(open.result)}
 }catch{resolve(null)}
});
function request8(req){return new Promise((ok,fail)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)})}
function finish8(tx){return new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=tx.onerror=()=>fail(tx.error)})}
const cacheName=ONLINE?'private-rc1':'standalone';
let lastState=null,cacheOK=false,persistChain=Promise.resolve(),savedInBrowser=false;
async function readCache(){
 const db=await cache8;
 let value,fallback;
 if(db)try{value=await request8(db.transaction('library').objectStore('library').get(cacheName));cacheOK=true}catch{}
 try{fallback=JSON.parse(localStorage.getItem('ml8-'+cacheName)||'null')}catch{}
 return !value||fallback?.stamp>value.stamp?fallback:value
}
function mirror8(data,previous=null){
 const record={data,dirty,fullReplace,revision,at:changedAt,stamp:Date.now()};
 const prior=previous&&{name:cacheName,data:previous,at:new Date().toISOString()};
 const ver=editNumber;
 savedInBrowser=false;
 persistChain=persistChain.then(async()=>{
  const db=await cache8;
  if(!db)throw Error();
  const tx=db.transaction(['library','copies'],'readwrite'),end=finish8(tx),backups=tx.objectStore('copies');
  tx.objectStore('library').put(record,cacheName);
  if(prior){
   // Read only numeric keys on subsequent edits, without decoding 12 full copies.
   const os=tx.objectStore('library'),key=cacheName+'-backup-keys';
   const index=os.get(key);
   const append=keys=>{
    const added=backups.add(prior);
    added.onsuccess=()=>{
     keys.push(added.result);
     while(keys.length>12)backups.delete(keys.shift());
     os.put(keys,key)
    }
   };
   index.onsuccess=()=>{
    if(Array.isArray(index.result)&&index.result.every(Number.isSafeInteger))return append(index.result);
    const keys=[],cursor=backups.openCursor();
    cursor.onsuccess=()=>{
     const row=cursor.result;
     if(!row)return append(keys);
     if(row.value.name===cacheName)keys.push(row.key);
     row.continue()
    }
   };
  }
  await end;cacheOK=true;
  if(ver===editNumber)savedInBrowser=true;
 }).catch(()=>{
  cacheOK=false;
  try{localStorage.setItem('ml8-'+cacheName,JSON.stringify(record));if(ver===editNumber)savedInBrowser=true}
  catch{waiting={short:'Stockage plein',long:'Exporte une sauvegarde avant de quitter cet appareil.'};info7()}
 });
 return persistChain
}
function snapshotPrev(){
 const next=snapshot(),prior=lastState;lastState=next;mirror8(next,prior);
}
function historic8(label,id=''){
 changes.unshift({at:new Date().toISOString(),text:label,id:String(id)});
 changes.length=Math.min(250,changes.length);
}
function capture8(title,book){
 if(title){historic8(title,book?.id);return}
 if(!lastState)return;
 const old=new Map(lastState.books.map(v=>[v.id,v]));
 let tracked=0,other=0;
 for(const b of books){
  const before=old.get(b.id);old.delete(b.id);
  if(!before){historic8('Ajout dans '+group[b.collection]+' · '+b.title,b.id);tracked++;continue}
  let label='';
  if(before.collection!==b.collection)label='Déplacement dans '+group[b.collection];
  else if(before.page!==b.page||before.status!==b.status)label=b.status==='read'?'Lecture terminée':'Lecture à la page '+b.page;
  else if(!!before.favorite!==b.favorite)label=b.favorite?'Ajout aux favoris':'Retrait des favoris';
  else if(JSON.stringify(before.extraCopies)!==JSON.stringify(b.extraCopies)||before.title!==b.title||before.author!==b.author||before.pages!==b.pages||before.rating!==b.rating||['location','series','volume','seriesSize','condition','uncertain','notes','genre','isbn','edition','summary','year'].some(k=>(before[k]||'')!==(b[k]||'')))label='Fiche modifiée';
  if(label&&tracked<8){historic8(label+' · '+b.title,b.id);tracked++}
  else if(label)other++;
 }
 for(const v of old.values()){historic8('Suppression · '+v.title);tracked++}
 if(other)historic8(quantity(other,'autre fiche modifiée','autres fiches modifiées'));
 if(lastState.goal!==goal)historic8('Objectif annuel fixé à '+quantity(goal,'livre'));
 if(!tracked&&!other&&lastState.goal===goal)historic8('Catalogue mis à jour')
}
async function copies8(){
 const box=$('snapList');box.replaceChildren();$('backups8').showModal();$('snapNote').textContent='Recherche des sauvegardes…';
 const add=(name,at,count,read,release=false)=>{
  const row=make('div','copyRow'),meta=make('div');
  meta.append(make('strong','',dateTime8(at)),make('small','muted',name+' · '+quantity(count,release?'fiche':'livre')));
  const restore=action('Restaurer',async()=>{
   if(!await confirm7('Restaurer le catalogue et le carnet du '+dateTime8(at)+' ? La version actuelle sera sauvegardée avant le remplacement.','Restaurer'))return;
   restore.disabled=true;
   try{
    const previous=await read();
    if(!previous)throw Error();
    const d=decode7(previous);
    if(d.skipped||!Array.isArray(previous.books)||d.books.length!==previous.books.length||
       (previous.log&&d.log.length!==previous.log.length)||(previous.listens&&d.listens.length!==previous.listens.length))
     throw Error('Copie incomplète');
    if(!cacheOK&&(!ONLINE||!navigator.onLine))throw Error();
    $('backups8').close();replaceTest(d,'Restauration du '+dateTime8(at));
   }catch{$('snapNote').textContent='Sauvegarde inaccessible. Aucun changement appliqué.'}finally{restore.disabled=false}
  });
  if(release){
   row.classList.add('releaseCopy');
   const file=make('a','secondary','Télécharger le JSON');
   const ga=release==='ga';
   file.href='/api/rc1/versions?release='+(ga?'ga':'1')+'&download=1';
   file.download='My-Library-'+(ga?'1.1.0-GA':'1.0')+'-sauvegarde.json';
   const actions=make('div','releaseActions');actions.append(file,restore);
   row.append(make('strong','',ga?'Sauvegarde GA':'Sauvegarde 1.0'),meta,actions);box.prepend(row)
  }else{row.append(meta,restore);box.append(row)}
 };
 await persistChain;
 const db=await cache8;
 if(db){
  try{
   const month=await request8(db.transaction('library').objectStore('library').get(cacheName+'-month'));
   if(month?.data)add('Copie mensuelle locale',month.at,month.data.books.length,async()=>month.data);
   const tx=db.transaction('copies'),st=tx.objectStore('copies'),keys=await request8(st.getAllKeys());
   for(const k of keys.reverse()){
    const x=await request8(db.transaction('copies').objectStore('copies').get(k));
    if(x?.name===cacheName)add('Sur cet appareil',x.at,x.data.books.length,async()=>(await request8(db.transaction('copies').objectStore('copies').get(k)))?.data)
   }
  }catch{}
 }
 let offline=false;
 if(ONLINE&&navigator.onLine){
  try{
   const versions=await request7('GET',null,-1,'versions');
   const release=versions.release;
   if(release)add('Catalogue et carnet',release.at,release.count,async()=>(await request7('GET',null,-1,'versions?release=1')).data,true);
   const ga=versions.ga;
   if(ga)add('Catalogue et carnet · '+quantity(ga.owned,'livre')+' en bibliothèque',ga.at,ga.count,async()=>(await request7('GET',null,-1,'versions?release=ga')).data,'ga');
   if(versions.origin)add('Catalogue d’origine',versions.origin.at,versions.origin.count,async()=>(await request7('GET',null,-1,'versions?origin=1')).data);
   for(const v of versions.items.filter(v=>!versions.origin||v.revision!==1))add('Version privée n° '+v.revision,v.at,v.count,async()=>(await request7('GET',null,v.revision,'versions')).data);
  }catch{offline=true}
 }
 $('snapNote').textContent=(box.children.length?'Tu peux restaurer une copie de cet appareil ou une version de ton espace privé.':'Les sauvegardes apparaîtront ici après ta première modification.')+(ONLINE&&(offline||!navigator.onLine)?' Versions distantes indisponibles.':'')
}
function dateTime8(date){return new Intl.DateTimeFormat('fr',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date(date))}
$('snapOpen').onclick=copies8;
$('snapClose').onclick=()=>$('backups8').close();
$('cacheInfo').textContent=ONLINE?'Après la première ouverture, une copie de tes livres reste accessible hors connexion dans ce navigateur. Les changements sont envoyés à la reconnexion. La caméra lit les codes localement. Les nouvelles notices et les couvertures non mémorisées nécessitent Internet.':'Tes livres et les sauvegardes restent dans ce navigateur. Pense à exporter tes données avant de changer de fichier ou d’appareil.';
