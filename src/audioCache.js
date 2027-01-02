// Deduplicate concurrent/repeated MP3 fetches across sound subsystems.
// Each caller receives a fresh copy because decodeAudioData detaches buffers.
const cache=new Map()
export function fetchAudio(url){
 let p=cache.get(url)
 if(!p){
  p=fetch(url).then(r=>{
   if(!r.ok)throw Error(r.status)
   return r.arrayBuffer()
  }).catch(err=>{cache.delete(url);throw err})
  cache.set(url,p)
 }
 return p.then(b=>b.slice(0))
}
