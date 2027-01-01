const refWords=text=>[...new Set(norm(text).split(' ').filter(t=>t.length>=4&&!/^(avec|pour|dans|sans|entre|sous|leur|cette|sont|vous|nous|plus|elle|tout|tous|comme|deux|trois|roman|tome)$/.test(t)))];
function featureRC(b){
 return [...refWords(b.title),...splitCredits(b.author).map(a=>'@'+creditRC(a)),...(b.genre?['#'+norm(b.genre)]:[])]
}
function makeRecommendations(own,excluded,limit=3000){
 const known=new Set(own.map(workKeyRC)),dismissed=new Set(excluded),index=new Map(),freq=new Map(),weights=new Map();
 for(const b of own)if(isManga(b)&&b.series)known.add(workKeyRC({title:b.series,author:b.author}));
 const data=[];
 const inShelf=workIndexRC(own);
 for(const [i,[title,author,genre,ref]] of referencesRC.entries()){
  const b={title,author,genre,ref,id:'rc4-'+(ref?'g'+ref:i),collection:'suggestion',discovery:true,position:i,quotes:[],loans:[],status:'unknown',rating:0};
  const key=workKeyRC(b);
  index.set(b.id,b);
  if(known.has(key)||dismissed.has(b.id)||inShelf(b))continue;
  known.add(key);const features=featureRC(b);
  for(const word of features)freq.set(word,(freq.get(word)||0)+1);
  data.push({b,features})
 }
 function learn(book,value){
  for(const token of featureRC(book))weights.set(token,(weights.get(token)||0)+value)
 }
 for(const b of own)if(b.collection!=='suggestion')learn(b,(b.collection==='owned'?1:.6)+(b.favorite?2:0)+(b.rating?((b.rating-3)*.65):0));
 for(const k of dismissed)if(index.has(k))learn(index.get(k),-1.6);
 const byAuthor=new Map(),byGenre=new Map();
 for(const {b,features} of data){
  let dot=0,square=0,reason='';
  for(const word of features){
   const idf=Math.log(1+data.length/(freq.get(word)||1));
   const w=weights.get(word)||0;
   const boost=word.startsWith('@')?1.8:word.startsWith('#')?1.25:1;
   const x=idf*boost;
   dot+=Math.sign(w)*Math.log1p(Math.abs(w))*x*x;square+=x*x;
   if(w>0&&word.startsWith('@'))reason='Tu as déjà un livre de cet auteur dans tes listes.';
   if(w>0&&word.startsWith('#')&&!reason)reason='Ce genre fait partie de tes lectures.'
  }
  b.score=dot/Math.sqrt(square||1)+(b.ref?0:3);
  b.reason=reason||'Pour découvrir un autre univers de lecture.';
  const group=creditRC(b.author);
  if(!byAuthor.has(group))byAuthor.set(group,[]);
  byAuthor.get(group).push(b)
 }
 const cmp=(a,b)=>b.score-a.score||a.position-b.position;
 for(const list of byAuthor.values()){
  list.sort(cmp);list.forEach((b,n)=>{
   b.score-=n*2.7;
   if(!byGenre.has(b.genre))byGenre.set(b.genre,[]);
   byGenre.get(b.genre).push(b)
  })
 }
 // A mixed first page. Preserve editorial selections even for a sparse profile.
 for(const entries of byGenre.values()){
  entries.sort(cmp);entries.forEach((b,n)=>{b.score+=Math.max(0,5-n*.65)})
 }
 const choices=data.map(v=>v.b).sort((a,b)=>Number(!b.ref)-Number(!a.ref)||cmp(a,b)).slice(0,limit);
 return choices.sort(cmp)
}
