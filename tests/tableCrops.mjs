// node tests/tableCrops.mjs — a small, isolated collision query. No game.
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {house} from './tableFixture.mjs'
import * as T from 'three'
import {ground} from '../src/site.js'
import {seeds,crocks} from '../src/day/tableRecipes.js'

await R.init()
const h=house(),w=new R.World({x:0,y:-9.81,z:0})
const leaves=[]
try{
 for(let i=0;i<6;i++){
  const t=h.handles.get('ta.row.'+i),p=t.root.position
  const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y,p.z))
  t.colliders=t.shape(R,t).map(d=>w.createCollider(d,body))
  assert.equal(t.colliders.length,2)
  assert(!t.colliders[0].isSensor())
  assert(t.colliders[1].isSensor());leaves.push(t.colliders[1])
 }
 // Real support geometry plus the shapes in day/holding. Run them
 // only here, no full world, falling bodies, viewer or time loop.
 const surface=h.game.scene.getObjectByName('ta.supports'),g=surface.geometry
 assert(surface.userData.solid)
 w.createCollider(R.ColliderDesc.trimesh(g.attributes.position.array,Uint32Array.from(g.index.array)))
 const owners=new Map()
 for(const t of h.handles.values()){
  if(!t.colliders){
   const q=t.box.getSize(new T.Vector3()).multiplyScalar(.5),p=t.root.position
   assert(['box','can'].includes(t.shape))
   const desc=t.shape==='box'?R.ColliderDesc.cuboid(q.x,q.y,q.z):R.ColliderDesc.cylinder(q.y,Math.max(q.x,q.z))
   t.colliders=[w.createCollider(desc.setTranslation(p.x,p.y,p.z))]
  }
  for(const c of t.colliders)owners.set(c.handle,t)
 }
 w.step()
 const {at,targets}=h.report()
 const seen=new Set()
 let contacts=0
 function aim(name,target,x,z,slot=0){
  const p=new T.Vector3(x,ground(x,z)+1.58,z),dir=new T.Vector3(...at[target]).sub(p).normalize()
  const ray=new R.Ray(p,dir),hit=w.castRay(ray,2.75,false)
  const t=owners.get(hit?.collider.handle)
  assert.equal(t?.id,'ta.'+name,'first solid at '+target)
  const pos=ray.pointAt(hit.timeOfImpact),entry=targets.find(o=>o.id===t.id)
  if(entry.slots>1){
   const axis=entry.axis,k=axis==='z'?2:0
   const along=(pos[axis]-entry.at[k])/entry.size[k]+.5
   assert.equal(Math.floor(along*entry.slots),slot,target)
  }
  seen.add(t.id);contacts++
  return {thing:t,point:pos,distance:hit.timeOfImpact,by:2}
 }
 for(const id of ['pan','board','towel','spoon','eat','share','pass','wood','handle','shade','invite','parcel']){
  aim(id,id,at[id][0],-.18)
 }
 aim('guest','guest',8.99,2.78)
 for(let i=0;i<6;i++){
  const id='row.'+i
  aim(id,id,at[id][0],0)
  aim('harvest','harvest.'+i,at['harvest.'+i][0],-.18,i)
 }
 aim('can','can',11.62,1.74)
 aim('cover.0','cover.0',10.88,-2.1);aim('cover.1','cover.1',10.48,2.1)
 for(let i=0;i<seeds.length;i++){
  const key=seeds[i],hit=aim('starts.'+Math.floor(i/6),'seed.'+key,11.65,0,i%6)
  assert(h.game.table.cooperate(hit));assert.equal(h.report().seed,key)
 }
 for(let i=0;i<crocks.length;i++){
  const key=crocks[i],label='crock.'+key
  const hit=aim('crocks.'+Math.floor(i/6),label,at[label][0],-.18,i%6)
  assert(h.game.table.cooperate(hit));assert.deepEqual(h.report().board,[key])
  assert(h.tap('towel'))
 }
 assert.equal(seen.size,targets.length)
 assert.equal(contacts,targets.reduce((n,t)=>n+t.slots,0))
 console.log('tableCrops:',contacts,'first contacts across',seen.size,'controls OK')
 const leaf=leaves[0],pt=h.report().at['row.0']
 const hit=()=>{
  const ray=new R.Ray({x:pt[0],y:pt[1]+.38,z:0},{x:0,y:0,z:-1})
  return w.castRay(ray,2,true)?.collider.handle
 }
 assert.equal(hit(),leaf.handle)
 assert(h.tap('row.0'))
 w.step()
 assert.equal(hit(),undefined)
 assert(h.tap('starts.0','seed.tomato'))
 assert(h.tap('row.0'))
 assert(h.tap('row.0'))
 w.step();assert.equal(hit(),undefined)
 h.journey.night();h.frame();w.step()
 assert.equal(hit(),leaf.handle)
 for(const k of seeds){
  const p=h.report().rows[0]
  if(p.seed){assert.equal(p.phase,'ripe');assert(h.tap('row.0'))}
  const n=seeds.indexOf(k)
  assert(h.tap('starts.'+Math.floor(n/6),'seed.'+k))
  assert(h.tap('row.0'));assert.equal(h.report().rows[0].seed,k)
  for(let i=0;i<4;i++){h.journey.night();h.frame()}
  w.step()
  assert.equal(h.report().rows[0].phase,'ripe')
  assert(leaf.halfExtents().y>.05,k)
 }
 console.log('tableCrops: ripe/empty/sprouting canopy contacts and 18 plant cycles OK')
}finally{w.free();h.close()}
