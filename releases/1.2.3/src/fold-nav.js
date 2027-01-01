// Treat the centre as a disclosure until open, then restore its usual action.
(()=>{
 const centre=nav.querySelector('[data-tab=add]');
 const wings=[...nav.querySelectorAll('[data-tab]')].filter(el=>el!==centre);
 const glyph=make('span','foldGlyph');
 glyph.setAttribute('aria-hidden','true');
 glyph.append(loginPane.querySelector('.login-logo svg').cloneNode(true));
 centre.append(glyph);
 const picker=$('foldNav'),normalLabel=centre.getAttribute('aria-label');
 let enabled=false,open=false,timer,keyboard=false,scrollPending=false;
 picker.checked=local8('fold-bottom')==='1';
 const ink=setupInkNav(nav,centre,wings,refresh,idle);
 function idle(){
  if(scrollPending)return;
  clearTimeout(timer);
  if(!open||ink.opening()||keyboard&&nav.contains(document.activeElement))return;
  timer=setTimeout(()=>show(false),4000)
 }
 function show(want){
  scrollPending=false;
  open=enabled&&want;
  if(enabled&&!open&&wings.includes(document.activeElement))centre.focus({preventScroll:true});
  nav.classList.toggle('foldOpen',open);
  ink.move(open);
  for(const item of wings){
   item.inert=enabled&&!open;
   if(item.inert)item.setAttribute('aria-hidden','true');else item.removeAttribute('aria-hidden')
  }
  const text=enabled&&!open?'Déplier la navigation':normalLabel;
  centre.title=text;centre.setAttribute('aria-label',text);
  if(enabled)centre.setAttribute('aria-expanded',String(open));else centre.removeAttribute('aria-expanded');
  idle()
 }
 function refresh(){
  const bottom=document.body.dataset.nav==='bottom';
  $('foldOptions').hidden=!bottom;
  enabled=bottom&&picker.checked;
  nav.classList.toggle('foldMode',enabled);ink.configure(enabled);show(false)
 }
 picker.onchange=()=>{keep8('fold-bottom',+picker.checked);refresh()};
 new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-nav']});
 new MutationObserver(()=>{if(open)show(false)}).observe(libraryPane,{attributes:true,attributeFilter:['hidden']});
 // Capture only the first press so the original add handler remains intact.
 centre.addEventListener('click',e=>{
  if(!enabled)return;
  if(!open){e.preventDefault();e.stopImmediatePropagation();keyboard=e.detail===0;show(true);return}
  show(false)
 },true);
 function interact(){scrollPending=false;idle()}
 nav.addEventListener('pointerdown',()=>{keyboard=false;interact()});
 nav.addEventListener('pointermove',()=>{if(open&&!keyboard)idle()},{passive:true});
 nav.addEventListener('focusin',interact);
 nav.addEventListener('focusout',()=>{if(open)queueMicrotask(idle)});
 nav.addEventListener('keydown',e=>{
  if(!open)return;
  keyboard=true;interact();
  if(e.key==='Escape'){e.preventDefault();show(false);centre.focus({preventScroll:true})}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   const keys=[...nav.querySelectorAll('[data-tab]')],i=keys.indexOf(document.activeElement);
   e.preventDefault();keys[(i+(e.key==='ArrowLeft'?4:1))%5].focus({preventScroll:true})
  }
 });
 nav.addEventListener('click',e=>{if(open&&e.target.closest('[data-tab]'))interact()});
 // A touch scroll also starts with pointerdown. Only a real outside tap dismisses immediately.
 document.addEventListener('click',e=>{if(open&&!nav.contains(e.target))show(false)},true);
 function scrollClose(){
  // Start once per gesture, even if Encre is still opening or the scroll has momentum.
  if(!open||scrollPending)return;
  scrollPending=true;
  clearTimeout(timer);
  timer=setTimeout(()=>show(false),280)
 }
 window.addEventListener('scroll',scrollClose,{passive:true});
 window.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>1)scrollClose()},{passive:true});
 let start=0;
 window.addEventListener('touchstart',e=>{start=e.touches[0]?.clientY||0},{passive:true});
 window.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientY-start)>8)scrollClose()},{passive:true});
 refresh()
})();
