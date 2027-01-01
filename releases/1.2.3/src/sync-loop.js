// Use one timer for the page, including overlapping Android focus and visibility events.
function syncLoop(){
 let timer=0,activity=Date.now(),last=0;
 const visible=()=>ready7&&loginPane.hidden&&!document.hidden&&navigator.onLine;
 const stop=()=>{clearTimeout(timer);timer=0};
 const schedule=delay=>{stop();if(visible())timer=setTimeout(tick,delay)};
 async function tick(){
  timer=0;if(!visible())return;
  last=Date.now();
  try{await pull7()}
  finally{if(!timer)schedule(dirty||stylePending||Date.now()-activity<60000?6000:30000)}
 }
 function resume(){
  activity=Date.now();
  if(visible())schedule(Date.now()-last<800?800:80)
 }
 function interact(){
  const parked=Date.now()-activity>=60000;activity=Date.now();
  if(parked&&visible())schedule(Date.now()-last>=6000?80:6000)
 }
 function suspend(){
  stop();
  if(!ready7||!navigator.onLine)return;
  if(dirty)send7();if(stylePending&&!styleInFlight)syncAppearance8()
 }
 window.addEventListener('online',()=>{
  if(visible())resume();
  else if(!document.hidden&&!loginPane.hidden)syncAppearance8()
 });
 window.addEventListener('offline',()=>{stop();if(ready7){markError({});info7()}});
 window.addEventListener('focus',resume);
 window.addEventListener('pointerdown',interact,{passive:true});
 window.addEventListener('keydown',interact);
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
 window.addEventListener('pagehide',suspend);
 document.addEventListener('close',()=>{if(visible()&&!hasDialog()&&!conflict)schedule(150)},true);
 return {start(){activity=last=Date.now();schedule(6000)},stop}
}
