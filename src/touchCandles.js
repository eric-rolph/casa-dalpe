import * as T from 'three'
import {windows,onWall} from './leafwork.js'
import {knock} from './knock.js'

// Candles on the window sills. They stand where the draught finds them, can
// be carried to another window, and light one another.
const V=(...a)=>new T.Vector3(...a),{sin,cos,PI,abs}=Math,TAU=2*PI
// Height of the turned up axis: 1 standing, 0 lying.
const upright=q=>1-2*(q.x*q.x+q.z*q.z)
let shape,stuff
function model(){
 if(shape)return shape
 const p=[],c=[],f=[],col=new T.Color()
 const tri=(a,b,d,k,r)=>{for(const q of [a,b,d]){p.push(...q);c.push(k.r,k.g,k.b);f.push(r)}}
 const turned=(rows,hex,r,n=20,bump=()=>0)=>{
  const at=(i,j)=>{const [rad,y]=rows[j],a=i*TAU/n,R=rad+bump(a,j/(rows.length-1));return [cos(a)*R,y,sin(a)*R]}
  col.set(hex)
  for(let i=0;i<n;i++)for(let j=0;j<rows.length-1;j++){
   const a=at(i,j),b=at((i+1)%n,j),d=at((i+1)%n,j+1),e=at(i,j+1)
   tri(a,d,b,col,r);tri(a,e,d,col,r)
  }
 }
 // A pressed brass saucer with a rolled lip and a socket for the candle.
 turned([[0,.002],[.05,.002],[.056,.004],[.072,.017],[.0745,.0195],[.0735,.022],[.0705,.0205],[.056,.0085],[.036,.007],[.0355,.024],[.0372,.026],[.0372,.028],[.0345,.028],[.034,.02]],0x927448,.38,40)
 // Tallow-coloured wax. Runs have set down one side.
 const run=(a,t)=>.0045*Math.max(0,cos(a*3+.6))**6*(.3+t)+.0042*Math.max(0,cos(a-2.2))**12*Math.min(1,t*2.6)
 turned([[.0318,.018],[.0315,.05],[.0312,.1],[.0308,.15],[.0306,.186],[.0296,.197],[.0265,.2015],[.0215,.1985],[.0125,.1935],[0,.192]],0xe9d3a4,.5,36,(a,t)=>t>.72?.0018*sin(a*2+1):run(a,t))
 // Finger loop.
 const ring=(i,j)=>{const a=-2.72+i*.544,b=j*TAU/6,R=.021+.0042*cos(b);return [.0905+cos(a)*R,.0185+.0085*sin(b),sin(a)*R]}
 col.set(0x8a6c42)
 for(let i=0;i<10;i++)for(let j=0;j<6;j++){tri(ring(i,j),ring(i+1,j+1),ring(i+1,j),col,.4);tri(ring(i,j),ring(i,j+1),ring(i+1,j+1),col,.4)}
 col.set(0x1c1510)
 for(let i=0;i<5;i++){const a=i*TAU/5,b=(i+1)*TAU/5,q=(x,y,r)=>[cos(x)*r+(y>.2?.0025:0),y,sin(x)*r];tri(q(a,.191,.0022),q(b,.213,.0016),q(b,.191,.0022),col,.95);tri(q(a,.191,.0022),q(a,.213,.0016),q(b,.213,.0016),col,.95)}
 shape=new T.BufferGeometry()
 for(const [k,a,n] of [['position',p,3],['color',c,3],['polish',f,1]])shape.setAttribute(k,new T.Float32BufferAttribute(a,n))
 shape.computeVertexNormals()
 // Smooth the turned parts.
 const seen=new Map(),N=shape.attributes.normal,q=V()
 for(let i=0;i<N.count;i++){const k=[0,1,2].map(j=>p[3*i+j].toFixed(5)).join();q.fromBufferAttribute(N,i);(seen.get(k)||seen.set(k,V()).get(k)).add(q)}
 for(let i=0;i<N.count;i++){const v=seen.get([0,1,2].map(j=>p[3*i+j].toFixed(5)).join()).clone().normalize();q.fromBufferAttribute(N,i);if(v.dot(q)>.55)N.setXYZ(i,v.x,v.y,v.z)}
 stuff=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:0});stuff.name='Tallow and brass'
 stuff.onBeforeCompile=sh=>{
  sh.vertexShader='attribute float polish;varying float vP;varying vec3 vC;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=polish;vC=position;')
  sh.fragmentShader='uniform float glowing;varying float vP;varying vec3 vC;\n'+sh.fragmentShader
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nfloat brass=step(vP,.45);metalnessFactor=.55*brass;roughnessFactor=mix(vP,.3+.25*fract(sin(dot(floor(vC.xz*170.),vec2(12.9,78.2)))*437.)*.4,brass);')
   // Brass that is handled at the loop and dull in the corners.
   .replace('#include <color_fragment>','#include <color_fragment>\nif(vP<.45){float rim=length(vC.xz),worn=smoothstep(.045,.078,rim);diffuseColor.rgb*=.62+.5*worn+.09*sin(vC.x*61.+3.*sin(vC.z*47.));}else if(vP<.9)diffuseColor.rgb*=.97+.03*sin(vC.y*95.+5.*sin(vC.x*70.));')
   // The flame sits a finger above the pool. Molten wax glows, it does not burn out.
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nif(vP>.45){vec3 lit=reflectedLight.directDiffuse;float most=max(lit.r,.0001);reflectedLight.directDiffuse=lit*min(1.,(.42+.3*(1.-exp(-most*.35)))/most);}')
   // Wax near a flame glows from within.
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vP>.45&&vP<.9)totalEmissiveRadiance+=diffuseColor.rgb*glowing*vec3(1.15,.55,.2)*smoothstep(.06,.2,vC.y)*.9;')
 }
 return shape
}
export function candles(C,{state:s,hands,world,game}){
 const {scene}=game;C.candles=[]
 const geo=model()
 for(const w of windows){
  const id='sill candle '+C.id+' '+w.key,root=new T.Group();root.name='Sill candle '+C.id
  const glow={value:1},mat=stuff.clone();mat.onBeforeCompile=sh=>{stuff.onBeforeCompile(sh);sh.uniforms.glowing=glow};mat.customProgramCacheKey=()=>'tallow'
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
  root.position.copy(C.world(onWall(w,-.157,w.sill+.0995,-.335)));root.rotation.y=C.h.angle+w.turn+.6+w.slot*1.3
  scene.add(root)
  const home=root.position.clone()
  const t=hands.loose(id,root,{material:'wax',mass:.34,shape:'can',hold:[.17,-.2,-.4],grip:'edge',gripAxis:[0,1,0],face:-.64,when:C.built,sign:'snuff',size:.2,box:new T.Box3(V(-.075,0,-.075),V(.075,.2,.075))})
  t.flame=world.flame(root,{at:V(.0025,.212,0),size:.052,light:1.25,range:2.7,lit:true,onChange:on=>{t.lit=on;if(!on&&t.held===undefined)hands.store(t);C.dirty=true}})
  const f=t.flame;t.lit=true
  t.keep=()=>f.lit?1:0
  t.restore=v=>{f.set(v==null?true:!!v,true);t.lit=f.lit;C.dirty=true}
  t.sign=()=>f.lit?'snuff':'light'
  t.use=t.act=()=>{f.set(!f.lit);hands.store(t)}
  t.accepts=o=>o.flame?.lit&&!f.lit?'light':f.lit&&o.flame&&!o.flame.lit?'light':null
  t.accept=o=>{if(f.lit)o.flame.set(true),hands.store(o);else f.set(true);hands.store(t)}
  // Hot wax slops when it is knocked over, and the flame drowns. A window that
  // swings against it only makes it duck.
  t.knocked=(speed,on,by)=>{const up=upright(root.quaternion);if(f.lit&&(speed>1.3&&by?.kind!=='axis'||up<.55))f.set(false)}
  t.tick=()=>{f.light=world.sky().night?1.35:.62;glow.value+=((f.lit?f.heat:0)-glow.value)*.2;if(f.lit&&!t.held&&upright(root.quaternion)<.4)f.set(false)}
  t.restore(s.things?.[id]?.[7])
  C.candles.push(t)
  if(w.key==='side')C.sideCandle=()=>f.lit&&t.root.position.distanceTo(home)<.4&&t.shown?1:0
  const win=C.win.find(q=>q.key===w.key)
  // A sash that swings into it only makes it rock.
  win.bump=(k,speed)=>{if(k<0){knock('wood','wax',.18+.1*speed,.2,hands.pan(home),hands.near(home));f.lean.x+=.4*speed}}
 }
}
