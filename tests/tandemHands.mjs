// Real movement, holding, Rapier, clock and household. The figure's
// motion proxy is real, its art loader is replaced by a local Group.
import assert from 'node:assert/strict'
import * as T from 'three'
import {world,controls,replace} from './tandemFixture.mjs'
import {ground} from '../src/site.js'
import {reach} from '../src/day/reach.js'
import {seeds} from '../src/day/tableRecipes.js'
import {make as table} from '../src/day/table.js'
import {make as company} from '../src/day/company.js'

const env=controls(),undo=replace(globalThis,'CASA_PHYSICS',null)
async function flush(){for(let i=0;i<6;i++)await Promise.resolve()}
async function household(text){
 const h=world(text),{game,step,host,join,tap}=h,{walk}=game
 const hands=game.hands=reach({game,state:{day:1},save(){},sound:game.sound,walk})
 host(6,3)
 h.install(table)
 h.install(company,async()=>({root:new T.Group(),tick(){},dispose(){}}))
 h.installTandem()
 step(10);await flush();assert(hands.ready);step(22)
 const tableReport=game.table.report
 const aim=(id,slot)=>slot?tableReport().at[slot]:hands.get(id).root.getWorldPosition(new T.Vector3()).toArray()
 function position(id,x,z,slot){
  join(x,z,aim(id,slot))
  const camera=game.tandem.camera
  const first=hands.cast(camera.position,camera.getWorldDirection(new T.Vector3()),2.75)
  assert.equal(first?.thing?.id,id,'first contact '+id+' was '+(first?.thing?.id||first?.surface))
 }
 function start(id,x,z,slot,code='Enter'){
  position(id,x,z,slot);tap(code)
  const r=game.tandem.report().hand
  assert.equal(r.target,id,'reach to '+id+' from '+[x,z]+' gave '+JSON.stringify(r))
 }
 function finish(id,ok=true){
  step(13)
  const r=game.tandem.report().hand
  if(id.startsWith('ta.')&&r.phase>.78&&r.phase<1.1){
   const body=game.tandem.report().bodies.second,pad=['ta.eat','ta.guest'].includes(id)?body.grip:body.tip
   assert(Math.hypot(...pad.map((v,i)=>v-r.at[i]))<.005,'pad at contact '+id)
  }
  step(34)
  const last=game.tandem.report().hand.last
  assert.equal(last?.id,id);assert.equal(last.accepted,ok,'receipt '+JSON.stringify(last))
 }
 function use(...args){start(...args);finish(args[0])}
 function hostAim(id,x,z){
  const [X,Y,Z]=aim(id)
  host(x,z,Math.atan2(x-X,z-Z),Math.atan2(Y-ground(x,z)-1.635,Math.hypot(x-X,z-Z)))
  step(3);assert.equal(hands.hover?.thing?.id,id)
 }
 return {...h,position,start,finish,use,hostAim,tableReport}
}
try{
 await import('../src/physicsEntry.js');await window.CASA_PHYSICS
 let h=await household(),{game,step,position,tableReport}=h
 const human=e=>e.human===true
 // Controller input down, loss during a grip, a replacement already
 // pressing A. Only a neutral frame followed by its own edge may pick.
 if(process.argv.includes('--split')){
  h.host(26,50);step(4)
  assert.equal(game.scene.getObjectByName('ta.hand').visible,false)
 }
 position('ta.row.0',10.89,0)
 assert(game.scene.getObjectByName('ta.hand').visible,'use both cameras for table detail')
 const a=env.pad(0);step()
 a.buttons[0].pressed=true;step(4)
 assert.equal(game.tandem.report().hand.target,'ta.row.0')
 a.connected=false;step(25)
 assert.equal(game.daily.count('bean'),0)
 const b=env.pad(0,'spare');b.buttons[0].pressed=true;step(20)
 assert.equal(game.daily.count('bean'),0)
 b.buttons[0].pressed=false;step(2);b.buttons[0].pressed=true;step(42)
 assert.equal(game.daily.count('bean'),3)
 assert.equal(h.events.filter(e=>e.event==='picked'&&e.player===2).length,1)
 b.buttons[0].pressed=false;step(2)
 // Turn the head part way through the reach. It cannot use the old view.
 h.tap('Enter');h.key('ArrowLeft');step(33);h.key('ArrowLeft',false)
 assert(!tableReport().rows[0].seed)
 // Sowing, water and tray selection use the point on the actual collider.
 h.use('ta.starts.1',11.65,0,'seed.'+seeds[9])
 assert.equal(tableReport().seed,seeds[9])
 h.use('ta.row.0',10.89,0)
 game.daily.give('water')
 h.use('ta.row.0',10.89,0)
 assert(tableReport().rows[0].wet)
 assert.equal(game.daily.count('water'),0)
 assert(h.events.some(e=>e.event==='watered'&&e.player===2))
 // Start a cut with the host looking at the real board. Only the first
 // one to make contact advances this cut.
 h.use('ta.harvest',7.717,-.18,'harvest.0')
 h.use('ta.crocks.0',tableReport().at['crock.onion'][0],-.18,'crock.onion')
 assert.deepEqual(tableReport().board,['bean','onion'])
 h.hostAim('ta.board',8.59,-.12)
 h.start('ta.board',7.93,-.18)
 assert(game.hands.use());game.hands.unuse()
 h.finish('ta.board',false)
 assert.equal(tableReport().cuts,1)
 h.host(6,3)
 h.use('ta.board',8.1,-.18)
 h.use('ta.pan',7.338,-.18)
 h.use('ta.pan',7.338,-.18)
 h.use('ta.pan',7.338,-.18)
 assert.equal(game.daily.count('soup'),2)
 assert.equal(h.events.filter(e=>e.event==='cooked'&&e.player===2).length,1)
 const beforeMeals=h.save()
 // Both aim at the remaining portion. P2 draws it to the far ledge.
 h.use('ta.eat',8.77,-.18)
 assert.equal(game.daily.count('soup'),1)
 const late=game.table.intent('ta.eat')
 h.use('ta.share',9.09,-.18,null,'Slash')
 assert(!game.table.use(late,1))
 assert.equal(game.daily.count('soup'),0)
 assert.equal(tableReport().offered.from,2)
 assert.deepEqual(h.events.filter(e=>e.event==='served'&&human(e)).map(e=>[e.from,e.to]),[[2,1]])
 const text=h.save()
 h.close();h=await household(text)
 assert.equal(h.tableReport().offered.from,2)
 h.hostAim('ta.guest',8.99,2.78)
 assert(h.game.hands.use());h.game.hands.unuse();h.step(4)
 assert.equal(h.tableReport().offered,null)
 assert.deepEqual(h.events.filter(e=>e.event==='tasted'&&human(e)).map(e=>[e.from,e.player]),[[2,1]])
 assert.equal(h.game.daily.count('soup'),0)
 console.log('tandemHands: gamepad bean harvest, sow, water, counter, simultaneous cut, soup, paid handoff across return OK')
 // From Faggio the guest's own eyes find the sheet, person and parcel.
 h.host(1,3)
 h.use('co.sheet',-3.31,1.51);await flush()
 for(let i=0;i<48&&!h.game.company.report().walkers[0]?.here;i++)h.step(10)
 assert(h.game.company.report().walkers[0]?.here)
 h.use('co.hello.teresa',-4.52,2.06)
 assert(h.events.some(e=>e.event==='welcomed'&&e.id==='teresa'&&e.player===2))
 h.use('co.gift.teresa',-3.87,1.44)
 assert.equal(h.game.daily.count('hazelnut'),1)
 h.step(90)
 h.use('co.meal',-3.59,1.28)
 assert.equal(h.game.daily.count('hazelnut'),0)
 h.use('co.cup.teresa',-4.04,1.26)
 assert.deepEqual(h.game.company.report().calls,['teresa'])
 h.position('co.bag',-4.29,1.44);h.tap('Enter');h.step(38)
 assert(h.game.company.report().today.active.includes('teresa'))
 assert.equal(h.game.tandem.report().hand.last,null)
 h.use('co.row',-8.92,1.79);h.step(240)
 h.use('co.row',-7.78,1.78);h.step(240)
 assert.equal(h.game.company.report().today.row.finishedBy,2)
 assert.equal(h.game.daily.count('apple'),1)
 assert.equal(h.game.daily.count('water'),1)
 const gathered=h.events.find(e=>e.event==='gathered')
 assert.deepEqual([gathered.kind,gathered.key,gathered.player,gathered.with],['sluice','water',2,['teresa']])
 assert.equal(h.game.walk.seat,null);assert.equal(h.game.hands.held,null)
 console.log('tandemHands: invitation, greeting, parcel, meal, restricted action, cup and two-ended field work OK')
 h.close()
 // Replay the two portions from before either person ate. Pass with
 // the host's real spare spoon, then receive with the other person's hand.
 h=await household(beforeMeals)
 h.hostAim('ta.pass',9.304,-.18)
 assert(h.game.hands.use());h.game.hands.unuse();h.step(36)
 assert.equal(h.tableReport().offered.from,1)
 assert.equal(h.game.daily.count('soup'),1)
 assert.deepEqual(h.events.filter(e=>e.event==='served'&&human(e)).map(e=>[e.from,e.to]),[[1,2]])
 h.use('ta.guest',8.99,2.78)
 assert.equal(h.tableReport().offered,null)
 assert.equal(h.game.daily.count('soup'),1)
 assert.deepEqual(h.events.filter(e=>e.event==='tasted'&&human(e)).map(e=>[e.from,e.player]),[[1,2]])
 h.tap('Enter');h.step(35)
 assert.equal(h.game.daily.count('soup'),1)
 assert.equal(h.events.filter(e=>e.event==='tasted').length,1)
 h.close()
 console.log('tandemHands: reverse pass by spare spoon, receipt by P2 and duplicate touch OK')
 // A walk from join with no saved guest, scripted pose or aiming aid.
 // Both sticks, a short coast, then A with the host moving away.
 h=await household();h.host(11.76,-2.5,Math.PI);h.step(3)
 b.buttons[9].pressed=true;h.step();b.buttons[9].pressed=false;h.step()
 assert.equal(h.game.tandem.report().pad,0)
 h.game.walk.keys.add('KeyS')
 b.axes=[0,-1,0,0];h.step(26)
 b.axes=[0,0,1,1];h.step(27)
 b.axes=[0,0,0,1];h.step(10)
 b.axes=[0,0,0,0];h.step(12)
 h.game.walk.keys.clear()
 b.buttons[0].pressed=true;h.step(20)
 const live=h.game.tandem.report()
 assert.equal(live.hand.last?.id,'ta.row.0',JSON.stringify(live))
 assert(live.hand.last.accepted)
 assert(live.data.stride>.65);assert(h.game.walk.data.z< -3)
 assert.equal(h.game.daily.count('bean'),3)
 b.buttons[0].pressed=false;h.close()
 console.log('tandemHands: Start, left stick walk, right stick aim, A harvest from a fresh join OK')
}finally{undo();env.restore()}
