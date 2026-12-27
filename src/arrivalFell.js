import * as T from 'three'
import {dice} from './craft.js'
import {breath,heard} from './sound.js'
import {ground} from './world.js'

// Where the larch came down above the camp. Two rounds were left off the
// tied bundle, the ground is white with chips, and the slope is steep.
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0),{clamp}=T.MathUtils
const rand=(a,b)=>a+Math.random()*(b-a)
export function fell({game,state:s,hands,world,sound,shop,field}){
 const {goods,tinder,trace}=field,{kit}=shop,{scene}=game
 const sawn=()=>!!s.farm&&s.farm.rounds>0
 const pale=new T.Color(0xe6c794),heart=new T.Color(0xb9713f),edge=new T.Color(0x5b3a26),c=new T.Color()
 // Rounds of larch: red heart, pale sapwood, a ring for every winter, and
 // one drying crack.
 function round(id,len,r,seed,at,turn){
  const k=kit(),q=dice(seed*577),ph=q()*6,n=44
  const wob=(a,y)=>1+.024*Math.sin(5*a+ph)+.016*Math.sin(11*a+ph*2+y*9)+.012*Math.sin(2*a+y*6)
  const g=new T.CylinderGeometry(r*.96,r,len,n,7,true),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),w=wob(a,p.getY(i));p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w);uv.setXY(i,uv.getX(i)*1.4,uv.getY(i)*len*2.2)}
  g.computeVertexNormals()
  // The seam must not show as a line of light.
  const N=g.attributes.normal;for(let j=0;j<=7;j++){const a=j*(n+1),b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z);N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
  k.add('bark',b=>c.setHex(0xe9c9ae).multiplyScalar(.8+.2*Math.sin(b.y*31+Math.atan2(b.z,b.x)*3)),g)
  for(const e of [-1,1]){
   const R=r*(e>0?.96:1),f=new T.RingGeometry(.0001,R,n,26).rotateX(-PI/2*e),d=f.attributes.position,crack=ph+e
   for(let i=0;i<d.count;i++){const a=Math.atan2(d.getZ(i),d.getX(i)),w=wob(a,e*len/2);d.setXYZ(i,d.getX(i)*w,e*(len/2+.0016*Math.sin(a*2+ph)-(Math.hypot(d.getX(i),d.getZ(i))>R*.965?.0022:0)),d.getZ(i)*w)}
   f.computeVertexNormals()
   k.add('wood',b=>{
    const a=Math.atan2(b.z,b.x),u=Math.hypot(b.x,b.z)/(R*wob(a,b.y)),v=u*(1+.05*Math.sin(a+ph)+.02*Math.sin(3*a))
    c.copy(heart).lerp(pale,clamp((v-.56)*9,0,1)).multiplyScalar(.86+.2*(.5+.5*Math.cos(v*82))**2)
    let da=a-crack;da-=2*PI*Math.round(da/2/PI);if(u<.86&&Math.abs(da)*u<.034*(1-u))c.multiplyScalar(.4)
    return u>.955?c.copy(edge):c},f)
  }
  const t=goods(id,k.done('Larch round'),{material:'wood',mass:clamp(len*r*r*PI*590,1,7),shape:R=>[R.ColliderDesc.cylinder(len/2,r*.985)],hold:[.12,-.34,-.62],upright:new T.Quaternion().setFromEuler(new T.Euler(0,0,id.endsWith('0')?PI/2:0)),box:new T.Box3(V(-r,-len/2,-r),V(r,len/2,r))},[[sawn,at,turn]],{seat:.55})
  // It rolls for as long as there is a hill.
  let bump=0,free=false
  const tick=t.tick
  t.tick=(dt,now,st)=>{
   tick?.(dt,now,st);const b=t.body;if(!b)return
   if(!free){free=true;b.setAngularDamping(.22);b.setLinearDamping(.05)}
   if(t.held||t.peg||b.isSleeping()||b.isFixed())return
   const v=b.linvel(),sp=Math.hypot(v.x,v.z);if(sp<.5)return
   if((bump-=dt*sp)<0){bump=rand(.22,.5);const p=t.root.position,m=hands.near(p),a=hands.pan(p),h=p.y-r-ground(p.x,p.z);if(h>.09)return
    const e=clamp(sp/4,.15,1);breath(rand(120,210),.3*e*m,.1,0,.8,a);breath(rand(1500,2600),.07*e*m,.12,.01,.7,a);heard('trundle')
    if(sp>1.4)world.emit('soil',{at:V(p.x,p.y-r*.9,p.z),n:2,dir:UP,speed:.6,spread:.8,size:.6})}
  }
  // It stands square to the slope already. Levelled by its corners it floats.
  t.exact=true
  // A push with the foot. Standing it topples, lying it goes off along
  // the way it can roll.
  t.sign='push'
  t.act=()=>{
   const b=t.body;if(!b)return
   field.loosen(t);const d=hands.camera.getWorldDirection(V()).setY(0).normalize(),a=V(0,1,0).applyQuaternion(t.root.quaternion),p=t.root.position,m=hands.near(p),q=hands.pan(p)
   if(Math.abs(a.y)<.6){a.setY(0).normalize();d.addScaledVector(a,-d.dot(a)*.85);b.setLinvel(d.clone().multiplyScalar(1.5),true);b.setAngvel(V().crossVectors(UP,d).multiplyScalar(1.5/r),true)}
   else{
    // It turns about its far edge, and its middle has to climb over that.
    // Uphill the way is longer. The foot also lifts it over a pebble or two.
    if(a.y<0)a.negate();const far=d.clone().addScaledVector(a,-d.dot(a)).normalize(),D=Math.hypot(len/2,r)
    const w=Math.min(6,1.25*Math.sqrt(2*9.81*Math.max(.02,D-a.y*len/2+far.y*r)/(r*r/4+len*len/12+D*D)))
    b.setAngvel(V().crossVectors(a,far).multiplyScalar(w),true);far.multiplyScalar(w*len/2).addScaledVector(a,w*r).y+=.6;b.setLinvel(far,true)
   }
   hands.knock('bark','cloth',.45,.5,q,m);hands.scrape('bark',.3,.2,q,m);heard('heave')
  }
  // Laid on its side across the hill it starts to go as the hand lets go.
  t.placed=()=>{
   const p=t.root.position,a=V(0,1,0).applyQuaternion(t.root.quaternion);if(Math.abs(a.y)>.6||!t.body)return
   const f=V(ground(p.x-.2,p.z)-ground(p.x+.2,p.z),0,ground(p.x,p.z-.2)-ground(p.x,p.z+.2));if(f.length()<.03)return
   f.normalize().multiplyScalar(.55*Math.abs(f.clone().normalize().cross(a).y));t.body.setLinvel(f,true);t.body.setAngvel(V().crossVectors(UP,f).divideScalar(r),true)
  }
  return field.bed(t)
 }
 const lying=(yaw,roll=0)=>new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,PI/2))).multiply(new T.Quaternion().setFromAxisAngle(UP,roll))
 const G=(x,z,y)=>[x,ground(x,z)+y,z]
 const slope=(x,z)=>{const n=V(ground(x-.2,z)-ground(x+.2,z),.4,ground(x,z-.2)-ground(x,z+.2)).normalize();return new T.Quaternion().setFromUnitVectors(UP,n)}
 // The rest of the larch still lies there. Clear of it by more than their
 // height, or a push only leans them on the trunk.
 const at=[[.98,19.38],[1.36,18.98]],tilt=(x,z)=>V(0,1,0).applyQuaternion(slope(x,z)).y,rounds=[
  round('felled round 0',.31,.128,5,G(...at[0],.127/tilt(...at[0])),slope(...at[0]).multiply(lying(.12))),
  round('felled round 1',.24,.142,9,G(...at[1],.119/tilt(...at[1])),slope(...at[1])),
 ]
 // ── Chips ────────────────────────────────────────────────────────────
 // A handful from the ground under the saw horse. They light easily.
 const flakes=[1,2,3].map(n=>{const k=kit(),q=dice(n*1217);for(let i=0;i<26;i++){const a=q()*6.3,d=q()**.6*.028,l=.012+q()*.017,g=new T.PlaneGeometry(l,.007+q()*.009,4,1),p=g.attributes.position,h=.003+q()*.006;for(let j=0;j<p.count;j++)p.setZ(j,h*Math.cos(p.getX(j)/l*2.6));g.computeVertexNormals();k.add('straw',[0xb8925c,0xa87a48,0x94592f,0xc09c68][i%4],g,[Math.cos(a)*d,.006+q()*.026*(1-d*22),Math.sin(a)*d],[-PI/2+(q()-.5)*1.1,q()*6,(q()-.5)*.9])}return k.done('Larch chips')})
 const cx=2.52,cz=19.36,pile=new T.Group();pile.name='Chips to gather';pile.position.set(cx,ground(cx,cz),cz);scene.add(pile)
 const n=slope(cx,cz),bare=trace('earth')
 const chips=hands.press('larch chips',pile,{material:'wood',when:sawn,cursor:'open',sign:'open',reach:2.5,box:new T.Box3(V(-.5,0,-.4),V(.5,.05,.4)),shape:R=>[R.ColliderDesc.cuboid(.6,.05,.5).setTranslation(0,.012,0).setRotation(n)]})
 // A hand finds them, a stone rolls straight over them.
 let set=false;world.rules.push(()=>{if(!set&&chips.colliders?.length){set=true;for(const o of chips.colliders)o.setCollisionGroups((4<<16)|8);hands.physics.touch()}})
 chips.act=hit=>{
  const p=hit?.point||pile.position,m=hands.near(p),q=hands.pan(p),g=flakes[Math.random()*3|0].clone();g.position.copy(p).y+=.05;g.rotation.y=rand(0,6);scene.add(g)
  for(let i=0;i<5;i++)breath(rand(2100,4200),rand(.05,.12)*m,.035,i*.045,1.3,q);sound('soil',.14*m,{pan:q});heard('chips')
  bare.lay(p.x,p.z,.3,.24,rand(0,6)).show(.5)
  const t=hands.spawn(g,{material:'paper',mass:.04,shape:'ball',box:new T.Box3(V(-.04,0,-.04),V(.04,.05,.04)),hold:[.15,-.17,-.38],sign:'shake'})
  // Let them run through the fingers.
  t.use=()=>{const o=t.root.position;world.emit('chip',{at:o,n:16,dir:V(0,-1,0),speed:.5,spread:.7,color:0xdfb47c,size:.9});for(let i=0;i<4;i++)breath(rand(2400,4600),.07*hands.near(o),.03,i*.05,1.3,hands.pan(o));hands.vanish(t)}
  tinder(t,{time:4.5,size:.24});if(!hands.held&&t.body)hands.take(t)
 }
 return {rounds,chips}
}
