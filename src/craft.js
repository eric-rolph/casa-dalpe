import * as T from 'three'
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {texture} from './houses.js'
import {hempLay} from './haul.js'
import {burnish} from './patina.js'

// A small workshop for things that will be handled. Pieces are shaped,
// tinted and merged by surface, so a whole crate costs three draws and still
// has its own nails, worn corners and dark inside.
const PI=Math.PI,V=(...a)=>new T.Vector3(...a),UP=V(0,1,0),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color()
const surfaces={leaf:'cloth',wood:'wood',bark:'bark',cloth:'cloth',hide:'cloth',cord:'cloth',metal:'iron',glaze:'ceramic',stone:'stone',plain:'cloth',straw:'cloth'}
export function workshop({grain,cotton,timber,standard,painted}){
 const lay=hempLay(),tinted=(o)=>standard(0xffffff,{vertexColors:true,...o})
 const bark=new T.TextureLoader().load('./assets/knotted_pine_bark_diff_1k.jpg');bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.colorSpace=T.SRGBColorSpace;bark.anisotropy=4
 // One bramble leaflet: toothed edge, pale veins, a rusty margin.
 const leaflet=painted(256,p=>{p.clearRect(0,0,256,256);let n=31;const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296),w=v=>112*Math.pow(Math.sin(Math.PI*Math.min(1,v*.94+.05)),.72)*(1-.28*v)
  p.beginPath();p.moveTo(128,254);for(const e of [1,-1]){const N=22;for(let i=0;i<=N;i++){const v=e>0?i/N:1-i/N,y=254-v*250,x=128+e*w(v),k=e>0?1:-1;p.lineTo(x,y+4*k);p.lineTo(x-e*(6+5*r()),y-6*k)}}p.closePath()
  const g=p.createLinearGradient(0,0,256,0);g.addColorStop(0,'#c9c6b4');g.addColorStop(.5,'#f4f2e4');g.addColorStop(1,'#b9b6a4');p.fillStyle=g;p.fill();p.save();p.clip()
  for(let i=0;i<340;i++){p.fillStyle=i%3?'#7d785a22':'#ffffff22';p.beginPath();p.arc(r()*256,r()*256,2+r()*9,0,7);p.fill()}
  for(const e of [1,-1])for(let i=0;i<9;i++){const y=236-i*25;p.strokeStyle='#fffbe6b0';p.lineWidth=2.6-i*.16;p.beginPath();p.moveTo(128,y);p.quadraticCurveTo(128+e*46,y-22,128+e*108,y-62);p.stroke();p.strokeStyle='#6b663f55';p.lineWidth=3;p.beginPath();p.moveTo(128,y+4);p.quadraticCurveTo(128+e*46,y-17,128+e*108,y-57);p.stroke()}
  p.strokeStyle='#fffbe6';p.lineWidth=5;p.beginPath();p.moveTo(128,256);p.lineTo(128,8);p.stroke()
  for(let i=0;i<26;i++){const v=r(),e=r()>.5?1:-1;p.fillStyle='#7a3a1c38';p.beginPath();p.arc(128+e*w(v)*.96,254-v*250,5+r()*15,0,7);p.fill()}
  p.restore()})
 leaflet.wrapS=leaflet.wrapT=T.ClampToEdgeWrapping;leaflet.anisotropy=4
 const mats={
  leaf:tinted({map:leaflet,alphaTest:.4,side:T.DoubleSide,roughness:.72}),
  wood:tinted({map:grain,bumpMap:grain,bumpScale:.008,roughness:.84}),
  bark:tinted({map:bark,bumpMap:bark,bumpScale:.012,roughness:.96}),
  cloth:tinted({map:cotton,bumpMap:cotton,bumpScale:.006,roughness:.96,side:T.DoubleSide}),
  hide:tinted({map:cotton,bumpMap:cotton,bumpScale:.002,roughness:.63,side:T.DoubleSide}),
  cord:tinted({map:lay,bumpMap:lay,bumpScale:.003,roughness:.97}),
  metal:burnish(tinted({metalness:.34,roughness:.41}),'spun'),
  glaze:burnish(tinted({roughness:.21}),'glaze'),
  stone:tinted({map:texture('schist'),normalMap:texture('schist-n'),normalScale:new T.Vector2(.8,.8),roughness:.86}),
  plain:tinted({roughness:.93,side:T.DoubleSide}),
  straw:tinted({roughness:.8,side:T.DoubleSide})
 }
 mats.leaf.userData.leaf=true
 // color: a hex, or (point, normal) => hex or Color. Every vertex carries it.
 function paint(g,color,wear=0){
  const p=g.attributes.position,n=g.attributes.normal,out=new Float32Array(p.count*3),at=V(),nn=V(),fn=typeof color==='function'
  if(!fn)c.set(color)
  for(let i=0;i<p.count;i++){
   nn.fromBufferAttribute(n,i)
   if(fn){const k=color(at.fromBufferAttribute(p,i),nn);k.isColor?c.copy(k):c.set(k)}
   // Hands and carts rub the corners paler than the faces.
   const edge=wear?Math.max(0,1-Math.max(Math.abs(nn.x),Math.abs(nn.y),Math.abs(nn.z)))*wear:0
   out[3*i]=Math.min(1,c.r*(1+edge)+edge*.05);out[3*i+1]=Math.min(1,c.g*(1+edge)+edge*.045);out[3*i+2]=Math.min(1,c.b*(1+edge)+edge*.035)
  }
  g.setAttribute('color',new T.BufferAttribute(out,3));return g
 }
 function kit(){
  const bins=new Map()
  function add(bin,color,g,at=null,rot=null,wear=0){
   if(!g.attributes.normal)g.computeVertexNormals()
   if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   // null: the piece brings its own paint.
   if(color!=null&&(typeof color!=='function'||wear<0))paint(g,color,Math.max(0,wear))
   if(at?.isMatrix4)g.applyMatrix4(at)
   else if(at||rot){rot?.isQuaternion?q.copy(rot):q.setFromEuler(e.set(...(rot||[0,0,0])));g.applyMatrix4(m.compose(V(...(at||[0,0,0])),q,V(1,1,1)))}
   // A tint that depends on where the piece ends up is laid on last.
   if(typeof color==='function'&&!(wear<0))paint(g,color,wear)
   const flat=g.index?g.toNonIndexed():g
   for(const k of Object.keys(flat.attributes))if(!['position','normal','uv','color'].includes(k))flat.deleteAttribute(k)
   if(!bins.has(bin))bins.set(bin,[])
   bins.get(bin).push(flat);return api
  }
  const box=(bin,color,w,h,d,at,rot,r=.005,wear=.55)=>add(bin,color,timber(r?new RoundedBoxGeometry(w,h,d,1,Math.min(r,.45*Math.min(w,h,d))):new T.BoxGeometry(w,h,d),mats[bin],[w,h,d]),at,rot,wear)
  function rod(bin,color,a,b,r,r2=r,N=12,wear=.3){
   const A=V(...a),B=V(...b),axis=B.clone().sub(A),len=axis.length(),g=new T.CylinderGeometry(r2,r,len,N)
   if(bin==='wood')timber(g,mats.wood,[2*r,len,2*r],true)
   else if(bin==='cord'||bin==='bark'){const uv=g.attributes.uv,k=bin==='cord'?.072:.42;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(bin==='cord'?1:Math.max(.2,6*r)),uv.getY(i)*len/k)}
   return add(bin,color,g,A.lerp(B,.5).toArray(),q.setFromUnitVectors(UP,axis.normalize()).clone(),wear)
  }
  function cord(color,pts,r=.006,steps=24,closed=false,bin='cord'){
   const line=new T.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),closed),g=new T.TubeGeometry(line,steps,r,6,closed),uv=g.attributes.uv,len=line.getLength()
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*len/.072)
   return add(bin,color,g)
  }
  const lathe=(bin,color,profile,N=36,at,rot)=>add(bin,color,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),N),at,rot)
  const ring=(bin,color,r,t,at,rot,N=28)=>add(bin,color,new T.TorusGeometry(r,t,7,N),at,rot)
  // A strap of real thickness along a line. The width runs along side.
  function band(bin,color,pts,width,thick=.004,side=[1,0,0],steps=20){
   const line=new T.CatmullRomCurve3(pts.map(p=>V(...p))),s=V(...side).normalize(),rows=[],pos=[],uv=[],len=line.getLength()
   for(let i=0;i<=steps;i++){
    const p=line.getPointAt(i/steps),n=line.getTangentAt(i/steps).cross(s).normalize(),w=s.clone().multiplyScalar(width/2)
    rows.push([p.clone().sub(w),p.clone().add(w),p.clone().add(w).addScaledVector(n,thick),p.clone().sub(w).addScaledVector(n,thick)])
   }
   const quad=(a,b,c,d,u0,u1,v0,v1)=>{for(const [q,x,y] of [[a,u0,v0],[b,u1,v0],[c,u1,v1],[a,u0,v0],[c,u1,v1],[d,u0,v1]]){pos.push(q.x,q.y,q.z);uv.push(x*4,y*4)}}
   for(let i=0;i<steps;i++)for(let k=0;k<4;k++){const j=(k+1)%4;quad(rows[i][k],rows[i][j],rows[i+1][j],rows[i+1][k],k%2?0:0,k%2?thick:width,i/steps*len,(i+1)/steps*len)}
   for(const [r,flip] of [[rows[0],1],[rows[steps],0]])flip?quad(r[3],r[2],r[1],r[0],0,width,0,thick):quad(r[0],r[1],r[2],r[3],0,width,0,thick)
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   return add(bin,color,g,null,null,.4)
  }
  // An iron buckle: a bent frame, a bar and its tongue.
  function buckle(at,rot,w=.052,h=.044,color=0x9c8250){
   const g=new T.Group(),put=(geo,x,y,z,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o)}
   const r=.0033,rod=l=>new T.CapsuleGeometry(r,l,3,8)
   put(rod(h),-w/2,0,0);put(rod(h),w/2,0,0);for(const s of [-1,1])put(rod(w),0,s*h/2,0,0,0,PI/2)
   put(rod(w),0,-.003,-.001,0,0,PI/2);put(rod(h*.52),.002,h*.22,.004,.08)
   g.position.set(...at);g.rotation.set(...rot);g.updateMatrixWorld(true)
   g.traverse(o=>{if(o.isMesh)add('metal',color,o.geometry,o.matrixWorld,null,.2)});return api
  }
  function done(name,parent){
   const g=new T.Group();g.name=name
   for(const [bin,list] of bins){
    const o=new T.Mesh(mergeGeometries(list),mats[bin]);for(const x of list)x.dispose()
    o.name=name+'/'+bin;o.castShadow=o.receiveShadow=true;o.userData.surface=surfaces[bin];g.add(o)
   }
   bins.clear();parent?.add(g);return g
  }
  const api={add,box,rod,cord,lathe,ring,band,buckle,done};return api
 }
 return {mats,kit,paint,grain,cotton,standard,painted,dark:standard(0x1d1712)}
}
// Seen once by the weather pass, so that anything made from these later also
// goes dark in the rain and white in the frost.
export function weathercoat(shop,scene){
 const g=new T.BufferGeometry();for(const [k,n] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(k,new T.Float32BufferAttribute(new Float32Array(3*n),n))
 const rack=new T.Group();rack.name='haze of spare cloth';rack.visible=false
 for(const x of Object.values(shop.mats))rack.add(new T.Mesh(g,x))
 scene.add(rack)
}
// Push a finished piece out of shape. Its light stays smooth, because the pieces
// share no corners and fresh normals would show every facet.
export function dent(root,push){
 const p=V(),a=V(),b=V(),key=(x,i)=>x.slice(3*i,3*i+3).map(n=>Math.round(n*1e5)).join()
 root.traverse(o=>{
  if(!o.isMesh)return;const {position:P,normal:N}=o.geometry.attributes,x=P.array,moved=[],sum=new Map()
  for(let i=0;i<P.count;i++){push(p.fromBufferAttribute(P,i));if(Math.abs(p.x-x[3*i])+Math.abs(p.y-x[3*i+1])+Math.abs(p.z-x[3*i+2])<2e-5)continue;moved.push(i);P.setXYZ(i,p.x,p.y,p.z)}
  if(!moved.length)return
  const q=Array.from(x);for(const i of moved)sum.set(key(q,i),V())
  for(let i=0;i<P.count;i+=3){p.fromBufferAttribute(P,i);a.fromBufferAttribute(P,i+1).sub(p);b.fromBufferAttribute(P,i+2).sub(p);a.cross(b);for(let k=0;k<3;k++)sum.get(key(q,i+k))?.add(a)}
  for(const i of moved){p.copy(sum.get(key(q,i))).normalize();if(p.lengthSq()>.5)N.setXYZ(i,p.x,p.y,p.z)}
 })
}
// Repeatable small numbers for one object.
export const dice=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)

// Lay a flat picture on every side of a lump, whichever way it faces.
export function wrap(g,scale=1.7){
 const flat=g.index?g.toNonIndexed():g,p=flat.attributes.position,uv=new Float32Array(p.count*2),a=V(),b=V(),n=V()
 for(let i=0;i<p.count;i+=3){
  n.fromBufferAttribute(p,i);a.fromBufferAttribute(p,i+1).sub(n);b.fromBufferAttribute(p,i+2).sub(n);a.cross(b)
  const x=Math.abs(a.x),y=Math.abs(a.y),z=Math.abs(a.z),k=y>=x*.8&&y>=z*.8?0:x>z?1:2
  for(let j=i;j<i+3;j++){uv[2*j]=(k===1?p.getZ(j):p.getX(j))*scale;uv[2*j+1]=(k===0?p.getZ(j):p.getY(j))*scale}
 }
 flat.setAttribute('uv',new T.BufferAttribute(uv,2));return flat
}
// A piece of schist, broken along its layers and knocked off at the corners.
export function slab(w,h,d,r,{cuts=8,detail=5,flat=1}={}){
 let g=new T.IcosahedronGeometry(1,detail);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4)
 const planes=[[0,1,0,.5+.1*r()],[0,-1,0,.52+.08*r()]].map(([x,y,z,k])=>[V(x+(r()-.5)*.13,y,z+(r()-.5)*.13).normalize(),flat?k:1])
 for(let i=0;i<cuts;i++){const a=(i+r()*.8)/cuts*2*PI;planes.push([V(Math.cos(a),(r()-.5)*.36,Math.sin(a)).normalize(),.6+.24*r()])}
 const p=g.attributes.position,at=V(),s=r()*9
 for(let i=0;i<p.count;i++){
  at.fromBufferAttribute(p,i)
  for(const [n,k] of planes){const over=at.dot(n)-k;if(over>0)at.addScaledVector(n,-over*.965)}
  // Thin beds of mica stand a little proud of one another.
  const bed=1+.026*Math.sin(at.y*13+s)*Math.sin(at.y*31+s*2)+.014*Math.sin(at.x*7+s)*Math.sin(at.z*8-s)
  p.setXYZ(i,at.x*bed,at.y+.018*Math.sin(at.x*5+s)*Math.cos(at.z*4),at.z*bed)
 }
 g.computeBoundingBox();const b=g.boundingBox.getSize(V()),c=g.boundingBox.getCenter(V())
 g.translate(-c.x,-g.boundingBox.min.y,-c.z).scale(w/b.x,h/b.y,d/b.z)
 // Crisp where it broke, soft where the weather has been at it.
 return wrap(toCreasedNormals(g,.42))
}
// Moss on the weathered side, rust lichen, and the clean grey underneath.
export function weathered(base,r,{moss=.6,h=.1}={}){
 const s=r()*20,b=new T.Color(base),k=new T.Color(),green=new T.Color(0x6e7a37),dry=new T.Color(0x9a9450),orange=new T.Color(0xc98a3c),pale=new T.Color(0xd3cdb9)
 return (p,n)=>{
  const f=.5+.5*Math.sin(p.x*23+s)*Math.sin(p.z*19-s*2),g=.5+.5*Math.sin(p.x*61+s*3)*Math.sin(p.z*57+p.y*40)
  k.copy(b).multiplyScalar(.82+.3*g)
  if(n.y>.35&&p.y>h*.4){const u=moss*Math.min(1,Math.max(0,f*1.9-.55+g*.3));k.lerp(f>.7?dry:green,u);if(moss&&g>.86)k.lerp(f>.5?orange:pale,.65)}
  else if(p.y<h*.32)k.lerp(k.clone().multiplyScalar(.52),.75)
  return k
 }
}
// Shape something soft from a distance field: gloves, a salamander, a worn
// heel of a boot. Surface nets keep the corners round.
export function sculpt(field,[x0,y0,z0,x1,y1,z1],step){
 const nx=Math.ceil((x1-x0)/step)+1,ny=Math.ceil((y1-y0)/step)+1,nz=Math.ceil((z1-z0)/step)+1
 const val=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k),cell=new Int32Array(nx*ny*nz).fill(-1),pos=[],index=[]
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)val[id(i,j,k)]=field(x0+i*step,y0+j*step,z0+k*step)
 const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const v=[0,1,2,3,4,5,6,7].map(c=>val[id(i+(c&1),j+(c>>1&1),k+(c>>2))]);let n=0,x=0,y=0,z=0
  for(const [a,b] of edges){
   if(v[a]<0===v[b]<0)continue
   const t=v[a]/(v[a]-v[b]);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;n++
  }
  if(!n)continue
  cell[id(i,j,k)]=pos.length/3;pos.push(x0+(i+x/n)*step,y0+(j+y/n)*step,z0+(k+z/n)*step)
 }
 const face=(a,b,c,d,flip)=>{if(Math.min(a,b,c,d)<0)return;flip?index.push(a,b,c,a,c,d):index.push(a,c,b,a,d,c)}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const o=val[id(i,j,k)]<0
  if(o!==val[id(i+1,j,k)]<0)face(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],o)
  if(o!==val[id(i,j+1,k)]<0)face(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],o)
  if(o!==val[id(i,j,k+1)]<0)face(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],o)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
 const n=g.attributes.normal,uv=[];for(let i=0;i<pos.length;i+=3)uv.push((pos[i]+pos[i+1]*.4)*7,(pos[i+2]+pos[i+1]*.6)*7)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
}
export const capsule=(x,y,z,a,b,r0,r1=r0)=>{
 const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],h=Math.min(1,Math.max(0,((x-a[0])*bx+(y-a[1])*by+(z-a[2])*bz)/(bx*bx+by*by+bz*bz)))
 return Math.hypot(x-a[0]-bx*h,y-a[1]-by*h,z-a[2]-bz*h)-r0-(r1-r0)*h
}
export const melt=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
