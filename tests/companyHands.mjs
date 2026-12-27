// Standalone Node coverage of the actual pointer, keyboard and Rapier shapes.
// No app, canvas, browser or timers. An empty Group stands in for craft.
import * as T from 'three'
import assert from 'node:assert/strict'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {ground,tile} from '../src/site.js'
import {surfaces} from '../src/surfaces.js'
import {daily} from '../src/day/daily.js'
import {reach} from '../src/day/reach.js'
import {make} from '../src/day/company.js'

const W=390,H=844,env={window:globalThis,innerWidth:W,innerHeight:H,CASA_PHYSICS:null,addEventListener(){},removeEventListener(){}}
const previous=new Map(Object.keys(env).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
Object.assign(globalThis,env)
try{
 await import('../src/physicsEntry.js')
 await window.CASA_PHYSICS
 const store=openStore({box:null}),journey=startJourney(),scene=new T.Scene()
 const camera=new T.PerspectiveCamera(62,W/H,.045,45)
 const walk={keys:new Set(),moving:false,ways:surfaces({},store.plan),seat:null,
  data:{x:-3.31,y:0,z:1.51,yaw:0,pitch:0,vx:0,vz:0},
  sit(to){this.seat=to;Object.assign(this.data,to);camera.position.set(to.x,to.head,to.z)}}
 const game={scene,camera,walk,store,journey,daily:daily(store),shadow:{ask(){}},sound(){},
  weather:()=>({snow:0}),dress:m=>m}
 const hands=game.hands=reach({game,state:{day:1},save(){},sound:game.sound,walk})
 const soil=tile(-15,-3,2,6,.33),g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(soil.at,3));g.setIndex(new T.BufferAttribute(soil.index,1))
 const hill=new T.Mesh(g,new T.MeshStandardMaterial())
 hill.userData.solid=true;hill.userData.surface='turf';scene.add(hill)
 const part=make(game,store.plan,async()=>({root:new T.Group(),dispose(){},tick(){}}))
 const report=game.company.report
 let frames=0
 function step(n=1){
  for(let j=0;j<n;j++){
   frames++;camera.updateMatrixWorld();hands.tick(1/60,frames/60,true);part.tick(1/60)
  }
 }
 const go=(x,z)=>{
  const y=ground(x,z)
  assert.equal(walk.ways.blocked(x,y,z,.19),false,'standing room at '+x+' '+z)
  Object.assign(walk.data,{x,z,y});camera.position.set(x,y+1.635,z)
 }
 const flush=async()=>{for(let j=0;j<6;j++)await Promise.resolve()}
 function touch(k,type='mouse'){
  const id='co.'+k,a=hands.get(id);assert(a,id)
  camera.lookAt(a.root.position);camera.updateMatrixWorld()
  step(6)
  const hit=hands.hover
  assert.equal(hit?.thing?.id,id,id+' met '+(hit?.thing?.id||hit?.surface)+' from '+camera.position.toArray())
  if(type==='helper'){
   assert(game.company.cooperate({...hit,player:2,day:journey.now.day}))
  }else if(type==='key'){assert(hands.use());hands.unuse()}
  else{
   const e={clientX:W/2,clientY:H/2,pointerType:type==='pull'?'touch':type,pointerId:1,button:0,timeStamp:1000*frames/60}
   assert(hands.down(e));step(2);e.timeStamp+=34
   if(type==='pull'){
    for(let j=0;j<3;j++){e.clientX+=12;assert(hands.move(e))}
   }
   assert(hands.up(e))
  }
  step(3)
 }
 go(-3.31,1.51);step(9);await flush();assert(hands.ready);step(40)
 touch('sheet','touch');await flush()
 for(let n=0;n<48&&!report().walkers[0].here;n++)step(10)
 assert(report().walkers[0].here,JSON.stringify(report().walkers))
 go(-4.5,2.06);touch('hello.teresa','key')
 go(-3.87,1.44);touch('gift.teresa')
 assert.equal(game.daily.count('hazelnut'),1)
 step(87);go(-3.59,1.28);touch('meal','touch')
 assert.equal(game.daily.count('hazelnut'),0)
 go(-4.04,1.26);touch('cup.teresa','key')
 assert(game.daily.hints()[0].label.includes('Teresa'))
 assert.deepEqual(report().calls,['teresa'])
 go(-8.92,1.79);touch('row','pull')
 step(240)
 assert.equal(report().walkers[0].action,'work')
 go(-7.78,1.78);touch('row','helper')
 assert.equal(report().today.row.finishedBy,2)
 step(240)
 assert.equal(game.daily.count('apple'),2)
 go(-4.73,1.26);touch('bench','key');assert.equal(walk.seat.id,'co.bench')
 assert.equal(report().pair,null)
 walk.seat=null;go(-4.29,1.44);touch('bag','touch')
 step(460);assert.equal(report().walkers.length,0)
 // Isolate hand reach from the calendar. The unseeded household route runs
 // separately in company.mjs. Stay in this same Rapier world after a night.
 walk.seat=null
 while(journey.now.season==='autumn'){journey.night();part.tick(0)}
 const s=game.daily.book('company',{})
 s.people.viola={met:2,visits:5,days:5,ends:3,last:7,inSeason:0,credit:3,close:5,sat:6,satSeason:0,hung:7,sign:0}
 s.calls=['viola']
 journey.night();part.tick(0);await flush();step(440)
 go(-4.5,2.06);touch('hello.viola')
 go(-3.87,1.44);touch('gift.viola')
 step(165);go(-4.72,1.35);touch('bench','key')
 touch('mark','touch')
 touch('loop')
 assert(!report().pair)
 touch('palm','key')
 assert.equal(report().pair?.id,'viola')
 walk.seat=null
 const tomorrow=async()=>{journey.night();part.tick(0);await flush();step(470)}
 s.calls=['viola']
 await tomorrow()
 go(-4.5,2.06);touch('hello.viola')
 if(hands.get('co.gift.viola')){go(-3.87,1.44);touch('gift.viola')}
 step(165);go(-4.72,1.35);touch('bench','key')
 touch('coat','touch')
 assert.equal(report().pair.stayed,journey.now.day)
 walk.seat=null
 while(journey.now.year===1){journey.night();part.tick(0)}
 s.people.viola.days=7
 s.calls=['viola']
 await tomorrow()
 go(-4.5,2.06);touch('hello.viola')
 go(-6.81,1.62);touch('hammer','key')
 assert.equal(report().pair.nail,journey.now.day)
 await tomorrow()
 go(-4.5,2.06);touch('hello.viola')
 go(-3.87,1.44);touch('gift.viola')
 step(165);go(-4.72,1.35);touch('bench','key')
 touch('key','touch')
 assert.equal(report().pair.settled,journey.now.day)
 walk.seat=null
 await tomorrow()
 go(-4.5,2.06);touch('hello.viola')
 step(80)
 const crate=hands.get('co.crate.viola')
 go(-7,3.28)
 camera.lookAt(crate.root.position.clone().add(new T.Vector3(0,.12,0)))
 step(16)
 assert.equal(hands.hover?.thing?.id,crate.id,'reach to lift the moving crate')
 assert(hands.grab())
 step(90)
 assert(crate.held)
 go(-5.65,-.61);camera.lookAt(-5.65,ground(-5.65,-1.68),-1.68)
 step(75)
 assert(hands.grab())
 step(110)
 assert.equal(report().house?.home,'faggio',JSON.stringify(report().crate))
 assert.equal(store.thing('co.crate.viola')?.state,'lying')
 step(160)
 go(-7.14,1.72);touch('unpin')
 assert.equal(report().gesture,'part')
 go(-3.31,1.51);touch('return','key')
 assert(!report().pair&&!store.thing('co.crate.viola'))
 part.dispose()
 assert(!hands.things.some(t=>t.id.startsWith('co.')))
 assert(!hands.physics.sources.some(s=>s.mesh.name.startsWith('co.')))
 hands.dispose();g.dispose();hill.material.dispose()
 console.log('Real hands and Rapier passed at 390 × 844')
}finally{
 for(const [k,d] of previous)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]
}
