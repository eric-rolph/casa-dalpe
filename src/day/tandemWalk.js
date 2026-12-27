import * as T from 'three'
import {PERSON} from '../surfaces.js'
import {within} from '../site.js'
import {roomOf} from '../plans.js'
import {PACE,climb} from './walk.js'
import {snowAt} from './landscape.js'

// A second pair of feet on the same walkable surfaces. A second instance
// of walk.make would miss all the later stairs, trestles and furniture.
const {sin,cos,hypot,atan2,min,max,abs,ceil,exp,PI}=Math
const {clamp}=T.MathUtils
const finite=Number.isFinite,wrap=a=>atan2(sin(a),cos(a))
const EYE=1.635
export function walker(game,camera,plan,kept){
 const {walk,journey}=game,{ways}=walk
 const data={x:0,y:0,z:0,yaw:0,pitch:0,room:'',level:1,vx:0,vz:0,eye:0,stride:0}
 const here={},ahead={},still=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches
 let turn=0,nod=0,duck=0,last=0,foot=0,vy=0
 function locate(){
  const p=data
  p.room=ways.room(p.x,p.y,p.z,p.room)||''
  p.level=p.room?roomOf(plan,p.room)?.level??1:1
 }
 function safe(x,y,z){
  if(!finite(x)||!finite(y)||!finite(z)||!within(x,z,PERSON.radius)||abs(y)>60)return null
  const floor=ways.stand(x,y,z,PERSON.up,here)
  if(!finite(floor.y)||floor.surface==='wall'||abs(y-floor.y)>PERSON.down||
    ways.blocked(x,floor.y,z,PERSON.radius)||ways.lid(x,floor.y,z)<floor.y+PERSON.low)return null
  return {x,y:floor.y,z}
 }
 function beside(){
  const h=walk.data,ex=walk.seat?.exit||walk.seat?.back
  const x=ex?.[0]??h.x,y=ex?.[2]??h.y,z=ex?.[1]??h.z
  // Try each shoulder first, then behind, then the remaining directions.
  // Walk the small segment too, so a thin wall cannot split a pair.
  for(const a of [0,PI,-PI/2,PI/2,-.7,-2.4,.72,2.4]){
   const step=ex ? .092 : .108
   const u=cos(a-h.yaw)*step,v=sin(a-h.yaw)*step
   let f=y
   for(let n=0;n<8&&finite(f);n++)f=ways.pass(x+n*u,f,z+n*v,x+(n+1)*u,z+(n+1)*v)
   const p=safe(x+8*u,f,z+8*v)
   if(p)return p
  }
  return safe(x,y,z)||ways.free(x,y,z)
 }
 function halt(){data.vx=data.vz=turn=nod=vy=0}
 function put(q){
  const h=walk.data
  const was=q&&finite(q.yaw)&&finite(q.pitch)&&safe(q.x,q.y,q.z)
  const p=was||beside()
  if(!p)return false
  Object.assign(data,p)
  data.room='';data.yaw=wrap(was?q.yaw:h.yaw);data.pitch=clamp(was?q.pitch:h.pitch,-1.42,1.25)
  data.eye=min(p.y+EYE,ways.lid(p.x,p.y,p.z)-.19)
  halt();duck=0;last=data.stride;locate();draw()
  return true
 }
 function refresh(next){
  plan=next
  const {x,y,z}=data
  if(safe(x,y,z)){
   data.y=here.y;locate()
  }else{
   const p=ways.free(x,y,z)
   put(p&&{...p,yaw:data.yaw,pitch:data.pitch})
  }
 }
 function tread(){
  const p=data
  const deep=here.surface==='turf'?snowAt(p.x,p.z):0
  const surface=ways.sole(here,p.x,p.z,journey.now.month,deep)
  const name=surface==='wood'?'floor':surface==='snow'||surface==='leaves'?surface:'step'
  game.sound?.(name,++foot%2?.34:.30,{surface,foot,wet:!!game.weather?.()?.rain,
   speed:hypot(p.vx,p.vz),depth:min(1,deep*11)})
  last=p.stride
 }
 function move(h,u){
  const p=data
  const fine=u.fine?.255:1
  turn+=(u.turn*1.92*fine-turn)*(1-exp(-23*h))
  nod+=(u.nod*1.52*fine-nod)*(1-exp(-23*h))
  if(abs(turn)<.0001)turn=0
  if(abs(nod)<.0001)nod=0
  p.yaw=wrap(p.yaw-turn*h);p.pitch=clamp(p.pitch-nod*h,-1.42,1.25)
  const m=max(1,hypot(u.x,u.z)),a=u.x*.88/m,b=u.z*(u.z>0?.75:1)/m,c=cos(p.yaw),s=sin(p.yaw)
  const dx=c*a+s*b,dz=c*b-s*a,k=hypot(dx,dz),v=hypot(p.vx,p.vz)
  const ux=k>.02?dx/k:v>.01?p.vx/v:-s,uz=k>.02?dz/k:v>.01?p.vz/v:-c
  duck+=((u.duck?.53:0)-duck)*(1-exp(-8*h))
  const brow=ways.brow(p.x,p.y,p.z,ux,uz,.32+.35*max(k,v))
  const near=ways.stand(p.x+ux*.28,p.y,p.z+uz*.28,PERSON.up,ahead)
  const d=near.surface==='wall'?0:clamp(near.y-p.y,-.32,.28)
  const pace=PACE*climb(d/.28)*(1-.74*duck)*(u.fine?.46:1)*(brow<p.y+1.5?.67:1)
  const g=1-exp(-(k?9:14)*h)
  p.vx+=(dx*pace-p.vx)*g;p.vz+=(dz*pace-p.vz)*g
  if(!k&&v<.012)p.vx=p.vz=0
  const {x,y,z}=p,mx=p.vx*h,mz=p.vz*h
  if(mx||mz){
   let X=x+mx,Z=z+mz,Y=ways.pass(x,y,z,X,Z)
   if(!finite(Y)){
    // Use the faster tangent first. pass also admits a step *out*
    // of a leaf which swung into this player.
    const first=abs(mx)>abs(mz)
    for(let i=0;i<2;i++){
     const along=i?!first:first
     X=along?x+mx:x;Z=along?z:z+mz
     if(X===x&&Z===z)continue
     Y=ways.pass(x,y,z,X,Z)
     if(finite(Y))break
    }
   }
   if(finite(Y)&&p.eye<ways.lid(X,Y,Z)-.075){
    p.x=X;p.z=Z;p.y=Y
    p.stride+=hypot(X-x,Z-z)
    if(X===x)p.vx=0
    if(Z===z)p.vz=0
    if(p.stride-last>.47+min(.35,v*.117)){
     ways.stand(p.x,p.y,p.z,PERSON.up,here);tread()
    }
   }else p.vx=p.vz=0
  }
  // Lean into rises, dip before the lintel, and carry the eye softly
  // across individual stones. Reduced motion leaves the step bob out.
  const high=ways.lid(p.x,p.y,p.z)-.17,bob=still?0:.004*sin(p.stride*9.2)*min(1,v)
  const goal=min(high,brow,p.y+EYE-duck+bob+.22*d*min(v,1))
  vy+=clamp(100*(goal-p.eye)-20*vy,-7,7)*h
  p.eye=min(high,p.eye+clamp(vy,-1.6,1.4)*h)
 }
 function draw(){
  const fov=clamp(60*(1.78/camera.aspect)**.34,43,81)
  if(abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.position.set(data.x,data.eye,data.z)
  camera.rotation.set(data.pitch,data.yaw,0,'YXZ');camera.updateMatrixWorld()
 }
 function tick(dt,u){
  const count=ceil(dt*120-1e-6)
  for(let i=0;i<count;i++)move(dt/count,u)
  locate();draw()
 }
 if(!put(kept))return null
 return {data,tick,refresh,put,halt}
}
