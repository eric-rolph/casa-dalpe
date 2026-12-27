// B13. Geometry and first-view checks only. No renderer or complete world.
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground} from '../src/site.js'
import {parked,palette,estate,overnight,tokens} from '../src/day/roadArt.js'

const V=(...v)=>new T.Vector3(...v),{abs,hypot}=Math
const mat=palette(),parts={...estate(mat),...tokens(mat),...overnight(mat)}
const {body,glass,door,key,basket,board,clock,roll}=parts
const near=(n,t,why,eps=2e-6)=>assert.ok(abs(n-t)<eps,why+' '+n+' vs '+t)
const bounds=m=>new T.Box3().setFromBufferAttribute(m.geometry.attributes.position)
const same=(p,want,why)=>p.toArray().forEach((n,i)=>near(n,want[i],why))
const before=41144
let triangles=0,bytes=0
assert.equal(Object.keys(parts).length,8)
const a=V(),b=V(),c=V(),n=V(),v=V()
for(const [id,m] of Object.entries(parts)){
 assert(m.isMesh&&!m.children.length)
 assert.equal(m.geometry.groups.length,0)
 assert.equal(m.material,m===glass?mat.glass:mat.wall)
 assert.equal(m.castShadow,m!==glass)
 assert(m.receiveShadow)
 same(m.position,[0,0,0],id+' pivot')
 const {attributes:A,index:I}=m.geometry,{position:P,normal:N,finish:F}=A
 assert(F.normalized&&F.itemSize===4&&F.array instanceof Uint8Array)
 const count=I?.count??P.count
 triangles+=count/3
 bytes+=I?.array.byteLength??0
 for(const attr of Object.values(A)){
  assert.equal(attr.count,P.count)
  assert(attr.array.every(Number.isFinite))
  bytes+=attr.array.byteLength
 }
 for(let i=0;i<P.count;i++)near(n.fromBufferAttribute(N,i).length(),1,id+' normal',.00001)
 if(m!==body&&m!==door&&m!==glass)continue
 assert(I&&I.array instanceof Uint16Array)
 for(let i=0;i<count;i+=3){
  const x=I.getX(i),y=I.getX(i+1),z=I.getX(i+2)
  a.fromBufferAttribute(P,x)
  b.fromBufferAttribute(P,y).sub(a).cross(c.fromBufferAttribute(P,z).sub(a))
  n.fromBufferAttribute(N,x).add(v.fromBufferAttribute(N,y)).add(v.fromBufferAttribute(N,z))
  assert(b.lengthSq()>1e-20&&b.dot(n)>0,id+' folded or degenerate triangle '+i/3)
 }
}
assert(triangles<=before&&bytes<=4443552)
assert(mat.glass.transparent&&mat.glass.forceSinglePass&&!mat.glass.depthWrite)
same(bounds(body).min,[-1.8825,.289+ground(parked.x+1.125,parked.z-.654)-ground(parked.x,parked.z)-.329,-.846],'low tyre')
same(bounds(body).max,[1.8825,1.564,.846],'body')
same(bounds(door).min,[-1.1275,-.466,-.175],'crank')
same(bounds(door).max,[.032331,.536,.282],'mirror')
// holding.js uses these percentiles to tell the two sides of the moving leaf apart.
const doorP=door.geometry.attributes.position
const depths=Array.from({length:doorP.count},(_,i)=>doorP.getZ(i)).sort((a,b)=>a-b)
near(depths[Math.floor(depths.length*.2)],-.0375,'inner hinge depth')
near(depths[Math.floor(depths.length*.8)],.074,'outer hinge depth')

// The hand samples the position buffer, not the bounding sphere. In
// particular the willow basket's sampled box differs from its visual bounds.
for(const [m,count,min,max] of [
 [key,5220,[-.081355,0,-.0951485],[.093355,.038542,.0951485]],
 [basket,22992,[-.108396,.00315,-.108184],[.108371,.265365,.108184]],
 [board,4812,[-.1065,-.0045,-.1485],[.1065,.071,.1485]],
 [clock,2016,[-.064,0,-.048875],[.064,.026,.0435]],
 [roll,11448,[-.14,-.14,-.46],[.14,.1445,.46585]]
]){
 const box=new T.Box3(),P=m.geometry.attributes.position
 assert.equal(P.count,count)
 for(let i=0;i<count;i+=Math.max(1,Math.floor(count/2400)))box.expandByPoint(v.fromBufferAttribute(P,i))
 same(box.min,min,m.name);same(box.max,max,m.name)
}
const pose=(o,x,y,z,yaw=0)=>{o.position.set(x,y,z);o.rotation.y=yaw;o.updateMatrixWorld(true)}
pose(key,-.149,.764,.373,-.14);pose(basket,.055,.764,.268,.09);pose(board,.27,.764,.377,.066)
pose(clock,.658,.907,.062);pose(roll,-.82,.853,0);pose(door,.726,.902,.743,1.37)
const eye=V(.06,1.635+ground(parked.x+.06,parked.z+1.91)-ground(parked.x,parked.z),1.91)
const ray=new T.Raycaster(),hit=(p,q,list)=>{ray.set(p,v.copy(q).sub(p).normalize());return ray.intersectObjects(list,false)[0]}
const opaque=[body,door,key,board,basket,clock,roll]
const target=o=>bounds(o).getCenter(V()).applyMatrix4(o.matrixWorld)
for(const [w,h] of [[1360,784],[390,844]]){
 const fov=T.MathUtils.clamp(60*(1.78*h/w)**.34,43,81)
 const camera=new T.PerspectiveCamera(fov,w/h,.05,400)
 camera.position.copy(eye);camera.rotation.set(-.508,.007,0,'YXZ');camera.updateMatrixWorld()
 for(const o of [key,basket,board]){
  const center=target(o).project(camera)
  assert(abs(center.x)<.9&&abs(center.y)<.9&&abs(center.z)<1,o.name+' off screen')
  const size=bounds(o).getSize(V()).multiplyScalar(.36)
  const local=bounds(o).getCenter(V())
  for(const u of [-1,0,1])for(const t of [-1,0,1]){
   const point=local.clone().add(V(size.x*u,o===basket?0:size.y,size.z*t)).applyMatrix4(o.matrixWorld)
   const projected=point.project(camera)
   assert(abs(projected.x)<1&&abs(projected.y)<1)
   ray.setFromCamera(projected,camera)
   const first=ray.intersectObjects([body,door,glass],false)[0]
   assert(!first||first.distance>eye.distanceTo(point.unproject(camera))-.0001,o.name+' sight line')
  }
 }
}
// A clear centre can still hide the map's last line behind the folded arm.
for(let i=-8;i<=8;i++)for(let j=-5;j<=5;j++){
 const p=key.localToWorld(V(i/8*.079,.012,j/5*.091))
 const first=hit(eye,p,[door,glass,body])
 assert(!first||first.distance>eye.distanceTo(p),'sleeve in front of the map')
}
for(const o of [key,basket,board,clock,roll])assert.equal(hit(eye,target(o),opaque)?.object.name,o.name)
assert.equal(hit(eye,door.localToWorld(V(-.87,-.09,.045)),opaque)?.object.name,door.name)
assert.equal(hit(eye,target(roll),[glass])?.object.name,glass.name)

// Heights from the actual soles. No invisible pad, no key through the backrest.
function rests(o,x,y,z,kind){
 const p=o.localToWorld(V(x,y,z)),q=p.clone();q.y+=.074
 const h=hit(q,p,[body])
 assert(h,o.name+' unsupported')
 near(h.point.y,p.y,o.name+' support',.0001)
 assert(h.face.normal.y>.97)
 assert.equal(h.object.geometry.attributes.finish.array[4*h.face.a+2],kind)
}
for(const u of [-1,0,1])for(const t of [-1,1]){
 rests(key,u*.077,0,t*.089,2)
 rests(board,u*.104,-.0045,t*.118,2)
 rests(roll,0,-.14,t*.285,5)
}
for(let j=0;j<12;j++)rests(basket,.078*Math.cos(j*.5236),.00315043,.078*Math.sin(j*.5236),2)
for(const angle of [0,.39,.785,1.18,1.57]){
 pose(clock,.658,.907,.062,angle)
 for(const u of [-1,1])for(const t of [-1,1])rests(clock,u*.062,0,t*.042,6)
}

// Tangible folds, soft roll, webbing, turned lip and weathered wheel bands.
const {position:P,finish:F}=body.geometry.attributes
const count=(kind,at)=>{let n=0;for(let i=0;i<P.count;i++)if(F.array[i*4+2]===kind&&at(v.fromBufferAttribute(P,i),F.getW(i)))n++;return n}
assert(count(2,p=>p.y<.70&&p.z>.56)>80,'overhanging cloth')
assert(count(3,p=>p.z>.50&&p.y>.71&&p.x>-.12&&p.x<.06)>25,'rolled cuff')
assert(count(3,p=>p.x<-.30&&p.y>.9&&p.z>.57)>12,'shoulder webbing')
assert(count(4,p=>p.z>.61&&p.x>-.24&&p.x<.34&&p.y<.62)>30,'seat piping')
for(const s of [-1,1])for(const x of [-1.145,1.125]){
 const h=.289+ground(parked.x+x,parked.z+s*.654)-ground(parked.x,parked.z)
 const tread=hit(V(x,h+.257,s),V(x,h+.257,0),[body])
 assert(tread&&abs(tread.point.z)>.816)
 assert(count(13,(p,d)=>s*p.z>.72&&abs(p.x-x)<.34&&d>.2)>15,'mud at each wheel')
}

// Check the whole sweep, including the last degree where the crank is
// nearest the hem. Hardware is described in the door's hinge frame.
const fabric=[]
for(let i=0;i<P.count;i++){
 const k=F.array[i*4+2]
 if(k>=1&&k<=4&&P.getZ(i)>.4)fabric.push(V().fromBufferAttribute(P,i))
}
const inv=new T.Matrix4()
for(let i=0;i<=85;i++){
 pose(door,.726,.902,.743,Math.min(1.48,i*Math.PI/180))
 inv.copy(door.matrixWorld).invert()
 for(const p of fabric){
  const {x,y,z}=v.copy(p).applyMatrix4(inv)
  if(z>=0||z<-.175)continue
  assert(hypot((x+.335)/.036,(y+.25)/.032,(z+.126)/.049)>1,'crank touches cloth')
  assert(!(abs(x+.59)<.164&&abs(y+.208)<.024&&z>-.095),'pull touches cloth')
  assert(!(abs(x+.56)<.501&&abs(y+.208)<.155&&z>-.065),'card touches cloth')
 }
}
for(const m of Object.values(parts))m.geometry.dispose()
mat.dispose()
console.log('Estate geometry, 8 meshes, '+triangles+' triangles, '+bytes+' bytes. Both views, five supports and 86 hinge samples passed.')
