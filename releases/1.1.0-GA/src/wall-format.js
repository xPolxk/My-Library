// The same bounded manifest is used by the browser and the private Worker.
const wallPartSize=3*1024*1024,wallLimit=50*1024*1024;
const wallHash=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
function wallMime(bytes){
 const head=String.fromCharCode(...new Uint8Array(bytes).subarray(0,16));
 if(/^GIF8[79]a/.test(head))return 'image/gif';
 if(head.startsWith('\x1a\x45\xdf\xa3'))return 'video/webm';
 if(head.startsWith('OggS'))return 'video/ogg';
 if(head.slice(4,8)==='ftyp')return head.slice(8,12)==='qt  '?'video/quicktime':'video/mp4';
 return ''
}
function validTrack(track){
 return track===null||!!(track&&Number.isInteger(track.size)&&track.size>0&&track.size<=wallLimit&&
  Array.isArray(track.parts)&&track.parts.length===Math.ceil(track.size/wallPartSize)&&track.parts.every(wallHash)&&
  ['image/gif','video/mp4','video/quicktime','video/ogg','video/webm'].includes(track.type)&&
  Number.isFinite(track.vis)&&track.vis>=0&&track.vis<=100&&Number.isFinite(track.blur)&&track.blur>=0&&track.blur<=36)
}
