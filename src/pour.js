import * as T from 'three'

// The drawing beside E, the hand that tips and the liquid that falls all ask
// here, so that none of them promises what another cannot do.
const {clamp,lerp}=T.MathUtils,UP=new T.Vector3(0,1,0),spot=new T.Vector3()
// 0 for a cup, 1 for a pail.
export const broad=v=>clamp((v.radius-.09)*10,0,1)
// Height of the lip over the spot, and how far the liquid flies forward for
// every metre it falls.
export const drop=(v,into)=>v.rose?.34:.13+broad(v)*(into?.07:.30)
export const flight=v=>v.rose?.333:lerp(.09,.42,broad(v))
// What is meant when something is pointed at: the mouth of a cup, or the spot.
export const aimed=hit=>{const v=hit?.thing?.vessel;return v?spot.set(v.centre[0],v.rim,v.centre[1]).applyMatrix4(hit.thing.root.matrixWorld):hit?.point?spot.copy(hit.point):null}
// The lip can be brought over it with an arm and a lean, and it lies below the
// eye. A pail is tipped from higher up, so it gets a little farther on the ground.
// The spout of a watering can goes on where the arm ends.
export const within=(eye,hit,v)=>{const p=aimed(hit);return !!p&&p.y<eye.y-.12&&Math.hypot(p.x-eye.x,p.y+drop(v,!!hit.thing?.vessel)-eye.y,p.z-eye.z)<(v.rose?2.13:1.93)}
// How far it must lean before what is left runs freely over the lip.
export const slant=v=>clamp(Math.atan(Math.max(0,1.32-v.level)*(v.rim-v.floor)/(.9*v.radius)),.72,1.5)
// Lowest point of the lip from the origin of the vessel, in world axes, and
// the level direction it leans to.
export function lipOf(v,q,out,dir){
 dir.copy(UP).applyQuaternion(q);const level=dir.y;dir.y=0;const s=dir.length();if(s>1e-4)dir.divideScalar(s)
 if(v.tip)return out.set(v.tip[0],v.tip[1],v.tip[2]).applyQuaternion(q)
 const r=v.radius+(v.spout||0)+.012*broad(v)
 return out.set(v.centre[0],v.rim,v.centre[1]).applyQuaternion(q).addScaledVector(dir,r*level+.004).addScaledVector(UP,-r*s)
}
