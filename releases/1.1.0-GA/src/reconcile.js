// Merge whole records, including the reading log for that book. Never guess which
// copy of a contested title or which deletion the reader wanted to keep.
function combineShelves(base,here,other,resolveRow){
 const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
 const choose=(before,a,b)=>same(a,b)||same(before,b)?a:same(before,a)?b:null;
 const byId=list=>new Map(list.map(row=>[row.id,row]));
 const bookEntries=data=>{
  const rows=new Map(data.books.map(book=>[book.id,{book,events:[]}]));
  for(const item of data.log)rows.get(item.id).events.push(item);
  return rows
 };
 function combine(kind,old,a,b){
  const values=[];
  for(const id of new Set([...b.keys(),...a.keys(),...old.keys()])){
   // Removing a book or an audio entry is always an explicit decision.
   const removed=old.has(id)&&(!a.has(id)||!b.has(id));
   let value=removed?null:choose(old.get(id),a.get(id),b.get(id));
   if(!value){
    if(!resolveRow)return null;
    const side=resolveRow({kind,id,local:a.get(id),remote:b.get(id),original:old.get(id)});
    if(!['local','remote'].includes(side))return null;
    value=side==='local'?a.get(id):b.get(id);
    if(!value)continue
   }
   values.push(value)
  }
  return values
 }
 const rows=combine('book',...[base,here,other].map(bookEntries));
 const listens=combine('audio',...[base,here,other].map(data=>byId(data.listens)));
 const goal=choose(base.goal,here.goal,other.goal);
 const dismissedRC=choose(base.dismissedRC,here.dismissedRC,other.dismissedRC);
 if(!rows||!listens||!goal||!dismissedRC||rows.length>3000||listens.length>3000)return null;
 const known=byId(base.books),seen=new Set();
 // Do not collapse two independent additions of the same work or ISBN.
 for(const {book} of rows.filter(x=>known.has(x.book.id)).concat(rows.filter(x=>!known.has(x.book.id)))){
  const isbn=canonical(book.isbn),key=workKeyRC(book)+'|'+(book.volume||'');
  if(!known.has(book.id)&&(seen.has(key)||(isbn&&seen.has(isbn))))return null;
  seen.add(key);if(isbn)seen.add(isbn)
 }
 const events=rows.flatMap(row=>row.events).sort((a,b)=>a.date.localeCompare(b.date));
 if(events.length>30000)return null;
 const history=new Map([...other.changes,...here.changes].map(e=>[JSON.stringify(e),e]));
 const changes=[...history.values()].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,250);
 const books=rows.map(row=>row.book);
 if(joinCollections(books,events,changes))return null;
 return {format:'my-library-8',books:books.map(packBook),log:events,goal,listens,dismissedRC,changes}
}
function normalizeShelf(data){
 const clean=decode7(data);
 if(clean.skipped||clean.log.length!==data.log.length)throw Error('Copie incompatible');
 return {format:'my-library-8',listens:clean.listens,dismissedRC:clean.dismissedRC,changes:clean.changes,books:clean.books.map(packBook),log:clean.log,goal:clean.goal}
}
function fitsShelf(data,rev){
 return new TextEncoder().encode(JSON.stringify({revision:rev,data})).byteLength<=1750000
}
// A retained server revision is the common ancestor, including after offline
// restarts. If it has expired the two copies remain available for manual review.
async function reconcile7(remote){
 const base=revision,version=editNumber;
 const blocked=()=>ready7&&(hasDialog()||assistantBusy||importDraft);
 if(!dirty||blocked())return false;
 try{
  const head=remote||await request7();
  if(!head.data||head.revision<=base||version!==editNumber||blocked())return false;
  const local=normalizeShelf(snapshot()),other=normalizeShelf(head.data);
  if(JSON.stringify(local)===JSON.stringify(other)){
   // The server accepted a write whose acknowledgement the phone never saw.
   dirty=conflict=fullReplace=false;clearPending();
  }else{
   if(fullReplace||!base)return false;
   const origin=await request7('GET',null,base,'versions');
   if(origin.revision!==base||version!==editNumber||blocked())return false;
   const combined=combineShelves(normalizeShelf(origin.data),local,other);
   if(!combined||!fitsShelf(combined,head.revision))return false;
   loadShelf(combined);
   conflict=false
  }
  revision=head.revision;changedAt=head.at;waiting=null;
  if(ready7){
   if(dirty){snapshotPrev();rememberPending();render();notice('Modifications réunies · enregistrement en cours')}
   else mirror8(lastState)
  }
  return true
 }catch{return false}
}
