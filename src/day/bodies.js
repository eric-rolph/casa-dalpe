import * as T from 'three'
import {rim} from './placing.js'
export {bodies,groups,loadPhysics} from './falling.js'

// One slab, stone or board taken out of the mesh it was drawn in, as a body of
// its own: with its true outline, closed all round, its middle and its weight.
// And the way back, to the very same numbers.
//
// A piece is {id, mesh, from, count} with the same two numbers as a draw
// range, or {id, mesh, i} for one of an instanced mesh. `deep` gives a back to
// something that was drawn as a face alone.
const {abs,atan2,cos,hypot,max,min,sin}=Math,V=(...a)=>new T.Vector3(...a)
const a=V(),b=V(),c=V(),n=V(),m=new T.Matrix4(),turn=new T.Matrix3(),ONE=V(1,1,1)
const world=(piece,out=new T.Matrix4())=>{
 const {mesh,i}=piece;mesh.updateWorldMatrix(true,false)
 if(i===undefined)return out.copy(mesh.matrixWorld)
 mesh.getMatrixAt(i,out);return out.premultiply(mesh.matrixWorld)
}
const span=({mesh:{geometry:g},from=0,count})=>[from,count??(g.index?g.index.count:g.attributes.position.count)-from]

// ── Out ──────────────────────────────────────────────────────────────
// The corners of the piece in the world, three for each triangle, and with
// them everything else that was written to a corner: normal, colour, tone.
export function cut(piece){
 const {mesh,deep=0}=piece,g=mesh.geometry,[from,count]=span(piece),at=world(piece),out={}
 for(const [k,t] of Object.entries(g.attributes)){
  const own=out[k]=new T.BufferAttribute(new Float32Array(count*t.itemSize),t.itemSize)
  for(let j=0;j<count;j++){const v=g.index?g.index.getX(from+j):from+j;for(let q=0;q<t.itemSize;q++)own.setComponent(j,q,t.getComponent(v,q))}
 }
 turn.getNormalMatrix(at)
 for(let j=0;j<count;j++){
  out.position.setXYZ(j,...a.fromBufferAttribute(out.position,j).applyMatrix4(at))
  if(out.normal)out.normal.setXYZ(j,...a.fromBufferAttribute(out.normal,j).applyMatrix3(turn).normalize())
 }
 const extra=close(out.position,deep)
 const lies=frame(out.position,extra)
 return lies&&{...lies,out,extra,count}
}
// Where an edge has a triangle on one side only, the skin is open. Every such
// hole gets a lid. What is flat gets a back and a rim first.
function close(p,deep){
 const key=v=>`${Math.round(v.x*2e4)},${Math.round(v.y*2e4)},${Math.round(v.z*2e4)}`,at=new Map(),edges=new Map(),extra=[]
 const id=v=>{const k=key(v);let i=at.get(k);if(!i)at.set(k,i={p:v.clone(),i:at.size});return i}
 const tri=(x,y,z)=>{for(const [p,q] of [[x,y],[y,z],[z,x]]){const back=q.i+'>'+p.i;if(edges.get(back))edges.set(back,edges.get(back)-1);else{const k=p.i+'>'+q.i;edges.set(k,(edges.get(k)||0)+1)}}}
 const all=[];for(let j=0;j<p.count;j+=3){const t=[0,1,2].map(k=>id(a.fromBufferAttribute(p,j+k)));if(t[0]!==t[1]&&t[1]!==t[2]&&t[2]!==t[0]){tri(...t);all.push(t)}}
 const points=[...at.values()],loops=()=>{
  const next=new Map();for(const [k,c] of edges)if(c>0){const [p,q]=k.split('>').map(Number);next.set(p,q)}
  const out=[];while(next.size){const [first]=next.keys(),l=[];let p=first;while(next.has(p)){l.push(points[p]);const q=next.get(p);next.delete(p);p=q}if(l.length>2)out.push(l)}
  return out
 }
 const add=(x,y,z)=>extra.push(x.p,y.p,z.p)
 if(deep){
  const face=V();for(const [x,y,z] of all)face.add(b.subVectors(y.p,x.p).cross(c.subVectors(z.p,x.p)))
  face.normalize().multiplyScalar(-deep);const back=new Map(),low=q=>{let o=back.get(q);if(!o)back.set(q,o={p:q.p.clone().add(face),i:-1});return o}
  for(const l of loops())for(let i=0;i<l.length;i++){const x=l[i],y=l[(i+1)%l.length];add(y,x,low(x));add(y,low(x),low(y))}
  for(const [x,y,z] of all)add(low(x),low(z),low(y))
  return extra
 }
 // The rim runs with the skin, so the lid runs against it.
 for(const l of loops()){const mid={p:l.reduce((s,q)=>s.add(q.p),V()).divideScalar(l.length)};for(let i=0;i<l.length;i++)add(l[(i+1)%l.length],l[i],mid)}
 return extra
}
// Its middle, its volume, and how it lies: y through the broad side, x along
// the longer way across it.
function frame(p,extra){
 const pts=[];for(let j=0;j<p.count;j++)pts.push(V().fromBufferAttribute(p,j));pts.push(...extra)
 const o=pts[0],mid=V();let volume=0
 for(let j=0;j<pts.length;j+=3){const v=a.subVectors(pts[j],o).dot(b.subVectors(pts[j+1],o).cross(c.subVectors(pts[j+2],o)))/6;volume+=v;mid.addScaledVector(a.add(n.subVectors(pts[j+1],o)).add(n.subVectors(pts[j+2],o)),v/4)}
 if(abs(volume)>1e-9)mid.divideScalar(volume).add(o);else{mid.set(0,0,0);for(const q of pts)mid.add(q);mid.divideScalar(pts.length)}
 // The way through is the one in which the outline is the thinnest. Every face
 // has a say, as large as it is.
 const ways=[];for(let j=0;j<pts.length;j+=3){n.subVectors(pts[j+1],pts[j]).cross(a.subVectors(pts[j+2],pts[j]));const s=n.length();if(s<1e-10)continue;n.divideScalar(s);const w=ways.find(w=>abs(w.d.dot(n))>.98);if(w)w.s+=s;else ways.push({d:n.clone(),s})}
 let up=null,least=Infinity
 for(const {d,s} of ways.sort((p,q)=>q.s-p.s).slice(0,6)){let lo=Infinity,hi=-Infinity;for(const q of pts){const h=q.dot(d);lo=min(lo,h);hi=max(hi,h)}if(hi-lo<least*.93){least=hi-lo;up=d.clone()}}
 if(!up)return null
 if(up.y<-1e-6||abs(up.y)<=1e-6&&up.x+up.z<0)up.negate()
 const side=abs(up.x)<.8?V(1,0,0):V(0,0,1),x=side.addScaledVector(up,-side.dot(up)).normalize(),z=V().crossVectors(x,up),l=rim(pts.map(q=>[a.subVectors(q,mid).dot(x),a.dot(z)]))
 let best=Infinity,way=0
 for(let i=0;i<l.length;i++){
  const p=l[i],q=l[(i+1)%l.length],t=atan2(q[1]-p[1],q[0]-p[0]),co=cos(t),si=sin(t);let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
  for(const r of l){const u=r[0]*co+r[1]*si,v=r[1]*co-r[0]*si;u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}
  if((u1-u0)*(v1-v0)<best-1e-9){best=(u1-u0)*(v1-v0);way=u1-u0>=v1-v0?t:t+Math.PI/2}
 }
 const X=x.clone().multiplyScalar(cos(way)).addScaledVector(z,sin(way)).normalize(),Z=V().crossVectors(X,up)
 const q=new T.Quaternion().setFromRotationMatrix(m.makeBasis(X,up,Z)),inv=new T.Matrix4().compose(mid,q,ONE).invert()
 return {volume:abs(volume),p:mid,q,verts:pts.map(v=>v.applyMatrix4(inv).clone())}
}
// The piece as a mesh about its own middle. The lids are a second group, for
// they were never drawn and may want a plainer stuff.
export function body({out,extra,count,p,q,verts}){
 const g=new T.BufferGeometry(),inv=new T.Matrix4().compose(p,q,ONE).invert(),total=count+extra.length;turn.getNormalMatrix(inv)
 for(const [k,t] of Object.entries(out)){
  const s=t.itemSize,to=new Float32Array(total*s);to.set(t.array)
  // A lid takes its colour and the rest from the first corner of the piece.
  for(let j=count;j<total;j++)for(let i=0;i<s;i++)to[j*s+i]=t.array[i]
  g.setAttribute(k,new T.BufferAttribute(to,s))
 }
 const at=g.attributes.position,w=g.attributes.normal||new T.BufferAttribute(new Float32Array(total*3),3)
 for(let j=0;j<total;j++)at.setXYZ(j,...verts[j])
 for(let j=0;j<total;j++)if(g.attributes.normal&&j<count)w.setXYZ(j,...a.fromBufferAttribute(w,j).applyMatrix3(turn).normalize())
  else{const f=j-j%3;n.subVectors(verts[f+1],verts[f]).cross(a.subVectors(verts[f+2],verts[f])).normalize();w.setXYZ(j,...n)}
 g.setAttribute('normal',w);g.computeBoundingBox();g.computeBoundingSphere()
 return g
}

// ── Away from the mesh and back ──────────────────────────────────────
// Its triangles shrink to a point, or its instance does. The numbers from
// before are kept, so that what is put back where it was is the same to the
// last digit.
export function blank(piece){
 const {mesh,i}=piece,g=mesh.geometry,[from,count]=span(piece),part=(t,s)=>{t.addUpdateRange?.(from*s,count*s);t.needsUpdate=true}
 let was
 if(i!==undefined){was=mesh.instanceMatrix.array.slice(i*16,i*16+16);mesh.setMatrixAt(i,m.makeScale(0,0,0).setPosition(was[12],was[13],was[14]));mesh.instanceMatrix.needsUpdate=true;return ()=>{mesh.instanceMatrix.array.set(was,i*16);mesh.instanceMatrix.needsUpdate=true}}
 if(g.index){const t=g.index;was=t.array.slice(from,from+count);t.array.fill(was[0],from,from+count);part(t,1);return ()=>{t.array.set(was,from);part(t,1)}}
 const t=g.attributes.position;was=t.array.slice(from*3,(from+count)*3)
 for(let j=0;j<count;j++)t.array.set(was.subarray(0,3),(from+j)*3)
 part(t,3);return ()=>{t.array.set(was,from*3);part(t,3)}
}
// Into the mesh at another place than before. False when a corner belongs to
// a neighbour as well, for that one would come along.
export function move(piece,p,q,to,turned){
 const {mesh,i}=piece,g=mesh.geometry,[from,count]=span(piece),step=new T.Matrix4().compose(to,turned,ONE).multiply(m.compose(p,q,ONE).invert())
 if(i!==undefined){const now=world(piece).premultiply(step).premultiply(b4.copy(mesh.matrixWorld).invert());mesh.setMatrixAt(i,now);mesh.instanceMatrix.needsUpdate=true;return true}
 const own=new Set();if(g.index){for(let j=0;j<count;j++)own.add(g.index.getX(from+j));for(let j=0;j<g.index.count;j++)if((j<from||j>=from+count)&&own.has(g.index.getX(j)))return false}else for(let j=0;j<count;j++)own.add(from+j)
 mesh.updateWorldMatrix(true,false);step.multiply(mesh.matrixWorld).premultiply(b4.copy(mesh.matrixWorld).invert());turn.getNormalMatrix(step)
 const {position:x,normal:y}=g.attributes
 for(const v of own){x.setXYZ(v,...a.fromBufferAttribute(x,v).applyMatrix4(step));if(y)y.setXYZ(v,...a.fromBufferAttribute(y,v).applyMatrix3(turn).normalize())}
 x.needsUpdate=true;if(y)y.needsUpdate=true
 return true
}
const b4=new T.Matrix4()
