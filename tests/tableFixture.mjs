import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore,named} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {surfaces} from '../src/surfaces.js'
import {daily} from '../src/day/daily.js'
import {make} from '../src/day/table.js'

// The actual valley, ways, clock, bag, save, scene and shipped part.
// Just the physical hand is a test double. Targets are the same local
// boxes used by holding.shape, with the same world-space contact point.
export function house(text){
 const box={getItem:()=>text,setItem(k,s){text=s}}
 const store=openStore({box})
 if(text)assert(store.load())
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),journey=startJourney({kept:store.days})
 const d=daily(store),events=[],sounds=[],shadows=[],handles=new Map(),names=new Map()
 const ways=surfaces({},store.plan)
 camera.position.set(8,1.5,-.18)
 for(const e of ['sown','watered','picked','invited','served','cooked','stirred','tasted'])d.on(e,data=>events.push({e,...data}))
 const hands={ready:false,time:0,
  press(id,root,opts){
   assert(named(id)&&id.startsWith('ta.')&&!handles.has(id),id)
   const h={kind:'press',id,root,...opts}
   root.userData.touch=id;handles.set(id,h)
   return h
  },
  get:id=>handles.get(id),remove(id,keep){assert(keep);assert(handles.delete(id))}}
 const game={store,journey,scene,camera,daily:d,hands,walk:{ways},
  sound:(id,gain)=>{assert(Number.isFinite(gain));sounds.push(id)},
  dress:m=>m,shadow:{ask:(at,r)=>shadows.push([at,r])},
  name(id,o){assert(named(id));if(!o)names.delete(id);else{assert(!names.has(id));names.set(id,o)}return o}}
 const part=make(game,store.plan)
 const report=()=>game.table.report()
 const frame=(dt=.016)=>{hands.time+=dt;part.tick(dt);scene.updateMatrixWorld(true)}
 frame()
 const point=(id,target=id)=>{
  const pos=report().at[target],thing=hands.get('ta.'+id)
  assert(pos&&thing,'no target '+id+' / '+target)
  const point=new T.Vector3(...pos)
  assert(thing.box.containsPoint(thing.root.worldToLocal(point.clone())),target+' outside '+id)
  return {point,thing}
 }
 function tap(id,target){
  const hit=point(id,target)
  hit.thing.grabbed?.(hit)
  const result=hit.thing.act(hit)
  frame();return result
 }
 function rub(id,dx,dy,target){
  const hit=point(id,target),g={thing:hit.thing,hit}
  hands.grip=g;g.thing.grabbed?.(hit);g.thing.rub(dx,dy,g)
  frame();hands.grip=null;frame()
 }
 const save=()=>{store.days=journey.keep();store.write();return text}
 function close(){
  part.dispose()
  assert.equal(names.size+scene.children.length+handles.size+d.hints().length,0)
  assert(!game.table);d.dispose()
 }
 return {game,d,journey,part,events,handles,sounds,shadows,frame,tap,point,rub,report,save,close}
}
