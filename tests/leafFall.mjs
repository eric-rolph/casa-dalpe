import assert from 'node:assert/strict'
import {beechLeaf} from '../src/beechLeaf.js'
import {fresh,climate,seasons} from '../src/life.js'
import {capacity,drift,panelState,passTime} from '../src/leafFall.js'

// A legacy charge always implies clean glass on that day.
const old={...fresh(),aligned:0}
assert.equal(panelState(old).leaves.length,0)
const s=fresh()
const first=structuredClone(panelState(s))
assert(first.leaves.length>0)
for(const hour of [0,1,2,2,1]){
 s.hour=hour;s.weather='Light rain'
 assert(!passTime(s))
 assert.deepEqual(panelState(s),first)
}
s.weather='';s.hour=3
assert(passTime(s))
assert.deepEqual(s.leafFall.leaves.slice(0,first.leaves.length),first.leaves)
assert.equal(s.leafFall.leaves.length,first.leaves.length+2)
const snap=JSON.parse(JSON.stringify(s))
assert(!passTime(snap))
assert.deepEqual(snap,s)

// Compare the same active time and weather with clear glass in all seasons.
function run(day,weather='Clear skies',dt=.05){
 const s={...fresh(),day,aligned:day,weather}
 const sky=climate(s),fall=panelState(s)
 for(let i=0;i<600/dt;i++)drift(s,sky,dt)
 return fall.leaves
}
const counts=[0,8,16,24].map(day=>run(day).length)
console.log('Ten minutes, clear skies',Object.fromEntries(seasons.map((season,i)=>[season,counts[i]])))
assert(counts[0]>counts[3]&&counts[3]>=counts[2]&&counts[2]>0&&counts[1]===0)
assert(run(0,'Light rain').length>counts[0])
assert.deepEqual(run(0),run(0,'Clear skies',1/60))

// Jumping the calendar must simulate intermediate nights exactly once.
for(const start of [0,6,15,23,30]){
 const s={...fresh(),day:start}
 panelState(s)
 const step=structuredClone(s)
 s.day+=12;s.hour=0
 passTime(s)
 for(let i=0;i<12;i++){
   step.day++;step.hour=0;passTime(step)
   const leaves=step.leafFall.leaves
   assert(leaves.length<=capacity)
   assert.equal(new Set(leaves.map(l=>l.id)).size,leaves.length)
   for(const l of leaves){
     assert(Math.abs(l.y)+.09*l.size<.697&&Math.abs(l.x)+.09*l.size<1.05)
   }
 }
 assert.deepEqual(step,s)
}
const full=fresh(),sky=climate(full)
for(let i=0;i<45000;i++)drift(full,sky,.1)
assert.equal(full.leafFall.leaves.length,capacity)
assert.equal(full.leafFall.progress,0)
for(let k=0;k<6;k++){
 const geo=beechLeaf(k)
 for(const {array} of Object.values(geo.attributes))assert(array.every(Number.isFinite))
 assert.equal(geo.boundingBox.min.z,0)
 assert(geo.boundingBox.max.z<.014)
 assert(geo.index.array.every(i=>i<geo.attributes.position.count))
}
console.log('PASS six leaf meshes, migration, rewind, reload, seasonal fall, rain, time jumps and cap')
