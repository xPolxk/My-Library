// The private site authenticates the visitor. The live catalogue is independent of the original import.
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(object,status=200)=>Response.json(object,{status,headers:noStore});
function valid(data){
 if(!data || data.format!=='my-library-8'||!Array.isArray(data.books)||data.books.length>3000||!Array.isArray(data.log)||data.log.length>30000||!Number.isInteger(data.goal)||data.goal<1||data.goal>999)return false;
 if(data.listens!==undefined){
  if(!Array.isArray(data.listens)||data.listens.length>3000)return false;
  const ids=new Set();
  for(const a of data.listens){
   if(!a||typeof a.id!=='string'||!a.id||ids.has(a.id)||typeof a.title!=='string'||!a.title.trim()||typeof a.author!=='string'||!a.author.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||!Number.isFinite(Date.parse(a.date)))return false;
   if(typeof a.finished!=='boolean'||[a.duration,a.position].some(n=>!Number.isInteger(n)||n<0||n>59999)||a.duration&&a.position>a.duration)return false;
   ids.add(a.id)
  }
 }
 const seen=new Set();
 for(const b of data.books){
  if(!b||typeof b.id!=='string'||!b.id||b.id.length>120||seen.has(b.id)||typeof b.title!=='string'||!b.title.trim()||typeof b.author!=='string'||!['owned','wish','suggestion'].includes(b.collection))return false;
  if(!Number.isInteger(b.page)||!Number.isInteger(b.pages)||b.page<0||b.pages<0||(b.pages&&b.page>b.pages))return false;
  seen.add(b.id);
 }
 return data.log.every(x=>x&&seen.has(x.id)&&Number.isInteger(x.pages)&&x.pages>=0&&typeof x.date==='string'&&Number.isFinite(Date.parse(x.date)));
}
function validPreferences(v){
 if(!v||!v.style||!['light','dark','system'].includes(v.style.theme)||!['compact','grid','shelves','gallery','tree'].includes(v.view))return false;
 for(const k of ['home','lock']){
  const w=v.walls?.[k];
  if(!w||!['theme','books','photo','device'].includes(w.source))return false;
  if(w.photo&&(!v.sharePhotos||w.photo.length>765000||!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(w.photo)))return false;
 }
 return true;
}
// Only a single, pre-approved exact payload can be received through the private service route.
// There is no service read route. All catalogue reads require the authenticated site owner.
async function digestRC(input){
 const bytes=typeof input==='string'?new TextEncoder().encode(input):input;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
}
async function receiveRC(request,env){
 if(!env.RC1_EXPECTED_DIGEST||request.method!=='POST'||request.headers.has('origin')||
    request.headers.get('oai-authenticated-user-id')||request.headers.get('content-type')!=='application/json')return reply({},403);
 if(Number(request.headers.get('content-length'))>1750000)return reply({},413);
 const raw=await request.arrayBuffer();
 if(raw.byteLength>1750000)return reply({},413);
 const receipt=await digestRC(raw);
 if(receipt!==env.RC1_EXPECTED_DIGEST)return reply({},403);
 const {data,revision,recipient}=JSON.parse(new TextDecoder().decode(raw));
 if(!/^[a-f0-9]{64}$/.test(recipient)||!Number.isSafeInteger(revision)||!valid(data)||!data.books.length)return reply({},422);
 const received=new Date().toISOString();
 const entry=await env.DB.prepare('INSERT INTO rc_origin(slot,source_revision,book_count,received_at,recipient,receipt,data) VALUES(1,?,?,?,?,?,?) ON CONFLICT(slot) DO NOTHING RETURNING book_count').bind(revision,data.books.length,received,recipient,receipt,JSON.stringify(data)).first();
 return entry?reply({count:entry.book_count,revision,receipt},201):reply({},409)
}
async function openRC(req,db,owner){
 const found=await db.prepare('SELECT revision FROM trial_shelf WHERE owner=?').bind(owner).first();
 if(found)return true;
 const mail=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
 if(!mail)return false;
 const recipient=await digestRC(mail);
 // Bind the imported library once to the opaque per-site user id. Never replace later writes.
 await db.batch([
  db.prepare('UPDATE rc_origin SET claimed_by=? WHERE slot=1 AND recipient=? AND claimed_by IS NULL').bind(owner,recipient),
  db.prepare("INSERT OR IGNORE INTO trial_shelf(owner,revision,data,updated_at) SELECT ?,1,data,received_at FROM rc_origin WHERE slot=1 AND claimed_by=?").bind(owner,owner)
 ]);
 return !!(await db.prepare('SELECT revision FROM trial_shelf WHERE owner=?').bind(owner).first())
}

// Fixed names only. A request can select a checkpoint, never supply SQL or an owner.
const releaseTables=new Map([['1','library_release_v1'],['ga','library_release_ga']]);
const releaseReady=new WeakMap();
async function ensureReleaseCopy(db,owner){
 if(releaseReady.get(db)===owner)return;
 // On a cold start, check both small keys in one call. Copy the original
 // byte-for-byte JSON in SQLite only on the first visit to a new release.
 const found=await db.prepare(
  'SELECT EXISTS(SELECT 1 FROM library_release_v1 WHERE owner=?) AS v1,'+
  'EXISTS(SELECT 1 FROM library_release_ga WHERE owner=?) AS ga'
 ).bind(owner,owner).first();
 const pending=[];
 for(const [key,table] of releaseTables){
  if(key==='1'?found.v1:found.ga)continue;
  pending.push(db.prepare(
   'INSERT OR IGNORE INTO '+table+'(owner,revision,captured_at,item_count,owned_count,data) '+
   "SELECT owner,revision,?,json_array_length(data,'$.books'),"+
   "(SELECT count(*) FROM json_each(trial_shelf.data,'$.books') WHERE json_extract(value,'$.collection')='owned'),data "+
   "FROM trial_shelf WHERE owner=? AND json_type(data,'$.books')='array'"
  ).bind(new Date().toISOString(),owner))
 }
 if(pending.length){
  // If the account has yet to claim its original catalogue, try again
  // on the next visit. Do not mark the account as protected prematurely.
  pending.push(db.prepare('SELECT revision FROM library_release_ga WHERE owner=?').bind(owner));
  const result=await db.batch(pending);
  if(!result.at(-1).results.length)return
 }
 releaseReady.set(db,owner)
}
async function readReleaseCopy(db,owner,key,download){
 const table=releaseTables.get(key);
 if(!table)return reply({},404);
 const copy=await db.prepare('SELECT revision,captured_at AS at,data FROM '+table+' WHERE owner=?').bind(owner).first();
 if(!copy)return reply({},404);
 const version=key==='ga'?'1.1.0-GA':'1.0';
 if(download)return new Response(copy.data,{headers:{...noStore,'Content-Type':'application/json; charset=utf-8',
   'Content-Disposition':'attachment; filename="My-Library-'+version+'-sauvegarde.json"'}});
 return reply({...copy,data:JSON.parse(copy.data)})
}

async function shelf(req,db,rc=false,bucket=null){
 let owner=req.headers.get('oai-authenticated-user-id');
 if(!owner)return reply({error:'Connexion requise'},401);
 const url=new URL(req.url),style=url.pathname.endsWith('/style'),versions=url.pathname.endsWith('/versions');
 if(rc&&!style){
  owner='rc1:'+owner;
  if(!await openRC(req,db,owner))return reply({error:'Catalogue privé indisponible'},403);
  if(req.method==='PUT'&&releaseReady.get(db)!==owner){
   await ensureReleaseCopy(db,owner);
   if(releaseReady.get(db)!==owner)return reply({error:'Sauvegarde temporairement indisponible'},503)
  }
  if(versions&&req.method!=='GET')return reply({},405);
  if(versions&&url.searchParams.has('release')){
   return readReleaseCopy(db,owner,url.searchParams.get('release'),url.searchParams.get('download')==='1')
  }
  if(versions&&url.searchParams.get('origin')==='1'){
   const seed=await db.prepare('SELECT data,received_at AS at FROM rc_origin WHERE slot=1 AND claimed_by=?').bind(owner).first();
   return seed?reply({revision:1,at:seed.at,data:JSON.parse(seed.data)}):reply({},404);
  }
 }
 const table=style?'trial_preferences':'trial_shelf';
 const client=req.headers.get('x-ml-trial');
 if(req.method==='GET'){
  const rev=url.searchParams.get('rev');
  if(versions){
   if(rev===null){
    const rows=await db.prepare("SELECT revision,updated_at AS at,json_array_length(data,'$.books') AS count FROM trial_snapshots WHERE owner=? ORDER BY revision DESC LIMIT 20").bind(owner).all();
    const origin=rc?await db.prepare('SELECT received_at AS at,book_count AS count FROM rc_origin WHERE slot=1 AND claimed_by=?').bind(owner).first():null;
    const release=rc?await db.prepare('SELECT captured_at AS at,revision,item_count AS count,owned_count AS owned FROM library_release_v1 WHERE owner=?').bind(owner).first():null;
    const ga=rc?await db.prepare('SELECT captured_at AS at,revision,item_count AS count,owned_count AS owned FROM library_release_ga WHERE owner=?').bind(owner).first():null;
    return reply({revision:0,items:rows.results,origin,release,ga});
   }
   const r=await db.prepare('SELECT revision,updated_at AS at,data FROM trial_snapshots WHERE owner=? AND revision=?').bind(owner,Number(rev)||0).first();
   return r?reply({...r,data:JSON.parse(r.data)}):reply({},404);
  }
  const r=await db.prepare('SELECT revision, updated_at, CASE WHEN revision = ? THEN NULL ELSE data END AS data FROM '+table+' WHERE owner = ?').bind(rev===null?-1:Number(rev)||0,owner).first();
  return reply({revision:r?.revision??0,at:r?.updated_at??null,data:r?.data?JSON.parse(r.data):null});
 }
 if(req.method!=='PUT'||versions)return reply({},405);
 const origin=req.headers.get('origin');
 if((origin&&origin!==url.origin)||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},403);
 if(client!=='8')return reply({error:'Recharge la page pour mettre My Library à jour.'},409);
 if(Number(req.headers.get('content-length'))>1750000)return reply({},413);
 const bytes=await req.arrayBuffer();
 if(bytes.byteLength>1750000)return reply({},413);
 let body;
 try{body=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply({},400)}
 if(!body||!Number.isSafeInteger(body.revision)||body.revision<0||!(style?validPreferences(body.data):valid(body.data)))return reply({},422);
 const {revision,data}=body,now=new Date().toISOString();
 // A still-open RC4 tab does not know about the audio journal or series fields.
 if(!style&&revision&&data.listens===undefined){
  const current=await db.prepare('SELECT data FROM trial_shelf WHERE owner=? AND revision=?').bind(owner,revision).first();
  if(!current)return reply({error:'Version plus récente'},409);
  const old=JSON.parse(current.data);
  if(old.listens){
   data.listens=old.listens;
   const byId=new Map(old.books.filter(b=>b.series&&b.volume).map(b=>[b.id,b]));
   for(const b of data.books){
    const previous=byId.get(b.id);
    if(previous&&previous.title===b.title&&previous.author===b.author){
     b.series=previous.series;b.volume=previous.volume
    }
   }
  }
 }
 // Devices that haven't enabled photo sync cannot overwrite another device's shared photos.
 if(style){
  if(data.motion!==undefined){
   if(!await validMotionPair(bucket,owner,data.motion))return reply({error:'Fonds incomplets'},422)
  }else if(revision){
   // Older clients and palette-only edits preserve the last completed upload.
   const row=await db.prepare('SELECT data FROM trial_preferences WHERE owner=? AND revision=?').bind(owner,revision).first();
   if(!row)return reply({error:'Version plus récente'},409);
   data.motion=JSON.parse(row.data).motion
  }
 }
 if(style&&body.keepWalls===true){
  // A palette-only update references exactly one already approved revision.
  const current=await db.prepare('SELECT data FROM trial_preferences WHERE owner=? AND revision=?').bind(owner,revision).first();
  if(!current)return reply({error:'Version plus récente'},409);
  const old=JSON.parse(current.data);
  data.walls=old.walls;data.sharePhotos=old.sharePhotos
 }else if(style&&revision&&!data.sharePhotos){
  const current=await db.prepare('SELECT data FROM trial_preferences WHERE owner=? AND revision=?').bind(owner,revision).first();
  if(!current)return reply({error:'Version plus récente'},409);
  const old=JSON.parse(current.data);
  for(const key of ['lock','home'])if(old.walls[key].source==='photo'&&(data.walls[key].source==='device'||body.replaceWalls!==true)){
   data.walls[key]=old.walls[key];
   data.sharePhotos=true;
  }
 }
 const value=JSON.stringify(data);
 if(new TextEncoder().encode(value).length>1750000)return reply({},413);
 const stmt=revision===0
 ? db.prepare('INSERT INTO '+table+' (owner,revision,data,updated_at) VALUES (?,1,?,?) ON CONFLICT(owner) DO NOTHING RETURNING revision').bind(owner,value,now)
 : db.prepare('UPDATE '+table+' SET revision=revision+1, data=?, updated_at=? WHERE owner=? AND revision=? RETURNING revision').bind(value,now,owner,revision);
 let result;
 if(style||!revision)result=await stmt.first();
 else{
  // Atomic revision check, snapshot and rotating history. A rejected update never replaces newer data.
  const statements=[
   db.prepare('INSERT OR IGNORE INTO trial_snapshots(owner,revision,data,updated_at) SELECT owner,revision,data,updated_at FROM trial_shelf WHERE owner=? AND revision=?').bind(owner,revision),
   stmt,
   db.prepare('DELETE FROM trial_snapshots WHERE owner=? AND revision NOT IN (SELECT revision FROM trial_snapshots WHERE owner=? ORDER BY revision DESC LIMIT 20)').bind(owner,owner)
  ];
  result=(await db.batch(statements))[1].results[0];
 }
 return result?reply({revision:result.revision,at:now}):reply({error:'Version plus récente'},409);
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 const mediaRoot='/api/rc1/media/';
 // Account maintenance is independent of the public interface used to open
 // the private space. It never writes to the live collection or preferences.
 const principal=request.headers.get('oai-authenticated-user-id');
 if(principal&&env.DB&&request.headers.get('sec-fetch-site')!=='cross-site'&&
   (path==='/'||path==='/index.html'||path==='/mcp'||path==='/api/rc1/shelf'||path==='/api/rc1/versions')){
  try{await ensureReleaseCopy(env.DB,'rc1:'+principal)}
  catch{
   // A storage fault must not allow an unprotected first catalogue update.
   if(path==='/api/rc1/shelf'&&request.method==='PUT')return reply({error:'Sauvegarde temporairement indisponible'},503)
  }
 }
 if(path.startsWith(mediaRoot)){
  try{return await wallMedia(request,env,path.slice(mediaRoot.length))}catch{return reply({},503)}
 }
 if(path==='/mcp')return libraryMcp(request,env);
 if(path==='/api/import-rc1'){
  try{return await receiveRC(request,env)}catch{return reply({},503)}
 }
 if(['/api/rc1/shelf','/api/rc1/style','/api/rc1/versions'].includes(path)){
  try{return await shelf(request,env.DB,true,env.BUCKET)}catch{return reply({error:'Indisponible'},503)}
 }
 if(['/api/shelf','/api/style','/api/versions'].includes(path)){
  try{return await shelf(request,env.DB)}catch{return reply({error:'Indisponible'},503)}
 }
 const file=resources[path==='/'?'/index.html':path];
 if(!file||!Array.isArray(file))return new Response('Introuvable',{status:404});
 const [type,raw,b64]=file;
 const headers={...noStore,'Content-Type':type,'Permissions-Policy':'camera=(self), microphone=(), geolocation=()'};
 if(type.startsWith('text/html')) headers['Content-Security-Policy']="default-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://fr.wikipedia.org https://www.wikidata.org https://www.googleapis.com https://openlibrary.org; img-src 'self' https: blob: data:; font-src 'self' data:; media-src 'self' blob:; object-src 'none'; form-action 'self'";
 return new Response(request.method==='HEAD'?null:b64?Uint8Array.from(atob(raw),c=>c.charCodeAt(0)):raw,{headers});
}};
