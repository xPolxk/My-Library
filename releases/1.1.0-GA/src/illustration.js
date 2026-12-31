// Paris Data, Tous les documents des bibliothèques de prêt (ODbL).
// Candidate EANs are only used for display. Never infer an edition or ISBN on a user's record.
const editionIndex=__EDITION_CODES__;
const foldJacket=s=>norm(s).replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]/g,'');
function jacketId(b){
 let h=2166136261;
 for(const c of foldJacket(b.title)+'/'+foldJacket(b.author))h=Math.imul(h^c.charCodeAt(0),16777619);
 return (h>>>0).toString(16).padStart(8,'0')
}
function jacketCodes(b){
 const code=canonical(b.isbn);
 if(code)return [code];
 if(!b.author||b.volume>1)return [];
 return editionIndex[jacketId(b)]||[]
}
function plate(b){
 const hash=parseInt(jacketId(b),16),title=norm(b.title),kind=norm(b.genre);
 const options=/haiku|japon/.test(title)?[4,9]:/chat/.test(title)?[12]:/ocean|mer |vague|marin/.test(title)?[0,7,14]:/astronomie|univers|cosmos|temps|etoile|astronaute/.test(title)?[8,2]:/theatre/.test(kind)?[6,10,13]:/philosophie/.test(kind)?[6,13,5,11]:/poesie/.test(kind)?[1,2,4,5,9,15,7,14]:/manga/.test(kind)?[4,7,9,12,11,0,6]:null;
 const i=options?options[(hash>>>3)%options.length]:hash%16;
 const c=make('div','cover artPlate'),copy=make('div','plateCopy');
 c.setAttribute('aria-hidden','true');c.title='Illustration My Library';
 c.style.setProperty('--pos-x',((i%4)*100/3)+'%');c.style.setProperty('--pos-y',(Math.floor(i/4)*100/3)+'%');
 copy.append(make('span','plateBy',b.author),make('span','plateName',b.title));
 c.append(copy);return c
}
let coverMode=local8('edition-images','ask');
function forgetBadCover(url){
 if(!navigator.onLine||!url.startsWith('https://'))return;
 try{navigator.serviceWorker?.controller?.postMessage({type:'cover-failed',url})}catch{}
}
const autoCoverQueue=[],goodImages=new Map(),badImages=new Set();
let liveCovers=0,lastCoverTime=0,coverTimer;
function coverNotice(node,str){node.title=str;const host=node.closest('.detail');if(host){const tip=host.parentElement.querySelector('.editionCredit');if(tip)tip.textContent=str}}
function automaticSources(b){
 const codes=jacketCodes(b);
 return codes.slice(0,2).map(c=>'https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN='+c+'&couverture=1')
 .concat(codes.slice(0,1).map(c=>'https://covers.openlibrary.org/b/isbn/'+c+'-M.jpg?default=false'))
}
function runCoverQueue(){
 if(coverMode!=='on'){autoCoverQueue.length=0;return}
 if(document.hidden||!autoCoverQueue.length||liveCovers>=3)return;
 clearTimeout(coverTimer);
 const delay=Math.max(0,380-(Date.now()-lastCoverTime));
 if(delay){coverTimer=setTimeout(runCoverQueue,delay);return}
 const task=autoCoverQueue.shift();
 const {b,c}=task;
 if(!c.isConnected||!c.getClientRects().length)return runCoverQueue();
 const urls=automaticSources(b),hint=goodImages.get(urls[0]);
 const url=hint&&!badImages.has(hint)?hint:urls.find(s=>!badImages.has(s));
 if(!url){coverNotice(c,'Illustration My Library · Aucune image d’édition disponible.');return runCoverQueue()}
 const img=make('img');img.alt='Couverture de '+b.title;img.referrerPolicy='no-referrer';img.decoding='async';
 const isBnF=url.includes('openapi.bnf.fr');
 liveCovers++;lastCoverTime=Date.now();
 let ended=false;
 const end=ok=>{
  if(ended)return;ended=true;
  img.onload=img.onerror=null;clearTimeout(timer);liveCovers--;
  if(ok){
   goodImages.set(urls[0],url);
   const credit=(isBnF?'Bibliothèque nationale de France':'Open Library')+' · '+new Date().toLocaleDateString('fr-FR')+(canonical(b.isbn)?'':' · Édition indicative');
   if(c.isConnected&&coverMode==='on'){c.append(img);coverNotice(c,credit)}
  }else if(navigator.onLine){
   badImages.add(url);forgetBadCover(url);
   if(c.isConnected)autoCoverQueue.push(task)
  }
  runCoverQueue()
 };
 const timer=setTimeout(()=>end(false),7000);
 img.onload=()=>end(img.naturalWidth>38&&img.naturalHeight>50);
 img.onerror=()=>end(false);img.src=url;
 runCoverQueue()
}
const jacketTasks=new WeakMap();
const visibleJackets=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
 for(const entry of entries){
  const c=entry.target;
  if(!entry.isIntersecting)continue;
  visibleJackets.unobserve(c);
  const b=jacketTasks.get(c);
  if(!b||coverMode!=='on')continue;
  if(c.closest('dialog'))autoCoverQueue.unshift({b,c});else autoCoverQueue.push({b,c})
 }
 runCoverQueue()
},{rootMargin:'100px'}):null;
function watchJacket(b,c){
 if(coverMode!=='on'||!visibleJackets)return;
 if(!b.isbn&&!editionData.ready()){
  editionData.read().then(ok=>{if(ok&&c.isConnected)watchJacket(b,c)});
  return
 }
 if(!jacketCodes(b).length)return;
 jacketTasks.set(c,b);visibleJackets.observe(c)
}
function coverHint(b){
 if(!needsPicture(b))return '';
 if(coverMode!=='on'&&jacketCodes(b).length)return 'Illustration My Library · Couvertures en ligne désactivées.';
 if(coverMode==='on'&&jacketCodes(b).length)return 'Illustration My Library en attendant une couverture disponible.';
 return 'Illustration My Library · Édition non identifiée.'
}
async function askCovers(){
 const ticket=jacketPanel('Couvertures des livres');
 if(!editionData.ready()){
  jacketBody.textContent='Recherche des éditions…';await editionData.read();
  if(ticket!==jacketRun||!jacketPopup.open)return;
  jacketBody.replaceChildren()
 }
 const n=books.filter(b=>b.collection==='owned'&&jacketCodes(b).length).length;
 jacketBody.append(make('h3','',quantity(n,'référence reconnue','références reconnues')),make('p','muted','Les photos et les couvertures déjà choisies sont prioritaires. Pour les autres, My Library peut charger les images au fil du défilement, y compris dans la wishlist et les suggestions.'));
 const group=make('div','coverPolicy');
 group.append(make('p','','Si tu actives cette option, ce navigateur enverra les ISBN correspondants à la Bibliothèque nationale de France et, si nécessaire, à Open Library. Ils pourront identifier les ouvrages affichés. Tes notes, ton statut de lecture et tes listes ne sont pas transmis.'));
 group.append(make('p','muted','Sans ISBN sur ta fiche, l’édition proposée peut être différente. Une illustration My Library reste visible en l’absence de photo. Ce choix se modifie dans Mes données.'));
 const set=v=>{
  coverMode=v;keep8('edition-images',v);badImages.clear();autoCoverQueue.length=0;
  $('jacketDialog').close();if($('dataPanel').open)$('dataPanel').close();updateCoverLabel();render();notice(v==='on'?'Images d’édition activées sur cet appareil':'Couvertures locales uniquement')
 };
 const controls=make('div','studioFooter');
 controls.append(action(coverMode==='on'?'Garder les images en ligne':'Activer les images en ligne',()=>set('on'),'primary'),action(coverMode==='on'?'Désactiver':'Rester en local',()=>set('off')));
 const source=make('a','pgSource','Paris Data · Bibliothèques de prêt · ODbL, 27 décembre 2026');
 source.href='https://opendata.paris.fr/explore/dataset/tous-les-documents-des-bibliotheques-de-pret/';source.target='_blank';source.rel='noopener noreferrer';
 jacketBody.append(group,controls,source);
}
function updateCoverLabel(){$('onlineImages').textContent='Couvertures en ligne · '+(coverMode==='on'?'Activées':'Désactivées')}
$('onlineImages').onclick=askCovers;updateCoverLabel();
const retryJackets=new WeakMap();
window.addEventListener('online',()=>{
 const retry=badImages.size||failedJackets.size||coverMode==='on';
 badImages.clear();failedJackets.clear();
 if(!retry||!ready7||!loginPane.hidden||current==='add'||hasDialog())return;
 for(const node of $('content').querySelectorAll('.artPlate')){
  const book=retryJackets.get(node);
  if(book&&!node.querySelector('img'))node.replaceWith(cover(book))
 }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)runCoverQueue()});
