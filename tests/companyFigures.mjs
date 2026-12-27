// Optional merged-art check. No renderer, network, WebP decoding or model
// construction here. Exercise craft's loader, rig, motion and disposal.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {figure,cast} from '../src/day/figures.js'
import {ids} from '../src/day/companyLife.js'
import {layout} from '../src/day/companyYard.js'
import {assembly} from './companyFixture.mjs'
assert.deepEqual(new Set(cast),new Set(ids))
const assets=resolve(process.argv[2]||fileURLToPath(new URL('../public/assets/',import.meta.url)))
const globals=['fetch','createImageBitmap','CASA_ART'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])
globalThis.CASA_ART=undefined
globalThis.fetch=async path=>{
 assert.match(path,/^\.\/assets\/day-figure-[a-z]+\.(?:glb|webp)$/)
 const data=readFileSync(resolve(assets,path.slice(9)))
 return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)}
}
globalThis.createImageBitmap=async blob=>{assert(blob.size>0);return {close(){}}}
try{
 const rigs=[],pending=[]
 const a=assembly(null,(game,id)=>{
  const req=figure(game,id)
  pending.push(req);req.then(r=>rigs.push(r),()=>{})
  return req
 })
 const l=layout(a.store.plan)
 await a.go('sheet');await Promise.all(pending);await a.flush()
 const teresa=rigs[0]
 a.part.tick(.08)
 const gait=teresa.report()
 assert.equal(gait.action,'walk')
 assert(gait.ankles.flat().every(Number.isFinite))
 await a.walkIn()
 assert.equal(teresa.report().action,'greet')
 await a.go('hello.teresa');await a.go('gift.teresa');await a.walkIn()
 for(let j=0;j<18;j++)a.part.tick(.06)
 const eat=teresa.report()
 assert(eat.seated&&eat.seat>.95)
 assert.equal(eat.action,'eat')
 assert(Math.abs(eat.pelvis[1]-l.B-.125)<.05)
 assert(Math.abs(eat.pelvis[2]-l.z)<.22)
 await a.go('row');await a.walkIn()
 for(let j=0;j<16;j++)a.part.tick(.06)
 const work=teresa.report()
 assert.equal(work.action,'work')
 assert(!work.seated)
 assert(work.palms.flat().every(Number.isFinite))
 const desk=l.work(0)
 const target=[desk[0]-.088,l.F+.113,l.z+.644]
 const distance=p=>Math.hypot(...p.map((n,i)=>n-target[i]))
 const error=Math.min(...work.palms.map(distance))
 assert(error<.055,'Hand too far above the row, '+error+' m')
 await a.go('row');await a.walkIn()
 await a.go('bag');await a.walkIn()
 assert(teresa.report().disposed)
 a.close()
 // Reach the seated offer through ordinary visits on the journey calendar.
 const b=assembly(null,(game,id)=>{
  const req=figure(game,id)
  pending.push(req);req.then(r=>rigs.push(r),()=>{})
  return req
 })
 let contact
 for(let day=1;day<=30;day++){
  await Promise.all(pending)
  await b.walkIn()
  if(b.rep().walkers.some(w=>w.id==='viola')){
   await b.go('hello.viola')
   if(b.hands.get('co.gift.viola'))await b.go('gift.viola')
   await b.walkIn()
   if(b.hands.get('co.mark'))await b.go('mark')
   await b.go('bench')
   if(b.hands.get('co.hang'))await b.go('hang')
   if(b.hands.get('co.loop')){
    await b.go('loop')
    for(let j=0;j<28;j++)b.part.tick(.05)
    const pose=rigs.find(r=>r.report().id==='viola'&&!r.report().disposed).report()
    assert(pose.seated&&pose.action==='offer')
    const palm=b.rep().at['co.palm']
    contact=Math.min(...pose.palms.map(p=>Math.hypot(...p.map((n,i)=>n-palm[i]))))
    assert(!b.rep().pair)
    break
   }
   await b.go('cup.viola')
  }
  await b.night()
 }
 b.close()
 assert(rigs.every(r=>r.report().disposed))
 console.log('Distance to field and seated palm targets in metres',error,contact)
 assert(contact<.096)
 console.log('Craft figures passed through the beech path, bench, work and walk home')
}finally{
 for(const [k,d] of globals)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]
}
