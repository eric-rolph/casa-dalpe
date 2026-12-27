// Real water controls and second-hand arbitration, with only the hit ray
// and physical contact stubbed. The host can close a valve mid-gesture.
import * as T from 'three'
import assert from 'node:assert/strict'
import {gestures} from '../src/day/tandemHands.js'
import {work} from '../src/day/winterWork.js'
import {fixture} from './waterLineFixture.mjs'
const g=fixture({winterWork:work}),{game}=g
const camera=new T.PerspectiveCamera(52,1,.03,42)
let clear=true,contact=true,selected
const pair=gestures(game,camera,{blocks:()=>!clear,touches:()=>contact})
game.winter.report=g.line.report
game.hands.cast=(origin,dir)=>({thing:selected,distance:1,point:origin.clone().add(dir)})
function start(key){
 selected=g.get(key)
 assert(selected)
 selected.body.isEnabled=()=>true
 selected.body.translation=()=>selected.root.getWorldPosition(new T.Vector3())
 const at=selected.root.localToWorld(selected.box.getCenter(new T.Vector3()))
 camera.position.copy(at);camera.position.z+=1;camera.lookAt(at)
 pair.start('use',1)
 assert.equal(pair.report().target,'wl.'+key)
}
function finish(ok){
 for(let j=0;j<36;j++){pair.tick(1/60);pair.contact()}
 assert.equal(pair.report().last?.accepted,ok)
 assert.equal(pair.report().target,null)
}
start('gate');finish(true)
assert(g.line.report().drain)
assert.equal(g.receipts.at(-1).by,2)
start('gate');assert(g.press('gate'));finish(false)
assert(!g.line.report().drain)
assert.equal(g.receipts.length,2)
start('gate');clear=false;finish(false)
clear=true;start('gate');contact=false;finish(false)
contact=true
assert.equal(g.receipts.length,2)
assert(g.winter.actions.spring())
g.couple('inside')
start('inside.valve');finish(true)
assert.equal(g.receipts.at(-1).by,2)
start('inside.valve');assert(g.press('inside.valve'));finish(false)
assert.equal(g.receipts.at(-1).by,1)
g.close()
console.log('Drain and branch work in tandem. Obstruction, missed contact and stale valve turns have no effect.')
