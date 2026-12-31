// Shared by the PWA and its read-only ChatGPT tool. No inference or network here.
// These are literary credits, not claims about the contents of a personal shelf.
const literary=(()=>{
 const records=[
  ['Persepolis','Marjane Satrapi','Marji','Persépolis|Persepolis intégrale|Persepolis l’intégrale|Persepolis 1|Persepolis 2|Persepolis 3|Persepolis 4|The Complete Persepolis'],
  ['Poulet aux prunes','Marjane Satrapi','Nasser Ali Khan','Chicken with Plums'],
  ['Shining','Stephen King','Jack Torrance|Danny Torrance','The Shining|Shining l’enfant lumière'],
  ['Ça','Stephen King','Pennywise|Grippe-Sou','It'],
  ['Syngué sabour','Atiq Rahimi','','Syngué sabour Pierre de patience|Pierre de patience'],
  ['Les Misérables','Victor Hugo','Jean Valjean|Valjean|Jean Val Jean|Cosette|Fantine|Javert|Gavroche|Marius Pontmercy|Éponine|Thénardier|Les Thénardier|Monsieur Madeleine|24601','Les Miserables'],
  ['Notre-Dame de Paris','Victor Hugo','Quasimodo|Esmeralda|Claude Frollo|Frollo','The Hunchback of Notre Dame'],
  ['L’Homme qui rit','Victor Hugo','Gwynplaine|Ursus'],
  ['Les Travailleurs de la mer','Victor Hugo','Gilliatt'],
  ['Le Comte de Monte-Cristo','Alexandre Dumas','Edmond Dantès|Dantès|Abbé Faria|Fernand Mondego','The Count of Monte Cristo'],
  ['Les Trois Mousquetaires','Alexandre Dumas','D’Artagnan|Athos|Porthos|Aramis|Milady de Winter','The Three Musketeers'],
  ['Vingt ans après','Alexandre Dumas','D’Artagnan|Athos|Porthos|Aramis'],
  ['Le Vicomte de Bragelonne','Alexandre Dumas','D’Artagnan|Athos|Porthos|Aramis'],
  ['La Dame aux camélias','Alexandre Dumas fils','Marguerite Gautier|Armand Duval'],
  ['Madame Bovary','Gustave Flaubert','Emma Bovary|Charles Bovary|Rodolphe Boulanger|Homais','Mme Bovary'],
  ['L’Éducation sentimentale','Gustave Flaubert','Frédéric Moreau|Marie Arnoux|Madame Arnoux'],
  ['Le Rouge et le Noir','Stendhal','Julien Sorel|Madame de Rênal|Mathilde de La Mole'],
  ['La Chartreuse de Parme','Stendhal','Fabrice del Dongo|Clélia Conti'],
  ['Germinal','Émile Zola','Étienne Lantier|Catherine Maheu|Rasseneur|Souvarine'],
  ['L’Assommoir','Émile Zola','Gervaise Macquart|Gervaise|Coupeau|Étienne Lantier|Anna Coupeau'],
  ['Nana','Émile Zola','Anna Coupeau'],
  ['Au Bonheur des Dames','Émile Zola','Denise Baudu|Octave Mouret'],
  ['La Bête humaine','Émile Zola','Jacques Lantier|Séverine Roubaud'],
  ['Le Père Goriot','Honoré de Balzac','Eugène de Rastignac|Rastignac|Vautrin|Jean Joachim Goriot'],
  ['Illusions perdues','Honoré de Balzac','Lucien de Rubempré|Vautrin|David Séchard'],
  ['La Peau de chagrin','Honoré de Balzac','Raphaël de Valentin|Rastignac|Eugène de Rastignac'],
  ['Bel-Ami','Guy de Maupassant','Georges Duroy|Madeleine Forestier'],
  ['Une vie','Guy de Maupassant','Jeanne Le Perthuis des Vauds'],
  ['Le Grand Meaulnes','Alain-Fournier','Augustin Meaulnes|François Seurel|Yvonne de Galais'],
  ['Du côté de chez Swann','Marcel Proust','Charles Swann|Odette de Crécy|Gilberte Swann'],
  ['Voyage au bout de la nuit','Louis-Ferdinand Céline','Ferdinand Bardamu|Bardamu|Léon Robinson'],
  ['Le Petit Prince','Antoine de Saint-Exupéry','le petit prince','The Little Prince'],
  ['Vingt mille lieues sous les mers','Jules Verne','Capitaine Nemo|Nemo|Pierre Aronnax|Ned Land','20 000 lieues sous les mers|Twenty Thousand Leagues Under the Sea'],
  ['L’Île mystérieuse','Jules Verne','Capitaine Nemo|Nemo|Cyrus Smith'],
  ['Le Tour du monde en quatre-vingts jours','Jules Verne','Phileas Fogg|Passepartout|Jean Passepartout','Le Tour du monde en 80 jours|Around the World in Eighty Days'],
  ['Voyage au centre de la Terre','Jules Verne','Otto Lidenbrock|Professeur Lidenbrock'],
  ['Hiroshima mon amour','Marguerite Duras','','Hiroshima My Love'],
  ['Moderato cantabile','Marguerite Duras','Anne Desbaresdes|Chauvin'],
  ['Le Ravissement de Lol V. Stein','Marguerite Duras','Lol V. Stein|Jacques Hold|Tatiana Karl'],
  ['Le Vice-Consul','Marguerite Duras','Anne-Marie Stretter'],
  ['India Song','Marguerite Duras','Anne-Marie Stretter'],
  ['L’Amant','Marguerite Duras','','The Lover'],
  ['L’Étranger','Albert Camus','Meursault|Marie Cardona|Raymond Sintès','The Stranger|The Outsider'],
  ['La Peste','Albert Camus','Bernard Rieux|Docteur Rieux|Dr Rieux|Rieux|Jean Tarrou|Raymond Rambert|Cottard','The Plague'],
  ['La Chute','Albert Camus','Jean-Baptiste Clamence|Clamence','The Fall'],
  ['La Nausée','Jean-Paul Sartre','Antoine Roquentin|Roquentin'],
  ['Les Mains sales','Jean-Paul Sartre','Hugo Barine|Hoederer'],
  ['Huis clos','Jean-Paul Sartre','Joseph Garcin|Inès Serrano|Estelle Rigault'],
  ['En attendant Godot','Samuel Beckett','Estragon|Pozzo|Vladimir et Estragon','Waiting for Godot'],
  ['Fin de partie','Samuel Beckett','Hamm|Clov'],
  ['La Métamorphose','Franz Kafka','Gregor Samsa|Gregoire Samsa|Grete Samsa','Die Verwandlung|The Metamorphosis'],
  ['Le Procès','Franz Kafka','Joseph K|Josef K','The Trial|Der Prozess'],
  ['Crime et Châtiment','Fiodor Dostoïevski','Rodion Raskolnikov|Raskolnikov|Sonia Marmeladova','Crime and Punishment'],
  ['Les Frères Karamazov','Fiodor Dostoïevski','Alexeï Karamazov|Ivan Karamazov|Dmitri Karamazov'],
  ['L’Idiot','Fiodor Dostoïevski','Prince Mychkine|Mychkine'],
  ['Guerre et Paix','Léon Tolstoï','Pierre Bézoukhov|Natacha Rostov|André Bolkonsky','La Guerre et la Paix|War and Peace'],
  ['Anna Karénine','Léon Tolstoï','Anna Karénine|Vronski|Alexis Vronski','Anna Karenina'],
  ['Le Maître et Marguerite','Mikhaïl Boulgakov','Woland|Béhémoth'],
  ['Orgueil et Préjugés','Jane Austen','Elizabeth Bennet|Fitzwilliam Darcy|Mr Darcy|Monsieur Darcy|Darcy','Pride and Prejudice'],
  ['Jane Eyre','Charlotte Brontë','Edward Rochester|Mr Rochester'],
  ['Les Hauts de Hurlevent','Emily Brontë','Heathcliff|Catherine Earnshaw','Wuthering Heights'],
  ['Oliver Twist','Charles Dickens','Oliver Twist|Fagin|Bill Sikes'],
  ['1984','George Orwell','Winston Smith|Big Brother|O’Brien','Mille neuf cent quatre-vingt-quatre|Nineteen Eighty-Four'],
  ['Le Meilleur des mondes','Aldous Huxley','Bernard Marx|Lenina Crowne','Brave New World'],
  ['Fahrenheit 451','Ray Bradbury','Guy Montag|Clarisse McClellan'],
  ['Le Portrait de Dorian Gray','Oscar Wilde','Dorian Gray|Basil Hallward|Lord Henry Wotton','The Picture of Dorian Gray'],
  ['Gatsby le Magnifique','F. Scott Fitzgerald','Jay Gatsby|Daisy Buchanan|Nick Carraway','The Great Gatsby'],
  ['Des souris et des hommes','John Steinbeck','George Milton|Lennie Small','Of Mice and Men'],
  ['Sur la route','Jack Kerouac','Sal Paradise|Dean Moriarty','On the Road'],
  ['L’Attrape-cœurs','J. D. Salinger','Holden Caulfield','The Catcher in the Rye'],
  ['Moby Dick','Herman Melville','Capitaine Achab|Capitaine Ahab'],
  ['Cent ans de solitude','Gabriel García Márquez','Aureliano Buendía|José Arcadio Buendía'],
  ['Don Quichotte','Miguel de Cervantes','Sancho Panza|Dulcinée|Alonso Quichano','Don Quijote'],
  ['Le Crime de l’Orient-Express','Agatha Christie','Hercule Poirot|Samuel Ratchett','Murder on the Orient Express'],
  ['Mort sur le Nil','Agatha Christie','Hercule Poirot|Linnet Ridgeway','Death on the Nile'],
  ['Le Meurtre de Roger Ackroyd','Agatha Christie','Hercule Poirot|James Sheppard'],
  ['Une étude en rouge','Arthur Conan Doyle','Sherlock Holmes|John Watson|Docteur Watson','A Study in Scarlet'],
  ['Le Chien des Baskerville','Arthur Conan Doyle','Sherlock Holmes|John Watson|Docteur Watson','The Hound of the Baskervilles'],
  ['Le Signe des quatre','Arthur Conan Doyle','Sherlock Holmes|John Watson|Docteur Watson'],
  ['Le Hobbit','J. R. R. Tolkien','Bilbo Baggins|Bilbon Sacquet|Bilbo le Hobbit|Gandalf|Smaug','Bilbo le Hobbit|The Hobbit'],
  ['Le Seigneur des anneaux','J. R. R. Tolkien','Frodon Sacquet|Frodo Baggins|Frodon|Aragorn|Gandalf|Gollum|Legolas','The Lord of the Rings'],
  ['Dune','Frank Herbert','Paul Atréides|Paul Atreides|Duncan Idaho|Lady Jessica|Chani'],
  ['Le Messie de Dune','Frank Herbert','Paul Atréides|Chani'],
  ['Monster','Naoki Urasawa','Johan Liebert|Kenzo Tenma|Docteur Tenma|Nina Fortner'],
  ['20th Century Boys','Naoki Urasawa','Kenji Endo|Kanna Endo'],
  ['Death Note','Tsugumi Ōba','Light Yagami|Ryuk|Misa Amane'],
  ['One Piece','Eiichirō Oda','Monkey D Luffy|Luffy|Roronoa Zoro'],
  ['Naruto','Masashi Kishimoto','Naruto Uzumaki|Sasuke Uchiwa|Kakashi Hatake'],
  ['Berserk','Kentarō Miura','Guts|Griffith|Casca'],
  ['L’Attaque des Titans','Hajime Isayama','Eren Jäger|Eren Yeager|Mikasa Ackerman','Attack on Titan|Shingeki no Kyojin'],
  ['Fullmetal Alchemist','Hiromu Arakawa','Edward Elric|Alphonse Elric'],
  ['Akira','Katsuhiro Ōtomo','Shôtarô Kaneda|Tetsuo Shima']
 ];
 const clean=t=>norm(t).replace(/œ/g,'oe').replace(/æ/g,'ae');
 const compact=t=>clean(t).replaceAll(' ','');
 const key=t=>compact(String(t||'').replace(/\s*[:(—–-]?\s*(?:tome|vol(?:ume)?\.?|partie)\s*(?:[0-9]+|[ivxlcdm]+)\b.*$/iu,''));
 const whole=(text,part)=>!!part&&(' '+text+' ').includes(' '+part+' ');
 const entries=records.map(([title,author,names,extra])=>({title,author,names:names.split('|').filter(Boolean),keys:[title,...(extra||'').split('|')].map(key).filter(Boolean)}));
 const roles=entries.flatMap(work=>work.names.map(name=>({work,name,match:clean(name)}))).sort((a,b)=>b.match.length-a.match.length);
 function rolesIn(query){
  const q=clean(query);
  const hits=roles.filter(r=>whole(q,r.match));
  if(!hits.length)return null;
  let found=hits.filter(r=>r.match===hits[0].match);
  const mentions=hits.filter(r=>!whole(hits[0].match,r.match));
  if(mentions.length){
   const overlap=found.filter(r=>mentions.some(other=>other.work===r.work));
   found=overlap.length?overlap:[...found,...mentions]
  }
  const multiple=found.some(r=>r.match!==hits[0].match);
  const name=hits[0].match==='jean val jean'?'Jean Valjean':hits[0].name;
  return {name:multiple?'':name,works:[...new Set(found.map(r=>r.work))]}
 }
 function titleInfo(title,author=''){
  const k=key(title);
  return entries.find(b=>b.keys.includes(k)&&(!author||sameAuthor(b.author,author)))||{title,author,keys:[k]}
 }
 function sameAuthor(author,expected){
  if(!expected)return true;
  const targets=splitCredits(expected).map(creditRC);
  return splitCredits(author).some(name=>targets.includes(creditRC(name)))
 }
 function matches(b,w){
  if(!w.keys.includes(key(b.title)))return false;
  return !w.author||sameAuthor(b.author,w.author)
 }
 function locate(work,personal,suggestions){
  const local=visibleShelfRC(personal).filter(b=>matches(b,work));
  if(local.length)return local;
  return suggestions.filter(b=>matches(b,work))
 }
 return {clean,key,whole,entries,rolesIn,titleInfo,matches,locate,sameAuthor}
})();

// A partial name and an adaptation are clues, not an exact title. This small
// index complements live catalogue searches and is also usable offline.
const screenClues=(()=>{
 const rows=[
  ['Persepolis','Marjane Satrapi','Le dessin animé sur son enfance en Iran','animation|dessin anime|dessins animes|noir et blanc|anime|enfance|revolution|petite fille|adolescence|autobiographie|marji|2007|iran'],
  ['Poulet aux prunes','Marjane Satrapi','Le musicien et son violon brisé','musicien|violon|violoniste|musique|instrument|nasser ali|mathieu amalric|2011|iran'],
  ['L’Amant','Marguerite Duras','Une rencontre en Indochine','indochine|mekong|bac|saigon|jean jacques annaud|1992'],
  ['Moderato cantabile','Marguerite Duras','Une leçon de piano et un cri','piano|anne desbaresdes|jeanne moreau|belmondo'],
  ['Un barrage contre le Pacifique','Marguerite Duras','Une mère face à la montée des eaux','indochine|barrage|ocean|rizieres|isabelle huppert'],
  ['Les Misérables','Victor Hugo','Jean Valjean et Cosette','jean valjean|jean val jean|cosette|javert|gavroche|bagnard'],
  ['Notre-Dame de Paris','Victor Hugo','Quasimodo et la cathédrale','quasimodo|esmeralda|bossu|cathedrale|disney|dessin anime|animation'],
  ['Le Comte de Monte-Cristo','Alexandre Dumas','Edmond Dantès et sa vengeance','edmond dantes|chateau d if|vengeance|pierre niney'],
  ['Les Trois Mousquetaires','Alexandre Dumas','D’Artagnan et ses compagnons','d artagnan|athos|porthos|aramis|milady'],
  ['La Planète des singes','Pierre Boulle','Un monde gouverné par les singes','singes|astronaute|espace|statue de la liberte'],
  ['Le Pont de la rivière Kwaï','Pierre Boulle','Des prisonniers construisent un pont','pont|prisonniers|riviere|birmanie'],
  ['Germinal','Émile Zola','La grève des mineurs','mine|mineurs|charbon|greve|renaud|etienne lantier'],
  ['La Bête humaine','Émile Zola','Un mécanicien de locomotive','train|locomotive|chemin de fer|jacques lantier'],
  ['Le Crime de l’Orient-Express','Agatha Christie','Poirot dans un train bloqué par la neige','train|neige|orient express|poirot'],
  ['Mort sur le Nil','Agatha Christie','Une croisière en Égypte','egypte|croisiere|bateau|nil|poirot'],
  ['Le Hobbit','J. R. R. Tolkien','Bilbo, les nains et le dragon','bilbo|nains|dragon|smaug|gandalf'],
  ['Le Seigneur des anneaux','J. R. R. Tolkien','Frodon et l’Anneau unique','frodon|frodo|anneau|aragorn|gollum|gandalf'],
  ['Shining','Stephen King','Un hôtel isolé dans les montagnes','hotel|overlook|hache|jack nicholson|kubrick|jumeaux|jumelles'],
  ['Misery','Stephen King','Un écrivain retenu par une admiratrice','admiratrice|infirmiere|ecrivain|annie wilkes'],
  ['Ça','Stephen King','Le clown de Derry','clown|grippe sou|pennywise|ballon rouge|derry'],
  ['Dune','Frank Herbert','La planète désertique et l’épice','desert|epice|arrakis|vers des sables|paul atreides'],
  ['Fahrenheit 451','Ray Bradbury','Des pompiers brûlent les livres','pompiers|pompier|brulent les livres|montag'],
  ['Orgueil et Préjugés','Jane Austen','Elizabeth Bennet et Mr Darcy','darcy|elizabeth bennet|keira knightley'],
  ['Raison et Sentiments','Jane Austen','Les sœurs Dashwood','dashwood|emma thompson|elinor|marianne dashwood'],
  ['Syngué sabour','Atiq Rahimi','Une femme se confie à son mari dans le coma','pierre de patience|afghanistan|coma'],
  ['Le Petit Prince','Antoine de Saint-Exupéry','L’aviateur, la rose et le renard','aviateur|renard|rose|asteroide|animation|dessin anime']
 ];
 const list=rows.map(([t,a,hint,tags])=>({...literary.titleInfo(t,a),hint,tags:tags.split('|')}));
 const film=/\b(?:films?|cinema|cine|ecran|adapte|adaptee|adaptation|dessins? animes?|animation|tire du livre|long metrage|netflix)\b/;
 const hesitant=/\b(?:jsp|jsais pas|sais plus|sais pas|sait plus|sait pas|sais pu|sait pu|oubli[e]?|rappelle plus|souviens plus|me souvien plus|un truc|machin|je crois|genre un)\b/;
 const fillers=new Set((
  'salut coucou heyy hey hello bonjour slt bonsoir bjr je j jsais ne me m ca te tu toi peux peut qui quoi dont que '+
  'en au cinema cine ecran film films tele long metrage adapte adaptee adapter adaptation ont on il elle ils elles font fais fait '+
  'faisaient avait avaient a est et ete etait c celui celle le la les l du des d de un une par avec dans sur ou as titre jsp sais '+
  'sait plus pas pu trop comment appelle truc machin nom prenom bouquin livre livres bd bande dessinee roman manga auteur autrice '+
  'ecrivain ecrit ecrite lire cherche chercher trouve retrouver trouver recherche souviens souvient souvien rappelle oublie oublier aider '+
  'moi veux voudrais quel quelle ce cette crois stp dit dis y avait deja aussi merci pls svp genre projet sorti sortie faire tire tiree '+
  'connais connais tu devenu devenue devient transforme transformee certaine certain pense c quoi deja du coup aussi faisait comme depuis'
 ).split(' '));
 function keywords(q){return literary.clean(q).split(' ').filter(x=>x.length>1&&!fillers.has(x))}
 // One spelling slip in a distinctive part of a name, never on a short forename.
 function close(a,b){
  if(a===b)return true;
  if(Math.min(a.length,b.length)<6||Math.abs(a.length-b.length)>1||a[0]!==b[0])return false;
  if(a.length<b.length)return close(b,a);
  let i=0;while(i<b.length&&a[i]===b[i])i++;
  if(a.length>b.length)return a.slice(i+1)===b.slice(i);
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
 }
 const tags=(w,q)=>w.tags.filter(tag=>literary.whole(q,tag));
 function refine(q,prior){
  if(!prior?.length)return [];
  const selected=prior.filter(w=>tags(w,q).length||literary.whole(q,literary.clean(w.title)));
  if(selected.length===1&&/\b(?:pas|non) (?:le |la |celui |celle |du |un |une |avec |de |d )*/.test(q)&&prior.length===2){
   const rejected=tags(selected[0],q).some(t=>q.includes('pas le '+t)||q.includes('pas un '+t)||q.includes('pas de '+t)||q.includes('pas celui avec le '+t));
   if(rejected)return prior.filter(w=>!selected.includes(w))
  }
  return selected
 }
 function search(raw,prior=null){
  const q=literary.clean(raw),words=keywords(q);
  const fragment=words.length===1&&words[0].length>=6&&/\b(?:bouquin|livre|bd|roman|auteur|autrice)\b/.test(q);
  const contextual=film.test(q)||hesitant.test(q)||fragment;
  if(!contextual&&!prior)return [];
  const people=new Map();
  for(const w of list){
   const parts=literary.clean(w.author).split(' ');
   const score=parts.reduce((s,n,i)=>s+(n.length>=3&&words.some(t=>t===n)?(i===parts.length-1?5:3):words.some(t=>close(t,n))?2:0),0);
   if(score>0)people.set(w.author,score)
  }
  const best=Math.max(0,...people.values());
  if(fragment&&!film.test(q)&&!hesitant.test(q)&&(!best||best>=5))return [];
  if(!best&&prior?.length){
   const narrowed=refine(q,prior);
   if(narrowed.length)return narrowed
  }
  if(!contextual)return [];
  const relevant=list.filter(w=>best?people.get(w.author)===best:true);
  const named=relevant.filter(w=>literary.clean(w.title).length>=4&&literary.whole(q,literary.clean(w.title)));
  if(named.length)return named;
  // Two independent scene hints may identify a work without an author's name.
  const signals=relevant.map(w=>({w,count:tags(w,q).length}));
  const strongest=Math.max(0,...signals.map(x=>x.count));
  if(strongest>1)return signals.filter(x=>x.count===strongest).map(x=>x.w);
  const specific=relevant.filter(w=>tags(w,q).some(t=>best||t.length>=6&&!['animation','dessin anime','dessins animes','enfance','musique','musicien','revolution','iran','noir et blanc','adolescence','autobiographie'].includes(t)));
  if(specific.length)return specific;
  if(!best||relevant.length>5)return [];
  // A first name alone is not enough if the user supplied a different family name.
  const credit=literary.clean(relevant[0].author).split(' ');
  if(best<=3&&words.some(t=>t.length>=4&&!credit.some(n=>close(n,t))&&!relevant.some(w=>w.tags.some(tag=>tag.split(' ').includes(t)))))return [];
  return relevant
 }
 return {search,keywords,close,film,hesitant}
})();
