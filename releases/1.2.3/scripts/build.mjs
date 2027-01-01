import {createHash} from 'node:crypto';
import {readdirSync,readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs';
import {Script} from 'node:vm';
const source=name=>read('src/'+name,'utf8');
import {makeWorker,rankSource} from './rank-build.mjs';
const icons=['icon-192.png','icon-512.png'];
// Keep the initial document light. The PWA still stores the scanner and journal offline.
const separated={};
function splitResources(html){
 const scanner=html.match(/<script>(\/\*! @zxing\/library[\s\S]*?)<\/script>/);
 if(!scanner)throw Error('Missing barcode reader');
 separated['/barcode-rc5.js']=['text/javascript; charset=utf-8',scanner[1]];
 return html.replace(scanner[0],'')
}
// Keep the originals binary so editing a release number cannot change image data.
// A different image always gets a different URL, even under an older service worker.
function addScenes(html,connected){
 for(const file of ['wall-wide.webp','wall-tall.webp','journal.jpeg']){
  const data=read('src/'+file),[stem,ext]=file.split('.');
  const mime='image/'+ext,raw=data.toString('base64');
  const name=stem+'-'+createHash('sha256').update(data).digest('hex').slice(0,12)+'.'+ext;
  const marker='url("./'+file+'")';
  if(!html.includes(marker))throw Error('Missing artwork reference '+file);
  if(connected)separated['/'+name]=[mime,raw,true];
  html=html.replaceAll(marker,()=> 'url("'+(connected?'./'+name:'data:'+mime+';base64,'+raw)+'")')
 }
 return html
}
// Large manga covers are only fetched by the viewer, not precached with the shell.
const largeAssets={};
function mangaArt(connected){
 const paths={};
 for(const file of readdirSync('src/manga-large').sort()){
  if(!/^\d+\.webp$/.test(file))continue;
  const raw=read('src/manga-large/'+file);
  const url='/cover-large-'+createHash('sha256').update(raw).digest('hex').slice(0,16)+'.webp';
  const data=raw.toString('base64');
  if(connected)largeAssets[url]=['image/webp',data,true];
  paths[parseInt(file,10)-1]=connected?'.'+url:'data:image/webp;base64,'+data
 }
 return JSON.stringify(paths)
}
function render(connected){
 const story=source('story-search.js')+'\n'+source('story-ui.js');
 new Script(story);
 const storyFile='/story-'+createHash('sha256').update(story).digest('hex').slice(0,12)+'.js';
 if(connected)separated[storyFile]=['text/javascript; charset=utf-8',story];
 const storyTag=connected?'<script defer src=".'+storyFile+'"></script>':'<script>'+story+'</script>';
 const ambience=['transitions.js','motion-wall.js','ambient.js','ink-nav.js','fold-nav.js'].map(source).join('\n');
 const ambientCss=['fonts.css','ambient.css','transitions.css','studio.css','manga.css'].map(source).join('\n');
 new Script(ambience);
 const route=(name,extension,body,type)=>{
  const path='/'+name+'-'+createHash('sha256').update(body).digest('hex').slice(0,12)+extension;
  if(connected)separated[path]=[type+'; charset=utf-8',body];
  return '.'+path
 };
 const js=route('ambience','.js',ambience,'text/javascript'),css=route('ambience','.css',ambientCss,'text/css');
 const ambientScripts=connected?'<script defer src="'+js+'"></script>':'<script>'+ambience+'</script>';
 const cssTag=connected?'<link rel="stylesheet" href="'+css+'">':'<style>'+ambientCss+'</style>';
 const catalog=kind=>JSON.stringify(connected?route(kind,'.json',source(kind+'.json'),'application/json'):'');
 const map={
  IDENTITY_JS:source('identity.js'),
  CATALOG_DATA:source('catalog-data.js').replace('__DISCOVERY_URL__',catalog('discover')).replace('__EDITIONS_URL__',catalog('editions'))+'\n'+source('edition-help.js')
   .replace('__PASTEL_DATA__',()=>source('pastel.json')).replace('__PASTEL_TILES__',()=>connected?'[]':source('pastel-art.json'))
   .replace('__PASTEL_URL__',catalog('pastel-art'))
   .replace('__MANGA_EDITION_DATA__',()=>source('manga-editions.json'))+'\n'+source('manga-search.js'),
  AMBIENT_CSS:cssTag,
  AMBIENT_SCRIPT:ambientScripts,
  STORY_SCRIPT:storyTag,
  LITERARY_JS:source('literary.js'),
  CONVERSATION_JS:source('conversation.js'),
  ASSISTANT_WEB_JS:source('assistant-web.js'),
  BIBLIOGRAPHY_JS:source('bibliography.js'),
  DIALOGS_JS:source('dialogs.js'),
  SOUL_JS:source('soul-model.js')+'\n'+source('soul.js'),
  ILLUSTRATION_JS:source('illustration.js').replace('__EDITION_CODES__',()=>connected?'{}':source('editions.json')),
  JOURNAL_JS:source('journal.js')+'\n'+source('manga.js'),
  RANK_JS:source('ranking.js'),
  ACCESS_HTML:source('access.html'),
  ACCESS_JS:source('access.js'),
  RAIL_JS:source('rail.js'),
  RECOMMEND_JS:source('recommend.js').replace('__SUGGESTIONS__',()=>connected?'[]':source('discover.json').replaceAll('<','\\u003c'))+'\n'+source('scoring.js'),
  STUDIO_HTML:source('studio.html'),
  STUDIO_JS:source('studio.js')+'\n'+source('tone.js'),
  TREE_JS:source('tree.js'),
  JACKETS_JS:source('jackets.js').replace('__MANGA_LARGE__',()=>mangaArt(connected)),
  INSTALL_JS:source('install.js')+'\n'+source('recovery.js')+'\n'+source('resume.js'),
  CACHE_JS:source('cache.js')+'\n'+source('startup.js'),
  FEATURES_JS:source('features.js'),
  PREFS_JS:source('wall-format.js')+'\n'+source('wall-parts.js')+'\n'+source('wall-transfer.js')+'\n'+source('preferences.js'),
  ADVISOR_JS:source('advisor.js'),
  SHELF_JS:source('sync-loop.js')+'\n'+source('shelf.js').replace('__SYNC__',String(connected)).replace('__PRIORITY__',()=>source('priority.js')+'\n'+source('reconcile.js')),
  CATALOGUE_JS:source('catalogue.js'),
  BOOKS_JS:source('books.js'),
  TRIAL_CSS:source('trial.css')+'\n'+source('beta8.css')+'\n'+source('rc.css')+'\n'+source('next.css')+'\n'+source('journal.css')+'\n'+source('soul.css')+'\n'+source('bibliography.css')+'\n'+source('assistant.css'),
  DATA_HTML:source('data.html'),
  LOGIN_LABEL:connected?'Mon espace privé':'Sur cet appareil',
  ENTER_LABEL:connected?'Se connecter':'Ouvrir le test'
 };
 let s=source('index.html').replace(/__([A-Z_]+)__/g,(match,name)=>map[name]??match);
 if(!connected)s=s.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\s*/g,'').replace('./icon-192.png','data:image/png;base64,'+read('src/icon-192.png').toString('base64'));
 const unresolved=s.match(/__[A-Z_]{3,}__/g);
 if(unresolved)throw Error('Unresolved build inputs '+unresolved.join(', '));
 for(const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1]);
 if(!connected)s=s.replaceAll('./plates-rc5.webp','data:image/webp;base64,'+read('src/plates.webp').toString('base64'));
 return addScenes(connected?splitResources(s):s,connected);
}
const connectedPage=render(true);
const assets={
 '/plates-rc5.webp':['image/webp',read('src/plates.webp').toString('base64'),true],
 '/rank-rc5.js':['text/javascript; charset=utf-8',makeWorker(source)],
 '/index.html':['text/html; charset=utf-8',connectedPage],
 '/manifest.webmanifest':['application/manifest+json',source('manifest.webmanifest')],
 ...separated,...largeAssets
};
for(const name of icons)assets['/'+name]=['image/png',read('src/'+name).toString('base64'),true];
const template=source('sw.js');
const buildID=createHash('sha256').update(template).update(JSON.stringify(assets)).digest('hex').slice(0,12);
assets['/sw.js']=['text/javascript; charset=utf-8',template.replace('__BUILD_ID__',buildID)
 .replace('/*extra*/',()=>Object.keys(separated).map(n=>JSON.stringify('.'+n)+',').join(''))];
mkdirSync('worker',{recursive:true});
const connector=[rankSource(source),'const referencesRC='+source('discover.json')+';',source('literary.js'),read('worker/library-tool.js','utf8')].join('\n');
write('worker/index.js',connector+'\nconst resources='+JSON.stringify(assets)+';\n'+source('wall-format.js')+'\n'+read('worker/media.js','utf8')+'\n'+read('worker/handler.js','utf8'));
if(process.argv[2])write(process.argv[2],render(false));
