// Actual journey hands, their fixed sensors and the local Rapier WASM.
// Inputs begin at the hands boundary. The page's touch split is separate.
import assert from 'node:assert/strict'
import * as T from 'three'
import {element} from './stub/dom.mjs'
import {WebGLRenderer} from './stub/blind.mjs'
import {make} from '../src/day/path.js'
import {daily} from '../src/day/daily.js'
import {surfaces} from '../src/surfaces.js'
import {openStore} from '../src/store.js'
import {make as handsPart} from '../src/day/handiwork.js'
import {startJourney} from '../src/journey.js'
import {ground} from '../src/site.js'

const events=new EventTarget()
Object.assign(globalThis,{window:globalThis,matchMedia:()=>({matches:false}),innerWidth:1024,innerHeight:768,document:Object.assign(new EventTarget(),{createElement:element}),
 addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events)})
await import('../src/physicsEntry.js')
await window.CASA_PHYSICS
const store=openStore({box:null}),journey=startJourney()
const walk={keys:new Set(),data:{x:0,y:0,z:0,vx:0,vz:0,room:''},ways:surfaces({},store.plan)}
const game={renderer:new WebGLRenderer(),store,walk,journey,daily:daily(store),scene:new T.Scene(),camera:new T.PerspectiveCamera(60,4/3,.05,300),
 sound(){},shadow:{ask(){}},blocked:walk.ways.blocked}
const arms=handsPart(game),wood=make(game,store.plan),{hands,camera}=game
const advance=(n=1)=>{
 for(let i=0;i<n;i++){
  game.scene.updateMatrixWorld(true);arms.tick(1/60);wood.tick(1/60)
 }
}
for(let i=0;i<12;i++){advance();await Promise.resolve()}
assert.ok(hands.physics&&hands.active)
const mouse={pointerId:1,pointerType:'mouse',timeStamp:201,button:0,clientX:512,clientY:384}
const touch={...mouse,pointerId:2,pointerType:'touch'}
const point=p=>{
 const [x,y,z]=p.at
 const foot=z+(p.id==='fern'?-.92:.92)
 Object.assign(walk.data,{x,y:ground(x,foot),z:foot})
 camera.position.set(x,walk.data.y+1.635,foot)
 camera.lookAt(x,y,z);camera.updateMatrixWorld(true)
 hands.move(mouse);advance(4)
 const t=hands.get(p.handle)
 assert.equal(hands.hover?.thing?.id,p.handle,p.id)
 assert.ok(t.brief&&t.colliders.length===1&&t.colliders[0].isSensor(),p.id)
 assert.ok(hands.hover.point.distanceTo(new T.Vector3(x,y,z))<.212,p.id)
 return t
}
const found=new Set(),picked=[]
game.daily.on('picked',e=>picked.push(e))
function harvest(){
 for(const p of game.path.report().patches.filter(p=>p.ready&&!found.has(p.id))){
  const t=point(p),was=game.daily.count(p.key),method=found.size%5
  if(!found.size){
   assert.ok(hands.down(mouse))
   assert.equal(hands.down(touch),false)
   hands.move({...mouse,clientX:523});advance(2)
   assert.ok(t.root.rotation.y>0)
   hands.up({...mouse,timeStamp:245},true);advance(32)
   assert.equal(t.root.rotation.y,0)
   assert.ok(t.when()&&!picked.length)
   point(p)
  }
  if(method===0)assert.ok(hands.use())
  else if(method===1)assert.ok(hands.grab())
  else{
   const e=method===2?mouse:touch
   assert.ok(hands.down(e))
   if(method===4)hands.move({...e,clientX:545})
   hands.up({...e,timeStamp:291})
  }
  assert.equal(hands.get(p.handle),undefined,p.id)
  assert.ok(!hands.grip&&!hands.held)
  assert.equal(t.act(),false)
  assert.equal(game.daily.count(p.key),was+(p.key==='apple'?2:1),p.id)
  found.add(p.id)
  assert.equal(picked.length,found.size)
 }
}
harvest()
assert.equal(found.size,13)
assert.deepEqual(game.daily.bag,{porcini:2,hazelnut:2,chanterelle:1,thyme:3,rosehip:2,berry:1,apple:2,quince:1})
journey.drive();advance(3)
assert.equal(journey.now.season,'winter')
assert.equal(game.path.report().carrying,0)
journey.drive();advance(3);harvest()
assert.equal(found.size,15)
journey.drive()
for(let i=0;i<8;i++)journey.night()
advance(4);harvest()
assert.equal(found.size,17)
const flower=game.path.report().patches.find(p=>p.ready&&p.flowers)
assert.ok(flower)
const previous=point(flower)
assert.ok(hands.down(mouse))
hands.move({...mouse,clientX:520})
journey.drive();wood.tick(0)
hands.up({...mouse,timeStamp:333})
assert.ok(!hands.grip&&!previous.when())
assert.equal(picked.length,17)
assert.deepEqual(store.things,{})
wood.dispose();advance()
assert.ok(!hands.things.some(t=>t.id.startsWith('path.')))
arms.dispose()
assert.equal(game.scene.children.length,0)
console.log('Rapier OK. All',found.size,'patches picked, E, G, mouse, touch, pull, competing finger, cancel and changing season during a pull.')
