// Headless mesh check of the two procedural houses. Textures are immaterial here.
import * as T from 'three'
import {house} from '../src/houses.js'
T.TextureLoader.prototype.load=()=>new T.Texture()
const report=[]
for(const id of ['A','B']){
 const scene=new T.Scene(),data={id,solids:0,meshes:0,vertices:0,bad:0,degenerate:0,stages:[]}
 const update=house({id,scene,x:0,y:0,z:0,angle:0,block(){data.solids++}})
 let eave=-Infinity
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 scene.traverse(o=>{
  if(!o.isMesh)return
  data.meshes++
  const g=o.geometry,p=g.attributes.position
  data.vertices+=p.count
  if(o.name.endsWith('schist'))for(let j=0;j<p.count;j++)if(p.getY(j)>3)eave=Math.max(eave,p.getZ(j))
  for(const {array} of Object.values(g.attributes))for(const x of array)if(!Number.isFinite(x))data.bad++
  const n=g.index?.count||p.count,idx=i=>g.index?.getX(i)??i
  for(let i=0;i<n;i+=3){
   a.fromBufferAttribute(p,idx(i));b.fromBufferAttribute(p,idx(i+1));c.fromBufferAttribute(p,idx(i+2))
   if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-20)data.degenerate++
  }
 })
 for(let i=0;i<=8;i++){
  update(Object.fromEntries(['beam','roof','wall','gutter','home'].map(k=>[k,i/8])))
  let visible=0
  scene.traverseVisible(o=>{
   if(!o.isMesh)return
   const g=o.geometry,n=g.index?.count||g.attributes.position.count
   if(o.name.startsWith('Bcreels/')){
    data.loft??=Array(9).fill(0)
    data.loft[i]+=Math.min(n,g.drawRange.count)/3
   }
   if(g.drawRange.count!==Infinity&&(g.drawRange.count>n||g.drawRange.count%3!==0))data.bad++
   visible+=Math.min(n,g.drawRange.count)/3
  })
  data.stages.push(visible)
 }
 if(id==='B'&&(!data.loft?.[8]||data.loft.slice(0,8).some(Boolean)))throw Error('Storage loft overlaps active hoist')
 // The cup pivots about X. Bound rim, body and handle over the entire pour.
 const extent=Math.max(Math.hypot(.082,.074),.055+.011)
 // The handle runs down the exterior, below the rolled lip.
 const handle=new T.CubicBezierCurve3(new T.Vector3(-.076,.031,0),new T.Vector3(-.149,.043,0),new T.Vector3(-.149,-.055,0),new T.Vector3(-.071,-.042,0))
 const tube=handle.getPoints(200)
 data.handleTop=Math.max(...tube.map(v=>v.y+.008))
 data.freeSpan=Math.min(...tube.slice(16,-16).map(v=>-v.x-.008-(.069+.009*(v.y+.071)/.132)))
 if(data.handleTop>.056||data.freeSpan<=0)data.bad++
 data.eaveZ=eave
 data.minCupClearance=3.797-extent-eave
 if(data.minCupClearance<.05)data.bad++
 report.push(data)
 if(data.bad||data.degenerate)process.exitCode=1
}
console.log(JSON.stringify(report,null,2))
