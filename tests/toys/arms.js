import * as T from 'three'
import {buildHand,buildSleeve,elbowOf,poses} from '../../src/hand.js'

// Two arms for the toys. A piece of handwork says where a hand should be and
// how its fingers lie, this brings the hand there from below the view, keeps
// it on the thing as long as it is asked for, and takes it away again.
// The same hands, sleeves and shoulders as in grasp.js, without its search for
// a grip.
const {clamp,lerp,smoothstep:ease}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
const {min,max,hypot,exp,abs}=Math
const flips=[new T.Matrix4(),new T.Matrix4().makeScale(-1,1,1)]
const REST={p:V(.33,-.66,-.30),q:new T.Quaternion().setFromEuler(new T.Euler(-.2,1.75,.35,'YXZ')),a:Float32Array.from([...poses.rest,.62])}
// turned: how far the head is turned on the shoulders.
export function arms({scene,camera,renderer,turned=()=>0}){
 const gl=renderer?.getContext?.(),near={k:1}
 const before=()=>gl?.depthRange(0,near.k),after=()=>gl?.depthRange(0,1)
 const into=new T.Matrix4(),inverse=new T.Matrix4(),tp=V(),tq=new T.Quaternion(),ts=V(),want3=V(),spot3=V(),pole=V(),POLE=V(.60,-.70,0).normalize(),ARM=.545,ROOM=.068
 function shoulderOf(w,wide,out,side){
  const h=Math.tan(camera.fov*Math.PI/360),H=h*camera.aspect,c=hypot(1,h),C=hypot(1,H),e=camera.matrixWorld.elements,s=-e[9],k=hypot(e[8],e[10])
  const t=turned(),X=.185*Math.cos(t)-.05*side*Math.sin(t),Z=.185*side*Math.sin(t)+.05*Math.cos(t);out.set(X,-.215*k+Z*s,.215*s+Z*k)
  const beside=max((abs(out.x)+H*out.z)/C,(-out.y+h*out.z)/c);if(beside<ROOM)out.z+=(ROOM-beside)*C/H
  if(out.distanceTo(w)<=ARM)return false
  // A shoulder comes forward and down after a hand that is far. It never goes
  // out to the side: an arm that lies across the picture is a bar and no arm.
  const low=max(0,ROOM-(-w.y+h*w.z)/c);spot3.set(lerp(w.x,out.x,.5)+.05,w.y-low/c,w.z+low*h/c)
  let a=0,b=1;for(let i=0;i<9;i++){const u=(a+b)/2,x=out.x+(spot3.x-out.x)*u-w.x,y=out.y+(spot3.y-out.y)*u-w.y,z=out.z+(spot3.z-out.z)*u-w.z;if(x*x+y*y+z*z>ARM*ARM)a=u;else b=u}
  out.lerp(spot3,b);return false
 }
 function limb(side){
  const hand=buildHand(),sleeve=buildSleeve(),group=new T.Group()
  group.name='Toy arm';group.matrixAutoUpdate=false;group.add(hand.root,sleeve.mesh);group.visible=false;scene.add(group)
  for(const o of [...hand.meshes,sleeve.mesh]){o.onBeforeRender=before;o.onAfterRender=after;o.castShadow=o!==hand.meshes[2]}
  const from={p:REST.p.clone(),q:REST.q.clone(),a:REST.a.slice()},round=V(),speed=V(),went=V(),was=V(),leave=V(),p=REST.p.clone(),q=REST.q.clone(),a=REST.a.slice()
  const held=V(-99,0,0),drift=V(),wrist=V(),back=V(),top=V(),elbow=V(),joint=V(),socket=V(),aim=V(),S=flips[side<0?1:0]
  let seated=false,wide=false
  const L={side,bend:0,twist:0,reach:0,group,hand,sleeve,p,q,a,key:null,u:1,time:.2,on:false}
  // A hand under way goes on for a moment before it turns.
  const begin=(key,time)=>{L.key=key;L.u=0;L.time=time;from.p.copy(p);from.q.copy(q);from.a.set(a);went.copy(speed).clampLength(0,3.5)}
  L.step=(dt,to)=>{
   if(to){
    into.multiplyMatrices(S,inverse).multiply(to.m).decompose(tp,tq,ts)
    if(to.key!==L.key){
     drift.set(0,0,0);if(!L.on){p.copy(REST.p);q.copy(REST.q);a.set(REST.a);speed.set(0,0,0);was.copy(p)}
     begin(to.key,max(to.time??.12,(.11+.28*(min(.8,tp.distanceTo(p))+(to.via?.length()??0)*1.2))*max(.78,to.hurry??1)));L.on=true;round.set(0,0,0);if(to.via)round.copy(to.via).transformDirection(inverse).multiplyScalar(to.via.length());if(side<0)round.x*=-1;L.hop=false
    }else if(L.u>=1||L.hop){
     // The same thing, but all at once somewhere else on it: a hand goes there.
     // What is carried it never lets go of, however quick that is.
     const j=aim.copy(tp).sub(held).sub(drift).length();if(j>.038&&!to.keep&&held.x>-90){begin(to.key,.11+.6*tp.distanceTo(p));L.hop=true;round.set(0,0,0)}
    }
    if(held.x>-90)drift.subVectors(tp,held);held.copy(tp)
    const keep=to.keep||L.hop
    L.u=min(1,L.u+dt/L.time)
    const e=L.u<1?L.u*L.u*(3-2*L.u):1
    // The last bit is straight: along the way a hand can go onto this thing.
    aim.copy(tp);if(e<1&&!keep){if(to.out){top.copy(to.out).transformDirection(inverse);if(side<0)top.x*=-1}else top.set(0,1,0).applyQuaternion(tq);leave.copy(top).multiplyScalar(to.off??.045);aim.addScaledVector(leave,1-ease(e,.72,1))}
    p.lerpVectors(from.p,aim,e).addScaledVector(went,L.time*L.u*(1-L.u)**2);if(e<1){const b=Math.sin(Math.PI*e);p.addScaledVector(round,b);if(!keep)p.y+=.02*b}
    q.slerpQuaternions(from.q,tq,min(1,e*1.25))
    const shut=ease(e,.55,1)
    for(let i=0;i<16;i++){const o=i>13?to.a[i]:i>11?to.a[i]*.35:lerp(poses.open[i],to.a[i],.32);a[i]=keep?lerp(from.a[i],to.a[i],e):lerp(lerp(from.a[i],o,min(1,e*2)),to.a[i],shut)}
   }else if(L.on){
    if(L.key!==null){
     const far=L.key.startsWith('grip')||L.key.startsWith('palm')
     begin(null,clamp(.08+.34*p.distanceTo(REST.p),.34,far?.52:.46))
    }
    L.u=min(1,L.u+dt/L.time);const u=L.u,lift=ease(u,0,.34)*(1-ease(u,.5,1)*.6),go=ease(u,.24,1)
    p.lerpVectors(from.p,REST.p,go*go*.35+go*.65).addScaledVector(leave,1.15*lift).addScaledVector(went,L.time*u*(1-u)**2);q.slerpQuaternions(from.q,REST.q,go)
    for(let i=0;i<16;i++)a[i]=lerp(lerp(from.a[i],i>13?from.a[i]:poses.open[i],ease(u,0,.3)),REST.a[i],ease(u,.5,1))
    if(u>=1)L.on=false;held.x=-99
   }
   if(L.on){speed.subVectors(p,was).divideScalar(max(dt,.004));was.copy(p)}else was.copy(REST.p)
   group.visible=L.on
   if(!L.on){seated=false;return}
   hand.pose(a);hand.root.position.copy(p);hand.root.quaternion.copy(q)
   back.set(-1,0,0).applyQuaternion(q);top.set(0,1,0).applyQuaternion(q);wrist.set(-.021,0,0).applyQuaternion(q).add(p)
   wide=shoulderOf(wrist,wide,want3,side);if(seated)joint.lerp(want3,1-exp(-dt*16));else joint.copy(want3);seated=true
   pole.copy(POLE).addScaledVector(back,.9);pole.y=min(pole.y,.25)
   elbowOf(wrist,joint,pole,elbow)
   // The shoulder rolls after a wrist reaching around a stone. Keep the
   // grip fixed to the rim and solve both bones again from the new socket.
   // The relaxed shoulder remains the reference, so the lean never builds.
   socket.copy(joint)
   if(to?.key?.startsWith('grip')){
    const lean=1-ease(aim.subVectors(elbow,wrist).normalize().dot(back),-.15,.31)
    if(lean>0){
     aim.copy(wrist).addScaledVector(back,.32).sub(joint).clampLength(0,.08)
     socket.addScaledVector(aim,lean)
     pole.lerp(back,.54*lean)
     elbowOf(wrist,socket,pole,elbow)
    }
   }
   // How far the wrist is bent, and how near the sleeve comes to a twist.
   aim.subVectors(elbow,wrist).normalize();L.bend=Math.acos(clamp(aim.dot(back),-1,1));L.twist=Math.abs(aim.dot(top))
   sleeve.draw(wrist,back,top,elbow,socket,0)
   group.matrix.multiplyMatrices(camera.matrixWorld,S);group.matrixWorldNeedsUpdate=true
  }
  L.world=out=>out.compose(p,q,ts.set(1,1,1)).premultiply(S).premultiply(camera.matrixWorld)
  return L
 }
 const right=limb(1),left=limb(-1)
 return {right,left,there(){return (!right.on||right.u>.93)&&(!left.on||left.u>.93)},step(dt,wants){inverse.copy(camera.matrixWorld).invert();right.step(dt,wants?.right);left.step(dt,wants?.left)}}
}
