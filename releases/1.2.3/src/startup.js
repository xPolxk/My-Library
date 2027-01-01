// Initial reads share the same write barrier as an ordinary refresh. A valid
// local catalogue can be drawn while the conditional request is outstanding.
async function boot8(){
 const cached=await readCache().catch(()=>null);
 const pending=(()=>{try{return JSON.parse(sessionStorage.getItem(pendingKey))}catch{return null}})();
 const previous=pending?.data?{...pending,dirty:true}:cached;
 let reused=false;
 waiting=null;conflict=dirty=fullReplace=false;
 if(!ONLINE){
  const legacy=localStorage.getItem(localKey);
  loadShelf(cached?.data||(legacy?JSON.parse(legacy):examples()))
 }else{
  const verified=()=>{try{return !localStorage.getItem('ml8-reconnect')}catch{return true}};
  if(previous?.data&&previous.revision>0&&verified()){
   try{
    loadShelf(previous.data);
    revision=previous.revision;changedAt=previous.at;dirty=!!previous.dirty;
    fullReplace=!!previous.fullReplace;reused=true
   }catch(e){
    // Never discard an unreadable draft when recovering a damaged cache.
    if(previous.dirty)throw e
   }
  }
  if(!reused){
   if(!navigator.onLine)throw Error('Première connexion requise');
   const remote=await request7();
   if(!remote?.data)throw Error('Catalogue privé indisponible');
   try{localStorage.removeItem('ml8-reconnect')}catch{}
   if(previous?.dirty&&previous.data){
    loadShelf(previous.data);revision=previous.revision;dirty=true;fullReplace=!!previous.fullReplace;
    if(revision!==remote.revision)conflict=!(await reconcile7(remote))
   }else{loadShelf(remote.data);revision=remote.revision}
   changedAt=remote.at;noteSync()
  }else if(!navigator.onLine)markError({})
 }
 lastState=snapshot();
 if(dirty)rememberPending();
 if(reused&&cached?.data&&!pending){savedInBrowser=true}
 else await mirror8(lastState);
 ready7=true;
 if(ONLINE&&reused&&navigator.onLine)openingWork=checkOpening();
 else if(ONLINE&&dirty&&!conflict&&navigator.onLine)queueSend();
 if(ONLINE)syncAppearance8();
 info7()
}

async function checkOpening(){
 const base=revision,version=editNumber;
 readingRemote=true;
 try{
  const head=await request7('GET',null,base);
  if(version!==editNumber||base!==revision||!ready7)return;
  if(head.revision===base){
   changedAt=head.at;waiting=null;if(!dirty)noteSync();return
  }
  if(head.revision<base){conflict=true;waiting=null;return}
  if(!head.data)throw Error('Révision inattendue');
  if(hasDialog()||assistantBusy||importDraft)return;
  if(dirty){
   const ok=await reconcile7(head);
   if(!ok&&version===editNumber&&!hasDialog()&&!assistantBusy&&!importDraft)conflict=true;
   if(ok&&!dirty)noteSync()
  }else{
   loadShelf(head.data);revision=head.revision;changedAt=head.at;waiting=null;
   snapshotPrev();render();noteSync()
  }
 }catch(e){
  markError(e)
 }finally{
  readingRemote=false;info7();
  if(dirty&&!conflict&&ready7)queueSend()
 }
}
