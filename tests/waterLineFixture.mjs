import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore} from '../src/store.js'
import {may} from '../src/plans.js'
import {daily} from '../src/day/daily.js'
import {startJourney} from '../src/journey.js'
import {surfaces,PERSON} from '../src/surfaces.js'
import {follow} from '../src/site.js'
import {positions} from '../src/day/winterWork.js'
import {waterLine} from '../src/day/waterLine.js'

// Pure hand / storage fixture. No window, physics engine or renderer.
// Accept a real winterWork factory to exercise the shared vessel path.
export function fixture({memory=new Map(),winterWork,sky={},season}={}){
 const store=openStore({box:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}})
 store.load();follow(store.plan)
 const life=daily(store),scene=new T.Scene(),ways=surfaces({},store.plan)
 const journey=startJourney({kept:season==null?store.days:{...startJourney().keep(),season}})
 const controls=new Map(),names=new Map(),filings=new Set(),sounds=[],events=[],receipts=[],fills=[]
 const record=(id,root,o)=>{
  assert.match(id,/^[\w .-]{1,40}$/)
  assert(!controls.has(id),id)
  const t={id,root,...o}
  controls.set(id,t)
  return t
 }
 const hands={ready:true,held:null,time:0,grip:null,get:id=>controls.get(id),
  press(id,root,o){
   assert.equal(o.shape,'box')
   assert(o.box instanceof T.Box3&&!o.box.isEmpty())
   const t=record(id,root,{kind:'press',...o})
   t.q=root.getWorldQuaternion(new T.Quaternion());t.p=root.getWorldPosition(new T.Vector3())
   t.body={setRotation:q=>{t.q=q.clone()},setTranslation:p=>{t.p=p.clone()}}
   return t
  },
  loose(id,root,o){
   const saved=store.thing(id)
   if(saved){root.position.fromArray(saved.at);root.quaternion.fromArray(saved.turn)}
   return record(id,root,{kind:'loose',...o})
  },
  store(t){
   assert(store.put(t.id,{kind:t.sort||t.id,at:t.root.position.toArray(),turn:t.root.quaternion.toArray(),
    state:t.held?'held':'lying',keep:t.keep?.()}))
  },
  take(t){
   assert(t&&!hands.held&&controls.get(t.id)===t)
   hands.held=t;t.held=true;hands.store(t);return true
  },
  remove(id,keep){
   const t=controls.get(id);assert(t,id)
   if(hands.held===t)hands.held=null
   if(hands.grip?.thing===t)hands.grip=null
   t.root.removeFromParent();controls.delete(id)
   if(!keep)store.drop(id)
  },
  refile(o){
   let top=o
   while(top.parent)top=top.parent
   if(top===scene)filings.add(o)
   else assert(filings.delete(o),'static reference removed exactly once')
  }
 }
 const game={hands,store,scene,daily:life,journey,walk:{ways},weather:()=>sky,
  name(id,g){if(g){assert(!names.has(id));names.set(id,g)}else assert(names.delete(id));return g},
  shadow:{ask(at,r){assert(at.length===3&&at.every(Number.isFinite)&&r>0)}},
  sound(s,g){assert(g>0&&g<=1);sounds.push(s)},dress:m=>m}
 const vessel=(id,props={})=>{
  const root=new T.Group()
  const saved=store.thing(id)
  if(saved)root.position.fromArray(saved.at)
  else root.position.set(5.811,.23,2.4)
  return record(id,root,props)
 }
 const bucket=vessel('bucket')
 const can=vessel('canister',{n:store.thing('canister')?.keep?.n??125,keep(){return {n:this.n}},restore(k){this.n=k.n}})
 const cart=vessel('test cistern',{n:0})
 const winter=winterWork?.(game,store.plan,positions(store.plan),{targets:{},voice(){},takeHose:()=>true,consume:()=>1})
 const s=winter?.s||life.book('winter',{bucket:0,source:false,line:false})
 // Application boundary for independent checks. Never simulate a second
 // transfer after a Winter callback, even if it declined the vessel.
 game.winter={source:()=>s.source,waterCart:t=>t===cart,fillAt(t,where){
  assert(s.source);assert(where.at.every(Number.isFinite))
  fills.push([t?.id||'hand',where.kind,where.by])
  if(t===cart){if(t.n===6)return false;t.n=6;return true}
  if(winter?.fillAt)return winter.fillAt(t,where)
  if(winter&&t)return winter.actions.spring(t)
  if(t===can){can.n=2000;hands.store(can);return true}
  if(t===bucket){
   s.bucket=Math.min(s.bucket,life.count('water'))
   if(s.bucket===3)return false
   life.give('water',3-s.bucket);s.bucket=3;return true
  }
  if(t)return false
  life.give('water');return true
 }}
 const actual=store.deed
 store.deed=(d,options)=>{
  const ok=may(store.plan,d,journey.now.month)
  assert.equal(ok,true)
  assert.equal(options.month,journey.now.month)
  const n=receipts.length,result=actual(d,options)
  if(result===true)assert.equal(receipts.length,n+1)
  return result
 }
 for(const k of ['plumbed','watered','drew','heated'])life.on(k,p=>events.push([k,p]))
 const line=waterLine(game,store.plan),off=store.hear((d,p)=>{
  receipts.push(d);ways.follow(p);winter?.refresh(d,p);line.refresh(d,p)
 })
 function frame(n=1){
  for(let i=0;i<n;i++){hands.time+=1/60;winter?.tick();line.tick(1/60)}
  scene.updateMatrixWorld(true)
 }
 const get=id=>hands.get('wl.'+id)
 function grab(id,player=1){
  const thing=get(id);assert(thing,id)
  const hit={thing,day:journey.now.day,player,point:thing.root.localToWorld(thing.box.getCenter(new T.Vector3()))}
  thing.grabbed?.(hit);return hit
 }
 function press(id,by=1){
  const hit=grab(id,by)
  const done=hit.thing.act(hit);frame();return done
 }
 function rub(id,dx,dy){
  const hit=grab(id),g=hands.grip={hit,thing:hit.thing}
  const move=()=>{g.thing.rub(dx,dy,g);frame()}
  const release=()=>{hands.grip=null;frame()}
  return {g,move,release}
 }
 function release(p){
  const t=hands.held
  if(!t)return
  if(p)t.root.position.fromArray(p)
  t.held=false;hands.held=null;hands.store(t);frame()
 }
 function offer(id,t=hands.held){
  if(hands.held!==t){release();hands.take(t)}
  const v=get(id)
  assert(t&&v,id)
  const hit={thing:v}
  const accepted=v.accepts(t,hit)&&v.accept(t,hit)
  frame();return accepted
 }
 function couple(key){
  if(!hands.held)assert(press('rack'))
  const n=receipts.length,port=key+'.join'
  assert.equal(get(port).accepts(hands.held),'turn')
  assert(offer(port));assert.equal(receipts.length,n)
  assert.equal(get(port).accepts(hands.held),'place')
  assert(offer(port));assert.equal(receipts.length,n+1)
  assert.equal(hands.held,null);assert.equal(store.thing('wl.coil'),null)
  frame(32)
 }
 function save(){
  store.days=journey.keep();store.walk={x:2,y:-2.35,z:-7}
  assert(store.write());return memory
 }
 function close(){
  off();line.dispose();line.dispose();winter?.dispose();life.dispose()
  assert.equal(scene.children.length,0);assert.equal(filings.size,0);assert.equal(names.size,0)
  assert.equal(controls.size,3);assert.equal(ways.fixtures.length,0)
 }
 frame()
 return {store,life,scene,controls,ways,journey,hands,sky,game,line,winter,s,bucket,can,cart,
  fills,receipts,sounds,events,frame,get,grab,press,rub,release,offer,couple,save,close}
}

// Seek a clear approach to the centre of every grip. This is a CPU ray
// test against data, without a renderer, map build or dynamic bodies.
// Include the other controls, this module's filed triangles, the walls,
// feet, bath rim envelope and nearby Winter controls.
export function reach(g){
 const V=(...p)=>new T.Vector3(...p)
 const boxes=[],seen=[],solid=[],touch=[]
 const add=(x,y,z,w,h,d)=>boxes.push(new T.Box3(V(x-w,y-h,z-d),V(x+w,y+h,z+d)))
 const at=positions(g.store.plan)
 function obstruction([x,y,z],[dx,dy,dz],[w,h,d]){add(x+dx,y+dy,z+dz,w/2,h/2,d/2)}
 obstruction(at.spring,[.077,.278,-.185],[.713,.137,.474])
 obstruction(at.coil,[0,.177,0],[.485,.317,.47])
 obstruction(at.basin,[0,.407,0],[.452,.819,.462])
 if(g.line.report().original){
  obstruction(at.tap,[.075,.638,0],[.162,.108,.244])
  obstruction(at.tap,[0,.268,0],[.042,.53,.042])
 }
 for(const w of g.ways.walls){
  const [a,b,c,d]=w.box
  boxes.push(new T.Box3(V(a,w.low,b),V(c,w.high,d)))
 }
 const bath=g.store.plan.site.things.find(t=>t.thing==='tub')
 if(bath){
  const [x,z]=bath.at,y=g.ways.stand(x,0,z).y
  if(y<0&&Math.abs(y-bath.y)<.42)add(x,y+.253,z,.8,.294,.364)
 }
 const p=V(),ray=new T.Ray(),raycast=new T.Raycaster()
 g.scene.updateMatrixWorld(true)
 g.scene.traverse(o=>{if(o.isMesh&&o.userData.solid)solid.push(o)})
 for(const t of g.controls.values())if(t.kind==='press'){
  const inv=t.root.matrixWorld.clone().invert()
  touch.push({t,distance(r){
   if(!ray.copy(r).applyMatrix4(inv).intersectBox(t.box,p))return Infinity
   return p.applyMatrix4(t.root.matrixWorld).distanceTo(r.origin)
  }})
 }
 for(const target of touch){
  const t=target.t,goal=t.root.localToWorld(t.box.getCenter(V())),eye=V(),dir=V()
  let clear=0
  for(const r of [.91,1.34,1.76])for(let i=0;i<24;i++){
   if(clear>=4)break
   const a=Math.PI*i/12,x=goal.x+r*Math.sin(a),z=goal.z+r*Math.cos(a)
   const foot=g.ways.stand(x,goal.y,z,.12)
   if(foot.surface==='wall'||foot.id.startsWith('wl.')||g.ways.blocked(x,foot.y,z,PERSON.radius))continue
   eye.set(x,foot.y+1.635,z);dir.copy(goal).sub(eye).normalize()
   raycast.set(eye,dir)
   const d=target.distance(raycast.ray)
   if(!(d>=.1&&d<2.75))continue
   if(touch.some(o=>o!==target&&o.distance(raycast.ray)<d-.001))continue
   if(boxes.some(b=>raycast.ray.intersectBox(b,p)&&p.distanceTo(eye)<d-.001))continue
   raycast.far=d-.001
   if(raycast.intersectObjects(solid,false).length)continue
   clear++
  }
  assert(clear>0,t.id+' has a clear reach at '+goal.toArray())
  seen.push(t.id)
 }
 return seen.length
}
