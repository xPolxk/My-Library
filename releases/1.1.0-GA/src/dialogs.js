// The backdrop and the padding both target the dialog. Only a complete tap
// outside its border should dismiss it, after the click has a fixed target.
const backdropDismiss=(()=>{
 const guards=new WeakMap();
 function watchForm(form){
  const fields=Array.from(form.querySelectorAll('input, select, textarea'));
  const read=el=>el.type==='checkbox'||el.type==='radio'?el.checked:el.value;
  const initial=fields.map(read);
  guards.set(form,()=>fields.some((el,i)=>read(el)!==initial[i]))
 }
 async function dismiss(dialog){
  const changed=guards.get(dialog)?.()||Array.from(dialog.querySelectorAll('form')).some(form=>guards.get(form)?.());
  if(changed&&!await confirm7('Fermer sans enregistrer tes modifications ?','Fermer sans enregistrer'))return;
  if(!dialog.open)return;
  // Follow Escape, including cancel handlers, focus restoration and cleanup.
  if(typeof dialog.requestClose==='function')dialog.requestClose('cancel');
  else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close('cancel')
 }
 for(const dialog of document.querySelectorAll('dialog')){
  let press=null;
  const reset=()=>{press=null};
  function outside(e){
   if(e.target!==dialog||!dialog.open)return false;
   const box=dialog.getBoundingClientRect();
   return e.clientX<box.left||e.clientX>=box.right||e.clientY<box.top||e.clientY>=box.bottom
  }
  function moved(e){
   return press.id!==e.pointerId||Math.hypot(e.clientX-press.x,e.clientY-press.y)>10
  }
  dialog.addEventListener('pointerdown',e=>{
   press=e.isPrimary&&e.button===0&&outside(e)?{id:e.pointerId,x:e.clientX,y:e.clientY}:null
  });
  dialog.addEventListener('pointermove',e=>{if(press&&!press.up&&moved(e))reset()});
  dialog.addEventListener('pointerup',e=>{
   if(press&&!moved(e)&&outside(e))press.up=true;
   else reset()
  });
  dialog.addEventListener('pointercancel',reset);
  dialog.addEventListener('close',reset);
  dialog.addEventListener('click',e=>{
   const tap=press?.up&&e.button===0&&outside(e);
   reset();
   if(tap&&!e.defaultPrevented)return dismiss(dialog)
  })
 }
 return {watchForm,guard:(dialog,changed)=>guards.set(dialog,changed)}
})();
