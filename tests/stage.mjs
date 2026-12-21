import assert from 'node:assert/strict'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {setup} from '../src/restoration.js'
const vec=p=>p?.isVector3?p.clone():new T.Vector3(...p)

// Match rig.js primitives. Keep the actual house draw ranges, restoration
// slices, stage entry and motion callbacks. No DOM, sound or renderer needed.
export function stage(scene,update,id,level,crank=true,kind='beam'){
 const root=new T.Group()
 const put=(o,pos,parent)=>{o.position.copy(vec(pos));parent.add(o);return o}
 const mesh=(g,m,p,parent)=>put(new T.Mesh(g,typeof m==='number'?mat(m):m),p,parent)
 const mat=color=>new T.MeshBasicMaterial({color})
 let step
 setup({
  scene,level,id:id+kind,kind,state:{rack:false,build:{[id+kind]:level},winch:crank},
  camera:new T.PerspectiveCamera(),hide(o){if(o)o.visible=false},refreshCount(){},
  game:{preview(h,k,n){assert.equal(h,id);update({[k]:n/8})}},
  update(tick){tick(0)},cleanup(){},view(){},light(){},sound(){},save(){},finish(){},step(s){step=s},
  mesh,mat,tween(duration,tick,done){tick?.(1);done?.()},wood:mat,metal:mat,
  group(p=[0,0,0],parent=root){return put(new T.Group(),p,parent)},
  box(m,p,size,round,parent){return mesh(new RoundedBoxGeometry(...size,1,round),m,p,parent)},
  sphere(m,p,size,parent){
   const o=mesh(new T.SphereGeometry(1,18,11),m,p,parent)
   o.scale.copy(vec(size))
   return o
  },
  rod(m,a,b,ra,rb=ra,parent=root,n=12){
   const A=vec(a),B=vec(b)
   const o=mesh(new T.CylinderGeometry(rb,ra,A.distanceTo(B),n),m,A.clone().lerp(B,.5),parent)
   o.quaternion.setFromUnitVectors(vec([0,1,0]),B.sub(A).normalize())
   return o
  }
 })
 assert.equal(step.mode,kind==='gutter'?'scrub':kind==='beam'&&id==='B'&&crank?'turn':'place')
 step.current=()=>step
 return step
}
