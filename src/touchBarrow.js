import * as T from 'three'
import {knock,scrape} from './knock.js'
import {ground} from './world.js'
import {snowAt} from './landscape.js'
import {leaves} from './leaves.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,dice,cargo,maker} from './yardKit.js'

// The wheelbarrow is pushed by its handles. The wheel turns with the ground,
// it leans on corners, carries whatever lies in it, and tips out over the nose.
export function barrow({game,state:s,hands,world,save,sound,walk,K,press}){
 const {scene}=game,cart=game.props.cart,pan=p=>hands.pan(p),near=p=>hands.near(p)
 const tmp=V(),tmp2=V(),at=V(),X=V(1,0,0),qy=new T.Quaternion(),qx=new T.Quaternion(),qz=new T.Quaternion(),M=new T.Matrix4(),S=V()
 const open=()=>!s.farm||s.farm.cargo>=2
 // How far behind the axle you walk, arms out before you.
 const BACK=2.2
 // The old cart only stands in for its own task from now on.
 cart.userData.soft=true;cart.updateWorldMatrix(true,true)
 // Its box must not stand in the way before that. The journal lights it up
 // again for a moment, just when a walk is planned.
 for(const o of game.solids)if(o[5]===cart)o[5]={get visible(){return cart.visible&&hands.task?.kind==='barrow'}}
 const hub=V(-1.24,0,4.79),home={p:cart.localToWorld(hub.clone()),a:cart.rotation.y}
 const root=new T.Group(),wheel=new T.Group();root.name='Zinc wheelbarrow';wheel.position.set(0,.233,0);root.add(wheel)
 const tyre=[0x181714,0x9d4526]
 for(const m of cart.children){
  if(!m.isMesh)continue
  const hex=m.material.color.getHex()
  // The painted shade stays behind, and the old heap is replaced by stones that move.
  m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;if(m.material.isMeshBasicMaterial||b.min.y>.54&&b.max.z<5.85)continue
  const c=new T.Mesh(m.geometry,m.material);c.name=m.name;c.castShadow=c.receiveShadow=true
  const turns=tyre.includes(hex);c.position.set(1.24,turns?-.233:0,-4.79);(turns?wheel:root).add(c)
 }
 // The shafts are worked thinner where the hands go round them.
 const end=V(.340,.738,1.681),along=V(.144,.291,.946),slim=new Set()
 root.traverse(o=>{
  const p=o.isMesh&&o.geometry.attributes.position;if(!p||slim.has(p))return;slim.add(p);let moved=false
  for(let i=0;i<p.count;i++){tmp.fromBufferAttribute(p,i).add(o.position);const s=tmp.x<0?-1:1;tmp.x*=s;tmp.sub(end);const u=tmp.dot(along);if(Math.abs(u)>.02||tmp.lengthSq()>.0025)continue
   tmp.addScaledVector(along,-u).multiplyScalar(.58).addScaledVector(along,u).add(end);tmp.x*=s;tmp.sub(o.position);p.setXYZ(i,tmp.x,tmp.y,tmp.z);moved=true}
  if(moved)p.needsUpdate=true
 })
 scene.add(root)
 // Soft shade that follows it about, darker under the tyre and the feet.
 const shade=new T.Mesh(new T.PlaneGeometry(1.5,2.3,6,10).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q;float b(vec2 c,vec2 r){vec2 d=(q-c)/r;return exp(-dot(d,d));}void main(){float a=.42*b(vec2(0.,.0),vec2(.34,.6))+.62*b(vec2(0.,-.53),vec2(.075,.12))+.6*b(vec2(.242,.42),vec2(.07,.09))+.6*b(vec2(-.242,.42),vec2(.07,.09));if(a<.006)discard;gl_FragColor=vec4(.022,.018,.014,min(a,.8));}'}))
 shade.name='contact under the barrow';shade.userData.soft=true;shade.renderOrder=1;scene.add(shade)

 // ── Mixing boards ────────────────────────────────────────────────────
 // Mortar is made here, two steps from where the barrow is left. A load that
 // is tipped on these boards is a load delivered. The near side has no rim.
 const bank={x:1.32,z:4.81,a:home.a,y:ground(1.32,4.81)+.05}
 {const m=maker(game,611),lime=(x,z)=>{const d=Math.hypot(x*.86+.05,z-.03),k=smoothstep(.52+.07*Math.sin(5*Math.atan2(z,x)+1)+.04*Math.sin(x*23-z*9)-d,0,.26)*(.62+.38*Math.sin(x*31+z*13)*Math.sin(z*29-x*7));return [new T.Color(0x9d8159).lerp(new T.Color(0xc4beb0),k*.8).getHex(),.8+.1*Math.sin(x*3+z*21)]}
  for(let i=0;i<5;i++)m.put(new T.BoxGeometry(1.2,.03,.208,30,1,6),{c:0x9d8159,kind:'wood',wear:.12,at:[.012*Math.sin(i*4),-.015,-.432+.216*i],turn:[0,.006*Math.sin(i*7),0],shade:(x,y,z)=>lime(x,z-.432+.216*i)})
  for(const e of [-1,1]){m.board(.1,.034,1.02,{c:0x6f563a,kind:'wood',at:[e*.44,-.046,0]});m.board(.03,.08,1.07,{c:0x927650,kind:'wood',wear:.3,at:[e*.602,.018,0]})}
  m.board(1.174,.08,.03,{c:0x927650,kind:'wood',wear:.3,at:[0,.018,-.522]})
  for(const e of [-1,1])for(let i=0;i<5;i++)for(const k of [-.05,.05])m.ball(.0052,{c:0x4c4a45,kind:'iron',at:[e*.44,.0005,-.432+.216*i+k],detail:1})
  const g=m.done(scene,'Mixing boards');g.position.set(bank.x,bank.y,bank.z);g.rotation.y=bank.a;K.fixed.push([g,open])}
 // How high the boards stand under a point, with the edge rounded off for the tyre.
 const step=(x,z)=>{const dx=x-bank.x,dz=z-bank.z,c=Math.cos(bank.a),n=Math.sin(bank.a),d=Math.max(Math.abs(dx*c-dz*n)-.6,Math.abs(dx*n+dz*c)-.54);return d<.1&&open()?1-smoothstep(d,0,.1):0}
 // The far rim stops the wheel, at the right distance for tipping.
 const rim=(x,z)=>{const dx=x-bank.x,dz=z-bank.z,c=Math.cos(bank.a),n=Math.sin(bank.a),v=dx*n+dz*c;return Math.abs(dx*c-dz*n)<.6&&v<-.24&&v>-.8}
 const floor=(x,z)=>lerp(ground(x,z),Math.max(ground(x,z),bank.y),step(x,z))

 const B={x:home.p.x,z:home.p.z,a:home.a,lift:0,tip:0,roll:0,push:false,settle:0,speed:0,lean:0,shake:0}
 const turned=(x,z,a=B.a)=>[B.x+x*Math.cos(a)+z*Math.sin(a),B.z-x*Math.sin(a)+z*Math.cos(a)]
 function pose(){
  const y=floor(B.x,B.z),[lx,lz]=turned(0,.95),slope=(floor(lx,lz)-y)/.95
  // Feet on the ground when parked. Lifted by the grips while it rolls.
  const raise=Math.atan(slope)+.17*B.lift-1.22*B.tip+B.shake*.02
  root.position.set(B.x,y+.0,B.z)
  qy.setFromAxisAngle(UP,B.a);qx.setFromAxisAngle(X,-raise);qz.setFromAxisAngle(tmp2.set(0,0,1),B.lean)
  root.quaternion.copy(qy).multiply(qx).multiply(qz)
  // It turns about the axle, not about the ground beneath it.
  root.position.y+=.233;root.position.sub(tmp.set(0,.233,0).applyQuaternion(root.quaternion));wheel.rotation.x=B.roll
  root.updateMatrixWorld(true)
  const g=shade.geometry.attributes.position,[cx,cz]=turned(0,.53);shade.position.set(cx,0,cz);shade.rotation.y=B.a
  const ca=Math.cos(B.a),sa=Math.sin(B.a);for(let i=0;i<g.count;i++){const u=g.getX(i),v=g.getZ(i);g.setY(i,ground(cx+u*ca+v*sa,cz-u*sa+v*ca)+.008)}g.needsUpdate=true
  press(2,B.x,B.z,.19);press(3,lx,lz,.33)
 }
 pose()

 const t=hands.press('wheelbarrow',root,{material:'tin',size:1.2,reach:2.3,cursor:'push',when:open,work:task=>task.kind!=='barrow',box:new T.Box3(V(-.4,.5,0),V(.4,.9,1.1)),
  shape:R=>{
   const q=(x,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,0,z)),c=(a,b,d,p,r=q(0,0))=>R.ColliderDesc.cuboid(a,b,d).setTranslation(...p).setRotation(r)
   const l=[c(.28,.05,.46,[0,.551,.53]),c(.345,.19,.021,[0,.7,1.023],q(.44,0)),c(.345,.19,.021,[0,.7,.037],q(-.44,0))]
   for(const i of [-1,1]){l.push(c(.019,.185,.543,[i*.323,.694,.53],q(0,-i*.338)));const a=V(i*.086,.22,0),b=V(i*.348,.75,1.72),d=b.clone().sub(a);l.push(c(.03,.03,d.length()/2,a.lerp(b,.5).toArray(),new T.Quaternion().setFromUnitVectors(V(0,0,1),d.normalize())));l.push(c(.03,.24,.03,[i*.235,.25,.9]))}
   l.push(R.ColliderDesc.cylinder(.05,.232).setTranslation(0,.233,0).setRotation(q(0,Math.PI/2)));return l},
  keep:()=>[Math.round(B.x*100)/100,Math.round(B.z*100)/100,Math.round(B.a*1000)/1000,G.code()],
  restore(k){B.push=false;B.tip=B.lift=0;if(k){[B.x,B.z,B.a]=k}else{B.x=home.p.x;B.z=home.p.z;B.a=home.a}if(this.body)settle(this);pose();G?.read(k?.[3])},
  sign:()=>B.push?(G.inTray()||ride.load.length?'pour':'push'):'push',
  tap(){if(B.push)park();else grab();return true},
  act(){if(B.push){if(G.inTray()||ride.load.length)tipOut();else park()}else grab()}})
 // A fist on each shaft while it is pushed.
 t.bars=[1,-1].map(s=>({at:V(.328*s,.713,1.60),axis:V(-.144*s,-.291,-.946)}))
 function settle(o){o.body.setTranslation(o.root.getWorldPosition(tmp),true);o.body.setRotation(o.root.getWorldQuaternion(qy),true);hands.physics?.touch()}
 const ride=cargo(hands,t,p=>Math.abs(p.x)<.42&&p.z>-.08&&p.z<1.14&&p.y>.5&&p.y<1.4,{most:1.7})

 // ── Gravel ───────────────────────────────────────────────────────────
 // Ninety stones, each its own. They lie in the tray, on the ground or are gone.
 var G=(()=>{
  const N=90,rnd=dice(4177),mk=maker(game,418)
  // Broken schist: flat faces met by worn edges.
  mk.ball(1,{c:0xffffff,kind:'stone',lump:.1,salt:3.4,detail:2,vary:0,shape:p=>{for(const [x,y,z,d] of [[.8,.5,.3,.78],[-.6,.7,-.4,.8],[-.3,-.8,.5,.74],[.5,-.3,-.8,.82],[-.9,-.1,.3,.84],[.1,.3,.95,.8],[.2,.95,-.1,.72]]){const l=Math.hypot(x,y,z),k=(p.x*x+p.y*y+p.z*z)/l-d;if(k>0){p.x-=k*x/l*.92;p.y-=k*y/l*.92;p.z-=k*z/l*.92}}}})
  const proto=mk.one(null,'Pebble'),g=proto.geometry,skin=proto.material
  const mesh=new T.InstancedMesh(g,skin,N);mesh.name='Loose barrow gravel';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.soft=true;scene.add(mesh)
  const tones=[0xb3aa9b,0x9ea19f,0xd3c3b1,0x8f979a,0xd8cfbe,0x837c72],c=new T.Color(),list=[]
  for(let i=0;i<N;i++){
   const r=.03+.036*rnd()**1.4,x=(rnd()-.5)*.5,h=rnd(),z=(rnd()-.5)*.8,mound=Math.max(0,1-(x/.27)**2-(z/.42)**2),a=i*2.4,q=(i+.5)/N,d=.47*Math.sqrt(q)*(.9+.2*rnd())
   const o={i,r,size:V(r,r*(.6+.25*rnd()),r*(.85+.3*rnd())),q:new T.Quaternion().setFromEuler(new T.Euler(rnd()*.7,rnd()*TAU,rnd()*.7)),tray:V(x,.625+h*.13+mound*.1,.53+z),heap:V(d*Math.sin(a),.015+.19*Math.max(0,1-d/.46)+.03*rnd(),d*Math.cos(a)),where:0,go:null,color:c.set(tones[i*7%6]).multiplyScalar(.82+.3*rnd()).clone()}
   mesh.setColorAt(i,o.color);list.push(o)
  }
  const heap={x:0,z:0,y:0};for(const o of list)o.base=o.heap.clone()
  // Each stone follows the slope under its own place in the heap.
  // On the boards the rims keep it together.
  const heapUp=o=>{o.heap.copy(o.base);if(Math.hypot(heap.x-bank.x,heap.z-bank.z)<.2){o.heap.x*=.84;o.heap.z*=.84}lay(o)}
  const lay=o=>{o.heap.y=o.base.y+floor(heap.x+o.heap.x,heap.z+o.heap.z)-heap.y}
  const spot=new T.Group();spot.name='Tipped gravel';scene.add(spot)
  let moved=true
  const pile=hands.press('tipped gravel',spot,{material:'stone',size:.8,when:()=>open()&&list.some(o=>o.where===1),box:new T.Box3(V(-.4,0,-.4),V(.4,.2,.4)),shape:R=>[R.ColliderDesc.cone(.1,.46).setTranslation(0,.1,0)],
   sign:()=>nearBarrow()?'throw':'open',act(hit){if(nearBarrow())shovel();else pinch(1,hit?.point)},tap(hit){pinch(1,hit?.point);return true}})
  const inside=new T.Group();inside.name='Gravel in the tray';root.add(inside)
  // As high as the stones are drawn, or a small thing sinks between them.
  const bulk=R=>{const p=[];for(const o of list)for(const [x,y,z] of [[.5,.62,0],[-.5,.62,0],[0,.62,.5],[0,.62,-.5],[0,-.6,0]])p.push(o.tray.x+x*o.r,o.tray.y+y*o.size.y,o.tray.z+z*o.r);return R.ColliderDesc.convexHull(new Float32Array(p))}
  const load=hands.press('barrow gravel',inside,{material:'stone',size:.8,reach:2.2,when:()=>open()&&list.some(o=>o.where===0),work:task=>task.kind!=='barrow',shape:R=>[bulk(R)],sign:()=>t.sign(),act(){t.act()},tap(hit){if(B.push)return t.tap();pinch(0,hit?.point);return true}})
  const nearBarrow=()=>Math.hypot(heap.x-B.x,heap.z-B.z)<2.6&&!B.push
  function worldOf(o,out){return o.where?out.copy(o.heap).add(tmp2.set(heap.x,heap.y,heap.z)):out.copy(o.tray).applyMatrix4(root.matrixWorld)}
  // One pebble, taken from where the finger is.
  function pinch(where,p){
   if(hands.held)return
   let best=null,far=1e9;for(const o of list){if(o.where!==where||o.go)continue;worldOf(o,at);const d=(p?at.distanceTo(p):0)-at.y*1.4;if(d<far){far=d;best=o}}
   if(!best)return
   worldOf(best,at);best.where=2;moved=true
   const own=skin.clone();own.onBeforeCompile=skin.onBeforeCompile;own.customProgramCacheKey=skin.customProgramCacheKey;const m=new T.Mesh(g,own);own.color.copy(best.color);m.scale.copy(best.size);m.quaternion.copy(best.q);m.castShadow=m.receiveShadow=true;const r=new T.Group();r.name='Pebble';r.add(m);r.position.copy(at);scene.add(r)
   const o=hands.spawn(r,{material:'stone',mass:.18+best.r*4,hold:[.14,-.17,-.4],sign:null,pebble:true,seat:{}})
   setTimeout(()=>{if(!hands.held&&o.body)hands.take(o)},0);sound('gravel',.3,{pan:pan(at)});world.emit('dust',{at,n:2,dir:UP,speed:.2,spread:.8,color:0xb7ab97});hands.store(t)
  }
  function fly(o,to,from,delay,time,arc){o.go={from:from.clone(),to,t:-delay,time,arc,spin:V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize()}}
  const goal=()=>{const [x,z]=turned(0,-.62);return Math.hypot(x-bank.x,z-bank.z)<1}
  function pour(){
   const n=list.filter(o=>o.where===0);if(!n.length)return
   let [x,z]=turned(0,-.62);const old=list.filter(o=>o.where===1)
   // Near enough to the boards, it all slides onto them.
   if(goal()){x=bank.x+clamp(x-bank.x,-.04,.04);z=bank.z+clamp(z-bank.z,-.04,.04)}
   if(!old.length||Math.hypot(heap.x-x,heap.z-z)>1){const y=floor(x,z);for(const o of old){o.heap.x+=heap.x-x;o.heap.y+=heap.y-y;o.heap.z+=heap.z-z}heap.x=x;heap.z=z;heap.y=y}
   n.forEach((o,i)=>{worldOf(o,at);o.where=1;heapUp(o);const to=o.heap.clone().add(tmp2.set(heap.x,heap.y,heap.z));fly(o,to,at,(1-(o.tray.z>.5?0:1))*.16+i*.0045,.34+.1*Math.random(),.05)})
   sound('gravel',1,{pan:pan(at)});setTimeout(()=>sound('gravel',.7,{pan:pan(at)}),190);spot.position.set(heap.x,heap.y,heap.z);spot.updateMatrixWorld(true);if(pile.body)settle(pile)
   setTimeout(()=>{world.emit('dust',{at:spot.position,n:22,dir:UP,speed:.6,spread:.9,color:0xb7ab97,box:V(.3,.05,.3)});tally();hands.sync();hands.store(t)},420)
  }
  // Both hands full, back into the tray.
  function shovel(){
   const n=list.filter(o=>o.where===1&&!o.go&&Math.hypot(o.heap.x,o.heap.z)<.8).sort((a,b)=>b.heap.y-a.heap.y).slice(0,14);if(!n.length)return
   n.forEach((o,i)=>{worldOf(o,at);o.where=0;fly(o,o.tray.clone().applyMatrix4(root.matrixWorld),at,i*.012,.42,.42)})
   sound('gravel',.55,{pan:pan(at)});setTimeout(()=>{sound('gravel',.6,{pan:pan(at)});B.shake=1;tally();hands.sync();hands.store(t)},430)
  }
  // The heap on the boards is the gravel for the next two sections of wall.
  // Whoever shovels it back into the barrow has taken it away again.
  let was=null
  const mixed=o=>o.where===1&&Math.hypot(heap.x+o.heap.x-bank.x,heap.z+o.heap.z-bank.z)<.8
  function tally(){
   const n=list.filter(mixed).length
   if(n>=30&&!s.gravel)s.gravel=1;else if(n<15&&s.gravel===1)s.gravel=0;else return
   was=s.gravel>0;save()
  }
  // Gravel that came another way, or in an older save, lies there as well.
  function deliver(){heap.x=bank.x;heap.z=bank.z;heap.y=floor(heap.x,heap.z);for(const o of list)if(o.where!==2){o.where=1;o.go=null;heapUp(o)}
   spot.position.set(heap.x,heap.y,heap.z);spot.updateMatrixWorld(true);if(pile.body)settle(pile)}
  return {list,heap,pour,goal,load,pile,mesh,
   inTray:()=>list.some(o=>o.where===0),
   code:()=>[list.map(o=>o.where).join(''),Math.round(heap.x*100),Math.round(heap.z*100),list.flatMap(o=>o.where===1?[Math.round(o.heap.x*100),Math.round(o.heap.z*100)]:[])],
   read(k){list.forEach((o,i)=>{o.where=k?+k[0][i]:0;o.go=null});if(k){heap.x=k[1]/100;heap.z=k[2]/100}heap.y=floor(heap.x,heap.z);was=null;let j=0;for(const o of list){o.heap.copy(o.base);if(o.where!==1)continue;if(k?.[3]){o.heap.x=k[3][j++]/100;o.heap.z=k[3][j++]/100}lay(o)}spot.position.set(heap.x,heap.y,heap.z);spot.updateMatrixWorld(true);if(pile.body)settle(pile);moved=true},
   // Once it is in the wall, the next load waits in the barrow.
   follow(){
    const have=(s.gravel||0)>0;if(have===was)return
    if(was===null&&!have&&!list.some(o=>o.where===3)){was=false;return}
    if(have){if(!list.some(mixed))deliver()}
    else for(const o of list)if(o.where===3||was&&mixed(o))o.where=0
    was=have;moved=true;hands.sync()
   },
   tick(dt){
    let live=moved||B.live;moved=false
    for(const o of list){
     if(o.go){live=true;const k=o.go;k.t+=dt;const u=clamp(k.t/k.time,0,1);at.lerpVectors(k.from,k.to,u);at.y=lerp(k.from.y,k.to.y,u*u*(k.arc>.2?1:1))+Math.sin(Math.PI*u)*k.arc;qz.setFromAxisAngle(k.spin,u*7);M.compose(at,qz.multiply(o.q),o.size);if(u>=1)o.go=null}
     else if(o.where>1)M.makeScale(0,0,0)
     else if(o.where===0){if(!live)continue;M.compose(o.tray,o.q,o.size).premultiply(root.matrixWorld)}
     else{if(!live)continue;M.compose(worldOf(o,at),o.q,o.size)}
     mesh.setMatrixAt(o.i,M)
    }
    if(live)mesh.instanceMatrix.needsUpdate=true
   }}
 })()
 G.read(s.things?.wheelbarrow?.[1]?.[3])

 // ── Pushing ──────────────────────────────────────────────────────────
 const weight=()=>(G.inTray()?26:0)+ride.load.reduce((n,o)=>n+o.t.mass,0)
 let guard=false,heavy=0,joined=0,squeak=0,bump=0,rolled=0,quiet=0
 const free=(x,z,r)=>{guard=true;const b=game.blocked(x,z,r);guard=false;return !b}
 const fits=(x,z,a)=>!rim(x-Math.sin(a)*BACK,z-Math.cos(a)*BACK)&&free(x-Math.sin(a)*BACK,z-Math.cos(a)*BACK,.2)&&free(x-Math.sin(a)*1.35,z-Math.cos(a)*1.35,.3)
 function grab(){
  if(B.push||hands.held||B.tip>.01)return
  const [x,z]=turned(0,BACK);if(!free(x,z,.24)){B.shake=1;knock('tin','wood',.3,.8,pan(root.position));return}
  ride.board();heavy=weight();joined=0;B.push=true;B.from={x:walk.data.x,z:walk.data.z,yaw:walk.data.yaw,pitch:walk.data.pitch}
  if(walk.seat)walk.stand()
  sound('wood',.35);scrape('iron',.12,.5,0);hands.physics.movers.add(t)
 }
 function park(){
  if(!B.push)return;B.push=false;B.settle=1;game.haul=1
 }
 function tipOut(){if(!B.push||B.tipping)return;B.tipping=.001;scrape('iron',.2,.5,0)}
 // It stands in the way of feet, and will not be driven into a wall.
 const PARTS=[[.08,-.22,.15],[.36,.15,1.15],[.3,1.15,1.62]]
 const way=(x,z,r)=>{
  if(guard||!open()||hands.task?.kind==='barrow')return false
  // Whoever is called elsewhere lets go first, and walks round it.
  if(B.push&&!leaves.planning&&!walk.data.route)return joined>=1&&!fits(x,z,B.a)&&fits(walk.data.x,walk.data.z,B.a)
  const dx=x-B.x,dz=z-B.z,c=Math.cos(B.a),n=Math.sin(B.a),u=dx*c-dz*n,v=dx*n+dz*c
  if(r>.4)return Math.abs(u)<.4+r&&v>-.24-r&&v<1.75+r
  // Wheel, tray and grips, each with its corners rounded. A sharp one is missed
  // when a walk is planned, and then the walk ends there.
  return PARTS.some(([w,from,to])=>Math.max(0,Math.abs(u)-w)**2+Math.max(0,from-v,v-to)**2<r*r)
 }
 way.at=()=>open()?[B.x,B.z,B.a].map(v=>v.toFixed(1)):''
 game.obstacles.push(way)
 const quit=e=>{
  // Over the boards the key tips the load, wherever one happens to look.
  if(B.push&&!e.repeat&&e.code==='KeyE'&&joined>=1&&G.inTray()&&G.goal()&&hands.active){tipOut();e.preventDefault();e.stopImmediatePropagation();return}
  if(B.push&&!e.repeat&&(e.code==='KeyG'||e.code==='Escape'||e.code==='KeyE'&&hands.hover?.thing!==t&&hands.hover?.thing!==G.load)){park();if(e.code!=='Escape'||hands.active){e.preventDefault();e.stopImmediatePropagation()}}}
 addEventListener('keydown',quit,true)

 // Narrow marks where the tyre has pressed the turf, or opened the snow.
 const R=96,strip=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);strip.setAttribute('age',new T.InstancedBufferAttribute(new Float32Array(R),1))
 const ruts=new T.InstancedMesh(strip,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{snow:{value:0}},
  vertexShader:'attribute float age;varying float k;varying vec2 q;void main(){k=age;q=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying float k;varying vec2 q;uniform float snow;void main(){float x=abs(q.x-.5)*2.,tread=.75+.25*step(.5,fract(q.y*5.+abs(q.x-.5)*2.));float a=k*(1.-smoothstep(.5,1.,x))*smoothstep(0.,.18,q.y)*smoothstep(1.,.82,q.y)*tread;gl_FragColor=vec4(mix(vec3(.05,.04,.028),vec3(.2,.23,.29),snow),a*.55);}'}),R)
 ruts.name='haze of ruts';ruts.count=0;ruts.frustumCulled=false;ruts.renderOrder=2;ruts.userData.soft=true;scene.add(ruts);K.fixed.push([ruts,open])
 const ages=new Float32Array(R);let rut=0,fade=0
 function track(){
  const e=.05;tmp.set(ground(B.x-e,B.z)-ground(B.x+e,B.z),2*e,ground(B.x,B.z-e)-ground(B.x,B.z+e)).normalize()
  qz.setFromUnitVectors(UP,tmp).multiply(qy.setFromAxisAngle(UP,B.a));ruts.setMatrixAt(rut,M.compose(at.set(B.x,ground(B.x,B.z)+snowAt(B.x,B.z)+.006,B.z),qz,S.set(.075,1,.26)));ages[rut]=clamp(.5+heavy*.012,.5,1);rut=(rut+1)%R;ruts.count=Math.max(ruts.count,rut||R);ruts.instanceMatrix.needsUpdate=true
 }
 // Walls that went up round the grips: it waits at its old place again.
 let built=null
 function rescue(){
  const f=s.farm,k=f?f.base.A+'|'+f.base.B:'home'
  if(k===built||B.push||hands.task||!open())return
  built=k
  if(f&&!free(...turned(0,BACK),.24)){t.restore([home.p.x,home.p.z,home.a,G.code()]);hands.store(t);hands.shadow()}
 }
 function tick(dt){
  rescue()
  cart.visible=false;const vis=open()&&!t.aside;root.visible=vis;shade.visible=vis;G.mesh.visible=open()&&hands.task?.kind!=='barrow'
  G.follow();B.live=false
  hands.pushed=B.push&&joined>.45?t:null
  if(B.push){
   B.live=true;const d=walk.data
   if(hands.held||walk.seat||hands.task||d.route){park();return G.tick(dt)}
   if(joined<1){
    // Step round between the grips.
    joined=Math.min(1,joined+dt*2.6);const u=joined*joined*(3-2*joined),[x,z]=turned(0,BACK),f=B.from,turn=Math.atan2(Math.sin(B.a-f.yaw),Math.cos(B.a-f.yaw))
    walk.place(lerp(f.x,x,u),lerp(f.z,z,u),f.yaw+turn*u,lerp(f.pitch,-.42,u));B.lift=u;pose();ride.follow()
   }else if(Math.hypot(d.x-Math.sin(B.a)*BACK-B.x,d.z-Math.cos(B.a)*BACK-B.z)>1){
    // Asleep in the tent, or called elsewhere. It stays where it was let go.
    park();return G.tick(dt)
   }else{
    const diff=Math.atan2(Math.sin(d.yaw-B.a),Math.cos(d.yaw-B.a)),rate=lerp(2.4,1.25,clamp(heavy/60,0,1)),was=B.a,ox=B.x,oz=B.z
    let a=B.a+clamp(diff*6,-rate,rate)*dt;if(a!==was&&!fits(d.x,d.z,a)&&fits(d.x,d.z,was))a=was
    const side=(a-was)/Math.max(dt,.001);B.a=a;B.x=d.x-Math.sin(a)*BACK;B.z=d.z-Math.cos(a)*BACK
    const go=-((B.x-ox)*Math.sin(a)+(B.z-oz)*Math.cos(a)),far=Math.abs(go);B.speed=go/Math.max(dt,.001);B.roll-=go/.233;rolled+=far
    B.lean=damp(B.lean,clamp(side*.05,-.09,.09)+bump*Math.sin(rolled*9)*.02,5,dt);B.lift=damp(B.lift,1+.16*Math.sin(rolled*2.6)*clamp(Math.abs(B.speed),0,1)*.5,8,dt)
    game.haul=lerp(.86,.55,clamp(heavy/70,0,1))
    // A dry axle, once each turn, and a jolt from every stone.
    if((squeak+=far)>1.46){squeak=0;scrape('iron',.1+.04*Math.random(),.24,0)}
    if((quiet+=far)>.19){quiet=0;track();const rough=hands.cast(at.set(B.x,ground(B.x,B.z)+.25,B.z),V(0,-1,0),.6,{skip:t});const hard=rough&&/stone|slate|gravel/.test(rough.surface);bump=hard?1:.35;if(hard&&Math.random()<.55){B.shake=1;knock('tin','stone',.12+.1*Math.random(),.9,0)}else if(Math.random()<.18){B.shake=.5;knock('wood','turf',.1,.8,0)}if(weight()>20&&hard&&Math.random()<.3)sound('gravel',.12)}
    if(B.tipping){B.tipping+=dt;const u=B.tipping;B.tip=u<.5?smoothstep(u,0,.42):1-smoothstep(u,.75,1.35);if(u>.34&&!B.spilt){B.spilt=true;const f=tmp.set(-Math.sin(B.a),0,-Math.cos(B.a));pose();ride.alight({x:f.x*1.3,y:.2,z:f.z*1.3});G.pour();heavy=0}if(u>1.35){B.tipping=0;B.tip=0;B.spilt=false;ride.board()}}
    pose();ride.follow()
   }
   move();if(Math.abs(B.speed)>.05||B.tipping)hands.shadow()
  }else if(B.settle>0){
   // The feet come down with a clank, then everything in it rattles still.
   B.live=true;const was=B.lift;B.lift=Math.max(0,B.lift-dt*5);B.lean=damp(B.lean,0,9,dt);B.tip=damp(B.tip,0,9,dt);B.tipping=0;B.spilt=false
   if(was>0&&B.lift===0){knock('iron','stone',.34,.9,pan(root.position),near(root.position));knock('tin','iron',.2,.9,pan(root.position));B.shake=1;world.emit('dust',{at:tmp.set(...turned(.24,.95)).set(...[turned(0,.95)[0],ground(...turned(0,.95))+.02,turned(0,.95)[1]]),n:4,dir:UP,speed:.2,spread:.9})}
   pose();ride.follow();move()
   if(B.lift===0&&(B.settle-=dt*3)<=0){B.settle=0;ride.alight();hands.physics.movers.delete(t);hands.physics.movers.delete(G.load);hands.store(t);hands.shadow();save()}
  }
  if(B.shake>.001){B.live=true;B.shake=damp(B.shake,0,7,dt);if(B.shake<.004)B.shake=0;if(!B.push){const k=B.shake;B.shake=k*Math.sin(world.now*60);pose();B.shake=k}}
  if((fade-=dt)<0&&ruts.count){fade=.5;ruts.material.uniforms.snow.value=game.weather().snow>.3?1:0;for(let i=0;i<R;i++)ages[i]=Math.max(0,ages[i]-.5/(game.weather().rain?40:150));strip.attributes.age.array.set(ages);strip.attributes.age.needsUpdate=true}
  G.tick(dt)
 }
 function move(){for(const o of [t,G.load])if(o.body){o.root.getWorldPosition(tmp);o.root.getWorldQuaternion(qy);o.body.setNextKinematicTranslation(tmp);o.body.setNextKinematicRotation(qy);hands.physics.movers.add(o)}}
 K.marks([{x:-.62,z:5.9,w:.75,d:.95,a:-1.03,color:0x3a2f1e,k:.4,soft:1},{x:-1.6,z:6.75,w:.42,d:.34,a:-1.03,color:0x37291a,k:.55,soft:1}],open)
 return {B,G,t,ride,grab,park,tipOut,tick}
}
