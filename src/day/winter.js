import * as T from 'three'
import {ground} from '../site.js'
import {waterLine} from './waterLine.js'
import {positions,work} from './winterWork.js'
import {armful,coupling,finishes,part,plumbing,putage,sunbox,timber} from './winterWare.js'
import {shelter} from './winterShelter.js'
import {elements} from './winterAir.js'
import {hearths} from './roomFire.js'

const {sin,cos,PI,abs,min,max}=Math,V=(...a)=>new T.Vector3(...a)
const approach=(v,end,k)=>abs(v-end)<.0008?end:v+(end-v)*k
const id=key=>'winter '+key

// Sole, one floor below the bench. Everything touched is a hand target with
// a small collider. Ornament and the changing contents get no bodies.
export function make(game,plan){
 const {scene,hands,store}=game,at=positions(plan),roots={},targets={},owned=[],undo=[],portable=new Map()
 const names=[],geometries=new Set(),skins=finishes(game)
 let closed=false
 function name(key,g){
  g.name=id(key);game.name?.(g.name,g);names.push(g.name)
  return g
 }
 function group(key,p,yaw=0,parent=roots.land){
  const g=roots[key]=name(key,new T.Group())
  g.position.set(...p);g.rotation.order='YXZ';g.rotation.y=yaw;g.userData.solid=false;parent.add(g)
  return g
 }
 function add(g,...parts){
  const outside=g!==roots.stove&&g!==roots.lamp&&g!==roots.rack&&g!==roots.block
  for(const m of parts){
   g.add(m);geometries.add(m.geometry)
   m.material=skins.choose(m.material,outside)
  }
 }
 group('land',[0,0,0],0,scene)
 const wood=timber(),iron=putage(at),water=plumbing(at),sun=sunbox(at)
 add(group('rack',at.rack),wood.rack,wood.logs,wood.starter)
 add(group('block',at.block),wood.stump,...wood.halves,wood.axe)
 add(group('stove',at.stove,PI),iron.bed,iron.shell,iron.door,iron.pipe,iron.spare,iron.fuel,iron.coals)
 roots.door=iron.door
 iron.door.position.set(-.214,.413,.222)
 iron.spare.position.set(.454,.084,.035)
 add(group('cap',[at.shaft[0],plan.sole.flue.top??at.top,at.shaft[1]]),iron.cap)
 add(group('spring',at.spring),water.well,water.valve,water.lid)
 water.valve.position.set(-.139,.237,-.202);water.lid.position.set(.168,.266,-.382)
 add(group('coil',at.coil),water.coil,water.loops)
 // A level schist flag set into the bank. File its actual top as ground,
 // separate from the brass handle, so a vessel can stand on it again.
 const stone=part('drip stone',52,k=>{
  k.box(['stone',{c:0x575859}],[.372,.15,.35],{at:[0,-.075,0],r:.012})
 })
 stone.position.fromArray(at.stone)
 Object.assign(stone.userData,{solid:true,surface:'slate'})
 add(roots.land,stone)
 add(group('tap',at.tap),water.nut,water.handle,water.join)
 water.handle.position.set(.075,.649,0)
 add(group('basin',at.basin),water.basin,water.spout)
 const [x,y,z]=at.panel,dy=sin(sun.yaw),dx=cos(sun.yaw)
 add(group('frame',at.panel,sun.yaw),sun.stand)
 add(group('panel',[x,y+.621,z],sun.yaw),sun.panel,sun.snow)
 const bx=x+.91*dx,bz=z-.91*dy
 at.battery=[bx,ground(bx,bz),bz]
 add(group('battery',at.battery,sun.yaw),sun.box,sun.lead)
 add(group('lamp',at.lamp),sun.pendant)
 const shadow=(key,r=1)=>game.shadow?.ask(at[key]||targets[key],r)
 const voice=(key,sound,gain)=>{
  const p=Array.isArray(key)?V(...key):roots[key].position
  game.sound(sound,gain*(hands.near?.(p)??1),{pan:hands.pan?.(p)??0})
 }

 // Only one armful and one hose union may be loose. They can be set down
 // anywhere. On re-entry the hands restore their pose from the normal store.
 function loose(key,n,from,restored=false){
  const k=id(key),billet=key==='billet'
  if(hands.get(k)||!restored&&(hands.held||hands.ready===false))return false
  const root=billet?armful(n):coupling()
  root.name=k;root.position.fromArray(at[from]);root.position.y+=from==='rack'?.42:from==='block'?.57:.32
  scene.add(root)
  const t=hands.loose(k,root,{sort:k,material:billet?'wood':'brass',mass:billet?1.12*n:.63,shape:'box',
   hold:billet?[.215,-.32,-.56]:[.16,-.24,-.42],keep:()=>({n})})
  const base=root.material;root.material=skins.choose(base,!billet)
  portable.set(key,{t,n,base})
  if(restored)return true
  if(hands.take(t))return true
  discard(key,false);return false
 }
 function discard(key,keep){
  const {t}=portable.get(key)
  hands.remove(t.id,keep);t.root.removeFromParent();t.root.geometry.dispose()
  portable.delete(key)
 }
 function consume(t,key){
  const held=portable.get(key)
  if(!held||held.t!==t||hands.held!==t)return 0
  discard(key,false);return held.n
 }
 function takeHose(){
  if(portable.has('hose')){
   // Wind a dropped end back at the reel. A second tug takes it out again.
   discard('hose',false);return true
  }
  return loose('hose',1,'coil')
 }
 const w=work(game,plan,at,{voice,takeBundle:(n,from)=>loose('billet',n,from),consume,takeHose,targets})
 const {s,weather}=w
 for(const key of ['billet','hose']){
  const saved=store.thing(id(key))
  if(saved?.kind===id(key))loose(key,saved.keep?.n===3?3:1,key==='billet'?'rack':'coil',true)
 }

 // A short pull has the same result as a tap. Only the original hand stroke
 // commits, even when it carries on over the position of the next piece.
 function accepts(key,t){
  if(!t)return null
  const bucket=t.id==='bucket',can=t.id==='canister'
  switch(key){
   case 'rack':return t.id===id('billet')?'place':null
   case 'stove':
    if(t.id===id('billet'))return s.loaded?null:'place'
    if(!w.installed())return null
    if(bucket&&w.warm()&&(s.bucket||s.ice)&&!s.hot)return 'heat'
    if(t.id==='lantern'&&(!t.lit&&w.warm()||t.lit&&s.fire!==2&&(s.loaded||s.fire||w.wood())))return 'light'
    return null
   case 'spring':return bucket||can?'fill':null
   case 'tap':return t.id===id('hose')?'place':(bucket||can)&&s.source?'fill':null
   case 'coil':return t.id===id('hose')?'turn':null
   case 'basin':
    if(bucket&&s.bucket&&(!s.bowl||s.hot&&s.bowl!=='warm'))return 'pour'
    if(w.branch()&&(bucket||can)||bucket&&s.bowl==='rain')return 'fill'
    return null
   case 'panel':
    if(weather.covered&&t.id==='old broom')return 'brush'
    return bucket&&(weather.rain||weather.covered&&!s.ice&&!s.bucket)?'fill':null
  }
  return null
 }
 function act(key,held){
  if(closed)return false
  const waterBefore=s.bucket,done=w.actions[key](held)
  if(done){
   if(held?.id==='bucket')fx.pose?.(key,s.bucket<waterBefore)
   shadow(key)
   if(key==='block'||key==='stove')shadow('rack')
   if(key==='battery')shadow('panel')
  }
  return done
 }
 function press(key,material,center,size,extra={}){
  const root=roots[key],mid=V(...center),half=V(...size).multiplyScalar(.5)
  const box=new T.Box3(mid.clone().sub(half),mid.clone().add(half))
  targets[key]=root.localToWorld(mid).toArray()
  const t=hands.press(id(key),root,{material,box,shape:'box',size:max(...size),mass:0,
   act:()=>act(key),accepts:h=>accepts(key,h),accept:h=>!!accepts(key,h)&&act(key,h),
   rub(dx,dy,grip){
    if(grip.winterDone)return
    grip.winterPull=(grip.winterPull||0)+(key==='block'?max(0,dy)+.32*abs(dx):abs(dx)+abs(dy))
    if(grip.winterPull>=34){grip.winterDone=true;act(key)}
   },...extra})
  owned.push(t);return t
 }
 const boxes=(...parts)=>R=>parts.map(([x,y,z,w,h,d])=>R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z))
 press('stove','iron',[0,.383,.027],[.54,.59,.52],{shape:boxes(
  [0,.395,0,.534,.56,.472],[0,.026,.127,.72,.052,.733])})
 const rack=press('rack','wood',[0,.242,0],[1.04,.48,.388],{shape:boxes(
  [0,.072,0,1.053,.144,.375],[0,.253,-.169,.94,.365,.046],
  [-.482,.4,0,.064,.749,.357],[.482,.4,0,.064,.749,.357],[0,.105,0,.02,.012,.02])})
 const block=press('block','wood',[0,.45,.018],[.48,.815,.456],{shape:R=>[
  R.ColliderDesc.cylinder(.216,.216).setTranslation(0,.216,0),
  R.ColliderDesc.cylinder(.147,.126).setTranslation(0,.579,0),
  R.ColliderDesc.cuboid(.096,.155,.201).setTranslation(-.325,.155,-.091),
  R.ColliderDesc.cuboid(.038,.065,.21).setTranslation(.01,.74,.16)]})
 press('spring','stone',[.077,.278,-.185],[.713,.137,.474])
 press('coil','wood',[0,.177,0],[.485,.317,.47])
 // The handle turns through a quarter circle. The pipe already has a body
 // in Houses. Do not box in the empty reach beneath the spout.
 const present=()=>store.plan.site.water.ends.some(e=>e.kind==='old-tap')
 const tap=press('tap','brass',[.075,.638,0],[.162,.108,.244],{when:present,small:true,shape:R=>[
  R.ColliderDesc.cuboid(.078,.046,.039).setTranslation(.075,.619,0),
  R.ColliderDesc.cuboid(.023,.021,.122).setTranslation(.075,.661,.03),
  R.ColliderDesc.cylinder(.026,.034).setTranslation(0,.363,0)]})
 // Things queues a quiet first placement before ground is filed. Use the
 // same hand path for it and for a previous save below the new stone.
 // Anywhere else the player's placement, including its tilt, wins.
 const bucket=hands.get('bucket')
 if(bucket&&hands.put&&!bucket.held){
  const [x,y,z]=at.stone,saved=store.thing(bucket.id),p=bucket.root.position
  const buried=saved?.state==='lying'&&abs(p.x-x)<.18&&abs(p.z-z)<.17&&p.y<y-.004&&p.y>y-.15
  if((!saved&&bucket.put?.quiet)||buried){
   const yaw=bucket.put?.yaw??bucket.root.rotation.y
   bucket.root.rotation.set(0,yaw,0)
   hands.put(bucket,{x,y,z},yaw,{quiet:true})
  }
 }
 press('basin','tin',[0,.407,0],[.452,.819,.462],{shape:'can'})
 press('battery','iron',[0,.391,0],[.435,.345,.291])
 press('lamp','tin',[0,-.453,0],[.303,.416,.28],{small:true})
 const panel=press('panel','tin',[0,0,.051],[1.11,.849,.112])
 // Clearance for feet is independent of the pick shape. In particular there
 // is no box across the passage, nor one through the upper floor.
 function stand(key,w,d,h,material){
  const [x,y,z]=at[key],box=[x-w/2,z-d/2,x+w/2,z+d/2]
  const gone=game.walk?.ways?.add({box,id:id(key),surface:material,y:y+h,low:y-.04})
  if(gone)undo.push(gone)
 }
 stand('stove',.585,.514,.67,'iron');stand('block',.435,.435,.73,'wood')
 stand('rack',1.04,.389,.775,'wood');stand('panel',1.23,.95,.94,'wood')
 stand('battery',.405,.3,.55,'iron');stand('basin',.434,.433,.801,'tin')
 const fx=elements(game,at,roots,w),air=shelter(game,plan,at,roots,w)
 const grates=hearths(game,roots,w,skins,targets,fx)
 let stock=-1,lastSnow=-1,oldSplit=s.split,axeY,axeTilt,logBody,logStock
 const hilt=V(),pile=V(),size=V(),pin=V()
 let lever,turn,nutY
 function contacts(){
  const handle=tap.colliders?.[1]
  if(handle&&(lever!==handle||turn!==water.handle.rotation.y||nutY!==water.nut.position.y)){
   lever=handle;turn=water.handle.rotation.y;nutY=water.nut.position.y
   pin.set(0,.012,.03).applyQuaternion(water.handle.quaternion).add(water.handle.position)
   handle.setRotationWrtParent(water.handle.quaternion);handle.setTranslationWrtParent(pin)
   tap.colliders[2].setTranslationWrtParent(pin.set(0,.363+nutY,0))
   hands.physics.touch()
  }
  const grip=block.colliders?.[3],tool=wood.axe
  if(grip&&(axeY!==tool.position.y||axeTilt!==tool.rotation.x)){
   axeY=tool.position.y;axeTilt=tool.rotation.x
   hilt.set(.01,.124,.17).applyQuaternion(tool.quaternion).add(tool.position)
   grip.setRotationWrtParent(tool.quaternion);grip.setTranslationWrtParent(hilt)
   hands.physics.touch()
  }
  const logs=rack.colliders?.[4],n=min(15,stock)
  if(logs&&(logBody!==logs||logStock!==n)){
   logBody=logs;logStock=n
   logs.setEnabled(n>0)
   if(n){
    const width=min(n,5)*.168,height=Math.ceil(n/5)*.089
    logs.setHalfExtents(size.set(width/2,height/2,.172))
    logs.setTranslationWrtParent(pile.set(-.42+width/2,.105+height/2,0))
   }
   hands.physics.touch()
  }
 }
 function tick(dt,first=false){
  if(closed)return
  w.tick();service.tick(dt);roots.tap.visible=present()
  skins.rain.value=weather.wet
  for(const {t,base} of portable.values()){
   const {x,y,z}=t.root.position
   t.root.material=skins.choose(base,weather.rain&&!game.walk?.ways?.room?.(x,y,z))
  }
  const k=first?1:1-Math.exp(-max(0,dt)*12),grip=hands.grip
  const pull=grip?.thing?.root===roots.block&&!grip.winterDone?min(1,(grip.winterPull||0)/34):0
  if(stock!==w.wood()){
   stock=w.wood();wood.show(stock)
   if(!first)shadow('rack')
  }
  const wasAxe=wood.axe.position.y,wasDoor=iron.door.rotation.y,wasLid=water.lid.rotation.x
  wood.starter.visible=s.starter
  for(let i=0;i<2;i++){
   const side=i?1:-1,m=wood.halves[i]
   m.position.x=approach(m.position.x,s.split?side*.056:0,k)
   m.position.y=.581;m.rotation.z=-.65*m.position.x
  }
  if(!oldSplit&&s.split)wood.axe.rotation.x=-.82
  oldSplit=s.split
  wood.axe.rotation.x=approach(wood.axe.rotation.x,s.split?.19:-.36-.5*pull,k)
  wood.axe.position.y=approach(wood.axe.position.y,s.split?.434:.718,k)
  if(wasAxe!==wood.axe.position.y&&wood.axe.position.y===(s.split?.434:.718)&&!first)shadow('block')
  iron.bed.rotation.z=approach(iron.bed.rotation.z,s.bedded?0:.085,k)
  iron.bed.position.y=abs(iron.bed.rotation.z)*.28
  const angle=!s.bedded?-.57:s.loaded?-1.13:0
  iron.door.rotation.y=approach(wasDoor,angle,k)
  if(wasDoor!==angle&&iron.door.rotation.y===angle&&!first)shadow('stove')
  iron.pipe.visible=w.installed();iron.spare.visible=!iron.pipe.visible
  iron.fuel.visible=s.loaded;iron.coals.visible=w.warm()
  roots.cap.visible=iron.pipe.visible
  iron.cap.visible=plan.sole.flue.state==='pipe'
  water.lid.rotation.x=approach(water.lid.rotation.x,s.source?-1.26:0,k)
  if(wasLid!==water.lid.rotation.x&&water.lid.rotation.x===(s.source?-1.26:0)&&!first)shadow('spring')
  water.valve.rotation.y=approach(water.valve.rotation.y,s.source?1.58:0,k)
  water.handle.rotation.y=approach(water.handle.rotation.y,s.flow?1.52:0,k)
  water.nut.position.y=approach(water.nut.position.y,s.tap?0:-.069,k)
  contacts()
  water.loops.visible=!s.line&&!hands.get(id('hose'))
  water.join.visible=water.spout.visible=s.line
  // The clamps swing round the fixed ends of their leads.
  const swing=sun.lead.rotation.x=approach(sun.lead.rotation.x,s.wired?0:.42,k)
  sun.lead.position.set(0,.264*(1-cos(swing))+.2*sin(swing),.2*(1-cos(swing))-.264*sin(swing))
  const cover=weather.covered?Math.ceil(weather.snowDepth*16)/16:0
  if(lastSnow!==cover){
   lastSnow=cover;sun.snow.visible=cover>0
   sun.snow.scale.y=.12+.88*cover;sun.snow.position.y=-.413*(1-sun.snow.scale.y)
   if(!first)shadow('panel')
  }
  const aim=!s.panel?-1.36:s.steep?-.43:-.984,tilt=approach(roots.panel.rotation.x,aim,k)
  if(first||roots.panel.rotation.x!==tilt){
   roots.panel.rotation.x=tilt
   panel.body?.setRotation(roots.panel.quaternion,true)
   hands.physics?.touch?.()
   if(aim===tilt&&!first)shadow('panel')
  }
  fx.tick(dt,first);air.tick();grates.tick(dt,air.field)
 }
 function refresh(deed,next){
  if(closed)return
  plan=next||store.plan;w.refresh(deed,plan);air.refresh(plan)
  roots.cap.position.y=plan.sole.flue.top??at.top
  grates.refresh()
  service.refresh(deed,plan);roots.tap.visible=present()
 }
 const api=game.winter={report:()=>w.report(air.field),heatAt:air.heatAt,source:()=>s.source,fillAt:w.fillAt}
 const service=waterLine(game,plan)
 api.waterLine=service.report
 tick(0,true)
 return {tick,refresh,dispose(){
  if(closed)return
  closed=true;if(game.winter===api)delete game.winter
  service.dispose();grates.dispose();air.dispose();fx.dispose();w.dispose()
  for(const key of portable.keys())discard(key,true)
  for(const t of owned)hands.remove(t.id,true)
  for(const f of undo)f()
  for(const g of geometries)g.dispose()
  skins.dispose()
  for(const n of names)game.name?.(n,null)
  roots.land.removeFromParent()
 }}
}
