// A tab remembers its view, never a credential. Only a genuine browser reload
// may consume this hint. The normal account and optional PIN checks still run.
const resumeKey='ml7-open';
function forgetView(){
 try{sessionStorage.removeItem(resumeKey)}catch{}
}
function rememberView(){
 if(!ready7||!loginPane.hidden||accessRefused)return;
 try{
  sessionStorage.setItem(resumeKey,JSON.stringify({
   page:current==='add'?last:current,filter:filter7,kind:typeof shelfKind==='string'?shelfKind:'books',sort:sort7,query:$('search').value,
   section:section8,source:sourceRC,genre:genreRC,tab:soulState.tab,scope:soulState.scope,y:window.scrollY,folders:[...folderState]
  }))
 }catch{}
}
function takeView(){
 try{
  const v=JSON.parse(sessionStorage.getItem(resumeKey));forgetView();
  if(performance.getEntriesByType('navigation')[0]?.type!=='reload'||localStorage.getItem('ml8-reconnect'))return;
  if(!['owned','wish','suggestion','stats','manga'].includes(v?.page))return;
  return v
 }catch{}
}
function restoreView(v){
 current=last=v.page;
 if(typeof shelfKind!=='undefined')shelfKind=v.kind==='all'?'all':'books';
 if(['all','ai','saved'].includes(v.source))sourceRC=v.source;
 if(typeof v.genre==='string')genreRC=v.genre;
 if(['all','reading','unread','read','favorite','uncertain','worn','ungraded'].includes(v.filter))filter7=v.filter;
 if(['latest','title','author','rating'].includes(v.sort))sort7=v.sort;
 if(['reading','audio','soul','series','quotes','loans','activity','year'].includes(v.section))section8=v.section;
 if(['portrait','evolution','anatomy','mirror','echo','authors'].includes(v.tab))soulState.tab=v.tab;
 if(soulScopes.some(([key])=>key===v.scope))soulState.scope=v.scope;
 if(Array.isArray(v.folders))for(const pair of v.folders)if(Array.isArray(pair)&&typeof pair[0]==='string')folderState.set(pair[0],!!pair[1]);
 $('search').value=typeof v.query==='string'?v.query.slice(0,1000):''
}
function viewOpened(v){
 if(typeof shelfWatch!=='undefined')shelfWatch?.start();
 if(ONLINE)document.documentElement.classList.add('shelfOpen');
 if(typeof monthlyCopy==='function')openingWork.finally(monthlyCopy);
 if(v?.y>0){
  const y=Number(v.y)||0;
  let cancelled=false;
  const cancel=()=>{cancelled=true};
  const events=['pointerdown','wheel','keydown','touchstart'];
  for(const name of events)window.addEventListener(name,cancel,{passive:true});
  const apply=()=>{
   if(cancelled||!loginPane.hidden||current!==v.page)return;
   // Reopen any extra pages needed to reach the saved position.
   for(let n=0;n<10&&document.documentElement.scrollHeight<y+innerHeight;n++){
    const more=$('content').querySelector('.seeMore');if(!more)break;
    more.click()
   }
   window.scrollTo(0,y)
  };
  requestAnimationFrame(apply);
  const loaded=(v.page==='suggestion'||v.query)?prepareRanking():Promise.resolve();
  loaded.finally(()=>requestAnimationFrame(()=>{
   apply();for(const name of events)window.removeEventListener(name,cancel)
  }))
 }
 rememberView()
}
function viewClosed(){
 if(typeof shelfWatch!=='undefined')shelfWatch?.stop();
 forgetView();document.documentElement.classList.remove('shelfOpen');
 if(typeof clearUndo==='function')clearUndo()
}
window.addEventListener('pagehide',rememberView);
document.addEventListener('visibilitychange',()=>{if(document.hidden)rememberView()});
$('back').addEventListener('click',viewClosed);
(()=>{
 const view=takeView();
 if(view){
  if(!readLock())loginPane.style.visibility='hidden';
  showLibrary(view).finally(()=>{loginPane.style.visibility=''})
 }
})();

// Only the top edge of the open catalogue accepts a downward drag. Scrolling
// lists, closing dialogs and using the navigation bar remain native interactions.
(()=>{
 if(!ONLINE)return;
 let gesture=null,busy=false,timer;
 const banner=make('div','pullHint');banner.hidden=true;
 banner.setAttribute('role','status');document.body.append(banner);
 const available=()=>loginPane.hidden&&ready7&&scrollY<=0&&!document.querySelector('dialog[open]');
 function reset(){gesture=null;if(!busy)banner.hidden=true}
 const passive={passive:true};
 window.addEventListener('touchstart',e=>{
  if(busy)return;
  reset();
  if(!available()||e.touches.length!==1||e.target.closest('input,textarea,select,nav,[contenteditable]'))return;
  const t=e.touches[0];gesture={x:t.clientX,y:t.clientY,dy:0}
 },passive);
 window.addEventListener('touchmove',e=>{
  if(!gesture)return;
  if(!available()||e.touches.length!==1)return reset();
  const t=e.touches[0],dy=t.clientY-gesture.y;
  if(dy<0||Math.abs(t.clientX-gesture.x)>Math.max(14,dy))return reset();
  gesture.dy=dy;banner.hidden=dy<18;
  banner.textContent=dy>=78?'Relâche pour actualiser':'Tire pour actualiser'
 },passive);
 window.addEventListener('touchcancel',reset,passive);
 window.addEventListener('touchend',async()=>{
  if(!gesture||gesture.dy<78||!available())return reset();
  busy=true;gesture=null;clearTimeout(timer);banner.textContent='Actualisation…';
  try{
   if(readingRemote)await openingWork;
   await pull7(true);
   banner.textContent=conflict?'À comparer dans Mes données':waiting?.short||(dirty||readingRemote||syncing?'Synchronisation en cours':'Bibliothèque à jour')
  }catch{banner.textContent='Actualisation indisponible'}
  finally{busy=false;timer=setTimeout(()=>{if(!gesture)banner.hidden=true},1400)}
 },passive)
})();
