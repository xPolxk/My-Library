import {Pool} from 'pg';
import {createHash,timingSafeEqual} from 'node:crypto';
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:10000});
pool.on('error',()=>{});
const origin='https://xpolxk.github.io';
const hash=s=>createHash('sha256').update(s).digest();
export default {async fetch(req){
 const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,PUT,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type','Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'};
 const reply=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:cors});
 if(req.headers.get('origin') && req.headers.get('origin')!==origin)return reply({error:'Origin rejected'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 const key=process.env.ACCESS_KEY_HASH;
 const supplied=req.headers.get('authorization')||'';
 if(!key||!timingSafeEqual(hash(supplied),Buffer.from(key,'hex')))return reply({error:'Unauthorized'},401);
 try{
  if(req.method==='GET'){const {rows}=await pool.query('SELECT revision, books FROM library_state WHERE id=1');return reply(rows[0]);}
  if(req.method!=='PUT')return reply({error:'Method not allowed'},405);
  const bytes=await req.arrayBuffer();if(bytes.byteLength>1500000)return reply({error:'Too large'},413);
  const {revision,books}=JSON.parse(new TextDecoder().decode(bytes));
  if(!Number.isInteger(revision)||!Array.isArray(books)||books.length>3000||books.some(b=>!b||typeof b.id!=='string'||typeof b.title!=='string'||!b.title.trim()||typeof b.author!=='string'||!['owned','wish','suggestion'].includes(b.collection))||new Set(books.map(b=>b.id)).size!==books.length)return reply({error:'Invalid catalogue'},400);
  const {rows}=await pool.query('UPDATE library_state SET books=$1::jsonb,revision=revision+1 WHERE id=1 AND revision=$2 RETURNING revision',[JSON.stringify(books),revision]);
  return rows.length?reply(rows[0]):reply({error:'Conflict'},409);
 }catch(e){return reply({error:'Service temporairement indisponible'},503);}
}};