// Exercise craft's actual loader, skeleton and motions with local files.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {Vector3} from 'three'
import {figure} from '../src/day/figures.js'
import {assembly} from './companyFixture.mjs'
import {build,refresh,hinge,walker} from './companyHomeFixture.mjs'

const dir=resolve(process.argv[2]||fileURLToPath(new URL('../public/assets/',import.meta.url)))
const old=['fetch','createImageBitmap','CASA_ART'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])
globalThis.CASA_ART=undefined
globalThis.fetch=async path=>{
 assert.match(path,/^\.\/assets\/day-figure-[a-z]+\.(?:glb|webp)$/)
 const data=readFileSync(resolve(dir,path.slice(9)))
 return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)}
}
globalThis.createImageBitmap=async b=>{assert(b.size>0);return {close(){}}}
try{
 for(const [id,room] of [['teresa','F.up'],['boubacar','F.up'],['boubacar','S.view']]){
  let rig,request,real,last
  const a=assembly(null,(game,n)=>{
   real=game
   request=figure(game,n).then(f=>{
    rig=f
    return {root:f.root,dispose:f.dispose,report:f.report,tick(dt,o){
     f.tick(dt,o)
     if(o.action==='work')last=o.hand.slice()
    }}
   })
   return request
  })
  build(a.store,room);await refresh(a)
  const sole=room==='S.view',gate=hinge(a,sole?'S.in.door':'F.pass.door',0)
  if(id!=='teresa')a.daily.emit('invited',{id,at:[8.99,1.96]})
  else await a.go('cover')
  await a.flush();await request;await a.walkIn()
  await a.go('hello.'+id)
  if(id!=='teresa')await a.go('cover')
  const place=a.rep().supper
  a.camera.position.fromArray(place.at);a.camera.position.y+=.88;a.camera.position.z+=.81
  // Sample the tops of both the near and distant skins. No camera
  // buffers, image decoding, skin construction or rendering are needed.
  const top=[],point=new Vector3()
  rig.root.traverse(mesh=>{
   if(!mesh.isSkinnedMesh||mesh.userData.level===1)return
   const p=mesh.geometry.attributes.position
   let k=0
   for(let n=1;n<p.count;n++)if(p.getY(n)>p.getY(k))k=n
   for(let n=0;n<p.count;n++)if(p.getY(n)>p.getY(k)-.067&&p.getY(n)>1.4)top.push({mesh,k:n})
  })
  assert(top.length)
  let clearance=Infinity,checks=0
  const walk=out=>{
   let held=0
   for(let n=0;n<1200;n++){
    a.part.tick(.035)
    const w=walker(a,id)
    if(out?!w:w?.here){assert.equal(held,25);return}
    assert(!w.error,JSON.stringify(w))
    if(w.waiting){
     assert.equal(w.waiting,sole?'S.in.door':'F.pass.door')
     if(++held===25)gate.set(1.59)
    }
    const lid=a.walk.ways.lid(...w.at)
    const atDoor=sole?Math.abs(w.at[0]-.275)<.86&&Math.abs(w.at[2]+1.55)<.55:
     Math.abs(w.at[0]+2.975)<.86&&Math.abs(w.at[2]+3.75)<.55
    if(lid-w.at[1]<1.81||atDoor||Math.abs(w.at[2]+5.425)<.78&&w.at[0]>0){
     const pouch=rig.root.getObjectByName('co.satchel.'+id)
     assert(pouch?.visible)
     pouch.getWorldPosition(point)
     assert(rig.report().palms.some(p=>point.distanceTo(new Vector3(...p))<.001))
     checks++
     const r=rig.report()
     assert(r.ankles.flat().every(Number.isFinite))
     rig.root.updateMatrixWorld(true)
     for(const {mesh,k} of top){
      mesh.getVertexPosition(k,point);mesh.localToWorld(point)
      const y=a.walk.ways.lid(point.x,w.at[1],point.z)
      assert(y>point.y,'crown '+id+' '+(y-point.y)+' '+mesh.name+' at '+w.at)
      clearance=Math.min(clearance,y-point.y)
     }
    }
   }
   assert.fail('detour '+id)
  }
  walk(false)
  assert.equal(rig.report().action,'offer')
  await a.go('gift.'+id);await a.go('meal')
  for(let i=0;i<22;i++)a.part.tick(.04)
  assert(!rig.report().seated&&rig.report().action==='eat')
  await a.go('nuts')
  for(let i=0;i<22;i++)a.part.tick(.04)
  assert.equal(rig.report().action,'work')
  const error=Math.min(...rig.report().palms.map(p=>Math.hypot(...p.map((u,i)=>u-last[i]))))
  assert(error<.065,'grip '+id+' '+error)
  await a.go('finish')
  for(let i=0;i<20;i++)a.part.tick(.04)
  assert.equal(rig.report().action,'rest')
  assert.equal(a.rep().pair,null)
  const eye=a.camera.clone()
  a.camera.position.set(86,12,-18)
  real.tandem={camera:eye}
  a.part.tick(.05)
  assert(rig.root.visible)
  a.camera.position.copy(eye.position)
  gate.set(0);await a.go('satchel');walk(true)
  assert(checks>12&&Number.isFinite(clearance))
  assert(rig.report().disposed)
  gate.off();a.close()
  console.log(id,room,{checks,clearance,error})
 }
}finally{
 for(const [k,v] of old)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]
}
