// Actual second camera, keyboard hand and shared save. The people belong
// to Company. Neither the second body nor its held actions take a chair.
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {reach} from '../src/day/reach.js'
import {make} from '../src/day/company.js'
import {controls,replace,world} from './tandemFixture.mjs'
import {build} from './companyHomeFixture.mjs'
const env=controls(),undo=replace(globalThis,'CASA_PHYSICS',null)
const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve()}
try{
 await import('../src/physicsEntry.js')
 await window.CASA_PHYSICS
 const h=world(),{game,host,join,step,tap}=h,{walk}=game
 build(game.store,'S.hill')
 const hands=game.hands=reach({game,state:{day:1},save(){},sound:game.sound,walk})
 host(-3.31,1.51)
 h.install(make,async()=>({root:new Group(),tick(){},dispose(){}}))
 h.installTandem()
 step(10);await flush();step(20);assert(hands.ready)
 const rep=game.company.report
 function aim(id,x,z,y){
  join(x,z,hands.get(id).root.getWorldPosition(new Vector3()).toArray(),y)
  const c=game.tandem.camera
  assert.equal(hands.cast(c.position,c.getWorldDirection(new Vector3()),2.75)?.thing?.id,id)
  tap('Enter')
 }
 function done(id){
  assert.equal(game.tandem.report().hand.target,id)
  step(48)
  const last=game.tandem.report().hand.last
  assert(last?.id===id&&last.accepted,JSON.stringify(last))
 }
 assert(hands.get('co.cover').act({player:1}))
 step(2);await flush();step(420)
 assert(rep().walkers[0].here)
 aim('co.hello.teresa',-4.5,2.06);done('co.hello.teresa')
 assert.equal(rep().today.visits.teresa.welcomedBy,2)
 const [x,,z]=rep().supper.at
 host(26,50)
 for(let n=0;n<100&&!rep().walkers[0].here;n++)step(10)
 assert.equal(rep().walkers[0].goal,'supper')
 assert(rep().walkers[0].here)
 const touch=id=>aim(id,x-.28,z+.71,0)
 touch('co.gift.teresa');done('co.gift.teresa')
 touch('co.meal');done('co.meal')
 assert.equal(game.daily.count('hazelnut'),0)
 assert.equal(rep().today.visits.teresa.receivedBy,2)
 assert.deepEqual(h.events.filter(e=>e.event==='served').map(e=>[e.player,e.guests,e.room]),[[2,['teresa'],'hill']])
 touch('co.satchel');step(48)
 assert.equal(rep().walkers[0].goal,'supper')
 assert.deepEqual(rep().today.active,['teresa'])
 assert(!rep().pair)
 h.close()
 console.log('Real second hand greeted, gave food and passed one dish with the host far away. Departure stayed with the host.')
}finally{undo();env.restore()}
