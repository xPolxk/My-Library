// Temporary verified blocks stay separate from the two active wallpapers.
// A missing store or a full disk disables staging without interrupting playback.
const wallPartPrefix='rc7-part:';
async function partStore(mode,run){
 try{
  const db=await wallHost8.dbPromise;if(!db)return;
  const tx=db.transaction('backgrounds',mode),end=finish8(tx).catch(()=>null);
  const result=await run(tx.objectStore('backgrounds'));
  await end;return result
 }catch{}
}
async function trimWallParts(keep=new Set()){
 await partStore('readwrite',os=>{
  const list=os.getAllKeys();
  list.onsuccess=()=>{
   for(const key of list.result)if(typeof key==='string'&&key.startsWith(wallPartPrefix)&&!keep.has(key.slice(wallPartPrefix.length)))os.delete(key)
  }
 })
}
async function loadWallPart(id,length,cache){
 const key=wallPartPrefix+id;
 if(cache){
  const copy=await partStore('readonly',os=>request8(os.get(key)));
  if(copy?.size===length){
   try{if(await wallSum(await copy.arrayBuffer())===id)return copy}catch{}
  }
 }
 const data=await wallRequest('GET',id);
 if(data.byteLength!==length)throw wallProblem('Bloc incomplet. Les fonds actuels sont conservés.');
 const part=new Blob([data]);
 if(cache)await partStore('readwrite',os=>{os.put(part,key)});
 return part
}
async function clearIncomingParts(){
 if(local8('incoming-parts')==='1'){await trimWallParts();keep8('incoming-parts','')}
}
// A local transfer receipt is only a hint. Ask the account before skipping a PUT.
async function previousPart(id){
 try{
  const res=await fetch('/api/rc1/media/'+id,{method:'HEAD',credentials:'same-origin',cache:'no-store',redirect:'error',
   headers:{'X-ML-Trial':'8'},signal:AbortSignal.timeout(8500)});
  return res.ok&&res.headers.get('content-type')==='application/octet-stream'
 }catch{return false}
}
