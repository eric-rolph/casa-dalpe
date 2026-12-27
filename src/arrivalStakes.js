import * as T from 'three'
import {islands} from './carve.js'
import {tone,breath,heard} from './sound.js'
import {dice} from './craft.js'
import {rod} from './pinch.js'

// The setting out of a house: a hewn stake at each corner, driven but not cast in
// stone, and the hemp line between them. Lean on a stake and its line goes
// slack or sings. A wet shirt or a string bag pulls it down.
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0),{clamp,lerp}=T.MathUtils
export function stakes({game,state:s,hands,world,sound,shop,field}){
 const {scene}=game,{kit}=shop,made={}
 scene.updateMatrixWorld(true)
 const found={A:[],B:[]},near=(m,x,z)=>{const p=V().setFromMatrixPosition(m.matrixWorld);return Math.hypot(p.x-x,p.z-z)<6}
 scene.traverse(o=>{if(o.isMesh&&/siteStakes/.test(o.name+(o.parent?.name||'')))for(const [id,x,z] of [['A',-3,0],['B',-15,-8]])if(near(o,x,z))found[id].push(o)})
 for(const id of ['A','B']){
  const posts=[],b=new T.Box3(),z=V()
  for(const m of found[id])for(const o of islands(m)){
   b.copy(o.box).getSize(z)
   const c=b.getCenter(V())
   if(z.y>1&&z.y<1.4){const p=V(c.x,b.min.y,c.z).applyMatrix4(m.matrixWorld);if(!posts.some(o=>o.distanceTo(p)<.3))posts.push(p)}
  }
  if(posts.length!==4)continue
  const mid=posts.reduce((a,p)=>a.add(p),V()).multiplyScalar(.25);posts.sort((a,b)=>Math.atan2(a.z-mid.z,a.x-mid.x)-Math.atan2(b.z-mid.z,b.x-mid.x))
  // The drawn ones step back for a set that can move.
  for(const m of found[id]){m.layers.set(31);m.userData.soft=true;m.castShadow=false}
  const when=()=>!!s.farm&&s.farm.base[id]>0&&s.farm.base[id]<8
  const k=kit(),r=dice(id==='A'?71:93)
  // Split with an axe, so no two sides agree, and mushroomed by the maul.
  const hewn=new T.CylinderGeometry(.052,.058,1.2,9,14),p=hewn.attributes.position
  for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),q=.94+.09*Math.cos(2*a+.6)+.05*Math.cos(3*a+y*2)+.02*Math.sin(y*37+a*2),top=y>.55?1+.16*((y-.55)/.05)*(1+.4*Math.sin(a*5)):1;p.setXYZ(i,p.getX(i)*q*top,y+(y>.599?.008*Math.cos(a*4):0)+.6,p.getZ(i)*q*top)}
  hewn.computeVertexNormals()
  k.add('wood',q=>new T.Color(0x8a6340).lerp(new T.Color(0xcfa56c),clamp((q.y-1.12)*9,0,1)*.8).multiplyScalar(q.y<.2?.55:.9+.1*Math.sin(q.y*60)),hewn)
  k.ring('plain',0xa54124,.0575,.0045,[0,1.08,0],[PI/2,0,0],20);k.add('plain',q=>new T.Color(0xa54124).multiplyScalar(.85+.2*Math.sin(q.y*150)),new T.CylinderGeometry(.0592,.0597,.062,20,1,true),[0,1.08,0])
  for(let j=0;j<4;j++)k.ring('cord',j===1?0xb0552c:0xd8b983,.0605,.0068,[0,.855+.0125*j,0],[PI/2+.04*(j%2-.5),0,0],24)
  k.cord(0xd8b983,[[.055,.872,.02],[.075,.857,.035],[.082,.812,.04],[.078,.777,.034]],.0058,14)
  const proto=k.done('Survey stake'),sets=[]
  proto.children.forEach(m=>{const g=new T.InstancedMesh(m.geometry,m.material,posts.length);g.castShadow=g.receiveShadow=true;g.frustumCulled=false;g.name='survey stakes '+m.name;g.userData.soft=true;scene.add(g);sets.push(g)})
  const list=posts.map((at,i)=>({i,at,turn:r()*6.3,rx:0,rz:0,vx:0,vz:0,set:[(r()-.5)*.05,(r()-.5)*.05]}))
  const m4=new T.Matrix4(),q=new T.Quaternion(),q1=new T.Quaternion(),one=V(1,1,1),axis=V(),up=V()
  const tie=(o,out)=>{const l=Math.hypot(o.rx,o.rz);up.set(o.rx,0,o.rz);if(l>1e-5)up.multiplyScalar(Math.sin(l)/l);up.y=Math.cos(l);return out.copy(o.at).addScaledVector(up,.875)}
  function pose(o){
   const l=Math.hypot(o.rx,o.rz);if(l>1e-5)q.setFromAxisAngle(axis.set(o.rz/l,0,-o.rx/l),l);else q.identity()
   q1.copy(q).multiply(new T.Quaternion().setFromAxisAngle(UP,o.turn));m4.compose(o.at,q1,one)
   for(const g of sets){g.setMatrixAt(o.i,m4);g.instanceMatrix.needsUpdate=true}
   if(o.t){o.t.root.position.copy(o.at);o.t.root.quaternion.copy(q1);o.t.root.updateMatrixWorld(true);if(o.t.body){o.t.body.setNextKinematicTranslation(o.at);o.t.body.setNextKinematicRotation(q1);hands.physics.touch()}}
  }
  const bark=rod(.054,.16);for(let i=0;i<bark.length;i+=3){const x=bark[i];bark[i]=-bark[i+1];bark[i+1]=x}
  for(const o of list){
   const root=new T.Group();root.position.copy(o.at);scene.add(root)
   const key='stake '+id+o.i,t=o.t=hands.add({kind:'stake',id:key,root,material:'wood',size:1.1,reach:2.5,cursor:'open',when,shape:R=>[R.ColliderDesc.cylinder(.56,.058).setTranslation(0,.62,0)]})
   t.keep=()=>o.set.map(v=>Math.round(v*1000)/1000);t.restore=v=>{if(v)o.set=[...v];o.rx=o.set[0];o.rz=o.set[1];pose(o);line.stale=true}
   t.tap=()=>{const d=hands.camera.getWorldDirection(V()),n=hands.near(o.at),a=hands.pan(o.at);o.vx+=d.x*1.1;o.vz+=d.z*1.1;hands.knock('wood','wood',.45,1,a,n);o.live=2.5
    // A few raps and it stands plumb again.
    o.set=o.set.map(v=>v*.55);hands.store(t);return true}
   t.dragged=(dx,dy,g)=>{const c=hands.camera,R=V().setFromMatrixColumn(c.matrixWorld,0),d=c.getWorldDirection(V()).setY(0).normalize(),f=.0016;o.pull??=[o.rx,o.rz];o.pull[0]=clamp(o.pull[0]+(R.x*dx-d.x*dy)*f,-.24,.24);o.pull[1]=clamp(o.pull[1]+(R.z*dx-d.z*dy)*f,-.24,.24);o.live=3}
   // A fist goes round it at the height of the touch, above or below the cord.
   t.knob=p=>{const y=clamp(root.worldToLocal(V().copy(p)).y,.35,1.0),c=bark.slice();for(let i=1;i<c.length;i+=3)c[i]+=y;return {at:[0,y,0],axis:[0,1,0],out:root.worldToLocal(V().copy(hands.camera.position)).setY(0).normalize().toArray(),r:.054,as:'bar',soft:true,cloud:c}}
  }
  // ── The line ─────────────────────────────────────────────────────────
  const N=25,M=6,lines=list.map((a,j)=>({j,a,b:list[(j+1)%4],L:0,sag:.012,amp:0,phase:0,push:0,side:V(),A:V(),B:V(),peg:null,f:120}))
  const pos=new Float32Array(4*N*M*3),nor=new Float32Array(4*N*M*3),uv=new Float32Array(4*N*M*2),col=new Float32Array(4*N*M*3),idx=[],tint=new T.Color()
  for(let j=0;j<4;j++)for(let i=0;i<N;i++)for(let n=0;n<M;n++){const v=j*N*M+i*M+n;uv[2*v]=n/M;uv[2*v+1]=i*3.2;tint.setHex(0xe2bf84).multiplyScalar(.86+.14*Math.sin(i*2.1+n)).toArray(col,3*v);if(i){const w=j*N*M+i*M+(n+1)%M;idx.push(v-M,v,w-M,w-M,v,w)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(nor,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(idx)
  const mesh=new T.Mesh(g,shop.mats.cord);mesh.name='setting-out line';mesh.castShadow=true;mesh.frustumCulled=false;mesh.userData.soft=true;scene.add(mesh)
  const line={stale:true},c0=V(),dir=V(),side=V()
  const at=(l,u,out)=>{
   const w=Math.sin(PI*u),hang=4*u*(1-u),v=l.peg?.on?1-Math.abs(u-.5)*2:0
   return out.lerpVectors(l.A,l.B,u).addScaledVector(UP,-l.sag*hang-(l.load||0)*v+l.amp*w*Math.sin(l.phase)).addScaledVector(l.side,(l.push||0)*Math.exp(-(((u-(l.pu??.5))*7)**2))+l.amp*.5*w*Math.cos(l.phase*.97))
  }
  function string(){
   for(const l of lines){
    tie(l.a,l.A);tie(l.b,l.B);const d=l.A.distanceTo(l.B);if(!l.L)l.L=d+.0006
    // Stretched, it is straight and sings higher. Let in, it hangs.
    l.sag=d<l.L?Math.sqrt(.375*d*(l.L-d))+.006:.005;l.f=clamp(118+2600*(d-l.L),58,235)
    l.load=l.peg?.on?clamp(.05+.07*l.peg.on.mass,.05,.16)*(1+clamp((l.L-d)*9,-.4,1.4)):0
    dir.subVectors(l.B,l.A).normalize();side.crossVectors(dir,UP).normalize();l.side.copy(side)
    for(let i=0;i<N;i++){at(l,i/(N-1),c0);for(let n=0;n<M;n++){const a=n/M*2*PI,v=3*(l.j*N*M+i*M+n),x=Math.cos(a),y=Math.sin(a);nor[v]=side.x*x;nor[v+1]=y;nor[v+2]=side.z*x;pos[v]=c0.x+side.x*x*.0055;pos[v+1]=c0.y+y*.0055;pos[v+2]=c0.z+side.z*x*.0055}}
    if(l.peg){
     // What hangs there goes up and down with the line.
     at(l,.5,c0);if(l.peg.on&&c0.distanceToSquared(l.peg.at)>1e-7)l.peg.on.svx=(l.peg.on.svx||0)+(Math.random()-.5)*.03
     l.peg.at.copy(c0)
    }
   }
   g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
  }
  const pluck=(l,v,u=.5)=>{l.amp=Math.min(.045,l.amp+.034*v);l.live=3;at(l,u,c0);const n=hands.near(c0),a=hands.pan(c0),f=l.f*(l.peg?.on?.72:1);tone(f,.16*v*n,.55,0,f*.985,a,.003);tone(f*2.01,.07*v*n,.3,0,f*1.99,a,.002);breath(2400,.05*v*n,.03,0,1.4,a);heard('line')}
  for(const l of lines){
   tie(l.a,l.A);tie(l.b,l.B);const root=new T.Group(),mid=l.A.clone().lerp(l.B,.5),d=l.B.clone().sub(l.A),len=d.length();root.position.copy(mid);root.quaternion.setFromUnitVectors(V(1,0,0),d.normalize());scene.add(root)
   l.peg=hands.peg('line '+id+l.j,mid.clone(),{yaw:Math.atan2(d.z,d.x)+PI/2,when,material:'cloth',r:.22})
   const t=l.t=hands.add({kind:'line',id:'line '+id+l.j,root,material:'cloth',size:len,small:true,cursor:'tap',reach:2.6,when,shape:R=>[R.ColliderDesc.cuboid(len/2-.09,.045,.03)]})
   const along=p=>clamp(V().copy(p).sub(l.A).dot(d)/len,.08,.92);let held=.5
   t.tap=hit=>{pluck(l,1,hit?along(hit.point):.5);return true}
   t.grabbed=hit=>{held=along(hit.point)}
   // Between thumb and finger, and the fingers go along with it.
   t.knob=p=>{const u=along(p),turn=root.quaternion.clone();return {at:[0,0,0],axis:[1,0,0],out:V().copy(hands.camera.position).sub(p).applyQuaternion(turn.clone().invert()).setX(0).normalize().toArray(),r:.0055,as:'pinch',soft:true,cloud:rod(.0055,.1),now(a,q){at(l,u,a);q.copy(turn)}}}
   t.dragged=(dx,dy)=>{l.draw=clamp((l.draw||0)+Math.hypot(dx,dy)*.0012,0,.2);l.push=l.draw;l.pu=held;l.live=3}
   t.knocked=(v,_,o)=>{if(o?.kind==='loose')pluck(l,clamp(v,.2,1))}
  }
  let idle=0
  world.rules.push(()=>{const on=when();if(mesh.visible!==on){mesh.visible=on;for(const g of sets)g.visible=on}if(!on)for(const l of lines)if(l.peg?.on){const o=l.peg.on;hands.unhang(o);o.nudge=true;hands.store(o)}})
  const any=lines[0].t
  any.tick=(dt,now)=>{
   const e=hands.walk.data;if((e.x-list[0].at.x)**2+(e.z-list[0].at.z)**2>420)return
   let moved=line.stale;line.stale=false
   for(const o of list){
    const held=hands.grip?.thing===o.t
    if(o.pull&&!held){// Let go: most of it springs back, a little stays in the turf.
     const l=Math.hypot(...o.pull);o.set=[clamp(o.set[0]+(o.pull[0]-o.set[0])*.3,-.11,.11),clamp(o.set[1]+(o.pull[1]-o.set[1])*.3,-.11,.11)];o.pull=null;hands.store(o.t);const n=hands.near(o.at),a=hands.pan(o.at);sound('soil',.4*l*4*n,{pan:a});hands.knock('wood','turf',Math.min(.6,l*2.4),.9,a,n);world.emit('soil',{at:o.at.clone().setY(o.at.y+.13),n:4,dir:UP,speed:.4,spread:.9,size:.7});for(const l of lines)if(l.a===o||l.b===o)l.amp=Math.min(.03,l.amp+.016)}
    if(!(o.live>0))continue
    o.live-=dt;moved=true;const [gx,gz]=o.pull||o.set,k=o.pull?260:150,c=o.pull?26:5.2,n=Math.max(1,Math.ceil(dt/.012)),h=dt/n
    for(let i=0;i<n;i++){o.vx+=((gx-o.rx)*k-o.vx*c)*h;o.vz+=((gz-o.rz)*k-o.vz*c)*h;o.rx+=o.vx*h;o.rz+=o.vz*h}
    pose(o);if(o.pull&&Math.hypot(o.vx,o.vz)>.25&&(idle-=dt)<0){idle=.2;hands.scrape('creak',.3,.8,hands.pan(o.at),hands.near(o.at))}
   }
   for(const l of lines){
    // Walk against it and it gives, then snaps back behind you.
    c0.subVectors(l.B,l.A);const D=c0.length(),u=((e.x-l.A.x)*c0.x+(e.z-l.A.z)*c0.z)/(D*D),off=(e.x-l.A.x)*l.side.x+(e.z-l.A.z)*l.side.z
    if(u>.04&&u<.96&&Math.abs(off)<.3){const was=l.from??=Math.sign(off)||1;l.pu=u;l.push=off-was*.3;l.touch=true;l.live=2;if(Math.abs(l.push)>.34){l.from=-was;l.push=0;l.amp=.03;pluck(l,.8,u)}}
    else if(l.touch){l.touch=false;l.from=null;if(Math.abs(l.push)>.03)pluck(l,Math.min(1,Math.abs(l.push)*4),l.pu);l.push=0}
    if(l.draw&&hands.grip?.thing!==l.t){pluck(l,Math.min(1,.3+l.draw*5));l.draw=0;l.push=0}
    if((l.had||null)!==(l.peg.on||null)){l.had=l.peg.on;l.live=2;l.amp=.02}
    if(!(l.live>0)&&!moved)continue
    l.live=(l.live||0)-dt;l.phase+=dt*47;l.amp*=Math.exp(-dt*2.6);moved=true
   }
   if(moved){string();hands.shadow()}
  }
  for(const o of list)o.t.restore(s.things?.[o.t.id]?.[1])
  string();made[id]={list,lines,pluck}
 }
 return made
}
