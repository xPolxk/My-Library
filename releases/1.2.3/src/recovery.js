// An immutable snapshot belongs to exactly one edit. A merge, remote update
// or lock invalidates it. Undo itself is a normal revision-checked edit.
let undoRecord=null;
function clearUndo(){undoRecord=null;$('undo7').hidden=true;$('toast').hidden=true}
function offerUndo(before){
 undoRecord=before&&!fullReplace&&!conflict?{before,after:lastState,at:Date.now()}:null
}
function undoAvailable(){return undoRecord&&undoRecord.after===lastState&&!conflict&&!fullReplace}
function recentUndo(){return undoAvailable()&&Date.now()-undoRecord.at<800?undoRecord:null}
function undoEdit(item){
 if(!undoAvailable()||undoRecord!==item)return;
 loadShelf(item.before);save7('Dernière modification annulée');clearUndo();
 if($('dataPanel').open)$('dataPanel').close();
 render();notice('Modification annulée')
}
$('undo7').onclick=()=>undoEdit(undoRecord);
const monthKey=()=>day7().slice(0,7);
function markExport(){keep8('export-'+cacheName,monthKey());$('monthNote7').hidden=true}
async function monthlyCopy(){
 const db=await cache8;
 if(!db||!ready7||!lastState||conflict||dirty)return;
 try{
  const key=cacheName+'-month',tx=db.transaction('library','readwrite'),os=tx.objectStore('library');
  const req=os.get(key),month=monthKey(),data=lastState;
  req.onsuccess=()=>{
   if(req.result?.month!==month)os.put({month,data,at:new Date().toISOString()},key)
  };
  await finish8(tx)
 }catch{} // Never block a normal save or the first frame for this extra copy.
}
function refreshRecovery(){
 $('undo7').hidden=!undoAvailable();
 $('review7').hidden=fullReplace||!revision;
 if(!conflict)$('reviewRows7').replaceChildren()
}
$('dataBtn').addEventListener('click',()=>{
 const box=$('monthNote7'),month=monthKey();
 if(local8('export-'+cacheName)===month||local8('reminder-'+cacheName)===month){box.hidden=true;return}
 box.textContent='Une fois par mois, garde aussi une copie de ton carnet en dehors du navigateur. ';
 box.append(action('Exporter en JSON',()=>$('exportData').click(),'undoLink'));box.hidden=false;
 keep8('reminder-'+cacheName,month)
});
$('dataPanel').addEventListener('close',()=>$('reviewRows7').replaceChildren());

// Show both readings side by side only for records contested on two devices.
function decisionText(row,other){
 if(!row)return 'Suppression de la fiche';
 const obj=row.book||row,alt=other?.book||other||{};
 const labels={extraCopies:'Exemplaires supplémentaires',page:'Page',pages:'Pages',rating:'Note',status:'Lecture',title:'Titre',author:'Auteur',notes:'Notes',favorite:'Favori',summary:'Résumé',series:'Série',volume:'Tome',condition:'État de l’exemplaire',seriesSize:'Nombre de tomes',collection:'Liste',genre:'Genre',isbn:'ISBN',edition:'Édition',location:'Emplacement',loans:'Prêts',quotes:'Citations',minutes:'Minutes',narrator:'Narration',date:'Date',duration:'Durée',position:'Avancement',note:'Note',year:'Année',publisher:'Éditeur',color:'Couleur',cover:'Couverture',coverRef:'Couverture'};
 const lines=[];
 for(const field of new Set([...Object.keys(obj),...Object.keys(alt)])){
  const a=obj[field];if(field==='id'||JSON.stringify(a)===JSON.stringify(alt[field]))continue;
  const txt=field==='cover'?(a?'Image personnalisée':'Aucune'):field==='status'?status7[a]:
   field==='collection'?group[a]:typeof a==='boolean'?(a?'Oui':'Non'):Array.isArray(a)?
    a.map(v=>typeof v==='string'?(v||'État à préciser'):v.who?[v.who,v.out,v.back].filter(Boolean).join(' · '):v.text).join(', '):a;
  lines.push((labels[field]||field)+' · '+(txt??'—'))
 }
 if(row.events?.length)lines.push(quantity(row.events.length,'séance')+' · '+row.events.map(e=>e.date+' ('+e.pages+' p.)').join(', '));
 return lines.join('\n')||'Conserver la fiche'
}
$('review7').onclick=async()=>{
 const box=$('reviewRows7'),base=revision,serial=editNumber;
 const valid=()=>conflict&&!fullReplace&&revision===base&&editNumber===serial&&$('dataPanel').open;
 box.textContent='Comparaison en cours…';$('review7').disabled=true;
 try{
  const [origin,head]=await Promise.all([request7('GET',null,base,'versions'),request7()]);
  if(!valid()||origin.revision!==base||head.revision<=base)throw Error();
  const inputs=[origin.data,snapshot(),head.data].map(normalizeShelf),questions=[];
  const result=combineShelves(...inputs,row=>{questions.push(row);return 'local'});
  if(!result||!questions.length)throw Error();
  const decisions=new Map();
  box.replaceChildren(make('p','muted','Les autres modifications seront réunies automatiquement.'));
  const apply=action('Appliquer les choix',async()=>{
   if(!valid()||decisions.size!==questions.length)return;
   const data=combineShelves(...inputs,row=>decisions.get(row.kind+':'+row.id));
   if(!data||!fitsShelf(data,head.revision)){box.textContent='Ces choix créent un doublon ou dépassent la limite. Aucune modification appliquée.';return}
   if(!await confirm7('Enregistrer les fiches sélectionnées avec les autres modifications des deux appareils ?','Enregistrer')||!valid())return;
   apply.disabled=true;
   // Do not advance the local revision until the server accepts these exact choices.
   syncing=true;info7();
   try{
    const reply=await request7('PUT',{revision:head.revision,data});
    if(revision!==base||editNumber!==serial||!ready7)return;
    loadShelf(data);revision=reply.revision;changedAt=reply.at;
    waiting=null;dirty=conflict=fullReplace=false;editNumber++;clearPending();clearUndo();noteSync();snapshotPrev();render();
    $('dataPanel').close();notice('Modifications réunies')
   }catch(e){box.textContent=e.status===409?'L’autre appareil a changé depuis. Relance la comparaison.':'Enregistrement impossible. Tes deux versions sont conservées.'}
   finally{syncing=false;info7()}
  },'primary wide8');
  apply.disabled=true;
  for(const row of questions){
   const el=make('fieldset','mergeRow'),item=row.local||row.remote||row.original;
   el.append(make('legend','',(item.book||item).title));
   const key=row.kind+':'+row.id;
   for(const side of ['local','remote']){
    const label=make('label'),radio=make('input');radio.type='radio';radio.name='merge-'+key;
    radio.onchange=()=>{decisions.set(key,side);apply.disabled=decisions.size!==questions.length};
    label.append(radio,make('strong','',side==='local'?'Cet appareil':'Autre appareil'),
     make('span','',decisionText(row[side],row[side==='local'?'remote':'local'])));
    el.append(label)
   }
   box.append(el)
  }
  box.append(apply)
 }catch{box.textContent='Comparaison indisponible. Vérifie ta connexion. En cas de doublon ou de version trop ancienne, exporte ta copie avant de choisir une version complète.'}
 finally{$('review7').disabled=false}
};
