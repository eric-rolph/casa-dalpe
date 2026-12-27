// Integration with the actual optional makers. No app, renderer or network.
import assert from 'node:assert/strict'
import {Group} from 'three'
import {ground} from '../src/site.js'
import {assembly} from './companyFixture.mjs'
import {build,refresh,hinge,walker,travel,arrive,gone} from './companyHomeFixture.mjs'
import {workshop} from '../src/day/dwellingWork.js'
import {fittings} from '../src/day/dwellingFinish.js'
import {shop} from '../src/day/dwellingCraft.js'
import {tableLife} from '../src/day/tableLife.js'

async function household(room,options={}){
 let game
 const a=assembly(null,async g=>{game=g;return {root:new Group(),tick(){},dispose(){}}})
 await a.go('sheet');await a.walkIn()
 const d=game.daily
 const kitchen=game.table=tableLife(game,()=>{})
 const builder=game.dwelling=workshop(game)
 const mat=shop(game),f=fittings(game,mat)
 const p=build(game.store,room,options)
 const w=a.walk.ways;w.follow(p);f.refresh(p)
 // Actual shapes of the kitchen counter, guest's annex and stool.
 for(const [id,x,z,width,depth,y] of [
  ['counter',8.08,1.06,2.6,1.023,ground(8.08,1.06)+.872],
  ['annex',8.99,1.96,.806,.599,ground(8.99,2.731)+.756],['stool',6.525,1.06,.49,.531,.95]
 ])w.add({box:[x-width/2,z-depth/2,x+width/2,z+depth/2],id,y,surface:'wood'})
 await refresh(a)
 assert(builder.report().homes[p.site.home].finished)
 const outer=room[0]==='F'?hinge(a,'F.pass.door',-1.59):null
 const inner=room[0]==='S'?hinge(a,'S.in.door',1.58):null
 assert(a.rep().supper,'no site for '+room)
 assert.equal(a.rep().supper.room,(options.plank||room).slice(2))
 if(options.plank)assert(a.rep().supper.reuse)
 await a.go('hello.teresa')
 assert.equal(builder.help(),'teresa')
 assert.equal(kitchen.s.guest,'teresa')
 const close=()=>{
  outer?.off();inner?.off();kitchen.dispose();builder.dispose();f.dispose();mat.dispose();a.close()
 }
 return {a,d,builder,kitchen,close}
}
async function rye(a,d,t){
 d.give('rye');assert(t.add('rye'))
 for(let j=0;j<7&&!t.plate();j++)t.pan()
 assert.equal(t.report().plate.key,'bread')
 await a.flush()
}

{
 const {a,d,builder,kitchen:k,close}=await household('S.view',{plank:'S.hill'})
 await rye(a,d,k)
 d.give('soup');d.emit('cooked',{key:'soup'})
 await a.go('cover')
 assert.equal(a.rep().today.setting.dish,'bread')
 d.emit('heated',{home:'sole'})
 d.emit('watered',{id:'spring'})
 d.emit('built',{kind:'lining',home:'sole'})
 const inside=travel(a,arrive)
 assert.equal(inside.at(-1).room,'S.hill')
 assert.equal(walker(a).goal,'supper')
 assert(!a.rep().today.visits.teresa.yield)
 const paid=a.hands.get('co.meal')
 assert(a.company.cooperate({player:2,thing:paid,distance:1.08}))
 assert(!a.company.cooperate({player:2,thing:paid,distance:1.08}))
 await a.flush()
 assert.equal(d.count('bread'),1)
 assert.equal(d.count('soup'),1)
 assert.equal(k.report().plate.n,1)
 assert.equal(k.s.guests.teresa,'bread')
 assert.equal(k.s.shared,1)
 const before=a.rep()
 assert(k.withHand(2,'table',()=>k.dine(true,true)))
 assert.equal(k.s.offered.from,2)
 assert(k.clear())
 assert.deepEqual(a.rep(),before)
 await a.go('twine');await a.go('finish')
 assert.equal(d.count('wood'),1)
 await a.go('satchel')
 assert(!builder.help())
 travel(a,gone)
 assert.equal(k.s.guest,'')
 assert(!builder.help())
 assert.deepEqual(a.log.filter(([n])=>n==='served').map(([,e])=>[e.by,e.player,!!e.human]),[
  ['company',2,false],['table',2,true]])
 close()
}
{
 const {a,d,kitchen:k,close}=await household('S.hill',{plank:'S.view'})
 await rye(a,d,k)
 assert(k.dine(true))
 travel(a,arrive)
 assert.equal(walker(a).goal,'table')
 assert.equal(d.count('bread'),1)
 assert.equal(k.s.offered.for,'teresa')
 await a.go('cover')
 const inside=travel(a,arrive)
 assert(inside.some(p=>p.floor==='S.in.door'))
 assert.equal(inside.at(-1).room,'S.view')
 assert(!a.hands.get('co.meal'))
 assert.equal(walker(a).action,'eat')
 assert(k.clear())
 await a.go('nuts');await a.go('finish')
 assert.equal(k.s.shared,1)
 assert.equal(d.count('bread'),1)
 assert.equal(d.count('hazelnut'),1)
 assert.equal(a.rep().people.teresa.meal,'bread')
 assert.equal(a.log.filter(([e])=>e==='served').length,1)
 await a.go('satchel');travel(a,gone)
 close()
}
for(const room of ['S.hill','F.up','S.view']){
 const {a,close}=await household(room,{stairs:true})
 const count=a.walk.ways.fixtures.filter(q=>q.id.startsWith('dw.stair.')).length
 assert(count>5)
 await a.go('place')
 const trace=travel(a,arrive)
 assert.equal(trace.at(-1).room,room)
 assert(!trace.some(p=>p.floor.startsWith('dw.stair.')||p.floor.startsWith('dw.bed.')))
 await a.go('satchel')
 travel(a,gone)
 close()
}
console.log('Finished dwellings, actual bed and stair fixtures, two reused planks, pantry, paid dish and separate human serving passed')
