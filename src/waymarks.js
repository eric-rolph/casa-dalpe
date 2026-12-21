import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground,trail} from './landscape.js'

// The same seven stopping places are printed on the hand map and in the wood.
export const landmarks=[
 [1,'La Sella','The saddle','Find the break in the beeches just beyond the overlook.'],
 [3,'I Faggi','The beeches','Look downhill from the wood stack, past two old beeches.'],
 [5,'Le Rocce','Split rock','A split boulder marks the high turn above the clearing.'],
 [7,'Il Gomito','The elbow','The trail turns back on itself beneath the larches.'],
 [9,'Il Rivo','The gully','Follow the shallow cut toward the lower pasture.'],
 [11,'Il Prato','The meadow','The meadow opens to the stone houses here.'],
 [13,'Le Baite','The cabins','Look for the pair of chimneys through the trees.']
]
export const station=i=>landmarks[Math.max(0,Math.min(6,Math.round(((i+.57)*12.24/14-1)/2)))]
export function cairns({scene,block}){
 const lichen=new T.TextureLoader().load('./assets/mossy_rock_diff_1k.jpg')
 lichen.wrapS=lichen.wrapT=T.RepeatWrapping;lichen.anisotropy=4;lichen.colorSpace=T.SRGBColorSpace
 const V=(...v)=>new T.Vector3(...v), group=new T.Group()
 group.name='Sentiero dei Faggi';scene.add(group)
 const boards=[],rocks=[]
 function rod(A,B,r1,r2,color,steps=8){
  const d=B.clone().sub(A),geo=new T.CylinderGeometry(r2,r1,d.length(),steps)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
  geo.translate(...A.clone().lerp(B,.5).toArray());colors(geo.toNonIndexed(),color,boards)
 }
 function colors(geo,base,bin){
  const rgb=[],pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i)
   const c=new T.Color(base).multiplyScalar(.84+.13*Math.sin(114*x+39*z)+.09*Math.cos(y*9+7*z))
   rgb.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));bin.push(geo)
 }
 function stone(x,y,z,w,h,a,c){
  const g=new T.DodecahedronGeometry(1,1),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i),t=p.getZ(i),s=1+.11*Math.sin(7*u+t+a*5)+.04*Math.cos(11*t-v)
   p.setXYZ(i,u*w*s,v*h*s+.18*u*h*s,t*w*s*.89)
  }
  g.rotateY(a);g.translate(x,y,z);g.computeVertexNormals()
  colors(g,c,rocks)
  // Soil at the foot of the split stones. Sample at each displaced
  // vertex to keep the stain level with the bank beneath it.
  const tone=g.attributes.color
  for(let i=0;i<p.count;i++){
   const d=p.getY(i)-ground(p.getX(i),p.getZ(i))
   const soil=T.MathUtils.smoothstep(d,.006,.23)
   tone.setXYZ(i,tone.getX(i)*(.63+.37*soil),tone.getY(i)*(.52+.48*soil),tone.getZ(i)*(.36+.64*soil))
  }
 }
 const atlas=document.createElement('canvas')
 atlas.width=1024;atlas.height=2048
 const q=atlas.getContext('2d')
 let seed=1763
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const positions=[]
 for(const [k,[j,name]] of landmarks.entries()){
  const [xx,zz]=trail[j],prev=trail[j-1],next=trail[j+1]
  const angle=Math.atan2(next[0]-prev[0],next[1]-prev[1])
  const side=[1,1,1,-1,1,-1,1][k]
  const x=xx+Math.cos(angle)*side*(j===1?1.56:1.04),z=zz-Math.sin(angle)*side*(j===1?1.56:1.04),y=ground(x,z)
  const point=h=>V(x+.026*h,y+h,z-.012*h)
  block(x-.071,z-.071,x+.071,z+.071)
  rod(point(-.16),point(1.26),.072,.052,0x875530)
  for(const [h,c] of [[.75,0xa73119],[.815,0xfff3d1],[.88,0xa73119]])rod(point(h),point(h+.066),.067,.066,c)
  for(let n=0;n<6;n++){
   const b=n*1.047,w=.085+.079*rand(),u=x+.13*Math.cos(b),v=z+.13*Math.sin(b)
   stone(u,ground(u,v)+.02,v,w,w*.62,b,n%2?0x8a7960:0x777366)
  }
  if(j===5){
   for(const d of [-1,1]){
    const u=x+.31*d,v=z+1.13
    stone(u,ground(u,v)+.32,v,.56,.84+.14*d,d*.77,d<0?0x777670:0x908270)
    block(u-.45,v-.42,u+.45,v+.42)
   }
  }
  positions.push([point(1.099),angle])
  q.save();q.translate(0,256*k)
  q.fillStyle='#663a20';q.fillRect(0,0,1024,256)
  for(let n=0;n<750;n++){
   const t=rand()*256
   q.fillStyle=rand()<.5?'#ffe6a323':'#21110831'
   q.fillRect(rand()*1150-270,t,rand()*520,rand()*3)
  }
  q.fillStyle='#faf0d2';q.fillRect(28,28,177,200)
  q.fillStyle='#ad3321';q.fillRect(28,28,177,50);q.fillRect(28,178,177,50)
  q.font='bold 88px Georgia';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#372c22';q.fillText('0'+(k+1),116,132)
  // Leave the route number and corners clear and give the name as much
  // of the sign face as possible. Dark cut edges stay visible under fog.
  q.font='bold 157px Georgia';q.lineJoin='round';q.lineWidth=11
  q.strokeStyle='#361f12';q.strokeText(name,604,139,699)
  q.fillStyle='#fff8db';q.fillText(name,604,131,699)
  q.fillStyle='#ffde9a70';q.fillRect(0,0,1024,7)
  q.fillStyle='#301a11a0';q.fillRect(0,249,1024,7)
  for(const u of [234,980])for(const v of [41,215]){
   q.fillStyle='#382016';q.beginPath();q.arc(u,v,10,0,Math.PI*2);q.fill()
   q.fillStyle='#b6a590';q.beginPath();q.arc(u-2,v-3,6,0,Math.PI*2);q.fill()
  }
  q.restore()
 }
 const paint=new T.CanvasTexture(atlas);paint.colorSpace=T.SRGBColorSpace;paint.anisotropy=8
 const panels=[]
 positions.forEach(([p,a],k)=>{
  for(const sign of [-1,1]){
  const g=new T.BoxGeometry(.865,.227,.05).toNonIndexed(),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++){
   // The inner faces are unlettered even when seen around the other board.
   const label=sign===1?i>=24&&i<30:i>=30
   uv.setXY(i,label?uv.getX(i):.981,1-(k+.992-.984*uv.getY(i))/8)
  }
  g.translate(0,0,.068*sign);g.rotateY(a);g.translate(p.x,p.y,p.z);panels.push(g)
  }
 })
 for(const [list,options] of [[boards,{vertexColors:true}],[rocks,{vertexColors:true}],[panels,{map:paint,emissive:0xffe3c4,emissiveMap:paint,emissiveIntensity:.23}]]){
  const geo=mergeGeometries(list),m=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:.85,...options}))
  if(list===rocks){
   const material=m.material
   material.customProgramCacheKey=()=>'alpe/split-rock'
   material.onBeforeCompile=shader=>{
    shader.uniforms.bedding={value:lichen}
    const io='varying vec3 wallPoint,wallNormal;\n'
    shader.vertexShader=io+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     wallPoint=position;
     wallNormal=normal;
    `)
    shader.fragmentShader=io+'uniform sampler2D bedding;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 w=pow(abs(normalize(wallNormal)),vec3(3.));
     w/=max(.001,w.x+w.y+w.z);
     vec3 p=wallPoint*.71;
     p.y+=.28*p.x-.17*p.z;
     vec3 rock=texture2D(bedding,p.zy).rgb*w.x+
               texture2D(bedding,p.xz).rgb*w.y+
               texture2D(bedding,p.xy).rgb*w.z;
     vec3 fine=texture2D(bedding,p.zy*3.75).rgb*w.x+
               texture2D(bedding,p.xz*3.75).rgb*w.y+
               texture2D(bedding,p.xy*3.75).rgb*w.z;
     float fleck=smoothstep(.245,.42,rock.g*.74+fine.g*.56);
     float seam=abs(sin(p.y*22.+p.x*2.3+.75*rock.r+.27*fine.g));
     float cleft=1.-smoothstep(.03,.10+fwidth(seam),seam);
     vec3 mineral=clamp(rock*4.2+fine*1.52,.12,2.28);
     diffuseColor.rgb*=mineral*mix(vec3(.77,.89,1.06),vec3(1.06,1.14,.67),fleck)*(1.-cleft*.33);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,.65,fleck);
    `)
   }
  }
  group.add(m);m.castShadow=m.receiveShadow=true
  for(const g of list)g.dispose()
 }
}
