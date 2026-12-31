// The same complete source files run in the page, the ranking worker and
// the private connector. The build never slices source code between symbols.
export const rankSource=read=>[read('identity.js'),read('scoring.js')].join('\n');
export function makeWorker(read){
 return [
  rankSource(read),
  'let referencesRC;',
  'self.onmessage=({data})=>{referencesRC=data.refs;const rows=makeRecommendations(data.own,data.hidden);for(const b of rows)b.searchRC=norm([b.title,b.author,b.genre].join(" "));self.postMessage(rows)}'
 ].join('\n')
}
