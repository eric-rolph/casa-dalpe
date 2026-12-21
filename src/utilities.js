import * as T from 'three'
import {climate as patchClimate} from './life.js'
import {wetWood} from './exposure.js'

const {sin,cos,PI,abs,max,min}=Math, tau=2*PI
const v=(...a)=>new T.Vector3(...a), sat=x=>max(0,min(x,1))
const ease=x=>sat(x)**2*(3-2*sat(x))
const mix=(a,b,p)=>a+(b-a)*p
function borrow(r,src,parent,offset){
 const obj=r.group(offset,parent)
 for(const m of src.children){
  const copy=m.clone()
  copy.userData.borrowed=true
  obj.add(copy)
 }
 r.hide(src)
 return obj
}
function tube(r,m,pts,rad,parent){
 return r.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),24,rad,7,false),m,[0,0,0],parent)
}
function hoop(r,m,pos,rad,wire,parent,tilt=PI/2){
 const o=r.mesh(new T.TorusGeometry(rad,wire,8,36),m,pos,parent)
 o.rotation.x=tilt
 return o
}
// Emit by distance travelled. Stopping a stroke also stops its sound and spray.
function strokes(r,n,fx,emit){
 let last=0
 return p=>{
  if(p-last<1/n&&p<1)return
  if(p===last)return
  if(fx)r.sound(fx,.55)
  const count=Math.max(1,Math.ceil((p-last)*n))
  for(let i=1;i<=count;i++)emit?.(mix(last,p,i/count))
  last=p
 }
}
function scatter(r,parent,color,size,gravity){
 const obj=new T.Object3D(),count=96
 const flakes=new T.InstancedMesh(new T.IcosahedronGeometry(size,0),r.mat(color),count)
 flakes.frustumCulled=false;flakes.count=0;parent.add(flakes)
 r.cleanup(()=>flakes.dispose())
 const active=[]
 r.update((t,dt)=>{
  let j=0
  for(let i=active.length-1;i>=0;i--){
   const f=active[i]
   f.life-=dt
   if(f.life<=0){active.splice(i,1);continue}
   f.vel.y-=gravity*dt
   obj.position.copy(f.pos.addScaledVector(f.vel,dt))
   obj.scale.setScalar(min(1,f.life*6)*f.rad)
   obj.rotation.set(f.life*12,f.rad*11,0)
   obj.updateMatrix()
   flakes.setMatrixAt(j++,obj.matrix)
  }
  flakes.count=j
  if(j)flakes.instanceMatrix.needsUpdate=true
 })
 return (pos,n,speed=.65,bias=[0,0,0])=>{
  for(let i=0;i<n;i++){
   if(active.length>=count)active.shift()
   const a=Math.random()*tau,d=speed*(.2+Math.random()*.65)
   active.push({pos:v(...pos),vel:v(d*cos(a),speed*Math.random(),d*sin(a)).add(v(...bias)),life:.3+Math.random()*.46,rad:.3+Math.random()})
  }
 }
}

function solar(r){
 const {panel}=r.game.props,stand=r.group(panel.position.toArray())
 r.total=3
 r.view([1.18,1.44,2.64],[.08,0,0],44,stand)
 r.light([.5,.93,1.08],.54,2.5,stand)
 const frame=borrow(r,panel,stand,[0,0,0])
 frame.rotation.x=panel.rotation.x
 const brass=r.metal(0xd6a254),steel=r.metal(0x999d97),iron=r.metal(0x47433d)
 const wood=r.wood(0xb77b40)
 for(const x of [-1.04,1.04])for(const y of [-.674,.674])
  r.rod(brass,[x,y,.036],[x,y,.048],.012,.012,frame,8)
 // Sun-bleached needles and leaves collect against the lower rail.
 const debris=[],tints=[0xd58727,0xa14425,0x7c5725,0xccac44].map(c=>r.mat(c))
 for(let i=0;i<36;i++){
  const x=.86*sin(i*23.17),y=.591*cos(i*13.11)
  const leaf=r.group([x,y,.063+i*.00013],frame),m=tints[i%4]
  leaf.rotation.z=i*2.4
  r.sphere(m,[0,0,0],[.012+.019*(i%3),.064,.005],leaf)
  r.rod(wood,[0,-.088,.005],[0,.046,.005],.003,.0008,leaf)
  debris.push({leaf,x,y})
 }
 const broom=r.group([-.96,0,.07],frame)
 r.box(wood,[0,0,.069],[.074,1.23,.055],.011,broom)
 r.box(iron,[0,0,.016],[.038,1.21,.063],.006,broom)
 for(let k=-17;k<=17;k++)r.box(0x594035,[0,k*.035,.015],[.042,.03,.049],.004,broom)
 r.rod(steel,[0,0,.07],[-.18,-.1,.24],.025,.019,broom)
 r.rod(wood,[-.18,-.1,.24],[-.36,-.2,.412],.034,.031,broom)
 const crank=r.group([1.085,0,0],stand)
 r.rod(iron,[.72,0,0],[1.13,0,0],.038,.038,stand)
 r.rod(brass,[0,0,0],[0,.237,0],.027,.018,crank)
 r.rod(wood,[.005,.237,0],[.183,.237,0],.035,.029,crank)
 r.rod(brass,[.167,.237,0],[.19,.237,0],.032,.03,crank)
 const pin=r.group([1.11,-.133,.298],stand)
 r.rod(steel,[0,0,-.34],[0,0,0],.017,.017,pin)
 r.sphere(0xa04b27,[0,0,0],[.052,.052,.052],pin)
 r.box(iron,[1.106,-.096,0],[.06,.205,.085],.009,stand)
 const sound=strokes(r,7,null),goal=-.689+cos((r.state.day-8)*PI/16)*.25
 const start=goal<-.69?-.39:-1.01
 // Releasing the pawl lets the weighted glass lean onto its stop.
 r.step({parent:frame,from:[-.96,0,.13],to:[1.09,0,.13],hint:'Sweep the leaves off the glass',move(p){
  const x=broom.position.x=mix(-.96,1.135,p)
  sound(p)
  for(const d of debris){
   const t=max(0,x+.056-d.x),drop=max(x-1,0)+max(0,t-1.36)*.1
   d.leaf.position.set(d.x+t,d.y-.04*t,.069+abs(sin(t*19))*.03-21*drop**2)
   d.leaf.rotation.x=sin(t*22)*.37+drop*14
   d.leaf.visible=x<1.125
  }
 },done(){
  r.sound('metal',.46)
  r.tween(.35,u=>{
   broom.position.x=1.135+.8*u;broom.position.z=.07+.57*u
   frame.rotation.x=mix(panel.rotation.x,start,ease(u))
  },()=>{
   broom.visible=false
   const ratchet=strokes(r,7,'metal')
   r.step({parent:stand,mode:'turn',turns:.78,from:[1.125,0,0],hint:'Turn the crank to angle the panel',move(p){
    crank.rotation.x=p*4.9
    frame.rotation.x=mix(start,goal,p)
    ratchet(p)
   },done(){
    r.step({parent:stand,mode:'hold',seconds:.48,from:[1.11,-.133,.298],hint:'Press in the locking pin',move(p){pin.position.z=.298-.225*p},done(){
     r.sound('metal');r.finish()
    }})
   }})
  })
 }})
}

// The water and tin both sample the same valley panorama as the sky.
function wetSurface(material,uniforms,tin=false){
 material.customProgramCacheKey=()=>tin?'galvanized-tin':'spring-water'
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec3 wetPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
   'wetPoint=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  shader.fragmentShader='varying vec3 wetPoint; uniform float wetTime, wetNight, wave; uniform sampler2D valley; uniform vec2 impact;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 delta=wetPoint.xz-impact;
    float rad=length(delta),travel=rad*127.-wetTime*9.;
    float ring=wave*cos(travel)*exp(-rad*4.);
    vec2 wind=vec2(cos(39.*delta.y+wetTime*.83),sin(48.*delta.x+wetTime*1.07));
    vec3 eye=normalize(wetPoint-cameraPosition);
    vec3 wn=inverseTransformDirection(normal,viewMatrix);
    ${tin?'':'wn=normalize(wn+vec3(.028*wind.x,0.,.038*wind.y)+.099*ring*vec3(delta.x,0.,delta.y)/max(.006,rad));'}
    vec3 ray=reflect(eye,wn);
    float az=atan(ray.x,-ray.z);
    vec2 skyUV=vec2(1.-abs(mod(az/3.141593+.493,2.)-1.),clamp(.422+.67*asin(clamp(ray.y,-1.,1.)),.01,.99));
    vec3 reflection=pow(texture2D(valley,skyUV).rgb,vec3(2.2))*(1.-.85*wetNight);
    float edge=1.-abs(dot(eye,wn));
    ${tin?`
     float brushed=fract(sin(dot(floor(wetPoint.xy*vec2(620.,1320.)),vec2(12.31,78.01)))*1345.);
     outgoingLight=outgoingLight*(.91+.11*brushed)+reflection*(.16+.16*edge);
    `:`
     float glint=pow(max(0.,dot(ray,normalize(vec3(-.46,.55,-.7)))),96.);
     outgoingLight=mix(outgoingLight,reflection,.126+.57*edge*edge)+vec3(.87,.94,1.)*(glint*.42+.15*max(0.,ring))*(1.-.85*wetNight);
    `}
    #include <opaque_fragment>`)
 }
 return material
}

export function setupWater(props,scene){
 const base=new T.Group()
 base.name='Spring · brass valve and galvanized pail'
 base.position.set(-10,0,5);scene.add(base)
 const r={
  group(p,parent){const o=new T.Group();o.position.set(...p);parent.add(o);return o},
  mesh(geo,m,p,parent){
   const o=new T.Mesh(geo,m);o.position.set(...p);parent.add(o)
   o.castShadow=o.receiveShadow=true;return o
  },
  rod(m,a,b,ra,rb,parent,n=20){
   const start=v(...a),end=v(...b)
   const o=r.mesh(new T.CylinderGeometry(rb,ra,start.distanceTo(end),n),m,start.clone().lerp(end,.5).toArray(),parent)
   o.quaternion.setFromUnitVectors(v(0,1,0),end.sub(start).normalize());return o
  }
 }
 const uniforms={wetTime:{value:0},wetNight:{value:0},wave:{value:0},impact:{value:new T.Vector2(-10,5)},valley:{value:null}}
 const metal=(color,metalness=.34,roughness=.37)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const wheel=r.group([0,1.345,-.284],base)
 const red=metal(0xb33820,.12),brass=metal(0xd99e45),steel=metal(0xb9b7aa)
 props.valve.visible=false
 props.bucket.visible=false
 if(props.stream)props.stream.visible=false
 hoop(r,red,[0,0,0],.137,.019,wheel)
 for(let i=0;i<3;i++){
  const a=i*PI/3,x=.134*cos(a),z=.134*sin(a)
  r.rod(red,[-x,0,-z],[x,0,z],.009,.009,wheel)
 }
 r.rod(brass,[0,-.023,0],[0,.024,0],.031,.031,wheel,6)
 r.rod(brass,[.134,0,0],[.134,.073,0],.017,.014,wheel)
 r.mesh(new T.SphereGeometry(.027,16,12),red,[.134,.068,0],wheel)
 for(const h of [1.089,1.158])hoop(r,brass,[0,h,0],.052,.008,base)
 r.rod(metal(0x352218),[0,1.081,0],[0,1.086,0],.042,.042,base)
 for(let i=0;i<3;i++)hoop(r,brass,[0,1.21,-.14+i*.019],.052,.005,base,0)
 const pail=r.group([-.48,.539,.045],base)
 const wall=wetSurface(steel.clone(),uniforms,true);wall.side=T.DoubleSide
 r.mesh(new T.CylinderGeometry(.202,.172,.329,48,1,true),wall,[0,.165,0],pail)
 r.rod(steel,[0,0,0],[0,.014,0],.175,.175,pail,32)
 for(const h of [.015,.049,.304,.329])hoop(r,steel,[0,h,0],.173+.09*h,.008,pail)
 for(const x of [-.2,.2])r.rod(brass,[x,.295,0],[x*1.086,.295,0],.017,.017,pail)
 const bail=r.group([0,.295,0],pail)
 bail.name='Folding bail'
 tube(r,steel,[[-.213,0,0],[-.176,.13,0],[0,.214,0],[.176,.13,0],[.213,0,0]],.008,bail)
 const grip=metal(0x986337,0,.79)
 r.rod(grip,[-.086,.21,0],[.086,.21,0],.021,.021,bail)
 for(const s of [-1,1]){
  r.rod(brass,[.077*s,.21,0],[.089*s,.21,0],.022,.022,bail)
  r.rod(steel,[s*.19,.249,0],[s*.202,.309,0],.018,.018,pail)
 }
 const seam=.67
 const side=(h,off=0)=>[(.173+.09*h+off)*sin(seam),h,(.173+.09*h+off)*cos(seam)]
 r.rod(steel,side(.015),side(.328),.004,.004,pail)
 for(let j=0;j<6;j++)r.mesh(new T.SphereGeometry(.006,8,6),brass,side(.067+.041*j,.003),pail)
 const water=wetSurface(metal(0x4a9298,.08,.16),uniforms)
 const surface=r.mesh(new T.CircleGeometry(.171,48).rotateX(-PI/2),water,[0,.02,0],pail)
 surface.name='Spring water'
 const bath=r.mesh(new T.PlaneGeometry(1.531,.598).rotateX(-PI/2),water,[0,.536,0],base)
 bath.castShadow=surface.castShadow=false
 const kit=props.spring={pail,wheel,uniforms,active:false,splash:false}
 function reset(full){
  pail.position.set(full?.292:-.48,.536,full?.071:.045)
  bail.rotation.x=full?1.43:0
  surface.position.y=full?.318:.02
  surface.scale.setScalar(full?1.173:1)
  wheel.rotation.y=0
 }
 reset(false)
 let started=-10,last
 return (state,t)=>{
  uniforms.valley.value??=scene.children.find(o=>o.material?.uniforms?.art)?.material.uniforms.art.value
  uniforms.wetTime.value=t;uniforms.wetNight.value=state.hour===3?1:0
  if(kit.active){last=undefined;return}
  const full=state.water===state.day
  if(last!==full){reset(full);last=full}
  if(kit.splash){kit.splash=false;started=t}
  uniforms.impact.value.set(-10+pail.position.x,5+pail.position.z)
  uniforms.wave.value=Math.exp(-1.35*(t-started))
 }
}

function pipe(r){
 const {spring}=r.game.props,{wheel,uniforms}=spring
 const base=r.group([-10,0,5])
 r.total=3
 r.view([.69,1.94,1.27],[-.087,.954,-.037],43,base)
 r.light([-.25,1.32,.41],.34,1.75,base)
 spring.active=true
 r.cleanup(()=>{spring.active=false;wheel.rotation.y=0})
 const pail=spring.pail.clone()
 pail.traverse(o=>{if(o.isMesh)o.userData.borrowed=true})
 base.add(pail);r.hide(spring.pail)
 const bail=pail.getObjectByName('Folding bail'),surface=pail.getObjectByName('Spring water')
 surface.position.y=.02;surface.scale.setScalar(1)
 const water=r.mat(0x56baca,{roughness:.14,metalness:.08})
 const stream=r.rod(water,[0,-.5,0],[0,.5,0],.013,.024,base)
 const rings=Array.from({length:3},()=>hoop(r,0xc4eeec,[0,0,0],.133,.003,base))
 const beads=Array.from({length:15},()=>r.sphere(water,[0,0,0],[.006,.009,.006],base))
 let flow=0,height=0,last=-1
 stream.visible=false
 r.update(t=>{
  const y=.56+height*.294,run=1.089-y
  stream.visible=flow>.01
  stream.position.set(0,y+run/2,0);stream.scale.set(flow,run,flow)
  surface.position.y=y-.536;surface.scale.setScalar(1+.173*height)
  uniforms.impact.value.set(-10+pail.position.x,5+pail.position.z)
  uniforms.wave.value=flow
  if(flow>.05&&t-last>.38){last=t;r.sound('water',.36+.49*flow)}
  rings.forEach((o,i)=>{
   o.visible=flow>.04
   const p=(t*1.86+i/3)%1
   o.position.y=y+.002;o.scale.set(p,p,1-p)
  })
  beads.forEach((o,i)=>{
   const p=(i/15+3.5*t)%1
   o.visible=flow>.04
   o.position.set(.126*p*cos(i*2.4),y+flow*.062*sin(PI*p),.126*p*sin(i*2.4))
  })
 })
 r.step({parent:base,from:[-.48,1.044,.045],to:[0,1.044,0],hint:'Slide the pail under the spout',move(p){
  pail.position.set(-.48*(1-p),.536+.044*sin(PI*p),.045*(1-p))
  bail.rotation.x=ease(p/.72)*1.43
 },done(){
  r.sound('metal',.42)
  r.step({parent:base,mode:'turn',turns:.8,from:[0,1.36,-.284],hint:'Turn the red wheel to draw spring water',move(p){
   wheel.rotation.y=-5*p
   flow=ease(p*2);height=.22*p*p
  },done(){
   r.tween(.83,u=>{height=.22+.7*u},()=>{
    r.step({parent:base,from:[0,1.36,-.284],mode:'turn',turns:.48,hint:'Turn the valve shut',move(p){
     wheel.rotation.y=-5+5*p;flow=1-ease(p);height=.92+.08*p
    },done(){
     r.sound('metal',.57)
     r.tween(.43,u=>{
      pail.position.set(.292*ease(u),.536,.071*ease(u))
      uniforms.wave.value=sin(PI*u/2)
     },()=>{spring.splash=true;r.finish()})
    }})
   })
  }})
 }})
}

function fire(r){
 const {door,stoveBody}=r.game.props
 const hearth=r.group([2.72,.56,3.35]),hinge=r.group([-.326,0,.015],hearth)
 r.hide(stoveBody)
 borrow(r,door,hinge,[-2.394,-.56,-3.365])
 r.total=3
 r.view([.284,.31,1.26],[-.017,-.036,.102],43,hearth)
 const iron=r.metal(0x373932),brass=r.metal(0xbe833f),soot=r.mat(0x211917)
 const bark=r.wood(0x764229),grain=r.wood(0xd39b5d)
 r.light([.12,.46,.52],.36,1.8,hearth)
 const glow=r.light([0,-.048,-.04],.092,1.26,hearth)
 glow.color.setHex(0xff611b)
 // Rebuild the range's shell around an open, refractory-lined firebox.
 for(const s of [-1,1]){
  for(const z of [-.617,-.083])r.rod(iron,[.02+.43*s,-.559,z],[.02+.43*s,-.272,z],.043,.043,hearth)
  r.box(iron,[.01+s*.413,-.014,-.35],[.184+s*.02,.59,.695],.013,hearth)
  r.box(iron,[0,s*.239-.009,-.35],[.669,.119,.695],.008,hearth)
  r.rod(brass,[-.329,.136*s-.035,.017],[-.329,.136*s+.035,.017],.022,.022,hearth)
 }
 r.box(soot,[0,0,-.595],[.685,.414,.152],.008,hearth)
 r.box(0x181714,[.02,.302,-.35],[1.12,.06,.756],.012,hearth)
 for(let i=-5;i<=5;i++)r.rod(iron,[i*.053,-.123,-.431],[i*.053,-.123,-.012],.009,.009,hearth)
 r.rod(brass,[.604,0,.036],[.604,0,.121],.014,.014,hinge)
 r.rod(bark,[.59,0,.121],[.736,0,.121],.022,.028,hinge)
 const coal=r.mat(0x4c2413,{emissive:0xff5413,emissiveIntensity:.65})
 for(let i=0;i<47;i++){
  const o=r.mesh(new T.DodecahedronGeometry(.022+.016*abs(sin(i*24))),i%3?soot:coal,[.243*sin(i*5),-.107,-.203+.145*cos(i*2.43)],hearth)
  o.scale.y=.73
 }
 const log=r.group([.216,-.214,.356],hearth),stored=r.state.wood>0
 const billet=(x,y,rad)=>{
  r.rod(bark,[x,y,-.156],[x,y,.153],rad,rad,log,13)
  r.rod(grain,[x,y,.153],[x,y,.155],rad*.91,rad*.91,log,13)
  for(let k=1;k<4;k++)hoop(r,bark,[x,y,.155],rad*.23*k,.0012,log,0)
  for(let k=0;k<13;k++){
   const u=x+cos(k*2.4)*rad,z=y+sin(k*2.4)*rad
   r.rod(k%4?bark:grain,[u,z,-.154],[u,z,.149],.002,.005,log,5)
  }
 }
 if(stored)billet(0,0,.071)
 else for(const [x,y] of [[-.04,-.022],[.027,-.024],[0,.033]])billet(x,y,.031)
 log.rotation.y=-1.06
 const flames=[],embers=scatter(r,hearth,0xffb842,.005,-.34)
 const profile=[[.002,0],[.026,.021],[.02,.057],[.008,.084],[.001,.126]].map(p=>new T.Vector2(...p))
 for(let i=0;i<13;i++){
  const m=new T.MeshBasicMaterial({color:[0xffab20,0xff5c08,0xffdc72][i%3]})
  flames.push(r.mesh(new T.LatheGeometry(profile,12),m,[.09*sin(i*7),-.069,-.195+.132*cos(2.4*i)],hearth))
 }
 let heat=.17
 r.update(t=>{
  glow.intensity=(.76+.16*sin(t*14)+.08*cos(23*t))*heat*.34
  coal.emissiveIntensity=.6+heat
  flames.forEach((o,i)=>{
   o.scale.set(.6+heat*.32,heat*(1+.26*sin(12*t+i)+.23*cos(t*19+i*1.4)),.84)
   o.rotation.z=sin(7*t+i)*.22
  })
 })
 const pull=a=>[.664*cos(a)-.121*sin(a)-.326,0,.015+.664*sin(a)+.121*cos(a)]
 r.step({parent:hearth,from:pull(0),to:pull(1.31),hint:'Swing open the iron door',fx:'metal',move(p){hinge.rotation.y=-1.31*p},done(){
  r.step({parent:hearth,from:[.216,-.214,.356],to:[0,-.035,-.19],hint:stored?'Slide a split log over the embers':'Lay dry kindling on the coals',move(p){
   const u=ease((p-.29)/.71)
   log.rotation.y=-1.06*(1-ease(p/.51))
   log.position.set(.216*(1-ease(p/.61)),-.214+.208*ease(p/.43)-.035*u,.356-.574*u)
  },done(){
   r.sound('wood');r.sound('fire');embers([0,-.018,-.094],17,.38)
   const fan=strokes(r,5,'fire',()=>embers([.014,-.013,-.106],7,.26))
   r.step({parent:hearth,from:[0,0,-.07],mode:'hold',seconds:1.04,hint:'Blow gently until the wood catches',move(p){heat=.17+1.05*p;fan(p)},done(){
    r.tween(.62,u=>{hinge.rotation.y=-1.31*(1-ease((u-.27)/.73))},()=>{
     r.sound('metal');r.finish()
    })
   }})
  }})
 }})
}

function barrow(r){
 const {cart}=r.game.props
 r.hide(cart);r.total=3
 const origin=v(-1.24,.233,4.79),lane=r.group(cart.localToWorld(origin.clone()))
 lane.rotation.y=cart.rotation.y
 const axle=r.group([0,0,0],lane),bed=r.group([0,0,0],axle),wheel=r.group([0,0,0],axle)
 const stones=[],stoneColors=[0x555353,0x57595c,0x4b4845,0x666666,0x807b75]
 const wheelColors=[0x181714,0x9d4526]
 const dust=scatter(r,lane,0xb1a485,.019,3.5)
 // Keep the stock wheel and frame. The gravel leaves the bed as individual stones.
 for(const m of cart.children){
  const hex=m.material.color.getHex()
  if(!stoneColors.includes(hex)){
   const copy=m.clone();copy.position.sub(origin);copy.userData.borrowed=true
   ;(wheelColors.includes(hex)?wheel:bed).add(copy)
   continue
  }
  const attr=m.geometry.attributes.position
  const material=m.material.clone()
  for(let i=0;i<attr.count;i+=108){
   const box=new T.Box3()
   for(let j=0;j<108;j++)box.expandByPoint(v().fromBufferAttribute(attr,i+j))
   const pos=box.getCenter(v()).sub(origin),rad=box.getSize(v()).x*.5
   const stone=r.mesh(new T.DodecahedronGeometry(rad),material,pos,axle)
   stone.rotation.set(i,i/7,0)
   const q=stones.length,a=2.4*q,d=.044*Math.sqrt(q)
   stones.push({stone,pos,rest:v(.91*d*cos(a),-.179+rad+.236*(1-d/.424),-.949+d*sin(a))})
  }
 }
 const metal=r.metal(0x958c78),grip=r.wood(0x693619)
 for(const s of [-1,1]){
  r.rod(metal,[.051*s,0,0],[.126*s,0,0],.049,.031,wheel,6)
  for(let j=0;j<6;j++){
   const a=j*PI/3
   r.rod(metal,[.052*s,.057*cos(a),.057*sin(a)],[.058*s,.142*cos(a),.142*sin(a)],.008,.006,wheel)
  }
  r.rod(grip,[s*.307,.442,1.46],[s*.348,.528,1.734],.043,.042,bed)
  r.rod(metal,[s*.306,.441,1.454],[s*.31,.447,1.475],.045,.045,bed)
 }
 const plank=r.wood(0xa27e55),iron=r.metal(0x4c4842)
 for(let j=-2;j<=2;j++)r.box(plank,[0,-.206,-1.92+.217*j],[1.24,.054,.214],.007,lane)
 for(const s of [-1,1]){
  r.box(plank,[s*.59,-.137,-1.92],[.06,.106,1.09],.005,lane)
  for(const z of [-1.45,-2.38])r.rod(iron,[s*.59,-.114,z],[s*.59,-.079,z],.012,.012,lane)
 }
 r.box(plank,[0,-.134,-2.433],[1.12,.119,.062],.007,lane)
 r.view([3.063,1.852,1.69],[0,.428,-.05],51,lane)
 r.light([.7,1.26,.36],1,3.5,lane)
 const pose=(a,d)=>{
  axle.position.z=-d;wheel.rotation.x=-d/.233;bed.rotation.x=-a
  for(const {stone,pos,rest} of stones){
   const p=ease((a-.63-pos.z*.38)/.54)
   const lip=v(pos.x,.684,-.117)
   const pivot=stone.position.copy(pos).lerp(lip,ease(p*1.9)).applyAxisAngle(v(1,0,0),-a)
   const u=sat((p-.48)/.52)
   pivot.lerp(rest,u);pivot.y+=u*(1-u)*.38
   stone.rotation.x=-a-u*4
  }
 }
 const travel=strokes(r,8,'gravel',p=>dust([0,-.2,-p],4,.33))
 const drop=strokes(r,9,'stone',()=>dust([0,-.106,-1.82],10,.83))
 r.step({parent:lane,from:[.33,.51,1.653],to:[.33,.923,1.493],hint:'Lift the handles clear of the ground',fx:'wood',move(p){pose(p*.255,0)},done(){
  r.step({parent:lane,from:[.33,.923,1.493],to:[.33,.923,.513],hint:'Wheel the gravel to the mixing boards',move(p){
   travel(p);pose(.255+sin(16*p)*.012, .98*p)
  },done(){
   r.step({parent:lane,from:[.33,.923,.513],to:[.33,1.621,-1.548],hint:'Tip the load onto the boards',move(p){
    pose(.255+1.29*p,.98);drop(sat((p-.35)/.65))
   },done(){
    r.tween(.59,u=>{bed.rotation.x=-1.545+1.33*ease(u)},()=>r.finish())
   }})
  }})
 }})
}

function snow(r){
 const {snowCap}=r.game.props
 r.hide(snowCap);r.total=3
 const tent=r.group([6,0,1]),a0=PI/8
 const sweepAngle=.428
 const snowbank=snowCap.children[0],geo=snowbank.geometry.clone()
 const attr=geo.attributes.position
 const powder=r.mesh(geo,snowbank.material.clone())
 const triangles=[]
 for(let i=0;i<attr.count;i+=3){
  const x=attr.getX(i)-6,z=attr.getZ(i)-1
  const a=(Math.atan2(x,z)+tau)%tau
  const sector=Math.floor((a-a0+.001)/sweepAngle)
  const row=sat((3.79-attr.getY(i))/2.53)
  const score=sector>=0&&sector<3?sector+row:3+row
  triangles.push({i,score})
 }
 triangles.sort((a,b)=>a.score-b.score)
 geo.setIndex(triangles.flatMap(({i})=>[i,i+1,i+2]))
 function clear(p){
  let lo=0,hi=triangles.length
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(triangles[mid].score<p)lo=mid+1
   else hi=mid
  }
  geo.setDrawRange(lo*3,(triangles.length-lo)*3)
 }
 const broom=r.group([0,0,0],tent)
 const wood=r.wood(0xab7043),brass=r.metal(0xc79951),twine=r.mat(0xbca373)
 const fiber=[0xcd9844,0xdfb56a,0x8e6238].map(c=>r.mat(c))
 r.box(wood,[0,.126,0],[.916,.081,.092],.021,broom)
 for(let i=-23;i<=23;i++){
  const x=.0191*i
  r.rod(fiber[(23+i)%3],[x,.103,0],[x*1.075,-.025+.008*cos(i),.051],.011,.018,broom,7)
 }
 r.rod(wood,[0,.132,0],[0,.57,1.92],.032,.024,broom)
 r.rod(brass,[0,.127,0],[0,.181,.213],.046,.037,broom)
 for(let i=0;i<8;i++)r.rod(twine,[0,.39+.003*i,1.13+.013*i],[0,.393+.003*i,1.143+.013*i],.031,.031,broom)
 const spray=scatter(r,tent,0xf6faff,.043,4.6)
 const center=a0+1.5*sweepAngle
 r.view([sin(center)*4.78,4.18,cos(center)*4.78],[sin(center)*1.52,2.25,cos(center)*1.52],56,tent)
 r.light([2.76,3.16,2.04],.81,3.65,tent)
 const point=(a,p)=>{
  const d=.087+.045*sin(5*a+1)+.021*sin(9*a)+.011*sin(19*a+.4)
  const lay=.044+p*(.014+1.35*d)
  const radius=p*2.345+lay*.53
  return [sin(a)*radius,3.73-2.51*p+lay,cos(a)*radius]
 }
 function place(a,p,lift=0){
  broom.position.set(...point(a,p))
  broom.position.y+=lift
  broom.rotation.set(.76,a,0,'YXZ')
 }
 function sweep(i){
  const angle=a0+sweepAngle*(i+.5)
  let furthest=0
  const stroke=strokes(r,9,null,p=>{
   for(let j=-3;j<=3;j++){
    const a=angle+j*.054
    spray(point(a,p),2,.54,[.55*sin(a),-.21,.55*cos(a)])
   }
  })
  r.step({parent:tent,from:point(angle,.17),to:point(angle,.985),hint:['Brush down the left seam','Sweep the middle panel','Clear the last ridge of snow'][i],move(p){
   furthest=max(furthest,p)
   place(angle,.17+.875*p)
   if(p>0)stroke(.17+.846*p)
   if(furthest>0)clear(i+min(1,.126+furthest*.89))
  },done(){
   r.sound('snow')
   spray(point(angle,1),32,1.06,[.65*sin(angle),-.3,.65*cos(angle)])
   if(i<2)r.tween(.36,u=>{
    place(angle+sweepAngle*ease(u),1.045-.875*ease(u),.37*sin(PI*u))
   },()=>sweep(i+1))
   else r.tween(.61,u=>{
    place(angle,1.045+.36*u,.22*u)
    clear(3+u*1.02)
   },()=>r.finish())
  }})
 }
 sweep(0)
}

function wicker(r,p){
 const basket=r.group(p)
 const cane=r.wood(0xd69d58),oak=r.wood(0x92552e),lining=r.mat(0x583b23,{side:T.DoubleSide})
 r.mesh(new T.CylinderGeometry(.214,.161,.231,32,1,true),lining,[0,.117,0],basket)
 r.rod(oak,[0,0,0],[0,.023,0],.16,.165,basket,32)
 const strips=[oak,cane,r.wood(0xc18b50),r.wood(0xe5bd77)]
 if(patchClimate(r.state).rain)wetWood(strips,p.y)
 for(let j=0;j<11;j++){
  const z=(j-5)*.027,d=Math.sqrt(.158**2-z*z)
  r.rod(strips[1+j%2],[-d,.021,z],[d,.021,z],.008,.008,basket,6)
 }
 for(let i=0;i<16;i++){
  const points=[]
  for(let j=0;j<96;j++){
   const a=j*tau/96,radius=.165+.00343*i+.0046*cos(12*a+PI*i)
   points.push(v(radius*cos(a),.012+i*.0146+.0022*sin(a*4+i*.26),radius*sin(a)))
  }
  const braid=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),96,.008,6,true)
  const uv=braid.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*3.3,uv.getY(j)*.135+i*.051)
  r.mesh(braid,strips[i%5===0?0:1+(i*i+i)%3],[0,0,0],basket)
 }
 for(let i=0;i<24;i++){
  const a=i*tau/24
  r.rod(cane,[.172*cos(a),.003,.172*sin(a)],[.224*cos(a),.233,.224*sin(a)],.006,.009,basket,6)
 }
 hoop(r,cane,[0,.236,0],.221,.014,basket)
 tube(r,oak,[[-.221,.237,0],[-.183,.37,-.12],[0,.417,-.163],[.183,.37,-.12],[.221,.237,0]],.014,basket)
 for(const s of [-1,1])for(let j=0;j<6;j++){
  const t=.009+j*.0055
  const wrap=hoop(r,j%3?strips[3]:cane,[s*(.221-t*.19),.237+t,-t*.94],.0146,.003,basket,PI/2-.74)
  wrap.rotation.z=.14*s
 }
 return basket
}

// Camp batches each material in planting order. Separate complete plants at
// those boundaries, keeping their precise placement, cap shape and season.
function shoots(r,patch,pos,kind,season){
 const fungi=kind===0, fans=fungi&&(season===1||/dryad/i.test(r.title))
 const src=fungi?patch.seasonal[season]:patch.fruits[kind]
 const foliage=kind===3&&patch.berries?.find(b=>b.crop===src)?.plant
 if(foliage)r.hide(foliage)
 r.hide(src)
 const group=[],n=fans?4:6
 const parts=foliage?[...src.children,...foliage.children]:src.children
 for(let i=0;i<n;i++){
  const angle=i*2.4,x=pos.x+cos(angle)*(.124+i*.042),z=pos.z+sin(angle)*(.129+i*.042)
  const base=v(x,r.ground(x,z),z)
  const g=r.group(base),shoot=kind===3?r.group(base):null
  for(const m of parts){
   const a=m.geometry.attributes, count=a.position.count/n
   const geo=new T.BufferGeometry()
   for(const [name,buffer] of Object.entries(a)){
    const size=buffer.itemSize,off=count*i*size
    geo.setAttribute(name,new T.BufferAttribute(buffer.array.slice(off,off+size*count),size))
   }
   const mat=m.material.clone()
   if(kind===3)mat.onBeforeCompile=m.material.onBeforeCompile
   // The seasonal leaves and canes are batched in the same order as the
   // fruit. Give each its own pivot at the soil so only this shoot springs.
   if(shoot&&(m.parent===foliage||mat.color.getHex()===0x6b882b)){
    r.mesh(geo.translate(-base.x,-base.y,-base.z),mat,[0,0,0],shoot)
    continue
   }
    if(fungi&&patchClimate(r.state).rain){
     mat.color.multiplyScalar(.68)
     mat.roughness=.32
    }
   // Bare woody shoots stay rooted. The mushroom logs live outside this batch.
   const stem=mat.color.getHex()===0x6b882b&&kind!==2
   if(stem)r.mesh(geo,mat)
   else {
    geo.translate(-base.x,-base.y,-base.z)
    const mesh=r.mesh(geo,mat,[0,0,0],g)
    const title=r.title
    if(kind===3&&/blackberr|sloe|juniper|bilberr|elderberr/i.test(title))mat.color.setHex(0x46365d)
    if(kind===1&&mat.vertexColors&&/plum/i.test(title))mat.color.setHex(0x703760)
    if(kind===1&&mat.vertexColors&&/apple/i.test(title))mat.color.setHex(0xbb4628)
    if(kind===2&&/violet/i.test(title)&&mat.color.getHex()===0xffeec7)mat.color.setHex(0x9868b1)
    if(kind===2&&/primrose|dandelion/i.test(title)&&mat.color.getHex()===0xffeec7)mat.color.setHex(0xf6bc34)
    if(fungi&&/chanterelle/i.test(title)&&mat.color.getHex()!==0xe7c18c)mat.color.setHex(0xe6a532)
    mesh.receiveShadow=true
   }
  }
  const bounds=new T.Box3().setFromObject(g)
  const grip=src.userData.grips?.[i]?.clone()??bounds.getCenter(v())
  if(fungi||kind===2)grip.y+=.037
  if(kind===2)grip.y=base.y+.124
  for(const o of g.children)o.position.copy(base).sub(grip)
  g.position.copy(grip)
  group.push({g,base,grip,shoot,id:i})
 }
 return group
}

function shears(r){
 const tool=r.group(),steel=r.metal(0xc4c4b1),handle=r.wood(0x9a3417)
 const arms=[-1,1].map(s=>{
  const pivot=r.group([0,0,0],tool)
  r.rod(steel,[-.165,s*.005,0],[.07,s*.005,0],.002,.014,pivot,5)
  r.rod(handle,[.05,s*.005,0],[.204,s*.005,s*.031],.014,.021,pivot)
  return pivot
 })
 r.rod(r.metal(0xd7a348),[0,-.019,0],[0,.022,0],.012,.012,tool,6)
 tool.close=p=>arms.forEach((o,i)=>{o.rotation.y=(i?1:-1)*(.52-.55*ease(p))})
 return tool
}

// Separate the fruit from a plucked cluster as it falls. Sample the turned
// skins against the wicker floor and earlier fruit, keeping their world size.
function berryPacking(r,basket,count){
 const heights=new Float32Array(48*48).fill(.029)
 let number=0
 return g=>{
  const parts=[...g.children],pieces=[]
  const point=v(),cell=p=>Math.round(p.x*125)+24+48*(Math.round(p.z*125)+24)
  for(let i=0;i<count;i++){
   const berry=r.group([0,0,0],g),bounds=new T.Box3()
   for(const src of parts){
    const geo=new T.BufferGeometry()
    for(const [name,a] of Object.entries(src.geometry.attributes)){
     const size=a.array.length/count
     geo.setAttribute(name,new T.BufferAttribute(a.array.slice(i*size,(i+1)*size),a.itemSize))
    }
    geo.translate(...src.position.toArray())
    geo.computeBoundingBox()
    bounds.union(geo.boundingBox)
    r.mesh(geo,src.material,[0,0,0],berry)
   }
   const start=bounds.getCenter(v()),n=number++,a=n*2.4
   const tilt=new T.Quaternion().setFromEuler(new T.Euler(1.22*sin(a+.5),a,.88*cos(a),'YXZ'))
   const end=v(0,Infinity,0)
   const samples=[]
   for(const mesh of berry.children){
    mesh.position.copy(start).negate()
    const pos=mesh.geometry.attributes.position
    for(let j=0;j<pos.count;j++){
     point.fromBufferAttribute(pos,j).sub(start).applyQuaternion(tilt)
     samples.push(cell(point),point.y)
    }
   }
   // Roll to the lowest of several positions inside the basket, preserving
   // a slight mound in the middle while avoiding towers of touching fruit.
   let offset=0
   for(let k=0;k<26;k++){
    const d=14*Math.sqrt((k*5%26+.5)/26)
    const x=Math.round(d*cos(a+k*2.4)),z=Math.round(d*sin(a+k*2.4))
    const delta=x+48*z
    let y=0
    for(let j=0;j<samples.length;j+=2)y=max(y,heights[samples[j]+delta]-samples[j+1])
    if(y<end.y){end.set(x/125,y,z/125);offset=delta}
   }
   for(let j=0;j<samples.length;j+=2){
    const k=samples[j]+offset
    heights[k]=max(heights[k],end.y+samples[j+1])
   }
   berry.position.copy(start)
   pieces.push({berry,start,end,tilt})
  }
  for(const src of parts){src.removeFromParent();src.geometry.dispose()}
  return {target:basket.position,rotation:basket.quaternion,settle(p){
   const u=ease((p-.44)/.5)
   for(const {berry,start,end,tilt} of pieces){
    berry.position.lerpVectors(start,end,u)
    berry.quaternion.identity().slerp(tilt,u)
   }
  }}
 }
}

function berrySweep(r,ripe,pack,front,specks){
 const {layer}=r,total=r.total=ripe.length
 const header=layer.querySelector('small'),track=layer.querySelector('.track b')
 const hint=matchMedia('(pointer:coarse)').matches?'Sweep a finger over the berries':'Sweep across the ripe clusters · or hold Space'
 const first=document.createElement('i')
 first.className='firstFruit';layer.append(first)
 const radius=()=>max(24,.072*min(innerHeight,innerWidth/1.47))
 const remaining=new Set(ripe)
 let picked=0,landed=0,clock=0,nextPop=0,previous=null,key=null,nextKey=0
 function progress(){
  header.textContent='Beech trail   /   '+picked+' OF '+total
  track.style.width=(picked/total*100)+'%'
 }
 progress()
 r.hint(hint)
 layer.dataset.mode='sweep'
 layer.dataset.step=1
 function project({grip}){
  const p=grip.clone().project(r.camera)
  const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2
  return {x,y,z:p.z,raw:[Math.round(x),Math.round(y)]}
 }
 r.berryReport=()=>{
  const choices=Array.from(remaining,b=>({id:b.id,from:project(b),label:r.title}))
  return {mode:'sweep',step:1,ready:remaining.size>0,hint,total,picked,landed,phase:picked/total,
   choices,from:choices[0]?.from,to:null,radius:radius()}
 }
 function pluck(b,dx=0){
  // Reserve the basket slot at contact, even if the previous fruit is airborne.
  if(!remaining.delete(b))return
  const {shoot,grip,base,g,id}=b,index=picked++
  const {target,rotation,settle}=pack(g,index)
  progress()
  if(!remaining.size)r.earn()
  const pan=T.MathUtils.clamp(project(b).x/innerWidth*2-1,-1,1)
  const side=Math.sign(dx)||(id%2?1:-1)
  const bend=.11+.025*cos(2.4*id),lift=.34+.044*sin(4*id)
  const wait=max(0,nextPop-clock),pull=.071,flight=.49+.042*cos(id*2.4)
  const duration=wait+pull+flight+.135
  nextPop=clock+wait+.058
  const stem=grip.clone().sub(base)
  const launch=stem.clone().applyAxisAngle(front,-side*bend).add(base)
  let released=false,hit=false
  r.tween(duration,u=>{
   const t=u*duration-wait
   if(t<0)return
   const time=t-pull
   const flex=time<0?ease(t/pull):Math.exp(-8*time)*cos(28*time)
   shoot.quaternion.setFromAxisAngle(front,-side*bend*flex)
   if(time<0){
    g.position.copy(stem).applyQuaternion(shoot.quaternion).add(base)
    return
   }
   if(!released){
    released=true
    specks(launch.toArray(),5,.33)
    r.sound('leaves',.49,{pan})
    r.sound('tooth',.41+.09*cos(id*4),{pan})
   }
   // Ease over the wicker lip, drop vertically and settle with one soft bounce.
   const p=sat(time/flight),bounce=sat((time-flight)/.135),arc=4*p*(1-p)
   const travel=1-(1-p)**2
   g.position.lerpVectors(launch,target,travel).addScaledVector(front,arc*(.094+.035*sin(id)))
   g.position.y=mix(launch.y,target.y,p)+lift*arc+.021*sin(PI*bounce)*(1-bounce)
   g.quaternion.identity().slerp(rotation,travel)
   g.rotateZ(side*arc*.62)
   settle(p)
   if(!hit&&p===1){
    hit=true
    r.sound('tie',.44+.08*sin(id*2),{pan:.42})
   }
  },()=>{
   shoot.quaternion.identity()
   if(++landed===total)r.tween(.72,null,()=>r.finish())
  })
 }
 function sweep(e){
  if(previous?.pointerId!==e.pointerId)return
  const {clientX:x,clientY:y}=previous,dx=e.clientX-x,dy=e.clientY-y
  const length2=dx*dx+dy*dy,hits=[],reach=radius()
  // Project each fruit onto the entire stroke segment. A single fast move
  // can brush several clusters, including ones between the two samples.
  for(const b of remaining){
   const pt=project(b),u=pt.x-x,v=pt.y-y
   const t=length2?sat((u*dx+v*dy)/length2):0
   if(Math.hypot(u-t*dx,v-t*dy)<=reach)hits.push({b,t})
  }
  previous=e
  hits.sort((a,b)=>a.t-b.t)
  for(const {b} of hits)pluck(b,dx)
 }
 function stop(){
  previous=key=null
  layer.classList.remove('held')
 }
 function listen(target,name,fn){
  target.addEventListener(name,fn)
  r.cleanup(()=>target.removeEventListener(name,fn))
 }
 listen(layer,'pointerdown',e=>{
  if(e.button!==0||previous||key||!remaining.size||e.target.closest('button'))return
  layer.setPointerCapture(e.pointerId)
  layer.classList.add('held')
  previous=e
  sweep(e)
 })
 listen(layer,'pointermove',e=>{
  if(previous?.pointerId!==e.pointerId)return
  for(const point of e.getCoalescedEvents?.()||[])sweep(point)
  sweep(e)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(layer,type,e=>{
  if(previous?.pointerId!==e.pointerId)return
  if(type==='pointerup')sweep(e)
  stop()
 })
 listen(window,'blur',stop)
 listen(window,'keydown',e=>{
  if(!['Space','Enter','KeyE'].includes(e.code)||e.repeat||previous||key||!remaining.size||e.target.tagName==='BUTTON')return
  e.preventDefault()
  key=e.code
  layer.classList.add('held')
  pluck(remaining.values().next().value)
  nextKey=clock+.19
 })
 listen(window,'keyup',e=>{if(e.code===key)stop()})
 r.update(t=>{
  clock=t
  first.hidden=!!picked||r.state.freehand
  if(!first.hidden){
   const q=project(ripe[0])
   first.style.left=q.x+'px';first.style.top=q.y+'px'
  }
  if(key&&remaining.size&&t>=nextKey){
   pluck(remaining.values().next().value)
   nextKey=t+.19
  }
 })
}

function gather(r){
 const i=Number(r.id.slice(4))
 const pos=r.game.spots.find(s=>s.id===r.id).pos
 const patch=r.game.props.patches[i],season=Math.floor((r.state.day%32)/8+.5)%4
 const kind=max(0,patch.fruits.findIndex(f=>f.visible))
 const fungi=kind===0,herb=kind===2,nuts=kind===4
 const y=r.ground(pos.x,pos.z),plants=shoots(r,patch,pos,kind,season)
 // Choose a low, open side of each slope for the basket and the close view.
 let angle=0,best=Infinity,place
 for(let j=0;j<16;j++){
  const a=j*PI/8,x=pos.x+.701*cos(a),z=pos.z-.701*sin(a)
  const h=r.ground(x,z),ex=pos.x+1.03*sin(a),ez=pos.z+1.03*cos(a)
  const slope=abs(r.ground(x+.19,z)-r.ground(x-.19,z))+abs(r.ground(x,z+.19)-r.ground(x,z-.19))
  const cost=slope+abs(h-y)+.3*(r.ground(ex,ez)-y)+(r.game.blocked?.(ex,ez,.2)?2:0)+(r.game.blocked?.(x,z,.23)?2:0)
  if(cost<best){angle=a;best=cost;place=v(x,h,z)}
 }
 // Probe the rendered triangles. The path mesh interpolates ground
 // heights, especially on the shoulders, where its tangent can change.
 const groundMeshes=[]
 r.scene.traverse(o=>{if(o.name==='Piedmont pasture')groundMeshes.push(o)})
 const ray=new T.Raycaster(place.clone(),v(0,-1,0),0,3)
 const h0=place.y
 for(let k=-1;k<12;k++){
  const d=k<0?0:plants.length===4?.213:.17,a=k*PI/6
  ray.ray.origin.set(place.x+d*cos(a),h0+1.5,place.z+d*sin(a))
  const hit=ray.intersectObjects(groundMeshes,false)[0]
  if(hit)place.y=max(place.y,hit.point.y+.005)
 }
 const basket=wicker(r,place)
 const fans=fungi&&plants.length===4
 if(fans)basket.scale.setScalar(1.24)
 basket.rotation.y=angle
 r.game.basketCenter.copy(place)
 r.cleanup(()=>r.game.basketCenter.set(0,-999,0))
 // One continuous penumbra sampled against the bank under the wicker foot.
 const contact=new T.PlaneGeometry(.65,.65,14,14).rotateX(-PI/2)
 const p=contact.attributes.position,rgba=[]
 for(let k=0;k<p.count;k++){
  const x=p.getX(k),z=p.getZ(k),d=Math.hypot(x,z)
  p.setY(k,r.ground(place.x+x,place.z+z)-place.y+.012)
  rgba.push(.015,.008,.003,.72*(1-ease((d-.113)/.188)))
 }
 contact.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 const tint=new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,transparent:true})
 const shade=r.mesh(contact,tint,place)
 shade.castShadow=shade.receiveShadow=false
 const right=v(cos(angle),0,-sin(angle)),front=v(sin(angle),0,cos(angle))
 const aim=v(pos.x,y+(herb?.236:.186),pos.z).addScaledVector(right,.225)
 const eye=aim.clone().addScaledVector(front,1.05)
 eye.y+=1.17
 r.view(eye,aim,50)
 r.light(aim.clone().addScaledVector(front,.36).add(v(0,.62,0)),.41,2)
 const world=(p,u,h,d)=>p.clone().addScaledVector(right,u).addScaledVector(front,d).add(v(0,h,0))
 const specks=scatter(r,r.root,fungi||nuts?0x6e452a:0x9baa41,.009,3)
 const clippers=herb?shears(r):null
 if(herb)clippers.rotation.y=angle
 const ripe=plants.sort((a,b)=>front.dot(b.grip)-front.dot(a.grip))
 r.total=ripe.length/2
 const turn=fungi||kind===1
 // Pack a pair into opposite semicircles. Measure the actual vertices after
 // tilting the sprigs, including the off-centre lobes of a shelf mushroom.
 let floor=fans?.038:.031
 function pack(g,side,layer){
  // Turn the broad edge along the length of the basket.
  const bearing=Math.atan2(g.position.z-pos.z,g.position.x-pos.x)
  const tilt=new T.Quaternion().setFromEuler(new T.Euler(herb?1.44:fans?0:fungi?.12:.42,fans?bearing:side*.41+layer*.73,0,'YXZ'))
  const box=new T.Box3(),point=v()
  function vertices(visit){
   for(const o of g.children){
    const p=o.geometry.attributes.position
    for(let n=0;n<p.count;n++)visit(point.fromBufferAttribute(p,n).add(o.position).applyQuaternion(tilt))
   }
  }
  vertices(p=>box.expandByPoint(p))
  const center=box.getCenter(v()),edge=side<0?box.max.x:box.min.x
  let radius=0
  vertices(p=>{radius=max(radius,Math.hypot(p.x-edge,p.z-center.z))})
  // The innermost cane clears .149 + .23*y. Allow for the centre gap,
  // then keep each layer below the handle even with three stacked pairs.
  const scale=fans?min(1,(.177+.20*floor)/radius,.157/(box.max.y-box.min.y)):
   min(1,(.14+.20*floor)/radius,.078/(box.max.y-box.min.y))
  const target=world(place,side*.002-edge*scale,floor-box.min.y*scale,-center.z*scale)
  const rotation=basket.quaternion.clone().multiply(tilt)
  return {target,rotation,scale,top:floor+(box.max.y-box.min.y)*scale}
 }
 if(kind===3){
  const count=patch.fruits[kind].userData.berriesPerCluster||5
  return berrySweep(r,ripe,berryPacking(r,basket,count),front,specks)
 }
 const hint=fungi?(/dryad/i.test(r.title)?'Ease the speckled fans off the wood':/morels/i.test(r.title)?'Twist the morels free':/oyster/i.test(r.title)?'Turn the oyster fans off the stump':'Twist the caps free of the moss'):
  herb?'Squeeze the shears to clip a sprig':nuts?'Lift the nuts into the basket':'Twist the fruit off the stem'
 function pick(index){
  const pair=ripe.slice(index*2,index*2+2)
  const {grip}=pair[0]
  const dest=world(place,0,.25,.012)
  if(herb)clippers.visible=true
  const drag=!turn&&!herb
  const mode=turn?'turn':herb?'hold':'drag'
  r.step({hint,from:grip,to:drag?dest:undefined,mode,turns:fungi?.37:.25,seconds:.49,move(p){
   if(herb){
    clippers.position.copy(world(grip,.09,.03*(1-p),0));clippers.close(p)
   }
   pair.forEach(({grip,g},j)=>{
    const u=sat((p-.15*j)/(1-.15*j))
    if(drag){
     const target=world(dest,(j-.5)*.13,.16,.028)
     g.position.lerpVectors(grip,target,u)
     g.position.y+=.195*sin(PI*u);g.rotation.y=u*1.4
    }else{
     g.rotation.y=herb?.21*p:2.1*u
     g.rotation.z=(j?1:-1)*.144*sin(PI*u)
     g.position.y=grip.y+(herb?.018:.127)*u*u
    }
   })
  },done(){
   r.sound(herb?'snip':'leaves',.72)
   for(const {base} of pair)specks(base.toArray(),9,.63)
   const slots=pair.map(({g},j)=>({
    ...pack(g,j?1:-1,index),start:g.position.clone(),initial:g.quaternion.clone()
   }))
   floor=max(...slots.map(s=>s.top))+.001
   const toolStart=clippers?.position.clone()
   r.tween(drag?.36:.58,t=>{
    if(herb){
     clippers.position.copy(world(toolStart,.22*t,.066*t,.16*t));clippers.visible=t<.81
    }
    pair.forEach(({g},j)=>{
     const p=sat((t-.13*j)/(1-.13*j)),cross=drag?.46:.67
     const travel=ease(p/cross),drop=ease((p-cross)/(1-cross))
     const {target,rotation,scale,start,initial}=slots[j]
     g.position.lerpVectors(start,target,travel)
     g.position.y+=travel*(1-drop)*(place.y+(fans?.496:.365)-target.y)+(drag?.03:.147)*sin(PI*travel)
     g.quaternion.slerpQuaternions(initial,rotation,travel)
     g.scale.setScalar(mix(1,scale,travel))
    })
   },()=>{
    r.sound(nuts?'wood':'leaves',.47)
    if(index+1<r.total)pick(index+1)
    else r.finish()
   })
  }})
 }
 pick(0)
}

export function setup(r){
 const jobs={solar,pipe,fire,barrow,snow,gather}
 jobs[r.kind](r)
}
