// node tests/winterHands.mjs. No renderer, Web Audio, game boot or network.
// Real hand targeting, grip, Rapier, first-day things and coffee. Small
// pieces of ground keep the test local to the interactions under test.
import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {ground} from '../src/site.js'
import {daily} from '../src/day/daily.js'
import {make} from '../src/day/winter.js'
const V=(...p)=>new T.Vector3(...p),events=new EventTarget()
const globals={window:{performance:globalThis.performance},innerWidth:900,innerHeight:700,document:new EventTarget(),
 addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events)}
const before=Object.fromEntries(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
Object.assign(globalThis,globals)
let seed=13
const random=Math.random
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
try{
 await import('../src/physicsEntry.js')
 await window.CASA_PHYSICS
 const {reach}=await import('../src/day/reach.js')
 const {make:things}=await import('../src/day/things.js')
 const {make:coffee}=await import('../src/day/coffee.js')
 const store=openStore({box:null}),journey=startJourney(),scene=new T.Scene()
 const camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.05,140)
 camera.rotation.order='YXZ'
 const data={x:2.37,y:-2.35,z:-7.11,vx:0,vz:0,yaw:0,pitch:0,level:0,room:'S.low'}
 const walk={keys:new Set(),data,lean:V(),eye:0,aim(){},ways:{add:()=>()=>{}}}
 const names=new Map()
 const game={store,scene,walk,camera,journey,daily:daily(store),shadow:{ask(){}},sound(){},
  name(k,o){if(o){names.set(k,o);o.name=k}else names.delete(k);return o},find:k=>names.get(k),dress:m=>m}
 const h=game.hands=reach({game,state:{day:1},save(){},sound:game.sound,walk})
 const terrain=[]
 function solid(w,t,d,x,y,z){
  const m=new T.Mesh(new T.BoxGeometry(w,t,d),new T.MeshBasicMaterial())
  Object.assign(m.userData,{solid:true,surface:'stone'})
  m.position.set(x,y-t/2,z);scene.add(m);terrain.push(m)
 }
 solid(3.4,.12,2.8,2.25,-2.35,-7.05)
 solid(3.4,2.2,.34,2.25,-.2,-5.48)
 solid(3.4,2.2,.34,2.25,-.2,-8.62)
 solid(3.4,.22,2.8,2.25,0,-7.05)
 const patch=(x,z,w,d)=>solid(w,.18,d,x,ground(x,z),z)
 patch(5.6,2.4,2.4,1.9);patch(5.08,1.39,1.1,.92);patch(-16.3,13,4,3)
 patch(5.97,-6.57,3,2)
 solid(1.1,.6,1,-16.5,ground(-16.5,13)+.22,13)
 solid(.03,.72,.03,5.6,ground(5.6,2.4)+.6,2.4)
 const first=things(game,store.plan),brew=coffee(game,store.plan)
 const count=h.things.length,bucket=h.get('bucket'),can=h.get('canister'),crate=h.get('coffee crate')
 assert(bucket&&can&&crate&&h.get('gas ring')&&h.get('lantern'))
 const part=make(game,store.plan)
 const stop=store.hear((d,p)=>{h.sync();first.refresh(d,p);brew.refresh(d,p);part.refresh(d,p)})
 let frame=0,sawPour=false
 const stream=scene.getObjectByName('winter pour')
 function step(n=1){
  for(let i=0;i<n;i++){
   h.tick(1/60,++frame/60,true)
   first.tick(1/60);brew.tick(1/60);part.tick(1/60);scene.updateMatrixWorld(true)
   if(stream.visible&&stream.scale.y>0)sawPour=true
  }
 }
 function stand(x,z,y=ground(x,z)){
  Object.assign(data,{x,y,z,room:y===-2.35?'S.low':''});walk.eye=y+1.635
  camera.position.set(x,walk.eye,z);camera.updateMatrixWorld()
 }
 function aim(key){
  const t=h.get(key)
  assert(t,key)
  const to=t.box.getCenter(V()).applyMatrix4(t.root.matrixWorld)
  camera.lookAt(to);camera.updateMatrixWorld()
  data.yaw=camera.rotation.y;data.pitch=camera.rotation.x
  h.leave();step(4)
  assert.equal(h.hover?.thing?.id,key,'ray at '+key+' met '+h.hover?.thing?.id)
 }
 function pointer(key,mode='mouse',pull=0,cancel=false){
  aim(key)
  const ev={pointerId:9,button:0,pointerType:mode,clientX:innerWidth/2,clientY:innerHeight/2,timeStamp:frame*1000/60}
  assert(h.down(ev))
  if(pull)for(let i=0;i<7;i++){
   ev.clientY+=pull/7;ev.timeStamp+=17;assert.equal(h.move(ev),true);step()
  }
  ev.timeStamp+=55;assert(h.up(ev,cancel));step(9)
 }
 const read=()=>game.winter.report()
 const hit=(key,...args)=>pointer('winter '+key,...args)
 const key=k=>{aim('winter '+k);assert(h.use());h.unuse();step(12)}
 stand(2.34,-7.13,-2.35)
 step(7)
 await Promise.resolve()
 assert(h.ready);step(24)
 hit('block','touch',0,true);assert(!read().split)
 hit('block','touch',76);assert(read().split)
 hit('block');assert.equal(h.held?.id,'winter billet')
 key('rack');assert.equal(h.held,null);assert.equal(read().wood,3)
 step(35)
 const logs=h.get('winter rack').colliders[4],tool=scene.getObjectByName('winter splitting iron')
 assert(Math.abs(logs.halfExtents().x-.252)<.001)
 assert(V(...Object.values(h.get('winter block').colliders[3].translation())).distanceTo(tool.localToWorld(V(.01,.124,.17)))<.001)
 hit('stove');key('stove');assert(read().installed)
 hit('stove');hit('stove','touch');assert(read().warm)
 assert(Math.abs(logs.halfExtents().x-.168)<.001)
 key('lamp')
 const lantern=h.get('lantern')
 assert(!lantern.lit&&h.take(lantern));step(15)
 key('stove');assert(lantern.lit&&store.thing('lantern').keep.lit)
 h.put(lantern,{x:1.66,y:-2.32,z:-7.53});step(10)
 stand(-16.14,11.81);step(20)
 hit('spring','touch',63);assert(read().source)
 hit('coil');assert.equal(h.held?.id,'winter hose')
 stand(6.01,1.45);step(45)
 hit('tap','touch');assert(read().basinFed);assert.equal(h.held,null)
 pointer('bucket');assert.equal(h.held,bucket)
 key('tap');assert.equal(read().bucket,3);assert.equal(bucket.mass,4.7)
 step(30)
 const beneath=V(5.761,ground(5.6,2.4)+.075,2.4)
 assert(bucket.root.position.distanceTo(beneath)<.015,'at tap '+bucket.root.position.toArray())
 assert(Math.abs(bucket.body.mass()-4.7)<.002)
 camera.lookAt(9,1,1);camera.updateMatrixWorld();step(25)
 assert(bucket.root.position.distanceTo(beneath)>.35)
 stand(2.3,-7.16,-2.35);step(15);hit('stove');assert(read().hot)
 step(32)
 assert(bucket.root.position.distanceTo(V(3.05,-1.66,-6.175))<.015)
 assert(scene.getObjectByName('winter bucket steam').visible)
 stand(4.86,2.37);step(15);hit('basin');assert.equal(read().bowl,'warm')
 step(39);assert(sawPour)
 assert(Math.abs(bucket.body.mass()-3.7)<.002)
 h.put(bucket,{x:4.92,y:.23,z:1.8},0);step(15);hit('basin');assert.equal(read().washed,1)
 stand(6.21,-5.19);step(18)
 hit('panel','touch',65);step(28);assert(read().panel)
 key('battery');assert(read().wired)
 journey.drive();step(2);assert(read().covered)
 assert(h.take(h.get('old broom')));step(8);hit('panel');assert(!read().covered)
 h.put(h.held,{x:6.5,z:-5.8,y:.03});step(8)
 can.restore({n:92});assert(h.take(can));step(10)
 stand(6.01,1.45);step(14)
 hit('tap')
 assert.equal(crate.report().canister,2000)
 assert.equal(store.thing('canister').keep.n,2000)
 assert.equal(h.get('bucket'),bucket);assert.equal(h.get('coffee crate'),crate)
 stop();part.dispose()
 assert.equal(h.things.length,count)
 assert.equal(bucket.wield,undefined)
 assert(Math.abs(bucket.body.mass()-1.7)<.002)
 brew.dispose();first.dispose();h.dispose();game.daily.dispose()
 for(const m of terrain){m.geometry.dispose();m.material.dispose()}
 console.log('winter hands: mouse, touch, keyboard, lantern, bucket poses, Rapier mass, broom and coffee canister passed')
}finally{
 Math.random=random
 for(const [k,desc] of Object.entries(before))if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k]
}
