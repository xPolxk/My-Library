// Optional local app lock, separate from the private site's authentication.
const pinKey='library-lock-v1',pinModal=$('localLock'),pinField=$('pinEntry');
function readLock(){
 let raw;
 try{
  raw=localStorage.getItem(pinKey);
  if(!raw)return null;
  const entry=JSON.parse(raw);
  if(!entry.salt||!entry.hash)throw Error();
  return entry
 }catch{return raw?{unavailable:true}:null}
}
async function pinDigest(pin,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 const value=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),ch=>ch.charCodeAt(0)),iterations:600000,hash:'SHA-256'},key,256);
 return btoa(String.fromCharCode(...new Uint8Array(value)))
}
function renderPinSettings(){
 const pin=readLock();
 $('managePin').textContent=pin?'Changer le PIN':'Activer le PIN';
 $('removePin').hidden=!pin;
 $('lockBadge').textContent=pin?'Activé dans ce navigateur':'Facultatif · 6 chiffres';
 $('useKey').setAttribute('aria-label',pin?'Entrer le code PIN':'À propos de mon espace privé');
 $('useKey').lastChild.textContent=pin?'Déverrouiller par PIN':'Mon espace privé';
 $('login').classList.toggle('hasPin',!!pin)
}
function lockScreen(mode){
 if(pinModal.open)return Promise.resolve(false);
 const existing=readLock();
 let phase=existing?'verify':'new',draft=null,busy=false,tick;
 const marks=$('pinMarks'),status=$('lockStatus'),submit=$('confirmPin');
 const clear=()=>{pinField.value='';pinField.oninput()};
 marks.replaceChildren(...Array.from({length:6},()=>make('i')));
 pinField.oninput=()=>{
  pinField.value=pinField.value.replace(/\D/g,'').slice(0,6);
  [...marks.children].forEach((el,i)=>{el.classList.toggle('filled',i<pinField.value.length);el.classList.toggle('cursor',i===pinField.value.length)})
 };
 const next=()=>{
  clear();status.textContent='';
  $('lockTitle').textContent=phase==='new'?'Choisis un PIN':phase==='repeat'?'Confirme ton PIN':mode==='unlock'?'Ouvre ta bibliothèque':'Ton code actuel';
  $('lockPrompt').textContent=phase==='new'?'Saisis six chiffres pour ce navigateur.':phase==='repeat'?'Saisis une seconde fois les six chiffres.':'Entre ton PIN à six chiffres.';
  submit.textContent=phase==='repeat'?'Enregistrer':phase==='verify'&&mode==='remove'?'Désactiver le PIN':mode==='unlock'?'Déverrouiller':'Continuer';
  pinField.focus()
 };
 const check=()=>{
  if(existing?.unavailable){status.textContent='Stockage du navigateur indisponible. Autorise le stockage local.';submit.disabled=pinField.disabled=true;return}
  const wait=Math.max(0,Math.ceil(((existing?.until||0)-Date.now())/1000));
  submit.disabled=pinField.disabled=busy||wait>0;
  if(wait)status.textContent='Nouvel essai dans '+wait+' s.';
  else if(status.textContent.startsWith('Nouvel essai')){status.textContent='';pinField.focus()}
 };
 $('cancelLock').onclick=()=>pinModal.close('cancel');
 pinModal.returnValue='';pinModal.showModal();next();check();tick=setInterval(check,500);
 $('pinForm').onsubmit=async ev=>{
  ev.preventDefault();if(busy||submit.disabled||!/^\d{6}$/.test(pinField.value))return;
  const pin=pinField.value;busy=true;check();
  try{
   if(phase==='verify'){
    const hash=await pinDigest(pin,existing.salt);
    if(!pinModal.open||pinModal.dataset.run!==run)return;
    const latest=readLock();
    if(latest?.hash!==existing.hash||latest.until>Date.now()){pinModal.close('cancel');return}
    if(hash!==existing.hash){
     existing.fails=(latest.fails||0)+1;
     if(existing.fails>=5)existing.until=Date.now()+Math.min(300000,30000*2**(existing.fails-5));
     localStorage.setItem(pinKey,JSON.stringify(existing));clear();status.textContent='Code incorrect. Réessaie.';return
    }
    existing.fails=0;existing.until=0;
    if(mode==='remove')localStorage.removeItem(pinKey);else localStorage.setItem(pinKey,JSON.stringify(existing));
    if(mode!=='configure'){pinModal.close('ok');return}
    phase='new';next();return
   }
   if(phase==='new'){
    const salt=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
    draft={salt,hash:await pinDigest(pin,salt)};
    if(pinModal.open&&pinModal.dataset.run===run){phase='repeat';next()}return
   }
   const hash=await pinDigest(pin,draft.salt);
   if(!pinModal.open||pinModal.dataset.run!==run)return;
   if(hash!==draft.hash){phase='new';next();status.textContent='Codes différents. Choisis à nouveau ton PIN.';return}
   if(readLock()?.hash!==existing?.hash){pinModal.close('cancel');return}
   localStorage.setItem(pinKey,JSON.stringify(draft));pinModal.close('ok')
  }catch{clear();status.textContent='Impossible de vérifier le code dans ce navigateur.'}
  finally{busy=false;if(pinModal.open&&pinModal.dataset.run===run){check();if(!pinField.disabled)pinField.focus()}}
 };
 const run=String(Date.now());pinModal.dataset.run=run;
 return new Promise(resolve=>pinModal.addEventListener('close',()=>{
  clearInterval(tick);clear();draft=null;$('pinForm').onsubmit=null;renderPinSettings();resolve(pinModal.returnValue==='ok')
 },{once:true}))
}
$('managePin').onclick=()=>lockScreen('configure');
$('removePin').onclick=()=>lockScreen('remove');
window.addEventListener('storage',e=>{if(e.key===pinKey){renderPinSettings();if(pinModal.open)pinModal.close('cancel')}});
renderPinSettings();
