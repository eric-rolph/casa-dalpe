// Focused placement and material accounting with actual Coffee and Dwelling.
import assert from 'node:assert/strict'
import {rig,setup,V} from './pitcherFixture.mjs'
import {coffeeMaterials} from './pitcherMaterials.mjs'

function materials(g){
 // Independent inventory of everything created synchronously by Coffee.
 const own=new Set(),foreign=new Set(),old=new Set()
 const add=(set,o)=>{if(o.isMesh||o.isPoints)for(const m of [o.material].flat())set.add(m)}
 for(const root of g.coffeeRoots)root.traverse(o=>add(own,o))
 const mine=coffeeMaterials(g.game)
 assert.equal(own.size,mine.size)
 for(const m of own)assert(mine.has(m),'missing coffee material')
 assert(mine.size<=9)
 g.scene.traverse(o=>{
  if(!o.isMesh||!/Moka|cup|Gas|gas|Crate|Coffee|Match|steam|Canister|Tin|crumb|thread|Ground/.test(o.name))return
  old.add(o.material)
  if(!own.has(o.material))foreign.add(o.name)
 })
 assert(foreign.has('winter steam')&&foreign.has('ta.steam'))
 assert(old.size>9)
 console.log('Coffee materials',mine.size,'old match in local scene',old.size,'unrelated',[...foreign])
}
const down=V(0,-1,0),near=(a,b,d)=>assert(Math.abs(a-b)<d,a+' vs '+b)
function tools(g){
 const {h,camera,go,press,middle,step}=g
 const crate=h.get('coffee crate'),cup=h.get('coffee cup 1'),can=h.get('canister')
 const info=()=>crate.report()
 const over=(x,z)=>h.physics.cast(V(x,camera.position.y,z),down,3)
 function approach(t){
  const c=crate.root.position
  const from=t===can?crate.root.localToWorld(V(-.67,0,.09)):V(c.x+(22-c.x)*.6,0,c.z+(41-c.z)*.6)
  go(from.x,from.z);step(60)
  const p=t===can?t.root.localToWorld(V(.015,.173,.01)):middle(t)
  assert.equal(press(p).hit?.thing?.id,t.id)
  assert.equal(h.held?.id,t.id)
 }
 function inspect(){
  const r=cup.root.position,b=over(.95,-.75)
  assert.equal(b.thing?.id,'dw.rest.greyDoor');assert(b.normal.y<.34)
  assert(!h.held);assert(cup.root.visible)
  const plane=h.physics.cast(r.clone().add(V(0,.05,0)),down,.1,{skip:cup})
  assert.equal(plane?.mesh?.name,'Floor S.hill')
  assert(Math.hypot(r.x-.95,r.z+1.22)<=.12)
  near(r.y,plane.point.y,.004)
  assert(V(0,1,0).applyQuaternion(cup.root.quaternion).y>=.985)
  const direct=h.physics.cast(camera.position,middle(cup).sub(camera.position).normalize(),2.75)
  assert.equal(direct?.thing?.id,cup.id)
  return b.point.y
 }
 function place(){
  const f=over(.95,-1.22)
  assert.equal(f?.mesh?.name,'Floor S.hill');assert(f.normal.y>=.985)
  const seen=h.physics.cast(camera.position,f.point.clone().sub(camera.position).normalize(),3,{skip:cup})
  assert(seen?.mesh===f.mesh&&seen.point.distanceTo(f.point)<=.02)
  press(f.point,'mouse',72)
  return inspect()
 }
 return {crate,cup,can,info,approach,inspect,place}
}
await rig(async()=>{
 const g=await setup(),{h,go,step,press,middle}=g,k=tools(g)
 step(48);materials(g)
 k.approach(k.cup);go(1.7,-1.1);step(90)
 const obstruction=k.place()
 const at=k.cup.root.position.clone()
 k.approach(k.can);go(1.7,-1.1);step(90)
 press(middle(k.cup),'mouse',288)
 const ml=k.info().cups[0].ml
 near(ml,85,1);near(ml+k.info().canister,2000,.1)
 // Fill the same canister at the spring and again at the tap. Neither
 // handoff grants an extra portion to the household or the standing bucket.
 go(-16.14,11.81);step(60)
 press(middle(h.get('winter spring')));assert.equal(k.info().canister,2000)
 go(6.01,1.45);step(75)
 press(middle(h.get('winter tap')),'touch');assert(g.game.winter.report().flow)
 assert.equal(k.info().canister,2000);assert.equal(g.store.thing('canister').keep.n,2000)
 assert.equal(g.game.daily.count('water'),0);assert.equal(g.game.winter.report().bucket,0)
 const raw=g.save();g.close()
 const back=await setup(raw),next=tools(back)
 back.go(.97,-2.04);back.step(90)
 next.inspect()
 assert(at.distanceTo(next.cup.root.position)<.004)
 near(next.info().cups[0].ml,ml,.1);assert.equal(next.info().canister,2000)
 assert.equal(back.game.daily.count('water'),0);assert.equal(back.game.winter.report().bucket,0)
 back.press(back.middle(next.cup),'touch',48)
 assert.equal(back.h.held?.id,'coffee cup 1')
 next.place();near(next.info().cups[0].ml,ml,.1)
 console.log('Door height',obstruction.toFixed(4),'cup XYZ',at.toArray().map(v=>+v.toFixed(4)),'ml after return',ml.toFixed(1))
 back.close()
})
