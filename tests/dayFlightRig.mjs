import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {Group} from 'three'
import {found,hash,may} from '../src/plans.js'
import {follow} from '../src/site.js'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {daily} from '../src/day/daily.js'
import {joints,offer} from '../src/day/dwellingPlan.js'
import {endPoints} from '../src/day/dwellingWork.js'

const stub=new URL('./dayFlightSink.mjs',import.meta.url).href
const base=new URL('../src/day/',import.meta.url).href
const hook=registerHooks({resolve(id,ctx,next){
 const file=ctx.parentURL?.startsWith(base)&&ctx.parentURL.slice(base.length)
 if(file==='walk.js'&&id==='./landscape.js'||['dwelling.js','dwellingFinish.js','dwellingFit.js'].includes(file)&&id==='./dwellingCraft.js')
  return {url:stub,shortCircuit:true}
 return next(id,ctx)
}})
const load=async()=>{
 try{
  const walk=await import('../src/day/walk.js')
  const dwelling=await import('../src/day/dwelling.js')
  return {walk,dwelling}
 }finally{hook.deregister()}
}
const modules=await load()
export function rig(deeds=[],saved){
 let text=saved
 const store=openStore({box:{getItem:()=>text,setItem:(_,t)=>text=t}})
 if(saved)assert(store.load())
 else assert.equal(hash(store.plan),hash(found))
 for(const d of deeds){
  assert.equal(may(store.plan,d,6),true)
  assert.equal(store.deed({...d,by:1},{month:6}),true)
 }
 follow(store.plan)
 const things=new Map(),built=[],sounds=[],changes=[]
 function on(id,root,options){
  assert(!things.has(id)&&id.length<=40&&root.parent&&root.children.length,id)
  const t={id,root,...options,value:options.start||0}
  things.set(id,t)
  return t
 }
 const hands={held:null,seats:[],ready:true,refile(){},get:id=>things.get(id),
  press:on,loose:on,hinge:on,
  take(t){assert(!this.held&&things.get(t.id)===t);this.held=t;t.taken?.();return true},
  remove(id){assert(things.has(id),id);if(this.held?.id===id)this.held=null;things.delete(id)}}
 const game={store,daily:daily(store),hands,scene:new Group(),camera:Object.assign(new Group(),{aspect:1.78,fov:60}),
  journey:startJourney({kept:store.days}),shadow:{ask(){}},sound:(key)=>sounds.push(key),solids:[],obstacles:[]}
 const media=globalThis.matchMedia
 let walking
 try{
  globalThis.matchMedia=()=>({matches:true})
  walking=modules.walk.make(game,store.plan)
 }finally{globalThis.matchMedia=media}
 const {walk}=game,{ways}=walk
 const part=modules.dwelling.make(game,store.plan)
 const off=store.hear((d,p)=>{
  changes.push(d)
  walking.refresh(d,p)
  part.refresh(d,p)
 })
 const stop=game.daily.on('built',q=>built.push(q))
 const book=game.daily.book('dwelling')
 const tick=()=>part.tick(1/60)
 function stand(point,yaw=0){
  const [x,y,z]=point
  walk.place(x,z,yaw,0,y)
  walking.tick(0)
  tick()
 }
 const pose=()=>[walk.data.x,walk.data.y,walk.data.z]
 function hit(t,side=1){
  assert(t)
  const point=t.root.localToWorld(game.camera.position.clone().set(side*.047,0,.012))
  return {thing:t,point,distance:point.distanceTo(game.camera.position)}
 }
 function grip(home,i){
  const t=hands.get('dw.ladder.'+home+i)
  assert(t,'missing grip '+home+i)
  const q=hit(t)
  assert(q.distance<=t.reach,'grip out of reach')
  const ok=t.tap(q)
  walking.tick(0);tick()
  return ok
 }
 function put(){
  const t=hands.held
  if(!t)return
  const rack=hands.get('dw.rack.'+t.dwellingPiece)
  assert(rack.accepts(t)&&rack.accept(t));tick()
  assert.equal(hands.held,null)
 }
 function take(m){
  if(hands.held?.dwellingPiece!==m)put()
  if(m&&m!=='hand'&&!hands.held){
   const t=hands.get('dw.carry.'+m)
   if(t)hands.take(t)
   else assert(hands.get('dw.rack.'+m).tap())
   assert.equal(hands.held?.dwellingPiece,m)
  }
  tick()
 }
 const joint=key=>joints(store.plan).find(q=>q.key===key)
 const offered=(key,m,side=1)=>offer(store.plan,joint(key),m,side,game.journey.now.month)
 function contact(key,i=null,side=1){
  const p=joint(key),h=hands.held
  game.camera.position.fromArray(i===null?p.at:endPoints(p)[i])
  game.camera.position.y+=.57;tick()
  const id='dw.'+(i===null?'':i+'.')+key,t=hands.get(id)
  assert(t,id)
  const q=hit(t,side)
  assert(q.distance<=t.reach)
  const ok=h?t.accepts(h,q)&&t.accept(h,q):t.tap(q)
  tick()
  return !!ok
 }
 function start(key,m,side=1){
  assert(offered(key,m,side),'not offered '+[key,m,side])
  take(m)
  assert(contact(key,null,side),'could not fit '+key)
  assert(book.work[key])
 }
 function finish(key){
  const before=built.length
  for(let n=0;book.work[key];n++){
   assert(n<14,'not finishing '+key)
   const ends=book.work[key].ends
   const i=ends&&ends.some(q=>q<2)?Number(ends[0]>ends[1]):null
   assert(contact(key,i),'stroke '+key+' '+i)
  }
  assert.equal(built.length,before+1)
  put()
  return built.at(-1)
 }
 const job=(key,m,side=1)=>{start(key,m,side);return finish(key)}
 function save(){
  store.walk=walk.data;store.days=game.journey.keep()
  assert(store.write());return text
 }
 function dispose(){
  off();stop();part.dispose();walking.dispose();game.daily.dispose()
  assert.equal(things.size+hands.seats.length+ways.fixtures.length+game.scene.children.length+game.obstacles.length,0)
 }
 return {store,hands,scene:game.scene,game,walk,walking,ways,book,part,built,changes,sounds,
  stand,pose,hit,grip,joint,offered,put,take,contact,start,finish,job,tick,save,dispose}
}
