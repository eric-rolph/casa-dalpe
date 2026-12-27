import * as T from 'three'
import {knock,chime} from './knock.js'
import {rim} from './pinch.js'
import {ware} from './ware.js'
import {drinks} from './drinks.js'
import {lantern} from './lantern.js'
import {enamelMug,mugScale} from './tableware.js'

// The first things most people reach for: a pail, a mug, the spring, a light.
const V=(...a)=>new T.Vector3(...a),TAU=Math.PI*2
export function vesselsAndLight({game,state:s,hands,world,adopt,lift,sound}){
 const {props,scene}=game,stocked=()=>!s.farm||s.farm.cargo>=3

 // ── The spring ───────────────────────────────────────────────────────
 const {spring}=props,wheel=spring.wheel,pailWater=spring.pail.children.find(o=>o.name==='Spring water')
 wheel.userData.touch='spring'
 for(const o of scene.getObjectByName('Spring · brass valve and galvanized pail')?.children||[])if(o.material===pailWater.material)o.userData.soft=true
 const flow=()=>stocked()?T.MathUtils.clamp(tap.value/2.6,0,1):0
 const tap=hands.axis('spring wheel',{root:wheel,min:0,max:3.1,mass:1.5,friction:3.2,material:'brass',size:.31,turning:true,cursor:'turn',small:true,wheel:.16,knob:rim(.137,.019),facing:()=>1,
  pose:a=>{wheel.rotation.y=-a;wheel.updateMatrixWorld(true)},
  // A hand on the hub has no lever: it turns as if by the near side of the rim.
  drag:(_,p)=>{const c=wheel.getWorldPosition(V()),r=p.clone().sub(c).setY(0);if(r.length()<.045)r.copy(game.camera.position).sub(c).setY(0).setLength(.12);return V(0,-1,0).cross(r)},
  creak:'iron',creakEvery:.09,when:()=>stocked()&&!spring.active,sounds:{start:'metal'}})
 const spout={at:V(-10,1.085,5),r:.03,on:()=>flow()>.03,get rate(){return .12+.55*flow()}}
 world.taps.push(spout)
 let gush=0
 world.rules.push((dt,t,on)=>{
  // touchWater draws the thread itself from what is found here.
  const f=spring.active?0:flow();spring.run=f>.03?f:0
  if(!spring.run)return
  // Meets whatever stands below: the trough, a pail, a hand-held mug.
  const under=hands.cast(spout.at.clone().add(V(0,-.02,0)),V(0,-1,0),1)
  const top=under?.thing?.vessel?Math.max(under.point.y,under.thing.root.localToWorld(V(0,T.MathUtils.lerp(under.thing.vessel.floor,under.thing.vessel.rim,under.thing.vessel.level),0)).y):.536
  spring.top=top;spring.into=top<.54||!!under?.thing?.vessel
  if((gush-=dt)<0){gush=.05;world.emit('drop',{at:V(-10,top+.012,5),n:1+(f*1.4|0),dir:V(0,1,0),speed:.55+.5*f,spread:.75,floor:top,size:.62})
   if(top<.54){spring.uniforms.impact.value.set(-10,5);spring.uniforms.wave.value=.7*f}
   if(on&&Math.random()<.45)sound('water',.16*f*hands.near(spout.at),{pan:hands.pan(spout.at)})}
 })
 // The trough: dip a mug, wet a hand, watch the rings go out.
 world.pools.push({at:V(-10,.536,5),r:.62,y:()=>stocked()?.536:null,dipped:()=>{spring.splash=true}})

 // ── Pail ─────────────────────────────────────────────────────────────
 // Rolled from one zinc sheet: a folded seam, two swaged ribs, a wired lip.
 const {pail}=spring,bail=pail.children.find(o=>o.name==='Folding bail'),still=pail.children.find(o=>o.name==='Spring water')
 for(const o of [...pail.children])if(o!==bail&&o!==still)o.removeFromParent()
 bail.clear();still.visible=false
 {
  const k=ware(3),R=h=>.172+.0912*h
  const rib=(h,out)=>[[R(h-.009)+out,h-.009],[R(h-.004)+out+.0034,h-.004,.7],[R(h+.004)+out+.0034,h+.004,.7],[R(h+.009)+out,h+.009]]
  const wall=o=>[[R(.017)+o,.017],...rib(.052,o),[R(.12)+o,.12],...rib(.262,o),[R(.322)+o,.322]]
  k.turn('zinc',[[0,.0105],[.166,.0105],[.1685,.004],[.169,0,.8],[.1745,.0002,1],[.1755,.0085,.8],...wall(0)],{shade:(p,n)=>.72+.34*Math.min(1,p.y*7)})
  k.turn('zinc',[...wall(-.0016).reverse(),[.166,.0165],[0,.0135]],{shade:p=>.52+.9*p.y})
  k.ring('zinc',R(.329),.0058,{at:[0,.326,0],wear:.85})
  // The seam laps over itself down one side and is dressed with solder.
  const a=.67,at=(h,o)=>[(R(h)+o)*Math.sin(a),h,(R(h)+o)*Math.cos(a)]
  k.tube('zinc',[at(.012,.0008),at(.052,.0036),at(.16,.0012),at(.262,.0036),at(.32,.0012)],.0045,{flat:.42,n:8,wear:.5})
  k.tube('lead',[at(.014,.002),at(.16,.0024),at(.318,.0022)],.0016,{n:6})
  for(const s of [-1,1]){
   const q=h=>R(h)+.0015
   k.sheet('zinc',(u,v)=>{const w=(u-.5)*(.05-.016*v),h=.246+.066*v,r=q(h)+.0022+.0045*Math.sin(Math.PI*u);return [s*r,h,w*-s]},8,6,{thick:.0022,wear:.4})
   for(const [h,z] of [[.258,-.014],[.258,.014],[.279,0]])k.ball('zinc',.0048,{at:[s*(q(h)+.0062),h,z],scale:[.55,1,1],wear:1})
   k.ring('zinc',.0092,.0034,{at:[s*(q(.303)+.0085),.303,0],rot:[Math.PI/2,0,0],n:8,steps:18,wear:.7})
  }
  pail.add(k.mesh('Zinc pail'))
  const b=ware(4),pts=[];for(let i=0;i<=16;i++){const u=Math.PI*i/16;pts.push([-.2115*Math.cos(u),.214*Math.sin(u)**.86,0])}
  b.tube('steel',pts,.0036,{n:9,steps:40});for(const s of [-1,1])b.tube('steel',[[s*.2115,.004,0],[s*.215,-.009,0],[s*.207,-.0125,0],[s*.2005,-.004,0]],.0034,{n:8,steps:10})
  b.turn(['beech',{c:0x9a6f42}],[[.0045,-.052],[.0105,-.0505,.7],[.0128,-.043,.6],[.0118,-.018,.9],[.0126,0,1],[.0118,.018,.9],[.0128,.043,.6],[.0105,.0505,.7],[.0045,.052]],{at:[0,.2135,0],rot:[0,0,Math.PI/2],n:18})
  bail.position.y=.303;bail.add(b.mesh('Pail wire'))
 }
 const can=hands.loose('pail',pail,{material:'tin',mass:1.4,shape:'tub',wall:.012,grip:'bail',gripPart:bail,gripRest:new T.Quaternion(),gripAt:[0,.2135,0],gripAxis:[1,0,0],box:new T.Box3(V(-.21,0,-.21),V(.21,.337,.21)),when:()=>stocked()&&!spring.active})
 world.vessel(can,{radius:.19,floor:.02,rim:.33,taper:.86})
 can.tick=(dt)=>{can.sign=can.held?undefined:'strike';const up=can.held?can.swing||0:1.43;bail.rotation.x+=(up-bail.rotation.x)*Math.min(1,dt*(can.held?22:7));if(!can.held&&Math.abs(up-bail.rotation.x)<.12&&!can.clinked){can.clinked=true;knock('iron','tin',.2,.2,hands.pan(pail.position),hands.near(pail.position))}if(can.held)can.clinked=false}
 // Knuckles on the side: the fuller it is, the lower it answers.
 can.sign='strike' // In the hand it is for pouring; the frame rule below clears it.
 can.act=()=>{chime(410-190*can.vessel.level,.34*(1-.45*can.vessel.level),'pan',hands.pan(pail.position),hands.near(pail.position));can.vessel.wave=Math.min(1,can.vessel.wave+.4)}

 // ── Green enamel mug ─────────────────────────────────────────────────
 const cups=world.drinks=drinks({hands,world,sound})
 const mugRoot=lift([4.12,.879,6.2,4.33,1.02,6.35],{name:'Green enamel mug',pivot:V(4.217,.883,6.28)});mugRoot.clear();mugRoot.position.x=4.217
 mugRoot.add(enamelMug())
 const mug=hands.loose('green mug',mugRoot,{material:'tin',mass:.17,shape:'can',face:-.5,hold:[.19,-.17,-.42],box:new T.Box3(V(-.0451,0,-.0451),V(.0451,.0843,.0451)),when:stocked})
 world.vessel(mug,{radius:.0555*mugScale,floor:.007*mugScale,rim:.114*mugScale,taper:.86})
 cups.heats(mug,{slow:34,size:.7});cups.drink(mug)

 // ── Lanterns ─────────────────────────────────────────────────────────
 const {lamps,shadow,tableTools}=props.campKit,near=(o,x,z)=>Math.hypot(o.position.x-x,o.position.z-z)<.42
 const kit={hands,world,state:s,props},halo=(x,z)=>props.halos.find(o=>near(o,x,z)&&o.position.y<1.1)
 const empty=(box,o)=>{const r=lift(box,o);r.clear();return r}
 const ghost=tableTools.children.find(o=>o.material===shadow)
 lantern(kit,'table lantern',empty([5.76,.883,5.6,6.04,1.29,5.86],{name:'Table lantern',pivot:V(5.9,.884,5.73)}),{seed:11,lamp:lamps[3],halo:halo(5.9,5.73),shade:ghost,when:stocked})
 // The floor lamp is also unpacked by hand on the last evening of camp.
 const {sleepKit}=props,floor=sleepKit.floorLamp,moved=()=>!s.farm||s.farm.camp>=3||floor.visible
 const standing=adopt(floor,{name:'Tent floor lantern',pivot:V(6.59,.198,2.66)});floor.clear()
 const low=lantern(kit,'tent lantern',standing,{seed:12,lamp:lamps[1],halo:halo(6.98,2.67),when:moved})
 for(const o of low.model.parts)floor.attach(o)
 sleepKit.insert=[low.model.candle];sleepKit.glass=low.model.glass
 sleepKit.flame=[{set visible(on){low.flame.set(on,true)},get visible(){return low.flame.lit}}]
 let unpacking=floor.visible
 world.rules.push(()=>{if(unpacking!==floor.visible){unpacking=floor.visible;hands.sync()}})
 const high=lantern(kit,'crate lantern',empty([4.66,.657,1.12,4.94,1.07,1.4],{name:'Crate lantern',pivot:V(4.8,.661,1.26)}),{seed:13,lamp:lamps[2],halo:halo(4.8,1.25),when:()=>!s.farm||s.farm.camp>=2})
 // One broad lamp stands for the light they throw round the canvas together.
 const round=V(6,0,1),wash=props.halos.find(o=>near(o,6,2.65)&&o.position.y>1.1)
 let shared=1
 world.rules.push(()=>{
  let lit=0;for(const o of hands.things)if(o.flame?.glass&&o.flame.heat>.01&&Math.hypot(o.root.position.x-round.x,o.root.position.z-round.z)<2.3)lit+=o.flame.heat
  shared=Math.min(1.25,lit*.5);lamps[0].intensity=(lamps[0].userData.base||0)*shared
 })
 if(wash)wash.userData.tend=o=>{o.material.opacity*=Math.min(1,shared)}

 // ── The range door ───────────────────────────────────────────────────
 const door=props.door,hang=adopt(door,{name:'Range door',pivot:V(2.394,.56,3.365)})
 hands.hinge('range door',hang,{min:-1.95,max:0,mass:1.3,friction:2.1,material:'iron',size:.5,latchAt:0,latched:true,creak:'iron',when:()=>!s.farm||s.farm.heat>=2,sounds:{latch:'metal'},knob:{at:[.604,0,.068],out:[0,0,1],r:.013,as:'pinch'}})
}
