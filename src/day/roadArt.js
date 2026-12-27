import * as T from 'three'
import {dress} from './dress.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground} from '../site.js'

// Metres. Local +X points along the bonnet, +Z to the verge. The hinge and
// the five things which can move have their own origins in road.js.
const {sin,cos,PI,min,max,abs,hypot}=Math,V=(...a)=>new T.Vector3(...a),H=PI/2
const iron=0x45413c,tin=0xaba89b,leather=0x623c24,wood=0xbb874c
export const parked={x:23.55,z:49.60}
const rise=(x,z)=>ground(parked.x+x,parked.z+z)-ground(parked.x,parked.z)
const unit=x=>max(0,min(1,x))

// One byte each for roughness, metalness, surface and road dirt. The last
// two are constant per face and blended over the panel respectively.
const plain=[.78,.03,0],wool=[.97,0,1],coat=[.94,0,2],web=[.87,0,3],
 hide=[.56,.01,4],bench=[.59,.01,5],dash=[.72,.02,6],enamel=[.42,.17,7],
 rubber=[.79,0,8],steel=[.39,.64,9],grain=[.77,0,10],reed=[.69,0,11],
 lens=[.26,.12,12],tread=[.87,0,13],map=[.9,0,14],plank=[.69,0,15]
const tyre=[0x242623,rubber],seal=[0x161d1b,rubber],moss=[0x4e6e5d,enamel],
 bottle=[0x304e43,enamel],pale=[0x73917f,enamel],nickel=[tin,steel],dark=[iron,steel]

// Each palette belongs to a single car. Keep direct references, including
// the loose things which road.js parents to the scene outside the car.
const fittings=new WeakMap()
function contacts(wall){
 const slots=[],foot=new Float32Array(20),load=new Float32Array(5)
 const inv=new T.Matrix4(),rel=new T.Matrix4()
 let frame
 fittings.set(wall,slots)
 function visibleRoot(o){
  if(!o?.parent)return null
  while(o.visible&&o.parent)o=o.parent
  return o.visible?o:null
 }
 // Before the first draw with this material, even if a keepsake draws first.
 // No extra surfaces for the hand to hit and no dependency on sun shadows.
 wall.onBeforeRender=renderer=>{
  const now=renderer?.info?.render?.frame
  if(now!==undefined&&frame===now)return
  frame=now
  load.fill(0)
  const car=slots[5],root=visibleRoot(car)
  if(!root)return
  inv.copy(car.matrixWorld).invert()
  for(let i=0;i<5;i++){
   const o=slots[i]
   if(!o?.castShadow||visibleRoot(o)!==root)continue
   const a=rel.multiplyMatrices(inv,o.matrixWorld).elements
   const height=i<3 ? .764 : i===3 ? .907 : .853
   const weight=unit((.045-abs(a[13]-height))/.035)*unit((a[5]-.86)/.13)
   if(!weight)continue
   const j=i*4,k=1/(hypot(a[0],a[8])||1)
   foot[j]=a[12];foot[j+1]=a[14];foot[j+2]=a[0]*k;foot[j+3]=a[8]*k
   load[i]=weight
  }
 }
 return {roadFoot:{value:foot},roadLoad:{value:load}}
}

// Project the actual resting soles into car space, including their yaw.
// The softer outer band is most visible in the flat light under the birch.
const surfaceHead=`
 varying vec3 roadP;
 varying vec4 roadSkin;
 uniform vec4 roadFoot[5];
 uniform float roadLoad[5];
 float roadPad(vec4 foot,vec2 halfSize,float edge){
  vec2 d=abs(mat2(foot.z,foot.w,-foot.w,foot.z)*(roadP.xz-foot.xy))-halfSize;
  return 1.-smoothstep(-.005,edge,length(max(d,vec2(0.)))+min(max(d.x,d.y),0.));
 }
 float roadHash(vec3 p){
  p=fract(floor(p)*.1031);
  p+=dot(p,p.zyx+33.33);
  return fract((p.x+p.y)*p.z)-.5;
 }
 // Filter the larger dye and silt variations. A square of constant colour
 // at this scale would turn into a visible tile when a thing is held up.
 float roadDye(vec2 p){
  vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 x=fract((floor(p.x)+vec4(0.,1.,0.,1.))*.1031);
  vec4 y=fract((floor(p.y)+vec4(0.,0.,1.,1.))*.11369);
  vec4 n=fract((x+y)*(x+33.33)*(y+34.45));
  return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y)-.5;
 }
`
const surfaceColour=`
 float roadType=floor(255.*roadSkin.z+.5);
 vec3 rp=roadP;
 vec2 threadUV=rp.xz+rp.y*vec2(.38,.83);
 float footprint=max(length(dFdx(rp)),length(dFdy(rp)));
 float fleck=roadHash(rp*vec3(467.,583.,433.))*(1.-smoothstep(.001,.004,footprint));
 float mottled=roadDye(threadUV*vec2(93.,102.))*(1.-smoothstep(.005,.020,footprint));
 float nap=1.-smoothstep(.001,.0038,footprint);
 float tooth=0.;
 float lightness=1.+.09*fleck+.045*mottled;
 if(roadType>=1.&&roadType<=3.){
  // A fine broken twill. Let the ribs disappear before they can shimmer.
  vec2 loom=threadUV+vec2(.0014*sin(29.*rp.z),.0019*sin(37.*rp.x));
  float chevron=abs(fract(loom.x*33.)-.5);
  float weft=sin(loom.y*1070.+5.4*chevron);
  float rib=sin(loom.y*392.+5.8*chevron)*(1.-smoothstep(.004,.011,footprint));
  tooth=nap*(weft*.061+.041*sin(loom.x*1420.+weft))+.14*fleck+.067*rib;
  lightness+=tooth+.14*mottled;
  if(roadType==2.){
   float pad=roadPad(roadFoot[0],vec2(.078,.089),.017)*roadLoad[0];
   pad+=(1.-smoothstep(.069,.115,length(roadP.xz-roadFoot[1].xy)))*roadLoad[1];
   pad+=roadPad(roadFoot[2],vec2(.098,.144),.024)*roadLoad[2];
   lightness*=1.-.67*min(1.,pad);
  }
 }else if(roadType>=4.&&roadType<=6.){
  tooth=.24*fleck+.09*mottled;
  lightness+=tooth;
  if(roadType==5.)lightness*=1.-.68*roadLoad[4]*roadPad(roadFoot[4],vec2(.049,.44),.101);
  if(roadType==6.)lightness*=1.-.62*roadLoad[3]*roadPad(roadFoot[3],vec2(.062,.042),.018);
 }else if(roadType==10.||roadType==11.||roadType==15.){
  float line=rp.x+.003*sin(32.*rp.z+rp.x*13.);
  if(roadType==11.)line=rp.y+.002*rp.x;
  tooth=.075*sin(line*460.+1.7*sin(line*137.))+.065*fleck;
  lightness+=tooth*(1.-smoothstep(.003,.010,footprint));
  if(roadType==15.){
   vec2 d=abs(rp.xz-vec2(.044,.013))-vec2(.006,.062);
   lightness*=.65+.35*smoothstep(.0,.016,length(max(d,vec2(0.))));
  }
 }else if(roadType==12.){
  lightness+=.12*nap*sin(1070.*rp.z)+.08*sin(450.*rp.y)*(1.-smoothstep(.004,.012,footprint));
 }else if(roadType==14.){
  // The iron is tied to the map even when both travel in the hand.
  vec2 d=rp.xz-vec2(-.025,-.042);
  float bar=abs(d.x-.18*d.y);
  float key=max(1.-smoothstep(.003,.013,abs(length(d)-.025)),
    (1.-smoothstep(.003,.014,bar))*smoothstep(.013,.024,d.y)*(1.-smoothstep(.112,.127,d.y)));
  lightness*=1.-.39*key;
 }
 float dust=roadSkin.w;
 if(dust>0.){
  dust=clamp(dust*(1.+.69*mottled+.65*fleck+.16*sin(rp.x*67.+13.*rp.y)),0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.097,.062),dust);
 }
 diffuseColor.rgb*=lightness;
`
export function palette(){
 const wall=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.07})
 const pads=contacts(wall)
 dress(wall,{name:'estate twill and enamel 2',uniforms:pads,
  before:'attribute vec4 finish; varying vec3 roadP; varying vec4 roadSkin;',
  shape:'roadP=position;roadSkin=finish;',
  head:surfaceHead,color:surfaceColour,
  rough:'roughnessFactor=clamp(roadSkin.x-.36*tooth+.18*dust+.05*mottled,.16,1.);',
  metal:'metalnessFactor=roadSkin.y*(1.-dust);'})
 const glass=new T.MeshStandardMaterial({color:0xa0bdb8,roughness:.18,metalness:.12,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide,vertexColors:true})
 glass.forceSinglePass=true
 return {wall,glass,dispose(){fittings.delete(wall);wall.dispose();glass.dispose()}}
}

// Keep loose meshes in their original triangle order. holding.js samples
// their position arrays for the box, including those of roadGifts.js.
export function batch(material){return build(material)}
function build(material,indexed=false,defaultSkin=plain){
 const bits=[]
 function add(g,col,p,rot=[],scale){
  if(scale)g.scale(...scale)
  if(rot.length)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  if(p)g.translate(...p)
  if(!indexed&&g.index){const q=g.toNonIndexed();g.dispose();g=q}
  const {position:a,normal:b,tone}=g.attributes
  for(const id in g.attributes)if(!['position','normal'].includes(id))g.deleteAttribute(id)
  if(indexed&&!g.index)g.setIndex(new T.BufferAttribute(Uint16Array.from({length:a.count},(_,i)=>i),1))
  const tint=Array.isArray(col)?col[0]:col
  const type=Array.isArray(col)?col[1]:col===iron||col===tin?steel:col===leather?hide:defaultSkin
  const base=new T.Color(tint),c=new Float32Array(3*a.count),f=new Uint8Array(4*a.count)
  const r=Math.round(255*type[0]),m=Math.round(255*type[1])
  for(let i=0;i<a.count;i++){
   const shade=(tone?tone.getX(i):1)*(.91+.09*b.getY(i)+.03*sin(12*a.getX(i)+7*a.getZ(i)))
   c[3*i]=base.r*shade;c[3*i+1]=base.g*shade;c[3*i+2]=base.b*shade
   f[4*i]=r;f[4*i+1]=m;f[4*i+2]=type[2];f[4*i+3]=tone?Math.round(unit(tone.getY(i))*255):0
  }
  g.setAttribute('color',new T.BufferAttribute(c,3))
  g.setAttribute('finish',new T.BufferAttribute(f,4,true));bits.push(g)
 }
 function box(c,x,y,z,l,h,d,r=0,rot=[]){
  add(r?new RoundedBoxGeometry(l,h,d,1,min(r,l/2,d/2,h/2)):new T.BoxGeometry(l,h,d),c,[x,y,z],rot)
 }
 function rod(c,a,b,r,rr=r,n=10){
  const v=V(...a),u=V(...b).sub(v),g=new T.CylinderGeometry(rr,r,u.length(),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),u.clone().normalize()))
  add(g,c,v.addScaledVector(u,.5).toArray())
 }
 function line(c,points,r,n=6,len=0,closed=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),closed)
  curve.arcLengthDivisions=max(12,points.length*4)
  add(new T.TubeGeometry(curve,len||max(8,points.length*2),r,n,closed),c,[0,0,0])
 }
 function ring(c,x,y,z,r,w,rot=[],s=[1,1,1],sides=24){
  add(new T.TorusGeometry(r,w,7,sides),c,[x,y,z],rot,s)
 }
 function ball(c,x,y,z,a,b,d,n=12){
  add(new T.SphereGeometry(1,n,8),c,[x,y,z],[],[a,b,d])
 }
 // A row along u, a section across v. Adjacent rows share their normals.
 // A sample may also supply the light caught in a fold and the dirt load.
 function patch(c,nu,nv,point,flip=false,loop=false){
  const width=nu+(loop?0:1),size=width*(nv+1)
  const pos=new Float32Array(3*size),tone=new Float32Array(2*size),index=new Uint16Array(nu*nv*6)
  for(let j=0,k=0;j<=nv;j++)for(let i=0;i<width;i++){
   const a=j*width+i,p=point(i/nu,j/nv,i,j)
   pos[3*a]=p[0];pos[3*a+1]=p[1];pos[3*a+2]=p[2]
   tone[2*a]=p[3]??1;tone[2*a+1]=p[4]??0
   if(j===nv||i===nu)continue
   const b=i+1===width?a-i:a+1,d=a+width,e=b+width
   index[k++]=a;index[k++]=flip?d:b;index[k++]=flip?b:d
   index[k++]=e;index[k++]=flip?b:d;index[k++]=flip?d:b
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('tone',new T.BufferAttribute(tone,2))
  g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals();add(g,c)
 }
 function done(name){
  const g=mergeGeometries(bits),o=new T.Mesh(g,material)
  for(const b of bits)b.dispose()
  bits.length=0;o.name=name;o.receiveShadow=true;o.castShadow=!material.transparent
  g.computeBoundingSphere();return o
 }
 const api={add,box,rod,ring,line,ball,done}
 if(indexed)api.patch=patch
 return api
}

// Stitched at the long edges. The cloth lies flat where the map and the
// leather feet of the board need it. Fullness gathers at the lap and side.
const tweed=[0x475953,coat],binding=[0x374b45,wool],thread=[0x99977b,web]
function jacket(b){
 const {patch,line}=b
 const nx=32
 // Distance from the back, height at the edge, fold amplitude, occlusion.
 const rows=[
  [.097,.661,0,.36],[.083,.700,.008,.58],[.090,.733,.010,.69],[.109,.751,.011,.85],
  [.133,.760,.008,1],[.156,.764,0,1],[.215,.764,0,1],[.261,.764,0,1],
  [.342,.764,0,1],[.419,.764,0,1],[.484,.764,0,1],[.537,.762,0,1],
  [.549,.766,.007,1],[.563,.769,.010,1],[.58,.758,.014,.90],[.593,.737,.018,.74],
  [.605,.731,.015,.52],[.613,.716,.020,.63],[.626,.705,.018,.81],[.642,.675,.014,.90],
  [.657,.644,.013,.95],[.662,.619,.011,.76],[.654,.608,.012,.49],[.624,.615,.009,.32],
  [.586,.656,0,.28]]
 const surface=(u,j)=>{
  const [z,base,amp,ao]=rows[j],t=2*u-1
  const edge=abs(t),drape=unit((j-11)/8)
  const l=.5*sin(17*t+z*9)+.32*sin(t*29-3*drape)+.18*cos(t*10+19*z)
  // Tuck the forward corner back inside the crank's closing arc.
  const tuck=unit((j-13)/5)*unit(t)**2
  const fold=.014*unit(1-abs(t-.1875)/.1875)
  const x=.055+.358*t+fold+.003*sin(z*8+.6)*edge+.009*drape*sin(6*t+4*drape)-.111*tuck
  const side=unit((edge-.9375)*16),sag=unit((edge-.83)*5.88)
  // A raised central fold under the willow foot flows into a lower lap.
  // Leather straps stand 4.5 mm proud of the underside of the board.
  const bed=.764+.00315*unit((x+.055)/.02)-.00765*unit((x-.137)/.015)
  const press=unit((.055-x)/.145)*unit((z-.484)/.066)*unit((.665-z)/.055)
  const y=(j>=5&&j<=11?bed:base+amp*l)-.022*side-.043*press
  const fall=drape*(.016*sin(4*t)-.012-.013*unit((t+.41)/.3))
  return [x,y,z-.009*sag+(amp ? .009*l+fall : 0),ao*(.97+.05*cos(13*t+7*z)-.32*side+.21*l*min(1,amp*110)-.35*press)]
 }
 patch(tweed,nx,rows.length-1,(u,v,i,j)=>surface(u,j),true)
 for(const u of [0,1]){
  patch(binding,rows.length-1,1,(_,v,j)=>{
   const [x,y,z]=surface(u,j)
   return [x+(u?-.012:.012)*v,y-.026*v,z-.002*v,.69-.25*v]
  },!u)
  // The lower fold turns back onto the cushion, closing the gap below
  // the seam when seen from the front wing or through the back glass.
  patch(binding,16,1,(_,v,j)=>{
   const [x,y,z]=surface(u,j)
   return [x+(u?-.012:.012)*(1+v*5),y-.026+v*(.638-y+.026),z-.002,.62-.25*v]
  },!u)
 }
 // Double hem turns under the hanging edge, including the return at the side.
 const along=(j,h)=>Array.from({length:nx+1},(_,i)=>{
  const [x,y,z]=surface(i/nx,j);return [x,y+h,z+.001]
 })
 line(binding,along(21,.001),.0033,4,nx)
 line(thread,along(20,0),.00094,3,nx)
 line(binding,along(15,.001),.0039,4,nx)
 line(binding,Array.from({length:18},(_,i)=>surface(31/32,i+2).slice(0,3)),.0026,4,20)
 sleeve(b)
}

// The sleeve bends around the corner of the folded coat. Turn the last
// three rings back into the sleeve so the cuff has a real hollow and lip.
function sleeve(b){
 const course=[
  [-.272,.712,.565,.050,.047,.56],[-.243,.753,.576,.046,.058,.72],
  [-.214,.765,.588,.052,.066,.94],[-.18,.754,.587,.044,.067,.80],
  [-.152,.766,.592,.051,.072,1],[-.119,.757,.595,.039,.064,.74],
  [-.095,.761,.596,.047,.064,1],[-.081,.756,.596,.041,.059,.62],
  [-.070,.757,.597,.05,.066,.84],[-.055,.758,.599,.052,.068,1.07],
  [-.026,.752,.606,.051,.065,1.03],[-.018,.751,.610,.049,.061,1.11],
  [-.014,.751,.611,.041,.054,.88],[-.019,.75,.609,.036,.048,.51],
  [-.054,.749,.601,.030,.041,.27],[-.077,.742,.593,.006,.008,.14]]
 const loop=(u,j)=>{
  const [x,y,z,h,r,oc]=course[j],a=2*PI*u,angle=.19+.46*unit((j-6)/6)
  const puff=1+.09*sin(3*a-.56*j)+.038*cos(5*a+j*.9)
  const w=r*sin(a)*puff
  const lip=.014*cos(a)*unit((j-6)/5)
  return [x-w*sin(angle)-lip*cos(angle),y+h*cos(a)*puff,z+w*cos(angle)-lip*sin(angle),oc*(.89+.14*cos(a)+.07*sin(2*a))]
 }
 const turn=(c,start,end)=>b.patch(c,14,end-start,(u,v,i,j)=>loop(u,start+j),false,true)
 turn([0x52655d,wool],0,8);turn([0x52635b,web],8,12);turn(binding,12,15)
 const rim=(c,j,r)=>b.line(c,Array.from({length:14},(_,i)=>loop(i/14,j).slice(0,3)),r,4,17,true)
 rim(binding,8,.0032);rim(thread,11,.00115)
 b.line(binding,Array.from({length:8},(_,i)=>loop(.157,i).slice(0,3)),.0027,4,10)
 // A short darn in old brick wool across the worn outer binding.
 for(let i=0;i<4;i++){
  const a=loop(.105+i*.023,9),c=loop(.12+i*.023,10)
  b.rod([i%2?0x865441:0x955d49,wool],[a[0],a[1]+.001,a[2]],[c[0],c[1]+.001,c[2]],.00125,.001,4)
 }
}

// Roll the piping over the crown rather than drawing stripes on the backs.
// Both front seats have a pressed centre panel between fuller bolsters.
function seats(b){
 const brown=[0x73523b,hide],piping=[0xa27b52,hide],cord=[0x422d22,hide]
 const {patch,line,box,rod}=b
 for(const s of [-1,1]){
  const z=s*.332
  box(tyre,.021,.487,z,.55,.085,.51)
  box([0x725a41,hide],.043,.565,z,.66,.183,.617,.073)
  const hem=[]
  for(const t of [-1,1]){
   const side=z+t*.299
   line(piping,[[-.247,.598,side],[.02,.606,side],[.296,.608,side],[.343,.603,side-t*.016],[.365,.60,side-t*.052]],.0034,4,10)
   hem.push([.365,.60,side-t*.052])
  }
  line(piping,hem,.0034,4,4)
  // Height, fore edge, thickness, taper, fullness of the side rolls.
  const rows=[[.561,-.225,.126,.85,.012],[.637,-.231,.136,.99,.014],
   [.702,-.244,.133,1,.014],[.785,-.257,.126,1,.016],[.946,-.276,.124,.995,.024],
   [1.083,-.306,.12,.97,.022],[1.138,-.323,.10,.89,.012],[1.157,-.351,.048,.80,.003]]
  const bands=[[-1,-.036,.57],[-.96,-.009,.9],[-.88,1,1.07],[-.736,.76,.97],[-.697,-.005,.56],
   [-.662,.06,.9],[-.44,.1,1],[-.22,.17,1],[0,.12,.98],[.22,.14,1],[.44,.09,1],
   [.662,.06,.9],[.697,-.005,.56],[.736,.76,.97],[.88,1,1.07],[.96,-.009,.9],[1,-.036,.57]]
  const face=(i,j)=>{
   const [y,x,,w,bulge]=rows[j],[t,p,shade]=bands[i]
   return [x+(p<0?p:p*bulge)+.0022*sin(2*i+j)*sin(j*PI/7),y,z+t*.297*w,shade*(j===0?.54:j===1?.78:1)]
  }
  const rear=(i,j)=>{
   const [y,x,d,w]=rows[j]
   return [x-d,y,z+bands[i][0]*.27*w,.65]
  }
  patch([0x816547,hide],16,7,(u,v,i,j)=>face(i,j),true)
  patch(brown,1,7,(u,v,i,j)=>rear(i*16,j))
  for(const i of [0,16])patch(brown,1,7,(u,v,k,j)=>u?rear(i,j):face(i,j),!!i)
  patch(brown,16,1,(u,v,i)=>v?rear(i,7):face(i,7),true)
  for(const i of [2,4,12,14]){
   const points=rows.map((_,j)=>face(i,j).slice(0,3))
   line(i===4||i===12?cord:piping,points,.0034,4,10)
  }
  // The pressed flutes stop at the side rolls.
  for(const j of [3,4,5]){
   const points=bands.slice(4,13).map((_,i)=>face(i+4,j).slice(0,3))
   line(cord,points,.0028,4,9)
  }
  for(const t of [-1,1]){
   const a=z+t*.113
   rod(nickel,[-.365,1.108,a],[-.35,1.218,a],.010,.01,7)
   rod(seal,[-.36,1.143,a],[-.36,1.159,a],.018,.016,7)
  }
  box(brown,-.35,1.214,z,.135,.188,.349,.049,[0,0,.13])
  line(cord,[[-.351,1.13,z-.143],[-.361,1.161,z-.174],[-.373,1.27,z-.17],
   [-.373,1.304,z-.128],[-.373,1.307,z+.12],[-.373,1.27,z+.17],[-.361,1.161,z+.174],[-.351,1.13,z+.143]],.003,4,18)
  // Belt from the B-pillar slot to its lower anchor, out of the hand path.
  const belt=[[-.443,1.257,.655],[-.412,1.234,.647],[-.387,1.18,.632],[-.362,1.06,.621],
   [-.34,.94,.632],[-.327,.745,.648],[-.308,.572,.658],[-.327,.481,.65]]
  function strap(u,j,offset=0){
   const [x,y,a]=belt[j]
   return [x+(u-.5)*.046,y,s*(a+offset+.004*cos(PI*(u-.5))),.79+u*.28]
  }
  for(const side of [false,true])patch([0x363630,web],2,7,(u,v,i,j)=>strap(u,j,side?-.002:0),side===(s<0))
  for(const t of [.08,.92])line([0x575243,web],belt.map((_,j)=>strap(t,j,.001).slice(0,3)),.0011,3,9)
  box(seal,-.437,1.241,s*.657,.068,.036,.029)
  box(dark,-.337,.848,s*.643,.065,.051,.016)
  box(seal,-.337,.857,s*.654,.046,.024,.007)
  box(dark,-.311,.484,s*.656,.067,.045,.034)
 }
 box([0x795b40,bench],-.85,.598,0,.621,.23,1.294,.072)
 box(brown,-1.179,.865,0,.175,.628,1.294,.062,[0,0,.15])
 for(const t of [-1,1]){
  const a=t*.636
  line(piping,[[-1.121,.669,a-.04*t],[-1.037,.673,a],[-.676,.673,a],[-.584,.67,a-.018*t],[-.549,.645,a-.061*t]],.004,4,10)
  line(cord,[[-1.069,.7,a],[-1.09,.961,a],[-1.136,1.132,a-.023*t]],.004,4,7)
 }
 for(let j=0;j<7;j++)line(cord,[[-1.068,.713,-.48+.16*j],[-.837,.713,-.48+.16*j],[-.584,.702,-.48+.16*j]],.0026,4,5)
 jacket(b)
}

// A low dash, a ledge at y=.907 for the ignition, and the instrument
// binnacle on the far side. Everything faces the driver's seat.
function cockpit(b){
 const {patch,box,line,rod,ring}=b
 const bakelite=[0x363531,hide],brow=[0x343630,dash],coffee=[0x302721,hide]
 const rim=[0x65503d,hide],chalk=[0xb5aa88,plain]
 const roll=[[.609,.667,.45],[.553,.698,.60],[.535,.770,.76],[.531,.809,.9],
  [.54,.823,.58],[.515,.84,.89],[.514,.872,.98],[.526,.895,1.11],
  [.553,.907,1],[.757,.907,1],[.81,.896,.71],[.837,.804,.48],[.799,.677,.45]]
 function at(j,t){
  const [x,y,l]=roll[j],w=unit((abs(t)-.81)/.19)
  return [x+.031*w*w,y-.029*w*w,.673*t,l]
 }
 patch(brow,12,12,(u,v,i,j)=>at(j,2*u-1))
 for(const s of [-1,1]){
  const end=new T.BufferGeometry(),index=[],pos=[.69,.778,s*.673]
  for(let i=0;i<roll.length;i++){
   pos.push(...at(i,s).slice(0,3))
   const j=(i+1)%roll.length
   index.push(0,1+(s>0?j:i),1+(s>0?i:j))
  }
  end.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  end.setIndex(index);end.computeVertexNormals();b.add(end,brow)
  box(tyre,.704,.901,.472*s,.09,.007,.215)
  for(let k=0;k<4;k++)box(bakelite,.671+.022*k,.907,.472*s,.012,.006,.215)
 }
 line([0x65594a,hide],Array.from({length:13},(_,i)=>at(4,i/6-1).slice(0,3)),.0045,5,16)
 box([0x2c2e2a,rubber],.523,.768,.367,.03,.108,.474)
 box(bakelite,.513,.763,.367,.024,.086,.453,.01)
 // Broad rounded hood, two recessed dials and their oxidised spun bezels.
 box([0x2a2c27,hide],.586,.936,-.37,.237,.206,.444,.061,[0,0,-.14])
 box(seal,.463,.939,-.37,.032,.148,.352,0,[0,0,-.14])
 for(const [z,r] of [[-.422,.063],[-.275,.041]]){
  rod([0x494b42,steel],[.458,.939,z],[.436,.939,z],r+.008,r+.004,20)
  rod(seal,[.435,.939,z],[.431,.939,z],r,r,20)
  ring([0x877f6e,steel],.434,.939,z,r,.003,[0,H,0],[1,1,1],14)
  for(let i=0;i<13;i++){
   const a=-.76*PI+i*.126*PI
   box(i%3?chalk:[0xc4b799,plain],.430,.939+.785*r*cos(a),z+.785*r*sin(a),.002,i%3?.005:.011,.002,0,[a,0,0])
  }
  rod([0xa35434,plain],[.428,.939,z],[.428,.939-.42*r,z-.56*r],.002,.0009,4)
  rod(dark,[.43,.939,z],[.424,.939,z],.006,.006,8)
 }
 // A slightly dished three-spoke wheel, tilted with the steering shaft.
 const tilt=.33,r=.178
 const wheel=(a,l,f=0)=>[.345+sin(tilt)*l*cos(a)+f*cos(tilt),.936+cos(tilt)*l*cos(a)-f*sin(tilt),-.37+l*sin(a)]
 rod(seal,[.614,.841,-.37],wheel(0,0,.038),.052,.039,12)
 rod(dark,wheel(0,0,.078),wheel(0,0,-.008),.042,.037,12)
 for(const a of [-1.42,1.42,PI]){
  rod(coffee,wheel(a,.032,-.003),wheel(a,r),.021,.012,7)
  rod(dark,wheel(a,.047,-.021),wheel(a,.151,-.009),.007,.004,5)
 }
 ring(coffee,.345,.936,-.37,r,.016,[0,H,-tilt,'ZYX'],[1,1,1],32)
 line(rim,Array.from({length:32},(_,i)=>wheel(i*PI/16,.163,-.005)),.0023,4,32,true)
 for(const a of [-1.32,1.32,2.99,-2.99]){
  rod([0x191c19,rubber],wheel(a-.025,r),wheel(a+.025,r),.017,.017,8)
 }
 box(bakelite,.329,.942,-.37,.057,.092,.143,.023,[0,0,-tilt])
 // The centre tunnel, floor and rubber ribbing disappear into the footwells.
 box([0x373a34,rubber],-.106,.47,0,2.46,.038,1.35)
 box([0x242824,rubber],-.105,.508,0,1.39,.099,.127)
 for(const s of [-1,1]){
  box(seal,.52,.493,s*.347,.31,.014,.542)
  for(let i=0;i<9;i++)box(tyre,.519,.501,s*(.144+i*.052),.289,.006,.017)
  box([0x33372e,rubber],-.035,.5,s*.628,.61,.036,.02)
 }
}

// Tyre and pressed steel wheel on the original four camber samples.
// Radius, distance across the axle, local shade and amount of track mud.
function wheel(b,x,s){
 const {patch,rod,box}=b
 const h=.289+rise(x,s*.654),a=.32+.59*rise(x,s*.654)
 const skin=(c,rows,n=24)=>{
  patch(c,n,rows.length-1,(u,v,i,j)=>{
   const theta=u*2*PI,[r,z,ao,dirt=0]=rows[j]
   const stain=.73+.16*sin(5*theta+x)+.11*cos(9*theta)+.21*sin(3*theta+s)
   const lug=c[1]===tread&&j>0&&j<4&&i%2 ? -.004 : 0
   return [x+(r+lug)*cos(theta),h+(r+lug)*sin(theta),z*s,ao*(1+.09*cos(7*theta)),stain*dirt]
  },s<0,true)
 }
 skin([0x292a28,tread],[[.294,.598,.42,.22],[.322,.63,.83,.66],[.329,.753,.89,.56],
  [.311,.793,1,.38],[.297,.814,.81,.17],[.259,.828,1,.13],[.227,.821,.91,.04],
  [.216,.823,1,.06],[.204,.817,.62,.13],[.178,.796,.4,.33]],32)
 skin([0x999787,steel],[[.191,.797,.53,.49],[.193,.815,.91,.25],[.185,.823,1.15,.1],
  [.174,.819,.92,.11],[.164,.807,.55,.38],[.123,.809,.79,.29],[.11,.822,.97,.24],
  [.089,.837,1.16,.10],[.059,.839,.82,.34],[.041,.83,.48,.63]])
 for(let j=0;j<10;j++){
  const t=j*PI/5
  // Small dished ventilation slots with a rolled lower edge.
  const hole=(u,v)=>{
   const q=(u-.5)*.258,r=.141+.014*cos(q*10)*(2*v-1)
   return [x+r*cos(t+q),h+r*sin(t+q),s*(.811-.001*v),.59+v*.19]
  }
  patch([0x201e19,rubber],4,1,hole,s>0)
  if(j%2)continue
  const k=t+.31,xx=x+.071*cos(k),yy=h+.071*sin(k)
  rod([0x55493b,steel],[xx,yy,s*.83],[xx,yy,s*.846],.015,.010,6)
 }
 rod([0x807b6b,steel],[x,h,.81*s],[x,h,.845*s],.059,.042,16)
 // The dark arch has a return inside the wing and a narrow rubbed lip.
 const lip=[[.347,.659,.3,.31],[.347,.796,.37,.57],[.354,.806,1,.38],[.373,.798,.82,.21],[.386,.754,.79,.34]]
 patch([0x30352e,rubber],16,4,(u,v,i,j)=>{
  const [r,z,l,d]=lip[j],t=PI*u
  return [x+r*cos(t),a+r*sin(t),s*z,l,d*(.82+.18*cos(5*t+x))]
 },s>0)
 patch([0x282c28,rubber],3,1,(u,v)=>[x-.354+.029*v,.158+.195*v-.008*sin(u*PI),s*(.593+.194*u),.6+.4*v,.62-.49*v],s<0)
 box(tyre,x-.337,.335,s*.691,.034,.041,.202)
}

// The front and rear wings are cut over the tyre, then turned in at
// bumper height. Shoulder and rocker lines continue across the doors.
function wing(b,s,front){
 const x=front?1.125:-1.145,a=.32+.59*rise(x,s*.654)
 const first=front ? .731 : -1.795,last=front?1.803:-.409
 const run=[first]
 if(!front)run.push(-1.773,-1.698)
 for(let j=16;j>=0;j--)run.push(x+.369*cos(PI*j/16))
 if(front)run.push(1.71,1.782)
 run.push(last)
 const rows=[[0,.737,.48,.48],[.095,.764,.73,.56],[.24,.776,.91,.33],[.53,.783,1,.085],
  [.76,.779,.95,.031],[.86,.766,1.01,0],[.92,.76,.78,0],[.956,.758,1.07,0],[1,.733,1,0]]
 b.patch(moss,run.length-1,rows.length-1,(u,v,i,j)=>{
  const X=run[i],t=abs((X-x)/.369),low=t>=1 ? .329 : a+.369*Math.sqrt(1-t*t)
  const top=front ? .934-.082*(X-first) : .935+.015*cos((X+1)*2)
  const [k,w,ao,dirt]=rows[j],end=unit((abs(X)-1.704)*10)
  return [X,low+(top-low)*k,s*(w-.064*end*end),ao*(1-.19*end),dirt*(.62+.26*sin(X*23)+.24*cos(X*39))]
 },s<0)
 // Fill the inside below the quarter light. Its dark lining also closes
 // the wheel well towards the seats.
 const mid=(first+last)/2,width=last-first
 b.box(bottle,mid,.659,s*.655,width,.487,.062)
 if(!front){
  b.box([0x463c31,hide],mid,.781,s*.627,width-.026,.266,.035)
  b.box(seal,-.624,.859,s*.782,.192,.042,.014)
  b.box(nickel,-.625,.858,s*.793,.146,.014,.012)
 }
}

// Crown over the roof, bonnet and tail, with a narrow pressed rim. The
// upper surface rolls right into the side instead of ending on a square.
function lid(b,c,run,width,bow){
 const edge=[-1,-.987,-.955,-.86,-.60,-.31,0,.31,.60,.86,.955,.987,1]
 const at=(i,j)=>{
  const [x,y,t]=run[i],z=edge[j],w=abs(z)
  // The shallow swage catches sky. Old wax has worn through at the gutter.
  const channel=unit(1-abs(w-.86)*12)
  const faded=.96+.08*cos(x*4+z)+.035*sin(x*9-z*3)
  return [x,y-bow*w*w-.016*unit((w-.955)/.045)**2-.004*channel,width*z*t,
   faded*(1-.14*channel)*(j===0||j===12?.71:1),.08*w**6]
 }
 b.patch(c,run.length-1,12,(u,v,i,j)=>at(i,j),true)
 for(const side of [0,12]){
  b.patch(c,run.length-1,1,(u,v,i)=>{
   const [x,y,z]=at(i,side)
   return [x,y-.028*v,z*(1-.019*v),.86-.4*v]
  },!!side)
 }
 for(const end of [0,run.length-1])b.patch(c,12,1,(u,v,j)=>{
  const [x,y,z]=at(end,j)
  return [x,y-.028*v,z,.75-.33*v]
 },!end)
}

// A single thin pane per opening. The tint darkens where the gasket grips
// the glass. There is no pane in the open, wound-down passenger window.
function glazing(b,g){
 const {box,line,rod}=b
 function pane(a,c,d,e){
  g.patch(0xe3eeec,4,3,(u,v)=>{
   const p=[]
   for(let i=0;i<3;i++)p.push((1-v)*(a[i]+(c[i]-a[i])*u)+v*(d[i]+(e[i]-d[i])*u))
   return [...p,.82+.25*v-.18*abs(2*u-1)]
  })
 }
 for(const s of [-1,1]){
  const z=s*.695
  // A, B, C and the slim bar at the rear quarter light.
  box(moss,.838,1.162,s*.693,.073,.616,.076,.016,[0,0,.486])
  box(seal,.812,1.161,s*.695,.027,.594,.083,0,[0,0,.486])
  box(bottle,-.449,1.164,s*.683,.086,.552,.092,.017)
  box(moss,-.45,1.172,s*.73,.057,.517,.021)
  box(moss,-1.578,1.16,s*.685,.146,.566,.088,.021,[0,0,-.30])
  box(seal,-1.5,1.178,z,.029,.504,.066,0,[0,0,-.30])
  box(seal,-1.154,1.182,z,.036,.49,.04)
  box(bottle,-1.154,1.184,s*.716,.022,.49,.012)
  box(seal,-1.049,.951,s*.708,1.265,.036,.093)
  box(nickel,-1.036,.954,s*.756,1.249,.012,.011)
  pane([-1.571,.959,z],[-.479,.959,z],[-1.426,1.419,z],[-.479,1.419,z])
  if(s<0){
   pane([-.415,.933,z],[.943,.933,z],[-.415,1.413,z],[.681,1.413,z])
   box(seal,.618,1.171,z,.037,.552,.034,0,[0,0,.466])
  }else{
   pane([.728,.929,z],[.953,.929,z],[.481,1.406,z],[.693,1.406,z])
   box(seal,.605,1.164,z,.029,.569,.051,0,[0,0,.466])
   box(tyre,.84,.927,s*.707,.233,.029,.071)
  }
  // Black lower runner and a rubbed aluminium rain gutter.
  box(seal,-.375,1.417,s*.675,2.397,.03,.072)
  box(bottle,-.369,1.437,s*.695,2.409,.018,.047)
  box(nickel,-.369,1.449,s*.716,2.414,.01,.012)
  // Roof rails bear on four pads. Their undersides stay dark.
  box(tyre,-.445,1.512,s*.558,1.885,.045,.051,.012)
  for(const x of [-1.29,.40]){
   box(seal,x,1.478,s*.558,.158,.033,.082)
   box(dark,x,1.51,s*.558,.108,.068,.059)
  }
 }
 for(const x of [-1.29,.4]){
  box(nickel,x,1.542,0,.054,.044,1.37,.014)
  for(const s of [-1,1])box(tyre,x,1.541,s*.68,.053,.038,.018)
 }
 pane([.989,.918,-.672],[.989,.918,.672],[.723,1.43,-.672],[.723,1.43,.672])
 pane([-1.696,.942,-.663],[-1.696,.942,.663],[-1.545,1.431,-.663],[-1.545,1.431,.663])
 for(const [x,y] of [[.99,.926],[.719,1.42],[-1.695,.946],[-1.548,1.419]])box(seal,x,y,0,.046,.037,1.365)
 // Wipers follow the screen and rest below the driver's sight line.
 for(const z of [-.502,.092]){
  rod(dark,[1.019,.922,z],[.999,.955,z],.018,.013,6)
  rod(tyre,[.999,.952,z],[.969,.99,z+.283],.007,.005,6)
  line(seal,[[.99,.957,z+.046],[.966,1.001,z+.284],[.945,1.038,z+.505]],.009,5,6)
 }
}

// Continuous, rolled shoulder over a pressed door. Same stamp on the
// fixed driver's side and on the independently hinged passenger leaf.
function stamp(b,s){
 const front=s>0
 const skin=[[-.466,-.008,.46,.64],[-.447,.019,.76,.6],[-.403,.029,.94,.43],
  [-.348,.032,.83,.27],[-.32,.025,.72,.21],[-.312,.033,1.07,.15],
  [-.127,.036,1,.05],[-.071,.028,.96,.019],[-.044,.018,.79,0],[-.032,.023,1.04,0],
  [-.012,.019,1.04,0],[.009,0,.74,0]]
 const get=(u,j)=>{
  const [y,z,l,d]=skin[j],q=2*u-1
  const x=-1.1275+1.127*u
  return [x+(front?0:.726),y+(front?0:.902),s*(z+(front?0:.743)-.006*q*q),l*(1-.2*q**6),d*(.75+.21*sin(x*19)+.13*sin(x*31))]
 }
 b.patch(moss,10,11,(u,v,i,j)=>get(u,j),s<0)
 for(const t of [0,1])b.patch(bottle,11,1,(u,v,i)=>{
  const [x,y,z]=get(t,i)
  return [x,y,z+v*((front?-.0375:-.7055)*s-z),.83-.35*v]
 },t? s>0:s<0)
 b.patch(bottle,10,1,(u,v)=>{
  const [x,y,z]=get(u,0)
  return [x,y,z+v*((front?-.0375:-.7055)*s-z),.48]
 },s>0)
 const X=front?0:.726,Y=front?0:.902,Z=front?0:.743
 b.box(bottle,X-.564,Y-.225,s*(Z-.026),1.11,.443,.023)
 b.box(seal,X-.56,Y-.325,s*(Z+.034),1.103,.032,.012)
 b.box([0x7a7764,steel],X-.56,Y-.319,s*(Z+.041),1.088,.005,.003)
 b.box(seal,X-.56,Y+.008,s*Z,1.125,.038,.079,.011)
 b.box(nickel,X-.56,Y+.025,s*(Z+.023),1.116,.01,.02)
 b.box(tyre,X-.869,Y-.094,s*(Z+.046),.206,.048,.031,.011)
 b.box(nickel,X-.870,Y-.091,s*(Z+.071),.15,.013,.016,.005)
 for(const t of [-1,1])b.box(dark,X-.87+.068*t,Y-.091,s*(Z+.059),.017,.017,.025)
}

function passenger(b,d){
 stamp(b,-1);stamp(d,1)
 // Glazing channel and the open frame about (.726,.902,.743).
 d.box(moss,-1.083,.269,0,.065,.534,.058,.012)
 d.box(moss,-.634,.502,0,.941,.049,.046,.015)
 d.box(moss,-.114,.24,0,.055,.563,.051,.012,[0,0,.466])
 d.box(seal,-1.052,.259,-.0255,.026,.485,.024)
 d.box(seal,-.63,.48,-.0265,.89,.021,.022)
 d.box(seal,-.139,.235,-.0255,.022,.487,.024,0,[0,0,.466])
 d.box(seal,-.587,.024,-.009,1.038,.009,.013)
 d.box([0x65827b,lens],-.588,.029,-.01,1.004,.006,.006)
 // Compressed panel, stitched insert, pull and winding handle.
 d.box([0x4a382b,hide],-.56,-.209,-.043,1.055,.355,.032)
 d.box([0x71523b,hide],-.56,-.208,-.059,1.002,.309,.012)
 for(const y of [-.068,-.347])d.box([0xa0805f,hide],-.56,y,-.066,.944,.003,.003)
 d.box([0x42352a,hide],-.59,-.208,-.077,.327,.047,.033,.012)
 for(const x of [-.716,-.464])d.rod(dark,[x,-.208,-.089],[x,-.208,-.095],.008,.006,7)
 d.rod(dark,[-.209,-.12,-.068],[-.209,-.12,-.094],.033,.026,10)
 d.rod(dark,[-.209,-.12,-.093],[-.332,-.25,-.093],.016,.012,7)
 d.ball([0x211e1c,rubber],-.335,-.25,-.126,.036,.032,.049,12)
 d.rod(dark,[-.143,.065,0],[-.11,.088,.169],.016,.014,7)
 d.box(tyre,-.14,.132,.179,.083,.131,.206,.028)
 d.box([0x909e99,steel],-.18,.132,.18,.015,.103,.173,.007)
 // Split the knuckles across the two real parts of the hinge.
 for(const y of [-.365,-.081]){
  const h=.902+y
  b.box(bottle,.752,h,.716,.072,.068,.047)
  b.rod(dark,[.726,h-.043,.743],[.726,h+.043,.743],.011,.011,8)
  for(const v of [-.027,.027])b.rod([0x806e4b,steel],[.726,h+v-.011,.743],[.726,h+v+.011,.743],.017,.017,8)
  d.box(bottle,-.025,y,0,.05,.03,.036)
  d.rod(nickel,[0,y-.015,0],[0,y+.015,0],.018,.018,8)
 }
 // The catch and rubber threshold remain on the body as the door opens.
 b.box(seal,-.415,.797,.708,.017,.081,.054)
 b.line(nickel,[[-.411,.781,.697],[-.395,.781,.697],[-.394,.81,.697],[-.411,.81,.697]],.004,5,7)
 b.box([0x2a2e29,rubber],.15,.46,.708,1.141,.038,.13,.011)
 b.box([0x78786b,steel],.14,.48,.715,.985,.009,.063)
 for(const z of [.696,.712,.728])b.box(tyre,.14,.486,z,.94,.005,.008)
 for(const x of [-.401,.703])b.box(seal,x,.695,.682,.019,.445,.022)
}

function shell(b,g){
 const {box}=b
 box([0x1d2421,rubber],-.02,.31,0,3.51,.16,1.19,.055)
 box(bottle,-.02,.405,0,3.62,.13,1.23,.043)
 for(const s of [-1,1]){
  box(bottle,-.011,.388,s*.693,1.558,.125,.15,.024)
  box([0x484337,rubber],-.012,.334,s*.766,1.555,.034,.024)
  wing(b,s,false);wing(b,s,true)
  for(const x of [-1.145,1.125])wheel(b,x,s)
 }
 // Keep the cowl clear of the ignition through its whole quarter turn.
 box(bottle,1.34,.638,0,.936,.435,1.28)
 lid(b,[0x607f6f,enamel],[[.88,.915,.95],[.957,.945,1],[1.09,.95,1],[1.63,.914,1],
  [1.757,.901,.97],[1.808,.874,.916],[1.815,.853,.87]],.751,.024)
 box(moss,-1.519,.686,0,.552,.551,1.314,.044)
 box(bottle,-1.788,.651,0,.045,.496,1.411,.022)
 lid(b,pale,[[-1.549,1.438,.933],[-1.526,1.47,.983],[-1.447,1.485,1],
  [-.895,1.49,1],[-.288,1.49,1],[.616,1.483,1],[.782,1.469,.98],[.809,1.439,.94]],.698,.025)
 box([0x584f40,wool],-.377,1.431,0,2.298,.038,1.35)
 for(const s of [-1,1]){
  box(seal,-1.815,.696,s*.645,.051,.327,.172,.023)
  box([0x832e1f,lens],-1.839,.696,s*.645,.032,.298,.152,.015)
  box([0xc47228,lens],-1.854,.772,s*.645,.012,.091,.131)
  box([0xbeb694,lens],-1.854,.594,s*.645,.012,.055,.131)
  box(seal,1.802,.683,s*.564,.052,.25,.325,.021)
  box(nickel,1.826,.705,s*.564,.024,.182,.271)
  box([0xc9c6ac,lens],1.841,.705,s*.564,.028,.158,.245,.013)
  box([0xb3652b,lens],1.827,.584,s*.588,.02,.052,.199)
  box([0x343836,rubber],s*1.817,.43,0,.131,.123,1.582,.042)
  box(dark,s*1.86,.47,0,.045,.019,1.444)
 }
 box(seal,1.806,.682,0,.031,.252,.838)
 for(let j=0;j<6;j++)box([0x434540,rubber],1.827,.59+.037*j,0,.038,.016,.769)
 glazing(b,g)
}

export function estate(p){
 const b=build(p.wall,true),g=build(p.glass,true),d=build(p.wall,true)
 shell(b,g);cockpit(b);seats(b);passenger(b,d)
 const body=b.done('Old estate'),glass=g.done('Car windows'),door=d.done('Passenger door')
 const slots=fittings.get(p.wall)
 if(slots)slots[5]=body
 return {body,glass,door}
}

// The missing drawknife is picked out in old milk paint. All the other
// shadows on the board still have their tools over them.
export function tokens(p){
 const key=batch(p.wall),kit=build(p.wall,false,grain),bag=build(p.wall,false,reed)
 const red=0x9a3727,ochre=0xcca769
 key.box(0xbca373,0,.005,0,.159,.01,.184,.004)
 key.box([0xe0c890,map],.006,.011,0,.161,.003,.178,0,[0,.08,0])
 key.box(0xa7a576,-.032,.013,-.037,.039,.002,.067,0,[0,.39,0])
 for(let i=0;i<9;i++){
  const z=-.061+i*.015
  key.box(0x776648,.05,.014,z,.045,.001,.0016,0,[0,-.04,0])
  if(i<8)key.rod(red,[.027,.015,z-.003],[.031,.015,z+.004],.001)
 }
 key.ring(iron,-.025,.023,-.042,.024,.005,[H,0,0],[1,1.13,1])
 key.rod(iron,[-.024,.022,-.021],[-.008,.022,.073],.0065)
 for(const z of [.011,.031,.069])key.rod(0x635447,[-.012,.022,z-.002],[-.011,.022,z+.001],.009,.009)
 for(let i=0;i<3;i++)key.box(iron,-.002,.023,.065-i*.006,.018+(i===1?.001:.009),.009,.005,.001)
 key.line([red,wool],[[-.042,.022,-.051],[-.063,.036,-.057],[-.071,.023,-.023],[-.048,.02,-.042],[-.075,.016,.018]],.0035)
 for(let i=0;i<6;i++)key.line(i%2?[0x9a4632,wool]:[red,wool],[[-.051,.026,-.05],[-.055+i*.003,.019,-.009],[-.047+i*.003,.018,.012+.003*i]],.0016,4,5)
 // Split cane around a dark inner core with a raised tie and a pencilled lid.
 bag.rod(0x9e6134,[0,.008,0],[0,.133,0],.079,.103,24)
 for(let i=0;i<12;i++)bag.ring(i%3===0?0x9a612e:wood,0,.009+i*.0109,0,.077+i*.002,.006,[H,0,0],[1,1,1],22)
 for(let i=0;i<22;i++){
  const r=2*PI*i/22,x=cos(r),z=sin(r)
  bag.rod(i%2?ochre:0xb07b40,[x*.077,.007,z*.077],[x*.102,.137,z*.102],.0036,.0033,6)
 }
 bag.rod(ochre,[0,.137,0],[0,.143,0],.102,.097,24)
 for(let i=1;i<9;i++)bag.ring(i%2?wood:0xb4874d,0,.143,0,i*.011,.003,[H,0,0],[1,1,1],22)
 bag.ring(0x754421,0,.138,0,.105,.007,[H,0,0])
 bag.line(wood,[[-.096,.101,0],[-.099,.181,-.004],[-.061,.241,-.01],[0,.26,-.012],[.065,.238,-.01],[.102,.172,-.004],[.096,.10,0]],.007,8,22)
 for(let i=0;i<8;i++)bag.box(iron,-.042+i*.011,.146,.048,.002,.001,.019,0,[0,.11+.075*sin(i),0])
 kit.box(0x97663b,0,.017,0,.205,.034,.297,.008)
 kit.box([0xb0804f,plank],0,.035,0,.192,.004,.284,.001)
 for(const z of [-.122,.122])for(const x of [-.081,.081])kit.ball(iron,x,.037,z,.004,.002,.004,6)
 for(const z of [-.118,.118])kit.box(leather,0,.009,z,.213,.027,.022,.004)
 kit.box(tin,.044,.041,-.078,.046,.008,.067,.003)
 kit.box(iron,.044,.045,-.047,.022,.009,.014,.002)
 kit.rod(leather,[.044,.05,-.037],[.044,.056,.077],.011,.014)
 kit.rod(tin,[.044,.056,.051],[.044,.056,.062],.015,.015)
 kit.box(0xe6d69f,-.046,.0383,0,.033,.002,.132,.001)
 for(const s of [-1,1]){
  kit.box(0xe6d69f,-.03,.038,s*.069,.06,.002,.009,.001)
  kit.box(0xe6d69f,-.002,.038,s*.094,.018,.002,.053,.001)
 }
 const items={key:key.done('Wool and a cut map'),basket:bag.done('Eight autumns'),board:kit.done('A drawknife missing')}
 const slots=fittings.get(p.wall)
 if(slots){slots[0]=items.key;slots[1]=items.basket;slots[2]=items.board}
 return items
}

export function overnight(p){
 const clock=batch(p.wall),roll=build(p.wall,false,wool)
 clock.box([0xb8aa89,steel],0,.004,0,.128,.008,.087,.003)
 clock.ring([0x938360,steel],.029,.013,.003,.021,.003,[H,0,0])
 clock.box(tin,-.015,.014,0,.054,.006,.012)
 clock.box(iron,-.04,.016,.004,.032,.01,.031,.004)
 clock.box(0xcc832c,.001,.02,-.021,.032,.012,.052,.006,[0,-.4,0])
 roll.rod(0x806449,[0,0,-.46],[0,0,.46],.135,.135,20)
 for(let k=0;k<10;k++)roll.ring(k%3===0?0xa38a65:0x68533d,0,0,.46,.015+k*.012,.006)
 for(const s of [-1,1]){
  roll.rod(leather,[0,0,s*.305],[0,0,s*.27],.14,.14,20)
  roll.box(0xbe9a50,.017,.14,s*.285,.072,.009,.045,.006)
 }
 const items={clock:clock.done('Ignition key'),roll:roll.done('Woollen bed roll')}
 const slots=fittings.get(p.wall)
 if(slots){slots[3]=items.clock;slots[4]=items.roll}
 return items
}
