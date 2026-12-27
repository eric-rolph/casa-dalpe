import assert from 'node:assert/strict'
import {drawer} from './stub/day.mjs'
import {openStore} from '../src/store.js'
import {daily} from '../src/day/daily.js'
import {stones,closeTo,album,bearing} from '../src/day/prints.js'
import {icon,picture} from '../src/day/ink.js'

for(const [dx,dz,angle] of [[0,-1,0],[1,0,Math.PI/2],[-1,0,-Math.PI/2],[0,1,Math.PI]]){
 const b=bearing({x:0,z:0,yaw:0,pitch:0,y:0},[dx,1.55,dz])
 assert.ok(Math.abs(b.angle-angle)<1e-6)
 assert.equal(b.pitch,0)
}
assert.equal(stones.length,4)
for(const station of stones){
 assert.equal(closeTo(station),station)
 assert.equal(closeTo({...station,y:station.y+3}),null)
 assert.ok(station.to.every(Number.isFinite)&&station.lens>0)
 assert.ok(Math.abs(bearing({...station,yaw:station.angle,pitch:0},station.to).angle)<.001)
}
for(const s of ['book','camera','sound','quiet','sleep','gallery','compare','needle','pencil','download']){
 assert.ok(!icon(s==='compare'?'earlier':s).includes('undefined'))
}
assert.equal(new Set(['key','lamp','crate','hammer','seed','stove','visit'].map(picture)).size,7)

// Emulate ordinary IndexedDB requests, a refused transaction and a blocked
// database without baking photo bytes or object URLs into the house.
const db=new Map(),box=drawer()
const open=()=>{
 const r={}
 queueMicrotask(()=>{
  r.result={
   close(){},
   transaction(){
    const tx={objectStore:()=>({
     add(v,k){assert.ok(!db.has(k));db.set(k,v);queueMicrotask(()=>tx.oncomplete());return {result:k}},
     get(k){queueMicrotask(()=>tx.oncomplete());return {result:db.get(k)}}
    })}
    return tx
   }
  }
  r.onsuccess()
 })
 return r
}
const jpeg=i=>new Blob(['image test '+i],{type:'image/jpeg'})
const old=openStore({box}),a=album(daily(old),open)
for(const {id} of stones){
 await a.keep(jpeg(1),id,1,'autumn')
 assert.equal(a.pair(id)[1],null)
 await a.keep(jpeg(4),id,4,'autumn')
}
a.draw([2,4,5,8]);a.draw([1,4,5,1]);a.draw(null)
await assert.rejects(()=>a.keep(new Blob([]),'',1,'autumn'))
assert.equal(a.entries().length,8)
old.write();a.dispose()
assert.equal(box.m.size,1)
const raw=box.m.get('casa-dalpe.journey.1')
assert.ok(!raw.includes('image test')&&!raw.includes('blob:')&&raw.length<5000)
const copy=openStore({box});copy.load()
const b=album(daily(copy),open)
assert.deepEqual(b.lines(),[[2,4,5,8]])
for(const {id} of stones){
 const [first,last]=b.pair(id)
 assert.equal((await (await b.read(first)).text()),'image test 1')
 assert.equal((await (await b.read(last)).text()),'image test 4')
}
assert.equal(await b.read({key:'foreign/'+b.entries()[0].key}),null)
const fallback=album(daily(copy),()=>{throw Error('Denied')})
const extra=await fallback.keep(jpeg(8),'',8,'spring')
assert.ok(extra.temporary)
assert.equal(await (await fallback.read(extra)).text(),'image test 8')
copy.write()
assert.equal(box.m.get('casa-dalpe.journey.1'),raw)
const denied=album(daily(copy),()=>{const r={};queueMicrotask(()=>r.onblocked());return r})
assert.equal(await denied.read(b.entries()[2]),null)
b.dispose();fallback.dispose();denied.dispose()
console.log('PASS four fixed perspectives, bearings, two returns, original images, pencil, private and denied storage')
