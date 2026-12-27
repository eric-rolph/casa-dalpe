// node --v8-pool-size=1 --max-old-space-size=760 tests/pitcherTap.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {lay,there,plate} from '../src/slabs.js'
import {stoop} from '../src/day/dwellingPlan.js'
import {openStore,KEY} from '../src/store.js'
import {ground} from '../src/site.js'
import {PERSON} from '../src/surfaces.js'
import {rig,setup,V} from './pitcherFixture.mjs'

const west=[5,1.6],east=[6.01,1.45],loaded=[6.26,1.69]
const near=(a,b,d)=>assert(Math.abs(a-b)<d,a+' vs '+b)
const down=V(0,-1,0)
function yard(g,mode){
 const {h,w,scene,game,store,go,camera,step,aim,press,middle}=g
 const bucket=h.get('bucket'),tap=h.get('winter tap'),stone=scene.getObjectByName('winter drip stone')
 const jet=scene.getObjectByName('winter draw'),read=()=>game.winter.report()
 assert.equal(h.things.filter(t=>t.id==='bucket').length,1)
 const events=[],off=game.daily.on('watered',e=>events.push({...e}))
 function stand([x,z]){
  go(x,z);step(72)
  near(w.data.x,x,.001);near(w.data.z,z,.001);near(w.data.y,ground(x,z),.001)
  assert(w.ways.press(x,w.data.y,z,PERSON)<=0)
 }
 // Look at real surfaces as well as collision shapes. No generous pointer
 // pick, skipped neighbour or hidden handle can pass this pair of rays.
 function see(id){
  const t=h.get(id),q=t?middle(t):stone.position.clone()
  aim(q);step(6)
  const meshes=[],dir=q.clone().sub(camera.position).normalize()
  scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
  const hit=new T.Raycaster(camera.position,dir,0,2.75).intersectObjects(meshes,false)[0]
  const expected={'winter tap':'winter tap handle','winter basin':'winter enamel basin',
   'winter spring':'winter spring lid',stone:'winter drip stone',bucket:'bucket'}[id]
  if(id==='bucket')assert(hit?.object.parent===bucket.root&&['bucket','bucket bail'].includes(hit.object.name))
  else assert.equal(hit?.object.name,expected,id+' is obscured by '+hit?.object.name)
  const body=h.physics.cast(camera.position,dir,2.75,{skip:h.held})
  if(t){assert.equal(body?.thing?.id,id);assert.equal(h.hover?.thing?.id,id)}
  else assert.equal(body?.mesh,stone)
  return q
 }
 function use(id,sample){
  const q=see(id),{down,up}=press(q,mode,52,sample)
  assert(down&&up,'press '+id)
 }
 function water(n){
  assert.equal(read().water,n);assert.equal(game.daily.count('water'),n)
  assert.equal(read().bucket,n);near(bucket.body.mass(),1.7+n,.002)
  assert.equal(scene.getObjectByName('winter bucket water').visible,!!n)
 }
 function seated(){
  assert(!h.held);assert(bucket.body.isEnabled()&&bucket.root.visible)
  const p=bucket.root.position
  const below=h.physics.cast(p.clone().add(V(0,.1,0)),down,.15,{skip:bucket})
  assert.equal(below?.mesh,stone);near(p.y,below.point.y,.002)
  assert(Math.hypot(p.x-stone.position.x,p.z-stone.position.z)<.003)
  assert(V(0,1,0).applyQuaternion(bucket.root.quaternion).y>.999)
  assert(gap()>0)
 }
 function gap(){
  let least=Infinity
  const hardware=[...tap.colliders]
  for(const [handle,owner] of h.physics.owners){
   if(owner.from?.some(({src})=>src.mesh.name==='Dead tap'))hardware.push(h.physics.world.getCollider(handle))
  }
  assert(hardware.length>tap.colliders.length,'missing original iron pipe')
  // On release the visual base keeps the normal 1.5 mm seating offset.
  if(bucket.held)assert(bucket.root.position.distanceTo(bucket.body.translation())<.001)
  else near(bucket.body.translation().y,stone.position.y,.002)
  for(const a of bucket.colliders)for(const b of hardware){
   const d=a.contactCollider(b,.5)?.distance
   if(d!==undefined)least=Math.min(least,d)
  }
  return least
 }
 function pristine(){
  const before=bucket.root.position.clone()
  step(240);const now=bucket.root.position.clone()
  step(240);seated()
  assert(now.distanceTo(before)<=.13)
  assert(now.distanceTo(bucket.root.position)<=.0005)
  assert(!store.thing('bucket'),'unhandled vessel entered save')
  water(0)
 }
 function draw(){
  let low=Infinity
  use('winter tap',()=>{low=Math.min(low,gap())})
  assert(Number.isFinite(low)&&low>0,'hardware overlap '+low)
  assert(h.held===bucket&&read().flow&&jet.visible)
  water(3)
  const p=bucket.root.position
  near(p.y-stone.position.y,.009,.002)
  near(jet.getWorldPosition(V()).y-jet.scale.y,p.y+.2,.002)
  const rendered=middle(bucket).project(camera)
  assert(Math.abs(rendered.x)<1&&Math.abs(rendered.y)<1&&Math.abs(rendered.z)<1)
  return low
 }
 function carry(){
  use('bucket');assert(h.held===bucket)
  assert(camera.position.distanceTo(middle(bucket))>=.45)
  const low=Math.min(draw(),draw())
  let poured=false
  use('winter basin',()=>{poured||=scene.getObjectByName('winter pour').visible})
  assert(poured&&h.held===bucket)
  water(2);assert.equal(read().bowl,'water')
  use('stone');step(105);seated()
  use('winter basin');water(2);assert.equal(read().bowl,'')
  see('bucket');see('winter tap')
  return low
 }
 return {bucket,events,stand,water,pristine,carry,use,see,seated,read,
  close(){off();g.close()}}
}
function roofs(g){
 const {store,scene}=g
 for(const d of [{do:'path',yard:'terrace'},{do:'front',...stoop}]){
  assert.equal(store.deed({by:1,...d},{month:g.game.journey.now.month}),true)
 }
 g.step(5)
 const column=new T.Box3()
 for(const n of ['winter enamel basin','winter wash pipe'])
  column.union(new T.Box3().setFromObject(scene.getObjectByName(n),true))
 column.min.y=.2;column.max.y=12
 const tri=new T.Triangle(),{sides}=lay('sole')
 const old=column.clone().translate(V(-.16,0,0))
 let count=0,control=0,porch=0
 const sink={skin(){},tri(a,b,c){
  tri.a.fromArray(a);tri.b.fromArray(b);tri.c.fromArray(c)
  assert(!column.intersectsTriangle(tri),'roof above bowl or pipe')
  if(old.intersectsTriangle(tri))control++
  count++
 }}
 for(const s of there(store.plan,'sole'))plate(sink,sides[s.side],s,1)
 scene.getObjectByName('dw.yardstone').traverse(m=>{
  if(!m.isMesh)return
  const {index,attributes:{position:p}}=m.geometry
  const load=(v,i)=>v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m.matrixWorld)
  for(let i=0;i<(index?.count??p.count);i+=3){
   load(tri.a,i);load(tri.b,i+1);load(tri.c,i+2)
   assert(!column.intersectsTriangle(tri),'porch over basin')
   porch++
  }
 })
 assert(control>0&&porch>0)
 console.log('Basin clear of',count,'slate and',porch,'porch/yard triangles. West control',control)
}
async function oldSave(){
 // A lying record from the former slope must not trap the bucket inside
 // the new flag. Once it leaves, its real meadow pose wins on re-entry.
 const memory=new Map(),s=openStore({box:{setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)??null}})
 const old={kind:'bucket',at:[5.839,.186,2.449],turn:[-.131,.201,.024,.97],state:'lying'}
 s.put('bucket',old);assert(s.write())
 const g=await setup(memory.get(KEY)),a=yard(g,'mouse')
 a.stand(west);g.step(180);a.seated()
 assert.deepEqual(g.store.thing('bucket').at,old.at)
 a.use('bucket');assert.equal(g.h.held?.id,'bucket')
 const p=V(26.6,ground(26.6,40.8),40.8)
 g.go(25.5,41.3);g.step(48);g.press(p,'mouse',180)
 assert(!g.h.held)
 const root=a.bucket.root,down=root.position.clone()
 assert(down.distanceTo(p)<=1.1)
 g.step(240);assert(down.distanceTo(root.position)<=.03)
 const at=root.position.clone(),turn=root.quaternion.clone(),raw=g.save()
 a.close()
 const h=await setup(raw)
 h.go(25.5,43.5);h.step(180)
 const back=h.h.get('bucket').root,d=back.position.distanceTo(at)
 assert(d<=.02&&turn.angleTo(back.quaternion)<=.06)
 console.log('Recovered old pose, meadow return mm',+(1000*d).toFixed(2))
 h.close()
}
await rig(async()=>{
 await oldSave()
 for(const [start,back,mode] of [[west,east,'mouse'],[east,west,'touch']]){
  const g=await setup(),a=yard(g,mode)
  a.stand(start);a.pristine()
  // The unconnected tap must leave a dry bucket reachable.
  a.use('bucket');assert(g.h.held===a.bucket);a.water(0)
  a.use('stone');g.step(100);a.seated()
  a.use('winter tap');a.water(0)
  a.stand([-16.14,11.81]);a.use('winter spring')
  a.stand(start);a.use('winter tap');a.water(3)
  a.use('winter tap');a.water(3);assert(!a.read().flow)
  assert.deepEqual(a.events,[{id:'old-tap'}])
  const low=a.carry(),p=a.bucket.root.position.clone(),raw=g.save()
  a.close()
  const n=await setup(raw),b=yard(n,mode==='mouse'?'touch':'mouse')
  b.stand(back);b.seated();b.water(2)
  assert(p.distanceTo(b.bucket.root.position)<.002)
  assert.equal(b.read().washed,1);assert(b.read().running)
  const again=b.carry()
  assert.equal(b.read().washed,2);assert.deepEqual(b.events,[])
  b.stand(loaded);b.see('bucket');b.see('winter tap')
  assert(n.game.daily.take('water',2));n.step(4);b.water(0)
  console.log('Tap',start,'return',back,'min fill clearance mm',+(1000*Math.min(low,again)).toFixed(2))
  if(start===east)roofs(n)
  b.close()
 }
})
