import {place,pictures} from '../places.js'

// These are sight lines from an old photograph, not destinations for the
// walker. Moving the little camera must never move the player.
export const stones=Object.entries(pictures).map(([id,{to,lens}])=>{
 const p=place(id),angle=Math.atan2(p.x-to[0],p.z-to[2])
 return {id,x:p.x,y:p.y,z:p.z,angle,to,lens,r:id.startsWith('corner')?.96:1.76}
})
export function closeTo(p){
 let match=null,d=Infinity
 for(const s of stones){
  const x=p.x-s.x,z=p.z-s.z,n=x*x+z*z
  if(n<s.r*s.r&&n<d&&Math.abs(p.y-s.y)<1.05){match=s;d=n}
 }
 return match
}
export const bearing=(p,[x,y,z])=>{
 const dx=x-p.x,dz=z-p.z,h=Math.hypot(dx,dz),dy=y-(p.y+1.55),a=p.yaw-Math.atan2(-dx,-dz)
 return {angle:Math.atan2(Math.sin(a),Math.cos(a)),pitch:Math.atan2(dy,h)-p.pitch,range:h}
}

// Records contain only one journey's own image keys. Pictures stay outside
// the working save. Losing the photo store cannot make a house unloadable.
export function album(daily,open=()=>indexedDB.open('casa-dalpe-prints',1)){
 const state=daily.book('prints',{album:'',index:[],lines:[]}),memory=new Map()
 if(!Array.isArray(state.index))state.index=[]
 if(!Array.isArray(state.lines))state.lines=[]
 const serial=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
 let connection,closed=false
 function db(){
  if(connection)return connection
  const mine=connection=new Promise((ok,no)=>{
   const r=open()
   r.onupgradeneeded=()=>r.result.createObjectStore('photos')
   r.onblocked=()=>no(Error('Photo storage busy'))
   r.onerror=()=>no(r.error)
   r.onsuccess=()=>{
    if(closed){r.result.close();return no(Error('Closed'))}
    r.result.onversionchange=()=>{r.result.close();connection=null}
    ok(r.result)
   }
  })
  // A door that stuck once is tried again with the next photograph.
  mine.catch(()=>{if(connection===mine)connection=null})
  return mine
 }
 const access=async(key,blob)=>{
  const database=await db()
  return new Promise((ok,no)=>{
   const tx=database.transaction('photos',blob?'readwrite':'readonly'),box=tx.objectStore('photos')
   const r=blob?box.add(blob,key):box.get(key)
   tx.oncomplete=()=>ok(r.result)
   tx.onabort=()=>no(tx.error)
  })
 }
 const mine=k=>typeof k==='string'&&typeof state.album==='string'&&state.album&&k.startsWith(state.album+'/')
 const entries=()=>[...state.index.filter(x=>x&&mine(x.key)),...memory.values()].sort((a,b)=>a.time-b.time)
 function pair(view){
  const items=entries().filter(p=>p.view===view)
  return [items[0],items.length>1?items.at(-1):null]
 }
 async function keep(blob,view,day,season){
  if(!(blob instanceof Blob)||!blob.size||!blob.type.startsWith('image/'))throw Error('Empty photograph')
  if(typeof state.album!=='string'||!state.album)state.album=serial()
  const p={key:state.album+'/'+serial(),view,day,season,time:Date.now()}
  try{await access(p.key,blob)}
  catch{memory.set(p.key,{...p,temporary:true,blob});return memory.get(p.key)}
  state.index.push(p)
  daily.save()
  return p
 }
 async function read(p){
  if(!mine(p?.key))return null
  if(memory.has(p.key))return memory.get(p.key).blob
  try{
   const b=await access(p.key)
   return b instanceof Blob&&/^image\/(jpeg|png|webp)$/.test(b.type)?b:null
  }catch{return null}
 }
 const lines=()=>state.lines.filter(line=>Array.isArray(line)&&line.length>1&&line.length<=2048&&line.length%2===0&&line.every(x=>Number.isInteger(x)&&x>=0&&x<=2048))
 function draw(line){
  if(line===null)state.lines.pop()
  else if(state.lines.length<128&&line.length>1)state.lines.push(line.slice(0,2048))
  else return false
  daily.save()
  return true
 }
 const dispose=()=>{closed=true;memory.clear();connection?.then(d=>d.close()).catch(()=>{})}
 return {entries,read,keep,pair,draw,lines,dispose}
}
