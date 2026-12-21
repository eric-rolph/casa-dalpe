import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cookware,vapourMask} from './patina.js'
import {runoff} from './sound.js'

const {sin,cos,PI,sqrt}=Math,zero=[0,0,0]
const V=(...xyz)=>new T.Vector3(...xyz)
const ease=(t,a=0,b=1)=>T.MathUtils.smoothstep(t,a,b)
const radius=.142,foot=.012,brim=.17,full=.093

function profiles(mesh,red){
 const lathe=(p,m,profile)=>{
   const g=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),64)
   if(m===red){
    const {uv,position}=g.attributes
    for(let i=0;i<uv.count;i++)uv.setY(i,position.getY(i)/brim)
   }
   return mesh(g,m,zero,p)
 }
 const ring=(p,m,y,rad,w)=>mesh(new T.TorusGeometry(rad,w,8,56).rotateX(PI/2),m,[0,y,0],p)
 const tube=(p,m,path,w)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>V(...a))),30,w,9),m,zero,p)
 return {lathe,ring,tube}
}

// Carry the very same painted vessel from the hob to the garden.
export function paintedJug(r,at=zero,cream=r.mat(0xffefd2,{roughness:.31}),brass=cookware(r.mat,'brass')){
 const {group,mesh}=r,glaze=r.mat(0x236876,{roughness:.25})
 const {lathe,ring,tube}=profiles(mesh)
 // The hand-painted jug holds a full pan. Batched petals follow the glaze
 // around the belly without a flat decal hovering over the wall.
 const jug=group(at)
 // Pull the wet clay and its slip decoration together to form a pouring lip.
 function beak(piece){
   const g=piece.geometry,p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     const side=Math.atan2(z,x)
     const pull=ease(y,.155,.207)*Math.exp(-8.6*side*side)
     p.setXYZ(i,x+.059*pull,y+.034*pull,z*(1-.16*pull))
   }
   p.needsUpdate=true;g.computeVertexNormals()
 }
 beak(lathe(jug,glaze,[[.0001,0],[.083,0],[.098,.014],[.105,.052],[.102,.135],[.097,.157],[.097,.173],[.1,.188],[.107,.205],[.1,.208],[.094,.193],[.092,.174],[.092,.158],[.094,.137],[.094,.016],[.0001,.016]]))
 beak(ring(jug,cream,.205,.102,.004))
 for(const y of [.042,.049,.148,.155])beak(ring(jug,cream,y,y<.1?.1045:y<.15?.0992:.0975,.0018))
 tube(jug,glaze,[[-.092,.172,0],[-.154,.193,0],[-.18,.124,0],[-.152,.071,0],[-.097,.047,0]],.013)
 const hearts=[],petals=[]
 for(let i=0;i<9;i++){
  const a=i*2*PI/9
  hearts.push(new T.SphereGeometry(1,10,8).scale(.007,.007,.002).translate(0,.102,.103).rotateY(a))
  for(let j=0;j<6;j++){
   const b=j*PI/3
   petals.push(new T.SphereGeometry(1,10,8).scale(.004,.009,.0017)
    .rotateZ(-b).translate(0,.102+.017*cos(b),.1028-.0006*cos(b)).rotateY(a+.167*sin(b)))
  }
 }
 for(const [parts,m] of [[hearts,brass],[petals,cream]]){
  mesh(mergeGeometries(parts),m,zero,jug)
  for(const g of parts)g.dispose()
 }
 return jug
}

// The foreground objects share the physical hob with the espresso session.
export function melt(r){
 const {mesh,mat,group,rod,sphere,box,root,sound}=r
 root.position.set(2.74,.892,3)
 r.hide(r.scene.getObjectByName('Range utensils'))
 r.total=5
 const iron=cookware(mat,'iron'),brass=cookware(mat,'brass'),red=cookware(mat,'enamel')
 const cream=mat(0xffefd2,{roughness:.31})
 const oak=r.wood(0x935028),ash=r.wood(0xe1aa6c)
 const {lathe,ring,tube}=profiles(mesh,red)
 const contact=(p,w)=>{
   const m=new T.MeshBasicMaterial({color:0x100904,transparent:true,opacity:.37,depthWrite:false})
   const sh=mesh(new T.CircleGeometry(w,48).rotateX(-PI/2),m,[0,.0004,0],p)
   return sh
 }
 const lamp=group([.407,0,-.237])
 lathe(lamp,brass,[[0,0],[.074,0],[.071,.034],[.046,.044],[.046,.06],[0,.06]])
 const amber=mat(0xffae4e,{emissive:0xff9230,emissiveIntensity:.8,roughness:.15})
 lathe(lamp,amber,[[.043,.058],[.054,.09],[.04,.203]])
 lathe(lamp,iron,[[0,.197],[.058,.197],[.058,.211],[.031,.222],[.031,.24],[0,.24]])
 for(const s of [-1,1]){
  tube(lamp,brass,[[s*.058,.032,0],[s*.071,.109,0],[s*.066,.193,0],[s*.046,.207,0]],.006)
  tube(lamp,iron,[[s*.061,.188,0],[s*.069,.287,0],[s*.036,.324,0],[0,.332,0]],.003)
 }
 ring(lamp,brass,.055,.046,.003)
 contact(lamp,.078)
 const wick=r.light([.342,.192,-.167],.145,.94)
 r.light([-.25,.68,.354],.44,1.62)
 r.update(t=>{
  amber.emissiveIntensity=.84+.17*sin(t*4)+.11*sin(13*t)
  wick.intensity=.146+.018*amber.emissiveIntensity
 })
 // A three-ring plate and a slatted trivet.
 const rest=V(-.161,.023,-.015),flame=V(.198,.022,.01)
 const burner=group([flame.x,0,flame.z])
 const coals=mat(0x59291c,{emissive:0xff4f1c,emissiveIntensity:.65})
 rod(iron,zero,[0,.01,0],.157,.158,burner,56)
 for(const rad of [.079,.121,.149])ring(burner,coals,.01,rad,.004)
 for(let i=0;i<6;i++){
  const a=i*PI/3
  box(iron,[.124*cos(a),.016,.124*sin(a)],[.079,.012,.014],.003,burner).rotation.y=-a
 }
 const trivet=group([rest.x,0,rest.z])
 for(const s of [-1,1])box(oak,[s*.087,.005,0],[.022,.01,.256],.002,trivet)
 for(let i=-3;i<=3;i++)box(i%2?oak:ash,[0,.0165,.04*i],[.289,.013,.035],.003,trivet)
 const jug=paintedJug(r,[-.411,0,.177],cream,brass)
 contact(jug,.099)
 const pot=group(rest)
 lathe(pot,red,[[0,0],[.129,0],[.142,.004],[.148,.014],[.149,.144],[.151,.165],[.149,brim],[radius,brim]])
 lathe(pot,cream,[[radius,brim],[radius,.018],[.134,foot],[0,foot]])
 ring(pot,iron,brim,.147,.005)
 ring(pot,cream,.139,.149,.0016)
 ring(pot,cream,.133,.149,.001)
 box(iron,[.151,.113,0],[.014,.042,.063],.006,pot)
 for(const s of [-1,1]){
  sphere(brass,[.158,.114,s*.021],[.003,.006,.006],pot)
  sphere(iron,[.141,.114,s*.021],[.003,.005,.005],pot)
 }
 const grip=(m,x0,x1,a,b=a)=>rod(m,[x0,.096+.12*x0,0],[x1,.096+.12*x1,0],a,b,pot,32)
 grip(iron,.149,.223,.013)
 grip(brass,.211,.232,.019)
 grip(oak,.231,.37,.019,.024)
 for(const x of [.247,.255,.355,.361])grip(brass,x,x+.002,x<.3?.021:.0245)
 sphere(oak,[.37,.14,0],[.016,.024,.024],pot)
 const gripPt=[.29,.131,0]
 const at=(v,p)=>v.clone().add(V(...p))
 const press=group()
 lathe(press,ash,[[0,0],[.09,0],[.094,.004],[.094,.017],[.088,.023],[.027,.023],[.02,.039],[.014,.11],[.03,.131],[.029,.151],[.019,.16],[0,.16]])
 ring(press,brass,.037,.02,.003)
 ring(press,oak,.012,.094,.0016)
 // A continuous snow bank, compressed beneath the wooden press. Snow melts
 // first against the hot steel. The remaining islands dissolve from below.
 const geo=new T.PlaneGeometry(1,1,60,60),verts=geo.attributes.position
 const coords=[],tones=[]
 for(let i=0;i<verts.count;i++){
  const u=2*verts.getX(i),v=-2*verts.getY(i)
  const a=u*sqrt(1-v*v/2),b=v*sqrt(1-u*u/2),d=Math.hypot(a,b)
  const rough=.018*sin(a*6+b)*cos(b*8-a)+.004*sin(a*17-b*7)*sin(b*22)+.002*cos(i*31.17)
  const tone=.94+.07*cos(47.1*i)+rough
  coords.push([a,b,d,.158+(.111+rough)*(1-d**3),rough])
  tones.push(.8*tone,.91*tone,tone)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 const snow=mesh(geo,mat(0xffffff,{vertexColors:true,roughness:.9}),zero,pot)
 snow.frustumCulled=false
 function bank(pack,heat){
  snow.visible=heat<.95
  if(!snow.visible)return
  const shrink=1-.32*ease(heat,.71,.95)
  for(let i=0;i<verts.count;i++){
   const [a,b,d,h,rough]=coords[i]
   const dent=Math.min(h,.296-.119*pack)+ease(d,.669,.93)*Math.max(0,h-.296+.119*pack)
   const y=dent-heat*(.162+d*.047-rough*1.86)-.04*ease(heat,.76,.95)
   verts.setXYZ(i,radius*a*shrink,Math.max(foot,y),radius*b*shrink)
  }
  verts.needsUpdate=true
  geo.computeVertexNormals()
 }

 // Clip the water to a horizontal plane in world space, even in the tilted
 // pan. Integrating the volume left above the floor gives the jug's level.
 const shine=mat(0x91b5c7,{roughness:.16,metalness:.21,transparent:true,opacity:.68})
 const water=mesh(new T.PlaneGeometry(1,1,38,28),shine,zero,pot)
 water.frustumCulled=false
 const level=mesh(new T.RingGeometry(.00001,.094,48,15).rotateX(-PI/2),shine,[0,.017,0],jug)
 const pool=level.geometry.attributes.position
 const pos=water.geometry.attributes.position
 const bubbles=[]
 const pearl=mat(0xe6fcff,{roughness:.05,transparent:true,opacity:.74})
 for(let k=0;k<18;k++)bubbles.push(sphere(pearl,zero,[.003,.003,.003],pot))
 let heat=0,tilt=0,drained=0,flow=0,empty=false
 const mouth=V(-.368,.404,jug.position.z)
 const lip=V(-.15,brim,0),over=mouth.clone().sub(lip)
 const waterBase=()=>foot+.001+(full-foot-.001)*heat
 function surface(t){
  const slope=Math.tan(tilt)
  const base=Math.min(waterBase(),brim-radius*slope)
  const last=Math.min(radius,(base-foot)/(slope||.0001))
  const active=!empty&&heat>.011&&last>-.999*radius
  water.visible=active
  level.visible=drained>.001
  level.position.y=.017+.176*drained
  if(level.visible){
   for(let i=0;i<pool.count;i++){
    const d=Math.hypot(pool.getX(i)-.009,pool.getZ(i))
    const ripple=.00064*sin(232*d-13*t)+flow*.0025*sin(119*d-16*t)
    pool.setY(i,ripple+.004*ease(d,.082,.103))
   }
   pool.needsUpdate=true
   level.geometry.computeVertexNormals()
  }
  for(let k=0;k<bubbles.length;k++){
   const o=bubbles[k],u=(t*1.48+k*.317)%1,f=k*2.4+t*.66
   o.visible=active&&!tilt&&heat>.42&&heat<1
   if(o.visible){
    const d=.08+.042*cos(k*4.28)
    o.position.set(d*cos(f),base+.001,d*sin(f))
    o.scale.setScalar((.002+.001*(k%5))*sin(PI*u))
   }
  }
  if(!active)return
  const wave=(1-ease(tilt,0,.47))*(.001+.0013*sin(PI*heat))
  for(let i=0;i<=38;i++){
   const x=-radius+(last+radius)*i/38
   const span=sqrt(Math.max(0,radius*radius-x*x))
   for(let j=0;j<=28;j++){
    const z=(j/14-1)*span
    const y=base-x*slope+wave*(sin(43*x+17*z-6*t)+.45*cos(75*z+8*t))
    pos.setXYZ(39*j+i,x,Math.max(foot,y),z)
   }
  }
  pos.needsUpdate=true
  water.geometry.computeVertexNormals()
 }
 const outlet=0.034
 const stream=mat(0xa6deef,{roughness:.115,emissive:0x1b5266,emissiveIntensity:.48,transparent:true,opacity:.86})
 const thread=mesh(new T.CylinderGeometry(.010,.0073,1,12,22,true),stream)
 const glint=mesh(new T.CylinderGeometry(.00165,.001,1,7,22,true),pearl)
 glint.frustumCulled=false
 const streak=glint.geometry.attributes.position,basis=streak.array.slice()
 const rope=thread.geometry.attributes.position,pattern=rope.array.slice()
 thread.frustumCulled=false
 const splash=group(zero,jug)
 const ripples=[0,1,2].map(()=>ring(splash,pearl,0,.065,.0012))
 const flecks=Array.from({length:10},()=>sphere(pearl,zero,[.002,.004,.002],splash))
 const steam=[]
 for(let i=0;i<12;i++){
  const m=new T.MeshBasicMaterial({color:0xfff8ed,transparent:true,depthWrite:false,alphaMap:vapourMask(),side:T.DoubleSide})
  const o=mesh(new T.PlaneGeometry(1,1),m)
  steam.push(o)
 }
 r.update(t=>{
  coals.emissiveIntensity=1.08+.56*heat+.09*sin(t*8.3)
  surface(t)
  splash.visible=glint.visible=thread.visible=flow>.002&&r.layer.classList.contains('held')
  if(thread.visible){
   const end=level.position.y+.003
   for(let i=0;i<rope.count;i++){
    const u=.5-pattern[3*i+1],rad=flow*(1+.09*sin(t*22-11*u))
    rope.setXYZ(i,mouth.x-outlet*u+rad*pattern[3*i],mouth.y+(end-mouth.y)*u*u,mouth.z+pattern[3*i+2]*rad+.001*sin(t*27-14*u))
   }
   for(let i=0;i<streak.count;i++){
    const u=.5-basis[3*i+1],rad=flow*(1+.09*sin(t*22-11*u))
    streak.setXYZ(i,mouth.x-outlet*u+rad*(basis[3*i]-.004),mouth.y+(end-mouth.y)*u*u,mouth.z+rad*(basis[3*i+2]+.009-.003*u)+.001*sin(t*27-14*u))
   }
   streak.needsUpdate=true;glint.geometry.computeVertexNormals()
   rope.needsUpdate=true
   thread.geometry.computeVertexNormals()
   splash.position.set(.009,end,0)
   for(let i=0;i<3;i++)ripples[i].scale.setScalar((t*1.87+i/3)%1+.1)
   for(let i=0;i<flecks.length;i++){
    const q=(t*3.1+i*.38)%1
    flecks[i].position.set(.044*q*cos(2.4*i),.028*flow*sin(PI*q),.044*q*sin(2.4*i))
   }
  }
  for(let i=0;i<steam.length;i++){
   const q=steam[i],u=(t*(.44+.021*i)+i*.231)%1,atJug=i>6
   q.visible=atJug?drained>.03:heat>.34&&!empty
   if(!q.visible)continue
   const base=atJug?jug.position:pot.position
   q.position.copy(base)
   q.position.x+=.045*cos(i*2.4)+.024*sin(6*u+i)+u*u*.032
   q.position.z+=.048*sin(i*2.4)
   q.position.y+=(atJug?level.position.y:.176)+u*.21
   q.quaternion.copy(r.camera.quaternion)
   q.rotateZ(.42*cos(u*6.2+i))
   q.scale.set(.041+u*.112,.107+.177*u,1)
   q.material.opacity=(thread.visible?.10:.27)*sin(u*PI)*(atJug?drained:ease(heat,.34,.93)*(1-drained))
  }
 })
 const liquid=runoff(-.43)
 r.cleanup(()=>liquid.stop())
 function tip(a){
  tilt=a
  pot.rotation.z=a
  pot.position.copy(mouth).sub(lip.clone().applyQuaternion(pot.quaternion))
 }
 let following=false
 function pour(p){
  if(!following&&p>0){
   following=true
   r.view([-.387,.849,1.249],[-.26,.443,.16],51,root,1.22)
  }
  const stage=ease(p,.205,1)
  const begin=Math.atan((brim-full)/radius)
  tip(begin*ease(p,0,.205)+(1.557-begin)*(1-(1-stage)**2))
  let capacity=0,sum=0
  for(let i=0;i<60;i++){
   const u=(i+.5)/30-1,weight=sqrt(1-u*u)
   capacity+=weight*(full-foot)
   sum+=weight*Math.max(0,brim-foot-(u+1)*radius*Math.tan(tilt))
  }
  drained=1-Math.min(1,sum/capacity)
  flow=ease(p,.206,.306)*(1-.58*drained)*(1-ease(p,.849,.99))
  liquid.move(Math.max(0,(p-.1)/.9))
 }
 function tiltOver(){
  r.view([-.387,.701,1.138],[-.26,.366,.16],49,root,.39)
  r.tween(.4,null,()=>{
   r.step({mode:'pour',from:()=>pot.position.clone().add(V(...gripPt).applyQuaternion(pot.quaternion)),
    to:mouth.clone().add(V(...gripPt).sub(lip).applyAxisAngle(V(0,0,1),1.557)),
    seconds:2.52,hint:'Lift the handle to pour · or hold still',move:pour,pause:()=>liquid.stop(),done(){
    empty=true;drained=1;flow=0
    r.earn()
    sound('bowl',.6,{pan:-.43})
    r.hint('Enough water for the garden')
    r.view([-.387,.701,1.138],[-.26,.366,.16],49,root,.76)
    r.tween(.89,t=>{
     tip(1.557*(1-ease(t,0,.53)))
     const q=ease(t,.52,1)
     pot.position.lerp(flame,q)
     pot.position.y+=sin(PI*q)*.036
    },()=>{
     sound('enamel',.48)
     r.view([-.337,.506,.737],[-.356,.145,.151],39,root,.595)
     r.tween(.62,null,()=>r.linger('Visit the kitchen garden','garden'))
    })
   }})
  })
 }
 function lift(){
  r.view([-.209,.614,1.05],[-.019,.181,.013],44,root,.4)
  r.tween(.41,null,()=>{
   r.step({from:at(flame,gripPt),to:at(over,gripPt),seconds:1.15,hint:'Lift the handle until the rim is above the jug',move(p){
    pot.position.lerpVectors(flame,over,p)
    pot.position.y+=.081*sin(p*PI)
   },done:tiltOver})
  })
 }
 function warm(){
  let next=.18
  r.view([-.073,.61,.585],[.19,.121,.022],38,root,.423)
  r.tween(.44,null,()=>{
   r.step({mode:'hold',from:[flame.x,.169,flame.z],seconds:2.86,hint:'Warm the snow until the last ice slips under',move(p){
    heat=p;bank(1,p)
    if(p>next){sound(next<.2?'fire':'simmer',.52+p*.34);next+=.31}
   },done:lift})
  })
 }
 function seat(){
  r.step({from:at(rest,gripPt),to:at(flame,gripPt),surface:'hardwood',hint:'Draw the pan over the hot iron',seconds:1.03,fx:'enamel',move(p){
   pot.position.lerpVectors(rest,flame,p)
   pot.position.y+=.073*sin(p*PI)
  },done:warm})
 }
 r.view([-.197,.586,1.026],[-.016,.178,0],43,root,.001)
 r.step({from:at(rest,[0,.435,0]),to:at(rest,[0,.316,0]),surface:'snow',hint:'Press the fresh snow down into the pan',seconds:1.11,fx:'snow',move(p){
  press.position.copy(rest);press.position.y+=.296-.119*p
  bank(p,0)
 },done(){
   const start=press.position.clone(),end=V(-.096,0,-.28)
   r.tween(.72,p=>{
    // Clear both rims before lowering the press behind the trivet.
    press.position.lerpVectors(start,end,ease(p,.14,.712))
    press.position.y=.2+.087*ease(p,0,.238)-.287*ease(p,.666,1)
   },()=>{sound('wood',.42);seat()})
 }})
}
