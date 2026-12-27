// Run a single blind fixture per process. The full journey suite remains in dayTouch.
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import {T,site} from './stub/day.mjs'
import {V,far,page,wall} from './stub/hand.mjs'
const {surface}=await import('../src/clasp.js')
const {buildSleeve,beads,digitFrame,BEADS}=await import('../src/hand.js')
const sides=['right','left'],channels=['position','normal','color','uv']
const round=x=>+x.toFixed(4)

// Original hand mesh as reference, including the wrist seam and depth lead.
function cloth({hands}){
 const ref=buildSleeve(),mesh=ref.mesh.geometry,peak={position:0,normal:0,color:0,uv:0}
 assert.equal(mesh.attributes.position.count,1914)
 assert.equal(mesh.groups.length,2)
 for(const side of sides){
  const sleeve=hands.limbs[side].sleeve,g=sleeve.mesh.geometry
  assert.notEqual(g,hands.limbs[side==='left'?'right':'left'].sleeve.mesh.geometry)
  assert.deepEqual(g.index.array,mesh.index.array)
  assert.deepEqual(g.groups,mesh.groups)
  assert.equal(sleeve.mesh.material.length,2)
  const buffer=channels.map(k=>g.attributes[k].array)
  for(let i=0;i<12;i++){
   const x=i/11,s=side==='right'?1:-1
   const wrist=V(s*(.145+.17*x),-.32+.19*x,-.25-.42*x),back=V(.16*s,.13-x*.36,1).normalize()
   const top=V(-x*s,1,.07).normalize(),elbow=V(.33*s,-.42+.16*x,-.16-.22*x),shoulder=V(.20*s,-.19,.012)
   const args=[wrist,back,top,elbow,shoulder,[0,.01,.35,1][i%4]]
   const versions=channels.map(k=>g.attributes[k].version)
   ref.draw(...args);sleeve.draw(...args)
   for(const [j,k] of channels.entries()){
    const a=g.attributes[k],b=mesh.attributes[k]
    assert.ok(a.array===buffer[j]&&a.version===versions[j]+1,k+' did not update in place')
    assert.equal(a.array.length,b.array.length)
    for(let u=0;u<a.array.length;u++)peak[k]=Math.max(peak[k],Math.abs(a.array[u]-b.array[u]))
   }
   const a=g.attributes.normal.array
   for(let k=0;k<a.length;k+=3)assert.ok(Math.abs(Math.hypot(a[k],a[k+1],a[k+2])-1)<1e-5)
  }
 }
 console.log('24 poses, maximum absolute component differences',peak)
 for(const k of channels)assert.ok(peak[k]<2e-6,k)
 ref.mesh.geometry.dispose()
}

function distances(L,local,samples){
 const row=new Float32Array(BEADS*4),q=new T.Quaternion(),v=V(),a=L.a
 return [0,1,2,3,4].map(n=>{
  beads(n,a[3*n],a[3*n+1],n===4?0:a[3*n+2],digitFrame(n,a,q),row)
  let d=1
  for(let i=3;i<BEADS;i++){
   v.fromArray(row,4*i).applyMatrix4(local)
   let e=1
   for(let k=0;k<samples.length;k+=3){
    const x=samples[k]-v.x,y=samples[k+1]-v.y,z=samples[k+2]-v.z
    e=Math.min(e,x*x+y*y+z*z)
   }
   d=Math.min(d,Math.sqrt(e)-row[4*i+3])
  }
  return 1000*d
 })
}

function contact(g){
 const {hands,camera}=g
 function held(t,where,both){
  assert.ok(hands.held===t&&hands.limbs.near<1)
  t.root.updateWorldMatrix(true,true)
  for(const side of both?sides:['right']){
   const limb=hands.limbs[side],fit=t.shaped[side]
   assert.ok(limb.on&&limb.met&&limb.group.visible&&limb.sleeve.mesh.visible&&limb.hand.root.visible)
   assert.ok(limb.hand.meshes.some(m=>m.visible))
   limb.group.updateMatrixWorld(true)
   const hand=limb.hand.root.matrixWorld
   const palm=V(.052,-.012,0).applyMatrix4(hand)
   assert.ok(far(palm,fit.palm.clone().applyMatrix4(t.root.matrixWorld))<.0001,'palm slips off grip')
   palm.project(camera)
   assert.ok(Math.max(Math.abs(palm.x),Math.abs(palm.y),Math.abs(palm.z))<1,'palm off screen')
   if(both){
    assert.ok(fit.at.x*limb.side>.21&&palm.x*limb.side>.30,'hands must straddle the crate')
    assert.ok(fit.at.y>.19&&fit.at.y<.25&&Math.abs(fit.at.z)<.055,'missed the end grip')
   }
   // Measure actual posed digit pads against the local drawn surface.
   const local=t.root.matrixWorld.clone().invert().multiply(hand)
   const mm=distances(limb,local,surface(t.root,.0025,fit.at,.115,80000))
   console.log(where,side,'palm NDC',palm.toArray().map(round),'pad gaps mm',mm.map(round))
   if(both)assert.ok(mm.every(d=>Math.abs(d)<2),'finger loses contact or sinks through surface')
   else{
    // A pinch on the key has a free little finger, unlike a crate end.
    assert.equal(fit.kind,'pinch')
    assert.ok([0,1,2,4].every(i=>Math.abs(mm[i])<1))
    assert.ok(mm[3]>8&&mm[3]<30)
   }
  }
 }
 assert.ok(g.w.road.arrive());g.run(.6)
 const key=hands.get('field key')
 assert.ok(g.take(key));g.run(1.2);held(key,'car key',false)
 hands.setDown(false);g.run(1.3)
 const t=hands.get('coffee crate')
 g.go(t.root.position.x,t.root.position.z+.95);g.face(g.middle(t));g.run(.6)
 assert.ok(g.take(t));g.run(1.5);held(t,'crate down',true)
 g.face(camera.position.clone().add(V(0,0,-2)));g.run(1.3);held(t,'crate level',true)
 camera.aspect=390/844;camera.updateProjectionMatrix();g.run(1.2);held(t,'crate portrait',true)
}

function car(g){
 const {hands,w,camera}=g
 assert.ok(w.road.arrive());g.run(1)
 for(const id of ['field key','mushroom basket','tool board']){
  const t=hands.get(id),p=g.middle(t),[x,y]=g.on(p)
  assert.ok(x>0&&x<g.W&&y>0&&y<g.H&&g.tap(p))
  g.run(.45)
  assert.ok(hands.held===t&&w.road.report().first==='key')
  for(const side of sides){
   const L=hands.limbs[side]
   if(!t.shaped[side])continue
   assert.ok(L.on&&L.met&&L.group.visible&&L.sleeve.mesh.visible&&L.hand.root.visible)
   L.group.updateMatrixWorld(true)
   const palm=V(.052,-.012,0).applyMatrix4(L.hand.root.matrixWorld).project(camera)
   console.log(id,side,'palm NDC',palm.toArray().map(round))
   assert.ok(Math.max(Math.abs(palm.x),Math.abs(palm.y),Math.abs(palm.z))<1)
  }
  hands.setDown();g.run(.48)
 }
 assert.equal(w.store.deeds.filter(d=>d.what==='begin').length,1)
 const door=hands.get('car door'),d=door.root.localToWorld(V(-.87,-.09,.045))
 assert.ok(door.value>1.2);g.face(d);g.run(.05);assert.ok(g.tap(d));g.run(2.5)
 assert.ok(Math.abs(door.value)<.05)
}

// Take from the original wall and use the same meadow location and gaze as dayThings.
function fork(g){
 const t=g.hands.get('hay fork'),{hands}=g
 g.go(-4.6,-5.4,-2.7);g.run(1.2);g.face(g.middle(t));g.run(.2)
 assert.ok(g.take(t))
 const x=24,z=37.6,p=V(x,site.ground(x,z),z)
 g.go(x-1.1,z+.5,undefined,p);g.run(.8);g.face(p);g.run(.1)
 const clearance=far(g.camera.position,g.middle(t))
 assert.ok(clearance>=.45,'fork too close to eye')
 const limb=hands.limbs.right,fit=t.shaped.right
 assert.ok(limb.met&&limb.group.visible&&fit.kind==='shaft')
 limb.group.updateMatrixWorld(true)
 const m=t.root.matrixWorld.clone().invert().multiply(limb.hand.root.matrixWorld)
 const mm=distances(limb,m,surface(t.root,.0025,fit.at,.115,80000))
 const palm=V(.052,-.012,0).applyMatrix4(limb.hand.root.matrixWorld).project(g.camera)
 console.log('fork clearance m',round(clearance),'pad gaps mm',mm.map(round),'palm NDC',palm.toArray().map(round))
 assert.ok(mm.every(d=>Math.abs(d)<2))
 assert.ok(Math.max(Math.abs(palm.x),Math.abs(palm.y),Math.abs(palm.z))<1)
 g.tap(p);g.run(3)
 assert.ok(!hands.held&&far(t.root.position,p)<1.1,'meadow set-down')
 g.face(g.middle(t));g.run(.2)
 assert.ok(g.take(t))
 g.go(5.9,-2.2)
 const target=V(4.51,site.ground(4.9,-2.2)+.75,-2.2)
 g.face(target);g.run(1);g.tap(target);g.run(3)
 assert.ok(!hands.held&&t.leans,'wall lean')
}

// Attribute the existing dayCoffee selection, including unrelated meshes with matching names.
// This is an inventory. dayCoffee remains the authority on its scene-wide nine-material limit.
function materials(g){
 const all=new Map(),gloves=new Set()
 for(const side of sides)g.hands.limbs[side].group.traverse(o=>{
  if(o.isMesh)for(const m of [o.material].flat())gloves.add(m)
 })
 for(const parent of g.w.scene.children)parent.traverse(o=>{
  if(!o.isMesh||!/Moka|cup|Gas|gas|Crate|Coffee|Match|steam|Canister|Tin|crumb|thread|Ground/.test(o.name))return
  if(!all.has(o.material))all.set(o.material,new Set())
  all.get(o.material).add(o.name)
 })
 assert.ok(gloves.size&&all.size)
 let overlap=0
 for(const [m,names] of all){
  if([m].flat().some(x=>gloves.has(x)))overlap++
  console.log([...names].slice(0,3).join(', '))
 }
 console.log('dayCoffee selection',all.size,'scene limit 9, shared with grips',overlap)
 assert.equal(overlap,0)
}

// Same flat patch and obstacles as dayTouch. A fresh stub page per action.
const X=26,Z=47,WALL=Z-1.5
let Y=-99
for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)Y=Math.max(Y,site.ground(X+i,Z+j)+.01)
const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
function room(g){
 g.mesh(box(4.4,.3,4.4).translate(X,Y-.15,Z),'wood','floor')
 g.mesh(box(4.4,3,.4).translate(X,Y+1.5,Z-1.7),'stone','wall')
 g.hands.sync();g.go(X,Z+.3);g.run(1.2)
}
function set(g,t,x,z){
 g.hands.put(t,{x,y:Y,z},0);g.run(.5)
 return t
}

// Compare pointer results to an exhaustive search with no early geometric rejection.
function aim(g){
 room(g)
 const {hands,camera}=g
 const pieces=[]
 for(let i=0;i<10;i++){
  const geo=box(.07,.09,.06).translate(i%2?.62:-.23,.045,.14)
  const t=g.thing('offset '+i,geo,{mass:.3,material:'wood',sort:'billet'})
  hands.put(t,{x:X+(i%5-2)*.40,y:Y,z:Z-.9+.47*(i>>2)},.59*i)
  pieces.push(t)
 }
 g.run(1.5);g.go(X,Z+.86);g.face(V(X,Y,Z-.6));g.run(.35)
 function expected(x,y,type){
  const eye=camera.getWorldPosition(V()),dir=V(2*x/g.W-1,1-2*y/g.H,.5).unproject(camera).sub(eye).normalize()
  const ray=hands.cast(eye,dir,2.75+.8,{skip:hands.held})
  if(ray?.thing&&!(ray.thing.kind==='axis'&&ray.thing.big))return ray
  let best=ray,score=type==='touch'?.085:.05
  for(const t of hands.things){
   if(!t.shown||t===hands.held||t.aboard||t.riding||t.kind!=='loose'&&!t.small)continue
   const p=t.kind==='loose'?t.root.position.clone():t.root.getWorldPosition(V())
   if(t.box)p.add(t.box.getCenter(V()).applyQuaternion(t.root.quaternion))
   const d=p.clone().sub(eye).dot(dir)
   if(d<.15||d>2.75||ray&&d>ray.distance+.12)continue
   const off=p.distanceTo(eye.clone().addScaledVector(dir,d))-Math.min(.12,(t.size||.1)*.4)
   if(off<score){best={thing:t,distance:d,point:p,assisted:true};score=off}
  }
  return best
 }
 const probes=[]
 for(const t of pieces){
  const [x,y]=g.on(g.middle(t))
  for(let i=-6;i<=6;i++)probes.push([x+8*i,y+i])
 }
 for(let i=0;i<100;i++)probes.push([i*173%g.W,i*79%g.H])
 for(const type of ['mouse','touch']){
  let found=0,assisted=0
  for(const [x,y] of probes){
   Object.assign(hands.pointer,{x,y,type,inside:true,fresh:hands.time})
   const h=hands.look(),old=expected(x,y,type)
   assert.equal(h?.thing?.id,old?.thing?.id)
   if(old)assert.ok(Math.abs(h.distance-old.distance)<1e-7&&far(h.point,old.point)<1e-7)
   if(old?.thing)found++
   if(old?.assisted)assisted++
  }
  console.log(type,'probes',probes.length,'hits',found,'assisted',assisted)
  assert.ok(found>assisted&&assisted>0)
 }
}

function cargo(g){
 room(g)
 const {hands}=g
 const tray=set(g,g.thing('tray',box(.5,.04,.34),{material:'wood',mass:2,grip:'tray',
  well:{x:0,z:0,r:.16,low:0,top:.11}}),X,Z-.5)
 const cup=g.cup('cup')
 hands.put(cup,{x:X,y:Y+.048,z:Z-.5});g.run(1.2)
 assert.ok(hands.take(tray));g.run(1)
 assert.ok(cup.aboard===tray&&hands.held===tray)
 const local=tray.root.worldToLocal(cup.root.position.clone())
 g.face(V(X+.6,Y+.9,WALL));g.run(.7,()=>{
  assert.ok(far(cup.root.position,tray.root.localToWorld(local.clone()))<.0001)
  assert.ok(far(tray.body.translation(),tray.root.position)<.00001)
 })
 assert.ok(Math.abs(tray.ride.drop-(tray.mass+cup.mass)*.002)<.0001)
 const p=V(X+.32,Y,Z-.42)
 g.face(p);g.run(.35);g.tap(p);g.run(3)
 assert.ok(!hands.held&&!cup.aboard&&tray.body.isEnabled()&&cup.body.isEnabled())
 assert.ok(tray.body.isSleeping()&&cup.body.isSleeping())
 assert.ok(!g.w.store.thing(tray.id)?.held)
 assert.ok(g.take(cup))
 g.face(V(X+3,Y+1.2,Z+3));g.run(.3)
 const a=g.on(g.middle(cup))
 g.down(a);g.run(.04);g.move([a[0]-60,a[1]-.32*g.H],.08);g.up()
 assert.ok(!hands.held&&cup.body.isEnabled()&&hands.physics.awake.has(cup))
 const velocity=cup.body.linvel()
 assert.ok(Math.hypot(velocity.x,velocity.y,velocity.z)>2)
 g.run(2)
 assert.ok(Math.hypot(cup.root.position.x-g.camera.position.x,cup.root.position.z-g.camera.position.z)>1.6)
}

function weight(g){
 room(g)
 const {hands}=g,heights=[],laid=[]
 for(const kg of [.5,5,15,30]){
  const t=set(g,g.thing('load '+kg,box(.4,.08,.5),{material:'slate',mass:kg,sort:'slab'}),X,Z-.5)
  g.go(X,Z+.7);g.face(V(X,Y,Z-.5));g.run(.5);g.tap(V(X,Y+.08,Z-.5));g.run(3)
  assert.ok(hands.held===t)
  assert.ok(far(t.body.translation(),t.root.position)<.00001)
  const y=g.camera.worldToLocal(t.root.position.clone()).y
  heights.push([y,...sides.map(side=>{
   const L=hands.limbs[side]
   assert.ok(L.on&&L.met&&L.group.visible)
   return L.p.y
  })])
  const p=V(X+.3,Y,Z-.4);g.face(p);g.run(.3);g.tap(p)
  let n=0
  while(n<300&&!t.body.isSleeping()){g.frame();n++}
  assert.ok(n<300&&!hands.held&&t.body.isEnabled())
  laid.push(n);hands.remove(t.id)
 }
 const drop=heights.map(row=>row.map((h,i)=>round(100*(heights[0][i]-h))))
 console.log('cm lower at root, right and left wrists',drop,'frames to rest',laid)
 for(const [j,expected] of [0,.9,2.9,4.9].entries()){
  assert.ok(drop[j].every(cm=>Math.abs(cm-expected)<.14))
  if(j)assert.ok(laid[j]>laid[j-1])
 }
}

function drag(g){
 room(g)
 const {hands}=g,mass=140
 const t=set(g,g.thing('slab',box(1.3,.06,.95),{material:'slate',mass,sort:'slab'}),X,Z-.4)
 const vertices=t.root.children[0].geometry.attributes.position,v=V()
 function ends(){
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<vertices.count;i++){
   v.fromBufferAttribute(vertices,i).applyMatrix4(t.root.matrixWorld)
   lo=Math.min(lo,v.y-Y);hi=Math.max(hi,v.y-Y)
  }
  return {lo,hi}
 }
 g.run(1);g.go(X,Z+.9)
 const start=t.root.position.clone(),edge=V(X,Y+ends().hi,Z)
 g.face(edge);g.run(.2);g.tap(edge);g.run(1)
 assert.ok(!hands.held&&hands.take(t)===false&&far(start,t.root.position)<.01)
 let lifted=0
 function pull(to){
  g.face(edge);g.run(.1);g.down(edge);g.run(.05)
  const q=V()
  for(let i=1;i<=102;i++){
   g.move(q.lerpVectors(edge,to,Math.min(1,i/72)),1/60)
   assert.ok(!hands.held&&t.body.isEnabled())
   lifted=Math.max(lifted,ends().lo)
  }
 }
 pull(V(X+.7,edge.y,Z+.1));g.up();g.run(2.5)
 const d=Math.hypot(t.root.position.x-start.x,t.root.position.z-start.z)
 assert.ok(d>.2,'slab stuck against the floor')
 set(g,t,X,Z-.4);g.run(1)
 pull(V(X,Y+.95,Z-.3));g.run(1.2)
 const tipped=ends().hi
 g.up();g.run(3)
 console.log('slab drag, tip, greatest ground clearance m',round(d),round(tipped),round(lifted))
 assert.ok(lifted<=.03&&tipped>=.6&&ends().hi<=.08&&t.body.isSleeping())
 assert.ok(!hands.held&&!g.w.store.thing(t.id)?.held)
}

function allocated(f,warm){
 const total=()=>v8.getHeapStatistics().total_allocated_bytes
 assert.ok(Number.isFinite(total()),'Node must expose total_allocated_bytes')
 const rounds=6,frames=60
 let k=0,least=Infinity
 for(let i=0;i<warm;i++)f(k++)
 for(let r=0;r<rounds;r++){
  const a=total()
  for(let i=0;i<frames;i++)f(k++)
  least=Math.min(least,(total()-a)/frames/1024)
 }
 return least
}

// Same actions, V8 counter, rounds and thresholds as dayTouch. Also take the
// lowest of four empty windows so cold baseline compilation cannot hide cost.
function budget(g){
 room(g)
 const {hands}=g,warm=700,left=f=>allocated(f,warm)
 const empty=Array.from({length:4},()=>left(()=>g.frame())),bare=Math.min(...empty)
 console.log('empty frame KiB',empty.map(round))
 const problems=[]
 function most(name,limit,f,plank){
  const versions=()=>sides.flatMap(side=>channels.map(k=>hands.limbs[side].sleeve.mesh.geometry.attributes[k].version))
  const before=versions(),gross=left(f),extra=gross-bare
  console.log(name,'total',round(gross),'extra KiB',round(extra),'limit',limit)
  if(!(extra<=limit))problems.push(name)
  if(plank){
   assert.ok(hands.held===plank&&sides.every(side=>hands.limbs[side].group.visible))
   assert.ok(versions().every((n,i)=>n-before[i]===warm+6*60),'sleeve update missed a frame')
  }
 }
 for(let i=0;i<60;i++)hands.put(g.cup('n'+i),{x:X-1.8+.4*(i%10),y:Y,z:Z+1+.18*(i/10|0)})
 g.go(X,Z-.3);g.face(V(X,Y,Z+1.3));g.run(3);hands.pointer.inside=true
 most('60 cups',14,i=>{hands.move(g.event(300+i*7%700,300+i*3%200));g.frame()})
 const t=set(g,g.thing('plank',box(1.9,.025,.16),{material:'wood',mass:2.6,sort:'plank'}),X,Z-.8)
 g.go(X,Z+.5);hands.take(t);g.run(1)
 most('held plank',20,()=>g.frame(),t)
 const stone=V(X,Y+.9,WALL)
 g.face(stone);g.down(stone);g.run(1)
 const slide=(y,z)=>i=>{hands.move(g.event(...g.on(V(X-1+2*Math.abs(Math.sin(i/90)),y,z))));g.frame()}
 most('wall',40,slide(Y+.9,WALL),t)
 most('floor',40,slide(Y,Z-.9),t)
 assert.deepEqual(problems,[])
}

// Short diagnostic for the spoon that stays in hand at the end of dayCoffee.
// This starts on a fresh page, without its prior brewing and reload sequence.
function spoon(g){
 const {hands}=g
 const crate=hands.get('coffee crate'),scoop=hands.get('coffee spoon'),tin=hands.get('coffee tin')
 const ring=hands.get('gas ring'),base=hands.get('moka base'),top=hands.get('moka jug')
 const press=(p,s=.6)=>{g.face(p);g.run(.05);g.tap(p);g.run(s)}
 g.run(.8)
 const c=crate.root.position,d=g.walk.data
 g.go(c.x+(d.x-c.x)*.55,c.z+(d.z-c.z)*.55)
 press(crate.root.localToWorld(V(.05,.12,.158)));assert.ok(hands.held===crate)
 g.go(1.35,1.5);press(V(1.35,.36,.24),1);g.go(1.75,1.12);g.run(.8)
 press(g.middle(top));press(V(1.95,.36,.24),1)
 assert.ok(base.peg?.seat.host.thing===ring&&Math.abs(ring.root.position.y-.36)<.015)
 press(top.root.localToWorld(V(0,.04,.03)),1.6);assert.ok(hands.held===top)
 press(V(2.55,.36,.12),1)
 press(g.middle(scoop));assert.ok(hands.held===scoop)
 press(g.middle(tin),1)
 function read(){
  const sleeve=hands.limbs.right.sleeve.mesh.geometry.attributes.position,n=sleeve.version
  const value=allocated(g.frame,500)
  assert.ok(hands.held===scoop&&sleeve.version-n===500+6*60)
  return value
 }
 g.go(30,60);const far=read()
 g.go(1.75,1.12);g.face(g.middle(top))
 ring.restore({n:[.92]});base.restore({n:[150,1,0,.9,0,0]})
 const near=read()
 console.log('spoon KiB far, bench, extra',round(far),round(near),round(near-far),'limit 9')
 assert.ok(near-far<=9,'bench allocation over 9 KiB')
}

const cases={cloth,contact,car,fork,materials,aim,cargo,weight,drag,budget,spoon}
const run=cases[process.argv[2]||'cloth']
assert.ok(Object.values(cases).includes(run),'Choose '+Object.keys(cases).join(', '))
let g
try{
 g=await page()
 run(g)
 if(run!==materials)console.log('ok',run.name)
}finally{g?.leave();performance.now=wall}
