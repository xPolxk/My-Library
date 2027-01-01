// Pick a stable accent once per scene, not once per video frame. Ignore transparent
// pixels and give coloured midtones more weight than black borders or highlights.
function wallpaperTone(pixels){
 const bins=new Map();
 for(let i=0;i<pixels.length;i+=4){
  const [r,g,b,a]=[pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]];
  if(a<140)continue;
  const max=Math.max(r,g,b),min=Math.min(r,g,b);
  if(max<22||min>242)continue;
  const spread=max-min,key=(r>>5)*64+(g>>5)*8+(b>>5);
  const c=bins.get(key)||{sum:[0,0,0],n:0,weight:0};
  c.n++;c.sum[0]+=r;c.sum[1]+=g;c.sum[2]+=b;
  c.weight+=.12+Math.pow(spread/96,1.3)*(1-Math.abs(260-max-min)/520);bins.set(key,c)
 }
 const best=[...bins.values()].sort((a,b)=>b.weight-a.weight)[0];
 return best?'#'+best.sum.map(x=>Math.round(x/best.n).toString(16).padStart(2,'0')).join(''):''
}
function tiltRange(v){return Math.max(-1,Math.min(1,v||0))}
function nightMatrix(amount){
 const v=Math.max(.0,Math.min(100,Number(amount)||0))/100;
 return [1,0,0,0,.018*v,0,1-.28*v,0,0,0,0,0,1-.59*v,0,0,0,0,0,1,0].join(' ')
}
(()=>{
 const host=wallHost8;
 const box=()=>make('div','enhanceBox');
 function opt(container,id,title,desc,symbol,cls=''){
  const label=make('label','optLine');
  label.innerHTML='<i class="'+cls+'" aria-hidden="true">'+icon(symbol)+'</i><span><b>'+title+'</b><small id="'+id+'Help">'+desc+'</small></span><input type="checkbox" class="optSwitch" role="switch" id="'+id+'" aria-label="'+title+'">';
  container.append(label);const field=$(id);field.checked=local8(id)==='1';return field
 }
 const colors=box();$('paletteOptions').append(colors);
 const night=opt(colors,'nightWarm','Mode nocturne','Une lumière plus orangée sur les deux écrans.','moon','warmSymbol');
 colors.insertAdjacentHTML('beforeend','<label class="rcSlider" id="warmSlider">Chaleur <output id="warmOut"></output><input type="range" min="5" max="100" step="5" aria-label="Chaleur du mode nocturne" id="warmLevel"></label>');
 const auto=opt(colors,'wallAccent','Accent du fond d’écran','Adapte les boutons et les sélections au fond.','palette','accentSymbol');
 const walls=box();$('wallSyncRC').before(walls);
 walls.before(make('p','optNote','Choisis une photo, un GIF ou une vidéo. Limite de 50 Mo par animation.'));
 const depth=opt(walls,'wallDepth','Parallaxe','Le fond suit doucement le défilement et tes gestes.','landscape');
 const motionTools=make('div','optSlab');walls.append(motionTools);
 const status=make('span','optNote');status.setAttribute('role','status');
 const sensor=action('Activer l’inclinaison',()=>startTilt(true));motionTools.append(sensor,status);
 const menu=box();menu.id='foldOptions';$('navRC').querySelector('.railChoices').after(menu);
 opt(menu,'foldNav','Barre rétractable','Touche le livre pour déplier les onglets. Le « + » ouvre Ajouter. La barre se replie après 4 s d’inactivité ou peu après le début du défilement.','book');

 // A single colour matrix avoids placing a translucent rectangle over the text.
 document.body.insertAdjacentHTML('beforeend','<svg id="nightDefs" width="0" height="0" aria-hidden="true"><defs><filter id="mlNightFilter" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix id="nightChannels" type="matrix"/></filter></defs></svg>');
 const warmth=$('warmLevel');
 warmth.value=local8('night-level',50);
 function applyNight(){
  $('warmOut').textContent=warmth.value+' %';
  $('warmSlider').hidden=!night.checked;
  $('nightChannels').setAttribute('values',nightMatrix(warmth.value));
  root.toggleAttribute('data-night',night.checked)
 }
 night.onchange=()=>{keep8('nightWarm',+night.checked);applyNight();styleChanged8()};
 warmth.oninput=()=>{keep8('night-level',warmth.value);applyNight();styleChanged8()};applyNight();

 let accentTicket=0,oldSrc='',tone='';
 function setTone(){
  const theme=root.dataset.theme;
  const manual=prefs.palette==='custom'?customPalette(theme)[0]:paletteOptions[prefs.palette][theme][0];
  const color=auto.checked&&tone?contrastAccent(tone,theme):manual;
  root.style.setProperty('--accent',color);
  root.style.setProperty('--accent-ink',luminance(color)>.179?'#151318':'#fff');
  $('wallAccentHelp').textContent=auto.checked?(tone?'Teinte extraite · '+color.toUpperCase():'Palette actuelle en attendant un fond coloré.'):'Adapte les boutons et les sélections au fond.'
 }
 function source(k){
  const media=host.motion.poster(k);if(media)return media;
  const o=host.saved()[k];if(o.source==='theme')return '';
  return o.source==='photo'?o.photo:host.nativeSource(o)
 }
 async function color(){
  const id=++accentTicket;
  if(!auto.checked){oldSrc='';tone='';setTone();return}
  const src=source(loginPane.hidden?'home':'lock')||source('lock');
  if(!src||src===oldSrc&&tone){setTone();return}
  oldSrc=src;tone='';
  try{
   const img=new Image();img.decoding='async';img.src=src;await img.decode();
   if(id!==accentTicket||!auto.checked)return;
   const canvas=document.createElement('canvas');canvas.width=canvas.height=40;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,40,40);
   tone=wallpaperTone(ctx.getImageData(0,0,40,40).data)
  }catch{if(id===accentTicket)oldSrc=''}
  if(id===accentTicket)setTone()
 }
 auto.onchange=()=>{keep8('wallAccent',+auto.checked);color();styleChanged8()};
 // A deliberate manual palette selection exits automatic accent mode.
 function manual(){if(auto.checked){auto.checked=false;auto.onchange()}}
 $('paletteGrid').addEventListener('click',e=>{if(e.target.closest('.palette-choice'))manual()});
 $('customPalette').addEventListener('palettecommit',manual);$('paletteReset').addEventListener('click',manual);

 let frame=0,x=0,y=0,scrollY0=0,baseline=null,tiltEnabled=false,sensorTimer;
 const supported='DeviceOrientationEvent' in window&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches);
 const needsPermission=supported&&typeof window.DeviceOrientationEvent.requestPermission==='function';
 const moving=()=>depth.checked&&!motionSetting.matches&&!document.hidden;
 const shift=()=>{
  frame=0;if(!moving())return;
  root.style.setProperty('--float-x',(tiltRange(x)*2.65).toFixed(2)+'%');
  root.style.setProperty('--float-y',(tiltRange(y*.7+scrollY0*.65)*2.6).toFixed(2)+'%')
 };
 function schedule(){if(!frame&&moving())frame=requestAnimationFrame(shift)}
 function scrollDepth(){scrollY0=-Math.sin(window.scrollY/Math.max(300,innerHeight*.82));schedule()}
 function pointer(e){
  if(e.pointerType==='touch'&&tiltEnabled)return;
  x=1-2*e.clientX/Math.max(innerWidth,1);y=1-2*e.clientY/Math.max(innerHeight,1);schedule()
 }
 function tilt(e){
  if(!moving()||!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
  if(!baseline){baseline={x:e.gamma,y:e.beta};tiltEnabled=true;clearTimeout(sensorTimer);sensor.hidden=true;status.textContent='Inclinaison active sur cet appareil.'}
  const dx=tiltRange((baseline.x-e.gamma)/22),dy=tiltRange((baseline.y-e.beta)/22);
  const angle=(window.screen.orientation?.angle||0)*Math.PI/180;
  x=dx*Math.cos(angle)+dy*Math.sin(angle);y=dy*Math.cos(angle)-dx*Math.sin(angle);schedule()
 }
 function stopTilt(){
  clearTimeout(sensorTimer);window.removeEventListener('deviceorientation',tilt);
  baseline=null;tiltEnabled=false
 }
 let allowed=false;
 async function startTilt(gesture){
  if(!moving()||!supported)return;
  try{
   if(needsPermission&&!allowed){
    if(!gesture){sensor.hidden=false;return}
    allowed=await window.DeviceOrientationEvent.requestPermission()==='granted';
    if(!allowed)throw Error()
   }
   if(!moving())return;
   stopTilt();sensor.hidden=true;
   window.addEventListener('deviceorientation',tilt,{passive:true});
   sensorTimer=setTimeout(()=>{if(!tiltEnabled&&moving()){status.textContent='Gestes et défilement actifs. Aucun mouvement détecté.';sensor.hidden=false}},3000)
  }catch{status.textContent='Capteur indisponible. Les gestes et le défilement restent actifs.';sensor.hidden=false}
 }
 function layer(){
  const lock=host.art;
  lock.classList.toggle('floatBuiltin',moving()&&!lock.classList.contains('wall-set')&&!lock.classList.contains('hasMotion'));
 }
 function motion(gesture=false){
  stopTilt();window.removeEventListener('pointermove',pointer);window.removeEventListener('scroll',scrollDepth);
  root.toggleAttribute('data-parallax',moving());layer();motionTools.hidden=!depth.checked;sensor.hidden=true;
  status.textContent=motionSetting.matches?'Les animations sont réduites dans les réglages de ton appareil.':'';
  if(!moving()){x=y=scrollY0=0;root.style.removeProperty('--float-x');root.style.removeProperty('--float-y');return}
  window.addEventListener('pointermove',pointer,{passive:true});window.addEventListener('scroll',scrollDepth,{passive:true});
  scrollDepth();startTilt(gesture)
 }
 depth.onchange=()=>{keep8('wallDepth',+depth.checked);motion(true)};
 document.addEventListener('visibilitychange',()=>motion());
 motionSetting.addEventListener('change',()=>motion());window.addEventListener('orientationchange',()=>motion());
 host.motion=initMotionWall(host);
 host.effects={update(){color();layer()},theme:setTone,receive(){
  night.checked=local8('nightWarm')==='1';warmth.value=local8('night-level',50);
  auto.checked=local8('wallAccent')==='1';applyNight();color()
 }};
 Promise.all([walls8.ready,host.motion.ready]).then(()=>{host.motion.live();motion()});
})();

// Reduce the most expensive glass layers only during a visibly slow scroll.
// Leave the selected theme, animations, video playback and stored settings alone.
(()=>{
 const root=document.documentElement;
 let last=0,idle=0,drops=0;
 function stop(){
  last=drops=0;root.classList.remove('lightScroll')
 }
 window.addEventListener('scroll',()=>{
  if(!loginPane.hidden||!root.hasAttribute('data-material'))return;
  const now=performance.now();
  if(last&&now-last>32&&now-last<130)drops++;
  else if(now-last>=130)drops=0;
  if(drops>=3)root.classList.add('lightScroll');
  last=now;clearTimeout(idle);idle=setTimeout(stop,210)
 },{passive:true});
 document.addEventListener('visibilitychange',stop)
})();
