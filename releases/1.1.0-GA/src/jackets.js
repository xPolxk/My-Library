// Public lookup is opt-in. The list is never sent as a single request.
const failedJackets=new Set();
function displayPicture(b){
 const picture=safeCover(b.cover);
 if(picture&&!failedJackets.has(picture))return picture;
 if(b.isbn||!b.author)return '';
 const local=sampleBooks.find(x=>x.cover&&norm(x.title)===norm(b.title)&&norm(x.author)===norm(b.author))?.cover;
 return local&&!failedJackets.has(local)?local:''
}
function needsPicture(b){return !displayPicture(b)}
function editionScore(b,x){
 const isbn=canonical(b.isbn),other=canonical(x.isbn);
 if(isbn&&other)return isbn===other?100:-1;
 if(norm(b.title)!==norm(x.title)||norm(b.author)!==norm(x.author))return -1;
 const press=norm(b.publisher||b.edition),candidate=norm(x.publisher);
 if(press&&candidate&&press!=='a confirmer'){
  if(!candidate.includes(press)&&!press.includes(candidate))return -1;
  return 50;
 }
 return 10
}
async function jacketOptions(b,search){
 const isbn=canonical(b.isbn),q=search||(isbn?'isbn:'+isbn:b.title+' '+b.author);
 const all=await Promise.allSettled(['google','ol'].map(providerName=>provider(q,providerName)));
 const list=all.flatMap(x=>x.status==='fulfilled'?x.value:[]);
 if(isbn&&!search)list.unshift({isbn,title:b.title,author:b.author,cover:'https://covers.openlibrary.org/b/isbn/'+isbn+'-L.jpg?default=false',source:'Open Library'});
 if(!list.length&&all.every(x=>x.status==='rejected'))throw Error('catalogues');
 const seen=new Set();
 return list.filter(x=>{
  if(!x.title||!x.author||!httpsCover(x.cover)||seen.has(x.cover))return false;
  seen.add(x.cover);return true
 }).sort((a,c)=>editionScore(b,c)-editionScore(b,a))
}
function previewPicture(img,url){
 return new Promise(resolve=>{
  let timer;
  function end(ok){clearTimeout(timer);img.onload=img.onerror=null;if(!ok)img.removeAttribute('src');resolve(ok)}
  img.referrerPolicy='no-referrer';img.onload=()=>end(img.naturalWidth>40&&img.naturalHeight>50);
  img.onerror=()=>end(false);timer=setTimeout(()=>end(false),7500);img.src=url
 })
}
const jacketPopup=$('jacketDialog'),jacketBody=$('jacketBody');
let jacketRun=0;
$('jacketClose').onclick=()=>jacketPopup.close();
jacketPopup.addEventListener('close',()=>{
 if(jacketPopup.open)return;
 jacketRun++;
 const clear=()=>jacketBody.replaceChildren();
 if(uiMotion)uiMotion.afterExit(jacketPopup,clear);else clear()
});
function jacketPanel(title){
 jacketBody.replaceChildren();$('jacketTitle').textContent=title;
 if(!jacketPopup.open)jacketPopup.showModal();
 jacketPopup.scrollTop=0;return ++jacketRun
}
async function customPicture(file){
 const img=new Image(),url=URL.createObjectURL(file);
 try{
  img.src=url;await img.decode();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  for(const height of [420,330,268,220,180,144]){
   const ratio=Math.min(1,height/Math.max(img.height,img.width));
   canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   let data=canvas.toDataURL('image/webp',.77);
   if(!data.startsWith('data:image/webp'))data=canvas.toDataURL('image/jpeg',.72);
   if(safeCover(data))return data
  }
  throw Error('Taille')
 }finally{URL.revokeObjectURL(url)}
}
const jacketSpace=()=>new TextEncoder().encode(JSON.stringify(snapshot())).byteLength<1620000;
function chooseJacket(b){
 const ticket=jacketPanel('Couverture du livre'),heading=make('h3','',b.title),file=make('input'),body=make('div','jacketChoices'),status=make('p','muted');
 const q=make('input','online-input'),form=make('form','jacketForm'),search=make('button','primary','Chercher');
 const prompt=make('p','muted','La recherche envoie les mots saisis à Google Books et Open Library. Choisis ensuite l’image de ton édition.');
 status.setAttribute('role','status');
 q.type='search';q.value=canonical(b.isbn)||b.title+' '+b.author;q.required=true;q.setAttribute('aria-label','Rechercher une couverture');
 file.type='file';file.accept='image/*';file.hidden=true;
 const photo=action('Choisir une photo',()=>file.click());
 const valid=()=>ticket===jacketRun&&jacketPopup.open&&books.includes(b);
 function setPicture(src){
  if(!valid()){status.textContent='Ferme puis rouvre la fiche actualisée.';return}
  const prior=b.cover;b.cover=src;
  if(src&&!jacketSpace()){b.cover=prior;status.textContent='Espace insuffisant pour ajouter cette couverture.';return}
  failedJackets.delete(src);save7('Couverture modifiée',b);jacketPopup.close();render();openBook(b)
 }
 const tools=make('div','studioFooter');tools.append(photo,file);
 if(b.cover)tools.append(action('Retirer l’image',()=>setPicture('')));
 jacketBody.append(heading,make('p','muted',[b.author,b.edition||b.publisher].filter(Boolean).join(' · ')),tools,prompt,form,status,body);form.append(q,search);
 file.onchange=async()=>{
  if(!file.files[0])return;
  try{
   const url=await customPicture(file.files[0]);
   if(!valid())return;
   const img=make('img'),pick=action('',()=>setPicture(url),'picturePick');
   img.alt=b.title;img.src=url;pick.append(img,make('strong','','Utiliser cette photo'));body.replaceChildren(pick);
   status.textContent='Cette miniature sera enregistrée avec le livre et synchronisée avec ta bibliothèque.'
  }catch{status.textContent='Image illisible. Essaie une photo JPEG ou PNG.'}finally{file.value=''}
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(!q.value.trim())return;
  body.replaceChildren();status.textContent='Recherche en cours…';search.disabled=photo.disabled=true;
  try{
   const results=await jacketOptions(b,q.value.trim()===canonical(b.isbn)?'':q.value.trim());
   if(!valid())return;
   const options=await Promise.all(results.slice(0,12).map(async x=>{
    const img=make('img');img.alt='';
    if(!await previewPicture(img,x.cover))return null;
    const btn=action('',()=>setPicture(x.cover),'picturePick');
    btn.append(img,make('strong','',x.title),make('small','',[x.author,x.publisher,x.published,x.isbn,x.source].filter(Boolean).join(' · ')));return btn
   }));
   if(!valid())return;
   body.replaceChildren(...options.filter(Boolean));
   status.textContent=body.childElementCount?'Touche une couverture pour l’enregistrer.':'Aucune couverture lisible. Essaie un titre plus court ou une photo.'
  }catch{status.textContent='Catalogues indisponibles. Réessaie plus tard ou ajoute une photo.'}
  finally{search.disabled=photo.disabled=false}
 }
}
$('loadJackets').onclick=()=>findJackets(books.filter(b=>needsPicture(b)&&!(coverMode==='on'&&goodImages.has(automaticSources(b)[0]))));
function findJackets(missing){
 const ticket=jacketPanel('Couvertures manquantes'),valid=()=>jacketRun===ticket&&jacketPopup.open;
 if(!missing.length){jacketBody.append(make('p','','Toutes les fiches enregistrées ont une couverture.'));return}
 const note=make('p','muted','Pour chaque livre, la recherche enverra son ISBN ou son titre et son auteur à Google Books et Open Library. Tu pourras vérifier les résultats avant de les enregistrer.');
 const status=make('p','muted'),list=make('div','jacketReview'),meter=make('progress'),buttons=make('div','studioFooter');
 const start=action('Lancer la recherche',run,'primary'),stop=action('Arrêter',()=>{stopped=true;stop.disabled=true}),apply=action('Enregistrer',commit,'primary');
 let stopped=false;const proposed=[];
 meter.max=missing.length;meter.value=0;meter.hidden=true;stop.hidden=apply.hidden=true;status.setAttribute('role','status');
 buttons.append(start,stop,apply);
 jacketBody.append(make('h3','',quantity(missing.length,'livre')+' sans couverture'),note,meter,status,buttons,list);
 function refresh(){
  const count=proposed.filter(i=>i.check.checked).length;
  apply.textContent='Enregistrer · '+count;apply.disabled=!count
 }
 function suggest(b,x,img){
  const check=make('input'),row=make('label'),txt=make('span');
  check.type='checkbox';check.checked=true;check.onchange=refresh;img.alt='';
  txt.append(make('strong','',b.title),make('small','',[b.author,x.publisher,x.published,x.source].filter(Boolean).join(' · ')));
  row.append(check,img,txt);list.append(row);proposed.push({b,src:x.cover,check});refresh()
 }
 async function run(){
  start.hidden=true;stop.hidden=meter.hidden=false;let failed=0;
  for(const b of missing){
   if(!valid()||stopped)break;
   status.textContent=(meter.value+1)+' / '+missing.length+' · '+b.title;
   if(needsPicture(b))try{
    const options=await jacketOptions(b);
    for(const x of options.filter(x=>editionScore(b,x)>0).slice(0,3)){
     if(!valid()||stopped)break;
     const img=make('img');
     if(await previewPicture(img,x.cover)){if(valid()&&!stopped)suggest(b,x,img);break}
    }
   }catch{failed++}
   meter.value++;
   if(failed===meter.value&&failed===3)break;
   if(valid()&&!stopped&&meter.value<missing.length)await new Promise(r=>setTimeout(r,1100))
  }
  if(!valid())return;
  stop.hidden=true;apply.hidden=!proposed.length;
  note.textContent='Vérifie les éditions et décoche les propositions qui ne conviennent pas. Tu peux aussi ajouter une image depuis chaque fiche.';
  status.textContent=meter.value+' / '+missing.length+' examinés · '+quantity(proposed.length,'proposition')+(failed?' · Recherche indisponible pour '+quantity(failed,'livre')+'.':'')
 }
 function commit(){
  const selected=proposed.filter(x=>x.check.checked&&books.includes(x.b)&&needsPicture(x.b));
  if(!selected.length){status.textContent='Les fiches ont changé. Relance la recherche.';return}
  for(const item of selected){item.prior=item.b.cover;item.b.cover=item.src}
  if(!jacketSpace()){
   for(const item of selected)item.b.cover=item.prior;
   status.textContent='Espace insuffisant. Sélectionne moins d’images.';return
  }
  for(const item of selected)failedJackets.delete(item.src);
  save7('Ajout de '+quantity(selected.length,'couverture'));render();jacketPopup.close();
  if($('dataPanel').open)$('dataPanel').close();notice('Couvertures enregistrées · '+selected.length)
 }
}
