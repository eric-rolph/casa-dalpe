import * as T from 'three'
import {turned} from './clasp.js'
import {knock,scrape,chime} from './knock.js'
import {runoff} from './sound.js'
import {rim} from './pinch.js'
import {crops} from './seedling.js'
import {burnish} from './patina.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,maker,clearWater,stream,cargo,twin,seen,zinc} from './yardKit.js'

// Spring, washstand and rain butt. All of it is the same cold water: it can
// be seen into, it carries what floats, and it leaves things wet.
export function waters({game,state:s,hands,world,save,sound,lift,carve,light,seat,wetten,K}){
 const {scene,props}=game,{spring}=props,make=seed=>maker(game,seed),at=V(),tmp=V()
 const pan=p=>hands.pan(p),near=p=>hands.near(p)

 // ── The trough ───────────────────────────────────────────────────────
 // Open up the solid box. Below the water lie wet boards, silt and a few
 // stones that came down the pipe.
 const bath=scene.getObjectByName('Spring · brass valve and galvanized pail').children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry')
 bath.name='liquid in the trough'
 lift([-10.9,.519,4.6,-9.1,.5365,5.4],{name:'Trough lid',skip:/^liquid/}).removeFromParent()
 const bed=make(41),inside=new T.Group();inside.name='Trough inside';inside.position.set(-10,0,5);scene.add(inside);K.fixed.push([inside,K.stocked])
 const slime=(x,y,z)=>{const w=smoothstep(y,.30,.5);return [new T.Color(0x2c3322).lerp(new T.Color(0x4a3a26),w).getHex(),.62+.5*w]}
 for(let i=0;i<4;i++)bed.board(1.66,.02,.156,{c:0x463b28,kind:'wood',at:[0,.205,-.234+.156*i],shade:(x,y,z)=>.72+.2*Math.sin(x*7+i*2)})
 for(const side of [-1,1])for(let j=0;j<2;j++)bed.board(1.7,.166,.018,{c:0x4a4029,kind:'wood',at:[0,.295+.166*j,side*.311],shade:slime})
 for(const side of [-1,1])bed.board(.018,.335,.62,{c:0x4a4029,kind:'wood',at:[side*.79,.378,0],shade:slime})
 for(let i=0;i<34;i++){const r=.008+.02*bed.rnd()**2,a=bed.rnd()*TAU,d=.34*Math.sqrt(bed.rnd());bed.ball(r,{c:[0x8b8573,0x6f6a60,0xa49a86,0x5b5a55][i%4],kind:'stone',at:[(i<22?.07:.5)*(i<22?1:Math.sign(bed.rnd()-.5))+d*Math.sin(a)*1.2,.216+r*.3,d*Math.cos(a)*.72],detail:1,lump:.12,salt:i,squash:[1,.6,.9]})}
 // Two flat bars laid lengthwise to stand a pail on, worn bright in the middle.
 // They lie just clear of the water, so that one can see what the pail stands on.
 for(const z of [-.082,.082]){bed.board(1.72,.007,.024,{c:0x5e605c,kind:'iron',edge:.002,at:[0,.5405,z],wear:x=>.95-Math.min(.9,Math.abs(x)*.6)});for(const x of [-.838,.838])bed.ball(.007,{c:0x8d8b80,kind:'iron',at:[x,.546,z],detail:1})}
 const pail=hands.get('pail');if(pail)pail.home.p.y=pail.root.position.y=.544
 // The pail is zinc, not glass: crystals in the sheet, dull hoops and foot.
 const sheet=zinc(game),band=burnish(new T.MeshStandardMaterial({color:0x9a9f9d,metalness:.34,roughness:.5}),'steel');game.dress?.(band)
 pail?.root.traverse(o=>{if(!o.isMesh)return;if(o.geometry.parameters?.openEnded)o.material=sheet;else if(o.material.color?.getHex()===0xb9b7aa)o.material=band})
 const inner=bed.done(inside,'Trough boards and bars');inner.traverse(o=>{o.userData.surface=o.isMesh?'wood':undefined})
 // Threads of weed trail from the boards and lean with the flow.
 const weed=new T.PlaneGeometry(1,1,1,5).translate(0,.5,0),tufts=new T.InstancedMesh(weed,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:light.time,white:light.white},
  vertexShader:'uniform float time;varying float v;varying float k;void main(){v=uv.y;vec4 q=instanceMatrix*vec4(position*vec3(1.-.7*uv.y,1.,1.),1.);k=fract(q.x*37.);q.x+=.05*v*v*sin(time*1.3+q.x*19.+v*2.);q.z+=.035*v*v*cos(time*1.7+q.z*31.);gl_Position=projectionMatrix*modelViewMatrix*q;}',
  fragmentShader:'uniform vec3 white;varying float v,k;void main(){gl_FragColor=vec4(mix(vec3(.018,.035,.012),vec3(.07,.115,.03),v*.7+k*.3)*white*.8,1.);}'}),46)
 tufts.name='botany in the trough';const o3=new T.Object3D(),r0=bed.rnd
 for(let i=0;i<46;i++){const wall=i%3;o3.position.set(wall===2?(i%2?.775:-.775):-.74+1.48*r0(),.215+.1*r0(),wall===2?-.27+.54*r0():wall?.297:-.297);o3.rotation.set((r0()-.5)*.5,r0()*TAU,(r0()-.5)*.6);o3.scale.set(.008+.012*r0(),.07+.14*r0(),1);o3.updateMatrix();tufts.setMatrixAt(i,o3.matrix)}
 inside.add(tufts)
 const pool=clearWater(game,light,{deep:.32,murk:1.25,tint:0x2a3a2a})
 bath.material=pool;bath.renderOrder=3;bath.receiveShadow=false;bath.userData.soft=true
 bath.scale.set(1.032,1,1.036)
 inside.userData.present=null
 const jet=stream(game,light,{r:.0125}),spout=V(-10,1.085,5)
 let ripple=0

 // ── Things in the water ──────────────────────────────────────────────
 // Wood and fruit float, iron sinks, and everything comes out dripping.
 const heavy={wood:.62,bark:.5,wicker:.3,cloth:.92,wool:.9,fruit:.86,bread:.4,wax:.9,paper:.8,snow:.6,tin:1.7,glass:1.7,ceramic:1.8,iron:4,brass:4,stone:2.5,slate:2.6,bone:1.3}
 const baths=[{x:-10,z:5,a:.78,b:.3,y:()=>K.stocked()?.536:null,deep:.32}]
 function afloat(dt,t){
  if(!hands.physics)return
  for(const o of hands.physics.awake){
   if(o.held||o.carried||o.travel||o.kind!=='loose'||!o.body)continue
   const p=o.root.position
   for(const b of baths){
    const y=b.y();if(y==null||Math.abs(p.x-b.x)>b.a+.05||Math.abs(p.z-b.z)>b.b+.05)continue
    const low=p.y+o.box.min.y,high=p.y+o.box.max.y,sunk=clamp((y-low)/Math.max(.02,high-low),0,1)
    if(sunk<=0||p.y<y-b.deep-.2){o.swim=0;continue}
    if(!o.swim){o.swim=1;const v=Math.abs(o.body.linvel().y);splashAt(at.set(p.x,y,p.z),v>.35?Math.min(1,o.mass*.6+v*.3):.06);wetten(o,1)}
    if(heavy[o.material]<1)o.borne=hands.time
    const v=o.body.linvel(),lift=9.81*sunk/(heavy[o.material]||1),full=o.vessel?lerp(1,.3,o.vessel.level):1,k=Math.exp(-dt*(3.4*sunk+.2))
    o.body.setLinvel({x:v.x*k+(b.drift||0)*dt,y:v.y*k+Math.min(16,lift*full)*dt,z:v.z*k},true)
    const w=o.body.angvel(),j=Math.exp(-dt*3*sunk);o.body.setAngvel({x:w.x*j,y:w.y*j,z:w.z*j},true)
    if(sunk>.05&&Math.hypot(v.x,v.y,v.z)<.012&&(o.calm=(o.calm||0)+dt)>1.2){hands.physics.doze([o]);o.calm=0}else if(Math.hypot(v.x,v.y,v.z)>.012)o.calm=0
   }
  }
 }
 function splashAt(p,k=.5){
  world.emit('drop',{at:p,n:4+k*12|0,dir:UP,speed:.8+1.2*k,spread:.8,floor:p.y,size:.9})
  sound('water',.3+.5*k,{pan:pan(p)});pool.uniforms.hit.value.set(p.x,p.z,.6+.5*k,0);ripple=.6+.5*k
 } // The surface stops the pointer and nothing else: things are handed to the
 // water where they are aimed and go in from there. A bare hand can trail in it.
 const face=new T.Group();face.name='Surface of the trough';face.position.set(-10,.536,5);scene.add(face)
 let trail=0
 // Holding a jug or pail, the use key dips it: down on its side, under, and up
 // again streaming. A click still stands it on the bars.
 const scoop={o:null,u:0,at:V(),lean:new T.Quaternion(),up:new T.Quaternion()}
 function dipping(dt){
  const o=scoop.o;if(!o)return
  if(hands.held!==o||(scoop.u+=dt/1.15)>=1){scoop.o=null;return}
  const k=smoothstep(scoop.u,0,.34)*(1-smoothstep(scoop.u,.62,1)),r=o.root
  tmp.copy(game.camera.position).sub(scoop.at).setY(0).normalize();tmp.set(tmp.z,0,-tmp.x)
  scoop.lean.setFromAxisAngle(tmp,-.66).multiply(scoop.up.setFromAxisAngle(UP,2*Math.atan2(r.quaternion.y,r.quaternion.w)))
  r.quaternion.slerp(scoop.lean,k)
  // Aim the middle of the mouth just under the skin of the water.
  at.set(o.vessel.centre[0],o.vessel.rim,o.vessel.centre[1]).applyQuaternion(r.quaternion)
  tmp.copy(scoop.at).setY(.522).sub(at);r.position.lerp(tmp,k);r.updateMatrixWorld(true)
  if(k>.8&&o.vessel.level<.9)world.add(o,dt*2.6),o.vessel.wave=.6
  if(k>.9&&!scoop.in){scoop.in=true;splashAt(at.copy(scoop.at).setY(.536),.55);wetten(o,1)}
 }
 hands.press('trough water',face,{material:'cloth',size:.5,cursor:'open',sign:'dip',when(){K.sift();return K.stocked()},box:new T.Box3(V(-.78,-.01,-.3),V(.78,.004,.3)),
  accepts:o=>o.vessel?.fills&&o.vessel.level<.85&&!scoop.o?'dip':null,accept(o,h,how){if(how!=='use')return false;scoop.o=o;scoop.u=0;scoop.in=false;scoop.at.set(clamp(h.point.x,-10.6,-9.4),.536,clamp(h.point.z,4.9,5.1))},
  shape:R=>[R.ColliderDesc.cuboid(.78,.003,.3).setSensor(true)],
  act(h){splashAt(at.copy(h?.point||face.position).setY(.536),.3)},tap(h){splashAt(at.copy(h?.point||face.position).setY(.536),.22);return true},
  rub(dx,dy){const h=hands.look?.();if(h?.thing?.root!==face)return;pool.uniforms.hit.value.set(h.point.x,h.point.z,.5,0);ripple=.5;if((trail+=Math.hypot(dx,dy))>70){trail=0;sound('water',.12,{pan:pan(h.point)});world.emit('drop',{at:at.copy(h.point),n:2,dir:UP,speed:.6,spread:.7,floor:.536,size:.6})}},
  watered(n,kind,p){pool.uniforms.hit.value.set(p.x,p.z,.7,0);ripple=.7;if(Math.random()<.3)world.emit('drop',{at:p,n:1,dir:UP,speed:.7,spread:.7,floor:.536,size:.6});return true}})


 // Vessels share the clear water while it is only water.
 const glassy=clearWater(game,light,{deep:.13,murk:1.9,tint:0x4a6a62,calm:.6,bowl:.13}),shallow=clearWater(game,light,{deep:.13,murk:2.6,tint:0x5f9490,calm:.8,bowl:1})
 function clearVessels(){
  for(const t of world.vessels){
   const v=t.vessel,clear=v.liquid==='water'||v.liquid==='snowmelt'
   if(clear===!!v.clear)continue
   v.plain??=v.top.material;v.clear=clear
   if(clear)v.top.material=t.water||glassy;else{const c=v.top.material;v.top.material=v.plain;v.plain.color.set({coffee:0x23130b,milk:0xf4efe1,tea:0x9c5a22,soup:0xb5702c,wine:0x4d0f1c}[v.liquid]||0x6d8f94);v.plain.roughness=.2;void c}
   v.top.renderOrder=3
  }
 }

 // ── Washstand ────────────────────────────────────────────────────────
 const {washstand:ws}=game,stand=ws.base,hole=stand.localToWorld(V(0,.87,0)),union=stand.localToWorld(V(0,.87,-.345))
 const washing=()=>hands.task?.kind==='basin'
 const tub=hands.loose('wash basin',twin(ws.tub,'Enamel wash basin'),{material:'tin',mass:2.1,shape:'tub',wall:.014,hold:[.1,-.56,-.78],hang:V(0,0,0),sail:0,when:()=>K.stocked(),
  box:new T.Box3(V(-.29,-.155,-.29),V(.29,.016,.29)),work:task=>task.kind!=='basin',
  sign:()=>tub.vessel.level>.05?tub.peg?'dip':'pour':null})
 tub.water=shallow
 world.vessel(tub,{radius:.235,floor:-.143,rim:.004,taper:.68})
 const stem=hands.loose('swan-neck tap',twin(ws.tap,'Swan-neck tap'),{material:'brass',mass:1.6,shape:'box',hold:[.24,-.2,-.6],hand:[.215,-.19,-.52],grip:'shaft',gripAt:[0,.17,0],gripAxis:[0,1,0],gripTurn:turned([0,1,0],[-.16,.96,-.2],[0,0,1],[-.85,.1,-.5]),hang:V(0,0,0),sail:0,when:q=>!q.basinFitted&&K.stocked(),work:task=>task.kind!=='basin'})
 const still=t=>{t.sx=t.sz=t.svx=t.svz=0}
 const nest=hands.peg('basin seat',hole,{r:.26,takes:t=>t===tub,yaw:0,material:'wood',hung(t){still(t);t.root.quaternion.identity();s.basinSeated=true;knock('tin','wood',.5,.5,pan(hole));fitted()}})
 const socket=hands.peg('tap socket',union,{r:.24,takes:t=>t===stem,yaw:0,material:'brass',hung(t){still(t);fitted()}})
 function fitted(){
  if(!s.basinFitted&&nest.on&&socket.on){s.basinFitted=true;scrape('iron',.4,.3,pan(union),near(union));sound('metal',.5,{pan:pan(union)});ws.update(s);hands.sync()}
  save()
 }
 tub.taken=()=>{if(s.basinSeated&&!s.basinFitted){s.basinSeated=false}}
 stem.face=-stand.rotation.y;tub.face=0
 // The originals only come out for the older washing-up.
 let lent=false
 const originals=()=>{
  const on=washing()
  // The older washing-up fits the basin and tap: ours take their places afterwards.
  if(lent&&!on&&(s.basinSeated||s.basinFitted)){if(!tub.peg&&!tub.held)hands.hang(tub,nest);still(tub);ws.update(s);hands.sync()}
  lent=on;ws.tub.visible=on;ws.tap.visible=ws.wheel.visible=on||!!s.basinFitted;ws.basket.visible=on}
 // Pull the plug.
 let drain=0,pull=null,gurgle=0
 tub.act=()=>{if(tub.peg&&tub.vessel.level>.03){drain=drain?0:1;sound('metal',.3,{pan:pan(hole)});if(drain)pull=runoff(pan(hole))}else hands.tap({thing:tub})}
 // Taken by the hub it turns as if by the near side of the rim.
 function lever(_,p){const c=ws.wheel.getWorldPosition(V()),r=p.clone().sub(c).setY(0);if(r.length()<.03)r.copy(game.camera.position).sub(c).setY(0).setLength(.06);return V(0,-1,0).cross(r)}
 const spigot=hands.axis('washstand wheel',{root:ws.wheel,min:0,max:4.2,mass:.7,friction:3,material:'brass',size:.15,turning:true,cursor:'turn',small:true,wheel:.075,knob:rim(.068,.009,.004,8),facing:()=>1,
  pose:a=>{ws.wheel.rotation.y=-a;ws.wheel.updateMatrixWorld(true)},drag:lever,
  creak:'iron',creakEvery:.1,when:q=>!!q.basinFitted&&K.stocked(),sounds:{start:'metal'}})
 const run=()=>K.stocked()&&s.basinFitted&&!washing()?clamp(spigot.value/3.4,0,1):0
 const beak=V(hole.x,1.171,hole.z),pour=stream(game,light,{r:.0085})
 world.taps.push({at:beak,r:.03,on:()=>run()>.03,get rate(){return .2+.6*run()}})
 let gush=0,brim=0
 function wash(dt,t,on){
  originals()
  if(!washing()&&Math.abs(ws.wheel.rotation.y+spigot.value)>1e-4&&!spigot.moving)spigot.pose(spigot.value)
  const f=run();spigot.running=f
  const v=tub.vessel
  if(f>.03){
   const under=hands.cast(tmp.copy(beak).setY(beak.y-.02),V(0,-1,0),1.3),o=under?.thing
   const top=o?.vessel?o.root.localToWorld(tmp.set(0,lerp(o.vessel.floor,o.vessel.rim,.06+.86*o.vessel.level),0)).y:under?under.point.y:.9
   pour.set(beak,top,f,{size:o?.vessel?Math.min(.12,o.vessel.radius*.8):.07})
   if(o&&!o.vessel){wetten(o,1);o.rinsed?.(dt,t)}
   if(!o&&under&&Math.random()<dt*3)world.mark('wet',under.point,under.normal,.09)
   if(o===tub)shallow.uniforms.hit.value.set(beak.x,beak.z,.8*f,0)
   if((gush-=dt)<0){gush=.07;world.emit('drop',{at:tmp.set(beak.x,top+.01,beak.z),n:1,dir:UP,speed:.5+.3*f,spread:.7,floor:top,size:.55});if(on&&Math.random()<.42)sound('water',.13*f*near(beak),{pan:pan(beak)})}
  }else{pour.hide();shallow.uniforms.hit.value.z=damp(shallow.uniforms.hit.value.z,0,1.6,dt)}
  if(tub.peg&&v.level>.97&&f>.03&&(brim-=dt)<0){
   // It runs over the lip and down the boards.
   brim=.09;const a=Math.random()*1.2-.6;tmp.set(hole.x+.285*Math.sin(a),.885,hole.z+.285*Math.cos(a));world.emit('drop',{at:tmp,n:2,dir:UP,speed:.1,spread:.5,floor:.873});if(Math.random()<.3)world.mark('wet',tmp.setY(.872),UP,.08)
   world.emit('drop',{at:tmp.set(hole.x+(Math.random()-.5)*.5,.84,hole.z+.41),n:1,dir:UP,speed:.05,spread:.4})
  }
  if(drain){
   v.level=Math.max(0,v.level-dt*.2);v.wave=Math.max(v.wave,.2);pull?.move(.25+.4*v.level)
   if((gurgle-=dt)<0){gurgle=.1+.1*Math.random();world.emit('drop',{at:tmp.set(hole.x,.09,hole.z),n:2,dir:UP,speed:.3,spread:.8});if(v.level<.16)sound('sip',.22*near(hole),{pan:pan(hole)})}
   shallow.uniforms.cloud.value*=Math.exp(-dt*.2)
   if(v.level<=0||!tub.peg){drain=0;pull?.stop();pull=null;v.level=Math.max(0,v.level);shallow.uniforms.cloud.value=0;hands.store(tub)}
  }
  if(v.level<.05&&f<.03)shallow.uniforms.cloud.value=0
  else if(f>.03)shallow.uniforms.cloud.value*=Math.exp(-dt*.12*f)
 }
 // What was already fitted in an older save is found in its place.
 function restoreStand(){
  if((s.basinSeated||s.basinFitted)&&!tub.peg&&!s.things?.['wash basin'])hands.hang(tub,nest)
  if(tub.peg)still(tub)
 }

 // ── Trug and what was dug this morning ───────────────────────────────
 const trug=hands.loose('willow trug',twin(ws.basket,'Willow trug'),{material:'wicker',mass:.7,hold:[.2,-.5,-.66],face:0,grip:'two',when:()=>K.stocked(),work:task=>task.kind!=='basin',
  shape:(R,t)=>{const l=[R.ColliderDesc.cuboid(.2,.012,.13).setTranslation(0,.014,0)];for(let i=0;i<12;i++){const a=i*TAU/12;l.push(R.ColliderDesc.cuboid(.062,.055,.007).setTranslation(.222*Math.sin(a),.07,.152*Math.cos(a)).setRotation(new T.Quaternion().setFromAxisAngle(UP,Math.atan2(Math.sin(a)*.152,Math.cos(a)*.222))))}return l}})
 cargo(hands,trug,p=>Math.abs(p.x)<.25&&Math.abs(p.z)<.17&&p.y>-.02&&p.y<.26)

 // ── Rain butt ────────────────────────────────────────────────────────
 const {cask}=game,butt=cask.root,part=n=>butt.children.find(o=>o.name===n)
 const rain=part('Collected rain'),gauge=part('Water in gauge'),height=n=>.36+.76*n/3,girth=y=>.35+.051*Math.sin(Math.PI*(y-.3)/.88)
 const deepRain=clearWater(game,light,{deep:.4,murk:3.6,tint:0x1b2f2b})
 rain.material=deepRain;rain.renderOrder=3;rain.userData.soft=true
 gauge.material=new T.MeshStandardMaterial({color:0x8fb4ab,roughness:.12,transparent:true,opacity:.62,depthWrite:false})
 // Whole cans are kept where the older page looks for them. What was drawn
 // by hand since then is a fraction of one.
 const tapAt=butt.localToWorld(V(0,.488,-.575))
 let shownLevel=-1
 const level=()=>clamp((s.rainJar||0)-(spare.used||0),0,3)
 const spare={used:0}
 const wheel=hands.axis('rain butt wheel',{root:cask.handle,min:0,max:3.6,mass:.8,friction:3,material:'brass',size:.14,turning:true,cursor:'turn',small:true,wheel:.066,knob:rim(.062,.008,.004,8),facing:()=>1,
  pose:a=>{cask.handle.rotation.y=-a;cask.handle.updateMatrixWorld(true)},drag:(_,p)=>V(0,-1,0).cross(p.clone().sub(cask.handle.getWorldPosition(V()))),creak:'iron',creakEvery:.1,
  when:()=>seen(butt)&&hands.task?.kind!=='draw',sounds:{start:'metal'},keep:()=>Math.round((spare.used||0)*100)/100,restore:k=>{spare.used=k||0}})
 function take(n){
  spare.used=(spare.used||0)+n
  while(spare.used>=1&&s.rainJar>0){s.rainJar--;spare.used--}
  // The tap runs thinner towards the end. Below its mouth nothing comes any
  // more, and that is an empty barrel, not one jug that nobody can draw.
  if(n>0&&s.rainJar-spare.used<.015)s.rainJar=0
  if(s.rainJar<=0){s.rainJar=0;spare.used=Math.min(0,spare.used)}
  while(spare.used<0&&s.rainJar<3&&spare.used<-.001){s.rainJar++;spare.used++}
  if(s.rainJar>=3)spare.used=Math.max(0,spare.used)
 }
 // From a litre up it is a jug, a mug is only a drink. What was still in it
 // from yesterday does not count, it has to be filled here today.
 const jug=(t,n)=>{
  const v=t.vessel
  if(t.rain?.[0]!==s.day)t.rain=[s.day,0]
  if((t.rain[1]+=n)>.2&&v.level>.6&&v.radius*v.radius*(v.rim-v.floor)>.00035)wheel.jug=true
 }
 const draw=stream(game,light,{r:.0115}),fall=()=>hands.task?.kind==='draw'?0:clamp(wheel.value/3,0,1)*Math.min(1,level()*5)
 world.taps.push({at:tapAt,r:.034,on:()=>fall()>.03,get rate(){return .16+.6*fall()},gave:jug})
 world.pools.push({at:V(-9.5,0,9.32),r:.31,y:()=>seen(butt)&&level()>.04&&!lid.on?height(level()):null,dipped:(t,n)=>{take(.02);jug(t,n);deepRain.uniforms.hit.value.set(-9.5,9.32,1,0);wetten(t,1)}})
 let trickle=0,puddle=0
 function barrel(dt,t,on){
  const f=fall()
  if(f>.03){
   take(dt*.045*f)
   const under=hands.cast(tmp.copy(tapAt).setY(tapAt.y-.02),V(0,-1,0),1),o=under?.thing
   const top=o?.vessel?o.root.localToWorld(tmp.set(0,lerp(o.vessel.floor,o.vessel.rim,.06+.86*o.vessel.level),0)).y:under?under.point.y:.02
   draw.set(tapAt,top,f,{size:o?.vessel?Math.min(.12,o.vessel.radius*.85):.1,pool:o?.vessel?1:.45})
   if(o&&!o.vessel)wetten(o,1)
   if(!o?.vessel&&(puddle-=dt)<0){puddle=.5;world.mark('wet',tmp.set(tapAt.x+(Math.random()-.5)*.12,top,tapAt.z+(Math.random()-.5)*.12),UP,.14)}
   if((trickle-=dt)<0){trickle=.07;world.emit('drop',{at:tmp.set(tapAt.x,top+.01,tapAt.z),n:1,dir:UP,speed:.55,spread:.7,floor:top,size:.6});if(on&&Math.random()<.45)sound('water',.14*f*near(tapAt),{pan:pan(tapAt)})}
  }else draw.hide()
  const l=level()
  if(Math.abs(l-shownLevel)>.0015||rain.material!==deepRain){
   shownLevel=l;const y=height(l);gauge.visible=l>.004;gauge.scale.y=Math.max(.001,y-.36);gauge.position.y=.36+gauge.scale.y*.5
   rain.visible=l>.004;rain.position.y=y;rain.scale.setScalar(girth(y)-.037);deepRain.uniforms.deep.value=Math.max(.03,y-.35)
  }
  deepRain.uniforms.hit.value.z=damp(deepRain.uniforms.hit.value.z,0,1.2,dt)
 }
 // A larch lid with a notch where the pipe comes down.
 const wood=make(77),cover=new T.Group();cover.name='Larch lid of the butt';cover.position.set(-9.5,1.186,9.32);scene.add(cover)
 for(let i=0;i<5;i++){
  const z0=-.366+.1464*i,z1=z0+.144,S=new T.Shape(),R=.366,n=9,edge=(z,k)=>k*Math.sqrt(Math.max(0,R*R-z*z))
  for(let j=0;j<=n;j++){const z=lerp(z0,z1,j/n);j?S.lineTo(edge(z,1),z):S.moveTo(edge(z,1),z)}
  for(let j=n;j>=0;j--){const z=lerp(z0,z1,j/n);S.lineTo(edge(z,-1),z)}
  S.closePath()
  if(i===2||i===3){const h=new T.Path();const c=.094,r=.055;if(c-r>z0&&c+r<z1){h.absarc(0,c,r,0,TAU);S.holes.push(h)}}
  wood.put(new T.ExtrudeGeometry(S,{depth:.02,bevelThickness:.003,bevelSize:.002,bevelSegments:2,curveSegments:16}).rotateX(Math.PI/2),{c:[0xa97a48,0xb98a55,0x9f7040,0xb08150,0xa67846][i],kind:'wood',way:'x',wear:.25,at:[0,.023,0]})
 }
 for(const x of [-.17,.2])wood.board(.055,.022,.56,{c:0x8f6338,kind:'wood',at:[x,.036,-.03],wear:.4})
 for(const x of [-.17,.2])for(const z of [-.24,-.09,.06,.19])wood.turned([[.001,.004],[.005,.003],[.006,0]],{c:0x5b5854,kind:'iron',n:8,at:[x,.047,z]})
 wood.pipe([[-.17,.045,-.05],[-.155,.088,-.05],[.0,.108,-.05],[.185,.088,-.05],[.2,.045,-.05]],.0105,{c:0x7b5229,kind:'bark',edges:7})
 wood.done(cover,'Larch lid of the butt')
 const lid=hands.loose('rain butt lid',cover,{material:'wood',mass:2.2,hold:[.16,-.46,-.72],grip:'bail',gripAt:[0,.108,-.05],gripAxis:[1,0,0],when:()=>seen(butt),lean:true,
  shape:R=>[R.ColliderDesc.cylinder(.012,.362).setTranslation(0,.011,0),R.ColliderDesc.cuboid(.03,.022,.27).setTranslation(-.17,.036,-.03),R.ColliderDesc.cuboid(.03,.022,.27).setTranslation(.2,.036,-.03),R.ColliderDesc.cuboid(.18,.012,.012).setTranslation(0,.1,-.05)]})
 Object.defineProperty(lid,'on',{get:()=>!lid.held&&Math.abs(lid.root.position.x+9.5)<.12&&Math.abs(lid.root.position.z-9.32)<.12&&lid.root.position.y>1.1})
 lid.placed=()=>{const p=lid.root.position;if(Math.hypot(p.x+9.5,p.z-9.32)<.2&&p.y>1.1){lid.body.setTranslation({x:-9.5,y:1.187,z:9.32},true);p.set(-9.5,1.187,9.32);knock('wood','wood',.4,.6,pan(p))}}
 // The barrel can be topped up by hand, a pail at a time.
 // Rap on the staves and the note tells how much is inside.
 const cooper=new T.Group();cooper.name='Rain butt staves';cooper.position.set(-9.5,0,9.32);scene.add(cooper)
 const cask2=hands.press('rain butt',cooper,{material:'wood',size:.8,sign:'strike',when:()=>seen(butt),
  shape:R=>[...Array.from({length:12},(_,i)=>{const a=i*TAU/12;return R.ColliderDesc.cuboid(.1,.43,.02).setTranslation(.365*Math.sin(a),.745,.365*Math.cos(a)).setRotation(new T.Quaternion().setFromAxisAngle(UP,a))}),R.ColliderDesc.cylinder(.02,.34).setTranslation(0,.33,0)],
  act(hit){const l=level()/3,p=hit?.point||cooper.position;chime(lerp(196,88,l),.12*near(p),'pan',pan(p),1);knock('wood','wood',.5,.9,pan(p),near(p))},
  watered(n){if(lid.on)return false;take(-n*.12);deepRain.uniforms.hit.value.set(-9.5,9.32,1,0);return true}})
 void cask2

 // ── The slates and boards that are always damp ───────────────────────
 K.marks([{x:-10,z:5.66,w:.95,d:.34,color:0x1e1d14,k:.62,soft:.8},{x:-9.05,z:5.05,w:.22,d:.5,color:0x20241a,k:.45,soft:.9},{x:-10.95,z:5.02,w:.2,d:.42,color:0x273019,k:.5,soft:.9},
  {x:-10,z:5.44,w:.82,d:.1,color:0x2c3a17,k:.55,soft:1},{x:-9.5,z:8.72,w:.32,d:.26,color:0x1f1b13,k:.7,soft:.8},{x:-9.5,z:8.83,w:.17,d:.12,color:0x33421b,k:.55,soft:1},
  {x:-11.43,z:9.3,w:.3,d:.24,color:0x211d15,k:.6,soft:.9},{x:-11.43,z:9.78,w:.75,d:.18,color:0x2b2419,k:.4,soft:1},{x:-11.43,z:10.02,w:.6,d:.26,color:0x42331f,k:.45,soft:1}],K.stocked)

 let lost=0
 return {tub,stem,spigot,trug,lid,wheel,level,take,pool,splashAt,shallow,baths,restoreStand,get spilled(){return lost},
  tick(dt,t,on){
   const f=spring.run||0
   if(f)jet.set(spout,spring.top,f,{size:spring.into?.15:.1});else jet.hide()
   ripple=damp(ripple,f&&spring.top<.54?.62*f:0,1.6,dt);if(f&&spring.top<.54)pool.uniforms.hit.value.set(-10,5,ripple,0);else pool.uniforms.hit.value.z=ripple
   if(spring.splash){ripple=1;const h=hands.held?.root.position||spout;pool.uniforms.hit.value.set(h.x,h.z,1,0);if(hands.held)wetten(hands.held,1)}
   tufts.visible=game.camera.position.distanceToSquared(spout)<90
   afloat(dt,t);dipping(dt);clearVessels();wash(dt,t,on);if(seen(butt))barrel(dt,t,on);else draw.hide()
  }}
}
