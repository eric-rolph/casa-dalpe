import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import * as T from 'three'
import {guard} from '../src/contract.js'
import {make} from '../src/day/path.js'
import {bears,patches,stage} from '../src/day/pathPlants.js'
import {daily} from '../src/day/daily.js'
import {ground} from '../src/site.js'
import {startJourney} from '../src/journey.js'
import {openStore} from '../src/store.js'
import {surfaces} from '../src/surfaces.js'

const recipes='../src/day/tableLife.js'
const kitchen=existsSync(new URL(import.meta.resolve(recipes)))?(await import(recipes)).tableLife:null
const box={getItem(){return this.save},setItem(k,s){this.save=s},removeItem(){delete this.save}}
const store=openStore({box}),walk={data:{x:2,y:0,z:1,room:''},ways:surfaces({},store.plan)}
const hooks=new Map(),names=new Map(),hits=[]
const hands={
 press(id,root,options){
  assert.match(id,/^path\.pick\.\w+$/)
  assert.ok(id.length<=40&&!hooks.has(id))
  const t={id,root,...options}
  hooks.set(id,t)
  return t
 },
 get:id=>hooks.get(id),
 remove(id){assert.ok(hooks.delete(id))}
}
const game={
 daily:daily(store),store,walk,hands,journey:startJourney(),scene:new T.Scene(),camera:new T.PerspectiveCamera(),
 sound:(k,v)=>hits.push([k,v]),blocked:walk.ways.blocked,
 name(id,m){if(m){assert.ok(!names.has(id));names.set(id,m)}else names.delete(id)},
 find:k=>names.get(k)
}
const {journey}=game,share=game.daily,table=kitchen?.(game,()=>{})
let part=make(guard(game,['path']),store.plan)
const report=()=>game.path.report()
const bed=id=>report().patches.find(p=>p.id===id)
const hook=id=>hands.get('path.pick.'+id)
const tick=(n=1)=>{for(let i=0;i<n;i++)part.tick(1/30)}
function stepTo(x,z){
 Object.assign(walk.data,{x,z,y:ground(x,z)})
 game.camera.position.set(x,walk.data.y+1.635,z)
 tick()
}
function point(id){
 const [x,,z]=bed(id).at
 stepTo(x,z+.93)
}
function save(){
 store.days=journey.keep();store.walk=walk.data
 assert.equal(store.write(),true)
 assert.deepEqual(store.things,{})
}
const events=[]
const off=share.on('picked',e=>{
 assert.ok(share.count(e.key)>=e.n,'picker must credit the pantry before emitting')
 if(table)assert.equal(table.tray()[0],e.key)
 events.push({...e})
})
function pick(id){
 const t=hook(id),p=bed(id),n=p.key==='apple'?2:1
 assert.ok(p.ready&&t?.when(),id)
 point(id)
 const before=share.count(p.key),num=events.length
 assert.equal(t.act(),true)
 assert.equal(events.length,num+1);assert.deepEqual(events.at(-1),{key:p.key,n})
 assert.equal(t.act(),false);assert.equal(t.when(),false)
 assert.equal(share.count(p.key),before+n)
 assert.ok(!hook(id)&&!bed(id).ready)
 assert.equal(bed(id).last,journey.now.day)
 assert.ok(report().carrying>0)
 return t
}
assert.ok(Object.isFrozen(game.path))
assert.equal(names.size,1);assert.equal(hooks.size,13)
assert.equal(report().patches.length,17)
assert.equal(new Set(patches.map(p=>p.key)).size,11)
assert.ok(walk.ways.blocked(16.15,ground(16.15,8.04),8.04,.15))
assert.deepEqual(share.hints().map(h=>h.id),['path'])
walk.data.room='S.hill';assert.deepEqual(share.hints(),[]);walk.data.room=''
const snapshot=report()
snapshot.patches[0].at[0]=0;snapshot.birds[0].at[1]=0
assert.ok(bed('beech').at[0]<-10&&report().birds[0].at[1]>1)
const old=hook('beech')
assert.equal(old.act(),false)
point('beech');hands.held={};assert.equal(old.act(),false);hands.held=null
const pull={thing:old}
hands.grip=pull
old.rub(8,2,pull);tick()
assert.ok(old.root.rotation.y>0&&bed('beech').ready)
hands.grip=null;tick(22)
assert.equal(old.root.rotation.y,0)
save()
old.rub(7,4,pull)
assert.equal(store.load(),true)
assert.equal(old.act(),false,'a gesture from the previous book cannot commit')
tick()
assert.ok(hook('beech')!==old)
pick('beech')
save()
const held=hook('coppice')
pick('coppice')
assert.equal(store.load(),true);tick()
assert.ok(!bed('beech').ready&&bed('coppice').ready)
assert.equal(held.act(),false)
assert.equal(share.count('porcini'),1);assert.equal(share.count('hazelnut'),0)
assert.equal(report().carrying,0)
assert.ok(!share.spend({porcini:1,thyme:1}));assert.equal(share.count('porcini'),1)
for(const {id} of report().patches.filter(p=>p.ready))pick(id)
tick(25)
assert.equal(report().carrying,0)
assert.equal(hooks.size,0)
assert.deepEqual(share.bag,{porcini:2,hazelnut:2,chanterelle:1,thyme:3,rosehip:2,berry:1,apple:2,quince:1})
assert.ok(journey.keep().goal>0&&hits.some(([k])=>k==='root')&&hits.some(([k])=>k==='pluck'))
assert.deepEqual(share.hints(),[])
if(table){
 const dishes=[]
 const served=share.on('cooked',e=>dishes.push(e.key))
 for(const [keys,form] of [[['porcini','thyme'],'skillet'],[['apple','apple','lemon'],'jam'],[['quince','honey','lemon'],'jam']]){
  for(const k of keys)assert.ok(table.add(k),k)
  const dish=table.current()
  assert.ok(dish.page>=0);assert.equal(dish.key,form)
  assert.ok(table.pan());save()
  assert.equal(store.load(),true);tick()
  assert.equal(table.current().id,dish.id)
  for(let i=0;i<10&&table.next();i++)assert.ok(table.pan())
  assert.equal(dishes.at(-1),form);assert.equal(table.plate().key,form)
  assert.ok(table.dine(false))
 }
 assert.deepEqual(dishes,['skillet','jam','jam'])
 assert.equal(share.count('quince'),0);assert.equal(share.count('apple'),0)
 assert.equal(share.count('jam'),2);assert.equal(share.count('skillet'),1)
 served()
 console.log('Hearth integration OK. Pantry, basket, save mid-prep, three recipes, portions and eating.')
}else console.log('Hearth integration omitted. tableLife.js is absent in this tree.')
save()
const prior=store.text(),beforeRestart=report().patches
part.dispose();part.dispose();tick()
assert.equal(hooks.size,0);assert.equal(names.size,0)
assert.equal(share.hints().length,0);assert.equal(game.scene.children.length,0)
assert.equal(game.path,undefined)
assert.ok(!walk.ways.blocked(16.15,ground(16.15,8.04),8.04,.15))
assert.equal(store.load(),true);part=make(game,store.plan)
assert.deepEqual(report().patches,beforeRestart);assert.deepEqual(JSON.parse(store.text()).books,JSON.parse(prior).books)
const second=openStore({box})
assert.ok(second.load())
assert.deepEqual(second.book('path'),share.book('path'))
assert.deepEqual(second.book('pantry'),share.bag)
assert.deepEqual(startJourney({kept:second.days}).now,journey.now)
table?.dispose()
off()
const night=()=>{journey.night();tick();return report()}
stepTo(3,2)
night()
assert.deepEqual(report().patches.filter(p=>p.ready).map(p=>p.id),['scree','verge','bend','stone'])
night()
assert.ok(bed('beech').ready&&bed('cotogno').ready&&bed('gold').ready)
const actual=new Map(),seasons=[],used=new Set()
let day=0,maxTris=0,maxDraws=0
function checkGeometry(){
 let count=0,draws=0
 game.scene.traverse(o=>{
  if(!o.isMesh)return
  const {geometry:g}=o
  const positions=g.attributes.position
  assert.ok(positions?.count>0,o.name)
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),o.name)
  if(g.index)assert.ok(g.index.array.every(i=>i>=0&&i<positions.count),o.name)
  if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name)
  count+=(g.index?.count||positions.count)/3*(o.isInstancedMesh?o.count:1);draws++
 })
 assert.ok(count>10000&&count<255000&&draws<=41,[count,draws].join('/'))
 maxTris=Math.max(maxTris,count);maxDraws=Math.max(maxDraws,draws)
}
for(let i=0;i<83;i++){
 const r=report()
 assert.ok(r.day>day);day=r.day
 if(seasons.at(-1)!==r.season){seasons.push(r.season);checkGeometry()}
 const sig=r.season+' '+r.month.toFixed(4)
 const previous=actual.get(sig)
 if(previous)assert.deepEqual(r.patches.map(p=>p.stage),previous)
 actual.set(sig,r.patches.map(p=>p.stage))
 for(let j=0;j<patches.length;j++){
  const p=patches[j],q=r.patches[j]
  assert.equal(q.stage,stage(p,r))
  assert.equal(q.ready,bears(p,q.stage),sig+' '+p.id)
  assert.equal(!!q.handle,q.ready);assert.equal(!!hook(p.id),q.ready)
  if(q.ready)used.add(p.id)
 }
 assert.equal(hooks.size,r.patches.filter(p=>p.ready).length)
 if(r.season==='winter')assert.ok(r.patches.filter(p=>p.ready).every(p=>['hazelnut','rosehip'].includes(p.key)))
 if(r.season==='spring')assert.ok(bed('ramsons').ready&&!bed('glade').ready&&!bed('beech').ready)
 if(r.season==='summer'&&r.month>7.75)assert.ok(bed('runner').ready&&bed('glade').ready&&bed('gold').ready)
 if(r.season==='autumn'&&r.month>10.8)assert.equal(bed('crab').stage,'spent')
 if(i%5===0){const last=report();part.refresh({},store.plan);assert.deepEqual(report(),last)}
 night()
}
assert.equal(used.size,patches.length)
assert.deepEqual(seasons.slice(0,7),['autumn','winter','spring','summer','autumn','winter','spring'])
assert.ok(Object.keys(share.book('path').picked).length<=patches.length)
assert.ok(JSON.stringify(share.book('path')).length<600)
store.clear();tick()
assert.ok(report().patches.every(p=>!p.last))
part.dispose()
assert.equal(hooks.size,0);assert.equal(names.size,0);assert.equal(game.scene.children.length,0)
console.log('Path OK. 83 successive days,',actual.size,'dates,',used.size,'beds. Largest sampled full scene',maxTris,'triangles,',maxDraws,'meshes before culling.')
