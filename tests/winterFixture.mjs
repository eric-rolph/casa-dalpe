// Shared CPU fixture for the journey, store, daily
// inventory, light claims and geometry. The small hand below adds no rules.
import assert from 'node:assert/strict'
import * as T from 'three'
import {make} from '../src/day/winter.js'
import {daily} from '../src/day/daily.js'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {lamps} from '../src/lamps.js'
import {surfaces} from '../src/surfaces.js'
import {ground,follow} from '../src/site.js'
import {first} from '../src/places.js'

export function fixture(memory=new Map()){
 const box={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
 const store=openStore({box});store.load();follow(store.plan)
 const journey=startJourney({kept:store.days}),d=daily(store),scene=new T.Scene()
 const camera=new T.PerspectiveCamera(),lights=lamps(scene,{shadow:false})
 const things=new Map(),names=new Map(),ways=new Set(),sounds=[],asks=[],events=[],weather={},steps=surfaces({},store.plan)
 const record=(id,root,o)=>{
  assert.match(id,/^[a-zA-Z0-9 ._-]{1,40}$/);assert(!things.has(id))
  const t={...o,id,root};things.set(id,t);return t
 }
 const hands={get:k=>things.get(k),ready:true,time:0,held:null,
  press:(id,g,o)=>record(id,g,o),
  loose(id,g,o){
   const kept=store.thing(id)
   if(kept){g.position.fromArray(kept.at);g.quaternion.fromArray(kept.turn)}
   return record(id,g,o)
  },
  take(t){assert(!hands.held);hands.held=t;t.held=true;hands.store(t);return true},
  store(t){store.put(t.id,{kind:t.sort||t.id,at:t.root.position.toArray(),turn:t.root.quaternion.toArray(),state:t.held?'held':'lying',keep:t.keep?.()})},
  remove(id,keep){const t=things.get(id);assert(t);if(hands.held===t)hands.held=null;t.root.removeFromParent();things.delete(id);if(!keep)store.drop(id)}
 }
 const game={scene,camera,store,journey,daily:d,hands,lamps:lights,weather:()=>weather,
  walk:{data:{room:''},ways:{...steps,add(o){const off=steps.add(o);ways.add(o);return ()=>{off();ways.delete(o)}}}},shadow:{ask(p,r){assert.equal(p.length,3);assert(p.every(Number.isFinite));asks.push([p,r])}},
  sound(name,gain){assert(gain>0&&gain<=1);sounds.push(name)},dress:m=>m,
  name(k,o){if(o){assert(!names.has(k));names.set(k,o)}else names.delete(k);return o}}
 const existing=(id,o)=>{const root=new T.Group();scene.add(root);return record(id,root,o)}
 const bucket=existing('bucket',{mass:1.7}),lantern=existing('lantern',{lit:false,setLit(v){this.lit=v}})
 const broom=existing('old broom',{})
 const can=existing('canister',{n:store.thing('canister')?.keep.n??123,keep(){return {n:this.n}},restore(v){this.n=v.n}})
 bucket.root.position.set(first.bucket.x,ground(first.bucket.x,first.bucket.z),first.bucket.z)
 for(const key of ['heated','watered'])d.on(key,e=>events.push([key,e]))
 const part=make(game,store.plan),stop=store.hear((deed,plan)=>{steps.follow(plan);part.refresh(deed,plan)})
 const read=()=>game.winter.report(),target=s=>hands.get('winter '+s)
 function frame(n=1){for(let i=0;i<n;i++){hands.time+=1/60;part.tick(1/60)}scene.updateMatrixWorld(true)}
 function press(k){assert(!hands.held);const yes=target(k).act();frame();return yes}
 function carry(t){assert(t);if(hands.held!==t){release();hands.take(t)}}
 function release(){if(hands.held){hands.held.held=false;hands.store(hands.held);hands.held=null}}
 function offer(k,t=hands.held){
  carry(t)
  const o=target(k);assert(o.accepts(t),k+' accepts '+t.id);assert.equal(o.accept(t),true);frame()
 }
 const named=key=>names.get('winter '+key)
 function save(){
  store.days=journey.keep();store.walk={x:2,y:-2.35,z:-7};assert(store.write())
  return memory
 }
 function close(){
  stop();part.dispose();part.dispose()
  assert.equal(game.winter,undefined);assert.equal(lights.claims.length,0)
  assert.equal(names.size,0);assert.equal(ways.size,0);assert.equal(things.size,4)
  assert.equal(bucket.mass,1.7);assert.equal(bucket.root.children.length,0)
  assert.equal(scene.children.length,8);assert.deepEqual(d.hints(),[])
  assert.equal(d.guide('winter',()=>null) instanceof Function,true)
  lights.dispose();d.dispose()
 }
 const again=()=>{const m=save();close();return fixture(m)}
 return {game,d,store,journey,steps,scene,camera,lights,things,hands,bucket,lantern,broom,can,ways,sounds,asks,events,weather,
  read,target,frame,press,carry,release,offer,named,save,close,again}
}
