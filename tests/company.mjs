// node tests/company.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground} from '../src/site.js'
import {people,ids,makeLife} from '../src/day/companyLife.js'
import {layout} from '../src/day/companyYard.js'
import {assembly,geometry,world} from './companyFixture.mjs'

const eligible=['arben','boubacar','delfina','jaco','nadia','noemi','viola','zaira']
assert.equal(ids.length,19)
assert.deepEqual(ids.filter(id=>people[id].court).sort(),eligible)
assert.deepEqual(ids.map(n=>people[n].age),[66,58,30,24,24,25,27,33,35,22,29,64,41,69,72,19,22,52,47])
async function firstVisit(){
 const a=assembly()
 assert.deepEqual(a.rep().today.active,[]);assert.deepEqual(a.daily.hints(),[])
 await a.go('sheet')
 const first=a.rep().walkers[0]
 assert.equal(first.id,'teresa');assert.equal(first.here,false)
 a.part.tick(.12)
 assert.equal(a.rep().walkers[0].action,'walk')
 await a.walkIn()
 const t=a.rep().walkers[0],pos=t.at
 assert(t.metres>5&&t.metres<8);assert.equal(t.action,'greet')
 assert(Math.abs(pos[1]-ground(pos[0],pos[2]))<.001)
 assert.deepEqual(a.daily.hints()[0].label,'Greet Teresa')
 await a.go('hello.teresa')
 assert.equal(a.log.filter(x=>x[0]==='welcomed').length,1)
 assert(a.rep().at['co.gift.teresa']);assert.equal(a.rep().pair,null)
 await a.go('gift.teresa');await a.walkIn()
 assert.equal(a.daily.count('hazelnut'),1)
 assert(!a.registered.has('co.gift.teresa'))
 await a.go('meal');assert.equal(a.daily.count('hazelnut'),0)
 await a.go('row');await a.walkIn()
 assert.equal(a.rep().people.teresa.ends,1)
 assert.equal(a.daily.count('apple'),1);assert(a.poses.has('work'))
 await a.go('row');await a.walkIn()
 assert.equal(a.daily.count('apple'),2)
 assert.equal(a.rep().people.teresa.days,1)
 await a.go('cup.teresa');assert.deepEqual(a.rep().calls,['teresa'])
 const snapshot=a.rep();snapshot.people.teresa.days=900
 assert.equal(a.rep().people.teresa.days,1)
 const raw=a.save()
 const {draws,triangles}=geometry(a.scene)
 a.close()
 const b=assembly(raw)
 await b.walkIn()
 assert.equal(b.daily.count('apple'),2);assert.equal(b.rep().people.teresa.days,1)
 assert(!b.registered.has('co.row'))
 await b.night();await b.walkIn()
 assert.deepEqual(b.rep().calls,[])
 await b.go('hello.teresa');await b.go('gift.teresa');await b.walkIn()
 await b.go('mark');assert(b.rep().key)
 await b.go('bench');assert.equal(b.rep().people.teresa.sat,2)
 assert(!b.rep().gesture&&!b.rep().pair&&!b.registered.has('co.loop'))
 await b.go('bag');await b.walkIn()
 assert.equal(b.rep().today.active.length,0)
 b.close()
 console.log('Teresa from the sheet',pos.map(v=>+v.toFixed(3)),{draws,triangles})
}
await firstVisit()

// No state is seeded in the progression tests. Cross seasons by actually
// sleeping or taking the first drive. Weather and meal waits belong to
// their respective owners, and the journey still advances without them.
function longLife(want=null){
 const g=world(),{journey,daily,store}=g
 const a=makeLife(daily,journey,()=>store.plan,()=>{}),{s}=a
 let declined=false,joined=0,returned=false,lastHand=0,quiet=0
 const reached=()=>{for(const id of s.today.active.slice())if(!a.visit(id).here)a.reached(id)}
 const seasons=new Set()
 for(let n=0;n<226;n++){
  a.wake()
  const t=s.today
  seasons.add(t.season)
  if(!t.active.length)quiet++
  reached()
  for(const id of t.active){
   if(!a.ready(id))assert(a.welcome(id))
   const {days}=s.people[id]
   a.offer(id);assert.equal(a.offer(id),false)
   assert((s.people[id].days-days)<=1)
  }
  reached()
  if(t.active.length){
   a.field();reached();a.field();reached()
   assert.equal(a.field(),false)
   daily.emit('served',{key:'bread'})
   a.notice('served',{key:'bread'})
  }
  for(const id of t.active.slice()){
   a.sit(id);reached()
   a.remember(id);a.sit(id);a.hang(id)
   const p=s.people[id]
   assert(p.credit<=3&&p.days<=(t.index+1)*3)
   if(!people[id].court)assert.equal(a.hand(id),false)
   if(!want){
    assert.equal(s.pair,null)
    assert(!a.nail(id)&&!a.stay(id)&&!a.settle(id)&&!a.move('one'))
   }
   if(id!==want||s.pair?.id&&s.pair.id!==id)continue
   if(!s.pair&&a.willing(id)){
    assert(t.index>p.satSeason&&p.days>=4)
    assert(a.hand(id));lastHand=t.day
    if(declined){returned=true;break}
    assert(!a.stay(id));assert(!a.nail(id));assert(!a.move('one'))
   }
   if(s.pair){
    for(const neighbour of t.active)if(neighbour!==id)assert(!a.hand(neighbour))
    a.stay(id)
    if(a.nailReady(id)){
     assert(t.index>=p.sign+4&&p.days>=7&&t.day>s.pair.stayed)
     assert(a.nail(id));assert(!a.settle(id))
    }
    a.settle(id)
    if(s.pair.crate&&!s.pair.way){
     assert(s.pair.hand<s.pair.stayed&&s.pair.stayed<s.pair.nail&&s.pair.nail<s.pair.settled&&s.pair.settled<s.pair.crate)
     if(id==='nadia')assert(!a.move('one'))
     assert(a.move(id==='nadia'?'two':'one'))
     joined=t.day
     assert(!a.move(s.pair.way))
     assert(a.move('valley'));assert(a.move('two'));assert.equal(a.joinedHome(),'sole')
     assert.equal(g.log.filter(e=>e[0]==='joined').length,1)
    }
    if(joined&&t.day>joined+13&&s.pair.contributions>=4){
     const was=s.kept.slice(),days=p.days
     assert(a.part(id));assert.equal(s.pair,null);assert.equal(p.days,days);assert.deepEqual(s.kept,was)
     assert(!a.hand(id));assert(!a.move('one'));declined=true
    }
   }
  }
  if(returned)break
  if(want&&s.people[want]?.met&&!a.resident()&&!s.calls.includes(want))a.cup(want)
  journey.night()
 }
 assert.equal(seasons.size,4)
 if(want){
  assert(joined&&declined&&returned,want+' did not get back together '+JSON.stringify({joined,declined,lastHand,p:s.people[want],couple:s.pair}))
  assert(g.log.some(([k,v])=>k==='helped'&&v.home&&v.id===want))
  return joined
 }
 assert(quiet>10)
 assert.equal(s.deliveries,5)
 assert(s.saucer&&s.book&&s.key&&s.border&&s.stool&&s.river&&s.mended&&s.island)
 assert.equal(g.log.filter(e=>e[0]==='joined').length,0)
 assert.deepEqual(ids.filter(n=>!s.people[n]?.close),[])
 assert.deepEqual(new Set(s.kept),new Set(ids))
 assert(Object.keys(s.field).length>=4)
 assert(g.save().length<24000)
 console.log('Friends only',s.today.day,'days,',s.kept.length,'keepsakes,',s.deliveries,'deliveries')
 return g.save()
}
const friends=longLife()
async function fullYard(){
 const a=assembly(friends)
 await a.walkIn()
 assert.equal(a.rep().kept.length,19)
 assert.equal(Object.keys(a.rep().at).filter(k=>k.startsWith('co.cup.')).length,19)
 if(!a.rep().today.active.length){await a.go('sheet');await a.walkIn()}
 for(const w of a.rep().walkers){
  await a.go('hello.'+w.id)
  if(a.hands.get('co.gift.'+w.id))await a.go('gift.'+w.id)
 }
 await a.walkIn()
 const first=geometry(a.scene)
 const stable=a.scene.getObjectByName('co.trestles')
 for(const key of ['pasta','tart','polenta','soup','tea','risotto','pancake']){
  a.daily.give(key)
  a.daily.emit('cooked',{key,player:2});await a.flush()
  geometry(a.scene)
  assert.equal(stable,a.scene.getObjectByName('co.trestles'))
 }
 assert.equal(a.rep().pair,null)
 const hands=a.registered.size
 const current=a.rep().today
 await a.night()
 assert.notEqual(a.rep().today.day,current.day)
 assert(!a.company.cooperate({thing:a.hands.get('co.sheet'),player:2,distance:.7,day:current.day}))
 a.close()
 console.log('Full yard',first,'registered controls',hands,'save bytes',Buffer.byteLength(friends))
}
await fullYard()
console.log('First crate by neighbour',Object.fromEntries(eligible.map(n=>[n,longLife(n)])))

// The same route through actual registered actions, including an interrupted
// hand offer, a second human at the table, a door choice and an undo.
async function household(){
 let a=assembly(),interrupted=false,hand=false,nail=0,join=0
 for(let n=0;n<70;n++){
  await a.walkIn()
  if(a.rep().walkers.some(q=>q.id==='viola')){
   await a.go('hello.viola')
   if(a.hands.get('co.gift.viola'))await a.go('gift.viola')
   await a.walkIn()
   if(a.hands.get('co.mark'))await a.go('mark')
   await a.go('bench')
   if(a.hands.get('co.hang'))await a.go('hang')
   if(a.hands.get('co.loop')){
    assert.equal(a.rep().pair,null)
    assert(!a.company.cooperate({thing:a.hands.get('co.loop'),by:2,distance:.4}))
    await a.go('loop')
    assert(!a.rep().pair)
    if(!interrupted){
     const palm=a.hands.get('co.palm')
     a.walk.stand();await a.flush()
     assert(!a.rep().pair&&!a.hands.get('co.palm'))
     assert(!palm.act())
     await a.go('bench');await a.go('loop')
     const raw=a.save();a.close();a=assembly(raw);await a.walkIn()
     assert(!a.rep().pair&&!a.rep().gesture)
     await a.go('bench');await a.go('loop')
     interrupted=true
    }
    assert.equal(a.hands.get('co.palm').act({by:2}),false)
    assert(a.daily.hints()[0].label.includes('Viola'))
    await a.go('palm')
    assert.equal(a.rep().pair.id,'viola');hand=true
   }
   if(a.hands.get('co.coat'))await a.go('coat')
   if(a.hands.get('co.hammer')){
    await a.go('hammer');nail=a.rep().pair.nail
    assert(a.rep().pair.stayed<nail)
   }
   if(a.hands.get('co.key'))await a.go('key')
   const c=a.hands.get('co.crate.viola')
   if(c){
    const p=layout(a.store.plan)
    assert(p.where(c.root.position,null)===null)
    c.taken();c.held=true
    for(let i=0;i<22;i++)a.part.tick(.1)
    const helper=a.rep().walkers.find(q=>q.id==='viola')
    assert(Math.hypot(helper.at[0]-c.root.position.x,helper.at[2]-c.root.position.z)<1.05)
    c.held=false
    c.root.position.set(-5.6,ground(-5.6,-1.51),-1.51);c.placed()
    await a.walkIn()
    assert.equal(a.rep().house.home,'faggio')
    assert(Math.abs(a.rep().walkers.find(q=>q.id==='viola').at[0]-p.place('faggio')[0])<.025)
    c.root.position.set(.2,ground(.2,.81),.81);c.placed()
    await a.walkIn()
    assert.equal(a.rep().house.home,'sole')
    assert(Math.abs(a.rep().walkers.find(q=>q.id==='viola').at[0]-p.place('sole')[0])<.025)
    c.root.position.set(-10.58,1.55,3.15);c.placed()
    await a.walkIn()
    assert.equal(a.rep().house.home,'valley')
    assert(Math.abs(a.rep().walkers.find(q=>q.id==='viola').at[0]-p.place('valley')[0])<.025)
    c.root.position.set(-5.6,0,-1.41);c.placed();await a.walkIn()
    assert.equal(a.log.filter(([k])=>k==='joined').length,1)
    join=a.journey.now.day
    break
   }
   if(!a.rep().calls.includes('viola'))await a.go('cup.viola')
  }
  await a.night()
 }
 assert(interrupted&&hand&&nail&&join>nail)
 const homeSave=a.save()
 const b=assembly(homeSave);a.close()
 // Leave the relationship unattended for a year. No artificial chores,
 // gifts, absence score or replacement partner accumulate in the meantime.
 const holiday=world(homeSave)
 const pause=makeLife(holiday.daily,holiday.journey,()=>holiday.store.plan,()=>{})
 const was=structuredClone(pause.s.pair),bag={...holiday.daily.bag}
 for(let i=0;i<68;i++){holiday.journey.night();pause.wake()}
 assert.deepEqual(pause.s.pair,was)
 assert.deepEqual(holiday.daily.bag,bag)
 await b.walkIn()
 for(let i=0;i<3;i++){await b.night();await b.walkIn()}
 const before=b.rep()
 assert.equal(before.house.with,'viola')
 assert(before.pair.contributions>=2)
 assert(b.log.some(([k,v])=>k==='helped'&&v.id==='viola'&&v.home))
 if(before.house.away){await b.night();await b.walkIn()}
 const tools=b.hands.get('co.tools.viola'),total=b.rep().pair.contributions
 assert(tools);assert(!b.company.cooperate({player:2,thing:tools,distance:.6}))
 await b.go('tools.viola');await b.walkIn()
 const atHome=b.rep().walkers.find(w=>w.id==='viola')
 assert(atHome.goal==='craft'&&atHome.action==='work')
 await b.go('tools.viola');await b.walkIn()
 assert.equal(b.rep().walkers.find(w=>w.id==='viola').goal,'field')
 assert.equal(b.rep().pair.contributions,total)
 await b.go('tools.viola');await b.walkIn()
 do{await b.night();await b.walkIn()}while(b.rep().house.away)
 assert.equal(b.rep().pair.contributions,total+1)
 assert.equal(b.rep().walkers.find(w=>w.id==='viola').goal,'craft')
 assert(b.log.some(([k,e])=>k==='helped'&&e.home&&e.key==='thyme'))
 const partner=b.rep().pair
 for(const [kind,event] of [['welcomed',{id:'human'}],['joined',{id:2}],['served',{key:'soup'}],
  ['watered',{id:'tap'}],['cooked',{key:'bread'}],['built',{kind:'roof',home:'sole'}]]){
  b.daily.emit(kind,{...event,by:2})
 }
 await b.walkIn()
 assert.deepEqual(b.rep().pair,partner)
 await b.go('unpin')
 const h=b.hands.get('co.return')
 assert(!b.company.cooperate({thing:h,by:2,distance:.43}))
 assert(!h.act({by:2}));assert.equal(b.rep().pair.id,'viola')
 await b.go('unpin');assert(b.rep().house&&!b.hands.get('co.return'))
 await b.go('unpin');await b.go('return');await b.walkIn()
 assert.equal(b.rep().pair,null);assert.equal(b.rep().house,null)
 assert(b.rep().island);assert(!b.hands.get('co.crate.viola'));assert(!b.hands.get('co.tools.viola'))
 assert(b.log.some(([k,v])=>k==='parted'&&v.id==='viola'))
 geometry(b.scene);b.close()
 console.log('Viola by hand, interrupted offer, all three homes, co-op and parting, crate on day',join)
}
await household()

// Two people, one shared bench. A request for supper is a named invitation.
// It does not move the other visitor or create a second instance of the guest.
async function visitors(){
 const a=assembly()
 a.daily.emit('built',{home:'faggio',kind:'roof',id:'ridge',player:2})
 await a.walkIn()
 assert.deepEqual(a.rep().today.active,['aldo','lihua'])
 await a.go('hello.aldo');await a.go('hello.lihua')
 a.daily.emit('watered',{id:'spring',player:2})
 assert.equal(a.daily.count('water'),0)
 await a.walkIn()
 assert.equal(a.daily.count('water'),2)
 a.daily.emit('heated',{home:'sole'})
 await a.walkIn();assert.equal(a.daily.count('wood'),0)
 await a.go('gift.aldo');await a.go('gift.lihua');await a.walkIn()
 const chair=id=>a.rep().today.visits[id].chair
 assert.equal(chair('aldo'),0);assert.equal(chair('lihua'),1)
 await a.go('hello.lihua');await a.walkIn()
 assert.equal(chair('aldo'),1);assert.equal(chair('lihua'),0)
 assert.equal(a.rep().focus,'lihua')
 for(const w of a.rep().walkers)assert(Math.abs(w.at[0]-layout(a.store.plan).sit(chair(w.id))[0])<.003)
 a.daily.emit('invited',{id:'aldo',at:[8.99,1.96],player:2})
 a.daily.emit('served',{key:'risotto',id:'aldo',by:'table',player:2})
 await a.walkIn()
 assert.equal(a.rep().today.visits.lihua.goal,'bench')
 assert.equal(a.rep().today.visits.aldo.goal,'table')
 assert.equal(a.rep().people.aldo.meal,'risotto')
 assert.equal(a.rep().focus,'lihua')
 assert(!a.rep().today.visits.lihua.served)
 assert(!a.rep().pair);geometry(a.scene);a.close()
 const b=assembly()
 await b.go('sheet')
 b.daily.emit('invited',{at:[8.99,1.96],player:2})
 b.daily.emit('served',{key:'bread',by:'table',player:2})
 await b.walkIn()
 assert.deepEqual(b.rep().today.active,['teresa'])
 assert.equal(b.rep().walkers[0].goal,'table')
 await b.go('hello.teresa')
 assert.equal(b.rep().people.teresa.meal,'bread')
 await b.go('bag');await b.walkIn()
 assert.equal(b.rep().today.active.length,0)
 b.close()
}
await visitors()

// A later arrival may finish loading first. A visit that is already over
// cannot leave either a proxy or an unowned figure in the scene.
async function lateLoad(){
 let finish,drops=0
 const body=()=>({root:new T.Group(),tick(){},dispose(){drops++}})
 const a=assembly(null,(_,id)=>id==='aldo'?new Promise(done=>{finish=done}):body())
 a.daily.emit('built',{home:'sole',kind:'ridge'})
 await a.flush();await a.flush()
 assert(a.hands.get('co.hello.lihua'));assert(!a.hands.get('co.hello.aldo'))
 await a.night()
 finish(body());await a.flush()
 assert(!a.hands.get('co.hello.aldo'));assert.equal(drops,2)
 a.close()
 const b=assembly(null,()=>new Promise(done=>{finish=done}))
 await b.go('sheet');b.close()
 finish(body());await b.flush()
 assert.equal(drops,4);assert.equal(b.scene.children.length,0)
 let attempts=0
 const c=assembly(null,async()=>{if(!attempts++)throw Error('late art');return body()})
 await c.go('sheet');await c.flush()
 assert.equal(c.rep().walkers[0].error,'late art')
 await c.go('sheet');await c.walkIn();await c.go('sheet');await c.walkIn()
 assert.equal(c.rep().walkers[0].id,'teresa')
 c.close()
}
await lateLoad()
console.log('Two seats, earlier supper, material delivery, late art and disposal passed')

async function gathering(){
 const a=assembly(friends)
 for(let n=0;n<20&&a.rep().today.active.length;n++)await a.night()
 assert.equal(a.rep().today.active.length,0)
 await a.go('sheet');await a.walkIn()
 const first=a.rep().today
 assert.equal(first.active.length,2);assert.equal(first.waiting.length,2)
 const names=[...first.active,...first.waiting]
 const pantry=a.daily.count('soup')
 a.daily.give('soup',2);a.daily.emit('cooked',{key:'soup'});await a.flush()
 for(const id of first.active)await a.go('hello.'+id)
 await a.go('meal');await a.walkIn()
 assert(!a.rep().bands)
 for(const id of first.active){
  await a.go('hello.'+id);await a.walkIn()
  await a.go('bag');await a.walkIn()
  assert.equal(a.rep().today.active.length,2)
 }
 assert.deepEqual(a.rep().today.active,first.waiting)
 for(const id of first.waiting)await a.go('hello.'+id)
 await a.go('meal');await a.walkIn()
 const b=a.rep()
 assert.deepEqual(new Set(b.bands[first.season].ids),new Set(names))
 assert.equal(b.suppers,1)
 assert.equal(a.daily.count('soup'),pantry)
 const raw=a.save();a.close()
 const c=assembly(raw);await c.walkIn()
 assert.deepEqual(c.rep().bands,b.bands);assert(!c.rep().pair)
 assert(c.scene.getObjectByName('co.hem'))
 geometry(c.scene);c.close()
 console.log('Long supper, four visitors in pairs and a saved cloth passed',names)
}
await gathering()

// A high barrow is parked across the normal approach. The field end
// is close to a raised board and has to be reached from the right side.
async function detour(){
 const a=assembly(),w=a.walk.ways
 const drop=w.add({id:'barrow',box:[-7.67,1.16,-7.04,2.28],y:2.13,surface:'wood'})
 const find=w.seek
 let calls=0
 w.seek=(...args)=>{calls++;return find(...args)}
 await a.go('sheet');await a.walkIn()
 assert(calls===1&&a.rep().walkers[0].metres>8)
 await a.go('hello.teresa');await a.go('row');await a.walkIn()
 assert.equal(calls,2)
 const end=a.rep().walkers[0],goal=layout(a.store.plan).work(0)
 assert(end.action==='work'&&Math.hypot(end.at[0]-goal[0],end.at[2]-goal[2])<.02)
 drop();a.part.refresh({},a.store.plan)
 await a.go('row');await a.walkIn()
 assert.equal(a.daily.count('apple'),2)
 a.close()
 console.log('Both detours around a parked barrow reached their exact endpoints')
}
await detour()
