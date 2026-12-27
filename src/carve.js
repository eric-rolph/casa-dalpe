import * as T from 'three'

// Books, jars, doors and curtains were drawn into large shared batches.
// Lift the triangles of one object into a mesh of its own. The copy keeps
// its original coordinates under a compensating matrix, so grain, soot and
// snow shaders keyed to position look exactly as they did in the batch.
const a=new T.Vector3()
const tris=g=>(g.index?g.index.count:g.attributes.position.count)/3
const corner=(g,i)=>g.index?g.index.getX(i):i

// A shelf and everything on it can be a single batch. A jar fits the pick
// box only if the first corner of each triangle fits. Those corners stay put
// even after a previous pick folded the triangles onto them.
const chunk=64,scans=new WeakMap()
function ranges(mesh,world){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index,m=world?mesh.matrixWorld:null
 const last=scans.get(g)
 if(last&&last.p===p&&last.ix===ix&&last.pv===p.version&&last.iv===ix?.version&&
  (m?last.m?.equals(m):!last.m))return last.boxes
 const boxes=[],n=tris(g)
 let b
 for(let t=0;t<n;t++){
  if(t%chunk===0){b=new T.Box3();boxes.push(b)}
  a.fromBufferAttribute(p,corner(g,3*t))
  b.expandByPoint(m?a.applyMatrix4(m):a)
 }
 scans.set(g,{p,ix,pv:p.version,iv:ix?.version,m:m?.clone(),boxes})
 return boxes
}

// Join triangles that share a corner. Returns lists of triangle numbers with
// their bounds, largest first. Useful for finding one jar in a row of six.
export function islands(mesh,box,weld=1e4){
 const g=mesh.geometry,p=g.attributes.position,parent=[],owner=new Map(),mine=[]
 const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
 for(let t=0;t<tris(g);t++){
  if(box&&![0,1,2].every(k=>box.containsPoint(a.fromBufferAttribute(p,corner(g,3*t+k)))))continue
  const n=mine.length;mine.push(t);parent.push(n)
  for(let k=0;k<3;k++){
   // One number for two directions, the third in a list of its own.
   const i=corner(g,3*t+k),flat=Math.round(p.getX(i)*weld)*67108864+Math.round(p.getY(i)*weld),up=Math.round(p.getZ(i)*weld)
   let row=owner.get(flat);if(!row)owner.set(flat,row=new Map())
   const was=row.get(up);if(was!==undefined)parent[find(n)]=find(was);else row.set(up,n)
  }
 }
 const groups=new Map()
 mine.forEach((t,n)=>{
  const k=find(n)
  if(!groups.has(k))groups.set(k,{list:[],box:new T.Box3()})
  const o=groups.get(k);o.list.push(t)
  for(let j=0;j<3;j++)o.box.expandByPoint(a.fromBufferAttribute(p,corner(g,3*t+j)))
 })
 return [...groups.values()].sort((x,y)=>y.list.length-x.list.length)
}

function extract(mesh,list){
 const g=mesh.geometry,out=new T.BufferGeometry(),index=new Uint32Array(list.length*3)
 let end=0
 for(const t of list)for(let k=0;k<3;k++)index[end++]=corner(g,3*t+k)
 for(const [name,attr] of Object.entries(g.attributes)){
  const n=attr.itemSize,arr=new attr.array.constructor(index.length*n)
  const from=attr.isInterleavedBufferAttribute?attr.data.array:attr.array,step=attr.isInterleavedBufferAttribute?attr.data.stride:n,off=attr.offset||0
  for(let j=0,m=index.length,q=0;j<m;j++){const i=index[j]*step+off;for(let k=0;k<n;k++)arr[q++]=from[i+k]}
  out.setAttribute(name,new T.BufferAttribute(arr,n,attr.normalized))
 }
 // Fold the originals onto one corner. They keep their place in the draw
 // range, so the repair stages still count the same triangles.
 const seen=scans.get(g)
 if(g.index){
  for(const t of list){const i=g.index.getX(3*t);g.index.setX(3*t+1,i);g.index.setX(3*t+2,i)}
  if(seen&&seen.ix===g.index&&seen.iv===g.index.version)seen.iv++
  g.index.needsUpdate=true
 }else{
  const p=g.attributes.position
  g.userData.whole??=p.array.slice()
  for(const t of list)for(let k=1;k<3;k++)p.setXYZ(3*t+k,p.getX(3*t),p.getY(3*t),p.getZ(3*t))
  if(seen&&seen.p===p&&seen.pv===p.version)seen.pv++
  p.needsUpdate=true
 }
 return out
}

const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}

// where: Box3 or list of Box3 in the local space of the source meshes, or a
// function (box of one island) => boolean. pivot: optional local point.
// also: Map from a mesh to a Set of triangle numbers that come along anyway.
// Where they went is noted in userData.also of the new part.
export function carve(sources,where,{pivot=null,name='',scene,world=false,also=null}={}){
 const meshes=[sources].flat().filter(Boolean),pieces=[],bounds=new T.Box3()
 const boxes=typeof where==='function'?null:[where].flat()
 for(const mesh of meshes){
  mesh.updateWorldMatrix(true,false)
  let list=[]
  if(boxes){
   const g=mesh.geometry,p=g.attributes.position,all=tris(g),m=mesh.matrixWorld
   const inside=(b,i)=>{a.fromBufferAttribute(p,i);return b.containsPoint(world?a.applyMatrix4(m):a)}
   const spans=all>512?ranges(mesh,world):null
   for(let start=0;start<all;start+=chunk){
    const span=spans?.[start/chunk],end=Math.min(all,start+chunk)
    for(const b of boxes){
     if(span&&!b.intersectsBox(span))continue
     for(let t=start;t<end;t++)if(inside(b,corner(g,3*t))&&inside(b,corner(g,3*t+1))&&inside(b,corner(g,3*t+2)))list.push(t)
    }
   }
   if(boxes.length>1)list=[...new Set(list)]
  }else for(const o of islands(mesh))if(where(o.box,o,mesh))list.push(...o.list)
  const extra=also?.get(mesh);if(extra)list=[...new Set([...list,...extra])]
  if(!list.length)continue
  list.sort((x,y)=>x-y)
  const geo=extract(mesh,list),piece=new T.Mesh(geo,mesh.material)
  piece.name=mesh.name;piece.castShadow=mesh.castShadow;piece.receiveShadow=mesh.receiveShadow
  piece.renderOrder=mesh.renderOrder
  piece.matrixAutoUpdate=false
  piece.userData.from=[mesh,list[0]*3]
  if(extra)piece.userData.also=new Set(list.flatMap((t,i)=>extra.has(t)?i:[]))
  geo.computeBoundingBox()
  bounds.union(geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
  pieces.push([piece,mesh.matrixWorld.clone()])
 }
 if(!pieces.length)throw new Error('Nothing to lift for '+(name||'object'))
 const root=new T.Group();root.name=name
 if(pivot)root.position.copy(pivot),world||root.position.applyMatrix4(meshes[0].matrixWorld)
 else bounds.getCenter(root.position)
 if(!world)meshes[0].getWorldQuaternion(root.quaternion)
 root.updateMatrix()
 const undo=root.matrix.clone().invert()
 for(const [piece,world] of pieces){piece.matrix.multiplyMatrices(undo,world);root.add(piece)}
 ;(scene||top(meshes[0])).add(root)
 // The object exists while its source stage is drawn.
 root.userData.present=()=>pieces.some(([piece])=>{
  const [mesh,start]=piece.userData.from,{start:s,count}=mesh.geometry.drawRange
  return shown(mesh)&&start>=s&&start<s+count
 })
 return root
}
// Lift whatever lies wholly inside a box given in metres on the hillside. It
// looks through every batch that reaches into the box, turned ones included.
export function lift(scene,box,{within=scene,only=null,skip=null,most=60000,...rest}={}){
 const b=new T.Box3(),list=[]
 // Bypass the things already lifted. Only batches still eligible for this
 // pick need their transform updated, including all of their parents.
 const taken=o=>o.userData.touch||o.userData.lifted
 function visit(o){
  if(taken(o))return
  if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.userData.trim&&tris(o.geometry)<=most&&(!only||only.test(o.name))&&!skip?.test(o.name)){
   o.updateWorldMatrix(true,false)
   o.geometry.boundingBox||o.geometry.computeBoundingBox()
   if(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(box))list.push(o)
  }
  for(const child of o.children)visit(child)
 }
 let parent=within.parent
 while(parent&&!taken(parent))parent=parent.parent
 if(!parent)visit(within)
 if(!list.length)throw new Error('Nothing near '+(rest.name||'the box'))
 const root=carve(list,box,{scene,world:true,...rest});root.userData.lifted=true
 return root
}
const top=o=>{while(o.parent)o=o.parent;return o}

// Turn an existing separate mesh or group into an object of its own, with
// the origin at its middle.
export function adopt(object,{pivot=null,name=''}={}){
 object.updateWorldMatrix(true,true)
 const from=object.parent,root=new T.Group(),scene=top(object);root.name=name||object.name
 if(pivot)root.position.copy(pivot)
 else new T.Box3().setFromObject(object).getCenter(root.position)
 object.getWorldQuaternion(root.quaternion)
 scene.add(root);root.updateMatrixWorld(true);root.attach(object)
 // It may have a stage of its own to wait for.
 root.userData.present=()=>object.visible&&shown(from)
 return root
}
