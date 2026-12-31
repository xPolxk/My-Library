// The assistant only remembers the last identified works, never a copy of the user's lists.
let lastIdentification=null,chatTurn=0;
function resetConversation(){
 lastIdentification=null;chatTurn++;if(typeof storyUI!=='undefined')storyUI.reset();
 chat.replaceChildren();
 message('Salut ! Décris-moi une scène ou un personnage, même si tu as oublié le titre. Je vérifierai tes trois listes.')
}
const helloPattern=/^(?:he+y+|hello|salut|bonjour|bonsoir|coucou|yo|wesh|slt|bjr|hola|hi)\b\s*/;
function smallTalk(q){
 const plain=q.replace(helloPattern,'').replace(/^(?:alice|l assistant|assistant|toi|chatgpt)\s*/,'').trim();
 if(!plain&&q)return 'Salut ! Tu cherches un livre ? Donne-moi un personnage, même si tu as oublié le titre.';
 if(/^(?:et toi|ca va|comment (?:tu vas|vas tu|ca va)|tu vas bien|la forme)(?: et toi| bien)?$/.test(plain))return 'Ça va bien, merci ! Et toi, tu as envie de lire quoi aujourd’hui ?';
 if(/^(?:ok |super |cool |ah |oui )?(?:merci|merci beaucoup|merci a toi|merci bien|nickel|cool|parfait|super|genial|trop bien|c est bon)(?: beaucoup| a toi| bien)?$/.test(plain))return 'Avec plaisir ! Bonne lecture.';
 if(/^(?:bonne nuit|bonne soiree|bye|ciao|a plus|au revoir|a bientot)$/.test(plain))return 'À bientôt et bonne lecture !';
 if(/^(?:qui es tu|t es qui|aide|tu sais faire quoi|que (?:sais|peux) tu faire|comment ca marche|tu peux m aider|tu es la|t es la)$/.test(plain))return 'Je peux retrouver un livre à partir d’un personnage, vérifier tes trois listes ou te conseiller une lecture. Essaie « Dans quel livre apparaît Jean Valjean ? » puis « Je l’ai ? ».';
 return ''
}
function clueFrom(raw){
 const quoted=String(raw).match(/[«“"]([^»”"]+)[»”"]/);
 if(quoted)return quoted[1].trim().slice(0,150);
 let q=norm(raw).replace(helloPattern,'').replace(/^(?:alice |dis moi |s il te plait |stp |est ce que |et )+/,'');
 // Strip question framing only, preserving articles and the full name.
 const suffix=q.match(/^(.+?) (?:c est |c etait |est |apparait |vient |se trouve |fait partie |on le trouve |on la trouve )?(?:de |dans |vient de )?quel(?:le)? (?:livre|roman|oeuvre|histoire|manga|bouquin)$/);
 if(suffix)q=suffix[1];
 const frame=/^(?:un livre|une bd|un bouquin|un roman|un manga|un ouvrage|le titre du livre|tu peux me dire|est ce que|tu peux|peux tu|tu pourrais|pourrais tu|tu sais|sais tu|c est qui|qui est|je cherche|je recherche|je veux savoir|je voudrais savoir|mon personnage|le personnage de|le personnage|il s agit|c est|c etait|de quel|dans quel|dans quelle|quelle|quel|le titre de|le livre|le roman|ce livre|ce roman|le bouquin|parle de|sur le web|sur internet|en ligne|tu connais|connais tu|trouve t on|retrouve t on|voit on|apparait il|apparait elle|il y a|y a t il|s appelle|j ai|je possede|ai je|as tu|tu as|on|moi|me|dit|dis|dire|qui|quoi|se trouve|trouve|chercher|retrouve|recherche|cherche|retrouver|identifier|avec|apparait|vient|dans|de|est|etait|livre|roman|manga|bouquin|personnage|oeuvre|titre) /;
 while(frame.test(q))q=q.replace(frame,'');
 q=q.replace(/\s+(?:stp|s il te plait|et (?:est ce que )?je l ai.*|est ce que je l ai.*|dans (?:mes (?:trois |3 )?listes|ma (?:biblio(?:theque)?|wishlist)|les suggestions)|je l ai.*|et si je l ai.*|dans le livre|le personnage)$/,'');
 return (q||norm(raw)).slice(0,150).trim()
}
const locationLabels={owned:'Bibliothèque',wish:'Wishlist',suggestion:'Suggestions'};
function identifyBooks(works,who='',intro=''){
 const list=[],seen=new Set();
 const found=works.map(w=>{
  const hits=literary.locate(w,books,feedCache||[]);
  for(const hit of hits)if(!seen.has(hit)){seen.add(hit);list.push(hit)}
  if(!hits.length)list.push({title:w.title,author:w.author,source:'Absent de tes trois listes',remote:true});
  return hits
 });
 const first=works[0],items=found[0],many=works.length>1;
 const states=['owned','wish','suggestion'].filter(k=>items.some(b=>b.collection===k));
 const de=/^[aeiouyh]/.test(norm(first.author))?'d’':'de ';
 const title='« '+first.title+' »'+(first.author?' '+de+first.author:'');
 let sentence;
 if(many)sentence=intro||(who?who+' apparaît dans plusieurs œuvres. Voici les titres que j’ai identifiés. Tu te souviens d’un autre détail ?':'Plusieurs livres correspondent. Tu te souviens de l’auteur ?');
 else{
  const position=states.includes('owned')?'Tu l’as dans ta bibliothèque.':states.includes('wish')?'Il est dans ta wishlist. Tu ne l’as pas encore dans ta bibliothèque.':states.includes('suggestion')?'Il figure dans tes suggestions'+(items[0]?.discovery?' personnalisées':' enregistrées')+'. Tu ne l’as pas dans ta bibliothèque.':'Je ne l’ai trouvé dans aucune de tes trois listes.';
  sentence=(intro||(who?who+' apparaît dans '+title+'.':'C’est '+title+'.'))+'\n'+position;
 }
 return {text:sentence,items:list,identified:{works,who},states:many?null:states,
  meta:b=>b.remote?b.source:b.discovery?'Suggestions · Pour toi':locationLabels[b.collection]}
}
function recogniseQuestion(raw){
 const q=norm(raw),greeting=smallTalk(q);
 if(greeting)return {text:greeting,items:[]};
 if(!q)return {text:'Tu peux me donner un titre ou le nom d’un personnage ?',items:[]};
 const follow=q.replace(/^(?:alors |et |du coup |mais |donc |ok |est ce que )+/,'');
 if(lastIdentification?.adaptations&&/^(?:non|aucun|aucune|ni l un ni l autre|aucun des deux|aucune des deux|autre chose|un autre|d autres pistes)$/.test(follow)){
  const works=lastIdentification.works;
  const author=works[0].author;
  if(works.every(w=>w.author===author))return {text:'Tu peux me donner un autre indice ou chercher d’autres titres de '+author+'.',items:[],searchWeb:true,lookup:author};
  return {text:'Tu te rappelles un autre indice, par exemple un nom de lieu ou un personnage ?',items:[]}
 }
 if(lastIdentification?.works.length>1){
  const words=['premier','deuxieme','troisieme','quatrieme','cinquieme','sixieme'];
  const choice=follow.match(/^(?:le |la |c est le |plutot le |numero |n )?(premier|deuxieme|second|troisieme|quatrieme|cinquieme|sixieme|[1-9])(?:eme|e|er)?$/)?.[1];
  if(choice){
   const selected=lastIdentification.works[choice==='second'?1:/^[1-9]$/.test(choice)?Number(choice)-1:words.indexOf(choice)];
   if(selected)return identifyBooks([selected],lastIdentification.who)
  }
  const exact=lastIdentification.works.filter(w=>literary.whole(follow,norm(w.title))||literary.whole(follow,norm(w.author)));
  if(exact.length===1)return identifyBooks(exact,lastIdentification.who)
 }
 if(/^(?:(?:je |tu |on )?(?:l ai|l as|l a|l avait|l avais|l ai deja|le possede|l ai dans .+|l ai ou pas|l ai ou|l ai ce livre|l ai celui la|l ai pas|le possede deja)|est il dans .+|il est (?:ou|dans .+)|dans (?:quelle liste|ma wishlist|mes suggestions|ma bibliotheque)|c (?:est|etait) (?:dans )?quel (?:livre|roman|titre)|dans quel livre|de qui|qui l a ecrit|c est de qui|son auteur|c est qui l auteur|et son auteur|quel auteur|le titre|lequel|c est quoi le titre|c est quoi deja|il est de qui|je l ai deja ou pas|dans mes listes|l ai je)$/.test(follow)){
  return lastIdentification?.adaptations&&lastIdentification.works.length>1?screenAnswer(lastIdentification.works):lastIdentification?identifyBooks(lastIdentification.works,lastIdentification.who):{text:'De quel livre ou personnage tu parles ?',items:[]}
 }
 const role=literary.rolesIn(q);
 if(role){
  const narrowed=role.works.filter(w=>literary.whole(q,norm(w.title)));
  return identifyBooks(narrowed.length?narrowed:role.works,role.name)
 }
 if(/\b(pret|pretes|prete|pretee|emprunt|citation|citations|passage|passages|conseille|conseilles|recommande|recommandes|recommandation|propose|suggere|manque|manquent|completer)\b/.test(q))return null;
 const previous=lastIdentification?.adaptations&&lastIdentification.works.length>1?lastIdentification.works:null;
 const matches=screenClues.search(q,previous);
 if(matches.length)return screenAnswer(matches);
 const clue=clueFrom(raw),k=literary.key(clue);
 const found=literary.entries.filter(w=>w.keys.includes(k));
 const titles=[...visibleShelfRC(books),...(feedCache||[])].filter(b=>literary.key(b.title)===k);
 const works=[...found];
 for(const b of titles)if(!works.some(w=>literary.matches(b,w)))works.push(literary.titleInfo(b.title,b.author));
 if(works.length)return identifyBooks(works);
 const explicit=literary.entries.filter(w=>literary.whole(q,norm(w.title))&&literary.whole(q,norm(w.author)));
 if(explicit.length)return identifyBooks(explicit);
 if(screenClues.film.test(q)||screenClues.hesitant.test(q))return searchFragment(raw);
 const character=/\b(personnage|heros|heroine|apparait|quel roman|quel livre|quel manga|quelle oeuvre|quel bouquin)\b/.test(q)&&!/(mes livres|livres de|de mes|me conseill|me recommandes|lire|mon humeur|a lire)/.test(q);
 if(character)return byClue(clue,true);
 return null
}
function byClue(clue,character=false){
 const clean=literary.clean(clue);
 if(!clean||clean.length<2)return {text:'Tu te souviens d’un nom ou de quelques mots du titre ?',items:[]};
 const words=clean.split(' ').filter(w=>w.length>1&&!stop.has(w));
 const shelf=visibleShelfRC(books);
 const descriptions=shelf.filter(b=>literary.whole(literary.clean(b.summary),clean));
 const items=character?descriptions:shelf.filter(b=>{
  const text=literary.clean([b.title,b.author,b.genre,b.summary].join(' '));
  return words.length>0&&words.every(w=>literary.whole(text,w)||(w.length>4&&w.endsWith('s')&&literary.whole(text,w.slice(0,-1))))
 });
 if(items.length)return {text:character?'Ce nom figure dans ces résumés. C’est une piste à vérifier.':'Voici les fiches qui contiennent tous tes mots.',items:items.slice(0,24),lookup:clue,searchWeb:true};
 return {text:'Je n’ai pas identifié ce livre avec certitude. Tu peux préciser le nom ou lancer une recherche en ligne.',items:[],lookup:clue,searchWeb:true}
}

// Resolve the ambiguity before opening a book editor. Recheck the live lists
// each time the user selects a candidate, even after a purchase.
function screenAnswer(works){
 const one=works.length===1;
 const label=works[0].author;
 const intro=one?'Tu penses peut-être à « '+works[0].title+' » de '+label+'. '+works[0].hint+'.':
  (works.every(w=>w.author===label)?'Tu penses peut-être à '+label+'. ':'')+'Plusieurs adaptations correspondent. Laquelle te rappelle quelque chose ?';
 const answer=identifyBooks(works,'',intro);
 answer.identified.adaptations=true;
 if(!one)answer.choices=works.map(w=>{
  const hits=literary.locate(w,books,feedCache||[]);
  const list=hits.map(b=>b.discovery?'Suggestions · Pour toi':locationLabels[b.collection]);
  return {title:w.title,hint:w.hint,status:list.length?[...new Set(list)].join(' · '):'Absent des trois listes',listed:!!hits.length}
 });
 return answer
}
function searchFragment(raw){
 const q=literary.clean(raw);
 const words=screenClues.keywords(q);
 if(!words.length)return {text:'Tu te rappelles un prénom, un lieu ou une scène du film ?',items:[]};
 const term=words.join(' ').slice(0,120);
 // Search for a full or partial author credit, independently of film metadata.
 const catalog=[...visibleShelfRC(books),...(feedCache||[])];
 const rows=catalog.filter(b=>{
  const parts=literary.clean(b.author+' '+b.title).split(' ');
  return words.every(w=>parts.some(p=>screenClues.close(w,p)))
 });
 if(rows.length)return {text:'Ces titres correspondent à tes mots. Je n’ai pas pu confirmer le lien avec le film.',items:rows.slice(0,6),lookup:term,searchWeb:true,meta:b=>b.discovery?'Suggestions · Pour toi':locationLabels[b.collection]};
 return {text:'Il me manque un indice. Tu te souviens d’un autre nom ou d’une scène ? Je peux aussi chercher ces mots en ligne.',items:[],lookup:term,searchWeb:true}
}
