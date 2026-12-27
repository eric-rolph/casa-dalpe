import * as T from 'three'
import {knock,scrape,chime} from './knock.js'
import {turned} from './clasp.js'
import {hearth} from './orto.js'
import {ground} from './world.js'
import {rim} from './pinch.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,maker,clearWater,plume,seen,tight,bowlShape} from './yardKit.js'

// The sawn end of a round: rings that crowd toward the bark, and a few checks.
export function sawn(m,r,y,o={}){
 const g=new T.RingGeometry(.002,r,40,26).rotateX(-Math.PI/2),salt=m.rnd()*9
 return m.put(g,{c:o.c||0xc99a63,at:o.at||[0,y,0],turn:o.turn||[0,0,0],vary:.05,wear:.1,shade:(x,Y,z)=>{const a=Math.atan2(z,x),d=Math.hypot(x*(1+.05*Math.sin(a+salt)),z)/r,ring=.5+.5*Math.sin((d**.8)*52+.5*Math.sin(a*3+salt)),check=smoothstep(Math.cos((a+salt+.05*Math.sin(d*17))*2.5),.988,1)*smoothstep(d,.08,.3)*(1-.5*d);return (.82+.24*ring-.2*smoothstep(d,.55,.3)*.6-.34*smoothstep(d,.94,1))*(1-.62*check)}})
}

// The fire under the tripod. Billets, sparks, a pot that swings on its chain
// and cooks whatever is put into it, and two stools to pull up close.
export function campfire({game,state:s,hands,world,save,sound,lift,carve,walk,seat,bed,wetten,light,K,garden}){
 const {scene}=game,{fire}=game.places,pit=fire.root,[hx,hz]=hearth,hy=ground(hx,hz),tmp=V(),at=V(),mid=V(hx,.13,hz)
 const pan=p=>hands.pan(p),near=p=>hands.near(p),cooking=()=>['tripod','bowl','bread'].includes(hands.task?.kind)
 const here=()=>seen(pit),make=n=>maker(game,n)

 // ── Stones and wood ──────────────────────────────────────────────────
 const [ring,logs,stand]=pit.children.filter(o=>o.isMesh)
 // Ash gives way. The bed below holds the wood up.
 ring.userData.soft=true
 // The faces that look into the fire are black with years of smoke.
 {
  const p=ring.geometry.attributes.position,c=ring.geometry.attributes.color,n=ring.geometry.attributes.normal
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z),y=p.getY(i);if(y<.024)continue;const face=-(n.getX(i)*x+n.getZ(i)*z)/Math.max(.01,d),k=clamp(.5*face+.5+(.42-d)*3,0,1)*(.55+.45*Math.sin(x*23+z*31+y*40)**2);const f=1-.78*k;c.setXYZ(i,c.getX(i)*f,c.getY(i)*f*.98,c.getZ(i)*f*.95)}
  c.needsUpdate=true
 }
 const billets=Object.assign([],{reach:.4}),stones=Object.assign([],{reach:.02})
 const from=(mesh,test,name)=>carve(mesh,(b,o)=>test(b,o),{name})
 let found=[]
 from.list=mesh=>{found=[];try{carve(mesh,(b,o)=>{found.push({box:b.clone(),n:o.list.length});return false})}catch{/* only measuring */}return found}
 const centre=b=>b.getCenter(V())
 const woods=from.list(logs).filter(o=>o.box.getSize(V()).length()>.3)
 woods.sort((a,b)=>centre(a.box).y-centre(b.box).y)
 woods.forEach(({box},i)=>{
  const c=centre(box),root=from(logs,b=>centre(b).distanceTo(c)<.004,'Split billet')
  const t=hands.loose('fire billet '+(i+1),root,{material:'bark',mass:.8,hold:[.2,-.3,-.5],when:here,shape:tight(.92),seat:{dark:.3}})
  t.billet=true;billets.push(bed.add(t,billets))
 })
 const rocks=from.list(ring).filter(o=>{const c=centre(o.box);return Math.hypot(c.x,c.z)>.3&&o.box.max.y>.05})
 rocks.forEach(({box},i)=>{
  const c=centre(box),root=from(ring,b=>centre(b).distanceTo(c)<.004,'Hearth stone')
  const t=hands.loose('hearth stone '+(i+1),root,{material:'stone',mass:5+3*box.getSize(V()).x/.24,hold:[.06,-.5,-.62],when:here,shape:tight(.88,.012),seat:{dark:.7,wide:1.05}})
  t.knocked=speed=>{if(speed>1.4)sound('stone',.4,{pan:pan(t.root.position)})};stones.push(bed.add(t,stones))
 })

 // ── The fire itself ──────────────────────────────────────────────────
 const F={damp:0,lit:false,size:0,heat:0,soak:0,day:s.day,try:0}
 const ember=new T.Mesh(new T.CircleGeometry(.36,40).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  uniforms:{time:light.time,heat:{value:0},white:light.white,cold:{value:0}},vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform float time,heat,cold;uniform vec3 white;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  void main(){float r=length(q)/.36,a=n(q*31.),b=n(q*74.+4.),c=n(q*13.+vec2(time*.11,-time*.07));
   float coal=smoothstep(.42,.75,a*.6+b*.4+.1),bed=1.-smoothstep(.35,.98,r+.3*(n(q*17.)-.5));
   float glow=heat*bed*(1.-coal)*smoothstep(.25,.8,c+.35*heat)*(1.-.45*r);
   vec3 ash=mix(vec3(.05,.045,.045),vec3(.34,.32,.31),coal*b)*white*(1.-.6*cold);
   vec3 col=ash*bed*.86+vec3(3.1,.62,.09)*glow*(.7+.3*sin(time*2.+a*20.));
   gl_FragColor=vec4(col,bed*.86);}`}))
 ember.name='glow in the ash';ember.position.set(hx,.0265,hz);ember.renderOrder=2;ember.userData.soft=true;scene.add(ember)
 const inPit=t=>t.shown&&!t.held&&Math.hypot(t.root.position.x-hx,t.root.position.z-hz)<.36&&t.root.position.y<.6
 const fuel=()=>{let n=0;for(const t of hands.things)if(t.kind==='loose'&&(t.billet||t.log||t.burns)&&inPit(t))n+=t.log?1.6:1;return n}
 const base=fire.update
 let feasting=fire.lit.visible
 fire.update=state=>{
  base(state)
  // A supper by the older way lights it too.
  const want=fire.lit.visible;if(want&&!feasting){F.lit=true;F.size=Math.max(F.size,.8);F.late=true}feasting=want
  fire.lit.visible=F.lit
 }
 const store=()=>hands.store(heart)
 function kindle(p){
  if(F.lit)return true
  if(fuel()<.9)return false
  F.lit=true;F.soak=0;F.size=.12;F.day=s.day;sound('light',.6,{pan:pan(mid)});sound('fire',.5,{pan:pan(mid)});burst(p||mid,14);game.renderer.shadowMap.needsUpdate=true;store();save();return true
 }
 function quench(quiet){
  if(!F.lit)return;F.lit=false;F.soak=1;fire.lit.visible=false
  if(!quiet){world.emit('steam',{at:mid,n:26,dir:UP,speed:1,spread:.6,size:2.4,box:V(.2,.05,.2)});world.emit('smoke',{at:mid,n:14,dir:UP,speed:.6,spread:.5,size:2,box:V(.2,.04,.2)});sound('sprinkle',.8,{pan:pan(mid)});world.mark('wet',V(hx,.03,hz),UP,.36)}
  for(const b of billets)if(inPit(b))wetten(b,.8)
  store();save()
 }
 function burst(p,n=12,up=1.3){world.emit('spark',{at:p,n,dir:UP,speed:up,spread:.55,size:1.1})}
 const flame=world.fires.find(f=>f.id==='hearth');flame.lit=()=>F.lit&&F.size>.2;flame.douse=()=>quench()
 // What can be aimed at: the bed of ash inside the ring.
 const bedOf=new T.Group();bedOf.name='Embers';bedOf.position.set(hx,0,hz);scene.add(bedOf)
 const heart=hands.press('camp fire',bedOf,{material:'stone',size:.7,when:()=>here()&&!cooking(),shape:R=>[R.ColliderDesc.cylinder(.025,.31).setTranslation(0,-.009,0)],
  keep:()=>({lit:F.lit?1:0,day:s.day,size:Math.round(F.size*10)/10,fed:F.fed}),restore(k){F.lit=k?.day===s.day?!!k.lit:s.feast===s.day||!!(s.farm?.heat&&s.fire===s.day);F.fed=k?.fed;F.size=F.lit?k?.size||.8:0;F.heat=F.lit?1:k?.lit?.55:0;fire.lit.visible=F.lit},
  sign:()=>F.lit||F.heat>.12?'blow':null,
  // Breath brings the embers up again while there is any heat left in them.
  act(){world.emit('dust',{at:mid,n:5,dir:UP,speed:.5,spread:.7,color:0xb9b3ab});burst(mid,F.lit?16:Math.round(10*F.heat));if(F.lit)F.size=Math.min(1.35,F.size+.16);else if(F.heat>.12){F.heat=Math.min(1,F.heat+.22);if(++F.try>2&&fuel()>0){F.try=0;kindle()}}hands.shadow();puff()},
  accepts:o=>o.flame?.lit&&!F.lit?'light':o.poker&&F.lit?'light':o.striker?'strike':null,
  accept(o){if(o.striker)return o.use({thing:heart,point:mid});if(o.poker&&F.lit){o.lightTip();return}if(!kindle())burst(mid,3)},
  watered(n){F.soak=Math.min(1,F.soak+n*2);if(F.lit){F.drown=(F.drown||0)+n;world.emit('steam',{at:mid,n:3,dir:UP,speed:.8,spread:.5,size:1.8,box:V(.15,.02,.15)});if(Math.random()<.25)sound('sprinkle',.5,{pan:pan(mid)});if(F.drown>.32){F.drown=0;quench()}}else F.heat*=.9;return F.lit}})
 function puff(){sound('linen',.12)}
 heart.dawn=()=>{if(F.lit){F.lit=false;fire.lit.visible=false;F.heat=.5}else F.heat=0;F.size=0;F.soak=0;store();for(const b of billets)if(b.burnt){b.burnt=0}}

 // Steel and flint in a little tin on the stone by the leg.
 const steel=(()=>{
  const m=make(44),g=new T.Group()
  m.pipe([[-.034,0,0],[-.046,.008,0],[-.046,.022,0],[-.03,.03,0],[0,.031,0],[.03,.03,0],[.046,.022,0],[.046,.008,0],[.034,0,0]],.0042,{c:0x54524e,kind:'iron',edges:7,n:36,flat:1.5,wear:.5})
  m.ball(.021,{c:0x3d3a3c,kind:'stone',at:[.004,.014,.022],lump:.22,salt:5,squash:[1.2,.62,.8],detail:2,shade:(x,y,z)=>1+.6*Math.max(0,Math.sin(x*190+z*80))**6})
  m.pipe([[-.02,.012,.02],[-.052,.006,.03],[-.075,.004,.01],[-.1,.003,.022]],.0016,{c:0xa58a5e,kind:'straw',edges:5})
  m.done(g,'Flint and steel');g.position.set(hx+.68,.0,hz+.52);g.position.y=ground(g.position.x,g.position.z)+.074;g.rotation.y=.7;scene.add(g)
  // A flat stone to keep it off the grass.
  const b=make(45),slab=new T.Group();b.ball(.13,{c:0x7d7a72,kind:'stone',lump:.09,salt:2.4,squash:[1,.3,.76],detail:3,wear:.4,shape:p=>{p.y=Math.min(p.y,.075)}});b.done(slab,'Flat stone').children[0].userData.surface='stone';slab.position.set(g.position.x,g.position.y-.0235-.007,g.position.z);scene.add(slab);K.fixed.push([slab,here])
  const t=hands.loose('flint and steel',g,{material:'iron',mass:.12,shape:'box',hold:[.13,-.17,-.38],grip:'pinch',gripAt:[.040,.015,0],gripTurn:turned([-1,0,0],[-.62,.76,-.18],[0,0,1],[.15,.25,.95]),when:here,sign:'strike',returns:1,
   use(hit){
    t.snap=1;chime(3100+500*Math.random(),.05,'pan',0);scrape('iron',.4,.1,0);at.copy(t.root.position).addScaledVector(game.camera.getWorldDirection(tmp),.12);world.emit('spark',{at,n:9,dir:tmp.setY(tmp.y-.5),speed:1.7,spread:.5,size:.9})
    const p=hit?.point,close=p&&Math.hypot(p.x-hx,p.z-hz)<.5&&p.y<.7&&here()
    if(close&&!F.lit&&fuel()>=.9){F.try+=F.soak>.4?.5:1;if(Math.random()<.5||F.try>1)world.emit('smoke',{at:mid,n:3,dir:UP,speed:.2,spread:.3});if(F.try>=2){F.try=0;kindle(p)}}
    else for(const f of world.flames)if(!f.lit&&p&&f.world.distanceTo(p)<.24&&Math.random()<.7){f.set(true);break}
   },
   tick(dt){t.snap=damp(t.snap||0,0,9,dt);if(t.held&&t.snap>.01){t.root.rotateZ(-.9*t.snap);t.root.position.y-=.03*t.snap;t.root.updateMatrixWorld(true)}}})
  t.striker=true;return t
 })()

 // A hazel poker. Left in the flames its tip takes fire and carries it off.
 const poker=(()=>{
  const m=make(47),g=new T.Group()
  m.pipe([[-.42,.012,0],[-.2,.018,.012],[.05,.011,-.006],[.26,.016,.008],[.46,.012,-.004]],u=>.0125-.0045*u,{c:0x6d5138,kind:'bark',edges:9,n:24,shade:(x)=>x>.3?1-.86*smoothstep(x,.3,.4):1})
  for(const [x,a] of [[-.12,.6],[.12,2.4]])m.rod([x,.016,0],[x+.02,.016+.026*Math.sin(a),.026*Math.cos(a)],u=>.006-.003*u,{c:0x5f452e,kind:'bark',edges:6})
  m.done(g,'Hazel poker');g.position.set(hx-.12,ground(hx-.12,hz+.86)+.004,hz+.86);g.rotation.y=.16;scene.add(g)
  const t=hands.loose('hazel poker',g,{material:'bark',mass:.25,shape:'box',hold:[.2,-.22,-.5],hand:[.205,-.165,-.43],grip:'shaft',gripAt:[-.27,.016,.008],gripAxis:[1,0,0],gripTurn:turned([1,0,0],[-.28,.42,-.86],[0,1,0],[0,1,0]),when:here,
   sign:()=>t.flame.lit?'snuff':hands.hover?.thing===heart?'light':null,
   use(hit){if(t.flame.lit){t.flame.set(false);return}if(hit?.point&&Math.hypot(hit.point.x-hx,hit.point.z-hz)<.5)poke(hit.point)}})
  t.poker=true;t.flame=world.flame(g,{at:V(.47,.014,0),size:.05,light:1.3,range:3});t.lightTip=()=>{t.flame.set(true)}
  let hot=0;t.tick=dt=>{
   if(!t.held){hot=0;if(t.flame.lit&&(t.out=(t.out||0)+dt)>5){t.flame.set(false);t.out=0}return}
   t.jab=damp(t.jab||0,0,5,dt);if(t.jab>.01){t.root.position.addScaledVector(game.camera.getWorldDirection(tmp),.3*t.jab);t.root.updateMatrixWorld(true)}
   at.set(.46,.014,0).applyMatrix4(t.root.matrixWorld);if(F.lit&&at.distanceTo(mid)<.42){hot+=dt;if(hot>1.1&&!t.flame.lit)t.flame.set(true)}else hot=0
  }
  function poke(p){t.jab=1;burst(p,F.lit?22:Math.round(8*F.heat));sound('fire',.4,{pan:pan(mid)});if(F.lit)F.size=Math.min(1.4,F.size+.1);for(const b of billets)if(inPit(b)&&Math.random()<.5){b.body.wakeUp();b.body.applyImpulse({x:(Math.random()-.5)*.35,y:.3,z:(Math.random()-.5)*.35},true)}}
  return t
 })()

 // Wood thrown on sends up sparks. Anything wet hisses.
 hands.on('knock',({thing:t,speed,at:p})=>{if(F.lit&&Math.hypot(p.x-hx,p.z-hz)<.4&&p.y<.6){burst(p,Math.min(30,6+speed*9|0),1.6);sound('fire',.35,{pan:pan(p)});if(t.wet>.2)world.emit('steam',{at:p,n:6,dir:UP,speed:.6,spread:.4})}})

 // ── Pot and chain ────────────────────────────────────────────────────
 const hookAt=V(hx,1.592,hz),pot=fire.pot
 const chain=lift([hx-.13,1.04,hz-.1,hx+.13,1.5905,hz+.1],{name:'Pot chain',within:stand});chain.userData.present=here
 pot.attach(chain);chain.updateMatrix()
 // The pointer meets the far side of the bowl, a hand takes the near side: a
 // little to the right, and not where the bail is fixed.
 const lip=rim(.304,.012,-.808,32).map(o=>({...o,within:1})),brim=p=>{
  const e=pot.worldToLocal(tmp.copy(game.camera.position)),d=Math.hypot(e.x,e.z)||1,x=e.x/d,z=e.z/d;pot.worldToLocal(at.copy(p))
  const side=clamp((at.x*z-at.z*x)/.304,-.6,.6)*.8+.24,k=Math.sqrt(1-side*side),gx=x*k+z*side,gz=z*k-x*side
  let best=null,most=-9;for(const o of lip){const u=o.at[0]/.304,w=o.at[2]/.304,c=u*gx+w*gz-Math.max(0,Math.abs(u)-.94)*9;if(c>most){most=c;best=o}}
  return best}
 const cauldron=hands.swing('cauldron',pot,{hook:hookAt,length:1.02,damp:.42,limit:.5,wind:.03,material:'iron',size:.7,strikeAt:.18,cursor:'push',push:.7,when:here,knob:brim,box:new T.Box3(V(-.31,-1.14,-.31),V(.31,-.5,.31)),
  shape:R=>{const l=[R.ColliderDesc.cylinder(.012,.22).setTranslation(0,-1.118,0)];for(let i=0;i<12;i++){const a=i*TAU/12;l.push(R.ColliderDesc.cuboid(.079,.16,.009).setTranslation(.292*Math.sin(a),-.965,.292*Math.cos(a)).setRotation(new T.Quaternion().setFromAxisAngle(UP,a)))}return l},
  sounds:{tap:'ironLid'},strike:size=>{scrape('iron',clamp(size*.6,.05,.3),.3,pan(hookAt),near(hookAt))}})
 world.vessel(cauldron,{radius:.283,floor:-1.112,rim:-.815,taper:.86})
 cauldron.water=clearWater(game,light,{deep:.2,murk:4.5,tint:0x23241f,calm:.5,bowl:.06});cauldron.vessel.top.position.y=-1
 const B={bits:[],warm:0,done:0,clock:0}
 const bitGeo=(()=>{const m=make(3);m.board(.034,.017,.03,{edge:.007,round:2,kind:'skin',c:0xffffff});return m.done(null,'x').children[0]})()
 const floats=new T.InstancedMesh(bitGeo.geometry,bitGeo.material,30);floats.name='Pieces in the pot';floats.count=0;floats.frustumCulled=false;floats.userData.soft=true;scene.add(floats)
 const steam=plume(game,light,{wide:.56,tall:.95,color:0xeef2f2}),smoke=plume(game,light,{wide:.5,tall:1.9,color:0x9a9794,rise:.42})
 const c=new T.Color(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V()
 const keep=cauldron.keep,restore=cauldron.restore
 cauldron.keep=()=>[keep(),B.bits,Math.round(B.warm*10)/10,Math.round(B.done*10)/10]
 cauldron.restore=k=>{if(Array.isArray(k?.[0])||k===undefined){restore(k?.[0]);B.bits=k?.[1]||[];B.warm=k?.[2]||0;B.done=k?.[3]||0;tint()}else restore(k)}
 cauldron.restore(s.things?.cauldron?.[1])
 const broth=new T.Color(0xb5702c)
 const fleshOf=id=>garden.flesh[id]??0x5f7a3a
 function tint(){if(!B.bits.length)return;broth.setRGB(0,0,0);for(const id of B.bits)broth.add(c.set(fleshOf(id)).multiplyScalar(1/B.bits.length));broth.lerp(c.set(0xa05c1e),.42);if(cauldron.vessel.liquid==='soup'&&!cauldron.vessel.clear)cauldron.vessel.top.material.color.copy(broth)}
 cauldron.accepts=o=>o.crop!=null?'dip':o.ladle&&cauldron.vessel.level>.08?'dip':o.sprig?'dip':null
 cauldron.accept=o=>{
  if(o.ladle){o.fill();return}
  at.set(hx,.76,hz);cauldron.vx+=.25*(Math.random()-.5);cauldron.vz+=.2
  if(o.sprig||cauldron.vessel.level<.05){hands.setDown({point:V(hx,.55,hz),normal:UP.clone(),distance:1,surface:'iron'});return}
  B.bits.push(o.crop);B.done=Math.max(0,B.done-.25);hands.vanish(o)
  world.emit('drop',{at,n:12,dir:UP,speed:1.1,spread:.6,floor:.6});sound('stir',.6,{pan:pan(at)});sound('water',.35,{pan:pan(at)});cauldron.vessel.wave=1;tint();hands.store(cauldron)
 }
 const surface=()=>cauldron.root.localToWorld(tmp.set(0,lerp(-1.112,-.815,.06+.86*cauldron.vessel.level),0)).y
 world.pools.push({at:V(hx,0,hz),r:.24,y:()=>here()&&!cooking()&&cauldron.vessel.level>.1?surface():null,get kind(){return cauldron.vessel.liquid},dipped:t=>{if(t!==cauldron){world.add(cauldron,-.004);cauldron.vessel.wave=.7}}})
 function cook(dt,t){
  const v=cauldron.vessel,on=F.lit&&F.size>.25
  B.warm=clamp(B.warm+dt*(on&&v.level>.03?.05*Math.min(1.3,F.size)/(.35+v.level):-.012),0,1)
  if(cooking()){cauldron.x=cauldron.z=cauldron.vx=cauldron.vz=0;cauldron.pose();floats.count=0;v.top.visible=steam.mesh.visible=false;return}
  if(B.bits.length&&B.warm>.75){const was=B.done;B.done=Math.min(1,B.done+dt*.04);if(was<.5&&B.done>=.5){v.liquid='soup';tint();hands.store(cauldron)}}
  if(v.level<.02&&B.bits.length){B.bits=[];B.done=0;v.liquid='water'}
  const close=game.camera.position.distanceToSquared(hookAt)<90
  if(!close||!here()){floats.count=0;steam.mesh.visible=false;return}
  steam.set(at.set(cauldron.root.position.x,surface()-.02,hz),v.level>.05?smoothstep(B.warm,.3,1)*.62:0,world.wind(hookAt),dt)
  if(B.warm>.35&&v.level>.05){
   if(B.warm>.8){v.wave=Math.max(v.wave,.16+.14*Math.sin(t*3)**2);if((B.clock-=dt)<0){B.clock=.28+.5*Math.random();sound('simmer',.22*near(hookAt),{pan:pan(hookAt)})}
    if(Math.random()<dt*14){at.set(hx+(Math.random()-.5)*.4,surface()+.004,hz+(Math.random()-.5)*.4);world.emit('drop',{at,n:1,dir:UP,speed:.35,spread:.4,floor:surface(),size:.7,color:v.liquid==='soup'?broth.getHex():undefined})}}
  }
  if(v.liquid==='soup'&&!v.clear)v.top.material.color.copy(broth)
  // Pieces ride the surface and turn slowly round when it boils.
  let n=0;if(v.level>.06){const y=surface();cauldron.root.getWorldQuaternion(Q)
   for(let i=0;i<B.bits.length&&n<28;i++)for(let j=0;j<4&&n<28;j++){const a=i*2.4+j*1.7+t*.12*B.warm*(j%2?1:-.6),r=(.05+.2*((i*.37+j*.29)%1))*(.8+.2*v.level),bob=.004*Math.sin(t*(1.5+3*B.warm)+i*3+j*2);E.set(.3*Math.sin(t*1.3+n),a,.25*Math.cos(t*1.1+n));at.set(cauldron.root.position.x+Math.sin(a)*r,y+bob-.004,hz+Math.cos(a)*r);S.setScalar(.9+.5*((n*.31)%1));tmp.set(0,-.95,0).applyQuaternion(Q);at.x+=tmp.x;at.z+=tmp.z;floats.setMatrixAt(n,M.compose(at,Q.clone().multiply(new T.Quaternion().setFromEuler(E)),S));floats.setColorAt(n,c.set(garden.flesh[B.bits[i]]).multiplyScalar(j%2?1:.82));n++}}
  floats.count=n;if(n){floats.instanceMatrix.needsUpdate=true;floats.instanceColor.needsUpdate=true}
 }

 // ── Bowls, spoons and a ladle ────────────────────────────────────────
 const soupIn=t=>t.vessel.liquid!=='water'&&t.vessel.level>.04
 function bowl(id,x,z,tone,y0){
  const m=make(x*100|0),g=new T.Group()
  m.turned([[.001,.008],[.034,.008],[.036,0],[.042,0,1],[.046,.008],[.072,.032],[.081,.062],[.083,.074],[.081,.0775],[.0775,.076],[.074,.062],[.062,.034],[.034,.018],[.001,.015]],{c:tone,kind:'clay',n:36,shade:(a,y)=>y>.066?1.5:y<.012?1.6:1,wear:.12})
  m.turned([[.0733,.06],[.061,.0343],[.0335,.0185],[.001,.0155]],{c:tone,kind:'enamel',n:36,wear:0,shade:()=>1.05,vary:0})
  m.done(g,'Stoneware bowl');g.position.set(x,y0,z);scene.add(g)
  const t=hands.loose(id,g,{material:'ceramic',mass:.36,shape:bowlShape(.042,.081,.076),hold:[.17,-.2,-.42],when:here,sign:()=>soupIn(t)?'eat':t.vessel.level>.03?'pour':null,
   use(){if(soupIn(t))hands.taste(t,{time:1.2,at:.45,tilt:.45,done(){sound('sip',.5);world.emit('steam',{at:t.root.position,n:3,dir:UP,speed:.2,spread:.4});world.add(t,-.2);if(t.vessel.level<.05){t.vessel.level=0;world.add(t,0)}}});else if(t.vessel.level>.02)t.pouring=true}})
  world.vessel(t,{radius:.072,floor:.016,rim:.074,taper:.55})
  const was=t.tick;t.tick=(dt,time,q)=>{was?.(dt,time,q)
   if(soupIn(t)&&t.root.position.distanceToSquared(game.camera.position)<20&&Math.random()<dt*2)world.emit('steam',{at:t.root.position,n:1,dir:UP,speed:.14,spread:.4,size:.8})
   if(t.vessel.liquid==='soup'&&!t.vessel.clear)t.vessel.top.material.color.copy(broth)}
  return t
 }
 // A sawn round by the right stool serves as a table.
 const tx=hx+1.24,tz=hz+.6,ty=ground(tx,tz)
 {const m=make(58),g=new T.Group();m.turned([[.001,0],[.2,0],[.214,.012],[.208,.12],[.212,.255],[.205,.268]],{c:0x5e4733,kind:'bark',n:34})
  sawn(m,.2055,.2685)
  for(let i=0;i<26;i++){const a=i*.2417+.03*Math.sin(i*5),r=.211+.004*Math.sin(i*3);m.put(new T.BoxGeometry(.045,.2+.05*Math.sin(i*7),.012),{c:0x4c3828,kind:'bark',at:[r*Math.sin(a),.125,r*Math.cos(a)],turn:[0,a,.04*Math.sin(i*9)]})}
  g.position.set(tx,ty-.02,tz);m.done(g,'Larch round for a table').children[0].userData.surface='wood';scene.add(g);g.userData.present=here;K.stump=g;game.block(tx-.16,tz-.16,tx+.16,tz+.16,null,{get visible(){return here()}})}
 const bowls=[bowl('green bowl',tx-.082,tz-.045,0x5b7566,ty+.2525),bowl('clay bowl',tx+.09,tz-.03,0xa97547,ty+.2525)]
 ;[['wooden spoon',-.02,.1],['beech spoon',.02,.24]].forEach(([id,dx,a],i)=>{
  const m=make(60+i),g=new T.Group();m.pipe([[-.095,.008,0],[-.02,.0075,.001],[.04,.007,0],[.062,.007,0]],u=>.0062-.0018*Math.sin(u*2.4),{c:[0x5f3a20,0x8a4f28][i],kind:'wood',edges:8,n:14,wear:.6})
  m.ball(.028,{c:[0x5f3a20,0x8a4f28][i],kind:'wood',wear:.6,at:[.084,.0095,0],detail:3,squash:[1,.36,.74],shape:p=>{if(p.y>0)p.y=-p.y*.45+.006*Math.sign(1)}})
  m.done(g,'Wooden spoon');g.position.set(tx+dx,ty+.2545,tz+.095+.045*i);g.rotation.y=a;scene.add(g)
  const t=hands.loose(id,g,{material:'wood',mass:.04,shape:'box',hold:[.13,-.17,-.38],hand:[.175,-.155,-.40],grip:'write',gripAt:[.012,.0072,0],gripAxis:[-1,0,0],gripSide:[0,1,0],when:here,sign:o=>hands.hover?.thing?.vessel?.level>.05?'dip':null,use(hit){const h=hit?.thing;if(h?.vessel?.level>.05){t.stir=1;h.vessel.wave=1;sound('stir',.35,{pan:pan(hit.point)});if(h===cauldron){cauldron.vx+=.12;B.done=Math.min(1,B.done+.02)}}},
   tick(dt){t.stir=damp(t.stir||0,0,2.4,dt);if(t.held&&t.stir>.02){const p=hands.hover?.point;if(p){at.copy(p).setY(p.y+.07);at.x+=.05*Math.sin(world.now*8);at.z+=.05*Math.cos(world.now*8);t.root.position.lerp(at,Math.min(1,t.stir*1.4));t.root.rotateZ(-1.1*t.stir);t.root.updateMatrixWorld(true)}}}})
 })
 const nail=hands.peg('tripod nail',V(hx+.352,.86,hz+.215),{r:.2,yaw:-.5,material:'wood'})
 const ladle=(()=>{
  const m=make(71),g=new T.Group(),I=0x4c4a47
  m.pipe([[0,.0,0],[.004,-.012,.006],[0,-.02,.012],[-.004,-.03,.004],[0,-.06,0],[.002,-.2,.002],[0,-.3,.004],[0,-.325,.016]],u=>.0052-.0008*u,{c:I,kind:'iron',edges:8,n:34,wear:.5,flat:.7})
  m.turned([[.001,-.034],[.024,-.031],[.04,-.016],[.0455,.004],[.0435,.0055],[.038,-.013],[.022,-.027],[.001,-.03]],{c:I,kind:'iron',n:26,at:[0,-.326,.058],wear:.4})
  m.done(g,'Iron ladle');g.position.copy(nail.at);scene.add(g)
  const t=hands.loose('iron ladle',g,{material:'iron',mass:.34,shape:'box',hang:V(0,-.006,.006),startPeg:nail,hangLength:.3,sail:.02,hold:[.16,.02,-.5],hand:[.225,-.045,-.54],grip:'shaft',gripAt:[.0005,-.098,.0015],gripAxis:[0,1,0],gripTurn:turned([0,1,0],[.03,.985,.17],[0,0,1],[-.80,.1,-.58]),when:here,sign:o=>{const h=hands.hover?.thing;return t.vessel.level>.2&&(h?.vessel&&h!==cauldron)?'pour':h===cauldron?'dip':t.vessel.level>.2?'pour':null}})
  world.vessel(t,{radius:.037,floor:-.355,rim:-.322,centre:[0,.058],taper:.7});t.ladle=true;t.vessel.fills=false
  t.fill=()=>{t.scoop=1;const n=Math.min(1,cauldron.vessel.level*6);world.add(cauldron,-.035);cauldron.vessel.wave=.8;t.vessel.level=0;world.add(t,n,cauldron.vessel.liquid);t.vessel.top.material.color?.copy(broth);sound('water',.3,{pan:pan(hookAt)})}
  t.use=hit=>{const h=hit?.thing;if(t.vessel.level<.05)return;if(h?.vessel&&h!==cauldron){world.add(h,.45*t.vessel.level,t.vessel.liquid);h.vessel.wave=.7;t.tipped=1;t.vessel.level=0;world.add(t,0);sound('water',.32,{pan:pan(hit.point)})}else t.pouring=true}
  t.tick=dt=>{t.scoop=damp(t.scoop||0,0,2.2,dt);t.tipped=damp(t.tipped||0,0,3,dt);const k=Math.max(t.scoop,t.tipped);if(t.held&&k>.02){const p=t.scoop>t.tipped?at.set(hx,surface()+.36-.04*t.scoop,hz-.02):hands.hover?.point?at.copy(hands.hover.point).addScaledVector(UP,.42):null;if(p){t.root.position.lerp(p,Math.min(1,k*1.3));if(t.tipped>.05)t.root.rotateX(-1.1*t.tipped);t.root.updateMatrixWorld(true)}}}
  return t
 })()

 // ── Stools ───────────────────────────────────────────────────────────
 const stool=(id,x0,x1,cx)=>{
  const root=lift([x0,-.1,8.5,x1,.6,9.3],{name:'Larch stool',pivot:V(cx,.0,hz),within:stand})
  const t=hands.loose(id,root,{material:'wood',mass:3.4,hold:[.02,-.62,-.8],when:here,work:task=>!['tripod','bowl'].includes(task.kind)||t.root.position.distanceTo(t.home.p)<.1,sign:'sit',seat:{dark:.5},
   shape:tight(1),
   act(){
    const p=t.root.position
    at.set(0,1,0).applyQuaternion(t.root.quaternion);if(at.y<.8){hands.tap({thing:t});return}
    // By the fire you face it. Anywhere else you look out where you stood.
    const toFire=Math.hypot(p.x-hx,p.z-hz)<3?Math.atan2(p.x-hx,p.z-hz):walk.data.yaw+Math.PI
    hands.sit({x:p.x,z:p.z,yaw:toFire,eye:1.06});sound('cloth',.35);scrape('wood',.18,.5,0);t.sat=true;world.emit('dust',{at:p,n:2,dir:UP,speed:.1,spread:.6})
   }})
  // Its old place stops being solid once it is carried off.
  const rect=game.solids.find(r=>r[5]===pit&&Math.abs((r[0]+r[2])/2-cx)<.02)
  if(rect)rect[5]={get visible(){return here()&&!t.held&&t.root.position.distanceToSquared(t.home.p)<.02}}
  t.taken=()=>{if(walk.seat&&Math.hypot(walk.seat.x-t.root.position.x,walk.seat.z-t.root.position.z)<.1)walk.stand()}
  return bed.add(t)
 }
 const stools=[stool('left stool',2.7,3.24,hx-.87),stool('right stool',4.44,4.98,hx+.87)]

 // ── Ground ───────────────────────────────────────────────────────────
 K.marks([{x:hx,z:hz,w:.86,d:.82,color:0x1a1410,k:.72,soft:.8},{x:hx+.1,z:hz-.1,w:1.35,d:1.2,color:0x4a3a26,k:.42,soft:1.1},{x:hx+.35,z:hz+.42,w:.3,d:.2,a:.6,color:0x8a837a,k:.35,soft:1},{x:hx-.5,z:hz-.35,w:.22,d:.16,a:1,color:0x7f786f,k:.32,soft:1},
  {x:hx-.87,z:hz+.35,w:.3,d:.22,color:0x3b2e1f,k:.5,soft:1},{x:hx+.87,z:hz+.35,w:.3,d:.22,color:0x3b2e1f,k:.5,soft:1},{x:tx,z:tz,w:.3,d:.3,color:0x2f2619,k:.55,soft:.6}],here)
 {// Spent charcoal and bits of bark around the ring.
  const m=make(91),g=new T.Group();for(let i=0;i<46;i++){const a=m.rnd()*TAU,r=.5+.5*m.rnd()**1.6,x=hx+r*Math.sin(a),z=hz+r*Math.cos(a);m.ball(.006+.012*m.rnd()**2,{c:[0x15120f,0x26201b,0x57432f,0x7e7468][i%4],kind:i%4===2?'bark':'stone',at:[x,ground(x,z)+.004,z],turn:[0,a*3,0],squash:[1.5,.5,.8],lump:.3,salt:i,detail:0})}
  m.done(g,'Charcoal by the ring');g.children[0].userData.soft=true;scene.add(g);g.userData.present=here;K.char=g}

 // A supper cooked the older way is ladled into these same bowls and this pot,
 // so it can be stirred, carried off and eaten.
 const guest=()=>hands.task?.kind==='bowl'
 for(const b of bowls)b.work=task=>!['tripod','bowl'].includes(task.kind)
 function supper(){
  const plate=fire.serve.visible
  if(!plate)return
  if(cooking()){if(guest()&&F.fed===s.day)emptyOne=true;return}
  if(F.fed!==s.day){
   F.fed=s.day;const from=fire.serve.children.find(o=>o.isMesh&&o.material.roughness<.3);if(from)broth.copy(from.material.color)
   for(const [t,n] of [[cauldron,.9],[bowls[0],.78],[bowls[1],.78]]){t.vessel.level=0;world.add(t,.01,'soup');t.vessel.level=n;world.add(t,0,'soup');t.vessel.wave=0}
   B.warm=1;B.done=1
   bowls.forEach((t,i)=>{const st=stools[1-i].root;if(t.held)return;at.set(0,1,0).applyQuaternion(st.quaternion);if(at.y<.95)return;t.root.position.set(0,.4935,0).applyQuaternion(st.quaternion).add(st.position);t.root.quaternion.copy(st.quaternion);t.root.updateMatrixWorld(true);t.body?.setTranslation(t.root.position,false);t.body?.setRotation(t.root.quaternion,false);t.body?.sleep();hands.store(t)})
   hands.store(cauldron);store()
  }
  if(emptyOne&&s.bowlsDay===s.day){emptyOne=false;bowls[0].vessel.level=0;world.add(bowls[0],0);hands.store(bowls[0])}
  fire.serve.visible=false
 }
 let emptyOne=false
 let puffed=0
 return {F,kindle,quench,fuel,cauldron,B,ladle,bowls,stools,steel,poker,billets,stones,ember,
  tick(dt,t){
   if(F.late){F.late=false;store()}
   const vis=here();ember.visible=vis;K.stump.visible=K.char.visible=vis
   if(fire.lit.visible!==F.lit&&!cooking())fire.lit.visible=F.lit
   const load=F.lit?fuel():0,rain=game.weather().rain
   const want=F.lit?clamp(.35+.17*load,.3,1.25)*(rain?.72:1)*(cooking()?1:1):0
   F.size=damp(F.size,want,F.lit?.55:3,dt)
   if(F.lit&&load<.4&&!cooking()){F.low=(F.low||0)+dt;if(F.low>9){F.low=0;F.lit=false;fire.lit.visible=false;store()}}else F.low=0
   F.heat=damp(F.heat,F.lit?1:0,F.lit?.7:.012+.2*F.soak,dt);ember.material.uniforms.heat.value=F.heat*(F.lit?1:.8);ember.material.uniforms.cold.value=damp(ember.material.uniforms.cold.value,F.soak,2,dt);F.soak=Math.max(0,F.soak-dt*.02)
   if(vis&&fire.lit.visible){const k=Math.max(.2,F.size);fire.lit.scale.set(.72+.3*k,.45+.62*k,.72+.3*k);fire.lit.position.y=.115+.05*k}
   if(vis&&game.camera.position.distanceToSquared(mid)<360){
    // Clean flames give little smoke. Wet wood, rain and dying embers give more.
    smoke.set(at.set(hx,F.lit?.42+.3*F.size:.05,hz),F.lit?(rain?.34:.13)+.4*F.damp:.42*F.heat*(1-.5*F.soak),world.wind(hookAt),dt)
    F.damp=damp(F.damp,F.lit&&billets.some(b=>b.wet>.2&&inPit(b))?1:0,.5,dt)
    if(F.lit&&(puffed-=dt)<0){puffed=.2+.5*Math.random();if(Math.random()<.5)burst(mid,1+(Math.random()*3|0),1.2+F.size*.5);if(rain&&Math.random()<.3)world.emit('steam',{at:mid,n:1,dir:UP,speed:.4,spread:.4,box:V(.2,.02,.2)})}
   }else smoke.mesh.visible=false
   supper();fire.soup.visible=s.feast===s.day&&!cooking()&&cauldron.vessel.level>.8&&cauldron.vessel.liquid==='soup'
   cook(dt,t)
  }}
}
