import assert from 'node:assert/strict'
import * as T from 'three'
import {carve,lift} from '../src/carve.js'

// A long batch, a rotated parent and repeated picks from the same shelf.
// Compare the pieces to a full search, including after external edits.
const v=(...p)=>new T.Vector3(...p),a=v(),c=v()
for(const indexed of [true,false]){
 const scene=new T.Scene(),room=new T.Group()
 room.position.set(-3,1,5);room.rotation.y=.79;scene.add(room)
 const g=new T.PlaneGeometry(9,2,150,6)
 const o=new T.Mesh(indexed?g:g.toNonIndexed());room.add(o)
 const geo=o.geometry,p=geo.attributes.position,ix=geo.index
 const at=i=>ix?ix.getX(i):i
 function pick(x,world,overlap=false){
  room.updateMatrixWorld(true)
  c.set(x,0,0)
  if(world)c.applyMatrix4(o.matrixWorld)
  const b=new T.Box3().setFromCenterAndSize(c,v(.54,1.12,1))
  const boxes=overlap?[b,b.clone().translate(v(.17,.06,0))]:[b]
  const wanted=[]
  for(let t=0;t<(ix||p).count;t+=3){
   const inside=box=>[0,1,2].every(k=>{
    a.fromBufferAttribute(p,at(t+k))
    return box.containsPoint(world?a.applyMatrix4(o.matrixWorld):a)
   })
   if(boxes.some(inside))for(let k=0;k<3;k++)wanted.push(...a.fromBufferAttribute(p,at(t+k)).toArray())
  }
  assert.ok(wanted.length)
  const root=world&&!overlap?lift(scene,b,{within:room}):carve(o,boxes,{world})
  assert.equal(root.children.length,1)
  const [piece]=root.children
  assert.deepEqual([...piece.geometry.attributes.position.array],wanted)
  assert.equal(root.userData.present(),true)
  geo.setDrawRange(0,0);assert.equal(root.userData.present(),false);geo.setDrawRange(0,Infinity)
 }
 pick(-4,true);pick(-2,true);pick(-1,true,true);pick(0,false);pick(.6,false,true)
 room.rotation.y=-.22;pick(1,true)
 // Move the bottom corner of an old triangle into the last pick box.
 const to=at(3*150*5+32*3)
 for(let k=0;k<3;k++){
  const i=3*150*5+32*3+k
  if(ix)ix.setX(i,at(i+200))
  else p.setXYZ(to+k,2.98+k*.005,.05*k,0)
 }
 ;(ix||p).needsUpdate=true
 pick(3,true)
}
console.log('Picks match a full scan across folds, transforms and overlapping boxes')
