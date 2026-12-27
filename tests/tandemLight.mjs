// Exercise the real daylight fields and exposure math with a CPU-only
// shadow configuration. No canvas, renderer, draw call or game startup.
import assert from 'node:assert/strict'
import {make as light} from '../src/daylight.js'
import {world,controls} from './tandemFixture.mjs'

const env=controls()
try{
 const h=world(),{game,host,step,join}=h
 game.renderer={shadowMap:{}}
 host(10,20)
 h.install(light)
 h.installTandem()
 step(2)
 const api=game.tandem,day=game.daylight
 function check(){
  const base=[...day.eye],share=day.find.share
  const guest=api.report().eye
  assert(guest.every(Number.isFinite))
  assert(guest[0]>0&&guest[2]>0&&guest[1]>=0&&guest[1]<=1)
  api.before(1);assert.deepEqual([...day.eye],base);api.after(1)
  api.before(2);assert.deepEqual([...day.eye],guest);api.after(2)
  assert.deepEqual([...day.eye],base)
  assert.equal(day.find.share,share)
  return guest
 }
 join(2.25,-2.9,[2.25,1.63,-5],0);step(14)
 assert.equal(day.eye[3],-1)
 const upper=check()
 assert(upper[3]>=0&&upper[1]>.9)
 assert(day.rooms()[upper[3]/7].up)
 assert(upper[0]>day.eye[0])
 h.key('ArrowRight');step(81);h.key('ArrowRight',false);step(12)
 const turned=check()
 assert.equal(turned[3],upper[3])
 assert(Math.abs(turned[0]-upper[0])>.0001)
 join(2.25,-2.9,[2.25,-.72,-5],-2.35);step(12)
 const below=check()
 assert(below[3]>=0&&below[3]!==upper[3]&&below[1]>.9)
 game.journey.drive();step(28)
 assert.equal(check()[3],below[3])
 host(-5,-5,0,0,-.75);join(10,20,[11,1,18]);step(16)
 assert(day.eye[3]>=0);assert.equal(check()[3],-1)
 h.close()
 console.log('tandemLight: separate eye adaptation on two floors, look direction, winter night and outside OK')
}finally{env.restore()}
