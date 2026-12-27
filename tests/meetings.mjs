// The visitor emits the same public events as Company. Real hands, store,
// architecture, Rapier, pantry and snow run here. Company visits and the
// two-way gift are also replayed separately in the public callback tests.
import assert from 'node:assert/strict'
import {page,V} from './stub/hand.mjs'
import {names} from '../src/day/road.js'

const cases=['key','board','basket']
const labels=process.argv.slice(2)
for(const kind of (labels.length?labels:cases)){
 assert(cases.includes(kind))
 const a=await page(),{w,hands:h,run}=a,{daily:d}=w
 const see=()=>w.road.report().meeting
 const id={key:'teresa',board:'aldo',basket:'viola'}[kind]
 w.road.arrive();run(.42)
 assert(a.tap(a.middle(h.get(names[kind]))));run(.6)
 assert.equal(h.held?.id,names[kind])
 h.setDown();run(.47)
 d.emit('welcomed',{id:'tobia',player:1})
 assert(!see().person)
 d.emit('welcomed',{id,player:2})
 assert.equal(see().person,id)
 assert.equal(see().paired,false)
 if(kind==='key'){
  assert(!h.get('drawknife')&&!h.get('willow hamper'))
  const map=h.get('field key').root
  const share=()=>d.emit('shared',{id,key:'hazelnut',from:'guest',player:1})
  share();share()
  assert.equal(map.children.filter(o=>o.name==='The ninth line').length,1)
 }else if(kind==='basket'){
  const basket=h.get('willow hamper'),window='F.valley.eye'
  assert(basket&&!h.get('drawknife'))
  assert.equal(basket.root.children.filter(o=>o.visible).length,3)
  assert.equal(see().sill,true)
  a.go(-5.05,-5.74,-.75,a.middle(basket));run(.68)
  console.log('sill',basket.root.position.toArray(),h.aim()?.thing?.id)
  assert(basket.root.position.y>.26&&basket.root.position.y<.36)
  assert(a.take(basket),'the gift is reachable through the open sill')
  h.use();run(.32)
  assert.equal(d.count('porcini'),1)
  assert.equal(basket.root.children.filter(o=>o.visible).length,2)
  h.setDown();run(.7)
  assert(!see().sill)
  assert.equal(w.store.deed({by:1,do:'leaf',slot:window,leaf:'glass'}),true)
 }else{
  const tool=h.get('drawknife'),board=h.get('tool board')
  assert(tool&&!h.get('willow hamper'))
  const x=tool.root.position.x,z=tool.root.position.z
  a.go(x,z+1.12,undefined,a.middle(tool));run(.62)
  console.log('knife',tool.root.position.toArray(),h.aim()?.thing?.id)
  assert(a.take(tool),'the blade is on the table')
  const plank=h.get('loose board 1'),n=d.count('wood')
  const hit={thing:plank,point:a.middle(plank),distance:1}
  a.go(5.8,-1,undefined,hit.point);run(.4)
  h.use(hit);run(.44);h.use(hit)
  assert.equal(d.count('wood'),n+1,'a second pass cannot make a second bundle')
  a.go(23.62,51.38,undefined,a.middle(board));run(.52)
  const p=a.middle(board)
  assert(a.tap(p));run(.6)
  assert(!h.held,'the tool is down')
  assert(see().seated,'the blade rests in its outline')
  assert(tool.root.position.distanceTo(board.root.localToWorld(V(-.046,.0396,0)))<.001)
  assert(a.take(board),'the two are carried together');run(.5)
  assert(tool.root.position.distanceTo(board.root.localToWorld(V(-.046,.0396,0)))<.002)
  h.setDown();run(.72)
 }
 assert(see().paired)
 const kept=see()
 a.leave()
 const b=await page(a.box)
 b.run(.42)
 const r=b.w.road.report().meeting
 assert.deepEqual(r,kept)
 if(kind==='board'){
  assert.equal(b.hands.get('drawknife').peg?.id,'seat outline')
  assert.equal(b.hands.get('loose board 1').root.children.filter(m=>m.name==='Three fresh strokes').length,1)
 }else if(kind==='basket'){
  const t=b.hands.get('willow hamper')
  assert.equal(t.root.children.filter(o=>o.visible).length,2)
  for(let n=0;n<4;n++)t.act()
  b.w.daily.emit('welcomed',{id,player:1})
  assert.equal(b.w.daily.count('porcini'),3)
  assert.equal(b.w.road.report().meeting.mushrooms,0)
 }else assert(b.hands.get('field key').root.getObjectByName('The ninth line'))
 b.leave()
 console.log('PASS',kind,'meeting, consequences and return')
}
