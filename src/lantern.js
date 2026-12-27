import * as T from 'three'
import {ware,glassware,group} from './ware.js'
import {knock} from './knock.js'

// The camp's candle lanterns. A pressed iron foot, a chimney between brass
// prongs, a vented cap and a wire bail that folds down when it is set aside.
const V=(...a)=>new T.Vector3(...a),{sin,cos,PI}=Math,TAU=PI*2
export function lanternBody(seed=1){
 const k=ware(seed),pale=0x8f5c2b
 k.turn('black',[[0,0],[.087,0,.3],[.0955,.0035,.9],[.098,.009,.7],[.0945,.0155,.2],[.0862,.0185],[.0855,.031],[.0915,.036,.4],[.0955,.0405,1],[.0925,.0455,.6],[.081,.048],[.04,.0495],[0,.0495]])
 k.ring('brass',.0905,.0021,{at:[0,.0105,0],wear:.8});k.ring('brass',.0862,.0016,{at:[0,.0345,0]})
 // Gallery with twelve sprung prongs round the glass.
 k.turn('brass',[[.06,.0495],[.0775,.0495,.4],[.0792,.0525,1],[.0765,.0575,.6],[.0742,.0578,.3],[.0738,.052]])
 for(let i=0;i<12;i++){const a=i*TAU/12+.13;k.tube('brass',[[.0765*sin(a),.055,.0765*cos(a)],[.0785*sin(a),.066,.0785*cos(a)],[.0772*sin(a),.0735,.0772*cos(a)]],.0017,{n:6,steps:5,flat:2.1,wear:.7})}
 k.turn('brass',[[0,.0502],[.034,.0502],[.0375,.0525,.8],[.036,.0555,.9],[.0302,.057],[.0296,.0665],[.031,.069,1],[.0288,.0692,.6],[.0278,.058]])
 // Four bowed guards and two hoops keep the glass off a stone step.
 const bow=h=>.0905+.0035*sin(PI*(h-.043)/.18)-.013*Math.max(0,(h-.12)/.105)**1.6
 for(let j=0;j<4;j++){
  const a=.41+j*PI/2+k.rnd(-.02,.02),pts=[];for(let i=0;i<=7;i++){const h=.043+i*.178/7;pts.push([bow(h)*sin(a),h,bow(h)*cos(a)])}
  k.tube('iron',pts,.0029,{n:8,wear:.35});k.ball('brass',.0056,{at:[bow(.05)*sin(a),.05,bow(.05)*cos(a)],wear:.6})
 }
 for(const h of [.107,.172])k.ring('iron',bow(h)-.0008,.0021,{at:[0,h,0],n:8,wear:.3})
 // Cap, sooted beneath, with a drum of teardrop vents.
 k.turn('black',[[.05,.224],[.076,.2185],[.1035,.2175,.4],[.112,.2208,1],[.1125,.2245,.9],[.107,.2282,.4],[.091,.2375],[.0735,.252,.1],[.061,.268],[.0555,.281,.5],[.0545,.287,.8],[.05,.29,.4],[.0372,.2925],[.0352,.296]])
 k.ring('brass',.0548,.0018,{at:[0,.2835,0],wear:.7});k.ring('brass',.1095,.0017,{at:[0,.2262,0],wear:.9})
 k.turn('black',[[.0352,.295],[.0352,.3165],[.0455,.3185,.6],[.0478,.3212,1],[.0462,.3245,.7],[.035,.3305,.2],[.016,.3358,.5],[0,.3365,.5]])
 for(let i=0;i<14;i++){const a=i*TAU/14;k.ball('soot',.0046,{at:[.0338*sin(a),.306,.0338*cos(a)],scale:[1,1.5,1]})}
 k.ring('brass',.0085,.0021,{at:[0,.342,0],rot:[PI/2,0,0],wear:.8})
 for(const s of [-1,1]){
  k.box('black',[.014,.034,.017],{at:[s*.103,.2325,0],r:.003});k.rod('brass',[s*.098,.2395,0],[s*.1135,.2395,0],.0058,.0052,{wear:.7})
 }
 const body=k.mesh('Lantern ironwork')
 // Folding wire, wound where the palm goes.
 const b=ware(seed+40),arc=[];for(let i=0;i<=14;i++){const a=PI*i/14;arc.push([-.1075*cos(a),.1465*sin(a)**.82,0])}
 b.tube('iron',arc,.0033,{n:9,steps:34,wear:.45});for(const s of [-1,1])b.ring('iron',.0072,.0025,{at:[s*.1075,0,0],rot:[0,0,PI/2],n:8,steps:14})
 for(let i=0;i<13;i++){const x=(i-6)*.0052;b.ring(['leather',{c:pale}],.0046,.0027,{at:[x,.1463-.9*x*x/.1075*.5,0],rot:[0,0,PI/2],n:6,steps:10,wear:.3})}
 const bail=b.mesh('Lantern bail');bail.position.y=.2395
 // The candle has its own faint inner light and burns down over an evening.
 const c=ware(seed+80),wax=[[.0268,.0],[.0272,.03],[.0268,.05],[.0262,.0555,.3],[.0235,.0573],[.0205,.0562],[.0075,.0535],[0,.053]]
 c.turn('wax',wax,{wob:.03});for(const [a,l] of [[.6,.026],[2.7,.038],[4.4,.017]])c.tube('wax',[[.0262*sin(a),.0555,.0262*cos(a)],[.0276*sin(a),.0555-l*.5,.0276*cos(a)],[.0275*sin(a),.0555-l,.0275*cos(a)]],t=>.0021+.0018*t,{n:7,steps:6})
 c.tube('horn',[[0,.052,0],[.0006,.057,0],[.0022,.0605,.001]],.0012,{n:6,steps:4})
 const candle=new T.Mesh(c.geometry(),new T.MeshStandardMaterial({color:0xefdcae,roughness:.45,emissive:0xff8a2a,emissiveIntensity:0}));candle.name='Candle';candle.castShadow=candle.receiveShadow=true;candle.position.y=.0505
 const pane=new T.LatheGeometry([[.0705,.0575],[.0755,.0745],[.0768,.1],[.0755,.135],[.072,.17],[.0672,.2],[.0655,.224]].map(p=>new T.Vector2(...p)),44)
 const glass=new T.Mesh(pane,glassware());glass.name='lamp glass';glass.renderOrder=9;glass.userData.trim=true
 return {body,bail,candle,glass,parts:[body,bail,candle,glass]}
}

// lamp: the camp's own point light. halo: the soft sprite drawn round it.
export function lantern(kit,id,root,{lamp=null,halo=null,seed=1,shade=null,...extra}={}){
 const {hands,world,state:s,props}=kit
 const m=lanternBody(seed),holder=group('Lantern',null,...m.parts);root.add(holder)
 const t=hands.loose(id,root,{material:'iron',mass:1.2,shape:'can',hang:V(0,.385,0),hold:[.24,-.36,-.56],hand:[.215,-.02,-.60],grip:'bail',gripPart:m.bail,gripRest:new T.Quaternion(),gripAt:[0,.1463,0],gripAxis:[1,0,0],box:new T.Box3(V(-.1,0,-.1),V(.1,.342,.1)),...extra})
 const WAX=.0605
 let wax=1
 const f=t.flame=world.flame(root,{at:V(.001,.112,0),size:.072,light:2.1,range:4.2,glass:true,lit:true,onChange:on=>{t.lit=on}})
 const burn=()=>{m.candle.scale.y=wax;f.at.y=.0505+WAX*wax}
 const set=on=>{f.set(on);hands.store(t)}
 t.lit=true
 t.keep=()=>[f.lit?1:0,Math.round(wax*100)/100]
 t.restore=k=>{const [on,left]=Array.isArray(k)?k:[k??1,1];wax=left??1;f.set(!!on,true);t.lit=f.lit;burn()}
 // Blow it out, light it again from any other flame.
 t.sign=()=>f.lit?'snuff':'light'
 t.use=t.act=()=>set(!f.lit)
 // Either way round: a lit wick lends its flame to the other one.
 t.accepts=o=>f.lit?o.flame&&!o.flame.lit&&o.setLit?'light':null:o.flame?.lit||o.ember?.()?'light':null
 t.accept=o=>f.lit?o.setLit(true):set(true)
 t.dawn=()=>{if(wax<.5){wax=1;burn()}}
 t.watered=()=>{if(f.lit)set(false);return false}
 // A hard landing shakes the flame off its wick.
 t.knocked=speed=>{knock('glass','iron',Math.min(.5,speed*.12),.12,hands.pan(root.position),hands.near(root.position));if(speed>2.4&&f.lit)set(false)}
 let gutter=0,up=0,lastSaved=wax
 const p=V(),goal=V()
 t.tick=(dt,time)=>{
  if(t.far>24&&!t.held)return
  const lift=t.held||t.peg||t.travel?0:1.17
  m.bail.rotation.x+=(lift-m.bail.rotation.x)*Math.min(1,dt*7.5)
  if(up!==lift){up=lift;t.clink=lift>0}
  if(t.clink&&Math.abs(m.bail.rotation.x-lift)<.09){t.clink=false;knock('iron','brass',.16,.12,hands.pan(root.position),hands.near(root.position))}
  if(f.lit){wax=Math.max(.34,wax-dt/2600);if(lastSaved-wax>.04){lastSaved=wax;hands.store(t)}burn()}
  gutter+=((f.lit?.62+.06*sin(time*11+seed)+.05*sin(time*27):0)-gutter)*Math.min(1,dt*7);m.candle.material.emissiveIntensity=gutter
 }
 // Light and halo belong to the flame, wherever someone has left it. Carried
 // through the night it stands higher and shows five or six metres of the way.
 const reach=lamp?.distance,fall=lamp?.decay
 let ahead=0
 world.rules.push(dt=>{
  ahead+=((t.held&&f.lit&&world.sky().night?1:0)-ahead)*Math.min(1,dt*3)
  f.light=2.1-1.3*ahead
  if(lamp){lamp.distance=reach*(1+ahead*1.5);lamp.decay=fall-.95*ahead;lamp.intensity=((lamp.userData.base||0)*(1-ahead)+2.5*ahead)*f.heat
   if(t.shown){p.copy(root.position).y+=.17+.5*ahead;if(ahead>.01){hands.camera.getWorldDirection(goal).y=0;p.addScaledVector(goal.normalize(),1.1*ahead)}lamp.position.copy(p)}}
  if(shade){const near=goal.copy(t.home.p).distanceToSquared(root.position);shade.visible=t.shown&&near<.0025}
 })
 if(halo)halo.userData.tend=o=>{o.position.copy(root.position).y+=.16;o.material.opacity*=f.heat;o.visible=o.visible&&t.shown&&root.visible&&f.heat>.02}
 t.restore(s.things?.[id]?.[7])
 return Object.assign(t,{model:m,setLit:set})
}
