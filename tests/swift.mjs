// The loops of src/swift.js against those of three.js itself: every number the same, bit by bit.
import assert from 'node:assert/strict'
import * as T from 'three'
const B=T.Box3.prototype,G=T.BufferGeometry.prototype,own={box:B.setFromBufferAttribute,normals:G.computeVertexNormals,even:G.normalizeNormals}
await import('../src/swift.js')
const swift={box:B.setFromBufferAttribute,normals:G.computeVertexNormals,even:G.normalizeNormals}
assert(swift.box!==own.box&&swift.normals!==own.normals)
const use=w=>{B.setFromBufferAttribute=w.box;G.computeVertexNormals=w.normals;G.normalizeNormals=w.even}
let seed=7;const r=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const bits=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
function shape(n,indexed,old){
 const g=new T.BufferGeometry(),p=new Float32Array(n*3).map(()=>(r()-.5)*40**r());g.setAttribute('position',new T.BufferAttribute(p,3))
 if(indexed){const i=Array.from({length:n*6},()=>r()*n|0);for(let k=0;k<i.length;k+=33)i[k+1]=i[k];g.setIndex(i.slice(0,i.length-i.length%3))}
 if(old)g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3).fill(.3),3))
 return g
}
let shapes=0
for(let k=0;k<60;k++)for(const indexed of [false,true])for(const old of [false,true]){
 const a=shape(3*(1+(r()*400|0)),indexed,old),b=a.clone()
 use(own);a.computeVertexNormals();a.computeBoundingBox();a.computeBoundingSphere()
 use(swift);b.computeVertexNormals();b.computeBoundingBox();b.computeBoundingSphere()
 assert.equal(bits(a.attributes.normal.array),bits(b.attributes.normal.array));assert.deepEqual(a.boundingBox,b.boundingBox);assert.equal(a.boundingSphere.radius,b.boundingSphere.radius);shapes++
}
// What the quick loops do not know goes the old way: packed numbers, four to a corner, a hole in the list.
const packed=new T.BufferAttribute(new Int16Array([0,0,0,32767,0,0,0,-32767,16384]),3,true),four=new T.BufferAttribute(new Float32Array([1,2,3,9,-4,5,6,9]),4),hole=new T.BufferAttribute(new Float32Array([1,2,3,NaN,5,6]),3)
for(const at of [packed,four,hole,new T.BufferAttribute(new Float32Array(0),3)]){const a=own.box.call(new T.Box3(),at),b=swift.box.call(new T.Box3(),at);assert.deepEqual(a.min.toArray(),b.min.toArray());assert.deepEqual(a.max.toArray(),b.max.toArray())}
// A picture in the notes of a finish is not packed when the finish is copied.
const m=new T.MeshStandardMaterial();m.userData={own:1,map:new T.Texture()};const c=m.clone();assert.equal(c.userData.own,1);assert(c.userData.map)
// Carving gives the same pieces, in the same order, as counting corners by name.
const {islands,carve}=await import('../src/carve.js')
function named(mesh,weld=1e4){
 const g=mesh.geometry,p=g.attributes.position,at=i=>g.index?g.index.getX(i):i,all=(g.index?g.index.count:p.count)/3,parent=[],owner=new Map(),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
 for(let t=0;t<all;t++){parent.push(t);for(let k=0;k<3;k++){const i=at(3*t+k),key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*weld)).join();if(owner.has(key))parent[find(t)]=find(owner.get(key));else owner.set(key,t)}}
 const o=new Map();for(let t=0;t<all;t++){const k=find(t);o.has(k)?o.get(k).push(t):o.set(k,[t])}return [...o.values()].sort((a,b)=>b.length-a.length)
}
for(let k=0;k<20;k++){
 const parts=Array.from({length:7},()=>new T.BoxGeometry(r(),r(),r(),1+(r()*3|0)).translate((r()-.5)*90,(r()-.5)*9,(r()-.5)*90)),n=parts.reduce((s,g)=>s+g.index.count,0),p=new Float32Array(n*3);let q=0
 for(const g of parts)for(let i=0;i<g.index.count;i++){const j=g.index.getX(i);for(const f of ['getX','getY','getZ'])p[q++]=g.attributes.position[f](j)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const mesh=new T.Mesh(g),scene=new T.Scene();mesh.rotation.y=r();scene.add(mesh);mesh.updateWorldMatrix(true,false)
 assert.deepEqual(islands(mesh).map(o=>o.list),named(mesh))
 const whole=p.slice(),want=islands(mesh)[2],list=[...want.list].sort((a,b)=>a-b),box=want.box.clone().expandByScalar(1e-4),got=carve(mesh,box,{scene}).children[0].geometry.attributes.position.array
 assert.deepEqual(got,Float32Array.from(list.flatMap(t=>[...whole.subarray(9*t,9*t+9)])))
}
console.log('ok swift:',shapes,'shapes bit for bit, islands and pieces the same')
