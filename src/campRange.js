import * as T from 'three'
import {knock,scrape,chime} from './knock.js'
import {tone,breath,heard} from './sound.js'
import {crema} from './crema.js'
import {cupFoot} from './kitchen.js'
import {turned} from './clasp.js'
import {firebox,rangeShell,rangeDoor} from './campFire.js'
import {stockpot,potLid,trivetIron,hobRing,poker,ashDrawer,flueIron,damperKey} from './tableware.js'

// The camp range. Wood goes in at the door, the damper decides how hard it
// burns, and whatever stands on the hob warms at the same rate as the fire.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,UP=V(0,1,0)
const rnd=(a,b)=>a+Math.random()*(b-a)
export const burns=t=>!!t&&(t.burns||['wood','bark','paper','wicker'].includes(t.material)&&t.mass<4&&t.size<.8&&!t.keepsake)
export function campRange({game,state:s,hands,world,adopt,sound,seats}){
 const {props,scene}=game,kit=props.campKit,cups=world.drinks
 const built=()=>!s.farm||s.farm.heat>=2
 const away=(...kinds)=>task=>!kinds.includes(task?.kind)
 const group=(at,mesh)=>{const g=new T.Group();g.position.set(...at);g.add(mesh);scene.add(g);return g}

 // ── Ironwork ─────────────────────────────────────────────────────────
 const body=props.stoveBody
 for(const o of [...body.children])if(o.material!==kit.shadow)o.removeFromParent()
 const shell=rangeShell(),fire=firebox();shell.name='Range iron';body.add(shell,fire.coals,fire.flames)
 props.door.clear();props.door.add(rangeDoor())
 const door=hands.get('range door')

 // ── The fire itself ──────────────────────────────────────────────────
 // fuel comes from the player and settles back to a bed that never dies by
 // itself. Water puts it out, any flame or a breath brings it round.
 const state={lit:true,fuel:.35,power:.6,blast:0,puff:0}
 const anchor=new T.Object3D();anchor.position.set(2.72,.5,3.22);scene.add(anchor)
 const glow=world.flame(anchor,{size:.012,light:1.35,range:2.7,colour:0xff8a3c,glass:true,lit:true})
 const entry=world.fires.find(f=>f.id==='range')
 entry.lit=()=>built()&&state.lit;entry.power=()=>.62+.42*state.power
 entry.douse=()=>quench()
 const MOUTH=V(2.72,.5,3.3),open=()=>door.value<-.45
 const pan=()=>hands.pan(MOUTH),near=()=>hands.near(MOUTH)
 function quench(){
  if(!state.lit)return
  state.lit=false;state.fuel=0;glow.set(false,true)
  world.emit('steam',{at:MOUTH,n:18,dir:V(0,1,.3),speed:.9,spread:.6,size:1.9,box:V(.2,.05,.03)});world.emit('smoke',{at:V(2.72,.7,3.36),n:10,dir:UP,speed:.3,spread:.5,size:2.2})
  breath(3400,.3*near(),.6,0,.6,pan());breath(1200,.2*near(),.9,.05,.7,pan());heard('hiss');hands.store(damper)
 }
 function kindle(){state.lit=true;state.fuel=Math.max(state.fuel,.5);state.blast=1;glow.set(true,true);sound('fire',.6*near(),{pan:pan()});hands.store(damper)}
 function feed(t){
  const big=clamp(t.mass/.9,.12,1)
  if(t.material==='paper'||t.brief)state.blast=1
  knock(t.material,'iron',.45,t.size,pan(),near());sound('fire',.7*near(),{pan:pan()})
  world.emit('spark',{at:V(2.72,.47,3.24),n:9+big*16|0,dir:V(0,.9,.35),speed:.9,spread:.7,box:V(.12,.02,.03)})
  if(!state.lit&&(t.material==='paper'||t.tinder))kindle()
  state.fuel=Math.min(1.25,state.fuel+.5*big+.12);state.puff=1
  hands.vanish(t);hands.store(damper)
 }
 const damperRoot=group([2.322,1.46,2.74],damperKey())
 const damper=hands.hinge('range damper',damperRoot,{axis:V(0,0,1),min:0,max:1.5,mass:.35,friction:5,material:'iron',size:.14,small:true,cursor:'turn',knob:[-.6,0,.6,1.2,1.94,2.54,3.14,3.74].map(a=>({at:[.0215*Math.cos(a),.028+.0215*Math.sin(a),.106],out:[Math.cos(a),Math.sin(a),0],face:[0,0,1],r:.0045,as:'sheet'})),creak:'iron',creakEvery:.12,stops:[0,.75,1.5],when:built,reach:2.4,sounds:{stop:'metal'}})
 damper.keep=()=>[state.lit?1:0,Math.round(state.fuel*100)/100]
 damper.restore=k=>{if(!k)return;state.lit=!!k[0];state.fuel=k[1];glow.set(state.lit,true)}
 damper.restore(s.things?.['range damper']?.[1])
 // A match is always at hand for a cold stove, a breath for a warm one.
 const mouthRoot=new T.Group();mouthRoot.position.copy(MOUTH);mouthRoot.name='Range mouth';scene.add(mouthRoot)
 const mouth=hands.press('range mouth',mouthRoot,{material:'iron',size:.3,when:built,cursor:'tap',work:away('fire'),reach:2.3,
  shape:R=>[R.ColliderDesc.cuboid(.27,.13,.02).setTranslation(0,.05,-.1)],
  sign:()=>open()?state.lit?'blow':'light':null,
  accepts:o=>takes(o),accept:o=>give(o),
  act(){if(!open())return;if(!state.lit)return kindle();state.blast=1;breath(620,.16,.55,0,.8,pan());world.emit('spark',{at:V(2.72,.47,3.24),n:7,dir:V(0,.7,-.2),speed:.6,spread:.8,box:V(.1,.01,.03)});state.fuel=Math.min(1.1,state.fuel+.05)}})
 function takes(o){
  if(o.flame)return o.flame.lit===state.lit?null:'light'
  if(o.id==='poker')return 'strike'
  return burns(o)?'light':null
 }
 function give(o){
  if(o.flame){if(state.lit)o.setLit?o.setLit(true):o.flame.set(true);else kindle();return true}
  if(o.id==='poker'){stir();return true}
  if(!burns(o))return false
  feed(o);return true
 }
 function stir(){state.blast=1;knock('iron','stone',.4,.5,pan(),near());scrape('iron',.4,.4,pan(),near());world.emit('spark',{at:V(2.72,.45,3.22),n:state.lit?22:0,dir:V(0,1,.25),speed:1.1,spread:.7,box:V(.14,.02,.04)});sound('fire',.5*near(),{pan:pan()});if(hands.held)hands.held.jab=1}
 // Holding a split up to the shut door swings it open first.
 door.accepts=o=>takes(o)
 door.accept=o=>{if(!open()){door.goal=door.min*.72;door.latched=false;sound('metal',.4,{pan:pan()});hands.physics.movers.add(door);door.moving=true;setTimeout(()=>hands.held===o&&give(o),620)}else give(o);return true}
 door.material='iron'

 // Smoke from the cowl, halo at the door, coals and draught.
 const stackSmoke=props.halos.slice(0,10),mokaSteam=props.halos.slice(10,20),halo=props.halos.at(-1)
 for(const o of stackSmoke)o.userData.tend=q=>{q.visible=q.visible&&state.lit;q.material.opacity*=.35+.75*state.power*draught()+.9*state.puff;q.material.color.setScalar(1-.55*state.puff)}
 for(const o of mokaSteam)o.userData.tend=q=>{q.visible=false}
 halo.userData.tend=q=>{q.material.opacity*=state.power*(open()?1.4:.95);q.scale.setScalar(.6+.35*state.power)}
 const draught=()=>.2+.8*Math.cos(damper.value)
 let leak=0,lastFire=s.fire
 world.rules.push((dt,t)=>{
  anchor.visible=built();if(!anchor.visible){glow.light=0;return}
  if(s.fire!==lastFire){lastFire=s.fire;if(!state.lit)kindle();state.fuel=1}
  state.fuel+=((state.lit?.35:0)-state.fuel)*(1-Math.exp(-dt/150))
  state.blast*=Math.exp(-dt*1.1);state.puff*=Math.exp(-dt*.23)
  const want=state.lit?clamp((.16+.72*Math.min(1,state.fuel))*(.42+.75*draught())+.45*state.blast+(open()?.07:0),.12,1.15):0
  state.power+=(want-state.power)*Math.min(1,dt*(want>state.power?2.6:.9))
  const d=hands.camera.position.distanceToSquared(MOUTH)
  if(d>700)return
  const flick=1+.07*Math.sin(t*9.7)+.05*Math.sin(t*23.1)
  fire.set(state.power*flick,t,state.blast)
  glow.light=(open()?2.3:1.5)*state.power
  if(d>120)return
  // Shut the damper on a full fire and it looks for another way out.
  if(state.lit&&damper.value>1.1&&state.power>.3&&(leak-=dt)<0){leak=rnd(.25,.6);world.emit('smoke',{at:V(rnd(2.45,3),.72,3.37),n:1,dir:V(0,1,.3),speed:.16,spread:.3,size:1.2});if(lifted())world.emit('smoke',{at:V(3.06,.9,3.235),n:1,dir:UP,speed:.25,spread:.2,size:1.3})}
  if(open()&&state.lit&&Math.random()<dt*(.5+2*state.blast))world.emit('spark',{at:V(rnd(2.6,2.85),.48,3.22),n:1,dir:V(0,1,.25),speed:.55,spread:.4})
  if(lifted()&&state.lit&&Math.random()<dt*1.4)world.emit('spark',{at:V(3.06,.86,3.235),n:1,dir:UP,speed:.5,spread:.25})
 })
 hands.on('knock',({thing,at})=>{if(thing.mass>1&&at.distanceTo(MOUTH)<.7&&state.lit)state.blast=Math.max(state.blast,.35)})

 // ── Ring in the hob ──────────────────────────────────────────────────
 const ringSeat=seats.seat('hob ring',{takes:t=>t.id==='hob ring',at:V(3.06,.8772,3.235),r:.13,material:'iron',settled:()=>{chime(620,.16,'pan',pan(),near())}})
 const ring=hands.loose('hob ring',group([3.06,.8772,3.235],hobRing()),{material:'iron',mass:.95,shape:'can',hang:V(),startPeg:ringSeat,sail:0,hold:[.2,-.2,-.44],gripTurn:new T.Quaternion().setFromAxisAngle(V(1,0,0),.7),when:built})
 const lifted=()=>ringSeat.on!==ring
 ring.taken=()=>{if(state.lit){state.blast=Math.max(state.blast,.5);breath(480,.12*near(),.5,0,.8,pan())}}
 // Kindling can be dropped straight through the hole.
 hands.on('place',(t,on,surface)=>{if(lifted()&&burns(t)&&t.size<.2&&Math.hypot(t.root.position.x-3.06,t.root.position.z-3.235)<.09&&Math.abs(t.root.position.y-.89)<.1)feed(t)})

 // ── Flue ─────────────────────────────────────────────────────────────
 kit.flue.clear();kit.flue.add(flueIron())
 hands.press('range flue',adopt(kit.flue,{pivot:V(2.322,.9,2.74),name:'Range flue'}),{material:'tin',size:1.6,when:built,sign:'strike',reach:2.2,
  shape:R=>[R.ColliderDesc.cylinder(.85,.082).setTranslation(0,.85,0)],
  act(hit){
   const h=clamp((hit?.point?.y??1.5)-.9,0,1.7),hz=172+92*h
   tone(hz,.13*near(),.42,0,hz*.985,pan(),.002);tone(hz*2.31,.05*near(),.21,.002,hz*2.27,pan(),.002);breath(1500,.12*near(),.05,0,1.1,pan());heard('flue')
   for(const y of [1.27,1.86])world.emit('soil',{at:V(2.322,y,2.82),n:3,dir:V(0,-.3,.5),speed:.25,spread:.7,color:0x17120f,size:.6})
   if(state.lit){state.puff=1;world.emit('spark',{at:V(2.32,2.6,2.74),n:9,dir:UP,speed:1.1,spread:.5,box:V(.05,.01,.05)})}
  }})

 // ── Ash drawer ───────────────────────────────────────────────────────
 const ashRoot=new T.Group();ashRoot.position.set(2.72,.325,3.2);const ashMesh=ashDrawer();ashMesh.position.set(-2.72,-.325,-3.2);ashRoot.add(ashMesh);scene.add(ashRoot)
 let shaken=0
 const ash=hands.slide('ash drawer',ashRoot,{along:V(0,0,1),min:0,max:.235,mass:.9,friction:2.4,material:'iron',size:.4,when:built,work:away('fire'),creak:'iron',creakEvery:.1,sounds:{start:null},
  shape:R=>[R.ColliderDesc.cuboid(.212,.044,.008).setTranslation(0,0,.158),R.ColliderDesc.cuboid(.2,.004,.15).setTranslation(0,-.027,0),R.ColliderDesc.cuboid(.014,.014,.022).setTranslation(0,0,.186)],knob:{at:[0,0,.193],out:[0,0,1],r:.0135,as:'pinch'},
  changed:(v,quiet,speed=0)=>{if(!quiet&&Math.abs(speed)>.45&&(shaken-=.016)<0){shaken=.12;world.emit('dust',{at:V(2.72,.35,3.32+v*.5),n:2,dir:UP,speed:.18,spread:.7,color:0xb3ada5,box:V(.14,0,.05)})}}})
 ash.stopped=(edge,speed)=>{if(speed>.5)world.emit('dust',{at:V(2.72,.36,3.3+edge*.6),n:7,dir:V(0,1,.4),speed:.3,spread:.8,color:0xb3ada5,box:V(.15,0,.06)})}

 // ── Poker ────────────────────────────────────────────────────────────
 const nail=hands.peg('range nail',V(2.196,.778,3.2),{yaw:Math.PI/2,material:'iron',r:.17,when:built,takes:t=>t.id==='poker'})
 const rod=hands.loose('poker',group([2.196,.258,3.2],poker()),{material:'iron',mass:.7,hang:V(0,.5205,0),hangLength:.42,startPeg:nail,sail:0,shape:'box',upright:new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2),
  grip:'shaft',gripAt:[0,.44,0],gripAxis:[0,-1,0],gripTurn:turned([0,-1,0],[-.28,.46,-.84],[1,0,0],[-1,0,0]),hold:[.22,-.12,-.34],hand:[.205,-.165,-.42],when:built})
 rod.tick=dt=>{if(rod.jab){rod.jab=Math.max(0,rod.jab-dt*2.4);rod.hold[2]=-.34-.2*Math.sin(Math.PI*rod.jab)}}
 rod.sign=()=>null

 // ── Trivet and stockpot ──────────────────────────────────────────────
 for(const o of [...kit.range.children])if(o!==kit.tray)o.removeFromParent()
 for(const o of [...kit.tray.children])if(o.isMesh)o.removeFromParent()
 const atHob=away('cook','melt')
 hands.loose('trivet',group([2.649,.8935,3.092],trivetIron()),{material:'iron',mass:.75,shape:'can',box:new T.Box3(V(-.135,0,-.135),V(.135,.0205,.135)),when:built,work:atHob,hold:[.2,-.2,-.42]})
 const potRoot=group([3.022,.8935,2.915],stockpot())
 const pot=hands.loose('stockpot',potRoot,{material:'tin',mass:2.1,shape:'tub',wall:.01,box:new T.Box3(V(-.19,0,-.19),V(.19,.228,.19)),hold:[.12,-.44,-.68],when:built,work:atHob})
 world.vessel(pot,{radius:.176,floor:.012,rim:.215,level:.5,taper:.9})
 cups.heats(pot,{slow:42,waft:.0})
 const lidSeat=seats.seat('pot lid',{takes:t=>t.id==='pot lid',host:pot,at:V(0,.2262,0),r:.24,spill:.95,settled:()=>{chime(410,.3,'pan',hands.pan(potRoot.position),hands.near(potRoot.position))}})
 const lid=hands.loose('pot lid',group([3.022,1.1197,2.915],potLid()),{material:'tin',mass:.5,shape:'can',hang:V(),startPeg:lidSeat,sail:0,hold:[.2,-.24,-.46],grip:'knob',gripAt:[0,.072,0],gripAxis:[0,1,0],when:built,work:atHob,box:new T.Box3(V(-.198,-.0065,-.198),V(.198,.09,.198))})
 const covered=()=>lidSeat.on===lid
 lid.taken=()=>{if(pot.warm>.3)world.emit('steam',{at:V(0,.24,0).applyMatrix4(potRoot.matrixWorld),n:14,dir:UP,speed:.6,spread:.45,size:1.7,box:V(.12,.01,.12)});sound('ironLid',.32*hands.near(potRoot.position),{pan:hands.pan(potRoot.position)})}
 // The knob is the handle for the lid, the loops for the whole pot.
 pot.vesselShut=covered
 pot.accepts=o=>{
  if(o===lid)return covered()?null:'fold'
  if(covered())return null
  if(o.vessel&&!(o.vessel.level>.35)&&pot.vessel.level>.08)return 'dip'
  if(o.vessel)return null
  if(o.edible||o.material==='fruit'||o.flavours)return 'dip'
  return null
 }
 pot.accept=o=>{
  if(o===lid){seats.into(lid,lidSeat);return true}
  if(o.vessel){
   const want=Math.min(.92-o.vessel.level,pot.vessel.level*8);world.add(o,want,pot.vessel.liquid);pot.vessel.level=Math.max(0,pot.vessel.level-want*.09);world.add(pot,0,pot.vessel.liquid);o.warm=pot.warm;pot.vessel.wave=.8
   sound('water',.4,{pan:hands.pan(potRoot.position)});hands.store(pot);return true
  }
  stock=Math.min(5,stock+1);pot.vessel.wave=1;tint();sound('water',.45,{pan:hands.pan(potRoot.position)})
  const p=V(0,lerp(.012,.215,pot.vessel.level),0).applyMatrix4(potRoot.matrixWorld);world.emit('drop',{at:p,n:9,dir:UP,speed:1,spread:.5,floor:p.y})
  hands.vanish(o);hands.store(pot);return true
 }
 // A spoonful at a time the water turns to broth, with pieces bobbing in it.
 let stock=0
 const bits=soupBits();bits.visible=false;potRoot.add(bits)
 const broth=new T.Color(0xc07a34),clear=new T.Color(0x6d8f94)
 function tint(){const v=pot.vessel;v.liquid=stock?'soup':'water';v.top.material.color.copy(clear).lerp(broth,Math.min(1,stock*.3));v.top.material.roughness=stock?.3:.12}
 {const keep=pot.keep,restore=pot.restore;pot.keep=()=>[...keep(),stock];pot.restore=k=>{stock=k?.[2]||0;restore(k&&[k[0],k[1]]);tint()};pot.restore(s.things?.stockpot?.[7])}
 pot.emptied=()=>{stock=0;tint()}
 const bubbles=rings();potRoot.add(bubbles)
 let rattle=0,simmer=0,tick=0
 pot.rises=(dt,warm,t)=>{
  const v=pot.vessel,full=v.level>.05,boil=full?smoothstep(warm,.66,.95):0
  bits.visible=stock>0&&full&&!covered();if(bits.visible){bits.position.copy(v.top.position);bits.position.y+=.001+.002*boil*Math.sin(t*9);bits.rotation.y=.14*t*(.2+boil);bits.quaternion.premultiply(v.top.quaternion);bits.count=Math.min(24,stock*6)}
  bubbles.visible=boil>.05&&!covered();if(bubbles.visible){bubbles.position.copy(v.top.position);bubbles.tick(t,boil)}
  if(boil<.05){lidSeat.seat.lift=0;return}
  if(boil>.3&&!covered())v.wave=Math.max(v.wave,.12*boil)
  if((simmer-=dt)<0){simmer=rnd(1.5,2.3);sound('simmer',(covered()?.16:.3)*boil*hands.near(potRoot.position),{pan:hands.pan(potRoot.position)})}
  if((tick-=dt)<0){tick=rnd(.12,.3);const a=covered()?rnd(0,6.28):0,r=covered()?.19:.05,p=V(r*Math.sin(a),covered()?.232:v.top.position.y,r*Math.cos(a)).applyMatrix4(potRoot.matrixWorld);world.emit('steam',{at:p,n:covered()?2:1,dir:V(Math.sin(a)*(covered()?.7:0),1,Math.cos(a)*(covered()?.7:0)),speed:.2+.3*boil,spread:.4,size:covered()?.7:1.5})}
  // Steam lifts the lid by a hair and lets it down again.
  if(covered()){const k=Math.max(0,Math.sin(t*17)+Math.sin(t*23.7)-.9)*boil;lidSeat.seat.lift=.0045*k;lidSeat.seat.ry=.03*Math.sin(t*2.1)*boil;if(k>.55&&(rattle-=dt)<0){rattle=rnd(.1,.35);chime(rnd(520,690),.05*boil,'pan',hands.pan(potRoot.position),hands.near(potRoot.position))}}
 }

 // ── Moka ─────────────────────────────────────────────────────────────
 const atBrew=away('coffee','cook','melt')
 const base=adopt(kit.pot.base,{pivot:V(2.649,.915,3.092),name:'Moka boiler'}),top=adopt(kit.pot.top,{pivot:V(2.649,1.047,3.092),name:'Moka pot'})
 const spout={face:-Math.PI/2}
 const moka=hands.loose('moka',base,{material:'tin',mass:.55,shape:'can',box:new T.Box3(V(-.095,0,-.095),V(.095,.134,.095)),hold:[.21,-.31,-.5],when:built,work:atBrew,...spout})
 let sealed=0
 moka.keep=()=>Math.round(sealed*100)/100;moka.restore=k=>{sealed=k??0}
 world.vessel(moka,{radius:.053,floor:.014,rim:.118})
 const screw=seats.seat('moka',{takes:t=>t.id==='moka top',host:moka,at:V(0,.132,0),r:.15,spill:3,settled:t=>{sealed=Math.max(sealed,moka.vessel.level);moka.vessel.level=0;world.add(moka,0);twist=1;hands.store(moka)}})
 let twist=0
 const upper=hands.loose('moka top',top,{material:'tin',mass:.45,shape:'can',box:new T.Box3(V(-.1,0,-.1),V(.1,.212,.1)),hang:V(),startPeg:screw,sail:0,hold:[.21,-.24,-.46],when:built,work:atBrew,...spout})
 world.vessel(upper,{radius:.056,floor:.03,rim:.155,level:.78,liquid:'coffee',spout:.058,tip:[-.137,.178,0],fills:false})
 upper.vessel.top.material.visible=false
 const shut=()=>screw.on===upper
 // Whole or in halves, the pot is held by the black handle on its upper part.
 const handle={grip:'handle',gripAt:[.143,.078,0],gripAxis:[0,1,0],gripOut:[1,0,0]},clasps=[null,null];Object.assign(upper,handle)
 for(const k in handle)Object.defineProperty(moka,k,{get:()=>shut()?handle[k]:undefined})
 Object.defineProperty(moka,'gripPart',{get:()=>shut()?top:undefined})
 Object.defineProperty(moka,'clasp',{get:()=>clasps[+shut()],set:c=>{clasps[+shut()]=c;moka.shaped=null}})
 upper.tap=()=>{if(shut()&&!hands.held){hands.take(moka);return true}return false}
 upper.sign=()=>upper.held?upper.vessel.level>.02?'pour':null:shut()?'turn':null
 upper.act=()=>{if(shut())hands.take(upper)}
 upper.use=()=>{upper.pouring=true}
 upper.taken=()=>{if(sealed>0||moka.vessel.level<.02){moka.vessel.level=sealed;sealed=0;world.add(moka,0)}for(let i=0;i<4;i++)setTimeout(()=>scrape('iron',.16,.12,hands.pan(base.position),hands.near(base.position)),i*70);seats.free(upper);hands.store(moka)}
 moka.sign=()=>(shut()?upper.vessel.level:moka.vessel.level)>.02?'pour':null
 moka.use=()=>{moka.pouring=true}
 moka.pourer=()=>shut()?upper:moka
 moka.accepts=o=>o===upper?'turn':null
 moka.accept=()=>{seats.into(upper,screw);return true}
 moka.dawn=()=>{if(!shut())return;sealed=0;if(upper.vessel.level<.1){upper.vessel.level=.78;upper.vessel.liquid='coffee'}hands.store(upper);hands.store(moka)}
 cups.heats(moka,{slow:16,waft:0});cups.heats(upper,{slow:20,waft:0})
 moka.loaded=()=>shut()?sealed>.02:moka.vessel.level>.03
 const lip=V()
 let gurgle=0,wisp=0
 moka.rises=(dt,warm,t)=>{
  if(twist>0){twist=Math.max(0,twist-dt*1.8);screw.seat.ry=-1.9*twist*twist;screw.seat.lift=.012*twist;if(twist===0)knock('tin','tin',.3,.12,hands.pan(base.position),hands.near(base.position))}
  if(!shut())return
  lip.set(-.137,.31,0).applyMatrix4(base.matrixWorld)
  if(sealed>.03&&warm>.55){
   // Water climbs through the grounds and comes over as coffee.
   const flow=Math.min(sealed,dt*(.05+.07*warm));sealed-=flow;world.add(upper,flow*.95,'coffee');upper.warm=1
   if((gurgle-=dt)<0){const last=sealed<.22;gurgle=last?rnd(.09,.2):rnd(.32,.7);const v=(last?.2:.1)*hands.near(base.position),p=hands.pan(base.position);tone(rnd(150,260),v*.5,.09,0,rnd(280,420),p,.006);breath(rnd(700,1500),v,.12,0,.9,p);heard('moka');world.emit('steam',{at:lip,n:last?4:1,dir:V(-.4,1,0),speed:last?.6:.3,spread:.35,size:last?.9:.5})}
  }else if(upper.warm>.25&&upper.vessel.level>.05&&(wisp-=dt)<0){wisp=rnd(.3,.6);world.emit('steam',{at:lip,n:1,dir:UP,speed:.14,spread:.3,size:.35+.3*upper.warm})}
 }

 // ── Espresso cup and its saucer ──────────────────────────────────────
 const cupBody=props.espressoBody,crockery=kit.espresso.cup,carried=()=>!cupBody.visible
 const saucer=hands.loose('saucer',(()=>{const b=adopt(cupBody,{pivot:V(2.309,.893+cupFoot,3.186),name:'Espresso cup'});const r=adopt(crockery,{pivot:V(2.309,.893,3.186),name:'Saucer'});saucerCup=b;return r})(),{material:'ceramic',mass:.16,shape:'can',grip:'edge',hold:[.17,-.2,-.44],when:built,work:atBrew})
 const cupSeat=seats.seat('espresso cup',{takes:t=>t.id==='espresso cup',host:saucer,at:V(0,cupFoot+.0002,0),r:.10,spill:.7})
 const cup=hands.loose('espresso cup',saucerCup,{material:'ceramic',mass:.12,shape:'can',box:new T.Box3(V(-.0325,0,-.0325),V(.0325,.0587,.0325)),hang:V(),startPeg:cupSeat,sail:0,hold:[.17,-.17,-.41],work:atBrew,when:()=>built()&&!carried()})
 world.vessel(cup,{radius:.026,floor:.0058,rim:.0543,liquid:'coffee'})
 cups.heats(cup,{slow:18,waft:0});cups.drink(cup,{sips:3,mouth:[.005,-.128,-.26]})
 // The same crema and rising vapour as in the closer view of the morning cup.
 const drink=crema(cupBody),turn=new T.Quaternion()
 for(const o of [drink.surface,drink.steam]){o.userData.trim=true;o.visible=false}
 drink.steam.renderOrder=7
 cup.rises=(dt,warm,t)=>{
  const v=cup.vessel,coffee=v.liquid==='coffee';v.top.material.visible=!coffee
  if(!coffee||v.level<.02||!cup.root.visible||cup.root.position.distanceToSquared(hands.camera.position)>26){drink.surface.visible=drink.steam.visible=false;return}
  const amount=v.level*.96,breeze=world.wind(cup.root.position)
  drink.update(t,amount,clamp(breeze.x*.8,-1,1),smoothstep(warm,.12,.75),0)
  turn.setFromAxisAngle(UP,Math.atan2(hands.camera.position.x-cup.root.position.x,hands.camera.position.z-cup.root.position.z));drink.steam.quaternion.multiply(turn)
 }
 cup.accepts=()=>null
 // The morning cup can leave the hand and stand on the table with what is left in it.
 let sawCup=cupBody.visible
 world.rules.push(()=>{if(sawCup!==cupBody.visible){sawCup=cupBody.visible;hands.sync()}})
 hands.lay=click=>{
  if(!carried()||hands.held)return false
  const hit=hands.hover,left=s.brew===s.day&&s.espressoLeft>0?s.espressoLeft:0
  if(!left||!hit||hit.distance>2.3||hit.normal.y<.8)return false
  const onto=hit.thing;if(onto&&onto!==saucer&&click)return false
  if(click&&!['wood','iron','stone','cloth'].includes(hit.surface))return false
  s.espressoLeft=0;cupBody.visible=true;sawCup=true;hands.sync()
  hands.unhang(cup);const c=hands.camera;cup.root.position.set(.12,-.14,-.42).applyMatrix4(c.matrixWorld);cup.root.quaternion.identity();cup.root.updateMatrixWorld(true)
  cup.vessel.level=left/3;cup.vessel.liquid='coffee';cup.warm=1;hands.take(cup)
  if(onto===saucer&&!cupSeat.on)seats.into(cup,cupSeat);else hands.setDown(hit)
  return true
 }
 return {state,feed,kindle,quench,open,pot,lid,moka,upper,cup,saucer,damper,door,ring,ringSeat,lidSeat,screw,cupSeat,built}
}
let saucerCup
// Carrot coins, leek and a few leaves that drift on the broth.
function soupBits(){
 const g=new T.CylinderGeometry(1,1,.32,9),m=new T.MeshStandardMaterial({roughness:.5}),o=new T.InstancedMesh(g,m,24),d=new T.Object3D(),c=new T.Color()
 for(let i=0;i<24;i++){const a=i*2.4,r=.15*Math.sqrt((i+.6)/24),k=i%3===1?.007:.011;d.position.set(r*Math.cos(a),0,r*Math.sin(a));d.rotation.set(.14*Math.sin(i*3),a,.12*Math.cos(i*5));d.scale.set(k,i%3===2?.0022:.0055,i%3===2?k*.5:k);d.updateMatrix();o.setMatrixAt(i,d.matrix);o.setColorAt(i,c.setHex([0xd1702a,0xd9d29a,0x5b7a35][i%3]))}
 o.name='Soup liquid';o.userData.trim=true;return o
}
// Bubbles that open and break on the surface.
function rings(){
 const o=new T.InstancedMesh(new T.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:0xcfe0de,roughness:.08,transparent:true,opacity:.42,depthWrite:false}),18),d=new T.Object3D()
 o.name='Bubble liquid';o.userData.trim=true;o.visible=false
 o.tick=(t,k)=>{for(let i=0;i<18;i++){const u=(t*(1.5+.13*(i%5))+i*.37)%1,n=Math.floor(t*(1.5+.13*(i%5))+i*.37),a=(i*2.4+n*1.7),r=.15*Math.sqrt(((i*7+n*3)%19)/19);d.position.set(r*Math.cos(a),0,r*Math.sin(a));d.scale.setScalar(Math.max(1e-4,(.004+.011*k*((i*3)%5)/5)*(u<.8?u/.8:(1-u)*5)));d.updateMatrix();o.setMatrixAt(i,d.matrix)}o.instanceMatrix.needsUpdate=true}
 return o
}
