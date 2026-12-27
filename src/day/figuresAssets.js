import * as T from 'three'

// This reader is deliberately limited to the local, single-skin figure packs.
// There are no URI dependencies in them. In particular, an embedded image can
// never initiate another request. Share immutable geometry and decoded maps,
// never the changing skeleton, morph weights, uniforms or materials.
const pools=new Map()
const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5126:Float32Array}
const semantic={
 POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color',
 JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight',_ALONG:'hairAlong',_CARE:'hairCare'
}
function acquire(key,start){
 let p=pools.get(key)
 if(!p){
  p={count:0,resource:Promise.resolve().then(start)}
  pools.set(key,p)
 }
 p.count++
 let kept=true
 return {ready:p.resource,drop(){
  if(!kept)return
  kept=false
  if(--p.count===0){
   pools.delete(key)
   p.resource.then(value=>value.dispose(),()=>{})
  }
 }}
}
async function bytes(name){
 const path='./assets/day-figure-'+name
 const src=globalThis.CASA_ART?.[path]??path
 if(src!==path&&!src.startsWith('data:'))throw Error('Invalid local art for '+path)
 const r=await fetch(src)
 if(!r.ok)throw Error('Missing local figure file '+path+' ('+r.status+')')
 return r.arrayBuffer()
}
function unpack(data,id){
 const view=new DataView(data)
 if(data.byteLength<28||view.getUint32(0,true)!==0x46546c67||
    view.getUint32(4,true)!==2||view.getUint32(8,true)!==data.byteLength)throw Error('Invalid figure pack '+id)
 const n=view.getUint32(12,true),start=n+28
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)))
 const about=g.nodes[0].extras
 if(about.id!==id||g.skins.length!==1||g.buffers.length!==1||g.buffers[0].byteLength+start!==data.byteLength)
  throw Error('Unexpected figure pack '+id)
 function block(i){
  const b=g.bufferViews[i],at=start+(b.byteOffset||0)
  if(b.buffer||at<start||at+b.byteLength>data.byteLength)throw Error('Invalid figure block '+id)
  return at
 }
 function attribute(i){
  const a=g.accessors[i],Type=types[a.componentType],size=width[a.type]
  if(!Type||!size||a.count>65535)throw Error('Invalid figure attribute '+id)
  const dst=new Type(size*a.count)
  if(a.bufferView!==undefined){
   const j=a.bufferView,stride=(g.bufferViews[j].byteStride||size*Type.BYTES_PER_ELEMENT)/Type.BYTES_PER_ELEMENT
   const src=new Type(data,block(j),stride*a.count)
   if(stride===size)dst.set(src)
   else for(let k=0;k<a.count;k++)for(let c=0;c<size;c++)dst[k*size+c]=src[k*stride+c]
  }
  if(a.sparse){
   const {count,indices,values}=a.sparse
   const entries=new Uint16Array(data,block(indices.bufferView),count)
   const changes=new Type(data,block(values.bufferView),count*size)
   for(let k=0;k<count;k++)for(let c=0;c<size;c++)dst[entries[k]*size+c]=changes[k*size+c]
  }
  return new T.BufferAttribute(dst,size,!!a.normalized)
 }
 const pieces=g.meshes.map(m=>{
  const p=m.primitives[0],geometry=new T.BufferGeometry()
  geometry.name=m.name
  for(const [key,a] of Object.entries(p.attributes)){
   if(!semantic[key])continue
   let b=attribute(a)
   if(key==='POSITION'){
    // Undo the shared .97 m quantisation origin here. The skeleton then
    // binds in scene metres, including for CPU contact and picking.
    const position=new Float32Array(3*b.count)
    for(let i=0;i<position.length;i++)position[i]=b.array[i]/32767+about.base[i%3]
    b=new T.BufferAttribute(position,3)
   }
   geometry.setAttribute(semantic[key],b)
  }
  geometry.setIndex(attribute(p.indices))
  if(p.targets){
   geometry.morphTargetsRelative=true
   for(const [key,tag] of [['POSITION','position'],['NORMAL','normal']]){
    if(p.targets[0][key]===undefined)continue
    geometry.morphAttributes[tag]=p.targets.map((t,k)=>{
     const b=attribute(t[key])
     b.name=m.extras.targetNames[k]
     return b
    })
   }
  }
  const level=m.name.endsWith('_far')?2:m.name.endsWith('_mid')?1:0
  return {geometry,level,material:g.materials[p.material]}
 })
 const nodes=g.skins[0].joints.map(i=>g.nodes[i])
 const blobs=g.images.map(im=>{
  const i=im.bufferView
  if(im.uri||im.mimeType!=='image/webp')throw Error('Nonlocal image in '+id)
  return new Blob([new Uint8Array(data,block(i),g.bufferViews[i].byteLength)],{type:im.mimeType})
 })
 return {pieces,nodes,about,blobs}
}
async function bitmap(blob){
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}
  catch(error){if(typeof Image!=='function')throw error}
 }
 if(typeof Image!=='function')throw Error('Local WebP decoding is unavailable')
 const img=new Image(),url=URL.createObjectURL(blob)
 try{
  img.src=url
  await img.decode()
  return img
 }finally{URL.revokeObjectURL(url)}
}
async function texture(blob,colour){
 const im=await bitmap(blob),t=new T.Texture(im)
 t.flipY=false
 t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace
 t.anisotropy=colour?4:2
 t.needsUpdate=true
 t.addEventListener('dispose',()=>im.close?.())
 return t
}
async function load(id){
 const {pieces,about,nodes,blobs}=unpack(await bytes(id+'.glb'),id)
 const maps=[],sheets={},leases=[]
 const dispose=()=>{
  for(const {geometry} of pieces)geometry.dispose()
  for(const map of maps)map?.dispose()
  for(const ticket of leases)ticket.drop()
 }
 const jobs=[]
 for(const name of ['strand','locks']){
  if(!pieces.some(p=>p.material.name===name))continue
  const file=name==='strand'?'strands.webp':'locks.webp'
  const ticket=acquire(file,async()=>texture(new Blob([await bytes(file)],{type:'image/webp'}),false))
  leases.push(ticket)
  jobs.push(ticket.ready.then(t=>{sheets[name]=t}))
 }
 const colours=new Set(pieces.map(p=>p.material.pbrMetallicRoughness.baseColorTexture?.index))
 // Bound concurrent decodes. Wait for both workers before releasing anything
 // on an error, so a late decode cannot leak or close another visitor's sheet.
 let index=0
 async function decode(){
  while(index<blobs.length){
   const i=index++
   maps[i]=await texture(blobs[i],colours.has(i))
   blobs[i]=null
  }
 }
 const result=await Promise.allSettled([...jobs,decode(),decode()])
 const bad=result.find(v=>v.status==='rejected')
 if(bad){dispose();throw bad.reason}
 return {pieces,about,nodes,maps,sheets,dispose}
}
export function borrow(id){return acquire(id,()=>load(id))}
