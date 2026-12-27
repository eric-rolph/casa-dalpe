import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {texture} from './houses.js'
import {ground} from './world.js'
import {surroundings} from './patina.js'

// Shared by everything in the yard: one paint for wood, enamel, iron, wool
// and leaves, soft shade where things stand, water that can be seen through,
// and a way for a trug or a barrow to take along whatever lies in it.
export const V=(...a)=>new T.Vector3(...a),TAU=Math.PI*2
export const {clamp,lerp,smoothstep,damp}=T.MathUtils
export const UP=V(0,1,0)
export function dice(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const kinds={plain:0,wood:1,enamel:2,iron:3,zinc:4,brass:5,wool:6,stone:7,leaf:8,bark:9,straw:10,clay:11,skin:12,wicker:13,soil:14}

// ── One material, many finishes ──────────────────────────────────────────
// made is (along, across, kind, wear). Along and across are in metres.
const noise=`float yH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float yN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 // All four corners at once.
 vec4 h=fract(sin(vec4(i.x,i.x+1.,i.x,i.x+1.)*127.1+vec4(i.yy,i.yy+1.)*311.7)*43758.5453);vec2 e=mix(h.xz,h.yw,f.x);return mix(e.x,e.y,f.y);}
float yF(vec2 p){return .5*yN(p)+.27*yN(p*2.03+7.)+.15*yN(p*4.1+3.)+.08*yN(p*8.3);}
`
const finish=`#include <color_fragment>
int yK=int(vMade.z+.5);vec2 yS=vMade.xy;float yW=vMade.w,yRough=.88,yMetal=0.,yShine=0.,yTall=0.;
vec3 yC=diffuseColor.rgb;
// Pictures and neighbours are read out here. Inside a branch they would make
// every pixel work out all fourteen kinds.
vec2 yG=vec2(yS.x*.62,yS.y*1.9),yQ=yS*420.;float yFar=max(fwidth(yQ.x),fwidth(yQ.y));
float yGrain=texture2D(yWood,yG+vec2(0.,.0035*sin(yS.x*31.))).g,yBand=texture2D(yWood,yG*vec2(1.2,2.7)+.31).r,yBed=texture2D(yRock,yS*1.7).g;
if(yK==1||yK==9){
 float a=yGrain,b=yBand;
 if(yK==1){
  yC*=.30+1.02*a+.32*b;yC*=mix(vec3(1.05,.97,.86),vec3(.97,1.06,1.16),smoothstep(.55,.85,a));
  // Hands and weather bleach the edges and polish the middle.
  yC=mix(yC,yC*vec3(1.22,1.18,1.12)+.03,yW*.8);yRough=.86-.2*a;yTall=.0009*(a+.3*b);
 }else{
  float c=yF(vec2(yS.x*19.,yS.y*64.)),d=smoothstep(.42,.63,c);
  yC*=.42+1.05*d+.25*a;yC=mix(yC,vec3(.30,.33,.24),.3*smoothstep(.6,.85,yF(yS*9.+4.)));yTall=.004*d;yRough=.96;
 }
}else if(yK==2){
 float n=yF(yS*11.),c=yF(yS*46.+9.),chip=smoothstep(.71,.735,c*.55+.42*yW+.12*n);
 yC*=.93+.1*n;yC=mix(yC,yC*.72,smoothstep(.62,.72,c*.55+.42*yW+.12*n)*.5);
 yC=mix(yC,vec3(.055,.043,.04)+vec3(.12,.05,.02)*n,chip);yRough=mix(.24,.82,chip);yShine=mix(.24,.03,chip);yTall=-.0006*chip;
}else if(yK==3){
 float n=yF(yS*17.),r=smoothstep(.5,.78,yF(yS*7.+2.)+.3*yW-.1);
 yC*=.7+.55*n;yC=mix(yC,vec3(.27,.115,.05)*(.6+.8*n),r*.72);yRough=mix(.42,.9,r);yMetal=.85*(1.-r);yShine=0.;yC*=mix(1.7,1.,r);yTall=.0007*n;
}else if(yK==4){
 float n=yF(yS*8.),s=yN(floor(yS*34.)+.5+.6*n);
 yC*=.76+.2*s+.16*n;yC=mix(yC,yC*vec3(.62,.6,.57),smoothstep(.55,.8,yF(yS*5.+3.)+.35*yW-.1)*.6);yRough=.36+.2*s;yMetal=.68;yShine=0.;
}else if(yK==5){
 float n=yF(yS*13.),r=smoothstep(.46,.75,yF(yS*6.+1.)+.3*yW-.12);
 yC*=.84+.3*n;yC=mix(yC,vec3(.14,.17,.11)*(.8+.5*n),r*.5);yRough=mix(.3,.6,r);yMetal=.94-.3*r;yShine=0.;
}else if(yK==6){
 float w=sin(yQ.x)*sin(yQ.y),far=clamp(1.6-1.1*yFar,0.,1.),n=yF(yS*21.);
 yC*=.86+.24*n+.16*w*far;yTall=.0004*w*far;yRough=.98;
}else if(yK==7){
 float a=yBed,n=yF(yS*23.);
 yC*=.36+.92*a+.4*n;yC=mix(yC,vec3(.44,.45,.35),yW*smoothstep(.55,.75,yF(yS*6.+5.))*.5);yTall=.0026*(a+.5*n);yRough=.93;
}else if(yK==8){
 float rib=1.-smoothstep(.0,.0016,abs(yS.y)),v=pow(.5+.5*cos(620.*yS.x-900.*abs(yS.y)),4.);
 yC*=.84+.16*yF(yS*90.);yC=mix(yC,yC*1.35+vec3(.03,.035,.01),.65*rib+.17*v);yC=mix(yC,yC*vec3(1.4,1.02,.6),yW*.6);
 yRough=.56;yTall=.0005*v;
}else if(yK==10){
 float a=yN(vec2(yS.x*7.,yS.y*900.)),b=yN(vec2(yS.x*3.+4.,yS.y*300.));yC*=.5+.55*a+.35*b;yRough=.9;yTall=.0012*a;
}else if(yK==11){
 float n=yF(yS*15.),r=.5+.5*sin(yS.y*820.+2.*n);
 yC*=.76+.38*n+.05*r;yC=mix(yC,vec3(.72,.65,.55),smoothstep(.5,.8,yF(yS*7.+6.)+.4*yW-.12)*.45);yTall=.0004*r+.0005*n;yRough=.86;
}else if(yK==12){
 yC*=.88+.2*yF(yS*34.);yRough=.34;yShine=.12;
}else if(yK==13){
 float a=yN(vec2(yS.x*26.,yS.y*700.));yC*=.6+.55*a+.12*yN(yS*60.);yRough=.7;yShine=.05;yTall=.0006*a;
}else if(yK==14){
 float n=yF(yS*31.),m=yF(yS*90.);yC*=.42+.7*n+.5*m;yRough=.97;yTall=.004*n+.0016*m;
}else{yC*=.92+.16*yF(yS*30.);}
diffuseColor.rgb=yC;`
const bump=`#include <normal_fragment_maps>
{vec3 ex=dFdx(-vViewPosition),ey=dFdy(-vViewPosition),ax=cross(ey,normal),ay=cross(normal,ex);float dt=dot(ax,ex);
vec3 gr=(ax*dFdx(yTall)+ay*dFdy(yTall))*sign(dt)/max(abs(dt),1.e-9);normal=normalize(normal-gr*min(1.,.5/max(.00001,length(gr))));}`
// The same valley that the tin pail already mirrors.
const mirror=`{vec3 eye=normalize(vYard-cameraPosition),wn=inverseTransformDirection(normal,viewMatrix),ray=reflect(eye,wn);
 float az=atan(ray.x,-ray.z);vec2 at=vec2(1.-abs(mod(az/3.141593+.493,2.)-1.),clamp(.422+.67*asin(clamp(ray.y,-1.,1.)),.01,.99));
 vec3 sky=pow(texture2D(valley,at).rgb,vec3(2.2))*(1.-.85*wetNight)*mix(.3,1.,smoothstep(-.35,.2,ray.y));float e=1.-abs(dot(eye,wn));
 outgoingLight+=sky*yShine*(.16+.84*e*e*e);
 if(yMetal>.05)outgoingLight+=mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normal,geometryViewDir,vYard);}
#include <opaque_fragment>`
let paints=null
export function stuff(game,sheet=false){
 paints??=[]
 if(paints[+sheet])return paints[+sheet]
 const m=new T.MeshStandardMaterial({vertexColors:true,side:sheet?T.DoubleSide:T.FrontSide})
 m.name=sheet?'Yard cloth and leaves':'Yard finishes'
 const view=game.props.spring.uniforms
 m.customProgramCacheKey=()=>'yard-made'+(sheet?1:0)
 m.onBeforeCompile=function(s){
  Object.assign(s.uniforms,{soak:this.userData.soak||{value:0},yWood:{value:texture('larch')},yRock:{value:texture('schist')},valley:view.valley,wetNight:view.wetNight})
  s.vertexShader='attribute vec4 made;varying vec4 vMade;varying vec3 vYard;\n'+s.vertexShader.replace('#include <project_vertex>','vMade=made;vYard=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  s.fragmentShader='varying vec4 vMade;varying vec3 vYard;uniform sampler2D yWood,yRock,valley;uniform float wetNight,soak;\n'+noise+s.fragmentShader
   .replace('void main() {',surroundings+'\nvoid main() {')
   .replace('#include <color_fragment>',finish)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(yRough,min(yRough,.17),soak*.85);yShine+=.26*soak;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=yMetal;')
   .replace('#include <normal_fragment_maps>',bump).replace('#include <opaque_fragment>',mirror)
 }
 game.dress?.(m)
 return paints[+sheet]=m
}

// ── Making things ────────────────────────────────────────────────────────
const col=new T.Color(),mat=new T.Matrix4(),qa=new T.Quaternion(),eu=new T.Euler(),pa=V(),pb=V(),pc=V()
export function maker(game,seed=7){
 const bins=[[],[]],rnd=dice(seed)
 // way gives the direction of the grain for flat work.
 function put(geo,{c=0xffffff,kind='plain',wear=0,at=[0,0,0],turn=[0,0,0],size=1,way=null,vary=.09,shade=null,sheet=false,seam=true}={}){
  const g=geo.index?geo:geo,p=g.attributes.position,n=p.count,uv=g.attributes.uv
  const tint=new Float32Array(n*3),made=new Float32Array(n*4),k=kinds[kind],off=rnd()*9,off2=rnd()*5
  if(!way){g.computeBoundingBox();g.boundingBox.getSize(pa);way=pa.x>=pa.y&&pa.x>=pa.z?'x':pa.y>=pa.z?'y':'z'}
  col.set(c);const base=1-vary/2+vary*rnd(),r=col.r*base,gn=col.g*base,b=col.b*base
  const w=typeof wear==='function'?wear:null
  for(let i=0;i<n;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(g.userData.made){made[4*i]=g.userData.made[2*i]+(seam?off:0);made[4*i+1]=g.userData.made[2*i+1]+(k===8?0:off2)}
   else{const u=way==='x'?x:way==='y'?y:z,v=way==='x'?y+z*.77:way==='y'?x+z*.77:x+y*.77;made[4*i]=u+off;made[4*i+1]=v+off2}
   made[4*i+2]=k;made[4*i+3]=w?w(x,y,z):wear
   const f=shade?shade(x,y,z,uv?uv.getX(i):0,uv?uv.getY(i):0):1
   if(Array.isArray(f)){col.set(f[0]);const h=f[1]??1;tint[3*i]=col.r*h;tint[3*i+1]=col.g*h;tint[3*i+2]=col.b*h}
   else{tint[3*i]=r*f;tint[3*i+1]=gn*f;tint[3*i+2]=b*f}
  }
  const out=new T.BufferGeometry()
  out.setAttribute('position',p);out.setAttribute('normal',g.attributes.normal)
  out.setAttribute('color',new T.BufferAttribute(tint,3));out.setAttribute('made',new T.BufferAttribute(made,4))
  out.setIndex(g.index?Array.from(g.index.array):Array.from({length:n},(_,i)=>i))
  const s=typeof size==='number'?[size,size,size]:size
  out.applyMatrix4(mat.compose(pa.set(...at),qa.setFromEuler(eu.set(...turn)),pb.set(...s)))
  bins[sheet||kind==='leaf'||kind==='wool'?1:0].push(out)
  return api
 }
 const api={
  rnd,put,
  board:(w,h,d,o={})=>put(new RoundedBoxGeometry(w,h,d,o.round??1,Math.min(o.edge??.004,w*.3,h*.3,d*.3)),o),
  // Rings of (radius, height), with how far round each point lies in metres.
  turned:(profile,o={})=>put(lathe(profile,o.n||28,o.from||0,o.span||TAU,o.oval||1),{way:'y',...o}),
  rod:(a,b,r,o={})=>put(sweep([a,b],r,o),{...o}),
  pipe:(points,r,o={})=>put(sweep(points,r,{curve:true,...o}),{...o}),
  ball:(r,o={})=>put(stone(r,o),{...o}),
  leaf:(len,wide,o={})=>put(blade(len,wide,o),{kind:'leaf',seam:false,...o}),
  hoop:(R,r,o={})=>{const n=o.n||40;return put(sweep(Array.from({length:n},(_,i)=>{const a=i/n*TAU;return [Math.sin(a)*R,0,Math.cos(a)*R*(o.oval||1)]}),r,{closed:true,edges:o.edges||7}),{...o})},
  done(parent,name,{shadow=true}={}){
   const g=new T.Group();g.name=name
   bins.forEach((list,i)=>{
    if(!list.length)return
    const o=new T.Mesh(mergeGeometries(list),stuff(game,!!i));o.name=name;o.castShadow=o.receiveShadow=shadow;g.add(o);list.length=0
   })
   parent?.add(g);return g
  },
  one(parent,name,o){const g=api.done(null,name,o),m=g.children[0];g.remove(m);parent?.add(m);return m}
 }
 return api
}
function finishUp(pos,index,made){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
 if(made)g.userData.made=made
 return g
}
// Join the normals across a seam where both sides share the same place.
function weld(g,pairs){
 const n=g.attributes.normal
 for(const [a,b] of pairs){pa.fromBufferAttribute(n,a).add(pb.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,pa.x,pa.y,pa.z);n.setXYZ(b,pa.x,pa.y,pa.z)}
 return g
}
function lathe(profile,n,from,span,oval){
 // Close points in the profile keep an edge crisp.
 const rows=[]
 for(const q of profile){rows.push(q);if(q[2])rows.push([q[0]+1e-5,q[1]+1e-5])}
 const pos=[],index=[],made=[],pairs=[],m=rows.length
 let run=0
 rows.forEach(([r,y],j)=>{
  if(j)run+=Math.hypot(r-rows[j-1][0],y-rows[j-1][1])
  for(let i=0;i<=n;i++){const a=from+span*i/n;pos.push(Math.sin(a)*r,y,Math.cos(a)*r*oval);made.push(run,a*Math.max(.02,r))}
  if(span>=TAU-.001)pairs.push([j*(n+1),j*(n+1)+n])
 })
 for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;index.push(a,a+1,b,a+1,b+1,b)}
 return weld(finishUp(pos,index,made),pairs)
}
export function sweep(points,r,{curve=false,n,edges=8,closed=false,flat=1,cap=true,phase=0}={}){
 const list=points.map(p=>p.isVector3?p:V(...p)),path=curve&&list.length>2?new T.CatmullRomCurve3(list,closed):null
 const count=path?(n||list.length*6):closed?list.length:list.length-1
 const at=[];for(let i=0;i<=count;i++)at.push(path?path.getPointAt(i/count):closed?list[i%list.length].clone():list[i].clone())
 const pos=[],index=[],made=[],pairs=[],tan=V(),nor=V(),bin=V()
 let run=0
 const first=pb.copy(at[1]).sub(at[0]).normalize()
 nor.set(0,1,0);if(Math.abs(first.y)>.9)nor.set(1,0,0)
 nor.addScaledVector(first,-nor.dot(first)).normalize()
 at.forEach((p,j)=>{
  const a=at[closed&&j===0?count-1:Math.max(0,j-1)],b=at[closed&&j===count?1:Math.min(count,j+1)]
  tan.copy(b).sub(a).normalize();nor.addScaledVector(tan,-nor.dot(tan)).normalize();bin.crossVectors(tan,nor)
  if(j)run+=p.distanceTo(at[j-1])
  const d=typeof r==='function'?r(j/count):r
  for(let i=0;i<=edges;i++){const u=i/edges*TAU+phase,c=Math.cos(u)*d,s=Math.sin(u)*d*flat;pos.push(p.x+nor.x*c+bin.x*s,p.y+nor.y*c+bin.y*s,p.z+nor.z*c+bin.z*s);made.push(run,i/edges*TAU*Math.max(.004,d))}
  pairs.push([j*(edges+1),j*(edges+1)+edges])
 })
 for(let j=0;j<count;j++)for(let i=0;i<edges;i++){const a=j*(edges+1)+i,b=a+edges+1;index.push(a,b,a+1,a+1,b,b+1)}
 if(closed)for(let i=0;i<=edges;i++)pairs.push([i,count*(edges+1)+i])
 if(cap&&!closed)for(const [j,s] of [[0,1],[count,-1]]){
  const base=pos.length/3,p=at[j];pos.push(p.x,p.y,p.z);made.push(0,0)
  for(let i=0;i<=edges;i++){const k=3*(j*(edges+1)+i);pos.push(pos[k],pos[k+1],pos[k+2]);made.push((pos[k]-p.x)*1.3,(pos[k+1]-p.y)+(pos[k+2]-p.z))}
  for(let i=0;i<edges;i++)s>0?index.push(base,base+1+i,base+2+i):index.push(base,base+2+i,base+1+i)
 }
 return weld(finishUp(pos,index,made),pairs)
}
function stone(r,{lump=0,detail=2,squash=[1,1,1],shape=null,salt=1}={}){
 const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,seen=new Map(),pos=[],index=[],made=[]
 for(let i=0;i<p.count;i++){
  pa.fromBufferAttribute(p,i);const k=Math.round(pa.x*900)+','+Math.round(pa.y*900)+','+Math.round(pa.z*900)
  let id=seen.get(k)
  if(id===undefined){
   id=pos.length/3;seen.set(k,id)
   const f=lump?1+lump*(Math.sin(pa.x*3.1+salt*1.7)*Math.cos(pa.y*2.7-salt)+.6*Math.sin(pa.z*4.3+pa.x*2+salt*2.3)+.35*Math.sin(pa.y*7+salt)):1
   pa.multiplyScalar(f*r);if(shape)shape(pa)
   pos.push(pa.x*squash[0],pa.y*squash[1],pa.z*squash[2]);made.push(pa.x*squash[0]+pa.y*.4,pa.z*squash[2]+pa.y*squash[1]*.6)
  }
  index.push(id)
 }
 return finishUp(pos,index,made)
}
// A leaf lies along +Z from its stalk, folded a little on the rib.
function blade(len,wide,{fold=.25,curl=.3,rows=5,form=u=>Math.sin(Math.PI*Math.min(1,.06+u*.94)**.8),wave=0}={}){
 const pos=[],index=[],made=[]
 for(let j=0;j<=rows;j++){
  const u=j/rows,w=wide*.5*Math.max(.02,form(u)),z=len*(u-.12*curl*u*u),y=-curl*len*u*u*.6
  for(const s of [-1,0,1]){pos.push(s*w,y+Math.abs(s)*w*fold+(s?wave*Math.sin(u*13+s):0),z);made.push(u*len,s*w)}
 }
 for(let j=0;j<rows;j++)for(let i=0;i<2;i++){const a=3*j+i,b=a+3;index.push(a,b,a+1,a+1,b,b+1)}
 return finishUp(pos,index,made)
}
export const lathed=lathe

// ── Light for hand-written shaders ───────────────────────────────────────
export function daylight(game){
 let sun=null,sky=null
 game.scene.traverse(o=>{if(o.isDirectionalLight&&!sun)sun=o;if(o.isHemisphereLight)sky=o})
 const light={white:{value:new T.Color(1,1,1)},sunAt:{value:V(0,1,0)},sunny:{value:new T.Color()},time:{value:0},rain:{value:0}},c=new T.Color()
 light.tick=t=>{
  const w=game.weather();light.time.value=t;light.rain.value=w.rain?1:0
  light.sunAt.value.copy(sun.position).sub(sun.target.position).normalize()
  light.sunny.value.copy(sun.color).multiplyScalar(sun.intensity*.32)
  light.white.value.copy(sky.color).multiplyScalar(sky.intensity*.3).add(c.copy(light.sunny.value).multiplyScalar(.42))
 }
 return light
}

// ── Water you can see into ───────────────────────────────────────────────
const waterCode=`
float wR(vec2 p,float t){vec2 c=floor(p),f=fract(p)-.5;float h=yH(c),u=fract(t*.8+h*7.),r=length(f+.3*(vec2(yH(c+3.1),yH(c+8.7))-.5))-.46*u;return h>.42?sin(r*70.)*exp(-r*r*900.)*(1.-u):0.;}
`
// deep is how much water lies below, murk how quickly the bottom is lost.
// bowl is for a round vessel: shallower at the wall, a bright lip where the water
// climbs it, and the net of light that says a clear basin is full.
export function clearWater(game,light,{deep=.3,murk=2.4,tint=0x24483f,calm=1,bowl=0}={}){
 const view=game.props.spring.uniforms
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{valley:view.valley,wetNight:view.wetNight,white:light.white,sunny:light.sunny,sunAt:light.sunAt,time:light.time,rain:light.rain,
  hit:{value:new T.Vector4(0,0,0,0)},deep:{value:deep},murk:{value:murk},tint:{value:new T.Color(tint)},calm:{value:calm},cloud:{value:0},bowl:{value:bowl}},
  vertexShader:'uniform float bowl;varying vec3 p;varying vec3 up;varying vec3 k;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;k=vec3(bowl>0.?uv*2.-1.:position.xz,length(modelMatrix[0].xyz));up=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`varying vec3 p,up,k;uniform sampler2D valley;uniform float wetNight,time,rain,deep,murk,calm,cloud,bowl;uniform vec3 white,sunny,sunAt,tint;uniform vec4 hit;
${noise}${waterCode}
vec2 slope(vec2 q){
 vec2 e=vec2(.006,0.);vec2 s=vec2(0.);
 #define LV(o) (.0016*sin(39.*(q+o).y+time*.83)*sin(31.*(q+o).x-time*.6)+.0022*yN((q+o)*21.+time*.5)+.0012*yN((q+o)*47.-time*.8))
 float a=LV(vec2(0.));s=vec2(LV(e.xy)-a,LV(e.yx)-a)/e.x*calm;
 vec2 d=q-hit.xy;float r=max(.004,length(d)),w=hit.z*exp(-r*3.4)*smoothstep(.012,.05,r);
 s+=d/r*w*(.34*cos(r*96.-time*11.)+.22*cos(r*57.-time*8.+1.7*yN(q*30.)));
 if(rain>.01&&up.y>.5){float b=wR(q*9.,time)+wR(q*13.+4.,time*1.2);s+=.35*vec2(dFdx(b)/max(1e-5,length(dFdx(q))),dFdy(b)/max(1e-5,length(dFdy(q))))*.01;}
 return s;
}
float ridge(vec2 q){return 1.-abs(2.*yN(q)-1.);}
void main(){
 vec3 eye=normalize(p-cameraPosition);vec2 s=slope(p.xz);
 float r=length(k.xy),wall=(1.-r)*k.z,dip=mix(1.,1.-r*r*.86,bowl);
 vec3 n=normalize(vec3(-s.x,1.,-s.y));if(up.y<.98)n=normalize(n+up-vec3(0.,1.,0.));
 float facing=clamp(-dot(eye,n),0.,1.),f=.022+.978*pow(1.-facing,5.);
 vec3 ray=reflect(eye,n);ray.y=abs(ray.y);float az=atan(ray.x,-ray.z);
 vec2 at=vec2(1.-abs(mod(az/3.141593+.493,2.)-1.),clamp(.422+.67*asin(clamp(ray.y,-1.,1.)),.01,.99));
 vec3 sky=pow(texture2D(valley,at).rgb,vec3(2.2))*(1.-.86*wetNight);
 vec3 down=refract(eye,n,.752);float len=deep*dip/max(.22,-down.y),lost=1.-exp(-len*(murk+cloud*22.));
 vec3 body=mix(tint,vec3(.32,.24,.15),cloud)*white*1.25;
 float gl=pow(max(0.,dot(ray,sunAt)),340.);
 vec3 c=body*lost*(1.-f)+sky*f*1.05+sunny*gl*2.6;
 float a=clamp(f+(1.-f)*lost+gl,0.,1.);
 if(bowl>0.){
  vec2 q=p.xz+down.xz/max(.3,-down.y)*deep*dip+s*.05;vec2 w=vec2(yN(q*15.+time*.31),yN(q*15.-time*.27+7.))*.9;
  float net=pow(ridge(q*17.+w+time*.09),9.)+.7*pow(ridge(q*29.-w*1.3-time*.13),8.);net*=dip*(1.-min(1.,cloud*3.))*exp(-deep*murk*.6);
  float lip=smoothstep(.0075,.003,wall),dark=smoothstep(.016,.008,wall)*(1.-lip);
  c+=(sunny*.5+white*.12)*net*bowl+white*lip*.34*bowl;a=clamp(a+net*.1*bowl+dark*.2*bowl+lip*.3*bowl,0.,1.);
 }
 gl_FragColor=vec4(c/max(a,.001),a);
}`})
 // Vessels tint their contents by this name whatever they hold.
 m.color=new T.Color()
 return m
}

// A falling thread of water: thick and glassy at the lip, drawn thin by its
// own speed, and broken into beads when there is little of it.
export function stream(game,light,{r=.011,scene=game.scene}={}){
 const g=new T.CylinderGeometry(1,1,1,12,26,true).translate(0,-.5,0),view=game.props.spring.uniforms
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{valley:view.valley,wetNight:view.wetNight,white:light.white,sunny:light.sunny,sunAt:light.sunAt,time:light.time,len:{value:.5},flow:{value:1},thick:{value:r}},
  vertexShader:`uniform float len,flow,thick,time;varying vec3 n,p;varying vec2 k;
  void main(){float h=-position.y*len,v0=mix(.35,1.05,flow),v=sqrt(v0*v0+19.62*h),fall=(v-v0)/9.81,ph=time-fall;
   float a=atan(position.x,position.z),w=thick*sqrt(v0/v)*mix(.42,1.,flow);
   float loose=smoothstep(.05,.42,h)*mix(1.,.34,flow);
   w*=1.+loose*(.34*sin(ph*61.)+.24*sin(ph*97.+2.*sin(a)))+.07*sin(a*2.+ph*9.);w=max(w,0.);
   vec3 q=vec3(sin(a)*w,-h,cos(a)*w);q.xz+=.0028*loose*vec2(sin(ph*17.),cos(ph*13.));
   vec4 o=modelMatrix*vec4(q,1.);p=o.xyz;n=normalize(vec3(sin(a),.12*loose*sin(ph*61.+1.6),cos(a)));k=vec2(a,ph);gl_Position=projectionMatrix*viewMatrix*o;}`,
  fragmentShader:`varying vec3 n,p;varying vec2 k;uniform sampler2D valley;uniform float wetNight,flow,time;uniform vec3 white,sunny,sunAt;
  ${noise}
  void main(){vec3 eye=normalize(p-cameraPosition),m=normalize(n);if(dot(m,eye)>0.)m=-m;float e=1.-abs(dot(eye,m));
   float s=yN(vec2(k.x*1.9+3.,k.y*34.)),t=yN(vec2(k.x*3.7,k.y*71.+5.));m=normalize(m+vec3(s-.5,.6*(t-.5),s-t)*.8);
   vec3 ray=reflect(eye,m);float az=atan(ray.x,-ray.z);vec2 at=vec2(1.-abs(mod(az/3.141593+.493,2.)-1.),clamp(.422+.67*asin(clamp(ray.y,-1.,1.)),.01,.99));
   vec3 sky=pow(texture2D(valley,at).rgb,vec3(2.2))*(1.-.86*wetNight);
   float gl=pow(max(0.,dot(ray,sunAt)),26.),line=smoothstep(.62,.86,s)*.5+smoothstep(.7,.9,t)*.35;
   float f=.03+.8*e*e*e;vec3 c=sky*f+white*line*.5+sunny*gl*1.5;float a=clamp(f+line*.42+gl*.8+.05,0.,.92);
   gl_FragColor=vec4(c/max(a,.001),a);}`})
 const o=new T.Mesh(g,m);o.name='liquid thread';o.frustumCulled=false;o.renderOrder=5;o.visible=false;o.userData.soft=true;scene.add(o)
 // Froth and a little crown where it lands.
 const foot=new T.Mesh(new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{white:light.white,time:light.time,flow:{value:1},wet:{value:1}},
  vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform vec3 white;uniform float time,flow,wet;${noise}
  float cell(vec2 p){vec2 i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(float(x),float(y)),o=vec2(yH(i+g),yH(i+g+7.));o=.5+.42*sin(time*2.2+6.28*o);d=min(d,length(g+o-f));}return d;}
  void main(){float r=length(q);if(r>1.)discard;vec2 dir=q/max(r,.001);float an=atan(q.x,q.y);
   // Dense at the foot, thinning into strings of bubbles that ride outward.
   // Two short drifts faded into each other: one endless drift would comb the froth into spokes.
   float u=fract(time*1.2),v=fract(time*1.2+.5),h=abs(u*2.-1.);vec2 warp=1.6*vec2(yN(q*3.+time*.6),yN(q*3.+9.-time*.5));
   float b=mix(cell(q*4.6-dir*u*.62+warp),cell(q*4.6-dir*v*.62+warp+5.),h),c=mix(cell(q*10.-dir*u*1.1+3.),cell(q*10.-dir*v*1.1+8.),h);
   float spread=mix(.42,.8,flow)*(.72+.5*yN(vec2(an*1.3+time*.4,time*.9)));
   float d=1.-smoothstep(.05,spread,r);
   float web=smoothstep(.34,.62,b),fine=smoothstep(.28,.6,c);
   float a=smoothstep(.12,.95,d*d*1.25)*(.35+.65*fine)+d*web*.42;
   a+=(.11*smoothstep(.09,.0,abs(r-u*.96))*(1.-u)+.11*smoothstep(.09,.0,abs(r-v*.96))*(1.-v));
   a=clamp(a,0.,.86)*wet;
   gl_FragColor=vec4(white*(.72+.2*fine+.14*d),a*smoothstep(1.,.6,r));}`}))
 foot.name='liquid froth';foot.renderOrder=4;foot.visible=false;foot.userData.soft=true;foot.frustumCulled=false;scene.add(foot)
 return {mesh:o,foot,
  // at: the lip, y: where it lands, flow 0..1.
  set(at,y,flow,{pool=1,size=.13}={}){
   o.visible=foot.visible=flow>.02;if(!o.visible)return
   o.position.copy(at);m.uniforms.len.value=Math.max(.01,at.y-y);m.uniforms.flow.value=flow
   foot.position.set(at.x,y+.0035,at.z);const s=size*(.55+.5*flow);foot.scale.set(s,1,s);foot.material.uniforms.flow.value=flow;foot.material.uniforms.wet.value=pool
  },
  hide(){o.visible=foot.visible=false}}
}

// The fine rain of a watering rose: a sheaf of falling threads in one draw.
// Each thread is one drop's path. It thins on the way, parts into long beads
// near the ground, and is never drawn narrower than a pixel, only fainter.
export function threads(game,light,{n=52,wide=.029}={}){
 const pos=[],idx=[],S=12
 for(let i=0;i<n;i++)for(let j=0;j<=S;j++){pos.push(-1,j/S,i,1,j/S,i);if(j<S){const k=(i*(S+1)+j)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{from:{value:V()},dir:{value:V(0,0,1)},drop:{value:.3},much:{value:0},wide:{value:wide},time:light.time,white:light.white,sunny:light.sunny},
  vertexShader:`uniform vec3 from,dir;uniform float drop,wide,time;varying vec4 k;
  float h(float n){return fract(sin(n*91.7+3.1)*4375.5);}
  void main(){float i=position.z,a=6.283*h(i),r=wide*sqrt(h(i+40.));vec3 s=normalize(cross(vec3(0.,1.,0.),dir));
   vec3 o=from+s*cos(a)*r+vec3(0.,1.,0.)*sin(a)*r*.6,v=dir*(.34+.20*h(i+80.))+s*cos(a)*.20*h(i+9.)+vec3(0.,.09*sin(a)-.05,0.);
   float end=sqrt(2.*drop/9.81)*1.04,t=position.y*end,e=time-t;vec3 p=o+v*t-vec3(0.,4.905*t*t,0.);
   p+=s*.0016*sin(e*(9.+5.*h(i+3.))+i)*position.y;
   vec3 c=cameraPosition-p,l=normalize(cross(v-vec3(0.,9.81*t,0.),c));float own=.0010*mix(1.,.5,position.y),w=max(own,length(c)*.0017);
   k=vec4(position.x,.5+.5*sin(e*(70.+50.*h(i+5.))+i*2.4),position.y,own/w*(.45+1.1*h(i+60.)));gl_Position=projectionMatrix*viewMatrix*vec4(p+l*position.x*w,1.);}`,
  fragmentShader:`uniform float much;uniform vec3 white,sunny;varying vec4 k;void main(){float bead=mix(1.,smoothstep(.0,.8,k.y),.75*smoothstep(.35,.95,k.z));
   float a=.60*(1.-smoothstep(.05,1.,abs(k.x)))*k.w*bead*smoothstep(0.,.12,k.z)*(1.-.35*k.z)*much;if(a<.004)discard;gl_FragColor=vec4(white*.92+sunny*.3,a);}`})
 const o=new T.Mesh(g,m);o.name='liquid threads of the rose';o.frustumCulled=false;o.renderOrder=5;o.visible=false;o.userData.soft=true;game.scene.add(o)
 return {mesh:o,set(at,dir,y,much){const u=m.uniforms;u.much.value=much;o.visible=much>.02;if(!o.visible)return;u.from.value.copy(at);u.dir.value.copy(dir);u.drop.value=Math.max(.04,at.y-y)}}
}

// Steam or smoke in one soft column. It climbs, folds and leans with the wind.
export function plume(game,light,{wide=.5,tall=.9,color=0xffffff,rise=.5}={}){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:light.time,white:light.white,much:{value:0},lean:{value:new T.Vector2()},size:{value:new T.Vector2(wide,tall)},tint:{value:new T.Color(color)},rise:{value:rise}},
  vertexShader:`uniform vec2 size,lean;varying vec2 q;void main(){q=vec2(position.x*2.,position.y);vec3 o=modelMatrix[3].xyz,s=normalize(cross(vec3(0.,1.,0.),cameraPosition-o));
   float h=position.y;vec3 p=o+s*position.x*size.x*mix(.62,1.3,h)+vec3(lean.x,0.,lean.y)*h*h*size.y+vec3(0.,h*size.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 q;uniform float time,much,rise;uniform vec3 white,tint;${noise}
  void main(){float t=time*rise;vec2 p=vec2(q.x*1.25+.35*sin(q.y*5.-t*3.),q.y*2.3-t*1.7);
   p+=.42*vec2(yN(p*1.7+t*.6)-.5,yN(p*1.7+9.-t*.4)-.5);float n=yF(p*2.1),f=yF(p*5.3+3.);
   float body=smoothstep(.34,.78,n*.78+f*.32),side=1.-smoothstep(.1,1.,abs(q.x)*(1.+.5*(1.-q.y)));
   float a=body*side*smoothstep(0.,.16,q.y)*pow(1.-q.y,1.25)*much;if(a<.004)discard;
   gl_FragColor=vec4(tint*white*(1.05+.35*f),min(a,.7));}`})
 const o=new T.Mesh(new T.PlaneGeometry(1,1,1,10).translate(0,.5,0),m);o.name='haze of steam';o.frustumCulled=false;o.renderOrder=6;o.visible=false;o.userData.soft=true;game.scene.add(o)
 return {mesh:o,set(at,much,w,dt=.016){m.uniforms.much.value+=(much-m.uniforms.much.value)*Math.min(1,dt*2);o.visible=m.uniforms.much.value>.01;if(!o.visible)return;o.position.copy(at);if(w){const l=m.uniforms.lean.value;l.x+=(w.x*.55-l.x)*Math.min(1,dt*2);l.y+=(w.z*.55-l.y)*Math.min(1,dt*2)}}}
}

// ── Seating ──────────────────────────────────────────────────────────────
// Soft shade under loose things at rest. One draw for all of them.
export function seating(game,hands){
 const N=110,g=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
 const dark=new T.InstancedBufferAttribute(new Float32Array(N),1).setUsage(T.DynamicDrawUsage);g.setAttribute('dark',dark)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  vertexShader:'attribute float dark;varying float d;varying vec2 q;void main(){d=dark;q=position.xz;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying float d;varying vec2 q;void main(){float r=length(q),a=d*pow(max(0.,1.-r),1.35);if(a<.004)discard;gl_FragColor=vec4(.022,.018,.014,a);}'})
 const shade=new T.InstancedMesh(g,m,N);shade.name='contact under things';shade.frustumCulled=false;shade.renderOrder=1;shade.count=0;game.scene.add(shade)
 const list=[],ax=[V(1,0,0),V(0,1,0),V(0,0,1)],w=[V(),V(),V()],size=V(),mid=V(),one=new T.Matrix4()
 let turn=0
 function fit(o){
  const t=o.t,b=t.box;b.getSize(size);b.getCenter(mid).applyQuaternion(t.root.quaternion).add(t.root.position)
  let up=0;for(let i=0;i<3;i++){w[i].copy(ax[i]).applyQuaternion(t.root.quaternion);if(Math.abs(w[i].y)>Math.abs(w[up].y))up=i}
  const a=(up+1)%3,c=(up+2)%3,dims=[size.x,size.y,size.z],n=w[up].clone();if(n.y<0)n.negate()
  const u=w[a].clone().addScaledVector(n,-w[a].dot(n)).normalize(),v=V().crossVectors(u,n)
  const grow=o.grow??.03
  o.m=new T.Matrix4().makeBasis(u.multiplyScalar(dims[a]/2*(o.wide??1.18)+grow),n,v.multiplyScalar(dims[c]/2*(o.wide??1.18)+grow)).setPosition(mid.addScaledVector(n,-dims[up]/2+.003))
  o.k=o.dark??.62;o.p=t.root.position.clone();o.q=t.root.quaternion.clone()
 }
 return {
  add(t,o={}){list.push({t,...o,k:0,now:0});return t},
  tick(){
   let n=0,changed=false
   const cam=game.camera.position;turn=(turn+1)%5
   for(let i=0;i<list.length&&n<N;i++){
    const o=list[i],t=o.t;if(!t.shown||t.aside||!t.root.visible||t.peg||t.gone!=null)continue
    if(t.root.position.distanceToSquared(cam)>230)continue
    const busy=t.held||t.carried||t.travel||t.body&&t.body.isEnabled()&&!t.body.isSleeping()
    if(!busy&&(!o.p||o.p.distanceToSquared(t.root.position)>1e-6||Math.abs(o.q.dot(t.root.quaternion))<.9999))fit(o)
    const goal=busy||!o.p||o.p.distanceToSquared(t.root.position)>1e-5?0:o.k
    o.now+=(goal-o.now)*.2;if(o.now<.01||!o.m)continue
    shade.setMatrixAt(n,o.m);dark.setX(n,o.now);n++;changed=true
   }
   shade.count=n;if(changed){shade.instanceMatrix.needsUpdate=true;dark.needsUpdate=true}
  }}
}

// ── Zinc ─────────────────────────────────────────────────────────────────
// Hot dipped sheet: crystals the size of a thumbnail that each catch the light
// their own way, chalk where water stood, rust where the foot is always wet.
export function zinc(game,color=0xa3a9a8){
 const m=new T.MeshStandardMaterial({color,metalness:.3,roughness:.5,side:T.DoubleSide})
 m.customProgramCacheKey=()=>'yard-zinc'
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vPail,vYard;\n'+s.vertexShader.replace('#include <project_vertex>','vPail=transformed;vYard=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  s.fragmentShader='varying vec3 vPail,vYard;vec2 zTilt=vec2(0.);\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float turn=atan(vPail.x,vPail.z),tall=vPail.y+.1645;
   vec2 q=vec2(turn*.19,vPail.y)/.0145,cell=floor(q),near=vec2(9.),who=vec2(0.);
   for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 c=cell+vec2(i,j),d=c+vec2(yH(c),yH(c+17.))-q;float r=dot(d,d);if(r<near.x){near=vec2(r,near.x);who=c;}else near.y=min(near.y,r);}
   float one=yH(who+3.),feather=yN((mat2(cos(one*6.),sin(one*6.),-sin(one*6.),cos(one*6.))*q)*vec2(1.2,9.));
   zTilt=(vec2(one,yH(who+29.))-.5)*.34+.06*(feather-.5);
   float n=yF(vec2(turn*3.,vPail.y*26.)),fine=yF(vec2(turn*17.,vPail.y*90.));
   diffuseColor.rgb*=.80+.27*one+.12*feather-.10*(1.-smoothstep(.0,.05,sqrt(near.y)-sqrt(near.x)));
   if(!gl_FrontFacing){
    diffuseColor.rgb*=.80;float tide=smoothstep(.016,.0,abs(tall-.262-.006*n))+.6*smoothstep(.012,.0,abs(tall-.214-.008*n))+.35*smoothstep(.2,.0,tall)*n;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.545,.50),clamp(tide*(.25+.6*fine),0.,.6));
   }
   float runs=smoothstep(.60,.86,yN(vec2(turn*21.,tall*2.6)))*smoothstep(.30,.05,tall),foot=smoothstep(.075+.05*n,.012,tall),seam=smoothstep(.055,.0,abs(turn-.67)*.19);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.50,.47),runs*.34);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.098,.07),foot*(.35+.5*fine));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.095,.036),clamp(smoothstep(.55,.78,fine+.22*foot+.16*seam)*(foot+.55*seam),0.,.75));
   float dull=clamp(foot+runs*.6,0.,1.);`)
   .replace('void main() {',surroundings+'\nvoid main() {')
   .replace('#include <roughnessmap_fragment>','#define roughness mix(.3+.2*one,.86,dull)\n#include <roughnessmap_fragment>')
   .replace('#include <metalnessmap_fragment>','#undef roughness\n#include <metalnessmap_fragment>\nmetalnessFactor=(.66+.22*one)*(1.-.85*dull)*(1.-smoothstep(.9,.94,roughnessFactor));')
   // Each crystal lies a little askew, so the sky breaks up over the side of it.
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 along=normalize(vec3(cos(turn),0.,-sin(turn)));normal=normalize(normal+(viewMatrix*vec4(along*zTilt.x*.55+vec3(0.,zTilt.y*.55,0.),0.)).xyz);}')
   .replace('#include <opaque_fragment>',`outgoingLight+=mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normal,geometryViewDir,vYard)*(gl_FrontFacing?1.:.45+.55*smoothstep(-.1,.18,vPail.y));
   #include <opaque_fragment>`)
 }
 game.dress?.(m);return m
}

// ── Marks in the ground ──────────────────────────────────────────────────
// Damp, moss, ash, scorched turf and ruts share one blanket over the grass.
// Each patch is [x, z, half width, half length, turn, colour, strength].
export function patches(game,list,name='haze of worn ground'){
 const pos=[],rgba=[],uv=[],index=[],parts=[],c=new T.Color()
 list.forEach(({x,z,w=.4,d=w,a=0,color=0x2b2118,k=.6,y=null,soft=.5,rough=1,lift=.007},j)=>{
  const n=y===null?Math.max(4,Math.min(14,Math.ceil(Math.max(w,d)*7))):2,base=pos.length/3;c.set(color)
  for(let i=0;i<=n;i++)for(let h=0;h<=n;h++){
   const u=2*i/n-1,v=2*h/n-1,X=x+u*w*Math.cos(a)+v*d*Math.sin(a),Z=z-u*w*Math.sin(a)+v*d*Math.cos(a)
   pos.push(X,(y??ground(X,Z))+lift,Z);rgba.push(c.r,c.g,c.b,k);uv.push(u,v,soft,j*3.7+rough*.001)
  }
  const from=index.length
  for(let i=0;i<n;i++)for(let h=0;h<n;h++){const p=base+i*(n+1)+h,q=p+n+1;index.push(p,p+1,q,q,p+1,q+1)}
  parts.push(index.slice(from))
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));g.setAttribute('spot',new T.Float32BufferAttribute(uv,4));g.setIndex(index);g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 m.customProgramCacheKey=()=>'yard-worn';m.userData.contact=true
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 spot;varying vec4 vSpot;varying vec3 vAt;\n'+s.vertexShader.replace('#include <project_vertex>','vSpot=spot;vAt=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  s.fragmentShader='varying vec4 vSpot;varying vec3 vAt;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=vAt.xz;float n=yF(q*6.3+vSpot.w),f=yF(q*31.);float r=length(vSpot.xy)+(n-.5)*.9*vSpot.z;
   diffuseColor.a*=(1.-smoothstep(.45,.95,r))*(.62+.76*(f-.3));diffuseColor.rgb*=.7+.6*f;diffuseColor.a=clamp(diffuseColor.a,0.,1.);`)
 }
 const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;o.renderOrder=1;o.userData.soft=true;game.scene.add(o)
 // On a first arrival the grass is untouched where nothing stands yet.
 let last=''
 o.sift=()=>{const on=list.map(p=>!p.when||p.when()),key=on.join();if(key===last)return;last=key;const some=parts.filter((_,i)=>on[i]).flat();g.setIndex(some);o.visible=some.length>0}
 return o
}

// ── Fit ──────────────────────────────────────────────────────────────────
// Rough stones and stacked wood touch in more places than a solver likes. Their
// solid shape is drawn in a little.
export function tight(k=.93,dig=0){
 return (R,t)=>{
  const pts=[],m=new T.Matrix4(),back=t.root.matrixWorld.clone().invert(),b=t.box,c=b.getCenter(V())
  t.root.traverse(o=>{
   if(!o.isMesh||o.userData.trim)return
   const p=o.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/700));m.multiplyMatrices(back,o.matrixWorld)
   for(let i=0;i<p.count;i+=step){pa.fromBufferAttribute(p,i).applyMatrix4(m);pts.push(c.x+(pa.x-c.x)*k,Math.max(b.min.y+dig,c.y+(pa.y-c.y)*(pa.y>c.y?k:1)),c.z+(pa.z-c.z)*k)}
  })
  return [R.ColliderDesc.convexHull(new Float32Array(pts))]
 }
}
// Things that were bedded in long ago stay put until a hand or a hard knock
// loosens them, and then the ones leaning on them shift too.
export function beds(hands){
 const list=[]
 const free=(t,near=.3)=>{
  if(!t.bed)return
  t.bed=false;t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true)
  for(const o of list)if(o.bed&&o!==t&&o.pile===t.pile&&o.root.position.distanceToSquared(t.root.position)<near*near){o.bed=false;o.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);hands.physics.awake.add(o)}
 }
 hands.on('knock',({thing,other,speed})=>{if(other?.bed&&speed*thing.mass>1.2*other.mass)free(other)})
 return {
  add(t,pile=null){
   const was=t.taken;t.pile=pile;t.bed=!hands.state.things?.[t.id];list.push(t)
   t.taken=()=>{free(t,pile?.reach??.3);was?.()}
   return t
  },
  tick(){for(const t of list)if(t.bed&&t.body&&!t.bodied){t.bodied=true;t.body.setBodyType(hands.physics.R.RigidBodyType.Fixed,false)}},
  free}
}
// A flared bowl: a firm foot and leaning walls, open at the top.
export function bowlShape(foot,rim,h,{floor=.016,at=[0,0,0],n=9,oval=1}={}){
 return R=>{
  const lean=Math.atan2(rim-foot,h),tall=Math.hypot(rim-foot,h),mid=(foot+rim)/2
  const list=[R.ColliderDesc.cylinder(floor/2,foot).setTranslation(at[0],at[1]+floor/2,at[2])]
  for(let i=0;i<n;i++){
   const a=i*TAU/n,q=new T.Quaternion().setFromAxisAngle(UP,a).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),lean))
   list.push(R.ColliderDesc.cuboid(mid*Math.tan(Math.PI/n)*1.05,tall/2,.005).setTranslation(at[0]+Math.sin(a)*(mid-.004),at[1]+h/2,at[2]+Math.cos(a)*(mid-.004)*oval).setRotation(q))
  }
  return list
 }
}

// ── Carrying ─────────────────────────────────────────────────────────────
// What lies in a trug, crate, tray or bucket comes along when it is lifted.
export function cargo(hands,t,inside,{tip=null,most=1}={}){
 const load=[],local=V(),back=new T.Matrix4(),q=new T.Quaternion()
 const kin=()=>hands.physics.R.RigidBodyType
 function board(){
  if(!t.body)return
  t.root.updateMatrixWorld(true);back.copy(t.root.matrixWorld).invert();const turn=t.root.getWorldQuaternion(new T.Quaternion()).invert()
  for(const o of hands.things){
   if(o===t||o.kind!=='loose'||!o.shown||o.gone!=null||o.peg||o.held||o.carried||!o.body||o.size>most)continue
   if(o.root.position.distanceToSquared(t.root.getWorldPosition(local))>2)continue
   o.box.getCenter(local).applyQuaternion(o.root.quaternion).add(o.root.position).applyMatrix4(back)
   if(!inside(local,o))continue
   o.carried=true;o.riding=t;o.body.setEnabled(true);o.body.setBodyType(kin().KinematicPositionBased,true)
   load.push({t:o,p:o.root.position.clone().applyMatrix4(back),q:turn.clone().multiply(o.root.quaternion)})
  }
 }
 function follow(){
  // A snowball may have melted on the way.
  for(let i=load.length;i--;)if(!load[i].t.body||load[i].t.gone!=null){const o=load.splice(i,1)[0].t;o.carried=false;o.riding=null;o.body?.setBodyType(kin().Dynamic,false)}
  if(!load.length)return
  t.root.updateMatrixWorld(true);t.root.getWorldQuaternion(q)
  for(const o of load){
   const r=o.t.root;r.position.copy(o.p).applyMatrix4(t.root.matrixWorld);r.quaternion.copy(q).multiply(o.q);r.updateMatrixWorld(true)
   o.t.body.setTranslation(r.position,true);o.t.body.setRotation(r.quaternion,true)
  }
 }
 function alight(push=null){
  follow()
  for(const o of load.splice(0)){
   const b=o.t.body;o.t.carried=false;o.t.riding=null;if(!b)continue
   b.setBodyType(kin().Dynamic,true);b.setLinvel(push||{x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);hands.physics.awake.add(o.t);o.t.was=null
  }
 }
 const was={taken:t.taken,freed:t.freed,tick:t.tick}
 if(t.kind==='loose'){
  t.taken=()=>{board();was.taken?.()}
  t.freed=()=>{alight(t.spill||null);t.spill=null;was.freed?.()}
  t.tick=(dt,time,s)=>{follow();was.tick?.(dt,time,s)}
 }
 t.riders=load
 return {load,board,follow,alight}
}

// ── Handing things about ─────────────────────────────────────────────────
// A thing the older activities also use is copied. The copy is handled, and
// the original steps in while its own task is open.
export function twin(source,name){
 source.updateWorldMatrix(true,true)
 const g=new T.Group();g.name=name||source.name
 const c=source.clone(true);c.traverse(o=>{o.userData={...o.userData};delete o.userData.touch})
 source.matrixWorld.decompose(g.position,g.quaternion,g.scale)
 c.position.set(0,0,0);c.quaternion.identity();c.scale.set(1,1,1);c.visible=true;g.add(c)
 return g
}
export const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}

// Grass lies down under whatever is spread or parked on it. A few round
// places at a time, each with the slope of the ground below.
export function trample(game){
 const N=6,at=Array.from({length:N},()=>new T.Vector4(0,0,0,0)),tilt=Array.from({length:N},()=>new T.Vector2()),mats=new Set()
 game.scene.traverse(o=>{if(o.isMesh&&/^Meadow|leaf windrows/.test(o.name||''))for(const m of [].concat(o.material))mats.add(m)})
 for(const m of mats){
  const was=m.onBeforeCompile,key=m.customProgramCacheKey?.()||''
  m.onBeforeCompile=function(shader,r){
   was?.call(this,shader,r);shader.uniforms.yardPress={value:at};shader.uniforms.yardTilt={value:tilt}
   shader.vertexShader='uniform vec4 yardPress['+N+'];uniform vec2 yardTilt['+N+'];\n'+shader.vertexShader.replace('#include <project_vertex>',`{vec3 yP=(modelMatrix*vec4(transformed,1.)).xyz;for(int i=0;i<${N};i++){vec4 a=yardPress[i];if(a.z>0.){vec2 d=yP.xz-a.xy;float k=1.-smoothstep(a.z*.86,a.z*1.3,length(d)),g=a.w+dot(d,yardTilt[i]);transformed.y-=k*.93*max(0.,yP.y-g);transformed.xz+=normalize(d+.001)*k*.3*max(0.,yP.y-g);}}}
#include <project_vertex>`)}
  m.customProgramCacheKey=()=>key+'|pressed';m.needsUpdate=true
 }
 return (i,x,z,r)=>{at[i].set(x,z,r,ground(x,z)-.004);const e=.15;tilt[i].set((ground(x+e,z)-ground(x-e,z))/(2*e),(ground(x,z+e)-ground(x,z-e))/(2*e))}
}
