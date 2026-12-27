import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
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
  // Broken faces with worn edges. Round enough for snow and light to lie on.
  let g=new T.IcosahedronGeometry(1,w>.3?13:3);g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g,1e-4)
  const p=g.attributes.position,cuts=Array.from({length:w>.3?11:7},(_,k)=>{const b=a*3+k*2.399,e=1-2*((k*.618+a*.37)%1+1)%1*.9;return [Math.cos(b)*Math.sqrt(Math.max(0,1-e*e)),e,Math.sin(b)*Math.sqrt(Math.max(0,1-e*e)),.74+.17*Math.abs(Math.sin(k*5.1+a*7))]})
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i),t=p.getZ(i),s=1+.11*Math.sin(7*u+t+a*5)+.04*Math.cos(11*t-v)
   let X=u*s,Y=v*s,Z=t*s
   for(const [A,B,C,k] of cuts){const over=X*A+Y*B+Z*C-k;if(over>0){const e=over*.86;X-=A*e;Y-=B*e;Z-=C*e}}
   const chip=.014*Math.sin(9*u+13*v+a)*Math.sin(15*t-7*v)+.006*Math.sin(31*u+23*t)*Math.sin(29*v+a)
   X+=u*chip;Y+=v*chip;Z+=t*chip
   p.setXYZ(i,X*w*1.06,Y*h*1.06+.18*X*h,Z*w*.95)
  }
  g.rotateY(a);g.translate(x,y,z);g.computeVertexNormals();g=g.toNonIndexed()
  colors(g,c,rocks)
  // Soil at the foot of the split stones. Sample at each displaced
  // vertex to keep the stain level with the bank beneath it.
  const tone=g.attributes.color,q=g.attributes.position
  for(let i=0;i<q.count;i++){
   const d=q.getY(i)-ground(q.getX(i),q.getZ(i))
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
  // A peeled larch pole: grey on the weather side, checked, never quite round.
  {
   const A=point(-.16),B=point(1.262),d=B.clone().sub(A),n=14,m=11,geo=new T.CylinderGeometry(.052,.069,d.length(),n,m),p=geo.attributes.position,rgb=[],ink=new T.Color(),turn=k*1.9
   for(let i=0;i<p.count;i++){
    const px=p.getX(i),py=p.getY(i),pz=p.getZ(i),a=Math.atan2(pz,px),r=Math.hypot(px,pz)>.02?1+.05*Math.sin(a*3+turn+py*2.1)+.03*Math.sin(a*5-py*5+k)+.025*Math.sin(py*13+a):1
    p.setXYZ(i,px*r+.006*Math.sin(py*4+k),py-(Math.abs(py)>d.length()/2-.001?.012*Math.cos(a+turn)*Math.sign(py):0),pz*r+.005*Math.cos(py*5+k))
   }
   geo.computeVertexNormals();geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));geo.translate(...A.clone().lerp(B,.5).toArray())
   const g=geo.toNonIndexed(),q=g.attributes.position;g.computeVertexNormals()
   for(let i=0;i<q.count;i+=3){
    const cx=(q.getX(i)+q.getX(i+1)+q.getX(i+2))/3-x,cz=(q.getZ(i)+q.getZ(i+1)+q.getZ(i+2))/3-z,cy=(q.getY(i)+q.getY(i+1)+q.getY(i+2))/3-y,a=Math.atan2(cz,cx)
    const facet=Math.floor((a+Math.PI)/(Math.PI*2)*n),streak=Math.sin(facet*12.9898+k*7)*.5+.5
    ink.setHex(streak<.16?0x4d4239:streak<.62?0x8a7d6c:0x9a8a74).multiplyScalar(.62+.38*T.MathUtils.smoothstep(cy,.0,.34)).multiplyScalar(cy>1.24?1.12:.94+.1*Math.sin(cy*9+facet))
    for(let j=0;j<3;j++)rgb.push(ink.r,ink.g,ink.b)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));boards.push(g)
  }
  for(const [h,c] of [[.75,0x93402f],[.815,0xe0d6bd],[.88,0x8d3b2c]])rod(point(h),point(h+.066),.0635,.0625,c,14)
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
  // A larch board gone grey, the name cut in with a gouge, and the painted
  // flash that every path up here carries. Small enough to be overlooked.
  const pick=(...c)=>c[Math.floor(rand()*c.length)]
  q.save();q.beginPath();q.rect(0,0,1024,256);q.clip()
  q.fillStyle=pick('#8b7f70','#93846f','#85796b');q.fillRect(0,0,1024,256)
  const knot=[380+rand()*560,60+rand()*130],bend=(x,y)=>{const d=(x-knot[0])/70;return y+(y>knot[1]?1:-1)*24*Math.exp(-d*d)*Math.exp(-Math.abs(y-knot[1])/46)}
  for(let n=0;n<190;n++){
   const y=rand()*256,w=.5+rand()**3*5;q.strokeStyle=pick('#4b40343d','#5d50412e','#c9bda63d','#b8a98a33','#6b5a4433');q.lineWidth=w;q.beginPath()
   for(let x=0;x<=1024;x+=32)q.lineTo(x,bend(x,y)+2*Math.sin(x*.011+n));q.stroke()
  }
  q.fillStyle='#4a3b2ecc';q.beginPath();q.ellipse(...knot,15,10,.2,0,7);q.fill();q.strokeStyle='#33281f88';q.lineWidth=2.5;q.beginPath();q.ellipse(...knot,21,14,.2,0,7);q.stroke()
  // Checks run in from the ends, lichen sits on the upper edge.
  for(let n=0;n<7;n++){const e=n%2,y=20+rand()*216,l=60+rand()*200;q.strokeStyle='#2c231bbb';q.lineWidth=1.2+rand()*2.2;q.beginPath();for(let t=0;t<=6;t++)q.lineTo(e?1024-l*t/6:l*t/6,y+rand()*5-2.5+t*1.5);q.stroke()}
  for(let n=0;n<70;n++){q.fillStyle=pick('#a7ae8a55','#8d9a6f4d','#c4c3a04d');q.beginPath();q.arc(rand()*1024,rand()**2.4*120,2+rand()*9,0,7);q.fill()}
  for(const [y,h,c] of [[50,50,'#9d3a2c'],[100,52,'#e4dcc6'],[152,50,'#97372a']]){q.fillStyle=c;q.fillRect(62,y,124,h)}
  for(let n=0;n<210;n++){q.fillStyle=pick('#8b7f70cc','#7b6f60cc','#93846fb0');const x=56+rand()*134,y=46+rand()*160;q.fillRect(x,y,3+rand()**3*36,1+rand()*3)}
  // The gouge leaves a dark wall above and a lit one below.
  q.font='600 104px Georgia';q.textAlign='center';q.textBaseline='middle';q.letterSpacing='9px'
  const word=name.toUpperCase(),wide=Math.min(1,690/q.measureText(word).width);q.translate(596,133);q.scale(wide,1)
  q.fillStyle='#d8ccb399';q.fillText(word,2,4);q.fillStyle='#2f251cee';q.fillText(word,0,0);q.fillStyle='#5a493899';q.fillText(word,1,2.2)
  q.restore()
  q.fillStyle='#e6dcc455';q.fillRect(0,0,1024,5);q.fillStyle='#241b14b0';q.fillRect(0,247,1024,9)
  // One nail holds it, with a run of rust below the head.
  q.fillStyle='#4a2c1a66';q.beginPath();q.ellipse(512,46,7,26,0,0,7);q.fill();q.fillStyle='#4a4038';q.beginPath();q.arc(512,24,9,0,7);q.fill();q.fillStyle='#8a7d70';q.beginPath();q.arc(510,21,4,0,7);q.fill()
  q.restore()
 }
 const paint=new T.CanvasTexture(atlas);paint.colorSpace=T.SRGBColorSpace;paint.anisotropy=8
 const panels=[]
 positions.forEach(([p,a],k)=>{
  for(const sign of [-1,1]){
  const g=new T.BoxGeometry(.6,.146,.032).toNonIndexed(),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++){
   // The inner faces are unlettered even when seen around the other board.
   const label=sign===1?i>=24&&i<30:i>=30
   uv.setXY(i,label?uv.getX(i):.981,1-(k+.992-.984*uv.getY(i))/8)
  }
  g.translate(0,0,.07*sign);g.rotateY(a);g.translate(p.x,p.y,p.z);panels.push(g)
  }
 })
 for(const [list,options] of [[boards,{vertexColors:true}],[rocks,{vertexColors:true}],[panels,{map:paint}]]){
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
