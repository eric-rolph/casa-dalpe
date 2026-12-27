// Local CPU contact rig. Production hands, walking, physics and save code,
// with small patches of the house, spring and meadow terrain.
import assert from 'node:assert/strict'
import * as T from 'three'
import {openStore,KEY} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {daily} from '../src/day/daily.js'
import {ground,follow} from '../src/site.js'
import {pile,floor,loose,boards} from '../src/timber.js'
import {rod} from '../src/day/wood.js'
export const V=(...a)=>new T.Vector3(...a)
const events=new EventTarget(),globals={window:{performance},document:new EventTarget(),
 innerWidth:1280,innerHeight:720,matchMedia:()=>({matches:false}),
 addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events)}
export async function rig(run){
 const saved=Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])
 const random=Math.random
 let seed=37
 try{
  // Hand knit texture calls have no backing canvas or graphics context.
  const noop=()=>{},ink=new Proxy({},{get:(m,k)=>m[k]??noop})
  globals.document.createElement=()=>({getContext:()=>ink})
  Object.assign(globalThis,globals)
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  await import('../src/physicsEntry.js')
  await window.CASA_PHYSICS
  await run()
 }finally{
  Math.random=random
  for(const [k,d] of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]
 }
}
function patch(game){
 const {scene,store}=game,all=[],skin=new T.MeshBasicMaterial()
 function add(name,g,surface){
  const m=game.name(name,new T.Mesh(g,skin))
  Object.assign(m.userData,{solid:true,surface})
  scene.add(m);all.push(m)
 }
 function turf(x0,z0,x1,z1,dx=.5,dz=.5){
  const p=[],indices=[]
  for(let z=z0;z<z1;z+=dz)for(let x=x0;x<x1;x+=dx){
   const a=p.length/3,b=a+1,c=a+2,d=a+3
   const A=ground(x,z),B=ground(x+dx,z),C=ground(x,z+dz),D=ground(x+dx,z+dz)
   p.push(x,A,z,x+dx,B,z,x,C,z+dz,x+dx,D,z+dz)
   indices.push(...Math.abs(A-D)<Math.abs(B-C)?[a,c,d,a,d,b]:[a,c,b,b,c,d])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals()
  add('pitcher turf '+x0,g,'turf')
 }
 turf(4.5,-.5,9,5);turf(-18,11,-14,15);turf(18,12+31*40/53,29,45,.75,40/53)
 function solid(name,surface,build){
  const p=pile();build(p)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p.done().position,3));g.computeVertexNormals()
  add(name,g,surface)
 }
 // The four iron runs in the houses.js Dead tap, at their real diameters.
 const [x,z]=store.plan.site.water.ends.find(e=>e.kind==='old-tap').at,y=ground(x,z)
 solid('Dead tap','iron',p=>{
  rod(p,[[x,y-.2,z],[x+.004,y+.2,z+.003],[x-.002,y+.5,z],[x+.012,y+.575,z],[x+.045,y+.6,z]],.0165,1,{sides:8})
  rod(p,[[x+.04,y+.6,z],[x+.1,y+.598,z],[x+.125,y+.58,z],[x+.13,y+.545,z]],.0145,1,{sides:8})
  rod(p,[[x+.075,y+.6,z],[x+.075,y+.645,z]],.007,1)
  rod(p,[[x+.075,y+.64,z-.03],[x+.075,y+.643,z],[x+.075,y+.64,z+.03]],.0065,1)
 })
 game.block(x-.03,z-.03,x+.13,z+.03,0,game.find('Dead tap'))
 const c=store.plan.sole
 solid('Floor S.hill','wood',p=>floor(p,c,'hill'))
 const free=boards(c,'hill').find(b=>b.loose)
 if(free)solid('Loose board S.hill','wood',p=>loose(p,c,free))
 return ()=>{for(const m of all){m.removeFromParent();m.geometry.dispose()}skin.dispose()}
}
export async function setup(raw,parts=['walk','handiwork','things','coffee','winter','dwelling','table']){
 const memory=new Map(),box={getItem:k=>memory.get(k)??null,setItem:(k,s)=>memory.set(k,s)}
 if(raw)memory.set(KEY,raw)
 const store=openStore({box})
 if(raw)assert(store.load())
 follow(store.plan)
 const journey=startJourney({kept:store.days}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1280/720,.05,400)
 camera.rotation.order='YXZ';scene.add(camera)
 const names=new Map(),solids=[]
 const game={renderer:{getContext:()=>null},scene,store,journey,camera,daily:daily(store),solids,obstacles:[],shadow:{ask(){}},sound(){},dress:m=>m,
  weather:()=>({rain:0,snow:0}),name(k,o){if(o){o.name=k;names.set(k,o)}else names.delete(k);return o},
  find:k=>names.get(k)||null,block:(a,b,c,d,h,m,l=-Infinity,r=Infinity)=>solids.push([a,b,c,d,h,m,l,r])}
 const remove=patch(game),modules=[],coffeeRoots=[]
 for(const k of parts){
  const {make}=await import('../src/day/'+k+'.js'),n=scene.children.length
  modules.push(make(game,store.plan))
  if(k==='coffee')coffeeRoots.push(...scene.children.slice(n))
 }
 const stop=store.hear((d,p)=>{for(const m of modules)m.refresh(d,p)})
 const {hands:h,walk:w}=game
 let frames=0
 function step(n=1){
  for(let i=0;i<n;i++){frames++;for(const m of modules)m.tick(1/60);scene.updateMatrixWorld(true)}
 }
 function go(x,z,y){w.place(x,z,0,0,y);h.leave();step()}
 const middle=t=>t.box.getCenter(V()).applyMatrix4(t.root.matrixWorld)
 function aim(p){
  const v=p.clone().sub(camera.position),{x,y,z}=w.data
  w.place(x,z,Math.atan2(-v.x,-v.z),Math.atan2(v.y,Math.hypot(v.x,v.z)),y);h.leave();step()
 }
 function press(p,type='mouse',after=36,sample){
  aim(p);step(3)
  const q=p.clone().project(camera)
  const e={pointerId:1,button:0,pointerType:type,clientX:(1+q.x)*640,clientY:(1-q.y)*360,timeStamp:frames*1000/60}
  const hit=h.hover,down=h.down(e)
  step(3);e.timeStamp+=50;const up=h.up(e)
  for(let i=0;i<after;i++){step();sample?.(i)}
  return {hit,down,up}
 }
 function save(){
  h.settle();store.days=journey.keep();assert(store.write());return memory.get(KEY)
 }
 function close(){
  stop();for(const m of modules.reverse())m.dispose()
  game.daily.dispose();remove()
 }
 step(7);await Promise.resolve();await Promise.resolve();assert(h.ready)
 return {game,h,w,store,camera,scene,coffeeRoots,go,aim,press,step,middle,save,close}
}
