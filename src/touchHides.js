import * as T from 'three'
import {Joinery,follow,tint,black,steel} from './joinery.js'
import {hatches,hatchFlap,hatchPin,hatchEye,onWall} from './leafwork.js'
import {knock,scrape} from './knock.js'
import {groan} from './touchOpenings.js'
import {texture} from './houses.js'

// The loft hatches with their cords, the flower boxes under the front
// windows, and two boards that somebody once put things beneath.
const {sin,cos,PI,abs,max,min,random,hypot}=Math,TAU=2*PI,{clamp,lerp,smoothstep}=T.MathUtils
const V=(...a)=>new T.Vector3(...a),UP=V(0,1,0)
const HATCH=1.18

// Saw a board across its length. Every attribute is cut with it, and the new
// ends are closed with dark end grain.
export function saw(geo,axis,cuts){
 const g=geo.index?geo.toNonIndexed():geo,names=Object.keys(g.attributes),P=g.attributes.position,n=P.count
 const edges=[-Infinity,...cuts,Infinity],out=edges.slice(1).map(()=>Object.fromEntries(names.map(k=>[k,[]])))
 const read=i=>Object.fromEntries(names.map(k=>{const a=g.attributes[k];return [k,Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))]}))
 const mix=(a,b,t)=>Object.fromEntries(names.map(k=>[k,a[k].map((v,j)=>v+(b[k][j]-v)*t)]))
 const trim=(poly,side,at)=>{
  const r=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],p=(a.position[axis]-at)*side,q=(b.position[axis]-at)*side
   if(p>=0)r.push(a);if(p>=0!==q>=0)r.push(mix(a,b,p/(p-q)))}return r}
 for(let i=0;i<n;i+=3){
  const t=[read(i),read(i+1),read(i+2)]
  out.forEach((o,k)=>{
   let q=t;if(edges[k]>-Infinity)q=trim(q,1,edges[k]);if(edges[k+1]<Infinity)q=trim(q,-1,edges[k+1])
   for(let j=1;j<q.length-1;j++)for(const v of [q[0],q[j],q[j+1]])for(const a of names)o[a].push(...v[a])
  })
 }
 return out.map((o,k)=>{
  if(!o.position.length)return null
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<o.position.length;i++){lo[i%3]=min(lo[i%3],o.position[i]);hi[i%3]=max(hi[i%3],o.position[i])}
  const [b,c]=[0,1,2].filter(i=>i!==axis),shade=o.color?.slice(0,3).map(v=>v*.62)
  for(const [at,s] of [[edges[k],-1],[edges[k+1],1]]){
   if(!isFinite(at))continue
   const pt=(x,y)=>{const p=[0,0,0];p[axis]=at;p[b]=x?hi[b]-.002:lo[b]+.002;p[c]=y?hi[c]-.002:lo[c]+.002;return p},N=[0,0,0];N[axis]=s
   const ccw=axis===1?-s:s
   for(const t of [[[0,0],[1,0],[1,1]],[[0,0],[1,1],[0,1]]])for(const [x,y] of ccw>0?t:[t[0],t[2],t[1]]){
    for(const a of names){
     if(a==='position')o[a].push(...pt(x,y));else if(a==='normal')o[a].push(...N);else if(a==='color')o[a].push(...shade,...(g.attributes.color.itemSize>3?[1]:[]));else if(a==='uv')o[a].push(.3+x*.06,.4+y*.03)
     else o[a].push(...Array(g.attributes[a].itemSize).fill(0))
    }
   }
  }
  const r=new T.BufferGeometry();for(const a of names)r.setAttribute(a,new T.Float32BufferAttribute(o[a],g.attributes[a].itemSize));r.computeBoundingBox();return r
 })
}
const join=list=>{
 list=list.filter(Boolean);if(!list.length)return null
 const g=new T.BufferGeometry();for(const k of Object.keys(list[0].attributes)){const n=list[0].attributes[k].itemSize;g.setAttribute(k,new T.Float32BufferAttribute(list.flatMap(q=>Array.from(q.attributes[k].array)),n))}
 return g
}
const cord=()=>{const j=new Joinery(3);j.rod([[0,0,0],[0,1,0]],.0032,{sides:5,color:tint(0xb39a6d),look:()=>[0,0,0,0]});return j.done()}
const toggle=()=>{const j=new Joinery(8);j.rod([[0,-.052,0],[0,-.044,0],[0,-.02,0],[0,.012,0],[0,.02,0]],t=>[.006,.0125,.015,.0085,.004][Math.round(t*4)],{sides:10,color:tint(0xb98a57),look:()=>[0,0,0,.85]});return j.done()}

export const hides={
 shapes(C,kit){
  const e=C.hides={flaps:hatches.map((_,k)=>hatchFlap(k)),cord:cord(),toggle:toggle()}
  return {list:[...e.flaps,e.cord,e.toggle]}
 },
 build(C,kit){
  hatches.forEach((h,k)=>hatch(C,kit,h,k))
  flowerBoxes(C,kit)
  if(C.A)floorboard(C,kit)
  else deckboard(kit)
 }
}

// ── Loft hatches ───────────────────────────────────────────────────────
function hatch(C,{hands,world,game},h,k){
 const E=C.hides,id='hatch '+C.id+' '+h.key,flap=C.wood.leaf(E.flaps[k],onWall(h,...hatchPin),'Loft '+id),zero=flap.quaternion.clone(),turn=new T.Quaternion()
 const eye=C.world(onWall(h,...hatchEye)),rest=1.72,run=[0,1].map(()=>{const o=new T.Group();o.name='Hatch cord';game.scene.add(o);C.wood.twin(o,E.cord);return o})
 const staple=V(...onWall(h,-.3,4.3,-.452)).sub(V(...onWall(h,...hatchPin))),tip=V(),dir=V()
 const root=new T.Group();root.name='Hatch pull';root.position.set(eye.x,eye.y-(eye.y-C.h.y-rest),eye.z);game.scene.add(root);C.wood.twin(root,E.toggle)
 // Whoever pulls it draws it away from the rough stones a little.
 const y0=root.position.y,off=C.world(onWall(h,hatchEye[0],hatchEye[1],hatchEye[2]-1)).sub(eye).normalize(),reach=a=>tip.copy(staple).applyAxisAngle(UP,-a).applyQuaternion(zero).add(flap.position).distanceTo(eye),full=reach(0),travel=full-reach(HATCH)
 const between=(o,a,b)=>{dir.subVectors(b,a);const l=dir.length();o.position.copy(a);o.quaternion.setFromUnitVectors(UP,dir.divideScalar(l));o.scale.set(1,l,1);o.updateMatrixWorld(true);follow(o)}
 const voice={hz:290+k*130+(C.A?0:70),grit:.8,wood:k===0},end=V()
 let last=0,creaked=0,sway=0,swayV=0
 let t;t=hands.axis(id,{root,min:0,max:1,start:0,mass:.9,friction:4.2,bounce:.05,drag2:2.2,material:'wood',size:.2,small:true,cursor:'fist',creak:null,when:C.built,reach:2.6,
  pose(a){root.position.set(eye.x+off.x*.07*a,y0-a*travel,eye.z+off.z*.07*a);root.updateMatrixWorld(true)},drag:()=>V(0,-travel,0),knob:{at:[0,-.016,0],axis:[0,1,0],r:.013,as:'bar'},
  shape:R=>[R.ColliderDesc.cylinder(.05,.024).setTranslation(0,-.015,0),R.ColliderDesc.cylinder(.3,.012).setTranslation(0,.33,0)],
  sounds:{start:()=>scrape('rope',.5,.3,hands.pan(root.position),hands.near(root.position)),stop:(vol,p)=>knock('wood',t.value<.1?'wood':'stone',vol*.9,.6,p,hands.near(flap.position))},
  changed(x,quiet,speed=0){
   t??=this
   // Solve the leaf from the length of cord drawn through the eye.
   let lo=0,hi=HATCH;const want=full-x*travel;for(let i=0;i<14;i++){const m=(lo+hi)/2;reach(m)>want?lo=m:hi=m}
   const a=x<.002?0:(lo+hi)/2;reach(a);flap.quaternion.copy(zero).premultiply(turn.setFromAxisAngle(UP,-a));flap.updateMatrixWorld(true);follow(flap);follow(root)
   between(run[0],eye,tip.clone());between(run[1],root.position,end.copy(eye).setY(eye.y-.012))
   C.hatch[k]=smoothstep(a,.02,1);C.dirty=true
   if(!quiet){
    creaked+=abs(x-last);swayV+=(random()-.5)*.1
    if(creaked>.09){creaked=0;groan(voice,abs(speed),.4,hands.pan(flap.position),hands.near(flap.position))}
    if(last<.02&&x>.02&&!t.dusted){t.dusted=true;world.emit('dust',{at:flap.position.clone(),n:16,box:V(.3,.3,.3),dir:V(0,-1,0),speed:.12,spread:.9,size:1.2});world.emit('leaf',{at:flap.position.clone(),n:3,dir:V(0,-1,0),speed:.1,spread:.5,floor:C.h.y+.11,color:0x8a6a3c})}
   }
   last=x
  },
  tick(dt){
   // The pull hangs in the same draught as everything else.
   if(root.position.distanceToSquared(hands.camera.position)>90)return
   const w=world.wind(root.position);swayV+=(-9.81/1.6*sin(sway)-.4*swayV+w.power*.12*sin(world.now*1.3+k))*dt;sway+=swayV*dt
   if(abs(sway-(t.shownSway||0))>.0025){t.shownSway=sway;const L=eye.y-root.position.y;const d=.07*t.value;root.position.x=eye.x+off.x*d+sin(sway)*L;root.position.z=eye.z+off.z*d+sin(sway)*L*.4;root.updateMatrixWorld(true);follow(root);between(run[1],root.position,end.copy(eye).setY(eye.y-.012))}
  }})
}

// ── Flower boxes ───────────────────────────────────────────────────────
function flowerBoxes(C,kit){
 const {hands,world,state:s,sound}=kit,bend=[new T.Vector4(),new T.Vector4()],soil=[0,0],u={boxBend:{value:bend},boxSoil:{value:new T.Vector2()},boxClock:{value:0}}
 const mesh=k=>C.cabin.children.find(o=>o.name===C.id+'home/'+k),botany=mesh('botany'),loam=mesh('loam')
 if(!botany)return
 patch(botany.material,'boxes',sh=>{
  Object.assign(sh.uniforms,u)
  sh.vertexShader='uniform vec4 boxBend[2];uniform float boxClock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(position.z>3.05&&position.z<3.56&&abs(abs(position.x)-2.38)<.72&&position.y>1.12&&position.y<1.62){
    vec4 lean=position.x<0.?boxBend[0]:boxBend[1];
    float up=position.y-1.12,w=up*up*7.;
    float at=position.x-(position.x<0.?-2.38:2.38);
    // The stems nearest the hand give way first.
    float hand=exp(-pow((at-lean.z)/.24,2.));
    vec2 push=lean.xy*hand+vec2(sin(boxClock*2.1+position.x*5.),cos(boxClock*1.7+position.x*3.))*.05*lean.w;
    transformed.xz+=push*w;transformed.y-=dot(push,push)*w*.55;
   }`)
 })
 if(loam)patch(loam.material,'soil',sh=>{
  Object.assign(sh.uniforms,u)
  sh.fragmentShader='uniform vec2 boxSoil;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float drink=vCasaP.x<0.?boxSoil.x:boxSoil.y;
   diffuseColor.rgb*=1.-.5*drink;roughnessFactor=mix(roughnessFactor,.42,drink*.8);`)
 })
 // Heather, nothing but fir, primroses, geraniums. See windowBox in alpina.js.
 const blossom=[[0xa8567f,0xcf86a4,0xe9dfe2,0x8e4a86],[],[0xf2d24a,0xfaeb9c,0x6a4bb4,0xb39be6],[0xd8574a,0xe9b34a,0xf0e6da,0x9b7bc0]],petals=()=>blossom[world.sky().index]
 C.win.slice(0,2).forEach((w,i)=>{
  const id='flower box '+C.id+' '+w.key,root=new T.Group(),q=bend[i],v=[0,0];root.name=id
  root.position.copy(C.world(onWall(w,0,1.25,.44)));root.quaternion.setFromRotationMatrix(C.cabin.matrixWorld);kit.game.scene.add(root)
  const c=cos(C.h.angle),n=sin(C.h.angle),spray=(at,k)=>petals().length?world.emit('fluff',{at,n:k,dir:V(n,.4,c),speed:.4,spread:.8,color:petals()[random()*4|0],size:.9}):world.sky().snow>.2&&world.emit('snow',{at,n:k*2,dir:V(n,.1,c),speed:.3,spread:.7,size:.6})
  let picked=0,day=s.day
  const t=hands.press(id,root,{material:'bark',size:1,reach:2.4,cursor:'open',when:o=>C.built()&&(o.build[C.id+'home']||0)>=8,
   shape:R=>[R.ColliderDesc.cuboid(.6,.15,.11).setTranslation(0,.03,0),R.ColliderDesc.cuboid(.612,.09,.125).setTranslation(0,-.17,0)],
   keep:()=>+soil[i].toFixed(2)||undefined,restore(x){soil[i]=x||0},
   sign:()=>picked<3&&petals().length?'sweep':null,
   // Run a hand through them.
   rub(dx,dy,grip){
    const p=root.worldToLocal((grip.hit?.point||root.position).clone());grip.along??=p.x;grip.along=clamp(grip.along+dx*.0016,-.6,.6)
    q.z=grip.along;v[0]+=clamp(dx*.05,-1.4,1.4);v[1]+=clamp(-dy*.02,-.8,.8)
    if(random()<.05)spray(root.localToWorld(V(grip.along,.12,0)),1)
    if(random()<.12)sound('leaves',.12,{pan:hands.pan(root.position)})
   },
   tap(hit){const p=root.worldToLocal(hit.point.clone());q.z=clamp(p.x,-.6,.6);v[1]-=2.6;v[0]+=(random()-.5)*3;spray(hit.point,2);sound('leaves',.2,{pan:hands.pan(root.position)});return true},
   act(hit){if(!hit||picked>2||!petals().length)return;picked++;q.z=clamp(root.worldToLocal(hit.point.clone()).x,-.6,.6);v[1]+=3;const f=hands.spawn(bloom(petals()[(picked+i)%4]),{material:'paper',mass:.02,shape:'box',hold:[.12,-.15,-.34],size:.2});f.root.position.copy(hit.point);f.root.updateMatrixWorld(true);hands.take(f);sound('leaves',.3)},
   watered(amount,liquid){if(liquid&&liquid!=='water'&&liquid!=='snowmelt')return;soil[i]=min(1,soil[i]+amount*2.2);if(random()<.2)world.emit('drop',{at:root.localToWorld(V((random()-.5)*1.1,-.24,.13)),n:1,dir:V(0,-1,0),speed:.1});hands.store(t)},
   dawn(days){soil[i]*=.35**days;picked=0},
   tick(dt){
    if(root.position.distanceToSquared(hands.camera.position)>170)return
    const wd=world.wind(root.position),x=wd.x*c-wd.z*n,z=wd.x*n+wd.z*c
    if(world.sky().rain&&w.shutter)soil[i]=min(1,soil[i]+dt*.02)
    v[0]+=(x*.35-q.x*38-v[0]*3.6)*dt;v[1]+=(z*.35-q.y*38-v[1]*3.6)*dt
    q.x=clamp(q.x+v[0]*dt*3,-1.5,1.5);q.y=clamp(q.y+v[1]*dt*3,-1.1,1.5);q.w=min(1.4,wd.power+.2);u.boxClock.value=world.now
    u.boxSoil.value.setComponent(i,soil[i])
   }})
  // A shutter swinging over the box parts the flowers.
  w.brush=(k,a,speed)=>{if(a<.25||a>2.9||!t.shown)return;const at=k*(w.w/2+.003-.42*cos(a)*1);if(abs(at)<.75){q.z=clamp(at,-.6,.6);v[0]+=clamp(speed*k*sin(a)*.5,-2.4,2.4);v[1]+=clamp(abs(speed)*.3,0,1.2);if(random()<.06)spray(root.localToWorld(V(at,.1,.02)),1)}}
 })
}
// One of the same daisies, cut with a bent stem. The head nods to the hand.
function bloom(c){
 const g=new T.Group(),green=new T.MeshStandardMaterial({color:0x5d7a3a,roughness:.8,side:T.DoubleSide})
 const curve=new T.CatmullRomCurve3([V(0,0,0),V(.004,.07,-.006),V(-.002,.14,-.008),V(-.001,.182,.004),V(0,.196,.016)])
 const p=[],k=[],base=new T.Color(c),a=new T.Color()
 const head=new T.Matrix4().makeRotationX(1.02).setPosition(0,.196,.016),v=V()
 // Broad petals with a notched tip, cupped, in two rows that overlap.
 const petal=(turn,len,wide,lift,shade)=>{
  const at=(t,s)=>{const w=wide*sin(PI*min(1,t*.86+.09))**.7,r=.004+len*(t-(t>.95?.06*(1-abs(s)):0)),y=lift*sin(t*2.1)+.0035*s*s+.0012*sin(s*7);v.set(cos(turn)*r-sin(turn)*w*s,y,sin(turn)*r+cos(turn)*w*s).applyMatrix4(head);return [v.x,v.y,v.z]}
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
   const t0=i/5,t1=(i+1)/5,s0=j/2-1,s1=(j+1)/2-1
   for(const [t,q] of [[t0,s0],[t1,s0],[t1,s1],[t0,s0],[t1,s1],[t0,s1]]){p.push(...at(t,q));a.copy(base).multiplyScalar(shade*(.72+.34*t-.07*(1-abs(q))));k.push(a.r,a.g,a.b)}
  }
 }
 for(let i=0;i<6;i++)petal(i*TAU/6+.5,.029,.0125,.0035,.86)
 for(let i=0;i<6;i++)petal(i*TAU/6,.026,.012,.0075,1)
 const petals=new T.BufferGeometry();petals.setAttribute('position',new T.Float32BufferAttribute(p,3));petals.setAttribute('color',new T.Float32BufferAttribute(k,3));petals.computeVertexNormals()
 const eye=new T.Mesh(new T.SphereGeometry(.0066,12,7).scale(1,.62,1).translate(0,.003,0),new T.MeshStandardMaterial({color:0xc98f2c,roughness:.95}));eye.applyMatrix4(head)
 const leaf=(y,turn,len)=>{const q=[];for(let i=0;i<5;i++){const at=(t,s)=>{const w=len*.2*sin(PI*min(1,t*.95+.03));v.set(len*t,.02*sin(t*2.4)*len*12,w*s).applyAxisAngle(V(0,1,0),turn);const o=curve.getPoint(y);return [v.x+o.x,v.y*.6+o.y,v.z+o.z]};for(const s of [-1,1])q.push(...at(i/5,0),...at((i+1)/5,0),...at((i+1)/5,s),...at(i/5,0),...at((i+1)/5,s),...at(i/5,s))}const n=new T.BufferGeometry();n.setAttribute('position',new T.Float32BufferAttribute(q,3));n.computeVertexNormals();return new T.Mesh(n,green)}
 g.add(new T.Mesh(new T.TubeGeometry(curve,14,.0019,6),green),new T.Mesh(petals,new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide})),eye,leaf(.3,.6,.045),leaf(.48,3.5,.036))
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.name='Picked flower';return g
}
function patch(m,label,fn){
 const base=m.onBeforeCompile,key=m.customProgramCacheKey.call(m)
 m.customProgramCacheKey=()=>label+(key.length>90?key.length:key);m.onBeforeCompile=(sh,r)=>{base.call(m,sh,r);fn(sh)};m.needsUpdate=true
}

// ── Two boards that lift ───────────────────────────────────────────────
// A short board laid without nails. It rocks and clacks when stepped on, can
// be prised out, and drops back into its own gap.
// Until a hand takes it, a thing in its place is part of the house. Nothing
// knocks it about, and what lies under a board does not stir when it is lifted.
function pin(hands,t,on){
 const R=hands.physics?.R;if(!R||!t.body||on===!!t.pinned)return
 t.pinned=on;t.body.setBodyType(on?R.RigidBodyType.Fixed:R.RigidBodyType.Dynamic,!on);if(on)t.body.sleep()
}
function looseBoard({hands,world,walk,game},{id,name,mesh,home,yaw=0,size,when,foot}){
 const root=new T.Group(),tilt=new T.Group();root.name=name;root.add(tilt);tilt.add(mesh);root.position.copy(home);root.rotation.y=yaw;game.scene.add(root)
 const seat={p:home.clone(),q:root.quaternion.clone()}
 let lean=0,goal=0,on=false
 const foot3=V()
 const t=hands.loose(id,root,{material:'wood',mass:2.1,shape:'box',box:new T.Box3(V(-size.x/2,0,-size.z/2),V(size.x/2,size.y,size.z/2)),hold:[.1,-.34,-.62],when,friction:.7})
 t.bedded=()=>root.position.distanceTo(seat.p)<.012
 const snap=()=>{
  if(t.held||root.position.distanceTo(seat.p)>.24)return false
  if(t.bedded())return true
  root.position.copy(seat.p);root.quaternion.copy(seat.q);root.updateMatrixWorld(true);t.was=null
  if(t.body){t.body.setGravityScale?.(1,false);t.body.setTranslation(seat.p,true);t.body.setRotation(seat.q,true);t.body.setLinvel({x:0,y:0,z:0},true);t.body.setAngvel({x:0,y:0,z:0},true);t.body.sleep()}
  knock('wood','wood',.5,.6,hands.pan(seat.p),hands.near(seat.p));world.emit('dust',{at:seat.p.clone(),n:5,box:V(size.x/2,.01,size.z/2),speed:.1});hands.store(t);hands.shadow();return true
 }
 t.placed=()=>{setTimeout(snap,60)}
 t.tick=(dt)=>{
  pin(hands,t,t.bedded()&&!t.held)
  if(!t.bedded()){if(!t.held&&!t.travel&&t.body?.isSleeping()&&!t.checked){t.checked=true;snap()}if(t.held)t.checked=false;if(lean)lean=0,tilt.rotation.z=0;return}
  t.checked=false
  const p=walk.data,q=root.worldToLocal(foot3.set(p.x,home.y,p.z)),in_=abs(q.x)<size.x/2+.04&&abs(q.z)<size.z/2+.05&&!walk.seat
  goal=in_?-Math.sign(q.x||1)*.021:0
  if(in_!==on||in_&&Math.sign(goal)!==Math.sign(t.g||0)){
   if(in_){knock('wood','wood',.42,.5,hands.pan(home),1);groan({hz:172,grit:.8,wood:true},1,.55,hands.pan(home),1);foot?.()}
   on=in_;t.g=goal
  }
  if(abs(goal-lean)>.0004){lean+=(goal-lean)*min(1,dt*18);tilt.rotation.z=lean;hands.shadow()}
 }
 t.taken=()=>{pin(hands,t,false);scrape('wood',.7,.5,hands.pan(home),1);for(let i=0;i<3;i++)world.emit('dust',{at:home.clone(),n:5,box:V(size.x/2,.01,size.z/2),dir:UP,speed:.2,spread:.7})}
 return {t,seat,snap}
}
// What lies in a hollow stays in the dark until its board is up.
const hollow=({hands,world},id,root,shape,board,when)=>hands.press(id,root,{material:'turf',size:.4,reach:2.3,cursor:'open',when,shape,
 accepts:o=>o===board.t?'open':null,
 accept(){hands.setDown({point:board.seat.p.clone(),normal:UP.clone(),distance:1,surface:'wood'});return true},
 tap:()=>false,sign:()=>null})

function floorboard(C,kit){
 const {hands,world,game,carve,state:s}=kit,row=-2.387+18*.234+.117,X=[1.06,1.72]
 const base=C.cabin.getObjectByName('Abase5/larch'),iron=C.cabin.getObjectByName('Abase5/iron')
 const b=new T.Box3(V(-3.63,.03,row-.1165),V(3.63,.113,row+.1165)),g=carve(base,b,{pivot:V(0,0,0),name:'Floorboard row'})
 const lifted=g.children[0].geometry;g.removeFromParent()
 const [left,mid,right]=saw(lifted,0,X)
 // Two mats of the same wood, so the row still belongs to the floor.
 const rest=new T.Mesh(join([left,right]),base.material);rest.name='A/larch floor row';rest.castShadow=rest.receiveShadow=true;C.cabin.add(rest)
 openFloor(base.geometry,X,row)
 const visible=()=>!s.farm||s.farm.base.A>=5
 const cavity=new T.Mesh(pit(X[0]-.02,X[1]+.02,row),C.material);cavity.name='A floor hollow larch';cavity.receiveShadow=true;C.cabin.add(cavity)
 const cx=(X[0]+X[1])/2,L=X[1]-X[0]-.008,home=C.world([cx,.035,row])
 const board=new T.Mesh(mid.translate(-cx,-.035,-row).scale((L)/(X[1]-X[0]),1,.985),base.material);board.castShadow=board.receiveShadow=true;board.name='Loose floorboard larch'
 const b1=looseBoard(kit,{id:'loose floorboard',name:'Loose floorboard',mesh:board,home,yaw:C.h.angle,size:V(L,.072,.226),when:visible})
 const pitRoot=new T.Group();pitRoot.position.copy(C.world([cx,0,row]));pitRoot.rotation.y=C.h.angle;pitRoot.name='Hollow under the floor';game.scene.add(pitRoot)
 hollow(kit,'floor hollow',pitRoot,R=>[R.ColliderDesc.cuboid(.31,.005,.1).setTranslation(0,-.003,0)],b1,visible)
 keepsakeTin(C,kit,C.world([cx+.05,.005,row+.044]),b1,visible)
 world.rules.push(()=>{const on=visible();if(rest.visible!==on)rest.visible=cavity.visible=on})
}
// Cut the hole out of the one broad face under the boards.
function openFloor(geo,X,z){
 const p=geo.attributes.position,N=geo.attributes.normal
 for(let i=0;i<p.count;i+=3){
  const y=[0,1,2].map(k=>p.getY(i+k)),x=[0,1,2].map(k=>p.getX(i+k)),span=max(...x)-min(...x)
  if(y.every(v=>abs(v-.046)<.004)&&span>6&&N.getY(i)>.5)for(let k=1;k<3;k++)p.setXYZ(i+k,p.getX(i),p.getY(i),p.getZ(i))
 }
 p.needsUpdate=true
}
function pit(x0,x1,z){
 const j=new Joinery(61),F={u:[1,0,0],v:[0,0,-1]},w=.128,earth=tint(0x5a3a22,.62),flat=(a,b,c,d,y,col,look)=>j.board([[a,-d],[b,-d],[b,-c],[a,-c]],y-.004,y,{...F,ease:.001,color:col,look:look||(()=>[0,0,.6,0]),cell:9})
 // The rest of the broad face, in four parts round the gap.
 const E=[3.687,2.44],dark=tint(0x6f4d38,.6)
 flat(-E[0],E[0],-E[1],z-w,.046,dark);flat(-E[0],E[0],z+w,E[1],.046,dark);flat(-E[0],x0,z-w,z+w,.046,dark);flat(x1,E[0],z-w,z+w,.046,dark)
 // Joists carry both ends of the loose board.
 for(const [a,b] of [[x0,x0+.05],[x1-.05,x1]])j.board([[a,-z-w],[b,-z-w],[b,-z+w],[a,-z+w]],0,.0345,{...F,ease:.003,color:tint(0x8a6543,.8),look:(x,y)=>[0,0,.3,abs(y+z)<.06?.6:0]})
 // Sand and shavings below, then walls of old packing.
 // Lighter in the middle, where any light falls.
 for(let i=0;i<9;i++)for(let k=0;k<5;k++){const a=x0+.045+(x1-x0-.09)*i/9,b=a+(x1-x0-.09)/9,c=z-w+2*w*k/5,m=(.3+.7*sin(PI*(k+.5)/5))*(.34+.66*sin(PI*(i+.5)/9)**.5)*j.rand(.9,1.1);flat(a-.0008,b+.0008,c-.0008,c+2*w/5+.0008,.0045,earth.map(e=>e*m))}
 for(const s of [-1,1])j.board([[x0,0],[x1,0],[x1,.046],[x0,.046]],s>0?z+w-.004:z-w,s>0?z+w:z-w+.004,{ease:.0005,color:earth,cell:.2,look:()=>[0,0,.5,0]})
 for(let i=0;i<46;i++){const a=j.rand(x0+.07,x1-.07),c=z+j.rand(-.1,.1),r=j.rand(.006,.017),q=j.rand(0,TAU);j.rod([[a-r*cos(q),.006,c-r*sin(q)],[a,.0085+j.rand(0,.004),c],[a+r*cos(q),.006,c+r*sin(q)]],j.rand(.0009,.002),{sides:4,color:tint([0xb98d57,0x9a6c3e,0x6d4b2e,0xc9a873][i%4]),look:()=>[0,0,0,0]})}
 return j.done()
}

// A flat tin with a photograph, beech nuts and the first nail of the house.
function keepsakeTin(C,kit,at,board,when){
 const {hands,world,game,state:s}=kit,root=new T.Group(),lid=new T.Group();root.name='Keepsake tin'
 const W=.118,D=.078,H=.0235,enamel=new T.MeshStandardMaterial({color:0x2f5b58,roughness:.42,metalness:.25,map:label()}),bare=new T.MeshStandardMaterial({color:0x9b958a,roughness:.38,metalness:.55,side:T.DoubleSide})
 const rim=(w,d,r)=>{const q=new T.Shape();q.moveTo(-w/2+r,-d/2);q.lineTo(w/2-r,-d/2);q.absarc(w/2-r,-d/2+r,r,-PI/2,0);q.lineTo(w/2,d/2-r);q.absarc(w/2-r,d/2-r,r,0,PI/2);q.lineTo(-w/2+r,d/2);q.absarc(-w/2+r,d/2-r,r,PI/2,PI);q.lineTo(-w/2,-d/2+r);q.absarc(-w/2+r,-d/2+r,r,PI,PI*1.5);return q}
 const solid=(w,d,h,r,y,m,bevel=.0022,wall=0)=>{const q=rim(w-bevel*2,d-bevel*2,r);if(wall)q.holes.push(rim(w-wall*2,d-wall*2,r-wall*.6));const g=new T.ExtrudeGeometry(q,{depth:h-bevel*2,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:5}).rotateX(-PI/2).translate(0,y+bevel,0);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/w+.5,.5-p.getZ(i)/d);const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
 // Walls as an open tray: outer skin, inner skin and floor.
 const outer=solid(W,D,H,.012,0,new T.MeshStandardMaterial({color:0x2f5b58,roughness:.45,metalness:.25}),.0009,.0026);root.add(outer)
 const cloth=solid(W-.0052,D-.0052,.0042,.0105,.0012,new T.MeshStandardMaterial({color:0x8a4437,roughness:1}),.0008);root.add(cloth)
 const top=solid(W+.0022,D+.0022,.0125,.0125,0,enamel);top.position.set(0,0,D/2);lid.add(top)
 const under=new T.Mesh(new T.PlaneGeometry(W-.008,D-.008).rotateX(PI/2).translate(0,-.0004,D/2),bare);lid.add(under)
 lid.position.set(0,H-.0075,-D/2-.0008);root.add(lid)
 // Loose bits lie on the lining.
 const nuts=new T.MeshStandardMaterial({color:0x6e3d20,roughness:.45}),nail=new T.MeshStandardMaterial({color:0x5b4a3d,roughness:.7,metalness:.4}),bits=new T.Group();bits.position.y=.0054
 for(const [x,z,a] of [[-.036,.016,.4],[-.024,.022,2],[-.03,.004,4.1],[-.041,-.004,1.1]]){const m=new T.Mesh(new T.ConeGeometry(.0052,.0135,3).rotateZ(PI/2-.2).rotateY(a).translate(x,.0032,z),nuts);m.castShadow=true;bits.add(m)}
 const n1=new T.Mesh(new T.CylinderGeometry(.0016,.0007,.05,4).rotateZ(PI/2).rotateY(.12),nail),n2=new T.Mesh(new T.CylinderGeometry(.0042,.0036,.0028,5).rotateZ(PI/2).translate(-.025,0,0).rotateY(.12),nail);n1.position.set(.016,.002,.027);n2.position.copy(n1.position);bits.add(n1,n2);root.add(bits)
 root.position.copy(at);root.rotation.y=C.h.angle+.24;game.scene.add(root)
 let open=0,goal=0
 const t=hands.loose('keepsake tin',root,{material:'tin',mass:.19,shape:'box',box:new T.Box3(V(-W/2,0,-D/2),V(W/2,H+.005,D/2)),hold:[.1,-.13,-.34],when:o=>when(o)&&(!board.t.bedded()||!t||t.moved),face:0})
 t.moved=!!s.things?.['keepsake tin'];t.gripTurn=new T.Quaternion().setFromAxisAngle(V(1,0,0),.5)
 const flip=()=>{goal=goal?0:1;knock('tin','tin',goal?.22:.4,.1,hands.pan(root.position),1);hands.store(t)}
 t.sign='open';t.act=t.use=flip
 t.keep=()=>goal;t.restore=v=>{goal=v||0;open=goal;lid.rotation.x=-1.92*open;bits.visible=cloth.visible=true}
 t.taken=()=>{pin(hands,t,false);t.moved=true;world.emit('dust',{at:root.position.clone(),n:5,speed:.12})}
 // The photograph lies on top until it is taken out.
 const card=photograph(),photo=card.root;game.scene.add(photo);photo.position.copy(at);photo.updateMatrixWorld(true)
 const saved=s.things?.['old photograph'];let out=!!saved?.[7]
 const p=hands.loose('old photograph',photo,{material:'paper',mass:.012,shape:'box',box:new T.Box3(V(-.0445,0,-.032),V(.0445,.0022,.032)),hold:[.03,-.045,-.235],when:o=>when(o)&&(out||t.shown&&open>.5)})
 p.gripTurn=new T.Quaternion().setFromAxisAngle(V(1,0,0),1.22);p.keep=()=>out?1:0;p.restore=v=>{out=!!v}
 p.taken=()=>{out=true;knock('paper','cloth',.3,.1,0,1)}
 // Turn it over. Somebody drew the way up on the back.
 p.sign='look';let side=0;p.use=()=>{side^=1;breathCard()};const breathCard=()=>{knock('paper','paper',.35,.1,0,1)}
 p.lost=()=>{out=false}
 const pq=new T.Quaternion(),pv=V()
 t.tick=dt=>{
  pin(hands,t,!t.moved&&!t.held)
  if(abs(goal-open)>.002){open+=(goal-open)*min(1,dt*9);lid.rotation.x=-1.92*open;hands.shadow()}
  if(!out&&t.shown){
   pv.set(.008,.0098,-.004).applyMatrix4(root.matrixWorld);photo.position.copy(pv);photo.quaternion.copy(root.quaternion).multiply(pq.setFromAxisAngle(UP,.09));photo.updateMatrixWorld(true)
   if(p.body){p.body.setTranslation(pv,false);p.body.setRotation(photo.quaternion,false);if(!p.held&&!p.body.isSleeping()){p.body.setLinvel({x:0,y:0,z:0},false);p.body.sleep()}}
  }
 }
 p.tick=dt=>{card.turn.rotation.z+=(side*PI-card.turn.rotation.z)*min(1,dt*9)}
 const show=p.when;p.when=o=>show(o)&&(out||open>.55)
 // The hands only look at what exists when the day changes. The lid is quicker.
 let was=-1;world.rules.push(()=>{const k=(t.when(s)?1:0)+(p.when(s)?2:0);if(k!==was){was=k;for(const o of [t,p]){const on=!!o.when(s);if(o.gone==null&&o.shown!==on){o.shown=on;o.root.visible=on;if(o.body&&!on)o.body.setEnabled(false)}}}})
}
function label(){
 const c=document.createElement('canvas');c.width=192;c.height=128;const x=c.getContext('2d')
 x.fillStyle='#fff';x.fillRect(0,0,192,128);x.strokeStyle='#e8cf8f';x.lineWidth=4;x.strokeRect(11,11,170,106);x.lineWidth=1.5;x.strokeRect(18,18,156,92)
 // A sun over two ridges, the mark of the house.
 x.fillStyle='#efd48c';x.beginPath();x.arc(96,56,15,0,7);x.fill();x.lineWidth=3;for(let i=0;i<12;i++){const a=i*PI/6;x.beginPath();x.moveTo(96+20*cos(a),56+20*sin(a));x.lineTo(96+29*cos(a),56+29*sin(a));x.stroke()}
 x.fillStyle='#8fb0a4';x.beginPath();x.moveTo(24,104);x.lineTo(60,74);x.lineTo(84,96);x.lineTo(122,70);x.lineTo(168,104);x.fill()
 for(let i=0;i<340;i++){const e=random()<.6,a=e?(random()<.5?random()*14:192-random()*14):random()*192;x.fillStyle=`rgba(${e?'96,62,38':'60,40,28'},${.15+.5*random()})`;x.fillRect(a,random()*128,1+random()*5,1+random()*3)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function photograph(){
 const c=document.createElement('canvas');c.width=512;c.height=184;const x=c.getContext('2d'),W=256,H=184
 // Left half: the print. Right half: its back.
 x.fillStyle='#efe6d2';x.fillRect(0,0,512,H);x.save();x.beginPath();x.rect(13,12,W-26,H-30);x.clip()
 let g=x.createLinearGradient(0,10,0,120);g.addColorStop(0,'#d9c7a4');g.addColorStop(1,'#efe2c6');x.fillStyle=g;x.fillRect(0,0,W,H)
 x.fillStyle='#b9a27d';x.beginPath();x.moveTo(0,92);for(const [a,b] of [[34,50],[58,68],[92,30],[124,62],[150,44],[196,74],[230,52],[256,70]])x.lineTo(a,b);x.lineTo(256,120);x.lineTo(0,120);x.fill()
 x.fillStyle='#f3ead4';for(const [a,b] of [[92,30],[34,50],[150,44]]){x.beginPath();x.moveTo(a,b);x.lineTo(a-11,b+14);x.lineTo(a-3,b+10);x.lineTo(a+4,b+15);x.lineTo(a+10,b+10);x.fill()}
 x.fillStyle='#9c8460';x.fillRect(0,106,W,80);x.fillStyle='#86704e';x.beginPath();x.moveTo(0,124);x.quadraticCurveTo(120,100,256,126);x.lineTo(256,184);x.lineTo(0,184);x.fill()
 const hut=(a,b,w,h)=>{x.fillStyle='#6f5a3f';x.fillRect(a,b,w,h);x.fillStyle='#4d3d2b';x.beginPath();x.moveTo(a-7,b+1);x.lineTo(a+w/2,b-h*.62);x.lineTo(a+w+7,b+1);x.fill();x.fillStyle='#2c2219';x.fillRect(a+w*.42,b+h*.35,w*.17,h*.65);x.fillRect(a+w*.13,b+h*.38,w*.15,h*.24);x.fillRect(a+w*.72,b+h*.38,w*.15,h*.24);for(let i=0;i<26;i++){x.fillStyle=`rgba(${random()<.5?'150,128,96':'60,46,32'},.5)`;x.fillRect(a+random()*w*.94,b+random()*h*.94,5*random()+1,1.6)}}
 hut(28,84,58,34);hut(136,92,64,38)
 // Two people and a goat by the door.
 for(const [a,b,k] of [[104,122,1],[114,124,.86]]){x.fillStyle='#2f251b';x.fillRect(a-3*k,b-15*k,6.4*k,17*k);x.fillRect(a-3*k,b,2.4*k,13*k);x.fillRect(a+.8*k,b,2.4*k,13*k);x.beginPath();x.arc(a,b-19*k,3.3*k,0,7);x.fill();x.fillRect(a-5*k,b-21.6*k,10*k,1.6*k)}
 x.fillStyle='#e2d5b8';x.fillRect(124,127,12,6);x.fillRect(125,132,1.8,6);x.fillRect(133,132,1.8,6);x.fillRect(135,122,4,5)
 g=x.createRadialGradient(128,86,60,128,86,170);g.addColorStop(0,'rgba(60,36,14,0)');g.addColorStop(1,'rgba(60,36,14,.5)');x.fillStyle=g;x.fillRect(0,0,W,H);x.restore()
 for(let i=0;i<420;i++){x.fillStyle=`rgba(${random()<.5?'255,250,235':'90,66,40'},${.05+.16*random()})`;x.fillRect(random()*W,random()*H,1+2*random(),1+random())}
 // The back: a pencilled path from the hut to a tent, and a foxed corner.
 x.strokeStyle='rgba(70,62,58,.75)';x.lineWidth=1.8;x.beginPath();x.moveTo(300,140);x.bezierCurveTo(330,90,380,150,404,92);x.bezierCurveTo(420,60,440,74,462,48);x.setLineDash([7,5]);x.stroke();x.setLineDash([])
 x.strokeRect(286,136,24,16);x.beginPath();x.moveTo(282,137);x.lineTo(298,124);x.lineTo(314,137);x.stroke();x.beginPath();x.moveTo(448,54);x.lineTo(463,26);x.lineTo(480,54);x.closePath();x.moveTo(463,26);x.lineTo(463,54);x.stroke()
 x.beginPath();x.moveTo(456,68);x.lineTo(464,76);x.moveTo(464,68);x.lineTo(456,76);x.stroke()
 for(let i=0;i<90;i++){x.fillStyle=`rgba(150,104,58,${.04+.12*random()})`;x.beginPath();x.arc(256+random()**2*256,random()*H,1+5*random(),0,7);x.fill()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const root=new T.Group(),turn=new T.Group(),w=.089,h=.064,m=new T.MeshStandardMaterial({map,roughness:.5,side:T.FrontSide})
 // A print keeps a little curl from its years in the tin.
 const sheet=(back)=>{const q=new T.PlaneGeometry(w,h,10,1),p=q.attributes.position,uv=q.attributes.uv;for(let i=0;i<p.count;i++){const X=p.getX(i),e=.0016*(X/(w/2))**2;p.setXYZ(i,back?-X:X,(back?-.0004:0)+.0006+e,-p.getY(i));uv.setX(i,(back?.5:0)+uv.getX(i)*.5)}const ix=q.index;q.computeVertexNormals();return q}
 const a=new T.Mesh(sheet(false),m),b=new T.Mesh(sheet(true),m);a.castShadow=true;turn.position.y=.0009;turn.add(a,b);root.add(turn);root.name='Old photograph';return {root,turn}
}

// ── Under the tent ─────────────────────────────────────────────────────
function deckboard(kit){
 const {hands,world,game,lift,state:s}=kit,deck=game.scene.getObjectByName('Larch platform');if(!deck)return
 // The last board before the lip, in front of the groundsheet. Everyone who
 // goes into the tent steps on it.
 const band=1+(18-9.5)*.252+.126,front=3.262,row=(front+3.394)/2,X=[5.34,5.86],when=()=>!s.farm||s.farm.camp>=1
 let whole;try{whole=lift([3.3,-.01,band-.1262,8.7,.1845,band+.1262],{name:'Deck board',pivot:V(0,0,0),within:deck})}catch(e){console.warn('Deck board',e.message);return}
 const piece=whole.children.sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0],geo=piece.geometry.clone().applyMatrix4(piece.matrix)
 const [back,lip]=saw(geo,2,[front]),[left,mid,right]=saw(lip,0,X),mat=piece.material,present=whole.userData.present
 const rest=new T.Mesh(join([back,left,right]),mat);rest.name='Deck row larch';rest.castShadow=rest.receiveShadow=true;game.scene.add(rest)
 whole.removeFromParent()
 const cx=(X[0]+X[1])/2;mid.computeBoundingBox();const y0=max(.03,mid.boundingBox.min.y),yTop=mid.boundingBox.max.y,L=X[1]-X[0]-.01
 // The full plank is deep. The loose length was split to lie on its bearers.
 const thick=.05,p=mid.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<yTop-.03)p.setY(i,yTop-thick)
 const board=new T.Mesh(mid.translate(-cx,-(yTop-thick),-row).scale(L/(X[1]-X[0]),1,.96),mat);board.castShadow=board.receiveShadow=true;board.name='Loose deck board larch';mid.computeVertexNormals()
 const b1=looseBoard(kit,{id:'loose deck board',name:'Loose deck board',mesh:board,home:V(cx,yTop-thick,row),size:V(L,thick,.127),when,foot:()=>{if(world.sky().rain||s.day%3===0)run(3)}})
 // Bearers, bare earth, dry grass that something once slept in.
 const j=new Joinery(71),F={u:[1,0,0],v:[0,0,-1]},w=.0665,put=(a,b,c,d,y0,y1,col,ease=.003,look=()=>[0,0,.55,0])=>j.board([[a,-d],[b,-d],[b,-c],[a,-c]],y0,y1,{...F,ease,color:col,look,cell:9})
 for(const [a,b] of [[X[0]-.03,X[0]+.035],[X[1]-.035,X[1]+.03]])put(a,b,row-w,row+w,.012,yTop-thick-.0005,tint(0x7b5a3c))
 for(const z of [row-w-.012,row+w])put(X[0]-.03,X[1]+.03,z,z+.012,.01,yTop-.012,tint(0x3a2a1c),.001)
 put(X[0],X[1],row-w,row+w,.004,.011,tint(0x4a3826),.001)
 for(let i=0;i<64;i++){const a=j.rand(0,TAU),r=j.rand(.02,.105),x=X[1]-.16+cos(a)*r,z=row+sin(a)*r*.46,l=j.rand(.03,.06),q=a+PI/2+j.rand(-.4,.4),y=.013+r*.17*j.rand(.6,1.2);j.rod([[x-cos(q)*l,y,z-sin(q)*l*.8],[x,y+.006,z],[x+cos(q)*l,y+.001,z+sin(q)*l*.8]],.0011,{sides:3,color:tint([0xc9ad6b,0xa78a4c,0xd9c287,0x8c7140][i%4]),look:()=>[0,0,0,0],caps:false})}
 // Two offcuts keep the brick out of the wet.
 for(const x of [.09,.235])put(X[0]+x-.022,X[0]+x+.022,row-.058,row+.058,.011,.0615,tint(0x8a6543,x*2+.5))
 const nest=new T.Mesh(j.done(),new T.MeshStandardMaterial({map:texture('larch'),vertexColors:true,roughness:.96}));nest.name='Hollow under the deck larch';nest.receiveShadow=true;game.scene.add(nest)
 const nuts=new T.InstancedMesh(new T.SphereGeometry(.0085,9,7).scale(1,1.12,.94),new T.MeshStandardMaterial({color:0x8a5a2f,roughness:.42}),7),m=new T.Matrix4(),e=new T.Euler()
 for(let i=0;i<7;i++){const a=i*2.4,r=.012+.012*Math.sqrt(i);nuts.setMatrixAt(i,m.makeRotationFromEuler(e.set(i,i*2,i*3)).setPosition(X[1]-.14+cos(a)*r*1.3,.024+(i===6?.012:0),row+sin(a)*r*.8))}
 nuts.castShadow=nuts.receiveShadow=true;nuts.userData.soft=true;nuts.name='Hazelnut hoard';game.scene.add(nuts)
 const pitRoot=new T.Group();pitRoot.name='Hollow under the deck';pitRoot.position.set(cx,0,row);game.scene.add(pitRoot)
 hollow(kit,'deck hollow',pitRoot,R=>[R.ColliderDesc.cuboid(.25,.004,.062).setTranslation(0,.008,0)],b1,when)
 cutBrick(kit,V(X[0]+.165,.062,row),b1,when)
 // Beetles live in the damp and dislike the light.
 const N=5,shell=new T.SphereGeometry(1,8,6).scale(.0044,.0026,.0072),bugs=new T.InstancedMesh(shell,new T.MeshStandardMaterial({color:0x1c1a20,roughness:.24,metalness:.2}),N),list=Array.from({length:N},()=>({on:false}))
 bugs.name='insect beetles';bugs.count=0;bugs.frustumCulled=false;game.scene.add(bugs)
 function run(n){for(const b of list){if(n<=0)break;if(b.on)continue;n--;Object.assign(b,{on:true,x:cx+(random()-.5)*.4,z:row+(random()-.5)*.08,y:b1.t.bedded()?yTop+.003:.014,a:random()*TAU,life:1.6+random()*1.8,out:b1.t.bedded()})}}
 b1.t.taken=(prev=>()=>{prev();run(world.sky().rain?5:2)})(b1.t.taken)
 const q=new T.Quaternion(),sc=V(1,1,1),pv=V()
 world.rules.push(dt=>{
  const on=present()&&when();if(rest.visible!==on)rest.visible=nest.visible=on
  const nutsOn=on&&!b1.t.bedded();if(nuts.visible!==nutsOn)nuts.visible=nutsOn
  let k=0
  for(const b of list){
   if(!b.on)continue
   b.life-=dt;b.a+=(random()-.5)*9*dt;const v=.2*(.4+.6*Math.abs(sin(b.life*7)));b.x+=sin(b.a)*v*dt;b.z+=cos(b.a)*v*dt
   if(!b.out){if(abs(b.x-cx)>.27)b.a=-b.a;if(abs(b.z-row)>.06){b.life=min(b.life,.1)}}
   if(b.life<0){b.on=false;continue}
   bugs.setMatrixAt(k++,m.compose(pv.set(b.x,b.y,b.z),q.setFromAxisAngle(UP,b.a),sc))
  }
  if(bugs.count!==k||k){bugs.count=k;bugs.instanceMatrix.needsUpdate=true}
 })
}
// A brick with letters cut by hand, as the builders of the first hut left it.
function cutBrick(kit,at,board,when){
 const {hands,world,game,state:s}=kit,c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),img=x.createImageData(256,128)
 const noise=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)},soft=(a,b,k)=>{a/=k;b/=k;const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,f=u*u*(3-2*u),g=v*v*(3-2*v);return lerp(lerp(noise(i,j),noise(i+1,j),f),lerp(noise(i,j+1),noise(i+1,j+1),f),g)}
 for(let j=0;j<128;j++)for(let i=0;i<256;i++){const n=soft(i,j,23)*.55+soft(i+90,j,7)*.3+noise(i,j)*.15,lime=smoothstep(soft(i,j+300,31)*.7+soft(i,j,6)*.3,.66,.78),d=(j*256+i)*4,k=.72+.5*n;img.data[d]=lerp(142*k,196,lime);img.data[d+1]=lerp(76*k,186,lime);img.data[d+2]=lerp(58*k,168,lime);img.data[d+3]=255}
 x.putImageData(img,0,0)
 // Straight chisel strokes only. Curves are cut as facets.
 const glyph={C:[[1,.1,.3,.02],[.3,.02,0,.3],[0,.3,0,.72],[0,.72,.32,1],[.32,1,1,.92]],D:[[0,0,0,1],[0,0,.6,.06],[.6,.06,1,.4],[1,.4,.9,.8],[.9,.8,0,1]],A:[[0,1,.5,0],[.5,0,1,1],[.2,.64,.8,.62]],1:[[.2,.24,.55,0],[.55,0,.52,1]],8:[[.2,.1,.8,.02],[.8,.02,.84,.4],[.84,.4,.12,.56],[.12,.56,.1,.94],[.1,.94,.9,1],[.9,1,.88,.6],[.88,.6,.16,.42],[.16,.42,.2,.1]],7:[[.04,.04,.96,0],[.96,0,.4,1]],4:[[.7,0,0,.66],[0,.66,1,.64],[.72,.34,.7,1]]}
 const write=(text,X,Y,w,h,gap)=>{[...text].forEach((k,i)=>{for(const [a,b,c2,d] of glyph[k]||[]){const l=X+i*(w+gap);for(const [o,style,lw] of [[1.3,'rgba(236,196,160,.65)',4.4],[0,'rgba(52,22,16,.95)',4.6],[-.6,'rgba(24,9,7,.8)',2]]){x.strokeStyle=style;x.lineWidth=lw;x.lineCap='butt';x.beginPath();x.moveTo(l+a*w+o,Y+b*h+o);x.lineTo(l+c2*w+o+.6*sin(i*9+a*7),Y+d*h+o);x.stroke()}}})}
 write('CDA',62,20,33,36,16);write('1874',44,72,29,34,15)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const L=.216,H=.056,D=.102,g=new T.BoxGeometry(L,H,D,14,4,7),p=g.attributes.position,uv=g.attributes.uv,N=g.attributes.normal,v=V()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);const up=N.getY(i)>.5
  if(up)uv.setXY(i,v.x/L+.5,.5-v.z/D);else uv.setXY(i,(v.x+v.z)*2.1+.11,(v.y+v.z*.3)*2.4+.05)
  // Worn arrises and one broken corner.
  const e=[L/2-abs(v.x),H/2-abs(v.y),D/2-abs(v.z)].filter(q=>q<.004).length,r=e>2?.0062:e>1?.0032:0
  v.x-=Math.sign(v.x)*r;v.y-=Math.sign(v.y)*r;v.z-=Math.sign(v.z)*r
  const chip=max(0,.03-hypot(v.x-L/2,v.y-H/2,(v.z-D/2)*.8));v.x-=chip*.55;v.y-=chip*.7
  p.setXYZ(i,v.x+.0009*sin(v.z*190),v.y+H/2+.0009*sin(v.x*131+v.z*90),v.z)
 }
 g.computeVertexNormals()
 const grime={value:.9},mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:1.1,roughness:.94})
 mat.onBeforeCompile=sh=>{sh.uniforms.grime=grime;sh.fragmentShader='uniform float grime;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat e=dot(diffuseColor.rgb,vec3(.4));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.062,.043)*(.6+2.2*e),grime*smoothstep(.02,.3,.42-e*.5));')}
 const root=new T.Group(),mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);root.name='Lettered brick';root.position.copy(at);root.rotation.y=.04;game.scene.add(root)
 let t;t=hands.loose('lettered brick',root,{material:'stone',mass:2.6,shape:'box',grip:'edge',hold:[.05,-.13,-.44],when:o=>when(o)&&(t?.moved||!board.t.bedded())})
 t.moved=!!s.things?.['lettered brick'];t.gripTurn=new T.Quaternion().setFromAxisAngle(V(1,0,0),.85);t.dusty=true
 // Wipe the earth out of the letters.
 t.sign=()=>grime.value>.12?'sweep':null
 t.act=t.use=()=>{if(grime.value<=.12)return;grime.value=max(0,grime.value-.31);scrape('stone',.55,.3,hands.pan(root.position),1);world.emit('soil',{at:root.position.clone().add(V(0,.06,0)),n:9,box:V(.09,.004,.04),dir:UP,speed:.35,spread:.9});world.emit('dust',{at:root.position.clone().add(V(0,.06,0)),n:4,speed:.2});hands.store(t)}
 t.watered=a=>{grime.value=max(0,grime.value-a*3)}
 t.keep=()=>+grime.value.toFixed(2);t.restore=v=>{grime.value=v??.9}
 t.restore(s.things?.['lettered brick']?.[7]);t.taken=()=>{pin(hands,t,false);t.moved=true};t.tick=()=>pin(hands,t,!t.moved&&!t.held)
 let was=null;world.rules.push(()=>{const on=!!t.when(s);if(on!==was){was=on;if(t.gone==null&&t.shown!==on){t.shown=on;root.visible=on;if(t.body&&!on)t.body.setEnabled(false)}}})
}
