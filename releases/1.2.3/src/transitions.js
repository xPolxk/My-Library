// Motion is optional. Every action updates its real DOM and state immediately.
uiMotion=(()=>{
 const active=new Map(),ease='cubic-bezier(.2,.76,.24,1)';
 const enabled=()=>!document.hidden&&!motionSetting.matches;
 function stop(node){
  active.get(node)?.cancel();active.delete(node)
 }
 function play(node,frames,duration){
  if(!node?.animate)return;
  stop(node);
  if(!enabled())return;
  const effect=node.animate(frames,{duration,easing:ease});
  active.set(node,effect);
  const release=()=>{if(active.get(node)===effect)active.delete(node)};
  effect.onfinish=effect.oncancel=release
 }
 function cancelAll(){for(const node of active.keys())stop(node)}
 motionSetting.addEventListener('change',cancelAll);
 document.addEventListener('visibilitychange',cancelAll);
 document.addEventListener('close',e=>{
  if(e.target.open)return;
  for(const node of active.keys())if(e.target.contains(node))stop(node)
 },true);

 // Move one panel per group, never one animation per book.
 function reveal(node,dir=0,large=false){
  const vertical=large&&document.body.dataset.nav==='left';
  const x=vertical?0:dir*(large?14:10),y=vertical?dir*14:dir?0:8;
  play(node,[{opacity:.17,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'none'}],large?300:235)
 }
 function direction(button){
  if(!button?.parentElement)return 0;
  const row=Array.from(button.parentElement.children);
  const was=row.findIndex(b=>b.getAttribute('aria-pressed')==='true');
  return was<0?0:Math.sign(row.indexOf(button)-was)
 }
 function catalogue(kind,control,focus){
  const body=$('content');
  if(focus){
   const group=control.parentElement.classList[0];
   body.querySelector('.'+group+' [aria-pressed=true]')?.focus({preventScroll:true})
  }
  if(!enabled()||libraryPane.hidden)return;
  const dir=direction(control);
  if(kind==='main'){
   const index=key=>tabs.findIndex(tab=>tab[0]===key);
   const slide=Math.sign(index(current)-index(last));
   reveal($('heading'),slide,true);reveal($('count'),slide,true);reveal(body,slide,true);
   return
  }
  stop(body);
  if(kind==='chapter'){
   const soul=body.querySelector('.soul');
   if(soul||!control)reveal($('heading'),dir);
   reveal(soul||body.querySelector('.journal,.chapter8'),dir);
  }else if(kind==='scope'){
   reveal(body.querySelector('.soulBody'))
  }else if(kind==='tree'){
   reveal(body.querySelector('.authorBatch'))
  }else{
   const results=body.querySelectorAll(':scope > :is(.bookgrid,.compactList8,.jacketGrid,.authorTree,.empty,.reviewPanel)');
   if(!results.length)reveal(body,dir);
   else for(const panel of results)reveal(panel,dir)
  }
 }

 // A settings tab can change the height of its centred window considerably.
 // Measure only this small window on a real switch, never on a slider or scroll.
 function studio(key){
  const dialog=$('appearanceDialog'),panel=$(key);
  if(!enabled()||!dialog.open||!panel.hidden)return;
  const button=studioTabs.find(tab=>tab.dataset.studio===key);
  const dir=direction(button),height=dialog.offsetHeight;
  stop(dialog);
  return ()=>{
   const next=dialog.offsetHeight;
   if(height!==next)play(dialog,[{height:height+'px',overflow:'clip'},{height:next+'px',overflow:'clip'}],235);
   reveal(panel,dir)
  }
 }
 // Release heavy images after the painted exit. Never delay closing, saving,
 // clearing a PIN, stopping a camera, or returning focus to the app.
 function afterExit(dialog,clear){
  const fade=dialog.getAnimations?.().find(a=>a.transitionProperty==='opacity');
  if(!fade){clear();return}
  const finish=()=>{if(!dialog.open)clear()};
  fade.finished.then(finish,finish)
 }
 document.addEventListener('click',e=>{
  const details=e.target.closest('summary')?.parentElement;
  if(details?.tagName==='DETAILS')details.setAttribute('data-fold','')
 },true);
 return {catalogue,studio,reveal,direction,afterExit}
})();
