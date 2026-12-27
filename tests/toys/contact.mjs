// Small, independent regressions. Each invocation owns one bench and no renderer.
// node tests/toys/contact.mjs heap | corner | push | sill | edge
import assert from 'node:assert/strict'
import {player,T} from './play.mjs'
import {listen} from './listen.mjs'
import {AT} from './room.js'
import {say as broom} from '../../src/works/sweep.js'

const V=(...p)=>new T.Vector3(...p)
const mode=process.argv[2]
assert.ok(['heap','corner','push','sill','edge'].includes(mode),'choose heap, corner, push, sill or edge')
const P=await player({settle:0,seed:mode==='corner'?13:3,...(mode==='heap'?{aspect:390/844,touch:true}:{})})
const {R}=P,B=R.toys.stones,calls=listen(()=>R.now)
if(mode==='heap'){
 // Include the two heaps that were already visible when the first was made.
 // A buried or moving stone does not count as a stable pile.
 let n=0,low=0
 const point=V()
 for(const b of B.bays)for(const o of b.heap){
  assert.ok(o.body.isFixed()||o.body.isSleeping(),'still moving at arrival '+o.id)
  for(const p of o.s.verts)low=Math.min(low,point.copy(p).applyMatrix4(o.mesh.matrixWorld).y)
  n++
 }
 assert.ok(B.bays.length>=3&&n>40)
 assert.ok(low>-.012,'stone below the floor '+low)
 console.log('resting',n,'deepest corner in mm',(-low*1000).toFixed(2))
}
if(mode==='corner'){
 // Top slab at the lateral extent of the heap. Check the matrices of the
 // actual hands after reaching, including the turn from stack to carry.
 P.wait(.5)
 const o=B.bay.heap.filter(c=>c.cap).sort((a,b)=>b.mesh.position.y-a.mesh.position.y)[0]
 assert.ok(o&&Math.abs(o.mesh.position.x-R.game.eye.x)>.85&&P.sees(o))
 const at=V(),goal=V(),m=new T.Matrix4(),was=o.mesh.position.y
 let worst=0,error=0,heldFrames=0
 P.to(o.mesh.position,.32)
 P.watch(()=>{
  for(const side of ['left','right']){
   const arm=R.hands[side]
   if(arm.on)worst=Math.max(worst,arm.bend)
   if(B.held!==o||o.phase!=='carry')continue
   assert.ok(arm.on&&B.want[side],'lost a hand on the turn')
   if(arm.u<1)continue
   arm.world(m)
   error=Math.max(error,at.setFromMatrixPosition(m).distanceTo(goal.setFromMatrixPosition(B.want[side].m)))
   heldFrames++
  }
 })
 P.tap(o.mesh.position)
 P.until(()=>B.held===o&&o.phase==='carry',3)
 P.wait(1)
 assert.ok(B.held===o&&o.mesh.position.y>was+.03&&heldFrames>=60)
 assert.ok(error<.001&&worst*57.3<106,'grip error '+error+', bend '+worst*57.3)
 // A lateral return is longer than a simple drop at the feet. Both
 // wrists follow that load until the loose world takes its weight.
 const previous=o.mesh.position.clone()
 let speed=0
 B.leave();assert.ok(o.down)
 P.watch(()=>{
  speed=Math.max(speed,previous.distanceTo(o.mesh.position)*60)
  previous.copy(o.mesh.position)
  if(!o.down)return
  for(const side of ['left','right']){
   const arm=R.hands[side]
   assert.ok(arm.on&&B.want[side],'let go on the way down')
   arm.world(m)
   error=Math.max(error,at.setFromMatrixPosition(m).distanceTo(goal.setFromMatrixPosition(B.want[side].m)))
  }
 })
 P.until(()=>!o.down,2)
 assert.ok(o.body&&o.where==='heap'&&!B.held)
 assert.ok(speed<4&&error<.001,'put down at '+speed+' m/s, hand error '+error)
 console.log('peak wrist degrees',(worst*57.3).toFixed(1),'grip error in mm',(error*1000).toFixed(3),'return m/s',speed.toFixed(2))
}
if(mode==='push'){
 P.wait(1)
 const o=P.seen()[0]
 P.tap(o.mesh.position)
 P.until(()=>B.held===o&&o.phase==='carry',3)
 assert.ok(B.held===o&&o.phase==='carry')
 P.wait(1)
 const miss=[.08,.06]
 P.to(miss,.1);P.wait(.1)
 assert.ok(!B.pick(R.ray(...miss)))
 const start=o.mesh.position.clone(),dir=R.ray(...miss).direction,delta=V()
 calls.length=0
 let forward=0
 P.tap(miss)
 P.watch(()=>{
  assert.ok(B.held===o&&B.want.left&&B.want.right,'lost the grip')
  forward=Math.max(forward,delta.subVectors(o.mesh.position,start).dot(dir))
 })
 P.wait(.6)
 assert.ok(calls.some(([,event,hz,gain])=>event==='breath'&&hz>=320&&hz<=420&&gain>0)&&forward>.01,'no directional response '+forward)
 assert.ok(o.mesh.position.distanceTo(start)<.006,'the push became a throw')
 console.log('forward in mm',(forward*1000).toFixed(1))
}
if(mode==='sill'){
 R.go('broom');P.wait(5)
 const S=R.toy,x=AT.broom
 S.refresh()
 for(const [i,l] of S.leaves.entries()){
  if(i>=30)Object.assign(l,{out:true,x,z:-2,y:-.16})
  else Object.assign(l,{x:x-.14+.28*(i*7%30)/30,z:-1.02+.16*(i*11%30)/30})
 }
 const from=V(x,0,-.5)
 P.to(from,.3);P.press(from);P.wait(.15);P.to(V(x,0,-1.3),.33)
 const atRelease=S.out
 // The impact and the lift can happen on different substeps of one frame.
 // Listen at the moment of contact, before the head comes back up.
 let hit=false
 const tone=broom.tone
 broom.tone=(hz,gain,...rest)=>{
  if(S.h.down&&S.h.sill&&S.h.z<=-1.02&&hz>=150&&hz<=176&&gain>0)hit=true
  tone(hz,gain,...rest)
 }
 try{P.up();P.wait(.6)}finally{broom.tone=tone}
 const gone=S.leaves.slice(0,30).filter(l=>l.out).length
 assert.ok(hit&&atRelease<24,'the push must finish under its own weight')
 assert.ok(gone>=24&&gone===S.out,'over the sill '+gone)
 console.log('leaves past the sill on release and after',atRelease,gone)
}
if(mode==='edge'){
 R.go('door');P.wait(.5)
 const D=R.toy,s=D.s
 Object.assign(s,{state:'hung',e:0,y:.014,a:1.1,w:0,back:0,in:1,shut:false})
 P.wait(1.5)
 const hit=P.press(D.leaf.localToWorld(V(.62,1.12,.030)))
 assert.equal(D.phase,'hung finger')
 assert.ok(Math.abs(hit.u-.62)<.005)
 let peak=0
 P.watch(()=>{peak=Math.max(peak,Math.abs(s.force))})
 P.wait(.55);P.up();P.watch(null)
 const start=s.a
 P.wait(1.5)
 assert.ok(peak>5&&peak<=22.01&&start-s.a>4/57.3,'finger must leave momentum')
 console.log('force in N',peak.toFixed(1),'coast in degrees',((start-s.a)*57.3).toFixed(1))
 const near=D.leaf.localToWorld(V(.92,1.12,.006))
 P.press(near);assert.equal(D.phase,'hung edge');P.up();P.wait(1.5)
}
