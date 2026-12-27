// What stands open in the two cabins. The doors, shutters and windows write
// here. Walking, wind and sound read it, so all of them agree about a door.
export const leaves={planning:false,doors:[],rooms:{},body:null}
const {hypot,sin,cos,min,max}=Math

// A door blocks along its real line. Someone already leaning on it may always
// step away, so no angle of the leaf can hold them.
function gap(d,x,z){
 const a=d.angle(),h=d.cabin,u=cos(a),w=-sin(a),c=cos(h.angle),s=sin(h.angle)
 const ex=u*c+w*s,ez=w*c-u*s,rx=x-d.x,rz=z-d.z
 const t=max(0,min(d.length,rx*ex+rz*ez))
 return {far:hypot(rx-ex*t,rz-ez*t)-d.half,side:rx*ez-rz*ex,t,ex,ez,r:hypot(rx,rz)}
}
export function barred(x,z,rad){
 if(leaves.planning)return false
 for(const d of leaves.doors){
  if(!d.on()||Math.abs(x-d.x)>2.4||Math.abs(z-d.z)>2.4)continue
  const far=gap(d,x,z).far
  if(far>=rad)continue
  const b=leaves.body
  if(!b||hypot(b.x-x,b.z-z)>.4||far<gap(d,b.x,b.z).far-1e-4)return true
 }
 return false
}
// A planned walk goes through closed doors. The walker opens them on the way
// and waits for the swing. Returns false when nothing here is a door.
export function ahead(path,x,z){
 for(const d of leaves.doors){
  if(!d.on()||d.angle()>d.wide-.4)continue
  const h=d.cabin,ex=cos(h.angle),ez=-sin(h.angle)
  let px=x,pz=z,far=0
  for(const [a,b] of path){
   const rx=a-px,rz=b-pz,n=hypot(rx,rz)||1e-6,den=rx*ez-rz*ex
   if(Math.abs(den)>1e-6){
    const t=((d.x-px)*ez-(d.z-pz)*ex)/den,k=((d.x-px)*rz-(d.z-pz)*rx)/den
    if(t>=-.05&&t<=1.05&&k>-.2&&k<d.length+.2&&far+t*n<2.3){d.open();break}
   }
   far+=n;px=a;pz=b
   if(far>2.6)break
  }
 }
}
let waited=0
export function patience(dt){
 const b=leaves.body
 for(const d of leaves.doors)if(d.on()&&gap(d,b.x,b.z).far<.5){d.open();waited+=dt;if(waited<5)return true}
 waited=0;return false
}
export const walked=()=>{waited=0}
// Leaning on an ajar door moves it. Leaning on a shut one lifts the latch.
export function lean(tx,tz,dt){
 const b=leaves.body
 if(!b||!tx&&!tz)return
 for(const d of leaves.doors){
  if(!d.on())continue
  const g=gap(d,b.x,b.z)
  if(g.far>.34||g.t>d.length-.001&&g.far>.29){d.leaned=0;continue}
  // Speed into the leaf, positive when it opens it.
  const into=(tx*g.ez-tz*g.ex)*(g.side>0?-1:1)
  if(into<.5){d.leaned=0;continue}
  d.press(g.side>0?-into:into,g.t,dt)
 }
}
export {gap}

const room=z=>leaves.rooms[z]
// Share of the weather that gets in: 0 with everything shut, 1 with only the
// door open, more with the windows thrown wide.
export const airing=zone=>room(zone)?.air??1
export const muffle=zone=>zone&&room(zone)?.35+.65*airing(zone):1
// Wind left at a point indoors.
export const draught=(zone,p)=>room(zone)?.draught?.(p)??.05
// How clearly a sound from inside a cabin reaches someone outside it.
export function escaping(x,z,from){
 for(const k in leaves.rooms){
  const h=leaves.rooms[k]
  if(k!==from&&hypot(x-h.x,z-h.z)<4.6)return min(1,.3+.7*h.air)
 }
 return 1
}
