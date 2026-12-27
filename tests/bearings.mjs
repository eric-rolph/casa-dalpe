import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {brewNote,firstNotes,lampAt,towards} from '../src/day/bearings.js'
import {picture} from '../src/day/ink.js'
import {place} from '../src/places.js'

const things=new Map(),hands={get:id=>things.get(id)}
for(const id of ['coffee crate','moka base','moka jug','gas ring','coffee spoon','matches','canister','coffee cup 1','coffee cup 2'])
 things.set(id,{id,root:{position:new Vector3(things.size,1,4)}})
const g=hands.get,seat=(id,next)=>{g(id).peg=next?{seat:{host:{thing:g(next)}}}:null}
const c=g('coffee crate')
const r={pot:{water:0,coffee:0},jug:{ml:0},cups:[{ml:0,drunk:0},{ml:0,drunk:0}],ring:{lit:false},canister:2000,spoon:0,tin:250,matches:34}
c.report=()=>structuredClone(r)
const notes=[{id:'winter'}],game={daily:{hints:()=>[...notes]},road:{report:()=>({carried:true})},hands}
const pictures=new Set()
function next(name,object){
 const h=brewNote(hands),before=JSON.stringify(r)
 assert.equal(h?.sketch,name)
 if(name){
  assert.equal(firstNotes(game)[0].sketch,name)
  assert.ok(h.at.every(Number.isFinite))
  if(object)assert.deepEqual(h.at,g(object).root.position.toArray())
  const s=picture(name)
  assert.notEqual(s,picture('seed'));assert.doesNotMatch(s,/NaN|undefined|<text/)
  pictures.add(s)
 }
 assert.equal(JSON.stringify(r),before)
}
seat('gas ring','coffee crate')
seat('moka base','gas ring')
seat('moka jug','moka base')
c.held=true
assert.deepEqual(firstNotes(game).map(t=>t.id),['road','winter'])
assert.equal(firstNotes(game)[0].at[2],place('bench').z)
next(undefined)
hands.held=c
const road=firstNotes(game)[0]
const goal=(x,z,n=road,room='')=>towards({x,y:0,z,room},n,hands)
for(const [x,z,X,Z] of [[22,41.22,10,34.5],[4,31.5,9,26],[20,19,23,15.5],[17,11,9,6.5],[9,6.5,3,2]]){
 const [a,,b]=goal(x,z)
 assert.deepEqual([a,b],[X,Z])
}
assert.equal(goal(3,2),road.at)
const hang={id:'hang',at:[-5.95,.80,-2.865]}
assert.equal(goal(2.3,1.42,hang)[2],1.19)
things.set('hinge F.pass.door',{value:0})
assert.equal(goal(-1.87,-3.76,hang)[0],-3.23)
g('hinge F.pass.door').value=-1
assert.equal(goal(-1.87,-3.76,hang)[0],-4.45)
assert.equal(goal(-4.45,-3.74,hang,'F.up'),hang.at)
c.held=false;hands.held=null
next('unpack','moka jug')
g('gas ring').held=true;seat('gas ring',null);next('unpack')
g('gas ring').held=false;next('openPot','moka jug')
seat('moka jug',null)
next('water','canister')
r.canister=0;next(undefined)
r.canister=2000;g('canister').held=true;next('water','moka base')
g('canister').held=false;r.pot.water=150
for(let i=0;i<3;i++){
 next('grounds','coffee spoon')
 g('coffee spoon').held=true;next('grounds','moka base')
 g('coffee spoon').held=false;r.pot.coffee+=1/3
}
next('joinPot','moka jug')
g('moka jug').held=true;next('joinPot','moka base')
g('moka jug').held=false;seat('moka jug','moka base')
seat('moka base',null);next('unpack','moka base')
seat('moka base','gas ring');next('match','matches')
g('matches').held=true;next('match','gas ring')
g('matches').held=false;r.ring.lit=true
r.jug.ml=60;r.pot.water=85
next('steam','moka jug')
r.jug.ml=138;r.pot.water=3;r.pot.used=true
next('pour','moka base')
g('moka base').held=true;next('pour','coffee cup 1')
g('moka base').held=false;r.cups[0].ml=72
next('sip','coffee cup 1')
r.cups[0].ml=0;r.cups[0].drunk=72;r.drunk=true
next(undefined);assert.deepEqual(firstNotes(game),notes)
r.cups[1].ml=60;next('sip','coffee cup 2')
assert.equal(pictures.size,9)
assert.notEqual(picture('cot'),picture('lamp'))
{
 // Down in the house without the crate: the lamp first, then the rest, then the car.
 const crate={held:false},said=(o,ids)=>{
  const list=firstNotes({daily:{hints:()=>ids.map(id=>({id}))},road:{report:()=>o},hands:{get:id=>id==='coffee crate'?crate:null}})
  return [list.map(t=>t.id).join(),lampAt(list,false)]
 }
 assert.deepEqual(said({carried:false,firstDoor:''},['road','winter']),['road,winter',1])
 assert.deepEqual(said({carried:false,firstDoor:'F.up'},['road','winter']),['winter,road',0])
 assert.deepEqual(said({carried:false,firstDoor:'F.up'},['road']),['road',0])
 // On the way with it nothing changes.
 crate.held=true
 assert.deepEqual(said({carried:false,firstDoor:'F.up'},['road','winter']),['road,winter',1])
 assert.deepEqual([lampAt([{id:'road'},{id:'coffee'},{id:'table'}],false),lampAt([{id:'road'},{id:'coffee'},{id:'table'}],true),lampAt([],false)],[2,1,0])
}
console.log('Follow the full load to the bench. Unpack, brew, share and sip. Ten distinct sketches.')
