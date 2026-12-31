// Upload immutable blocks first. Only the revision-checked style write makes
// a pair of finished animations visible to a second device.
async function wallPrefix(owner){return 'walls/v1/'+await digestRC(owner)+'/'}
async function wallMedia(req,env,id){
 const owner=req.headers.get('oai-authenticated-user-id');
 if(!owner)return reply({},401);
 const origin=req.headers.get('origin');
 if(req.headers.get('x-ml-trial')!=='8'||(origin&&origin!==new URL(req.url).origin)||req.headers.get('sec-fetch-site')==='cross-site')return reply({},403);
 if(!wallHash(id))return reply({},400);
 const bucket=env.BUCKET,key=await wallPrefix(owner)+id;
 if(!bucket)return reply({},503);
 if(req.method==='GET'||req.method==='HEAD'){
  const item=req.method==='HEAD'?await bucket.head(key):await bucket.get(key);
  if(!item)return reply({},404);
  return new Response(item.body||null,{headers:{...noStore,'Content-Type':'application/octet-stream',
   'Content-Disposition':'attachment','Content-Length':String(item.size),'Cross-Origin-Resource-Policy':'same-origin'}})
 }
 if(req.method!=='PUT')return reply({},405);
 if(Number(req.headers.get('content-length'))>wallPartSize)return reply({},413);
 if(req.headers.get('content-type')!=='application/octet-stream')return reply({},415);
 if(!req.body)return reply({},422);
 // A proxy can omit Content-Length. Enforce the limit on the actual stream.
 const reader=req.body.getReader(),blocks=[];
 let n=0;
 while(true){
  const {done,value}=await reader.read();if(done)break;
  n+=value.byteLength;
  if(n>wallPartSize){await reader.cancel();return reply({},413)}
  blocks.push(value)
 }
 const bytes=await new Blob(blocks).arrayBuffer();
 if(!n||await digestRC(bytes)!==id)return reply({},422);
 await bucket.put(key,bytes,{customMetadata:{format:wallMime(bytes)||'part'}});
 return reply({stored:true})
}
async function validMotionPair(bucket,owner,pair){
 if(!pair||!validTrack(pair.home)||!validTrack(pair.lock))return false;
 const prefix=await wallPrefix(owner),heads=new Map();
 for(const track of [pair.home,pair.lock]){
  if(!track)continue;
  // Limit concurrent requests on a Worker even for two large videos.
  for(let i=0;i<track.parts.length;i+=4){
   const ok=await Promise.all(track.parts.slice(i,i+4).map(async(id,j)=>{
    if(!heads.has(id))heads.set(id,bucket.head(prefix+id));
    const meta=await heads.get(id);
    return meta?.size===Math.min(wallPartSize,track.size-(i+j)*wallPartSize)&&
     (i+j!==0||meta.customMetadata?.format===track.type)
   }));
   if(!ok.every(Boolean))return false
  }
 }
 return true
}
