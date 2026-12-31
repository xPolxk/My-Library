const activeLoan=b=>b.loans?.find(x=>!x.back);
const friendlyDate=d=>new Date(d.length===10?d+'T12:00:00':d).toLocaleDateString('fr',{day:'numeric',month:'short',year:'numeric'});
const shelfIcons={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 compact:'<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
 gallery:'<rect x="3" y="3" width="8" height="18" rx="1.5"/><rect x="14" y="3" width="7" height="18" rx="1.5"/>',
 tree:'<path d="M5 6v12h6M5 12h6"/><rect x="3" y="2" width="12" height="5" rx="1.5"/><rect x="11" y="10" width="10" height="4" rx="1"/><rect x="11" y="16" width="10" height="4" rx="1"/>'
};
function views8(){
 const row=make('div','views8');row.setAttribute('role','group');row.setAttribute('aria-label','Affichage du catalogue');
 for(const [key,name]of [['grid','Grille'],['compact','Compact'],['gallery','Galerie'],['tree','Arborescence']]){
  const btn=action('',()=>{if(view8===key)return;view8=key;try{localStorage.setItem('ml8-view',key)}catch{}styleChanged8();render('results',btn)});
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+shelfIcons[key]+'</svg>';
  btn.dataset.view=key;if(key==='tree')btn.append(make('span','',name));btn.title=name;btn.setAttribute('aria-label',name);btn.setAttribute('aria-pressed',String(view8===key));row.append(btn);
 }
 return row
}
function pageSlice8(container,list,draw,limit=48){
 let end=0;
 const more=action('',next,'secondary seeMore');
 function next(){
  more.remove();const batch=list.slice(end,end+limit);end+=batch.length;draw(batch);
  if(end<list.length){more.textContent='Afficher la suite · '+(list.length-end);container.append(more)}
 }
 next()
}
function compact8(b){
 const btn=make('button','compact8'),meta=make('div'),end=make('div','at8');
 meta.append(make('strong','',(b.favorite?'♥  ':'')+b.title),make('small','',b.author));
 end.append(make('b','',activeLoan(b)?'En prêt':b.genre||group[b.collection]),make('small','',isReading(b)?'p. '+b.page+(b.pages?' / '+b.pages:''):b.collection==='owned'&&b.status!=='unknown'?status7[b.status]:b.rating?'★'.repeat(b.rating):''));
 btn.append(cover(b),meta,end);btn.onclick=()=>openBook(b);return btn
}
function showFeature8(title){
 if($('feature8').open)uiMotion?.reveal($('featureBody'),1);
 const d=$('featureBody');d.replaceChildren();$('featureTitle').textContent=title;
 if(!$('feature8').open)$('feature8').showModal();$('feature8').scrollTop=0;return d
}
$('featureClose').onclick=()=>$('feature8').close();
function field8(name,label,type='text',value=''){
 const wrap=make('label','field8',label),el=make(type==='textarea'?'textarea':'input');
 el.name=name;el.id='input8-'+name;el.value=value;
 if(type!=='textarea')el.type=type;
 wrap.append(el);return {wrap,el}
}
function linked8(b,kind){
 const d=showFeature8(kind==='quote'?'Nouvelle citation':activeLoan(b)?'Retour de prêt':'Prêter ce livre');
 const form=make('form','fields8'),warning=make('p','error8'),ok=make('button','primary','Enregistrer');
 d.append(make('h3','bookName8',b.title),make('p','muted',b.author),form);warning.setAttribute('role','status');
 const add=(...args)=>{const f=field8(...args);form.append(f.wrap);return f.el};
 let change;
 if(kind==='quote'){
  const quote=add('quote','Passage à retenir','textarea'),page=add('page','Numéro de page','number',b.page||'');
  quote.required=true;quote.maxLength=2500;page.min=1;page.max=b.pages||99999;page.required=true;ok.textContent='Garder cette citation';
  change=()=>{
   if(!quote.value.trim())throw Error('Écris un passage.');
   if(b.quotes.length>=200)throw Error('Ce livre contient déjà 200 citations.');
   b.quotes.unshift({at:day7(),page:+page.value,text:quote.value.trim()});return 'Citation ajoutée, p. '+page.value
  }
 }else{
  const cur=activeLoan(b);
  if(cur){
   form.append(make('p','loanLine8','Prêté à '+cur.who+' le '+friendlyDate(cur.out)));
   const back=add('returned','Date du retour','date',day7());back.min=cur.out;back.max=day7();back.required=true;
   ok.textContent='Confirmer le retour';
   change=()=>{cur.back=back.value;return 'Rendu par '+cur.who};
  }else{
   const who=add('borrower','À qui prêtes-tu ce livre ?'),out=add('out','Date du prêt','date',day7()),due=add('due','Retour prévu (facultatif)','date');
   form.append(make('p','detailHelp','Avec une date de retour, un rappel apparaît dans ta bibliothèque trois jours avant l’échéance et reste visible jusqu’au retour.'));
   who.required=true;who.maxLength=100;out.max=day7();out.required=true;out.oninput=()=>due.min=out.value;out.oninput();
   change=()=>{
    if(!who.value.trim())throw Error('Indique un prénom ou un surnom.');
    b.loans.unshift({who:who.value.trim(),out:out.value,due:due.value,back:''});b.loans=b.loans.slice(0,200);return 'Prêté à '+who.value.trim()
   }
  }
 }
 form.append(warning,ok);backdropDismiss.watchForm(form);
 form.onsubmit=e=>{
  e.preventDefault();
  try{
   if(!books.includes(b))throw Error('La fiche a changé. Rouvre-la pour continuer.');
   const reason=change();save7(reason+' · '+b.title,b);$('feature8').close();render();
   if($('dialog').open)openBook(b);notice(reason)
  }catch(err){warning.textContent=err.message}
 }
}
function quoteBlock8(b,q){
 const block=make('article','quote8'),f=make('div','quoteFoot8');
 block.append(make('blockquote','',q.text),make('p','muted',b.author+' · '+b.title+' · p. '+q.page));
 if(!$('dialog').open)f.append(action('Voir le livre',()=>openBook(b)));
 f.append(action('Supprimer',async()=>{
  if(await confirm7('Supprimer ce passage de ton carnet ?','Supprimer')){
   b.quotes=b.quotes.filter(x=>x!==q);save7('Citation supprimée · '+b.title,b);render();if($('dialog').open)openBook(b)
  }
 },'secondary danger7'));
 block.append(f);return block
}
function extras8(b,d){
 const actions=make('div','extra8'),loan=activeLoan(b);
 if(b.collection==='owned'){
  if(loan)d.append(make('p','loanLine8','Prêté à '+loan.who+' le '+friendlyDate(loan.out)+(loan.due?' · Retour prévu le '+friendlyDate(loan.due):'')));
  actions.append(action(loan?'Noter le retour':'Prêter',()=>linked8(b,'loan')));
 }
 actions.append(action('＋ Citation',()=>linked8(b,'quote')));
 d.append(actions);
 if(b.quotes.length){
  const quotes=make('details','quotes8');quotes.append(make('summary','',quantity(b.quotes.length,'citation')));
  for(const q of b.quotes)quotes.append(quoteBlock8(b,q));d.append(quotes)
 }
}
function journalTabs8(container){
 if(section8==='soul'){renderSoul(container);return true}
 const bar=make('div','subnav8');
 for(const [key,label]of [['reading','Lectures'],['soul','Mon âme littéraire'],['audio','Livres audio'],['series','Séries'],['quotes','Citations'],['loans','Prêts'],['activity','Historique'],['year','Bilan annuel']]){
  const btn=action(label,()=>{if(section8===key)return;section8=key;render('chapter',btn)});
  if(key==='soul'){btn.prepend(soulIcon('feather'));btn.classList.add('soulTab')}
  btn.setAttribute('aria-pressed',String(key===section8));bar.append(btn);
 }
 container.append(bar);
 if(section8==='reading')return false;
 const panel=make('section','chapter8');container.append(panel);
 if(section8==='audio'){audioPanel(panel);return true}
 if(section8==='series'){seriesPanel(panel);return true}
 if(section8==='year'){annual8(panel);return true}
 const quotes=books.flatMap(b=>b.quotes.map(q=>({b,q}))).sort((a,b)=>b.q.at.localeCompare(a.q.at));
 const loans=books.flatMap(b=>b.loans.map(l=>({b,l}))).sort((a,b)=>Number(!!a.l.back)-Number(!!b.l.back)||(!a.l.back&&((a.l.due||'9999').localeCompare(b.l.due||'9999')))||b.l.out.localeCompare(a.l.out));
 const items=section8==='quotes'?quotes:section8==='loans'?loans:changes;
 const heading=section8==='quotes'?'Mes passages favoris':section8==='loans'?'Mes prêts':'Historique des modifications';
 panel.append(make('h2','',heading));
 $('count').textContent=section8==='loans'?quantity(loans.filter(x=>!x.l.back).length,'prêt en cours','prêts en cours'):quantity(items.length,section8==='quotes'?'citation':'modification');
 if(!items.length)panel.append(make('p','empty',section8==='quotes'?'Sur la fiche d’un livre, touche « ＋ Citation » pour retenir un passage.':section8==='loans'?'Utilise « Prêter » depuis la fiche d’un de tes livres.':'Les prochaines modifications de ta bibliothèque apparaîtront ici.'));
 const list=make('div',section8==='quotes'?'quoteGrid8':'timeline8');panel.append(list);
 pageSlice8(list,items,chunk=>{
  for(const item of chunk){
   if(section8==='quotes'){list.append(quoteBlock8(item.b,item.q));continue}
   const row=make('div','timelineRow8'),left=make('div');
   if(section8==='loans'){
    const {b,l}=item;
    const due=loanDue(l,day7()),late=due!==null&&due<0;
    left.append(make('strong','',b.title),make('p','muted',l.who+' · '+friendlyDate(l.out)),make('small',late?'warn8':'',l.back?'Rendu le '+friendlyDate(l.back):due!==null?loanWhen(due)+' · '+friendlyDate(l.due):l.due?'Retour prévu le '+friendlyDate(l.due):'En prêt'));
    row.append(cover(b),left,action(l.back?'Fiche':'Retour',()=>l.back?openBook(b):linked8(b,'loan')));
   }else{
    left.append(make('small','muted',dateTime8(item.at)),make('p','',item.text));row.append(left);
    const b=books.find(b=>b.id===item.id);if(b)row.append(action('Fiche',()=>openBook(b)))
   }
   list.append(row)
  }
 },24);
 return true
}
function annual8(panel){
 const years=[...new Set([new Date().getFullYear(),...log.map(e=>new Date(e.date).getFullYear()),...listens.map(a=>Number(a.date.slice(0,4)))])].sort((a,b)=>b-a);
 if(!years.includes(year8))year8=years[0];
 const pick=make('select','select');pick.setAttribute('aria-label','Année du bilan');
 for(const y of years)pick.append(new Option(y,y));pick.value=year8;pick.onchange=()=>{year8=+pick.value;render('chapter')};
 const records=log.filter(e=>new Date(e.date).getFullYear()===year8);
 const months=Array(12).fill(0),scores=new Map();let total=0,finished=0;
 for(const e of records){months[new Date(e.date).getMonth()]+=e.pages;total+=e.pages;if(e.finished)finished++;scores.set(e.id,(scores.get(e.id)||0)+e.pages)}
 const days=new Set(records.map(e=>day7(e.date))).size;
 const top=books.filter(b=>scores.has(b.id)).sort((a,b)=>scores.get(b.id)-scores.get(a.id));
 const hero=make('div','yearHero8'),copy=make('div'),head=make('div','row8top');
 head.append(make('h2','','Mon année de lecture'),pick);panel.append(head);
 $('count').textContent='Bilan '+year8;
 const fmt=new Intl.NumberFormat('fr');
 copy.append(make('span','kicker7','En '+year8),make('h2','',fmt.format(total)+' pages'),make('p','',quantity(finished,'livre terminé','livres terminés')+' · '+quantity(days,'jour de lecture','jours de lecture')));
 hero.append(copy);if(top[0]){const stack=make('div','stack8');for(const b of top.slice(0,3))stack.append(cover(b));hero.append(stack)}
 panel.append(hero);
 const audible=listens.filter(a=>a.finished&&Number(a.date.slice(0,4))===year8);
 if(audible.length){
  if(!records.length){
   copy.children[1].textContent=quantity(audible.length,'livre audio','livres audio');
   copy.children[2].textContent=listenSummary(audible)
  }
  panel.append(make('h3','chapterLabel',records.length?'Livres audio · '+listenSummary(audible):'Mes écoutes de l’année'));
  for(const a of audible.slice(0,5))panel.append(action(a.title+' · '+a.author,()=>listenForm(a),'secondary audibleYear'));
  if(audible.length>5)panel.append(action('Toutes mes écoutes',()=>{section8='audio';render('chapter')}))
 }
 if(!records.length){if(!audible.length)panel.append(make('p','empty','Aucune séance enregistrée cette année.'));return}
 const card=make('div','journal-card monthly8');card.append(make('h3','','Pages lues par mois'));const chart=make('div','yearChart8');
 for(const [i,n]of months.entries()){
  const col=make('div'),bar=make('i');bar.style.height=(n?Math.max(3,Math.round(n/Math.max(1,...months)*90)):1)+'px';
  col.append(make('small','',n||'–'),bar,make('span','',new Date(2026,i,1).toLocaleDateString('fr',{month:'short'}).slice(0,3)));chart.append(col)
 }
 card.append(chart);panel.append(card,make('h3','chapterLabel','Les livres qui ont marqué mon année'));
 top.slice(0,5).forEach(b=>{const btn=compact8(b);btn.lastElementChild.replaceChildren(make('b','',quantity(scores.get(b.id),'page')));panel.append(btn)});
}


// Use calendar days, including across daylight saving changes.
function loanDue(loan,today){
 if(!loan?.due||loan.back)return null;
 const days=(Date.parse(loan.due)-Date.parse(today))/86400000;
 return Number.isInteger(days)&&days<=3?days:null
}
function loanWhen(days){
 if(days<0)return 'En retard de '+quantity(-days,'jour');
 return days===0?'Retour prévu aujourd’hui':days===1?'Retour prévu demain':'Retour dans '+days+' jours'
}
function loanReminder(container){
 const today=day7(),due=[];
 for(const b of books){
  if(b.collection!=='owned')continue;
  const loan=activeLoan(b),days=loanDue(loan,today);
  if(days!==null)due.push({b,days})
 }
 if(!due.length)return;
 due.sort((a,b)=>a.days-b.days);
 const {b,days}=due[0],wrap=make('div','shortcut dueSoon'),copy=make('div');
 copy.append(make('h3',days<0?'warn8':'',loanWhen(days)),make('p','',b.title+(due.length>1?' · + '+quantity(due.length-1,'autre prêt','autres prêts'):'')));
 wrap.append(copy,action('Voir mes prêts',()=>{section8='loans';go('stats')}));
 container.append(wrap)
}
let loanDay=day7();
function checkLoanDay(){
 if(document.hidden||loanDay===day7())return;
 loanDay=day7();
 if(ready7&&current!=='add'&&(current==='owned'||current==='stats'&&section8==='loans'))render()
}
document.addEventListener('visibilitychange',checkLoanDay);
setInterval(checkLoanDay,60000);
