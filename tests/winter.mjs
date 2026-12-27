// node tests/winter.mjs. No renderer or world bootstrap.
import assert from 'node:assert/strict'
import * as T from 'three'
import {standing,ground} from '../src/site.js'
import {fixture} from './winterFixture.mjs'

// A short route, with one existing dry armful. No intervention on day one.
{
 let g=fixture()
 assert.deepEqual(g.d.hints(),[]);assert.equal(g.store.deeds.length,0)
 assert(Object.isFrozen(g.read()))
 assert.deepEqual(g.journey.missing('snow'),['door','stove','wood'])
 g.journey.night();g.frame()
 assert.equal(g.d.hints()[0].label,'Bed the hearthstone')
 assert(g.press('stove'));assert.equal(g.read().installed,false)
 g=g.again();assert.equal(g.read().bedded,true)
 assert(g.press('stove'));assert(g.read().installed)
 assert.equal(g.store.plan.sole.flue.top,3.5);assert.equal(g.store.plan.sole.flue.from,'down')
 assert.equal(g.store.plan.sole.fires[0].room,'low')
 assert.equal(g.press('stove'),false)
 assert(g.press('rack'));assert.equal(g.d.count('wood'),3)
 assert(g.press('stove'));assert.equal(g.read().loaded,true);assert.equal(g.read().wood,2)
 g=g.again();assert.equal(g.read().loaded,true);assert(g.press('stove'))
 assert.deepEqual(g.events,[['heated',{home:'sole'}]])
 assert.equal(g.read().warm,true);assert.equal(g.read().wood,2)
 assert.deepEqual(g.journey.missing('snow'),['door'])
 g.offer('stove',g.lantern);assert(g.lantern.lit);g.release()
 const wood=g.read().wood
 g.journey.night();g.frame()
 assert.equal(g.read().fire,1);assert(g.read().warm)
 assert(g.press('stove'));assert.equal(g.read().fire,2);assert.equal(g.read().wood,wood)
 const unhook=g.journey.wait('snow.door',()=>true)
 while(g.journey.now.day<7)g.journey.night()
 assert.equal(g.journey.now.season,'winter');unhook()
 g=g.again();assert.equal(g.read().fire,1);assert(g.read().covered)
 g.offer('panel',g.bucket);assert(g.read().ice);assert.equal(g.read().water,0)
 g.offer('stove');assert.equal(g.read().water,2);assert(g.read().hot)
 g.offer('basin');assert.equal(g.read().bowl,'warm');assert.equal(g.read().water,1)
 g.release();g.camera.position.set(4,1,.9);g.frame()
 assert(g.scene.getObjectByName('winter steam').visible)
 assert(g.press('basin'));assert.equal(g.read().washed,1)
 assert(g.d.take('water'));g.frame();assert.equal(g.read().bucket,0);assert(!g.read().hot)
 g.close()
}

// Splitting, stacking, lifting a real log back out. A reload settles a held
// object on the low floor. No bill for taking the same wood twice.
{
 let g=fixture()
 const o=g.target('block'),stroke={};o.rub(3,9,stroke);assert(!g.read().split)
 o.rub(1,32,stroke);o.rub(1,60,stroke);g.frame(60)
 assert(g.read().split);assert.equal(g.hands.held,null)
 assert.equal(g.sounds.filter(n=>n==='axe').length,1)
 assert(g.press('block'));assert.equal(g.hands.held.id,'winter billet');assert.equal(g.d.count('wood'),0)
 g.hands.held.root.position.set(2.31,-1.31,-7.1);g.hands.store(g.hands.held)
 g=g.again()
 const arm=g.target('billet');assert(arm);assert.equal(arm.root.position.y,-2.35)
 g.offer('rack',arm);assert(!g.target('billet'));assert.equal(g.read().wood,3)
 assert(!g.target('rack').accept(arm));assert.equal(g.read().wood,3)
 assert(g.press('rack'));assert.equal(g.read().wood,6)
 assert(g.press('stove'));assert(g.press('stove'));assert(g.press('rack'))
 assert.equal(g.hands.held.keep().n,1);assert.equal(g.read().wood,5)
 g.offer('stove');assert(!g.hands.held);assert(g.read().loaded)
 g.lantern.lit=true;g.offer('stove',g.lantern);assert(g.read().warm);g.release()
 assert.equal(g.read().wood,5)
 assert(g.d.take('wood',5));g.frame()
 assert.equal(g.scene.getObjectByName('winter stack').visible,false)
 assert(g.press('block'));assert(g.press('rack'));assert.equal(g.read().wood,3)
 assert(g.press('rack'));g.release()
 assert(g.press('block'));assert(g.press('block'));assert.equal(g.read().wood,5)
 assert(g.target('billet'));g.close()
}

// Either order mends the old line. The valve can be shut during winter.
// Carrying a second union all the way down also feeds the outdoor basin.
{
 let g=fixture()
 assert(g.press('tap'));assert(!g.read().running)
 assert(g.press('spring'));assert(g.read().running)
 assert.deepEqual(g.events,[['watered',{id:'old-tap'}]])
 assert.equal(g.store.plan.site.water.ends[0].runs,true)
 assert(g.press('tap'));assert.equal(g.read().water,3);assert.equal(g.bucket.mass,4.7)
 assert(g.read().flow);assert(g.press('tap'));assert(!g.read().flow)
 g.offer('tap',g.bucket);assert.equal(g.read().water,3)
 g.offer('basin');g.release();assert.equal(g.read().water,2);assert.equal(g.read().bowl,'water')
 assert(g.press('basin'));assert.equal(g.read().washed,1)
 g.offer('spring',g.can);assert.equal(g.can.n,2000);g.release()
 assert.equal(g.read().water,2)
 assert(g.press('coil'));const end=g.target('hose')
 end.root.position.set(-9,ground(-9,6),6);g.release()
 g=g.again();assert.equal(g.can.n,2000);assert(g.target('hose'))
 assert.equal(g.read().bucket,2);assert.equal(g.bucket.mass,3.7)
 const line=g.scene.getObjectByName('winter supply'),half=line.geometry.drawRange.count
 assert(half>0&&half<line.geometry.index.count)
 const tail=g.scene.getObjectByName('winter tail'),{path,tubularSegments}=line.geometry.parameters
 const circle=(i)=>{
  const p=tail.geometry.attributes.position,c=new T.Vector3()
  for(let k=0;k<6;k++)c.add(new T.Vector3().fromBufferAttribute(p,7*i+k))
  return c.divideScalar(6)
 }
 assert(tail.visible)
 assert(circle(0).distanceTo(path.getPointAt(half/line.geometry.index.count))<.0001)
 const cuff=g.target('hose').root
 cuff.position.y+=.79;cuff.rotation.y=.83;g.frame()
 assert(circle(13).distanceTo(new T.Vector3(0,.04,-.116).applyQuaternion(cuff.quaternion).add(cuff.position))<.0001)
 const {position,normal}=tail.geometry.attributes,unit=i=>new T.Vector3().fromBufferAttribute(position,i)
 assert(unit(7).sub(unit(0)).cross(unit(1).sub(unit(0))).dot(new T.Vector3().fromBufferAttribute(normal,0))>0)
 for(let i=0;i<=tubularSegments;i++){
  const {x,y,z}=path.getPointAt(i/tubularSegments)
  assert(y>=ground(x,z)&&y-ground(x,z)<(i<3?.22:.025))
 }
 g.offer('tap',g.target('hose'));assert(!g.target('hose'));assert(g.read().basinFed)
 assert.equal(line.geometry.drawRange.count,line.geometry.index.count);assert(!tail.visible)
 assert(g.press('spring'));assert(!g.read().running);assert(!g.read().basinFed)
 g=g.again();assert(g.read().tap);assert(g.read().line);assert(!g.read().running)
 assert(g.press('spring'));assert(g.read().basinFed)
 assert(g.d.take('water',2));g.frame();g.offer('basin',g.bucket);g.release()
 assert.equal(g.read().water,3);assert.equal(g.read().bucket,3)
 assert(g.press('coil'));assert(!g.read().line);assert(g.read().running)
 assert(g.press('coil'));g.release();assert(g.press('coil'));assert(!g.target('hose'))
 assert(g.sounds.includes('water'));assert(g.asks.length>0)
 g.close()
}

// A spring with no service can still supply the bucket, and a late repair
// needs two nights of running water. No part here owns the warm room or door.
{
 const g=fixture()
 g.journey.drive()
 const unsub=g.journey.wait('winter.warm',()=>true)
 for(let i=0;i<6;i++)g.journey.night()
 unsub();assert.equal(g.journey.now.season,'spring')
 g.offer('spring',g.bucket);g.release()
 assert(g.read().source);assert(!g.read().tap);assert.equal(g.read().water,3)
 for(let i=0;i<6;i++)g.journey.night()
 assert.equal(g.journey.now.season,'spring')
 assert(g.press('tap'));assert(g.read().running)
 g.journey.night();assert.equal(g.journey.now.season,'spring')
 g.journey.night();assert.equal(g.journey.now.season,'summer')
 g.close()
}

// An automatic night lamp. Brushing the panel even in a winter storm is
// optional, and rain can fill the bowl at most once in one day.
{
 let g=fixture()
 assert(g.press('panel'));assert(g.press('battery'))
 const day=g.read().light;assert(day>0)
 g.journey.drive();g.frame()
 assert(g.read().covered);assert(g.read().light>day)
 g.offer('panel',g.broom);g.release();assert(!g.read().covered)
 assert(g.press('panel'));g.frame(45)
 assert(g.read().steep);assert.equal(g.read().light,1)
 assert(g.lights.claims.some(c=>c.owner==='winter shade'&&c.power>.85))
 assert(g.press('lamp'));assert(g.press('lamp'));assert.equal(g.read().light,0)
 g=g.again();assert.equal(g.read().light,0);assert(!g.read().covered)
 assert(g.press('lamp'));assert(g.read().light>.9)
 g.journey.night();g.frame();assert(g.read().covered)
 g.weather.rain=true;g.frame()
 assert.equal(g.read().bowl,'rain');assert(!g.read().covered)
 g.offer('basin',g.bucket);assert.equal(g.read().water,1);assert(!g.read().bowl)
 g.offer('panel');assert.equal(g.read().water,3);g.release()
 assert(g.press('battery'));assert.equal(g.read().light,0)
 g.close()
}

// A home shared by another player may already have an upstairs chimney or
// a running tap. A proposed low-room bed must not get a stove through it.
{
 let g=fixture()
 const build=d=>assert.equal(g.store.deed({by:2,...d}),true)
 build({do:'bed',room:'S.low',kind:'plain',at:[2.21,-6.61,3.53,-5.85],wakes:'S.pass.stable-2'})
 assert(g.press('stove'));assert(!g.press('stove'))
 assert.equal(g.store.plan.sole.flue.state,'none')
 assert.equal(g.store.plan.sole.beds.length,1)
 build({do:'bed',kind:'none',room:'S.low'})
 build({do:'flue',home:'sole',kind:'pipe',from:'up',top:3.84})
 build({do:'water',end:'old-tap',at:[5.6,2.4],runs:true})
 assert(g.read().running);assert.deepEqual(g.events,[])
 assert(g.press('stove'));assert(g.read().installed)
 assert.equal(g.store.plan.sole.flue.from,'down');assert.equal(g.store.plan.sole.flue.top,3.84)
 assert.equal(g.named('cap').position.y,3.84)
 g=g.again();assert(g.read().installed&&g.read().running)
 build({do:'water',end:'old-tap',at:[5.6,2.4],runs:false})
 assert(!g.read().running&&!g.read().flow)
 assert(g.press('spring'));assert(g.read().running)
 assert.deepEqual(g.events,[['watered',{id:'old-tap'}]])
 assert.equal(g.store.plan.sole.fires.length,1)
 g.close()
}
{
 let g=fixture()
 assert.equal(g.store.deed({by:2,do:'put',what:'use',room:'S.hill',are:['store']}),true)
 assert(g.press('stove'));assert(g.press('stove'))
 assert.equal(g.store.plan.sole.flue.state,'piers')
 const old=g.d.book('winter')
 Object.assign(old,{bucket:-2,hot:true,fire:8,bowl:'rust',switch:null,washed:1.25,soot:21})
 g=g.again()
 const s=g.read()
 assert.equal(s.fire,0);assert.equal(s.bucket,0);assert(!s.hot&&!s.bowl)
 assert.equal(s.soot,0);assert.equal(s.washed,0);assert.equal(s.switch,'auto')
 assert(s.installed)
 g.journey.drive();assert(g.read().covered)
 assert(g.press('battery'));assert(g.read().wired&&g.read().panel&&g.read().light>0)
 g.offer('panel',g.bucket);assert(g.read().ice)
 g.offer('spring');assert(!g.read().ice);assert.equal(g.read().bucket,3)
 g.close()
}

// Finite geometry, sparse colliders, recycled material programs and
// no extra global lamps. A quiet tick never dirties the save or redraws.
{
 const g=fixture()
 g.frame(40);const before=g.store.text(),asks=g.asks.length
 g.frame(90);assert.equal(g.store.text(),before);assert.equal(g.asks.length,asks)
 assert.equal([...g.ways].filter(e=>e.id.startsWith('winter ')).length,6)
 assert.equal([...g.ways].filter(e=>e.id.startsWith('wl.')).length,1)
 assert.equal(g.ways.size,7)
 for(const way of g.ways){
  const [a,b,c,e]=way.box;assert(a<c&&b<e)
  if(way.id==='winter stove'||way.id==='winter block'||way.id==='winter rack'){
   for(const x of [a,c])for(const z of [b,e])assert.equal(standing(x,-2.35,z).id,'S.low')
  }
 }
 assert.deepEqual(g.named('spring').position.toArray(),[-16.5,ground(-16.5,13),13])
 assert.deepEqual(g.named('tap').position.toArray(),[5.6,ground(5.6,2.4),2.4])
 assert.equal(g.lights.lights.length,4)
 g.press('rack');for(let i=0;i<4;i++)g.press('stove')
 g.press('spring');g.press('tap');g.press('tap');g.press('battery')
 g.camera.position.set(2,-.76,-7.29);g.frame(65)
 const meshes=[],all=new Set()
 g.scene.traverse(o=>{
  if(!o.isMesh)return
  // Water line has its own mesh and triangle ceilings in waterLineGeometry.
  const branch=o.name.startsWith('wl.')
  if(!branch){assert.match(o.name,/^winter [a-zA-Z0-9 ._-]{1,33}$/);meshes.push(o)}
  assert(!all.has(o.name),o.name);all.add(o.name)
  for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite),o.name)
  if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite),o.name)
  assert(o.matrixWorld.elements.every(Number.isFinite),o.name)
 })
 const triangles=meshes.reduce((n,o)=>n+(o.geometry.index||o.geometry.attributes.position).count*(o.instanceMatrix?.count||1)/3,0)
 assert(triangles<41000);assert(meshes.length<=55)
 assert.equal(g.scene.getObjectByName('winter smoke').visible,true)
 assert.equal(g.scene.getObjectByName('winter flame').visible,true)
 assert.equal(g.scene.getObjectByName('winter elbow').visible,true)
 assert.equal(g.scene.getObjectByName('winter short bend').visible,false)
 assert(g.sounds.includes('fire')&&g.sounds.includes('metal'))
 console.log('winter geometry:',meshes.length,'meshes,',triangles,'triangles including hidden parts')
 g.close()
}
console.log('winter: state, inventory, weather, calendar, reload and disposal passed')
