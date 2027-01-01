// The user starts each web search explicitly. Send just the displayed clue, never the shelf.
async function wikiCall(params){
 const url='https://www.wikidata.org/w/api.php?'+new URLSearchParams({format:'json',origin:'*',...params});
 const data=await json(url,9500);
 if(!data||data.error)throw Error('Wikidata');
 return data
}
const wdId=v=>/^Q[1-9]\d*$/.test(v);
function wdTargets(entity,p){
 return [...new Set((entity.claims?.[p]||[]).filter(s=>s.rank!=='deprecated').map(s=>s.mainsnak?.datavalue?.value?.id).filter(wdId))]
}
function wdName(entity){return entity?.labels?.fr?.value||entity?.labels?.en?.value||''}
async function entitiesFor(ids,claims=true){
 if(!ids.length)return {};
 const x=await wikiCall({action:'wbgetentities',ids:[...new Set(ids)].slice(0,20).join('|'),languages:'fr|en',props:claims?'labels|claims|descriptions':'labels'});
 return x.entities||{}
}
async function wikiWorks(term){
 const search=await wikiCall({action:'wbsearchentities',language:'fr',uselang:'fr',search:term,limit:6});
 const matches=(search.search||[]).filter(v=>wdId(v.id)&&[v.label,v.match?.text,...(v.aliases||[])].some(label=>label&&literary.key(label)===literary.key(term))).slice(0,3);
 if(!matches.length)return [];
 const entities=await entitiesFor(matches.map(m=>m.id));
 const links=new Map();
 for(const x of Object.values(entities)){
  for(const id of wdTargets(x,'P1441').slice(0,12))links.set(id,x);
  for(const id of wdTargets(x,'P144').slice(0,6))if(!links.has(id))links.set(id,null);
  if(wdTargets(x,'P50').length)links.set(x.id,null)
 }
 const titles=await entitiesFor([...links.keys()].filter(k=>!entities[k]));
 const results=[];
 for(const [id,character] of links){
  const w=titles[id]||entities[id];
  if(!w||!wdName(w))continue;
  const by=wdTargets(w,'P50');
  if(!by.length||by.length>3||/\b(film|opera|episode|serie televisee|chanson|album musical|jeu video|video game|television|screenplay)\b/.test(norm(w.descriptions?.fr?.value||w.descriptions?.en?.value)))continue;
  results.push({title:wdName(w),by,id,character:wdName(character),evidence:character?.id||id})
 }
 const authors=await entitiesFor(results.flatMap(w=>w.by),false);
 return results.flatMap(w=>{
  const names=w.by.map(k=>wdName(authors[k]));
  if(!names.every(Boolean))return [];
  return [{...literary.titleInfo(w.title,names.join(' et ')),character:w.character,evidence:w.evidence}]
 })
}
function webResult(term,wd,volumes){
 const verified=[];
 for(const b of wd)if(!verified.some(x=>literary.matches(b,x)))verified.push(b);
 if(verified.length){
  const who=verified.every(v=>v.character&&v.character===verified[0].character)?verified[0].character:'';
  const hit=identifyBooks(verified,who);
  hit.evidence=verified[0].evidence;
  return hit
 }
 const exact=volumes.filter(b=>literary.key(b.title)===literary.key(term));
 if(exact.length){
  const works=[];
  for(const b of exact)if(!works.some(w=>literary.matches(b,w)))works.push(literary.titleInfo(b.title,b.author));
  return identifyBooks(works)
 }
 const found=[];
 for(const b of volumes){
  const w=literary.titleInfo(b.title,b.author);
  if(found.some(item=>literary.matches(item,w)))continue;
  const known=literary.locate(w,books,feedCache||[])[0];
  found.push(known||{...b,remote:true,source:b.source+' · Hors de tes listes'})
 }
 return {items:found.slice(0,6),text:found.length?'Je n’ai pas pu confirmer le lien. Voici des pistes des catalogues, à vérifier.':'Aucun livre identifié. Essaie un autre nom ou un indice plus précis.',meta:b=>b.remote?b.source:locationLabels[b.collection]}
}
function webControl(d,term,turn){
 const box=make('div','webTools'),label=make('small','','Cette recherche envoie les mots affichés à Wikidata, Google Books et Open Library.');
 const button=action('Chercher en ligne · '+term,async()=>{
  if(!navigator.onLine){label.textContent='Tu es hors ligne. Réessaie une fois connecté.';return}
  button.disabled=true;button.textContent='Recherche en cours…';label.textContent='Consultation de Wikidata, Google Books et Open Library…';
  try{
   const [wiki,other]=await Promise.allSettled([wikiWorks(term),catalog(term)]);
   if(!box.isConnected||!assistant.open)return;
   if(wiki.status==='rejected'&&other.status==='rejected')throw Error('offline');
   if(!feedCache)await prepareRanking();
   if(!box.isConnected||!assistant.open)return;
   const hit=webResult(term,wiki.value||[],other.value||[]);
   const dest=make('div','webReply');
   if(d.firstChild?.nodeType===3)d.firstChild.remove();
   box.replaceChildren(dest);
   dest.append(make('p','',hit.text));
   showIdentification(dest,hit,turn);
   if(hit.evidence){
    const link=make('a','pgSource','Source · Wikidata');
    link.href='https://www.wikidata.org/wiki/'+hit.evidence;
    link.target='_blank';link.rel='noopener noreferrer';dest.append(link)
   }
   if(!hit.identified)dest.append(make('small','muted',wiki.status==='rejected'?'Wikidata indisponible. Recherche bibliographique uniquement.':'Sources consultées · Wikidata et catalogues disponibles.'));
   if(turn===chatTurn)chat.scrollTop=d.offsetTop-chat.offsetTop
  }catch{label.textContent='Recherche indisponible. Réessaie dans un instant.'}
  finally{button.disabled=false;button.textContent='Chercher en ligne · '+term;if(label.textContent.startsWith('Consultation'))label.textContent='Cette recherche envoie les mots affichés à Wikidata, Google Books et Open Library.'}
 },'secondary');
 box.append(button,label);d.append(box)
}
function showIdentification(d,result,turn){
 if(result.identified&&turn===chatTurn)lastIdentification=result.identified;
 if(result.states){
  const locations=make('div','resultLists');
  for(const [k,name] of Object.entries(locationLabels)){
   const active=result.states.includes(k);
   const item=make('span',active?'found':'',(active?'✓ ':'– ')+name);
   item.setAttribute('aria-label',name+(active?' · présent':' · absent'));locations.append(item)
  }
  d.append(locations)
 }
 if(result.choices){
  for(const entry of result.choices){
   const pick=action('',()=>ask(entry.title),'filmChoice');
   pick.append(make('strong','',entry.title),make('small','',entry.hint),make('span',entry.listed?'listed':'',entry.status));
   pick.insertAdjacentHTML('beforeend',icon('arrow'));
   d.append(pick)
  }
 }else drawAdvice8(d,result.items,result.meta);
 if(result.searchWeb&&result.lookup)webControl(d,result.lookup,turn)
}
function handoffChat(){
 const detail=$('chatBridge'),status=$('bridgeStatus'),copy=$('bridgeCopy');
 if(!ONLINE){detail.hidden=true;return}
 const original='Dans ChatGPT, active My Library pour vérifier un titre dans tes listes synchronisées. La connexion est en lecture seule.';
 const update=()=>{status.textContent=original;copy.disabled=!chat.querySelector('.you')};
 detail.ontoggle=update;
 copy.onclick=async()=>{
  const text=[...chat.querySelectorAll('.you')].at(-1)?.textContent;
  if(!text)return;
  const context=lastIdentification?.works.length===1?' Au sujet de « '+lastIdentification.works[0].title+' » de '+lastIdentification.works[0].author+'.':'';
  const prompt='Ma question sur un livre est « '+text+' ».'+context+' Identifie le titre et son auteur, en vérifiant tes sources si nécessaire. Si plusieurs œuvres correspondent, dis-le. Utilise My Library pour vérifier la bibliothèque, la wishlist et les suggestions. Si My Library est indisponible, dis-le sans deviner le contenu de mes listes.';
  try{await navigator.clipboard.writeText(prompt);status.textContent='Question copiée. Ouvre ChatGPT puis colle-la dans une conversation.'}
  catch{const box=make('textarea');box.value=prompt;box.readOnly=true;box.setAttribute('aria-label','Question à copier');status.replaceChildren(box);box.select()}
 };
 update()
}
