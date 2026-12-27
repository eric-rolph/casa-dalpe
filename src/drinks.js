import * as T from 'three'
import {within} from './pour.js'

// Whatever stands on a hot plate warms through, steams and cools again on the
// table. Anything with a rim can be lifted to the lips and emptied slowly.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp}=T.MathUtils,UP=V(0,1,0)
// The key's own clock tells a tap from a long press, so a slow frame never tips a cup out.
let pressed=false,since=0,span=0
addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat){pressed=true;since=e.timeStamp}},true)
addEventListener('keyup',e=>{if(e.code==='KeyE'){pressed=false;span=e.timeStamp-since}},true)
addEventListener('blur',()=>{pressed=false;span=1e9})

export function drinks({hands,world,sound}){
 const warm=[],at=V()
 // The hob, the hearth stones and the house stoves, each at its own strength.
 function heatAt(p){
  let h=0
  for(const f of world.fires)if(f.lit())h=Math.max(h,(f.power?.()??1)*(1-Math.max(0,f.at.distanceTo(p)-f.r)/1.1))
  return clamp(h,0,1)
 }
 const mouthOf=t=>{const v=t.vessel;return at.set(v.centre[0],lerp(v.floor,v.rim,.1+.85*v.level),v.centre[1]).applyMatrix4(t.root.matrixWorld)}
 // slow: seconds to come to the boil on a good fire. waft: how it steams.
 function heats(t,{slow=26,waft=1,size=1,rises}={}){
  t.warm??=0;t.slow=slow;t.waft=waft;t.puffs=size;t.rises=rises;t.steamIn=Math.random()
  const filled=t.filled
  t.filled=(level,before)=>{
   // What arrives brings its own warmth along.
   if(level>before){const from=warm.find(o=>o!==t&&(o.tip>.2||o.held)&&o.warm>.05&&o.root.position.distanceTo(t.root.position)<1.1);t.warm=(t.warm*before+(from?.warm??0)*(level-before))/level}
   filled?.(level,before)
  }
  warm.push(t);return t
 }
 let slot=0
 world.rules.push((dt,time)=>{
  for(const t of warm){
   if(!t.shown||t.root.position.distanceToSquared(hands.camera.position)>90)continue
   const v=t.vessel,full=t.loaded?t.loaded():v?v.level>.03:true,h=heatAt(t.root.position),want=h>.55?clamp((h-.5)*2.4,0,1):0
   t.warm+=(want>t.warm?(want-t.warm)*dt/(t.slow*(.35+(v?.level??.5))):-t.warm*dt/(t.held?150:210)*(world.sky().rain?1.5:1))
   t.rises?.(dt,full?t.warm:0,time)
   if(!full||t.warm<.16||!t.waft)continue
   if((t.steamIn-=dt*(.4+t.warm)*t.waft)<0){t.steamIn=.16+Math.random()*.16
    const p=v?mouthOf(t):at.copy(t.root.position);world.emit('steam',{at:p,n:1,dir:UP,speed:.1+.12*t.warm,spread:.5,size:t.puffs*(.35+.45*t.warm),box:V((v?.radius||.03)*.6,0,(v?.radius||.03)*.6)})}
  }
 })
 // A tap of E is a sip. Keep it down and the cup is poured out.
 function drink(t,{sips=5,after}={}){
  let gulp=null,took=false,asked=null
  const pourable=()=>{const o=hands.hover?.thing;return o&&o!==t&&(o.vessel||o.watered)&&within(hands.camera.position,hands.hover,t.vessel)}
  const full=()=>t.vessel.level>.02
  t.sign=()=>full()?hands.held===t&&pourable()?'pour':'sip':null
  const sip=()=>{if(gulp==null&&full()){gulp=0;took=false}}
  t.sip=sip
  t.use=()=>{if(!full())return;if(pourable()){t.pouring=true;if(!pressed)setTimeout(()=>{t.pouring=false},900);return}
   if(pressed)asked=true;else sip()}
  const unuse=t.unuse;t.unuse=()=>{if(asked&&!t.pouring&&!pressed&&span<280)sip();asked=null;t.pouring=false;unuse?.()}
  // Reaching for it with E lifts it straight to the lips.
  t.act=()=>{if(!full()){return}hands.take(t);setTimeout(()=>hands.held===t&&sip(),330)}
  const tick=t.tick
  t.tick=(dt,time,s)=>{
   tick?.(dt,time,s)
   if(asked&&pressed&&t.held&&performance.now()-since>280)t.pouring=true
   if(gulp==null)return
   if(!t.held){gulp=null;return}
   const v=t.vessel
   // Tip until the drink just meets the rim, never further.
   if(gulp===0)hands.taste(t,{time:1.5,at:.46,tilt:Math.min(.95,Math.atan((1-v.level)*(v.rim-v.floor)/(v.radius*.9))*.93+.02),done:()=>{if(took)return;took=true;sound('sip',.5+.3*(t.warm||0));const drunk=Math.min(v.level,1/sips);v.level=Math.max(0,v.level-drunk);if(v.level<.06)v.level=0;world.add(t,0);hands.store(t);after?.(t,drunk);if(t.warm>.3)world.emit('steam',{at:mouthOf(t),n:3,dir:UP,speed:.2,spread:.7,size:.5})}})
   if((gulp+=dt/1.5)>=1)gulp=null
  }
  return t
 }
 // Whoever pours stops a finger short of the brim.
 world.rules.push(()=>{
  const t=hands.held;if(!t?.pouring)return
  const from=t.pourer?.()||t,to=hands.hover?.thing
  if(from.vessel?.level>.02&&to!==t&&to?.vessel?.fills&&to.vessel.level>.9)t.pouring=false
 })

 return {heatAt,heats,drink,warm,get pressed(){return pressed}}
}
