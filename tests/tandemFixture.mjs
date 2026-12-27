// Isolated scene and memory-backed household. No renderer or application.
import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {ground} from '../src/site.js'
import {daily} from '../src/day/daily.js'
import {make as walking} from '../src/day/walk.js'
import {make as tandem} from '../src/day/tandem.js'
export function replace(object,key,value){
 const d=Object.getOwnPropertyDescriptor(object,key)
 Object.defineProperty(object,key,{value,configurable:true,writable:true})
 return ()=>d?Object.defineProperty(object,key,d):delete object[key]
}
export function controls(){
 const pads=[],events=new EventTarget(),doc=new EventTarget()
 const env={matchMedia:()=>({matches:false}),window:globalThis,innerWidth:1280,innerHeight:720,
  addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),
  document:doc,navigator:{getGamepads:()=>pads}}
 const undo=Object.entries(env).map(([k,v])=>replace(globalThis,k,v))
 function pad(i,id='p'+i){
  return pads[i]={index:i,id,connected:true,mapping:'standard',axes:[0,0,0,0],
   buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
 }
 function fire(type,o={}){events.dispatchEvent(Object.assign(new Event(type),o))}
 return {pads,pad,doc,fire,restore(){for(const f of undo.reverse())f()}}
}
export function world(text){
 const box={setItem(_k,v){text=v},getItem(){return text},removeItem(){text=null}}
 const store=openStore({box})
 if(text)assert(store.load())
 const journey=startJourney({kept:store.days}),scene=new T.Scene(),names=new Map(),sounds=[]
 const camera=new T.PerspectiveCamera(60,1.6,.05,400)
 camera.rotation.order='YXZ';scene.add(camera)
 const d=daily(store),events=[]
 for(const event of ['sown','watered','picked','invited','stirred','cooked','tasted','served','shared','welcomed','gathered','lifted','built']){
  d.on(event,p=>events.push({event,...p}))
 }
 const game={journey,store,scene,camera,solids:[],obstacles:[],daily:d,hands:{},
  sound:(name,gain,opts)=>sounds.push({name,gain,opts}),shadow:{ask(){}},dress:o=>o,
  name(k,v){if(v){assert(!names.has(k));names.set(k,v)}else names.delete(k);return v},find:k=>names.get(k)}
 const parts=[walking(game,store.plan)]
 const deaf=store.hear((deed,plan)=>{for(const p of parts)p.refresh(deed,plan)})
 const install=(fn,...args)=>{const p=fn(game,store.plan,...args);parts.push(p);return p}
 const host=(x,z,yaw=0,pitch=0,y=ground(x,z))=>{game.walk.place(x,z,yaw,pitch,y);parts[0].tick(0)}
 let time=0
 function step(n=1,h=1/60){
  for(let i=0;i<n;i++){
   time+=h;parts[0].tick(h);game.hands.tick?.(h,time,true)
   for(let j=1;j<parts.length;j++)parts[j].tick(h)
  }
 }
 function key(code,down=true,extra={}){return game.tandem.event({code,...extra},down)}
 function tap(code){assert(key(code));assert(key(code,false))}
 // Set a fixture via the real persistence seam, never a testing method
 // on the runtime. Auto-join, teleport and scripted use are absent in play.
 function join(x,z,to,y=ground(x,z)){
  game.tandem.toggle(false)
  const [X,Y,Z]=to
  const yaw=Math.atan2(x-X,z-Z),pitch=Math.atan2(Y-y-1.635,Math.hypot(x-X,z-Z))
  d.book('tandem').feet={x,y,z,yaw,pitch}
  assert(game.tandem.toggle(true));step(2)
  const p=game.tandem.report().data
  assert(Math.hypot(p.x-x,p.z-z)<.001,'occupied stance '+x+', '+z+' gave '+JSON.stringify(p))
 }
 function save(){store.days=journey.keep();store.walk=game.walk.data;assert(store.write());return text}
 function close(){
  deaf();for(const part of parts.reverse())part.dispose()
  game.hands.dispose?.();d.dispose()
  assert(!game.tandem);assert.equal(names.size,0)
 }
 return {game,parts,events,sounds,install,installTandem:()=>install(tandem),host,step,key,tap,join,save,close}
}
