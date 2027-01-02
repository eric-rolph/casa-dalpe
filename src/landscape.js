import * as T from 'three'
import {wetStone} from './exposure.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {fernery} from './alpina.js'
import {standing,timber,trailTrees} from './alberi.js'
import {matter} from './wildModels.js'
import {foothill} from './spurs.js'

// Ground is sampled by both the walking controller and terrain tessellation.
const {sin,cos,max,min,abs,sqrt,PI}=Math, TAU=PI*2
const sat=t=>min(1,max(0,t))
function smooth(a,b,x){ const u=sat((x-a)/(b-a));return u*u*(3-2*u) }
export const trail=[[0,16],[1.4,20],[-1,25],[-6,27],[-11,30],[-17,31],[-22,28],[-24,23],[-23,18],[-26,13],[-25,8],[-21,6],[-16,6],[-10,7],[-6,8],[-1,9],[0,12],[0,16]]
export const gatheringSites=Array.from({length:14},(_,i)=>{
 const t=(i+.57)/14*12.24,[x,z]=trail[Math.floor(t)],[nx,nz]=trail[Math.ceil(t)],d=Math.hypot(nx-x,nz-z),p=i%2?1.23:-1.24
 return [x+(nx-x)*(t%1)-(nz-z)*p/d,z+(nz-z)*(t%1)+(nx-x)*p/d]
})
// Which way it is from each spot to the path, and where its small tree stands:
// behind it. The last spot has a garden bed there, so its tree is beside it.
export const pathSide=gatheringSites.map(([x,z],i)=>{
 const t=(i+.57)/14*12.24,[a,b]=trail[Math.floor(t)],[c,d]=trail[Math.ceil(t)]
 return Math.atan2(b+(d-b)*(t%1)-z,a+(c-a)*(t%1)-x)
})
export const treeFeet=gatheringSites.map(([x,z],i)=>i===13?[x-.92,z+.38]:[x-.95*Math.cos(pathSide[i]),z-.95*Math.sin(pathSide[i])])
function opening(x,z){
 let d=2
 for(const [a,b] of gatheringSites)d=min(d,(x-a)**2+(z-b)**2)
 return Math.sqrt(d)
}
const tracks=[
 [[-1,9],[.54,7.1],[.72,5.44],[.26,3.82],[-.98,2.08]],
 [[-1,9],[1.28,8.1],[2.72,7.18],[3.1,5.5],[4.1,4.24],[5.8,3.83],[6,2.4]],
 [[6,4.1],[8,4.8],[9,5]],
 [[-10,7],[-9.16,5.72],[-9.08,3.87],[-10.27,1.68],[-13.65,-.46],[-15.68,-2.66],[-15.62,-5.22]],
 [[-1,9],[-3.3,8.67],[-5.62,8.53],[-7.86,8.1],[-10,7]],
 [[3.3,5.9],[2.2,3],[2,-.6],[2.8,-6]],
 trail]
// Where a hand, a boot or a tossed stone parts the grass, and the bough
// that is being held back. Read by every blade and leaf in one draw.
// Every tree near enough to touch: where it stands, what it is and what autumn makes of it.
export const stand=[]
export const brushed={press:Array.from({length:4},()=>new T.Vector4(0,-99,0,0)),bough:new T.Vector4(0,-99,0,.01),pull:new T.Vector3()}
const segments=[]
tracks.forEach((line,id)=>line.slice(1).forEach(([x,z],i)=>{
 const [a,b]=line[i],dx=x-a,dz=z-b
 segments.push({a,b,dx,dz,inv:1/(dx*dx+dz*dz),r:id===5?.75:id===6?1:1.08})
}))
export function path(x,z){
 if(x>12||z<-10||x<-30||z>35)return 12
 let d=144
 for(let i=0;i<segments.length;i++){
  const {a,b,dx,dz,inv,r}=segments[i],X=x-a,Z=z-b
  const t=sat((X*dx+Z*dz)*inv)
  d=min(d,((X-dx*t)**2+(Z-dz*t)**2)/(r*r))
 }
 return sqrt(d)
}
// The way round the back of Casa Sole, from the bare patch by its corner to the
// path between the houses, with a tread round the bench, a faint one to the fence
// and the strip where the roof drips, and beyond the fence the ground the deer
// have worn round their salt. It stays out of path(), which also decides
// where trees and plants grew.
// Each line has a half width and how faint it is.
const lanes=[
 [.62,0,[2.84,-4.95],[2.5,-5.75],[1.6,-6.45],[.2,-6.95],[-1.7,-7],[-3.5,-6.2],[-5.1,-4.75],[-6.6,-3.35],[-8.1,-1.75],[-9.5,-.1],[-10.27,1.68]],
 [.44,.16,[1.5,-6.5],[1.62,-7.45],[2.35,-8.1],[3.55,-8.05]],
 [.72,.52,[-4.6,-5.35],[-6.2,-6.8],[-7.1,-8.9]],
 [.4,.04,[-2.32,-5.52],[-8.5,.73]],
 [.5,.12,[-7.5,-10.5],[-6.8,-10.45]],[.26,.34,[-7.1,-10.6],[-6.7,-11.6],[-7.4,-13.4]],
 [.72,.5,[-8.1,-1.75],[-9.3,-3.4],[-10.75,-5.2]]]
function behind(x,z,all=true){
 if(x<-12.2||x>5||z<-9.6||z>2.6)return 12
 let d=12
 for(const [r,faint,...line] of lanes)if(all||faint<.1)for(let i=0;i<line.length-1;i++){
  const [a,b]=line[i],dx=line[i+1][0]-a,dz=line[i+1][1]-b,t=sat(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
  d=min(d,Math.hypot(x-a-dx*t,z-b-dz*t)/r+faint)
 }
 return d
}
// Where feet have been, for the turf and for the sound of a step.
export const trodden=(x,z)=>min(path(x,z),behind(x,z))
// Where the snow lies hollow over it. A narrow tread is gone under the first fall.
const sunken=(x,z)=>min(path(x,z),behind(x,z,false))
function mottling(x,z){
 return sin(.84*x+.21*z)*sin(z*1.39-.3*x)*.5+sin(.622*x-.86*z)*.36+cos(x*2.48+z*3.76)*.18
}
export function ground(x,z){
 const natural=bank(x,z)
 // A narrow tread across the steep shoulder of Il Gomito. Blend into
 // the original bank beyond the two bends and across both verges.
 if(x> -18||z<12||z>32)return natural
 let best=4,at=0
 for(let i=5;i<=8;i++){
  const [a,b]=trail[i],[u,v]=trail[i+1],dx=u-a,dz=v-b
  const t=sat(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
  const d=(x-a-dx*t)**2+(z-b-dz*t)**2
  if(d<best){best=d;at=i+t}
 }
 if(best>=4)return natural
 const i=Math.floor(at),t=at-i
 const [a,b]=trail[i],[u,v]=trail[i+1]
 const bed=bank(a+(u-a)*t,b+(v-b)*t)
 const mix=smooth(5.25,6,at)*(1-smooth(8,8.84,at))*(1-smooth(.61,1.96,sqrt(best)))
 return natural+mix*.89*(bed-natural)
}
function bank(x,z){
 const terrace=1-smooth(.25,2.7,cabin(x+15,z+8,-.22))
 const west=max(0,-x-19)*(1-terrace), rise=max(0,z-10),drop=max(0,x-10,-z-9)*(1-terrace)
 const rough=smooth(0,6,max(west,drop,rise))
 // Hollowed path between soft, raised shoulders. Match the ground used by feet.
 let worn=0
 if((z>14||x< -20)&&z<36&&x>=-30&&x<6){
  const q=path(x,z),k=smooth(14,18,z)+smooth(20,24,-x)*(1-smooth(14,18,z))
  worn=k*((smooth(.29,1.13,q)-1)*.119+.058*Math.exp(-((q-1.15)**2)*11)*(.77+.28*mottling(x,z)))
 }
 const ridge=worn+rise*(.51-.32*smooth(8,23,rise))
 const cliffs=(drop+.26*max(0,min(x-10,-z-9)))*smooth(0,8,drop)*.81
 const hummock=sin(x*.28+z*.161)*cos(.29*z)*.45+.12*mottling(x*.61,z*.61)
 const ridgeFold=(.4+sin(.079*x+.13*z)*.35+sin(.15*x-.12*z)*.25)
 return ridge + .39*west*smooth(0,6,west)-cliffs + rough*hummock
  + max(0,rise-21,west-11,drop-10)*(.09+.32*ridgeFold)
}
function cabin(x,z,a){
 const u=abs(cos(a)*x-sin(a)*z)-4.03, v=abs(sin(a)*x+cos(a)*z)-2.84
 return max(u,v)
}
function structure(x,z){
 return min(cabin(x+3,z,.79),cabin(x+15,z+8,-.22),Math.hypot(x-6,z-1)-2.52)
}
function woodland(x,z){return z>18 || (x<-19.4 && z>5)}
function wear(x,z){
 const hollows=.55*mottling(x*.61,z*.71)+.33*sin(x*1.83+cos(z*.92))+.27*cos(3.4*z-.71*x)
 return woodland(x,z)?smooth(.05,.62,hollows):0
}
function pickTex(name){
 const tx=new T.TextureLoader().load('./assets/'+name)
 tx.colorSpace=T.SRGBColorSpace
 tx.wrapS=tx.wrapT=T.RepeatWrapping
 tx.anisotropy=4
 return tx
}
function diffuse(id){return pickTex(id+'_diff_1k.jpg')}
const col=hex=>new T.Color(hex)
function patch(m,id,bindings,fn){
 m.customProgramCacheKey=()=>id
 m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,bindings);fn(shader)}
}
function geometry(attrs,indices) {
 const geo=new T.BufferGeometry()
 for(const key in attrs){
  const value=attrs[key]
  geo.setAttribute(key,new T.Float32BufferAttribute(value,key==='uv'||key==='lean'?2:key==='flex'?1:3))
 }
 geo.setIndex(indices)
 if(!attrs.normal) geo.computeVertexNormals()
 return geo
}

function density(a,b){
 if(a>=-2&&a<1&&b>=-1&&b<2)return 72
 return (a>=-3&&a<2&&b>=-2&&b<3)?24:8
}
function nodeY(a,b,i,j,steps,x,z,x0,z0){
  // Match high-resolution boundary samples to the coarser neighboring edge.
  let y=ground(x,z)
  if(i===0||i===steps){
   const count=density(a+(i===0?-1:1),b)
   if(count<steps){
    const v=j*count/steps,lo=Math.floor(v),z1=z0+16*lo/count
    y=ground(x,z1)*(1-(v-lo))+ground(x,z1+16/count)*(v-lo)
   }
  }
  if(j===0||j===steps){
   const count=density(a,b+(j===0?-1:1))
   if(count<steps){
    const u=i*count/steps,lo=Math.floor(u),x1=x0+16*lo/count
    y=ground(x1,z)*(1-(u-lo))+ground(x1+16/count,z)*(u-lo)
   }
  }
  return y
}
// Use the same two planar triangles as the displayed pasture. Small
// differences from the smooth hill matter at the scale of a beech nut.
export function pastureAt(x,z){
  const a=Math.floor(x/16),b=Math.floor(z/16),steps=density(a,b)
  const x0=a*16,z0=b*16,u=(x-x0)*steps/16,v=(z-z0)*steps/16
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j
  const sample=(m,n)=>nodeY(a,b,m,n,steps,x0+16*m/steps,z0+16*n/steps,x0,z0)
  if(s+t<=1)return (1-s-t)*sample(i,j)+s*sample(i+1,j)+t*sample(i,j+1)
  return (s+t-1)*sample(i+1,j+1)+(1-s)*sample(i,j+1)+(1-t)*sample(i+1,j)
}

// Snow as it is drawn and as it bears: how much lies today, and how deep the
// drawn surface is lifted at a place when all of it has come. Read from the
// mesh itself, because the brook has since cut its bed into both.
export const lying={value:0}
// A thing presses itself a little way in.
export const BEARS=.95
const sheets=new Map()
export function turfAt(x,z,out=[0,0]){
 const a=Math.floor(x/16),b=Math.floor(z/16),o=sheets.get(a*64+b)
 if(!o){out[0]=ground(x,z);out[1]=0;return out}
 const {steps:n,from,g:{position:p,bank:d}}=o,u=(x/16-a)*n,v=(z/16-b)*n,i=min(n-1,u|0),j=min(n-1,v|0),s=u-i,t=v-j,k=from+j*(n+1)+i
 const far=s+t>1,c=far?k+n+2:k,w=far?s+t-1:1-s-t,e=far?1-t:s,f=far?1-s:t
 out[0]=w*p.getY(c)+e*p.getY(k+1)+f*p.getY(k+n+1);out[1]=w*d.getY(c)+e*d.getY(k+1)+f*d.getY(k+n+1)
 return out
}
// Where the first snow stays: in the hollows, in the lee, not on the knolls.
// p is the place in metres. Ground, blades and leaves ask the same question.
export const snowLore=`
 float hollowAt(vec2 p){
  return .5+.25*sin(p.x*.9+1.7*sin(p.y*.63))*sin(p.y*1.13-.6*p.x)
   +.21*sin(p.x*2.7+1.9*sin(p.y*2.1))*sin(p.y*3.3-1.4*sin(p.x*2.3))
   +.12*sin(p.x*6.1-2.*sin(p.y*4.7))*sin(p.y*7.3+1.6*sin(p.x*5.3));
 }
 float snowEdge(float amount){return mix(1.12,-.42,amount);}
`
// What lies on the ground holds the plants down: a picture of the lowest
// undersides from above, drawn in sward.js. x is the room left over the turf,
// z when that last changed, w whether something is there now. Freed grass
// springs a little at once and takes most of a minute for the rest.
export const lid={map:{value:new T.DataTexture(new Float32Array([99,0,0,0]),1,1,T.RGBAFormat,T.FloatType)},land:{value:null},now:{value:0}}
lid.map.value.needsUpdate=true;lid.land.value=lid.map.value
export const lidLore=`
 uniform sampler2D uLid,uLand;uniform float uNow;
 vec2 lidSeat(vec2 p){return vec2((p.x+32.)/46.,1.-(p.y+15.)/52.);}
 float lidRoom(vec4 l){
  float age=uNow-l.z,gone=clamp(age/52.,0.,1.);
  float back=.012*(1.-exp(-3.*age))+.75*gone*(.25+.75*gone);
  return l.x+mix(back,.5*(1.-smoothstep(0.,.3,age)),smoothstep(.35,.65,l.w));
 }
`
const probe=[0,0]
export const snowAt=(x,z)=>lying.value?turfAt(x,z,probe)[1]*lying.value:0
// What a hand, a boot or a mug meets there today.
export const surfaceAt=(x,z)=>{turfAt(x,z,probe);return probe[0]+probe[1]*lying.value}

// The same for plants that are modelled leaf by leaf.
export const held={lore:lidLore,uniforms:{uLid:lid.map,uLand:lid.land,uNow:lid.now}}

export function landscape({scene,block,basketCenter}) {
 let seed=871843
 function rng(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 const chance=p=>rng()<p
 const pick=a=>a[Math.floor(rng(0,a.length))]
 const rain={value:0},wind={value:0},snow=lying,green={value:0},winter={value:0},fresh={value:0}
 const root=new T.Group()
 root.name='Bocchetta · Upper pasture'
 scene.add(root)
 function attach(name,mesh,shadow=true){
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=shadow;root.add(mesh)
 }
 const atlas=pickTex('lariceto.webp')
 atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping
 atlas.anisotropy=2
 const print={value:new T.DataTexture(new Uint8Array([0,128,128,0]),1,1)}
 const turf=new T.MeshLambertMaterial({map:diffuse('forrest_ground_01'),vertexColors:true})
 patch(turf,'alpe/turf',{uWays:{value:new T.DataTexture(new Uint8Array(4),1,1)},uDent:print,uRain:rain,uFrost:snow,uSpring:green,footfall:{value:diffuse('rock_path')},moss:{value:diffuse('aerial_grass_rock')}},s=>{
  // The compressed path stays low enough to show the schist. Carry the
  // depth field to the fragment pass for self-shading beside the raised lip.
  const banks='varying vec3 snowProfile,rootLocal; uniform float uFrost;\n'
  s.vertexShader=banks+'attribute vec3 bank,rootFrame;attribute vec2 lean;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    objectNormal=normalize(objectNormal-vec3(lean.x,0.,lean.y)*uFrost*objectNormal.y);
  `).replace('#include <begin_vertex>',`#include <begin_vertex>
    snowProfile=bank;rootLocal=rootFrame;
    transformed.y+=bank.y*uFrost;
  `)
  s.fragmentShader=banks+'uniform sampler2D footfall,moss,uWays,uDent; uniform float uRain,uSpring;\n'+snowLore+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
    vec3 grass=texture2D(map,vMapUv).rgb;
    vec3 pasture=texture2D(moss,vMapUv*.234+0.13).rgb;
    vec2 stamp=mat2(.8,.6,-.6,.8)*vMapUv;
    vec3 dust=texture2D(footfall,stamp*1.06,.58).rgb;
    vec3 fine=texture2D(footfall,stamp.yx*2.23+vec2(.21,.37),.78).rgb;
    dust=mix(dust,fine,.19+.34*smoothstep(.07,.38,pasture.g));
    dust=mix(dust,grass*.56+pasture*.37,.19);
    float patches=clamp(.09+.35*vColor.g+1.3*(pasture.r-.11),0.,.82);
    vec3 grassland=mix(grass*mix(vec3(.76,.75,.44),vec3(.55,1.16,.48),uSpring),pasture*vec3(1.14,1.42,1.24),patches);
    // The walker's own habitual lines, worn in slowly. See sward.js.
    float habit=texture2D(uWays,(vMapUv/.33-vec2(-32.,-15.))/vec2(46.,52.)).r;
    float foot=smoothstep(.13,.9,vColor.r+.62*habit+(pasture.g-.1)*1.25+(grass.r-.22)*.53);
    vec3 soil=mix(grassland,dust*vec3(2.08,1.86,1.55),foot);
    vec3 grit=texture2D(footfall,stamp*8.79+vec2(.386,.128),-.27).rgb;
    vec3 fibre=texture2D(moss,vec2(stamp.y,-stamp.x)*4.21).rgb;
    float nearGround=1.-smoothstep(2.,8.4,length(vViewPosition));
    float chips=smoothstep(.19,.37,grit.r*.62+fibre.g*.54);
    vec3 crumb=soil*(.71+1.35*grit.r+fibre.r*.59);
    soil=mix(soil,crumb+vec3(.054,.041,.023)*chips,nearGround*(.55+.21*foot));
    float runoff=1.-smoothstep(.05,.29,pasture.g*.63+grit.g*.48+grass.r*.24);
    soil*=mix(vec3(1.),vec3(.59,.63,.67),uRain*(.49+.51*runoff));
    vec2 tread=vMapUv/.33;
    float worn=sin(dot(tread,vec2(2.57,-1.7)))*.18+sin(tread.x*1.4+2.1*tread.y)*.16;
    // Use low-frequency, world-locked relief for the pressed tread.
    // Albedo flecks stay in the colour pass: differentiating a high-
    // frequency colour field turns each texel into a sharp little wall.
    float track=snowProfile.x+.19*worn+.038*sin(7.5*tread.x-4.3*tread.y);
    float span=abs(track-.397);
    float lipWidth=.198+.087*worn;
    float drift=.63+.31*sin(.79*tread.x+1.1*tread.y)+.23*worn;
    float rut=(1.-smoothstep(.021,lipWidth,span))*drift;
    float edge=(1.-smoothstep(.014,.117,abs(span-lipWidth)))*drift;
    float crystals=(grit.r+.53*fibre.r-.24)*nearGround;
    // Keep the pressed snow continuous through canopy shadow. Old leaf
    // litter can break up the edge but should never draw a second trail.
    float trodden=1.-smoothstep(.31,.97,track+.16*worn);
    float shoulder=1.-smoothstep(.04,.33,abs(track-1.02));
    float compression=clamp(trodden*(.81+.16*foot)+.22*rut,0.,1.);
    float thaw=clamp(.4-grass.g-dust.r*.58,0.,.4);
    // The first flakes stay white in the hollows and leave the knolls green.
    // A single amount mixed over everything was only ever ash.
    float keeps=hollowAt(tread)+(pasture.g-.13)*1.5+(grass.g-.16)*.85+(grit.r-.2)*.3*nearGround
      -compression*(.2+.5*thaw+.11*rut)-.12*snowProfile.z;
    float frost=smoothstep(-.075,.075,keeps-snowEdge(uFrost))*smoothstep(0.,.02,uFrost);
    // What stands or lies there: x how near, yz which way, w laid by hand.
    vec4 near=texture2D(uDent,vec2((tread.x+32.)/46.,1.-(tread.y+15.)/52.));
    vec2 toward=(near.yz-.502)*2.;
    vec3 snowpack=vec3(.74,.808,.85)*(.86+pasture.g*.49+dust.r*.33+crystals*.23);
    snowpack=mix(snowpack,snowpack*vec3(.35,.405,.48)+dust*.29,compression);
    snowpack*=1.-.18*rut+.084*edge+.089*shoulder-.18*snowProfile.z;
    // Match the six spiral planting positions in wildPatch. Because the
    // field lives on the terrain itself, snow cannot clip the contact.
    float basin=0.,roots=0.,collar=0.;
    if(rootLocal.z<.91){
      vec2 ray=vec2(1.,0.);
      float nearest=1.;
      for(int i=0;i<6;++i){
        vec2 toStem=rootLocal.xy-ray*(.126+.039*float(i));
        nearest=min(nearest,dot(toStem,toStem));
        ray=mat2(-.73739372,.67546318,-.67546318,-.73739372)*ray;
      }
      float reach=sqrt(nearest);
      float fringe=.023*sin(17.*tread.x+12.*tread.y)+.03*worn;
      basin=1.-smoothstep(.055,.575,length(rootLocal.xy)+fringe);
      roots=1.-smoothstep(.003,.092,reach+.23*fringe);
      collar=1.-smoothstep(.01,.067,abs(reach-.117+.78*fringe));
    }
    snowpack*=1.-.12*basin-.43*roots+.105*collar;
    // Shade gathers in the dent round a thing, and at the foot of a stone.
    float shade=smoothstep(.015,.42,near.x);
    snowpack*=mix(vec3(1.),vec3(.5,.56,.66),shade)+.05*smoothstep(.0,.12,near.x)*(1.-smoothstep(.12,.3,near.x));
    soil*=1.-.42*shade;
    soil*=mix(vec3(1.),vec3(1.21,1.13,.98),foot*.94)*(1.-.33*basin)*(1.-.47*roots);
    diffuseColor.rgb=mix(soil,snowpack,frost)*vColor.b;
  `).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    float ridge=-.014*roots+.004*collar-.012*rut+.004*edge+.011*worn+.019*shoulder;
    // Slopes are blended, never heights: the ragged edge of the frost is not
    // a wall, and the lie of the snow already bends the normal per vertex.
    float crumbs=dot(soil,vec3(.3,.5,.2))*.013;
    vec2 rise=mix(vec2(dFdx(crumbs),dFdy(crumbs)),vec2(dFdx(ridge),dFdy(ridge)),frost);
    vec3 gx=dFdx(vViewPosition),gy=dFdy(vViewPosition);
    vec3 sx=cross(gy,normal),sy=cross(normal,gx);
    float det=dot(gx,sx);
    normal=normalize(abs(det)*normal+sign(det)*(rise.x*sx+rise.y*sy));
    // Snow sinks under what was laid on it and drifts up against a stone.
    normal=normalize(normal+(viewMatrix*vec4(toward.x,0.,toward.y,0.)).xyz*frost*mix(-.55,.8,near.w));
  `)
 })
 const cover=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,alphaTest:.34,alphaToCoverage:true,vertexColors:true})
 patch(cover,'alpe/crown',{uBasket:{value:basketCenter},uWind:wind,uSpring:green,uFresh:fresh,uFrost:snow,uBare:winter,uPress:{value:brushed.press},uBough:{value:brushed.bough},uPull:{value:brushed.pull},uLid:lid.map,uLand:lid.land,uNow:lid.now},s=>{
  s.vertexShader=lidLore+snowLore+'uniform vec4 uPress[4],uBough; uniform vec3 uPull; varying vec3 bladeWorld; attribute vec3 summer; attribute float flex; uniform float uWind,uSpring,uFresh,uFrost,uBare;\n'+s.vertexShader
  .replace('#include <color_vertex>',`#include <color_vertex>
    // Columns of the sheet: spruce, larch, bare larch, beech. See tests/bakeFoliage.py.
    // Larch and beech open in a light green, spruce stays green all winter.
    float tree=step(.5,uv.y),column=mod(uv.x,.5),spruce=tree*step(column,.125),twig=tree*step(.25,column)*step(column,.375);
    vColor=mix(vColor,summer*mix(vec3(1.),vec3(1.3,1.46,.74),uFresh*tree*(1.-spruce)),uSpring);
    vColor=mix(vColor,dot(vColor,vec3(.38,.42,.2))*mix(vec3(1.),vec3(.8,.64,.47),twig),uBare*(.89-.8*spruce));
    vColor*=mix(vec3(1.),vec3(1.95,1.7,1.24),spruce*step(uv.x,.125));
    // The low sun of winter would turn the green ones brown.
    vColor*=mix(vec3(1.),vec3(.84,1.03,.97),uBare*spruce);
    float flake=clamp(.39+position.y*.012+.26*sin(position.x*4.+position.z*3.),.08,.78)*(1.-.78*spruce);
    // Far ferns lie down brown under the snow like the modelled ones.
    float frondly=(1.-tree)*step(.25,uv.x)*step(uv.x,.5);
    vColor=mix(vColor,dot(vColor,vec3(.4))*vec3(1.5,1.02,.42),uBare*frondly);flake*=1.-.75*frondly;
    // Low plants whiten with the hollow they stand in, from the top down.
    float lies=(tree>.5?uFrost:smoothstep(-.17,.17,hollowAt(position.xz)-snowEdge(uFrost))*(.4+.6*smoothstep(.1,.45,fract(uv.y*2.))))*smoothstep(0.,.02,uFrost);
    vColor=mix(vColor,vec3(.83,.89,.99),lies*(tree>.5?flake:max(flake,.7*(1.-uFrost)*(1.-.75*frondly))));
  `)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
    bladeWorld=position;
    float phase=position.x*.95+position.z*1.6;
    float wave=sin(phase*.7+uWind*1.38)+sin(phase*2.3+uWind*2.51)*.33;
    transformed.x+=flex*wave;
    transformed.z+=.28*flex*sin(phase+uWind*1.99);
    transformed.y-=uFrost*(uv.y<.499?.121:.035)+uBare*frondly*uv.y*.62;
    if(flex>0.)for(int i=0;i<4;i++){
     vec2 away=position.xz-uPress[i].xz;
     float k=uPress[i].w*exp(-dot(away,away)*(i<2?11.:26.))*step(abs(position.y-uPress[i].y),.75)*min(.34,flex*13.);
     transformed.xz+=k*away/max(.06,length(away));transformed.y-=k*.62;
    }
    float held=1.-smoothstep(.12,1.,distance(position,uBough.xyz)/uBough.w);
    transformed+=uPull*held;
    // Tufts, ferns and flowers bow under what was laid on them.
    if(uv.y<.499){
     vec2 place=lidSeat(transformed.xz);
     if(all(lessThan(abs(place-.5),vec2(.49))))transformed.y=min(transformed.y,textureLod(uLand,place,0.).r+lidRoom(textureLod(uLid,place,0.))-.012);
    }
    bladeWorld=transformed;
  `)
  // Upward canopy normals simulate diffuse skylight transmission front and back.
  s.fragmentShader=lidLore+'varying vec3 bladeWorld; uniform vec3 uBasket; uniform float uBare,uFrost;\n'+s.fragmentShader
  .replace('#include <map_fragment>',`#include <map_fragment>
    if(abs(bladeWorld.y-uBasket.y)<.52&&distance(bladeWorld.xz,uBasket.xz)<.312)discard;
    // A leaf is one flat card, too coarse to bend round a mug. What would
    // stand inside the thing or come out of its top is parted.
    if(vMapUv.y<.499){
     vec2 place=lidSeat(bladeWorld.xz);
     if(all(lessThan(abs(place-.5),vec2(.49)))&&bladeWorld.y>textureLod(uLand,place,0.).r+lidRoom(textureLod(uLid,place,0.)))discard;
    }
    float clearance=smoothstep(.73,1.72,length(vViewPosition));
    vec3 faceCross=cross(dFdx(vViewPosition),dFdy(vViewPosition));
    float grazing=abs(dot(normalize(faceCross),normalize(vViewPosition)));
    clearance*=mix(smoothstep(.038,.26,grazing),1.,smoothstep(2.5,5.5,length(vViewPosition)));
    // Fade the silhouette at textured edges rather than stippling the entire card.
    if(clearance<.018)discard;
    float fringe=1.-smoothstep(.6,3.8,length(vViewPosition));
    float roots=1.-smoothstep(.016,.23,fract(vMapUv.y*2.));
    float tufts=.5+.5*sin(92.*bladeWorld.x+61.*bladeWorld.z);
    diffuseColor.a*=1.-fringe*roots*(.80+.2*tufts);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.12,.059),fringe*roots*.46);
    diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,vec3(.064,.058,.024)),fringe*.68);
    diffuseColor.a*=smoothstep(.012,.81,clearance);
    // A smaller copy of the sheet averages the gaps in. Give the leaves back
    // what they lost, so that a tree keeps its density as you walk away.
    vec2 texel=vMapUv*vec2(2048.,1024.),texelX=dFdx(texel),texelY=dFdy(texel);
    diffuseColor.a*=1.+(vMapUv.y<.499&&vMapUv.x>.25&&vMapUv.x<.5?.05:.19)*clamp(.5*log2(max(dot(texelX,texelX),dot(texelY,texelY))),0.,5.);
    diffuseColor.rgb*=1.11;
    // A whole tree is two crossed sheets. The one seen from its edge steps back.
    if(min(vMapUv.x,vMapUv.y)>.5)diffuseColor.a*=smoothstep(.18,.55,grazing);
    // Close by, the modelled ferns stand in these places.
    if(vMapUv.y<.499&&vMapUv.x>.25&&vMapUv.x<.5)diffuseColor.a*=smoothstep(5.7,6.6,distance(bladeWorld.xz,cameraPosition.xz))*step(uBare,.55);
    if(vMapUv.y<.499 && vMapUv.x>.5)diffuseColor.a*=1.-smoothstep(.04,.4,uBare);
  `)
  .replace('#include <color_fragment>',`#include <color_fragment>
    // Snow gathers in the foot of a tuft, so that it does not end in a straight cut.
    float tall=(vMapUv.y-.01)*length(vec2(dFdx(bladeWorld.y),dFdy(bladeWorld.y)))/max(1e-6,length(vec2(dFdx(vMapUv.y),dFdy(vMapUv.y))));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.715,.765),uFrost*step(vMapUv.y,.499)*(1.-smoothstep(.16,.235,tall+.02*tufts)));
  `)
  .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal*=faceDirection;
  `)
 })
 // A fern under a slab, or gone for the winter, throws no shadow on it.
 const coverShade=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:.34,side:T.DoubleSide})
 patch(coverShade,'alpe/crown shade',{uFrost:snow,uBare:winter,uLid:lid.map,uLand:lid.land,uNow:lid.now},s=>{
  s.vertexShader=lidLore+'uniform float uFrost,uBare;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.y-=uFrost*(uv.y<.499?.121:.035);
    if(uv.y<.499){
     transformed.y-=uBare*step(.25,uv.x)*2.;
     vec2 place=lidSeat(transformed.xz);
     if(all(lessThan(abs(place-.5),vec2(.49))))transformed.y=min(transformed.y,textureLod(uLand,place,0.).r+lidRoom(textureLod(uLid,place,0.))-.012);
    }
  `)
  s.fragmentShader='uniform float uBare;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(vMapUv.y<.499&&vMapUv.x>.5&&uBare>.5)discard;
  `)
 })
 const wood=new T.MeshLambertMaterial({map:diffuse('knotted_pine_bark'),vertexColors:true})
 // The painted map wraps a trunk once, whatever its girth. In reach the real
 // bark takes over, in metres: larch, spruce and beech in red, green and blue.
 const skin=new T.TextureLoader().load('./assets/corteccia.webp');skin.wrapS=skin.wrapT=T.RepeatWrapping;skin.anisotropy=8
 patch(wood,'alpe/rime',{uFrost:snow,uSkin:{value:skin}},s=>{
  s.vertexShader='attribute vec3 grain;varying vec3 vGrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGrain=grain;')
  s.fragmentShader='uniform float uFrost;uniform sampler2D uSkin;varying vec3 vGrain;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec4 painted=texture2D(map,vMapUv);
    vec2 gx=dFdx(vGrain.xy),gy=dFdy(vGrain.xy),slope=vec2(0.);
    float reach=vGrain.z>2.5?0.:1.-smoothstep(2.7,4.8,length(vViewPosition));
    if(reach>0.){
     vec3 kind=vGrain.z<.5?vec3(1.,0.,0.):vGrain.z<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.);
     float high=dot(textureGrad(uSkin,vGrain.xy,gx,gy).rgb,kind);
     slope=vec2(dot(textureGrad(uSkin,vGrain.xy+gx,gx,gy).rgb,kind),dot(textureGrad(uSkin,vGrain.xy+gy,gx,gy).rgb,kind))-high;
     slope*=reach*dot(kind,vec3(.019,.0085,.006));
     float off=high-dot(kind,vec3(.547,.393,.559));
     vec3 lit=1.+off*(kind.x*vec3(1.55,1.7,1.8)+kind.y*vec3(1.5,1.6,1.66)+kind.z*vec3(2.1,2.1,2.));
     painted.rgb=mix(painted.rgb,textureLod(map,vMapUv,6.).rgb*lit,reach);
    }
    // The knots in the painted map are a pine's. A beech is smooth from afar too.
    if(vGrain.z>1.5&&vGrain.z<2.5&&reach<1.){
     float far=textureGrad(uSkin,vGrain.xy,gx,gy).b-.559;
     painted.rgb=mix(mix(texture2D(map,vMapUv).rgb,textureLod(map,vMapUv,5.).rgb,.86)*(1.+1.7*far),painted.rgb,reach);
    }
    // The map is a pine. A spruce is greyer and a beech has hardly any colour.
    painted.rgb=mix(painted.rgb,vec3(dot(painted.rgb,vec3(.36,.5,.14))),vGrain.z<.5?.1:vGrain.z<1.5?.5:vGrain.z<2.5?.64:0.);
    diffuseColor*=painted;
  `).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    vec3 even=normal;
    if(reach>0.){
     vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);
     float det=dot(px,r1);
     normal=normalize(abs(det)*normal-sign(det)*(slope.x*r1+slope.y*r2));
    }
    if(length(vViewPosition)<.42 && abs(inverseTransformDirection(normal,viewMatrix).y)>.5) discard;
    // The point of a shoot has a normal straight up. Snow asks its real face.
    float skyward=inverseTransformDirection(vGrain.z>3.5?normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition))):mix(even,normal,.35),viewMatrix).y;
    float rime=smoothstep(.47,.93,skyward+min(diffuseColor.r,.6)*.34);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.81,.9),rime*uFrost*.89);
  `)
 })
 const stone=new T.MeshLambertMaterial({map:diffuse('mossy_rock')})
 const tiles=new T.MeshLambertMaterial({map:stone.map})
 const slate=new T.MeshLambertMaterial({map:stone.map})
 // Object-space projections follow each stone through every exposure.
 for(const mat of [stone,tiles,slate])patch(mat,'alpe/rock',{uFrost:snow,uDent:print},s=>{
  const io='varying vec3 alpeP,alpeN;\n'
  s.vertexShader=io+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   alpeP=(instanceMatrix*vec4(transformed,1.)).xyz;
   alpeN=inverseTransformDirection(transformedNormal,viewMatrix);
  `)
  s.fragmentShader=io+'uniform float uFrost;uniform sampler2D uDent;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 weight=pow(abs(alpeN),vec3(6.));
   weight/=max(.0001,dot(weight,vec3(1.)));
   vec3 pRock=alpeP*.64;
   diffuseColor.rgb*=texture2D(map,pRock.zy).rgb*weight.x+
                     texture2D(map,pRock.xz).rgb*weight.y+
                     texture2D(map,pRock.xy).rgb*weight.z;
  `).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   float facing=mix(inverseTransformDirection(normal,viewMatrix).y,alpeN.y,.81);
   float pits=texture2D(map,alpeP.xz*.9+alpeP.y*.4).g-.18;
   facing+=.62*pits+.07*sin(4.2*alpeP.x+alpeP.z*3.2)+.04*sin(23.*alpeP.x-17.*alpeP.z);
   float grain=dot(diffuseColor.rgb,vec3(.3,.5,.2));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grain),.47);
   // Snow falls from above. It caps the crown, catches on ledges and leaves
   // the flanks bare, with a wet dark line where it ends.
   float brink=mix(1.3,.56,sqrt(uFrost)),cap=smoothstep(brink-.05,brink+.07,facing)*smoothstep(0.,.02,uFrost);
   // The wind fills one side down to the ground and sweeps the rim on the
   // other. A bare rim all round would be a plate of snow, not a stone.
   vec2 bed=vec2((alpeP.x+32.)/46.,1.-(alpeP.z+15.)/52.);
   vec4 lay=texture2D(uDent,bed);
   if(lay.x>.02&&all(lessThan(abs(bed-.5),vec2(.49))))cap*=smoothstep(.36,.52,lay.x+1.3*dot(lay.yz-.502,vec2(.86,-.5))+.8*pits+.05*sin(41.*alpeP.x+29.*alpeP.z));
   // Cold dry gneiss is pale. Only the seam under the cap stays wet.
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grain)*vec3(1.02,1.,.95)*1.9+vec3(.062,.064,.066),.85*uFrost);
   diffuseColor.rgb*=1.-.35*uFrost*smoothstep(brink-.34,brink-.04,facing);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.9)*(.92+pits*.5),cap*.96);
   normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,cap*.45));
  `)
 })
 // Narrow stems and larger woody limbs share a single batched trunk mesh.
 const bark={position:[],uv:[],color:[],grain:[]},barkI=[]
 // Whose bark the next pieces wear: 0 larch, 1 spruce, 2 beech, 3 bare timber, 4 a shoot.
 let rind=3
 // Whole tiles round the stem and the same scale along it.
 const turns=r=>max(1,Math.round(TAU*r))
 // Prune shoots and their whole leaf cards at the outside face of the masonry.
 // Keep the random stream intact so the rest of the forest doesn't move.
 const inHouse=(x,y,z,pad=0)=>{
  if(x< -23||x>4.7||z< -16||z>7||y>6.05+pad)return false
  return min(cabin(x+3,z,.79),cabin(x+15,z+8,-.22))<.11+pad
 }
 function pole(x,y,z,X,Y,Z,r,R,hue,facets=7) {
  const axis=new T.Vector3(X-x,Y-y,Z-z),len=axis.length()
  axis.normalize()
  const side=new T.Vector3().crossVectors(axis,abs(axis.z)<.9?zAxis:xAxis).normalize()
  const front=new T.Vector3().crossVectors(side,axis)
  const idx=bark.position.length/3
  const offset=rng(0,.97)
  if(inHouse(X,Y,Z,R)||inHouse(x,y,z,r))return
  const tiles=turns(r),along=len*tiles/(TAU*max(r,.02))
  for(let i=0;i<=facets;i++){
   const a=TAU*i/facets,u=cos(a),v=sin(a)
   const dx=side.x*u+front.x*v,dy=side.y*u+front.y*v,dz=side.z*u+front.z*v
   bark.position.push(x+dx*r,y+dy*r,z+dz*r,X+dx*R,Y+dy*R,Z+dz*R)
   bark.uv.push(i/facets,offset,i/facets,offset+len/(.7+r*3))
   bark.grain.push(i/facets*tiles,offset,rind,i/facets*tiles,offset+along,rind)
   for(const k of [.83,1.05])bark.color.push(hue.r*k,hue.g*k,hue.b*k)
   if(i<facets){let n=idx+i*2;barkI.push(n,n+1,n+2,n+1,n+3,n+2)}
  }
  for(let i=1;i<facets-1;i++)barkI.push(idx+1,idx+3+i*2,idx+1+i*2)
 }
 const xAxis=new T.Vector3(1,0,0),zAxis=new T.Vector3(0,0,1)
 // The part of a trunk at arm's length: it spreads towards the roots, has
 // hollows between them and never is quite round. A pole goes on above it, so
 // that both together spend the same two draws as two poles.
 function bole(x,y,z,X,Y,Z,r,R,hue){
  const v=rng(0,.97),up=2.2,H=Y-y,sides=18,rings=15,tiles=turns(r),first=bark.position.length/3,p=x*7.3+z*3.1,feet=3+abs(Math.floor(p))%3
  if(!inHouse(X,Y,Z,R)&&!inHouse(x,y,z,r))for(let i=0;i<=rings;i++){
   const h=-.33+(up+.33)*(i/rings)**1.3,k=max(0,h/H),wide=r+(R-r)*k,flare=max(0,(.95-h)/1.28)**2.3*.72,calm=1-smooth(1.6,up,h)
   for(let j=0;j<=sides;j++){
    const a=TAU*j/sides,foot=.5+.5*sin(a*feet+p),uneven=calm*(.034*sin(3*a+p+h*1.7)+.022*sin(5*a-p-h*2.6)+.02*sin(h*6.1+2*a+p)),d=wide*(1+flare*(.45+.85*foot)+uneven-.012)
    bark.position.push(x+(X-x)*k+cos(a)*d,y+h,z+(Z-z)*k+sin(a)*d)
    bark.uv.push(j/sides,v+h/(.7+r*3));bark.grain.push(-j/sides*tiles,v+h*tiles/(TAU*r),rind)
    // Moss creeps up from the ground on the side away from the sun.
    const moss=.5*sat(1-(h-.1)/.75)*sat(.35-.8*sin(a+.4)+.3*foot),f=(.93+1.5*uneven)*(1-.3*flare*(1-foot))
    bark.color.push(hue.r*f*(1-.5*moss),hue.g*f*(1-.1*moss),hue.b*f*(1-.62*moss))
    if(i&&j){const n=first+i*(sides+1)+j,m=n-sides-1;barkI.push(m-1,n-1,n,m-1,n,m)}
   }
  }
  const k=up/H
  pole(x+(X-x)*k,y+up-.01,z+(Z-z)*k,X,Y,Z,r+(R-r)*k,R,hue,9)
 }
 // Slender, tapered shoots. Three faces per tip, sharing the existing bark draw.
 function shoot(x,y,z,X,Y,Z,r,tint){
  if(inHouse(x,y,z,r)||inHouse(X,Y,Z,r))return
  const axis=new T.Vector3(X-x,Y-y,Z-z).normalize()
  const side=new T.Vector3().crossVectors(axis,abs(axis.z)<.9?zAxis:xAxis).normalize()
  const front=new T.Vector3().crossVectors(side,axis)
  const first=bark.position.length/3
  for(let j=0;j<3;j++){
   const a=j*TAU/3,u=cos(a)*r,v=sin(a)*r
   bark.position.push(x+u*side.x+v*front.x,y+u*side.y+v*front.y,z+u*side.z+v*front.z)
   bark.color.push(tint.r,tint.g,tint.b)
   bark.uv.push(j*.25,0);bark.grain.push(0,0,4)
   barkI.push(first+j,first+3,first+(j+1)%3)
  }
  bark.position.push(X,Y,Z);bark.color.push(tint.r,tint.g,tint.b);bark.uv.push(.25,.58);bark.grain.push(0,0,4)
 }
 // Separate random stream so adding forks never moves the crown or shifts paths.
 function twigs(base,angle,length,r,tint,detail,fall,spring){
  const saved=seed
  const a=angle+rng(-.62,.62),rise=length*rng(.44,1.41)
  const dx=cos(a)*length,dz=sin(a)*length
  const {x,y,z}=base
  shoot(x,y,z,x+dx,y+rise,z+dz,r,tint)
  for(let j=0;j<(detail?3:1);j++){
   const t=.35+j*.242,b=a+(j%2?-1:1)*rng(.64,1.36),l=length*rng(.34,.68)
   const X=x+t*dx,Y=y+t*rise,Z=z+t*dz
   shoot(X,Y,Z,X+l*cos(b),Y+l*rng(.52,1.87),Z+l*sin(b),r*(.55-.09*j),tint)
    // The tips just above the walker need leaves even when the main
    // branch is edge-on. Short, offset shoots also break up the crown.
    if(fall){
     const w=Math.min(.44,length*.79)
     card(1,X,Y,Z,w*1.14,w,PI*.5-b,.91+.3*j,1.28-j,fall,spring,.037)
     card(1,X,Y,Z,w*.91,w*.84,PI*.5-b+.57,.68,-.44-j,fall,spring,.033)
    }
  }
  seed=saved
 }
 const clumps=new Map()
 let batch
 // Orient each spray by a local branch vector, and roll to shape a volume.
 // Slots 8 and 9 are the larch in place of the spruce in 0 and 2.
 function card(slot,x,y,z,w,h,azimuth,tilt,roll,autumn,summer,gust) {
  const larch=slot>7;if(larch)slot=(slot-8)*2
  // The eight cells for trees are half as wide as those for herbs.
  if(slot<4)w*=[.56,.58,.7,.7][slot]
  if(h<1.1&&y<.66){
   if(x< -10.29&&x> -17.52&&z>8.17&&z<10.62)return
   if(Math.abs(x+7.42)<1.12&&Math.abs(z-9.64)<.91)return
   if(Math.hypot(x-3.84,z-8.89)<.97)return
  }
  // Keep each shrub's full reach outside the rotated cabin footprints.
  if(slot===4){
   const cluster=sin(117*x+131*z+azimuth*27)
   h*=.93+.225*cluster
   // The two sprays bend with the same swathe, but break at different
   // angles. Keep the seed stream and the original crown clearance.
   const swathe=sin(2.17*x+.83*z+sin(2.76*z-.79*x))
   azimuth+=.42*cluster+.26*swathe
   tilt+=.13*sin(51*x-79*z)+.32*swathe*sin(azimuth+.81)
   w*=.93-.135*cluster
   roll+=.21*sin(37*z-x*23+azimuth)
  }
  if(slot>3&&y<.4&&behind(x,z)<.62)return
  if(y<2.62&&structure(x,z)<.09+Math.hypot(.54*w,h)&&h<3.9)return
  // Mix narrow seed stems and shorter, broader fans on the same atlas.
  const fine=slot===4?smooth(-.62,.63,sin(5*x-2*z)+.77*cos(3*azimuth+z)):0
  w*=1-.43*fine
  if(slot===4)h*=.82+.18*fine
  const bend=slot===4?h*(.19+.18*fine)*sin(3.3*x+1.2*z+azimuth):0
  const span=(x>=-32&&x<32&&z>=-32&&z<48)?16:42
  const key=span*1e4+Math.floor(x/span)*512+Math.floor(z/span)
  batch=clumps.get(key)
  if(!batch)clumps.set(key,batch={attrs:{position:[],uv:[],color:[],summer:[],normal:[],flex:[]},i:[],leaves:[],larch:[]})
  const g=batch.attrs,n=g.position.length/3
  const a=cos(azimuth),b=sin(azimuth),t=cos(tilt),p=sin(tilt),s=sin(roll),c=cos(roll)
  const wx=(c*a+s*b*t)*w*.5, wy=-s*p*w*.5, wz=(-c*b+s*a*t)*w*.5
  const dx=p*b*h+a*bend,dy=t*h-abs(bend)*.32,dz=p*a*h-b*bend
  if(inHouse(x,y,z)||inHouse(x+dx,y+dy,z+dz)||
     inHouse(x+dx*.5,y+dy*.5,z+dz*.5,.12)||[-1,1].some(s=>
      inHouse(x+s*wx,y+s*wy,z+s*wz)||inHouse(x+dx+s*wx,y+dy+s*wy,z+dz+s*wz)))return
  const u=slot<4?[larch?.125:0,.375,larch?.625:.5,.875][slot]:(slot%4)*.25,v=slot<4?.5:0,cell=slot<4?.125:.25,head=slot<4?.494:.47
  const side=slot<2?.55:.25
  const floor=slot<4?.75:.94
  g.position.push(x-wx,y-wy,z-wz,x+wx,y+wy,z+wz,x+wx+dx,y+wy+dy,z+wz+dz,x-wx+dx,y-wy+dy,z-wz+dz)
  const foot=slot<2?.014:.010
  const left=slot===4&&bend<0?.247:.003,right=cell-left
  g.uv.push(u+left,v+foot,u+right,v+foot,u+right,v+head,u+left,v+head)
  g.flex.push(0,0,gust,gust)
  for(let k=0;k<4;k++){
   const j=k>1?1:floor
   const h=(k===1||k===2?1:-1)*side
   g.normal.push(h*a+p*b*side,1,-h*b+p*a*side)
   g.color.push(autumn.r*j,autumn.g*j,autumn.b*j)
   g.summer.push(summer.r*j,summer.g*j,summer.b*j)
  }
  // Bow the tip of near foliage out of plane. Preserve the same topology,
  // so the seasonal leaf count and the shadow silhouette stay in step.
  if(slot<2&&x>-34&&x<14&&z>-13&&z<40&&h<3.6){
   const lift=Math.min(.168,h*.22)*sin(azimuth*17+x*29+z*11)
   g.position[(n+2)*3]+=b*lift
   g.position[(n+2)*3+1]+=lift*.42
   g.position[(n+2)*3+2]+=a*lift
   g.position[(n+3)*3]-=b*lift*.78
   g.position[(n+3)*3+1]-=lift*.41
   g.position[(n+3)*3+2]-=a*lift*.78
  }
  // Keep broadleaf sprays at the end of each draw. A stable shuffle thins
  // them across the entire crown, in both the color and shadow passes.
  if(slot===1||slot===3)batch.leaves.push(n)
  else if((slot===0&&x>-34&&x<14&&z>-13&&z<40&&y-ground(x,z)<6.5&&h>.21)||
          (slot===4&&x>-29&&x<12&&z>-6&&z<37&&h>.106)){
   // Fold both halves along a drooping, wind-bent midrib. The permanent
   // needles can use a denser mesh without changing winter leaf counts.
   const bow=Math.min(w,h)*.115
   const nx=-s*a+c*b*t,ny=-c*p,nz=s*b+c*a*t
   for(let j=0;j<3;j++){
    const f=j*.5,r=bow*(j===1?1.36:.43)
    const curl=j===1?bend*.32:0
    g.position.push(x+f*dx+nx*r-a*curl,y+f*dy+ny*r+abs(curl)*.52,z+f*dz+nz*r+b*curl)
    g.uv.push(u+cell*.5,v+foot+(head-foot)*f)
    g.flex.push(gust*f)
    g.normal.push(p*b*side,1,p*a*side)
    const lit=floor+(1-floor)*f
    g.color.push(autumn.r*lit,autumn.g*lit,autumn.b*lit)
    g.summer.push(summer.r*lit,summer.g*lit,summer.b*lit)
   }
   batch.i.push(n,n+4,n+5,n,n+5,n+3,n+3,n+5,n+6,n+4,n+1,n+5,n+1,n+2,n+5,n+5,n+2,n+6)
  }else batch.i.push(n,n+1,n+2,n,n+2,n+3)
  if(larch)batch.larch.push([n,g.position.length/3])
  return true
 }
 const treePoints=[]
 // Old coppiced beeches along the mule track. Build continuous, tapered bark
 // rings around a crooked spline rather than intersecting separate cylinders.
 function limb(points,r0,r1,tint,sides=7,steps=6){
  const curve=new T.CatmullRomCurve3(points)
  const frame=curve.computeFrenetFrames(steps,false)
  const len=curve.getLength(),v=rng(0,1),phase=rng(0,TAU),mean=max(.02,r0*.7+r1*.3),tiles=turns(mean),along=len*tiles/(TAU*mean)
  for(let i=0;i<=steps;i++){
   const t=i/steps,p=curve.getPointAt(t),width=r1+(r0-r1)*(1-t)**1.22
   for(let j=0;j<=sides;j++){
    const a=j*TAU/sides,flute=.9+.13*sin(3*a+phase+t*2)+.09*cos(a*5+.7*t)
    const q=p.clone().addScaledVector(frame.normals[i],cos(a)*width*flute).addScaledVector(frame.binormals[i],sin(a)*width*flute)
    const n=bark.position.length/3
    bark.position.push(q.x,q.y,q.z)
    bark.uv.push(j/sides,v+t*len/(.67+r0*3));bark.grain.push(j/sides*tiles,v+t*along,rind)
    const k=(.90+.09*t)*flute
    bark.color.push(tint.r*k,tint.g*k,tint.b*k)
    if(i&&j)barkI.push(n-sides-2,n-sides-1,n,n-sides-2,n,n-1)
   }
  }
  return curve
 }
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 const step=(o,a,d,up)=>o.clone().add(V(d*cos(a),up,d*sin(a)))
 // Root shoulders fade into the slope at different heights and distances.
 function roots(origin,r,tint,old){
  const saved=seed,count=Math.floor(old?rng(4,8):rng(3,6)),phase=rng(0,TAU)
  for(let j=0;j<count;j++){
   const a=phase+(j+rng(-.28,.28))*TAU/count,bend=rng(-.36,.36)
   const reach=r*(old?rng(3.6,7.2):rng(2.8,5.4)),width=r*(old?rng(.52,1.06):rng(.39,.73))
   const along=(angle,d,h)=>{
    const p=step(origin,angle,reach*d,0)
    p.y=ground(p.x,p.z)+h
    return p
   }
   const base=step(origin,a,r*.53,r*rng(.51,1.65))
   const knee=along(a,.4,width*rng(-.19,.36))
   const tip=along(a+bend,1,-.14)
   const middle=along(a+bend*.38,.69,width*rng(-.63,-.18)-.033)
   limb([base,knee,middle,tip],width,.012,tint,old?9:8,old?8:6)
   if(old&&chance(.35))limb([knee,along(a-bend*.44,.69,.01),along(a-bend-.24,.95,-.11)],width*.42,.01,tint,5,4)
  }
  // Preserve the following crown, planting and ground detail streams.
  seed=saved
  for(let j=0;j<(old?48:12);j++)rng()
 }
 function coppice(x,y,z,h,r,fall,summer){
  const tint=col(pick([0xe4d7bb,0xffefde,0xeee7e0])).multiplyScalar(2.95)
  const origin=V(x,y+.16,z),dir=rng(0,TAU)
  // Upright leader, low split, dogleg, twisted veteran and leaning stool.
  // Keep the crown's random stream independent of the stem profile.
  const habit=seed%5,lift=rng(.102,.174)
  const [lean,first,rise,turn,second,topTurn,last,girth]=[
   [.29,.038,1.44,.17,.035,-.92,.048,1.88],
   [.34,.051,.63,.85,.081,1.41,.044,2.08],
   [.09,.011,1.36,1.92,.106,1.34,.021,2.47],
   [.48,.068,1,-1.6,.071,-2.38,.098,2.32],
   [-.42,-.075,1.19,.53,-.038,.16,.024,2.13]
  ][habit]
  const neck=step(origin,dir,r*lean,.61),fork=step(neck,dir+.36,h*first,h*lift*rise)
  const elbow=step(fork,dir+turn,h*second,h*(habit===1?.243:.198))
  const head=step(elbow,dir+topTurn,h*last,h*.208)
  limb([step(origin,dir,0,-.32),origin,neck,fork,elbow,head],r*girth,r*.27,tint,18,22)
  roots(origin,r,tint,true)
  let secondFork=fork
  if(habit===1){
   const side=step(neck,dir-2.84,h*.073,h*.124)
   secondFork=step(side,dir-2.19,h*.034,h*.087)
   limb([origin,step(neck,dir-2.66,r*.86,.08),side,secondFork],r*1.39,r*.68,tint,10,10)
  }
  function fan(base,angle,length,lift,thick,depth){
   const bend=rng(-.62,.62)
   const k=step(base,angle+bend,length*.38,lift*.58)
   const end=step(k,angle-bend*.63,length*.62,lift*.42)
   const branch=limb([base,k,end],thick,depth?thick*.29:.008,tint,depth?7:5,depth?6:3)
   if(depth){
    for(let j=0;j<3;j++){
     const b=angle+(j-1)*rng(.69,1.31)+bend*.67
     fan(branch.getPointAt(.39+.3*j),b,length*rng(.52,.83),h*rng(.027,.158),thick*.46,depth-1)
    }
   }else{
    twigs(end,angle,h*(.055+.018*sin(end.x*13+end.z*7)),.013,tint,true)
    twigs(branch.getPointAt(.48),angle+1.22,h*.041,.012,tint,false)
    const brightness=rng(.66,1.23)*(.68+.43*sat((end.y-y)/h))
    const gold=fall.clone().lerp(col(pick([0xf6b03b,0xc14a1e,0xce7324])),.25).multiplyScalar(brightness)
    const green=summer.clone().multiplyScalar(brightness)
    for(let j=0;j<8;j++){
     const p=branch.getPointAt(rng(.31,1)),a=angle+rng(-1.6,1.6),size=rng(.49,1.19)
     card(1,p.x,p.y,p.z,size*rng(.88,1.37),size,a,rng(.17,1.94),rng(-PI,PI),gold,green,rng(.034,.063))
    }
   }
  }
  fan(fork,dir+.47,h*.177,h*.238,r*.78,2)
  fan(secondFork,dir-2.69,h*.187,h*.146,r*(habit===1?.74:.57),2)
  fan(elbow,dir+1.93,h*.158,h*.187,r*.64,2)
  fan(elbow,dir-.91,h*.168,h*.106,r*.45,2)
  fan(head,dir+3.1,h*.125,h*.157,r*.34,2)
  fan(head,dir-.34,h*.092,h*.187,r*.32,2)
 }
 function tree(x,z,h,pine,detail,pigment) {
  const y=ground(x,z)-.16
  const evergreen=pine&&chance(.5)
  // Beeches turn copper, larches gold. The coppice by the path takes the place of a larch.
  const stools=detail&&woodland(x,z)&&path(x,z)<6.1&&(!pine||!evergreen)&&x>-34&&x<17&&z>-15&&z<40
  const autumn=col(evergreen?pick([0x4d6640,0x36513a,0x4e6440,0x354c36]):pick(pine&&!stools?[0xeab043,0xf4bd48,0xdca238,0xe0ac3c,0xd9b34c,0xd29a3a,0xf6c558]:[0xdb9a45,0xdca84e,0xb86a38,0xc9963f,0xcba650,0xb47440,0xdcaa5a]))
  if(pigment)autumn.setHex(pigment)
  const larch=pine&&(pigment?autumn.g<=autumn.r:!evergreen),needles=larch?8:0
  const summer=(pigment?autumn.g>autumn.r:evergreen)?autumn:col(pine?0x709950:pick([0x79a244,0x659744,0x96af44]))
  if(!detail){
   let a=rng(0,PI),w=h*(pine?.63:1.07)
   // Beyond the foot of the near spur a tree would stand in the hillside. Half
   // a crown, cut by the slope, is worse than none.
   const u=(18.48-z)/Math.hypot(x+2.78,18.48-z),v=(x+2.78)/Math.hypot(x+2.78,18.48-z)
   if([-.4,0,.4].some(k=>foothill(x+k*w*u,z+k*w*v)>y+h*.2))return
   if(!pine&&Math.hypot(max(-30-x,x-14,0),max(-13-z,z-37,0))<12.5){
    // Just behind the fence. Its bare crown has to stand up to a close look:
    // arms that bend upwards, twigs on them and shoots on the twigs.
    const saved=seed,hue=col(0xd3cec4).multiplyScalar(2.3),at=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f),foot=[x,y-.43,z],waist=[x+.012*h*sin(z),y+h*.46,z+.012*h*cos(x)],neck=[x-.01*h*sin(z*2),y+h*.74,z]
    const stem=(p,q,r,R,n)=>pole(...p,...q,r,R,hue,n)
    rind=2;stem(foot,waist,h*.017,h*.0105,8);stem(waist,neck,h*.0105,h*.005,6);shoot(...neck,x+.02*h*cos(z),y+h*.93,z,h*.005,hue)
    for(let j=0;j<16;j++){
     const b=a+j*2.4+.5*sin(j*3.1+x),t=.34+j*.036,d=h*.27*sqrt(1-((t-.59)/.32)**2)*(.82+.18*sin(j*5.3+z)),low=min(t-.05,max(.22,t-d/h*.8)),root=low<.46?at(foot,waist,low/.46):at(waist,neck,min(1,(low-.46)/.28))
     const tip=[x+cos(b)*d,y+h*t,z+sin(b)*d],c=b+.5*sin(j*4.1),bow=at(root,tip,.52);bow[0]+=.05*h*cos(c+1.57)*sin(j*7);bow[2]+=.05*h*sin(c+1.57)*sin(j*7);bow[1]-=.16*(tip[1]-root[1])
     const wide=h*(.0062-.0002*j);stem(root,bow,wide,wide*.58,5);stem(bow,tip,wide*.58,h*.0008,4)
     for(let k=0;k<7;k++){
      const f=.24+.108*k,q=f<.52?at(root,bow,f/.52):at(bow,tip,(f-.52)/.48),e=(.3+d*.42)*(1.05-.6*f),g=b+(k%2?1:-1)*(.62+.3*sin(k*5+j)),end=[q[0]+cos(g)*e,q[1]+e*(.62+.25*sin(k*3+j*2)),q[2]+sin(g)*e]
      shoot(...q,...end,h*.0016,hue)
      for(let u=0;u<3;u++){const s=at(q,end,.3+.24*u),v=g+(u%2?.75:-.75),l=e*(.42-.06*u);shoot(...s,s[0]+cos(v)*l,s[1]+l*(.7+.2*sin(u+k)),s[2]+sin(v)*l,h*.0008,hue)}
     }
    }
    rind=3;seed=saved
   }else if(!pine){
    const hue=col(0xc9bdb0).multiplyScalar(1.3)
    shoot(x,y-.43,z,x,y+h*.86,z,h*.019,hue)
    // Rising arms with a few twigs. They end inside the painted crown, and in
    // winter they are all that is left of it.
    for(let j=0;j<14;j++){
     const b=a+j*2.4+.5*sin(j*3.1+x),t=.36+j*.037,d=h*.26*sqrt(1-((t-.59)/.31)**2)*(.85+.15*sin(j*5.3+z)),X=x+cos(b)*d,Z=z+sin(b)*d,low=y+h*t-d*.75,up=d*.75
     shoot(x,low,z,X,low+up,Z,h*.0052,hue)
     for(let k=0;k<4;k++){
      const f=.3+.17*k,c=b+(k%2?.85:-.85)+.3*sin(k*7+j),e=d*(.5-.07*k),px=x+(X-x)*f,py=low+up*f,pz=z+(Z-z)*f
      shoot(px,py,pz,px+cos(c)*e,py+e*.7,pz+sin(c)*e,h*.0026,hue)
     }
    }
   }
   for(let j=0;j<2;j++)card(larch?9:pine?2:3,x,y-.25,z,w,h,a+j*PI/2,0,0,autumn,summer,.055)
   return
  }
  let r=h*(pine?.018:.023)
  rind=pine&&!stools?larch?0:1:2
  const barkTint=col(pine?larch?0xe2c2a8:0xd3cabd:0xf6f6ef).multiplyScalar(pine?larch?1.75:1.8:2.95)
  const sx=rng(-.04,.04)*h,sz=rng(-.04,.04)*h
  if(stools){
   block(x-r,z-r,x+r,z+r)
   // Give each old tree an independent seed. Advance the original stream by
   // its former trunk, six roots, branch angles and sprays to preserve layout.
   const previous=seed
   stand.push({x,z,h,r,kind:'beech',stools:true,tone:autumn.getHex()})
   coppice(x,y,z,h,r,autumn,summer)
   seed=previous
   for(let i=0;i<16+(pine?49*5+17:18*35);i++)rng()
   return
  }
  const top=pine?.99:.83
  const hero=!pine&&x===-7.4
  if(hero){
   // Keep the opening beech's crown in its original frame. One continuous
   // fluted trunk consumes the same two texture offsets as the ordinary poles.
   const trunk=(t,b)=>new T.Vector3(x+sx*t+b*r,y+h*t,z+sz*t-b*r*.47)
   limb([trunk(-.04,0),trunk(.07,.12),trunk(.21,-.36),trunk(.37,.23),
    trunk(.52,-.21),trunk(.69,.16),trunk(top,0)],r*1.55,.027,barkTint,20,28)
  }else{
   if(path(x,z)<11)bole(x,y,z,x+sx*top,y+h*top,z+sz*top,r,pine?.009:.038,barkTint)
   else{
    pole(x,y-.33,z,x,y+.58,z,r*1.53,r,barkTint,9)
    pole(x,y+.56,z,x+sx*top,y+h*top,z+sz*top,r,pine?.009:.038,barkTint,9)
   }
  }
  if(x>-34&&x<17&&z>-15&&z<40){
   block(x-r,z-r,x+r,z+r)
   stand.push({x:x+sx*1.3/h,z:z+sz*1.3/h,h,r:r*(1-1.3/h),kind:pine?larch?'larch':'spruce':'beech',tone:autumn.getHex()})
   roots(V(x,y+.16,z),r,barkTint,false)
  }
  const n=pine?49:18, a0=rng(0,PI), bare=pine?rng(.14,.32):rng(.22,.38)
  for(let i=0;i<n;i++){
   const t=bare+(top-bare)*i/n,angle=a0+i*2.4+rng(-.25,.25)
   const bright=rng(.63,1.24)*(.71+.44*t)
   const fall=autumn.clone().multiplyScalar(bright),spring=summer.clone().multiplyScalar(bright)
   const X=x+t*sx,Y=y+h*t,Z=z+t*sz
   const len=pine?h*(1.03-t)**.74*rng(.18,.32):h*(1-t)**.44*rng(.26,.47)
   const bend=pine?rng(1.22,1.94)-t*.29:rng(.48,1.38)
   const ux=sin(bend)*sin(angle),uy=cos(bend),uz=sin(bend)*cos(angle)
   const stem=len*(pine?.45:.82)
   let arm
   if(hero){
    const point=(t,b)=>new T.Vector3(X+ux*stem*t+b*uz,Y+uy*stem*t+.45*b,Z+uz*stem*t-b*ux)
    const saved=seed
    arm=limb([point(0,0),point(.37,.14),point(.71,-.1),point(1,0)],r*(1-t)*.67,.015,barkTint,8,8)
    seed=saved;rng()
   }else if(!pine||i%3===0)pole(X,Y,Z,X+ux*stem,Y+uy*stem,Z+uz*stem,r*(1-t)*(pine?.31:.51),.016,barkTint,5)
   // Within sight of the path an arm swells where it leaves the trunk.
   if(!hero&&!pine&&h*t<4.6&&path(x,z)<11){
    const saved=seed,wide=r*(1-t)*.51,out=d=>V(X+ux*d*r,Y+uy*d*r,Z+uz*d*r)
    limb([out(.15),out(1.2),out(2.3),out(3.8)],wide*1.55,wide*.5,barkTint,9,4)
    seed=saved
   }
   // Bare in winter, a larch shows every arm.
   if(larch)shoot(X,Y,Z,X+ux*len*.92,Y+uy*len*.92,Z+uz*len*.92,.006+r*(1-t)*.3,barkTint)
   if(pine){
    card(needles,X,Y,Z,len*1.29,len*1.18,angle,bend,rng(-.43,.43),fall,spring,.061)
    card(needles,X,Y,Z,len*.97,len*1.12,angle,bend,1.56,fall,spring,.054)
    if(path(X,Z)<4&&Y<ground(X,Z)+4.5){
     card(needles,X,Y,Z,len*.86,len*.93,angle+.38,bend+.28,-.84,fall,spring,.044)
     card(needles,X,Y,Z,len*.79,len*.87,angle-.37,bend-.33,.87,fall,spring,.049)
    }
    // The older, drooping lateral twigs overlap the next whorl; fresh shoots
    // turn up towards the light at the tip, softening the conifer silhouette.
    const sz=len*(.74+.16*cos(i*1.79))
    const ax=X+ux*len*.34,ay=Y+uy*len*.34,az=Z+uz*len*.34
    card(needles,ax,ay,az,sz*1.4,sz,angle+.46,bend+.64,1.05+sin(i)*.52,fall,spring,.077)
    card(needles,ax,ay,az,sz*1.25,sz*.88,angle-.55,bend-.49,-1.12,fall,spring,.067)
    if(i%2===0)card(needles,X,Y,Z,len*.96,len*.89,angle-.84,bend-.29,.86,fall,spring,.081)
   }else{
    for(let j=0;j<6;j++){
     const d=stem*rng(.43,1),a=angle+rng(-1.32,1.32),b=rng(.28,1.55)
     const size=h*rng(.14,.28)
     if(hero||j%2===0){
      const base=hero?arm.getPointAt(d/stem):new T.Vector3(X+d*ux,Y+d*uy,Z+d*uz)
      const close=hero||x>-29&&x<8&&z>10&&z<35
      twigs(base,PI*.5-a,size*(close?.38:.64),h*(close?.00185:.0028),barkTint,hero,close&&fall,spring)
     }
     const offshoot=hero?arm.getPointAt(d/stem):V(X+d*ux,Y+d*uy,Z+d*uz)
     const span=hero?size*.8:size
     card(1,offshoot.x,offshoot.y,offshoot.z,span*1.32,span,a,b,rng(-PI,PI),fall,spring,.09)
    }
   }
  }
  card(pine?needles:1,x+sx*top,y+h*(top-.15),z+sz*top,h*.27,h*.26,a0,.13,.4,autumn,summer,.106)
  // Seen from any side the leader ends in a tip.
  if(pine)for(const turn of [1.05,2.09])card(needles,x+sx*top,y+h*(top-.12),z+sz*top,h*.2,h*.22,a0+turn,.05,0,autumn,summer,.09)
 }
 function plant(x,z,h,pine,detail){
  // Leave the terrace sightline open. Keep the original spacing samples
  // so the seeded forest beyond the garden stays in place.
  const depth=x>-18&&x< -9.8&&z>10.1&&z<15.75?z+5.6:z
  tree(x,depth,h,pine,detail)
  treePoints.push([x,z,h,depth])
 }
 // Opening from the trail is framed by two trees. Preserve the eastern views.
 for(const [x,z,h,pine] of [[-7.4,14.7,9.1,0],[7,13,7.8,1],[-20,3,9.7,1],[-20.61,-7.38,10.1,1],[-21,-5,7.9,1],[13,1,7.5,1],[-21.4,1,7.5,0],[-11.3,-14,9.7,1],[3,-17,7,1],[10.3,-15,7.2,1],[-16,17,9.9,0]])plant(x,z,h,pine,true)
 for(let i=0;i<1900;i++){
  const x=rng(-51,38),z=rng(-37,58)
  if(x>=-19.6&&x<=12.6&&z>-14&&z<12.8 || z>8&&z<19&&abs(x)<5.8 || path(x,z)<2.18)continue
  const near=x>=-34&&x<=17&&z>=-18&&z<40
  if(z<1&&x>-18&&x<25&&z>-20&&chance(.89))continue
  const sep=near?3.41:2.95
  if(treePoints.some(([a,b])=>(a-x)**2+(b-z)**2<sep*sep))continue
  const pine=z<7||chance(.54)
  plant(x,z,rng(5.4,12.8),pine,near)
 }
 for(let i=0;i<1750;i++){
  const x=rng(-92,91),z=rng(-98,90)
  if(x>-49&&x<35&&z>-36&&z<55) continue
  tree(x,z,rng(6,16),chance(.83),false)
 }
 // Small uneven stands frame the two shoulders of the saddle. The central
 // chute remains treeless to preserve the view down into the valley.
 const reserve=seed, fir=0x304b3a, moss=0x516338, ochre=0xf3b63f, bronze=0xd09a38, russet=0xe2ac46
 // The slope goes on above the forest. Its rim stood bare against the sky, as
 // round as a loaf, so the wood climbs over it.
 for(let i=0,rim=[];i<2400&&rim.length<420;i++){
  const x=rng(-110,40),z=rng(-110,110)
  if(x>-90&&z<88||ground(x,z)<7||rim.some(([a,b])=>(a-x)**2+(b-z)**2<10))continue
  rim.push([x,z]);tree(x,z,rng(8,17),chance(.83),false)
 }
 for(const [x,z,crown,tint] of [
  [-24,-9,9,fir],[-21,-9.9,8.6,ochre],[-23.8,-13,11.5,moss],
  [-21,-11.96,10.9,bronze],[-19.7,-13.22,7.8,fir],[-22,-14,9.2,russet],
  [-17.76,-13.41,8.8,ochre],[-16.2,-12.8,8.2,moss],[-14.5,-12.5,7.36,bronze],
  [3.89,-12,5.6,fir],[5.5,-12.6,5.87,ochre],[7.48,-12.1,4.23,moss],[8.51,-14.2,3.78,bronze],
  [15.35,-13.54,5.58,bronze],[16.86,-12.12,6.64,moss],[18.1,-10.4,7.8,fir],
  [14.72,-9.3,4.68,fir],[14.53,-6.74,8.34,ochre],[13.22,-5.7,5.38,bronze],
  [14.6,-4.2,6.03,russet]
 ])tree(x,z,crown-ground(x,z),true,true,tint)
 // The small trees of the gathering spots, in the same bark. Their shape hangs
 // on the spot alone, so it is the same in every season.
 const trailWood=Object.keys(standing).map(i=>timber(+i,treeFeet[i],gatheringSites[i],ground))
 for(const {limbs,twigs,thorns,foot:[x,z],tint:[hue,k],rind:kind} of trailWood){
  const tone=col(hue).multiplyScalar(k),fine=tone.clone().multiplyScalar(1.1),vec=q=>new T.Vector3(...q)
  rind=kind
  for(const l of limbs)limb(l.pts.map(vec),l.r0,l.r1,tone,l.sides,l.steps)
  for(const {at,end,w} of twigs)shoot(...at,...end,w,fine)
  for(const [a,b] of thorns)shoot(...a,...b,.0016,fine)
  block(x-.1,z-.1,x+.1,z+.1)
 }
 const trailCrowns=trailTrees(trailWood,wind)
 root.add(trailCrowns.mesh)
 seed=reserve
 rind=3

 // Alpine pasture railing, with irregular hand-hewn split rails held by pairs
 // of pegs. Collision follows the posts rather than one oversized enclosing box.
 const faded=col(0xffedd2).multiplyScalar(2.36)
 function rails(x,z,X,Z,count) {
  let previous
  for(let i=0;i<=count;i++){
   const a=x+(X-x)*i/count, b=z+(Z-z)*i/count,y=ground(a,b)
   const top=y+rng(.98,1.14)
   pole(a,y-.24,b,a,top,b,.077,.057,faded)
   if(previous) {
    const [px,py,pz]=previous
    const dx=a-px,dz=b-pz
    const d=Math.hypot(dx,dz)
    for(const k of [.16,.61]){
     const offx=-dz*.081/d,offz=dx*.081/d
     pole(px+offx-dx*.055,py-k,pz+offz-dz*.055,a+offx+dx*.055,top-k,b+offz+dz*.055,.052,.062,faded,6)
     for(const t of [0,.03]){
      const q=top-k+t
      pole(a-1.95*offx,q,b-1.95*offz,a+1.95*offx,q,b+1.95*offz,.016,.023,faded,5)
     }
    }
    block(min(px,a)-.06,min(pz,b)-.06,max(px,a)+.06,max(pz,b)+.06)
   }
   previous=[a,top,b]
  }
 }
 rails(-10.43,-9.65,11,-9.65,10)
 rails(11,-9.65,11,11,10)
 attach('Larches · Beech · Split rails',new T.Mesh(geometry(bark,barkI),wood))

 // Shadows baked into the receiving hillside supply contact occlusion even on
 // devices with a very small real-time shadow frustum.
 const stamps=new Map()
 function stamp(x,z,r,amount) {
  if(x<-48||x>48||z<-32||z>48)return
  for(let a=Math.floor((x-r)/4);a<=Math.floor((x+r)/4);a++){
   for(let b=Math.floor((z-r)/4);b<=Math.floor((z+r)/4);b++){
    const k=a*512+b
    if(!stamps.has(k))stamps.set(k,[])
    stamps.get(k).push({x,z,s:1/(r*r),amount})
   }
  }
 }
 function ambient(x,z){
  let factor=.96
  const group=stamps.get(Math.floor(x/4)*512+Math.floor(z/4))
  if(!group)return factor
  for(const item of group){
   const v=1-((x-item.x)**2+(z-item.z)**2)*item.s
   if(v>0)factor*=1-v*v*item.amount
  }
  return max(factor,.32)
 }
 for(const [x,,h,z] of treePoints){
  stamp(x,z,h*.33,.24)
  stamp(x,z,h*.084,.58)
 }
 for(const [x,z] of [[-4,6],[5,6],[3,3],[9,4],[-10,5]])stamp(x,z,1.48,.32)

 // Deformed garnet schist and shallow flagstones. Instanced and grouped by
 // profile. All vertices in a primitive undergo the same analytic deformation
 // at shared positions so the faceted silhouettes stay watertight.
 const rocks=[[],[],[]], tracer=new T.Object3D()
 function boulder(x,z,xr,yr,zr,k,a) {
  // Reserve a continuous walking apron at the starting overlook.
  if(opening(x,z)<max(xr,zr)+.943){yr=min(.012,yr*.13);xr*=.38;zr*=.38}
  if(Math.hypot(x+2.78,z-18.48)<Math.max(xr,zr)+1.47){
    yr=Math.min(.082,yr);xr*=.46;zr*=.46
  }
  const v=rocks[k], s=.08
  const dx=(ground(x+s,z)-ground(x-s,z))/(2*s),dz=(ground(x,z+s)-ground(x,z-s))/(2*s)
  tracer.position.set(x,ground(x,z)-yr*(k===2?.14:.22),z)
  if(opening(x,z)<max(xr,zr)+.428)tracer.position.y-=yr+.055
  if(x>-17.47&&x< -12.83&&z>8.18&&z<10.34)tracer.position.y-=.36
  tracer.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize())
  tracer.rotateY(a)
  tracer.scale.set(xr,yr,zr)
  tracer.updateMatrix()
  const tint=col(pick(k===2?[0xffeed6,0xffefe4,0xe5ded0,0xffedd3,0xe0d7ca]:[0xf9efe7,0xdad1be,0xf5e8c5,0xbac2bd,0xe5e5dd])).multiplyScalar(k===2?rng(.9,1.6):rng(.69,1.2))
  v.push({matrix:tracer.matrix.clone(),tint})
  if(k!==1)stamp(x,z,1.49*max(xr,zr),k===2?.31:.62)
  if(yr>.43&&x>=-34&&x<17&&z>=-16&&z<=38){
   const r=min(xr,zr)*.82
   block(x-r,z-r,x+r,z+r)
  }
 }
 for(let i=0;i<394;i++){
  const x=rng(-57,49),z=rng(-46,59)
  if(x>-20&&x<12&&z>-11&&z<12||path(x,z)<3.2||z>10&&z<19&&abs(x)<5)continue
  const size=chance(.23)?rng(.9,1.65):rng(.33,.86)
  for(let n=0;n<4;n++){
   const k=n?size*rng(.19,.69):size
   const a=rng(0,TAU),dist=n?size*rng(.72,1.5):0
   let u=x+cos(a)*dist,v=z+sin(a)*dist
   if(path(u,v)<1.89+k||u>-19&&u<11.5&&v>=-10&&v<=10)continue
   boulder(u,v,k,k*rng(.47,1.08),k*rng(.75,1.36),0,a)
  }
 }
 // Pebbles at the path shoulders, with nuggets of schist in the gravel.
 for(let i=0;i<4900;i++){
  const x=rng(-29,13),z=rng(-12,35)
  if(structure(x,z)<.03)continue
  // Keep loose gravel pebbles clear of the carpenter's bench legs.
  {const dx=x+4.39,dz=z-8.09,c=cos(.34),sn=sin(.34),lx=dx*c-dz*sn,lz=dx*sn+dz*c;if(abs(lx)<1.52&&abs(lz)<.52)continue}
  const k=path(x,z),r=rng(.028,k<1?.094:.18)
  if(k>1.68&&chance(.44))continue
  const gravel=k<.54&&z<12&&z>-6&&x>-17?r*.42:r
  boulder(x,z,gravel,gravel*rng(.23,.7),gravel*rng(.67,1.21),1,rng(0,TAU))
 }
 const forestSeed=seed
 for(let k=0;k<360;k++){
  const x=rng(-29,4),z=rng(5,37),d=path(x,z)
  if(!woodland(x,z)||d<1.07||d>4.7||wear(x,z)<.21)continue
  const r=rng(.13,.39)
  boulder(x,z,r,r*.45,r*rng(.8,1.43),0,rng(0,TAU))
 }
 seed=forestSeed
 const placed=[]
 for(const {a,b,dx,dz} of segments){
  const l=Math.hypot(dx,dz),ang=Math.atan2(dx,dz)
  for(let t=.11;t<l;t+=rng(.34,.58)){
   const u=a+dx*t/l,v=b+dz*t/l
   const yard=u>-18&&u<10&&v<13&&v>-6
   if(yard||chance(.64))continue
   for(let j=-1;j<=1;j++){
    const shift=j*.39+rng(-.092,.092),x=u+shift*dz/l,z=v-shift*dx/l
    const r=rng(.132,.33)*(j?.78:1)
    if(chance(j?.43:.09)||structure(x,z)<.025||placed.some(([X,Z,s])=>(x-X)**2+(z-Z)**2<((s+r)*.86)**2))continue
    boulder(x,z,r,rng(.035,.078),r*rng(.7,1.22),2,ang+rng(-.71,.71))
    placed.push([x,z,r])
   }
  }
 }
 rocks.forEach((entries,index)=>{
  let geo=index===2?new T.DodecahedronGeometry(1,1):new T.IcosahedronGeometry(1,1)
  // Welded corners take the light like worn stone. Split slabs keep their facets.
  if(index<2){geo.deleteAttribute('normal');geo.deleteAttribute('uv');geo=mergeVertices(geo);geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))}
  const attr=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
   const r=1+.14*sin(8*x+2.9*z)*cos(y*6+3*z)+.052*cos(x*18+y*4.5)
   attr.setXYZ(i,x*r,(index===2?Math.sign(y)*abs(y)**.35:y)*r,z*r)
   uv.setXY(i,(x+z*.21)*.45,(z+y*.65)*.45)
  }
  geo.computeVertexNormals()
  const mesh=new T.InstancedMesh(geo,[stone,tiles,slate][index],entries.length)
  entries.forEach(({matrix,tint},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)})
  attach(['Lichened gneiss','Brook gravel','Hand-set schist'][index],mesh,index!==1)
 })

 // Split schist from the two doorsteps down to the bench and the meadow.
 // A small crown, chipped bevel and darker buried edge keep the stones legible
 // at a grazing angle. Each slab samples a different part of the lichen map.
 const pavingSeed=seed,flags={position:[],color:[],uv:[]},flagI=[],laid=[]
 seed=86541
 const paving=new T.MeshLambertMaterial({map:pickTex('schist.webp'),vertexColors:true,flatShading:false})
 patch(paving,'alpe/paving',{uFrost:snow,drift:{value:turf.map}},s=>{
   const io='varying vec3 pavingPos;\n'
   s.vertexShader=io+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pavingPos=position;')
  s.fragmentShader=io+'uniform sampler2D drift;uniform float uFrost;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    vec2 p=pavingPos.xz;
    float smear=texture2D(drift,p*.33).r*.67+texture2D(drift,p*.072).g*.33;
    float worn=sin(dot(p,vec2(2.57,-1.7)))*.18+sin(p.x*1.4+2.1*p.y)*.16;
    float facing=inverseTransformDirection(normal,viewMatrix).y;
    float topFace=smoothstep(-.15,1.2,facing+.72*(smear-.16));
    float pack=smoothstep(.36,1.33,uFrost*.91+worn+smear*.61)*smoothstep(0.,.02,uFrost);
    float grain=dot(diffuseColor.rgb,vec3(.3,.5,.2));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grain),.31);
    float seam=(1.-topFace)*smoothstep(.04,.22,smear);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.65,.49,.36),.72*seam);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.55,.62)*(.79+.87*smear),pack*(.49+.48*topFace));
  `)
 })
 wetStone([stone,tiles,slate,paving],rain)
 function flag(x,z,a,w,d){
  if(structure(x,z)<.18||laid.some(([u,v,r])=>(x-u)**2+(z-v)**2<(d+r)**2))return
  if(x>7.08&&x<10.16&&z>3.05&&z<5.14)return
  // Across the bend, keep the wide face from clipping its neighbour.
  for(const [u,v,r,span] of laid){
    const gap=Math.hypot(u-x,v-z)
    if(gap<r+d+.18&&Math.abs((u-x)*cos(a)-(v-z)*sin(a))>gap*.66)w=Math.max(.115,Math.min(w,gap-(span||r)-.038))
  }
  laid.push([x,z,d,w])
  const bench=Math.hypot(x+4.39,z-8.09)
  const h=rng(.024,.056)*min(1,w*3.45),c=cos(a),s=sin(a),tilt=rng(-.016,.016)
  const tint=col(pick([0xcac0ac,0xaea694,0xc3b396,0xbab4aa,0xada797])).multiplyScalar(rng(.73,1.12))
  const count=9,first=flags.position.length/3,phase=rng(0,.55),U=rng(),V=rng()
  // Keep all five layout draws per corner. Chipping and gravel get a
  // separate stream so adding surface detail never moves another slab.
  let gritSeed=seed
  const roll=()=>((gritSeed=Math.imul(gritSeed,1664525)+1013904223>>>0)/4294967296)
  const slope=smooth(.08,.91,mottling(x*1.21,z*1.78))
  const proud=.012+.57*h-.007*slope
  // Retain every paving centre, vary the exposed part of each split face.
  const drift=roll()*TAU,cut=roll()**2,shoulder=.76+.24*roll(),toe=.81+.19*roll()
  const contour=[]
  function point(u,v,y,light,moss=0){
   const X=x+u*c+v*s,Z=z+v*c-u*s
   if(bench<2.05){
    const A=(X+4.39)*.943+(Z-8.09)*.333,B=(Z-8.09)*.943-(X+4.39)*.333
    y-=.092*(1-smooth(.17,.48,Math.hypot(abs(A)-1.08,abs(B)-.25)))
   }
   flags.position.push(X,pastureAt(X,Z)+y+u*tilt,Z)
   flags.uv.push(U+u*1.06,V+v*1.06+y*.72)
   flags.color.push(tint.r*light*(1-.52*moss),tint.g*light*(1+.16*moss),tint.b*light*(1-.67*moss))
  }
  point(0,0,proud+.004,1.09)
  const square=t=>Math.sign(t)*abs(t)**.66
  const outline=[]
  for(let j=0;j<count;j++){
   const angle=(j+phase+rng(-.22,.22))*TAU/count,r=rng(.83,1.04)
   const bite=1-.28*cut*Math.pow(max(0,cos(angle-drift)),4)
   const u=w*square(cos(angle))*r*shoulder*bite,v=d*square(sin(angle))*r*toe*bite
   outline.push([u,v,proud*rng(.8,1.06),rng(.81,.96),rng(.78,1.02)])
  }
  // A thin, recessed fracture follows the shoulder of the stone. Split
  // selected edges into short facets instead of repeating a uniform bevel.
  const corners=[]
  for(let j=0;j<count;j++){
   const here=outline[j],next=outline[(j+1)%count]
   corners.push(here)
   if(roll()<.68){
    const t=.27+.46*roll(),chip=.93+.089*roll()
    const [u,v,y,b,l]=here.map((q,i)=>q+(next[i]-q)*t)
    corners.push([u*chip,v*chip,y*(.81+.21*roll()),b,l*.93])
   }
  }
  for(let j=0;j<corners.length;j++){
   const [u,v,height,bevel,light]=corners[j]
   // Let dirt swallow one shoulder on the lower flags. Olive lichen
   // follows that damp lip, leaving the worn crown clear.
   const bury=smooth(-.07,.92,cos(Math.atan2(v,u)-drift))*(.22+.78*cut)
   const moss=bury*smooth(-.46,.47,mottling(4*(x+u),4*(z+v)))
   const rim=height-.004*sin(12*(x+u)+3*(z+v))-.061*bury
   point(u*.60,v*.60,.54*proud+.46*rim,.97+.12*light,moss*.51)
   point(u*bevel,v*bevel,rim,light,moss)
   point(u*.982,v*.982,min(rim-.001,rim*.65),.80*light,moss)
   point(u,v,min(rim-.002,rim*.45,.010),.57,moss)
   point(u*.98,v*.98,min(-.043,rim-.008),.18)
   contour.push([x+u*c+v*s,z+v*c-u*s])
   const k=first+1+j*5,n=first+1+(j+1)%corners.length*5
   flagI.push(first,n,k)
   for(let b=0;b<4;b++)flagI.push(k+b,n+b,n+b+1,k+b,n+b+1,k+b+1)
  }
  outlines[runs.length-1].push(contour)
  // Short fans of broken slate collect against one or two sides. Their
  // shoulders emerge from the actual pasture triangles, with buried roots.
  const fans=w>.25?3:2
  for(let f=0;f<fans;f++){
   const corner=Math.floor(roll()*corners.length)
   const count=4+Math.floor(roll()*7)
   for(let k=0;k<count;k++){
    const j=(corner+Math.floor(roll()*3))%corners.length
    const [a,b]=corners[j],[e,g]=corners[(j+1)%corners.length]
    const t=roll(),u=a+(e-a)*t,v=b+(g-b)*t
    // Nest a few chips into the bevel, keeping the rest scattered.
    const r=.013+.046*roll()**2,scale=1+(k<3?r*.42+.038*roll()**2:r+.156*roll()**2)/Math.hypot(u,v)
    const X=x+(u*c+v*s)*scale,Z=z+(v*c-u*s)*scale
    if(structure(X,Z)<.18||bench<1.8)continue
    const y=pastureAt(X,Z),angle=roll()*TAU
    const radius=r*(.53+.39*roll()),rise=r*(.32+.31*roll())
    const light=.41+.68*roll(),base=flags.position.length/3
    function chip(px,pz,dy,m){
     flags.position.push(X+px,y+dy,Z+pz)
     flags.uv.push(U+u+px*2,V+v+pz*2)
     flags.color.push(tint.r*light*m,tint.g*light*m,tint.b*light*m)
    }
    chip(0,0,rise,1.19)
    for(let m=0;m<5;m++){
     const phi=m*TAU/5,dx=r*cos(phi),dz=radius*sin(phi)
     const px=dx*cos(angle)-dz*sin(angle),pz=dx*sin(angle)+dz*cos(angle)
     chip(px*.78,pz*.78,rise*(.39+.5*roll()),.9)
     chip(px,pz,-r*.53,.19)
     const j=base+1+m*2,n=base+1+((m+1)%5)*2
     flagI.push(base,n,j,j,n,n+1,j,n+1,j+1)
    }
    if(k<2&&path(X,Z)>.35&&roll()<.71){
     const h=.068+.091*roll()
     for(let b=0;b<2;b++)card(4,X,y-.019,Z,h*1.42,h,angle+1.57*b,.27,0,col(0xa59957),col(0x799644),.003)
    }
   }
  }
  for(const side of [-1,0,1])stamp(x+side*w*.6*c,z-side*w*.6*s,d*1.93,.23)
 }
 const approaches=[...tracks.slice(0,5),[[-1,9],[-.22,10.55],[0,12],[0,13.56]]]
 const runs=[0],outlines=approaches.map(()=>[])
 for(const line of approaches){
  const curve=new T.CatmullRomCurve3(line.map(([x,z])=>new T.Vector3(x,0,z)))
  const length=curve.getLength()
  let side=1
  for(let t=.12;t<length;t+=rng(.54,.73)){
   const p=curve.getPointAt(t/length),dir=curve.getTangentAt(t/length)
   const shift=side*rng(.048,.181),angle=Math.atan2(dir.x,dir.z)
   const at=(offset,w,d)=>flag(p.x+offset*dir.z,p.z-offset*dir.x,angle+rng(-.34,.34),w,d)
   const span=rng(.306,.48)
   at(shift,span,rng(.208,.292))
   if(chance(.51))at(shift-side*(span+.202),rng(.138,.216),rng(.122,.19))
   if(chance(.7)){
    const x=p.x+dir.z*(shift+side*span),z=p.z-dir.x*(shift+side*span)
    const h=rng(.086,.17)
    if(structure(x,z)>.21)for(let k=0;k<2;k++)card(4,x,ground(x,z)-.014,z,h*1.32,h,angle+k*1.57,.19,0,col(0x968747),col(0x7b983f),.006)
   }
   if(chance(.82))side=-side
  }
  runs.push(flagI.length)
 }
 const staged=[],edges=[0]
 // The original generation order keeps each stone in place. Its draw
 // order follows the walk from the meadow up to both doorsteps.
 const route=[5,1,0,4,3,2]
 for(const i of route){
   staged.push(...flagI.slice(runs[i],runs[i+1]))
   edges.push(staged.length)
 }
 const causeway=new T.Mesh(geometry(flags,staged),paving)
 causeway.userData.paverEdges=route.map(i=>outlines[i])
 // Keep one mesh and change its index only when the player changes route.
 const cuts=edges.slice(1).map((end,i)=>staged.slice(edges[i],end))
 let orderKey=''
 causeway.userData.runs=(farm)=>{
   const key=(farm.order||[]).join()
   if(orderKey!==key){
     const index=causeway.geometry.index
     let offset=0,run=0
     for(const i of (farm.order||[0,1,2,3,4,5])){
       index.array.set(cuts[i],offset)
       offset+=cuts[i].length
       edges[++run]=offset
     }
     index.needsUpdate=true
     orderKey=key
   }
   causeway.geometry.setDrawRange(0,edges[farm.path])
 }
 attach('Hand-set schist',causeway)
 seed=pavingSeed

 // How deep the snow comes to lie. Taper before the outer tessellation seam
 // and protect door sills, pitched canvas, the fire in its ring and the
 // low-growing plants at each gathering site.
 function drift(x,z){
  const envelope=smooth(0,1,min(x+32,16-x,z+16,32-z));if(!envelope)return 0
  const clearance=smooth(.02,.74,structure(x,z));if(!clearance)return 0
  const p=sunken(x,z),near=min(2,opening(x,z))
  const lip=1-smooth(.06,.64,abs(p-1.01-.17*mottling(x,z)))
  const swell=.7+.21*sin(3*x+z*1.8)+.19*mottling(x*2,z*1.37)
  return envelope*clearance*smooth(.25,.83,near)*smooth(.8,1.5,Math.hypot(x-3.84,z-8.89))*(.037*smooth(.42,1.38,p)+.082*lip)*swell
 }
 function terrain(a,b) {
  const x0=a*16,z0=b*16,steps=density(a,b)
  const g={position:[],normal:[],color:[],uv:[],bank:[],lean:[],rootFrame:[]},indices=[],stride=steps+1
  // One row more on every side, so that slopes run on across the seams.
  // Both slopes are given to the shader smooth: taken from the drawn
  // triangles they fold the snow like paper.
  const wide=steps+3,e=16/steps,hill=[],cover=[]
  for(let j=-1;j<=steps+1;j++)for(let i=-1;i<=steps+1;i++){const x=x0+e*i,z=z0+e*j;hill.push(ground(x,z));cover.push(drift(x,z))}
  for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
   const x=x0+16*i/steps,z=z0+16*j/steps,q=(j+1)*wide+i+1
   const y=nodeY(a,b,i,j,steps,x,z,x0,z0)
   const p=trodden(x,z),mask=structure(x,z)
   const dx=(hill[q+1]-hill[q-1])/(2*e),dz=(hill[q+wide]-hill[q-wide])/(2*e),l=Math.hypot(dx,1,dz)
   g.normal.push(-dx/l,1/l,-dz/l)
   g.lean.push((cover[q+1]-cover[q-1])/(2*e),(cover[q+wide]-cover[q-wide])/(2*e))
   const dirt=max(1-smooth(.33,1.21,p+.18*mottling(x,z)),wear(x,z)*.81)
   const swath=sin(x*.43+sin(z*.39))*cos(z*.63+.1*x)*.39+.49
   const ao=ambient(x,z)*(.46+.54*smooth(-.14,.88,mask))*(.96+.13*mottling(x*.53,z*.53))
   g.position.push(x,y,z)
   g.uv.push(x*.33,z*.33)
   g.color.push(dirt,swath,ao)
   let nearest=4,u=0,v=0
   for(let k=0;k<gatheringSites.length;k++){
    const at=gatheringSites[k],dx=x-at[0],dz=z-at[1],q=dx*dx+dz*dz
    if(q>=nearest)continue
    nearest=q
    const c=cos(.932*k),s=sin(.932*k)
    u=dx*c+dz*s;v=dz*c-dx*s
   }
   g.rootFrame.push(u,v,sqrt(nearest))
   g.bank.push(min(sunken(x,z),2),cover[q],1-smooth(.13,.76,mask))
   const k=j*stride+i
   if(i&&j)indices.push(k-stride-1,k-1,k-stride,k-stride,k-1,k)
  }
  return geometry(g,indices)
 }
 for(let a=-7;a<7;a+=2)for(let b=-7;b<7;b+=2){
  const four=[[a,b],[a+1,b],[a,b+1],[a+1,b+1]],terrainMesh=mergeGeometries(four.map(at=>terrain(...at)))
  let from=0;for(const [u,v] of four){const n=density(u,v);sheets.set(u*64+v,{steps:n,from,g:terrainMesh.attributes});from+=(n+1)**2}
  attach('Piedmont pasture',new T.Mesh(terrainMesh,turf),false)
 }
 // Herbaceous undergrowth. Multi-scale pockets create open grasslands,
 // with sparse wildflowers between the trail, the fence and both cottages.
 const white=col(0xffffff), springGreen=col(0x92ad4b), ferns=[]
 for(let i=0;i<36200;i++){
  const x=rng(-32,16),z=rng(-14,39)
  const p=path(x,z), d=structure(x,z)
  if(d<.11||p<.55||x>3.49&&x<6.4&&z>5.2&&z<6.7)continue
  const shade=ambient(x,z)
  const patch=.55+.22*mottling(x,z)+.26*mottling(x*.47,z*.47)+.25*sin(x*.6+z*.47)
  const yard=x>=-19&&x<=10&&z<10&&z>=-9
  if(chance(.32-patch*.22+(yard?.14:0)+(woodland(x,z)?.13+wear(x,z)*.74:0)))continue
  const scale=smooth(.54,1.32,p)
  const h=max(.049,rng(.12,.42)*(yard?.62:1)*(.41+patch)*(.36+.68*scale)*(.52+.48*smooth(0,1,d)))
  const flower=patch>.51&&chance(.027)
  const fern=!yard&&patch>.57&&p>1.3&&chance(.08)
  const a=rng(0,PI),y=ground(x,z)-.031
  const factor=shade*rng(.57,1.24)
  const hue=flower?white:fern?col(pick([0xb59132,0x87772f,0x989633])):col(pick([0xe2b56e,0xc3ac60,0xbca552,0xccbd7b,0xb4ad5e,0x9b9952,0xbfaf5c,0xb1874a]))
  const fall=hue.clone().multiplyScalar(factor)
  const spring=(flower?white:springGreen).clone().multiplyScalar(factor)
  const slot=flower?pick([6,6,7]):fern?5:4
  const height=(.08+.92*smooth(.39,.79,opening(x,z)))*(flower?max(.21,h)*1.16:fern?h*1.26:h)*(woodland(x,z)?.88-.41*wear(x,z):1)
  for(let k=0;k<2;k++){
   const b=a+k*PI/2
   if(card(slot,x,y,z,height*(fern?1.46:rng(.98,1.54)),height,b,rng(-.27,.27),0,fall,spring,height*.063)&&slot===5&&!k)ferns.push([x,y,z,height,a,[fall,spring],0])
  }
 }
 // Copse edges. Low woody sprays are kept well back from the gathering
 // corridor so fruit and mushrooms remain clearly legible.
 for(let i=0;i<436;i++){
  const x=rng(-36,17),z=rng(-17,42)
  if(path(x,z)<2.34 || (x>-19.4&&x<11.5&&z>-10.43&&z<11.4) || (z>9&&z<18&&abs(x)<5))continue
  const y=ground(x,z)-.057,h=rng(.41,1.62)
  const tint=pick([0xb54825,0x725f24,0xd9a13e,0x9b982c,0x697d39,0x73944a])
  for(let j=0;j<16;j++){
   const a=j*2.4,tilt=rng(.22,1.39),w=rng(.72,1.22)*h
   const b=rng(.62,1.22)
   card(1,x,y,z,w,w,a,tilt,rng(-1.47,1.47),col(tint).multiplyScalar(b),col(0x79a144).multiplyScalar(b),.029)
  }
 }
 // Clusters of yarrow and pale asters line the downhill approach.
 for(const [x,z] of [[-1.84,14.44],[2.16,13.63],[-1.59,12.8],[-.9,11.4],[2.71,9.17],[-6.9,9.3],[6.83,7.19],[-13.5,3.66],[-21.01,8.14],[-18.45,29.3]]){
  for(let j=0;j<12;j++){
   const a=rng(0,PI),px=x+rng(-.65,.65),pz=z+rng(-.42,.42)
   if(path(px,pz)<.98)continue
   const y=ground(px,pz)-.034,h=rng(.21,.39),slot=chance(.83)?6:7
   for(let k=0;k<2;k++)card(slot,px,y,pz,h*.96,h,a+k*PI/2,rng(-.29,.29),0,white,white,.025)
  }
 }
 // Windrows of curled, individually veined leaves. The folded shoulders
 // follow the local slope and taper to a pointed tip at each end.
 const litter={position:[],color:[],uv:[]},li=[]
 const fallen=[0xa64e1d,0x6e3514,0xeb9831,0xaf6727,0xd68832,0x854121,0xc89448]
 function scatter(x,z){
  const a=rng(0,TAU),l=rng(.027,.071),w=l*rng(.36,.68)
  const c=cos(a),s=sin(a),tint=col(pick(fallen)).multiplyScalar(rng(.62,1.1))
  const idx=litter.position.length/3
  const curl=sin(29*x+58*z),fold=cos(51*x-36*z)
  for(const [f,b,rise,k] of [[-1,0,.15,.91],[-.3,-1,.14,.87],[.52,-.71,.08,.93],[1,0,.15,1.1],[.32,.79,.24,1.14],[-.42,1,.26,1.02],[0,0,0,1.24]]){
   const u=x+l*f*c+w*b*s,v=z+l*f*s-w*b*c
   const lift=max(0,rise*(1+.8*curl)+.15*b*fold+.09*f*f+.09*f*curl)
   litter.position.push(u,pastureAt(u,v)+.003+lift*l,v)
   const light=k*(.71+.29*smooth(.01,.32,lift))
   litter.color.push(tint.r*light,tint.g*light,tint.b*light)
   litter.uv.push(.5+.493*f,.5+.49*b)
  }
  for(let j=0;j<6;j++)li.push(idx+j,idx+(j+1)%6,idx+6)
 }
 for(let k=0;k<1720;k++){
  const a=rng(-29,6),b=rng(5,37),d=path(a,b)
  if(!woodland(a,b)||d>4.68||d<.61&&chance(.81))continue
  const n=chance(.19)?rng(13,26):rng(2,7)
  for(let j=0;j<n;j++)scatter(a+rng(-.38,.38),b+rng(-.51,.51))
 }
 const autumnLeaf=document.createElement('canvas')
 autumnLeaf.width=256;autumnLeaf.height=128
 const q=autumnLeaf.getContext('2d')
 const lumen=q.createLinearGradient(0,0,0,128)
 for(const [t,c] of [[0,'#896053'],[.27,'#ffe8ca'],[.5,'#c69774'],[.54,'#ffedd1'],[.93,'#d9bd9d'],[1,'#795646']])lumen.addColorStop(t,c)
 q.fillStyle=lumen;q.fillRect(0,0,256,128)
 for(let i=0;i<3700;i++){
   q.fillStyle=i%3?'#63290131':'#fff1ca4e'
   q.fillRect(128+128*sin(i*2.39),64+64*sin(i*3.36),1+i%7,1+i%3)
 }
 for(let i=-1;i<10;i++)for(const side of [-1,1]){
   q.lineWidth=2;q.strokeStyle='#67432bb6';q.beginPath()
   q.moveTo(i*27,64);q.quadraticCurveTo(i*27+29,64+16*side,i*27+51,64+65*side);q.stroke()
   q.lineWidth=1;q.strokeStyle='#ffe89f';q.stroke()
 }
 q.fillStyle='#ffdb91';q.fillRect(0,63,256,3)
 const leafPrint=new T.CanvasTexture(autumnLeaf);leafPrint.colorSpace=T.SRGBColorSpace;leafPrint.anisotropy=8
 const leafMat=new T.MeshLambertMaterial({map:leafPrint,vertexColors:true,side:T.DoubleSide})
 const leafMesh=new T.Mesh(geometry(litter,li),leafMat)
 attach('Beech leaf windrows',leafMesh,false)
 const sprays=[]
 for(const piece of clumps.values()){
  const fixed=piece.i.length
  for(let i=piece.leaves.length-1;i>=0;i--){
   const j=Math.floor(rng(0,i+1)),n=piece.leaves[j]
   piece.leaves[j]=piece.leaves[i]
   piece.i.push(n,n+1,n+2,n,n+2,n+3)
  }
  const mesh=new T.Mesh(geometry(piece.attrs,piece.i),cover)
  mesh.userData.permanent=fixed
  // Mixed once, so that a larch thins out all over and not from the bottom up.
  mesh.userData.larch=piece.larch.sort((a,b)=>sin(a[0]*12.9)*437%1-sin(b[0]*12.9)*437%1);mesh.userData.shed=0
  mesh.geometry.computeBoundingSphere()
  const c=mesh.geometry.boundingSphere.center
  mesh.customDepthMaterial=coverShade;attach('Meadow · Canopy',mesh,c.x>=-38&&c.x<=23&&c.z>=-24&&c.z<=42)
  sprays.push(mesh)
 }
 const sway={value:new T.Vector4(0,0,0,1)},frond=matter({scale:190,grain:.2,bump:.0004,rough:.66,side:T.DoubleSide,glow:.6,frost:.035,spring:sway,laid:held})
 frond.userData.tilled=true
 const fernBed=fernery(ferns,frond)
 root.add(fernBed.root)
 let lastBare=-1,lastShed=-1
 function update(season,snowLevel,time,raining){
  rain.value=raining?1:0
  wind.value=time
  green.value=smooth(1.08,1.97,season)*(1-smooth(3.28,4,season))
  winter.value=smooth(.38,.95,season)*(1-smooth(1.1,1.75,season))
  fresh.value=smooth(1.3,1.9,season)*(1-smooth(2.3,2.9,season))
  // Larches drop their needles after the beeches. A card that has lost them
  // shows the twigs in the next cell of the sheet, in its shadow as well.
  const shed=smooth(.44,.72,season)*(1-smooth(1.28,1.62,season))
  if(shed!==lastShed){
   for(const mesh of sprays){
    const {larch,shed:from}=mesh.userData,to=Math.round(larch.length*shed),uv=mesh.geometry.attributes.uv
    if(from===to)continue
    for(let i=min(from,to);i<max(from,to);i++)for(let n=larch[i][0];n<larch[i][1];n++)uv.setX(n,uv.getX(n)+(to>from?.125:-.125))
    uv.needsUpdate=true;mesh.userData.shed=to
   }
   lastShed=shed
  }
  const bare=smooth(.26,.78,season)*(1-smooth(1.21,1.93,season))
  if(bare!==lastBare){
   for(const mesh of sprays){
    const g=mesh.geometry,fixed=mesh.userData.permanent
    g.setDrawRange(0,fixed+6*Math.round((g.index.count-fixed)/6*(1-bare)))
   }
   lastBare=bare
  }
  trailCrowns.season(Math.floor(season+.5)%4)
  snow.value=sat(snowLevel)
  sway.value.x=.05*sin(time*1.4)+.02*sin(time*3.3);sway.value.z=.035*sin(time*1.1+2)
  const walker=brushed.press[0];fernBed.tick(walker.x,walker.z,season,green.value,winter.value,snow.value)
  leafMesh.position.y=-.12*max(winter.value,snow.value,green.value)
  leafMesh.visible=leafMesh.position.y>-.063
 }
 // Preserve cutout edges without carrying painted pigment into clay inspection.
 const silhouettes=new T.MeshLambertMaterial({map:atlas,color:0xaaaaaa,side:T.DoubleSide,alphaTest:.34})
 silhouettes.allowOverride=false
 silhouettes.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
   'diffuseColor.a *= texture2D(map,vMapUv).a;')
 }
 update.clay=on=>{for(const mesh of sprays)mesh.material=on?silhouettes:cover}
 return update
}
