const uploadedParts=new Set(),fileManifests=new WeakMap();
const wallSum=async buffer=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
function wallProblem(message){return Object.assign(Error(message),{wall:true})}
async function wallRequest(method,id,body){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),90000);
 try{
  const res=await fetch('/api/rc1/media/'+id,{method,signal:ctrl.signal,credentials:'same-origin',cache:'no-store',redirect:'error',
   headers:{'X-ML-Trial':'8',...(body?{'Content-Type':'application/octet-stream'}:{})},body});
  if(!res.ok){
   if(res.status===401||res.status===403)throw Object.assign(Error('Session expirée'),{status:res.status});
   if(res.status===413)throw wallProblem('Transfert trop volumineux. Essaie un fichier plus léger.');
   throw wallProblem('Fichier indisponible. Tes fonds actuels sont conservés. Réessaie le transfert.')
  }
  if(method==='GET'){
   const buffer=await res.arrayBuffer();
   if(buffer.byteLength>wallPartSize||await wallSum(buffer)!==id)throw wallProblem('Fichier incomplet. Les fonds actuels sont conservés.');
   return buffer
  }
  if(!(await res.json()).stored)throw wallProblem('Fichier non enregistré. Réessaie l’envoi.')
 }finally{clearTimeout(timer)}
}
async function describeWall(file){
 if(fileManifests.has(file))return fileManifests.get(file);
 if(!file.size||file.size>wallLimit)throw wallProblem('Animation conservée ici. La synchronisation accepte jusqu’à 50 Mo par écran.');
 const meta={size:file.size,parts:[],type:wallMime(await file.slice(0,16).arrayBuffer())};
 if(!meta.type)throw wallProblem('Pour synchroniser cette animation, choisis un GIF, un MP4 ou un WebM.');
 for(let n=0;n<file.size;n+=wallPartSize)meta.parts.push(await wallSum(await file.slice(n,n+wallPartSize).arrayBuffer()));
 fileManifests.set(file,meta);return meta
}
async function publishWalls(tracks,stillCurrent){
 const prior=new Set(local8('sent-parts').split('.').filter(wallHash));
 const pair={home:null,lock:null};
 for(const k of wallKeys){
  const t=tracks[k];if(!t?.active)continue;
  const meta=await describeWall(t.file);
  for(const [i,id] of meta.parts.entries()){
   if(!stillCurrent())return;
   if(uploadedParts.has(id))continue;
   styleNote('Envoi du fond · '+(k==='lock'?'Verrouillage':'Bibliothèque')+' · '+(i+1)+' / '+meta.parts.length);
   if(!prior.has(id)||!await previousPart(id)){
    if(!stillCurrent())return;
    await wallRequest('PUT',id,t.file.slice(i*wallPartSize,(i+1)*wallPartSize))
   }
   prior.add(id);keep8('sent-parts',[...prior].slice(-36).join('.'));
   uploadedParts.add(id)
  }
  pair[k]={...meta,vis:t.vis,blur:t.blur}
 }
 return pair
}
async function receiveWalls(pair,motion,manual,stillCurrent){
 const saved=motion.read(),out={...saved},cache=new Map();
 if(!wallKeys.every(k=>validTrack(pair[k])))throw wallProblem('Fonds incomplets sur le compte. Renvoie-les depuis l’autre appareil.');
 const expected=new Set(wallKeys.flatMap(k=>pair[k]?.parts||[]));
 if(local8('incoming-parts'))await trimWallParts(expected);
 let change=false;
 for(const k of wallKeys){
  const ref=pair[k],t=saved[k];

  if(!manual&&t?.active&&!t.fromAccount&&local8('motion')!=='1')continue;
  if(!ref){
   if(t?.active){out[k]={...t,active:false};change=true}
   continue
  }
  const key=ref.parts.join('.');
  let value=cache.get(key);
  if(!value&&t?.file&&t.file.size===ref.size){
   const meta=await describeWall(t.file).catch(()=>null);
   if(meta?.parts.join('.')===key)value=t
  }
  if(!value){
   const pieces=[];
   if(expected.size>1)keep8('incoming-parts',1);
   for(const [i,id] of ref.parts.entries()){
    if(!stillCurrent())return;
    styleNote('Réception du fond · '+(k==='lock'?'Verrouillage':'Bibliothèque')+' · '+(i+1)+' / '+ref.parts.length);
    const length=Math.min(wallPartSize,ref.size-i*wallPartSize);
    pieces.push(await loadWallPart(id,length,expected.size>1))
   }
   const file=new Blob(pieces,{type:ref.type}),kind=ref.type==='image/gif'?'gif':'video';
   if(file.size!==ref.size||wallMime(await file.slice(0,16).arrayBuffer())!==ref.type)throw wallProblem('Animation incomplète. Les fonds actuels sont conservés.');
   let poster;
   try{poster=await motion.preview(file,kind)}
   catch{throw Object.assign(wallProblem('Ce navigateur ne lit pas ce fichier. Essaie un GIF ou un MP4 compatible. Tes fonds restent inchangés.'),{decoder:true})}
   value={kind,file,poster,manifest:ref};
   fileManifests.set(file,{size:ref.size,type:ref.type,parts:ref.parts})
  }
  cache.set(key,value);
  for(const id of ref.parts)uploadedParts.add(id);
  out[k]={...value,active:true,fromAccount:true,vis:ref.vis,blur:ref.blur};
  if(!t?.active||t.file!==value.file||t.vis!==ref.vis||t.blur!==ref.blur||(manual&&!t.fromAccount))change=true
 }
 return change?out:null
}
