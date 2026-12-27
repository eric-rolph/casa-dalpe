import * as T from 'three'
import {groups} from './bodies.js'

// A lid on its pot, a cup on its saucer, a split in the stack. Each has a seat
// it drops into. A seat can belong to something that is itself carried, and
// it lets go when that is tipped or dropped.
const V=(...a)=>new T.Vector3(...a),UP=V(0,1,0)
const LOOSE=groups(['loose'],['ground','loose','moving','foot','held']),SEEN=groups(['loose'],['foot']),GONE=groups(['held'],[])
export function riders(hands,world){
 const seats=[],p=V(),q=new T.Quaternion(),was=new WeakMap()
 // at: a point in the host's frame, or in the world without one.
 function seat(id,{host=null,at,turn=0,r=.16,takes,when,material,spill=.8,settled,slack=true}){
  const peg=hands.peg('seat '+id,host?host.root.localToWorld(at.clone()):at.clone(),{r,material:material||host?.material||'iron',takes,when,
   yaw:turn,hung(t){t.muted=null;t.sx=t.sz=t.svx=t.svz=0;ride(o,true);settled?.(t)}})
  const o={peg,host,at:at.clone(),turn,spill,slack,ry:0};peg.seat=o;seats.push(o);return peg
 }
 // Riding along, it can still be pointed at but pushes nothing.
 const quiet=(t,how)=>{if(!t.colliders?.length||t.muted===how)return;t.muted=how;for(const c of t.colliders)c.setCollisionGroups(how)}
 function ride(o,now){
  const t=o.peg.on;if(!t)return
  const h=o.host
  if(!h){if(now)place(t,o.peg.at,q.setFromAxisAngle(UP,o.turn+o.ry));return}
  p.copy(o.at).applyQuaternion(h.root.quaternion).add(h.root.position);o.peg.at.copy(p)
  q.setFromAxisAngle(UP,o.turn+o.ry).premultiply(h.root.quaternion)
  if(now||t.root.position.distanceToSquared(p)>1e-8||Math.abs(t.root.quaternion.dot(q))<.999999||o.lift)place(t,p,q)
 }
 const off=V()
 function place(t,at,turn){
  t.root.quaternion.copy(turn);t.root.position.copy(at).sub(off.copy(t.hang).applyQuaternion(turn));if(t.peg?.seat?.lift)t.root.position.y+=t.peg.seat.lift
  t.root.updateMatrixWorld(true)
  if(t.body){t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);hands.physics?.touch()}
 }
 function release(t){hands.unhang(t);quiet(t,LOOSE);if(t.body){t.body.wakeUp();hands.physics.awake.add(t);t.was=null}}
 world.rules.push(()=>{
  for(const o of seats){
   const t=o.peg.on;if(!t)continue
   if(t.body&&!t.ridden){t.ridden=true;t.body.setBodyType(hands.physics.R.RigidBodyType.KinematicPositionBased,true);ride(o,true)}
   const h=o.host;if(!h)continue
   if(!h.shown){if(h.gone!=null)release(t);continue}
   const up=1-2*(h.root.quaternion.x**2+h.root.quaternion.z**2)
   if(up<Math.cos(o.spill)&&!(h.grips?.(t))){release(t);continue}
   // In the hand, or in a basket that is in the hand, it must not catch the pointer.
   quiet(t,h.held||h.aboard?GONE:SEEN)
   ride(o,false)
   t.root.visible=t.shown&&h.root.visible&&!t.aside
  }
 })
 // Put something into a seat from script, with a small knock.
 function into(t,peg){t.muted=null;if(hands.held===t){hands.release(t);}hands.unhang(t);hands.hang(t,peg);t.held=t.carried=false;ride(peg.seat,true);hands.store(t);hands.shadow()}
 // Taken out by hand it is solid again.
 const free=t=>quiet(t,LOOSE)
 return {seat,into,release,ride,free}
}
