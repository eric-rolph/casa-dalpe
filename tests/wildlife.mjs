import assert from 'node:assert/strict'
import * as T from 'three'
import {songbirds} from '../src/songbirds.js'
import {roe} from '../src/roe.js'
import {fresh,climate} from '../src/life.js'

const game={scene:new T.Scene(),blocked:()=>false},s=fresh()
const birds=songbirds(game,s),deer=roe(game,s)
let t=0
function run(n,player,noise=0){
 const sky=climate(s)
 for(let i=0;i<n;i++){
  t+=1/60
  birds.tick(1/60,t,sky,player,noise)
  deer.tick(1/60,t,sky,player,noise)
 }
}
const far={x:20,z:42}
run(10,far)
const perch=birds.singers()[0]
assert(perch)
birds.sing(perch.id,1)
assert.equal(birds.report().birds[perch.id].state,'song')
run(6,perch,.45)
assert(birds.report().flushes>=1)
assert(!birds.singers().some(p=>p.id===perch.id))
const doe=deer.report()[0]
run(90,{x:doe.x+.7,z:doe.z+.1},.5)
assert(deer.report()[0].flights>0)
run(540,far)
for(const hour of [3,0]){
 const before=birds.report().birds
 s.hour=hour;run(1,far)
 const after=birds.report().birds
 assert(after.some(p=>p.state==='flight'))
 for(const p of after){
  const q=before[p.id]
  assert(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.45,'bird changed perch in a single frame')
 }
 run(450,far)
 if(hour===3){
   assert(!birds.singers().length)
   assert(birds.report().birds.every(b=>b.state==='roost'))
 }else assert(birds.singers().length>0)
}
for(s.day=0;s.day<32;s.day++){
 run(90,far)
 for(const a of [...deer.report(),...birds.report().birds])assert(Number.isFinite(a.x+a.z))
}
console.log('PASS approach, flight, return, seasonal poses on an open slope')
