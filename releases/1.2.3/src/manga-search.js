// The local index is built once. Only public bibliographic fields from
// previous acquisitions are used as suggestions, never their reading notes.
const mangaAliases={
 dragonball:'db doragon boru ドラゴンボール',
 dragonballsuper:'dbs ドラゴンボール超',
 onepiece:'ワンピース',naruto:'ナルト',lattaquedestitans:'shingeki no kyojin attack on titan snk 進撃の巨人',
 demonslayer:'kimetsu no yaiba 鬼滅の刃',jujutsukaisen:'jjk 呪術廻戦',myheroacademia:'boku no hero academia mha',
 frieren:'sousou no frieren 葬送のフリーレン',fullmetalalchemist:'fma',
 swordartonlineaincrad:'sao ソードアートオンライン',swordartonlineprogressive:'sao ソードアートオンライン'
};
const knownMangaSeries=[pastelSeries,...mangaEditions];
function volumeNotice(item,n){
 const {series,author,edition,seriesSize}=item;
 const volume={title:series+' · Tome '+n,series,author,genre:'Manga',volume:n,edition,seriesSize};
 return {...volume,...mangaNotice(volume)}
}
let libraryTitles=null;
function catalogueTitles(){
 if(!libraryTitles&&suggestionData.ready())libraryTitles=referencesRC.filter(([,a,g])=>a&&isManga({genre:g})).map(([series,author])=>({series,author}));
 return libraryTitles||[]
}
function typedVolume(value){
 const raw=norm(value);
 // A number inside a title (20th Century Boys, One-Punch Man) is not
 // enough. Accept an explicit volume or a number following a series.
 const m=raw.match(/^(.+?)\s+(?:(?:tome|vol|volume|t|n)\s*)?0*(\d{1,4})$/);
 return m&&+m[2]?{text:m[1],volume:+m[2]}:{text:raw,volume:0}
}
function nameScore(item,q){
 const title=norm(item.series||item.title),short=titleKeyRC(title),needle=titleKeyRC(q);
 const variants=norm([item.aliases,mangaAliases[short],item.author,item.edition,item.isbn,item.part].join(' '));
 if(!q||!title)return 0;
 if(short===needle)return 120;
 if(short.startsWith(needle))return 100;
 if(title.split(' ').some(word=>word.startsWith(q)))return 85;
 if(variants.split(' ').some(word=>word.startsWith(q)))return 80;
 if(needle.length>1&&short.includes(needle))return 70;
 const all=title+' '+variants;
 return q.split(' ').every(w=>all.includes(w))?55:0
}
function mangaMatchesForInput(raw,seriesOnly=false){
 const q=norm(raw);if(!q)return [];
 const isbn=canonical(raw),{text,volume}=typedVolume(raw);
 const found=[],seen=new Set(),titles=new Set(),preferred=[];
 for(const item of knownMangaSeries){
  const max=item.volumes?.length||item.seriesSize;
  let n=volume;
  if(isbn){
   n=(item.volumes||pastelIndex).findIndex(row=>row[item.volumes?0:1]===isbn)+1;
   if(!n)continue
  }
  if(n&&item.seriesSize&&n>item.seriesSize)continue;
  const score=isbn?150:nameScore(item,text);
  if(!score)continue;
  preferred.push({item,score,n,max})
 }
 function put(x,score){
  if(!score)return;
  const key=mangaSeriesKey(x)+'|'+(seriesOnly?0:x.volume||0);
  if(seen.has(key))return;
  seen.add(key);titles.add(titleKeyRC(x.series));
  found.push({x,score})
 }
 for(const {item,score,n,max} of preferred){
  const {series,author,edition,seriesSize}=item;
  const ref=volumeNotice(item,n||1);
  if(!seriesOnly&&n)put(ref,score+6);
  else{
   put({series,author,edition,seriesSize,volume:n,title:series,thumbnail:ref.cover,genre:'Manga',source:'Catalogue intégré'},score+3);
   if(!seriesOnly&&q.length>=3&&!n){
    for(let i=1;i<=Math.min(max,3);i++)put(volumeNotice(item,i),score-12-i)
   }
  }
 }
 if(!isbn){
  for(const b of books){
   if(!isManga(b)||!b.series)continue;
   const score=nameScore(b,text);
   if(!score||volume&&b.seriesSize&&volume>b.seriesSize)continue;
   const {series,author,edition,seriesSize}=b;
   put({series,author,edition,seriesSize,volume,title:volume?series+' · Tome '+volume:series,genre:'Manga',source:'Ma bibliothèque'},score+1)
  }
  for(const item of catalogueTitles()){
   if(titles.has(titleKeyRC(item.series)))continue;
   const direct=nameScore(item,q),base=volume?nameScore(item,text):0;
   const n=direct>=base?0:volume;
   if(direct||base)put({...item,genre:'Manga',title:item.series+(n?' · Tome '+n:''),volume:n,source:'Catalogue intégré'},Math.max(direct,base))
  }
 }
 return found.sort((a,b)=>b.score-a.score||a.x.title.localeCompare(b.x.title,'fr',{numeric:true})).slice(0,7).map(({x})=>x)
}
function onlineManga(x,seriesOnly){
 const match=x.title.match(/^(.+?)[\s:,.·–—-]+(?:(?:tome|vol(?:ume)?|t|n°)\.?\s*)?0*(\d{1,4})(?=$|\s+|[:·–—-])/i);
 const series=match?match[1].trim():x.title;
 return {...x,genre:'Manga',series:seriesOnly||match?series:'',volume:match?+match[2]:0,edition:x.publisher||''}
}
function mangaFinder(input,host,seriesOnly,choose,ignore=()=>false){
 let serial=0,timer,active=-1,current=[],buttons=[];
 input.autocomplete='off';
 const panel=make('div','mangaMatches'),status=make('p','muted');
 const options=make('div','mangaOptions');
 panel.hidden=true;panel.append(options,status);host.append(panel);
 const source='Titres suggérés sur cet appareil, puis par Google Books et Open Library.';
 status.setAttribute('role','status');input.setAttribute('aria-description',source);
 function clear(){
  ++serial;clearTimeout(timer);active=-1;buttons=[];current=[];
  options.replaceChildren();panel.hidden=true;
 }
 function select(x){
  clear();input.value=seriesOnly?x.series:x.title;choose(x)
 }
 function show(rows,caption){
  if((active>=0||options.contains(document.activeElement))&&buttons.length)return;
  current=rows.slice(0,9);buttons=[];options.replaceChildren();
  panel.hidden=false;status.textContent=caption;
  for(const row of current){
   const button=action('',()=>select(row),'mangaResult'),text=make('span');
   const picture=row.thumbnail||row.cover;
   if(picture){
    const img=make('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
    img.onerror=()=>img.remove();setJacketImage(img,picture);button.append(img)
   }
   const display=seriesOnly?row.series:row.title;
   const details=[row.author,row.edition,row.seriesSize&&seriesOnly?row.seriesSize+' tomes':row.part,row.isbn?'ISBN '+row.isbn:''].filter(Boolean);
   text.append(make('strong','',display),make('small','',details.join(' · ')));
   button.append(text);options.append(button);buttons.push(button)
  }
 }
 function lookup(force=false){
  clear();const term=input.value.trim(),needle=norm(term);if(!needle)return;
  let completed=false;
  const id=serial,live=()=>id===serial&&host.isConnected&&$('dialog').open&&input.value.trim()===term;
  const outside=(force||needle.length>=3)&&navigator.onLine!==false;
  const drawLocal=()=>{
   const local=mangaMatchesForInput(term,seriesOnly);
   show(local,outside?'Recherche en ligne…':local.length?'Sur cet appareil':'Continue à écrire ou complète la fiche à la main.')
  };
  drawLocal();
  if(!suggestionData.ready())suggestionData.read().then(ok=>{if(ok&&live()&&!completed)drawLocal()});
  if(!outside)return;
  timer=setTimeout(async()=>{
   if(!live())return;
   const code=canonical(term);
   let remote=[],failed=false;
   try{
    if(code){const hit=await edition5(code);if(hit)remote=[hit]}
    else remote=await catalog(term+' manga',true)
   }catch{failed=true}
   if(!live())return;
   completed=true;
   const local=mangaMatchesForInput(term,seriesOnly),rows=[...local];
   const identity=x=>seriesOnly?mangaSeriesKey(x):canonical(x.isbn)||workKeyRC(x);
   const seen=new Set(rows.map(identity)),{text,volume}=typedVolume(term);
   for(const hit of remote){
    if(!hit.title||!hit.author)continue;
    const x=onlineManga(hit,seriesOnly),key=identity(x);
    if(seen.has(key)||(!code&&(!nameScore(x,text)||volume&&x.volume!==volume)))continue;
    seen.add(key);rows.push(x)
   }
   show(rows,failed?'Recherche en ligne indisponible. Saisie manuelle possible.':!rows.length?'Aucun résultat. Essaie un autre titre ou un ISBN.':rows.length>local.length?'Catalogue et résultats en ligne':'Sur cet appareil')
  },force?0:420)
 }
 input.addEventListener('input',e=>{if(!e.isComposing&&!ignore())lookup()});
 input.addEventListener('compositionend',()=>lookup());
 input.addEventListener('keydown',e=>{
  if(e.isComposing||panel.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();clear();return}
  if(!current.length)return;
  if(e.key==='Enter'){e.preventDefault();select(current[Math.max(0,active)]);return}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+current.length)%current.length;
  buttons.forEach((b,i)=>b.classList.toggle('highlight',i===active));buttons[active].scrollIntoView({block:'nearest'})
 });
 let tapping=false;
 panel.addEventListener('pointerdown',()=>{tapping=true});
 for(const event of ['pointerup','pointercancel'])panel.addEventListener(event,()=>{tapping=false});
 input.addEventListener('blur',e=>{if(!tapping&&!panel.contains(e.relatedTarget))clear()});
 $('dialog').addEventListener('close',clear,{once:true});
 return {clear,lookup}
}
