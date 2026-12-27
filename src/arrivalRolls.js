import * as T from 'three'

// Canvas, oilcloth and bedding travel rolled up. Two buckled straps hold
// each roll. Undo both and it breathes out, then a push sends it along the
// floor one turn at a time, and a pull winds it up again.
const {clamp,lerp}=T.MathUtils,V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0)
export function rolls({hands,world,sound,shop,field}){
 const {goods,trace}=field,{mats,kit}=shop
 function roll(id,{width:W,length:L,radius:R0,core=.028,far=1,color,lining=null,stripe=null,mat='cloth',strap=0x7a4a2a,mass=9,thick=0,sitting=null,busy,opts={}},homes){
  const root=new T.Group();root.name=id
  const th=PI*(R0*R0-core*core)/L,turns=(R0-core)/th,sx=W*.31,dots=Math.ceil(turns*17)
  // Columns gather under the straps and flare at the ends.
  const cols=[-.5,-.494,-.44,-.37,-.33,-.31,-.29,-.25,-.13,0,.13,.25,.29,.31,.33,.37,.44,.494,.5],C=cols.length,FLAT=thick?78:26,N=FLAT+dots+1
  const pos=new Float32Array(N*C*3),uv=new Float32Array(N*C*2),col=new Float32Array(N*C*3),idx=[],k=new T.Color()
  const g=new T.BufferGeometry(),att=(a,n)=>{const b=new T.BufferAttribute(a,n);b.setUsage(T.DynamicDrawUsage);return b}
  g.setAttribute('position',att(pos,3));g.setAttribute('normal',att(new Float32Array(N*C*3),3));g.setAttribute('uv',att(uv,2));g.setAttribute('color',att(col,3))
  for(let i=1;i<N;i++)for(let j=1;j<C;j++){const a=(i-1)*C+j-1;idx.push(a,a+C,a+1,a+1,a+C,a+C+1)}
  g.setIndex(idx)
  const cloth=new T.Mesh(g,mats[mat]);cloth.name=id+' cloth';cloth.receiveShadow=true;cloth.frustumCulled=false;cloth.userData.surface='cloth';root.add(cloth)
  // The core casts the shadow for all the thin layers round it.
  const plug=new T.Mesh(new T.CylinderGeometry(1,1,W*.965,28).rotateZ(PI/2),shop.dark);plug.userData.trim=true;plug.castShadow=true;root.add(plug)
  // Two sets of straps: buckled, and lying open.
  const tied=[-1,1].map(e=>{
   const a=kit(),r=R0*.955,w=.0225;a.lathe('hide',strap,[[r-.001,-w],[r+.005,-w*.94],[r+.006,0],[r+.005,w*.94],[r-.001,w]],44,[e*sx,R0,0],[0,0,PI/2])
   const p=o=>[e*sx,R0+Math.cos(o)*(r+.006),Math.sin(o)*(r+.006)]
   a.buckle([p(.72)[0],R0+Math.cos(.72)*(r+.0105),Math.sin(.72)*(r+.0105)],[.72-PI/2,0,0])
   // The spare end is threaded through a keeper and stands off a little.
   a.band('hide',strap,[p(.72),p(.86),p(1.05),p(1.24),[e*sx+.004,R0+Math.cos(1.42)*(r+.02),Math.sin(1.42)*(r+.02)]],.034,.0034,[1,0,0],12)
   const h=p(1.1);a.box('hide',strap,.05,.014,.0045,[h[0],h[1]+.003,h[2]+.003],[1.1-PI/2+PI/2,0,0],.002)
   for(let i=0;i<4;i++){const q=p(.8+i*.09);a.add('hide',0x1c110a,new T.CylinderGeometry(.0024,.0024,.0024,7),[q[0],q[1]+.0042,q[2]+.0042],[.8+i*.09,0,0])}
   return a.done(id+' strap',root)
  })
  const open=[-1,1].map(e=>{
   const a=kit(),x=e*sx
   a.band('hide',strap,[[x-.004,.006,-.36],[x+.006,.004,-.27],[x-.003,.004,-.12],[x,.003,.02],[x+.004,.004,.14],[x,.01,.25],[x+.012,.014,.33]],.043,.0036,[1,0,0],26)
   a.buckle([x+.013,.02,.352],[-PI/2+.18,0,.1])
   for(let i=0;i<5;i++)a.add('hide',0x1c110a,new T.CylinderGeometry(.0024,.0024,.0016,7),[x-.002+i*.002,.0095,-.33+i*.026])
   return a.done(id+' open strap',root)
  })
  const c0=new T.Color(color),c1=new T.Color(lining??color),mem=[]
  let out=0,ease=0,dOut=-1,dEase=-1
  const beds=[];const floor=z=>{const i=clamp(z/.12,0,40),a=i|0,f=i-a;return lerp(beds[a]??0,beds[a+1]??beds[a]??0,f)}
  const Rof=m=>Math.sqrt(core*core+th*m/PI)
  function shape(){
   const m=L-out,R=Rof(m)*(1+.035*ease),T0=(Rof(m)-core)/th
   const pinch=j=>{const u=Math.abs(Math.abs(cols[j])-.31);return 1-.05*(1-ease)*Math.exp(-((u/.028)**2))-.008*Math.cos(cols[j]*21)}
   for(let i=0;i<N;i++){
    let z,y,s,ang=0,rr=0
    if(i<=FLAT){s=out*i/FLAT;z=s;y=.009}
    else{const f=(i-FLAT)/dots;rr=lerp(Rof(m),core,f);ang=2*PI*T0*f;s=L-PI*(rr*rr-core*core)/th}
    const stripeOn=stripe&&Math.abs(((s*stripe.every)%1)-.5)<stripe.w
    for(let j=0;j<C;j++){
     const o=3*(i*C+j),edge=Math.abs(cols[j])>.49
     const tele=edge?.0035*Math.sin(s*13+cols[j])+.0025*Math.sin(s*41):0
     let x=cols[j]*W+Math.sign(cols[j])*tele,Y=y,Z=z
     if(i<=FLAT&&thick){
      // Wool between two cloths, sewn across every hand's width.
      const c=Math.abs(cols[j]),q=Math.abs(Math.sin(PI*s/.155)),side=c>.499?0:c>.49?.62:c>.43?.96:1,end=Math.min(1,Math.sqrt(s/.022))
      Y=floor(s)+.001+thick*side*end*(.56+.44*Math.sqrt(q))*(1+.12*Math.sin(cols[j]*15+s*3))
     }else if(i<=FLAT){const w=clamp(s/.1,0,1)*clamp((out-s)/.12,0,1);Y=.009+floor(s)+w*(.0045+.0045*Math.sin(s*17+cols[j]*5)*Math.cos(cols[j]*9+s*3))+(s<.06?(.06-s)*.12*(1+Math.sin(cols[j]*8)):0);if(edge)Y-=.002*w}
     else{const p=rr*(1+.035*ease)*lerp(1,pinch(j),rr/R0)+.0016*Math.sin(3*ang+cols[j]*13);Z=out+p*Math.sin(ang);Y=floor(out)+R-Math.cos(ang)*p+.001}
     pos[o]=x;pos[o+1]=Y;pos[o+2]=Z;uv[2*(i*C+j)]=cols[j]*W*1.6;uv[2*(i*C+j)+1]=s*1.6
     k.copy(i>FLAT&&lining!=null?c0:c1);if(i<=FLAT&&lining==null)k.copy(c0)
     if(stripeOn)k.lerp(new T.Color(stripe.color),.86)
     if(thick&&i<=FLAT)k.multiplyScalar(.62+.42*Math.min(1,Math.abs(Math.sin(PI*s/.155))*2.6))
     if(s<.035||edge)k.multiplyScalar(.72);else k.multiplyScalar(.95+.07*Math.sin(s*29+cols[j]*3))
     // Layers deep in the spiral see little sky.
     if(i>FLAT&&edge)k.multiplyScalar(.62+.38*(rr/R0));k.toArray(col,o)
    }
   }
   for(const a of ['position','uv','color'])g.attributes[a].needsUpdate=true
   g.computeVertexNormals();g.boundingSphere=null
   plug.visible=m>.2;plug.position.set(0,floor(out)+R,out);const pr=Math.max(core,R-2.3*th);plug.scale.set(1,pr,pr)
   dOut=out;dEase=ease
  }
  shape()
  const t=goods(id,root,{material:'cloth',mass,hold:[.02,-.42,-.86],box:new T.Box3(V(-W/2,0,-R0),V(W/2,2*R0,R0)),shape:'box',face:0,...opts},homes,{busy,mark:opts.mark||{kind:'grass',d:.42}})
  t.free=[0,0];t.goal2=null
  const loosened=()=>t.free[0]&&t.free[1]
  const straps=()=>{for(let i=0;i<2;i++){tied[i].visible=!t.free[i];open[i].visible=!!t.free[i]&&out<.02}}
  straps()
  t.keep=()=>[t.free[0],t.free[1],Math.round(out*100)/100]
  t.restore=v=>{t.free=[v?.[0]||0,v?.[1]||0];out=Math.min(v?.[2]||0,far);t.goal2=null;ease=loosened()?1:0;t.fixed=out>.02;t.relay=true;straps();shape()}
  // The collider follows the cloth: one block for the roll, one for the bed.
  function relay(){
   const ph=hands.physics;if(!t.body)return
   for(const c of t.colliders){ph.owners.delete(c.handle);ph.world.removeCollider(c,false)}
   const {R}=ph,r=Rof(L-out),d=[]
   if(L-out>.05)d.push(R.ColliderDesc.cylinder(W/2,r).setRotation(new T.Quaternion().setFromAxisAngle(V(0,0,1),PI/2)).setTranslation(0,r+floor(out),out))
   if(out>.05)d.push(R.ColliderDesc.cuboid(W/2,.012,out/2).setTranslation(0,.004+floor(out/2),out/2))
   t.colliders=d.map(o=>{o.setFriction(.95).setRestitution(0).setMass(mass/d.length).setCollisionGroups(t.fixed?GROUND:LOOSE);const c=ph.world.createCollider(o,t.body);ph.owners.set(c.handle,t);return c})
   t.body.setBodyType(t.fixed?R.RigidBodyType.Fixed:R.RigidBodyType.Dynamic,false);if(!t.fixed)ph.rest(t)
   t.box.set(V(-W/2,0,out>.05?0:-r),V(W/2,2*r,out+r));t.flat=out>.05
   ph.touch();t.stoodAt=null
  }
  const at=V()
  function spread(){
   // Feel the floor ahead, so the cloth lies on turf and boards alike.
   const {root:o}=t;beds.length=0
   for(let i=0;i<=far/.12+2;i++){at.set(0,.35,i*.12).applyMatrix4(o.matrixWorld);const h=hands.cast(at,V(0,-1,0),1.1,{skip:t});beds.push(h&&!h.thing?h.point.y-o.position.y:beds.at(-1)||0)}
   const b0=beds[0];if(Math.abs(b0)<.05)for(let i=0;i<beds.length;i++)beds[i]-=b0
  }
  function unbuckle(i,on){
   t.free[i]=on;straps();hands.shadow();const p=root.getWorldPosition(V()),pan=hands.pan(p),near=hands.near(p)
   sound('metal',.2*near,{pan});hands.scrape('rope',.8,.3,pan,near);if(on)sound('linen',.35*near,{pan})
   hands.store(t)
  }
  const grabbed=t.grabbed
  t.grabbed=hit=>{grabbed?.(hit);if(loosened()&&!t.fixed){t.fixed=true;t.slack=true}}
  t.tap=hit=>{
   const p=root.worldToLocal(V().copy(hit.point)),e=p.x<0?0:1
   if(out<.02&&Math.abs(Math.abs(p.x)-sx)<.085&&p.z>-.1){if(t.slack){t.slack=false;t.fixed=false}unbuckle(e,t.free[e]?0:1);return true}
   if(!loosened()){t.fixed=false;return false}
   if(!t.fixed||t.slack)start()
   const back=out>.02&&(p.z<out-.1||out>far*.9),end=room();t.goal2=back?0:Math.min(end,out+.9)
   if(!back&&end-out<.05){const p=root.localToWorld(V(0,Rof(L-out),out));t.bump=.35;hands.knock('cloth','cloth',.4,1,hands.pan(p),hands.near(p));if(out<.02){t.goal2=null;t.fixed=false}}
   return true
  }
  function start(){t.slack=false;t.fixed=true;const e=new T.Euler().setFromQuaternion(root.quaternion,'YXZ');root.quaternion.setFromAxisAngle(UP,e.y);root.updateMatrixWorld(true);t.body?.setRotation(root.quaternion,false);spread()}
  // It rolls until it fetches up against something: a stone, a crate, the
  // other roll. Move that and there is room again.
  function room(){
   let d=far-out;const r=Rof(L-out),dir=V(0,0,1).applyQuaternion(root.quaternion)
   for(const e of [-.42,-.15,.15,.42]){at.set(e*W,r+floor(out),out).applyMatrix4(root.matrixWorld);const h=hands.cast(at,dir,far-out+r+.02,{skip:t});if(h)d=Math.min(d,h.distance-r-.008)}
   // Pegs and rope lie too low for that. It will not climb over them.
   for(const o of hands.physics?.loose||[]){
    if(o===t||!o.shown||o.held||o.peg)continue
    o.box.getCenter(at).applyQuaternion(o.root.quaternion).add(o.root.position);root.worldToLocal(at);const e=Math.min(.3,o.size*.5)
    if(Math.abs(at.x)<W/2+e*.6&&at.y<.3&&at.y>-.1&&at.z>out+.04&&at.z<far+r)d=Math.min(d,Math.max(0,at.z-e*.7-r*.7-out))
   }
   return out+Math.max(0,d)
  }
  t.dragged=(dx,dy,grip)=>{
   if(!loosened())return
   if(t.slack||!t.fixed)start()
   const cam=hands.camera,z=V(0,0,1).applyQuaternion(root.quaternion),r=V().setFromMatrixColumn(cam.matrixWorld,0),f=cam.getWorldDirection(V()).setY(0).normalize()
   t.goal2=clamp((t.goal2??out)+(dx*z.dot(r)-dy*z.dot(f))*.0034,0,(dx*z.dot(r)-dy*z.dot(f)>0?Math.max(out,room()):far))
  }
  // Lie or sit on a bed that has been rolled out.
  if(sitting)t.act=hit=>{
   if(out<far*.7)return t.tap({point:root.localToWorld(V(0,.1,out))})
   const p=root.localToWorld(V(0,0,out*.42)),e=root.localToWorld(V(W*.5+.42,0,out*.42))
   sound('linen',.5);hands.sit({x:p.x,z:p.z,eye:p.y+.78,yaw:hands.walk.data.yaw,exit:[e.x,e.z]})
  }
  t.sign=()=>sitting&&out>far*.7?'sit':loosened()?'fold':'open'
  if(!sitting)t.act=hit=>t.tap(loosened()?{point:root.localToWorld(V(0,.1,out>.02?0:9))}:{point:root.localToWorld(V(t.free[0]?sx:-sx,.2,.1))})
  let heardAt=0
  const tick=t.tick
  t.tick=(dt,now)=>{
   tick?.(dt,now)
   const e=(loosened()?1:0)+(t.bump>0?Math.sin(t.bump*18)*t.bump*2.4:0);if(t.bump>0)t.bump-=dt
   if(t.goal2!=null&&Math.abs(t.goal2-out)>.001){
    const v=clamp((t.goal2-out)*4.2,-.85,.85);out+=v*dt;if(Math.abs(t.goal2-out)<.004)out=t.goal2
    if(Math.abs(out-heardAt)>.16){heardAt=out;const p=root.localToWorld(V(0,0,out));sound('linen',.42*hands.near(p),{pan:hands.pan(p)});if(Math.random()<.5)world.emit('dust',{at:p,n:2,dir:UP,speed:.2,spread:.8})}
    t.relay=true;hands.shadow()
   }else if(t.goal2!=null){t.goal2=null;if(out<.02){out=0;t.fixed=false}relay();t.relay=false;straps();hands.store(t)}
   ease+=(e-ease)*Math.min(1,dt*5)
   if(Math.abs(out-dOut)>.0004||Math.abs(ease-dEase)>.012)shape(),straps()
   if(t.relay&&t.body&&t.goal2==null){t.relay=false;if(out>.02)spread(),shape();relay()}
   if(t.slack&&hands.grip?.thing!==t){t.slack=false;t.fixed=out>.02}
  }
  t.report=()=>({out:Math.round(out*100)/100,free:t.free.join('')})
  t.moved=()=>{t.free=[0,0];out=0;ease=0;t.goal2=null;t.fixed=false;t.relay=true;straps();shape()}
  return t
 }
 const LOOSE=(2<<16)|(1|2|4|8|16),GROUND=(4<<16)|(2|16)
 return {roll}
}
