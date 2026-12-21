// Sample a conservative envelope along the handle and a sphere enclosing the head.
// Include the maximum free wrist deviation in every direction on the lifting arc.
import {Object3D,Vector3,Line3,CatmullRomCurve3} from 'three'
import {stir,scoop,serve,shape,handle} from '../src/ladle.js'
import assert from 'node:assert/strict'
const V=(...p)=>new Vector3(...p),L=(a,b)=>new Line3(V(...a),V(...b))
const stand=[L([0,0,-.75],[0,1.86,.08])]
const bail=[L([0,1.05,0],[0,1.61,0])]
for(const d of [-1,1]){
 stand.push(L([d*.71,-.018,.33],[-d*.0994,1.86,-.03]))
 const a=new CatmullRomCurve3([[d*.294,.714,0],[d*.336,.747,0],[d*.222,.952,0],[0,1.079,0]].map(p=>V(...p))).getPoints(54)
 for(let i=1;i<a.length;i++)bail.push(new Line3(a[i-1],a[i]))
}
const pot=L([.308*(.64-.072),.455+.329*.08,0],[.308*.90,.455+.329*.9,0])
const rim=L([.308*.90,.455+.329*.9,0],[.308*.90,.784,0])
const handleAxis=L(...handle)
const samples=[[V(),Math.max(...shape)]]
for(let i=0;i<=32;i++)samples.push([handleAxis.at(i/32,V()),.022])
const q=V(),work=V(),o=new Object3D(),pos=V()
const gap=(p,line)=>line.closestPointToPoint(p,true,work).distanceTo(p)
const result={}
for(const [name,move] of Object.entries({stir,scoop,serve})){
 const best={wall:Infinity,lip:Infinity,support:Infinity,bail:Infinity,bowl:Infinity}
 const check=(n,d)=>best[n]=Math.min(best[n],d)
 for(let j=0;j<=500;j++){
  const t=j/500
  move(o,t)
  o.updateMatrix()
  for(const [p,r] of samples){
   const radius=r+(name==='scoop'?.022*Math.sin(Math.PI*t):0)
   pos.copy(p).applyMatrix4(o.matrix)
   q.set(Math.hypot(pos.x,pos.z),pos.y,0)
   check('wall',Math.min(gap(q,pot),gap(q,rim))-radius)
   check('lip',Math.hypot(q.x-.304,q.y-.784)-.012-radius)
   for(const leg of stand)check('support',gap(pos,leg)-.026-radius)
   for(const segment of bail)check('bail',gap(pos,segment)-(segment===bail[0]?.055:.013)-radius)
   check('bowl',Math.hypot(Math.hypot(pos.x-.423,pos.z-.76)-.156,pos.y-.484)-.006-radius)
  }
 }
 result[name]=Object.fromEntries(Object.entries(best).map(([k,v])=>[k,Math.floor(v*10000)/10]))
}
console.log(JSON.stringify({unit:'millimetres',posesPerStage:501,minimumClearance:result},null,2))
assert(Object.values(result).every(v=>Object.values(v).every(n=>n>0)))
