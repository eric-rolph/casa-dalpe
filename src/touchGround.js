import * as T from 'three'
import {brushed,ground,pastureAt,path,snowAt} from './landscape.js'
import {V,dice,rock,ball,armful,fallen,mesh,stuff} from './wildModels.js'
import {tone,breath} from './sound.js'
import {organ} from './flora.js'
import {slab,slope} from './touchTrail.js'

// Whatever lies under the hand. Any loose stone on the hill comes up when it
// is pointed at, snow is scooped, fallen leaves are gathered in two hands and
// the grass gives up a stalk. One quiet thing follows the pointer, so none of
// this costs a draw until something is really taken.
const {min,max,abs,PI,hypot,floor,random}=Math,{clamp,lerp}=T.MathUtils,UP=V(0,1,0)
const rand=(a,b)=>a+random()*(b-a)
export const stoneTraits={material:'stone',friction:.86,hold:[.21,-.2,-.46]}

export function underfoot(wild){
 const {game,s,hands,world,walk,sound,water,scene}=wild
 const pasture=scene.getObjectByName('Bocchetta · Upper pasture')
 const CELL=.5,cellOf=(x,z)=>floor(x/CELL)*4096+floor(z/CELL)
 const file=(map,x,z,o)=>{const k=cellOf(x,z);map.has(k)?map.get(k).push(o):map.set(k,[o])}
 const around=(map,x,z,r,fn)=>{for(let i=floor((x-r)/CELL);i<=floor((x+r)/CELL);i++)for(let j=floor((z-r)/CELL);j<=floor((z+r)/CELL);j++){const l=map.get(i*4096+j);if(l)for(const o of l)fn(o)}}

 // ── What grows and lies where ──
 const turf=new Map(),litter=new Map(),stones=new Map(),byId=new Map()
 const leafMesh=pasture.children.find(o=>o.name==='Beech leaf windrows'),lp=leafMesh.geometry.attributes.position
 for(let i=6;i<lp.count;i+=7){const x=lp.getX(i),z=lp.getZ(i);if(lp.getY(i)>-9)file(litter,x,z,{i:i-6,x,z,gone:false})}
 for(const m of pasture.children)if(m.name==='Meadow · Canopy'){
  const {position:p,flex,uv}=m.geometry.attributes
  for(let i=0;i<p.count-2;i++){
   if(flex.getX(i)||flex.getX(i+1)||!flex.getX(i+2)||uv.getY(i)>.48)continue
   const x=(p.getX(i)+p.getX(i+1))/2,z=(p.getZ(i)+p.getZ(i+1))/2
   if(x<-30||x>11||z<-10||z>35)continue
   file(turf,x,z,{m,i,x,z,slot:4+min(3,floor(uv.getX(i)*4)),h:p.getY(i+2)-p.getY(i),gone:false});i++
  }
 }
 const mat=new T.Matrix4(),at=V(),turn=new T.Quaternion(),size=V(),none=new T.Matrix4()
 for(const [name,most] of [['Lichened gneiss',.19],['Brook gravel',.19],['Hand-set schist',.2]])for(const m of pasture.children)if(m.name===name&&m.isInstancedMesh)for(let i=0;i<m.count;i++){
  m.getMatrixAt(i,mat);mat.decompose(at,turn,size)
  const r=max(size.x,size.z);if(r>most||at.x<-30||at.x>11||at.z<-10||at.z>35)continue
  const o={id:'stone '+name[0]+i,m,i,x:at.x,y:at.y,z:at.z,r,taken:false};file(stones,o.x,o.z,o);byId.set(o.id,o)
 }

 // ── Stones ──
 const shades=[0x5d6062,0x6a675f,0x575b58,0x706c64],c=new T.Color(),taken=[]
 function loosen(o,quiet){
  o.m.getMatrixAt(o.i,mat);mat.decompose(at,turn,size);o.was=mat.clone();o.taken=true
  const n=o.i%997,g=rock(n+3,[size.x,max(size.y,size.x*.42),size.z],{detail:o.r>.09?4:3,color:shades[n%4],flat:o.m.name[0]==='H'?.7:0})
  g.computeBoundingBox();const h=g.boundingBox.max.y
  const root=new T.Group();root.name='Loose stone';root.add(mesh(g,stuff.stone));root.position.set(at.x,at.y-h*.42,at.z);root.rotation.y=n
  scene.add(root)
  o.m.setMatrixAt(o.i,none.makeScale(1e-4,1e-4,1e-4).setPosition(at.x,-40,at.z));o.m.instanceMatrix.needsUpdate=true
  const t=hands.loose(o.id,root,{...stoneTraits,...(h<min(size.x,size.z)*1.15||o.m.name[0]==='H'?{shape:slab(g)}:{}),mass:clamp(size.x*size.y*size.z*4.2*2500*.62,.05,24),returns:1,skims:size.y<size.x*.62&&o.r<.13})
  t.lost=()=>settleBack(o)
  taken.push(o);if(!quiet)refile(at.x,at.z)
  // The hill can spare forty. After that the first ones find their way home.
  if(taken.length>40){const old=taken.find(q=>q!==o&&hypot(q.x-walk.data.x,q.z-walk.data.z)>9&&hands.get(q.id)&&!hands.get(q.id).held);if(old)settleBack(old)}
  return t
 }
 function settleBack(o){
  if(!o.taken)return
  setTimeout(()=>{hands.remove(o.id);o.m.setMatrixAt(o.i,o.was);o.m.instanceMatrix.needsUpdate=true;o.taken=false;taken.splice(taken.indexOf(o),1);refile(o.x,o.z)},0)
 }
 function refile(x,z){
  const phys=hands.physics;if(!phys)return
  for(const dx of [-.2,.2])for(const dz of [-.2,.2]){const cell=phys.cells.get(phys.key(x+dx,z+dz));if(cell?.ready)cell.sign='moved'}
  phys.stale()
 }
 // Nothing small lies where a bigger stone has its bed.
 wild.clear=(x,z,r)=>around(stones,x,z,r+.1,o=>{if(!o.taken&&hypot(o.x-x,o.z-z)<r){o.taken=true;byId.delete(o.id);o.m.setMatrixAt(o.i,none.makeScale(1e-4,1e-4,1e-4).setPosition(o.x,-40,o.z));o.m.instanceMatrix.needsUpdate=true}})
 for(const id of Object.keys(s.things||{}))if(byId.has(id)&&!byId.get(id).taken)loosen(byId.get(id),true)

 // ── Snow ──
 const lies=()=>world.sky().snow>.38
 function snowball(p,r=.043,held=true){
  const root=new T.Group();root.name='Snowball';const m=mesh(ball(random()*99|0,1),stuff.clot);m.scale.setScalar(r);root.add(m);root.position.copy(p);root.quaternion.random();scene.add(root)
  const t=hands.spawn(root,{material:'snow',shape:'ball',mass:.16,size:r*2,hold:[.17,-.17,-.4],box:new T.Box3(V(-r,-r,-r),V(r,r,r))})
  t.r=r;t.last=V();t.tick=dt=>rolls(t,dt)
  t.knocked=(speed,under,other)=>{if(t.r<.075&&speed>1.7)splat(t,speed,other)}
  // Pressed once more between the palms, it flies truer and lands harder.
  t.sign='fold';t.use=()=>{if(t.packed)return;t.packed=true;m.scale.multiplyScalar(.9);t.mass=.21;sound('snow',.42,{pan:0});world.emit('snow',{at:t.root.position,n:5,speed:.3,spread:1})}
  if(held)hands.take(t);return t
 }
 const path3=V(),slid=V()
 function splat(t,speed,other){
  if(t.done)return;t.done=true
  const v=t.last.lengthSq()>.01?t.last:V(0,-1,0),d=v.clone().normalize(),from=t.root.position.clone().addScaledVector(d,-.09)
  const hit=hands.cast(from,d,.42,{skip:t}),n=hit?.normal||UP,p=hit?.point||t.root.position
  world.emit('snow',{at:p.clone().addScaledVector(n,.02),n:18,dir:n,speed:1.1,spread:1.1,size:1.1})
  if(!(hit?.thing?.kind==='loose')&&!(lies()&&hit?.surface==='turf'))for(let i=0;i<3;i++)world.mark('flour',p.clone().add(V(rand(-1,1),rand(-1,1),rand(-1,1)).projectOnPlane(n).multiplyScalar(i*.035)),n,rand(.035,.06)*(i?0.7:1.15),0xeef3f8)
  sound('snow',.5*hands.near(p),{pan:hands.pan(p)});breath(420,.12*hands.near(p),.09,0,.7,hands.pan(p))
  wild.shake?.(p,.5+speed*.12)
  setTimeout(()=>hands.remove(t.id),0)
 }
 // A ball pushed through lying snow gathers more of it.
 function rolls(t,dt){
  const p=t.root.position,b=t.body;if(!b)return
  if(!t.carried){const v=b.linvel();if(hypot(v.x,v.y,v.z)>.8)t.last.set(v.x,v.y,v.z)}
  const flat=ground(p.x,p.z)+snowAt(p.x,p.z),sky=world.sky()
  if(sky.snow>.38&&!world.inside(p)&&abs(p.y-flat-t.r)<.09&&(t.held&&!t.carried||!t.held)){
   const v=b.linvel(),speed=hypot(v.x,v.z)
   if(speed>.12&&t.r<.27){
    const was=t.r;t.r=min(.27,t.r+speed*dt*.03*(1-t.r*2.6));t.root.children[0].scale.setScalar(t.r)
    if(floor(t.r*90)!==floor(was*90)){t.colliders[0]?.setRadius(t.r*.93);t.box.min.setScalar(-t.r);t.box.max.setScalar(t.r);t.size=t.r*2;t.mass=max(.16,t.r**3*620);t.colliders[0]?.setMass(t.mass);hands.shadow()
     world.emit('snow',{at:V(p.x,flat+.02,p.z),n:2,dir:UP,speed:.3,spread:.8,size:.7});sound('snow',clamp(.12+t.r,.12,.34)*hands.near(p),{pan:hands.pan(p)})
     world.mark('flour',V(p.x,pastureAt(p.x,p.z)+snowAt(p.x,p.z)+.006,p.z),slope(p.x,p.z),t.r*.7,0x9fb1c4)}
    if(t.r>.1&&t.brief&&!t.held)keepSnow(t)
   }
  }
  const warm=max(world.heat(p),sky.snow<.25?.4:world.inside(p)?.13:0)
  if(warm>.1){
   t.r-=dt*.0035*warm*(t.held?2:1)*4;t.root.children[0].scale.setScalar(max(.004,t.r))
   if((t.drip=(t.drip||0)-dt)<0){t.drip=rand(.25,.8);const hit=hands.cast(p,V(0,-1,0),3,{skip:t}),y=hit?.point.y??flat;world.emit('drop',{at:V(p.x+rand(-.02,.02),p.y-t.r,p.z),n:1,speed:0,spread:0,floor:y+.004});if(hit)world.mark('wet',hit.point,hit.normal,.035)}
   if(t.r<.012)setTimeout(()=>{hands.remove(t.id);if(t.slot)delete wild.mem().snow?.[t.slot]},0)
  }
 }
 // Big ones stay where they were rolled, one on another, until the thaw.
 function keepSnow(old){
  const box=wild.mem().snow??={},slot=[1,2,3,4,5].find(n=>!box[n]);if(!slot)return
  const p=old.root.position.clone(),r=old.r,v=old.body.linvel()
  setTimeout(()=>{hands.remove(old.id);const t=heap(slot,r,p);t.body?.setEnabled(true);t.body?.setLinvel(v,true)},0)
 }
 function heap(slot,r,p){
  const box=wild.mem().snow??={};box[slot]=r
  const root=new T.Group();root.name='Rolled snow';const m=mesh(ball(slot*7,1),stuff.clot);m.scale.setScalar(r);root.add(m);root.position.copy(p);scene.add(root)
  const t=hands.loose('rolled snow '+slot,root,{material:'snow',shape:R=>[R.ColliderDesc.ball(r*.93)],mass:max(.3,r**3*620),friction:1.4,hold:[.05,-.38,-.72],box:new T.Box3(V(-r,-r,-r),V(r,r,r)),slot,r,last:V()})
  t.tick=dt=>{const q=t.r;rolls(t,dt);if(abs(q-t.r)>1e-5)box[slot]=Math.round(t.r*1000)/1000}
  // Set down on another, it is bedded in rather than balanced.
  t.placed=on=>{const heavy=on?.material==='snow'||lies();t.body.setAngularDamping(heavy?26:3);t.body.setLinearDamping(heavy?5:.4);sound('snow',.5*hands.near(t.root.position),{pan:hands.pan(t.root.position)})}
  t.taken=()=>{t.body.setAngularDamping(1.6);t.body.setLinearDamping(.12)}
  return t
 }
 for(const [k,r] of Object.entries(wild.mem().snow||{}))if(s.things?.['rolled snow '+k])heap(+k,r,V().fromArray(s.things['rolled snow '+k]))
  else delete wild.mem().snow[k]

 // ── Leaves ──
 const removed=[]
 function gather(x,z,r,most){
  const got=[];around(litter,x,z,r,o=>{if(!o.gone&&got.length<most&&hypot(o.x-x,o.z-z)<r)got.push(o)})
  for(const o of got){o.gone=true;removed.push(o);o.y=[];for(let k=0;k<7;k++){o.y.push(lp.getY(o.i+k));lp.setY(o.i+k,-40)}lp.addUpdateRange((o.i)*3,21)}
  if(got.length)lp.needsUpdate=true
  return got.length
 }
 const thick=(x,z,r)=>{let n=0;around(litter,x,z,r,o=>{if(!o.gone&&hypot(o.x-x,o.z-z)<r)n++});return n}
 const tints=[0xa64e1d,0xc97b2c,0xd9892d,0x854121,0xaf6727]
 function fling(p,n,v,spread=.8){
  for(let i=0;i<n;i++)world.emit('leaf',{at:p,n:1,dir:v,speed:1,spread,color:tints[random()*5|0],size:rand(.8,1.5),box:V(.07,.05,.07)})
 }
 function handful(p,n){
  const root=new T.Group();root.name='Armful of leaves';root.add(mesh(armful(random()*50|0,min(30,10+n)),stuff.leaf));root.position.copy(p);scene.add(root)
  const t=hands.spawn(root,{material:'paper',mass:.05,shape:'box',friction:1.2,hold:[.04,-.23,-.46],sign:'throw'})
  t.count=n
  const burst=(v,up)=>{const at=t.root.position.clone();fling(at,14,v,.75);for(let i=0;i<5;i++)single(at,v,up);sound('leaves',.5,{pan:0});setTimeout(()=>hands.remove(t.id),0)}
  t.use=()=>{const f=walk.data.yaw;burst(V(-Math.sin(f)*.7,2.6,-Math.cos(f)*.7),1)}
  t.thrown=k=>{const v=t.body.linvel();burst(V(v.x,v.y+.6,v.z).multiplyScalar(.5+.2*k),0)}
  t.placed=()=>sound('leaves',.3*hands.near(t.root.position),{pan:hands.pan(t.root.position)})
  hands.take(t);return t
 }
 // Real leaves with edge and curl, rocking down through the air.
 const pattern=Array.from({length:5},(_,i)=>{const r=dice(i+70),o=organ(r);fallen(o,r,[0,.002,0],.04,tints[i]);return o.geometry()})
 function single(p,v,up=0){
  const root=new T.Group();root.name='Falling leaf';root.add(mesh(pattern[random()*5|0],stuff.leaf));root.position.copy(p).add(V(rand(-.08,.08),rand(0,.1),rand(-.08,.08)));root.quaternion.random();scene.add(root)
  const t=hands.spawn(root,{material:'paper',mass:.004,shape:'box',hold:[.14,-.13,-.36],skims:false}),w=rand(0,6)
  t.floats=true;t.force=(h,b)=>{const q=b.linvel(),n=hands.time*rand(5.5,6.5)+w,air=world.wind(t.root.position);if(q.y<-.05||hypot(q.x,q.z)>.3){const k=Math.exp(-h*3.4);b.setLinvel({x:q.x*k+(air.x*.9+Math.sin(n)*.9)*h*2.2,y:max(q.y,-.95)*Math.exp(-h*1.4),z:q.z*k+(air.z*.9+Math.cos(n*.8)*.9)*h*2.2},true)}}
  if(hands.physics){t.body.setEnabled(true);t.body.setLinvel({x:v.x+rand(-.8,.8),y:v.y+rand(0,.8),z:v.z+rand(-.8,.8)},true);t.body.setAngvel({x:rand(-9,9),y:rand(-9,9),z:rand(-9,9)},true);hands.physics.awake.add(t)}
  return t
 }
 wild.leaf=single

 // ── Stalks ──
 const cut=[]
 function hide(o){ // both crossed cards of one flowering stem
  around(turf,o.x,o.z,.03,q=>{if(q.gone||q.slot!==o.slot||hypot(q.x-o.x,q.z-o.z)>.02)return;const p=q.m.geometry.attributes.position,y=p.getY(q.i);q.gone=true;q.y=[2,3].map(k=>p.getY(q.i+k));for(const k of [2,3])p.setY(q.i+k,y-.3);p.setY(q.i,y-.3);p.setY(q.i+1,y-.3);q.base=y;p.needsUpdate=true;cut.push(q)})
 }
 function regrow(){
  for(const q of cut){const p=q.m.geometry.attributes.position;p.setY(q.i,q.base);p.setY(q.i+1,q.base);[2,3].forEach((k,j)=>p.setY(q.i+k,q.y[j]));p.needsUpdate=true;q.gone=false}cut.length=0
  for(const o of removed){for(let k=0;k<7;k++)lp.setY(o.i+k,o.y[k]);o.gone=false}if(removed.length){lp.clearUpdateRanges();lp.needsUpdate=true}removed.length=0
 }

 // ── The one thing under the pointer ──
 const found={kind:null,o:null,p:V(),n:V()},root=new T.Group();root.name='Under the hand glow';scene.add(root)
 const loam=new Set(['Piedmont pasture'])
 function seek(hit){
  found.kind=null;found.near=9
  const fruit=wild.fruitAt?.(hit,hands.held)
  if(fruit){found.kind='fruit';found.o=fruit;found.p.copy(fruit.at);found.n.copy(UP);return}
  if(!hit||hit.thing||world.inside(hit.point))return
  // The hand meets the water before it meets the bed.
  if(!hands.held&&hit.distance<3.6&&!lies()){const w=water.at(hit.point.x,hit.point.z);if(w&&w.y>hit.point.y+.03){const e=hands.camera.position,k=(e.y-w.y)/max(.05,e.y-hit.point.y);if(k<1&&k*hit.distance<2.45){found.p.copy(hit.point).sub(e).multiplyScalar(k).add(e);found.n.copy(UP);if(water.at(found.p.x,found.p.z)){found.kind='water';return}}}}
  if(hit.distance>2.45)return
  const {x,y,z}=hit.point,held=hands.held
  found.p.copy(hit.point);found.n.copy(hit.normal)
  let best=null,d=9
  if(!held){
   around(stones,x,z,.22,o=>{if(o.taken||abs(o.y-y)>.24)return;const q=hypot(o.x-x,o.z-z)-o.r;if(q<.025&&q<d){d=q;best=o}})
   if(best){found.kind='stone';found.o=best;return}
  }
  const soil=loam.has(hit.mesh?.name)
  if(lies()){if(!held&&hit.normal.y>.45&&(soil||wild.snowy(hit)))found.kind='snow';return}
  if(water.at(x,z)){if(!held)found.kind='water';return}
  if(!soil||held&&!held.posy)return
  best=null;d=.15
  around(turf,x,z,.16,o=>{if(o.gone||abs(o.m.geometry.attributes.position.getY(o.i)-y)>.2)return;const q=hypot(o.x-x,o.z-z)-(o.slot>5?.05:0);if(q<d){d=q;best=o}})
  found.near=d
  if(best?.slot>5){found.kind='flower';found.o=best;return}
  if(!held&&leafMesh.visible&&thick(x,z,.17)>=5){found.kind='leaves';return}
  if(best){found.kind=best.slot===5?'fern':'grass';found.o=best}
 }
 const spot=hands.add({kind:'ground',id:'underfoot',root,small:true,size:.3,shape:()=>[],material:'cloth',cursor:'open',
  accepts:held=>held.gathers?.(found)||null,
  accept(){found.kind==='fruit'?wild.pickFruit(found.o):stalk()},
  sign:()=>found.kind==='water'?'dip':null,
  act(){if(found.kind==='water')wild.scoop()},
  dragged:(dx,dy)=>walk.aim(dx*.0044,dy*.0044),
  report:()=>({kind:found.kind}),
  tap(){
   const p=found.p.clone(),o=found.o
   if(found.kind==='fruit')wild.pickFruit(o)
   else if(found.kind==='water')wild.dabble(p)
   else if(found.kind==='stone'){
    const big=o.r>.1,t=loosen(o);if(!hands.physics)return true
    world.mark('earth',V(o.x,pastureAt(o.x,o.z)+.006,o.z),slope(o.x,o.z,max(.06,o.r)),o.r*1.05,0x241b12)
    world.emit('soil',{at:V(o.x,o.y,o.z),n:big?7:3,dir:UP,speed:.5,spread:.8});sound(big?'soil':'root',big?.4:.2,{pan:hands.pan(p)})
    if(big&&world.sky().snow<.3)wild.scuttle?.(V(o.x,0,o.z),1+(random()*3|0))
    hands.take(t)
   }else if(found.kind==='snow'){sound('snow',.45,{pan:hands.pan(p)});world.mark('flour',p.clone().addScaledVector(found.n,.012),found.n,.062,0xa9b9ca);world.emit('snow',{at:p,n:6,dir:UP,speed:.7,spread:.9,size:.8});snowball(p)}
   else if(found.kind==='leaves'){const n=gather(p.x,p.z,.19,20);sound('leaves',.5,{pan:hands.pan(p)});fling(p,3,V(0,.8,0));handful(p,n);if(random()<.3)wild.scuttle?.(p,1)}
   else if(found.kind)stalk()
   return true
  }})
 function stalk(){
  const o=found.o,k=found.kind,sky=world.sky(),p=found.p.clone(),i=sky.index
  const kind=k==='grass'?'grass':k==='fern'?'fern':o.slot===6?(i===2?'daisy':i===0?'yarrow':'daisy'):(i===2?'clover':'aster')
  if(k==='flower')hide(o)
  sound('pluck',.34,{pan:hands.pan(p)});tone(k==='grass'?1850:1240,.012,.05,0,900,hands.pan(p))
  wild.stem(kind,p);wild.startle?.(p,.35);wild.flush?.(p)
 }
 // Turf takes the roll out of round things, so an apple on the slope lies
 // where it stopped instead of ending up in the valley.
 // Only what lies on the hill itself. Stones on other stones settle alone.
 const heart=V(),NONE={x:0,y:0,z:0};let grounded=0;const partner=c=>{grounded=grounded<0||!hands.physics.owners.get(c.handle)?.parts?-1:1}
 world.rules.push(dt=>{
  for(const t of hands.physics?.awake||[]){
   if(t.held||t.travel||t.peg||t.r||t.floats||t.size>.4||!t.body||!t.box)continue
   const v=t.body.linvel(),run=hypot(v.x,v.y,v.z);if(run>1.5)continue
   const p=t.body.translation();t.box.getCenter(heart).applyQuaternion(t.root.quaternion).add(p)
   if(heart.y-pastureAt(heart.x,heart.z)>t.size*.62+.01||world.inside(heart))continue
   grounded=0;hands.physics.world.contactPairsWith(t.colliders[0],partner);if(grounded<1){t.rests=0;continue}
   const k=run<.24?0:Math.exp(-dt*(run<.55?72:t.shape==='ball'?5:3)),w=t.body.angvel()
   // Woken only because the ground nearby was read again: it goes straight back to sleep.
   const back=t.lay&&t.lay.distanceToSquared(p)<4e-6
   if(run<.24&&((t.rests=(t.rests||0)+dt)>.25||back)){t.rests=0;(t.lay??=V()).copy(p);t.body.setLinvel(NONE,false);t.body.setAngvel(NONE,false);hands.physics.doze([t]);continue}
   else if(run>=.24)t.rests=0
   t.body.setLinvel({x:v.x*k,y:v.y,z:v.z*k},false);t.body.setAngvel({x:w.x*k,y:w.y*k,z:w.z*k},false)
  }
 })

 // ── Every frame ──
 const ZERO=V(),ray4=V(),ray3=V(),side3=V(),press=brushed.press,hand=V(),lastHand=V();let sweep=0,kick=0,whisper=0,lastX=0,lastZ=0
 world.rules.push((dt,t,on)=>{
  const hover=hands.hover,{x,z,vx,vz}=walk.data,speed=hypot(vx,vz),raw=hover?.straight||hover
  if(on)seek(raw)
  else found.kind=null
  // Leave the aim to something smaller lying next to it.
  if(found.kind&&found.kind!=='fruit'){
   const e=hands.camera.position,far=ray3.copy(found.p).sub(e).length();ray3.divideScalar(far)
   for(const o of hands.things){
    if(o.kind!=='loose'||!o.shown||o===hands.held||o.size>.4)continue
    const p=o.root.position;if(p.distanceToSquared(found.p)<.012){found.kind=null;break}
    const k=side3.copy(p).sub(e).add(o.box?.getCenter(ray4).applyQuaternion(o.root.quaternion)||ZERO).dot(ray3);if(k>.2&&k<far+.1&&side3.addScaledVector(ray3,-k).length()<o.size*.5+.025){found.kind=null;break}
   }
  }
  // Fruit behind its own leaves is reached for through them.
  root.position.copy(found.kind?found.kind==='fruit'&&raw?.point&&raw.distance<(found.o.far||9)?raw.point:found.p:hand.set(0,-99,0));root.updateMatrixWorld()
  // Feet, hand and flying things part the grass.
  press[0].set(x,ground(x,z),z,1)
  if(raw&&raw.distance<2.6&&on){
   const moved=lastHand.distanceTo(raw.point);lastHand.copy(raw.point);sweep=min(1.15,sweep*Math.exp(-dt*2.2)+min(.5,moved)*1.7)
   press[1].set(raw.point.x,raw.point.y,raw.point.z,sweep)
   if(sweep>.55&&moved>.02&&found.kind==='grass'&&t>whisper&&!lies()){whisper=t+rand(.09,.17);breath(rand(2600,5200),.022*sweep,rand(.08,.16),0,1.1,hands.pan(raw.point));if(world.sky().rain&&random()<.5)world.emit('drop',{at:raw.point,n:2,dir:UP,speed:.7,spread:.8,size:.6});if(speed<.3)wild.startle?.(raw.point,.16)}
  }else press[1].w*=Math.exp(-dt*4)
  let n=2;for(const o of hands.physics?.awake||[]){if(n>3)break;if(o.carried||o.held&&hands.grip?.thing!==o)continue;const p=o.root.position;if(p.y-ground(p.x,p.z)<.6){press[n].set(p.x,p.y,p.z,min(1,.35+o.size*2));n++}}
  for(;n<4;n++)press[n].w*=Math.exp(-dt*3.5)
  // Boots scatter the drifts.
  if(speed>1&&leafMesh.visible&&(kick-=dt)<0&&!walk.data.location){
   kick=rand(.12,.24);const fx=x+vx*.12,fz=z+vz*.12
   if(thick(fx,fz,.3)>4){const p=V(fx,pastureAt(fx,fz)+.05,fz);fling(p,speed>2.4?3:1,V(vx*.42,.75+speed*.12,vz*.42),.5);if(random()<.5)gather(fx,fz,.12,2);if(speed>2.4&&random()<.2)single(p,V(vx*.5,1.3,vz*.5))}
  }
  if(speed>1.2&&lies()&&(kick-=dt*.5)<0){kick=.2;world.emit('snow',{at:V(x+vx*.05,ground(x,z)+.03,z+vz*.05),n:1,dir:V(vx*.3,.7,vz*.3),speed:.8,spread:.5,size:.6})}
  lastX=x;lastZ=z
 })
 spot.dawn=()=>{regrow();wild.newDay?.()}
 Object.assign(wild,{snowball,loosen,byId,stones,turf,litter,around,fling,found,litterAt:thick,pasture})
}
