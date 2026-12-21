// Check that shelf fungi are attached at rest, using the playable meshes.
import * as T from 'three'
import assert from 'node:assert/strict'
import {camp} from '../src/camp.js'
import {ground,trail} from '../src/landscape.js'

// No rasterization needed for the procedural paint and cloth textures.
const blank=new Proxy({},{get:()=>()=>blank})
globalThis.document={createElement:()=>({getContext:()=>blank})}
T.TextureLoader.prototype.load=()=>new T.Texture()
const props={}
camp({scene:new T.Scene(),ground,trail,block(){},spot(){},props})
const mat=new T.MeshBasicMaterial({side:T.BackSide})
const inside=(mesh,point)=>{
 const ray=new T.Raycaster(point,new T.Vector3(.27,.68,.51).normalize())
 return ray.intersectObject(mesh,false).length>0
}
function part(p,start,count){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p.array.subarray(start*3,(start+count)*3),3))
 return new T.Mesh(geo,mat)
}
const tally={patches:0,shelves:0,rootInTrunk:0,tipInCap:0}
for(const patch of props.patches)for(const season of [1,2]){
 const log=patch.deadwood[season]
 if(!log)continue
 tally.patches++
 const growth=patch.seasonal[season]
 const stems=growth.children.find(m=>m.material.color.getHex()===0xe7c18c).geometry.attributes.position
 const caps=growth.children.find(m=>m.material.color.getHex()===(season===1?0xd9d1be:0xe1b570)).geometry.attributes.position
 const logs=log.geometry.attributes.position
 // Each complete plant has four eight-sided tapers. Their caps follow
 // in the same order in a separate material batch.
 const stride=season===1?96:96+588 // The spring fan has a second pale layer.
 assert.equal(stems.count,16*stride)
 assert.equal(caps.count,16*432)
 assert.equal(logs.count,4*2*204)
 for(let i=0;i<16;i++){
  const trunk=part(logs,Math.floor(i/4)*408,204)
  const cap=part(caps,i*432,432)
  const root=new T.Vector3().fromBufferAttribute(stems,i*stride+72)
  const tip=new T.Vector3().fromBufferAttribute(stems,i*stride+48)
  tally.shelves++
  if(inside(trunk,root))tally.rootInTrunk++
  if(inside(cap,tip))tally.tipInCap++
 }
}
console.log(JSON.stringify(tally,null,2))
assert(tally.patches>0)
assert.equal(tally.rootInTrunk,tally.shelves)
assert.equal(tally.tipInCap,tally.shelves)
