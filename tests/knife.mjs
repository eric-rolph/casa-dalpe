// Validate the whole forged blade and its cutting line, including both
// directions of the stroke. z runs across the trough, x runs along it.
import assert from 'node:assert/strict'
import * as T from 'three'
import {house} from '../src/houses.js'
import {stage} from './stage.mjs'
import {troughPads} from '../src/toolHands.js'

// Test the actual curved pad mesh against all seven outer stave faces.
// 87 mm to their axes, 37 mm deep, 46 mm wide.
for(const pad of troughPads()){
 const p=pad.attributes.position
 let gap=Infinity
 for(let i=0;i<p.count;i++)for(let k=-3;k<=3;k++){
   const y=p.getY(i),z=p.getZ(i),a=k*.443
   const cross=Math.abs(y*Math.sin(a)+z*Math.cos(a))
   const d=z*Math.sin(a)-y*Math.cos(a)
   if(cross<.023&&d>0)gap=Math.min(gap,d-.1055)
 }
 assert.ok(gap>=-.0002&&gap<.004,'finger to stave '+gap)
 pad.dispose()
}
T.TextureLoader.prototype.load=()=>new T.Texture()
const results=[]
for(const id of ['A','B']){
 const scene=new T.Scene(), update=house({id,scene,x:0,y:0,z:0,angle:0,block(){}})
 for(let k=0;k<8;k++){
  const step=stage(scene,update,id,k,false,'gutter'),site=step.parent
  const blade=site.getObjectByName('Hollow drawknife'),p=blade.geometry.attributes.position
  const trough=site.children.find(o=>o.children.some(c=>c.userData.borrowed))
  const edges=new Map(),front=[]
  const point=i=>new T.Vector3().fromBufferAttribute(p,i)
  const key=i=>point(i).toArray().map(q=>Math.round(1e6*q)).join(',')
  for(let i=0;i<p.count;i+=3){
   const a=point(i),b=point(i+1),c=point(i+2)
   assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-20)
   for(let j=0;j<3;j++){
    const e=[key(i+j),key(i+(j+1)%3)].sort().join('/')
    edges.set(e,(edges.get(e)||0)+1)
    const q=point(i+j)
    if(q.x*(k%2?1:-1)>.025&&q.y<.066&&Math.hypot(q.y+.012*q.x-.0685,q.z)>.068)front.push(q)
   }
  }
  const openEdges=[...edges.values()].filter(n=>n!==2).length
  assert.equal(openEdges,0)
  // Ray from inside the channel along the inward normal reversed.
  // Compare each of seven edge tangencies with a real hit on a stave.
  const staves=trough.children.filter(m=>m.isMesh)
  assert.equal(staves.length,2,'both timber halves are present alongside the hand rig')
  for(const m of staves)m.material.side=T.DoubleSide
  site.updateMatrixWorld(true)
  let worst=0
  const ray=new T.Raycaster()
  for(let sample=0;sample<=100;sample++){
   step.move(sample/100)
   const center=blade.parent.position
   for(let f=-3;f<=3;f++){
    const a=f*.443,dir=new T.Vector3(0,-Math.cos(a),Math.sin(a))
    const edge=front.reduce((u,v)=>Math.abs(u.z-.0685*dir.z)<Math.abs(v.z-.0685*dir.z)?u:v)
    const t=center.clone().add(edge)
    ray.set(t.clone().addScaledVector(dir,-.018),dir)
    const hit=ray.intersectObjects(staves,false)[0]
    assert.ok(hit)
    worst=Math.max(worst,Math.abs(.018-hit.distance))
   }
  }
  assert(worst<.00001,String(worst))
  results.push({id,bay:k+1,openEdges,strokeSamples:101,tangencies:707,worstGapMm:+(1000*worst).toFixed(5)})
 }
}
console.log(JSON.stringify(results,null,2))
