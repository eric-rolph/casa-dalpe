// No renderer or clock loop. The real store, daily books, masonry,
// surfaces, plan and journey run against the public hands callbacks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {partFaults,planFaults} from '../src/contract.js'
import {openStore,named} from '../src/store.js'
import {daily} from '../src/day/daily.js'
import {startJourney} from '../src/journey.js'
import {faults,found,hash,kept,patch,regionOf} from '../src/plans.js'
import {follow,ground} from '../src/site.js'
import {masonry,again} from '../src/day/mason.js'
import {surfaces,PERSON} from '../src/surfaces.js'
import {make} from '../src/day/dwelling.js'
import {HOMES,MATERIALS,faceAt,joints,position} from '../src/day/dwellingPlan.js'
import {rackId,toolId} from '../src/day/dwellingWork.js'
import {batch} from '../src/day/dwellingCraft.js'
import {stool} from '../src/day/dwellingFinish.js'

const V=(...v)=>new T.Vector3(...v)
const box=()=>({getItem(){return this.t},setItem(k,t){this.t=t}})
const shape={ColliderDesc:{cuboid:(...a)=>{assert(a.every(v=>Number.isFinite(v)&&v>0));return {setTranslation(...b){assert(b.every(Number.isFinite));return this}}}}}
function fixture(memory=box(),deeds=[]){
 const store=openStore({box:memory});store.load()
 for(const d of deeds)assert.equal(store.deed({...d,by:1}),true,d.do)
 follow(store.plan)
 const game={store,scene:new T.Scene(),camera:new T.PerspectiveCamera(),solids:[],obstacles:[],daily:daily(store),
  journey:startJourney(),sound(n,g){assert(n&&g>0&&g<=1)},shadow:{ask(p,r){assert(p.length===3&&p.every(Number.isFinite)&&r>0)}},
  dress:m=>m,daylight:{mix(id,n){assert(id&&n>=0&&n<=1)}}}
 const things=new Map(),ways=surfaces(game,store.plan)
 const walk=game.walk={ways,data:{x:0,y:0,z:0},place(x,z,yaw,pitch,y){Object.assign(this.data,{x,y,z,yaw,pitch})}}
 function add(kind,id,root,o){
  assert(named(id)&&id.startsWith('dw.'),id)
  assert(!things.has(id),id)
  assert(root.parent&&root.children.length,'no physical object for '+id)
  if(typeof o.shape==='function')assert(o.shape(shape).length)
  const t={id,root,kind,value:0,...o}
  things.set(id,t)
  if(kind==='loose'){
   const saved=store.thing(id)
   if(saved)t.root.position.fromArray(saved.at)
   assert(t.mass>0&&t.mass<35)
  }
  return t
 }
 const h=game.hands={held:null,grip:null,ready:true,seats:[],
  get:id=>things.get(id),press:(...a)=>add('press',...a),loose:(...a)=>add('loose',...a),hinge:(...a)=>add('axis',...a),
  remove(id,keep){const t=things.get(id);assert(t,id);if(t===h.held)h.held=null;t.root.removeFromParent();things.delete(id);if(!keep)store.drop(id)},
  take(t){
   assert.equal(h.held,null);h.held=t;t.taken?.()
   store.put(t.id,{kind:t.sort,at:t.root.position.toArray(),state:'held',held:1})
   return true
  },refile(root){assert(root?.isObject3D)}}
 const part=make(game,store.plan),tick=()=>part.tick(1/60)
 assert.deepEqual(partFaults(part),[])
 assert.deepEqual(planFaults(store.plan),[])
 const off=store.hear((d,p)=>{assert.deepEqual(planFaults(p),[]);ways.follow(p);part.refresh(d,p)})
 const events=[]
 game.daily.on('built',e=>events.push(e))
 // The first season is October. Drive twice for a warm spring in the
 // exterior lime cases. No module is allowed to manufacture a month.
 const spring=()=>{game.journey.drive();game.journey.drive();game.journey.night();game.journey.night();game.journey.night();tick()}
 const point=(id,side=1)=>{
  const t=h.get(id);assert(t,'unreachable '+id)
  const point=t.root.localToWorld(V(.038*side,0,.022))
  return {thing:t,point,normal:V(0,0,1),distance:1.12}
 }
 const move=key=>{
  const p=joints(store.plan).find(q=>q.key===key)
  assert(p,'unknown '+key)
  game.camera.position.fromArray(position(p,0,p.foot?1.5:.14,p.foot?.34:1.08));tick()
 }
 const press=(id,side=1,use=false)=>{
  const hit=point(id,side),t=hit.thing
  if(h.held){
   assert(t.accepts?.(h.held,hit),'refused '+h.held.id+' at '+id)
   assert.notEqual(t.accept(h.held,hit),false,'no work at '+id)
  }else assert.notEqual((use?t.act:t.tap)(hit),false,'no action at '+id)
  tick()
 }
 const put=()=>{if(h.held)press(rackId(h.held.dwellingPiece))}
 const pick=m=>{
  if(m==='hand'){put();return}
  if(h.held?.dwellingPiece===m)return
  if(MATERIALS.includes(m))press(rackId(m))
  else{put();press('dw.rest.'+m)}
  assert.equal(h.held?.id,toolId(m))
 }
 const start=(key,m,side=1)=>{
  pick(m);move(key);press('dw.'+key,side)
  assert(game.dwelling.report().work[key],'no fitting '+key)
 }
 const finish=key=>{
  for(let i=0;i<32;i++){
   const j=game.dwelling.report().work[key]
   if(!j)return
   const end=j.ends&&!j.ends.every(n=>n===2)?(j.ends[0]>j.ends[1]?1:0)+'.':''
   press('dw.'+end+key,1,!!(i%2))
  }
  assert.fail('never seated '+key)
 }
 const doIt=(key,m,side=1)=>{
  const a=events.length;start(key,m,side);finish(key)
  assert.equal(events.length,a+1,key);assert.equal(events.at(-1).id,key.slice(key.indexOf('.')+1))
 }
 function dispose(){
  off();part.dispose();part.dispose()
  assert.equal(h.seats.length+game.obstacles.length+game.scene.children.length+things.size,0)
  assert.equal(game.daily.hints().length,0)
  assert(!game.dwelling);game.daily.dispose()
 }
 function reload(){
  const previous=hash(store.plan),before=game.dwelling.report()
  assert(store.write());dispose()
  const next=fixture(memory)
  assert.equal(hash(next.store.plan),previous)
  const after=next.game.dwelling.report()
  for(const k of ['work','out','heap','clean','fitted','fresh','used'])assert.deepEqual(after[k],before[k],k)
  return next
 }
 function check(){
  const ids=new Set();let faces=0,meshes=0
  for(const root of game.scene.children){
   assert(named(root.name)&&!ids.has(root.name),root.name);ids.add(root.name)
   root.updateMatrixWorld(true)
   root.traverse(o=>{
    if(!o.isMesh)return
    meshes++
    const g=o.geometry,A=g.attributes
    assert(A.position.count>0)
    for(const k of ['position','normal','color','uv']){
     assert.equal(A[k].count,A.position.count)
     assert(A[k].array.every(Number.isFinite),o.name+' '+k)
    }
    faces+=A.position.count/3
    assert(g.boundingSphere.radius>0&&Number.isFinite(g.boundingSphere.radius))
   })
  }
  assert(faces>1000&&faces<110000,'triangles '+faces)
  return {faces,meshes}
 }
 tick()
 return {game,store,h,walk,events,ways,point,move,tick,put,pick,press,start,finish,doIt,reload,dispose,spring,check}
}

// Find a stance in front of each original contact on the shared walking
// surfaces. This is a local reach check. It does not drive a camera or
// include the movable props supplied by other lanes.
function survey(f){
 const list=joints(f.store.plan)
 for(const p of list){
  const c=f.store.plan[p.home]
  const out=['outer','join','front'].includes(p.kind)
  const level=p.kind==='slot'?c.rooms[c.open[p.id].room].level:
   p.id.includes('.')&&c.rooms[p.id.slice(2)]?c.rooms[p.id.slice(2)].level:1
  let ok=false
  const run=[.41,.65,.89,1.25,1.65,2]
  if(p.overhead||p.foot)run.push(-.46,-.78,-1.15)
  for(const d of run)for(const u of [0,-.31,.31,-.62,.62,-1,1]){
   const [x,,z]=position(p,u,0,d)
   const initial=out?ground(x,z):c.floors[level]
   const foot=f.ways.stand(x,initial,z)
   if(foot.surface==='wall'||Math.abs(foot.y-initial)>.43)continue
   if(!out&&(x<c.box[0]+c.wall||x>c.box[2]-c.wall||z<c.box[1]+c.wall||z>c.box[3]-c.wall))continue
   if(f.ways.press(x,foot.y,z,PERSON)>0)continue
   const eye=Math.min(foot.y+1.635,f.ways.brow(x,foot.y,z,0,1,.3))
   if(Math.hypot(x-p.at[0],eye-p.at[1],z-p.at[2])<2.62){ok=true;break}
  }
  assert(ok,'no standing room '+p.key)
 }
 return list.length
}
let f=fixture()
const baseline=f.check(),contacts=survey(f)
assert(f.game.daily.hints().length)
assert.deepEqual(f.store.deeds,[])
const door='slot.S.pass.door',slit='slot.S.pass.slit'
f.start(door,'paintedDoor')
assert(!f.h.get(toolId('paintedDoor')))
assert(!f.h.get('dw.rest.paintedDoor'))
f=f.reload()
f.finish(door)
assert(!f.store.plan.site.things.some(t=>t.thing==='paintedDoor'))
assert(f.game.scene.getObjectByName('dw.jamb.S.pass.door'))
f.doIt(door,'iron')
assert(!f.game.scene.getObjectByName('dw.jamb.S.pass.door'))
assert(f.h.get('dw.rest.paintedDoor'))
f.doIt('room.S.view','paintedDoor')
assert.equal(f.store.plan.site.things.find(t=>t.thing==='paintedDoor').rule,1)
f.doIt('room.S.view','iron')
assert(f.h.get('dw.rest.paintedDoor'))
f.doIt(door,'glass')
const hinge=f.h.get('dw.hinge.S.pass.door')
assert(hinge)
hinge.value=1.1;f.tick()
// One changed opening in a shared region must not erase its neighbour.
// Compare the plan, clear opening and the actual jamb entries, both on
// the live wall book and a fresh reconstruction after going away.
const wall=p=>{
 const g=masonry(p,'sole');let item
 do{item=g.next()}while(!item.done)
 return item.value.get('S.pass')
}
const book=wall(f.store.plan),adjacent=structuredClone(f.store.plan.sole.open['S.pass.door'])
const frame=p=>patch(p,'S.pass.slit').frames.find(o=>o.id==='S.pass.door')
const expected=frame(f.store.plan)
const reveal=b=>b.list.filter(e=>e.slot==='S.pass.door').map(e=>[e.kind,e.size,e.box,e.of.id])
assert(regionOf('S.pass.door').slots.includes('S.pass.slit'))
assert(reveal(book).length>0)
f.doIt(slit,'beam')
assert.equal(f.store.plan.sole.open['S.pass.slit'].size[0],.45)
const change=again(book,f.store.plan.sole)
assert(change.gone.length&&change.fresh.length)
f.doIt(slit,'glass')
again(book,f.store.plan.sole)
assert.deepEqual(f.store.plan.sole.open['S.pass.door'],adjacent)
assert.deepEqual(frame(f.store.plan),expected)
assert.equal(f.h.get('dw.hinge.S.pass.door'),hinge)
f=f.reload()
assert.deepEqual(f.store.plan.sole.open['S.pass.door'],adjacent)
assert.deepEqual(frame(f.store.plan),expected)
assert(f.h.get('dw.hinge.S.pass.door'))
const newWall=wall(f.store.plan)
assert(reveal(newWall).length>0)
assert.deepEqual(reveal(newWall),reveal(book))
f.doIt(slit,'iron')
f.doIt(slit,'iron')
assert.deepEqual(f.store.plan.sole.open['S.pass.slit'],found.sole.open['S.pass.slit'])
f.doIt(door,'iron')
assert(!f.h.get('dw.hinge.S.pass.door'))
f.dispose()

// A single pull with the material and with the empty hand. Distance
// advances the row. Elapsed frames alone are inert.
f=fixture()
const bed='winter.S.view',tap='dw.'+bed
f.pick('cloth');f.move(bed)
let hit=f.point(tap)
assert(f.h.held.strokes(hit))
f.h.grip={hit,x:0,y:0,lx:19,ly:69,stroking:true}
f.tick()
const first=structuredClone(f.game.dwelling.report().work[bed])
assert.equal(first.k,1)
for(let i=0;i<9;i++)f.tick()
assert.deepEqual(f.game.dwelling.report().work[bed],first)
f.h.grip.lx=137;f.tick();f.h.grip=null
assert.equal(f.store.plan.sole.winter.kind,'cloth')
f.start(bed,'larch')
f.put()
const drag={hit:f.point(tap)}
f.h.get(tap).rub(-91,0,drag);f.tick()
assert.equal(f.store.plan.sole.winter.kind,'cloth')
assert(!f.game.dwelling.report().work[bed])
f.start(bed,'larch')
f.put()
const g={hit:f.point(tap)}
f.h.get(tap).rub(2,104,g);f.tick()
assert.equal(f.game.dwelling.report().work[bed].k,1)
f=f.reload()
f.finish(bed)
assert.equal(f.store.plan.sole.winter.kind,'boards')
f.doIt(bed,'iron')
f.doIt('inside.S.view','larch')
assert(f.events.at(-1).reused)
assert.equal(f.store.plan.sole.rooms.view.inside,'boards')
f.doIt('inside.S.view','iron')
assert.equal(f.store.plan.sole.rooms.view.inside,'dry')
// Frost never spends a float. Warming the season reveals its trial patch.
f.pick('lime');f.move('outer.S.hill')
assert(!f.h.get('dw.outer.S.hill'))
f.spring()
f.doIt('outer.S.hill','lime')
assert.equal(f.store.plan.sole.walls['S.hill'],'full')
f.doIt('outer.S.hill','lime',-1)
assert.equal(f.store.plan.sole.walls['S.hill'],'recessed')
f.doIt('outer.S.hill','iron')
assert.equal(f.store.plan.sole.walls['S.hill'],'islands')
f.put()
for(const p of joints(found).filter(p=>p.closed)){
 f.doIt(p.key,'hand');assert.equal(f.store.plan[p.home].open[p.id].leaf,'hole')
 f.doIt(p.key,'slate');assert.equal(f.store.plan[p.home].open[p.id].leaf,'filled')
}
f.doIt('slot.F.pass.gable','hand')
f.pick('beam');f.move('join.sole');assert(!f.h.get('dw.join.sole'))
f.doIt('slot.F.pass.gable','slate')
f.doIt('join.sole','beam')
assert.equal(f.store.plan.site.passage.kind,'roof')
f.pick('beam');f.move('slot.F.pass.gable')
assert(!f.h.get('dw.slot.F.pass.gable'))
f.put()
assert(!f.h.get('dw.slot.F.pass.gable'))
f.doIt('join.sole','slate')
assert.equal(f.store.plan.site.passage.paved,'slabs')
f.doIt('front.sole','slate')
f.doIt('front.sole','beam')
assert.equal(f.store.plan.site.front.kind,'porch')
f.check()
f=f.reload()
f.doIt('front.sole','iron')
f.doIt('front.sole','slate')
f.doIt('join.sole','iron')
f.doIt('join.sole','slate')
assert.deepEqual(f.store.plan.site.front,found.site.front)
assert.deepEqual(f.store.plan.site.passage,found.site.passage)
assert.equal(f.store.plan.site.yard,'grass')
f.dispose()

// Walk the centre line of a plan-cut stair using the actual site and
// surfaces tests, with the exact pitch from the builder.
function walkFlight(f,home,direction){
 const c=f.store.plan[home],l=c.levels[0],[a,b,x,z]=l.at,u=(a+x)/2
 let y=c.floors[direction>0?0:1],last=direction>0?b-.31:z+.31
 for(let i=0;i<=88;i++){
  const v=direction>0?b-.31+(z-b+.62)*i/88:z+.31-(z-b+.62)*i/88
  const h=f.ways.pass(u,y,last,u,v)
  assert(Number.isFinite(h),'cannot walk '+home+' '+direction+' at '+[u,y,v])
  y=h;last=v
 }
 assert(Math.abs(y-c.floors[direction>0?1:0])<.01)
}
for(const h of HOMES){
 f=fixture()
 f.doIt('way.'+h,'beam')
 walkFlight(f,h,1);walkFlight(f,h,-1)
 f.doIt('way.'+h,'larch');f.put()
 // This fixture has no moving feet. dayFlightTravel exercises the
 // continuous ascent and descent on the actual walk module.
 for(const i of [0,1]){
  const peg=f.h.get('dw.ladder.'+h+i)
  assert(peg&&typeof peg.act==='function'&&typeof peg.rub==='function')
 }
 f.doIt('way.'+h,'iron')
 assert(!f.h.get('dw.ladder.'+h+'0'))
 f.dispose()
}


// Numerical close-ups at full scale. No camera output or GPU. Shoot
// through the aperture, the bed of putty and both edges of the stiles.
function shoot(roots,p,n,far=1.5){
 const ray=new T.Raycaster(V(...p),V(...n),0,far)
 return ray.intersectObjects(roots,true)
}
function aperture(f){
 const c=f.store.plan.sole,o=c.open['S.pass.slit'],[w,h]=o.size
 const roots=['dw.light.S.pass.slit','dw.lining.sole'].map(s=>f.game.scene.getObjectByName(s))
 assert(roots.every(Boolean))
 const near=(u,v)=>shoot(roots,[1.12,o.sill+v,o.at+u],[-1,0,0])
 const centre=near(.018,h*.33)
 assert(centre.length>0&&centre.every(h=>h.object.material.transparent),'lining or rail across the opening')
 let beams=0
 for(let i=0;i<21;i++){
  for(const side of [-1,1]){
   const y=(i+.35)*h/21,x=(i+.35)*w/21-w/2
   for(const hits of [near(side*(w/2-.0009),y),near(x,side===1?h-.001:.001)]){
    assert(hits.some(h=>!h.object.material.transparent),'gap from reveal to glass')
    beams++
   }
  }
 }
 for(let i=0;i<19;i++)for(let j=0;j<7;j++){
  assert(near(w*((i+.17)/19-.5),h*(j+.37)/7).length,'unbedded glass')
  beams++
 }
 return beams
}
function niche(f,home){
 const c=f.store.plan[home],n=c.niche
 const reach=home==='sole'?[n.at,c.floors[1],c.cross.z[1]+.52]:[c.box[2]-c.wall-.52,c.floors[1],n.at]
 assert(f.ways.press(...reach,PERSON)<=0,'standing room at '+home)
 const root=f.game.scene.getObjectByName('dw.lining.'+home)
 assert(root)
 root.traverse(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++)assert(!kept(c,a.getX(i),a.getY(i),a.getZ(i)),'recess coated in '+home)
 })
 // A board spanning the circle could have no vertices in it.
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(Math.hypot(i,j)<=4){
  const at=home==='sole'?[n.at+i*.108,n.y+j*.108,reach[2]]:[reach[0],n.y+j*.108,n.at+i*.108]
  const dir=home==='sole'?[0,0,-1]:[1,0,0]
  assert.equal(shoot([root],at,dir,.54).length,0,'niche screen')
 }
}
function stoolProbe(){
 const model=()=>{
  const k=batch(693),root=new T.Group()
  stool(k,.45)
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide})
  k.show(root,{dry:mat})
  const a=root.children[0].geometry.attributes
  assert(a.uv.array.every(Number.isFinite))
  const scan=u=>shoot([root],[u,.30,-.107],[0,-1,0],.31)[0].point.y
  const mid=scan(.003),ends=(scan(-.22)+scan(.22))/2
  assert(ends-mid>.0028&&ends-mid<.0045,'thumb wear in metres')
  assert(new Set(a.color.array).size>64)
  const p=[...a.position.array]
  root.children[0].geometry.dispose();mat.dispose()
  return {p,dip:Math.round((ends-mid)*10000)/10}
 }
 const first=model()
 assert.deepEqual(first,model())
 return first.dip
}
const wornMm=stoolProbe()
f=fixture();f.spring()
f.doIt(slit,'glass')
f.doIt('inside.S.hill','lime')
f.doIt('outer.S.pass','lime')
const rays=aperture(f)
f.doIt(slit,'beam')
f.doIt(slit,'glass')
f.doIt('inside.S.hill','larch')
assert.equal(aperture(f),rays)
f.doIt('inside.F.up','larch')
f.doIt('way.faggio','beam')
f.doIt('room.F.up','cloth')
walkFlight(f,'faggio',1);walkFlight(f,'faggio',-1)
for(const h of HOMES)niche(f,h)
f.doIt('floor.S.low','slate')
let stable=f.game.scene.getObjectByName('dw.stable.sole')
const stone=shoot([stable],[1.13,-2.05,-7],[0,-1,0])
assert(stone.length&&Math.abs(stone[0].point.y-found.sole.floors[0])<.018)
f.doIt('floor.S.low','larch')
assert(!stable.parent)
f.doIt('floor.S.low','iron')
assert(!f.game.scene.getObjectByName('dw.stable.sole'))
f=f.reload()
assert.equal(aperture(f),rays)
for(const h of HOMES)niche(f,h)
f.dispose()
console.log('dwelling close-up geometry', {raysPerSlit:rays,wornMm})

// Check both winter boxes at room scale, a clear entry, the reserved
// wall and the shaft of light after cutting through the warm ceiling.
for(const home of HOMES){
 f=fixture()
 const S=home==='sole',id=S?'S.view':'F.up',sky=S?'S.sky.pass':'F.sky.hill'
 f.doIt('winter.'+id,'larch')
 let c=f.store.plan[home],root=f.game.scene.getObjectByName('dw.lining.'+home)
 const [a,b,x,z]=c.winter.box,y=c.floors[1]
 const hits=shoot([root],[(a+x)/2+.029,y+.62,(b+z)/2+.039],[0,1,0],2.3)
 assert(hits.length&&Math.abs(hits[0].point.y-(y+c.winter.height))<.07,'room height '+id)
 const approach=S?[1.15,y,-6.02]:[-4.35,y,-3.76]
 assert(f.ways.press(...approach,PERSON)<=0,'winter entry '+home)
 niche(f,home)
 const [u,v]=c.open[sky].at
 const solid=shoot([root],[u+.12,y+.64,v+.08],[0,1,0],3)
 assert(solid.length)
 f.pick('glass');f.move('sky.'+sky)
 assert(f.h.get('dw.sky.'+sky).root.position.y<solid[0].point.y-.03,'handle above ceiling')
 f.doIt('sky.'+sky,'glass')
 root=f.game.scene.getObjectByName('dw.lining.'+home)
 const light=f.game.scene.getObjectByName('dw.light.'+sky)
 const path=shoot([root,light],[u+.12,y+.64,v+.08],[0,1,0],3)
 assert(path.length&&path.every(i=>i.object.material.transparent),'board across skylight '+sky)
 f.doIt('sky.'+sky,'iron')
 f.doIt('winter.'+id,'iron')
 f.dispose()
}

// The old field door does not protect either passage. Snow checks the
// current leaf, including its removal and the choice to sleep next door.
for(const home of HOMES){
 const key='slot.'+(home==='sole'?'S.pass.door':'F.pass.door')
 let t=fixture()
 const open=()=>t.game.journey.missing('snow').includes('door')
 assert(open())
 t.doIt(key,'larch');assert(!open())
 t=t.reload();assert(!open())
 t.doIt(key,'iron');assert(open())
 t.doIt(key,'glass');assert(!open())
 assert.equal(t.store.deed({by:1,do:'put',what:'home',is:home==='sole'?'faggio':'sole'}),true)
 assert(open())
 t.dispose()
}
// The trestle holds the height earned with a visitor after they walk away.
// Their mark stays on the finished beam but they cannot lift it remotely.
for(const [enter,exit] of [['joined','parted'],['welcomed','departed']]){
 let t=fixture()
 const say=(event,id)=>t.game.daily.emit(event,{id})
 const lift=()=>t.game.dwelling.report().lifts[0]
 say('welcomed','teresa');say(enter,'teresa')
 t.start('prop.sole','beam');say(exit,'jaco')
 t.press('dw.0.prop.sole');assert.deepEqual(lift().ends,[1,1])
 say(exit,'teresa');assert.equal(lift().helper,null)
 t=t.reload()
 t.press('dw.0.prop.sole');assert.deepEqual(lift().ends,[2,1]);assert.equal(lift().helper,null)
 t.finish('prop.sole');assert.equal(t.events.at(-1).helper,'teresa')
 say('joined','aldo');say('welcomed','teresa');say('parted','aldo')
 t.start('prop.faggio','beam');assert.equal(lift().helper,'teresa')
 t.game.company={present:()=>false}
 t.press('dw.0.prop.faggio');assert.deepEqual(lift().ends,[1,0]);assert.equal(lift().helper,null)
 t.dispose()
}

// A connected route, from the two first repairs through a playable home
// in each cabin. Check that the ledger balances across interruptions.
f=fixture()
f.game.daily.emit('joined',{id:'aldo'})
for(const home of HOMES){
 const S=home==='sole',roof='roof.'+home,room=S?'S.view':'F.up'
 f.doIt('slot.'+(S?'S.pass.door':'F.pass.door'),'larch')
 f.doIt('winter.'+(S?room:'F.down'),S?'larch':'lime')
 f.start('prop.'+home,'beam')
 assert(f.game.dwelling.report().lifts.length===1)
 f.press('dw.0.prop.'+home)
 assert.deepEqual(f.game.dwelling.report().lifts[0].ends,[1,1])
 f=f.reload()
 f.finish('prop.'+home)
 assert.equal(f.events.at(-1).helper,'aldo')
 assert(!f.h.get('dw.0.prop.'+home))
 f.doIt(roof,'beam')
 f.doIt(roof,'slate')
 if(S){
  f.start(roof,'iron')
  f.press('dw.'+roof)
  assert(f.store.plan[home].roof.off)
  f=f.reload();f.finish(roof)
  assert.equal(f.store.plan[home].roof.state,'gone')
  f.doIt(roof,'beam')
  f.doIt(roof,'beam')
  f.doIt(roof,'larch')
  for(const face of f.store.plan[home].firm.faces)f.doIt('upper.'+face,face==='S.valley'?'glass':'larch')
  f.doIt('sky.S.sky.pass','glass')
  f.start(roof,'slate');f.press('dw.'+roof)
  assert(f.store.plan[home].roof.on)
  f=f.reload();f.finish(roof)
  assert(!f.store.plan[home].roof.on)
 }
 f.doIt('prop.'+home,'iron')
 f.doIt('slot.'+(S?'S.field.eye':'F.valley.eye'),'glass')
 f.doIt('floor.'+room,'larch')
 f.doIt('room.'+room,'cloth')
 f.doIt('inside.'+room,'larch',-1)
 f.game.daily.emit('heated',{home})
}
assert.equal(f.store.plan.site.home,'sole')
assert.equal(f.store.plan.site.other,'guests')
assert.equal(f.game.daily.count('wood'),2)
assert.equal(f.h.seats.length,2)
for(const home of HOMES){
 const c=f.store.plan[home],b=c.beds[0],o=c.open[b.wakes],p=faceAt(c,b.wakes,o.at,o.sill).at
 const [l,v,r,t]=b.at,x=(l+r)/2,z=(v+t)/2
 const hit={point:V(x,c.floors[1]+.4,z)}
 const seats=f.h.seats.map(fn=>fn(hit)).filter(Boolean)
 assert.equal(seats.length,1)
 assert(seats[0].lying&&seats[0].head>c.floors[1]+.6)
 assert.equal(seats[0].yaw,Math.atan2(x-p[0],z-p[2]))
}
f.put()
const complete=f.check(),report=f.game.dwelling.report()
for(const h of HOMES){
 const {dry,finished,warm}=report.homes[h]
 assert(dry&&warm&&finished)
}
assert(complete.faces>baseline.faces)
f=f.reload()
assert.deepEqual(f.check(),complete)
const before=f.game.dwelling.report()
before.homes.sole.finished=false;before.heap.slate=12345
assert(f.game.dwelling.report().homes.sole.finished)
assert.notEqual(f.game.dwelling.report().heap.slate,12345)
f.doIt('room.F.up','cloth',-1)
assert.equal(f.store.plan.site.home,'faggio')
assert.deepEqual(f.store.plan.sole.rooms.view.use,['guests','sleep'])
assert.equal(f.store.plan.site.other,'guests')
f=f.reload()
f.doIt('room.S.view','cloth',-1)
assert.equal(f.store.plan.site.home,'sole')
f.dispose()

// The same piece is available again after a dry fit is pulled out. A
// repeated return, a reload or a move between cradles never duplicates it.
f=fixture()
const budget=()=>{
 const r=f.game.dwelling.report()
 for(const m of MATERIALS)if(m!=='iron'){
  const sum=(r.out[m]?.n||0)+(r.heap[m]||0)+Object.values(r.fitted).filter(k=>k===m).length+
   Object.values(r.work).filter(j=>j.m===m).length
  assert.equal(sum,r.fresh[m]||0,'unexpected stock of '+m)
  assert((r.clean[m]||0)<=(r.heap[m]||0))
 }
}
budget()
f.pick('larch');f.put();f.pick('larch')
assert.equal(f.game.dwelling.report().out.larch.used,0)
budget()
for(let i=0;i<3;i++){
 f.start(bed,'larch');budget()
 f=f.reload();budget()
 f.pick('iron');f.move(bed);f.press(tap);budget();f.put();budget()
 f.doIt(bed,'cloth');budget()
 f.doIt(bed,'larch');budget()
 f.doIt(bed,'iron');budget()
}
f.start(bed,'larch');budget()
assert.equal(f.store.deed({do:'frame',room:'S.view',kind:'cloth',box:[1.62,-8.05,3.62,-6.05],height:2,by:2}),true)
const previous=f.store.plan.sole.winter
// A newer owner's fitting wins. The old job releases its reserved wood.
f.h.get(tap).act(f.point(tap));f.tick()
assert.deepEqual(f.store.plan.sole.winter,previous)
assert(!f.game.dwelling.report().work[bed]);budget()
f.dispose()
console.log('dwelling integration: gestures, daily, joinery, adjacency, both stairs, two homes, stock and teardown', {contacts,baseline,complete})

// Optional reference check. Accept the design file only by explicit
// path. Replay legal deeds in the real store and make each set of parts.
// Print any pre-existing discrepancies in the supplied reference.
if(process.argv[2]){
 const {homes,also}=JSON.parse(readFileSync(process.argv[2],'utf8'))
 for(const [name,goal] of Object.entries({...homes,...also})){
  const {bad,deeds}=faults(goal,{strict:true})
  for(const [reason,d] of bad){
   console.log('reference skipped',name,reason,d)
   assert(name==='box'&&reason==='pier'&&d.room==='S.hill'&&d.do==='fire')
  }
  const skipped=bad.map(([_,d])=>JSON.stringify(d))
  f=fixture(box(),deeds.filter(d=>!skipped.includes(JSON.stringify(d))))
  const shape=f.check()
  f=f.reload()
  assert.deepEqual(f.check(),shape)
  console.log('reference',name,shape)
  f.dispose()
 }
}
