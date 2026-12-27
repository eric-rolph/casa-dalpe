import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {knock,scrape,chime} from './knock.js'
import {turned} from './clasp.js'
import {ground} from './world.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,maker,twin,tight} from './yardKit.js'

// Up the beech trail. An axe that has to be worked loose, rounds that roll
// and split along the grain, and a rack that takes and gives one log at a time.
export function woodlot({game,state:s,hands,world,save,sound,walk,carve,bed,K,garden}){
 const {scene}=game,lot=game.woodlot,yard=scene.getObjectByName('Beech trail · Splitting block'),pan=p=>hands.pan(p),near=p=>hands.near(p)
 yard.updateWorldMatrix(true,true)
 const named=n=>yard.children.filter(o=>o.name===n),old={halves:named('Larch round'),axe:named('Ash and steel')[0],block:named('Chopping block and drying rack')[0]}
 const tmp=V(),tmp2=V(),at=V(),right=V(),fwd=V(),q=new T.Quaternion(),M=new T.Matrix4(),here=(x,y,z)=>yard.localToWorld(V(x,y,z)),turn=yard.getWorldQuaternion(new T.Quaternion())
 const heart=here(0,.57,0);let chopping=false

 // ── Rounds and their halves ──────────────────────────────────────────
 const sizes=[[.164,.36,[0,.57,0]],[.103,.34,[-.49,-.055,-.49]],[.111,.378,[-.679,-.074,-.338]],[.119,.416,[-.868,-.093,-.186]]]
 for(const [x,,z] of sizes.slice(1).map(o=>o[2])){
  // The three beside the block were part of it. Lift them out of the mesh.
  const piece=carve(old.block,box=>{const m=box.getCenter(V());return Math.hypot(m.x-x,m.z-z)<.03&&m.y<.3},{name:'Spare round'})
  piece?.removeFromParent()
 }
 // A whole round has no split faces inside it, so no seam shows through.
 const whole=mergeGeometries(old.halves.map(m=>{
  const g=m.geometry,keep=[],p=g.attributes.position;for(let i=0;i<p.count;i+=3)if(![0,1,2].every(k=>Math.abs(p.getX(i+k))<.004))keep.push(i,i+1,i+2)
  const o=new T.BufferGeometry();for(const k of ['position','normal','uv','color']){const a=g.attributes[k],n=a.itemSize,out=new Float32Array(keep.length*n);keep.forEach((v,i)=>{for(let j=0;j<n;j++)out[n*i+j]=a.array[n*v+j]});o.setAttribute(k,new T.BufferAttribute(out,n))}return o}))
 const rounds=[],halves=[]
 sizes.forEach(([r,h,p],i)=>{
  const k=[r/.164,h/.36,r/.164],g=new T.Group();g.name='Larch round';{const c=new T.Mesh(whole,old.halves[0].material);c.name=g.name;c.castShadow=c.receiveShadow=true;c.scale.set(...k);g.add(c)}
  g.position.copy(here(...p));g.quaternion.copy(turn).multiply(q.setFromAxisAngle(UP,i*1.7));if(i)g.position.y=ground(g.position.x,g.position.z)-.012;scene.add(g)
  const t=hands.loose('fir round '+(i+1),g,{returns:1e9,material:'bark',mass:9*(r/.164)**2,size:.4,hold:[.04,-.44,-.62],box:new T.Box3(V(-r,0,-r),V(r,h,r)),shape:R=>[R.ColliderDesc.cylinder(h/2,r*.985).setTranslation(0,h/2,0).setFriction(.8)],seat:{dark:.7,wide:1.1}})
  t.whole=i;t.r=r;t.h=h;rounds.push(t);bed.add(t)
  // A round that is knocked over keeps going down the hill for a bit.
  t.knocked=v=>{if(v>1)knock('bark','turf',clamp(v*.08,.1,.4),1,pan(t.root.position),near(t.root.position))}
  halves.push([-1,1].map((sign,j)=>{
   const m=new T.Group();m.name='Half a round';const c=new T.Mesh(old.halves[j].geometry,old.halves[j].material);c.name=m.name;c.scale.set(...k);c.castShadow=c.receiveShadow=true;m.add(c);m.position.copy(g.position);m.quaternion.copy(g.quaternion);scene.add(m)
   const o=hands.loose('split half '+(i+1)+'ab'[j],m,{returns:t.gone!=null?1e9:0,material:'bark',mass:4*(r/.164)**2,size:.36,hold:[.18,-.36,-.52],when:()=>t.gone!=null,shape:tight(.94),seat:{dark:.5}})
   o.billet=true;o.half=i;o.r=r;o.h=h;o.sign=sign
   Object.defineProperty(o,'returns',{get:()=>t.gone!=null?1e9:0});return o
  }))
  // It is only replaced once both halves have gone to the fire.
  Object.defineProperty(t,'returns',{get:()=>halves[i]?.every(o=>o.gone!=null)?1:1e9})
 })
 const splits=(()=>{
  // Quarter wedges for the stove and the fire ring.
  const cache=new Map(),bark=(r,h,seed)=>{
   const key=[r,h].map(v=>v.toFixed(2)).join()+seed%3;if(cache.has(key))return cache.get(key)
   const m=maker(game,900+seed%3),A=TAU/4,n=9,rim=[],wob=a=>r*(1+.03*Math.sin(5*a+seed)+.02*Math.sin(11*a))
   for(let i=0;i<=n;i++){const a=i/n*A;rim.push([wob(a)*Math.sin(a),wob(a)*Math.cos(a)])}
   const face=(pts,tone,kind,way)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.computeVertexNormals();m.put(g,{c:tone,kind,way,wear:.2,vary:.06})}
   for(let i=0;i<n;i++){const [a,b]=rim[i],[c,d]=rim[i+1];face([[a,0,b],[c,0,d],[c,h,d],[a,0,b],[c,h,d],[a,h,b]],0x6a4a35,'bark','y');for(const y of [0,h])face(y?[[0,y,0],[a,y,b],[c,y,d]]:[[0,y,0],[c,y,d],[a,y,b]],0xc99a63,'wood','x')}
   const [p0,p1]=[rim[0],rim[n]],row=(p,flip)=>{for(let j=0;j<6;j++)for(let k=0;k<3;k++){const y=v=>v/6*h,u=v=>v/3,z=(jj,kk)=>.0025*Math.sin(jj*2.1+kk*5+seed)*(kk%3?1:0),P=(jj,kk)=>flip?[p[0]*u(kk),y(jj),p[1]*u(kk)+z(jj,kk)]:[p[0]*u(kk)+z(jj,kk),y(jj),p[1]*u(kk)],a=P(j,k),b=P(j,k+1),c=P(j+1,k+1),d=P(j+1,k);face(flip?[a,c,b,a,d,c]:[a,b,c,a,c,d],0xdeb27a,'wood','y')}}
   row(p0,false);row(p1,true)
   const o=m.one(null,'Split billet');cache.set(key,o);return o}
  return bark})()
 const fling=(o,p,r,v,w)=>{o.root.position.copy(p);o.root.quaternion.copy(r);o.root.updateMatrixWorld(true);if(!o.body)return;o.body.setEnabled(true);o.body.setTranslation(o.root.position,true);o.body.setRotation(o.root.quaternion,true);o.body.wakeUp();o.body.setLinvel(v,true);o.body.setAngvel(w,true);hands.physics.awake.add(o);o.was=null}
 function chipsAt(p,n){
  world.emit('chip',{at:p,n,dir:UP,speed:1.9,spread:.75,size:1.1});garden.litter.sprinkle?.(p,5)
 }
 function cleave(t,p){
  right.set(1,0,0).applyQuaternion(walkTurn());const away=k=>({x:right.x*k,y:.55+.3*Math.random(),z:right.z*k}),spin=k=>({x:-right.z*k*-3,y:0,z:right.x*k*-3})
  if(t.whole!=null){
   const c=t.root.position.clone(),r=walkTurn().clone(),pair=halves[t.whole]
   hands.vanish(t);hands.sync()
   pair.forEach(o=>fling(o,c,r,away(o.sign*1.15),{x:fwd.x*o.sign*4.4,y:.4*Math.random(),z:fwd.z*o.sign*4.4}))
   setTimeout(()=>pair.forEach(o=>o.shown&&hands.store(o)),1600)
  }else{
   const r=t.r||.09,h=t.h||.4,c=t.box.getCenter(V()).applyQuaternion(t.root.quaternion).add(t.root.position)
   if(t.quarter)return false
   hands.vanish(t)
   for(const k of [-1,1]){
    const g=new T.Group(),src=splits(r,h,3*k+7+(t.half||0));g.name='Split billet';const m=new T.Mesh(src.geometry,src.material);m.name=g.name;m.castShadow=m.receiveShadow=true;m.position.set(-r*.36,-h/2,-r*.36);g.add(m)
    g.position.copy(c).addScaledVector(right,k*r*.5);g.quaternion.copy(walkTurn()).multiply(q.setFromEuler(new T.Euler(0,k*.8+.4,Math.PI/2*(t.whole==null&&Math.abs(tmp.set(0,1,0).applyQuaternion(t.root.quaternion).y)<.6?1:0))));scene.add(g)
    const o=hands.spawn(g,{material:'bark',mass:1.1,size:.34,hold:[.2,-.3,-.5],shape:tight(.94),seat:{dark:.4}});o.billet=true;o.quarter=true;o.r=r*.6;o.h=h
    setTimeout(()=>{if(o.body){o.body.wakeUp();o.body.setLinvel(away(k*.95),true);o.body.setAngvel({x:fwd.x*k*4,y:Math.random(),z:fwd.z*k*4},true);hands.physics.awake.add(o)}},30)
   }
  }
  return true
 }
 const walkTurn=()=>q.setFromAxisAngle(UP,walk.data.yaw)

 // ── The axe ──────────────────────────────────────────────────────────
 const A={stuck:true,home:true,rock:null,t:-1,hit:null}
 const axeRoot=twin(old.axe,'Ash and steel');scene.add(axeRoot);axeRoot.traverse(o=>{if(o.isMesh)o.castShadow=true})
 const ok=h=>!h||!h.thing||h.thing.billet||h.thing.whole!=null||h.thing===rack
 const strikeable=h=>h&&h.distance<2.5
 const axe=hands.loose('splitting axe',axeRoot,{material:'iron',mass:2.2,size:.7,hold:[.26,-.36,-.5],hand:[.215,-.175,-.46],grip:'shaft',gripAt:[0,.164,.47],gripAxis:[0,0,-1],gripTurn:turned([0,0,-1],[-.34,.56,-.76],[0,-1,0],[-.2,-.5,-.84]),lean:true,shape:R=>[R.ColliderDesc.cuboid(.022,.08,.1).setTranslation(0,.08,0),R.ColliderDesc.cuboid(.022,.024,.42).setTranslation(0,.145,.36).setRotation(new T.Quaternion().setFromAxisAngle(V(1,0,0),.02))],
  seat:{wide:.6},sign:(t,h)=>ok(h)&&strikeable(h)?'strike':null,
  use(h){if(A.t<0&&ok(h)&&strikeable(h)){A.t=0;A.hit={p:h.point.clone(),n:h.normal.clone(),thing:h.thing,surface:h.surface};A.done=false;sound('linen',.3)}},
  keep:()=>[+A.stuck,+A.home],
  restore(k){A.stuck=k?!!k[0]:true;A.home=k?!!k[1]:true;A.t=-1;if(this.body){this.bed=A.stuck;this.body.setBodyType(hands.physics.R.RigidBodyType[A.stuck?'Fixed':'Dynamic'],false)}},
  tap(hit){if(!A.stuck)return false;pull(hit);return true},
  // The hands go to the haft as soon as it is pressed.
  grabbed(hit){if(A.stuck)pull(hit)}})
 // It bites deep. Both hands close on the haft, work it twice, and it lets go.
 Object.defineProperty(axe,'fixed',{get:()=>A.stuck})
 function pull(hit){
  if(A.rock||hands.held)return
  const p=axe.root.position;A.rock={t:0,creaks:0,p:p.clone(),q:axeRoot.quaternion.clone()}
  hands.limbs?.lay(axe,{point:axeRoot.localToWorld(V(0,.17,.56)),normal:hit?.normal||UP})?.hold(1.2)
 }
 // Two places on the haft. The hand on that side takes the one that is there.
 axe.knob=()=>{
  const spot=z=>({at:[0,.137+.075*smoothstep(z,.3,.75),z],axis:[0,0,1],r:.0235,as:'bar',part:axeRoot}),a=spot(.43),b=spot(.66)
  const x=o=>tmp.set(...o.at).applyMatrix4(axeRoot.matrixWorld).applyMatrix4(game.camera.matrixWorldInverse).x,[r,l]=x(a)>x(b)?[a,b]:[b,a]
  return {...r,side:1,also:{...l,side:-1}}
 }
 // The haft is bowed, and it is a thing to grab, so it is felt a little wider
 // than it is.
 axe.shape=R=>[R.ColliderDesc.cuboid(.022,.08,.1).setTranslation(0,.08,0),...[[.1,.137,.38,.142],[.38,.145,.6,.176],[.6,.177,.79,.184]].map(([z0,y0,z1,y1])=>R.ColliderDesc.cuboid(.028,.033,(z1-z0)/2+.01).setTranslation(0,(y0+y1)/2,(z0+z1)/2).setRotation(new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.atan2(y1-y0,z1-z0))))]
 function rock(dt){
  const o=A.rock,u=o.t+=dt,p=axe.root.position
  // Walking off, the hands let go and it stays where it is.
  const quit=axe.aside||!axe.shown||hands.held||game.camera.position.distanceTo(p)>2.9
  const work=smoothstep(u,.2,.3)*(1-smoothstep(u,.74,.84)),swing=work*(.075+.05*smoothstep(u,.4,.6))*Math.sin((u-.2)*20)
  const free=quit?0:smoothstep(u,.72,.90)
  axeRoot.quaternion.copy(o.q).multiply(q.setFromAxisAngle(V(1,0,0),swing-.10*free)).multiply(q.setFromAxisAngle(V(0,0,1),swing*.45*Math.sin(u*9)));axeRoot.position.copy(o.p).addScaledVector(UP,.07*free);axeRoot.updateMatrixWorld(true);hands.shadow()
  if(!quit&&o.creaks<3&&u>[.24,.46,.72][o.creaks]){
   const n=o.creaks++
   if(n<2){sound('strain',.5+.2*n,{pan:pan(p)});knock('iron','bark',.18+.08*n,.9,pan(p));world.emit('chip',{at:p,n:2+2*n,dir:UP,speed:.8,spread:.8,size:.7})}
   else{sound('lath',.5,{pan:pan(p)});knock('iron','bark',.4,1.1,pan(p),near(p));world.emit('chip',{at:p,n:7,dir:UP,speed:1.2,spread:.8,size:.8})}
  }
  if(!quit&&u<.92)return
  if(quit){axeRoot.quaternion.copy(o.q);axeRoot.position.copy(o.p);axeRoot.updateMatrixWorld(true);A.rock=null;hands.limbs?.let(axe);return}
  A.rock=null;A.stuck=A.home=false;hands.take(axe)
 }
 axe.bed=A.stuck;bed.add(axe);axe.bed=A.stuck
 {const was=axe.taken;axe.taken=()=>{A.stuck=A.home=false;A.p=axeRoot.position.clone();A.q=axeRoot.quaternion.clone();A.up=0;was?.()};const free=axe.freed;axe.freed=()=>{A.t=-1;free?.()}}
 // Lifting the round while the axe is in it only rocks the axe.
 const inRound=()=>A.stuck&&A.home&&rounds[0].gone==null
 rounds[0].tap=()=>inRound()?(pull(),true):false
 const headAt=V(),haft=V(),blade=V(),X=V(),Y=V(),Z=V()
 function frame3(out){Z.copy(haft).normalize();Y.copy(blade).negate();Y.addScaledVector(Z,-Y.dot(Z)).normalize();X.crossVectors(Y,Z);return out.setFromRotationMatrix(M.makeBasis(X,Y,Z))}
 const home={q:axeRoot.quaternion.clone()},goal=new T.Quaternion()
 // At rest it rides upright beside the view, wherever that view points.
 function idle(){
  const m=game.camera.matrixWorld,sway=.012*Math.sin(world.now*1.3),slim=Math.min(1,game.camera.aspect/1.5);headAt.set((.03+.19*(1-slim))*slim,.105+sway,-.86).applyMatrix4(m);haft.set(.42*slim,-.62,.70).transformDirection(m);blade.set(-.55,-.5,-.55).transformDirection(m)
  game.camera.getWorldDirection(fwd).setY(0).normalize();right.set(-fwd.z,0,fwd.x)
 }
 const from={p:V(),q:new T.Quaternion()}
 axe.tick=dt=>{
  if(!axe.held){
   if(A.rock)rock(dt)
   return
  }
  const cam=game.camera
  if(A.t<0){
   // Carried with the head up beside the shoulder.
   idle();A.p??=headAt.clone();A.up=Math.min(1,(A.up??1)+dt*2.4);const ease=A.up*A.up*(3-2*A.up);A.p.lerp(headAt,1-Math.exp(-dt*(3+13*ease)));axeRoot.position.copy(A.p);axeRoot.quaternion.slerp(frame3(goal),1-Math.exp(-dt*(4+9*ease)))
   // Off the block it turns over in the hands without a jerk.
   if(A.up<1)axeRoot.quaternion.copy(A.q.slerp(axeRoot.quaternion,1-Math.exp(-dt*(9+50*ease))));axeRoot.updateMatrixWorld(true);return
  }
  // Up over the right shoulder with the edge laid back, never out of sight,
  // then round and down with the edge first.
  A.t+=dt;const u=A.t,h=A.hit,TOP=.40,FALL=.54,m=cam.matrixWorld
  idle();frame3(goal);const p=from.p.copy(headAt),r=from.q.copy(goal)
  headAt.set(.17,.215,-.60).applyMatrix4(m);haft.set(.24,-.84,.47).transformDirection(m);blade.set(-.16,.42,-.9).transformDirection(m);frame3(goal)
  const up=smoothstep(u,0,TOP);p.lerp(headAt,up);r.slerp(goal,up)
  if(u>TOP){
   const k=clamp((u-TOP)/(FALL-TOP),0,1)**1.6,back=smoothstep(u,FALL+.2,1.12),deep=h.thing?.whole!=null||h.thing?.billet?.1*clamp((u-FALL)/.05,0,1):0
   const over=at.copy(p).lerp(h.p,.42);over.y=Math.max(p.y,h.p.y)+.24
   haft.copy(cam.position).addScaledVector(UP,-.62).sub(h.p);haft.setY(haft.y*.35).normalize();blade.set(0,-1,0);frame3(goal)
   tmp2.copy(p).multiplyScalar((1-k)**2).addScaledVector(over,2*k*(1-k)).addScaledVector(h.p,k*k).addScaledVector(UP,-deep)
   p.lerp(tmp2,1-back);r.slerp(goal,k*(1-back))
   if(k>=1&&!A.done){A.done=true;axeRoot.position.copy(p);axeRoot.quaternion.copy(r);if(land(h))return}
  }
  axeRoot.position.copy(p);axeRoot.quaternion.copy(r);A.p?.copy(p);axeRoot.updateMatrixWorld(true)
  if(u>1.12)A.t=-1
 }
 function land(h){
  const p=h.p,t=h.thing,onBlock=Math.hypot(p.x-heart.x,p.z-heart.z)<.4&&Math.abs(p.y-heart.y)<.12,g=pan(p),d=near(p)
  if(t&&(t.whole!=null||t.billet)&&t.shown&&!t.quarter){
   const standing=t.whole==null||tmp.set(0,1,0).applyQuaternion(t.root.quaternion).y>.75
   if(standing){sound('axe',1.1,{pan:g});setTimeout(()=>sound('floor',.6,{pan:g}),330);chipsAt(p,14);cleave(t,p);return false}
   sound('chop',.7,{pan:g});if(t.body){t.body.wakeUp();t.body.applyImpulse({x:fwd.x*6,y:1,z:fwd.z*6},true);hands.physics.awake.add(t)}chipsAt(p,5);return false
  }
  if(onBlock&&h.n.y>.6){
   // Left standing in the block, the way it is always left.
   sound('chop',.95,{pan:g});knock('iron','bark',.5,1.2,g,d);world.emit('chip',{at:p,n:6,dir:UP,speed:1.2,spread:.8,size:.8})
   tmp.copy(game.camera.position).sub(p).setY(0).normalize();haft.copy(tmp).addScaledVector(UP,.3);blade.set(0,-1,0).addScaledVector(tmp,.05);frame3(goal)
   hands.release(axe);A.t=-1;A.stuck=true;A.home=false;axeRoot.position.copy(p).addScaledVector(UP,-.026);axeRoot.quaternion.copy(goal);axeRoot.updateMatrixWorld(true)
   const b=axe.body;b.setBodyType(hands.physics.R.RigidBodyType.Fixed,true);b.setTranslation(axeRoot.position,true);b.setRotation(axeRoot.quaternion,true);axe.bed=true;hands.physics.awake.delete(axe);hands.store(axe);hands.shadow();return true
  }
  if(/stone|slate|gravel|tin|iron/.test(h.surface||'')){world.emit('spark',{at:p,n:14,dir:h.n,speed:2.4,spread:.8});knock('iron','stone',.8,1,g,d);chime(1850,.12,'bell',g,d);return false}
  if(/wood|bark/.test(h.surface||'')){sound('chop',.6,{pan:g});world.emit('chip',{at:p,n:5,dir:h.n,speed:1,spread:.8,size:.8});return false}
  knock('iron','turf',.6,1.3,g,d);world.emit('soil',{at:p,n:9,dir:UP,speed:1.2,spread:.7});world.mark?.('earth',p,h.n,.06);return false
 }

 // ── The rack ─────────────────────────────────────────────────────────
 const bay=new T.Group();bay.name='Split larch rack';bay.position.copy(here(1.052,0,-.55));bay.quaternion.copy(turn);scene.add(bay)
 const rack=hands.press('split larch rack',bay,{material:'bark',size:1,cursor:'open',shape:R=>[R.ColliderDesc.cuboid(.5,.33,.25).setTranslation(0,.52,0)],box:new T.Box3(V(-.5,.17,-.25),V(.5,.86,.25)),
  sign:()=>(s.wood|0)>0?'open':null,
  accepts:t=>(t.billet||t.log)&&(s.wood|0)<12?'open':null,
  accept(t){const p=t.root.position.clone();if(t.brief)hands.remove(t.id);else hands.vanish(t);s.wood=Math.min(12,(s.wood|0)+1);lot.apply(s);save();sound('pallet',.4,{pan:pan(p)});knock('bark','wood',.4,1,pan(p));hands.shadow()},
  tap(hit){draw();return true},act(){draw()}})
 // Logs still lying about when the page was closed are back on the rack.
 const out=[]
 if(s.logsOut){s.wood=Math.min(12,(s.wood|0)+s.logsOut);s.split=(s.split||0)+s.logsOut;s.logsOut=0;lot.apply(s)}
 world.rules.push(()=>{for(let i=out.length;i--;)if(hands.get(out[i].id)!==out[i])out.splice(i,1);if((s.logsOut|0)!==out.length)s.logsOut=out.length})
 function draw(){
  if(!(s.wood|0)||hands.held)return
  s.wood--;lot.apply(s);save()
  const src=splits(.118,.5,s.wood),g=new T.Group();g.name='Split billet';const m=new T.Mesh(src.geometry,src.material);m.name=g.name;m.castShadow=m.receiveShadow=true;m.position.set(-.045,-.25,-.045);g.add(m)
  const row=s.wood%4,lev=s.wood/4|0;g.position.copy(here(.694+row*.238,.29+lev*.22,-.35));g.quaternion.copy(turn).multiply(q.setFromAxisAngle(V(1,0,0),Math.PI/2));scene.add(g)
  const o=hands.spawn(g,{material:'bark',mass:1.2,size:.4,hold:[.2,-.3,-.5],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(0,.4,1.35)),shape:tight(.94),seat:{dark:.4}});o.billet=true;o.quarter=true;out.push(o);s.logsOut=out.length;save()
  setTimeout(()=>{if(!hands.held&&o.body)hands.take(o)},0);knock('bark','wood',.35,.9,pan(g.position));hands.shadow()
 }

 // The older splitting game borrows the block. Ours waits out of sight.
 const show=on=>{for(const m of [...old.halves,old.axe])m.visible=on;for(const t of [axe,...rounds,...halves.flat()])if(t.root.position.distanceTo(heart)<1.2)t.root.visible=!on&&t.shown&&!t.aside;hands.shadow()}
 show(false)
 const begin=lot.start
 lot.start=(camera,snd,finish,cancel)=>{
  if(hands.held===axe)hands.setDown();chopping=true;show(true)
  const back=()=>{if(chopping){chopping=false;show(false)}},stop=begin(camera,snd,(...a)=>{back();finish(...a)},(...a)=>{back();cancel(...a)})
  return ()=>{stop();back()}
 }
 K.ground.push({x:heart.x,z:heart.z,w:.95,d:.85,color:0x8a6a42,k:.45,soft:1},{x:heart.x,z:heart.z,w:.5,d:.5,color:0x2f2214,k:.6,soft:1})
 for(let i=1;i<4;i++){const p=rounds[i].home.p;K.ground.push({x:p.x,z:p.z,w:.2,d:.2,color:0x241b12,k:.6,soft:1})}
 return {A,axe,rounds,halves,rack,cleave,tick(){}}
}
