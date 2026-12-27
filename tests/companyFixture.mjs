import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {surfaces} from '../src/surfaces.js'
import {ground} from '../src/site.js'
import {daily} from '../src/day/daily.js'
import {make} from '../src/day/company.js'
import {ids} from '../src/day/companyLife.js'

const memory=()=>{let value=null;return {getItem(){return value},setItem(_,text){value=text}}}
const events=['declined','departed','welcomed','helped','served','joined','parted','shared','moved','gathered']
function world(raw=null){
 const box=memory(),store=openStore({box})
 if(raw){box.setItem('',raw);assert.equal(store.load(),true)}
 const d=daily(store),journey=startJourney({kept:store.days}),log=[]
 for(const key of events)d.on(key,e=>log.push([key,e]))
 const save=()=>{store.days=journey.keep();return store.text()}
 return {store,journey,daily:d,log,save}
}
const legal=/^[a-zA-Z0-9._ -]{1,40}$/
const finite=a=>a.length===3&&a.every(Number.isFinite)
function assembly(raw=null,load){
 const game=world(raw),{store,daily,journey}=game,registered=new Map(),log=game.log
 const scene=new T.Scene(),camera=new T.PerspectiveCamera()
 const data={x:-4.6,z:1.6,y:ground(-4.6,1.6)}
 const walk={data,ways:surfaces({},store.plan),seat:null,
  sit(to){this.seat=to;Object.assign(data,{x:to.x,y:to.y,z:to.z});camera.position.set(to.x,to.head,to.z)},
  stand(){this.seat=null}}
 camera.position.set(data.x,data.y+1.6,data.z)
 const add=(id,root,o)=>{
  assert.match(id,legal);assert(!registered.has(id),id)
  const box={setSensor(){return this},setTranslation(){return this}}
  const R={ColliderDesc:{capsule:()=>box,cuboid:(...n)=>{assert(n.every(x=>x>0));return box}}}
  assert(o.shape(R).length)
  const item={id,root,...o,body:{setTranslation(at){item.at=at.toArray()}}}
  registered.set(id,item);return item
 }
 const hands={get:n=>registered.get(n),press:add,loose:add,sitOn:to=>walk.sit(to),remove(id,keep){
  const a=registered.get(id);assert(a,id);a.root.removeFromParent();registered.delete(id)
  if(!keep)store.drop(id)
 },put(a,p){a.root.position.copy(p)}}
 const sounds=[],shadows=[],poses=new Set(),made=[],released=[]
 const factory=async(_,id)=>{
  assert(ids.includes(id));made.push(id)
  return {root:new T.Group(),tick(dt,o){
   assert(finite(o.look));if(o.hand)assert(finite(o.hand))
   assert(Number.isFinite(o.speed));assert(dt>=0)
   poses.add(o.action)
  },dispose(){released.push(id)}}
 }
 Object.assign(game,{scene,camera,walk,hands,shadow:{ask(p,r){assert(finite(p)&&r>0);shadows.push(p)}},
  dress:m=>m,sound(k,g){assert(Number.isFinite(g));sounds.push(k)}})
 const part=make(game,store.plan,load||factory),rep=game.company.report
 const flush=async()=>{part.tick(0);await Promise.resolve();await Promise.resolve();await Promise.resolve();part.tick(0)}
 async function go(key,ok=true){
  const t=registered.get('co.'+key)
  assert(t,'missing '+key+' on day '+journey.now.day+' among '+[...registered.keys()])
  const hit={thing:t,point:t.root.position.clone(),normal:new T.Vector3(0,1,0)}
  const v=t.act(hit)
  if(ok)assert.notEqual(v,false,'no response from '+key+' on day '+journey.now.day)
  await flush();return v
 }
 async function walkIn(){
  await flush()
  for(let i=0;i<310;i++){
   const a=rep().walkers
   if(a.every(w=>w.here&&w.at!==null))return
   assert(a.every(w=>!w.blocked&&!w.error),JSON.stringify(a))
   part.tick(.12)
   if(i%9===8)await flush()
  }
  assert.fail('did not arrive '+JSON.stringify(rep().walkers))
 }
 async function night(){
  walk.stand();journey.night();await flush()
 }
 function close(){
  part.dispose();part.dispose()
  assert.equal(registered.size,0);assert.equal(scene.children.length,0)
  assert.deepEqual(made.sort(),released.sort());assert.equal(daily.hints().length,0)
  assert.equal(game.company,undefined)
 }
 return {...game,part,poses,shadows,sounds,log,rep,flush,go,walkIn,night,close,registered}
}
function geometry(scene){
 let draws=0,triangles=0
 const names=new Set()
 scene.traverse(o=>{
  if(o.name){assert.match(o.name,legal);assert(!names.has(o.name),o.name);names.add(o.name)}
  if(!o.isMesh)return
  const g=o.geometry
  assert(g.index&&g.attributes.position.count===g.attributes.color.count)
  for(const k of ['position','normal','color'])assert(g.attributes[k].array.every(Number.isFinite))
  assert(g.boundingSphere&&Number.isFinite(g.boundingSphere.radius))
  draws++;triangles+=g.index.count/3
 })
 assert(draws<=13&&triangles<55000,{draws,triangles})
 return {draws,triangles}
}

export {world,assembly,geometry}
