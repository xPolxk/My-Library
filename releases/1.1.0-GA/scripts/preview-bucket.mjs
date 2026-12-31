// Temporary object store for the offline test server. No production bindings.
export function previewBucket(){
 const values=new Map();
 return {
  async put(key,data,options){values.set(key,{data:data.slice(0),size:data.byteLength,...options})},
  async head(key){const v=values.get(key);return v?{size:v.size,customMetadata:v.customMetadata}:null},
  async get(key){const v=values.get(key);return v?{body:v.data.slice(0),size:v.size}:null}
 }
}
