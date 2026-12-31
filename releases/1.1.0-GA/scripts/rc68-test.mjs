import {readFileSync as file} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const get=route=>worker.fetch(new Request('https://test.example/'+route),{});
const read=f=>file('src/'+f,'utf8');
const page=await(await get('')).text(),sw=await(await get('sw.js')).text();
const scripts=[...page.matchAll(/\b(?:src|href)="\.\/(ambience-[a-f0-9]+\.(?:css|js))"/g)].map(m=>m[1]);
assert.equal(scripts.length,2);
for(const s of scripts){
 const data=await get(s);
 assert(sw.includes(s));
 assert(data.headers.get('Content-Type').startsWith(s.endsWith('css')?'text/css':'text/javascript'));
 const bundled=await data.text();
 assert(bundled.includes(read(s.endsWith('css')?'ambient.css':'fold-nav.js')));
 assert(bundled.includes(read(s.endsWith('css')?'transitions.css':'transitions.js')))
}
assert(sw.includes("a.endsWith('.css')?'text/css'"));
assert(!read('preferences.js').includes('motion-walls-1'));
console.log('PASS — offline ambience JS and CSS, static wallpaper sync remains separate');
const controls=read('ambient.js');
const {nightMatrix,wallpaperTone,tiltRange}=runInNewContext(controls.slice(0,controls.indexOf('(()=>{'))+'({nightMatrix,wallpaperTone,tiltRange})');
const neutral=nightMatrix(0).split(' ').map(Number),warm=nightMatrix(100).split(' ').map(Number);
assert.equal(neutral.length,20);
assert.equal(neutral[0]+neutral[6]+neutral[12],3);
assert(warm[0]>warm[6]&&warm[6]>warm[12]&&warm[18]===1);
assert.equal(wallpaperTone([0,0,0,0,192,42,99,255,255,255,255,255]),'#c02a63');
assert.equal(wallpaperTone([0,0,0,255,255,255,255,255]),'');
assert.equal(tiltRange(-46),-1);assert.equal(tiltRange(24),1);assert.equal(tiltRange(.8),.8);
console.log('PASS — optional night strength, sampling, empty colours, bounded parallax');
function target(){
 const handlers={},attrs={};
 return {attrs,style:{setProperty(k,v){this[k]=v}},addEventListener(k,f){handlers[k]=f},run(k,e={}){handlers[k]?.(e)},
  setAttribute(k,v){attrs[k]=v},getAttribute(k){return attrs[k]},removeAttribute(k){delete attrs[k]},append(){},
  querySelector:target,cloneNode:target,querySelectorAll:()=>[target(),target(),target()],focus(){}}
}
const tabs=Array.from({length:5},target),center=tabs[2],nav=target(),document=target(),window=target();
center.setAttribute('aria-label','Ajouter');
nav.querySelector=()=>center;nav.querySelectorAll=()=>tabs;nav.contains=()=>false;
const classes=new Set();nav.classList={toggle(k,v){v?classes.add(k):classes.delete(k)}};
const settings=Object.fromEntries(['foldNav','foldOptions','inkTools','inkDuration','inkMs','foldClassic','foldInk','inkReplay','inkReduced','appearanceDialog'].map(k=>[k,target()]));
const prefs={},reduce=target(),frames=new Map();
let time=0,serial=0,timer=null;
function advance(ms){
 const end=time+ms;
 while(timer&&timer.at<=end){
  const task=timer;timer=null;time=task.at;task.fn()
 }
 time=end;
 const pending=Array.from(frames.values());frames.clear();
 for(const tick of pending)tick(time)
}
const context={
 performance:{now:()=>time},matchMedia:()=>reduce,
 requestAnimationFrame(fn){frames.set(++serial,fn);return serial},cancelAnimationFrame(k){frames.delete(k)},
 local8:k=>prefs[k]||'',keep8(k,v){prefs[k]=String(v)}
};
document.body={dataset:{nav:'bottom'}};let refresh;
runInNewContext(read('ink-nav.js')+'\n'+read('fold-nav.js'),{...context,nav,document,window,make:target,loginPane:target(),libraryPane:{},$:k=>settings[k],
 MutationObserver:class {constructor(fn){this.fn=fn}observe(node){if(node===document.body)refresh=this.fn}},
 setTimeout(fn,t){assert.equal(timer,null);timer={fn,at:time+t};return timer},clearTimeout(id){if(id===timer)timer=null}});
assert(!classes.has('foldMode')&&tabs.every(x=>!x.inert));
settings.foldNav.checked=true;settings.foldNav.onchange();
assert(classes.has('foldMode')&&tabs.filter(x=>x.inert).length===4);
const click=()=>{let blocked=false;center.run('click',{detail:1,preventDefault(){},stopImmediatePropagation(){blocked=true}});return blocked};
assert(click());assert(classes.has('foldOpen'));assert.equal(center.attrs['aria-label'],'Ajouter');
advance(3999);assert(classes.has('foldOpen'));advance(1);assert(!classes.has('foldOpen'));
for(const deltaY of [56,-56]){
 assert(click());advance(3900);window.run('wheel',{deltaY});
 advance(180);window.run('scroll');nav.run('pointermove');
 advance(99);assert(classes.has('foldOpen'));
 advance(1);assert(!classes.has('foldOpen'))
}
assert(click());
document.run('pointerdown',{pointerType:'touch',target:document.body});
window.run('touchstart',{touches:[{clientY:120}]});
window.run('touchmove',{touches:[{clientY:115}]});
advance(300);assert(classes.has('foldOpen'));
window.run('touchmove',{touches:[{clientY:90}]});
advance(279);assert(classes.has('foldOpen'));advance(1);assert(!classes.has('foldOpen'));
assert(click());window.run('scroll');advance(140);nav.run('pointerdown');advance(200);
assert(classes.has('foldOpen'));assert.equal(timer.at-time,3800);
window.run('scroll');document.run('click',{target:document.body});
assert(!classes.has('foldOpen'));assert.equal(timer,null);
console.log('PASS — 280 ms grace period for scrolling, inertia, touch, menu interaction and outside taps');
assert(click());assert.equal(click(),false);
document.body.dataset.nav='left';refresh();
assert(settings.foldOptions.hidden&&tabs.every(x=>!x.inert)&&!classes.has('foldMode'));
assert.equal(click(),false);
console.log('PASS — default dock, central button then add, timeout, scrolling in both directions and side rail');
document.body.dataset.nav='bottom';refresh();
assert(!classes.has('inkMode')&&settings.inkTools.hidden);
settings.foldInk.onclick();
assert(classes.has('inkMode')&&!settings.inkTools.hidden&&prefs['fold-effect']==='ink');
assert.equal(settings.inkDuration.value,900);assert.equal(settings.inkMs.textContent,'0,9 s · 900 ms');
advance(900);
assert.equal(frames.size,0);
assert(click());advance(31);
assert.equal(timer,null);
window.run('wheel',{deltaY:-12});advance(279);
assert(classes.has('foldOpen'));
assert(tabs[1].style['--ink-alpha']>0&&tabs[0].style['--ink-alpha']===0);
const w=nav.style['--ink-width'];
advance(1);assert(!classes.has('foldOpen'));
assert.equal(nav.style['--ink-width'],w);
advance(100);assert(nav.style['--ink-width']<w);
assert(click());advance(690);
assert.equal(timer.at-time,4000);
assert.equal(tabs[0].style['--ink-title'],1);
advance(4000);assert(!classes.has('foldOpen'));advance(900);
assert.equal(nav.style['--ink-fill'],0);
assert.equal(frames.size,0);
console.log('PASS — Encre starts with the inner icons, reverses on scroll and waits 4 s after opening');
settings.inkDuration.value='1500';settings.inkDuration.onchange();
assert.equal(prefs['fold-ink-ms'],'1500');
assert(click());advance(1350);assert(!timer);window.run('scroll');advance(152);
assert.equal(timer.at-time,128);
advance(128);assert(!classes.has('foldOpen'));advance(1500);
assert(click());advance(1500);
center.run('click',{detail:1});advance(1500);
reduce.matches=true;reduce.run('change');
assert(settings.inkDuration.disabled);
assert(click());assert(timer);assert.equal(frames.size,0);
assert.equal(nav.style['--ink-fill'],1);
document.body.dataset.nav='left';refresh();
assert(!classes.has('inkMode')&&tabs.every(x=>!x.inert));
document.body.dataset.nav='bottom';refresh();
assert(classes.has('inkMode'));settings.foldClassic.onclick();
assert(!classes.has('inkMode')&&prefs['fold-effect']==='classic'&&settings.inkTools.hidden);
const {inkDuration}=runInNewContext(read('ink-nav.js')+';({inkDuration})');
assert.deepEqual(['',NaN,Infinity,-10,5,901,65535].map(inkDuration),[900,900,900,900,400,900,3000]);
console.log('PASS — Encre speed, replay, reduced motion and return to classic and side layouts');

const source=read('index.html'),buttons={enter:target(),back:target(),assistantBtn:target(),useKey:target(),sessionClose:target(),sessionEnter:target()};
const shelf={hidden:false},login={hidden:true},states=new Set();
document.body.classList={
 add(name){assert(shelf.hidden&&!login.hidden);states.add(name)},remove(name){states.delete(name)}
};
window.scrollTo=()=>{};
runInNewContext(source.slice(source.indexOf("$('enter').onclick=showLibrary;"),source.indexOf('__PREFS_JS__')),{
 $:key=>buttons[key],document,window,libraryPane:shelf,loginPane:login,motionSetting:reduce,ONLINE:false,
 folderState:new Set(),showLibrary(){},releaseRanking(){},resetConversation(){},syncBrowserColor(){}
});
for(const reduced of [false,true,false]){
 reduce.matches=reduced;states.add('logged-in');shelf.hidden=false;login.hidden=true;
 buttons.back.onclick();
 assert(shelf.hidden&&!login.hidden&&!states.has('logged-in'));
 assert.equal(states.has('returning'),!reduced);
 buttons.enter.run('animationend',{animationName:'returnLine'});
 assert(!states.has('returning'))
}
assert(page.includes('@keyframes returnPhoto')&&page.includes('@keyframes returnLine'));
console.log('PASS — immediate lock, animated login return, reduced motion and repeat logout');

// Simulate competing tab clicks and a window reopened during its native exit.
{
 const doc=target(),motionSetting=target(),effects=[];
 doc.body={dataset:{nav:'bottom'}};
 function panel(){
  return {animate(frames,options){
   const effect={frames,options,cancel(){this.cancelled=true}};
   effects.push(effect);return effect
  }}
 }
 const result=panel(),nodes={heading:panel(),count:panel(),content:panel(),appearanceDialog:panel(),typeRC:panel()};
 nodes.content.querySelectorAll=()=>[result];
 const group={children:[0,1,2].map(n=>({getAttribute:()=>String(n===1),dataset:{studio:['colorsRC','wallRC','typeRC'][n]}}))};
 for(const child of group.children)child.parentElement=group;
 const motion=runInNewContext('let uiMotion;'+read('transitions.js')+';uiMotion',{
  document:doc,motionSetting,libraryPane:{hidden:false},$:id=>nodes[id],studioTabs:group.children,
  tabs:[['owned'],['wish']],last:'wish',current:'owned'
 });
 assert.equal(motion.direction(group.children[0]),-1);
 assert.equal(motion.direction(group.children[2]),1);
 motion.catalogue('main');
 assert.equal(effects.length,3);assert.equal(effects[2].frames[0].transform,'translate(-14px,0px)');
 doc.body.dataset.nav='left';motion.catalogue('main');
 assert(effects.slice(0,3).every(e=>e.cancelled));
 assert.equal(effects[5].frames[0].transform,'translate(0px,-14px)');
 effects[2].oncancel();
 motion.catalogue('results',group.children[2]);
 assert(effects[5].cancelled);assert.equal(effects.length,7);
 assert.equal(effects[6].frames[0].transform,'translate(10px,0px)');
 motionSetting.matches=true;motionSetting.run('change');
 assert(effects[6].cancelled);motion.catalogue('main');motion.reveal(result);assert.equal(effects.length,7);
 motionSetting.matches=false;doc.hidden=true;motion.catalogue('main');assert.equal(effects.length,7);
 console.log('PASS — directional transitions, interruption, reduced motion and hidden tabs');
 doc.hidden=false;
 const hub=nodes.appearanceDialog;
 hub.open=true;hub.offsetHeight=350;nodes.typeRC.hidden=true;
 const switchTab=motion.studio('typeRC');
 hub.offsetHeight=500;nodes.typeRC.hidden=false;switchTab();
 assert.equal(effects[7].frames[0].height,'350px');
 assert.equal(effects[7].frames[1].height,'500px');
 assert.equal(effects[8].frames[0].transform,'translate(10px,0px)');
 assert.equal(motion.studio('typeRC'),undefined);
 let resolve,cleared=0;
 const finished=new Promise(done=>{resolve=done});
 hub.getAnimations=()=>[{transitionProperty:'opacity',finished}];
 hub.open=false;motion.afterExit(hub,()=>cleared++);assert.equal(cleared,0);
 hub.open=true;resolve();await finished;assert.equal(cleared,0);
 hub.open=false;motion.afterExit(hub,()=>cleared++);await finished;assert.equal(cleared,1);
 hub.getAnimations=()=>[];motion.afterExit(hub,()=>cleared++);assert.equal(cleared,2);
 console.log('PASS — settings resize, repeated dialog opening and safe image cleanup');
}
