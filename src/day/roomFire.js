import * as T from 'three'
import {flame,mist,vapour} from './winterAir.js'
import {voice} from './winterShelter.js'
import {furnace,outlet} from './roomWare.js'

const {max,min,abs,sin,cos}=Math
const vector=(...p)=>new T.Vector3(...p)
const keyFor=id=>'winter hearth '+id
const dull=m=>{m.userData.solid=false;m.raycast=()=>{};return m}
function discard(m){
 m.removeFromParent();m.geometry.dispose();m.material.dispose()
 if(m.isInstancedMesh)m.dispose()
}

// The only permanent light sources are the four in lamps.js. Claims are
// lent to a real grate for its life, including an unlit one after a move.
export function hearths(game,roots,w,skins,targets,fx){
 const {hands,camera}=game,{rooms}=w,placed=new Map(),drafts=new Map()
 const weather=w.weather
 let map=null,clock=0
 const distance=p=>camera.position.distanceToSquared(p)
 const shadow=at=>game.shadow?.ask(at,1.13)
 function equip(g){
  const id=g.id,key=keyFor(id),root=roots[id]=new T.Group()
  const stove=furnace(g),{w:width,d:depth,h,at,yaw,hot,door,coals,fuel}=stove
  root.name=key;root.position.fromArray(at);root.rotation.y=yaw
  root.userData.solid=false;roots.land.add(root)
  for(const m of stove.all){
   m.material=skins.choose(m.material,false);root.add(m)
  }
  const f=flame(),fire=dull(f.m)
  fire.position.copy(hot);fire.name='winter fire '+id;fire.visible=false
  const bed=dull(new T.Mesh(new T.BoxGeometry(.324,.019,.245),new T.MeshBasicMaterial()))
  bed.position.copy(hot);bed.position.y-=.02;bed.visible=false
  root.add(fire,bed)
  const claim=game.lamps?.claim(key,.67),track=voice('fire',hands)
  const heatAt=hot.clone();heatAt.z=depth*.5+.118;root.localToWorld(heatAt)
  if(claim){
   claim.at.copy(heatAt);claim.power=0
   const c=claim.hue
   if(c){c.set(0xff9342);c.multiplyScalar(1/(.2126*c.r+.7152*c.g+.0722*c.b))}
  }
  const seat=vector(hot.x,h+.014,g.bare?0:.062).applyQuaternion(root.quaternion)
  targets[id]=heatAt.toArray()
  const center=vector(0,(h+.03)*.5,0),half=vector(width,h-.03,depth).multiplyScalar(.5)
  const box=new T.Box3(center.clone().sub(half),center.clone().add(half))
  const material=g.bare||g.f.kind==='hearth'||g.f.kind==='oven'?'stone':'iron'
  const floor=game.walk?.ways?.add({box:[at[0]-half.x,at[2]-half.z,at[0]+half.x,at[2]+half.z],
   id:key,surface:material,y:g.y+h,low:g.y-.02})
  const current=()=>rooms.grates.get(id)
  function accepts(held){
   if(!held)return null
   const q=current(),s=q?.s
   if(!q?.connected)return null
   if(held.id==='winter billet')return s.loaded?null:'place'
   if(held.id==='lantern'&&(held.lit?s.fire!==2&&(s.loaded||s.fire||w.wood()):s.fire))return 'light'
   if(held.id==='bucket'&&s.fire&&!w.s.hot&&(w.s.ice||w.s.bucket))return 'heat'
   return null
  }
  function act(held){
   if(roots[id]!==root||!w.stoke(id,held))return false
   if(held?.id==='bucket')fx.pose?.(id,false,seat)
   shadow(at);shadow(roots.rack.position.toArray())
   return true
  }
  hands.press(key,root,{box,mass:0,material,shape:'box',size:max(width,h,depth),
   act:()=>act(),accepts,accept:t=>!!accepts(t)&&act(t),
   rub(dx,dy,grip){
    if(grip.damper===true)return
    grip.damper=(grip.damper||0)+abs(dx)+abs(dy)
    if(grip.damper>36){grip.damper=true;act()}
   }})
  function tick(dt,snap){
   const q=current(),s=q.s,power=q.connected?s.fire:0
   const strength=power===2?1:power?.32:0
   const close=distance(root.position)<13**2||game.tandem?.camera?.position.distanceToSquared(root.position)<13**2
   const k=strength*(.95+.05*sin(clock*12.77+g.x)*cos(clock*4.34))
   if(claim)claim.power=.62*k
   fuel.visible=s.loaded;coals.visible=bed.visible=!!power
   bed.material.color.setRGB(k*1.62,k*.26,k*.028)
   f.draw(clock+g.z,close?k:0)
   if(door){
    const aim=s.loaded?-1.18:power===2?-.068:0,before=door.rotation.y
    door.rotation.y=snap||abs(aim-before)<.001?aim:aim+(before-aim)*Math.exp(-max(dt,0)*13)
    if(!snap&&before!==aim&&door.rotation.y===aim)shadow(at)
   }
   const d=distance(heatAt)
   const inside=camera.position.y>=g.y&&camera.position.y<g.y+1.96
   const b=q.r.box,p=camera.position
   const same=inside&&p.x>=b[0]&&p.z>=b[1]&&p.x<=b[2]&&p.z<=b[3]
   const gain=.12*strength*(same?1:.086)*(max(0,1-d/49)**2)/(1+.24*d)
   track(gain,heatAt,power===2?1:.86)
   return gain
  }
  function dispose(){
   track(0);claim?.free();floor?.()
   hands.remove(key,true)
   root.removeFromParent()
   for(const m of stove.all)m.geometry.dispose()
   discard(fire);discard(bed)
   delete roots[id];delete targets[id];shadow(at)
  }
  tick(0,true)
  return {tick,dispose}
 }
 // Only one plume leaves a connected stack, however many ranges feed it.
 function draw(smoke){
  const plume=mist(map??=vapour(),true),m=dull(plume.m)
  m.name='winter draught '+smoke.home
  m.position.fromArray(smoke.at);m.visible=false
  roots.land.add(m)
  return {tick(power){
   plume.draw(camera,clock,distance(m.position)<10000?power*(smoke.bare?.37:1):0,weather.snow,weather.dusk)
   if(smoke.bare&&m.visible)m.scale.set(.39,.57,.39)
  },dispose:()=>discard(m)}
 }
 function refresh(){
  for(const [id,p] of placed)if(!rooms.grates.has(id)){p.dispose();placed.delete(id)}
  const wanted=new Map()
  for(const [id,g] of rooms.grates){
   const sig=[g.s.sig,g.c.flue.state,g.y,g.bare].join('/'),old=placed.get(id)
   if(!old||old.sig!==sig){
    old?.dispose()
    placed.set(id,{...equip(g),sig})
   }
   if(!g.connected||g.home==='sole'&&w.installed())continue
   const at=g.bare?[g.x,g.y+.2,g.z]:outlet(g.c)
   if(!g.bare)at[1]+=.135
   wanted.set(g.home,{home:g.home,at,bare:g.bare,sig:at.join('/')})
  }
  for(const [home,p] of drafts)if(p.sig!==wanted.get(home)?.sig){p.dispose();drafts.delete(home)}
  for(const [home,p] of wanted)if(!drafts.has(home))drafts.set(home,{...draw(p),sig:p.sig})
 }
 refresh()
 return {refresh,tick(dt,field){
  if(!placed.size)return
  clock+=max(0,dt)
  for(const p of placed.values())field.fireGain+=p.tick(dt,false)
  for(const [home,p] of drafts){
   let power=0
   for(const g of rooms.grates.values())if(g.home===home&&g.connected)power=max(power,g.s.fire)
   p.tick(power===2?1:power?.49:0)
  }
 },dispose(){
  for(const p of placed.values())p.dispose()
  for(const p of drafts.values())p.dispose()
  map?.dispose();placed.clear();drafts.clear()
 }}
}
