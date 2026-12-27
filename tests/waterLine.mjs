import assert from 'node:assert/strict'
import {fixture} from './waterLineFixture.mjs'

const reload=g=>{
 const memory=g.save()
 g.close()
 return fixture({memory})
}
const count=(g,what)=>g.receipts.filter(d=>d.end===what).length
const water=g=>g.life.count('water')
const status=(g,name)=>g.line.report().outlets.find(r=>r.kind===name)
const end=(g,k)=>g.store.plan.site.water.ends.find(e=>e.kind===k)

// The gate actually rises with the hand. There is no timer and rubbing
// back across a committed grip does not operate the same gate twice.
{
 let g=fixture()
 const y=g.get('gate').root.position.y
 const a=g.rub('gate',0,-19)
 a.move();assert(g.get('gate').root.position.y>y)
 assert(!g.line.report().drain)
 a.move();a.move();a.move();a.release()
 assert.equal(g.receipts.length,1)
 assert.equal(g.receipts[0].drain,true)
 g=reload(g);assert(g.line.report().drain)
 assert.equal(g.press('pin'),false)
 assert(g.press('gate',2));assert.equal(g.receipts[0].by,2)
 assert(!g.line.report().drain)
 const oldGrip=g.grab('gate',2)
 assert(g.press('gate'));assert(!oldGrip.thing.act(oldGrip))
 assert(g.line.report().drain);g.close()
}

// Pre-turn the unoccupied socket with an empty hand. The matching
// winding then pushes home in a single touch.
{
 const g=fixture(),arm=g.rub('tap.join',26,0)
 arm.move();arm.move();arm.release();g.frame(36)
 assert.equal(g.receipts.length,0)
 assert.equal(g.get('tap.join').root.rotation.z,0)
 assert(g.press('rack'))
 assert.equal(g.get('tap.join').accepts(g.hands.held),'place')
 assert(g.offer('tap.join'));assert.equal(g.receipts.length,1)
 g.close()
}

// The found spring remains useful without a basin connection. Five rolls,
// one travelling end. Set it down, save halfway and take it up again.
{
 let g=fixture()
 g.hands.ready=false;assert(!g.press('rack'));g.hands.ready=true
 assert(g.press('rack'));assert(g.line.report().carried)
 const first=g.hands.held
 assert.equal(first.grip,'bail')
 g.release([1.27,.1,-2.4])
 g=reload(g)
 assert(g.get('coil'));assert(!g.hands.held)
 assert.deepEqual(g.get('coil').root.position.toArray(),[1.27,.1,-2.4])
 assert(g.press('rack'));assert(!g.get('coil'));assert(!g.store.thing('wl.coil'))
 assert(g.press('rack'));assert(g.offer('rack'));assert(!g.get('coil'))
 assert(g.press('rack'))
 const traveller=g.hands.held,port=g.get('trunk.join')
 assert(!port.accept(first));assert(!port.accept({...traveller}))
 assert(g.offer('trunk.join'))
 const real=g.store.deed
 let calls=0
 g.store.deed=()=>{calls++;return 'hose'}
 assert(!g.offer('trunk.join'));assert.equal(calls,1)
 assert.equal(g.hands.held,traveller);assert(!g.receipts.length)
 assert(g.store.thing('wl.coil'));g.store.deed=real
 assert(g.offer('trunk.join'));assert.equal(count(g,'trunk'),1)
 assert(!port.accept(traveller));assert(!g.line.report().original)
 assert.equal(g.receipts[0].from,'wl.coil')
 assert(!g.press('trunk.draw'));assert(!water(g))
 g.s.source=true;g.frame(4)
 assert(g.line.report().running)
 assert.deepEqual(g.events.filter(([e])=>e==='watered'),[['watered',{id:'trunk'}]])
 const valve=g.get('trunk.valve'),roll=g.get('trunk.join'),p=g.grab('trunk.valve',2)
 const v=g.rub('trunk.valve',18,2)
 v.move();v.move();v.move();v.release()
 assert.equal(count(g,'trunk'),2);assert(!end(g,'trunk').runs)
 assert.equal(g.get('trunk.valve'),valve);assert(!p.thing.act(p))
 assert(g.press('trunk.valve',2));assert.equal(g.receipts.at(-1).by,2)
 assert(end(g,'trunk').runs);assert(!water(g))
 assert(g.press('trunk.join'));assert(!end(g,'trunk').runs)
 const before=g.receipts.length
 assert(g.press('trunk.join'));assert.equal(g.receipts.length,before)
 assert(g.press('trunk.join'));assert.equal(g.receipts.length,before+1)
 assert(g.line.report().carried);assert(!roll.act())
 assert(!end(g,'trunk'))
 g.couple('inside')
 for(const k of ['tap','tub','barrel','trunk'])g.couple(k)
 assert(!g.get('vat.join'));assert(!g.press('rack'))
 assert.equal(g.line.report().available,0)
 const prior=g.store.plan.site.water
 g=reload(g)
 assert.deepEqual(g.store.plan.site.water,prior)
 assert(g.press('tub.join'));assert(g.press('tub.join'))
 g.couple('vat')
 assert(g.get('vat.draw'));assert(!g.get('tub.join'))
 assert.equal(g.store.plan.site.water.ends.length,5)
 assert.equal(g.store.plan.site.things.filter(t=>t.thing==='tub').length,1)
 g=reload(g)
 assert(g.get('vat.join'));assert(g.get('vat.valve'))
 assert(g.press('vat.valve'));assert(status(g,'tub').running)
 assert(g.press('vat.draw'));assert.equal(water(g),1)
 g.close();assert(!valve.act())
}

// Existing repaired tap. Block a blind lift, disconnect the winter hose
// and only lift after water can be drawn somewhere else.
{
 let g=fixture()
 const e=end(g,'old-tap')
 assert.equal(g.store.deed({do:'water',by:1,end:e.kind,at:e.at,runs:true},{month:g.journey.now.month}),true)
 g.s.source=true
 assert(!g.press('pin'))
 g.couple('inside');assert(end(g,e.kind))
 assert(!g.press('pin'));assert(g.press('inside.valve'))
 g.s.line=true;assert(!g.press('pin'))
 g.s.line=false
 const n=g.receipts.length
 assert(g.press('pin'));assert.equal(g.receipts.length,n)
 assert(g.press('pin'));assert(!end(g,e.kind));assert(g.receipts.at(-1).gone)
 g=reload(g);assert(g.line.report().running);assert(!g.line.report().original)
 g.s.source=false;assert(!g.press('pin'))
 g.s.source=true;assert(g.press('pin'))
 assert(end(g,e.kind).runs);assert.deepEqual(end(g,e.kind).at,e.at)
 assert.equal(water(g),0);g.close()
}

// A single spout chooses one recipient even over a parked bucket. Using
// a full can, a full cart or another person's stale grip never adds water.
{
 const g=fixture()
 g.s.source=true;g.couple('tap');assert(g.press('tap.valve'))
 assert.equal(g.fills.length,0)
 const t=g.get('tap.draw'),at=t.root.getWorldPosition(t.root.position.clone())
 g.bucket.root.position.set(at.x,at.y-.702,at.z)
 assert(g.press('tap.draw'))
 assert.equal(water(g),3);assert.equal(g.fills.length,1)
 assert(!g.press('tap.draw'));assert.equal(water(g),3)
 assert(g.life.take('water',2));assert(g.press('tap.draw'));assert.equal(water(g),3)
 assert(g.offer('tap.draw',g.can));assert.equal(g.can.n,2000)
 assert.equal(water(g),3);g.release()
 assert(g.offer('tap.draw',g.cart));assert.equal(g.cart.n,6)
 assert(!g.offer('tap.draw'));assert.equal(water(g),3);g.release()
 g.bucket.root.rotation.x=1.5
 const tap=g.grab('tap.draw')
 assert(t.act(tap));assert(!t.act(tap));assert.equal(water(g),4)
 assert(!t.accepts({id:'broom'}));assert(!t.accept(g.bucket))
 g.s.source=false;assert(!g.press('tap.draw'))
 g.s.source=true;const fill=g.game.winter.fillAt
 g.game.winter.fillAt=null;assert(!g.press('tap.draw'));assert.equal(water(g),4)
 g.game.winter.fillAt=(held,ctx)=>{assert(!g.press('tap.draw'));return fill(held,ctx)}
 assert(g.press('tap.draw'));assert.equal(water(g),5);g.close()
}

// One rainy barrel, two people. One rain dip per day survives feeding,
// disconnection, reconnection and a cold reload. Snow is not water.
{
 let g=fixture()
 g.couple('barrel');g.sky.rain=.83;g.sky.snow=.2;g.frame()
 assert(!status(g,'barrel').rain)
 g.sky.snow=0;g.frame();assert(status(g,'barrel').rain)
 assert(!g.get('barrel.bung').accepts(g.bucket))
 const a=g.grab('barrel.draw'),b=g.grab('barrel.bung',2)
 assert(b.thing.act(b));assert(!a.thing.act(a))
 assert(!g.press('barrel.draw'));assert.equal(water(g),1)
 assert.equal(g.events.filter(([name])=>name==='drew').length,1)
 g=reload(g);g.sky.rain=1;g.frame()
 assert(!g.press('barrel.bung'))
 assert(g.press('barrel.join'));assert(g.press('barrel.join'))
 g.couple('barrel')
 assert(!g.press('barrel.draw'))
 g.journey.night();g.frame();assert(status(g,'barrel').rain)
 g=reload(g);assert(g.press('barrel.draw'));assert.equal(water(g),2)
 assert(!g.press('barrel.bung'))
 g.couple('vat');g.sky.rain=1;g.frame()
 assert(!status(g,'tub').outside);assert(!g.press('vat.draw'))
 g.close()
}

console.log('Water line hand routes passed, including shared stock, cold saves and two-person contention.')
