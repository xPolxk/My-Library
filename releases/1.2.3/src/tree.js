// Author groups are derived from the current list. Book IDs and credits stay intact.
const treeCollator = new Intl.Collator('fr',{numeric:true,sensitivity:'base'});
const folderState = new Map();
let selectedAuthorKey='';
function treeName(credit){
 const name=credit.replace(/\s*\((?:anthologie|dir\.?|direction|collectif)\)$/i,'').trim().replace(/\s+/g,' ');
 if(/^(auteur inconnu|collectif|anonyme|divers auteurs|man ray|les [^ ]+)$/i.test(name))return {first:name,last:name};
 if(name.includes(',')){
  const [family,...rest]=name.split(/,\s*/);return {first:[...rest,family].join(' '),last:[family,...rest].join(' ')};
 }
 const words=name.split(' ');
 let i=words.length-1;
 while(i>1&&/^(d[eua]|de[ls]|la|le|las|los|van|von|der|den|del|al|el|di|da|dos|du|des|saint|st\.)$/i.test(words[i-1]))i--;
 if(i<words.length-1&&/^de$/i.test(words[i]))i++;
 const family=words.slice(i).join(' '),first=words.slice(0,i).join(' ');
 return {first:name,last:(family+' '+first).trim()};
}
function sortWriters(rows,order){
 return rows.sort((a,b)=>treeCollator.compare(a[order],b[order])||treeCollator.compare(a.first,b.first))
}
function authorGroups(items,order='last'){
 const groups=new Map();
 for(const b of items){
  for(const credit of splitCredits(b.author)){
   const who=treeName(credit),key=norm(who.first)||'inconnu';
   if(!groups.has(key))groups.set(key,{...who,key,items:[]});
   const group=groups.get(key);if(!group.items.includes(b))group.items.push(b)
  }
 }
 for(const g of groups.values())g.items.sort((a,b)=>treeCollator.compare(a.title,b.title));
 return sortWriters([...groups.values()],order);
}
function authorTree(items,container){
 const preferred=local8('rc4-name-order')==='last'?'last':'first';
 const groups=authorGroups(items,preferred),query=norm($('search').value);
 const pane=make('section','authorTree'),head=make('div','treeTop'),intro=make('div'),tools=make('div','treeTools');
 pane.setAttribute('aria-label','Auteurs et livres');
 intro.append(make('h2','','Auteurs et livres'),make('span','muted',quantity(groups.length,'auteur')+' · '+quantity(items.length,'livre')));
 const order=make('select','select');order.setAttribute('aria-label','Ordre des noms');
 order.append(new Option('Prénom Nom','first'),new Option('Nom Prénom','last'));
 order.value=preferred;
 const rows=[],expand=action('Tout déplier',()=>setAll(true)),collapse=action('Tout replier',()=>setAll(false));
 order.onchange=()=>{
  keep8('rc4-name-order',order.value);
  for(const r of rows)folderState.set(r.stateKey,r.el.open);
  sortWriters(groups,order.value);refreshLetters();showGroups(groups);uiMotion?.reveal(listBox)
 };
 let allOpen=null;
 function setAll(value){
  allOpen=value;
  for(const r of rows){r.el.removeAttribute('data-fold');r.el.open=value;r.save(false)}
  uiMotion?.reveal(listBox)
 }
 const eligible=current==='owned'&&!query&&items[0]?.collection==='owned';
 const completing=eligible&&local8('tree-complete')==='on';
 const shelf=completing?booksByWriter(books):null;
 const fresh=completing?acquiredWriter:'';
 if(fresh){
  const pos=groups.findIndex(g=>g.key===fresh);
  if(pos>=0){selectedAuthorKey=fresh;folderState.set('owned|'+fresh,true);acquiredWriter=''}
 }
 head.append(intro,tools);pane.append(head);container.append(pane);
 if(eligible)completionControls(tools,pane,completing);
 tools.append(order,expand,collapse);
 const listBox=make('div','authorBatch');const initial=g=>norm(g[order.value]).slice(0,1).toLocaleUpperCase('fr');
 const letters=make('select','select');
 function refreshLetters(){
  if(groups.length<=90)return;
  letters.replaceChildren();letters.setAttribute('aria-label',order.value==='first'?'Initiale du prénom':'Initiale du nom');
  letters.append(new Option('Toutes les lettres',''));
  for(const char of new Set(groups.map(initial)))letters.append(new Option(char,char));
  letters.onchange=()=>{showGroups(letters.value?groups.filter(g=>initial(g)===letters.value):groups);uiMotion?.reveal(listBox)};
  tools.prepend(letters)
 }
 refreshLetters();pane.append(listBox);
 function showGroups(visible){
  for(const row of rows)row.cleanup();
  rows.length=0;listBox.replaceChildren();let index=0;
  pageSlice8(listBox,visible,batch=>{
   for(const g of batch){
  const el=make('details','authorRow'),summary=make('summary'),label=make('strong'),children=make('div','branchBooks');
  const bits=g.first.split(/\s+/);
  const initials=[bits[0],...(bits.length>1?[bits.at(-1)]:[])].map(w=>w.charAt(0)).join('').toLocaleUpperCase('fr');
  const folder=make('span','authorMonogram',initials),arrow=make('i','treeArrow');
  folder.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');
  const stateKey=items[0].collection+'|'+g.key;
  el.open=allOpen??(!!query||(folderState.get(stateKey)??index===0));index++;
  summary.append(folder,label,make('span','authorTotal',quantity(g.items.length,'livre')),arrow);
  el.append(summary,children);
  let dispose;
  const draw=automatic=>{
   if(!el.open){
    if(dispose){dispose();dispose=null;children.replaceChildren()}
    return
   }
   if(children.childNodes.length)return;
   if(completing)children.append(make('h3','ownedHeading','Dans ma bibliothèque'));
   for(const b of g.items){
    const row=action('',()=>openBook(b),'treeBook');
    const bookIcon=make('i','branchGlyph');bookIcon.setAttribute('aria-hidden','true');bookIcon.innerHTML=icon('library');
    row.append(bookIcon,make('span','branchTitle',b.title));
    if(b.genre)row.append(make('small','branchGenre',b.genre));
    if(b.favorite)row.append(make('small','treeHeart','♥'));
    children.append(row)
   }
   if(completing)dispose=writerBranch(g,el,children,shelf,automatic)
  };
  const save=automatic=>{if(!query)folderState.set(stateKey,el.open);draw(automatic)};
  // One author at a time, even if a previous “Tout déplier” left all branches open.
  if(eligible)summary.addEventListener('click',()=>{selectedAuthorKey=el.open?'':g.key});
  el.ontoggle=()=>save(true);
  draw(allOpen===null&&(selectedAuthorKey?g.key===selectedAuthorKey:index===1));
  rows.push({el,label,save,stateKey,cleanup:()=>{el.ontoggle=null;dispose?.()}});label.textContent=g[order.value];listBox.append(el)
   }
  },90)
 }
 showGroups(groups)
}
function jacketGallery(items,container){
 const grid=make('div','jacketGrid'),line=make('div','jacketLine'),size=make('input');
 const update=()=>{grid.style.setProperty('--jacketWidth',size.value+'px');grid.dataset.size=+size.value>185?'large':+size.value<120?'small':'medium'};
 size.type='range';size.min=100;size.max=230;size.step=10;size.value=local8('jacket-width','150');
 size.setAttribute('aria-label','Taille des couvertures');size.oninput=()=>{update();keep8('jacket-width',size.value)};update();
 const sizeLabel=make('label','','Taille des couvertures');sizeLabel.append(size);line.append(sizeLabel);
 const missing=items.filter(b=>!b.discovery&&needsPicture(b)&&!(coverMode==='on'&&goodImages.has(automaticSources(b)[0])));
 if(coverMode!=='on')line.append(action('Couvertures en ligne',askCovers));
 if(missing.length)line.append(action('Chercher les couvertures · '+missing.length,()=>findJackets(missing)));
 container.append(line,grid);
 pageSlice8(container,items,batch=>{
  for(const b of batch){
   const tile=action('',()=>openBook(b),'jacketTile');
   tile.append(cover(b),make('strong','',b.title),make('small','',b.author));grid.append(tile)
  }
 },54)
}
