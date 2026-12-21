// Check the harvestable wood fungi at their real trail coordinates.
import assert from 'node:assert/strict'
import * as T from 'three'
import {wildPatch} from '../src/woodland.js'
import {fresh,climate,harvest} from '../src/life.js'
import {gatheringSites} from '../src/landscape.js'

const scene=new T.Scene(),state=fresh()
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)

// Stem and cap are separate indexed surfaces in one mesh. Follow shared
// vertices so tessellation changes and the small dryad scales don't matter.
function surfaces({geometry},base){
 const pos=geometry.attributes.position,idx=geometry.index.array
 const parent=Int32Array.from({length:pos.count},(_,i)=>i)
 const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
 let nearest=0,dist=Infinity
 const v=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  const d=v.fromBufferAttribute(pos,i).distanceToSquared(base)
  if(d<dist){dist=d;nearest=i}
 }
 for(let i=0;i<idx.length;i+=3){
  const a=root(idx[i])
  parent[root(idx[i+1])]=a
  parent[root(idx[i+2])]=a
 }
 const stem=[],cap=[],foot=root(nearest)
 for(const i of idx)(root(i)===foot?stem:cap).push(i)
 assert.ok(stem.length&&cap.length,'expected a stem and a cap')
 const surface=indices=>new T.Mesh(new T.BufferGeometry().setAttribute('position',pos).setIndex(indices),material)
 return [surface(stem),surface(cap)]
}

// A cap alone brushing the tree cannot stand in for a rooted stalk.
function attachment(stem,cap,wood,base){
 const pos=stem.geometry.attributes.position,idx=stem.geometry.index.array
 const a=new T.Vector3(),d=new T.Vector3()
 let rooted=false,joined=false
 for(let j=0;j<idx.length&&!(rooted&&joined);j++){
  const i=idx[j],k=idx[j%3===2?j-2:j+1]
  if(i>=k)continue // visit each shared edge once
  a.fromBufferAttribute(pos,i)
  d.fromBufferAttribute(pos,k).sub(a)
  ray.far=d.length()
  ray.set(a,d.normalize())
  if(!rooted&&a.distanceTo(base)<.023)
   rooted=ray.intersectObject(wood,true).some(hit=>hit.point.distanceTo(base)<.02)
  if(!joined)joined=ray.intersectObject(cap,false).length>0
 }
 ray.far=Infinity
 return {rooted,joined}
}

// Sample the projected cap, excluding empty corners of the footprint.
// The stump and neighbouring mushrooms can both cover a picking target.
function exposure(patch,picked,cap){
 const {min,max}=picked.geometry.boundingBox
 const p=new T.Vector3(),n=9
 let visible=0,total=0
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  p.set(min.x+(max.x-min.x)*(i+.5)/n,max.y+1,min.z+(max.z-min.z)*(j+.5)/n)
  ray.set(p,down)
  if(!ray.intersectObject(cap,false).length)continue
  total++
  const first=ray.intersectObjects([patch.growth,patch.yielding],true)[0]
  if(first?.object===picked)visible++
 }
 return visible/total
}

for(const [season,name] of [[1,'Oyster mushrooms'],[1,'Velvet shanks'],[2,'Dryad’s saddle']]){
 const i=harvest[season].indexOf(name)
 assert.ok(i>=0,name+' missing from seasonal harvest')
 const patch=wildPatch(scene,i,...gatheringSites[i])
 state.day=8*season
 patch.sync(state,climate(state))
 scene.updateMatrixWorld(true)
 assert.equal(patch.name,name)
 assert.equal(patch.parts.length,4)
 assert.ok(patch.growth.visible&&patch.yielding.visible,name+' hidden before harvest')
 let minimum=1
 for(const [n,{base,picked}] of patch.parts.entries()){
  const label=name+' #'+(n+1)
  const [stem,cap]=surfaces(picked,base)
  const {rooted,joined}=attachment(stem,cap,patch.growth,base)
  assert.ok(rooted,label+' stem does not meet the stump at its base')
  assert.ok(joined,label+' stem is detached from cap')
  const ratio=exposure(patch,picked,cap)
  assert.ok(ratio>=1/3,label+' cap exposure '+Math.round(100*ratio)+'%')
  minimum=Math.min(minimum,ratio)
  stem.geometry.dispose();cap.geometry.dispose()
 }
 console.log(name,patch.parts.length,'attached, minimum cap exposure',Math.round(100*minimum)+'%')
}
