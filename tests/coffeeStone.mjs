// Sample the finished slabs, including either side of the joint, with a
// moka-sized foot. A jagged rim on the outside is intentional.
import * as T from 'three'
import assert from 'node:assert/strict'
import {found} from '../src/plans.js'
import {pieces} from '../src/day/houses.js'
const bench=[...pieces(found)].find(s=>s.name==='Bench'),top=found.sole.bench.top
const slabs=[],a=new T.Vector3(),d=new T.Vector3(0,-1,0),t=new T.Vector3()
let count=0
bench.cut({take(heap,triangles){
 if(count++>=2)return
 const p=i=>new T.Vector3().fromArray(heap.p,i*3)
 for(let i=0;i<triangles.length;i+=3){
  const s=triangles.slice(i,i+3).map(p)
  if(T.Triangle.getNormal(...s,t).y>.6)slabs.push(s)
 }
}})
function hit(x,z){
 a.set(x,top+.1,z)
 let best=-Infinity
 for(const s of slabs)if(new T.Ray(a,d).intersectTriangle(...s,false,t))best=Math.max(t.y,best)
 return best
}
let tilt=0,n=0,edge=0
for(const z of [.11,.2,.28,.31])for(let i=0;i<=165;i++){
 const x=1.27+i*.01
 let lo=Infinity,hi=-Infinity,feet=0
 for(let j=0;j<12;j++){
  const b=j*Math.PI/6,h=hit(x+.032*Math.cos(b),z+.032*Math.sin(b))
  if(!Number.isFinite(h))continue
  lo=Math.min(lo,h);hi=Math.max(hi,h);feet++
 }
 assert(feet>=10,[x,z,feet].join('/'))
 edge=Math.max(edge,Math.abs(top-lo))
 tilt=Math.max(tilt,Math.atan2(hi-lo,.064)*180/Math.PI)
 n++
}
console.log(n,'positions. Largest change across a 64 mm foot',+tilt.toFixed(3),'degrees. Wear',+(edge*1000).toFixed(2),'mm')
assert(tilt<3&&edge<.006)
