import assert from 'node:assert/strict'
import * as T from 'three'
import {ground} from '../src/site.js'
import {seeds,crocks,dishes,food,resolve} from '../src/day/tableRecipes.js'
import {Batch,studio} from '../src/day/tableArt.js'
import {serving} from '../src/day/tableVessels.js'
import {sample} from '../src/day/tableProduce.js'
import {house} from './tableFixture.mjs'

let h=house()
const check=()=>{
 const names=new Set()
 let faces=0,calls=0,vertices=0,zero=0
 h.game.scene.updateMatrixWorld(true)
 h.game.scene.traverseVisible(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite),o.name)
  assert(!o.isLight)
  if(!o.isMesh)return
  assert(/^[\w. -]{1,40}$/.test(o.name)&&!names.has(o.name),o.name);names.add(o.name)
  const geo=o.geometry,{position:p,color:c,normal:n,uv:u}=geo.attributes
  for(const attr of [p,c,n,u])assert(attr.count===p.count&&attr.array.every(Number.isFinite),o.name)
  assert(u.array.every(k=>k>=0&&k<=1),o.name)
  assert(geo.index.array.every(i=>i>=0&&i<p.count),o.name)
  assert(geo.boundingSphere?.radius>0,o.name)
  const a=new T.Vector3(),b=new T.Vector3(),q=new T.Vector3(),ix=geo.index.array
  for(let j=0;j<ix.length;j+=3){
   a.fromBufferAttribute(p,ix[j]);b.fromBufferAttribute(p,ix[j+1]).sub(a);q.fromBufferAttribute(p,ix[j+2]).sub(a)
   if(b.cross(q).lengthSq()<1e-22)zero++
  }
  faces+=ix.length/3;calls++;vertices+=p.count
 })
 assert(faces<105000)
 return {faces,calls,vertices,zero}
}
// Warm-up may visit hidden tools, including an empty board.
h.game.scene.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry
 assert(g.attributes.position&&g.attributes.normal&&g.attributes.color&&g.attributes.uv&&g.index,o.name)
 assert(Number.isFinite(g.boundingSphere.radius),o.name)
})
const start=check()
const ways=h.game.walk.ways,at=h.report().at
assert.equal(h.d.hints()[0].id,'table')
assert.deepEqual(h.d.hints()[0].at,at['row.0'])
function hand(id,target,x,z){
 const on=ground(x,z),pos=new T.Vector3(x,on+1.58,z),q=new T.Vector3(...at[target])
 assert(!ways.blocked(x,on,z,.17),'approach '+target)
 assert(pos.distanceTo(q)<2.75,'reach '+target)
 const cast=new T.Raycaster(pos,q.clone().sub(pos).normalize(),.01,2.75)
 const supports=[]
 h.game.scene.traverseVisible(o=>{if(o.isMesh&&o.userData.solid)supports.push(o)})
 const stone=cast.intersectObjects(supports,false)[0]
 const hits=[]
 if(stone)hits.push([stone.distance,stone.object.name])
 for(const t of h.handles.values()){
  const pt=cast.ray.intersectBox(t.box.clone().applyMatrix4(t.root.matrixWorld),new T.Vector3())
  if(pt)hits.push([pos.distanceTo(pt),t.id,pt])
 }
 hits.sort((a,b)=>a[0]-b[0])
 assert.equal(hits[0]?.[1],'ta.'+id,'first contact at '+target+' got '+hits[0]?.[1])
 return hits[0][2]
}
// Sight and reach through the real support triangles. Cylinders have
// their conservative bounding boxes here. No renderer or Rapier required.
for(const name of ['pan','board','towel','spoon','eat','share','pass','wood','handle','shade','invite','parcel']){
 hand(name,name,at[name][0],-.18)
}
hand('guest','guest',8.99,2.78)
for(let i=0;i<12;i++){
 const name='crock.'+crocks[i]
 hand('crocks.'+Math.floor(i/6),name,at[name][0],-.18)
}
for(let i=0;i<6;i++){
 const id='row.'+i
 hand(id,id,at[id][0],0)
 hand('harvest','harvest.'+i,at['harvest.'+i][0],-.18)
}
hand('cover.0','cover.0',10.88,-2.1);hand('cover.1','cover.1',10.48,2.1)
hand('can','can',11.62,1.74)
for(let i=0;i<seeds.length;i++){
 const id='starts.'+Math.floor(i/6),point=hand(id,'seed.'+seeds[i],11.65,0)
 assert(h.handles.get('ta.'+id).act({point}));assert.equal(h.report().seed,seeds[i])
}
assert(ways.blocked(8.1,ground(8.1,.8),.8,.18))
assert(!ways.blocked(5.6,ground(5.6,2.4),2.4,.18))
assert(!ways.blocked(7,ground(7,4.5),4.5,.18))
assert.equal(start.zero,0);assert(start.calls<=20)
assert.equal(h.report().seed,'violet')
const stable=h.shadows.length
const old=h.report()
old.rows[0].seed='tomato';old.at.pan[0]=3;old.targets[0].size[0]=9
assert.equal(h.report().rows[0].seed,'bean')
assert.notEqual(h.report().at.pan[0],3)
assert.notEqual(h.report().targets[0].size[0],9)
h.frame();assert.equal(h.shadows.length,stable)
h.game.camera.position.set(18,5,22);h.frame()
const distant=check()
assert(distant.calls<=4&&distant.faces<12000)
h.game.camera.position.set(9,1.6,.13);h.frame()
assert.deepEqual(check(),start)

// No charge for a gesture interrupted before the knife, nor for work
// merely because the light moves. Both tap and stroke can end a cut.
h.rub('row.0',3,4);assert.equal(h.d.count('bean'),0)
h.rub('row.0',1,-103);assert.equal(h.d.count('bean'),3)
h.d.give('water',2)
h.tap('starts.0','seed.tomato')
for(const i of [0,1,4,5]){h.tap('row.'+i);h.rub('row.'+i,86,0)}
assert.equal(h.d.count('water'),0)
assert.equal(h.report().can,2)
h.tap('cover.0');h.tap('cover.1')
h.journey.night();h.journey.night();h.frame()
assert(h.report().rows.every(p=>p.phase==='ripe'))
h.tap('invite')
assert(h.report().invited&&h.report().cloth)
h.d.emit('welcomed',{id:'marta'})
h.tap('shade');assert(!h.report().cloth)
h.tap('shade')
h.d.give('wood');assert(h.tap('wood'));assert(h.report().smoke)
assert(h.tap('wood'));assert.equal(h.d.count('wood'),1)
assert(h.tap('wood'))
for(let j=0;j<5;j++)h.d.give(['tomato','aubergine','pepper','courgette','leek'][j])
h.frame()
const go=k=>{
 for(let i=0;i<8;i++){
  const pos=h.report().tray.indexOf(k)
  assert(pos>=0,k)
  if(pos<6)return h.tap('harvest','harvest.'+pos)
  assert(h.tap('handle'))
 }
 throw Error('basket did not turn to '+k)
}
assert(go('bean'));assert(go('tomato'))
h.rub('towel',110,0)
assert.equal(h.d.count('bean'),3);assert.equal(h.d.count('tomato'),1)
for(const k of ['tomato','aubergine','pepper','courgette'])assert(go(k))
assert(h.tap('crocks.0','crock.onion'));assert(h.tap('spoon'))
assert.equal(h.report().dish.page,39)
const full=check()
h.rub('board',4,5);assert.equal(h.report().cuts,0)
h.rub('board',0,90);assert.equal(h.report().cuts,1)
for(let j=0;j<4;j++)assert(h.tap('board'))
const cuts=check()
h.tap('pan');assert.equal(h.report().next,'turn')
check()
h.rub('pan',81,11)
assert.equal(h.d.count('skillet'),3)
assert(h.tap('share'));assert.equal(h.report().guests.marta,'skillet')
assert(h.tap('parcel'));assert(h.report().tray.length>6)
const shared=check()
assert.equal(full.zero+cuts.zero+shared.zero,0)
h.game.camera.position.set(18,5,22);h.frame()
const farCrops=check()
assert(farCrops.calls===4&&farCrops.faces<14000&&farCrops.zero===0)
h.game.camera.position.set(9,1.6,.13);h.frame()
const snapshot=h.save(),read=h.report()
const removed=[]
h.game.scene.traverse(o=>{if(o.isMesh){o.geometry.addEventListener('dispose',()=>removed.push(o.name))}})
h.close();assert(removed.length>=shared.calls)
h=house(snapshot)
assert.deepEqual(h.report(),read)
h.part.refresh({do:'upper'},h.game.store.plan)
assert.deepEqual(h.report(),read)
assert(h.tap('eat'))
assert(h.tap('share'))
assert.equal(h.d.count('skillet'),0)
h.close()
assert(!ways.blocked(8.1,ground(8.1,.8),.8,.18))
console.log('tableScene: measured approaches, 18 seeds, 12 crocks, five ingredients, two bowls, reload and disposal OK')
console.log({start,distant,full,cuts,shared,farCrops})

// Real motions from a grip and from taps. A held stroke can cross a
// joint once. The placement after it must agree with a fresh load.
h=house()
const item=name=>h.game.scene.getObjectByName('ta.'+name)
assert(h.tap('row.3'));assert(h.tap('harvest','harvest.0'))
assert.match(h.d.hints()[0].label,/rye/)
const grain=item('board.food').geometry.index.count
h.rub('board',112,0)
assert(item('pestle').visible)
assert.notEqual(grain,item('board.food').geometry.index.count)
assert.equal(h.report().next,'knead')
assert(h.tap('pan'));assert(item('rolling').visible)
assert(h.tap('pan'));assert(h.tap('pan'));assert(h.tap('pan'))
assert(h.tap('eat'));assert.equal(h.d.count('bread'),1)
const p=item('place'),world=()=>p.getWorldPosition(new T.Vector3())
h.rub('share',101,0)
const a=world()
assert(a.z<.9&&h.report().offered.human)
h.frame(.08)
const b=world()
assert(b.z>a.z&&b.z<1.96&&b.y>h.report().at.guest[1])
h.frame(1)
const q=world()
assert(Math.abs(q.z-1.96)<.001&&Math.abs(q.x-8.99)<.001)
assert(!item('pestle').visible&&item('second').visible)
assert(h.tap('guest'));assert(!h.report().offered)
assert(h.tap('crocks.1','crock.milk'));assert(h.tap('board'))
assert(item('measure').visible);assert(!item('pestle').visible)
h.close()

// An actual close study, cut and uncut, for every kind in the pantry.
// This also forces eviction and reuse of the small camp mesh cache.
{
 const art=studio({hands:{}},new T.Group())
 const measure=(b,key)=>{
  const g=b.finish(),bounds=g.boundingSphere
  assert(bounds.radius>0&&bounds.radius<.45,key)
  for(const {array} of Object.values(g.attributes))assert(array.every(Number.isFinite),key)
  assert(g.index.array.every(i=>i<g.attributes.position.count),key)
  const n=g.index.count/3;g.dispose()
  return n
 }
 let largest=0
 for(const key of Object.keys(food)){
  const b=new Batch()
  sample(b,key,0,0,0,.15)
  measure(b,key)
  for(const cut of [false,true]){
   const k=new Batch();art.piece(k,key,0,0,0,.116,cut)
   largest=Math.max(largest,measure(k,key))
  }
 }
 for(const dish of dishes){
  const k=new Batch()
  serving(k,resolve(dish.items),.054,.092);measure(k,dish.name)
 }
 art.dispose()
 console.log('tableScene:',Object.keys(food).length,'fresh and prepared ingredients,',dishes.length,'plates. Largest piece',largest,'triangles')
}
