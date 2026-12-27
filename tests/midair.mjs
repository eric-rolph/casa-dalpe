// node tests/midair.mjs     the camp: what was kept in the middle of a fall comes down
// A page that ends without a word can leave a thing written down where a hand
// had it. It must not hang there at the next visit, and what lay must not stir.
import assert from 'node:assert/strict'
import {dom} from './stub/dom.mjs'
dom()
const w=await import('./stub/world.mjs')
const T=await import('./stub/blind.mjs'),{reach}=await import('../src/reach.js')
await import('../src/physicsEntry.js');await window.CASA_PHYSICS
const k=w.kit(),up=[0,0,0,1]
k.state.things={'cup in the air':[.6,1.2,.4,...up],'cup on the grass':[-.6,.045,.4,...up],'cup on the box':[w.BOX.x-.3,w.BOX.h+.045,w.BOX.z,...up]}
const hands=reach(k),cup=id=>{
 const root=new T.Group();root.add(new T.Mesh(new T.CylinderGeometry(.04,.035,.09,20),new T.MeshStandardMaterial()));k.game.scene.add(root)
 return hands.loose(id,root,{material:'ceramic',mass:.28,shape:R=>[R.ColliderDesc.cylinder(.045,.0375)]})
}
const cups=Object.keys(k.state.things).map(cup);let time=0
hands.sync?.()
for(let i=0;i<600;i++){hands.tick(1/60,time+=1/60,true,{});if(i<240)await new Promise(setImmediate)}
const [air,grass,box]=cups.map(t=>t.root.position)
assert(air.y<.06,'the cup hangs at '+air.y.toFixed(2)+' m')
assert(Math.abs(grass.y-.045)<.002&&Math.abs(grass.x+.6)<.002,'the cup on the grass stirs')
assert(Math.abs(box.y-w.BOX.h-.045)<.002,'the cup on the box stirs')
// It is written down where it lies now.
assert(Math.abs(k.state.things['cup in the air'][1]-air.y)<.003)
console.log('PASS what was kept in mid-air comes down, the rest lies still')
