// Distinct works sharing a title must not be collapsed. Prefer an owned
// record without losing annotations or sessions from a secondary list.
let dismissedRC=[],feedCache=null;
function joinCollections(rows,events,history,legacy=false){
 const priority={owned:0,wish:1,suggestion:2};
 const byISBN=new Map(),byWork=new Map(),removed=new Map();
 for(const entry of [...rows].sort((a,b)=>priority[a.collection]-priority[b.collection])){
  const identity=workKeyRC(entry)+(entry.volume?"|"+entry.volume:""),code=canonical(entry.isbn);
  const preferred=(code&&byISBN.get(code))||byWork.get(identity);
  if(!preferred||(!legacy&&entry.collection===preferred.collection)){
   byWork.set(identity,entry);if(code)byISBN.set(code,entry);continue
  }
  removed.set(entry.id,preferred.id);
  if(code)byISBN.set(code,preferred);byWork.set(identity,preferred);
  preferred.favorite=preferred.favorite||entry.favorite;
  for(const key of ['summary','cover','genre','rating','location','publisher','edition','year','source','isbn','published']){
   if(!preferred[key]&&entry[key]&&(!code||!canonical(preferred.isbn)||code===canonical(preferred.isbn)))preferred[key]=entry[key]
  }
  if(!preferred.pages)preferred.pages=entry.pages;
  if(!preferred.page&&entry.page&&entry.page<=(preferred.pages||99999)){
   preferred.page=entry.page;preferred.status=entry.status
  }
  if(entry.notes&&entry.notes!==preferred.notes)preferred.notes=[preferred.notes,entry.notes].filter(Boolean).join('\n\n');
  for(const k of ['quotes','loans'])for(const x of entry[k]){
   if(!preferred[k].some(y=>JSON.stringify(y)===JSON.stringify(x)))preferred[k].push(x)
  }
 }
 if(!removed.size)return 0;
 const eventKey=(ev,id)=>JSON.stringify([id,ev.date,ev.pages,ev.finished]);
 const already=new Set(events.filter(ev=>!removed.has(ev.id)).map(ev=>eventKey(ev,ev.id)));
 const unique=events.filter(ev=>{
  if(!removed.has(ev.id))return true;
  const key=eventKey(ev,removed.get(ev.id));
  if(already.has(key))return false;
  already.add(key);
  return true
 });
 events.splice(0,events.length,...unique);
 for(const ev of [...events,...history])if(removed.has(ev.id))ev.id=removed.get(ev.id);
 const keep=rows.filter(b=>!removed.has(b.id));rows.splice(0,rows.length,...keep);
 return removed.size
}
