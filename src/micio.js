import * as T from 'three'
import {ground} from './landscape.js'
import {purr} from './purr.js'

export const catAt=[2.3,9.48]
const {sin,cos,sqrt,abs,exp,PI}=Math,tau=2*PI
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),clamp=T.MathUtils.clamp
const V=(...a)=>new T.Vector3(...a),C=h=>new T.Color(h)
const mix=(a,b,t)=>C(a).lerp(C(b),clamp(t,0,1))
const white=0xf6dfc4,chest=0xfbd3a3,orange=0xe1853c,sienna=0x9c4721,bark=0x5a291d
const group=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group()
 parent.add(g);g.position.set(x,y,z)
 return g
}

// Each independently moving part is one indexed mesh. The coat grows out
// of the same colored surface used underneath, even on the narrow stripes.
function atelier(){
 let seed=38192
 const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const fur=new T.MeshStandardMaterial({roughness:.95,side:T.DoubleSide,vertexColors:true})
 // Local strands move with the coat and soften as the camera backs away.
 const hair=fur.clone()
 hair.customProgramCacheKey=()=>'micio-fleece-v1'
 hair.onBeforeCompile=shader=>{
  const v='varying vec3 hairPoint;\n'
  shader.vertexShader=v+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhairPoint=position;')
  shader.fragmentShader=v+`float hairHash(vec2 xy){
    vec3 h=fract(xy.xyx*.1031);
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   float strand(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hairHash(i),hairHash(i+vec2(1.,0.)),f.x),
      mix(hairHash(i+vec2(0.,1.)),hairHash(i+1.),f.x),f.y);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 hp=hairPoint;
    vec2 weave=vec2(hp.y+.32*hp.x+.47*hp.z,hp.x-.38*hp.z);
    weave.x+=.003*sin(38.*weave.y+22.*hp.y)+.001*sin(102.*hp.z+17.*hp.x);
    vec2 tufts=weave*vec2(720.,133.);
    float distFade=1.-smoothstep(.75,2.5,length(fwidth(tufts)));
    float fibres=.32*(strand(tufts)-.5)+.214*(strand(tufts*vec2(1.78,2.12))-.5);
    diffuseColor.rgb*=1.+distFade*fibres;
  `)
 }
 const glass=new T.MeshStandardMaterial({roughness:.31,side:T.DoubleSide,vertexColors:true})
 const opt=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 function batch(parent,name,draw,mat=fur){
  if(mat===fur&&/mask|tuft|back|mittens|tail|eyelids/.test(name))mat=hair
  const xyz=[],tints=[],indices=[],uv=[]
  function vert(p,c,u=0,v=0){
   const i=xyz.length/3
   xyz.push(...p);uv.push(u,v)
   const col=typeof c==='number'?C(c):c
   tints.push(col.r,col.g,col.b)
   return i
  }
  function grid(w,h,fn,loop=true){
   const cols=loop?w:w+1
   for(let j=0;j<=h;j++)for(let i=0;i<cols;i++){
    const [p,c]=fn(i/w,j/h,i,j)
    const n=vert(p,c,i/w,j/h)
    if(!j||(!loop&&i===w))continue
    const k=n+(i===cols-1?1-cols:1)
    indices.push(n-cols,k-cols,n,k-cols,k,n)
   }
  }
  function oval(p,d,shade,w=16,h=11,fuzz=0,down=.32){
   const at=(u,v)=>{
    const a=tau*u,b=PI*(v-.5)*.999
    const x=sin(a)*cos(b),y=sin(b),z=cos(a)*cos(b)
    const f=typeof shade==='function'?shade(x,y,z,a,b):shade
    const [color,sx=1,sy=1,sz=1]=Array.isArray(f)?f:[f]
    return [[p[0]+x*d[0]*sx,p[1]+y*d[1]*sy,p[2]+z*d[2]*sz],
     C(color).multiplyScalar(.916+.158*random()+.036*y)]
   }
   grid(w,h,at)
   for(let i=0;i<fuzz;i++){
    const u=random(),v=.06+.88*random(),a=u*tau
    const [base,c]=at(u,v),l=.0016+.0032*random(),r=.0003+.00032*random()
    const k=vert(base,c)
    const tip=[base[0]+sin(a)*l*(.6+random()*.54),
      base[1]+l*(sin((v-.5)*PI)-down+.47*(random()-.5)),
      base[2]+cos(a)*l*.61]
    vert([base[0]+r*cos(a),base[1]+r*.7,base[2]-r*sin(a)],c)
    vert(tip,c.multiplyScalar(1.38))
    indices.push(k,k+1,k+2)
   }
  }
  function line(points,r,color,n=12,edges=6){
   const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
   const path=curve.getPoints(n),frames=curve.computeFrenetFrames(n,false)
   grid(edges,n,(u,v,i,j)=>{
    const d=typeof r==='function'?r(v):r
    const p=path[j].clone().addScaledVector(frames.normals[j],d*cos(u*tau)).addScaledVector(frames.binormals[j],d*sin(u*tau))
    return [p.toArray(),typeof color==='function'?color(v,u):color]
   })
  }
  draw({vert,grid,oval,line,random})
  const geometry=new T.BufferGeometry()
  for(const [key,data] of [['position',xyz],['color',tints],['uv',uv]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,mat)
  mesh.name='Micio · '+name
  mesh.castShadow=mesh.receiveShadow=mat!==opt
  parent.add(mesh)
  return mesh
 }
 return {batch,random,glass,opt}
}

const pad=.398
function basket(root,{batch}){
 // A low bark stool and a doubled wool rug, with a selvage and exposed
 // short fringe. The gingham follows the folds along the outer edge.
 batch(root,'chestnut rounds',({grid,line,random})=>{
   for(const k of [0,1,2]){
    const low=k===0?-.057:k===1?.038:.299,high=k===0?.047:k===1?.306:.332
    const rad=k===1?.295:.318
    grid(172,8,(u,v,i)=>{
     const a=tau*u,f=sin(42*a+.64*sin(4*v))+cos(31*a)+sin(5*a)
     const d=rad+.006*f+.004*cos(16*a)-.002*sin(PI*v)
     const c=k===1?mix(0x38251a,0x886047,.42+.17*f+.21*random()):mix(0x906643,0xbf9160,v)
     return [[d*sin(a),low+v*(high-low),d*cos(a)*.88],c]
    })
   }
   grid(96,44,(u,v)=>{
    const a=tau*u,d=(1-v)*.323+.0001
    return [[d*sin(a),.332,d*cos(a)*.88],mix(0xa8794a,0xe5b26f,.6+.25*sin(d*368+sin(8*a)*1.23))]
   })
   for(const x of [-.195,-.051,.074,.204])line([[x,.336,.148],[x+.023,.335,.24],[x+.026,.317,.239]],.0011,0x523322)
 })
 batch(root,'folded wool',({grid,line,random})=>{
  function tartan(x,z,y){
   const bar=t=>{
    const a=abs((t+1.8)%1-.5)
    return a>.37?.9:a>.31?.51:a>.29?1:a>.1?.01:.45
   }
   const tx=x*6.2+.14,tz=z*6.2+.042
   const stripe=a=>abs(a+4-Math.round(a+4))
   const c=mix(0xa14430,0x402a2b,.52*(bar(tx)+bar(tz)))
   return c.lerp(C(0xffc275),Math.min(stripe(tx),stripe(tz))<.025?.73:0).multiplyScalar(.7+random()*.26+.12*y)
  }
  // Soft square corners, sagging at the weight-bearing edges.
  function top(x,z){
    const y=pad-.026*((x/.369)**10+(z/.275)**10)+.0028*sin(39*x+z)*cos(37*z)
    return [x,y,z]
  }
  grid(152,111,(u,v)=>{
    const x=.728*(u-.5),z=.543*(.5-v)*(1-.035*(x/.365)**10)
    // Ground the paws and the haunches under diffuse morning light.
    const contact=(cx,cz,rx,rz)=>exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2))
    const shadow=contact(-.11,.126,.126,.105)+contact(.064,-.042,.217,.14)+
      contact(.13,.134,.146,.054)+contact(.274,.04,.057,.089)
    return [top(x,z),tartan(x,z,1).multiplyScalar(1-.65*Math.min(1,shadow))]
  },false)
  for(const s of [1,-1])for(const end of [true,false]){
   const d=end?.364:.2715
   const edge=t=>{
    const x=end?d*s:(t-.5)*.728
    const z=(end?(t-.5)*.543:d*s)*(1-.035*(x/.365)**10)
    return top(x,z)
   }
   grid(144,12,(u,v)=>{
    const [x,y,z]=edge(u)
    const back=y-.058+.007*sin(23*u),h=back+(y-back)*v
    const f=.013*abs(sin(v*tau))
    return [[x+f*(end?s:0),h,z+f*(end?0:s)],tartan(x,z,v)]
   },false)
   const cord=Array.from({length:25},(_,i)=>edge(i/24))
   line(cord,.0031,0xb57145,50,5)
   if(end)for(let j=0;j<37;j++){
    const [x,y,z]=edge((j+.5)/37)
    const loose=random()
    line([[x,y,z],[x+s*.023,y-.014,z],[x+s*(.024+.016*loose),y-.048-.022*loose,z+.013*loose]],.003, j%4?0xc68e63:0xf6d7a6,6,5)
   }
  }
 })
}

function visage(head,kit){
 const {batch,glass,opt}=kit
 const cheeks=y=>1+.094*exp(-((y+.22)**2)*13)-.083*Math.max(y,0)
 const furColor=(x,y,z,a)=>{
   const l=abs(x),s=sin(37*x+11*y)*.014
   const hair=y+cos(19*x+11*z)*.016
   const back=smooth(.14,.39,z)
   const c=mix(0xce6227,0xffb758,.66-.36*y+.06*cos(11*a))
   // The broken central M and flowing wing marks are defined in the same
   // frame as the eyes, so the tufts on the brow keep their markings.
   const stripes=l+.046*cos(9*hair)+s
   const m=abs(hair-.24-.95*l+.17*exp(-l*20))
   const temples=abs(sin(4*a+3*hair+2*s))
   if(y>.16&&z>.08){
     const depth=smooth(.15,.46,hair)*(1-smooth(.58,.88,l))
     const ray=Math.min(abs(stripes-.062),abs(stripes-.319+.099*hair),abs(stripes-.59+.12*hair))
     c.lerp(C(sienna),.89*Math.max((1-smooth(.025,.082,ray))*depth,(1-smooth(.024,.069,m))*(1-smooth(.31,.57,l))))
   }else if(z<.1)c.lerp(C(sienna),(1-smooth(.08,.43,temples))*.77)
   if(l>.37){
     const cheek=abs(sin(11*hair-6*l+1.76+.58*cos(4*l)))
     c.lerp(C(sienna),.78*(1-smooth(.14,.46,cheek))*smooth(.46,.74,l)*(1-smooth(-.36,.21,hair)))
   }
   const cream=smooth(.04,.13,.112-(hair+.048)*.46-l+.026*cos(y*17))
   const bib=1-smooth(-.72,-.46,hair-.25*(1-l))
   c.lerp(C(white),Math.max(bib,cream*back))
   return [c,cheeks(y),1,1-.12*Math.max(0,-y)]
 }
 batch(head,'tabby mask',({oval,line,random})=>{
  oval([0,0,0],[.086,.078,.076],furColor,114,80,5200,.63)
  oval([0,-.044,.057],[.027,.017,.017],white,28,17,190)
  for(const s of [-1,1]){
    oval([s*.0168,-.0275,.064],[.021,.016,.0166],white,28,18,430)
    // Brow and khol sweep at the far corner of each eye.
    line([[s*.016,.022,.073],[s*.032,.028,.068],[s*.045,.027,.062],[s*.054,.022,.055]],t=>.0002+.0036*sin(PI*t),0xf4b86a)
    line([[s*.048,.009,.062],[s*.056,.009,.057],[s*.062,.014,.051]],t=>.0001+.0018*(1-t),sienna)
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
     oval([s*(.012+.0065*i+.002*j),-.024-.006*j-.001*i,.0805-.00058*i],[.0011,.0009,.00085],0x764a37,6,4)
    }
    line([[0,-.034,.079],[s*.006,-.039,.075],[s*.014,-.042,.071],[s*.022,-.04,.07]],t=>.0004+.00064*sin(PI*t),0x733e31)
    for(let i=0;i<6;i++){
     const off=random()
     const x=s*(.016+off*.013),y=-.023-.0023*i
     line([[x,y,.078],[s*.044,y+.004,.087],[s*(.084+.009*off),y+.014-.003*i,.097],[s*(.111+.024*off),y+.017-.01*i,.074+.013*off]],t=>.000093+.00062*(1-t),0xffedca,13,4)
    }
    for(let i=0;i<3;i++)line([[s*.032,.029,.061],[s*.051,.054,.072],[s*(.077+.008*i),.069-.011*i,.058]],t=>.00007+.00038*(1-t),0xf9d9b7,9,4)
  }
  oval([0,-.012,.071],[.012,.017,.009],chest,22,14)
  // Soft taper of the nose leather, with paired nostrils.
  oval([0,-.022,.0818],[.012,.0074,.0059],(x,y)=>[mix(0x8b3631,0xfe9586,.68+.44*y),.88+.37*y],24,16)
  for(const s of [-1,1])oval([s*.0059,-.0227,.0866],[.0024,.00145,.00083],0x56282a,9,6)
  line([[0,-.028,.083],[0,-.031,.081],[0,-.034,.078]],.00088,0x6c3830)
 })
 const eyes=[],ears=[]
 for(const s of [-1,1]){
  const eye=group(head,s*.033,.005,.0718)
  eye.rotation.set(-.06,s*.42,s*.066,'YXZ')
  const open=group(eye)
  batch(open,'jade iris',({grid,oval,line})=>{
    grid(68,19,(u,v)=>{
     const a=u*tau,d=1-.999*v,x=d*sin(a),y=d*cos(a)
     const f=.136*sin(27*a+.74*sin(7*a))+.14*cos(51*a+9*d)
     const c=mix(0x446840,0xd4cf72,.5-.52*y+f+.23*sin(4*d))
     const pupil=Math.hypot(x/.493,y/.89)
     c.lerp(C(0x172220),1-smooth(.9,1.054,pupil))
     c.lerp(C(0x231719),smooth(.815,.97,d))
     return [[.0186*x,.0156*y*(1-.28*x*x),.0085*(1-d*d)],c]
    })
    line([[-.019,0,0],[-.011,.0095,.0006],[0,.0146,.0009],[.011,.0095,.0006],[.019,0,0]],t=>.00046+.0011*sin(t*PI),0x37231f)
  },glass)
  batch(open,'reflected sky',({oval})=>{
    oval([-.0043,.0049,.0077],[.00325,.0031,.00125],0xfffcf1,11,7)
    oval([.003,.0028,.0084],[.0011,.00115,.0008],0xffedcf,8,6)
  },opt)
  // Move a pair of furred lids over the cornea. The pupil and its
  // reflections retain their size while the eyelids travel over them.
  const rings=[]
  function shape(x,b,t,sign,row){
   const seam=-.0032*(1-x*x)+.001*x*x
   const height=.0165*b*(1-.244*x*x)
   const rim=seam*t+(1-t)*height*sign
   const lash=sign>0?.00165*b:0
   const y=row===0?rim:T.MathUtils.lerp(rim+lash,sign*(height+.0022*b),(row-1)/6)
   const v=y/(.0156*(1-.28*x*x))
   const z=(.0106-.00942*(x*x+v*v))*(1-.82*smooth(.90,1,t))
   return [.0195*x,y,Math.max(.00055,z)]
  }
  const lids=batch(eye,'eyelids',({grid})=>{
    for(const sign of [1,-1])grid(38,7,(u,v,i,j)=>{
     const x=2*u-1,b=sqrt(1-x*x)
     rings.push([x,b,sign,j])
     const hue=sign>0&&j===0?bark:sign>0&&j===1?0x87402a:mix(0xf39543,0xf8ae55,(1-v)*.35)
     return [shape(x,b,.42,sign,j),hue]
    },false)
  })
  let previous=-1
  const pos=lids.geometry.attributes.position
  eyes.push(t=>{
   if(abs(t-previous)<.004)return
   previous=t
   open.visible=t<.90
   lids.visible=t>.054
   if(!lids.visible)return
   for(let i=0;i<rings.length;i++){
    const [x,b,sign,row]=rings[i]
    pos.setXYZ(i,...shape(x,b,t,sign,row))
   }
   pos.needsUpdate=true
   lids.geometry.computeVertexNormals()
  })
  const ear=group(head,s*.052,.043,-.004)
  ear.rotation.z=-s*.2
  batch(ear,'ear tuft',({grid,line,random})=>{
    grid(44,25,(u,t)=>{
     const a=u*tau,x=sin(a),z=cos(a),w=(1-t)**.72*.043+.00009
     const blend=smooth(.14,.31,t)*(1-smooth(.85,.966,t))*smooth(.56,.75,z)
     const c=mix(orange,bark,.16+.83*t).lerp(mix(0xa04336,0xf4aa8c,.5+.44*t+.1*cos(17*a)),blend)
     return [[x*w+s*.004*t,t*.064,.68*w*z*(1-.78*blend)-.012*t],c]
    })
    for(let i=0;i<35;i++){
     const t=random()*.8,w=(1-t)**.72*.043,a=.67+.25*random(),sign=random()>.5?-1:1
     const x=w*sign*a,y=.064*t,z=.61*w*sqrt(1-a*a)-.012*t
     line([[x,y,z],[x*.89,y+.007,z+.004],[x*.57,y+.014,z+.001]],v=>.00014+.00086*(1-v),i%4?0xf3c086:chest,4,4)
    }
  })
  ears.push(ear)
 }
 return {eyes,ears}
}

function feline(cat,kit){
 const {batch,glass}=kit
 const torso=group(cat)
 const side=(x,y,z,a)=>{
   const b=5.2*PI*(x+.09*y+.035*sin(6*y)+.016*sin(8*z))
   const c=mix(0xd66d2c,0xffbb68,.42-.59*y+.049*cos(9*a))
   const stripe=abs(sin(b)+.13*sin(21*y-6*x))
   const color=c.lerp(C(0x873920),.78*(1-smooth(.18,.61,stripe))*smooth(-.63,.36,y+.17*cos(23*x)))
   return [color.multiplyScalar(.77+.23*smooth(-.54,.05,y)),1,1+.092*x,.98+.08*x]
 }
 batch(torso,'plumed back',({oval})=>{
   oval([.053,.108,-.048],[.203,.118,.123],side,92,59,4200,.59)
   oval([.147,.094,-.008],[.105,.097,.111],(x,y,z,a)=>side(.42*y+.35*x+.21,.32*x+.24*z,z,a),42,36,950,.5)
   oval([-.105,.117,.012],[.093,.115,.092],(x,y,z)=>{
    const c=mix(0xea823e,0xffc977,.36+.29*z)
    const b=sin(16*y+1.5*z)
    c.lerp(C(sienna),.54*(1-smooth(.08,.61,abs(b)))*(1-smooth(.24,.68,z)))
    return c.lerp(C(white),smooth(.29,.66,z+.29*y+.14*b-.48*x)).multiplyScalar(1-.37*smooth(.15,.58,y))
   },49,42,1600,.97)
 })
 const paws=[]
 for(let s of [-1,1]){
   const paw=group(cat,-.113+s*.047,.028,.071+s*.012)
   paw.rotation.y=-.152+s*.11
   batch(paw,'cream mittens',({oval,line})=>{
    oval([0,.011,.026],[.038,.034,.083],(x,y,z)=>mix(z<-.2?0xb35325:orange,white,smooth(.01,.48,z+.12*sin(8*x))),31,19,425)
    oval([0,.002,.093],[.039,.029,.042],white,28,18,330)
    for(const a of [-1,1])line([[.012*a,.021,.109],[.0125*a,.016,.126],[.013*a,.006,.132],[.014*a,-.003,.13]],t=>.00045+.00084*sin(PI*t),0xbb8968,8,4)
   })
   paws.push(paw)
 }
 const collar=group(torso,-.103,.161,.018)
 batch(collar,'woven collar',({grid,line})=>{
  grid(64,6,(u,t)=>{
   const a=u*tau
   return [[.091*sin(a),.014*t-.011-.012*cos(a),.089*cos(a)],t<.2||t>.8?0x8ca68e:0x214947]
  })
  line([[-.026,-.015,.084],[-.027,-.026,.091],[-.034,-.021,.09],[-.033,-.013,.085]],.0015,0xe2ad58)
 })
 const bell=group(collar,-.03,-.024,.093)
 batch(bell,'brass bell',({oval,line})=>{
  oval([0,-.016,0],[.016,.016,.014],0xc68335,21,15)
  const ring=Array.from({length:19},(_,i)=>[sin(i*.349)*.016,-.017,cos(i*.349)*.014])
  line(ring,.00153,0xf3c571,24)
  oval([0,-.022,.013],[.0027,.0026,.001],0x533324,9,7)
  line([[0,-.022,.013],[0,-.029,.008],[0,-.032,0]],.0008,0x674324,5)
 },glass)
 const hand=group(cat,-.126,.206,.061)
 const {eyes,ears}=visage(hand,kit)
 const tail=batch(cat,'ringed tail',({line})=>{
   const path=[[.213,.1,-.128],[.267,.072,-.104],[.292,.058,.008],[.259,.052,.104],[.163,.049,.141],[.059,.04,.136],[.031,.037,.146],[-.005,.04,.168]]
   // A rounded, striped tip tucked against the toes.
   line(path,t=>.038*(1-.36*t)*sqrt(1-.999*smooth(.931,1,t)**1.6),(t,u)=>{
    const a=9.6*PI*t+.13*sin(tau*u)
    return mix(0xe48237,0x7e311e,(1-smooth(.16,.68,abs(sin(a))))*.83).lerp(C(chest),smooth(.856,.9,t))
   },104,25)
 })
 const tailPos=tail.geometry.attributes.position,base=tailPos.array.slice()
 const motions=new Float32Array(tailPos.count)
 for(let j=0;j<motions.length;j++)motions[j]=smooth(.38,1,j/25/104)
 let previous=-1
 function swish(f){
  if(Math.abs(previous-f)<.005)return
  previous=f
  for(let j=25*39;j<motions.length;j++){
    const dx=motions[j]*f
    tailPos.setXYZ(j,base[3*j]+.022*dx,base[3*j+1]+.042*dx,base[3*j+2]+.042*dx)
  }
  tailPos.needsUpdate=true
 }
 const act={hover:0,scratch:0,contact:0,left:0,chin:0,back:0,paw:0,tail:0,purr:0,affection:0}
 let old=0,glance=0,lean=0,reach=0,joy=0,closer=0,angle=0
 function tick(t){
  const dt=clamp(t-old,0,.1);old=t
  const ease=(x,y,k)=>x+(y-x)*(1-exp(-dt*k))
  act.scratch*=exp(-dt*3.7)
  const active=Math.min(1,act.scratch+.29*act.contact)
  const fast=sin(6.4*t),breath=sin(2.73*t)+.28*sin(t*1.3)
  const blink=Math.max(0,1-Math.pow(abs(sin(.661*t+.18*sin(t*1.67)))*10,1.54))
  const content=smooth(.45,1,act.affection)
  joy=ease(joy,active,7)
  glance=ease(glance,act.left*act.hover,5)
  lean=ease(lean,act.left*active,6.5)
  reach=ease(reach,Math.min(1,active*(.38+act.chin)),6)
  closer=ease(closer,active*act.paw,8)
  angle=ease(angle,active*act.tail,4.3)
  act.purr=ease(act.purr,Math.min(1,.81*active+content*.56),active>.01?3.9:.9)
  const relax=content*(1-.86*Math.pow(Math.max(0,sin(.96*t)),6))
  const narrow=Math.max(blink,Math.min(1,joy*1.6+relax))
  for(const blinkEye of eyes)blinkEye(narrow)
  for(let j=0;j<2;j++){
   const s=2*j-1
   const twitch=Math.pow(Math.max(0,sin(t*1.57+j*2.83)),17)
   ears[j].rotation.z=-s*(.182+.35*twitch+.163*joy+.21*s*lean)
   ears[j].rotation.x=.032*sin(t*1.9+s)+.108*joy-.13*twitch
   const knead=joy*(.5+.5*sin(5.6*t+s*1.6))
   paws[j].position.z=.071+s*.012+.013*knead+.012*closer
   paws[j].position.y=.028+.008*knead
   paws[j].rotation.x=.063*knead
  }
  hand.position.set(-.126+.019*lean,.206+.0024*breath+.013*reach+.005*joy*fast,.061+.009*joy)
  hand.rotation.set(-.101+.044*sin(t*.81)-.31*reach+.039*fast*joy,
    .076+.139*sin(t*.61)+.24*glance+.1*lean,-.052+.041*cos(t*1.29)-.348*lean+.109*joy*fast,'YXZ')
  torso.scale.y=1+.012*breath+.024*joy*act.back
  bell.rotation.z=.042*cos(t*2.34)+.318*lean-.092*joy*sin(7.4*t)
  swish(.177*(.5+.5*cos(2.73*t))+.48*Math.pow(Math.max(0,sin(.9*t)),5)+.41*angle+.18*joy)
 }
 return {act,tick,hand}
}

export function micio({scene,block,spot}){
 const [x,z]=catAt,h=ground(x,z)
 const root=group(scene,x,h,z)
 root.name='Micio on the chestnut stool'
 const kit=atelier()
 basket(root,kit)
 const cat=group(root,0,pad,0)
 const {act,tick,hand}=feline(cat,kit)
 block(x-.367,z-.274,x+.367,z+.274)
 spot('cat',x-.085,h+pad+.167,z+.075,'Micio','Stroke the tabby')
 function update(s){
   root.userData.pets=s.pets||0
 }
 tick(0)
 return {root,cat,act,hand,update,tick}
}

export function petCat(r){
 const {layer,camera,game}=r
 const {root,cat,hand,act}=game.micio
 const close=matchMedia('(pointer:coarse)').matches
 const hint=close?'Stroke Micio’s ears or back':'Stroke Micio’s ears or back · or hold Space'
 const bus=purr()
 r.root.position.copy(root.position)
 r.view([-.074,pad+.447,.846],[0,pad+.131,.011],33,root,.001)
 r.light([-.264,.851,.63],.148,1.52)
 layer.querySelector('small').textContent='At the camp'
 layer.querySelector('h2').textContent=(r.state.pets||0)?'A familiar face':'Micio'
 layer.querySelector('.track').hidden=true
 layer.style.cursor='default'
 r.hint(hint)
 let id=null,last=null,total=0,happy=false,keyTime=0,zone='',rest=0,next=0
 const project=(p,parent=cat)=>{
  const v=parent.localToWorld(V(...p)).project(camera)
  return {x:(1+v.x)*innerWidth*.5,y:(1-v.y)*innerHeight*.5}
 }
 function measure(){
  const h=project([0,.024,0],hand),back=project([.091,.158,-.043])
  const chin=project([0,-.026,.069],hand)
  const paw=project([-.119,.042,.172]),tip=project([.136,.058,.142])
  const reach=project([.5,.158,-.043]).x-back.x
  return {h,back,chin,paw,tip,unit:Math.max(1,reach/.409)}
 }
 function touch(x,y,down,force=false){
  const {h,back,chin,paw,tip,unit}=measure()
  const d=(p,rx,ry)=>Math.hypot((p.x-x)/(rx*unit),(p.y-y)/(ry*unit))
  const regions=[
    [d(h,.137,.118),'ears'],[d(chin,.113,.048),'chin'],[d(paw,.126,.056),'paws'],
    [d(tip,.178,.06),'tail'],[d(back,.204,.096),'back']
  ].sort((a,b)=>a[0]-b[0])
  const [dist,closest]=regions[0]
  if(dist>1.07&&!force){
    last=null;act.hover=act.contact=0;zone=''
    layer.style.cursor=down?'grabbing':'default'
    return
  }
  act.hover=1
  act.left=clamp((x-h.x)/(.168*unit),-1,1)
  layer.style.cursor=down?'grabbing':'grab'
  if(!down)return
  act.contact=1
  for(const name of ['tail','chin','back'])act[name]=+(closest===name)
  act.paw=+(closest==='paws')
  zone=closest
  const length=last?Math.hypot(x-last.x,y-last.y)/unit:0
  last={x,y}
  if(!length)return
  act.scratch=clamp(act.scratch+length*21,0,1)
  total+=Math.min(.087,length)
  act.affection=Math.min(1,total/.986)
  if(total>next){
    next=total+.19
    r.sound('cloth',.19,{pan:act.left*.28})
  }
  if(!happy&&act.affection>=1){
    happy=true
    r.earn()
    r.hint('')
    layer.querySelector('small').textContent='Micio'
    layer.querySelector('h2').textContent='A little purr'
    r.linger()
  }
 }
 const end=()=>{
   const old=id
   id=last=null;act.contact=0;act.hover=0;layer.style.cursor='default'
   if(typeof old==='number'&&layer.hasPointerCapture(old))layer.releasePointerCapture(old)
 }
 const ctl=new AbortController(),on=(o,n,f)=>o.addEventListener(n,f,{signal:ctl.signal})
 on(layer,'pointerdown',e=>{
  if(id!==null||e.button!==0||e.target.closest('button'))return
  e.preventDefault()
  id=e.pointerId
  layer.setPointerCapture(id)
  touch(e.clientX,e.clientY,true)
 })
 on(layer,'pointermove',e=>{
  if(id!==null&&e.pointerId!==id)return
  if(e.target.closest('button')||e.pointerType==='touch'&&id===null)return
  touch(e.clientX,e.clientY,id!==null)
 })
 on(layer,'pointerup',e=>{
  if(id!==e.pointerId)return
  touch(e.clientX,e.clientY,true);end()
 })
 for(const event of ['pointercancel','lostpointercapture'])on(layer,event,e=>{if(id===e.pointerId)end()})
 on(window,'blur',end)
 on(window,'keydown',e=>{
  if(id!==null||happy||e.repeat||e.target.tagName==='BUTTON'||!['Space','KeyE','Enter'].includes(e.code))return
  e.preventDefault();id=e.code
 })
 on(window,'keyup',e=>{if(id===e.code)end()})
 r.cleanup(()=>{
  ctl.abort();end();bus.stop();act.affection=act.scratch=0
 })
 r.update((t,dt)=>{
   if(typeof id==='string'){
    keyTime+=dt
    const {h,back}=measure()
    const v=.49-.51*cos(keyTime*4.91)
    touch(h.x+(back.x-h.x)*v,h.y+(back.y-h.y)*v,true,true)
   }
   if((rest-=dt)<=0){
    bus.set(r.state.muted?0:act.purr)
    rest=.044
    if(act.contact||act.scratch>.03)game.renderer.shadowMap.needsUpdate=true
   }
 })
 r.detailStatus=()=>{
   const {h,back}=measure()
   return {mode:'pet',ready:true,from:h,to:back,phase:act.affection,zone,purring:happy,hint:happy?'A little purr':hint}
 }
}
