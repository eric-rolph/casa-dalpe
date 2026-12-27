import * as T from 'three'
import {dice} from './craft.js'
import {breath,tone,heard} from './sound.js'
import {ground} from './world.js'
import {rod} from './pinch.js'

// The overgrown track. Canes bend and spring, catch on a sleeve and let go.
// Trunks rock in the bed they have made, and the bark comes away in plates.
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0),{clamp,lerp}=T.MathUtils
const rand=(a,b)=>a+Math.random()*(b-a)
export function brambles({game,state:s,hands,world,sound,shop,field,adopt,stone}){
 const {scene}=game,{kit,mats}=shop,{goods,tinder,trace,reveal,bed}=field,step=n=>()=>!!s.farm&&s.farm.clear===n
 const doing=n=>o=>o.id==='clear'&&s.farm?.clear===n
 const shades=[0x73832e,0xa99231,0xa6481f,0x61692c,0x596032,0x8b902f,0x995427]

 // ── Living canes ─────────────────────────────────────────────────────
 // Built once along an arch. Each point remembers how far up it grows, so
 // the whole cane can be bent without touching the leaves again.
 function growth(r,L,h,{leaves=18,berries=0,bare=false}={}){
  const line=t=>V(L*.62*t,h*Math.sin(t*2.25)*(1-.12*t),.05*L*Math.sin(t*3)*(r.k??=r()-.5)),k=kit(),pts=[]
  for(let i=0;i<=9;i++)pts.push(line(i/9))
  const curve=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(curve,18,.0068,7),p=g.attributes.position
  for(let i=0;i<p.count;i++){const a=i/8|0,c=line(a/18);p.setXYZ(i,lerp(c.x,p.getX(i),1-.62*a/18),lerp(c.y,p.getY(i),1-.62*a/18),lerp(c.z,p.getZ(i),1-.62*a/18))}
  k.add('plain',q=>new T.Color(0x7a3f27).lerp(new T.Color(0x8a8a3a),clamp(q.x/L*1.1,0,.8)),g)
  // Hooked thorns, all pointing back down the cane.
  for(let i=1;i<20;i++){const t=i/20,c=curve.getPointAt(t),d=curve.getTangentAt(t),a=i*2.4,n=V(-d.y*Math.cos(a),d.x*Math.cos(a),Math.sin(a)).normalize(),R=.0068*(1-.6*t),tip=c.clone().addScaledVector(n,R+.0085).addScaledVector(d,-.0055);k.rod('plain',0xb2593a,c.clone().addScaledVector(n,R*.6).toArray(),tip.toArray(),.0021,.0002,4)}
  const pos=[],uv=[],col=[],c=new T.Color(),card=(P,Q,l)=>{for(const i of [0,1,2,0,2,3]){pos.push(...P[i]);uv.push(...Q[i]);const f=l*(i>1?1.1:.74);col.push(c.r*f,c.g*f,c.b*f)}}
  if(!bare)for(let j=0;j<leaves;j++){
   const t=.16+.82*j/leaves,o=curve.getPointAt(t),b=j*2.399,len=.062+.055*r();if(!j)c.setHex(shades[r()*7|0]).lerp(new T.Color(0x6f6438),.18);else c.offsetHSL(.01*Math.sin(j*3),0,.02*Math.sin(j*5))
   for(const turn of [0,1.18,-1.18]){const d=b+turn,l=len*(turn?.8:1)*1.1,w=l*.37,ox=o.x+len*.3*Math.cos(b),oz=o.z+len*.3*Math.sin(b),oy=o.y+len*.13,sag=.3+.24*r(),at=(u,q)=>[ox+l*u*Math.cos(d)-q*w*Math.sin(d),oy+l*(.34*u-sag*u*u)+Math.abs(q)*w*.36,oz+l*u*Math.sin(d)+q*w*Math.cos(d)]
    for(let i=0;i<2;i++){const a=i/2,b=(i+1)/2;card([at(a,0),at(b,0),at(b,-1),at(a,-1)],[[.5,a],[.5,b],[0,b],[0,a]],.9);card([at(a,1),at(b,1),at(b,0),at(a,0)],[[1,a],[1,b],[.5,b],[.5,a]],1.03)}}
   k.rod('plain',0x8a6a2c,o.toArray(),[o.x+len*.32*Math.cos(b),o.y+len*.13,o.z+len*.32*Math.sin(b)],.0016,.0012,4)
  }
  if(!bare){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();const n=g.attributes.normal,u=V();for(let i=0;i<n.count;i++){u.fromBufferAttribute(n,i);if(u.y<0)u.negate();u.y+=.6;u.normalize().toArray(n.array,3*i)};k.add('leaf',null,g,null,null,-1)}
  const root=k.done('Bramble cane');root.children.forEach(o=>{if(o.name.endsWith('leaf')){o.geometry.computeBoundingSphere()}})
  // Fruit hangs in threes near the tip, and is picked one at a time.
  const fruit=[];for(let i=0;i<berries;i++){const t=.66+.1*(i/3|0)+.02*i,o=curve.getPointAt(Math.min(.99,t)),a=i*2.1,q=V(o.x+.026*Math.cos(a),o.y-.018-.01*(i%3),o.z+.026*Math.sin(a));fruit.push({t,q})}
  if(berries){const b=kit();for(const {q,t} of fruit){berry(b,q);b.rod('plain',0x7c5a2c,[q.x,q.y+.008,q.z],curve.getPointAt(Math.min(.99,t)).toArray(),.0011,.0011,4)}const g=b.done('fruit',root);g.children.sort((a,b)=>a.name<b.name?-1:1)}
  return {root,curve,fruit}
 }
 function berry(k,q){for(let m=0;m<15;m++){const e=m*2.4,l=(m+.5)/15,R=.0066*Math.sin(Math.acos(1-2*l));k.add('glaze',m%4?0x1d1026:0x3a1838,new T.IcosahedronGeometry(.0034,1),[q.x+R*Math.cos(e),q.y+.0075*(1-2*l),q.z+R*Math.sin(e)])}}
 // Somebody lives in there. Shake it and a wren ticks at you from the
 // thickest part, moves a little, and ticks again.
 let cross=0
 function scold(p){
  const now=world.now;if(now<cross||world.sky().night>.5||Math.random()<.35)return
  cross=now+rand(26,60);let at=.5;const x=p.x+rand(-.9,.9),z=p.z+rand(-.7,.7)
  for(let g=0;g<2+Math.random()*2;g++){
   const o=V(x+g*rand(-.5,.5),p.y,z+g*rand(-.4,.4)),n=hands.near(o),q=hands.pan(o),N=4+Math.random()*7|0
   for(let i=0;i<N;i++){const d=at+i*rand(.062,.078);breath(rand(4700,5400),.075*n*(1-.35*i/N),.013,d,5,q);breath(rand(2600,3100),.03*n,.009,d,3,q)}
   at+=N*.07+rand(.35,.9)
  }
  heard('wren')
 }
 const canes=[]
 function cane(id,x,z,yaw,L,h,seed,when,{berries=0,busy}={}){
  const made=growth(dice(seed*331),L,h,{berries}),{root,curve}=made;root.position.set(x,ground(x,z)-.01,z);root.rotation.y=yaw;scene.add(root)
  root.traverse(o=>o.userData.soft=true)
  const flex=[];root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,base=p.array.slice(),t=new Float32Array(p.count);for(let i=0;i<p.count;i++)t[i]=clamp(p.getX(i)/(L*.62),0,1)**1.6;p.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;flex.push({p,base,t})})
  const mid=curve.getPointAt(.62),tip=curve.getPointAt(.95),bead=u=>curve.getPointAt(u)
  const t=hands.add({kind:'cane',id,root,material:'bark',size:L,cursor:'open',reach:2.5,when,shape:R=>[.3,.55,.8].map(u=>{const p=bead(u);return R.ColliderDesc.ball(.055).setTranslation(p.x,p.y,p.z)})})
  Object.assign(t,{bx:0,bz:0,vx:0,vz:0,left:berries,L,box:new T.Box3().setFromCenterAndSize(mid,V(.1,.1,.1))})
  const right=V(Math.cos(yaw),0,-Math.sin(yaw)),fore=V(Math.sin(yaw),0,Math.cos(yaw)),here=()=>root.localToWorld(mid.clone()),drawn=[9,9]
  function bend(){
   if(Math.abs(t.bx-drawn[0])+Math.abs(t.bz-drawn[1])<.0012)return false
   drawn[0]=t.bx;drawn[1]=t.bz;const x=t.bx*right.x+t.bz*right.z,z=t.bx*fore.x+t.bz*fore.z,y=-(x*x+z*z)*.62/L
   for(const {p,base,t:u} of flex){const a=p.array;for(let i=0;i<u.length;i++){const k=u[i];a[3*i]=base[3*i]+x*k;a[3*i+1]=base[3*i+1]+y*k;a[3*i+2]=base[3*i+2]+z*k}p.needsUpdate=true}
   return true
  }
  const count=()=>{const f=root.children.find(o=>o.name==='fruit');if(!f)return;const each=made.fruit.length;for(const m of f.children){const n=m.geometry.attributes.position.count;m.geometry.setDrawRange(0,n/each*t.left)}}
  t.keep=()=>berries?t.left:undefined;t.restore=v=>{t.left=v??berries;count()};t.restore(s.things?.[id]?.[1])
  t.dawn=()=>{if(t.left<berries){t.left=berries;count();hands.store(t)}}
  const rustle=v=>{const p=here(),n=hands.near(p),q=hands.pan(p);breath(rand(2200,4300),.13*v*n,.14,0,.7,q);breath(rand(900,1700),.07*v*n,.2,.03,.8,q);heard('bramble')}
  const spring=v=>{const p=here();if(v>.3)scold(p)
   const n=hands.near(p),q=hands.pan(p);tone(rand(95,130),.12*v*n,.11,0,70,q,.002);rustle(v);if(v>.5)world.emit('leaf',{at:p,n:2+(v*2|0),dir:UP,speed:.5,spread:.9,size:.8,color:shades[Math.random()*7|0]})}
  t.tap=hit=>{if(t.left&&hit&&root.worldToLocal(V().copy(hit.point)).distanceTo(tip)<.24)return t.act(),true;const d=hands.camera.getWorldDirection(V());t.vx+=d.x*2.6;t.vz+=d.z*2.6;rustle(.7);return true}
  t.sign=()=>t.left?'eat':null
  t.act=()=>{
   if(!t.left||hands.held)return t.tap()
   t.left--;count();const k=kit();berry(k,V(0,.009,0));const g=k.done('Blackberry');g.position.copy(root.localToWorld(tip.clone()));scene.add(g)
   const o=hands.spawn(g,{material:'fruit',mass:.02,shape:'ball',hold:[.12,-.12,-.32]});world.food(o,{bites:1,flesh:0x5a1636,radius:.012,crumbs:false});o.round=true
   const p=g.position;breath(3600,.05*hands.near(p),.03,0,2,hands.pan(p));heard('pick');t.vx+=rand(-.6,.6);t.vz-=.6;if(o.body)hands.take(o);hands.store(t)
  }
  t.dragged=(dx,dy,g)=>{const f=.0021*g.far,c=hands.camera,r=V().setFromMatrixColumn(c.matrixWorld,0),d=c.getWorldDirection(V()).setY(0).normalize();t.pull??=[t.bx,t.bz];t.pull[0]=clamp(t.pull[0]+r.x*dx*f-d.x*dy*f,-.62,.62);t.pull[1]=clamp(t.pull[1]+r.z*dx*f-d.z*dy*f,-.62,.62);t.arm=Math.hypot(...t.pull)}
  let creak=0,skip=0
  t.tick=(dt,now)=>{
   const eye=walk().data,ex=eye.x-root.position.x-mid.x*right.x,ez=eye.z-root.position.z-mid.x*right.z,d2=ex*ex+ez*ez
   if(d2>150)return
   const g=hands.grip?.thing===t,w=world.wind(root.position)
   if(t.pull&&!g){spring(Math.min(1,t.arm*2));t.pull=null}
   // Walking into it: the cane gives, hooks the sleeve, and is dragged a
   // short way before it whips back.
   const cx=root.position.x+right.x*mid.x+t.bx*.6,cz=root.position.z+right.z*mid.x+t.bz*.6,px=cx-eye.x,pz=cz-eye.z,d=Math.hypot(px,pz),sp=Math.hypot(eye.vx,eye.vz)
   let fx=0,fz=0
   if(d<.44&&h>.4){fx+=px/(d||1)*(.44-d)*170;fz+=pz/(d||1)*(.44-d)*170;if(sp>.5&&!t.hooked&&(t.sore||0)<now){t.hooked=[eye.x-t.bx,eye.z-t.bz];rustle(.7);hands.scrape('cloth',.7,.3,0,1)}}
   if(t.hooked){const hx=eye.x-t.hooked[0],hz=eye.z-t.hooked[1],far=Math.hypot(hx,hz);if(far>.5||now-(t.since??=now)>1.6){t.hooked=null;t.since=null;t.sore=now+2.2;spring(clamp(far*1.8,.2,1))}else{fx+=(hx-t.bx)*140;fz+=(hz-t.bz)*140}}
   if(t.pull){fx+=(t.pull[0]-t.bx)*320;fz+=(t.pull[1]-t.bz)*320;if(t.arm>.45&&(creak-=dt)<0){creak=.3;hands.scrape('creak',.18,.4,...(p=>[hands.pan(p),hands.near(p)])(here()))}}
   fx+=w.x*(2.2+1.2*Math.sin(now*3.1+seed));fz+=w.z*(2.2+1.2*Math.cos(now*2.7+seed))
   const n=Math.max(1,Math.ceil(dt/.012)),e=dt/n
   for(let i=0;i<n;i++){t.vx+=(fx-62*t.bx-(t.pull||t.hooked?17:3.6)*t.vx)*e;t.vz+=(fz-62*t.bz-(t.pull||t.hooked?17:3.6)*t.vz)*e;t.bx=clamp(t.bx+t.vx*e,-.7,.7);t.bz=clamp(t.bz+t.vz*e,-.7,.7)}
   // Far away a breath of wind needs no new geometry every frame.
   if(d2>36&&(skip=(skip+1)%3))return
   if(bend()&&Math.abs(t.vx)+Math.abs(t.vz)>.5)hands.shadow()
  }
  // It is taken between thumb and fingers, where it was touched, and the hand
  // goes along as it bends.
  t.knob=p=>{
   const l=root.worldToLocal(V().copy(p)),c=V();let u=.5,best=9;for(let i=3;i<18;i++){const d=curve.getPointAt(i/20,c).distanceToSquared(l);if(d<best){best=d;u=i/20}}
   const at=curve.getPointAt(u),k=clamp(at.x/(L*.62),0,1)**1.6,turn=new T.Quaternion().setFromUnitVectors(V(1,0,0),curve.getTangentAt(u)),out=root.worldToLocal(V().copy(hands.camera.position)).sub(at).applyQuaternion(turn.clone().invert()).setX(0).normalize()
   return {at:[0,0,0],axis:[1,0,0],out:out.toArray(),r:.0065,as:'pinch',soft:true,cloud:rod(.0065,.11),now(a,q){
    const x=t.bx*right.x+t.bz*right.z,z=t.bx*fore.x+t.bz*fore.z;root.localToWorld(a.set(at.x+x*k,at.y-(x*x+z*z)*.62/L*k,at.z+z*k));root.getWorldQuaternion(q).multiply(turn)}}
  }
  t.report=()=>({bend:Math.round(Math.hypot(t.bx,t.bz)*100)/100,left:t.left,hooked:!!t.hooked})
  if(busy)t.work=o=>!busy(o);canes.push(t);return t
 }
 const walk=()=>hands.walk
 // Along the near edge of the bend, reaching over the track.
 for(const [i,[x,z,yaw,L,h,b]] of [[-2.55,12.28,-.35,1.15,.78,6],[-1.85,12.42,2.7,1.02,.7,0],[-1.12,12.36,-1.2,1.2,.84,5],[-.42,12.3,.3,1.05,.72,0],[.35,12.2,-2.2,1.18,.8,6],[1.02,12.02,-.5,1.0,.66,0],[-3.4,12.18,-1.9,1.1,.72,4],[1.55,11.55,-.2,.95,.62,3]].entries())cane('bramble '+i,x,z,yaw,L,h,i+3,step(0),{berries:b,busy:doing(0)})
 for(const [i,[x,z,yaw,L,h,b]] of [[3.0,10.05,-1.7,.9,.55,3],[5.05,9.55,-1.2,.92,.6,0]].entries())cane('larch bramble '+i,x,z,yaw,L,h,i+21,step(1),{berries:b})
 for(const [i,[x,z,yaw,L,h,b]] of [[3.45,3.6,-2.4,1.0,.66,4],[7.75,4.75,-.9,1.05,.7,0]].entries())cane('slide bramble '+i,x,z,yaw,L,h,i+31,step(2),{berries:b,busy:doing(2)})
 for(let i=0;i<5;i++){const x=[-2.2,-1.45,-.05,.75,1.3][i],z=[12.75,12.62,12.7,12.5,12.35][i];stone('bramble stone '+i,[.17+.05*Math.sin(i*4),.07+.02*Math.cos(i*3),.14+.04*Math.cos(i*5)],i+40,[[step(0),[x,ground(x,z)-.008,z],i*1.7]],{kind:['louse','beetle','worm',null,'louse'][i],busy:doing(0)})}

 // ── Cut canes by the sign ────────────────────────────────────────────
 // Dry, light, and good for lighting a fire. Bent hard enough, they snap.
 const cut=()=>!!s.farm&&s.farm.clear>0
 function stick(id,seed,len,homes,brief=null){
  const k=kit(),r=dice(seed*77+1),pts=[];for(let i=0;i<=6;i++)pts.push(V((i/6-.5)*len,.008+.05*len*Math.sin(i/6*PI)*(r()*.6+.4),.02*Math.sin(i*1.3+seed)*len))
  const c=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(c,16,.0072,7);k.add('plain',p=>new T.Color(0x8d5a38).lerp(new T.Color(0x6b4a30),.5+.5*Math.sin(p.x*21)),g)
  for(let i=1;i<14;i++){const t=i/14,p=c.getPointAt(t),a=i*2.4,n=V(0,Math.cos(a),Math.sin(a));k.rod('plain',0x7a4a30,p.clone().addScaledVector(n,.005).toArray(),p.clone().addScaledVector(n,.0145).add(V(-.004,0,0)).toArray(),.0018,.0003,4)}
  for(const e of [0,1])k.add('plain',0xd8c08a,new T.CylinderGeometry(.0066,.0066,.0016,8).rotateZ(PI/2),pts[e*6].toArray())
  const m=k.done('Cut cane'),o={material:'bark',mass:.07*len+.02,shape:'box',hold:[.17,-.2,-.5],face:PI/2-.4,sign:'shake'}
  const t=brief?hands.spawn((m.position.copy(brief),scene.add(m),m),o):goods(id,m,o,homes,{busy:o=>o.id==='clear',seat:.25})
  t.use=()=>{
   const p=t.root.position,n=hands.near(p),q=hands.pan(p)
   if(!t.brief&&!t.bowed){t.bowed=1;for(let i=0;i<3;i++)breath(rand(700,1100),.1*n,.12,i*.13,1,q);heard('swish');t.whip=.45;return}
   if(t.brief&&len<.3)return
   breath(4800,.22*n,.03,0,1,q);tone(410,.13*n,.05,0,260,q,.001);sound('chop',.12*n,{pan:q});heard('snap')
   world.emit('chip',{at:p,n:5,dir:UP,speed:.9,spread:.9,size:.6});const at=p.clone();hands.vanish(t);const a=stick(null,seed+1,len/2,null,at.clone().add(V(.02,0,0))),b=stick(null,seed+2,len/2,null,at.clone().add(V(-.02,.03,0)));if(a.body)hands.take(a);b.body?.setLinvel({x:rand(-.4,.4),y:.9,z:rand(-.4,.4)},true)
  }
  t.tick=(dt,now)=>{if(t.whip>0){t.whip-=dt;t.gripTurn=new T.Quaternion().setFromEuler(new T.Euler(0,.9*Math.sin(t.whip/.45*PI*2),0))}else t.gripTurn=null}
  t.taken=()=>{t.bowed=0};t.returns=2;if(!brief)bed(t);return tinder(t,{time:5,size:.2})
 }
 for(let i=0;i<5;i++)stick('cut cane '+i,i+1,.72+.1*Math.sin(i*3),[[cut,[-3.72+.12*Math.sin(i*2),ground(-3.8,10.75)+.12+.022*i,10.82+.05*i],.15*Math.sin(i*4)]])

 // ── Windthrown larches ───────────────────────────────────────────────
 // Push, and the trunk rocks up the side of its own hollow. A good shove
 // carries it over into the next one.
 const rot=new T.Quaternion()
 function trunk(id,name,ang,r,len){
  const own=scene.getObjectByName(name);if(!own)return null
  const at=own.position.clone(),dir=V(Math.cos(ang),(ground(at.x+Math.cos(ang),at.z+Math.sin(ang))-ground(at.x-Math.cos(ang),at.z-Math.sin(ang)))/2,Math.sin(ang)).normalize(),n=V().crossVectors(dir,UP).normalize()
  const root=adopt(own,{name,pivot:at}),yaw=Math.atan2(-dir.z,dir.x)
  const bed=trace('earth').lay(at.x,at.z,len*1.02,r*3,yaw),grass=trace('grass').lay(at.x+n.x*.3,at.z+n.z*.3,len*.98,r*2.6,yaw),shade=trace('shade').lay(at.x,at.z,len*1.08,r*3.4,yaw)
  const p0=root.position.clone(),riders=[];let seen=0,last=0
  const t=hands.axis(id,{root,min:-.2,max:.62,start:0,mass:4.5,friction:.35,bounce:.12,material:'wood',size:len,reach:2.6,cursor:'push',creak:null,rolls:true,
   pose:v=>{const hump=.035*(1-Math.cos(v/.42*2*PI))*.5;root.position.copy(p0).addScaledVector(n,v);root.position.y+=hump+(ground(p0.x+n.x*v,p0.z+n.z*v)-ground(p0.x,p0.z));root.quaternion.setFromAxisAngle(dir,-v/r*.92);root.updateMatrixWorld(true)},
   drag:()=>n.clone(),gust:()=>-3.4*Math.sin(t.value/.42*2*PI),
   changed:v=>{
    for(const o of riders)o.perch()
    shade.lay(p0.x+n.x*v,p0.z+n.z*v,len*1.08,r*3.4,yaw)
    const k=Math.abs(v-last);if(k>.05){last=v;const n1=hands.near(root.position),q=hands.pan(root.position);sound('root',.3*n1,{pan:q});breath(rand(180,320),.22*n1,.16,0,.9,q);breath(rand(1400,2300),.06*n1,.12,.02,.8,q);heard('trunk')}
    if(!seen&&Math.abs(v)>.2){seen=1;for(let i=0;i<2;i++){const e=rand(-.32,.32)*len;reveal(i?'worm':'louse',V(p0.x+dir.x*e,0,p0.z+dir.z*e))}if(world.sky().rain)reveal('salamander',V(p0.x,0,p0.z))}else if(Math.abs(v)<.05)seen=0
   },sounds:{start:null,stop:v=>hands.knock('wood','turf',v,1.6,hands.pan(root.position),hands.near(root.position))}})
  {const inv=root.quaternion.clone().invert(),e=new T.Quaternion().setFromUnitVectors(UP,dir.clone().applyQuaternion(inv));t.shape=R=>[R.ColliderDesc.cylinder(len/2,r*.94).setRotation(e)]}
  t.tap=hit=>{const d=hands.camera.getWorldDirection(V());t.v+=(d.dot(n)>0?1:-1)*.95;hands.physics.movers.add(t);t.moving=true;hands.knock('bark','cloth',.4,.6,hands.pan(root.position),hands.near(root.position));return true}
  t.tick=()=>{field.weigh(t);const g=t.shown?Math.min(1,Math.abs(t.value)/.16):0;bed.show(.95*g);grass.show(.6*g);shade.show(t.shown?.9:0)}
  world.rules.push(()=>{if(!t.shown)for(const q of [bed,grass,shade])q.show(0)})
  t.dir=dir;t.n=n;t.r=r;t.at=p0
  t.stick=o=>riders.push(o);return t
 }
 const big=trunk('windthrown larch','Windthrown larch',-.32,.21,4.42),top=trunk('windthrown top','Windthrown top',-.11,.15,3.22)
 // Where the plate tore away the edge is ragged.
 const torn=g=>{const p=g.attributes.position,W=15;for(let i=0;i<p.count;i++){const c=i%W,r=i/W|0,k=c<2||c>12?1:0,e=r<2||r>8?1:0;if(e)p.setY(i,p.getY(i)*(1-.2*Math.abs(Math.sin(c*2.3+r))));if(k)p.setX(i,p.getX(i)*(1-.2*Math.abs(Math.sin(r*1.9+c))))}return g}
 // Plates of bark with the beetles' galleries written underneath.
 const letters=shop.painted(256,q=>{
  q.fillStyle='#c99a62';q.fillRect(0,0,256,256);const r=dice(66);for(let i=0;i<200;i++){q.fillStyle=i%2?'#b07f4a22':'#e8c48c22';q.fillRect(r()*256,0,1+r()*3,256)}
  q.lineCap='round';for(let m=0;m<4;m++){const x=34+m*62,y0=30+r()*30,y1=200+r()*30;q.strokeStyle='#5d3a1ee0';q.lineWidth=5;q.beginPath();q.moveTo(x,y0);q.lineTo(x+6,y1);q.stroke()
   for(let i=0;i<20;i++)for(const e of [-1,1]){const y=y0+8+(y1-y0-14)*i/20;let a=e*(.1+(i-10)*.05)+(e>0?0:PI),u=x+e*3,v=y;q.lineWidth=1.1;q.strokeStyle='#6b431fd0';q.beginPath();q.moveTo(u,v);for(let j=0;j<6;j++){a+=(r()-.5)*.35;u+=Math.cos(a)*4.4;v+=Math.sin(a)*4.4;q.lineTo(u,v);q.lineWidth=1+j*.3}q.stroke();q.fillStyle='#4a2c14';q.beginPath();q.arc(u,v,1.9,0,7);q.fill()}}
 })
 function plate(i,t,u,turn,len,arc){
  if(!t)return
  const R=t.r*(1-.1*(u/2.2+.5))+.004,shell=(ro,th,f=1)=>{const g=new T.CylinderGeometry(ro,ro,len*f,14,10,true,-arc*f/2,arc*f),p=g.attributes.position,uv=g.attributes.uv;for(let j=0;j<p.count;j++){const y=p.getY(j),a=Math.atan2(p.getX(j),p.getZ(j)),e=1-.12*Math.abs(Math.sin(a*9+y*13));p.setY(j,y*(Math.abs(y)>len*.45?e:1));const k=1+th*(.35*Math.sin(a*14+y*5)+.3*Math.sin(y*31));p.setX(j,p.getX(j)*k);p.setZ(j,p.getZ(j)*k);uv.setXY(j,a/arc+.5,ro<R+.005?y/len+.5:y*1.1)}g.computeVertexNormals();return g}
  const k=kit();k.add('bark',p=>new T.Color(0xfbdac1).multiplyScalar(.86+.14*Math.sin(p.y*41)),shell(R+.014,.05),[0,0,-R]);const inner=shell(R+.0015,0);{const j=inner.index.array;for(let a=0;a<j.length;a+=3){const b=j[a];j[a]=j[a+1];j[a+1]=b}inner.computeVertexNormals()}k.add('plain',0x9a6a3e,inner,[0,0,-R])
  // Close the edge so it has the thickness of real bark.
  for(const e of [-1,1]){const g=new T.PlaneGeometry(.0125,len*.96,1,8);g.rotateY(-PI/2+e*arc/2).translate(Math.sin(e*arc/2)*(R+.0078),0,Math.cos(arc/2)*(R+.0078)-R);k.add('plain',0x6e4a2e,g)}
  const g=k.done('Plate of bark');g.traverse(o=>{if(o.isMesh)o.material=o.material===mats.bark?mats.bark:o.material})
  const face=V(0,1,0).applyAxisAngle(t.dir,turn),side=t.dir.clone(),third=V().crossVectors(side,face)
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(third,side,face)),p=t.at.clone().addScaledVector(t.dir,u).addScaledVector(face,R+.001)
  // The written wood stays on the trunk and turns with it, also when the
  // trunk had been rolled before the page was closed.
  const rolled=t.value;t.pose(0)
  const under=new T.Mesh(torn(shell(R-.0035,0,.84)),new T.MeshStandardMaterial({map:letters,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1}));under.material.map.repeat.set(1,1);under.position.copy(p).addScaledVector(face,-R).sub(t.root.position);under.quaternion.copy(q);under.receiveShadow=true;under.userData.trim=true;t.root.add(under)
  const when=()=>!!s.farm&&s.farm.clear<=1
  const o=goods('larch bark '+i,g,{material:'bark',mass:.35,shape:'box',hold:[.14,-.22,-.48],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(-1.1,0,0)),upright:new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,0)),sign:'look'},[[when,p.toArray(),q]],{seat:.4})
  const local=t.root.matrixWorld.clone().invert().multiply(new T.Matrix4().compose(p,q,V(1,1,1))),sc=V(),held=()=>{const k=s.things?.[o.id];o.stuck=!k||k[7]===0;if(o.stuck&&k)delete s.things[o.id]};held();t.pose(rolled)
  o.perch=()=>{if(!o.stuck||o.held)return;new T.Matrix4().multiplyMatrices(t.root.matrixWorld,local).decompose(o.root.position,o.root.quaternion,sc);o.root.updateMatrixWorld(true);o.home.p.copy(o.root.position);o.home.q.copy(o.root.quaternion);if(o.body){o.body.setTranslation(o.root.position,false);o.body.setRotation(o.root.quaternion,false);hands.physics.touch()}}
  o.perch();o.exact=true
  // Until somebody pulls it off, its place is wherever the trunk is.
  o.keep=()=>o.stuck?0:1;o.restore=()=>{held();o.perch()}
  o.taken=()=>{if(!o.stuck)return;o.stuck=false;const p=o.root.position,n=hands.near(p),a=hands.pan(p);for(let j=0;j<6;j++)breath(rand(1200,3800),.16*n,.03,j*.035+rand(0,.02),1.2,a);sound('chop',.14*n,{pan:a});heard('peel');world.emit('chip',{at:p,n:8,dir:UP,speed:.6,spread:.9,color:0x7a5333});setTimeout(()=>reveal(i%2?'louse':'beetle',p,p.y-.02),200)}
  // Turn it over in the hand to read the galleries.
  o.use=()=>{o.flip=!o.flip;o.gripTurn=new T.Quaternion().setFromEuler(new T.Euler(o.flip?1.7:-1.1,0,0));hands.scrape('cloth',.5,.3,0,1)}
  const inside=g.children.find(o=>o.material===mats.plain);if(inside){const m=new T.MeshStandardMaterial({map:letters,color:0xd9b48c,roughness:.9});m.name='galleries';inside.material=m}
  t.stick(o);bed(o);return tinder(o,{time:7,size:.24})
 }
 plate(0,big,-.9,.25,.52,1.25);plate(1,big,.35,-.35,.44,1.1);plate(2,top,.55,.15,.36,1.15)

 // ── A see-saw nobody built ───────────────────────────────────────────
 // A snapped limb lies across the trunk. Put something on the high end.
 if(big){
  const u=1.02,L=2.3,r=.043,c=big.at.clone().addScaledVector(big.dir,u);c.y+=big.r*.93+r
  const g=new T.Group(),k=kit(),len=L/2;g.position.copy(c);g.quaternion.setFromUnitVectors(V(1,0,0),big.n.clone().setY(0).normalize());scene.add(g)
  const pts=[];for(let i=0;i<=8;i++)pts.push(V((i/8-.5)*L,.014*Math.sin(i*1.7),.018*Math.sin(i*1.1)));const line=new T.CatmullRomCurve3(pts),tube=new T.TubeGeometry(line,34,r,13),uv=tube.attributes.uv,p=tube.attributes.position
  for(let i=0;i<p.count;i++){const a=(i/14|0)/34,o=line.getPointAt(Math.min(1,a)),f=1.06-.4*a+.05*Math.sin(a*60)*Math.sin(i%14);p.setXYZ(i,p.getX(i),o.y+(p.getY(i)-o.y)*f,o.z+(p.getZ(i)-o.z)*f);uv.setXY(i,uv.getY(i)*.4,uv.getX(i)*L*.9)}
  tube.computeVertexNormals();k.add('bark',q=>new T.Color(0xf0cdb2).multiplyScalar(.85+.15*Math.sin(q.x*17)),tube)
  for(let i=0;i<6;i++){const a=.12+.14*i,o=line.getPointAt(a),b=i*2.2;k.rod('bark',0xc49a78,[o.x,o.y+.02*Math.cos(b),o.z+.02*Math.sin(b)],[o.x+.05,o.y+.075*Math.cos(b),o.z+.075*Math.sin(b)],.0095,.006,7)}
  for(let i=0;i<9;i++)k.rod('plain',0xdab27c,[-L/2,.02*Math.cos(i*2.1),.02*Math.sin(i*2.1)],[-L/2-.03-.05*Math.abs(Math.sin(i*3)),.024*Math.cos(i*2.1),.024*Math.sin(i*2.1)],.011,.0012,5)
  k.done('Broken limb',g)
  const along=big.n.clone().setY(0).normalize(),side=big.dir.clone().setY(0).normalize(),reachDown=Math.asin(clamp((c.y-ground(c.x,c.z)-r)/len,0,.9)),axis=V().crossVectors(along,UP).normalize()
  let load=0,look=0
  const t=hands.hinge('see-saw',g,{axis,min:-reachDown,max:reachDown,start:-reachDown,mass:1.5,friction:.25,bounce:.22,material:'wood',size:1.6,when:step(1),reach:2.5,cursor:'push',creak:'creak',creakEvery:.18,gust:()=>-2.1-load,
   sounds:{start:null,stop:v=>{const e=t.value<0?-1:1,p=c.clone().addScaledVector(along,e*len*.96).setY(c.y-.3);hands.knock('wood','turf',Math.min(1,v*2),1,hands.pan(p),hands.near(p));world.emit('soil',{at:p,n:4,dir:UP,speed:.5,spread:.8})}}})
  t.shape=R=>[R.ColliderDesc.cuboid(len,r*.86,r*.86)]
  // A thump on the raised end, or a stone left on it, tips the balance.
  t.knocked=(v,_,o)=>{if(!o||o.kind!=='loose')return;const a=o.root.position.clone().sub(c).dot(along);t.v+=clamp(-a*v*Math.min(4,o.mass)*.9,-3.5,3.5);hands.physics.movers.add(t);t.moving=true}
  t.tap=hit=>{const a=hit?hit.point.clone().sub(c).dot(along):1;t.v+=a>0?-2.3:2.3;hands.physics.movers.add(t);t.moving=true;hands.knock('wood','cloth',.35,1,hands.pan(c),hands.near(c));return true}
  t.keep=()=>0;t.restore=()=>{t.value=-reachDown;t.pose(t.value)}
  t.tick=dt=>{
   if((look-=dt)<0&&hands.physics){look=.18;let m=0;for(const o of hands.physics.loose){if(!o.shown||o.held||o.peg)continue;const d=o.root.position.clone().sub(c),a=d.dot(along);if(Math.abs(a)>len+.1||Math.abs(d.dot(side))>.25)continue;const h=Math.sin(t.value)*a;if(d.y-h>-.03&&d.y-h<.28)m+=o.mass*a*2.4}
    if(Math.abs(m-load)>.3){load=m;hands.physics.movers.add(t);t.moving=true}}
   field.weigh(t)
  }
  t.bowl=()=>load
 }

 // ── The old waymark in the thorns ────────────────────────────────────
 const mark=scene.getObjectByName('Old waymark')
 if(mark){
  const root=adopt(mark,{name:'Old waymark',pivot:mark.position.clone().setY(mark.position.y-.06)}),q0=root.quaternion.clone(),axis=V(.3,0,1).normalize(),hollow=trace('earth').lay(root.position.x,root.position.z,.5,.5)
  const nail=hands.peg('waymark nail',V(),{yaw:PI,when:step(0),material:'iron',r:.2}),local=V(-.07,1.13,.03)
  const t=hands.axis('waymark',{root,min:-.12,max:.42,start:0,mass:2,friction:2.6,bounce:.05,material:'wood',size:1.2,reach:2.5,cursor:'push',creak:'creak',creakEvery:.14,
   pose:a=>{root.quaternion.copy(q0).multiply(rot.setFromAxisAngle(axis,a));root.updateMatrixWorld(true);nail.at.copy(local).applyMatrix4(root.matrixWorld);if(nail.on)nail.on.svx+=.03},
   drag:()=>axis.clone().cross(UP).normalize()})
  t.tick=()=>hollow.show(.35+Math.min(.6,Math.abs(t.value)*2.4))
  world.rules.push(()=>{if(t.shown)return;hollow.show(0);if(nail.on){const o=nail.on;hands.unhang(o);o.nudge=true;hands.store(o)}})
  t.work=o=>!doing(0)(o);t.box=new T.Box3(V(-.05,.4,-.05),V(.05,1.2,.05))
 }
 return {canes,cane,stick,big,top}
}
