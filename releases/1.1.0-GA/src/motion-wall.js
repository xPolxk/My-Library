// Keep each animation separate from the still image underneath it.
// The wallpaper transaction commits both drafts together. Blob URLs are never stored.
function initMotionWall(host){
 const {editor,art,hub,dbPromise,slide,hint,refresh,syncControls}=host;
 const storage='motion-walls-1',screens=['home','lock'];
 let saved={},draft=null,ticket=0;
 const row=make('div');row.id='wpMotionRow';
 row.innerHTML='<div class="motionControls"><label class="wp-photo"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10 9 5 3-5 3z"/></svg>GIF ou vidéo<input type="file" id="wpMovie" accept="image/gif,video/*,.gif,.mp4,.webm,.mov,.m4v" aria-label="Choisir un GIF ou une vidéo"></label><label class="motionRestore" id="movieLabel" hidden>Actif <input type="checkbox" class="optSwitch" role="switch" id="movieUse" aria-label="Afficher le fond animé"></label></div><small id="movieHint"></small><button type="button" id="removeMotion" hidden>Retirer le fichier</button>';
 editor.querySelector('.wp-alternative').after(row);
 $('wpMovie').addEventListener('change',host.loadPersonalPhoto);
 const media=new Map();
 function clear(slot){
  const old=media.get(slot);if(!old)return;
  old.el.pause?.();old.el.remove();old.el.removeAttribute('src');old.el.load?.();
  if(old.url)URL.revokeObjectURL(old.url);
  old.parent.classList.remove('hasMotion');media.delete(slot)
 }
 function create(kind){
  const el=document.createElement(kind==='video'?'video':'img');el.className='livingWall';
  el.setAttribute('aria-hidden','true');el.draggable=false;
  if(kind==='video'){
   el.muted=el.defaultMuted=el.playsInline=el.loop=true;el.preload='auto';
   el.disablePictureInPicture=true;el.setAttribute('muted','');el.setAttribute('playsinline','')
  }else el.alt='';
  return el
 }
 function play(el){
  if(el.tagName==='VIDEO'&&el.paused&&el.isConnected&&!document.hidden)el.play().catch(()=>{})
 }
 function mount(slot,anchor,track,animate){
  const parent=anchor.parentElement;
  if(!track?.active){clear(slot);return}
  const playing=animate&&!document.hidden&&!motionSetting.matches;
  let m=media.get(slot);
  if(!m||m.file!==track.file||m.playing!==playing){
   clear(slot);
   const el=create(playing?track.kind:'still'),url=playing?URL.createObjectURL(track.file):'';
   m={parent,file:track.file,url,playing,el};media.set(slot,m);
   el.onerror=()=>{
    if(media.get(slot)!==m)return;
    if(playing)mount(slot,anchor,track,false);else clear(slot)
   };
   if(playing&&track.kind==='video')el.poster=track.poster;
   el.src=url||track.poster;
   parent.classList.add('hasMotion');anchor.after(el);play(el)
  }
  const b=slot==='preview'?track.blur*.42:slot.endsWith('Card')?0:track.blur;
  const style=m.el.style;
  style.opacity=String(track.vis/100);style.filter=b?'blur('+b+'px)':'none';
  style.transform=b?'scale('+(1+b*4/Math.max(120,Math.min(parent.clientWidth,parent.clientHeight)))+')':'none'
 }
 const ready=dbPromise.then(db=>new Promise(resolve=>{
  if(!db)return resolve();
  try{
   const req=db.transaction('backgrounds').objectStore('backgrounds').get(storage);
   req.onerror=()=>resolve();
   req.onsuccess=()=>{
    for(const k of screens){
     const t=req.result?.[k];
     if(t?.file instanceof Blob&&['gif','video'].includes(t.kind)&&/^data:image\/jpeg;base64,/.test(t.poster)){
      const meta=t.manifest;
      if(meta&&validTrack(meta)&&meta.size===t.file.size)fileManifests.set(t.file,{size:meta.size,type:meta.type,parts:meta.parts});
      saved[k]={...t,active:t.active===true,vis:Math.min(100,Math.max(0,+t.vis||0)),blur:Math.min(36,Math.max(0,+t.blur||0))}
     }
    }
    resolve()
   }
  }catch{resolve()}
 }));
 const current=()=>draft?.[host.target()];
 const active=()=>current()?.active?current():null;
 function live(){
  const logged=loginPane.hidden,previewing=editor.open;
  for(const k of screens){
   const t=saved[k],foreground=(k==='home')===logged;
   mount(k,$(k+'Canvas'),t,foreground&&!previewing);
   const tile=$(k+'Card');
   if(hub.open)mount(k+'Card',tile.querySelector('canvas'),t,false);else clear(k+'Card');
   let tag=tile.querySelector('.motionTag');
   if(!tag){tag=make('span','motionTag');tile.append(tag)}
   tag.hidden=!t?.active;tag.textContent=t?.kind==='gif'?'GIF':'Vidéo'
  }
  if(previewing&&draft)mount('preview',$('wpImage'),active(),true);else clear('preview');
  host.effects?.update()
 }
 function disable(){if(current())current().active=false}
 function controls(){
  const t=current(),on=active();
  $('movieLabel').hidden=$('removeMotion').hidden=!t;
  $('movieUse').checked=!!on;
  $('movieHint').textContent=(t?(t.kind==='gif'?'GIF':'Vidéo')+' · '+(t.file.size<1048576?Math.max(1,Math.round(t.file.size/1024))+' Ko':(t.file.size/1048576).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Mo')+' · ':'')+
   (on&&motionSetting.matches?'Image fixe · Animations réduites sur cet appareil.':on?'En boucle, sans son. Désactive pour retrouver ton image fixe.':'Lecture sans son · Synchronisation jusqu’à 50 Mo.');
  mount('preview',$('wpImage'),on,true);
  if(!on)return;
  $('wpCrop').disabled=true;$('wpEffectBox').hidden=$('wpCropBox').hidden=true;$('syncWallBox').hidden=!ONLINE;
  $('wpPick').setAttribute('aria-pressed','false');$('wpBooks').setAttribute('aria-pressed','false');
  $('wpOpacity').disabled=$('wpBlur').disabled=false;
  slide('wpOpacity',t.vis);slide('wpBlur',t.blur,'px');
  $('wpPreview').style.cursor='default'
 }
 function change(){host.endCrop();syncControls();refresh(true);hint()}
 $('movieUse').onchange=e=>{if(current()){current().active=e.target.checked;change()}};
 $('removeMotion').onclick=()=>{delete draft[host.target()];change();hint('Touche « Appliquer » pour retirer ce fichier de l’application.')};
 const isMovie=f=>/^video\//i.test(f.type)||f.type==='image/gif'||/\.(gif|mp4|webm|mov|m4v|ogv)$/i.test(f.name);
 async function load(file){
  const k=host.target(),stamp=++ticket;
  if(!file.size)throw Error('Fichier vide ou inaccessible.');
  if(!await dbPromise)throw Error('Le stockage local est indisponible sur cet appareil.');
  if(stamp!==ticket||!draft)return;
  const kind=file.type==='image/gif'||/\.gif$/i.test(file.name)?'gif':'video';
  const poster=await preview(file,kind);
  if(stamp!==ticket||!draft)return;
  const old=current();
  const blob=file.slice(0,file.size,file.type||(kind==='gif'?'image/gif':/\.webm$/i.test(file.name)?'video/webm':'video/mp4'));
  draft[k]={kind,file:blob,poster,active:true,vis:old?.vis??(k==='home'?70:100),blur:old?.blur??0};
  change();hint(file.size>wallLimit?'Plus de 50 Mo · Enregistrement local uniquement.':'Aperçu prêt. Touche « Appliquer » pour enregistrer.')
 }
 async function preview(file,kind){
  const el=create(kind),url=URL.createObjectURL(file);
  let timer;
  try{
   await new Promise((ok,fail)=>{
    const error=()=>fail(Error('Format illisible. Essaie un GIF, une vidéo MP4 ou WebM compatible.'));
    timer=setTimeout(error,18000);el.onerror=error;
    if(kind==='gif')el.onload=ok;
    else{el.onloadeddata=ok;el.onloadedmetadata=()=>{if(el.readyState>=2)ok()} }
    el.src=url;if(kind==='video')el.load()
   });
   const w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight;
   if(!w||!h)throw Error('La vidéo ne contient aucune image lisible.');
   const scale=Math.min(1,1280/Math.max(w,h)),canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
   canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height);
   return canvas.toDataURL('image/jpeg',.84)
  }finally{clearTimeout(timer);el.onerror=el.onloadeddata=el.onloadedmetadata=el.onload=null;el.removeAttribute('src');el.load?.();URL.revokeObjectURL(url)}
 }
 function changed(){
  return !!draft&&screens.some(k=>{
   const a=saved[k],b=draft[k];return a?.file!==b?.file||a?.active!==b?.active||a?.vis!==b?.vis||a?.blur!==b?.blur
  })
 }
 function begin(){
  draft={};for(const k of screens)if(saved[k])draft[k]={...saved[k]}
 }
 editor.addEventListener('close',()=>{ticket++;draft=null;live()});
 for(const dialog of [hub,editor])new MutationObserver(live).observe(dialog,{attributes:true,attributeFilter:['open']});
 new MutationObserver(live).observe(loginPane,{attributes:true,attributeFilter:['hidden']});
 motionSetting.addEventListener('change',()=>{live();if(draft)syncControls()});
 document.addEventListener('visibilitychange',live);
 document.addEventListener('pointerdown',()=>{for(const m of media.values())play(m.el)},{passive:true});
 window.addEventListener('pageshow',live);
 return {ready,active,load,preview,read:()=>saved,controls,isMovie,begin,disable,live,changed,
  poster:k=>saved[k]?.active?saved[k].poster:'',
  write:(os,tracks)=>os.put(tracks||draft,storage),commit(tracks){if(tracks||draft)saved=tracks||draft;live()}
 }
}
