// node tests/tableTogether.mjs
// Two sets of hands, one authoritative household. The packets are
// intentionally round-tripped through JSON on the way to the owner.
import assert from 'node:assert/strict'
import {house} from './tableFixture.mjs'

const packet=(h,id,slot=0,stroke=false)=>JSON.parse(JSON.stringify(h.game.table.intent('ta.'+id,slot,stroke)))
const move=(h,by,id,slot=0,stroke=false)=>h.game.table.use(packet(h,id,slot,stroke),by)
const count=(h,key)=>h.events.filter(e=>e.e===key).length

// One gardener and one cook. A second reach made before the bean was
// picked must not sow the empty bed or take a second harvest.
let h=house()
const grab=h.point('row.0')
grab.thing.grabbed(grab)
const bean=packet(h,'row.0'),rye=packet(h,'row.3')
assert(h.game.table.use(bean,2))
assert.equal(grab.thing.act(grab),false)
assert(!h.game.table.use(bean,2))
assert(!h.report().rows[0].seed)
assert.equal(h.d.count('bean'),3)
assert(h.game.table.use(rye,1))
assert.equal(h.d.count('rye'),2)
assert.equal(count(h,'picked'),2)
assert.deepEqual(h.events.slice(-2).map(e=>e.player),[2,1])

// A guest slipped a different ingredient into the same tray slot. Never
// spend the replacement or accidentally advance a different board.
const reach=packet(h,'harvest',0)
h.d.give('apple');h.d.emit('picked',{key:'apple',n:1})
assert(!h.game.table.use(reach,2));assert.equal(h.d.count('apple'),1)
const a=packet(h,'harvest',2),b=packet(h,'harvest',2)
assert(h.game.table.use(a,1))
assert(!h.game.table.use(b,2))
assert.equal(h.d.count('bean'),2)
assert(h.tap('crocks.0','crock.onion'))
assert.deepEqual(h.report().board,['bean','onion'])

// Two simultaneous strokes on one piece make one cut. A stroke on
// another plant still stands. Changing season invalidates open grips.
const one=packet(h,'board'),two=packet(h,'board'),sow=packet(h,'row.1')
assert(h.game.table.use(one,2));assert(!h.game.table.use(two,1))
assert(h.game.table.use(sow,1))
assert.equal(h.report().cuts,1)
const before=packet(h,'pan')
h.journey.night();assert(!h.game.table.use(before,2))
assert(move(h,1,'board'));assert(move(h,2,'pan'))
assert.equal(h.report().next,'stir')
const raw=h.save();h.close()
assert(!h.game.table)
h=house(raw)
assert.equal(h.report().next,'stir')
assert(move(h,1,'pan'))
const final=packet(h,'pan')
assert(h.game.table.use(final,2))
assert(!h.game.table.use(final,1))
assert.equal(h.d.count('soup'),2)
assert.equal(count(h,'cooked'),1)
assert.equal(h.events.find(e=>e.e==='cooked').player,2)
assert(move(h,2,'invite'))
assert.deepEqual(h.events.find(e=>e.e==='invited').at,[8.99,1.96])
h.d.emit('welcomed',{id:'teresa'})
assert(move(h,1,'eat'))
assert.equal(h.d.count('soup'),1)

// One serving. Player 1 sets it before Teresa. Player 2 had the bowl
// in sight a moment ago, and then tries again with a fresh request.
const last=packet(h,'share'),mine=packet(h,'eat'),theirs=packet(h,'share')
assert(h.game.table.use(last,1))
assert(!h.game.table.use(mine,2))
assert(!h.game.table.use(theirs,2))
assert(!move(h,2,'share'));assert(!move(h,2,'eat'))
assert.equal(h.d.count('soup'),0);assert.equal(count(h,'served'),1)
assert.equal(count(h,'tasted'),1);assert.equal(count(h,'invited'),1)
assert.equal(h.report().shared,1)
assert.equal(h.report().guests.teresa,'soup')
assert.equal(h.events.find(e=>e.e==='served').player,1)
assert.equal(h.report().offered.key,'soup')
assert(move(h,1,'guest'));assert(!h.report().offered)
const unwrapped=packet(h,'parcel')
assert(h.game.table.use(unwrapped,2));assert(!h.game.table.use(unwrapped,1))
assert.equal(h.d.count('porcini'),1)

// Someone else really spent the last portion at Faggio. There is also
// bread on the shelf. A stale request must not eat the bread instead.
h.d.give('soup');h.frame()
const old=packet(h,'eat')
assert(h.d.take('soup'));h.d.give('bread')
assert(!h.game.table.use(old,1))
assert.equal(h.d.count('bread'),1)
h.d.emit('served',{by:'company',key:'soup',guests:['aldo']})
assert.equal(h.report().guests.aldo,'soup')
assert.equal(h.d.count('bread'),1)
const bread=packet(h,'eat')
let nested
h.d.on('tasted',()=>{nested=move(h,2,'eat')})
assert(h.game.table.use(bread,2));assert.equal(nested,false)
assert.equal(h.d.count('bread'),0);assert(!h.game.table.use(bread,1))

// A shared dipper. Two requests from the same level can't both claim
// the spring water. A refreshed request uses the water left in the can.
assert(move(h,1,'row.4'));assert(move(h,2,'row.5'))
h.d.give('water')
const left=packet(h,'row.4'),right=packet(h,'row.5')
assert(h.game.table.use(left,1));assert(!h.game.table.use(right,2))
assert(move(h,2,'row.5'));assert.equal(h.report().can,1)
assert.equal(h.d.count('water'),0)
assert.equal(count(h,'watered'),2)
const oldGame=h.game.table
assert.equal(oldGame.intent('ta.row.0',1),null)
assert.equal(oldGame.intent('not-a-hand'),null)
assert(!oldGame.use({...packet(h,'spoon'),slot:-1},2))
assert(!oldGame.use(packet(h,'spoon'),0))
assert(!oldGame.use({...packet(h,'spoon'),view:null},1))
h.close()
assert(!oldGame.use(last,1))
console.log('tableTogether: two players, one receipt per serving, independent harvests, handoff, reload, guest and bucket OK')

// The integrator can feed an already ray-tested second hand from the world.
// Test the same day, identity and range checks used by company, too.
{
 const c=house(),api=c.game.table
 const hit={...c.point('row.0'),distance:1.45,day:c.journey.now.day,player:2,intent:packet(c,'row.0')}
 assert(!api.cooperate({...hit,distance:2.76}))
 assert(!api.cooperate({...hit,day:99}))
 assert(!api.cooperate({...hit,thing:{...hit.thing}}))
 assert(!api.cooperate({...hit,player:1}))
 assert(!api.cooperate({...hit,distance:NaN}))
 assert(api.cooperate(hit))
 assert(!api.cooperate(hit))
 assert.equal(c.events[0].player,2)
 const add={...c.point('harvest','harvest.0'),distance:1.33,by:2}
 assert(!api.cooperate({...add,point:null}))
 assert(!api.cooperate({...add,point:{x:999,y:add.point.y,z:add.point.z}}))
 assert(!api.cooperate({...add,point:{x:add.point.x,y:Infinity,z:add.point.z}}))
 assert(!api.cooperate({...add,intent:packet(c,'harvest',0,true),stroke:false}))
 assert(api.cooperate(add))
 assert(c.tap('board'));assert(c.tap('pan'));assert(c.tap('pan'));assert(c.tap('pan'))
 assert.equal(c.d.count('soup'),2)
 assert(c.tap('eat'))
 const hand={...c.point('share'),distance:1.22,by:2,intent:packet(c,'share')}
 assert(api.cooperate(hand))
 assert(!api.cooperate(hand))
 assert(!c.tap('eat'))
 assert.equal(c.d.count('soup'),0)
 assert.equal(c.events.find(e=>e.e==='served').player,2)
 c.close()
 assert(!api.cooperate(hand))
}

// The second way to share is a stroke across the cloth. It sets a
// paid-for plate for a human, independent of guest visits and their gifts.
{
 let c=house()
 c.d.give('bread',2);c.frame()
 c.rub('share',115,4)
 const offer=c.events.find(e=>e.e==='served')
 assert.deepEqual([offer.human,offer.from,offer.to],[true,1,2])
 assert.equal(count(c,'invited'),0)
 assert(!move(c,2,'share',0,true))
 assert.equal(c.d.count('bread'),1)
 assert.equal(c.report().parcel.length,0)
 const text=c.save();c.close();c=house(text)
 assert(c.report().offered.human)
 const p=packet(c,'guest')
 assert(c.game.table.use(p,2))
 assert(!c.game.table.use(p,1))
 assert.equal(count(c,'tasted'),1)
 assert.equal(c.events[0].player,2)
 assert.equal(c.d.count('bread'),1)
 assert(!c.tap('guest'));assert.equal(c.d.count('bread'),1)
 assert(move(c,2,'pass'))
 assert.equal(c.d.count('bread'),0)
 assert(c.tap('guest'))
 assert(!c.report().offered)
 c.close()
}
console.log('tableTogether: delayed world-space hits, direct handoff to player two and back OK')

// Empty pantry to a shared supper. The house orders the two inputs from
// the very same last portion. Resolve again at the far place after loading
// the household twice, including one new attempt to take an empty plate.
{
 let c=house()
 assert(move(c,2,'row.3'));assert(move(c,1,'harvest',0))
 assert(move(c,2,'board'))
 for(const by of [1,2,1,2])assert(move(c,by,'pan'))
 assert.equal(c.d.count('bread'),2)
 assert(move(c,1,'eat'))
 const before=c.d.count('bread'),pass=packet(c,'share',0,true),take=packet(c,'eat')
 const first=c.game.table.use(pass,1),second=c.game.table.use(take,2)
 assert.deepEqual([before,first,second,c.d.count('bread')],[1,true,false,0])
 const served=c.events.find(e=>e.e==='served')
 assert.deepEqual(served,{e:'served',key:'bread',by:'table',kind:'human',human:true,from:1,to:2,items:['rye'],player:1})
 assert(!c.report().plate)
 const physical=c.report().offered
 let text=c.save();c.close();c=house(text)
 const afterReturn=c.report().offered
 assert.deepEqual(afterReturn,physical)
 assert.deepEqual([afterReturn.key,afterReturn.n,afterReturn.from,afterReturn.human],['bread',1,1,true])
 assert.equal(c.d.count('bread'),0);assert(!c.report().plate)
 assert(!c.game.table.use(pass,1));assert(!c.game.table.use(take,2))
 const receive=packet(c,'guest')
 assert(c.game.table.cooperate({...c.point('guest'),distance:1.23,player:2,intent:receive}))
 assert(!c.game.table.use(receive,1))
 assert.deepEqual(c.events,[{e:'tasted',by:'table',key:'bread',human:true,from:1,items:['rye'],player:2}])
 const tasted=c.events[0]
 text=c.save();c.close();c=house(text)
 assert(!move(c,2,'guest'))
 assert.equal(c.d.count('bread'),0)
 const {plate,offered,shared,eaten}=c.report()
 assert.deepEqual([plate,offered,shared,eaten],[null,null,1,2])
 console.log(JSON.stringify({before,first,second,served,afterReturn,tasted,final:{plate,offered,shared,eaten}}))
 c.close()
}

// Optional integration check once the guest part is present. Use its
// actual interpreter, avoiding any dependency on figures or a renderer.
if(process.argv.includes('--with-company')){
 const {makeLife}=await import('../src/day/companyLife.js')
 for(const early of [true,false]){
  const c=house(),{d,game,journey}=c
  const company=makeLife(d,journey,()=>game.store.plan,()=>{})
  company.wake()
  const off=['picked','cooked','stirred','watered','served','invited'].map(name=>d.on(name,e=>company.notice(name,e)))
  assert(c.tap('row.0'));assert(c.tap('harvest','harvest.0'));assert(c.tap('board'))
  for(let i=0;i<3;i++)assert(c.tap('pan'))
  assert(c.tap('invite'))
  const id=company.s.today.active[0],v=company.visit(id)
  assert.deepEqual(v.table,[8.99,1.96])
  assert(company.reached(id))
  if(early)assert(c.tap('share'))
  assert(company.welcome(id))
  assert.equal(c.report().guest,id)
  if(!early){
   c.rub('share',104,1)
   assert(!v.served)
   assert(move(c,2,'guest'))
   assert(c.tap('share'))
  }
  assert(v.served);assert.equal(v.ate,'soup')
  assert.equal(d.count('soup'),early?1:0)
  assert.deepEqual(c.report().familiar[id],['bean'])
  console.log({early,id,goal:v.goal,ate:v.ate,portions:d.count('soup')})
  off.forEach(f=>f());c.close()
 }
}

// Poured water has already left a vessel. A held winter bucket, on the
// other hand, draws from the common account once for three pours.
{
 const c=house(),p=c.handles.get('ta.row.1')
 assert(c.tap('row.1'))
 assert(!p.watered(.02,'coffee'));assert(!p.watered(0,'water'))
 assert(p.watered(.02,'melt'));assert(!p.watered(.01,'water'))
 assert.deepEqual([c.report().can,c.report().rain,count(c,'watered')],[0,1,1])
 c.close()
}
if(process.argv.includes('--with-winter')){
 const {work,positions}=await import('../src/day/winterWork.js')
 const c=house(),{game,d}=c,plan=game.store.plan,bucket={id:'bucket'}
 const winter=work(game,plan,positions(plan),{voice(){},targets:{}})
 try{
  assert(winter.actions.spring(bucket))
  assert.deepEqual([winter.s.bucket,d.count('water')],[3,3])
  assert(c.tap('row.1'));assert(c.tap('row.4'))
  const p=c.handles.get('ta.row.1')
  assert.equal(p.accepts(bucket),'pour')
  const pending=packet(c,'row.4')
  assert(p.accept(bucket));winter.tick()
  assert(!c.game.table.use(pending,2))
  assert(move(c,2,'row.4'));assert(move(c,1,'row.2'))
  assert.deepEqual([winter.s.bucket,d.count('water'),c.report().can],[2,2,0])
  assert(winter.actions.basin(bucket));winter.tick()
  assert.deepEqual([winter.s.bucket,d.count('water')],[1,1])
  assert(winter.actions.rack());assert.equal(winter.wood(),3)
  assert(move(c,2,'wood'));assert.equal(winter.wood(),2)
  assert(move(c,1,'wood'));assert.equal(winter.wood(),3)
  console.log('tableTogether: shared spring bucket, three garden pours, basin and reversible billet OK')
 }finally{winter.dispose();c.close()}
}

// Use path's actual plants and calendar. Supply its picked event and bag
// credit without constructing a forest or playing any recordings.
if(process.argv.includes('--with-path')){
 const {patches,stage,bears}=await import('../src/day/pathPlants.js')
 const c=house(),{d,journey}=c
 const found=new Set()
 for(let day=0;day<50;day++){
  for(const p of patches)if(!found.has(p.key)&&bears(p,stage(p,journey.now))){
   const key=p.key,n=p.kind==='apple'?2:1
   d.give(key,n);d.emit('picked',{key,n})
   assert.equal(c.report().tray[0],key)
   found.add(key)
  }
  if(found.size===new Set(patches.map(p=>p.key)).size)break
  journey.night()
 }
 assert.deepEqual(found,new Set(patches.map(p=>p.key)))
 assert(found.has('quince'))
 assert.equal(d.count('apple'),2)
 for(let i=0;i<found.size&&c.report().tray.indexOf('quince')>=6;i++)assert(move(c,1,'handle'))
 assert(move(c,2,'harvest',c.report().tray.indexOf('quince')))
 assert.equal(d.count('quince'),0)
 assert(move(c,1,'crocks.1',3));assert(move(c,1,'crocks.1',4))
 assert.deepEqual(c.report().board,['quince','honey','lemon'])
 for(const by of [2,2,1])assert(move(c,by,'board'))
 for(const by of [1,2,2])assert(move(c,by,'pan'))
 assert.equal(c.report().last.name,'Quince on the old terrace')
 assert.equal(d.count('jam'),2)
 console.log('tableTogether:',found.size,'seasonal trail ingredients, quince to jam OK')
 c.close()
}

// A house can also be loaded into a running store. It has the very
// same ingredients and day as before. A grip from that previous copy
// cannot chop a new apple, and the next grip can.
{
 const c=house()
 c.d.give('apple');c.frame()
 assert(c.tap('harvest','harvest.0'))
 c.save()
 const held=c.point('board')
 held.thing.grabbed(held)
 assert(c.game.store.load());c.frame()
 assert.equal(held.thing.act(held),false)
 assert.equal(c.report().cuts,0)
 assert(c.tap('board'));assert.equal(c.report().cuts,1)
 assert(c.game.store.load());c.frame();assert.equal(c.report().cuts,0)
 assert(c.tap('board'))
 for(let i=0;i<3;i++)assert(c.tap('pan'))
 assert.equal(c.d.count('jam'),2)
 let seen
 const off=c.d.on('served',()=>{seen=packet(c,'guest')})
 assert(c.tap('pass'));off()
 assert.deepEqual(seen,packet(c,'guest'))
 assert(c.game.table.use(seen,2))
 assert(!c.tap('guest'));assert.equal(c.d.count('jam'),1)
 c.close()
 console.log('tableTogether: open-book reload, interrupted grip and synchronous plate view OK')
}
