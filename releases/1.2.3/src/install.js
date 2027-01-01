// The site requires an authenticated session for the manifest and icons too.
(()=>{
 const byId=id=>document.getElementById(id);
 const modal=byId('installPanel'),install=byId('installBtn'),caption=byId('installCaption');
 const standalone=matchMedia('(display-mode: standalone)');
 let offered=null,done=standalone.matches||navigator.standalone===true,running=false,checking=0;
 const nativeAvailable=()=>typeof navigator.install==='function'&&window.top===window;
 const update=(message='')=>{
  install.hidden=done||(!nativeAvailable()&&!offered);
  install.classList.toggle('ready',!install.hidden);
  install.disabled=running;
  caption.textContent=done?'My Library est installée.':message||(install.hidden?
   'Le navigateur ne propose pas encore l’installation ici.':'Tu peux ouvrir My Library depuis ton écran d’accueil.');
  byId('installHelp').hidden=done||!install.hidden;
  for(const entry of document.querySelectorAll('[data-install]'))entry.textContent=done?'Application installée':'Installation'
 };
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();offered=event;update();
 });
 window.addEventListener('appinstalled',()=>{done=true;offered=null;update()});
 standalone.addEventListener?.('change',()=>{if(standalone.matches){done=true;update()}});
 install.onclick=async()=>{
  if(done||running||!offered&&!nativeAvailable())return;
  running=true;let message='';
  try{
   if(offered){
    const event=offered;offered=null;
    await event.prompt();const choice=await event.userChoice;
    message=choice.outcome==='accepted'?'Demande transmise à ton navigateur.':'Installation annulée. Tu peux réessayer depuis le menu de ton navigateur.'
   }else{await navigator.install();message='Demande transmise à ton navigateur.'}
  }catch(e){message=e.name==='AbortError'?'Installation annulée ou déjà effectuée.':'Installation indisponible. Vérifie les éléments ci-dessous.'}
  finally{running=false;update(message)}
 };
 const local=location.protocol==='file:';
 const swEligible=!local&&'serviceWorker' in navigator&&window.isSecureContext;
 const register=async()=>{
  if(!swEligible)return false;
  try{
   const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   if(registration.active)return true;
   return await Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise(r=>setTimeout(()=>r(false),8000))])
  }catch{return false}
 };
 let prepared=register();
 async function offlineCheck(){
  if(!await prepared)return 'Service hors connexion indisponible. Rouvre la page dans Chrome.';
  const reg=await navigator.serviceWorker.getRegistration();
  if(!reg?.active)return 'Préparation en cours. Vérifie à nouveau dans un instant.';
  const cached=await new Promise(resolve=>{
   const channel=new MessageChannel();
   const finish=ok=>{clearTimeout(timer);channel.port1.close();resolve(ok)};
   const timer=setTimeout(()=>finish(false),3000);
   channel.port1.onmessage=e=>finish(e.data===true);
   try{reg.active.postMessage({type:'check-shell'},[channel.port2])}catch{finish(false)}
  });
  if(!cached)return 'Fichiers hors connexion incomplets ou en cours de mise à jour. Recharge la page en ligne.';
  if(!savedInBrowser)return 'Application en mémoire. Ouvre la bibliothèque en ligne pour enregistrer une copie de tes livres.';
  return 'Application et copie locale des livres disponibles hors connexion.'
 }
 async function inspect(){
  const session=++checking;
  const report=byId('installCheck'),retry=byId('checkInstall');
  retry.disabled=true;report.textContent='Vérification en cours…';
  let message='';
  try{
   if(local)throw Error('Ouvre le lien privé en HTTPS dans Chrome.');
   if(!navigator.onLine){
    const status=await offlineCheck();
    if(session===checking){report.textContent='Hors connexion. '+status;retry.disabled=false}
    return
   }
   const link=document.querySelector('link[rel="manifest"]');
   const get=async(url,type)=>{
    const res=await fetch(url,{credentials:'include',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8500)});
    if(!res.ok||!res.headers.get('content-type')?.includes(type))throw Error('Fichier inaccessible. Reconnecte-toi puis recharge la page.');
    return res
   };
   const m=await (await get(link.href,'manifest+json')).json();
   if(link.crossOrigin!=='use-credentials'||!m.name||!m.start_url||m.display!=='standalone')throw Error('Mets la page à jour pour obtenir la version installable.');
   const start=new URL(m.start_url,link.href),scope=new URL(m.scope,link.href);
   if(scope.origin!==location.origin||start.origin!==scope.origin||!start.pathname.startsWith(scope.pathname)||new URL(m.id,link.href).href!==start.href)throw Error('Adresse de lancement incohérente. Recharge la page.');
   await Promise.all([192,512].map(async n=>{
    const ref=m.icons.find(i=>i.sizes===n+'x'+n&&i.purpose==='any');
    if(!ref)throw Error('Icône manquante. Recharge la page.');
    const resource=new URL(ref.src,link.href);
    if(resource.origin!==location.origin)throw Error('Icône non reconnue.');
    const blob=await (await get(resource,'image/png')).blob();
    const obj=URL.createObjectURL(blob);
    try{
     const img=new Image();img.src=obj;await img.decode();
     if(img.naturalWidth!==n||img.naturalHeight!==n)throw Error('Taille d’icône incorrecte.');
    }finally{URL.revokeObjectURL(obj)}
   }));
   message='Fichier d’installation et icônes accessibles. '+await offlineCheck();
  }catch(e){message=e.name==='Error'?e.message:'Vérification impossible. Vérifie ta connexion et rouvre le lien privé.'}
  if(session===checking){report.textContent=message;retry.disabled=false}
 }
 byId('checkInstall').onclick=()=>{prepared=register();inspect()};
 byId('closeInstall').onclick=()=>modal.close();
 for(const entry of document.querySelectorAll('[data-install]'))entry.onclick=()=>{update();modal.showModal();inspect()};
 update()
})();
