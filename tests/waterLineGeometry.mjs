import assert from 'node:assert/strict'
import * as T from 'three'
import {ground} from '../src/site.js'
import {PERSON} from '../src/surfaces.js'
import {shared} from '../src/ware.js'
import {fixture,reach} from './waterLineFixture.mjs'

function inspect(g){
 const names=new Set(),materials=new Set()
 let triangles=0
 g.scene.traverse(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite),o.name)
  assert(!o.isLight)
  if(!o.isMesh)return
  assert.match(o.name,/^wl\.[a-zA-Z0-9 ._-]{1,37}$/)
  assert(!names.has(o.name),o.name)
  names.add(o.name);materials.add(o.material)
  const a=o.geometry.attributes
  for(const b of Object.values(a))assert(b.array.every(Number.isFinite),o.name)
  if(o.geometry.index)assert(o.geometry.index.array.every(i=>i<a.position.count),o.name)
  triangles+=(o.geometry.index?.count??a.position.count)/3
 })
 assert(names.size<60);assert(triangles<48000);assert(materials.size<=6)
 return {meshes:names.size,triangles,materials:materials.size}
}
const V=(...p)=>new T.Vector3(...p)
const near=(a,b)=>assert(Math.abs(a-b)<.001,a+' vs '+b)
const node=(g,name)=>g.scene.getObjectByName('wl.'+name)
const world=(g,name)=>node(g,name).getWorldPosition(V())
const rain=m=>{
 const shader={vertexShader:'',fragmentShader:'',uniforms:{}}
 m.material.onBeforeCompile(shader)
 return shader.uniforms.rain.value
}
const sky={rain:.7,snow:0},g=fixture({sky}),before=shared.rain.value
const fresh=inspect(g)
let checked=reach(g)
assert(g.press('gate'));g.frame(40)
assert(node(g,'runoff').visible&&!node(g,'sluice').visible)
near(g.get('gate').p.y,g.get('gate').root.getWorldPosition(V()).y)
assert(g.press('gate'));g.frame()
assert(!node(g,'runoff').visible&&node(g,'sluice').visible)

// Walk the flexible end through the surveyed bend. The sleeve springs
// into the twist before the second touch seats it on the rising pipe.
assert(g.press('rack'))
const roll=g.hands.held.root,fall=node(g,'fall'),tail=node(g,'tail')
roll.position.set(-9,ground(-9,6)+.93,6)
g.frame()
assert(fall.visible&&tail.visible)
const paid=fall.geometry.drawRange.count
roll.position.set(-3.1,ground(-3.1,2.6)+.88,2.6);g.frame()
assert(fall.geometry.drawRange.count>paid)
const inside=g.get('inside.join')
roll.position.set(1.36,1.12,-4.46);g.frame()
assert(!tail.visible)
assert(g.offer('inside.join'));g.frame(32)
assert(tail.visible);near(inside.root.rotation.z,0)
inspect(g)
const vertices=tail.geometry.attributes.position
const first=V(),last=V()
for(let i=0;i<6;i++){
 first.add(V().fromBufferAttribute(vertices,i))
 last.add(V().fromBufferAttribute(vertices,vertices.count-1-i))
}
const socket=inside.root.localToWorld(V(0,0,.052))
assert(first.multiplyScalar(1/6).distanceTo(socket)<.001)
assert(last.multiplyScalar(1/6).distanceTo(roll.position)<.23)
roll.position.set(-.5,.65,-4.46);g.frame()
assert(!tail.visible,'the free end stops at a wall')
roll.position.set(1.36,1.12,-4.46);g.frame()
assert(g.offer('inside.join'));assert(!node(g,'tail'));assert(!node(g,'fall'))
for(const kind of ['tap','tub','trunk','barrel'])g.couple(kind)
const finished=inspect(g)
checked+=reach(g)
for(const [x,z] of [[-.72,-3.5],[1.15,-4.65],[1.15,-5.04],[4.44,1.18]]){
 const y=g.ways.stand(x,0,z).y
 assert(!g.ways.blocked(x,y,z,PERSON.radius),'clear passage '+[x,z])
}
g.s.source=true
for(const k of ['inside','tap','tub','barrel'])assert(g.press(k+'.valve'))
g.frame(50)
checked+=reach(g)
for(const e of g.store.plan.site.water.ends){
 const root=node(g,e.kind)
 assert.deepEqual([root.position.x,root.position.z],e.at)
 const t=g.get(e.kind+'.valve')
 assert(t.q.angleTo(t.root.getWorldQuaternion(new T.Quaternion()))<.003)
 assert(node(g,e.kind+'.flow').visible)
}
near(world(g,'inside').y,0)
near(world(g,'tub.pool').y,ground(...g.store.plan.site.things.find(t=>t.thing==='tub').at)+.506)
near(rain(node(g,'trunk frame')),.7);near(rain(node(g,'inside frame')),0)
assert.equal(shared.rain.value,before)
sky.rain=0;sky.snow=.8;g.frame(2)
assert(node(g,'trunk.ice').visible);assert(!node(g,'inside.ice'))
assert(!node(g,'runoff').visible&&!node(g,'sluice').visible)
sky.snow=0;g.s.source=false;g.frame(2)
assert(!node(g,'trunk.ice').visible&&!node(g,'trunk.flow').visible)
const serial=g.store.text();g.frame(75);assert.equal(g.store.text(),serial)

// A plan edit made by another system moves the outlet, keeps other handles
// alive and disposes only the retired geometry. Reject a stale hand.
const retained=g.get('inside.join'),was=g.grab('barrel.valve',2),where=[7.74,-2.013]
const beforeMove=node(g,'barrel frame')
let disposed=0
beforeMove.geometry.addEventListener('dispose',()=>disposed++)
assert.equal(g.store.deed({do:'water',by:1,end:'barrel',at:where,runs:false},{month:g.journey.now.month}),true)
g.frame(50)
assert.equal(disposed,1);assert.equal(g.get('inside.join'),retained);assert(!was.thing.act(was))
assert.deepEqual(node(g,'barrel').position.toArray(),[where[0],ground(...where),where[1]])
assert(g.press('barrel.valve'))
assert.deepEqual(g.store.plan.site.water.ends.find(e=>e.kind==='barrel').at,where)
checked+=reach(g)
const memory=g.save()
const released=new Set()
g.scene.traverse(o=>{
 if(o.geometry){
  released.add(o.geometry);o.geometry.addEventListener('dispose',()=>released.delete(o.geometry))
 }
})
g.close();assert.equal(released.size,0)
const again=fixture({memory})
assert.deepEqual(node(again,'barrel').position.toArray(),[where[0],ground(...where),where[1]])
again.close()

// Households with a repositioned iron shell use the upper room height.
const h=fixture()
const [u,v]=h.store.plan.faggio.rooms.up.box
const at=[Number((u+.95).toFixed(3)),Number((v+.95).toFixed(3))]
const y=h.store.plan.faggio.floors[1]
assert.equal(h.store.deed({do:'put',thing:'tub',rule:5,at,y,by:1},{month:h.journey.now.month}),true)
h.couple('vat');near(world(h,'vat').y,y);assert(world(h,'vat.draw').y>y+.8)
checked+=reach(h)
inspect(h);h.close()
console.log('Water line static geometry and reach passed.',{fresh,finished,checked})
