import assert from 'node:assert/strict'
import * as T from 'three'
import {controls,replace,world} from './tandemFixture.mjs'
import {reach} from '../src/day/reach.js'
import {make as dwelling} from '../src/day/dwelling.js'
import {workshop,endPoints} from '../src/day/dwellingWork.js'
import {lifting} from '../src/day/tandemLift.js'

const env=controls(),undo=replace(globalThis,'CASA_PHYSICS',null)
const key='prop.sole',id='dw.1.'+key
async function house(text){
 const f=world(text),{game,step,host,join}=f
 const {walk,store}=game
 const hands=game.hands=reach({game,state:{day:1},save(){},sound:game.sound,walk})
 // Only the unfinished beam is a fixture. Both slings, the peg and
 // their collision geometry come from the actual dwelling part.
 const w=workshop(game),p=w.find(key)
 if(!text){assert(w.issue('beam'));assert(w.tryOn(p,'beam'))}
 w.dispose()
 const [left,right]=endPoints(p)
 function aimHost(at){
  const [x,y,z]=at
  host(x,z+.81,0,Math.atan2(y-1.635,.81),0)
  step(6)
 }
 aimHost(left)
 const part=f.install(dwelling)
 const merged=typeof game.dwelling.cooperate==='function'
 if(process.argv.includes('--merged'))assert(merged,'wire lifting into the dwelling API')
 if(!merged){
  // Before integration inject only the public adapter into the fixture.
  // The two workshop references already share the sole dwelling book.
  game.dwelling.cooperate=lifting(game,w,{get:hands.get},()=>part.refresh(null,store.plan))
 }
 f.installTandem()
 step(10);for(let k=0;k<5;k++)await Promise.resolve()
 assert(hands.ready);step(14)
 join(right[0],right[2]+.81,right,0)
 const camera=game.tandem.camera
 function ray(){
  const h=hands.cast(camera.position,camera.getWorldDirection(new T.Vector3()),2.75)
  assert.equal(h?.thing?.id,id)
  const j=w.s.work[key]
  return {...h,player:2,day:game.journey.now.day,intent:{id,end:1,mark:j.mark,notch:j.ends[1]}}
 }
 const ends=()=>game.dwelling.report().work[key]?.ends
 function first(){
  assert.equal(hands.hover?.thing?.id,'dw.0.'+key)
  assert(hands.use());hands.unuse();step(2)
 }
 return {...f,w,p,ray,aimHost,first,ends,merged}
}
try{
 await import('../src/physicsEntry.js');await window.CASA_PHYSICS
 let f=await house()
 const h=f.ray(),apply=f.game.dwelling.cooperate
 for(const change of [{player:1},{day:9},{distance:NaN},{distance:2.72},{thing:{...h.thing}},
   {thing:f.game.hands.get('dw.0.'+key)},{point:new T.Vector3(9,9,9)},{intent:null},
   {intent:{...h.intent,mark:'old'}},{intent:{...h.intent,notch:2}}])assert(!apply({...h,...change}))
 assert.deepEqual(f.ends(),[0,0])
 // A guest leaves before contact. Neither a queued movement nor an
 // otherwise valid old hit can change that notch after they have gone.
 f.tap('Enter');f.step(8);f.game.tandem.toggle(false);f.step(26)
 assert(!apply(h));assert.deepEqual(f.ends(),[0,0])
 assert(f.game.tandem.toggle(true));f.step(3)
 f.ray()
 // A visiting worker would already mirror a stroke in the workshop.
 // Do not give either end free height, or overwrite their credit.
 f.game.daily.emit('welcomed',{id:'teresa'})
 assert.equal(f.w.help(),'teresa')
 f.tap('Enter');f.step(44)
 assert(!f.game.tandem.report().hand.last.accepted)
 assert.deepEqual(f.ends(),[0,0])
 assert.equal(f.events.filter(e=>e.event==='lifted').length,0)
 f.game.daily.emit('departed',{id:'teresa'})
 assert(!f.w.help())
 f.tap('Enter');f.step(6)
 assert.equal(f.game.tandem.report().hand.action,'lift')
 f.first();assert.deepEqual(f.ends(),[1,0])
 f.step(12)
 const {hand,bodies}=f.game.tandem.report()
 assert(hand.last?.accepted,JSON.stringify(hand))
 assert(Math.hypot(...bodies.second.grip.map((v,i)=>v-hand.at[i]))<.005)
 assert.deepEqual(f.ends(),[1,1])
 assert(!apply(h),'the original notch was already used')
 assert.equal(f.events.filter(e=>e.event==='lifted').length,1)
 assert(!f.game.store.deeds.length)
 const saved=f.save();f.close()
 f=await house(saved)
 assert.deepEqual(f.ends(),[1,1])
 f.tap('Slash');f.step(44);assert.deepEqual(f.ends(),[1,2])
 f.tap('Enter');f.step(36);assert.deepEqual(f.ends(),[1,2])
 f.first();assert.deepEqual(f.ends(),[2,2])
 assert(!f.game.store.deeds.length)
 f.tap('Enter');f.step(44);assert(!f.game.store.deeds.length)
 f.aimHost(f.p.at)
 assert.equal(f.game.hands.hover?.thing?.id,'dw.prop.sole')
 assert(f.game.hands.use());f.game.hands.unuse();f.step(5)
 assert.equal(f.ends(),undefined)
 assert.equal(f.game.store.deeds.length,1)
 assert.equal(f.game.store.deeds[0].by,1)
 assert.equal(f.game.daily.count('wood'),1)
 assert.equal(f.events.find(e=>e.event==='built')?.helper,2)
 assert.equal(f.events.filter(e=>e.event==='lifted'&&e.player===2).length,1)
 assert(!f.game.hands.get(id))
 console.log('tandemLift: leave, helper exclusion, two human rays, alternating notches, reload, host peg and wood credit OK',
  f.merged?'(merged dwelling)':'(adapter installed in fixture)')
 f.close()
}finally{undo();env.restore()}
