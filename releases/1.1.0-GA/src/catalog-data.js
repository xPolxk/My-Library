// Only static, non-personal catalogues are shared with the offline cache.
// A failed request can be retried. Never send the catalogue of owned books.
function lazyCatalog(url,accept){
 let pending=null,loaded=!url;
 return {
  ready:()=>loaded,
  read(){
   if(loaded)return Promise.resolve(true);
   if(pending)return pending;
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),9000);
   pending=fetch(url,{credentials:'same-origin',redirect:'error',signal:ctrl.signal})
    .then(r=>{if(!r.ok)throw Error('Catalogue indisponible');return r.json()})
    .then(rows=>{accept(rows);loaded=true;return true})
    .catch(()=>false)
    .finally(()=>{clearTimeout(timeout);pending=null});
   return pending
  }
 }
}
const suggestionData=lazyCatalog(__DISCOVERY_URL__,rows=>{
 if(!Array.isArray(rows)||!rows.length||rows.some(item=>!Array.isArray(item)))throw Error();
 referencesRC.push(...rows);otherWorksIndex=undefined
});
const editionData=lazyCatalog(__EDITIONS_URL__,codes=>{
 if(!codes||Array.isArray(codes)||typeof codes!=='object')throw Error();
 Object.assign(editionIndex,codes)
});
