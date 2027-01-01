// The two builds share the record format. Only the private build talks to /api/shelf.
const ONLINE=__SYNC__;
const localKey='ml-trial-7-store';
const pendingKey='ml-rc1-changes';
const books=[];
let openingWork=Promise.resolve(),checkedAt=0,accessRefused=false;
function noteSync(){
 checkedAt=Date.now();
 try{localStorage.setItem('ml8-checked-at',String(checkedAt))}catch{}
}
try{checkedAt=Number(localStorage.getItem('ml8-checked-at'))||0}catch{}

let listens=[],changes=[],section8='reading',view8='grid',year8=new Date().getFullYear();
try{view8=localStorage.getItem('ml8-view')||'grid'}catch{}
if(view8==='shelves')view8='gallery';
if(!['compact','grid','gallery','tree'].includes(view8))view8='grid';
const validDay8=t=>typeof t==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t)&&Number.isFinite(Date.parse(t))?t:'';

let shelfKind='books';
let log=[],filter7='all',sort7='latest',revision=0,dirty=false,fullReplace=false,conflict=false,syncing=false,readingRemote=false,editNumber=0,ready7=false,changedAt=null,waiting=null,writeTimer,importDraft;
const number7=(value,max=99999)=>Math.min(max,Math.max(0,Math.floor(+value||0)));
const status7={unknown:'Non renseigné',unread:'À lire',reading:'En cours',read:'Terminé',abandoned:'Abandonné'};
const quantity=(n,one,many=one+'s')=>n+' '+(n>1?many:one);
const uid7=()=>crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const safeCover=v=>typeof v==='string'&&(/^https:\/\//.test(v)||storedCovers.includes(v)||(v.length<=14500&&/^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)))?v:'';
const day7=(v=new Date())=>{const d=new Date(v);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function cleanBook(b){
 if(!b||typeof b.title!=='string'||!b.title.trim()||!Object.hasOwn(group,b.collection))throw Error('Chaque livre doit avoir un titre et une collection reconnue.');
 const s=(v,n=250)=>String(v??'').trim().slice(0,n);
 const pages=number7(b.pages),page=Math.min(pages||99999,number7(b.page));
 const obj={title:s(b.title,500),author:s(b.author,500)||'Auteur inconnu',id:s(b.id,120)||uid7(),collection:b.collection,page,pages,
  favorite:!!b.favorite,rating:number7(b.rating,5),summary:s(b.summary||b.description,10000),color:/^#[0-9a-f]{6}$/i.test(b.color)?b.color:'#756356',
  cover:safeCover(b.cover)||storedCovers[Number.isInteger(b.coverRef)?b.coverRef:-1]||'',status:Object.hasOwn(status7,b.status)?b.status:page&&page===pages?'read':page?'reading':'unread'};
 for(const k of ['notes','location','genre','edition','publisher','published','year','source','isbn','uncertain'])obj[k]=s(b[k],k==='notes'?10000:500);
 if(b.series&&number7(b.volume,9999)){obj.series=s(b.series,150);obj.volume=number7(b.volume,9999)}
 if(Array.isArray(b.extraCopies)&&b.extraCopies.length)obj.extraCopies=b.extraCopies.slice(0,99).map(x=>mangaStates.includes(x)?x:'');
 if(mangaStates.includes(b.condition))obj.condition=b.condition;
 if(obj.volume&&number7(b.seriesSize,9999)>=obj.volume)obj.seriesSize=number7(b.seriesSize,9999);
 if(obj.status==='read'&&pages)obj.page=pages;
 obj.quotes=(Array.isArray(b.quotes)?b.quotes:[]).filter(q=>typeof q?.text==='string'&&q.text.trim()).slice(0,200).map(q=>({text:s(q.text,2500),page:number7(q.page),at:validDay8(q.at)||day7()}));
 obj.loans=(Array.isArray(b.loans)?b.loans:[]).filter(x=>x&&x.who&&validDay8(x.out)).slice(0,200).map(x=>({who:s(x.who,100),out:x.out,due:validDay8(x.due),back:validDay8(x.back)}));
 return obj
}
function packBook(b){
 const i=storedCovers.indexOf(b.cover);
 const packed={...b,...(b.extraCopies?{extraCopies:[...b.extraCopies]}:{}),quotes:(b.quotes||[]).map(q=>({...q})),loans:(b.loans||[]).map(l=>({...l}))};
 if(i>=0){delete packed.cover;packed.coverRef=i}
 for(const k of Object.keys(packed))if((packed[k]===''&&k!=='author')||(Array.isArray(packed[k])&&!packed[k].length))delete packed[k];
 return packed;
}
const snapshot=()=>({format:'my-library-8',listens:listens.map(a=>({...a})),dismissedRC:[...dismissedRC],changes:changes.map(e=>({...e})),books:books.map(packBook),log:log.map(x=>({...x})),goal});
const examples=()=>({books:sampleBooks,goal:12,log:sampleLog});
__PRIORITY__
function decodeListens(data=[]){
 if(!Array.isArray(data)||data.length>3000)throw Error('Carnet audio invalide.');
 const seen=new Set();
 return data.map(a=>{
  const clean=(v,n)=>String(v||'').trim().slice(0,n);
  const title=clean(a?.title,500),author=clean(a?.author,500),id=clean(a?.id,120)||uid7();
  const date=validDay8(a?.date),duration=number7(a?.duration,59999),position=a?.finished?duration:number7(a?.position,59999);
  if(!title||!author||!date||seen.has(id)||(!a.finished&&duration&&position>=duration))throw Error('Vérifie les titres, les dates et les durées des livres audio.');
  seen.add(id);
  return {id,title,author,date,narrator:clean(a.narrator,200),note:clean(a.note,2000),finished:!!a.finished,duration,position}
 })
}
function decode7(input,fromFile=false){
 const list=Array.isArray(input)?input:input?.books;
 if(!Array.isArray(list)||list.length>3000)throw Error('Fichier invalide. Choisis un export JSON de My Library de 3 000 livres maximum.');
 const result=[],events=[],ids=new Set();
 let skipped=0;
 const record=(id,e)=>{
  if(!e||!ids.has(id)||typeof e.date!=='string')return;
  const date=/^\d{4}-\d{2}-\d{2}$/.test(e.date)?e.date+'T12:00:00':e.date;
  if(!Number.isFinite(Date.parse(date)))return;
  events.push({id,date:new Date(date).toISOString(),pages:number7(e.pages),finished:!!(e.done||e.finished)});
 };
 for(const v of list){
  const b=cleanBook(v);
  if(ids.has(b.id)){skipped++;continue}
  ids.add(b.id);result.push(b);
  if(!Array.isArray(input.log)&&Array.isArray(v.history))for(const e of v.history)record(b.id,e);
 }
 if(Array.isArray(input.log))for(const e of input.log)record(String(e?.id),e);
 if(events.length>30000)throw Error('Le carnet dépasse 30 000 entrées.');
 const changeList=(Array.isArray(input.changes)?input.changes:[]).filter(e=>e&&typeof e.text==='string'&&Number.isFinite(Date.parse(e.at))).slice(0,250).map(e=>({at:new Date(e.at).toISOString(),text:e.text.slice(0,800),id:String(e.id||'').slice(0,120)}));
 skipped+=joinCollections(result,events,changeList,fromFile&&input.format!=='my-library-8');
 const dismissed=Array.isArray(input.dismissedRC)?[...new Set(input.dismissedRC.filter(k=>/^rc4-g?\d{1,6}$/.test(k)))].slice(0,6000):[];
 return {listens:decodeListens(input.listens),changes:changeList,dismissedRC:dismissed,books:result,log:events,goal:Math.max(1,number7(input.goal||12,999)),skipped};
}
function loadShelf(input){
 const decoded=decode7(input);books.splice(0,books.length,...decoded.books);listens=decoded.listens;log=decoded.log;goal=decoded.goal;changes=decoded.changes;dismissedRC=decoded.dismissedRC;feedCache=null;searchIndexClearRC();if(typeof queueRanking==='function')queueRanking();
}
function searchIndexClearRC(){if(typeof searchIndex8!=='undefined')searchIndex8=new WeakMap()}
function changeInfo(short,long,err=false){
 $('dataBtn').toggleAttribute('data-error',err);
 const compact=$('syncStatus');
 if(compact.textContent!==short)compact.textContent=short;
 $('storeInfo').textContent=long;
 const stamp=$('lastChecked7');
 stamp.hidden=!ONLINE||!checkedAt;
 if(!stamp.hidden)stamp.textContent='Dernière synchro réussie · '+new Date(checkedAt).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
 $('resolve').hidden=!conflict;
 if(typeof refreshRecovery==='function')refreshRecovery();
 $('refreshData').hidden=!ONLINE||conflict;
 $('refreshData').disabled=syncing||readingRemote;
 $('inventory').textContent=quantity(books.length,'livre')+' · '+quantity(log.length,'séance')+' · '+quantity(listens.length,'écoute');
 $('dataBtn').title='Mes données · '+long;
}
function info7(){
 const at=changedAt?new Date(changedAt).toLocaleTimeString('fr',{hour:'2-digit',minute:'2-digit'}):'';
 if(conflict)return changeInfo('Conflit à résoudre','La version de cet appareil n’a pas remplacé celle de l’autre appareil.',true);
 if(syncing)return changeInfo('Enregistrement…','Envoi de tes modifications à ton espace privé.');
 if(readingRemote)return changeInfo('Synchronisation…','Vérification du catalogue privé.');
 if(waiting)return changeInfo(waiting.short,waiting.long,true);
 if(!ONLINE)return changeInfo('Sur cet appareil','La sauvegarde est locale. Ouvre ce même fichier dans le même navigateur. Pour changer d’appareil, exporte tes données.');
 if(dirty)return changeInfo('En attente','Enregistrement en attente de connexion.',true);
 if(!revision)return changeInfo('Connexion…','Ouverture de ton espace privé.');
 const clock=checkedAt?new Date(checkedAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'';
 changeInfo(clock?'Synchronisé · '+clock:'Livres synchronisés','Catalogue à jour'+(at?' · modifié à '+at:'')+'.');
}
async function request7(method='GET',body=null,known=-1,endpoint='shelf'){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
 try{
  const path='/api/rc1/'+endpoint+(known<0?'':'?rev='+known);
  const r=await fetch(path,{method,signal:ctrl.signal,credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-ML-Trial':'8',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Object.assign(Error('Lecture impossible'),{status:r.status});
  const data=await r.json();if(!Number.isInteger(data.revision))throw Error('Réponse invalide');
  return data;
 }finally{clearTimeout(timer)}
}
function markError(e){
 if([401,403].includes(e.status)){
  accessRefused=true;
  try{localStorage.setItem('ml8-reconnect','1')}catch{}
  if(typeof closeExpiredSession==='function')closeExpiredSession();
 }
 if([401,403].includes(e.status))waiting={short:'Se reconnecter',long:'Ta session a expiré. Exporte tes modifications locales, puis rouvre le lien avec ton compte.'};
 else if([413,422].includes(e.status))waiting={short:'À vérifier',long:'La sauvegarde n’a pas été acceptée. Exporte une copie et vérifie la taille du catalogue.'};
 else waiting={short:dirty?'À synchroniser':'Hors connexion',long:dirty?'Ces changements ne sont pas encore synchronisés. Le prochain essai est automatique. Une copie est conservée sur cet appareil si le stockage est disponible.':'Serveur inaccessible. Ta copie actuelle reste visible.'};
}
async function init7(){
 if(ready7&&!accessRefused)return true;
 accessRefused=false;
 const label=$('enter').querySelector('.cta'),saved=label.innerHTML;
 $('enter').disabled=$('useKey').disabled=true;
 $('demoNote').classList.remove('error');
 label.textContent='Ouverture…';
 try{
  await boot8();if(accessRefused)return false;
  $('demoNote').textContent=ONLINE?'1.2.3 · Espace privé':'1.2.3 · Sur cet appareil';
  return true;
 }catch(e){
  $('demoNote').classList.add('error');
  $('demoNote').textContent=ONLINE?'La première ouverture nécessite Internet. Vérifie aussi ta session.':'Stockage bloqué. Ouvre le fichier dans Chrome et autorise les données locales.';
  return false
 }finally{label.innerHTML=saved;$('enter').disabled=$('useKey').disabled=false}
}
function clearPending(){try{sessionStorage.removeItem(pendingKey)}catch{}}
function rememberPending(){
 try{sessionStorage.setItem(pendingKey,JSON.stringify({revision,fullReplace,data:lastState||snapshot()}))}catch{waiting={short:'En mémoire',long:'Le navigateur ne permet pas de garder ce brouillon. Exporte une sauvegarde avant de quitter.'}}
}
function save7(reason='',book=null){
 const priorState=lastState;
 joinCollections(books,log,changes);
 const changed=!lastState||lastState.books.length!==books.length||books.some((b,i)=>{
  const old=lastState.books[i];
  return !old||['title','author','favorite','genre','rating','collection','series','volume'].some(k=>(old[k]||'')!==(b[k]||''))
 })||JSON.stringify(lastState.dismissedRC||[])!==JSON.stringify(dismissedRC);
 if(changed&&typeof trackFirstWriter==='function')trackFirstWriter(lastState?.books,books);
 if(changed){feedCache=null;if(typeof queueRanking==='function')queueRanking()}
 editNumber++;dirty=ONLINE;waiting=null;
 searchIndex8=new WeakMap();capture8(reason,book);snapshotPrev();
 if(typeof offerUndo==='function')offerUndo(priorState);
 if(ONLINE){rememberPending();queueSend()}
 info7()
}
function queueSend(){clearTimeout(writeTimer);writeTimer=setTimeout(send7,100)}
async function send7(retry=true){
 if(!ONLINE||!ready7||syncing||!dirty||conflict||readingRemote)return;
 if(!navigator.onLine){markError({});info7();return}
 const version=editNumber,base=revision,data=lastState||snapshot();
 syncing=true;info7();
 try{
  const r=await request7('PUT',{revision:base,data});revision=r.revision;changedAt=r.at;
  dirty=version!==editNumber;waiting=null;
  if(!dirty){noteSync();fullReplace=false;clearPending()}else{rememberPending();queueSend()}
  mirror8(lastState);
 }catch(e){
  if(e.status===409){
   if(retry&&await reconcile7()){
    if(dirty){syncing=false;return await send7(false)}
    noteSync()
   }else if(retry&&(version!==editNumber||hasDialog()||assistantBusy||importDraft)){
    // Retry from the latest draft after the reader finishes editing.
    waiting={short:'En attente',long:'Reprise de la synchronisation après la modification en cours.'}
   }else{
    conflict=true;notice('Deux versions à vérifier dans « Mes données ».')
   }
  }
  else markError(e)
 }finally{syncing=false;info7()}
}
const hasDialog=()=>!!document.querySelector('dialog[open]:not(#dataPanel)');
async function pull7(manual=false){
 if(!ONLINE||!ready7)return;
 if(navigator.onLine&&(manual||(!document.hidden&&loginPane.hidden))&&(!hasDialog()||$('appearanceDialog').open))syncAppearance8();
 if(conflict||syncing||readingRemote)return;
 if(!navigator.onLine){markError({});info7();return}
 if(dirty){if(!hasDialog()||!waiting)return send7();return}
 if(hasDialog()||assistantBusy||(!manual&&($('dataPanel').open||document.hidden||!loginPane.hidden)))return;
 readingRemote=true;if(manual)info7();
 try{
  const remote=await request7('GET',null,revision);
  if(remote.revision<revision){conflict=true;waiting=null;return}
  if(ready7&&!dirty&&remote.data&&remote.revision>revision&&!hasDialog()&&!assistantBusy&&!importDraft){
   loadShelf(remote.data);revision=remote.revision;changedAt=remote.at;snapshotPrev();render();notice('Catalogue actualisé');
  }
  if(!dirty&&remote.revision===revision){noteSync();waiting=null}
 }catch(e){markError(e)}
 finally{readingRemote=false;info7();if(dirty)queueSend()}
}
function confirm7(question,verb){
 $('question7').textContent=question;$('yes7').textContent=verb;
 const d=$('confirm7');d.returnValue='';d.showModal();
 return new Promise(resolve=>{d.addEventListener('close',()=>resolve(d.returnValue==='yes'),{once:true})});
}
$('no7').onclick=()=>$('confirm7').close('no');
$('yes7').onclick=()=>$('confirm7').close('yes');
$('refreshData').onclick=()=>pull7(true);
$('useServer').onclick=async()=>{
 const serial=editNumber;
 if(!await confirm7('Abandonner les changements non envoyés de cet appareil et charger la version distante ?','Charger'))return;
 try{const r=await request7();if(!conflict||serial!==editNumber||!$('dataPanel').open)return;if(!r.data)throw Error();loadShelf(r.data);revision=r.revision;changedAt=r.at;dirty=conflict=fullReplace=false;waiting=null;noteSync();clearPending();snapshotPrev();render();info7()}
 catch{$('fileAlert').textContent='Réessaie une fois connecté.'}
};
$('useHere').onclick=async()=>{
 const base=revision,serial=editNumber;
 try{
  const head=await request7();
  const valid=()=>conflict&&serial===editNumber&&base===revision&&$('dataPanel').open;
  if(!valid())return;
  if(!await confirm7('Remplacer la copie du compte ('+quantity(head.data.books.length,'livre')+') par celle de cet appareil ('+quantity(books.length,'livre')+') ?','Remplacer'))return;
  if(!valid())return;
  revision=head.revision;conflict=false;fullReplace=true;save7();await send7()
 }
 catch{$('fileAlert').textContent='Réessaie une fois connecté.'}
};
$('storeLabel').textContent=ONLINE?'1.2.3 · Espace privé':'1.2.3 · Version locale';
$('sessionInfo').textContent=ONLINE?'Cette version utilise ton compte ChatGPT. Tes livres et ton carnet sont synchronisés entre les appareils qui ouvrent ce lien avec le même compte.':'Cette version enregistre les livres et le carnet dans ce navigateur uniquement.';
$('dataBtn').onclick=()=>{info7();$('dataPanel').showModal();$('dataPanel').scrollTop=0};
$('dataClose').onclick=()=>$('dataPanel').close();
$('dataPanel').onclose=()=>{clearDraft();$('fileAlert').textContent=''};
$('exportData').onclick=()=>{
 const file=new Blob([JSON.stringify(snapshot())],{type:'application/json'});
 const url=URL.createObjectURL(file),a=make('a');a.href=url;a.download='My-Library-1.2.3-'+day7()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
 if(typeof markExport==='function')markExport()
};
function clearDraft(){importDraft=null;$('confirmImport').hidden=true;$('importFile').value=''}
$('importData').onclick=()=>{clearDraft();$('importFile').click()};
$('cancelImport').onclick=clearDraft;
$('importFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;$('fileAlert').textContent='';
 try{
  if(file.size>64000000)throw Error('Ce fichier dépasse 64 Mo.');
  const input=JSON.parse(await file.text()),draft=decode7(input,true);
  if(!draft.books.length&&!['my-library-7','my-library-8'].includes(input?.format))throw Error('Aucun livre reconnu.');
  const {skipped,...payload}=draft;
  payload.format='my-library-8';payload.books=payload.books.map(packBook);
  if(ONLINE&&!fitsShelf(payload,revision))throw Error('Ce catalogue dépasse la taille disponible pour la synchronisation.');
  importDraft=draft;
  $('fileInfo').textContent=quantity(draft.books.length,'livre')+' et '+quantity(draft.log.length,'séance')+' · '+quantity(draft.listens.length,'écoute')+(draft.skipped?' · '+quantity(draft.skipped,'doublon écarté','doublons écartés'):'')+'. Cette copie remplacera toutes les données du catalogue'+(ONLINE?' sur tes appareils connectés':' sur cet appareil')+'. Exporte ta sauvegarde avant de continuer si tu veux la conserver.';
  $('confirmImport').hidden=false;$('applyImport').focus();
 }catch(err){clearDraft();$('fileAlert').textContent=err instanceof SyntaxError?'JSON illisible. Sélectionne une sauvegarde de My Library.':err.message}
};
function replaceTest(input,reason='Remplacement du catalogue'){
 loadShelf(input);fullReplace=ONLINE;save7(reason);$('dataPanel').close();filter7='all';sort7='latest';go('owned');notice('Catalogue mis à jour')
}
$('applyImport').onclick=()=>{if(importDraft)replaceTest(importDraft,'Import du catalogue')};
const shelfWatch=ONLINE?syncLoop():null;
window.addEventListener('beforeunload',event=>{if(dirty&&!savedInBrowser){event.preventDefault();event.returnValue=''}});
