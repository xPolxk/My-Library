const materialDefaults={
 classic:{clearRC:0,blurRC:0,shineRC:0,edgeRC:12},
 frost:{clearRC:32,blurRC:23,shineRC:5,edgeRC:18},
 liquid:{clearRC:62,blurRC:14,shineRC:23,edgeRC:32}
};
const slidersRC=['clearRC','blurRC','shineRC','edgeRC'];
const studioTabs=[...document.querySelectorAll('[data-studio]')];
const glassModes=[...document.querySelectorAll('[data-material-choice]')];
function studioPanel(key){
 toneEditor.close(false);
 const animate=uiMotion?.studio(key);
 for(const tab of studioTabs){
  const show=tab.dataset.studio===key;
  tab.setAttribute('aria-pressed',String(show));$(tab.dataset.studio).hidden=!show;
 }
 $('appearanceDialog').scrollTop=0;
 animate?.()
}
studioTabs.forEach(tab=>tab.onclick=()=>studioPanel(tab.dataset.studio));
function changeStudio(patch){
 prefs.rc={...prefs.rc,...patch};applyAppearance();styleChanged8()
}
glassModes.forEach(button=>button.onclick=()=>changeStudio({mode:button.dataset.materialChoice}));
$('glassDefaults').onclick=()=>changeStudio({[prefs.rc.mode]:undefined});
$('naturalRC').onclick=()=>changeStudio({[root.dataset.theme]:''});
$('normalRC').onclick=()=>changeStudio({textSize:100});
$('textSize').oninput=e=>changeStudio({textSize:+e.target.value});
for(const k of slidersRC)$(k).oninput=e=>{
 const m=prefs.rc.mode;changeStudio({[m]:{...prefs.rc[m],[k]:+e.target.value}})
};
function updateStudio(theme,palette){
 const cfg=prefs.rc||{};
 const mode=Object.hasOwn(materialDefaults,cfg.mode)?cfg.mode:prefs.glass==='off'?'classic':'frost';
 const tone=v=>/^#[0-9a-f]{6}$/i.test(v)?v:'';
 const clamp=(id,v,def)=>Number.isFinite(v)?Math.round(Math.max(+$(id).min,Math.min(+$(id).max,v))):def;
 const size=clamp('textSize',cfg.textSize,100);
 const rc={mode,textSize:size,dark:tone(cfg.dark),light:tone(cfg.light)};
 for(const name of ['frost','liquid']){
  rc[name]={};
  for(const k of slidersRC)rc[name][k]=clamp(k,cfg[name]?.[k],materialDefaults[name][k])
 }
 prefs.rc=rc;prefs.glass=mode==='classic'?'off':'on';
 root.dataset.material=mode;root.dataset.glass=prefs.glass;
 const settings=rc[mode]||materialDefaults.classic;
 for(const k of slidersRC){
  const val=settings[k];$(k).value=val;$(k+'Out').textContent=val+(k==='blurRC'?' px':' %')
 }
 const v=(key,value)=>root.style.setProperty('--'+key,value);
 v('studio-text',palette[3]);v('studio-sub',palette[4]);v('type-text',rc[theme]||palette[3]);v('type-sub',rc[theme]?mix(rc[theme],palette[2],.14):palette[4]);
 v('rc-opacity',(100-settings.clearRC)+'%');v('rc-blur',settings.blurRC+'px');
 v('rc-shine',settings.shineRC/100);v('rc-edge',settings.edgeRC+'%');
 root.style.fontSize=size+'%';root.toggleAttribute('data-large-type',size>=120);
 $('textSize').value=size;$('textSizeOut').textContent=size+' %';
 $('textChip').style.backgroundColor=rc[theme]||palette[3];$('toneRC').textContent=(theme==='dark'?'Mode sombre':'Mode clair')+' · '+(rc[theme]||'Auto');
 root.toggleAttribute('data-tint',!!rc[theme]);
 let risk=false;
 if(rc[theme]){
  v('ink',rc[theme]);v('sub',mix(rc[theme],palette[2],.14));
  const a=luminance(rc[theme]),b=luminance(palette[2]);risk=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5;
 }
 $('contrastRC').textContent=risk?'Contraste faible sur ce fond. Essaie une autre couleur.':'Tu peux choisir une couleur différente en mode clair et en mode sombre.';
 $('rcSliders').hidden=mode==='classic';
 for(const btn of glassModes)btn.setAttribute('aria-pressed',String(btn.dataset.materialChoice===mode))
}
