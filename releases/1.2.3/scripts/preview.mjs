import {createServer} from 'node:http';
import {database} from './sqlite.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {statSync} from 'node:fs';
const DB=database();
// Isolated preview only. Never copy the private catalogue into the source tree.
const pairs=[
 ['Les Contemplations','Victor Hugo'],['Le Rouge et le Noir','Stendhal'],['Bel-Ami','Guy de Maupassant'],['Voyage au centre de la Terre','Jules Verne'],
 ['Les Misérables','Victor Hugo'],['Notre-Dame de Paris','Victor Hugo'],['Le Tour du monde en quatre-vingts jours','Jules Verne'],
 ['Le Crime de l’Orient-Express','Agatha Christie'],['La Peste','Albert Camus'],['L’Étranger','Albert Camus'],
 ['Poèmes saturniens','Paul Verlaine'],['Fêtes galantes','Paul Verlaine'],['Madame Bovary','Gustave Flaubert'],
 ['Les Mains libres','Paul Éluard et Man Ray'],['Capitale de la douleur','Paul Éluard'],['Le Petit Prince','Antoine de Saint-Exupéry'],
 ['La Princesse de Clèves','Madame de La Fayette'],['Le Horla','Guy de Maupassant']
];
const genres=['Poésie','Roman','Roman','Aventure','Roman','Roman','Aventure','Policier','Roman','Roman','Poésie','Poésie','Roman','Poésie','Poésie','Conte','Roman','Fantastique'];
const descriptions=['La mémoire et le deuil au fil des années.','Ambition et désir dans la société.','La presse, le pouvoir et la séduction.','Une expédition entre science et aventure.','Misère, justice et liberté.','Le désir, le peuple et la violence.','Un pari et un voyage.','Un meurtre durant un voyage.','La résistance à la mort et à la solitude.','La mort et le sentiment de l’absurde.','Le rêve et la mélancolie.','Les jeux de l’amour.','Le désir, le rêve et la désillusion.','Des dessins et des poèmes.','Un amour entre rêve et absence.','Un voyage de planète en planète.','Le désir et le doute.','Un double mystérieux et la solitude.'];
const sample={format:'my-library-8',goal:12,changes:[],log:[],books:pairs.map(([title,author],i)=>({id:String(i),title,author,genre:genres[i],summary:descriptions[i],favorite:i===0||i===6,rating:i===0?5:0,location:'Étagère '+(1+i%3),collection:'owned',status:i===0||i===2?'read':'unknown',page:0,pages:0,uncertain:i===1?'Titre à vérifier':''}))};
// Each preview uses a fresh in-memory database, while the browser keeps its previous cache.
DB.prepare('INSERT INTO trial_shelf(owner,revision,data,updated_at) VALUES(?,?,?,?)').bind('rc1:local-preview',Date.now(),JSON.stringify(sample),new Date().toISOString()).execute();
import {previewBucket} from './preview-bucket.mjs';
const BUCKET=previewBucket();
const server=createServer(async(req,res)=>{
 try{
  const path=resolve('dist/server/index.js');
  const worker=(await import(pathToFileURL(path).href+'?v='+statSync(path).mtimeMs)).default;
  const bytes=[];for await(const chunk of req)bytes.push(chunk);
  const local=new Request(new URL(req.url,req.headers.origin||'http://localhost'),{method:req.method,headers:{...req.headers,'oai-authenticated-user-id':'local-preview'},body:bytes.length?Buffer.concat(bytes):undefined});
  const result=await worker.fetch(local,{DB,BUCKET});
  res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500).end('Erreur de prévisualisation')}
});
const port=Number(process.env.PORT||process.argv.find((arg,i)=>process.argv[i-1]==='--port')||5173);
server.listen(port,'0.0.0.0',()=>console.log('Ready on port '+port));
