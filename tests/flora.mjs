import assert from 'node:assert/strict'
import * as T from 'three'
import {wildPatch} from '../src/woodland.js'
import {fresh,climate,harvest} from '../src/life.js'
import {gatheringSites} from '../src/landscape.js'
const scene=new T.Scene(),s=fresh()
const patches=gatheringSites.map(([x,z],i)=>wildPatch(scene,i,x,z))
let count=0,gestures=0
for(let season=0;season<4;season++){
 s.day=8*season
 const sky=climate(s)
 for(const [i,patch] of patches.entries()){
  patch.sync(s,sky)
  assert.equal(patch.name,harvest[season][i])
  assert(patch.parts.length===6||patch.parts.length===4)
  for(const o of patch.parts){
   assert(o.picked.geometry.index.count>0)
   assert(o.grip.distanceTo(o.base)<1.31,patch.name)
   gestures++
  }
  const box=new T.Box3().setFromObject(patch.yielding)
  const size=box.getSize(new T.Vector3())
  assert(size.x>0&&size.y>0&&size.z>0&&size.x<1.8,patch.name)
  let triangles=0
  for(const p of [patch.growth,patch.yielding])p.traverse(m=>{
   if(!m.isMesh)return
   for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite),patch.name)
   const pos=m.geometry.attributes.position
   for(const k of m.geometry.index.array)assert(k<pos.count,patch.name)
   triangles+=m.geometry.index.count/3
  })
  s.harvest[i]=s.day
  patch.sync(s,sky)
  assert(!patch.yielding.visible&&patch.growth.visible&&!patch.nectar.length)
  console.log(patch.name,triangles,Math.round(size.y*100)+' cm')
  count++
 }
}
console.log('PASS',count,'sites and',gestures,'harvestable groups')
