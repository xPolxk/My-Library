// Encre, modèle 09. La barre et son aperçu utilisent la même horloge réversible.
// Les onglets restent les boutons d'origine (actions, focus et sélection).
function inkDuration(value){
 const ms=Number(value);
 return Number.isFinite(ms)&&ms>0?Math.max(400,Math.min(3000,Math.round(ms/50)*50)):900
}

function inkTimeline(paint,afterOpen){
 let position=0,goal=0,frame=0,last=0,ms=900;
 function stop(at){
  cancelAnimationFrame(frame);frame=0;
  position=goal=at;paint(at)
 }
 function tick(now){
  frame=0;
  const delta=Math.max(0,now-last)/ms;
  last=now;
  position=goal?Math.min(1,position+delta):Math.max(0,position-delta);
  paint(position);
  if(position!==goal)frame=requestAnimationFrame(tick);
  else if(goal)afterOpen()
 }
 return {stop,opening:()=>goal===1&&position<1,
  move(open,duration){
   goal=Number(open);ms=duration;
   if(!ms){stop(goal);return}
   if(frame)cancelAnimationFrame(frame);
   last=performance.now();
   frame=position!==goal?requestAnimationFrame(tick):0
  }}
}

// Deux pages se replient pour former le trait horizontal, puis la tranche
// s'allonge. Ces coordonnées reprennent le livre de l'écran d'accueil.
function inkPage(f){
 const lerp=(a,b)=>a+(b-a)*f;
 return 'M'+lerp(1,8)+' '+lerp(3.2,15.3)+
  'C'+lerp(6.5,13)+' '+lerp(.35,15.3)+' '+lerp(14,22)+' '+lerp(.7,15.3)+' '+lerp(20.6,22)+' '+lerp(5.2,15.3)+
  'V'+lerp(32.2,18.7)+'C'+lerp(14.3,22)+' '+lerp(27.1,18.7)+' '+lerp(8,13)+' '+lerp(26.4,18.7)+' '+lerp(1,8)+' '+lerp(27.8,18.7)+'Z'
}

function inkView(root,centre,items){
 const outline=make('span','inkOutline'),book=make('span','inkBook');
 outline.setAttribute('aria-hidden','true');book.setAttribute('aria-hidden','true');
 const half='<path pathLength="1" d="M0 -34H165a34 34 0 0 1 0 68H0"/>';
 outline.innerHTML='<svg viewBox="-200 -35 400 70" preserveAspectRatio="none">'+half+'<g transform="scale(-1 1)">'+half+'</g></svg>';
 book.innerHTML='<svg viewBox="0 0 44 34"><path/><path transform="translate(44 0) scale(-1 1)"/><path stroke="currentColor" stroke-width="3.4" d="M22 3V31"/></svg>';
 root.append(outline);centre.append(book);
 const [left,right,spine]=book.querySelectorAll('path');
 const phase=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
 const ramp=(t,a,b)=>{const u=phase(t,a,b);return u*u*(3-2*u)};
 // Match the reference curve cubic-bezier(.44,0,.14,1).
 function spread(t){
  if(t===0||t===1)return t;
  let lo=0,hi=1;
  for(let n=0;n<12;n++){
   const u=(lo+hi)/2,v=1-u;
   if(1.32*u*v*v+.42*u*u*v+u*u*u<t)lo=u;else hi=u
  }
  return ramp((lo+hi)/2,0,1)
 }
 return t=>{
  const style=root.style;
  style.setProperty('--ink-fill',ramp(t,.12,.48));
  style.setProperty('--ink-width',.14+.86*spread(phase(t,0,.53)));
  outline.style.opacity=t>=.85?0:Math.sin(Math.PI*t/.85);
  outline.style.strokeDashoffset=(1-phase(t,0,.69))**3;
  const glyph=ramp(t,.14,.67),page=inkPage(ramp(glyph,0,.76));
  left.setAttribute('d',page);right.setAttribute('d',page);
  const height=ramp(glyph,.36,1);
  spine.setAttribute('d','M22 '+(17-14*height)+'V'+(17+14*height));
  spine.style.opacity=height?1:0;
  items.forEach((item,i)=>{
   const p=i===0||i===3?phase(t,.35,1):phase(t,.18,.87);
   item.style.setProperty('--ink-alpha',ramp(p,0,.14));
   item.style.setProperty('--ink-draw',p>=.79?'none':((i===1||i===2?60:78)*ramp(p,.01,.79))+' 180');
   item.style.setProperty('--ink-title',ramp(p,.59,1))
  })
 }
}

function setupInkNav(root,centre,items,refresh,afterOpen){
 const controls=make('div','inkControls');
 controls.innerHTML=`
  <div class="inkChoice" role="group" aria-label="Animation de la barre">
   <button type="button" id="foldClassic">Classique</button>
   <button type="button" id="foldInk">Encre</button>
  </div>
  <div id="inkTools" hidden>
   <button type="button" id="inkReplay" aria-label="Rejouer l’animation Encre">
    <span class="inkMini" aria-hidden="true"><span class="inkSurface"></span></span>
    <span class="inkCaption">Rejouer l’animation</span>
   </button>
   <label class="rcSlider">Durée <output id="inkMs" for="inkDuration"></output>
    <input id="inkDuration" aria-label="Durée de l’animation Encre" type="range" min="400" max="3000" step="50">
   </label>
   <div class="inkScale" aria-hidden="true"><span>Rapide</span><span>Lent</span></div>
   <small id="inkReduced" class="optNote" hidden>Les animations sont réduites sur cet appareil.</small>
  </div>`;
 $('foldOptions').append(controls);
 const demo=controls.querySelector('.inkMini'),button=make('span','inkDot');
 const copies=items.map((item,i)=>{
  const copy=make('span','inkItem');
  copy.append(item.querySelector('.nav-icon svg').cloneNode(true));
  if(i===2)demo.append(button);
  demo.append(copy);
  return copy
 });
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const real=inkTimeline(inkView(root,centre,items),afterOpen);
 const example=inkTimeline(inkView(demo,button,copies),()=>{});
 const range=$('inkDuration'),classic=$('foldClassic'),ink=$('foldInk');
 let chosen=local8('fold-effect')==='ink',enabled=false;
 let ms=inkDuration(local8('fold-ink-ms'));
 function displayTime(){
  range.value=ms;
  $('inkMs').textContent=(ms/1000).toLocaleString('fr-FR')+' s · '+ms.toLocaleString('fr-FR')+' ms';
  range.setAttribute('aria-valuetext',ms+' millisecondes')
 }
 function replay(){
  if(!enabled||reduce.matches)return;
  example.stop(0);example.move(true,ms)
 }
 function configure(fold){
  enabled=fold&&chosen;
  controls.hidden=!fold;$('inkTools').hidden=!enabled;
  classic.setAttribute('aria-pressed',String(!chosen));ink.setAttribute('aria-pressed',String(chosen));
  root.classList.toggle('inkMode',enabled);
  real.stop(0);example.stop(1);
  $('inkReduced').hidden=!reduce.matches;
  $('inkReplay').disabled=reduce.matches;range.disabled=reduce.matches
 }
 function select(useInk){
  chosen=useInk;keep8('fold-effect',chosen?'ink':'classic');
  refresh();replay()
 }
 classic.onclick=()=>select(false);ink.onclick=()=>select(true);
 range.oninput=()=>{ms=inkDuration(range.value);displayTime()};
 range.onchange=()=>{range.oninput();keep8('fold-ink-ms',ms);replay()};
 $('inkReplay').onclick=replay;
 $('appearanceDialog').addEventListener('close',()=>example.stop(1));
 reduce.addEventListener('change',refresh);
 displayTime();
 return {configure,opening:real.opening,move(open){if(enabled)real.move(open,reduce.matches?0:ms)}}
}
