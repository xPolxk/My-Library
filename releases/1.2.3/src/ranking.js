// Rank and pre-index away from the UI. A stale message never replaces a newer shelf.
let rankingUnavailable=false,rankingJob=null,rankingGeneration=0,rankingTimer=0;
function releaseRanking(){
 clearTimeout(rankingTimer);rankingGeneration++;
 rankingJob?.worker?.terminate();rankingJob?.resolve();rankingJob=null;feedCache=null;rankingUnavailable=false
}
function queueRanking(){
 releaseRanking();
 rankingTimer=setTimeout(()=>{if(ready7&&!libraryPane.hidden&&(current==='suggestion'||$('search').value.trim()))prepareRanking()},100)
}
async function prepareRanking(){
 const ticket=rankingGeneration;
 if(!suggestionData.ready()){
  const ok=await suggestionData.read();
  if(ticket!==rankingGeneration)return;
  if(!ok){
   feedCache=[];rankingUnavailable=true;
   if(ready7&&!libraryPane.hidden&&(current==='suggestion'||$('search').value.trim()))render();
   return
  }
 }
 rankingUnavailable=false;
 if(feedCache)return Promise.resolve();
 if(rankingJob)return rankingJob.done;
 const generation=rankingGeneration;
 let resolve;
 const done=new Promise(r=>resolve=r);
 const job=rankingJob={resolve,done,worker:null};
 const refresh=()=>{
  if(ready7&&generation===rankingGeneration&&!libraryPane.hidden&&(current==='suggestion'||$('search').value.trim()))render()
 };
 const complete=rows=>{
  if(generation!==rankingGeneration)return;
  clearTimeout(rankingTimer);job.worker?.terminate();rankingJob=null;
  feedCache=rows;resolve();refresh()
 };
 let fallbackUsed=false;
 function fallback(){
  if(generation!==rankingGeneration||fallbackUsed)return;
  fallbackUsed=true;job.worker?.terminate();clearTimeout(rankingTimer);
  rankingTimer=setTimeout(()=>{if(generation===rankingGeneration)complete(makeRecommendations(books,dismissedRC))},25)
 }
 clearTimeout(rankingTimer);
 try{
  const w=job.worker=new Worker('./rank-rc5.js');
  w.onmessage=e=>complete(e.data);
  w.onerror=e=>{e.preventDefault();fallback()};w.onmessageerror=fallback;
  rankingTimer=setTimeout(fallback,7000);
  w.postMessage({refs:referencesRC,own:books.map(({title,author,collection,favorite,genre,rating,volume,series})=>({title,author,collection,favorite,genre,rating,volume,series})),hidden:dismissedRC})
 }catch{fallback()}
 return done
}
function visibleFeed(){
 if(!feedCache)prepareRanking();
 return feedCache||[]
}
