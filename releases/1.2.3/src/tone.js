// The swatch and the compact preview are the only surfaces repainted during a drag.
function toneToHSV(hex,previousHue=0){
 const [r,g,b]=rgb(hex),hi=Math.max(r,g,b),d=hi-Math.min(r,g,b);
 const sector=hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d;
 return [d?(sector*60+360)%360:previousHue,hi?d/hi:0,hi/255]
}
function toneFromHSV(h,s,v){
 const part=i=>{
  const k=(i+h/60)%6;
  return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')
 };
 return '#'+part(5)+part(3)+part(1)
}
const toneEditor=(()=>{
 const panel=$('toneEditor'),dialog=$('appearanceDialog'),field=$('toneField'),hue=$('toneHue'),
       sat=$('toneSat'),val=$('toneVal'),code=$('toneHex'),preview=$('tonePreview'),save=$('toneApply');
 let h=0,s=0,v=0,frame=0,drag=null,anchor,owner,theme,initial,scroll=0;
 function paint(){
  frame=0;
  const hex=toneFromHSV(h,s,v),swatch='hsl('+h+' 100% 50%)';
  field.style.backgroundColor=swatch;
  field.firstElementChild.style.left=(100*s)+'%';
  field.firstElementChild.style.top=(100-100*v)+'%';
  field.firstElementChild.style.backgroundColor=hex;
  hue.style.setProperty('--tone-hue',swatch);
  hue.value=Math.round(h);sat.value=Math.round(100*s);val.value=Math.round(100*v);
  $('satOut').textContent=sat.value+' %';$('valOut').textContent=val.value+' %';
  if(document.activeElement!==code)code.value=hex.toUpperCase();
  $('toneRaw').style.backgroundColor=hex;
  const isText=owner.id==='typeRC',colors=isText?initial:customPalette(theme,hex);
  preview.style.backgroundColor=colors[2];
  preview.style.color=isText?hex:colors[3];
  preview.firstElementChild.style.backgroundColor=isText?hex:colors[0];
  const a=luminance(hex),b=luminance(colors[2]),low=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5;
  const help=isText?(low?'Contraste faible pour ce texte.':'Contraste suffisant pour ce texte.'):
   (colors[0]===hex?'La teinte s’applique aux boutons et aux surfaces.':'L’accent est ajusté pour rester lisible.');
  if($('toneHelp').textContent!==help)$('toneHelp').textContent=help
 }
 function update(){
  save.disabled=false;code.removeAttribute('aria-invalid');
  if(!frame)frame=requestAnimationFrame(paint)
 }
 function fromCode(){
  const raw=code.value.trim().replace(/^#/,'');
  if(!/^[a-f\d]{6}$/i.test(raw)){
   if(frame)cancelAnimationFrame(frame);frame=0;
   save.disabled=true;code.setAttribute('aria-invalid','true');
   $('toneHelp').textContent='Saisis six caractères, par exemple #AA995A.';return
  }
  [h,s,v]=toneToHSV('#'+raw,h);update()
 }
 function pointer(e){
  if(e.pointerId!==drag)return;
  const rect=field.getBoundingClientRect();
  const limit=x=>Math.max(0,Math.min(1,x));
  s=limit((e.clientX-rect.left)/rect.width);v=1-limit((e.clientY-rect.top)/rect.height);update()
 }
 field.onpointerdown=e=>{
  if(e.button!==0||drag!==null)return;
  code.blur();drag=e.pointerId;field.setPointerCapture(drag);pointer(e)
 };
 field.onpointermove=pointer;
 field.onpointerup=e=>{pointer(e);if(drag===e.pointerId)drag=null};
 field.onlostpointercapture=field.onpointercancel=e=>{if(drag===e.pointerId)drag=null};
 hue.oninput=()=>{h=+hue.value;update()};
 sat.oninput=()=>{s=+sat.value/100;update()};
 val.oninput=()=>{v=+val.value/100;update()};
 code.oninput=fromCode;
 code.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}};
 code.onblur=()=>{if(!save.disabled)code.value=toneFromHSV(h,s,v).toUpperCase()};
 function open(text){
  owner=$(text?'typeRC':'colorsRC');anchor=$(text?'textTone':'customPalette');
  theme=root.dataset.theme;
  initial=prefs.palette==='custom'?customPalette(theme):paletteOptions[prefs.palette][theme];
  const chosen=text?(prefs.rc[theme]||initial[3]):prefs.custom;
  [h,s,v]=toneToHSV(chosen);
  $('toneTitle').textContent=text?'Couleur du texte':'Ma propre couleur';
  save.disabled=false;code.removeAttribute('aria-invalid');scroll=dialog.scrollTop;
  owner.hidden=true;panel.hidden=false;dialog.scrollTop=0;paint();
  uiMotion?.reveal(panel,1);hue.focus({preventScroll:true})
 }
 function close(focus=true){
  if(panel.hidden)return;
  if(frame)cancelAnimationFrame(frame);
  frame=0;drag=null;panel.hidden=true;owner.hidden=false;
  if(focus){dialog.scrollTop=scroll;anchor.focus({preventScroll:true});uiMotion?.reveal(owner,-1)}
 }
 $('customPalette').onclick=()=>open(false);$('textTone').onclick=()=>open(true);
 $('toneCancel').onclick=()=>close();
 save.onclick=()=>{
  if(save.disabled||panel.hidden)return;
  const hex=toneFromHSV(h,s,v);
  if(owner.id==='typeRC')changeStudio({[theme]:hex});
  else{
   prefs.custom=hex;prefs.palette='custom';
   anchor.dispatchEvent(new Event('palettecommit'));applyAppearance();styleChanged8()
  }
  close()
 };
 if(typeof EyeDropper==='function'){
  $('pickScreen').hidden=false;
  $('pickScreen').onclick=async()=>{
   try{const result=await new EyeDropper().open();if(!panel.hidden){code.value=result.sRGBHex;fromCode()}}
   catch(e){if(e.name!=='AbortError')$('toneHelp').textContent='Pipette indisponible sur cet appareil.'}
  }
 }
 dialog.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
 });
 dialog.addEventListener('close',()=>close(false));
 return {close}
})();
