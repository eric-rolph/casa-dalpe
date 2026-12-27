import * as T from 'three'
import {ground} from './world.js'
import {groups} from './bodies.js'
import {indoors} from './walk.js'
import {draught} from './leaves.js'
import {hearth} from './orto.js'
import {tone,breath,heard} from './sound.js'
import {daylight,motes,stains,thread} from './motes.js'
import {broad,flight,lipOf} from './pour.js'

// Fire, water, wind and weather act on whatever is lying about, by the same
// rules everywhere. A flame carried under rain goes out. A pail under the
// spout fills, and the same pail puts out the fire.
const {clamp,lerp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
const rand=(a,b)=>a+Math.random()*(b-a),UP=V(0,1,0)
const liquids={water:[0x6d8f94,.12],milk:[0xf4efe1,.5],coffee:[0x23130b,.18],tea:[0x9c5a22,.15],soup:[0xb5702c,.5],wine:[0x4d0f1c,.15],snowmelt:[0x8fa9ad,.2]}

export function elements({game,state:s,hands}){
 const {scene,renderer,camera}=game
 const sky=()=>game.weather()
 const inside=p=>{
  const zone=indoors(p.x,p.z),f=s.farm
  return f&&(zone==='tent'?f.camp<2:zone&&f.base[zone]<8)?'':zone
 }
 let now=0

 // ── Wind ─────────────────────────────────────────────────────────────
 // The same gusts are heard in the trees. They cross the yard from the west.
 const gustAt=t=>.146*Math.sin(.286*t)+.118*Math.sin(.61*t+1.57)+.09*Math.sin(.153*t)
 function wind(p,out={x:0,z:0,power:0}){
  const w=sky(),strength=clamp(.42+(w.rain?.62:0)+(w.flakes?.35:0)-(w.fog?.26:0)-(w.night?.12:0)+(w.index===0?.2:0),.08,1.4)
  const t=now-(p.x*.93+p.z*.36)/5.5,g=gustAt(t)/.34
  const turn=.35*Math.sin(t*.071)+.2*Math.sin(t*.37),zone=inside(p),hush=zone?draught(zone,p):1
  const power=Math.max(.02,strength*(.5+.62*g+.13*Math.sin(t*3.1)*Math.sin(t*1.27)))*hush
  out.x=Math.cos(.37+turn)*power;out.z=Math.sin(.37+turn)*power;out.power=power;return out
 }
 // Under a roof, a canopy or a table nothing gets rained upon.
 const covers=new WeakMap()
 function exposed(p,key=null){
  if(inside(p))return false
  const kept=key&&covers.get(key)
  if(kept&&kept.at.distanceToSquared(p)<.04&&now-kept.t<6)return kept.open
  if(!hands.physics?.ready(p.x,p.z))return kept?.open??true
  const open=!hands.cast(V(p.x,p.y+.12,p.z),UP,6,{mask:groups(['loose'],['ground'])})
  if(key)covers.set(key,{at:p.clone(),t:now,open})
  return open
 }

 // ── Motes and marks ──────────────────────────────────────────────────
 const air=daylight(game),{emit,tick:drift,count:motesLive}=motes({scene,camera,wind,air}),jet=thread({scene,air})

 // ── Small flames ─────────────────────────────────────────────────────
 const flames=[],F=28
 const quad=new T.PlaneGeometry(1,1,1,6).translate(0,.5,0)
 const fire=new T.InstancedMesh(quad,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{clock:{value:0},near:air.u.near},
  vertexShader:`attribute vec4 burn;varying vec2 st;varying vec2 k;uniform float clock,near;
   void main(){st=uv;k=burn.zw;vec3 at=instanceMatrix[3].xyz;float h=length(instanceMatrix[1].xyz);
    vec3 side=normalize(cross(vec3(0.,1.,0.),cameraPosition-at));
    float b=uv.y*uv.y;vec3 p=at+side*position.x*h*.46+vec3(burn.x,0.,burn.y)*b*h+vec3(0.,position.y*h,0.);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    // The lantern in the hand is drawn close. Its flame goes with it.
    if(burn.z>100.)gl_Position.z=near*(gl_Position.z+gl_Position.w)-gl_Position.w;}`,
  fragmentShader:`varying vec2 st;varying vec2 k;uniform float clock;
   void main(){float y=st.y,x=(st.x-.5)*2.;
    x+=sin(clock*9.+k.x*7.+y*5.)*.09*y;
    float w=sqrt(max(0.,y))*(1.-pow(y,1.7))*1.24;
    float d=abs(x)/max(.001,w);
    float edge=1.-smoothstep(.52,1.,d);
    float core=(1.-smoothstep(.0,.7,d))*smoothstep(.08,.34,y)*(1.-smoothstep(.62,.96,y));
    vec3 blue=vec3(.1,.22,.85)*(1.-smoothstep(.04,.3,y))*.55;
    vec3 c=mix(vec3(1.9,.62,.09),vec3(3.6,2.5,1.05),core)*smoothstep(.02,.24,y)+blue;
    float a=edge*k.y;if(a<.01)discard;
    gl_FragColor=vec4(c*a,a*.35);}`
 }),F)
 fire.geometry=quad.clone();fire.geometry.setAttribute('burn',new T.InstancedBufferAttribute(new Float32Array(F*4),4))
 fire.name='glow of small flames';fire.frustumCulled=false;fire.renderOrder=8;fire.count=0;scene.add(fire)
 // A wick, a match, a lantern. at is a local point on the object it sits on.
 function flame(object,{at=V(),size=.045,light=1.5,range=3.4,colour:c=0xffb765,glass=false,lit=false,onChange}={}){
  const f={object,at,size,light,range,colour:new T.Color(c),glass,lit,heat:lit?1:0,world:V(),lean:new T.Vector2(),seed:Math.random()*9,last:null,
   set(on,quiet){
    if(on===f.lit)return
    f.lit=on
    if(!quiet){
     if(on){breath(2300,.05,.16,0,1.1);heard('light')}
     else{emit('smoke',{at:f.world,n:9,dir:UP,speed:.16,spread:.12,size:.7});breath(900,.03,.13,0,.9)}
    }
    onChange?.(on,quiet)
   }}
  flames.push(f);return f
 }
 const mat=new T.Matrix4(),one=new T.Vector3(),gust={x:0,z:0,power:0}
 function burnFlames(dt){
  fire.material.uniforms.clock.value=now
  const burn=fire.geometry.attributes.burn,near=[]
  let n=0
  for(const f of flames){
   const seen=visible(f.object)
   if(!f.lit&&f.heat<.01||!seen){f.heat=f.lit?1:0;f.last=null;continue}
   f.object.updateWorldMatrix(true,false)
   f.world.copy(f.at).applyMatrix4(f.object.matrixWorld)
   const w=wind(f.world,gust);let gx=w.x*.9,gz=w.z*.9
   if(f.last){const k=1/Math.max(dt,.008);gx-=(f.world.x-f.last.x)*k*.55;gz-=(f.world.z-f.last.z)*k*.55;f.last.copy(f.world)}else f.last=f.world.clone()
   if(f.glass){gx*=.06;gz*=.06}
   f.lean.x+=(clamp(gx,-1.4,1.4)-f.lean.x)*Math.min(1,dt*9);f.lean.y+=(clamp(gz,-1.4,1.4)-f.lean.y)*Math.min(1,dt*9)
   const blow=f.lean.length()
   f.heat+=((f.lit?1-Math.min(.55,blow*.35):0)-f.heat)*Math.min(1,dt*7)
   // Shield it with your body, or lose it to the next gust.
   if(f.lit&&!f.glass){f.strain=Math.max(0,(f.strain||0)+(blow>.92?dt*(blow-.6):-dt*.8));if(f.strain>1.5){f.strain=0;f.set(false)}}
   if(f.lit&&!f.glass&&sky().rain&&Math.random()<dt*1.4&&exposed(f.world,f))f.set(false)
   const d=f.world.distanceTo(camera.position)
   if(d>34||n>=F)continue
   const h=f.size*f.heat*(1+.07*Math.sin(now*11+f.seed)+.05*Math.sin(now*23+f.seed*3))
   mat.makeScale(h,h,h).setPosition(f.world);fire.setMatrixAt(n,mat);burn.setXYZW(n,f.lean.x*.8,f.lean.y*.8,f.seed+(carried(f.object)?200:0),Math.min(1,f.heat*1.6));n++
   if(f.light)near.push([d-(carried(f.object)?.6:0),f])
  }
  fire.count=n
  if(n){fire.instanceMatrix.needsUpdate=true;burn.needsUpdate=true}
  // Two real lights follow the nearest flames, without changing how many
  // lights the landscape is compiled for.
  if(!lending)return
  near.sort((a,b)=>a[0]-b[0])
  const want=near.slice(0,2).map(a=>a[1])
  game.workLights.forEach((l,i)=>{
   let f=l.userData.flame
   if(!f||!want.includes(f)){
    l.intensity=Math.max(0,l.intensity-dt*9)
    const next=want.find(o=>!game.workLights.some(q=>q.userData.flame===o))
    if(l.intensity<.02&&next){l.userData.flame=f=next}else if(l.intensity<.02)l.userData.flame=null
    if(!f||!want.includes(f))return
   }
   const flick=1+.06*Math.sin(now*9.1+i*2)+.04*Math.sin(now*21.7+i)
   l.color.copy(f.colour);l.distance=f.range;l.position.copy(f.world).y+=f.size*.6
   l.intensity+=(f.light*f.heat*flick-l.intensity)*Math.min(1,dt*10)
  })
 }
 let lending=true
 const carried=o=>{const t=hands.held;if(t)for(;o;o=o.parent)if(o===t.root)return true;return false}
 const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
 function lend(on){
  if(on===lending)return
  lending=on
  if(!on)for(const l of game.workLights)l.userData.flame=null
 }

 // ── Fires ────────────────────────────────────────────────────────────
 // The hearth, the camp range and both house stoves. More can be added.
 const fires=[
  {id:'hearth',at:V(hearth[0],ground(...hearth)+.12,hearth[1]),r:.36,lit:()=>game.places.fire.lit.visible},
  {id:'range',at:V(2.72,ground(2.72,3.35)+.62,3.35),r:.34,lit:()=>!s.farm||s.farm.heat>=2},
  {id:'stoveA',at:V(-5,ground(-5,-2)+.55,-2),r:.34,lit:()=>!s.farm||s.farm.heat>=3},
  {id:'stoveB',at:V(-17.4,ground(-17.4,-10.2)+.55,-10.2),r:.34,lit:()=>!s.farm}
 ]
 function heat(p){
  let h=0
  for(const f of fires)if(f.lit())h=Math.max(h,1-Math.max(0,f.at.distanceTo(p)-f.r)/1.1)
  for(const f of flames)if(f.lit&&!f.glass)h=Math.max(h,1-f.world.distanceTo(p)/.09)
  return clamp(h,0,1)
 }
 const {mark,tick:dry,count:marksLive}=stains({scene,air,heat,rain:()=>sky().rain})
 const flameAt=p=>flames.find(f=>f.lit&&f.world.distanceTo(p)<.16)||fires.find(f=>f.lit()&&f.at.distanceTo(p)<f.r+.18)

 // ── Water ────────────────────────────────────────────────────────────
 // taps: {at, r, on(), rate, gave(t,n)}. pools: {at, r, y(), kind, dipped(t,n)}. Both can be moving.
 const taps=[],pools=[],vessels=[]
 function vessel(t,{radius,floor,rim,level=0,liquid='water',centre=[0,0],spout=0,fills=true,taper=1,tip=null}){
  const [c,rough]=liquids[liquid]
  const top=new T.Mesh(new T.CircleGeometry(1,28).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:c,roughness:rough,metalness:0}))
  top.name='liquid';top.receiveShadow=true;top.userData.trim=true;t.root.add(top)
  const v=t.vessel={tip,radius,floor,rim,level,home:level,liquid,top,centre,spout,fills,taper,wave:0,phase:0}
  const keep=t.keep,restore=t.restore
  t.keep=()=>keep?[Math.round(v.level*100)/100,v.liquid,keep()]:[Math.round(v.level*100)/100,v.liquid]
  t.restore=k=>{v.level=k?k[0]:v.home;change(v,k?.[1]||liquid);restore?.(k?.[2]);show(t)}
  t.restore(s.things?.[t.id]?.[t.kind==='loose'?7:1])
  vessels.push(t);return v
 }
 function change(v,kind){if(v.liquid===kind)return;v.liquid=kind;const [c,r]=liquids[kind]||liquids.water;v.top.material.color.set(c);v.top.material.roughness=r}
 const qa=new T.Quaternion(),qb=new T.Quaternion(),up=V(),lip=V(),flat=V(),down=V(),wash=V(),stream={}
 function show(t){
  const v=t.vessel
  v.top.visible=v.level>.02
  if(!v.top.visible)return
  v.top.position.set(v.centre[0],lerp(v.floor,v.rim,.06+v.level*.86),v.centre[1])
  // The surface stays level as the vessel tips, with a small slop.
  t.root.getWorldQuaternion(qa);up.copy(UP).applyQuaternion(qa.invert())
  const tip=Math.min(1.45,Math.acos(clamp(up.y,-1,1)))+v.wave*Math.sin(v.phase)*.12,r=v.radius*lerp(v.taper,1,.06+v.level*.86)*.985
  one.crossVectors(UP,up);if(one.lengthSq()>1e-8)qb.setFromAxisAngle(one.normalize(),tip);else qb.identity()
  v.top.quaternion.copy(qb);v.top.scale.set(r,1,r)
  if(tip>.05||v.bent)level(v,tip,r)
 }
 // Where a level sheet meets the wall, the floor and the mouth of a leaning
 // vessel. What is left gathers at the low side and never stands over the lip.
 const round=new T.CircleGeometry(1,28).rotateX(-Math.PI/2).attributes.position
 function level(v,tip,r){
  const p=v.top.geometry.attributes.position,T0=Math.tan(Math.max(0,tip)),l=Math.hypot(up.x,up.z)||1,lx=-up.x/l,lz=-up.z/l
  p.needsUpdate=true;v.bent=tip>.05
  if(!v.bent){p.array.set(round.array);return}
  const base=v.radius*v.taper,k=(v.radius-base)/(v.rim-v.floor),deep=v.top.position.y-v.floor,sin=Math.sin(tip),cos=Math.cos(tip)
  let h=deep;if(deep<r*T0)h=Math.sqrt(4*r*deep/T0)*T0-r*T0
  if(!v.tip)h=Math.min(h,v.rim-v.floor-v.radius*T0+.003)
  const a=Math.max(-(base+k*h)/(1+k*T0),-h/T0),b=Math.min((base+k*h)/Math.max(.1,1-k*T0),(v.rim-v.floor-h)/T0),x=(a+b)/2,y=h+x*T0,wide=base+k*y
  v.top.position.set(v.centre[0]+lx*x,v.floor+y,v.centre[1]+lz*x)
  for(let i=1;i<p.count;i++){
   const ux=round.getX(i),uz=round.getZ(i),c=ux*lx+uz*lz,q=c*sin,A=c*c*cos*cos+1-c*c-k*k*q*q,B=x*c*cos-wide*k*q
   let s=(Math.sqrt(Math.max(0,B*B-A*(x*x-wide*wide)))-B)/A
   if(q>1e-4)s=Math.min(s,(v.rim-v.floor-y)/q);else if(q<-1e-4)s=Math.min(s,-y/q)
   s=Math.max(0,s)*(v.tip?.86:.985)/r;p.setXYZ(i,ux*s,0,uz*s)
  }
 }
 let dripSound=0
 function pourSound(level,vol,pan,near,kind){
  if(now<dripSound)return
  dripSound=now+rand(.05,.085)
  const hz=lerp(290,980,level)*rand(.93,1.08)
  tone(hz,.035*vol*near,.07,0,hz*1.24,pan,.004);breath(lerp(900,2100,level),.09*vol*near,.1,0,.9,pan)
  if(kind)heard(kind)
 }
 function add(t,amount,kind='water'){
  const v=t.vessel
  if(v.level<.04)change(v,kind)
  const before=v.level;v.level=clamp(v.level+amount,0,1);v.wave=Math.min(1,v.wave+Math.abs(amount)*6);show(t)
  if(Math.floor(before*20)!==Math.floor(v.level*20))hands.store(t)
  if(v.level!==before)t.filled?.(v.level,before)
  return v.level-before
 }
 function water(t,dt){
  const v=t.vessel,p=t.root.position,moving=t.held||t.body&&!t.body.isSleeping()
  if(!t.shown)return
  t.root.getWorldQuaternion(qa);up.copy(UP).applyQuaternion(qa)
  const tilt=Math.acos(clamp(up.y,-1,1))
  if(moving||v.wave>.01){
   v.phase+=dt*(9+5/Math.max(.05,v.radius*10));v.wave*=Math.exp(-dt*1.6)
   if(moving&&t.lag){const slop=t.lag.distanceTo(t.lastAt||t.lag);v.wave=Math.min(1,v.wave+slop*1.7);(t.lastAt??=V()).copy(t.lag)}
   show(t)
  }
  // Open mouth under a spout or in a trough.
  flat.set(v.centre[0],v.rim,v.centre[1]).applyMatrix4(t.root.matrixWorld)
  if(v.fills&&tilt<.9&&v.level<1&&(moving||(t.tapCheck=(t.tapCheck||0)-dt)<0)){
   if(!moving)t.tapCheck=.24
   const step=moving?dt:.24
   for(const o of taps){
    if(!o.on()||flat.y>o.at.y+.03||flat.y<o.at.y-1.6||Math.hypot(flat.x-o.at.x,flat.z-o.at.z)>v.radius+(o.r||.03))continue
    const n=add(t,step*(o.rate||.4)*Math.min(1.6,.012/(v.radius*v.radius*Math.max(.05,v.rim-v.floor)*3.14)),o.kind||'water');o.gave?.(t,n)
    pourSound(v.level,.8,hands.pan(flat),hands.near(flat),'fill');v.wave=Math.max(v.wave,.35)
   }
   for(const o of pools){
    const y=typeof o.y==='function'?o.y():o.y
    if(y==null||flat.y>y+.015||Math.hypot(flat.x-o.at.x,flat.z-o.at.z)>o.r)continue
    const n=add(t,step*2.6,o.kind||'water')
    if(n>0)pourSound(v.level,1,hands.pan(flat),hands.near(flat),'dip'),o.dipped?.(t,n)
   }
  }
  // Rain gathers in anything left out with its mouth up.
  if(v.fills&&!moving&&tilt<.5&&sky().rain&&v.level<.92&&(t.rainCheck=(t.rainCheck||rand(0,3))-dt)<0){t.rainCheck=3;if(exposed(flat,t))add(t,.012)}
  if(v.level<=.02)return
  // The rose sits lower than the water as soon as the can is tipped.
  const room=v.rose&&tilt>.5?0:1-Math.tan(Math.min(1.5,tilt))*v.radius/Math.max(.02,v.rim-v.floor)*.9
  if(v.level>Math.max(0,room)&&tilt>(t.held?.32:.12)){
   const head=clamp((v.level-room)*4,.25,1),amount=Math.min(v.level,dt*(v.rate||.62)*head)
   v.level-=amount;show(t)
   // Over the lowest side of the lip.
   lipOf(v,t.root.getWorldQuaternion(qa),lip,up).add(t.root.getWorldPosition(one))
   const color=liquids[v.liquid]?.[0],big=broad(v),out=flight(v),hit=hands.cast(lip,down.set(up.x*out,-1,up.z*out).normalize(),3,{skip:t})
   const floor=hit?hit.point.y:ground(lip.x,lip.z)
   const spot=hit?.point||V(lip.x,floor,lip.z),cup=hit?.thing?.vessel
   // The body of a bowl is closed on top. The liquid falls on to what is in it.
   if(cup?.fills)spot.y=Math.min(spot.y,flat.set(cup.centre[0],lerp(cup.floor,cup.rim,.06+cup.level*.86),cup.centre[1]).applyMatrix4(hit.thing.root.matrixWorld).y)
   const clear=/water|melt/.test(v.liquid)
   // A watering rose draws its own fine threads. A cup pours a cord, a pail a sheet.
   let landed=true
   if(!v.rose){
    const full=Math.sqrt(head*Math.min(1,v.level*5+.12))
    stream.big=big;stream.wide=(v.tip?.0085:lerp(.0135,.135,big))*full;stream.thick=lerp(.0042,.019,big)*full;stream.rim=v.tip?1:v.radius;stream.lean=Math.sin(tilt)
    stream.color=clear?0xb8c3c2:color;stream.body=clear?0:v.liquid==='tea'||v.liquid==='wine'?.55:1
    landed=jet.pour(lip,spot,up,stream)
    if(landed&&Math.random()<.3+.7*big)emit('drop',{at:spot,n:1+big*2|0,dir:UP,speed:.8+.7*big,spread:.75,color:clear?undefined:color,floor:floor+.004,size:.55,box:big?wash.set(.07*big,.01,.07*big):null})
   }
   if(hit?.thing?.vessel&&hit.thing.vessel.fills){
    const o=hit.thing.vessel,ratio=v.radius**2*(v.rim-v.floor)/(o.radius**2*(o.rim-o.floor))
    add(hit.thing,amount*Math.min(4,ratio),v.liquid)
    pourSound(o.level,1,hands.pan(spot),hands.near(spot),'pour')
   }else{
    pourSound(.2,.9,hands.pan(spot),hands.near(spot),'pour')
    const got=hit?.thing?.watered?.(amount,v.liquid,spot,t)
    if(!got&&landed)splash(spot,hit,v,amount)
   }
   if(v.level<.02){v.level=0;t.emptied?.()}
   if((t.stored=(t.stored||0)-dt)<0){t.stored=.6;hands.store(t)}
  }
 }
 // The patch is as large as what was poured: soil drinks it, boards let it run.
 function splash(at,hit,v,amount){
  const soil=!hit||!hit.thing&&/turf|gravel|soil/.test(hit.surface),milk=v.liquid==='milk',dark=v.liquid==='coffee'
  splash.area=(splash.area||0)+3.14*v.radius**2*(v.rim-v.floor)*amount/(soil?.016:.008)
  if((splash.next=(splash.next||0)-amount)<0){
   splash.next=.045;mark(soil&&!milk?'soaked':'wet',at,hit?.normal,clamp(Math.sqrt(splash.area/3.14),.045,.2),milk?0xf1ead8:dark?0x21130c:soil?0x0d0e09:0x14181a,splash.area);splash.area=0
   // A pailful beats the grass down.
   if(soil&&v.radius>.12)hands.sward?.stamp(at.x,at.z,.26,0,0,.75)
  }
  for(const f of flames)if(f.lit&&Math.hypot(f.world.x-at.x,f.world.z-at.z)<.1)f.set(false)
  for(const f of fires)if(f.lit()&&Math.hypot(f.at.x-at.x,f.at.z-at.z)<f.r&&Math.abs(f.at.y-at.y)<.6){
   if(Math.random()<.5)emit('steam',{at:f.at,n:4,dir:UP,speed:.7,spread:.5,size:1.7})
   if(!(f.hiss>now)){f.hiss=now+.11;breath(rand(3200,5400),.2*hands.near(f.at),.21,0,.7,hands.pan(f.at));heard('hiss')}
   f.drowned=(f.drowned||0)+amount;if(f.drowned>.55){f.drowned=0;f.douse?.()}
  }
 }

 // ── Food ─────────────────────────────────────────────────────────────
 // Every bite is a hollow cut out of the thing itself, with crumb inside.
 function food(t,{bites=4,flesh=0xf0dfae,radius=.034,sound='crust',crumbs=true,done,fill}={}){
  const holes=Array.from({length:6},()=>new T.Vector4(0,0,0,0)),toRoot=new Map()
  t.bites=0
  t.root.updateMatrixWorld(true)
  const back=t.root.matrixWorld.clone().invert()
  t.root.traverse(o=>{
   if(!o.isMesh||o.userData.trim)return
   const local=new T.Matrix4().multiplyMatrices(back,o.matrixWorld),m=o.material.clone(),was=o.material.onBeforeCompile,key=o.material.customProgramCacheKey?.()||''
   m.side=T.DoubleSide
   m.onBeforeCompile=(shader,r)=>{
    was?.call(o.material,shader,r)
    shader.uniforms.holes={value:holes};shader.uniforms.toRoot={value:local};shader.uniforms.flesh={value:new T.Color(flesh)}
    shader.vertexShader='uniform mat4 toRoot;varying vec3 vBite;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBite=(toRoot*vec4(position,1.)).xyz;')
    shader.fragmentShader='uniform vec4 holes[6];uniform vec3 flesh;varying vec3 vBite;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfor(int i=0;i<6;i++){float r=holes[i].w;if(r>0.){vec3 q=vBite-holes[i].xyz;if(length(q)+.09*r*sin(q.x*190.+q.y*140.)*sin(q.z*170.+q.y*90.)<r)discard;}}\nif(!gl_FrontFacing)diffuseColor.rgb=flesh;')
   }
   m.customProgramCacheKey=()=>key+'bitten'
   o.material=m
  })
  t.sign??='eat'
  const show=()=>holes.forEach((h,i)=>{
   if(i>=t.bites){h.w=0;return}
   const b=t.box,a=1.1+i*2.4,x=lerp(b.max.x,b.min.x,i/(bites-.2))
   h.set(x,lerp(b.min.y,b.max.y,.66),(b.max.z-b.min.z)*.3*Math.sin(a),Math.max(radius,(b.max.x-b.min.x)/bites*.78))
  })
  t.use=()=>{if(hands.held===t)hands.taste(t,{time:.66,at:.27,tilt:-.12,done:bite});else bite()}
  const bite=()=>{
   if(t.bites>=bites)return
   t.bites++;show()
   breath(rand(1500,2600),.11,.09,0,.9);breath(rand(700,1100),.09,.13,.07,.8);heard('bite')
   if(crumbs)emit('crumb',{at:t.box.getCenter(V()).applyMatrix4(t.root.matrixWorld),n:6,dir:UP,speed:.35,spread:.9,color:flesh,size:.8})
   if(t.bites>=bites){done?.(t);hands.vanish(t)}else hands.store(t)
  }
  const keep=t.keep,restore=t.restore
  t.keep=()=>t.bites||keep?.()
  t.restore=k=>{t.bites=typeof k==='number'?k:0;show();restore?.(k)}
  t.fresh=()=>{t.bites=0;show()}
  t.restore(s.things?.[t.id]?.[7]);return t
 }

 // Dust on a knock, chips from a hard blow, drops from a wet pail.
 hands.on('knock',({thing:t,speed,under,at})=>{
  if(speed>1.6&&['turf','gravel'].includes(under))emit(sky().snow>.4&&!inside(at)?'snow':'soil',{at,n:Math.min(9,2+speed|0),dir:UP,speed:.7,spread:.8,size:.8})
  if(speed>1.1&&(t.dusty||inside(at)&&Math.random()<.4))emit('dust',{at,n:t.dusty?7:3,dir:UP,speed:.24,spread:.9})
  if(t.vessel&&t.vessel.level>.3)t.vessel.wave=Math.min(1,t.vessel.wave+speed*.3)
 })
 function tick(dt,t,on){
  now=t
  const held=hands.held;emit.held=held&&!held.travel?held.root.position:null
  air.tick(sky().night?1:0,inside(camera.position),hands.limbs?.near??1)
  for(const o of vessels)if(o.held||o.vessel.wave>.01||o.root.position.distanceToSquared(camera.position)<130)water(o,dt)
  jet.tick(dt,t);burnFlames(dt);drift(dt);dry(dt,t)
  for(const fn of rules)fn(dt,t,on)
 }
 const rules=[]
 return {wind,exposed,inside,emit,flame,flames,food,fires,heat,flameAt,taps,pools,vessel,vessels,add,mark,tick,lend,rules,sky,get now(){return now},
  report:()=>({motes:motesLive(),flames:flames.filter(f=>f.lit).length,marks:marksLive(),lights:game.workLights.map(l=>+l.intensity.toFixed(2)),vessels:Object.fromEntries(vessels.map(t=>[t.id,+t.vessel.level.toFixed(2)]))})}
}
