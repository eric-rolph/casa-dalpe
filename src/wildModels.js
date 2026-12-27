import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {organ,radial,lerp} from './flora.js'

// Small things of the wood, drawn for a hand's distance. Everything here is
// modelled in metres with its base on the origin. Paint lives in the vertices
// and a shared grain keeps it from reading as plastic up close.
const {sin,cos,PI,abs,max,min,pow}=Math,TAU=PI*2
export const V=(...a)=>new T.Vector3(...a)
export const dice=seed=>{let n=seed*7919+4177;return (a=0,b=1)=>{n=Math.imul(n^n>>>15,0x2c1b3c6d)+0x6d2b79f5|0;return a+(b-a)*((n^n>>>13)>>>0)/4294967296}}
const tint=new T.Color(),wash=new T.Color()
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

// Rain and lying snow reach every one of these surfaces through two numbers.
export const weather={wet:{value:0},snow:{value:0}}
// The hillside's own rock photograph, lent by the stones already lying there.
export const rockMap={value:null}
const noise=`
float gHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 // The eight corners share their coordinates: four at a time, in a fraction of the code.
 vec3 a=fract(i*.3183099+.1)*17.,b=fract((i+1.)*.3183099+.1)*17.;
 vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.yy,b.yy),P=X*Y,S=X+Y,h=mix(fract(P*a.z*(S+a.z)),fract(P*b.z*(S+b.z)),f.z);
 vec2 g=mix(h.xy,h.zw,f.y);return mix(g.x,g.y,f.x);}
float gClot(vec3 q){return gNoise(q)*.6+gNoise(q*2.3+7.)*.4;}
`
const recipes={
 // Skins, bark and flesh: soft mottling with fine pores.
 plain:'grain=gNoise(q)*.62+gNoise(q*3.1)*.38;',
 // Snow pressed in the hand: clots that hold together and crumbs between
 // them. The crumbs fade before they are finer than the picture.
 clots:`grain=gClot(q)+(gNoise(q*6.1)-.5)*.5*(1.-smoothstep(.1,.4,length(fwidth(q))*3.));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.8,.92),smoothstep(.5,.2,grain)*.6);`,
 // Long fibres along Y.
 fibre:'grain=gNoise(q*vec3(1.,.07,1.))*.6+gNoise(q*vec3(3.2,.16,3.2))*.4;',
 // Scaly bark plates with dark seams.
 scale:'{vec3 k=q*vec3(1.,.42,1.);float a=gNoise(k),b=gNoise(k*2.3+4.);grain=smoothstep(.22,.62,abs(a-b)*1.7+.22)*.8+gNoise(q*5.)*.2;}',
 // Layered schist: bedding, mica and a few rosettes of map lichen.
 stone:`{float bed=gNoise(q*vec3(.5,3.4,.5)),fine=gNoise(q*4.3);grain=bed*.52+fine*.48;
   float l=gNoise(q*.9+7.)*.7+gNoise(q*3.7)*.3;float map1=smoothstep(.6,.73,l);float map2=smoothstep(.64,.78,gNoise(q*1.3+31.)*.72+gNoise(q*5.1)*.28);
   vec3 w=pow(abs(normalize(gO)),vec3(6.));w/=max(.0001,w.x+w.y+w.z);vec3 k=gP*.72;
   vec3 photo=texture2D(rockMap,k.zy).rgb*w.x+texture2D(rockMap,k.xz).rgb*w.y+texture2D(rockMap,k.xy).rgb*w.z;
   photo=mix(photo,vec3(dot(photo,vec3(.3,.5,.2))),.47);
   diffuseColor.rgb*=photo*6.2;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.175,.085)*(.5+fine),map1*lichen*.45);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.27,.245)*(.5+fine),map2*lichen*.4);
   grain=.5+(dot(photo,vec3(.33))-.15)*1.5+(fine-.5)*.12;}`,
 // A fallen beech: smooth grey bark with short wrinkles, grey-green crusts,
 // and moss that ends in tufts wherever the vertices are green.
 log:`{q+=1.9*vec3(gNoise(q*.61),gNoise(q*.61+17.),gNoise(q*.61+41.));float tuft=gNoise(q*1.35)*.55+gNoise(q*4.1)*.45,hair=gNoise(q*11.),wide=gNoise(q*.32+3.);
   float soft=smoothstep(-.012,.03,diffuseColor.g-diffuseColor.r-.032+(tuft-.5)*.13+(wide-.5)*.05);
   vec3 rind=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.333))),soft);
   float wrinkle=smoothstep(.5,.72,gNoise(q*vec3(1.6,.34,.34)+9.)),fleck=gNoise(q*vec3(1.,2.6,2.6));
   float crust=smoothstep(.55,.68,gNoise(q*.55+21.)*.75+hair*.25);
   rind*=.72+.5*fleck;rind=mix(rind,vec3(.22,.235,.19)*(.7+.5*hair),crust*.55);rind*=1.-.45*wrinkle;
   vec3 cushion=mix(vec3(.028,.042,.008),vec3(.135,.17,.035),smoothstep(.25,.8,tuft*.6+hair*.5));
   diffuseColor.rgb=mix(rind,cushion,soft);grain=mix(.5+(fleck-.5)*.5-wrinkle*.35,tuft*.75+hair*.45,soft);}`
}
export function matter({kind='plain',scale=70,grain=.34,bump=.0011,rough=.8,lichen=1,frost=0,wet=1,glow=0,spring=null,laid=null,...rest}={}){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,...rest})
 m.customProgramCacheKey=()=>['alpe/hand',kind,frost>0,glow>0,!!spring,!!laid].join()
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{gScale:{value:scale},gAmount:{value:grain},gBump:{value:bump},lichen:{value:lichen},frostAmount:{value:frost},wetAmount:{value:wet},gGlow:{value:glow},uWet:weather.wet,uSnow:weather.snow,rockMap})
  // A living branch gives most at its tip. The tug is set from the hand.
  if(spring){s.uniforms.uTug=spring;s.vertexShader='uniform vec4 uTug;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float u=dot(position,position)*uTug.w;transformed+=uTug.xyz*u*(1.+.25*sin(position.x*9.+position.y*13.));transformed.y-=dot(uTug.xyz,uTug.xyz)*u*.45;}')}
  // What was put down on a growing plant holds it down.
  if(laid){Object.assign(s.uniforms,laid.uniforms);s.vertexShader=laid.lore+s.vertexShader.replace('#include <project_vertex>',`{
    mat4 own=modelMatrix;
    #ifdef USE_INSTANCING
     own=own*instanceMatrix;
    #endif
    vec3 stands=(own*vec4(transformed,1.)).xyz;vec2 place=lidSeat(stands.xz);
    if(all(lessThan(abs(place-.5),vec2(.49)))){float over=stands.y-textureLod(uLand,place,0.).r-lidRoom(textureLod(uLid,place,0.))+.012;if(over>0.)transformed-=(vec4(0.,over,0.,0.)*own).xyz/dot(own[1].xyz,own[1].xyz);}
   }
   #include <project_vertex>`)}
  s.vertexShader='attribute float lot;varying vec3 gP,gN,gO;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   gP=position+lot*vec3(1.7,.9,2.3);gN=inverseTransformDirection(transformedNormal,viewMatrix);gO=normal;`)
  s.fragmentShader=(kind==='clots'?'uniform mat3 normalMatrix;':'')+'uniform sampler2D rockMap;varying vec3 gP,gN,gO;uniform float gScale,gAmount,gBump,lichen,frostAmount,wetAmount,uWet,uSnow,gGlow;\n'+noise+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=gP*gScale;float grain=.5;
   ${recipes[kind]}
   diffuseColor.rgb*=1.+(grain-.5)*2.*gAmount;
   float film=uWet*wetAmount*smoothstep(-.35,.6,gN.y);
   diffuseColor.rgb*=1.-.34*film;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(clamp(roughnessFactor+(grain-.5)*.22,.06,1.),.24,film*.8);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   ${kind==='clots'?`// Held this close, relief from neighbouring pixels falls apart into
   // blocks. The slope of the clots themselves stays smooth.
   {float h=gClot(q);vec3 s=vec3(gClot(q+vec3(.15,0.,0.)),gClot(q+vec3(0.,.15,0.)),gClot(q+vec3(0.,0.,.15)))-h,n=normalize(gO);
   normal=normalize(normal-normalMatrix*(s-n*dot(s,n))*gBump/length(normalMatrix[0]));}`:`{float relief=grain*gBump;vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 a=cross(dy,normal),b=cross(normal,dx);float d=dot(dx,a);
   normal=normalize(abs(d)*normal+sign(d)*(dFdx(relief)*a+dFdy(relief)*b)*clamp(.9/length(vViewPosition),0.,1.));}`}
   ${frost>0?`float drift=smoothstep(.34,.72,gN.y+.3*(gNoise(gP*9.)-.5)+.12*(grain-.5))*uSnow*frostAmount;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.93),drift);roughnessFactor=mix(roughnessFactor,.95,drift);`:''}`)
  // Thin petals, leaves and berries let some of the sky through.
  if(glow)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*gGlow*reflectedLight.indirectDiffuse;\n#include <opaque_fragment>`)
 }
 return m
}
export const stuff={
 stone:matter({kind:'stone',scale:34,grain:.12,bump:.006,rough:.88}),
 ledge:matter({kind:'stone',scale:17,grain:.12,bump:.013,rough:.92,frost:1}),
 stoneSnow:matter({kind:'stone',scale:34,grain:.12,bump:.006,rough:.88,frost:1}),
 barkSnow:matter({kind:'scale',scale:95,grain:.5,bump:.005,rough:.94,frost:1}),
 drySnow:matter({scale:210,grain:.26,bump:.0007,rough:.8,frost:.9}),
 wood:matter({kind:'fibre',scale:240,grain:.3,bump:.0009,rough:.86}),
 bark:matter({kind:'scale',scale:95,grain:.5,bump:.005,rough:.94}),
 trunk:matter({kind:'log',scale:62,grain:.16,bump:.011,rough:.95,frost:1}),
 skin:matter({scale:150,grain:.12,bump:.0003,rough:.42}),
 dry:matter({scale:210,grain:.26,bump:.0007,rough:.8}),
 leaf:matter({scale:190,grain:.2,bump:.0004,rough:.7,side:T.DoubleSide,glow:.55}),
 soil:matter({scale:88,grain:.55,bump:.006,rough:.98,side:T.DoubleSide,wet:.6}),
 snow:matter({scale:120,grain:.07,bump:.0018,rough:.93,wet:0,glow:.35}),
 // A ball is modelled one unit wide and scaled, so its grain counts in balls.
 clot:matter({kind:'clots',scale:7,grain:.1,bump:1.6,rough:.96,wet:0,glow:.3}),
 ice:matter({scale:60,grain:.16,bump:.0016,rough:.08,wet:0,glow:.3,transparent:true,opacity:.8,depthWrite:true})
}

export function paint(g,color,vary=null){
 const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),base=new T.Color(color)
 for(let i=0;i<p.count;i++){
  wash.copy(base);vary?.(wash,p.getX(i),p.getY(i),p.getZ(i),n?.getY(i)??0)
  c[3*i]=wash.r;c[3*i+1]=wash.g;c[3*i+2]=wash.b
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));return g
}
export const mesh=(g,m,name='',shadow=true)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=shadow;o.receiveShadow=true;return o}
export const group=(...parts)=>{const g=new T.Group();g.add(...parts.filter(Boolean));return g}
const strip=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k);return g}
// Lay a thing on the hillside so it just touches, whichever way it is turned.
export function seat(root,ground,round=false){
 root.updateMatrixWorld(true);const {x,z}=root.position,v=V(),b=new T.Box3().setFromObject(root);let y=-99
 if(round){const r=round===true?max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)/2:round,c=b.getCenter(V());for(let i=0;i<17;i++){const a=i/8*PI,k=i===16?0:i&1?.7:.35,dx=c.x-x+cos(a)*r*k,dz=c.z-z+sin(a)*r*k;y=max(y,ground(x+dx,z+dz)+Math.sqrt(1-k*k)*r-(c.y-root.position.y))}}
 else root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,n=max(1,p.count/500|0);for(let i=0;i<p.count;i+=n){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);y=max(y,ground(v.x,v.z)-(v.y-root.position.y))}})
 root.position.y=y+.0015;root.updateMatrixWorld(true);return root
}
export const merge=list=>mergeGeometries(list.map(strip))
// Fruit made to be seen on the tree gets rounder once it is in the hand.
// Each edge bows out along the normals of its two ends.
export function finer(g,times=1){
 for(;times--;){
  const p=g.attributes.position,n=g.attributes.normal,names=Object.keys(g.attributes),sum=new Map(),key=i=>Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4),keys=[]
  for(let i=0;i<p.count;i++){const k=keys[i]=key(i),q=sum.get(k)||[0,0,0];q[0]+=n.getX(i);q[1]+=n.getY(i);q[2]+=n.getZ(i);sum.set(k,q)}
  for(const q of sum.values()){const l=Math.hypot(...q)||1;q[0]/=l;q[1]/=l;q[2]/=l}
  const out={};for(const k of names)out[k]=[]
  const at=i=>[p.getX(i),p.getY(i),p.getZ(i)]
  const half=(i,j)=>{const a=at(i),b=at(j),m=[0,1,2].map(k=>(a[k]+b[k])/2),A=sum.get(keys[i]),B=sum.get(keys[j]);const da=(m[0]-a[0])*A[0]+(m[1]-a[1])*A[1]+(m[2]-a[2])*A[2],db=(m[0]-b[0])*B[0]+(m[1]-b[1])*B[1]+(m[2]-b[2])*B[2];return m.map((v,k)=>v-.42*(da*A[k]+db*B[k]))}
  const push=(i,j)=>{for(const k of names){const s=g.attributes[k];if(k==='position')out[k].push(...(i===j?at(i):half(i,j)));else{const v=[];for(let c=0;c<s.itemSize;c++)v.push((s.array[i*s.itemSize+c]+s.array[j*s.itemSize+c])/2);if(k==='normal'){const l=Math.hypot(...v)||1;v.forEach((q,c)=>v[c]=q/l)}out[k].push(...v)}}}
  for(let i=0;i<p.count;i+=3){const a=i,b=i+1,c=i+2;for(const [x,y] of [[a,a],[a,b],[c,a],[a,b],[b,b],[b,c],[c,a],[b,c],[c,c],[a,b],[b,c],[c,a]])push(x,y)}
  const o=new T.BufferGeometry();for(const k of names)o.setAttribute(k,new T.Float32BufferAttribute(out[k],g.attributes[k].itemSize));g=o
 }
 return g
}
const smoothed=g=>{ // weld the split corners of a primitive, then relight it
 const p=g.attributes.position,seen=new Map(),index=[],xyz=[]
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join();if(!seen.has(k)){seen.set(k,xyz.length/3);xyz.push(p.getX(i),p.getY(i),p.getZ(i))}index.push(seen.get(k))}
 const src=g.index?Array.from(g.index.array,i=>index[i]):index,o=new T.BufferGeometry()
 o.setAttribute('position',new T.Float32BufferAttribute(xyz,3));o.setIndex(src);return o
}
const spheres=new Map()
const sphere=n=>{if(!spheres.has(n))spheres.set(n,smoothed(new T.IcosahedronGeometry(1,n)));return spheres.get(n).clone()}

// ── Stones ─────────────────────────────────────────────────────────────
// A few cleavage planes cut a ball. Their meeting edges are worn round.
export function rock(seed,size,{flat=0,planes=9,worn=.09,detail=4,color=0x6d6e69,lichen=true}={}){
 const r=dice(seed),g=sphere(detail),p=g.attributes.position,cuts=[],v=V()
 for(let i=0;i<planes;i++){const y=1-2*(i+.5)/planes,a=i*2.399+r(-.4,.4),k=Math.sqrt(1-y*y);cuts.push([V(k*cos(a),y+r(-.2,.2),k*sin(a)).normalize(),r(.62,.95)])}
 if(flat){cuts.push([V(r(-.08,.08),1,r(-.08,.08)).normalize(),flat],[V(r(-.05,.05),-1,r(-.05,.05)).normalize(),flat])}
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).normalize();let sum=0
  for(const [n,d] of cuts){const k=v.dot(n);if(k>.02)sum+=pow(k/d,1/worn)}
  const q=min(1.12,pow(max(sum,1e-9),-worn))*(1+.018*sin(9*v.x+seed)+.014*sin(17*v.z+11*v.y))
  p.setXYZ(i,v.x*q*size[0],v.y*q*size[1]*(flat?1:1),v.z*q*size[2])
 }
 g.computeVertexNormals();g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0)
 const h=g.boundingBox.max.y-g.boundingBox.min.y
 paint(g,color,(c,x,y,z,ny)=>{const damp=T.MathUtils.smoothstep(y,0,h*.34);c.multiplyScalar(.62+.38*damp);if(lichen&&ny>.3)c.lerp(tint.set(0x7d8052),.13);c.multiplyScalar(.93+.1*sin(23*x+31*z))})
 g.setAttribute('lot',new T.BufferAttribute(new Float32Array(p.count).fill(seed%17*.37),1));g.computeBoundingBox();return g
}

// ── Cones, nuts and husks ──────────────────────────────────────────────
// Scales set on the golden angle, each a small cupped shield.
export function cone(seed,{length=.034,radius=.0125,rows=34,open=.55,color=0x7c5635,tip=0xa88157,stalk=true}={}){
 const r=dice(seed),o=organ(r)
 o.rod([0,length*.04,0],[0,length*.93,0],radius*.34,0x4f3522,radius*.12,7)
 for(let i=0;i<rows;i++){
  const t=(i+.5)/rows,a=i*2.39996,w=radius*pow(sin(PI*min(1,t*.93+.07)),.55)*(1-.22*t)
  const base=[cos(a)*w*.28,length*(.03+t*.86),sin(a)*w*.28]
  o.leaf(base,a,w*(.78+.12*r()),w*.56,w*(.42+(1-open)*.9),i%3?color:tip,'petal',-.24)
 }
 if(stalk)o.rod([0,-.001,0],[.004,-.015,.002],.0016,0x5c432d,.0013,5)
 const g=o.geometry();g.computeBoundingBox();return g
}
// The cone of the stone pine stays shut. Plum brown under a grey bloom, with
// blunt swollen scales. The bird takes some off and leaves the seeds bare.
export function pineCone(seed,{length=.064,radius=.0235,robbed=false}={}){
 const r=dice(seed),o=organ(r),n=58,shape=t=>radius*pow(sin(PI*min(1,.1+t*.86)),.62)
 o.bulb([0,length*.48,0],radius*.74,length*.46,0x3b2927,10,8)
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,a=i*2.39996,w=shape(t),y=length*(.02+t*.94),k=1-.45*t,open=robbed&&cos(a-1)>.2&&t>.16&&t<.8
  if(open){if(i%2)o.bulb([cos(a)*w*.78,y,sin(a)*w*.78],.0042,.0052,i%4>1?0x8a5a34:0x6c4226,7,5);o.leaf([cos(a)*w*.6,y-.003,sin(a)*w*.6],a,.007,.0045,.001,0x9c6b43,'petal',-.2);continue}
  o.bulb([cos(a)*w*.86,y,sin(a)*w*.86],.0076*k,.0062*k,i%3?0x5f4038:0x725044,7,4)
  o.bulb([cos(a)*w*1.13,y+.0022*k,sin(a)*w*1.13],.0025*k,.0021*k,i%4?0xa88b78:0xc6b199,5,3)
 }
 const g=o.geometry();g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0);return g
}
// Its seed, thick shelled and without a wing.
export function pineNut(seed,color=0x7f5330){
 const g=sphere(2),p=g.attributes.position,v=V()
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);p.setXYZ(i,v.x*.0046*(1-.24*v.y),v.y*.0062,v.z*.0038*(1-.2*v.y))}
 g.computeVertexNormals();paint(g,color,(c,x,y,z)=>c.multiplyScalar(.82+.2*sin(x*1900+seed)*sin(z*2300+y*700)));g.rotateZ(PI/2);g.translate(0,.0038,0);return g
}
// The green hedgehog of a sweet chestnut. Spines on a ball, in one mesh.
export function burr(seed,{radius=.027,color=0x93a04a,half=false}={}){
 const r=dice(seed),xyz=[],rgb=[],idx=[],n=half?250:420,core=sphere(2),c0=new T.Color(half?0xcdbb8a:0x6f7a34),c1=new T.Color(color),c2=new T.Color(0xcfc987)
 const p=core.attributes.position
 for(let i=0;i<p.count;i++){let y=p.getY(i);if(half&&y>0)y=-y*.72;xyz.push(p.getX(i)*radius*.8,y*radius*.8,p.getZ(i)*radius*.8);const k=half&&p.getY(i)>0?1:.8;rgb.push(c0.r*k,c0.g*k,c0.b*k)}
 idx.push(...core.index.array)
 for(let i=0;i<n;i++){
  const y=half?-(i+.5)/n:1-2*(i+.5)/n,a=i*2.39996,k=Math.sqrt(1-y*y),d=V(k*cos(a)+r(-.25,.25),y+r(-.25,.25),k*sin(a)+r(-.25,.25)).normalize()
  const b=V(k*cos(a),y,k*sin(a)).multiplyScalar(radius*.77),s=V().crossVectors(d,V(.3,1,.2)).normalize().multiplyScalar(.0007),e=b.clone().addScaledVector(d,radius*r(.34,.52)),q=xyz.length/3
  xyz.push(...b.clone().add(s).toArray(),...b.clone().sub(s).toArray(),...b.clone().addScaledVector(V().crossVectors(s,d).normalize(),.0009).toArray(),...e.toArray())
  for(let j=0;j<3;j++)rgb.push(c1.r*.8,c1.g*.8,c1.b*.8);rgb.push(c2.r,c2.g,c2.b)
  idx.push(q,q+1,q+3,q+1,q+2,q+3,q+2,q,q+3)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();if(half)g.translate(0,radius*.8,0);return g
}
export function chestnut(seed){
 const r=dice(seed),g=sphere(3),p=g.attributes.position,v=V()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  // One flat cheek where it lay against its brother, and a drawn tip.
  const z=max(v.z,-.42),tipy=v.y>0?v.y*(1+.34*pow(max(0,v.y),7)):v.y*.86
  p.setXYZ(i,v.x*.0155*(1-.16*max(0,v.y)),tipy*.0142,z*.0118)
 }
 g.computeVertexNormals()
 paint(g,0x5a2814,(c,x,y,z)=>{const pad=T.MathUtils.smoothstep(-y,.0083,.0098);c.multiplyScalar(.86+.26*sin(x*620+r()*.5)*.5+.1);c.lerp(tint.set(0xc7a679),pad);if(y>.0148)c.lerp(tint.set(0xd8c49a),.7)})
 g.translate(0,.0122,0);return g
}
// The bare seed. A beech nut and a hazel are round, a pine nut is long.
export function kernel(seed){
 const g=sphere(3),p=g.attributes.position,v=V()
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const q=1+.03*sin(v.y*13+seed)*sin(v.z*11);p.setXYZ(i,v.x*q*.0092,v.y*q*.0118*(1-.12*v.y),v.z*q*.0092)}
 g.computeVertexNormals();paint(g,0xe2c795,(c,x,y,z)=>c.multiplyScalar(.84+.2*(.5+.5*sin(y*900+3*sin(z*500)))));g.rotateX(PI/2);g.translate(0,.0092,0);return g
}
const gspot=(x,y,z)=>.5+.5*sin(x*1.7+3*sin(y*.9+z*.4))*sin(z*1.3+2*sin(x*.7+y))
export function apple(seed,{radius=.031,color=0xa9a13c,blush=0xa8391f,stem=true}={}){
 const r=dice(seed),g=sphere(6),p=g.attributes.position,v=V(),lean=r(0,TAU)
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);const a=Math.atan2(v.z,v.x),k=Math.hypot(v.x,v.z)
  const dip=v.y>0?.3*Math.exp(-k*k*13):-.2*Math.exp(-k*k*17),rib=1+.022*cos(5*a+seed)*(.4+abs(v.y))
  p.setXYZ(i,v.x*radius*rib*(1+.07*v.y),(v.y*.88-dip)*radius,v.z*radius*rib*(1+.07*v.y))
 }
 g.computeVertexNormals()
 const cheek=V(cos(lean),.35,sin(lean)).normalize()
 paint(g,color,(c,x,y,z)=>{const u=v.set(x,y,z).normalize().dot(cheek),a=Math.atan2(z,x);const k=T.MathUtils.smoothstep(u+.12*sin(a*26+seed)+.06*sin(a*61),-.05,.72);c.lerp(tint.set(blush),k*.9);if(Math.hypot(x,z)<radius*.24)c.lerp(tint.set(y>0?0x7f7a34:0x4a3320),.6);c.multiplyScalar(.94+.09*r())})
 g.translate(0,radius*.8,0)
 if(!stem)return g
 const o=organ(r);o.rod([0,radius*1.36,0],[.004,radius*1.98,.003],.0013,0x5b4128,.0017,6);if(r()>.45&&radius>.025)o.leaf([.002,radius*1.75,.001],r(0,6),.034,.0155,.006,0x64752f,'cherry')
 return merge([g,o.geometry()])
}

// ── Sticks ─────────────────────────────────────────────────────────────
export function stick(seed,{length=.72,radius=.011,forks=2,color=0x6a5642,bare=0xb89468}={}){
 const r=dice(seed),pts=[],list=[],n=7
 for(let i=0;i<=n;i++)pts.push(V((i/n-.5)*length,radius+.018*length*sin(i*1.7+seed)*(i%n?1:.3),.03*length*sin(i*1.1+seed*3)))
 const curve=new T.CatmullRomCurve3(pts)
 const branch=(path,ra,rb,seg)=>{
  const g=new T.TubeGeometry(path,seg,1,8,false),p=g.attributes.position,c=V(),q=V(),up=g.attributes.normal
  for(let i=0;i<=seg;i++){path.getPointAt(i/seg,c);const w=T.MathUtils.lerp(ra,rb,i/seg)*(1+.09*sin(i*2.1+seed)+(i%4===0?.13:0));for(let j=0;j<=8;j++){const k=i*9+j;q.fromBufferAttribute(p,k).sub(c).multiplyScalar(w).add(c);p.setXYZ(k,q.x,q.y,q.z)}}
  const cap=e=>{const m=path.getPointAt(e),t=path.getTangentAt(e).multiplyScalar(e?1:-1),k=new T.CircleGeometry((e?rb:ra)*.98,8);k.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),t));k.translate(m.x,m.y,m.z);return paint(k,bare,c=>c.multiplyScalar(r(.8,1.05)))}
  g.computeVertexNormals();paint(g,color,(c,x,y,z)=>{c.multiplyScalar(.72+.5*(.5+.5*sin(x*70+seed)*sin(x*23)));if(sin(x*41+z*90+seed*2)>.86)c.lerp(tint.set(0x8d9a72),.55)})
  return [g,cap(0),cap(1)]
 }
 list.push(...branch(curve,radius,radius*.52,26))
 for(let i=0;i<forks;i++){
  const t=.35+.4*i/max(1,forks)+r(0,.12),b=curve.getPointAt(t),d=curve.getTangentAt(t),s=i%2?1:-1,l=length*r(.1,.24)
  const e=b.clone().addScaledVector(d,l*.8).add(V(0,l*r(.05,.4),s*l*.6))
  list.push(...branch(new T.CatmullRomCurve3([b,b.clone().lerp(e,.5).add(V(0,l*.08,0)),e]),radius*.52,radius*.2,8))
 }
 return merge(list)
}

// ── Snow, ice, leaves ──────────────────────────────────────────────────
export function ball(seed,radius=.042){
 // Four fingers from one side, a thumb from the other, a flat where the palm
 // pushed, and a few clots that never quite joined.
 const g=sphere(9),p=g.attributes.position,v=V(),w=V(),r=dice(seed),dents=[],clots=[],deep=[]
 for(let i=0;i<4;i++){const y=.5-.33*i+r(-.04,.04),a=r(-.12,.12)+.1*i,k=Math.sqrt(1-y*y);dents.push([V(k*cos(a),y,k*sin(a)),V(-sin(a),0,cos(a)),r(.075,.115),.115,.42])}
 dents.push([V(-.86,.25,.45).normalize(),V(.2,.9,.1).normalize(),r(.1,.14),.17,.3],[V(-.5,-.2,-.84).normalize(),V(.8,0,-.5).normalize(),.07,.42,.5])
 for(let i=0;i<13;i++){const y=1-2*(i+.5)/13,a=i*2.4+r(-.5,.5),k=Math.sqrt(1-y*y);clots.push([V(k*cos(a),y,k*sin(a)),r(.02,.06),r(.1,.2)])}
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);let q=1+.028*sin(v.x*5+seed)*sin(v.y*6+1)+.018*sin(v.z*11+v.x*8+seed)
  for(const [at,along,d,wide,long] of dents){w.copy(v).sub(at);const l=w.dot(along),u=w.addScaledVector(along,-l).lengthSq(),e=Math.exp(-u/(2*wide*wide)-l*l/(2*long*long));q-=d*e;q+=d*.3*Math.exp(-((Math.sqrt(u)-wide*2.1)**2)/(.5*wide*wide)-l*l/(2*long*long))}
  for(const [at,d,wide] of clots)q+=d*(1-smooth(wide*.7,wide,v.distanceTo(at)))
  deep.push(q);p.setXYZ(i,v.x*q*radius,v.y*q*radius,v.z*q*radius)
 }
 let i=0;g.computeVertexNormals();paint(g,0xe9f0f6,c=>{const u=smooth(.84,1.04,deep[i++]);c.r*=.74+.25*u;c.g*=.82+.17*u;c.b*=.92+.08*u});return g
}
export function icicle(seed,length=.24,radius=.013){
 const n=34,m=10,r=dice(seed),xyz=[],rgb=[],idx=[],turns=length*340
 for(let i=0;i<=n;i++){
  // A flared root against the wood, then a long taper with faint growth rings.
  const t=i/n,w=radius*(pow(1-t,.8)*(1+.05*sin(t*turns+seed)+.09*sin(t*7+seed*2))+.55*Math.exp(-t*22))+.0007
  for(let j=0;j<m;j++){const a=j/m*TAU,q=w*(1+.1*cos(3*a+seed));xyz.push(q*cos(a)+.006*sin(t*3+seed)*t,-t*length,q*sin(a)+.004*sin(t*5)*t);const k=.8+.05*sin(t*turns+seed)-.16*(1-t)*abs(sin(a*1.5+seed));rgb.push(.6*k,.73*k,.81*k)}
  if(i)for(let j=0;j<m;j++){const a=(i-1)*m+j,b=(i-1)*m+(j+1)%m;idx.push(a,b,a+m,b,b+m,a+m)}
 }
 xyz.push(0,0,0);rgb.push(.9,.96,1);for(let j=0;j<m;j++)idx.push(xyz.length/3-1,(j+1)%m,j)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const autumn=[0xa64e1d,0x7c3b17,0xd9892d,0xaf6727,0xc97b2c,0x854121,0xc89448]
// One fallen leaf, folded and curled. Origin at the middle of its base.
export function fallen(o,r,at,size=.034,color=autumn[r(0,7)|0]){
 const a=r(0,TAU),L=size*r(1.2,1.9)
 o.leaf([at[0]-cos(a)*L*.5,at[1],at[2]-sin(a)*L*.5],a,L,L*r(.26,.36),L*r(-.12,.24),color,r()>.3?'elm':'cherry',r(-.16,.4))
 const b=[at[0]-cos(a)*L*.5,at[1],at[2]-sin(a)*L*.5]
 o.rod(b,[b[0]-cos(a)*L*.2,b[1]+L*.05,b[2]-sin(a)*L*.2],.0006,0x6b3f1c,.0005,3)
}
export function armful(seed,n=20,spread=.075){
 const r=dice(seed),o=organ(r)
 for(let i=0;i<n;i++){const k=Math.sqrt(r())*spread,a=r(0,TAU);fallen(o,r,[cos(a)*k,.006+.034*(i/n)*(1-k/spread)+r(0,.012),sin(a)*k],.036)}
 return o.geometry()
}

// ── Grass, seed heads and flowers ──────────────────────────────────────
// Each stem grows from the cut end at the origin along +Y, a touch bent.
const bend=(h,k=.06,s=1)=>t=>[k*h*sin(t*1.5)*s,h*t,k*h*.4*t*t]
function stem(o,h,r0,color,k=.06,n=7,tip=r0*.6){const f=bend(h,k);for(let i=0;i<n;i++)o.rod(f(i/n),f((i+1)/n),T.MathUtils.lerp(r0,tip,i/n),color,T.MathUtils.lerp(r0,tip,(i+1)/n),5);return f}
const plants={
 // A cocksfoot stalk gone to seed.
 grass(o,r,s){
  const green=s===3||s===2,c=green?0x8fa14d:0xb79a58,f=stem(o,.38,.00125,c,.1,9,.0007)
  o.leaf(f(.18),r(0,6),.15,.0052,.07,green?0x799339:0xa68a4b,'needle',.5);o.leaf(f(.4),r(0,6),.11,.0045,.06,green?0x87a043:0xb2975a,'needle',.45)
  for(let i=0;i<34;i++){const t=.72+.27*i/34,b=f(t),a=i*2.4,l=.011*(1.3-(t-.72)*3);o.bulb(radial(b,a,.0035+.003*r(),.004),.0021,.0046,i%3?(green?0x9aa65c:0xc7a765):(green?0x8a7f95:0xa88553),5,3);if(i%4===0)o.rod(b,radial(b,a,l,.006),.0003,c,.0002,3)}
 },
 fern(o,r,s){
  const c=s===0?0xb07f2e:0x5f7f33,f=stem(o,.4,.0022,s===0?0x7a5423:0x6d7434,.14,9,.0008)
  for(let i=0;i<17;i++){const t=.2+.78*i/17,b=f(t),w=.115*pow(sin(PI*min(1,(t-.12)*1.06)),.8)*(1.15-t*.75);for(const k of [-1,1])o.leaf(b,k>0?.24:PI-.24,w,.0125*(1.2-t*.6),.012,c,'nettle',.2)}
 },
 yarrow(o,r){
  const f=stem(o,.27,.0014,0x707a3e,.05,6,.0011),top=f(1)
  for(let i=0;i<4;i++)o.leaf(f(.1+.19*i),i*2.2,.042,.0062,.016,0x66793a,'dandelion',.3)
  for(let i=0;i<30;i++){const a=i*2.4,d=.0043*Math.sqrt(i),e=radial(top,a,d,.012-.0000*i-d*d*3);if(i%2)o.rod(f(.9),e,.0004,0x7a8449,.0003,3);o.flower(e,a,.0042,0xf3eee2,5,0xd9c98b)}
 },
 aster(o,r){const f=stem(o,.19,.0013,0x5d7038,.05);for(let i=0;i<4;i++)o.leaf(f(.08+.2*i),i*2.4,.035,.0058,.02,0x64783c,'oval',.2);const t=f(1);for(let i=0;i<22;i++)o.leaf(t,i*TAU/22+.05*r(),.0155,.0023,.0022,0x9a86c4,'petal',-.1);o.bulb(t,.0056,.0032,0xe2ab33,9,5)},
 daisy(o,r){const f=stem(o,.24,.0012,0x5b7135,.04);o.leaf(f(.06),1,.04,.0065,.03,0x5f7a37,'dandelion',.2);o.leaf(f(.3),4,.028,.004,.02,0x5f7a37,'dandelion',.2);const t=f(1);for(let i=0;i<20;i++)o.leaf(t,i*TAU/20,.017,.0034,.0025,0xf7f4ea,'petal',-.13);o.bulb(t,.0068,.0042,0xeab42d,10,5)},
 harebell(o,r){const f=stem(o,.2,.0008,0x6b7b45,.12);for(let i=0;i<3;i++)o.leaf(f(.15+.2*i),i*2.2,.045,.0016,.03,0x6b8242,'needle',.3)
  for(const [t,a] of [[1,.4],[.84,2.7],[.7,5]]){const b=f(t),e=radial(b,a,.013,.002);o.rod(b,e,.0005,0x6b7b45,.0004,3);for(let j=0;j<6;j++)o.leaf([e[0],e[1],e[2]],j*TAU/6,.0085,.0056,-.0155,0x7b86cf,'petal',-.5)}},
 gentian(o,r){const f=stem(o,.075,.0015,0x4f6a33,.03,4);for(let i=0;i<6;i++)o.leaf(f(.02+.03*i),i*2.2,.028,.0062,.006,0x4f7434,'oval',.15);const t=f(.55),e=f(1);o.rod(t,e,.0024,0x3d4f8e,.0046,8);for(let j=0;j<5;j++)o.leaf(e,j*TAU/5,.0145,.0052,.0032,0x2a49c4,'petal',-.12);o.bulb(e,.0022,.0011,0xf0efe6,7,4)},
 cowslip(o,r){const f=stem(o,.17,.0017,0x8a9a5b,.04);for(let i=0;i<3;i++)o.leaf(f(.01),i*2.1,.07,.017,.045,0x718f43,'primrose',.25);const t=f(1);for(let i=0;i<8;i++){const a=i*.62+.4,e=radial(t,a,.014,-.003-.004*(i%3));o.rod(t,e,.0007,0x8a9a5b,.0006,3);o.rod(e,radial(e,a,.007,-.009),.0026,0xaab66a,.0034,6);const q=radial(e,a,.009,-.012);for(let j=0;j<5;j++)o.leaf(q,j*TAU/5,.0055,.0025,-.001,0xf0c53a,'petal',-.2)}},
 crocus(o,r){const f=stem(o,.085,.0021,0xe9e2ee,.03,4,.0024);for(let i=0;i<3;i++)o.leaf(f(.02),i*2.1,.07,.0018,.055,0x4d6f35,'needle',.2);const t=f(1);for(let j=0;j<6;j++)o.leaf(t,j*TAU/6,.013,.0066,.029,j%2?0xa48ace:0xeee6f3,'petal',.1);o.bulb([t[0],t[1]+.014,t[2]],.0016,.007,0xe88d23,6,4)},
 colchicum(o,r){const f=stem(o,.12,.0022,0xeadfe9,.04,5,.0026),t=f(1);for(let j=0;j<6;j++)o.leaf(t,j*TAU/6,.016,.0068,.034,j%2?0xc387bd:0xd3a0cc,'petal',.08);for(let j=0;j<3;j++)o.rod(t,radial(t,j*2.1,.005,.02),.0005,0xeec04a,.0008,4)},
 arnica(o,r){const f=stem(o,.27,.0017,0x7c8648,.04);for(let i=0;i<4;i++)o.leaf(f(.03),i*1.6,.06,.0135,.018,0x6e8a3c,'oval',.2);o.leaf(f(.55),1,.03,.006,.02,0x6e8a3c,'oval',.2);o.leaf(f(.55),4.1,.03,.006,.02,0x6e8a3c,'oval',.2);const t=f(1);for(let i=0;i<15;i++)o.leaf(t,i*TAU/15+.08*r(),.026,.0046,-.003-.004*r(),0xeea51c,'petal',-.1);o.bulb(t,.0095,.0056,0xb9741d,11,5)},
 clover(o,r){const f=stem(o,.16,.0011,0x70803f,.06);for(let i=0;i<3;i++)o.leaf(f(.72),i*2.1,.018,.0075,.004,0x5c7a35,'oval',.1);const t=f(1);for(let i=0;i<46;i++){const u=1-1.7*i/46,k=Math.sqrt(max(0,1-u*u)),a=i*2.4;o.leaf([t[0]+cos(a)*k*.005,t[1]+.007+u*.006,t[2]+sin(a)*k*.005],a,.0062,.0011,.0035+u*.003,i%3?0xb8608f:0xd48fb0,'petal',.1)}},
 // A silver thistle keeps its sun shape right through the winter.
 thistle(o,r){const f=stem(o,.09,.003,0x8a7245,.02,4);for(let i=0;i<9;i++)o.leaf(f(.4),i*2.4,.052,.009,.004,0x9b8f5a,'dandelion',.1);const t=f(1);for(let i=0;i<34;i++)o.leaf(t,i*TAU/34,.03,.0021,.003+.004*(i%2),i%2?0xe9e2cc:0xd6cba8,'petal',-.06);o.bulb(t,.0135,.0038,0xa58454,13,5);for(let i=0;i<40;i++){const a=i*2.4,d=.0019*Math.sqrt(i);o.rod(radial(t,a,d,.003),radial(t,a,d,.006),.0004,0xcfae73,.0003,3)}},
 hellebore(o,r){const f=stem(o,.12,.0024,0x9aa06b,.05,5);for(let i=0;i<5;i++)o.leaf(f(.02),i*.7-1.4,.07,.0105,.02,0x3f5a33,'nettle',.16);const t=f(1);for(let j=0;j<5;j++)o.leaf(t,j*TAU/5,.024,.0125,.0035,0xf0ece0,'petal',-.08);for(let i=0;i<26;i++){const a=i*2.4;o.rod(t,radial(t,a,.0021*Math.sqrt(i),.0085),.00035,0xe9dc93,.0009,3)}},
 marigold(o,r){const f=stem(o,.15,.0024,0x8a9b52,.05);for(let i=0;i<3;i++)o.leaf(f(.2+.2*i),i*2.3,.036,.018,.01,0x4f7d30,'heart',.05);for(const [t,a] of [[1,0],[.74,2.4]]){const e=radial(f(t),a,t<1?.02:0,t<1?.025:0);if(t<1)o.rod(f(t),e,.0013,0x8a9b52,.001,5);for(let j=0;j<5;j++)o.leaf(e,j*TAU/5+a,.0155,.0086,.004,0xf4bd14,'petal',-.06);o.bulb(e,.0052,.003,0xdfae24,9,4)}}
}
export const kinds=Object.keys(plants)
export function plant(kind,seed,season=0){const r=dice(seed),o=organ(r);plants[kind](o,r,season);return o.geometry()}
// Two hundred parachutes on a bald head. Seeds leave one by one.
export function clock(seed){
 const r=dice(seed),o=organ(r),h=.17;stem(o,h,.0016,0x9aa55c,.04,6,.0019);const t=bend(h,.04)(1)
 o.bulb(t,.0042,.0036,0xc9c08a,9,5)
 const n=96,xyz=[],id=[],idx=[],c=[]
 for(let i=0;i<n;i++){
  const y=1-1.82*(i+.5)/n,k=Math.sqrt(1-y*y),a=i*2.39996,d=V(k*cos(a),y,k*sin(a)),b=V(...t).addScaledVector(d,.0042),e=V(...t).addScaledVector(d,.0145)
  const u=V().crossVectors(d,V(.2,1,.4)).normalize(),w=V().crossVectors(d,u),q0=xyz.length/3
  const spoke=(A,B,wd,col)=>{const s=V().crossVectors(V().subVectors(B,A),d.clone().add(u.clone().multiplyScalar(.31))).normalize().multiplyScalar(wd),q=xyz.length/3;xyz.push(...A.clone().sub(s).toArray(),...A.clone().add(s).toArray(),...B.toArray());for(let j=0;j<3;j++){id.push(i);c.push(...col)}idx.push(q,q+1,q+2)}
  spoke(b,b.clone().addScaledVector(d,.0032),.00042,[.36,.25,.13]);spoke(b,e,.00014,[.86,.85,.78])
  for(let j=0;j<9;j++){const f=j*TAU/9;spoke(e,e.clone().addScaledVector(d,.0018).addScaledVector(u,.0052*cos(f)).addScaledVector(w,.0052*sin(f)),.00022,[.95,.95,.92])}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
 return {stem:o.geometry(),seeds:g,each:idx.length/n,n,head:V(...t)}
}

// ── Small lives ────────────────────────────────────────────────────────
// A Roman snail: a body that can shorten, and a shell wound on its axis.
export function snail(){
 const shell=()=>{
  const xyz=[],rgb=[],idx=[],n=110,m=12,a0=new T.Color(0xd3bb93),b0=new T.Color(0x7a5230)
  for(let i=0;i<=n;i++){const t=i/n,a=t*4.4*TAU,R=.0012*Math.exp(a*.083),w=R*.62;const cx=cos(a)*R,cz=sin(a)*R,cy=.0112*(1-t)+.002
   for(let j=0;j<m;j++){const f=j/m*TAU,d=w*cos(f);xyz.push(cos(a)*(R+d),cy+w*sin(f)*.95,sin(a)*(R+d));const s=.5+.5*sin(a*13),band=abs(sin(f)-.35)<.2?1:0;tint.copy(a0).lerp(b0,band*.62+.2*s*s+.18*(1-t));rgb.push(tint.r,tint.g,tint.b)}
   if(i)for(let j=0;j<m;j++){const p=(i-1)*m+j,q=(i-1)*m+(j+1)%m;idx.push(p,p+m,q,q,p+m,q+m)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g
 }
 const body=()=>{
  const g=new T.CapsuleGeometry(.0052,.034,7,14).rotateZ(PI/2),p=g.attributes.position
  for(let i=0;i<p.count;i++){const x=p.getX(i)/.022,k=x<0?1-.75*x*x:1-.18*x*x;p.setXYZ(i,p.getX(i),max(.0003,(p.getY(i)+.0036)*k),p.getZ(i)*(1.05-.25*abs(x))*k)}
  g.computeVertexNormals();return paint(g,0xa79a7e,(c,x,y,z)=>c.multiplyScalar(.82+.3*(.5+.5*sin(x*2600)*sin(z*2500+y*1800))))
 }
 const horn=(x,z,l,r)=>{const g=new T.CylinderGeometry(r*.8,r,l,6);g.translate(0,l/2,0);const b=new T.SphereGeometry(r*1.5,8,6);b.translate(0,l,0);const q=merge([paint(g.toNonIndexed(),0xa79a7e),paint(b.toNonIndexed(),0x3a3024)]);const o=mesh(q,stuff.skin,'horn',false);o.position.set(x,.0065,z);o.rotation.z=-.7;o.rotation.x=z*90;return o}
 const root=new T.Group(),foot=mesh(body(),stuff.skin,'snail body',false),home=mesh(shell(),stuff.skin,'snail shell')
 home.geometry.computeBoundingBox();home.rotation.set(1.42,.2,-.25);home.position.set(-.004,.0155,.0065)
 const horns=[horn(.0205,.0026,.0125,.00062),horn(.0205,-.0026,.0125,.00062),horn(.0225,.0018,.005,.0005),horn(.0225,-.0018,.005,.0005)]
 const front=new T.Group();front.add(foot,...horns);root.add(front,home);root.userData={front,horns}
 return root
}
// Fourteen plates over seven pairs of legs.
export function woodlouse(){
 const list=[],r=dice(4)
 for(let i=0;i<9;i++){const t=i/8,w=.0031*pow(sin(PI*(.12+.8*t)),.6),g=new T.SphereGeometry(1,8,5,0,TAU,0,PI/2);g.scale(.00125,.0017*(.8+.3*sin(PI*t)),w);g.translate((t-.5)*.0125,.0006,0);list.push(paint(g.toNonIndexed(),i%2?0x5a5c60:0x6a6c70))}
 for(let i=0;i<7;i++)for(const s of [-1,1]){const g=new T.CylinderGeometry(.00012,.0001,.0026,3);g.rotateX(s*1.1);g.translate((i/6-.5)*.009,.0006,s*.0034);list.push(paint(g.toNonIndexed(),0x8c8478))}
 for(const s of [-1,1]){const g=new T.CylinderGeometry(.0001,.0001,.004,3);g.rotateZ(-1.2);g.rotateY(s*.6);g.translate(.0078,.0012,s*.0012);list.push(paint(g.toNonIndexed(),0x4b4a48))}
 return merge(list)
}

// ── A branch within reach ──────────────────────────────────────────────
// Origin on the trunk, growing along +X, drawn for one season.
export function limb(seed,{length=1.5,kind='beech',season=0,tone=null}={}){
 const larch=kind!=='beech',mixed=c=>tone==null||season?c:tint.set(c).lerp(wash.set(tone),.55).getHex()
 const r=dice(seed),wood=organ(r),green=organ(r),n=9,at=t=>[length*t*(1-.05*t),larch?.1*sin(t*2.6)-.24*t*t:.16*t-.17*t*t*t+.012*sin(t*16),(larch?.02:.028)*sin(t*n*PI+seed)*(1-t*.4)+.12*t*t*(seed%2?1:-1)]
 const bark=larch?0x6f5947:0x77756b
 for(let i=0;i<n;i++)wood.rod(at(i/n),at((i+1)/n),T.MathUtils.lerp(larch?.021:.019,.003,Math.pow(i/n,.75)),bark,T.MathUtils.lerp(larch?.021:.019,.003,Math.pow((i+1)/n,.75)),8)
 const tones=[[0xc9832a,0xb3651d,0xd79a35,0x9a4f1b,0xc27a28].map(mixed),[0xa8703a,0x976032],[0x9dbb3f,0xa8c44a,0x8fb03a],[0x3f6b2b,0x4a7a30,0x568436]][season],lt=[[0xdca32f,0xe2b13c,0xc98d22],[],[0x9cc353,0x8bb84a],[0x6d9a3e,0x5d8c39,0x7ba447]][season]
 if(kind==='spruce'){
  // Dense flat sprays that hang from the arm, dark above and paler at the tips.
  const dark=[0x2c4527,0x35512f,0x274025,0x3d5a34],young=season===2?[0x8fae42,0x7da038]:[0x4c6b3c,0x557444]
  const spray=(b,a,L,sag)=>{let p=b;const m=max(4,Math.round(L/.021));for(let j=1;j<=m;j++){const u=j/m,q=[b[0]+cos(a)*L*u,b[1]-sag*L*u*u,b[2]+sin(a)*L*u];wood.rod(p,q,.0026*(1.1-u*.8),0x6b5038,.0026*(1.1-u*.8)-.0003,4)
   for(let s=0;s<7;s++){const w=a+(s%2?1:-1)*r(.45,1.15),l=.0155*r(.8,1.2)*(1.05-u*.25);green.leaf([p[0]+(q[0]-p[0])*s/7,p[1]+(q[1]-p[1])*s/7,p[2]+(q[2]-p[2])*s/7],w,l,.00085,l*r(-.15,.75),(u>.8?young:dark)[(s+j)%(u>.8?2:4)],'needle',.05)}
   p=q}return p}
  for(let i=0;i<19;i++){const t=.14+.84*i/19,b=at(t),side=i%2?1:-1,L=(.46*(1-t*.66)+.06)*r(.75,1.1),a=side*r(.7,1.05);spray(b,a,L,.36);for(const [u,k] of [[.35,1],[.55,-1],[.72,1]]){const s=[b[0]+cos(a)*L*u,b[1]-.36*L*u*u,b[2]+sin(a)*L*u];spray(s,a+k*.62,L*.42*(1.15-u),.5)}}
  spray(at(.5),0,length*.48,.05)
 }else if(larch){
  const tuft=(b,k)=>{wood.bulb(b,.0032,.0028,0x584330,5,3);if(!lt.length)return;for(let j=0;j<17;j++){const a=j*2.4+k,l=.0165*r(.7,1.15);green.leaf(b,a,l,.00075,l*r(-.1,1.25),lt[(j+k)%lt.length],'needle',.1)}}
  let k=0
  for(let i=0;i<15;i++){const t=.16+.8*i/15,b=at(t),side=i%2?1:-1,L=(.42*(1-t*.62)+.05)*r(.7,1.1),a=side*r(.75,1.15);let p=b;for(let j=1;j<=6;j++){const u=j/6,q=[b[0]+cos(a)*L*u,b[1]-.30*L*u*u-.02*u,b[2]+sin(a)*L*u];wood.rod(p,q,.0036*(1.05-u*.8),bark,.0036*(1.05-u*.8)-.0005,5);p=q;tuft(q,k++);if(j<6)tuft([b[0]+cos(a)*L*(u+.08),b[1]-.30*L*(u+.08)**2-.02*u,b[2]+sin(a)*L*(u+.08)],k++)}
   if(i%5===2){const c=[b[0],b[1]+.01,b[2]];for(let q=0;q<7;q++)for(let m=0;m<6;m++)wood.leaf([c[0],c[1]+.003+q*.0036,c[2]],m*1.047+q*.5,.0085*sin((q+1.2)/8.4*PI)+.003,.0068,.0035,0x6e4e33,'oval',.3)}}
  for(let i=3;i<30;i++)tuft(at(i/30),k++)
 }else{
  const blade=(b,a,size,k)=>green.leaf(b,a,size,size*.31,-size*r(.02,.34),tones[k%tones.length],'elm',r(.05,.17))
  let k=0
  for(let i=1;i<13;i++){const t=i/13,b=at(t),side=i%2?1:-1,L=(.34*(1-t*.55)+.05)*r(.8,1.1),a=side*r(.62,.95);let p=b
   for(let j=1;j<=5;j++){const u=j/5,z=.012*(j%2?1:-1),q=[b[0]+cos(a)*L*u-sin(a)*z,b[1]+.05*L*u-.12*L*u*u,b[2]+sin(a)*L*u+cos(a)*z];wood.rod(p,q,.0032*(1.05-u*.75),bark,.0032*(1.05-u*.75)-.0004,5);p=q
    const keep=season===1?(k*7)%9===0:season===0?(k*5)%8!==0:true;if(keep)blade(q,a+(j%2?1:-1)*r(.5,.9),r(.052,.074),k)
    // Next year's buds: long, copper and sharp.
    if(season<2)wood.rod(q,[q[0]+cos(a+(j%2?-.6:.6))*.016,q[1]+.004,q[2]+sin(a+(j%2?-.6:.6))*.016],.0013,0x8f5b2e,.0003,5)
    k++}
   if(season!==1)blade(p,a,.07,k++)}
  if(season!==1)blade(at(1),.1,.07,3)
 }
 return {wood:wood.geometry(),green:season===1&&kind==='larch'?null:green.geometry()}
}
