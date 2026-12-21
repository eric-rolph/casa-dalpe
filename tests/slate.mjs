// Exercise the hand placement stages with the same meshes and draw ranges as the rig.
import assert from 'node:assert/strict'
import * as T from 'three'
import {house} from '../src/houses.js'
import {stage} from './stage.mjs'
T.TextureLoader.prototype.load=()=>new T.Texture()
const mm=v=>+(1000*v).toFixed(5), report=[]
const ray=new T.Raycaster()
function hits(mesh){
 mesh.material.side=T.DoubleSide
 const hits=ray.intersectObject(mesh,false)
 assert.ok(hits.length,'missing bearing surface '+mesh.name)
 return hits
}
function support(slate,shoe){
 assert.ok(slate.visible&&shoe.visible)
 assert.deepEqual(slate.geometry.drawRange,{start:36,count:114}) // omit the installed bedding
 const pad=shoe.children[1]
 pad.geometry.computeBoundingBox()
 const half=pad.geometry.boundingBox.max
 const axis=new T.Vector3(0,1,0).transformDirection(pad.matrixWorld)
 const gaps=[]
 // Traverse the leather and then the loose stone on the same normal.
 for(const x of [-.65,0,.65])for(const z of [-.65,0,.65]){
  ray.set(pad.localToWorld(new T.Vector3(x*half.x,-.08,z*half.z)),axis)
  gaps.push(hits(slate)[0].distance-hits(pad).at(-1).distance)
 }
 return gaps
}
for(const id of ['A','B']){
 const scene=new T.Scene(),update=house({id,scene,x:0,y:0,z:0,angle:0,block(){}})
 const timber=scene.getObjectByName(id+'/larch')
 scene.updateMatrixWorld(true)
 const gaps=[],feet=[]
 let stones=0,returns=0
 for(let level=0;level<8;level++){
  const first=stage(scene,update,id,level,false,'roof'),site=first.parent
  const rests=site.children.filter(o=>o.name==='Slate staging trestle')
  const tested=new Set()
  for(let step=first;step.choices;step=first.current()){
   const active=rests.filter(o=>o.visible)
   assert.equal(active.length,1)
   const [rest]=active,shoes=rest.children.filter(o=>o.isGroup)
   const loose=step.choices()
   site.updateMatrixWorld(true)
   if(!tested.has(rest)){
    tested.add(rest)
    assert.equal(loose.length,shoes.length)
    for(const foot of [rest.children[1],rest.children[4]]){
     const down=new T.Vector3(0,-1,0).transformDirection(foot.matrixWorld)
     ray.set(foot.localToWorld(new T.Vector3(0,.15,0)),down)
     feet.push(hits(timber)[0].distance-hits(foot).at(-1).distance)
    }
   }
   // Choose out of order. Check the waiting pieces after each lift.
   for(const s of loose)gaps.push(...support(s.m,shoes[s.i]))
   const pick=loose.at(-1)
   step.choose(pick)
   step.move(.95)
   assert.equal(rest.visible,loose.length>1)
   step.move(0)
   site.updateMatrixWorld(true)
   assert.ok(rest.visible)
   gaps.push(...support(pick.m,shoes[pick.i]))
   returns++
   step.move(1)
   step.done()
   stones++
  }
  assert.equal(tested.size,rests.length)
  assert.ok(tested.size>0&&rests.every(o=>!o.visible))
  assert.equal(first.current().mode,'tap')
 }
 report.push({id,stones,returns,trestles:feet.length/2,shoeProbes:gaps.length,
  minShoeGapMm:mm(Math.min(...gaps)),maxShoeGapMm:mm(Math.max(...gaps)),
  footProbes:feet.length,maxFootErrorMm:mm(Math.max(...feet.map(Math.abs)))})
}
console.log(JSON.stringify(report,null,2))
for(const r of report){
 assert.ok(r.minShoeGapMm>-.004&&r.maxShoeGapMm<.004)
 assert.ok(r.maxFootErrorMm<.004)
}
