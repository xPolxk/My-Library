let walls8,styleInFlight=false,styleSerial=0,styleTimer,restyling=false,styleMismatch=false,styleQueued='',firstStyleRead=true;
function local8(k,def=''){try{return localStorage.getItem('ml8-'+k)??def}catch{return def}}
function keep8(k,v){try{localStorage.setItem('ml8-'+k,String(v))}catch{}}
let styleRev=+local8('style-rev','0'),stylePending=local8('push-style')==='1';
const shareStyle=$('shareStyle8'),sharePhotos=$('sharePhotos8'),hubPhotos=$('syncPhotosRC');
const wallKeys=['lock','home'];
// Keep a shallow, per-revision reference to the two scenes. Colour changes
// should not re-encode or re-upload a pair of unchanged personal pictures.
let lastScenes=null,unreadableWallRevision=-1;
function rememberScenes(walls,share){
 lastScenes={walls,share,revision:styleRev}
}
function sameScenes(walls,share){
 const last=lastScenes;
 if(!last||last.revision!==styleRev||last.share!==share)return false;
 return wallKeys.every(k=>{
  const a=walls[k],b=last.walls[k];
  return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(field=>a[field]===b[field])
 })
}
function tones8(){
 return {auto:local8('wallAccent')==='1',night:local8('nightWarm')==='1',level:Number(local8('night-level',50))}
}
function applyTones8(value){
 if(!value||typeof value.auto!=='boolean'||typeof value.night!=='boolean'||!Number.isFinite(value.level))return;
 keep8('wallAccent',+value.auto);keep8('nightWarm',+value.night);
 keep8('night-level',Math.max(5,Math.min(100,value.level)));
 if(typeof wallHost8!=='undefined')wallHost8.effects?.receive()
}
const containsPhoto=walls=>wallKeys.some(k=>walls?.[k]?.source==='photo');
shareStyle.checked=ONLINE&&local8('share-style','1')==='1';
sharePhotos.checked=ONLINE&&local8('photos')==='1';
function updateStyleControls(){
 sharePhotos.disabled=!shareStyle.checked;
 hubPhotos.checked=shareStyle.checked&&sharePhotos.checked;
 $('syncWallCheck').checked=hubPhotos.checked;
 for(const id of ['prefs8','syncWallBox','wallSyncRC'])$(id).hidden=!ONLINE
}
updateStyleControls();
function styleNote(text){
 $('styleState8').textContent=text;$('wallStateRC').textContent=text
}
function motionLayer(){
 return typeof wallHost8==='undefined'?null:wallHost8.motion
}
async function readyWallLayers(){
 await walls8.ready;
 if(typeof wallHost8!=='undefined'&&!wallHost8.motion&&document.readyState!=='complete'){
  await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}))
 }
 const layer=motionLayer();
 if(layer)await layer.ready;
 return layer
}
function hasAnimation(layer){return !!layer&&wallKeys.some(k=>layer.read()[k]?.active)}
function idleStyle(){
 if(!shareStyle.checked)return 'Synchronisation de l’ambiance suspendue sur cet appareil.';
 if(styleMismatch)return 'Deux ambiances différentes. Choisis « Envoyer » ou « Récupérer ».';
 if(stylePending)return 'Modifications en attente de synchronisation.';
 if(hasAnimation(motionLayer())&&local8('motion')!=='1'&&wallKeys.some(k=>motionLayer().read()[k]?.active&&!motionLayer().read()[k].fromAccount))return 'Animation locale. Touche « Envoyer » pour la partager entre tes appareils.';
 if(sharePhotos.checked)return 'Envoi automatique activé pour les deux écrans.';
 if(hasAnimation(motionLayer()))return 'Animations reçues. L’envoi depuis cet appareil est désactivé.';
 const w=walls8?.read();
 if(w&&wallKeys.some(k=>w[k].source==='photo'&&!w[k].fromAccount))return 'Photo locale. Active l’envoi pour la retrouver sur tes autres appareils.';
 if(w&&containsPhoto(w))return 'Photos reçues du compte. L’envoi des nouvelles photos est désactivé.';
 return 'Les décors s’adaptent à l’écran. Pour garder la même illustration, touche « Envoyer » sur l’appareil de ton choix.'
}
styleNote(idleStyle());
function styleChanged8(){
 if(!shareStyle.checked||restyling)return;
 styleSerial++;stylePending=true;keep8('style-attempt','');keep8('push-style',1);clearTimeout(styleTimer);
 styleNote(idleStyle());styleTimer=setTimeout(()=>syncAppearance8(),400)
}
async function smallPhoto8(data){
 if(data.length<740000)return data;
 const im=new Image();im.src=data;await im.decode();
 const canvas=document.createElement('canvas');
 for(const size of [1660,1320,1040,780]){
  const ratio=Math.min(1,size/Math.max(im.width,im.height));
  canvas.width=Math.max(1,Math.round(im.width*ratio));canvas.height=Math.max(1,Math.round(im.height*ratio));
  canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
  let encoded=canvas.toDataURL('image/webp',.81);
  if(!encoded.startsWith('data:image/webp;'))encoded=canvas.toDataURL('image/jpeg',.78);
  if(encoded.length<750000&&encoded.startsWith('data:image/'))return encoded
 }
 throw Error('photo')
}
function outboundPolicy(enable,savePhotos){
 shareStyle.checked=enable;sharePhotos.checked=savePhotos;
 keep8('share-style',+enable);keep8('photos',+savePhotos);keep8('motion',+savePhotos);
 if(!savePhotos){keep8('pending-motion',0);keep8('receive-walls',0);clearIncomingParts()}
 else if(hasAnimation(motionLayer()))keep8('pending-motion',1);
 styleSerial++;
 updateStyleControls()
}
function inboundWall(local,remote,allowSending,manual,receivePhotos){
 if(remote.source==='device')return local;
 if(!manual){
  if(remote.source==='photo'&&!receivePhotos)return local;
  if(local.source==='photo'&&!local.fromAccount&&!allowSending)return local
 }
 return {...remote,fromAccount:remote.source==='photo'}
}
async function syncAppearance8(force=''){
 if(!ONLINE||!shareStyle.checked||!walls8||(!force&&styleMismatch))return;
 if(styleInFlight){if(force)styleQueued=force;else if(!styleQueued)styleQueued='auto';return}
 if(!navigator.onLine){styleNote('Hors connexion. La synchronisation reprendra dès ton retour en ligne.');return}
 if($('paperEditor').open||$('toneEditor').hidden===false&&!force)return;
 styleInFlight=true;const ticket=styleSerial;let receiving=-1;
 if(force||stylePending)styleNote('Synchronisation de ton ambiance…');
 try{
  const motion=await readyWallLayers();
  const valid=()=>ticket===styleSerial&&shareStyle.checked&&!$('paperEditor').open&&($('toneEditor').hidden!==false||!!force);
  if(!valid())return;
  const r=await request7('GET',null,force||firstStyleRead?-1:styleRev,'style');
  if(!valid())return;
  // A phone can lose the response after the server saved this exact edit.
  const acknowledged=!force&&stylePending&&r.data?.attempt&&r.data.attempt===local8('style-attempt');
  if(!acknowledged&&!force&&stylePending&&r.revision!==styleRev&&r.data){
   styleMismatch=true;styleNote(idleStyle());return
  }
  if(force==='pull'&&!r.data){styleNote('Aucune ambiance disponible sur ton compte.');return}
  if(acknowledged){
   styleRev=r.revision;rememberScenes(walls8.read(),sharePhotos.checked)
  }else if(force==='push'||(!force&&(stylePending||!r.revision))){
   const originals=walls8.read(),allow=sharePhotos.checked;
   const keepWalls=!force&&r.revision>0&&sameScenes(originals,allow);
   const walls=keepWalls?{lock:{source:'device'},home:{source:'device'}}:walls8.read();
   if(!keepWalls)for(const k of wallKeys){
    const w=walls[k];delete w.fromAccount;
    if(force==='push'&&w.source==='books'&&!w.artwork)w.artwork=matchMedia('(max-aspect-ratio:11/10)').matches?'tall':'wide';
    if(w.source!=='photo'){w.photo='';continue}
    if(allow)w.photo=await smallPhoto8(w.photo);
    else{w.source='device';w.photo=''}
   }
   if(ticket!==styleSerial||!shareStyle.checked)return;
   let tracks=force==='push'&&motion&&!hasAnimation(motion)?{home:null,lock:null}:undefined;
   if(allow&&local8('motion')==='1'&&(force==='push'||local8('pending-motion')==='1')){
    if(!motion)throw wallProblem('Les fonds animés sont indisponibles. Recharge la page.');
    tracks=await publishWalls(motion.read(),valid);
    if(!valid())return
   }
   if(!valid())return;
   const attempt=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
   keep8('style-attempt',attempt);
   const answer=await request7('PUT',{revision:r.revision,keepWalls,replaceWalls:force==='push',data:{attempt,view:view8,walls,style:{...prefs,tones:tones8()},sharePhotos:allow,motion:tracks}},-1,'style');
   styleRev=answer.revision;rememberScenes(originals,allow);
  }else if(r.data){
   const {style,view,walls}=r.data;
   if(!Object.hasOwn(paletteOptions,style.palette)&&style.palette!=='custom')throw Error();
   if(!/^#[0-9a-f]{6}$/i.test(style.custom)||!['on','off'].includes(style.glass))throw Error();
   const local=walls8.read();
   const next={};
   const receive=local8('photos')!=='0'||local8('receive-walls')==='1';
   for(const k of wallKeys)next[k]=inboundWall(local[k],walls[k],sharePhotos.checked,force==='pull',receive||local[k].fromAccount);
   let received;
   if(r.data.motion&&(force==='pull'||receive)){
    if(!force&&r.revision===unreadableWallRevision)return;
    receiving=r.revision;
    if(!motion)throw wallProblem('Recharge la page pour recevoir les animations.');
    received=await receiveWalls(r.data.motion,motion,force==='pull',valid);
    if(!valid())return;
    if(received&&force!=='pull')for(const k of wallKeys){
     if(local[k].source==='photo'&&!local[k].fromAccount&&!sharePhotos.checked)received[k]=motion.read()[k]
    }
   }
   try{await walls8.write(next,received)}catch(e){
    // If old and staged files fill the quota, release only the temporary blocks.
    if(!received||e.message!=='mediaStore'||local8('incoming-parts')!=='1')throw e;
    await clearIncomingParts();
    if(!valid())return;
    await walls8.write(next,received)
   }
   if(received||force==='pull')await clearIncomingParts();
   if(force==='pull')keep8('receive-walls',1);
   unreadableWallRevision=-1;
   if(ticket!==styleSerial||!shareStyle.checked)return;
   restyling=true;applyTones8(style.tones);
   prefs={theme:style.theme,palette:style.palette,custom:style.custom,glass:style.glass,rc:style.rc};applyAppearance();
   const safeView=view==='shelves'?'gallery':view;if(view8!==safeView){view8=safeView;keep8('view',safeView);if(current!=='add'&&loginPane.hidden)render()}
   styleRev=r.revision;rememberScenes(walls8.read(),sharePhotos.checked);
  }else{styleNote(idleStyle());return}
  firstStyleRead=false;keep8('style-rev',styleRev);styleMismatch=false;
  if(ticket===styleSerial){stylePending=false;keep8('style-attempt','');keep8('push-style',0);keep8('pending-motion',0)}
  if(force==='pull'&&!r.data.motion&&hasAnimation(motion)){
   styleNote('Le compte ne contient aucune animation. Touche « Envoyer » sur l’appareil qui possède le fichier.')
  }else if(force==='pull'&&wallKeys.some(k=>r.data?.walls[k].source==='device')){
   styleNote('Une photo est restée sur l’autre appareil. Active l’envoi des photos dans sa palette.')
  }else styleNote((force==='pull'?'Ambiance récupérée. ':force==='push'?'Ambiance envoyée. ':'')+idleStyle())
 }catch(e){
  if(e.decoder||e.message==='mediaStore')unreadableWallRevision=receiving;
  if(e.status===409)styleMismatch=true;
  if(e.status===422&&typeof uploadedParts!=='undefined')uploadedParts.clear();
  if(e.wall||e.message==='mediaStore'){styleNote(e.wall?e.message:'Espace insuffisant. Les fonds actuels sont conservés.');return}
  if(e.status===401||e.status===403){styleNote('Session expirée. Rouvre ton espace privé.');return}
  styleNote(styleMismatch?idleStyle():e.status===413||e.status===422||e.message==='photo'?'Image refusée. Choisis une photo plus légère.':'Ambiance conservée sur cet appareil. Vérifie ta connexion et réessaie.')
 }finally{
  restyling=false;styleInFlight=false;
  const queued=styleQueued;styleQueued='';
  if(queued)queueMicrotask(()=>syncAppearance8(queued==='auto'?'':queued))
 }
}
shareStyle.onchange=()=>{
 keep8('share-style',+shareStyle.checked);styleSerial++;updateStyleControls();
 if(shareStyle.checked){firstStyleRead=true;syncAppearance8()}else styleNote(idleStyle())
};
function switchPhotos(enable){
 outboundPolicy(true,enable);
 if(enable){styleChanged8();clearTimeout(styleTimer);syncAppearance8()}
 else{styleNote('Envoi des fonds désactivé. Les fichiers déjà partagés restent sur le compte.')}
}
sharePhotos.onchange=()=>switchPhotos(sharePhotos.checked);
hubPhotos.onchange=()=>switchPhotos(hubPhotos.checked);
async function chooseStyle8(dir){
 const layer=await readyWallLayers();
 const push=dir==='push',withPhotos=push&&(containsPhoto(walls8.read())||hasAnimation(layer));
 const question=push?'Remplacer l’ambiance du compte par les deux fonds de cet appareil et ses réglages ?'+(withPhotos?' L’envoi automatique des photos, GIF et vidéos sera activé.':''):'Récupérer les réglages et les deux fonds du compte à la place des tiens ? Les prochains fonds, GIF et vidéos compris, seront reçus automatiquement.';
 if(!await confirm7(question,push?'Envoyer':'Récupérer'))return;
 if(!shareStyle.checked||withPhotos)outboundPolicy(true,withPhotos||sharePhotos.checked);
 if(push){styleChanged8();clearTimeout(styleTimer)}
 await syncAppearance8(dir)
}
for(const id of ['pushStyle','sendWallRC'])$(id).onclick=()=>chooseStyle8('push');
for(const id of ['pullStyle','getWallRC'])$(id).onclick=()=>chooseStyle8('pull');
$('appearanceDialog').addEventListener('close',()=>{if(stylePending&&!styleMismatch){clearTimeout(styleTimer);syncAppearance8()}});
