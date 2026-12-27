import assert from 'node:assert/strict'
import {page,V} from './stub/hand.mjs'
import {names} from '../src/day/road.js'
import {parked} from '../src/day/roadArt.js'

const a=await page(),{w,hands,walk,run}=a
assert.equal(w.road.arrive(),true)
run(1)
const choices=Object.entries(names)
let first=true
for(const [key,id] of choices){
 const t=hands.get(id),p=a.middle(t),[u,v]=a.on(p)
 console.log(id,p.toArray().map(n=>+n.toFixed(2)),Math.round(u),Math.round(v))
 assert.ok(u>0&&u<a.W&&v>0&&v<a.H,'visible from the opening')
 assert.ok(a.tap(p),'a tap finds '+id)
 run(.45)
 assert.equal(hands.held?.id,id)
 assert.equal(w.road.report().first,'key')
 assert.ok(w.road.report().found.includes(key))
 assert.equal(w.store.plan.site.begin,'key')
 assert.equal(w.store.deeds.filter(d=>d.what==='begin').length,1)
 if(first){first=false;assert.equal(w.road.arrive(),false)}
 hands.setDown();run(.48)
}
const door=hands.get('car door')
assert.ok(door.value>1.2)
const d=door.root.localToWorld(V(-.87,-.09,.045))
a.face(d);run(.05)
assert.ok(a.tap(d));run(2.5)
assert.ok(Math.abs(door.value)<.05,'the latch closes')
const before=door.value,saved=JSON.parse(a.leave())
console.log('Door at pagehide',before,saved.things['car door']?.keep?.v)
assert.ok(Math.abs(saved.things['car door'].keep.v-before)<.002)
assert.ok(saved.walk&&saved.books.arrival.first==='key')
assert.equal(saved.books.arrival.found.length,3)
const b=await page(a.box)
b.run(.4)
assert.equal(b.w.road.arrive(),false)
assert.equal(b.w.road.report().first,'key')
assert.ok(Math.abs(b.w.road.report().door)<.05)
assert.ok(Math.hypot(b.walk.data.x-parked.x,b.walk.data.z-parked.z)<4)
assert.equal(b.w.journey.now.day,1)
assert.equal(b.w.store.plan.site.begin,'key')
b.leave()
// Old saves may have only the arrival book or only the site record.
for(const [kind,id] of choices.slice(1)){
 const expected=kind==='board'?'tools':kind
 const p=await page()
 p.w.road.arrive();p.run(.32)
 assert.ok(p.tap(p.middle(p.hands.get(id))));p.run(.6)
 assert.equal(p.w.store.plan.site.begin,expected)
 const old=JSON.parse(p.leave()),slot='casa-dalpe.journey.1'
 const earlier=structuredClone(old)
 earlier.deeds=old.deeds.filter(d=>d.what!=='begin')
 const partial=structuredClone(old)
 delete partial.books.arrival
 for(const draft of [earlier,partial]){
  p.box.setItem(slot,JSON.stringify(draft))
  const again=await page(p.box)
  assert.equal(again.w.store.plan.site.begin,expected)
  assert.equal(again.w.road.report().first,kind)
  assert(again.w.road.report().found.includes(kind))
  assert.equal(again.w.store.deeds.filter(d=>d.what==='begin').length,1)
  again.leave()
 }
}
console.log('The three choices, car door, first memory and interrupted return hold')
