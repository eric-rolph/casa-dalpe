// Use real reach, key presses and Rapier hand shapes. No application,
// renderer or browser. A body proxy is sufficient for a sight-line test.
import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {surfaces} from '../src/surfaces.js'
import {pieces} from '../src/day/houses.js'
import {ground,tile} from '../src/site.js'
import {layout} from '../src/day/companyYard.js'
import {reach} from '../src/day/reach.js'
import {daily} from '../src/day/daily.js'
import {make} from '../src/day/company.js'
import {build,boxes} from './companyHomeFixture.mjs'

const env={window:globalThis,innerWidth:390,innerHeight:844,CASA_PHYSICS:null,addEventListener(){},removeEventListener(){}}
const old=Object.keys(env).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])
Object.assign(globalThis,env)
try{
 await import('../src/physicsEntry.js')
 await window.CASA_PHYSICS
 const store=openStore({box:null}),journey=startJourney(),scene=new T.Scene()
 const plan=build(store,'S.hill',{leaf:'plank'}),camera=new T.PerspectiveCamera(62,390/844,.045,45)
 const solids=[],obstacles=[]
 function blocks(p){
  solids.length=0
  for(const item of pieces(p)){
   if(item.known)continue // already in surfaces
   for(const [x,z,u,v,low=-Infinity,high=Infinity] of item.way?.()||[]){
    const owner={name:item.name,userData:{surface:item.surface}}
    solids.push([Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v),0,owner,low,high])
   }
  }
 }
 blocks(plan)
 assert(solids.some(a=>a[5].name==='Passage steps'))
 const walk={keys:new Set(),moving:false,ways:surfaces({solids,obstacles},plan),seat:null,
  data:{x:-3.31,y:0,z:1.51,yaw:0,pitch:0,vx:0,vz:0}}
 const game={scene,camera,walk,store,journey,daily:daily(store),shadow:{ask(){}},sound(){},weather:()=>({snow:0}),dress:m=>m}
 const hands=game.hands=reach({game,state:{day:1},save(){},sound:game.sound,walk})
 const d=[...pieces(plan)].find(p=>p.door?.id==='S.pass.door').door
 const pivot=new T.Group()
 pivot.position.fromArray(d.at);scene.add(pivot)
 const leaf=hands.hinge('hinge '+d.id,pivot,{mass:d.mass,material:'wood',friction:1.6,
  min:d.turn<0?-d.max:0,max:d.turn>0?d.max:0,
  shape:R=>[R.ColliderDesc.cuboid(.03,d.H/2,d.W/2).setTranslation(0,d.H/2,d.along[2]*d.W/2)]})
 obstacles.push((x,z,r,y)=>{
  if(y+1.7<d.low||y+.42>d.low+d.H)return false
  const a=leaf.value,dx=d.along[2]*Math.sin(a),dz=d.along[2]*Math.cos(a)
  const u=x-d.at[0],v=z-d.at[2],s=Math.max(0,Math.min(d.W,u*dx+v*dz))
  return Math.hypot(u-dx*s,v-dz*s)<r+.03
 })
 const soil=tile(-15,-3,2,6,.33),g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(soil.at,3));g.setIndex(new T.BufferAttribute(soil.index,1))
 const hill=new T.Mesh(g,new T.MeshStandardMaterial())
 hill.userData.solid=true;hill.userData.surface='turf';scene.add(hill)
 const part=make(game,plan,async()=>({root:new T.Group(),dispose(){},tick(){}}))
 const rep=game.company.report
 let frames=0
 function step(n=1){
  for(let j=0;j<n;j++){
   frames++;camera.updateMatrixWorld();hands.tick(1/60,frames/60,true);part.tick(1/60)
  }
 }
 function stand(x,z,y=ground(x,z)){
  assert(!walk.ways.blocked(x,y,z,.245))
  Object.assign(walk.data,{x,z,y});camera.position.set(x,y+1.635,z)
 }
 function touch(key,other=false){
  const id='co.'+key,t=hands.get(id)
  assert(t,id)
  camera.lookAt(t.root.position);step(5)
  const hit=hands.hover
  assert.equal(hit?.thing?.id,id,id+' obscured by '+(hit?.thing?.id||hit?.surface))
  if(other)assert(game.company.cooperate({...hit,player:2,day:journey.now.day}))
  else{assert(hands.use());hands.unuse()}
  step(3)
 }
 const flush=async()=>{for(let k=0;k<6;k++)await Promise.resolve()}
 function walkTo(goal){
  for(let n=0;n<140;n++){
   step(10)
   const w=rep().walkers[0]
   if(goal?w?.here&&w.goal===goal:!w)return
  }
  assert.fail(JSON.stringify(rep().walkers))
 }
 stand(-3.31,1.51);step(9);await flush();assert(hands.ready);step(30)
 touch('cover');await flush();walkTo('turn')
 stand(-4.5,2.06);touch('hello.teresa')
 for(let i=0;i<65&&!rep().walkers[0]?.waiting;i++)step(10)
 assert.equal(rep().walkers[0].waiting,d.id)
 assert(!hands.get('co.meal'))
 leaf.goal=d.turn*d.max
 walkTo('supper')
 assert(Math.abs(leaf.value)>1.14)
 const [x,,z]=rep().supper.at
 stand(x-.28,z+.71,0)
 touch('gift.teresa',true)
 touch('meal',true)
 touch('nuts');touch('finish')
 assert.equal(rep().people.teresa.afterSupper,'nuts')
 leaf.goal=0;step(125)
 touch('satchel')
 for(let i=0;i<65&&!rep().walkers[0]?.waiting;i++)step(10)
 assert.equal(rep().walkers[0].waiting,d.id)
 assert(rep().walkers[0].at[0]>.55)
 leaf.goal=d.turn*d.max;walkTo(null)
 assert(!rep().pair)
 touch('place')
 assert(rep().today.setting===undefined) // Teresa has already gone home.
 // A daytime hand-off to a garden, with the same terrain bodies and
 // travel system used for an ordinary crate. The save must agree with
 // where the box actually lies after a blocked and a subsequent safe move.
 function alter(...deeds){
  for(const d of deeds)assert(store.deed({by:1,...d}),JSON.stringify(d))
  blocks(store.plan);walk.ways.follow(store.plan);part.refresh(null,store.plan)
 }
 alter({do:'strip',home:'faggio',slabs:'0-314'},{do:'frame',home:'faggio',kind:'ring'},
  {do:'close',slot:'F.pass.stable'},{do:'leaf',slot:'F.valley.low',leaf:'hole'},
  {do:'floor',room:'F.up',kind:'planks',fill:{y:-.75,drain:'F.valley.low',struts:[-5.8,-4.6]}})
 game.daily.book('company').pair={id:'viola',way:'one',since:1,nail:1,stayed:1,crate:1,atHome:true}
 journey.night();part.tick(0);await flush();step(80)
 const crate=hands.get('co.crate.viola')
 stand(-7,3.28)
 camera.lookAt(crate.root.position.clone().add(new T.Vector3(0,.12,0)))
 step(16)
 assert.equal(hands.hover?.thing?.id,crate.id)
 assert(hands.grab());step(90)
 assert(crate.held)
 stand(-5.65,-.61);camera.lookAt(-5.65,ground(-5.65,-1.68),-1.68)
 step(75)
 assert(hands.grab());step(140)
 assert.equal(rep().house.way,'two')
 assert.equal(rep().house.stay,'valley')
 assert.equal(rep().house.reason,'garden')
 const where=()=>layout(store.plan).where(crate.root.position,'sole')
 const agrees=()=>{
  const q=store.thing(crate.id)
  assert.equal(q.state,'lying')
  assert(crate.root.position.distanceTo(new T.Vector3().fromArray(q.at))<.055,JSON.stringify([q.at,rep().crate]))
 }
 assert.equal(where(),null)
 agrees()
 alter({do:'floor',room:'F.up',kind:'planks'},{do:'skin',home:'faggio',slabs:'0-314',under:'boards'},
  {do:'bed',room:'F.up',kind:'plain',at:boxes['F.up'],wakes:'F.valley.eye'})
 step(20)
 assert.equal(rep().house.stay,'faggio')
 assert.equal(where(),null)
 journey.night();part.tick(0);await flush();step(160)
 assert.equal(where(),'two')
 assert(!rep().parked)
 agrees()
 part.dispose()
 assert(!hands.things.some(t=>t.id.startsWith('co.')))
 assert(!hands.physics.sources.some(s=>s.mesh.name.startsWith('co.')))
 hands.dispose();g.dispose();hill.material.dispose()
 console.log('Real Rapier ray and hands at 390 by 844 reached the cup pair, visitor, food, work and satchel. A real crate returned from the garden and landed at Faggio after repairs.')
}finally{
 for(const [k,v] of old)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]
}
