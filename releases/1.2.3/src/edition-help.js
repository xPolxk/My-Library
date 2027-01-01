// Bibliographic references are separate from personal records. Only a
// public cover URL is stored on the record. The app caches thumbnails once.
const mangaEditions=__MANGA_EDITION_DATA__;
const pastelIndex=__PASTEL_DATA__;
let pastelTiles=__PASTEL_TILES__;
const pastelArt=lazyCatalog(__PASTEL_URL__,tiles=>{
 if(!Array.isArray(tiles)||tiles.length!==pastelIndex.length+mangaEditions.reduce((total,row)=>total+row.volumes.length,0))throw Error();
 pastelTiles=tiles
});
const pastelLinks=new Map(pastelIndex.map((row,i)=>[row[4],i]));
for(const item of mangaEditions)for(const row of item.volumes)pastelLinks.set(row[3],row[4]-1);
function setJacketImage(img,url){
 const i=pastelLinks.get(url);
 if(i===undefined){img.src=url;return}
 // Do not contact a third party to load a built-in illustration.
 if(pastelTiles[i])img.src=pastelTiles[i];
 else pastelArt.read().then(ok=>{
  if(ok&&pastelTiles[i])img.src=pastelTiles[i];
  else img.remove()
 })
}
function pastelRecord(b){
 if(!isManga(b)||!Number.isInteger(b.volume)||!isPastel(b))return null;
 const row=pastelIndex[b.volume-1];if(!row)return null;
 const [part,isbn,published,pages,cover]=row;
 if(b.isbn&&canonical(b.isbn)!==isbn)return null;
 return {part,isbn,published,pages,cover,publisher:'Glénat',source:'Glénat · Pastel · BDbase'+(b.volume===9?' · Scrinis':b.volume>=30&&b.volume<=39?' · Manga Sanctuary':'')}
}
function mangaNotice(b){
 if(!isManga(b)||!Number.isInteger(b.volume))return null;
 const pastel=pastelRecord(b);if(pastel)return pastel;
 const item=mangaEditions.find(x=>mangaSeriesKey(x)===mangaSeriesKey(b));
 const row=item?.volumes[b.volume-1];if(!row)return null;
 const [isbn,published,pages,cover]=row;
 if(b.isbn&&canonical(b.isbn)!==isbn)return null;
 return {isbn,published,pages,cover,publisher:item.edition,source:item.edition+' · '+(cover.includes('scrin.is')?'Scrinis':'BDbase')}
}
function sameVolume(b,x){
 const title=norm(x.title),series=norm(b.series);
 if(!series||!b.volume||!title.startsWith(series+' ')||creditRC(b.author)!==creditRC(x.author))return false;
 const number=title.slice(series.length).trim().match(/^(?:(?:tome|volume|vol|t|n) ?)?0*(\d{1,4})(?: |$)/);
 return !!number&&+number[1]===b.volume
}
function matchMangaEdition(b,x){
 if(canonical(b.isbn))return canonical(x.isbn)===canonical(b.isbn);
 if(!canonical(x.isbn)||!norm(b.edition||b.publisher))return false;
 if(b.volume?!sameVolume(b,x):workKeyRC(b)!==workKeyRC(x))return false;
 const imprint=norm(b.edition||b.publisher);
 return !!norm(x.publisher)&&(imprint===norm(x.publisher)||imprint===norm(x.publisher+' '+(x.published||'').slice(0,4)))
}
async function resolveManga(b,online){
 const known=mangaNotice(b);
 if(known)return known;
 if(!online)return null;
 const code=canonical(b.isbn);
 if(code)return edition5(code);
 if(b.isbn||!norm(b.edition||b.publisher)||isPastel(b))return null;
 const q=(b.volume?b.series+' tome '+b.volume:b.title)+' '+b.author+' '+(b.edition||b.publisher);
 const found=(await provider(q,'google')).filter(x=>matchMangaEdition(b,x));
 const ids=new Set(found.map(r=>canonical(r.isbn)));
 return ids.size===1?found[0]:null
}
function missingMangaFields(b,x){
 const patch={};
 if(!x)return patch;
 for(const k of ['isbn','publisher','published','pages','summary','cover']){
  if(b[k]||!x[k])continue;
  if(k==='pages'&&(!Number.isInteger(x.pages)||x.pages<b.page||x.pages>99999))continue;
  if(k==='cover'&&!safeCover(x.cover))continue;
  if(k==='isbn'&&!canonical(x.isbn))continue;
  patch[k]=x[k]
 }
 if(Object.keys(patch).length&&x.source&&!b.source)patch.source=x.source;
 return patch
}
// Include locally documented alternatives when a work has multiple printings.
// The form never treats a work-level median as the user's actual edition.
const localPagination=[
 ['Syngué sabour','Atiq Rahimi','9782846822770','P.O.L',160],
 ['Syngué sabour','Atiq Rahimi','9782070416738','Folio',144]
];
function knownPages(b){
 const local=mangaNotice(b);if(local)return [local];
 const code=canonical(b.isbn);
 return localPagination.filter(([t,a,isbn])=>code?code===isbn:
  (creditRC(a)===creditRC(b.author)&&titleKeyRC(b.title).startsWith(titleKeyRC(t))))
  .map(([title,author,isbn,publisher,pages])=>({title,author,isbn,publisher,pages,source:publisher}))
}
function pageCandidates(b,results){
 const code=canonical(b.isbn),seen=new Set(),rows=[];
 for(const x of results){
  if(!x||!Number.isInteger(x.pages)||x.pages<1||x.pages>99999)continue;
  if(code&&canonical(x.isbn)!==code)continue;
  if(!code){
   const sameTitle=titleKeyRC(b.title)===titleKeyRC(x.title);
   const more=norm(b.title).length>=6&&norm(x.title).startsWith(norm(b.title)+' ');
   if((!sameTitle&&!more||creditRC(x.author)!==creditRC(b.author))&&!sameVolume(b,x))continue;
   if(isManga(b)&&b.volume&&!sameVolume(b,x))continue
  }
  const key=(canonical(x.isbn)||norm(x.publisher))+'|'+x.pages;
  if(!seen.has(key)){seen.add(key);rows.push(x)}
 }
 return rows.slice(0,8)
}
async function pageResults(b){
 const known=knownPages(b);
 if(known.length)return known;
 const code=canonical(b.isbn);
 if(code)return pageCandidates(b,[await edition5(code)]);
 const q=b.title+' '+b.author;
 const responses=await Promise.allSettled(['google','ol'].map(kind=>provider(q,kind)));
 if(responses.every(r=>r.status==='rejected'))throw Error('catalogues');
 return pageCandidates(b,responses.flatMap(r=>r.value||[]))
}
function attachPageLookup(b,field,max){
 const box=$('pageLookup'),button=$('fillPages'),outputs=$('pageOptions'),dialog=$('pageDialog');
 box.hidden=!!b.pages;outputs.replaceChildren();
 button.disabled=false;button.textContent='Compléter en ligne';
 const label=x=>[x.publisher||x.source,x.published?.slice(0,4),x.isbn&&'ISBN '+x.isbn].filter(Boolean).join(' · ');
 const apply=x=>{
  max.value=x.pages;max.oninput();
  outputs.textContent=label(x)+(x.source==='Open Library'&&!x.isbn?' · Estimation à vérifier':' · Vérifie ton exemplaire.');
  if(+field.value>x.pages)outputs.textContent+=' Le total est inférieur à ta page lue.'
 };
 const run=async()=>{
  const typed=max.value;
  button.disabled=true;button.textContent='Recherche…';outputs.replaceChildren();
  const active=()=>dialog.open&&button.onclick===run&&books.includes(b);
  try{
   const rows=await pageResults(b);
   if(!active()||typed!==max.value)return;
   if(!rows.length){outputs.textContent='Aucun total trouvé pour cette édition. Tu peux le saisir ici.';return}
   if(rows.length===1&&!max.value&&rows[0].pages>=+field.value){apply(rows[0]);return}
   outputs.append(make('span','','Choisis le total de ton édition.'));
   for(const row of rows)outputs.append(action(row.pages+' pages · '+label(row),()=>apply(row)))
  }catch{if(active())outputs.textContent='Recherche indisponible. Réessaie ou saisis le total.'}
  finally{if(active()){button.disabled=false;button.textContent='Compléter en ligne'}}
 };
 button.onclick=run
}
