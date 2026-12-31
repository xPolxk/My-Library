// Stable names and work identifiers shared by all three JS runtimes.
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const splitCredits = raw => String(raw||'Auteur inconnu').split(/\s+(?:et|&|and|\/)\s+|\s*[;|]\s*|,\s+(?=[^,;]+ [^,;]+)/i).map(x=>x.trim()).filter(Boolean);
const titleKeyRC=value=>norm(value).replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/\s/g,'');
function creditRC(value){
 const base=norm(String(value||'').replace(/\([^()]*\)/g,' ')).replace(/^(?:comte|comtesse|baron|marquis) de /,'');
 const aliases={'francis scott fitzgerald':'f scott fitzgerald','emile ajar':'romain gary','fiodor mikhailovitch dostoievski':'fiodor dostoievski','fedor dostoievski':'fiodor dostoievski'};
 return (Object.hasOwn(aliases,base)?aliases[base]:base).split(' ').filter(Boolean).sort().join(' ')
}
const workKeyRC=b=>titleKeyRC(b.title)+'|'+creditRC(b.author);

// Cross-list visibility only. Do not use this looser comparison to merge
// editions, overwrite metadata, move reading logs or pick a record to edit.
function sameEditionCreditsRC(a,b){
 if((a.volume||0)!==(b.volume||0))return false;
 if(a.series&&b.series&&titleKeyRC(a.series)!==titleKeyRC(b.series))return false;
 if(creditRC(a.author)===creditRC(b.author))return true;
 const left=splitCredits(a.author),right=splitCredits(b.author);
 // A catalogue may list the author alone and the printed edition may also
 // credit an editor. A shared secondary contributor is insufficient.
 if((left.length===1)===(right.length===1))return false;
 const main=left[0],primary=creditRC(main);
 return !!main&&!!right[0]&&!/^(?:auteur inconnu|inconnu|anonyme|collectif|divers|auteurs divers|divers auteurs|sans auteur)$/.test(norm(main))&&
  !!primary&&primary===creditRC(right[0])
}
function workIndexRC(records){
 const index=new Map();
 for(const entry of records){
  const key=titleKeyRC(entry.title);
  if(!key)continue;
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(entry)
 }
 return candidate=>index.get(titleKeyRC(candidate.title))?.some(entry=>sameEditionCreditsRC(entry,candidate))||false
}
function visibleShelfRC(records){
 const owned=workIndexRC(records.filter(b=>b.collection==='owned'));
 return records.filter(b=>b.collection==='owned'||!owned(b))
}
