// Optional joint regression after hearth/table is merged. Use the real
// kitchen book and serving code with only the furniture footprints supplied.
import assert from 'node:assert/strict'
import {assembly} from './companyFixture.mjs'
import {tableLife} from '../src/day/tableLife.js'
import {ground} from '../src/site.js'

const a=assembly(),table=tableLife(a,()=>{}),d=a.daily
for(const [id,x,z,w,l,y] of [
 ['counter',8.08,1.06,2.6,1.023,ground(8.08,1.06)+.872],
 ['annex',8.99,1.96,.806,.599,ground(8.99,2.731)+.756],['stool',6.525,1.06,.49,.531,.95]
])a.walk.ways.add({box:[x-w/2,z-l/2,x+w/2,z+l/2],id,y,surface:'wood'})
async function rye(){
 d.give('rye');assert(table.add('rye'))
 for(let i=0;i<7&&!table.plate();i++)table.pan()
 assert.equal(table.plate().key,'bread')
 assert.equal(d.count('bread'),2)
 await a.flush()
}
await a.go('sheet');await a.walkIn();await a.go('hello.teresa')
assert.equal(table.s.guest,'teresa')
await rye()
const share={player:2,thing:a.hands.get('co.meal'),distance:1.32}
assert(a.company.cooperate(share));assert(!a.company.cooperate(share))
assert.equal(d.count('bread'),1);assert.equal(table.s.shared,1)
assert.equal(table.report().plate.n,1);assert.equal(table.s.guests.teresa,'bread')
await a.walkIn()
await a.night();await a.walkIn();await a.go('hello.teresa')
assert(table.withHand(2,'table',()=>table.dine(true)))
assert.equal(d.count('bread'),0)
await a.walkIn()
const w=a.rep().walkers[0]
assert.equal(w.goal,'table');assert(Math.abs(w.at[0]-8.7)<.01&&Math.abs(w.at[2]-2.731)<.01)
assert.equal(a.rep().today.visits.teresa.ate,'bread')
assert.equal(a.rep().people.teresa.meal,'bread')
assert(table.clear())
await a.go('bag');await a.walkIn()
assert.equal(table.s.guest,'')
await a.go('cup.teresa');await a.night();await a.walkIn();await a.go('hello.teresa')
await rye()
const before=a.rep()
assert(table.withHand(2,'table',()=>table.dine(true,true)))
assert.equal(table.s.offered.from,2)
assert.deepEqual(a.rep(),before)
assert(table.clear());assert(!table.clear())
assert.deepEqual(a.rep(),before)
assert.equal(d.count('bread'),1)
assert.deepEqual(a.log.filter(([k])=>k==='served').map(([,e])=>[e.by,e.player,!!e.human]),
 [['company',2,false],['table',2,false],['table',2,true]])
table.dispose();a.close()
console.log('Shared bread in both directions, a separate human serving and the journey pantry passed')
