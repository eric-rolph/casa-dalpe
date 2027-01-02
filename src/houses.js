// Dry-stacked beola, larch joinery and hand-cut lose. Units are metres.
import {leaves} from './leaves.js'
import * as T from 'three'
import {ironFinish,dressBar} from './toolMetal.js'
import {workshopSpout} from './spout.js'
import {fillWindowBox} from './windowSoil.js'
import {dressGarden,paintGarden} from './new-texture.js'
import {bakeDryingRack} from './loft.js'
import {furnish,windowDress} from './interiors.js'
import {thinWalls,thinVertex,thinHead,thinSunlight,thinColour,thinNormal,thinWet,thinSnow} from './thin.js'
import {windowBox,bed,wall as alpine,moss,chanceOf} from './alpina.js'
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const mul=(a,k)=>a.map(v=>v*k)
const minus=(a,b)=>plus(a,b,-1)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const norm=a=>mul(a,1/(Math.hypot(...a)||1))
const frame=(o,u=X,v=Y,w=cross(u,v))=>(x=0,y=0,z=0)=>[
 o[0]+u[0]*x+v[0]*y+w[0]*z,o[1]+u[1]*x+v[1]*y+w[1]*z,o[2]+u[2]*x+v[2]*y+w[2]*z]
const identity=frame([0,0,0])
const colours={}
function tint(c,k=1){
 let col=typeof c==='number'?(colours[c]??=new T.Color(c).toArray()):c
 return k===1?col:mul(col,k)
}
let textures={}
// Woven twill in repeatable UV coordinates. Alternating two threads over and
// under keeps the checks visible as the texture mipmaps away from the eye.
export function weave(kind){
 if(textures[kind])return textures[kind]
 const n=512,bytes=new Uint8Array(n*n*4),linen=kind==='ticking'
 const yarn=kind==='bracken'?[0x315858,0x183736,0x72928a,0xd2a153,0xf4d9a3,0x953e24]:
   [0xaf442c,0x65252a,0xdb6c43,0xeeb864,0xffdfae,0x304c43]
 const dyes=yarn.map(c=>[c>>16,c>>8&255,c&255])
 const yarnAt=i=>{
  const a=Math.abs(i%128-64)
  return a<3?4:a<6?3:a<12?5:a<17?1:a<19?3:a<22?1:
   a<37?0:a<43?2:a<45?4:a<51?1:a<53?3:0
 }
 let seed=591
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const q=4*(i+j*n),warp=((i+j)&3)<2
  const a=dyes[yarnAt(i)],b=dyes[yarnAt(j)]
  const speckle=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5)*.19
  const shine=1+speckle+.043*Math.sin((warp?i:j)*Math.PI*.5)
  const border=i<8||i>503||j<9||j>502
  const stitched=(i>=9&&i<12||i>499&&i<=502)&&j%9<5||
    (j>=10&&j<13||j>498&&j<=501)&&i%9<5
  for(let k=0;k<3;k++){
   let dye=linen?(i%18<2?209:251):(warp?a[k]*.84+b[k]*.16:b[k]*.84+a[k]*.16)
   if(!linen){
    if(j<55)dye=(j>=34&&j<=38||j>=43&&j<46)?dyes[1][k]:dyes[4][k]
    if(border)dye=dyes[1][k]
    if(stitched)dye=dyes[4][k]
   }
   bytes[q+k]=Math.min(255,Math.round(dye*shine))
  }
  bytes[q+3]=255
 }
 const map=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 return textures[kind]=map
}

// A small shared atlas for the glaze, book tooling, leaf veins and petals.
// The right edge stays white so the unpainted parts can use the same draw.
function details(){
 if(textures.details)return textures.details
 const n=512,data=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=(j%128)/128,p=4*(i+j*n),x=2*u-1
  const fleck=Math.sin(i*81.27+j*4.75)*Math.sin(i*27.45-j*47.41)
  let k=1
  if(j<128){
   const y=v+.008*Math.sin(23*u)
   k=.79+.065*fleck+.05*Math.cos(y*76)
   if(Math.abs(y-.34)<.028||Math.abs(y-.635)<.027)k=.38
   if(Math.abs(y-.49-.073*Math.sin(u*Math.PI*16))<.031)k=1
  }else if(j<256){
   k=.59+.06*fleck
   if(Math.abs(v-.18)<.031||Math.abs(v-.85)<.028||Math.abs(v-.77)<.012)k=1
   if(Math.abs(Math.abs(x)+Math.abs(v-.62)*5-.42)<.12)k=.97
  }else if(j<384){
   const rib=Math.abs(x+.025*Math.sin(v*8)*Math.sin(v*Math.PI))
   const veins=Math.cos(34*v-10.3*rib+2.7*x*x+.44*Math.sin(v*19)+.48*x)
   const net=Math.max(0,Math.cos(76*v+18*rib+1.3*Math.sin(rib*11)))**4
   // Broad pigment under each fine stroke keeps the veins readable in the mips.
   k=.53+.07*fleck+.29*Math.max(0,veins)**4+.065*net+.42*Math.exp(-rib*rib*295)+.09*v
   const edge=Math.min(1,Math.max(0,(rib-.42)*1.7))+v**5
   data[p]=Math.min(255,255*k*(.92+.34*edge))
   data[p+1]=Math.min(255,255*k*(1.02+.06*edge))
   data[p+2]=Math.min(255,255*k*(.98-.27*edge))
   data[p+3]=255
   if(i<504)continue
  }else if(i<58&&j<425){
   // Staggered florets fit in the unused corner beside the petal bases.
   const a=(i-29)/23,b=(j-405)/17,d=Math.hypot(a,b),row=Math.round(d*4)
   const bead=Math.cos(Math.atan2(b,a)*Math.max(1,row*5)+row*2.4)*.5+.5
   const pollen=bead*(.5+.5*Math.cos(8*Math.PI*d))
   const gold=Math.exp(-32*(d-.63)**2)
   data[p]=255*Math.min(1,.46+.27*gold+.39*pollen+.06*fleck)
   data[p+1]=255*Math.min(1,.21+.42*gold+.47*pollen+.04*fleck)
   data[p+2]=255*(.14+.45*pollen)
   data[p+3]=255
   continue
  }else{
   const ray=x/(.44+.66*v)
   k=.42+.47*v+.068*Math.sin(24*ray+3*v)+.048*Math.sin(51*ray)+.047*fleck+
     .1*Math.exp(-x*x*8)
  }
  if(i>=504)k=1
  data[p]=data[p+1]=data[p+2]=Math.min(255,Math.round(255*k));data[p+3]=255
 }
 const map=new T.DataTexture(data,n,n)
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return textures.details=map
}
export function texture(key){
  if(!textures[key]){
   const map=new T.TextureLoader().load('./assets/'+key+'.webp')
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
   if(!key.endsWith('-n'))map.colorSpace=T.SRGBColorSpace
   textures[key]=map
  }
  return textures[key]
}

function material(name){
 let options={vertexColors:true,roughness:.88}
 if(['ticking','madder','bracken'].includes(name)){
  options.map=weave(name)
  options.side=T.DoubleSide
  options.roughness=.99
 }
 if(name==='botany'||name==='plain')options.map=details()
 if(name==='plain')options.defines={CASA_PLAIN:1}
 if(name==='botany')options.side=T.DoubleSide
 if(name==='loam')return dressGarden(new T.MeshStandardMaterial({...options,roughness:.97}))
 if(name==='glow')return new T.MeshBasicMaterial({vertexColors:true})
 if(name==='glass'){
   const mat=new T.MeshStandardMaterial({...options,transparent:true,opacity:.33,depthWrite:false,roughness:.17,metalness:.06})
   // Each window is a closed pane. Only the outward face carries the room glow.
   mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying float paneOut;\nvarying float paneV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npaneOut=dot(position.xz,normal.xz);\npaneV=clamp(fract(position.y*.9),0.,1.);')
    shader.fragmentShader='varying float paneOut;\nvarying float paneV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     if(paneOut < 0.){
       outgoingLight-=totalEmissiveRadiance*(.99-.14*edge);
       diffuseColor.a=.078+.21*edge;
     }else{
       float hearth=mix(1.18,.74,paneV);
       outgoingLight+=totalEmissiveRadiance*(hearth-1.)*.65+vec3(.12,.14,.16)*edge;
     }
     #include <opaque_fragment>`)
   }
   return mat
 }
 if(['larch','schist'].includes(name)){
  options.map=texture(name)
  options.normalMap=texture(name+'-n')
  const larch=name==='larch',scale=larch?.62:.88
  options.normalScale=new T.Vector2(scale,scale)
  options.defines=larch?{CASA_LARCH:1}:{CASA_STONE:1}
  const mat=new T.MeshStandardMaterial(options)
  const runoff={value:new T.Vector3()}
  mat.userData.casaSurface={wet:{value:0},runoff}
  if(larch)mat.onBeforeRender=()=>{
   if(!runoff.drying)return
   const t=(performance.now()-runoff.drying)/1000
   runoff.value.z=1-T.MathUtils.smoothstep(t,1.6,11)
   if(t>=11)runoff.drying=0
  }
  return mat
 }
 if(name==='iron')Object.assign(options,ironFinish())
 return new T.MeshStandardMaterial(options)
}
// Every material / advancement track becomes one draw, regardless of stone count.
class Batch {
 constructor(){this.p=[];this.c=[];this.uv=[];this.steps=[];this.rounded=[]}
 tri(a,b,c,color,ua,va,ub,vb,uc,vc){
  const [r,g,l]=color
  this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2])
  this.c.push(r,g,l,r,g,l,r,g,l)
  this.uv.push(ua,va,ub,vb,uc,vc)
 }
 face(a,b,c,d,col,u,v,w,h){
  this.tri(a,b,c,col,u,v,u+w,v,u+w,v+h)
  this.tri(a,c,d,col,u,v,u+w,v+h,u,v+h)
 }
 finish(group,mat,name){
  const geo=new T.BufferGeometry()
  if(mat.map===textures.details&&mat.map){
   for(let i=0;i<this.uv.length;i+=2){
    if(this.uv[i]<0)this.uv[i]=-this.uv[i]
    else{this.uv[i]=1;this.uv[i+1]=.5}
   }
  }
  for(const [key,arr,n] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  geo.computeVertexNormals()
  for(const [offset,normals] of this.rounded)geo.attributes.normal.array.set(normals,offset)
  // Average the shared grid normals without indexing the draw-range batches.
  if(/\/(madder|bracken|ticking|loam)$/.test(name)){
   const normals=geo.attributes.normal,byCorner=new Map(),keys=[]
   for(let i=0;i<normals.count;i++){
    const key=this.p.slice(3*i,3*i+3).join(',')
    const v=byCorner.get(key)||new T.Vector3()
    byCorner.set(key,v.add(new T.Vector3().fromBufferAttribute(normals,i)))
    keys.push(v)
   }
   keys.forEach((v,i)=>{v.normalize();normals.setXYZ(i,v.x,v.y,v.z)})
  }
  if(name.endsWith('/loam'))paintGarden(geo,0x764527,[0,0,0],1)
  this.c=this.p=this.uv=null
  const mesh=new T.Mesh(geo,mat)
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=!mat.isMeshBasicMaterial
  group.add(mesh)
  return mesh
 }
}
export function house({scene,x,y,z,angle,id,block:collider,state}){
 const level=()=>state?.farm?(state.farm.base?.[id]||0):8
 const stoveHere=()=>!state?.farm||id==='A'&&state.farm.heat>=3
 const wallBoundary={get visible(){return level()>=4}}
 const corners={get visible(){return level()===3}}
 if(state?.farm)for(const sx of [-1,1])for(const sz of [-1,1])block(sx*4,sz*2.8,sx*3.27,sz*2.36,corners)
 const inside={get visible(){return level()===8}}
 const stoveBounds={get visible(){return inside.visible&&(stoveHere()||id==='B')}}
 function block(a,b,c,d,owner=inside){collider(a,b,c,d,owner)}
 const root=new T.Group();root.name='Baita '+id
 scene.add(root);root.position.set(x,y,z);root.rotation.y=angle
 const A=id==='A'
 let seed=A?469:851
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const r=(a,b)=>a+(b-a)*rand(),pick=L=>L[Math.floor(rand()*L.length)]
 const all={}
 let track='',step=0
 function phase(key='',n=0){track=key;step=n}
 function batch(type){
  const id=track+'/'+type,b=all[id]??=new Batch()
  if(step&&b.steps.length<step)while(b.steps.length<step)b.steps.push(b.p.length/3)
  return b
 }
 const oak=0x976744,grey=0x8c7c69,pine=0xc99563,fresh=0xe6ac73,old=0x6f4d38,coal=0x373434,brass=0xa66e36
 const wood=()=>tint(pick([oak,grey,old,0x96694c]),r(.85,1.18))
 const rock=()=>tint(pick([0xb9ad98,0xcec2a7,0x9f9787,0xc4b092,0xb8a897,0xcebe9d,0xbbb1a4,0xbba689,0xbeb5a5,0x958d80,0xafa58d]),r(.82,1.16))
 const slate=()=>tint(pick([0x83898b,0x9c9a8d,0xa8a596,0x858886,0x767e80,0x92948c]),r(.82,1.12))
 let F=identity
 // Axial bar with aligned grain and facet bevels. Optional polygonal roundwood.
 function bar(a,b,w,h,color,type='larch',sides=0,up=Y,logEnd=null){
  const buf=batch(type),dir=minus(b,a),L=Math.hypot(...dir),u=norm(dir)
  if(Math.abs(u[0]*up[0]+u[1]*up[1]+u[2]*up[2])>.998)up=Z
  const q=norm(cross(u,up)),v=cross(q,u),G=frame(a,u,v,q),col=tint(color),iw=w/2,ih=h/2
  const t=Math.min(.009,h*.10,w*.10)
  let corners
  if(sides>0)corners=Array.from({length:sides},(_,i)=>[ih*Math.cos(i*Math.PI*2/sides),iw*Math.sin(i*Math.PI*2/sides)])
  else if(sides===-1||w<.045||h<.045)corners=[[-ih,-iw],[ih,-iw],[ih,iw],[-ih,iw]]
  else corners=[[-ih+t,-iw],[ih-t,-iw],[ih,-iw+t],[ih,iw-t],[ih-t,iw],[-ih+t,iw],[-ih,iw-t],[-ih,-iw+t]]
  const lo=corners.map(p=>G(0,...p)),hi=corners.map(p=>G(L,...p)),s=rand(),m=rand()
  for(let i=0;i<corners.length;i++){
   const j=(i+1)%corners.length
   const b0=corners[i],b1=corners[j],len=Math.hypot(b1[0]-b0[0],b1[1]-b0[1])
   const timber=type==='larch'
   buf.face(lo[j],hi[j],hi[i],lo[i],col,s,m+i*.125,L*(timber?.35+.28*m:.48),len*(timber?.43+.25*s:.54))
   if(i>0&&j){
    // Negative U marks the cut plane. Coordinates are metres from the pith,
    // so the ring centre stays fixed across every triangle of both ends.
    if(logEnd){
      // The seven faces are hewn from one log. All cuts share a pith
      // in the same cross section, including the fall along its length.
      const uv=p=>[-4+p[1]+.012*logEnd*p[0]-3.275,logEnd*p[2]-3.597]
      const cut=(a,b,c)=>buf.tri(a,b,c,col,...uv(a),...uv(b),...uv(c))
      cut(lo[0],lo[j],lo[i]);cut(hi[0],hi[i],hi[j])
      continue
     }
    // Encode a growth history for each baulk outside its local UVs.
    const age=Math.floor(m*13)
    const a=timber?-4-age*2+(s-.5)*1.36*ih:s,b=timber?(m-.5)*1.48*iw:m
    const x=a+corners[0][0],y=b+corners[0][1]
    buf.tri(lo[0],lo[j],lo[i],col,x,y,a+b1[0],b+b1[1],a+b0[0],b+b0[1])
    buf.tri(hi[0],hi[i],hi[j],col,x,y,a+b0[0],b+b0[1],a+b1[0],b+b1[1])
   }
  }
  if(type==='iron')dressBar(buf,a,b,corners.length,sides)
 }
 function box(x,y,z,w,h,d,c,type='larch',s=0){
  if(h>w&&h>d)bar(F(x,y-h/2,z),F(x,y+h/2,z),w,d,c,type,s,minus(F(0,0,1),F()))
  else if(d>w)bar(F(x,y,z-d/2),F(x,y,z+d/2),w,h,c,type,s,minus(F(0,1),F()))
  else bar(F(x-w/2,y,z),F(x+w/2,y,z),d,h,c,type,s,minus(F(0,1),F()))
 }
 function pole(a,b,d,c,type='larch',n=9){bar(F(...a),F(...b),d,d,c,type,n)}
 // Keep separate sequences so a course has tight, broad and chipped edges
 // without spending draws from the layout RNG.
 const profiles=[0,2,1,0,1,2,1,0,2,0]
 let dressed=0,cleft=0
 // Hammer-dressed polygon slab, tapering from broken arris to irregular face.
 function stone(x,y,z,w,h,d,c,tile=false,bed=null){
  const buf=batch('schist'),a=w/2,b=h/2,l=Math.min(a,b),bev=Math.min(d*.26,l*.19),s=rand(),t=rand()
  // Reserve the deepest spalls for a few edges rather than cutting every block alike.
  const cw=()=>r(.09,bed&&rand()<.14?.94:.46)*l,ch=()=>r(.11,bed&&rand()<.14?.76:.41)*l
  const rough=()=>r(-.071,.072)*l
  const ring=[[-a+cw(),-b+rough()],[a-cw(),-b+rough()],[a+rough(),-b+ch()],[a+rough(),b-ch()],[a-cw(),b+rough()],[-a+cw(),b+rough()],[-a+rough(),b-ch()],[-a+rough(),-b+ch()]]
  const outer=tile?[ring[0],ring[1],ring[2],[a-l*(.035+.133*t),b-.08*l*s],[-a+l*(.047+.15*s),b-.068*l*t],ring[7]]:ring
  // Slate cleaves into diagonal heel cuts and blunt noses. Drive their
  // asymmetry from the existing UV seeds so no later layout draw shifts.
  if(tile){
   const right=s>.5
   const heel=(left,p,q)=>{
    const chipped=left!==right&&t>.42
    const toe=left?0:1,corner=left?5:2,sign=left?-1:1
    const run=l*(chipped?.34+.34*p:.06+.34*p)
    const lift=l*(chipped?.15+.42*q:.095+.23*q)
    const slope=l*(left?s-.5:.5-s)*.165
    outer[toe]=[sign*(a-run),-b+slope+.12*(ring[toe][1]+b)]
    outer[corner]=[sign*(a-l*(.011+.037*q)),-b+slope+lift]
   }
   heel(true,(s*7.18+t)%1,(t*4.14+s)%1)
   heel(false,(t*9.42+s)%1,(s*6.71+t)%1)
  }
  const back=[],mid=[],top=[],uv=[]
  const warp=(u,v)=>{
   if(!bed)return y+v
   const f=(v+y-bed[0])/(bed[1]-bed[0])
   return y+v+(1-f)*bedShift(x+u,bed[0])+f*bedShift(x+u,bed[1])
  }
  const cut=profiles[(tile?cleft++:dressed++)%10]
  // Integer offsets wrap on the maps and identify slate in this shared batch.
  const u0=tile?s+4:s
  for(const [u,v] of outer){
   const i=mid.length,k=r(-.35,.35)*bev
   const spall=(i+Math.floor(t*outer.length))%outer.length
   const width=bev*(cut===0?.34:cut===1?1.08:spall<2?1.66:.58)*(1+.27*Math.sin(i*2.7+s*51))
   // Vary the chamfer by the local fracture. Preserve the planar back
   // throughout so the staged pieces sit flush on their leather shoes.
   const loss=tile?Math.min(.022,width*(spall===0?1.52:.56+.3*t)):width
   const f=u*(1-loss/a),g=v*(1-loss/b)
   const plane=tile?(.007*(s-.5)+.007*(.5-t)*u/a-.005*v/b):0
   back.push(F(x+u,warp(u,v),z-d/2))
   mid.push(F(x+u,warp(u,v),z+d/2-loss*(cut===1?.56:.92)+k+plane))
   top.push(F(x+f,warp(f,g),z+d/2+k+plane))
   uv.push(tile?[u0+f*(.77+.22*s)-g*(s-.5)*.87,t+g*1.13+f*(s-.5)*.87]:[s+f*.63,t+g*.63])
  }
  const col=tint(c),shade=tint(c,.59),side=tint(c,tile?.56:.79)
  // Expose a second cleavage plane along the rough lower edge of each lose.
  // The common line around the two corners keeps the broken lip watertight.
  const split=tile&&back.map((p,i)=>{
    if(i!==0&&i!==1&&i!==(s<.5?2:5))return null
    const line=plus(p,minus(mid[i],p),.30+t*.27+.055*Math.sin(i*6.8+31*s))
    return plus(line,minus(mid[i],mid[(i+3)%6]),.012+.008*Math.cos(t*24+i*3))
  })
  for(let i=0;i<outer.length;i++){
   let j=(i+1)%outer.length
   const len=Math.hypot(outer[i][0]-outer[j][0],outer[i][1]-outer[j][1])
   if(tile&&split[i]&&split[j]){
    buf.face(back[i],back[j],split[j],split[i],tint(col,.37),u0,t,len*.56,d*.37)
    buf.face(split[i],split[j],mid[j],mid[i],tint(col,.76),u0,t+.11,len*.56,d*.59)
   }else if(tile&&(split[i]||split[j])){
    // Taper the split to the next corner. Two five-sided patches close
    // the cleavage plane without a T-junction or any extra triangles.
    const u1=u0+len*.56,v1=t+d*.63,vm=(t+v1)*.5
    if(split[i]){
     buf.tri(back[i],back[j],split[i],shade,u0,t,u1,t,u0,vm)
     buf.tri(split[i],back[j],mid[j],side,u0,vm,u1,t,u1,v1)
     buf.tri(split[i],mid[j],mid[i],side,u0,vm,u1,v1,u0,v1)
    }else{
     buf.tri(back[i],back[j],split[j],shade,u0,t,u1,t,u1,vm)
     buf.tri(back[i],split[j],mid[i],side,u0,t,u1,vm,u0,v1)
     buf.tri(mid[i],split[j],mid[j],side,u0,v1,u1,vm,u1,v1)
    }
   }else buf.face(back[i],back[j],mid[j],mid[i],side,u0,t,len*.56,d*.63)
   const freshBreak=tile&&i<2&&t>.39
   const arris=tile?tint(col,freshBreak?1.56+.28*s:1.04+.26*t):col
   buf.face(mid[i],mid[j],top[j],top[i],arris,u0,t,len*.56,bev*.76)
   if(i>0&&j){
    buf.tri(top[0],top[i],top[j],col,...uv[0],...uv[i],...uv[j])
    buf.tri(back[0],back[j],back[i],shade,...uv[0],...uv[j],...uv[i])
   }
  }
 }


 const walls=[
  frame([0,0,2.8]),frame([0,0,-2.8],[-1,0,0],Y),
  frame([-4,0,0],Z,Y),frame([4,0,0],[0,0,-1],Y)
 ]
 const wallParts=[]
 function jambs(cx,sill,height,width,door=false){
  phase('base7')
  // Recessed jambs, paired pegged lintels and a relieved architrave.
  const top=sill+height
  for(const k of [-1,1]){
   const xx=cx+k*(width/2-.061)
   box(xx,sill+height*.5,-.215,.125,height,.48,wood())
   for(const yy of [sill+.22,top-.22])pole([xx,yy,.01],[xx,yy,.046],.039,coal,'iron')
  }
  phase()
  box(cx,top-.075,-.218,width+.32,.16,.58,wood())
  for(const k of [-1,1])pole([cx+k*width*.49,top-.086,.06],[cx+k*width*.49,top-.086,.091],.039,0x4b3425)
  if(door){
   phase('base5')
   stone(0,.075,.07,width+.34,.17,1.02,rock())
   phase()
   box(0,top+.198,.077,.72,.254,.076,old)
   // A hand-cut sun for Casa del Sole, a beech sprig for Casa del Faggio.
   const cut=(a,b)=>pole([a[0],top+.198+a[1],.119],[b[0],top+.198+b[1],.119],.011,0xd3ac6d,'larch',5)
   for(let j=0;j<8;j++){
    let a=j*Math.PI/4
    if(A)cut([.023*Math.cos(a),.023*Math.sin(a)],[.094*Math.cos(a),.094*Math.sin(a)])
    else if(j===0)cut([0,-.094],[0,.096])
   }
   if(!A)for(let k=0;k<4;k++)for(let s of [-1,1])cut([0,.038*k-.069],[s*(.093-.016*k),.038*k-.028])
   // The original mason's date is incised into each lintel.
   const digits=A?['bc','abcdefg','abc','acdfg']:['bc','abcdefg','acdfg','abcdfg']
   digits.forEach((digit,i)=>{
     const pts=[[0,0],[1,0],[1,1],[1,2],[0,2],[0,1]]
     for(let letter of digit){
       const j=letter.charCodeAt(0)-97
       const pt=([x,y])=>[(i-1.5)*.079+(x-.5)*.049,top-.071+(.96-y)*.043,.078]
       pole(pt(pts[j===6?5:j]),pt(pts[j===6?2:(j+1)%6]),.008,0xd9b076,'larch',5)
     }
   })
   for(const side of [-1,1]){
    pole([.127*side,top+.198,.119],[.292*side,top+.198,.119],.012,pine)
    for(const yy of [-1,1])for(let j=0;j<4;j++)
     pole([side*(.15+j*.036),top+.198,.119],[side*(.198+j*.036),top+.198+yy*.038,.119],.012,pine,'larch',4)
   }
   return
  }
  box(cx,sill+.048,-.174,width+.18,.1,.743,0xc3b49f,'schist')
  const inner=width-.25,ih=height-.245
  box(cx,sill+.093+ih/2,-.213,inner,ih,.043,0x708995,'glass',-1)
  box(cx,sill+.093+ih/2,-.213,.065,ih,.128,wood())
  const dressSeed=seed
  windowDress({A,F,batch,clothGrid,tint,pole,cx,sill,top,inner})
  seed=dressSeed
  for(let j=0;j<56;j++)rand() // two UV draws for each of the original 28 strips
  candle(cx-.157,sill+.103,-.309)
  for(let j=1;j<=2;j++)box(cx,sill+.093+ih*j/3,-.21,inner,.035,.091,wood())
  for(const k of [-1,1]){
   for(const yPos of [sill+.123,top-.19])box(cx+k*inner*.25,yPos,-.211,inner*.5,.043,.08,old)
   // Glints reflected in the old glass.
   for(let j=0;j<3;j++){
    let yy=sill+.1+ih*(j+.91)/3
    box(cx+k*inner*.25,yy,-.189,inner*.46,.008,.004,0xbdbca1,'plain')
   }
   // Reclaimed plank shutters, held back on blacksmith pintles.
   const sw=width*.458,xx=cx+k*(width*.5+sw*.52)
   const stain=A?0x936747:0x627d76
   for(let j=-2;j<=2;j++)box(xx+sw*.2*j,sill+height*.5,.094,sw*.192,height-.17,.058,tint(stain,r(.72,1.20)))
   for(const j of [-1,1]){
    const yy=sill+height*.5+(height*.5-.247)*j
    box(xx,yy,.137,sw,.084,.044,tint(stain,.78))
    box(xx-k*sw*.164,yy,.164,sw*.718,.038,.012,coal,'iron')
    for(let u=0;u<3;u++)pole([xx-k*sw*(.41-.26*u),yy,.161],[xx-k*sw*(.41-.26*u),yy,.182],.023,0x776248,'iron',6)
    pole([xx-k*sw*.52,yy-.061,.143],[xx-k*sw*.52,yy+.061,.143],.039,coal,'iron')
   }
   bar(F(xx-k*sw*.43,sill+.301,.136),F(xx+k*sw*.43,top-.301,.136),.034,.07,tint(stain,.83))
  }
 }
 // Continuous irregular bed joints. The openings retain level sills and lintels.
 const heights=[0,.295,.458,.774,1,1.25,1.427,1.744,1.975,2.293,2.5,2.712,3.045,3.236,3.5]
 function bedShift(x,y){
   if(y<=0||y===1||y===1.25||y===2.5||y>=3.5)return 0
   return .019*Math.sin(x*3.9+y*10)+.01*Math.cos(x*6.52-y*5.13)
 }
 // Quoins are single stones spanning both faces. Each following course reverses
 // the header and stretcher, tying the gable to the long wall at all four ends.
 const bonds=new Map()
 for(let j=-2;j<14;j++)for(const sx of [-1,1])for(const sz of [-1,1]){
  phase(j<1?'base3':j<2?'base4':j<4?'base6':j<10?'base7':'')
  const lo=heights[j]??j*.25,hi=heights[j+1]??(j+1)*.25
  const longX=(j+2)%2===0
  const wx=longX?r(.657,.812):r(.398,.452),wz=longX?r(.403,.451):r(.678,.938)
  bonds.set([j,sx,sz].join(),[wx,wz])
  const cx=(4-wx*.5)*sx,cz=(2.8-wz*.5)*sz
  // Inset bedding behind the stone hides daylight in the arrises.
  box(cx, (lo+hi)/2,cz,wx-.025,hi-lo+.005,wz-.025,0x716352,'schist',-1)
  const cxFace=cx+sx*.021,czFace=cz+sz*.021
  const w=wx*.5+.016,d=wz*.5+.016,h=hi-lo
  const cut=()=>r(.024,.073)+(rand()<.11?.045:0)
  // Counterclockwise viewed from above.
  const outline=[[-w+cut(),-d],[-w,-d+cut()],[-w,d-cut()],[-w+cut(),d],[w-cut(),d],[w,d-cut()],[w,-d+cut()],[w-cut(),-d]]
  const col=tint(rock(),j<0?.48:j===0?.63:j===1?.84:j===13?.74:1.123)
  const bevel=r(.016,.033),u=rand(),v=rand(),profile=profiles[dressed++%10]
  const buf=batch('schist')
  const rings=[.005,.005+bevel,h-.006-bevel,h-.006].map((y,k)=>outline.map(([x,z],i)=>{
    const inset=k===0||k===3?bevel*(profile===0?.44:profile===1?1.24:.92+.59*Math.sin(2*i+u*21)):0
    return [cxFace+x*(1-inset/w)+r(-.006,.006),lo+y+r(-.005,.005),czFace+z*(1-inset/d)+r(-.006,.006)]
  }))
  for(let i=0;i<8;i++){
   const next=(i+1)%8
   const len=Math.hypot(...minus(rings[1][i],rings[1][next]))
   for(let k=0;k<3;k++){
     const c=k===0?tint(col,.79):col
     buf.face(rings[k][i],rings[k][next],rings[k+1][next],rings[k+1][i],c,u,v+k*.03,len*.64,(k===1?h-2*bevel:bevel)*.64)
   }
   if(i>0&&next){
    for(let k of [0,3]){
      const ring=rings[k],a=ring[0],b=ring[k?i:next],c=ring[k?next:i]
      buf.tri(a,b,c,col,a[0]*.62,a[2]*.62,b[0]*.62,b[2]*.62,c[0]*.62,c[2]*.62)
    }
   }
  }
 }
 function course(a,b,lo,hi,shade,winEdge=false){
  if(b-a<.043)return
  const h=hi-lo
  wallParts.push([F,a,b,lo,hi])
  box((a+b)/2,(lo+hi)/2,-.218,b-a+.006,h+.009,.309,tint(0x6a6150,shade),'schist',-1)
  while(b-a>.002){
   let width=r(.25,.854)
   if(winEdge)width=r(.32,.841)
   if(b-a-width<.19)width=b-a
   const depth=r(.428,.492),c=tint(rock(),shade)
   const chip=h>.211&&width>.313&&rand()<.218
   if(chip){
    const split=r(.23,.71)*h
    stone(a+width/2,lo+split/2,-.217,width-.013,split-.011,depth,c,false,[lo,hi])
    stone(a+width/2,lo+(h+split)/2,-.217,width-.017,h-split-.009,r(.42,.49),tint(rock(),shade),false,[lo,hi])
   }else{
    stone(a+width/2,(lo+hi)*.5,-.217,width-.011,h-.015,depth,c,false,[lo,hi])
   }
   a+=width;winEdge=false
  }
 }
 const pitch=.687,peak=5.52,eave=3.5
 for(let i=0;i<4;i++){
  F=walls[i]
  const front=i===0,side=i>=2
  const intervals=front?[[-4.05,-.79],[.79,4.05]]:side?[[-2.41,2.41]]:[[-4,4]]
  for(const [a,b] of intervals){
   const p=F(a,0,.043),q=F(b,0,-.485)
   block(Math.min(p[0],q[0]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[2],q[2]),wallBoundary)
  }
  const openings=front?[[-3.005,-1.755,4,10],[1.755,3.005,4,10],[-.88,.88,0,10]]:
   i===1?[[-.65,.65,5,10]]:i===3?[[-.63,.63,4,10]]:[]
  if(front)jambs(0,0,2.5,1.76,true)
  for(const [a,b,l,h] of openings)if(l)jambs((a+b)*.5,l*.25,(h-l)*.25,b-a)
  for(let j=-2;j<14;j++){
   const lo=heights[j]??j*.25,hi=heights[j+1]??(j+1)*.25
   phase(j<2?'base4':j<4?'base6':j<10?'base7':'')
   function endpoint(sign){
    const [xx,,zz]=F(sign)
    const bond=bonds.get([j,Math.sign(xx),Math.sign(zz)].join())
    return sign*(side?2.8-bond[1]:4-bond[0])
   }
   let start=endpoint(-1),end=endpoint(1)
   const shade=[.42,.63,.84,.98][j]??(j<0?.36:j>=13?.51:j===12?.76:1)
   const gaps=openings.filter(([a,b,l,h])=>j>=l&&j<h).sort((a,b)=>a[0]-b[0])
   for(const [a,b] of gaps){
    course(start,a,lo,hi,shade,true)
    start=b
   }
   course(start,end,lo,hi,shade,true)
  }
  phase()
  if(!side){
   box(0,3.58,-.165,8.29,.19,.33,wood())
   for(let j=-4;j<=4;j++)box(j*.93,3.403,-.154,.146,.187,.661,wood())
  }else{
   for(let j=0;j<8;j++){
    const y=3.5+j*.25,b=(peak-y-.114)/pitch
    if(j>=1&&j<5){
     course(-b,-.41,y,y+.25,.74);course(.41,b,y,y+.25,.74)
    }else course(-b,b,y,y+.25,.72)
   }
   box(0,4.25,-.21,.84,1.01,.2,0x282523,'plain')
   for(const s of [-1,1]){
    box(.37*s,4.25,-.16,.114,1.02,.45,wood())
    box(0,4.25+.504*s,-.16,1.106,.138,.52,wood())
    box(.14*s,4.25,-.01,.026,.93,.035,coal,'iron')
   }
   box(0,3.53,-.044,.78,.16,.2,old)
   for(const sign of [-1,1])bar(F(0,5.427,.031),F(sign*2.831,3.48,.031),.162,.124,wood())
  }
 }
 // Repoint joints in contiguous sections. Keep the stone proud of the lime.
 wallParts.sort((a,b)=>walls.indexOf(a[0])-walls.indexOf(b[0])||a[3]-b[3])
 wallParts.forEach(([f,a,b,l,h],i)=>{
  phase('wall',Math.floor(i*8/wallParts.length)+1); F=f
  box((a+b)*.5,(l+h)*.5,-.219,b-a-.004,h-l,.414,0xd0c2a9,'schist',-1)
 })
 phase();F=identity


 // Principal purlins, ridge and wall plates carry every roof segment.
 const span=4.42,ct=1/Math.hypot(1,pitch),st=pitch*ct,rise=3.354/ct
 box(0,peak-.095,0,span*2,.221,.237,wood())
 for(const s of [-1,1]){
  box(0,peak-1.586*pitch-.104,1.586*s,span*2,.213,.219,wood())
  for(const g of [-1,1]){
   const hinge=g*4.26
   bar([hinge,peak-.097,0],[hinge,peak-3.397*pitch-.097,s*3.397],.159,.204,old)
  }
 }
 const gapStart=A?-3.422:1.939,gapEnd=A?.831:3.119
 const roofParts=[]
 for(let s of [1,-1]){
  F=frame([0,peak,0],[s,0,0],[0,st,-ct*s])
  for(let j=-5;j<=5;j++){
   const px=j*.836
   const isFresh=s===1&&px>=gapStart-.31&&px<=gapEnd+.31
   const col=isFresh?tint(fresh,r(.93,1.146)):wood()
   box(px,-rise*.49,.08,.145,rise*1.04,.177,col)
   box(px,-rise+.004,.156,.093,.147,.037,tint(col,.58))
   for(let k=0;k<8;k++)pole([px,-k*.463-.22,.166],[px,-k*.463-.22,.194],.027,coal,'iron',6)
  }
  const rows=16,stepLen=rise/rows
  for(let j=0;j<rows;j++){
   const y=-rise+stepLen*(j+.382)
   if(j%2===0||j===rows-1)box(0,y,.183,span*2,.08,.058,j%4===0&&s===1?pine:wood())
   let left=-span+(j%2===0?-.083:0)
   while(left<span-.005){
    let wid=r(.303,.516)
    if(span-left-wid<.198)wid=span-left
    const center=left+wid/2
    roofParts.push({f:F,x:center,y,wid,stepLen,hole:s===1&&center>gapStart&&center<gapEnd&&(A||j<6)})
    left+=wid
   }
  }
 }
 // A single slate course includes a thin bed beneath the shaped faces.
 const missing=roofParts.filter(q=>q.hole).sort((a,b)=>a.y-b.y||(A?a.x-b.x:b.x-a.x))
 for(let k=0;k<2;k++){
  const parts=k?missing:roofParts.filter(q=>!q.hole)
  parts.forEach(({f,x,y,wid,stepLen},i)=>{
   if(k)phase('roof',Math.floor(i*8/missing.length)+1)
   F=f
   box(x,y,.219,wid+.002,stepLen+.003,.043,0x514c44,'schist',-1)
   // Tuck the narrow edge under the next row.
   F=frame(f(x,y,.265+r(-.004,.004)),minus(f(1),f()),
     norm(minus(f(0,1,-.11),f())))
   stone(0,r(-.011,.008),0,wid-.006,stepLen+r(.035,.102),r(.052,.076),slate(),true)
  })
  phase()
 }
 // Copper storm clips on alternate courses engage the lower lip.
 // Keep the iron batch independent from the fixed slate vertex ranges.
 for(let pass=2;pass<=8;pass+=2){
  const slot=missing[Math.ceil((pass-1)*missing.length/8)]
  phase('roof',pass)
  F=slot.f
  const x=slot.x,y=slot.y-slot.stepLen*.5-.019,copper=0xbb7040
  box(x,y+.037,.234,.043,.082,.02,0x76503a,'iron')
  box(x,y-.012,.28,.043,.023,.109,copper,'iron')
  box(x,y+.024,.33,.043,.086,.014,copper,'iron')
  pole([x,y+.035,.332],[x,y+.035,.346],.022,brass,'iron',8)
  for(const k of [-1,1])box(x+.017*k,y+.024,.337,.004,.063,.003,0x74442b,'iron')
 }
 phase()
 // The ridge bedding bears directly on the timber. Paired stones run down
 // both slopes, bridging the setback of the top course even above open bays.
 F=identity
 box(0,peak+.163,0,span*2+.048,.33,.214,0x6e685c,'schist')
 for(const s of [-1,1]){
   F=frame([0,peak+.249,.173*s],[s,0,0],[0,st,-ct*s])
   let left=-span-.052
   while(left<span){
     let w=r(.388,.603)
     if(span-left-w<.216)w=span+.052-left
     stone(left+w*.5,0,0,w+.002,r(.526,.552),r(.093,.108),slate(),true)
     left+=w
   }
 }
 F=identity
 for(let j=0;j<8;j++){
  phase('beam',j+1)
  const at=-3.341+.835*j
  box(at,3.479,0,.149,.187,4.448,pine)
  // A pair of forged shoes travels with the timber up the inside rails.
  for(const s of [-1,1]){
   box(at,3.3675,s*2.128,.182,.036,.192,coal,'iron')
   box(at,3.486,s*2.236,.211,.272,.024,coal,'iron')
   for(const k of [-1,1]){
    box(at+k*.0835,3.444,s*2.139,.018,.164,.17,coal,'iron')
    pole([at+k*.091,3.467,s*2.125],[at+k*.105,3.467,s*2.125],.021,brass,'iron',8)
   }
  }
  for(let k of [-1,1]){
   bar([at+.076,3.457,k*1.618],[at+.076,4.358,k*1.511],.077,.131,fresh)
   bar([at-.076,3.439,k*2.224],[at-.076,4.305,k*1.535],.078,.122,pine)
  }
 }
 phase()
 // Half-round rain troughs with open top, tie rings and a fall to the right.
 for(let side of [1,-1]){
  F=frame([0,0,0],[side,0,0],Y)
  const cy=x=>3.295-.012*x
  for(let j=-5;j<=5;j++){
    const x=j*.836
    // Keep the forged return outside the stave envelope. The saddle
    // bears on the underside of the central stave over the entire fall.
    const low=cy(x)-.128, stream=seed
    bar(F(x,3.245,3.22),F(x,low,3.466),.043,.045,coal,'iron')
    seed=stream
    bar(F(x,low,3.456),F(x,low,3.723),.043,.045,coal,'iron',0,[side*.012,1,0])
    if(side===-1)bar(F(x,low,3.744),F(x,cy(x)+.016,3.744),.045,.042,coal,'iron')
    else {rand();rand()}
  }
  for(let j=0;j<8;j++){
   if(side===1)phase('gutter',j+1)
   const a=-4.49+j*1.1225,b=a+1.123
   for(let k=0;k<7;k++){
    const t=(k-3)*.443,off=-Math.cos(t)*.087,d=3.603+Math.sin(t)*.087
    const c=side===1?tint(fresh,r(.75,1)):wood()
    bar(F(a,cy(a)+off,d),F(b,cy(b)+off,d),.046,.037,c,'larch',-1,[0,Math.cos(t),-side*Math.sin(t)],side)
   }
   // A detachable stop is driven in from the outside after seating the
   // length on the open arms. Each saddle carries its own coaxial dowel.
   const stream=seed
   for(let n=-5;n<=5;n++){
    const x=.836*n,low=cy(x)-.128
    if(Math.floor((x+4.49)/1.1225)!==j)continue
    if(side===1)bar(F(x,low,3.744),F(x,cy(x)+.016,3.744),.045,.042,coal,'iron')
    pole([x,low,3.49],[x,low,3.781],.019,coal,'iron',8)
   }
   seed=stream;rand();rand()
  }
  phase()
 }
 F=identity
 phase('hearth')
 // Stone chimney, stout drip cap and miniature stone-roofed smoke hood.
 const hx=-2.88,hz=-1.9,extra=A?6:7,boost=extra*.197
 for(let k=0;k<8+extra;k++){
  const h=4.154+.197*k
  for(let side of [-1,1]){
   const f=k%2===0
   stone(hx+(f?side*.181:0),h,hz+(f?0:side*.181),f?.37:.736,.201,f?.729:.364,tint(rock(),1.14))
  }
 }
 F=frame([0,boost,0])
 stone(hx,5.644,hz,.791,.079,.759,slate())
 stone(hx,5.714,hz,.841,.086,.854,slate())
 for(let a of [-1,1])for(let b of [-1,1])box(hx+.272*a,5.952,hz+.272*b,.135,.405,.135,0xb2a791,'schist')
 for(let side of [-1,1]){

  // Reorient the cap so both upper surfaces are exterior.
  F=frame([hx+.214*side,6.204+boost,hz],[0,0,side],[side*.892,-.452,0])
  for(let j=-1;j<=1;j++)stone(j*.305,0,0,.32,.603,.081,slate(),true)
 }
 F=identity
 box(hx,6.335+boost,hz,.116,.082,.953,0x80796a,'schist')


 phase()
 // Birch scaffold lashed by hand with two sets of cross braces.
 const scaffold=new T.Group()
 if(A){
  scaffold.name='Side scaffold '+id
  root.add(scaffold)
  phase('scaffold')
  F=walls[2]
  block(-5.51,-2.226,-4.075,2.223,scaffold)
  block(-5.49,2.19,-4.52,3.117,scaffold)
  const bays=[-2.121,0,2.121]
  const birch=0xc8bca6
  for(let x of bays)for(let z of [.244,1.309]){
    const h=3.372+r(-.071,.138)
    pole([x,-.39,z],[x,h,z],.118,birch,'schist')
    pole([x,h-.003,z],[x,h+.014,z],.104,pine)
    for(let i=0;i<18;i++){
     const y=r(.08,h-.04),a=r(.6,2.3)
     pole([x+.059*Math.cos(a),y,z+.059*Math.sin(a)],[x+.059*Math.cos(a+.68),y-.011,z+.059*Math.sin(a+.68)],.012,old,'larch',4)
    }
    for(let level of [.434,1.825,3.104]){
      for(let j=-2;j<=2;j++)pole([x-.143,level+.022*j,z-.046],[x+.136,level+.022*j,z+.152],.025,0x71543c,'larch',6)
    }
  }
  for(let height of [.434,1.825,3.104]){
   for(let x of bays)pole([x+.082,height,.058],[x+.082,height,1.48],.088,birch,'schist')
   pole([-2.313,height,1.394],[2.325,height,1.394],.098,birch,'schist')
  }
  for(let a of [-1,1]){
   pole([0,1.83,1.338],[a*2.13,.439,1.338],.089,wood())
   pole([0,.439,1.249],[a*2.13,1.83,1.249],.089,wood())
  }
  for(let j=0;j<6;j++)box(.012,1.913,.219+j*.205,4.572+r(-.17,.125),.072,.195,wood())
  for(let j=0;j<5;j++)stone(-1.397+r(-.08,.08),1.984+j*.055,.856+r(-.05,.05),.61,.064,.442,slate())
  for(let z of [.596,1.217])bar(F(3.145,-.269,z),F(2.218,2.643,z),.073,.074,wood())
  for(let j=0;j<9;j++){
   const h=.107+j*.276,x=3.145-(h+.269)*.927/2.912
   pole([x,h,.556],[x,h,1.255],.063,wood())
  }
  // Reclaimed floorboards and two replacement slates leaning against scaffold.
  for(let k=0;k<3;k++)bar(F(-1.823+k*.25,-.117,1.969),F(-1.752+k*.25,1.85+r(-.067,.023),1.469),.062,.213,wood(),'larch',0,Z)
  block(-6.021,-2.04,-5.395,-1.18,scaffold)
  phase()
  F=identity
 }
 phase('base5')
 // Flooring individually cut to length, an open door and forged iron straps.
 box(0,-.056,0,7.374,.204,4.88,old,'larch',-1)
 for(let i=0;i<21;i++){
  let zz=-2.387+i*.234+.117,split=r(-2,2)
  box((split-3.612)/2,.071,zz,3.607+split,.072,.23,wood())
  box((split+3.612)/2,.071,zz,3.607-split,.072,.23,wood())
  for(const xx of [split-.035,split+.035])pole([xx,.102,zz],[xx,.112,zz],.021,coal,'iron',6)
 }
 phase()
 // Hold the door flat against the left wall, with clearance for the sill.
 const doorAxis=norm([1,0,.285])
 F=frame(plus([-.811,0,2.34],doorAxis,-.724),doorAxis,Y)
 for(let j=-3;j<=3;j++)box(.207*j,1.237,0,.203,2.19,.059,wood())
 for(let side of [-1,1]){
  for(let h of [.399,2.035]){
   box(0,h,.043*side,1.459,.142,.042,old)
   box(.16,h,.072*side,1.118,.047,.021,coal,'iron')
   for(let j=0;j<6;j++)pole([.622-.181*j,h,.077*side],[.622-.181*j,h,.098*side],.024,0x8a7561,'iron',7)
  }
  bar(F(-.644,.49,.05*side),F(.637,1.945,.05*side),.047,.127,old)
  pole([-.565,1.109,.06*side],[-.565,1.109,.147*side],.061,brass,'iron')
  pole([-.565,1.109,.155*side],[-.333,1.109,.155*side],.032,brass,'iron')
 }
 F=identity
 for(let i=0;i<5;i++){
  const [px,,pz]=plus([-.811,0,2.34],doorAxis,-.29*(i+.5))
  // The moving leaf has its own line. These keep planned routes off its rest.
  block(px-.166,pz-.128,px+.166,pz+.122,{get visible(){return leaves.planning&&inside.visible}})
 }
 for(let h of [.399,2.035]){
  pole([-.811,h-.086,2.336],[-.811,h+.086,2.336],.062,coal,'iron')
  box(-.811,h,2.377,.086,.103,.098,coal,'iron')
 }
 // Guide faces sit at Â±2.248. The stone and the wall plate remain behind them.
 for(let j=0;j<8;j++)for(const s of [-1,1]){
  const at=-3.341+.835*j
  box(at,3.152,s*2.332,.255,.996,.168,old)
  for(const k of [-1,1])box(at+.121*k,3.152,s*2.231,.026,.996,.034,coal,'iron')
  for(const k of [-1,1])for(const h of [2.709,3.585])pole([at+k*.121,h,s*2.23],[at+k*.121,h,s*2.2],.022,brass,'iron',8)
 }
 // The original king-post ties survive even before the ceiling joists are reset.
 for(let x of [-2.0885,1.2515]){
  box(x,3.142,0,.183,.243,5.22,old)
  box(x,4.287,0,.177,2.319,.188,wood())
  box(x,3.267,0,.203,.271,.212,coal,'iron')
  for(let s of [-1,1]){
   bar([x,3.32,0],[x,4.373,1.511*s],.148,.169,wood())
   bar([x,2.496,2.38*s],[x,3.19,1.669*s],.143,.133,old)
   for(let z of [.081,1.759,2.166])pole([x-.107,3.15,s*z],[x+.107,3.15,s*z],.045,brass,'iron')
   box(x,3.147,2.118*s,.194,.268,.072,coal,'iron')
  }
 }
 phase('hearth')
 // Iron stove over a fan of heat-darkened flagstone with inset amber firebox.
 block(-3.572,-2.383,-2.241,-1.055,stoveBounds)
 for(let j=-1;j<=1;j++)stone(hx+j*.44,.164,-1.742,.437,.125,1.283,slate())
 for(const a of [-1,1])for(const b of [-1,1])
   bar([hx+.429*a,.221,-1.721+.301*b],[hx+.369*a,.425,-1.721+.268*b],.097,.089,coal,'iron')
 box(hx,.729,-1.721,.914,.724,.683,coal,'iron')
 for(let i of [.415,1.076])box(hx,i,-1.721,1.024,.065,.773,0x585254,'iron')
 for(let i of [.499,.542,.591])box(hx,i,-1.372,.675,.024,.057,0x1c1715,'iron')
 box(hx,.812,-1.357,.737,.394,.062,0x161715,'iron')
 box(hx,.812,-1.317,.628,.298,.026,0x9c3e18,'glow')
 for(let j=0;j<34;j++){
  const xx=hx+r(-.289,.289),h=r(.022,.223)
  pole([xx,.68,-1.303],[xx+r(-.021,.021),.68+h,-1.306],r(.017,.047),pick([0xee5d22,0xffac30,0xffd477]),'glow',5)
 }
 for(let j=-3;j<=3;j++)box(hx+j*.083,.811,-1.269,.021,.32,.024,coal,'iron')
 box(hx+.364,.799,-1.26,.051,.127,.054,brass,'iron')
 pole([hx,1.084,hz],[hx,4.647,hz],.243,coal,'iron',14)
 for(const h of [1.137,1.81,2.662,3.53,4.144])pole([hx,h,hz],[hx,h+.069,hz],.27,0x605447,'iron',14)
 const shelfFeet=Array.from({length:5},()=>new T.Vector3())
 function pot(x,y,z,s,c,jar=-1){
  // Twelve sectors of ten quads and two cap triangles = 792 vertices.
  // The restoration rig takes pairs of jars directly from this buffer.
  const buf=batch('plain'),waist=.135+.009*Math.sin(x*31+z*6),neck=.094+.012*Math.cos(x*7+z*9)
  const pantry=jar>=0
  const mouth=[.072,.082,.098,.061,.094][jar],belly=[.132,.142,.13,.137,.126][jar]
  const shoulder=[.21,.182,.231,.177,.22][jar]
  if(pantry)shelfFeet[jar].set(x,z,s)
  // A rolled edge turns back inside the neck. The last ring is in shadow.
  const profile=pantry?[[.089,0],[.103,.017],[belly-.013,.065],[belly,shoulder-.046],
    [belly-.006,shoulder],[mouth,.26],[mouth+.013,.277],[mouth+.015,.298],
    [mouth+.005,.311],[mouth-.014,.306],[mouth-.015,.245]]:
    [[.092,0],[.106,.014],[.108,.031],[waist-.004,.093],[waist,.17],
    [waist-.011,.225],[neck,.262],[neck,.284],[neck+.018,.292],[neck+.014,.31],[neck-.005,.31]]
  const normals=[]
  buf.rounded.push([buf.p.length,normals])
  const ring=Array.from({length:12},(_,i)=>{
   const a=i*Math.PI/6,sn=Math.sin(a),cs=Math.cos(a)
   return profile.map(([rad,h],k)=>{
    const [r0,y0]=profile[Math.max(k-1,0)],[r1,y1]=profile[Math.min(k+1,10)]
    const p=[x+rad*s*sn,y+h*s,z+rad*s*cs],n=norm([sn*(y1-y0),r0-r1,cs*(y1-y0)])
    if(!pantry)return {p,n}
    const pool=.09*Math.sin(a*3+jar)+.065*Math.cos(a*5+jar*2+k*.84)
    const level=[.23,.71,1.06,1.39,1.68,.85,1.1,1.54,1.63,.89,.25][k]
    const color=tint(c,level*(1+pool))
    return {p,n,color}
   })
  })
  for(let i=0;i<12;i++){
   const a=ring[i],b=ring[(i+1)%12]
   for(let k=0;k<10;k++){
    if(pantry){
     // The clay foot and lip are left clear of the painted slip.
     const band=k>0&&k<5,span=[.96,.72,.48,.6,.84][jar]
     const v=j=>band?.008+.226*profile[j][1]/.31:.235
     for(const [point,u,h] of [[a[k],i,k],[b[k],i+1,k],[b[k+1],i+1,k+1],
          [a[k],i,k],[b[k+1],i+1,k+1],[a[k+1],i,k+1]]){
      buf.p.push(...point.p)
      buf.uv.push(-.009-span*u/12,v(h))
      buf.c.push(...(k===7||k===8?plus(mul(point.color,.43),tint(0xffdfac),k===7?.36:.73):point.color))
      normals.push(...point.n)
     }
     continue
    }
    const shade=k===0||k===7?tint(c,.48):k===1||k===8?tint(0xfce1aa,.76):tint(c,1.23)
    const v=j=>.006+.234*profile[j][1]/.31
    buf.face(a[k].p,b[k].p,b[k+1].p,a[k+1].p,shade,-.01-.08*i,v(k),-.08,v(k+1)-v(k))
    normals.push(...a[k].n,...b[k].n,...b[k+1].n,...a[k].n,...b[k+1].n,...a[k+1].n)
   }
   buf.tri([x,y,z],b[0].p,a[0].p,tint(c,.6),0,0,0,0,0,0)
   buf.tri([x,y+(pantry?.179:.28)*s,z],a[10].p,b[10].p,pantry?tint(c,.18):tint(0x2c190f),0,0,0,0,0,0)
   normals.push(0,-1,0,0,-1,0,0,-1,0,0,1,0,0,1,0,0,1,0)
  }
  // Retain the twelve UV seed draws of the six original cylinders.
  for(let i=0;i<12;i++)rand()
 }
 phase('hearthPot')
 pot(hx+.175,1.105,-1.566,1.212,0x9b5a38)
 pole([hx+.175,1.478,-1.566],[hx+.175,1.501,-1.566],.289,0x99633b,'iron',18)
 pole([hx+.175,1.499,-1.566],[hx+.175,1.538,-1.566],.062,coal,'iron')
 for(let k of [-1,1]){
   pole([hx+.175+.123*k,1.351,-1.566],[hx+.175+.207*k,1.391,-1.566],.038,brass,'iron')
   pole([hx+.175+.207*k,1.391,-1.566],[hx+.175+.136*k,1.43,-1.566],.037,brass,'iron')
 }
 phase('hearth')
 // Porcelain faces and a brass handrail at the stove.
 for(let k of [-1,1]){
  box(hx+k*.43,.74,-1.367,.048,.548,.052,0x917e60,'iron')
  pole([hx+k*.451,1.071,-1.34],[hx+k*.451,1.071,-1.222],.038,coal,'iron')
  for(let i=0;i<6;i++)pole([hx+k*.43,.49+.099*i,-1.355],[hx+k*.43,.49+.099*i,-1.332],.027,brass,'iron')
 }
 pole([hx-.492,1.071,-1.222],[hx+.492,1.071,-1.222],.036,brass,'iron',10)
 for(let i=0;i<5;i++){
  let xx=hx-.279+.139*i
  pole([xx,.225,-1.274],[xx,.252,-1.274],.081,0x514941,'plain',7)
 }
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
   const x=-2.116+i*.137+j*.067,y=.167+j*.123
   pole([x,y,-2.321],[x,y,-1.773],.134,wood())
   pole([x,y,-1.789],[x,y,-1.762],.122,pine)
 }
 block(-2.221,-2.383,-1.61,-1.702,stoveBounds)
 phase()
 function table(tx,tz,w,d,h,cot=false){
   const deck=h-.084,seat=deck-.079,half=w*.5-.093,run=cot?2.066:d
   const start=.1815
   for(const a of [-1,1])for(const b of [-1,1])
    box(tx+a*half,(start+seat)*.5,tz+b*(d*.5-.069),.094,seat-start,.087,wood())
   for(const a of [-1,1])box(tx,deck-.0395,tz+a*(d*.5-.068),2*half-.068,.079,.071,old)
   for(let j=0;j<4;j++)box(tx,h-.042,tz-run*.5+run*(j+.5)/4,w,.084,run*.25-.004,tint(pine,r(.68,.91)))
   for(const k of [-1,1]){
     const xx=tx+k*half
     box(xx,deck-.0395,tz,.068,.079,d-.01,old)
     for(const s of [-1,1]){
      const zz=tz+s*(d*.5-.069)
      box(xx,.14425,zz,.111,.0745,.103,old)
      pole([xx,deck-.0395,zz],[xx,deck-.0395,zz+s*.074],.029,brass,'iron')
     }
   }
   box(tx,deck-.0365,tz,2*half-.068,.073,.082,old)
 }
 table(1.512,-1.867,1.827,.803,.947)
 block(.586,-2.31,2.45,-1.39)
 table(1.314,-1.191,.656,.423,.527)
 block(.927,-1.425,1.724,-.925)
 phase('writing')
 box(1.77,.978,-1.82,.483,.061,.357,0x833f29,'plain')
 box(1.77,1.015,-1.82,.477,.057,.351,0xe2d1a9,'plain')
 box(1.77,1.046,-1.82,.487,.018,.354,0x833f29,'plain')
 box(1.77,1.058,-1.82,.381,.005,.251,0xd6c49d,'plain')
 for(let j=0;j<8;j++)box(1.774,1.062,-1.9+j*.022,.272*r(.43,1.18),.002,.005,0x54463a,'plain')
 pot(1.075,.947,-1.69,.676,0x9f6846)
 phase()
 // The desk's shallow drawer and two pigeonholes carry the surveyor's tools.
 box(1.515,.834,-1.478,1.507,.131,.064,0xb5794a)
 for(let x of [1.075,1.952]){
   pole([x,.831,-1.453],[x,.831,-1.408],.063,brass,'iron')
   pole([x,.831,-1.412],[x,.831,-1.397],.048,coal,'iron')
 }
 box(.846,1.028,-2.102,.43,.159,.227,wood())
 for(let j=0;j<5;j++){
   const x=.676+j*.084
   box(x,1.112,-2.102,.061,.017,.202,0x382019)
   const tilt=r(-.045,.046)
   const h=r(1.219,1.41)
   pole([x,1.098,-2.102],[x+tilt,h,-2.097],.019,pick([coal,pine,0x536e68,0xb65935]),'larch',7)
   pole([x+tilt,h,-2.097],[x+tilt,h+.017,-2.097],.017,brass,'iron',7)
 }
 phase('writing')
 // A folded survey of the two cabins, a brass ruler and a sharpened pencil.
 box(1.458,.951,-1.91,.534,.011,.459,0xe1c994,'plain',-1)
 for(let [xx,zz] of [[1.292,-1.998],[1.442,-1.829]]){
   for(let s of [-1,1]){
    box(xx,.958,zz+.052*s,.135,.002,.004,0x613d2b,'plain')
    box(xx+.068*s,.958,zz,.004,.002,.109,0x613d2b,'plain')
   }
   box(xx+.029,.958,zz,.003,.002,.107,0x613d2b,'plain')
   box(xx,.958,zz,.133,.002,.003,0x613d2b,'plain')
 }
 box(1.401,.964,-2.097,.371,.011,.035,brass,'iron')
 for(let j=0;j<17;j++)box(1.224+.021*j,.97,-2.089,.001,.002,j%4===0?.017:.009,coal,'plain')
 pole([1.16,.955,-1.527],[1.481,.955,-1.538],.015,0x993c2f,'larch',6)
 pole([1.481,.955,-1.538],[1.493,.955,-1.538],.011,coal,'plain',5)
 // Old turned mug, with a loop handle.
 for(let i=0;i<9;i++){
   const pt=j=>[.992-.058*Math.sin(j*Math.PI/9),1.044+.056*Math.cos(j*Math.PI/9),-1.69]
   pole(pt(i),pt(i+1),.022,0x9f6846,'plain',6)
 }
 phase()
 function candle(x,y,z){
  pole([x,y,z],[x,y+.036,z],.148,brass,'iron',12)
  pole([x,y+.032,z],[x,y+.218,z],.067,0xebca93,'plain')
  pole([x,y+.219,z],[x+.009,y+.259,z],.029,0xffaf41,'glow',6)
  pole([x+.009,y+.254,z],[x,y+.286,z],.014,0xfff2a2,'glow',6)
 }
 function lantern(x,y,z){
   for(let [a,b,w] of [[0,.042,.19],[.042,.066,.222],[.278,.297,.197],[.297,.322,.158],[.322,.357,.103],[.357,.366,.127]])
    pole([x,y+a,z],[x,y+b,z],w,a===.042||a===.357?brass:coal,'iron',14)
   pole([x,y+.062,z],[x,y+.282,z],.125,0xffc058,'glow',12)
   for(let s of [-1,1]){
    for(let j of [-1,1])pole([x+.063*s,y+.055,z+j*.062],[x+.061*s,y+.284,z+j*.061],.015,brass,'iron')
    pole([x+.097*s,y+.294,z],[x+.096*s,y+.39,z],.013,coal,'iron')
    pole([x+.096*s,y+.39,z],[x+.035*s,y+.448,z],.012,coal,'iron')
   }
   pole([x-.036,y+.448,z],[x+.036,y+.448,z],.016,coal,'iron')
 }
 lantern(2.193,.947,-1.871)
 // The original furnished save has a fixed pantry here. First arrival
 // reserves that bay for the spice cupboard fitted by the player.
 phase('oldPantry')
 if(A){
 for(let h of [1.277,1.906]){
   box(-1.572,h,-2.176,1.461,.073,.407,pine)
   for(let x of [-2.151,-1.018]){
    bar([x,h-.253,-2.381],[x,h-.024,-2.031],.066,.069,old)
    pole([x,h,-2.015],[x,h,-1.951],.032,coal,'iron')
   }
 }
 for(let j=0;j<4;j++){
   let x=-2.095+j*.341+(A?0:.049*Math.sin(j*4)),s=r(.71,1.069)*(A?1:.86+.22*Math.sin(j*1.27))
   pot(x,1.313,-2.164,s,pick(A?[0xba7445,0x76664c,0x536644,0xa9604e]:[0x35676b,0x82705a,0x618493,0x287780]))
   pole([x,1.313+s*.308,-2.164],[x,1.33+s*.308,-2.164],s*.251,pine,'larch',14)
   pole([x,1.33+s*.308,-2.164],[x,1.365+s*.308,-2.164],s*.065,wood())
   box(x,1.313+.15*s,-2.164+.137*s,.138*s,.062,.018,0xe2c087,'plain')
   for(let k=0;k<3;k++)box(x,1.313+.15*s+(k-1)*.012,-2.15+.137*s,.081*s,.005,.011,0x8e7458,'plain')
 }
 for(let j=0;j<8;j++){
   const x=-2.177+j*.085,h=r(.199,.316)
   box(x,1.942+h/2,-2.197,.078,h,.205,pick([0x994d32,0x514539,0x626447,0x3b534e]),'plain')
   for(let yy of [.047,h-.055])box(x,1.942+yy,-2.092,.071,.014,.009,0xc59f64,'plain')
 }
 for(let k=0;k<3;k++)pole([-1.231,1.943+k*.073,-2.175],[-1.231,2.016+k*.073,-2.175],.292,0xc79963,'plain',20)
 candle(-.979,1.943,-2.179)
 }else{
  // Keep downstream joinery, herb and flower UV seeds stable in old saves.
  for(let i=0;i<210;i++)rand()
 }
 phase('pickedHerbs')
 // Sprigs of thyme, yarrow and mountain savory, suspended from the rear wall.
 if(A){
 pole([.812,2.654,-2.134],[2.89,2.654,-2.134],.042,old)
 for(let x of [.867,2.808])pole([x,2.654,-2.126],[x,2.654,-2.416],.046,coal,'iron')
 for(let x of [1.057,1.436,1.864,2.33,2.667]){
  const yy=r(2.31,2.46),z=-2.143
  for(let j=0;j<7;j++){
   const xx=x+r(-.109,.109),zz=z+r(-.076,.076),y=yy+r(-.072,.052)
   const stem=pick([0x6a6a35,0x637349,0x827940,0x688050])
   pole([x,2.626,z],[xx,y,zz],.009,stem,'plain',4)
   for(let i=0;i<3;i++){
    const d=[r(-.065,.065),-.065,r(-.05,.05)]
    blade([xx,y+.03*i,zz],d,norm(cross(Z,d)),Z,r(.013,.023),tint(stem,r(.86,1.23)))
   }
   if(rand()<.56)pole([xx,y-.032,zz],[xx,y-.062,zz],.027,pick([0xe8d1a0,0xac7334,0x89678f]),'plain',6)
  }
  pole([x,2.588,z],[x,2.674,z],.042,pine)
 }
 }
 // Rough-sawn cot fitted to the cottage's short wall.
 phase('home',1)
 table(2.981,.656,1.054,2.189,.407,true)
 block(2.423,-.516,3.562,1.796,{get visible(){return present>=1}})
 for(let j of [-1,1])box(2.981,.50825,.656+1.067*j,1.062,.3705,.068,old)
 // Rounded caps, turned corner pegs and a narrow inset band above the wool.
 // Keep them with the end boards, after the trestle and slat slices.
 const cotSeed=seed
 for(const end of [-1,1]){
  const z=.656+1.067*end
  box(2.981,.709,z,1.076,.031,.084,oak)
  box(2.981,.681,z+.034*end,.964,.009,.006,pine)
  for(const side of [-1,1]){
   const x=2.981+.51*side
   for(const [h,d] of [[.643,.073],[.718,.087],[.739,.069],[.756,.055]])
    pole([x,h,z],[x,h+(h===.643?.08:.021),z],d,h===.739?pine:oak,'larch',12)
  }
 }
 seed=cotSeed
 // Quilted ticking and a loose, piped pillow. Surfaces run from side to
 // side and over the end of the cushion, with small puckers near each seam.
 const fabric=batch('ticking')
 function clothGrid(buf,cols,rows,shape,shade,uv=(u,v)=>[u,v]){
  const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},
   (_,i)=>({p:shape(i/cols,j/rows),uv:uv(i/cols,j/rows)})))
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=grid[j][i],b=grid[j+1][i],c=grid[j+1][i+1],d=grid[j][i+1]
   const col=shade((i+.5)/cols,(j+.5)/rows)
   // The two sewn faces must not share a diagonal inside a corner.
   if((i===cols-1&&j===0)||(i===0&&j===rows-1)){
    buf.tri(a.p,b.p,d.p,col,...a.uv,...b.uv,...d.uv)
    buf.tri(b.p,c.p,d.p,col,...b.uv,...c.uv,...d.uv)
    continue
   }
   buf.tri(a.p,b.p,c.p,col,...a.uv,...b.uv,...c.uv)
   buf.tri(a.p,c.p,d.p,col,...a.uv,...c.uv,...d.uv)
  }
 }
 // Mattress sections are rounded where the fabric turns down over the frame.
 const rounded=t=>Math.abs(t)<1e-8?0:Math.sign(t)*Math.abs(t)**.42
 function ticking(u,v){
  const a=Math.PI*(u*2-1),x=rounded(Math.sin(a)),y=rounded(Math.cos(a))
  return [2.981+x*.507,.507+y*.1,.656+(v-.5)*2.028]
 }
 clothGrid(fabric,24,18,ticking,u=>tint(0xf7dfc2,.79+.21*Math.cos(6.28*(u-.5))))
 for(const end of [0,1]){
  const center=[2.981,.507,.656+(end-.5)*2.028]
  for(let i=0;i<24;i++){
   const a=ticking((i+end)/24,end),b=ticking((i+1-end)/24,end)
   fabric.tri(center,a,b,tint(0xf7dfc2,.82),.5,.5,(a[0]-2.981)*.95+.5,(a[1]-.507)*4+.5,(b[0]-2.981)*.95+.5,(b[1]-.507)*4+.5)
  }
 }
 for(const side of [-1,1]){
  clothGrid(fabric,28,16,(u,v)=>{
   const x=2*u-1,z=2*v-1
   const edge=(1-x*x)*(1-z*z),lift=Math.max(0,edge)**.46
   const gathers=(Math.sin(42*x+z*1.44)+Math.sin(23*z+x*2.6))*(1-lift)*.008
   return [2.978+x*(.393+.017*z*z)+.014*z,
    .607+(.069-.009*z+gathers)*(1-lift)+lift*(side===1?.157:0),
    -.129+z*(.197+.014*x*x)-.008*x]
  },u=>{
   const b=Math.abs(u-.5)
   return tint(b>.357&&b<.390?(A?0xbd6042:0x58807d):0xfff1d9,side>0?1:.73)
  },(u,v)=>[u*.68,v*.42])
 }
 // The woven wool lies over the ticking and turns down in a quarter circle.
 // Continue the warp through the bend and into the folds of the hanging hem.
 const cover=batch(A?'madder':'bracken')
 function drape(u,v){
  const dx=(u-.5)*1.577,side=Math.sign(dx),a=Math.abs(dx)
  const t=Math.max(0,a-.447),angle=Math.min(Math.PI/2,t/.09)
  const hang=Math.max(0,t-.09*Math.PI/2),fall=hang/.2
  const wave=.015*Math.sin(24*v+dx*3)+.009*Math.sin(54*v-2.7*dx)
  const shift=.008*Math.cos(dx*12)+.009*Math.sin(dx*6)
  const fold=.028*Math.exp(-(((v-.055)/.055)**2))+.013*Math.exp(-(((v-.11)/.014)**2))
  const x=side*(Math.min(.447,a)+Math.sin(angle)*.09+fall*(.014+wave))
  const support=.507+.1*Math.pow(1-Math.pow(Math.min(.447,a)/.507,2/.42),.21)
  const y=support+.002+.003*(1+Math.sin(8*dx+17*v))+.002*Math.cos(10*v-17*dx)
    +fold-.09*(1-Math.cos(angle))-hang+.031*fall*Math.sin(8*v+side)
  const z=.121+1.538*v+shift+fall*(.024*Math.sin(10*v)-.014)
  return [2.981+x,y,z]
 }
 clothGrid(cover,34,44,drape,(u,v)=>tint(0xfffafa,1-.12*Math.abs(2*u-1)-.22*Math.exp(-(((v-.126)/.011)**2))))
 // Rolled welt on the exposed ends of the blanket.
 for(const end of [0,1]){
  clothGrid(cover,34,5,(u,t)=>{
   const p=drape(u,end),angle=t*Math.PI
   p[2]+=(end?1:-1)*.009*Math.sin(angle)
   p[1]-=.009*(1-Math.cos(angle))
   return p
  },()=>tint(0xffebd9),(u,v)=>[u,.002+v*.009])
 }
 // Preserve the deterministic random stream of the furniture after the bed.
 for(let j=0;j<34;j++)rand()
 phase('home',2)
 for(let j=-1;j<=1;j++)box(.42,.12+j*.001,.319,2.581,.021,1.701-.072*(j+1),j===0?0xcf974e:0x753c2a,'plain',-1)
 for(let k of [-1,1])for(let j=0;j<26;j++)box(.4+1.308*k,.136,-.474+j*.063,.125,.017,.021,0xd7b077,'plain')
 for(let k of [-1,1])for(let j=-3;j<=3;j++){
  const cx=.4+.298*j
  bar([cx-.145,.135,.31],[cx,.135,.31+.537*k],.023,.011,0xdda755,'plain',-1)
  bar([cx+.145,.135,.31],[cx,.135,.31+.537*k],.023,.011,0xdda755,'plain',-1)
 }
 phase('home',3)
 for(let h of [1.57,2.11]){
   box(1.907,h,-2.205,1.95,.064,.358,pine)
   for(let z of [1.167,2.639])bar([z,h-.226,-2.369],[z,h-.022,-2.099],.071,.064,wood())
 }
 phase('home',4)
 const glazes=A?[0x557871,0xb46b45,0x556583,0xb99455,0x688466]:
   [0xb75e46,0x438184,0xc09049,0x55709b,0xa65c3a]
 for(let i=0;i<5;i++){
  const size=r(.54,.938)
  pot(1.209+i*.348,1.604,-2.189,size,tint(glazes[i],r(.95,1.14)),i)
 }
 if(A){
 for(let j=0;j<5;j++){
  const buf=batch('plain'),first=buf.p.length/3,x=1.226+j*.072,h=.315+.032*Math.sin(4.31*j)
  box(x,2.143+h*.5,-2.181,.066,h,.213,pick([0x9b4633,0x584f42,0x7d7356]),'plain')
  for(let i=first;i<buf.p.length/3;i++){
   buf.uv[2*i]=-.49-(buf.p[i*3]-x)*14
   buf.uv[2*i+1]=.258+(buf.p[i*3+1]-2.143)/h*.234
  }
 }
 candle(2.053,2.142,-2.161)
 }else root.userData.dryingRack=bakeDryingRack({batch,pole,blade,r,tint})
 phase('home',5)
 // Fireplace surround and utensils
 box(hx,1.644,-2.183,1.212,.099,.272,old)
 for(let i=0;i<3;i++){
   const xx=-2.275+i*.117
   pole([xx,.202,-1.557],[xx-.051,1.112,-1.975],.027,coal,'iron')
   pole([xx-.04,1.027,-1.939],[xx-.052,1.183,-2.011],.048,pine)
   box(xx,.253,-1.544,.081,.16,.047,coal,'iron')
 }
 phase()
 phase('home',6)
 table(-3.146,.73,.651,1.725,.638)
 phase()
 block(-3.496,-.176,-2.766,1.611,{get visible(){return present>=6}})
 // RepoussÃ© copperware at the hearth.
 pole([-3.375,2.026,-.826],[-3.375,2.026,.674],.036,coal,'iron')
 for(let z of [-.81,.651])pole([-3.635,2.026,z],[-3.371,2.026,z],.043,coal,'iron')
 for(let j=0;j<3;j++){
  const z=-.544+.473*j,h=1.542+.091*j,w=[.463,.371,.259][j]
   if(!A){
    // Hang onions, garlic and peppers to dry in B's old pantry.
    const linen=0xd5b980
    pole([-3.374,2.06,z],[-3.374,1.48,z],.016,linen,'plain',7)
    for(let k=0;k<7;k++){
      const b=k*2.4+j,x=-3.374+.052*Math.cos(b),u=z+.052*Math.sin(b),y=1.98-.065*k
      const color=[0xb77132,0xe5cfac,0xad3215][j]
      const at=(d,off=0)=>F(x+off,y+d,u+off*.76)
      const size=j===2?.052:.095+.017*Math.cos(7*k)
      pole([-3.374,y+.047,z],[x,y,u],.012,0x758040,'plain',6)
      clothGrid(batch('plain'),10,9,(f,t)=>{
        const a=f*Math.PI*2,d=size*.52*(.044+Math.sin(Math.PI*t)**.69)*(j===2?1.1-.85*t:1)
        return F(x+d*Math.cos(a)+.023*t*t,y+.007-(j===2?.16:.09)*t,u+d*Math.sin(a))
      },(f,t)=>tint(color,.85+.22*Math.cos(f*Math.PI*8)-.16*t))
    }
    for(const direction of [-1,1])pole([-3.374,2.03,z],[-3.351,1.947,z+.08*direction],.012,linen,'plain')
    continue
   }
  pole([-3.376,2.054,z],[-3.376,h,z],.041,coal,'iron')
  pole([-3.433,h,z],[-3.335,h,z],w,[0xaf582f,0xc68851,0x8b654a][j],'iron',28)
  pole([-3.342,h,z],[-3.334,h,z],w*1.018,0xf2c984,'iron',28)
  pole([-3.335,h,z],[-3.317,h,z],w*.83,[0x99481e,0xb46d37,0x795441][j],'iron',28)
  pole([-3.317,h,z],[-3.311,h,z],w*.39,0x713722,'iron',19)
 }
 phase('home',6)
 for(let i=0;i<4;i++)pot(-3.222,.639,.149+i*.369,r(.612,1.211),0xa45831)
 phase('home',7)
 for(let i of [-1,1]){
  // Window box and its four recessed pegs travel as one piece. The open
  // trough receives the same compacted soil during and after planting.
  const x=i*2.38,boxSeed=seed
  box(x,.987,3.242,1.224,.025,.25,old)
  box(x,1.077,3.13,1.224,.155,.026,oak)
  for(const side of [-1,1]){
   box(x+.597*side,1.077,3.242,.03,.155,.198,oak)
   const y=1.077+.039*side
   box(x,y,3.354,1.224,.076,.026,side>0?pine:0xb47e51)
   for(const k of [-1,1])pole([x+.597*k,y,3.348],[x+.597*k,y,3.37],.015,old,'larch',8)
  }
  seed=boxSeed;rand();rand()
  for(let k of [-1,1])box(i*2.38+.44*k,.928,3.0965,.079,.093,.576,old)
 }
 phase('home',8)
 for(const side of [-1,1])fillWindowBox(batch('loam'),side,tint)
 // Mixed clumps of Alpine daisies and geraniums, with low trailing leaves.
 // Each blade has a raised midrib and a pair of differently lit surfaces.
 function blade(o,dir,across,lift,width,col,petal=false,ivy=false){
  const foliage=batch('botany')
  const points=(u,v,h)=>plus(plus(plus(o,dir,u),across,v*width),lift,h*width)
  const p=points(.49,0,petal?.25:.16)
  const half=petal?[[.18,.4,.08],[.44,.86,.07],[.67,1,.17],[.87,.81,.36],[.98,.41,.51]]:
    ivy?[[.015,.58,.08],[.18,.91,.03],[.35,.73,-.04],[.54,1,-.13],[.65,.42,-.18]]:
    [[.14,.54,.07],[.31,.91,.06],[.49,.99,.03],[.71,.72,-.08],[.88,.35,-.24]]
  const ring=[[0,0,0],...half,[1,0,petal?.46:-.43],...half.map(([u,v,h])=>[u*.975,-v,h-.045]).reverse()]
  const uv=([u,v])=>[-.49-.475*v,(petal?.757:.507)+.234*u]
  const rim=ring.map(v=>points(...v))
  // Smooth the fan inside this blade only. Petals sharing a stem keep
  // separate normals even where they meet at the base of the cup.
  const planted=track==='home'&&step===8
  const faces=planted&&rim.map((q,i)=>norm(cross(minus(q,p),minus(rim[(i+1)%rim.length],p))))
  const axis=planted&&norm(faces.reduce((a,b)=>plus(a,b)))
  const smooth=planted&&faces.map((n,i)=>norm(plus(n,faces[(i+faces.length-1)%faces.length])))
  const normals=[],offset=foliage.p.length
  for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length
   const light=planted?(petal?1.16:1.42):(i<ring.length/2?1.33:1.14)*(petal?1.02:1.08)
   foliage.tri(rim[i],rim[j],p,tint(col,light),...uv(ring[i]),...uv(ring[j]),...uv([.49,0]))
   if(planted)normals.push(...smooth[i],...smooth[j],...axis)
  }
  if(planted)foliage.rounded.push([offset,normals])
 }
 // Use the former centre pole's two UV draws for radius and pollen colour.
 function heart(tip,u,v,normal,size,fold){
  const buf=batch('botany'),radius=size*r(.195,.263),gold=tint(0xffc64b,r(.99,1.32))
  const at=frame(tip,u,v,normal),height=size*(.295+.085*fold)
  const ring=(scale,h)=>Array.from({length:12},(_,i)=>{
   const a=i*Math.PI/6,x=Math.cos(a)*scale,y=Math.sin(a)*scale
   return [at(x*radius,y*radius,h),-(29+x*23)/512,(405+y*17)/512]
  })
  const base=ring(1,0),top=ring(.82,height*.82),center=at(0,0,height)
  const side=tint(gold,.79)
  for(let i=0;i<12;i++){
   const j=(i+1)%12,[a,s,t]=base[i],[b,q,w]=base[j],[c,f,g]=top[j],[d,h,k]=top[i]
   buf.tri(a,b,c,side,s,t,q,w,f,g)
   buf.tri(a,c,d,side,s,t,f,g,h,k)
   buf.tri(d,c,center,gold,h,k,f,g,-29/512,405/512)
  }
 }
 const boxes=[]
 for(let side of [-1,1]){
  const planted=batch('botany'),from=planted.p.length/3
  const greens=[0x567a36,0x779849,0x37592f,0x749152,0x4e763b,0x8c9c49]
  const flowers=A?[0xe74b34,0xff9672,0xffe4bb,0xe25035,0xf5aa3d]:[0xedbd58,0xfff5dc,0xb4ace5,0x9994d3,0xffefd2]
  for(let j=0;j<34;j++){
   const x=2.38*side-.544+1.088*(j+.5)/34,base=[x,1.119,r(3.195,3.325)]
   const tip=[x+r(-.079,.079),r(1.249,1.478),r(3.208,3.446)]
   const span=minus(tip,base)
   pole(base,tip,r(.006,.011),pick(greens),'botany',5)
   for(let k=0;k<5;k++){
    const theta=r(0,6.28),a=Math.sin(theta),b=Math.cos(theta)
    const p=plus(base,span,r(.1,.23)+.135*k)
    const len=r(.065,.13)
    blade(p,[a*len,r(.01,.088),b*len],[b,0,-a],Y,r(.021,.045),pick(greens))
   }
   if(j%4===0)continue
   // Sunward open faces alternate with nodding, still cupped flowers.
   const turn=j*2.39996+side*1.7+(A?0:1.1),fold=(.5+.5*Math.sin(turn))**2
   const normal=norm([r(-.67,.67)+.28*Math.cos(turn),r(.12,1)+.39*Math.sin(turn*1.7),r(.52,1)])
   const u=norm(cross(Y,normal)),v=cross(normal,u)
   const dye=tint(flowers[Math.floor(j/3)%flowers.length]),size=r(.039,.067)
   const hue=plus(dye,minus(tint(A?0xffc49d:0xd4c8ff),dye),.075+.073*Math.sin(turn*1.4))
   const petals=j%3?(j%2?7:5):11
   for(let k=0;k<petals;k++){
    const a=k*2*Math.PI/petals+j
    const radial=plus(mul(u,Math.cos(a)),v,Math.sin(a))
    const length=size*r(.89,1.12)*(1-.33*fold)
    blade(tip,plus(mul(radial,length),normal,r(-.009,.015)+size*(.56*fold-.065)),cross(normal,radial),normal,
     size*(petals===5?.58:petals===7?.43:.273)*(1-.27*fold),tint(hue,r(.83,1.16)),true)
   }
   heart(tip,u,v,normal,size,fold)
  }
  for(let j=0;j<14;j++){
   const p=[2.38*side+r(-.56,.56),1.165,3.335]
   const q=[p[0]+r(-.09,.09),r(.938,1.119),3.403]
   const rootSeed=seed
   pole([p[0]-.013,1.122,3.299],p,.008,0x597436,'botany',5)
   const crest=[p[0]+.008,1.164,3.378]
   pole(p,crest,.009,0x597436,'botany',5)
   seed=rootSeed
   pole(crest,q,.009,0x597436,'botany',5)
   for(let k=0;k<5;k++){
    const a=plus(crest,minus(q,crest),.13+k*.2),d=k%2?1:-1
    const dir=[d*r(.038,.071),r(-.064,.023),r(.024,.065)]
    blade(a,dir,norm(cross(Z,dir)),Z,r(.022,.038),pick(greens),false,true)
   }
  }
  // Heather, fir twigs, primroses and pelargoniums take turns in the place of
  // the plants above. Whichever is shorter ends in grains of dust below the soil.
  const kinds=[0,1,2,3].map(k=>windowBox(k,side,A).toNonIndexed().attributes),least=planted.p.length/3-from,most=Math.max(least,...kinds.map(a=>a.position.count))
  for(let i=least;i<most;i+=3)planted.tri([2.38*side,1.1,3.24],[2.38*side+4e-5,1.1,3.24],[2.38*side,1.1,3.24004],[0,0,0],0,0,0,0,0,0)
  boxes.push({from,most,kinds})
 }
 phase()


 // Static fittings share the house batches, independent of movable work pieces.
 furnish({A,phase,box,pole,bar,blade,batch,tint,clothGrid})


 // What grows on the ruins has a chance of its own. skip() spends the draws of
 // the plants that stood here before, so every later stone keeps its place.
 const skip=n=>{while(n--)rand()},luck=chanceOf(A?71:93),tufts=[]
 function plant(b,type='botany'){
  const {position:p,color:c,normal:n,uv}=b.geometry().toNonIndexed().attributes,buf=batch(type),offset=buf.p.length
  for(let i=0;i<p.array.length;i++){buf.p.push(p.array[i]);buf.c.push(c.array[i])}
  for(let i=0;i<p.count*2;i++)buf.uv.push(uv?uv.array[i]:0)
  buf.rounded.push([offset,n.array])
  return [track+'/'+type,offset/9,p.count/3]
 }
 const grow=paint=>{const b=bed();paint(b);return plant(b)}
 // A mat of moss on a stone and, on most, one plant that roots in it.
 const kinds=['houseleek','stonecrop','fescue','thyme','saxifrage'],away=(a,b)=>minus(F(...a),F(...b))
 let sown=A?0:2
 function crown(x,top,z,w){
  const front=z+.26,back=z-.26,box=[F(x-w/2,top-.2,back),F(x+w/2,top,front)],mat=bed(),shoots=bed()
  moss(mat,shoots,(u,h,v)=>F(x+u,top+h,v),w,front,back,luck)
  const range=[plant(mat,'schist'),plant(shoots)]
  if(luck()<.8){
   const kind=kinds[sown++%5],side=luck()<.6,hang=kind==='thyme',u=luck(-.3,.3)*w,v=hang?front-.03:side?front-luck(.05,.12):luck(back+.12,front-.12)
   range.push(grow(b=>alpine[kind](b,F(x+u,top+.012,v),hang?away([0,1,.25],[0,0,0]):Y,luck(1,1.4)*{houseleek:1.7,stonecrop:1.8,fescue:1.1,thyme:1.45,saxifrage:1.8}[kind],luck)))
  }
  tufts.push({box,range})
 }
 // Spleenwort sits in the joints of the face, out of the sun.
 const joint=(x,y,z)=>grow(b=>alpine.spleenwort(b,F(x,y,z-.006),away([0,.75,1],[0,0,0]),luck(1.1,1.6),luck))
 // Mark the actual walls on the ground. Later masonry reuses the corner bonds
 // and bed joints above, so every stone survives the handover to pointing.
 F=identity
 for(let face=0;face<4;face++){
  F=walls[face]
  const edge=face<2?4:2.8
  phase('siteRuins')
  for(let xx=-edge+.18;xx<edge;){
   const w=r(.26,.61),cx=xx+w*.5
   if(face||Math.abs(cx)>1.03){
    const crest=.34+.22*Math.cos(cx*2+face+Number(A))+.15*Math.sin(cx*4)
    for(let row=0;row<Math.max(.025,crest)*4.7;row++){
     const h=.155+.042*Math.sin(cx*3+row)
     const deep=r(-.321,-.125),x=cx+.033*row,y=row*.161+.046
     stone(x,y,deep,w-.018,h,.52,tint(rock(),row?.74:.55))
     if(row&&luck()<.2)joint(x+w*luck(-.42,.42),y-h/2,deep+.26)
     if(row+1>=crest*4.7){skip(43);dressed++;crown(x,y+h/2,deep,w-.018)}
    }
    if(rand()<.72)stone(cx,.032,r(.27,.75),w*.68,.153,.309,tint(rock(),.8))
   }
   xx+=w
  }
  phase('siteStakes')
  for(const s of [-1,1]){
   const cx=(edge+.16)*s
   pole([cx,-.12,.16],[cx,1.061,.16],.067,oak)
   pole([cx,1.06,.16],[cx,1.09,.16],.066,fresh)
   for(let j=0;j<4;j++)pole([cx,.72+.016*j,.16],[cx,.732+.016*j,.16],.081,j===1?0x993f1a:0xd8b983)
   box(cx,.96,.16,.07,.071,.071,0xa54124,'plain')
  }
  pole([-edge-.16,.756,.16],[edge+.16,.756,.16],.012,0xeeb970,'plain',6)
  phase('siteTrench')
  box(0,.006,-.216,2*edge,.029,.78,0x49392c,'schist')
  for(let j=0;j<2;j++){
   const m=j?.15:-.59
   box(0,.061,m,edge*2,.13,.028,wood())
   for(let k=-2;k<=2;k++)box(k*.37*edge,.092,m+(j?.043:-.043),.05,.22,.047,oak)
  }
  for(let i=0;i<84;i++)stone(r(-edge,edge),r(.018,.06),r(-.52,.078),r(.056,.164),r(.04,.099),.126,tint(slate(),r(.59,1.04)))
  // The bedding cord passes just above each freshly seated corner. Mark the
  // two bearing points in chalk so the next course can straddle the joint.
  phase('siteBearing')
  pole([-edge-.16,.327,.16],[edge+.16,.327,.16],.014,0xf5cb82,'plain',6)
  if(face<2)for(const sign of [-1,1]){
   const x=(edge-.36)*sign
   for(const offset of [-.16,.16]){
    box(x+offset,.304,-.207,.029,.008,.387,0xeedeb0,'plain')
    box(x+offset,.234,.045,.029,.141,.009,0xeedeb0,'plain')
   }
  }
  phase('siteGuides')
  for(let s of [-1,1]){
   const xx=s*(edge-.43)
   box(xx,.937,.061,.074,1.94,.064,pine)
   for(let j=0;j<7;j++)box(xx,.56+.19*j,.094,.058,.016,.007,0x732f20,'plain')
  }
  pole([-edge+.43,1.13,.101],[edge-.43,1.13,.101],.011,0xd2b581,'plain',6)
 }
 F=identity
 // A scatter below the broken gable traces the direction the roof fell.
 // Keep the middle and the old threshold open to walkers.
 if(state?.farm){
  phase('siteRemains')
  const flank=A?-1:1
  F=walls[1]
  for(let row=0;row<6;row++){
   const count=[7,7,6,5,3,2][row]
   for(let j=0;j<count;j++){
    const cx=flank*(3.69-.46*j-.18*(row%2))
    const h=.187
    const deep=r(-.245,-.185),w=r(.417,.49)
    stone(cx,.096+h*row,deep,w,h-.01,.53,tint(rock(),r(.75,1.23)))
    if(row&&luck()<.16)joint(cx+w*luck(-.45,.45),.096+h*row-h/2,deep+.265)
    if(j===count-1||row===5){skip(27);dressed++;crown(cx,.185+h*row,deep,w)}
   }
  }
  for(let i=0;i<42;i++){
   const a=r(-1.21,1.24),reach=r(.24,1.81),u=a+r(-.41,.41)
   const x=flank*(-2.32+Math.sin(a)*reach),z=-2.29+Math.cos(a)*reach
   F=frame([x,.018,z],[Math.cos(u),0,Math.sin(u)],Y)
   const scale=r(.141,.438)
   stone(0,.14*scale,0,scale,scale*r(.34,.69),scale*.82,tint(rock(),r(.76,1.24)))
  }
  F=identity
  for(let i=0;i<3;i++){
   const start=[flank*(-3.32+.61*i),.311-.072*i,-1.83]
   const end=[flank*r(-.53,.65),.093+.04*i,.54-i*.547]
   const length=minus(end,start)
   bar(start,end,.158,.173,tint(old,r(.89,1.25)))
   for(let j=-1;j<=1;j++){
    const p=plus(end,[.047*j,.032*j,0])
    bar(p,plus(p,length,r(.024,.081)),.031,.027,j?old:pine)
   }
   for(let t of [.17,.68]){
    const p=plus(start,length,t)
    bar(plus(p,[-.126,.062,.083]),plus(p,[.194,.093,-.092]),.11,.045,grey)
   }
  }
  // Small colonies of sorrel grow in the disturbed earth beside the timbers.
  for(let j=0;j<64;j++){
   const x=r(-3.45,3.45),z=r(-2.29,2.227)
   if(Math.abs(x)<1.03&&z>-.4)continue
   const at=[x,.011,z],size=r(.131,.343)
   skip(j%3?21:23)
   grow(b=>alpine.sorrel(b,at,Y,.75+size*2.1,luck,j%3===0))
  }
 }
 // The workshop inherits an iron leg vise, a rack of long chisels, and a
 // plane alongside its original carpenter's wall. Keep the front aisle open.
 if(!A){
  phase('shop')
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const xx=hx+sx*.517,zz=-1.7+sz*.281
   box(xx,.497,zz,.1,.8,.11,old)
   box(xx,.297,-1.7,.074,.121,.674,oak)
  }
  for(let i=0;i<4;i++)box(hx,.934,-2.005+.207*i,1.28,.104,.204,tint(oak,1.18+.13*i))
  box(hx,.851,-1.31,1.28,.146,.071,old)
  for(let i=0;i<9;i++)pole([hx+.118*i-.484,.974,-1.457],[hx+.118*i-.484,.988,-1.457],.029,coal,'iron',8)
  box(hx-.31,.677,-1.179,.212,.609,.083,oak)
  pole([hx-.31,.781,-1.414],[hx-.31,.781,-1.106],.079,coal,'iron',12)
  pole([hx-.31,.781,-1.126],[hx-.31,.781,-1.086],.125,brass,'iron',12)
  pole([hx-.439,.664,-1.062],[hx-.157,.923,-1.062],.031,old)
  for(const [a,h] of [[-.439,.664],[-.157,.923]])pole([hx+a,h-.022,-1.062],[hx+a,h+.022,-1.062],.057,brass,'iron')
  for(const h of [1.217,1.484])box(hx,h,-2.187,1.211,.063,.124,old)
  for(let j=0;j<8;j++){
   const xx=hx-.525+.143*j
   const end=1.525+r(.144,.319)
   box(xx,1.338,-2.116,.037,.43,.011,0x989990,'iron')
   pole([xx,1.507,-2.116],[xx,1.568,-2.116],.052,brass,'iron')
   pole([xx,1.568,-2.116],[xx,end,-2.116],.062,j%2?oak:pine)
  }
  box(hx+.159,1.028,-1.753,.346,.085,.126,old)
  bar([hx+.139,1.064,-1.75],[hx+.204,1.168,-1.75],.102,.021,0x605855,'iron')
  pole([hx+.045,1.048,-1.75],[hx+.045,1.127,-1.75],.058,pine)
  for(let j=0;j<9;j++){
   const xx=3.48-j*.07
   bar([xx,.017,3.12+j*.031],[xx-.09,1.33+j*.113,2.904],.059,.116,j%2?old:oak)
  }
  block(2.879,2.83,3.64,3.47,{get visible(){return inside.visible&&!!state?.farm}})
 }
 phase()

 // Bake broad indirect occlusion and narrow foot contact in cabin coordinates.
 // A small common map makes room shadows a single texture fetch per pixel.
 const sw=384,sh=256,shadowPixels=new Uint8Array(sw*sh).fill(255)
 function contact(cx,cz,w,d,fade,opacity){
  const left=Math.max(0,Math.floor((cx-w-fade+4)*sw/8))
  const right=Math.min(sw,Math.ceil((cx+w+fade+4)*sw/8))
  const top=Math.max(0,Math.floor((cz-d-fade+2.8)*sh/5.6))
  const bottom=Math.min(sh,Math.ceil((cz+d+fade+2.8)*sh/5.6))
  for(let i=left;i<right;i++)for(let j=top;j<bottom;j++){
   const dx=Math.max(0,Math.abs((i+.5)*8/sw-4-cx)-w)
   const dz=Math.max(0,Math.abs((j+.5)*5.6/sh-2.8-cz)-d)
   const t=Math.min(1,Math.hypot(dx,dz)/fade)
   shadowPixels[j*sw+i]*=1-opacity*(1-t*t*(3-2*t))
  }
 }
 contact(0,-2.52,3.96,.172,.389,.68)
 contact(-1.561,2.52,.869,.172,.389,.58)
 contact(2.359,2.52,1.541,.172,.389,.61)
 for(let s of [-1,1])contact(s*3.798,0,.241,2.55,.35,.71)
 contact(-2.871,-1.737,.406,.349,.451,.74)
 contact(-1.932,-2.033,.187,.231,.214,.72)
 contact(-1.53,2.132,.726,.143,.182,.58)
 const softFeet=[[1.512,-1.867,1.827,.803],[1.314,-1.191,.656,.423],[2.981,.656,1.054,2.189],[-3.146,.73,.651,1.725]]
 for(let [cx,cz,w,d] of softFeet){
   contact(cx,cz,.39*w,.41*d,.384,.502)
   for(let a of [-1,1])for(let b of [-1,1]){
    const px=cx+a*(w*.5-.093),pz=cz+b*(d*.5-.069)
    contact(px,pz,.05,.05,.079,.76)
    contact(px,pz,.055,.055,.22,.357)
   }
 }
 const aoMap=new T.DataTexture(shadowPixels,sw,sh,T.RedFormat)
 aoMap.minFilter=aoMap.magFilter=T.LinearFilter
 aoMap.needsUpdate=true
 const snow={value:0},stocked={value:0},roofless={value:0},skin=root.userData.skin={value:1},relief={value:null},casaTop={value:4.254+.197*(7+extra)+.02}
 // The stove door and the desk lantern move these two pools of light.
 const hearth=root.userData.hearth={value:1},reading=root.userData.reading={value:new T.Vector4(2.16,1.28,-1.78,1)}
 const allMats={}
 const tracks=[],assembly=[]
 function snowcoat(mat){
   // Local coordinates avoid snow under the eaves and on indoor objects.
   const baseShader=mat.onBeforeCompile;mat.userData.casaRoom=true
   mat.onBeforeCompile=shader=>{
    baseShader.call(mat,shader)
    shader.uniforms.casaSnow=snow
    if(mat.userData.casaSurface){
     shader.uniforms.casaRain=mat.userData.casaSurface.wet
     shader.uniforms.troughFilm=mat.userData.casaSurface.runoff
    }
    shader.uniforms.casaOcclusion={value:aoMap}
    shader.uniforms.casaSkin=skin;shader.uniforms.casaRelief=relief;shader.uniforms.casaTop=casaTop
    shader.uniforms.shelfFeet={value:shelfFeet}
    shader.uniforms.shelfStocked=stocked
    shader.uniforms.casaBare=roofless
    shader.uniforms.hearthLevel=hearth;shader.uniforms.readingLamp=reading
    shader.vertexShader='varying vec3 vCasaP; varying vec3 vCasaN;uniform float casaSkin,casaTop;\n#ifdef CASA_STONE\nvarying float vThin,vBack;\n#endif\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nvCasaN=normal;'+thinVertex)
    shader.fragmentShader=thinHead+'uniform vec3 shelfFeet[5]; uniform float shelfStocked,hearthLevel; uniform vec4 readingLamp; varying vec3 vCasaP; varying vec3 vCasaN; uniform float casaSnow,casaRain,casaBare; uniform vec3 troughFilm; uniform sampler2D casaOcclusion;\n'+shader.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>'+thinSunlight).replace('#include <color_fragment>', `
     #if defined(CASA_STONE) || defined(CASA_LARCH)
     vec2 facade=abs(vCasaP.xz)-vec2(4.,2.8);
     float outside=smoothstep(-.115,-.025,max(facade.x,facade.y));
     float crest=vCasaP.y+abs(vCasaP.z)*.687;
     float faceRain=outside*(1.-.85*smoothstep(2.38,3.35,vCasaP.y));
     float reach=max(faceRain,max(smoothstep(5.735,5.87,crest),smoothstep(.18,.55,max(facade.x,facade.y))));
     float grainCasa=sampledDiffuseColor.g;
     float sheet=0.,relief=0.,crosscut=0.;
     #ifdef CASA_STONE
       sheet=step(3.,vMapUv.x)*(1.-vThin)*step(-.5,vBack);
       // Recover neutral stone from the baked lichen tint under cover.
       float lichen=smoothstep(.011,.088,sampledDiffuseColor.g-sampledDiffuseColor.r);
       float colony=mix(.99*outside*(1.-smoothstep(.71,2.12,vCasaP.y)),.45,sheet);
       float mineral=dot(sampledDiffuseColor.rgb,vec3(.23,.62,.15))+.14*lichen;
       vec3 fines=texture2D(map,vMapUv.yx*2.93).rgb;
       float grit=fines.r;
       vec3 chalk=vec3(mineral)*(.86+.25*grit);
       chalk*=mix(vec3(1.),vec3(.82,.915,1.065),sheet);
       diffuseColor.rgb=mix(chalk,sampledDiffuseColor.rgb,colony*lichen);
       if(sheet>.5){
         // Irregular laminated breaks with a light shoulder and dark recess.
         float bed=vMapUv.y*19.+vMapUv.x*2.7+.76*grainCasa+.25*grit;
         float band=fract(bed),fade=1.-smoothstep(.21,.74,fwidth(bed));
         relief=(smoothstep(.52,.83,band)-smoothstep(.83,1.,band)-.24)*fade;
         // Measure the uphill distance in the undeformed roof frame.
         // The weathering follows a stone from trestle to finished roof.
         float plane=dot(vec2(vCasaP.y-5.52,-abs(vCasaP.z)),vec2(.687,1.))/1.21327;
         float depthToLap=abs(fract(1.247-plane/.2544+.036*grit)-.5);
         float sheltered=(1.-smoothstep(.075,.3,depthToLap))*
           (1.-smoothstep(.12,.61,fwidth(plane)*3.93));
         float spore=lichen+.81*smoothstep(.021,.103,fines.g-fines.r);
         float mottled=smoothstep(.28,.91,spore+.31*sheltered+.45*(grit-.49));
         float readable=1.-smoothstep(3.5,15.,length(vViewPosition));
         float moss=mottled*(.28+.44*sheltered)*(.38+.62*readable);
         vec3 sage=vec3(.76,.81,.372)*(.55+.41*grit+.17*grainCasa);
         diffuseColor.rgb=mix(diffuseColor.rgb,sage,moss);
         diffuseColor.rgb*=(1.+.39*relief)*(.9+.23*grit-.19*sheltered);
       }else{
         ${thinColour}
         // Rain throws soil at the lowest courses, damp climbs a little
         // further, and moss keeps to the ledges that stay wet.
         float ragged=.11*sin(vCasaP.x*2.9+vCasaP.z*2.3)+.05*sin(vCasaP.x*10.7+vCasaP.z*13.1)+.2*(grit-.42);
         float splash=outside*(1.-smoothstep(.06,.56,vCasaP.y+ragged));
         float dampCasa=outside*(1.-smoothstep(.0,.30,vCasaP.y+.6*ragged));
         float cushion=outside*(1.-smoothstep(.22,1.05,vCasaP.y+1.9*ragged))*smoothstep(.12,.62,vCasaN.y*.75+.55*grainCasa+ragged);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.315,.19)*(.45+.9*grit)*(.6+.8*mineral),.58*splash);
         diffuseColor.rgb*=1.-.36*dampCasa;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.47,.13)*(.35+.95*grit),.62*cushion);
       }
     #else
       if(vMapUv.x<0.){
         crosscut=1.;
         float age=floor((-vMapUv.x-3.)*.5);
         vec2 radial=vMapUv+vec2(4.+age*2.,0.);
         float tilt=age*.97+.21;
         vec2 plane=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*radial;
         float radius=length(plane*vec2(1.08,.92))+.0011*(grainCasa-.42);
         float cycle=radius*(113.+23.*sin(age*4.3))+.32*sin(radius*78.)+.22*sin(dot(plane,vec2(85.,53.)))+.12*grainCasa;
         float contrast=1.-smoothstep(.28,1.02,fwidth(cycle));
         float latewood=pow(.5+.5*cos(6.2831853*cycle),3.);
         float spoke=abs(plane.y+.51*plane.x+.003*grainCasa+.0013*sin(plane.x*127.));
         float check=(1.-smoothstep(.0003,.0017+fwidth(spoke),spoke))*smoothstep(.012,.053,radius);
         float saw=plane.x*419.+.28*grainCasa;
         float score=(1.-smoothstep(.26,.79,fwidth(saw)))*sin(6.283*saw);
         diffuseColor.rgb=vec3(.81,.757,.672)*(.83+.24*grainCasa+contrast*(.134-.443*latewood)-.053*score)*(1.-.65*check);
       }else{
         // Scattered knots and fine drying checks, aligned to each rail.
         vec2 grid=vMapUv*vec2(3.7,13.2);
         vec2 cell=floor(grid);
         vec2 seedWood=fract(sin(vec2(dot(cell,vec2(12.79,51.37)),dot(cell,vec2(41.73,16.21))))*7154.);
         vec2 p=fract(grid)-.19-.62*seedWood;
         float eye=length(p*vec2(1.,.68)+vec2(0.,p.x*.28*seedWood.y))*(6.+8.*seedWood.x);
         float knot=(1.-smoothstep(.32,1.14,eye))*smoothstep(.64,.78,seedWood.y);
         float shake=abs(p.y+.014*sin(22.*p.x)+.044*(grainCasa-.54)+p.x*.134);
         float splitWood=(1.-smoothstep(.002,.011+fwidth(grid.y),shake))*(1.-smoothstep(.04,.19,abs(p.x)));
         float wear=smoothstep(.57,.94,grainCasa);
         diffuseColor.rgb*=vec3(1.,1.+wear*.037,1.+wear*.135)*(1.-.64*splitWood-knot*(.43+.12*cos(eye*18.)));
       }
     #endif
     float lip=smoothstep(3.48,3.56,abs(vCasaP.z))*(1.-smoothstep(3.33,3.43,vCasaP.y));
     float film=casaRain*max(reach,lip)*(.46+.54*smoothstep(.13,.78,grainCasa));
     ${thinWet}
     #endif
     #include <color_fragment>
     #ifdef CASA_LARCH
       float silvering=max(smoothstep(4.15,4.49,abs(vCasaP.x)),.68*outside*(1.-smoothstep(1.6,2.8,vCasaP.y)));
       float ash=dot(diffuseColor.rgb,vec3(.24,.58,.18));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.06,1.,.89)*ash,.51*silvering);
     #endif
     if(shelfStocked>.5 && abs(vCasaP.y-1.602)<.004 && vCasaN.y>.94 && vCasaP.z< -2.){
       for(int i=0;i<5;i++){
         float d=distance(vCasaP.xz,shelfFeet[i].xy)/shelfFeet[i].z;
         diffuseColor.rgb*=mix(.18,1.,smoothstep(.074,.165,d));
       }
     }
     if(vCasaP.y < .45 && abs(vCasaP.x)<3.68 && abs(vCasaP.z)<2.46){
       vec2 locCasa=vCasaP.xz/vec2(8.,5.6)+vec2(.5);
       float footOcclusion=texture2D(casaOcclusion,locCasa).r;
       diffuseColor.rgb*=mix(max(.125,footOcclusion),1.,smoothstep(.115,.448,vCasaP.y));
     }
     float revealEdge=smoothstep(.072,.411,vCasaP.y);
     diffuseColor.rgb*=mix(.51+.49*abs(vCasaN.y),1.,revealEdge);
     // Soft bounce from the side window and the candle on the inner sill.
     vec3 inset=vCasaP-vec3(3.54,1.32,.157);
     float daylight=1.-smoothstep(.12,1.96,length(inset*vec3(.96,1.,.85)));
     float wick=1.-smoothstep(.08,.89,length(inset));
     float indoors=1.-smoothstep(3.51,3.83,vCasaP.x);
     diffuseColor.rgb+=diffuseColor.rgb*indoors*(daylight*vec3(.23,.25,.27)+wick*wick*vec3(1.3,.48,.11));
     if(vCasaP.y>.89 && vCasaP.y<1.008 && vCasaP.z< -1.44 && vCasaP.x>.56){
       float bookDist=length(max(abs(vCasaP.xz-vec2(1.77,-1.82))-vec2(.215,.162),vec2(0.)));
       float lampDist=distance(vCasaP.xz,vec2(2.193,-1.871));
       float mugDist=distance(vCasaP.xz,vec2(1.075,-1.69));
       float deskAO=min(smoothstep(.0,.119,bookDist),smoothstep(.07,.185,min(lampDist,mugDist)));
       diffuseColor.rgb*=mix(.42,1.,max(deskAO,smoothstep(.951,1.008,vCasaP.y)));
     }
     float ridge = vCasaP.y + abs(vCasaP.z)*.687;
     float exposed = max(smoothstep(5.69,5.82,ridge),max(smoothstep(4.10,4.32,abs(vCasaP.x)),smoothstep(3.12,3.45,abs(vCasaP.z))));
     // Old walls without a roof are snowed on all along their tops.
     exposed=max(exposed,casaBare);
     float settle = smoothstep(.18,.74,vCasaN.y)*exposed;
     float drift=sin(vCasaP.x*3.8+sin(4.7*vCasaP.z))*.14+sin(7.2*vCasaP.z+vCasaP.x*.8)*.116;
     // The first flakes stay on cold slates before they stay on grass. They
     // catch in the joints and on the rough faces and close from there. The
     // slates look out longest where the wind draws across them.
     float lying=.46+1.25*drift+.95*(diffuseColor.r-.30)+.1*sin(vCasaP.x*23.+7.*sin(vCasaP.z*9.));
     float depth = max(.26*smoothstep(.01,.3,casaSnow),smoothstep(-.12,.13,casaSnow*1.42-lying))*smoothstep(.07,.2,casaSnow);
     settle=mix(settle,exposed*smoothstep(-.28,.8,vCasaN.y+drift),.51);
     // A deep fall also closes the joints and hides the lower edges of the slates.
     settle=mix(settle,smoothstep(-.75,.0,vCasaN.y),.85*smoothstep(.5,1.,casaSnow)*step(5.69,ridge)*step(ridge,6.2)*step(abs(vCasaP.x),4.34));
     ${thinSnow}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.835,.895,.953)*(0.92+0.15*diffuseColor.r),settle*depth);
    `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
     #if defined(CASA_STONE) || defined(CASA_LARCH)
       #ifdef CASA_STONE
         normal=normalize(mix(normal,nonPerturbedNormal,.43*sheet)+tbn[1]*relief*.19);
         roughnessFactor=mix(.974,.568+grainCasa*.15+.11*lichen,sheet);
         ${thinNormal}
       #else
         normal=normalize(mix(normal,nonPerturbedNormal,.89*crosscut));
         roughnessFactor=.89-.16*grainCasa+.09*crosscut;
       #endif
       float glance=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       float wetFilm=film*(1.-settle*depth);
       #ifdef CASA_LARCH
        if(troughFilm.z>0. && abs(vCasaP.y+.012*vCasaP.x-3.24)<.046 && vCasaN.y>.42){
         float u=vCasaP.x-troughFilm.x;
         float w=abs(vCasaP.z-3.603);
         vec2 wickUV=vec2(u*.61,(vCasaP.z-3.603)*6.7);
         float wick=texture2D(map,wickUV+vec2(.34,.71)).r;
         float edge=.045+.042*(wick-.43)+.018*(grainCasa-.51)+.019*(1.-smoothstep(.0,.13,abs(u)));
         float trail=smoothstep(-.052,-.017,u)*(1.-smoothstep(troughFilm.y-.033,troughFilm.y+.005,u));
         float coat=troughFilm.z*trail*(1.-smoothstep(edge-.006,edge+.006,w));
         wetFilm=max(wetFilm,coat*.79);
         roughnessFactor=mix(roughnessFactor,.27+.14*wick,coat);
         diffuseColor.rgb*=1.-.51*coat;
         float rim=1.-smoothstep(.001,.004,abs(w-edge*.85));
         float roll=1.-smoothstep(.003,.017,abs(u-troughFilm.y+.013));
         float reflection=coat*(.084*glance+.19*rim*wick+.48*roll);
         totalEmissiveRadiance+=vec3(.54,.80,1.)*reflection;
        }
       #endif
       diffuseColor.rgb*=1.-wetFilm*(.43+.16*sheet);
       roughnessFactor=mix(roughnessFactor,.17+.15*(1.-sheet),wetFilm);
       totalEmissiveRadiance+=vec3(.074,.097,.123)*wetFilm*glance*glance*(.57+.43*sheet);
     #endif
     // Low indirect light from the iron range and table lamp, masked
     // by the inner wall faces. The exterior stays cool at moonrise.
     vec2 margin=abs(vCasaP.xz)-vec2(3.61,2.43);
     float room=(1.-smoothstep(.0,.20,max(margin.x,margin.y)))*(1.-smoothstep(2.57,3.46,vCasaP.y));
     float stoveBounce=1.-smoothstep(.28,3.47,length(vCasaP-vec3(-2.81,.87,-1.19)));
     float readingGlow=1.-smoothstep(.10,2.87,length(vCasaP-readingLamp.xyz));
     // Years of smoke on the stones above the stove.
     float smoked=room*(1.-smoothstep(.12,1.05,length((vCasaP-vec3(-2.88,2.02,-2.45))*vec3(.9,.5,1.5))+.13*sin(vCasaP.x*9.+vCasaP.y*5.)));
     diffuseColor.rgb*=1.-.5*smoked*step(-2.52,vCasaP.z)*step(vCasaP.z,-1.95);
     totalEmissiveRadiance+=room*diffuseColor.rgb*(vec3(.35,.127,.041)*stoveBounce*hearthLevel+vec3(.29,.159,.063)*readingGlow*readingLamp.w);
     #if defined(USE_MAP) && defined(CASA_PLAIN)
     if(vMapUv.y<.25 && vCasaP.y>1.604 && vCasaP.y<1.91 &&
        vCasaP.z< -2.045 && vCasaP.z> -2.33 && vCasaP.x>.99 && vCasaP.x<2.77){
       float glaze=fract((vCasaP.x-1.)*1.42);
       roughnessFactor=.21+.14*glaze;
       // A narrow reflection of the bright side window on the glazed shoulder.
       vec3 ray=reflect(-normalize(vViewPosition),normal);
       vec2 pane=(ray.xy-vec2(.68,.37))*vec2(8.,3.9);
       float glint=max(0.,1.-dot(pane,pane))*smoothstep(.12,.58,ray.z);
       totalEmissiveRadiance+=vec3(.39,.42,.44)*glint*glint;
     }
     #endif
    `)
   }
   return mat
 }
 for(const [key,b] of Object.entries(all)){
  const [track,label]=key.split('/')
  const mat=allMats[label]??=(label==='glow'||label==='glass'?material(label):snowcoat(material(label)))
  const temporary=track==='scaffold'
  const early=/^base|^site|^hearth|^shop|^writing|^oldPantry|^pickedHerbs/.test(track)
  const mesh=b.finish(temporary?scaffold:root,mat,(track.startsWith('site')?'Site ':'')+id+key)
  if(!temporary)assembly.push([track,mesh])
  if(early)continue
  if(label==='glass')mesh.castShadow=false
  if(track&&!temporary)mesh.userData.sections=b.steps
  if(track==='roof')mesh.userData.courses=b.steps
  if(track&&!temporary)tracks.push([track,b.steps,mesh.geometry])
 }
 const thin=thinWalls(root,{id,material:allMats.schist,flue:[hx,hz,.36,4.05,casaTop.value-.02]})
 root.userData.thin=thin;relief.value=thin.relief
 // Keep both bounce volumes within the walls. The glass and door
 // openings carry their own outward glow at dusk.
 const fire=new T.PointLight(0xff7a32,1.65,1.42,1.74)
 fire.position.set(hx+.325,.826,-1.005);root.add(fire)
 const lamp=new T.PointLight(0xffb456,1.5,1.31,1.73)
 lamp.position.set(2.191,1.285,-1.448);root.add(lamp)
 // arrivalStones.js lifts a crown stone together with what grows on it.
 root.userData.tufts=tufts.map(({box:[a,b],range})=>({box:new T.Box3().setFromPoints([new T.Vector3(...a),new T.Vector3(...b)]),range:range.map(([key,first,n])=>[assembly.find(([,m])=>m.name==='Site '+id+key)[1],first,n])}))
 // Which planting stands in the window boxes. Colours, folds and texture
 // coordinates change with it, so the bed stays one draw.
 const planting=assembly.find(([k,m])=>k==='home'&&m.name.endsWith('/botany'))[1]
 for(const bed of boxes){
  const {position,color,normal,uv}=planting.geometry.attributes,cut=a=>a.array.slice(bed.from*a.itemSize,(bed.from+bed.most)*a.itemSize)
  bed.kinds=bed.kinds.map(a=>{
   const p=cut(position),c=new Float32Array(p.length),n=new Float32Array(p.length),u=new Float32Array(bed.most*2)
   for(let i=0,o=Math.sign(p[0]);i<p.length;i+=3){p[i]=2.38*o+(i%9===3?4e-5:0);p[i+1]=1.1;p[i+2]=3.24+(i%9===6?4e-5:0)}
   p.set(a.position.array);c.set(a.color.array);n.set(a.normal.array);for(let i=0;i<u.length;i+=2){u[i]=1;u[i+1]=.5}
   return [p,c,n,u]
  })
 }
 let bloom=-1
 function season(k){
  if(k===bloom)return
  bloom=k
  const {position,color,normal,uv}=planting.geometry.attributes,whole=planting.geometry.userData.whole
  for(const {from,kinds} of boxes){
   [position,color,normal,uv].forEach((a,i)=>{a.array.set(kinds[k][i],from*a.itemSize);a.addUpdateRange(from*a.itemSize,kinds[k][i].length);a.needsUpdate=true})
   whole?.set(kinds[k][0],from*3)
  }
 }
 const rainClip=id==='B'?workshopSpout(root,state):null
 let present=0
 function update(progression={},snowAmount=0,night=0){
   present=Math.round((progression.home||0)*8)
   if(state?.day!=null)season(Math.floor((state.day%32)/8+.5)%4)
   stocked.value=present>=4?1:0
   snow.value=Math.max(0,Math.min(1,snowAmount))
   const stage=level(),built=stage===8;roofless.value=stage<2?1:0
   const hot=built&&stoveHere()
   for(const [key,obj] of assembly){
    if(key.startsWith('base'))obj.visible=stage>=+key.at(-1)
    else if(key==='siteRuins'||key==='siteRemains')obj.visible=stage<2
    else if(key==='siteTrench')obj.visible=stage>=2&&stage<5
    else if(key==='siteBearing')obj.visible=stage===3
    else if(key==='siteStakes')obj.visible=stage>0&&stage<8
    else if(key==='siteGuides')obj.visible=stage>=4&&stage<7
    else if(key==='hearth'||key==='hearthPot')obj.visible=hot
    else if(key==='oldPantry')obj.visible=built&&!state?.farm
    else if(key==='pickedHerbs')obj.visible=built&&(!state?.farm||state.farm.herbs>=2)
    else if(key==='shop')obj.visible=built&&!!state?.farm
    else obj.visible=built
   }
   rainClip?.(built,progression.gutter);thin.show(stage,hot)
   scaffold.visible=built&&!['beam','roof','wall','gutter','home'].every(k=>progression[k]>=1)
   for(const [name,cuts,geo] of tracks){
    const reached=Math.round(8*Math.max(0,Math.min(1,progression[name==='creels'?'beam':name]||0)))
    geo.setDrawRange(0,cuts[reached]??geo.attributes.position.count)
   }
   // What burns in the room behind it lights the pane. See roomlight.js.
   allMats.glass.emissive.set(0xe99542).multiplyScalar(.012)
   fire.intensity=fire.userData.full=hot?3.45+night*1.38:0;lamp.intensity=lamp.userData.full=built?2.62+night*1.65:0
 }
 update()
 return update
}
