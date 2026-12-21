import {Triangle,Vector3} from 'three'
import {doorFold,doorLeg,sideCloth,legRadius,canopy,yoke} from '../src/doorway.js'
const V=p=>new Vector3(...p)
const results=[]
for(const side of [-1,1]){
 const [head,foot]=doorLeg(side).map(V)
 const faces=[]
 const add=(a,b,c)=>faces.push(new Triangle(V(a),V(b),V(c)))
 for(const s of [-1,1]){
  const f=(i,j)=>doorFold(s,s<0?1-i/24:i/24,j/16)
  for(let j=0;j<16;j++)for(let i=0;i<24;i++){
   add(f(i,j),f(i,j+1),f(i+1,j+1))
   add(f(i,j),f(i+1,j+1),f(i+1,j))
  }
  const [a,b,c,d]=sideCloth(s)
  add(a,b,c);add(a,c,d)
  add(...canopy(s))
 }
 // Distance is 1-Lipschitz. Deduct a half-step for unsampled axis points.
 const samples=300,axis=new Vector3(),closest=new Vector3()
 let gap=Infinity
 for(let i=0;i<=samples;i++){
  axis.lerpVectors(head,foot,i/samples)
  for(const tri of faces){
   tri.closestPointToPoint(axis,closest)
   gap=Math.min(gap,axis.distanceTo(closest))
  }
 }
 const bound=gap-head.distanceTo(foot)/(2*samples)-legRadius
 if(!(bound>.005))throw new Error('Canvas clearance '+bound)
 const [x,y,z,w,h,d]=yoke
 const yokeCenter=new Vector3(x,y,z)
 const blockGap=Math.min(...faces.map(f=>f.closestPointToPoint(yokeCenter,closest).distanceTo(yokeCenter)))-Math.hypot(w,h,d)/2
 if(!(blockGap>.005))throw new Error('Yoke clearance '+blockGap)
 results.push({side,triangles:faces.length,axisSamples:samples+1,minimumClearanceMm:Math.floor(bound*10000)/10,yokeClearanceMm:Math.floor(blockGap*10000)/10})
}
console.log(JSON.stringify(results))
