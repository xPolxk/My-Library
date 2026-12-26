'use strict';
const API="https://br-muddy-dream-bg56wi1x-library.compute.c-9.eu-central-1.aws.neon.tech/";
const $=id=>document.getElementById(id);
const S={unknown:'Non renseigné',unread:'À lire',reading:'En cours',read:'Terminé',abandoned:'Abandonné'};
let key='',books=[],revision=0,tab='owned',editing=null,busy=false,view='grid';
try{const saved=localStorage.getItem('my-library-view');if(['grid','list','compact'].includes(saved))view=saved}catch{}
$('view').value=view;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const msg=t=>{$('message').textContent=t;clearTimeout(msg.timer);msg.timer=setTimeout(()=>$('message').textContent='',6000)};
async function request(method='GET',body){const r=await fetch(API,{method,headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(25000)});if(!r.ok){const e=new Error(r.status===401?'Clé incorrecte':r.status===409?'Modification depuis un autre appareil. Synchronisez puis réessayez.':'Serveur indisponible ('+r.status+')');e.code=r.status;throw e}return r.json()}
async function login(){key=$('key').value.trim();$('loginError').textContent='Connexion…';try{const d=await request();books=d.books;revision=d.revision;$('login').hidden=true;$('app').hidden=false;$('key').value='';$('sync').textContent='● Synchronisé';render()}catch(e){key='';$('loginError').textContent=e.message}}
$('loginForm').onsubmit=e=>{e.preventDefault();login()};
function logout(){key='';books=[];revision=0;$('grid').replaceChildren();$('statistics').replaceChildren();$('loginError').textContent='';$('app').hidden=true;$('login').hidden=false;if($('editor').open)$('editor').close()}
$('logout').onclick=logout;
async function refresh(silent=false){if(!key||busy||$('editor').open)return;busy=true;$('sync').textContent='◌ Synchronisation…';try{const d=await request();if(!key||$('editor').open){$('sync').textContent='Synchronisation différée';return}if(d.revision!==revision){books=d.books;revision=d.revision;cache.clear();sessionArt.clear();render()}$('sync').textContent='● Synchronisé';if(!silent)msg('Bibliothèque synchronisée')}catch(e){$('sync').textContent='○ Hors connexion';if(!silent)msg(e.message)}finally{busy=false}}
$('refresh').onclick=()=>refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)});setInterval(()=>{if(!document.hidden)refresh(true)},45000);
async function save(next){if(busy){$('warning').textContent='Synchronisation en cours, réessaie dans un instant.';return false};busy=true;$('sync').textContent='◌ Enregistrement…';try{const d=await request('PUT',{books:next,revision});books=next;revision=d.revision;render();$('sync').textContent='● Synchronisé';msg('Modification enregistrée');return true}catch(e){$('sync').textContent='○ Non enregistré';$('warning').textContent=e.message;msg(e.message);return false}finally{busy=false}}
const metric=(label,num)=>{const d=el('div','metric');d.append(el('small','',label),el('strong','',num));return d};
function render(){const owned=books.filter(b=>b.collection==='owned');$('navOwned').textContent=owned.length;const wish=books.filter(b=>b.collection==='wish'),suggestions=books.filter(b=>b.collection==='suggestion');$('navWish').textContent=wish.length;$('navSuggestion').textContent=suggestions.length;$('summary').replaceChildren(metric('Livres possédés',owned.length),metric('À acquérir',wish.length),metric('Terminés',owned.filter(b=>b.status==='read').length),metric('Favoris',books.filter(b=>b.favorite).length));const genres=[...new Set(books.map(b=>b.genre).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));const prev=$('genre').value;$('genre').replaceChildren(new Option('Tous les genres',''),...genres.map(g=>new Option(g,g)));$('genre').value=genres.includes(prev)?prev:'';draw()}
function grouped(items,container,append){
 const seen=new Set();let total=0
 for(const [id,title] of Object.entries(names)){
 const subset=items.filter(b=>b.collection===id&&!seen.has(clean(b.title)+'|'+clean(b.author)))
 for(const b of subset)seen.add(clean(b.title)+'|'+clean(b.author))
 const heading=el('h2','resultGroup',title+' · '+subset.length)
 container.append(heading)
 total+=subset.length;subset.forEach(append)
 }
 return total
}
function draw(){const stats=tab==='stats';$('catalog').hidden=stats;$('statistics').hidden=!stats;$('heading').textContent={owned:'Ma bibliothèque',wish:'Ma wishlist',suggestion:'Suggestions de lecture',favorite:'Mes favoris',stats:'Mes statistiques'}[tab];$('subheading').textContent={owned:'Tous vos livres, au même endroit.',wish:'Vos prochaines lectures.',suggestion:'Des livres sélectionnés pour compléter votre collection. Ajoutez vos préférés à la wishlist.',favorite:'Les livres qui comptent.',stats:'Un aperçu de votre collection.'}[tab];document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(stats){watch.disconnect();pending.clear();drawStats();return}const q=clean($('search').value);if(q){$('heading').textContent='Recherche';$('subheading').textContent='Toutes les collections'};let items=books.filter(b=>(q||tab==='favorite'&&b.favorite||tab!=='favorite'&&b.collection===tab)&&(!q||clean([b.title,b.author,b.genre,b.edition,b.location,b.isbn].join(' ')).includes(q))&&(!$('genre').value||b.genre===$('genre').value)&&(!$('status').value||b.status===$('status').value));const sort=$('sort').value;$('sort').options[0].textContent=tab==='suggestion'?'Sélection personnelle':'Emplacement';if(sort==='title'||sort==='author')items.sort((a,b)=>a[sort].localeCompare(b[sort],'fr'));if(sort==='rating')items.sort((a,b)=>b.rating-a.rating);$('results').textContent=items.length+' livre'+(items.length!==1?'s':'');$('grid').classList.toggle('list',view==='list');$('grid').classList.toggle('compact',view==='compact');if(tab==='suggestion'&&sort==='shelf'){
const fav=books.filter(b=>b.favorite||b.rating>=4||b.status==='read'||b.collection==='wish')
const score=b=>fav.reduce((n,x)=>n+(x.author===b.author?5:0)+(x.genre&&x.genre===b.genre?1:0),0)
const scores=new Map(items.map(b=>[b,score(b)]));items.sort((a,b)=>scores.get(b)-scores.get(a))}
watch.disconnect();pending.clear();const grid=$('grid');grid.replaceChildren()
if(q){
 const count=grouped(items,grid,b=>grid.append(card(b)))
 $('results').textContent=count+' résultat'+(count===1?'':'s')
}else grid.append(...items.map(card))
if(!items.length&&!q)$('grid').append(el('p','',q?'Aucun résultat.':'Aucun livre ici pour le moment.'))}
function coverURL(v){try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}}
function card(b){const d=el('article','book');d.tabIndex=0;d.setAttribute('role','button');d.setAttribute('aria-label','Modifier '+b.title);d.onclick=()=>editor(b);d.onkeydown=e=>{if(e.target===d&&['Enter',' '].includes(e.key)){e.preventDefault();editor(b)}};const c=el('div','cover');if(view!=='compact'){c.style.setProperty('--h',String([...b.author].reduce((a,v)=>a+v.charCodeAt(0),0)%360));c.append(el('span','',b.title));if(coverURL(b.cover)){const img=el('img');img.src=coverURL(b.cover);img.alt='Couverture de '+b.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();c.append(img)}}const fav=el('button','fav',b.favorite?'★':'☆');fav.title=b.favorite?'Retirer des favoris':'Ajouter aux favoris';fav.setAttribute('aria-label',fav.title);fav.onclick=e=>{e.stopPropagation();save(books.map(x=>x.id===b.id?{...x,favorite:!x.favorite}:x))};if(!coverURL(b.cover)&&view!=='compact'&&$('auto').checked){c.record=b;const url=remembered(b);if(url)paint(c,url);else watch.observe(c)}const state=el('div','state');state.append(el('span','',$('search').value?names[b.collection]:b.status==='reading'&&b.page?'p. '+b.page+' / '+(b.pages||'?'):S[b.status]||'Non renseigné'),el('span','',b.uncertain?'⚠':b.rating?'★ '+b.rating:''));if(view!=='compact')d.append(c);const action=b.collection==='suggestion'&&tab==='suggestion'?el('button','fav suggest-add','+'):fav;if(action!==fav){action.title='Ajouter à la wishlist';action.setAttribute('aria-label','Ajouter '+b.title+' à la wishlist');action.onclick=e=>{e.stopPropagation();if(busy)return;save(books.map(x=>x.id===b.id?{...x,collection:'wish',status:'unread'}:x))}}d.append(el('strong','',b.title),el('small','',b.author),state,action);return d}
function drawStats(){const owned=books.filter(b=>b.collection==='owned');const block=(title,vals)=>{const d=el('div','statbox');d.append(el('h2','',title));const max=Math.max(1,...vals.map(v=>v[1]));for(const [name,n] of vals){const row=el('div','bar');const track=el('div','track');const line=el('i');line.style.width=(100*n/max)+'%';track.append(line);row.append(el('span','',name),track,el('b','',n));d.append(row)}return d};const group=k=>Object.entries(owned.reduce((a,b)=>{const v=b[k]||'Non renseigné';a[v]=(a[v]||0)+1;return a},Object.create(null))).sort((a,b)=>b[1]-a[1]);const list=el('div','statsgrid');list.append(block('Genres',group('genre')),block('Auteurs les plus représentés',group('author').slice(0,12)),block('Statuts',Object.entries(S).map(([v,n])=>[n,owned.filter(b=>b.status===v).length])),block('Emplacements',group('location')));annual(list,block);$('statistics').replaceChildren(list)}
for(const id of ['search','genre','status','sort'])$(id).oninput=draw;$('view').onchange=()=>{view=$('view').value;try{localStorage.setItem('my-library-view',view)}catch{}draw()};
const form=$('bookForm');function editor(b){editing=b?.id||null;form.reset();$('editorTitle').textContent=b?'Modifier le livre':'Ajouter un livre';$('remove').hidden=!b;$('coverResult').textContent='';const defaults={collection:['wish','suggestion'].includes(tab)?tab:'owned',status:'unknown',rating:0,...b};for(const input of form.elements){if(!input.name)continue;if(input.type==='checkbox')input.checked=!!defaults[input.name];else input.value=defaults[input.name]??''}ticket++;$('warning').textContent='';$('matches').replaceChildren();$('detail').replaceChildren();$('lookup').placeholder=b?'Changer d’édition…':'Titre, auteur ou ISBN…';if(!$('editor').open)$('editor').showModal();$('editor').scrollTop=0;if(b){showInfo();if($('auto').checked&&(!b.description||!b.cover))fill(b)}else $('lookup').focus()}
$('add').onclick=()=>editor();$('close').onclick=()=>$('editor').close();form.onsubmit=async e=>{e.preventDefault();const old=books.find(b=>b.id===editing)||{},obj={...old,...Object.fromEntries(new FormData(form))};obj.title=obj.title.trim();obj.author=obj.author.trim();if(!obj.title||!obj.author)return;obj.favorite=form.elements.favorite.checked;obj.rating=Number(obj.rating);obj.cover=coverURL(obj.cover);obj.id=editing||crypto.randomUUID();const dup=books.find(b=>b.id!==obj.id&&same(obj,b));if(dup){$('warning').textContent='Déjà dans '+names[dup.collection]+' — déplace ce livre depuis sa fiche.';return}
try{record(old,obj,today())}catch(err){$('warning').textContent=err.message;return}
const next=editing?books.map(b=>b.id===editing?obj:b):[...books,obj];if(await save(next)){cache.delete(obj.id);forget(obj);$('editor').close();go(obj.collection)}};
$('remove').onclick=async()=>{if(editing&&confirm('Supprimer ce livre de votre bibliothèque ?')){if(await save(books.filter(b=>b.id!==editing)))$('editor').close()}};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify(books,null,2)],{type:'application/json'});const a=el('a');a.href=URL.createObjectURL(blob);a.download='my-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

const names={owned:'Bibliothèque',wish:'Wishlist',suggestion:'Suggestions'}
const paths=['M3 4v16M7 4v16M11 4v16M15 5l5 14','M12 21L3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z','M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2v6m-3-3h6','M4 20V10m8 10V4m8 16v-7']
document.querySelectorAll('nav i').forEach((i,j)=>i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="'+paths[j]+'"/></svg>')
const root=document.documentElement
const tones=['#a7472e','#5c6940','#853348','#326577','#716095','#28594e','#414862','#79434e','#505257']
function prefs(){
root.classList.toggle('still',$('motion').checked)
root.style.setProperty('--blur',$('blur').value+'px')
const i=$('palette').selectedIndex
const color=tones[i]||$('custom').value
root.style.setProperty('--accent',color)
root.style.setProperty('--ink',root.classList.contains('dark')?'#f7f6f4':'color-mix(in srgb,var(--accent) 32%,#19191a)')
root.style.setProperty('--paper','color-mix(in srgb,var(--accent) '+(root.classList.contains('dark')?'14%,#161618':'6%,white')+')')
const [r,g,b]=color.match(/../g)?.length?color.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04?x/12.92:((x+.055)/1.055)**2.4):[0,0,0]
root.style.setProperty('--on',r*.2126+g*.7152+b*.0722>.18?'#131313':'white')
document.querySelector('meta[name=theme-color]').content=color
$('colors').title='Couleur · '+$('palette').value

$('night').setAttribute('aria-pressed',root.classList.contains('dark'))
}
for(const id of ['night','palette','custom','motion','blur','goal','auto']){
const t=$(id),prop=t.type==='checkbox'?'checked':'value'
try{const v=JSON.parse(localStorage.getItem('glass-'+id));if(v!=null){if(id==='night')root.classList.toggle('dark',v);else t[prop]=v}}catch{}
t[id==='night'?'onclick':'oninput']=()=>{const v=id==='night'?root.classList.toggle('dark'):t[prop];try{localStorage.setItem('glass-'+id,JSON.stringify(v))}catch{}if(id==='custom'){$('palette').value='Personnalisée';try{localStorage.setItem('glass-palette',JSON.stringify('Personnalisée'))}catch{}}prefs();if(id==='auto')draw();if(id==='goal'&&tab==='stats')drawStats()}
}
prefs()
$('colors').onclick=()=>{$('prefs').showModal();$('palette').focus()};$('options').onclick=()=>$('prefs').showModal()
$('logout').onclick=()=>{if(!busy){$('prefs').close();watch.disconnect();pending.clear();sessionArt.clear();logout();cache.clear();form.reset();$('matches').replaceChildren();$('detail').replaceChildren()}}
function go(v){const changed=tab!==v;tab=v;for(const id of ['search','genre','status'])$(id).value='';render();scrollTo(0,0);if(changed&&!$('motion').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$(tab==='stats'?'statistics':'catalog').animate([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:215,easing:'cubic-bezier(.2,.8,.2,1)'})}
$('stars').onclick=()=>go(tab==='favorite'?'owned':'favorite')
document.querySelectorAll('[data-tab]').forEach(t=>t.onclick=()=>go(t.dataset.tab))
const clean=s=>norm(s).replace(/[^a-z0-9]+/g,' ').trim()
const same=(a,b)=>!!(a.isbn&&b.isbn&&a.isbn===b.isbn)||clean(a.title)===clean(b.title)&&clean(a.author)===clean(b.author)
const cache=new Map()
function art(url){const img=el('img');img.alt='Couverture';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();img.src=coverURL(url);return img}
async function json(url,timeout=8500){const r=await fetch(url,{signal:AbortSignal.timeout(timeout),referrerPolicy:'no-referrer'});if(!r.ok)throw Object.assign(Error(),{status:r.status});return r.json()}
async function lookup(q,provider,timeout){
const code=encodeURIComponent(q)
if(provider==='apple'){
const r=await json('https://itunes.apple.com/search?country=fr&media=ebook&entity=ebook&limit=6&term='+code,timeout)
return r.results.map(x=>{const box=el('textarea');box.innerHTML=(x.description||'').replace(/<[^>]*>/g,' ');return {title:x.trackName,author:x.artistName,description:box.value.slice(0,4500),year:x.releaseDate?.slice(0,4),genre:x.genres?.[0],cover:x.artworkUrl100?.replace('100x100bb','400x400bb')}})
}
if(provider==='ol'){
const r=await json('https://openlibrary.org/search.json?limit=8&lang=fr&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i&q='+code,timeout)
return (r.docs||[]).map(x=>({title:x.title,author:x.author_name?.join(', ')||'',year:x.first_publish_year,pages:x.number_of_pages_median,work:x.key,cover:x.cover_i?'https://covers.openlibrary.org/b/id/'+x.cover_i+'-M.jpg':''}))
}
const r=await json('https://www.googleapis.com/books/v1/volumes?maxResults=8&langRestrict=fr&q='+code,timeout)
return (r.items||[]).map(({volumeInfo:x})=>({title:x.title,author:x.authors?.join(', ')||'',edition:x.publisher,year:x.publishedDate,genre:x.categories?.[0],pages:x.pageCount,isbn:x.industryIdentifiers?.[0]?.identifier,description:x.description?.slice(0,4500),cover:x.imageLinks?.thumbnail?.replace(/^http:/,'https:')}))
}
const pending=new Map(),sessionArt=new Map(),cooldown={}
const thumbKey=b=>'ml-art-2-'+b.id
function remembered(b){
 if(!$('auto').checked)return ''
 if(sessionArt.has(b.id))return sessionArt.get(b.id)
 try{
 const [expiry,url]=JSON.parse(localStorage.getItem(thumbKey(b))||'[]')
 if(expiry>Date.now()&&coverURL(url)){sessionArt.set(b.id,url);return url}
 }catch{}
 return ''
}
function saveArt(b,url){
 sessionArt.set(b.id,url)
 try{localStorage.setItem(thumbKey(b),JSON.stringify([Date.now()+2592000000,url]))}catch{}
}
function forget(b){
 sessionArt.delete(b.id)
 try{localStorage.removeItem(thumbKey(b));localStorage.removeItem(summaryKey(b))}catch{}
}
async function matchBook(b,p,timeout=3800){
 if(cooldown[p]>Date.now())return
 const author=clean(b.author.split(/ et |,/)[0]).split(' ').pop()
 try{
 const results=await lookup(b.isbn||b.title+' '+author,p,timeout)
 return results.find(x=>same(x,b)||clean(x.title)===clean(b.title)&&clean(x.author).split(' ').includes(author))
 }catch(e){if(e.status===429)cooldown[p]=Date.now()+60000}
}
async function enrich(b,requestTicket){
 if(b.description&&b.cover)return {}
 if(!cache.has(b.id))cache.set(b.id,(async()=>{
 const data={},url=remembered(b)
 if(readSummary(b)&&!b.description)data.description=readSummary(b)
 if(url&&!b.cover)data.cover=url
 const results=await Promise.all(['google','apple','ol'].map(async p=>{const a=await matchBook(b,p,8500);if(a?.description&&key){keepSummary(b,a.description);if(ticket===requestTicket&&editing===b.id&&$('editor').open&&!F('description').value&&!$('lookup').value){F('description').value=a.description;showInfo()}}return a}))
 for(const a of results)if(a)for(const k of ['cover','description','work','pages','isbn','year','edition'])if(a[k]&&!b[k]&&!data[k])data[k]=a[k]
 return data
 })())
 return cache.get(b.id)
}
let active=0,frame=0
function schedule(){if(!frame)frame=requestAnimationFrame(pump)}
function pump(){
 frame=0
 if(!key||!$('auto').checked||document.hidden||tab==='stats')return
 const slots=[...pending.keys()].filter(t=>t.isConnected).map(t=>[t,t.getBoundingClientRect()]).sort((a,b)=>Math.max(0,-a[1].bottom,a[1].top-innerHeight)-Math.max(0,-b[1].bottom,b[1].top-innerHeight))
 for(const [t] of slots){
 if(active>=5)break
 pending.delete(t);watch.unobserve(t);active++
 resolveArt(t).finally(()=>{active--;schedule()})
 }
}
const watch=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting)pending.set(e.target,true);else pending.delete(e.target)
 schedule()
},{rootMargin:'380px 0px'})
document.addEventListener('visibilitychange',schedule)
function paint(t,url){
 const img=art(url);img.decoding='async'
 img.onerror=()=>{img.remove();forget(t.record)}
 t.append(img)
}
const inFlight=new Map()
async function resolveArt(t){
 const b=t.record
 let url=remembered(b)
 if(!url){
 if(!inFlight.has(b.id))inFlight.set(b.id,(async()=>{
 const find=async p=>{const a=await matchBook(b,p);keepSummary(b,a?.description);if(!coverURL(a?.cover))throw Error();return a.cover}
 try{return await Promise.any([find('google'),find('apple')])}catch{
 if(key&&$('auto').checked)return (await matchBook(b,'ol'))?.cover
 }
 })().finally(()=>inFlight.delete(b.id)))
 url=await inFlight.get(b.id)
 }
 if(key&&$('auto').checked&&coverURL(url)){
 saveArt(b,url)
 if(t.isConnected)paint(t,url)
 }
}
const F=k=>form.elements.namedItem(k)
function summaryKey(b){return 'ml-summary-1-'+b.id}
function readSummary(b){
 try{const [until,text]=JSON.parse(localStorage.getItem(summaryKey(b))||'[]')
 if(until>Date.now()&&typeof text==='string')return text}catch{}
 return ''
}
function keepSummary(b,text){
 if(!key||!b.id||!text?.trim()||b.description)return
 try{localStorage.setItem(summaryKey(b),JSON.stringify([Date.now()+2592000000,text.slice(0,4500)]))}catch{}
}
let ticket=0,timer
F('description').oninput=()=>showInfo()
function showInfo(loading=false){
const d=$('detail');d.replaceChildren()
if(coverURL(F('cover').value))d.append(art(F('cover').value))
d.append(el('h2','',F('title').value),el('small','',[F('author').value,F('edition').value,F('year').value,F('pages').value&&F('pages').value+' pages'].filter(Boolean).join(' · ')),el('h3','summaryTitle','Résumé'),el('p','',F('description').value||(loading?'Recherche du résumé…':'Résumé indisponible pour cette édition.')))
}
async function fill(b,manual=false){
const n=++ticket
if(!manual){
 if(!F('description').value)F('description').value=readSummary(b)
 if(!F('cover').value)F('cover').value=remembered(b)
}
showInfo(true)
$('coverResult').textContent='Recherche de la notice…'
let data=manual?{...b}:await enrich(b,n)
if(!manual&&!data.description)cache.delete(b.id)
if(n!==ticket)return
if(!data.description&&!F('description').value&&/^\/works\/OL\d+W$/.test(data.work||b.work)){
try{const x=await json('https://openlibrary.org'+(data.work||b.work)+'.json');data.description=(x.description?.value||x.description||'').slice(0,4500)}catch{}
}
if(n!==ticket)return
if(!manual)keepSummary(b,data.description)
for(const [k,v] of Object.entries(data))if(F(k)&&v&&(manual||!F(k).value))F(k).value=v
$('coverResult').textContent='Vérifie l’édition et la pagination avant d’enregistrer. Open Library peut fournir une pagination médiane.'
showInfo()
}
function searchNow(){
clearTimeout(timer);const n=++ticket,q=$('lookup').value.trim(),d=$('matches');d.replaceChildren()
if(q.length<2)return
function result(b,found){
const btn=el('button','',(found?names[found.collection]+' · ':'')+b.title+' — '+b.author+' '+(b.year||''));btn.type='button'
if(coverURL(b.cover))btn.prepend(art(b.cover))
btn.onclick=()=>{d.replaceChildren();if(found&&found.id!==editing){editor(found);return}
if(editing){const {title,author,...info}=b;fill(info,true)}
else{form.reset();F('collection').value=tab==='wish'?'wish':'owned';F('status').value='unread';fill(b,true)}
$('lookup').value='';$('editor').scrollTop=0}
d.append(btn)
}
const local=books.filter(x=>clean([x.title,x.author,x.isbn].join(' ')).includes(clean(q)))
grouped(local,d,b=>result(b,b))
d.append(el('h2','resultGroup','Éditions en ligne'))
const label=el('small','','Recherche en ligne…');d.append(label)
timer=setTimeout(async()=>{
let ok=false,count=0
await Promise.all(['google','ol','apple'].map(async p=>{try{const a=await lookup(q,p);if(ticket!==n)return;ok=true;for(const b of a.slice(0,5)){const found=books.find(x=>same(x,b));if(!editing&&found&&local.includes(found))continue;result(b,found);count++}}catch{}}))
if(ticket===n)label.textContent=count?'Sélectionne une édition':ok?'Aucun résultat en ligne. Saisie manuelle disponible.':'Catalogues indisponibles. Saisie manuelle disponible.'
},400)
}
$('lookup').oninput=searchNow
$('lookup').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();searchNow()}}
$('findCover').onclick=()=>{$('lookup').value=F('title').value+' '+F('author').value;searchNow();$('lookup').focus();$('editor').scrollTop=0}
$('editor').onclose=()=>{ticket++;clearTimeout(timer)}
function today(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function record(old,obj,date){
const pages=+obj.pages,page=+obj.page
if(pages&&page>pages)throw Error('La page lue dépasse le nombre de pages.')
obj.pages=pages||'';obj.page=page
if(page!==+old.page&&page>0&&obj.status===old.status&&old.status!=='read')obj.status=page===pages?'read':'reading'
if(obj.status==='read'&&pages)obj.page=pages
obj.history=[...(old.history||[])]
const delta=obj.page-(+old.page||0),done=obj.status==='read'&&old.status!=='read'
if(delta<0){let remove=-delta;obj.history=obj.history.slice().reverse().map(e=>{const n=Math.min(remove,e.pages);remove-=n;return {...e,pages:e.pages-n}}).reverse()}
if(delta>0||done)obj.history.push({date,pages:Math.max(0,delta),done})
if(old.status==='read'&&obj.status!=='read'){const last=obj.history.findLastIndex(e=>e.done);if(last>=0)obj.history[last]={...obj.history[last],done:false}}
return obj
}
function annual(list,block){
const year=today().slice(0,4),events=books.flatMap(b=>b.history||[]).filter(e=>e.date.startsWith(year)),total=events.reduce((a,e)=>a+e.pages,0),done=events.filter(e=>e.done).length
const days=Math.floor((Date.parse(today())-Date.parse(year+'-01-01'))/86400000)+1
$('summary').replaceChildren(metric('Livres terminés · '+year,done),metric('Pages lues',total),metric('Pages par jour',+(total/days).toFixed(1)),metric('En cours',books.filter(b=>b.status==='reading').length))
const goal=Math.max(1,+$('goal').value||30),panel=el('section','statbox'),bar=el('progress');bar.max=goal;bar.value=done;bar.style.width='100%';bar.style.accentColor='var(--accent)'
panel.append(el('h2','','Objectif '+year+' · '+done+' / '+goal),bar,el('p','','Les totaux annuels utilisent les progressions datées.'))
for(const b of books.filter(b=>b.status==='reading')){const t=el('button','',b.title+' · '+(b.page||0)+' / '+(b.pages||'?'));t.onclick=()=>editor(b);panel.append(t)}
list.prepend(panel,block('Pages par mois · '+year,Array.from({length:12},(_,i)=>[new Date(2020,i,1).toLocaleString('fr',{month:'short'}),events.filter(e=>+e.date.slice(5,7)===i+1).reduce((a,e)=>a+e.pages,0)])))
}
