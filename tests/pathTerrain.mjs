// CPU geometry, the shared surface solver and the meadow's actual
// placement functions. No renderer, assets, game loop or synthetic clock.
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground} from '../src/site.js'
import {surfaces} from '../src/surfaces.js'
import {make as meadow} from '../src/day/meadow.js'
import {trees,alone} from '../src/day/trees.js'
import {grow,patches,stage} from '../src/day/pathPlants.js'
import {make} from '../src/day/path.js'
import {roe} from '../src/day/pathRoe.js'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {daily} from '../src/day/daily.js'

const m=new T.MeshBasicMaterial({side:T.DoubleSide})
const store=openStore({box:null}),names=new Map(),solids=[],camera=new T.PerspectiveCamera()
const game={hands:{},scene:new T.Scene(),solids,store,daily:daily(store),camera,sound(){},
 name(id,o){if(o){o.name=id;names.set(id,o)}else names.delete(id);return o},
 find:id=>names.get(id),block:(...b)=>solids.push(b)}
const clearing=meadow(game,{grass:m,leaf:m,skin:m})
const blockers=['Meadow stones','Old gate','Stalks and fern leaves'].map(game.find)
assert.ok(blockers.every(t=>t?.isMesh))
const {near,birch}=trees(),trunks=[...near,...birch,...alone]
for(const [x,z,r] of trunks)game.block(x-.8*r,z-.8*r,x+.8*r,z+.8*r,0,null,-Infinity,ground(x,z)+5)
const ways=surfaces(game,store.plan)
game.walk={data:{x:2,y:0,z:1},ways};game.blocked=ways.blocked
let sight=0,access=0,fine=0,reduced=0
const v=new T.Vector3(),eye=new T.Vector3(),ray=new T.Raycaster()
function support(g,at){
 const [x,y,z]=at
 ray.set(v.set(x,y+.06,z),eye.set(0,-1,0));ray.far=.12
 const hits=ray.intersectObject(new T.Mesh(g,m))
 return hits.some(h=>Math.abs(.06-h.distance)<.005)
}
for(const p of patches){
 const when=p.kind==='mint'||p.kind==='garlic'?{month:5,season:'spring'}:
  p.kind==='bil'||p.id==='glade'?{month:8,season:'summer'}:{month:10,season:'autumn'}
 const phase=stage(p,when),g=grow(p,phase),again=grow(p,phase)
 const [x,y,z]=g.at
 assert.ok(y>ground(x,z)&&y-ground(x,z)<1.46,p.id)
 assert.deepEqual(g.at,again.at)
 assert.deepEqual(g.fruit.attributes.position.array,again.fruit.attributes.position.array)
 assert.deepEqual(g.body.attributes.color.array,again.body.attributes.color.array)
 if(g.distant){
  assert.equal(g.distant.attributes.position,g.body.attributes.position)
  assert.ok(g.distant.index.count<g.body.index.count)
  assert.ok(g.distant.index.array.every(i=>i<g.body.attributes.position.count))
 }
 fine+=g.body.index.count/3;reduced+=(g.distant||g.body).index.count/3
 if(g.perch){
  assert.ok(support(g.body,g.perch),p.id)
  const cold=grow(p,stage(p,{season:'winter',month:1}),true)
  assert.deepEqual(cold.perch,g.perch)
  assert.ok(support(cold.body,cold.perch),p.id)
  for(const t of [cold.body,cold.distant,cold.fruit])t?.dispose()
 }
 const gap=Math.min(...trunks.map(([u,w,r])=>Math.hypot(u-x,w-z)-r))
 assert.ok(gap>.65,p.id+' '+gap)
 let open=0
 for(let a=0;a<6.25;a+=Math.PI*.25){
  const u=x+Math.sin(a),w=z+Math.cos(a)
  eye.set(u,ground(u,w)+1.635,w);v.set(x,y,z).sub(eye)
  ray.far=v.length();ray.set(eye,v.normalize())
  if(!ways.blocked(u,ground(u,w),w,.21))open++
  else console.log(p.id,'blocked stance',u.toFixed(2),w.toFixed(2))
  assert.equal(ray.intersectObjects(blockers).length,0,p.id)
  sight++
 }
 access+=open
 assert.ok(open>=4,p.id)
 for(const q of [g,again])for(const t of [q.body,q.distant,q.fruit])t?.dispose()
}
assert.ok(reduced<.67*fine)
console.log('Terrain OK.',sight,'clear rays,',access,'clear 1 m approaches. Rooted detail',fine,'triangles, distant',reduced)

const root=new T.Group(),mem={},herd=roe(game,root,mem)
const contact=d=>{
 for(const [x,y,z] of d.feet)assert.ok(Math.abs(y-ground(x,z))<.008,'hoof contact')
}
let t=0
for(let i=0;i<24;i++){
 const now={day:i+1,season:'autumn',month:10,light:'morning'}
 herd.dawn(now,{})
 const lead=herd.report().herd[0],a=i*.69
 const p={x:lead.at[0]+2.9*Math.cos(a),z:lead.at[2]+2.9*Math.sin(a)}
 let peak=0
 for(let f=0;f<330;f++){
  herd.tick(.033,t+=.033,p,now)
  if(f%5===0)for(const d of herd.report().herd){
   peak=Math.max(peak,d.speed)
   assert.ok(Math.abs(d.at[1]-ground(d.at[0],d.at[2]))<.002)
   assert.ok(!ways.blocked(...d.at,.28),'blocked '+i+' '+d.at)
  }
 }
 assert.ok(peak>2&&peak<6)
 for(const d of herd.report().herd){
  assert.ok(d.speed<.01&&!['step','bound'].includes(d.mode),'still moving '+i)
  contact(d)
 }
}
assert.equal(herd.report().flushes,24)
herd.dispose();assert.equal(root.children.length,0)
console.log('Roe OK. 24 approaches, ground contact, bounded speed and retreat with tree and meadow blocks.')

// From the meadow to the hazel stool and back. Only the safe destination
// goes into the save. An animal does not reload halfway through an arc.
const hands=new Map()
game.hands={
 press:(id,root,o)=>{const t={id,root,...o};hands.set(id,t);return t},
 get:id=>hands.get(id),remove:id=>hands.delete(id)
}
game.journey=startJourney()
let part=make(game,store.plan)
const report=()=>game.path.report()
const tick=(n=1)=>{for(let j=0;j<n;j++)part.tick(.025)}
const go=(x,z)=>{
 Object.assign(game.walk.data,{x,z,y:ground(x,z)})
 camera.position.set(x,ground(x,z)+1.635,z)
 tick()
}
go(3.9,28);tick(35)
assert.equal(report().herd[0].mode,'watch')
assert.equal(report().flushes,0)
go(-.6,28);tick(9)
assert.equal(report().flushes,1)
assert.equal(report().herd[0].mode,'bound')
const shelter=report().cover
assert.equal(JSON.parse(store.text()).books.path.cover,shelter)
go(2,1);part.dispose();part=make(game,store.plan)
assert.equal(report().cover,shelter)
assert.ok(report().herd[0].at[0]!==-3.6)
for(const d of report().herd)contact(d)
const start=report().birds
for(const [i,bird] of start.entries()){
 const [x,,z]=bird.at
 go(x+.87,z)
 const flying=report().birds[i]
 assert.equal(flying.mode,'flight',bird.species)
 let lift=0
 for(let j=0;j<130;j++){
  tick()
  const b=report().birds[i],[u,v,w]=b.at
  assert.ok(v>=ground(u,w)-.001,b.species)
  lift=Math.max(lift,v-Math.max(bird.at[1],flying.aim[1]))
 }
 const end=report().birds[i]
 assert.notEqual(end.mode,'flight')
 assert.deepEqual(end.at,flying.aim)
 assert.ok(lift>.41)
 if(end.mode==='forage')assert.ok(Math.abs(end.at[1]-ground(end.at[0],end.at[2]))<.005)
 go(1,1);part.dispose();part=make(game,store.plan)
 assert.deepEqual(report().birds[i].at,end.at)
}
game.journey.night();tick()
assert.equal(report().cover,null)
const [x,,z]=report().patches[0].at
go(x,z-.83)
assert.equal(hands.get('path.pick.beech').act(),true)
go(-5,1);tick(105)
assert.equal(report().birds[0].mode,'forage')
assert.equal(report().birds[0].site,'beech')
assert.equal(game.daily.book('path').birdsDay,game.journey.now.day)
part.dispose();part=make(game,store.plan)
assert.equal(report().birds[0].site,'beech')
for(let i=0;i<4;i++)game.journey.tick(1,{rest:1})
tick(140)
assert.ok(report().birds.every(b=>b.mode==='roost'))
assert.equal(report().insects.length,0)
game.journey.drive();tick()
assert.equal(report().herd.length,1)
assert.equal(report().insects.length,0)
part.dispose()

// A flower at the edge of the bed, then a pick that lifts that very tip.
game.journey=startJourney({kept:{season:3,day:50,nights:3,light:1,goal:1}})
part=make(game,store.plan)
const insect=id=>report().insects.find(a=>a.id===id)
for(const [id,kind] of [['stone','bumblebee'],['verge','red admiral']]){
 const [x,,z]=report().patches.find(p=>p.id===id).at
 go(x,z+3.1)
 const sip=insect(id)
 assert.equal(sip?.mode,'sip',id);assert.equal(sip.kind,kind)
 assert.ok(Math.abs(sip.at[1]-sip.flower[1]-.007)<1e-5)
 // Move the hand across the last metre between poses.
 camera.position.set(x,ground(x,z+.88)+1.635,z+.88)
 assert.ok(hands.get('path.pick.'+id).act())
 assert.equal(insect(id).mode,'flight')
 go(x,z+.88);tick(95)
 const next=insect(id)
 assert.equal(next.mode,'sip')
 assert.notDeepEqual(next.flower,sip.flower)
 assert.ok(Math.abs(next.at[1]-next.flower[1]-.007)<1e-5)
 const mesh=game.find('path.woodland').getObjectByName('path.pollinators')
 assert.ok(mesh.visible&&mesh.geometry.drawRange.count>0)
 assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
}
go(26,50)
assert.equal(report().insects.length,0)
part.dispose()
assert.ok(!hands.size)
clearing.dispose();m.dispose()
assert.equal(game.scene.children.length,0)
console.log('Wildlife OK. Watch, flight and landings, save and restore, turned litter, night roost, winter and both flower visitors.')
