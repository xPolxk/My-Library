// Sidebar position belongs to this screen. The PC and the phone can differ.
const sideToggle=action('',()=>setExpanded(!nav.classList.contains('expanded')),'railToggle');
sideToggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M10 4v16M6.5 9v6"/></svg><span class="nav-label">My Library</span>';
nav.insertBefore(sideToggle,nav.querySelector('.nav-btn'));
const dim=action('',()=>setExpanded(false),'railDim');dim.setAttribute('aria-label','Fermer le menu latéral');dim.hidden=true;
libraryPane.insertBefore(dim,nav);
const pinRail=action('',()=>{setExpanded(false);$('back').click()},'nav-btn railLock');
pinRail.innerHTML='<span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><span class="nav-label">Verrouiller</span>';
nav.append(pinRail);
for(const button of nav.querySelectorAll('.nav-btn')){
 const title=button.querySelector('.nav-label').textContent;
 button.setAttribute('aria-label',title);button.title=title
}
const miniRail=matchMedia('(max-width:760px)');
function setExpanded(val,save=true){
 const expanded=val&&document.body.dataset.nav==='left';
 nav.classList.toggle('expanded',expanded);document.body.classList.toggle('wideRail',expanded);
 dim.hidden=!(expanded&&miniRail.matches);
 sideToggle.setAttribute('aria-expanded',String(expanded));
 sideToggle.title=expanded?'Replier le menu':'Déplier le menu';
 sideToggle.setAttribute('aria-label',sideToggle.title);
 if(save&&!miniRail.matches)keep8('nav-wide',expanded?'1':'0')
}
function navigationRC(mode){
 document.body.dataset.nav=mode;
 for(const el of document.querySelectorAll('[data-nav-choice]'))el.setAttribute('aria-pressed',String(el.dataset.navChoice===mode));
 setExpanded(!miniRail.matches&&local8('nav-wide','1')==='1',false);
}
for(const button of document.querySelectorAll('[data-nav-choice]'))button.onclick=()=>{
 const side=button.dataset.navChoice;keep8('nav-mode',side);
 if(side==='left'&&!miniRail.matches)keep8('nav-wide',1);
 navigationRC(side)
};
nav.addEventListener('click',ev=>{if(miniRail.matches&&ev.target.closest('.nav-btn'))setExpanded(false,false)});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&nav.classList.contains('expanded')&&!document.querySelector('dialog[open]')){setExpanded(false);sideToggle.focus()}
});
miniRail.addEventListener('change',()=>navigationRC(document.body.dataset.nav));
navigationRC(local8('nav-mode')==='left'?'left':'bottom');
