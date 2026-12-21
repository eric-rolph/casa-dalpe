// Test the stone return between the jamb and shutter using the same meshes
// and motion functions as the real trowel. Use two *infinite* limiting planes,
// extending even past the shutter hardware so this test errs on the safe side.
import * as T from 'three'
import assert from 'node:assert/strict'
import {seams} from '../src/masonry.js'
import {pointLime,pointingTool} from '../src/pointer.js'

const vec=(...p)=>new T.Vector3(...p)
const group=(p,parent)=>{
 const o=new T.Group()
 o.position.set(...p)
 parent.add(o)
 return o
}
const mesh=(geo,material,p,parent)=>{
 const o=new T.Mesh(geo,material)
 o.position.set(...p)
 parent.add(o)
 return o
}
const mat=()=>new T.MeshBasicMaterial()
const r={level:1,mat,metal:mat,mesh,group,
 rod(m,a,b,ra,rb,parent,n=12){
  const A=vec(...a),B=vec(...b)
  const o=mesh(new T.CylinderGeometry(rb,ra,A.distanceTo(B),n),m,A.clone().lerp(B,.5).toArray(),parent)
  o.quaternion.setFromUnitVectors(vec(0,1,0),B.sub(A).normalize())
  return o
 },
 sphere(m,p,size,parent){
  const o=mesh(new T.SphereGeometry(1,18,11),m,p,parent)
  o.scale.set(...size)
  return o
 }
}
const root=new T.Group()
const {trowel,wet}=pointingTool(r,root,mat(),mat(),mat())
const [,x,y,reach]=seams[1]
const at=(u,z)=>vec(x+(1-2*u)*reach,y,z)
const jamb=.88-.061+.125/2,shutter=1.755-1.25*.458*1.02
const poses=501,clearances={}
for(const back of [false,true]){
 const task=back?'smooth':'lay'
 let left=Infinity,right=Infinity
 for(let i=0;i<poses;i++){
  pointLime(trowel,wet,at,i/(poses-1),-1,1,back)
  root.updateMatrixWorld()
  trowel.traverse(o=>{
   if(!o.isMesh||back&&o===wet)return
   const a=o.geometry.attributes.position,e=o.matrixWorld.elements
   for(let j=0;j<a.count;j++){
    const u=a.getX(j)*e[0]+a.getY(j)*e[4]+a.getZ(j)*e[8]+e[12]
    left=Math.min(left,u-jamb)
    right=Math.min(right,shutter-u)
   }
  })
 }
 clearances[task]={toJambMm:Math.floor(left*1e4)/10,toShutterMm:Math.floor(right*1e4)/10}
}
console.log(JSON.stringify({poses,clearances},null,2))
assert(Object.values(clearances).every(c=>c.toJambMm>0&&c.toShutterMm>0))
