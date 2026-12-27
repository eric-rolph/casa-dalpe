import {daylight,patches,seating,beds,trample,clamp,damp,V,UP,seen} from './yardKit.js'
import {waters} from './touchWater.js'
import {garden} from './touchGarden.js'
import {campfire} from './touchFire.js'
import {barrow} from './touchBarrow.js'
import {woodlot} from './touchWood.js'
import {micioAbout} from './touchCat.js'
import {stores} from './touchStores.js'

// The yard: water, garden, fire, stores and the cat. This file joins them,
// and keeps the two things they share, which are being wet and being seated.
export function yard(kit){
 const {game,state:s,hands,world}=kit,first=hands.things.length,light=daylight(game),V0=V()
 const K={stocked:()=>!s.farm||s.farm.cargo>=3,warm:()=>!s.farm||s.farm.heat>=1,ground:[],fixed:[],marks(list,when){for(const p of list)K.ground.push({...p,when})},
  // What was built in place comes and goes with the thing that it belongs to.
  sift(){for(const [o,when] of K.fixed)o.visible=when();K.worn?.sift()}}
 const seat=seating(game,hands),bed=beds(hands)

 // ── Wet things ───────────────────────────────────────────────────────
 // They darken, shine, drip for a while, and dry sooner by a fire.
 const wet=new Map()
 function dye(t,k){
  t.dyes??=[...function*(){
   const list=[];t.root.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial&&!o.userData.trim&&!o.material.transparent)list.push(o)})
   for(const o of list){const m=o.material,c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData={...m.userData,soak:{value:0}};yield {o,m,c,color:m.color.clone(),rough:m.roughness}}
  }()]
  for(const d of t.dyes){
   d.o.material=k>.02?d.c:d.m
   d.c.color.copy(d.color).multiplyScalar(1-.4*k);d.c.roughness=d.rough+(Math.min(d.rough,.22)-d.rough)*k;d.c.userData.soak.value=k
  }
 }
 function wetten(t,k=1){
  if(!t||t.kind!=='loose'||t.brief&&t.size<.05)return
  const now=wet.get(t)||{k:0,shown:0,drip:0};now.k=Math.max(now.k,k);wet.set(t,now);t.wet=now.k
 }
 function dry(dt){
  const sky=game.weather()
  for(const [t,o] of wet){
   const p=t.root.position,open=sky.rain&&world.exposed(p,t)
   if(open)o.k=Math.min(1,o.k+dt*.1)
   else o.k-=dt*(t.dries??.016)*(1+(sky.night?0:.6*sky.daylight)+7*world.heat(p))
   if(world.heat(p)>.4&&o.k>.2&&Math.random()<dt*2)world.emit('steam',{at:p,n:1,dir:UP,speed:.2,spread:.5,size:.8})
   t.wet=Math.max(0,o.k)
   if(Math.abs(o.shown-o.k)>.03||o.k<=0){o.shown=Math.max(0,o.k);dye(t,o.shown)}
   // Last drops gather at the lowest corner.
   if(o.k>.5&&(t.held||t.peg||t.racked)&&(o.drip-=dt)<0&&t.root.visible){
    o.drip=(.1+.5*Math.random())/Math.max(.2,(o.k-.45)*2);t.box.getCenter(V0).applyQuaternion(t.root.quaternion).add(p);V0.y=p.y+t.box.min.y*.8
    V0.x+=(Math.random()-.5)*t.size*.4;V0.z+=(Math.random()-.5)*t.size*.4;world.emit('drop',{at:V0,n:1,speed:.02,spread:.2})
    if(Math.random()<.16){const hit=hands.cast(V0,V(0,-1,0),2,{skip:t});if(hit)world.mark('wet',hit.point,hit.normal,.045)}
   }
   if(o.k<=0){wet.delete(t);t.wet=0}
  }
 }
 K.wipe=(t,k)=>{const o=wet.get(t);if(o)o.k=Math.max(0,o.k-k)}
 // A thing that an older task lays out itself is back in its place meanwhile.
 const lent=[]
 K.lend=(t,...kinds)=>lent.push({t,kinds,pose:null})
 function lending(){
  for(const o of lent){
   const on=!!hands.task&&o.kinds.includes(hands.task.kind),{t}=o
   if(on===!!o.pose)continue
   if(on){o.pose=[t.root.position.clone(),t.root.quaternion.clone()];t.root.position.copy(t.home.p);t.root.quaternion.copy(t.home.q)}
   else{t.root.position.copy(o.pose[0]);t.root.quaternion.copy(o.pose[1]);o.pose=null}
   t.root.updateMatrixWorld(true);t.body?.setTranslation(t.root.position,false);t.body?.setRotation(t.root.quaternion,false)
  }
 }
 const share={...kit,K,light,seat,bed,press:trample(game),wetten,dampOf:t=>t?.wet||0}
 share.water=waters(share)
 share.garden=garden(share)
 share.fire=campfire(share)
 share.barrow=barrow(share);share.wood=woodlot(share);share.cat=micioAbout(share);share.stores=stores(share)
 // Something dropped against your shins must not hang there once you walk on.
 let look=0
 const shins=()=>{
  if(++look%9||!hands.physics)return
  const v=kit.walk.data
  for(const t of hands.physics.loose){
   if(t.bed||t.peg||t.carried||!t.body.isEnabled())continue
   if(!t.body.isSleeping()){t.restless=true;t.shin=null;continue}
   if(t.restless){t.restless=false;const p=t.root.position;t.shin=Math.hypot(p.x-v.x,p.z-v.z)<.42+(t.size||.2)*.6?[v.x,v.z]:null}
   if(t.shin&&Math.hypot(v.x-t.shin[0],v.z-t.shin[1])>.22){t.shin=null;t.body.wakeUp();hands.physics.awake.add(t);t.was=null}
  }
 }
 share.parts=[share.water,share.garden,share.fire,share.barrow,share.wood,share.cat,share.stores]
 for(const t of [share.water.tub,share.water.stem,share.water.lid,share.water.trug,share.garden.can,share.garden.broom,share.garden.crate])bed.add(t)
 // Rain starts wetting whatever stands in the open, a few things at a time.
 let next=0
 const mine=()=>hands.things.slice(first)
 let own=null,quiet=0
 K.worn=patches(game,K.ground)
 world.rules.push((dt,t,on)=>{
  if(!own){own=mine().filter(o=>o.kind==='loose');for(const o of own)seat.add(o,o.seat);share.water.restoreStand()}
  bed.tick();shins();light.tick(t);dry(dt);lending()
  if((quiet-=dt)<0&&own.length){quiet=.2;const o=own[next=(next+1)%own.length];if(game.weather().rain&&o.shown&&!wet.has(o)&&!o.held&&o.root.position.distanceToSquared(game.camera.position)<200&&world.exposed(o.root.position,o))wetten(o,.1)}
  for(const p of share.parts)p.tick(dt,t,on)
  seat.tick()
 })
}
