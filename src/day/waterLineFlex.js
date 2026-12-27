import * as T from 'three'
import {ground} from '../site.js'
import {mainRun} from './waterLineSite.js'

const {sin,cos,PI,min,max,abs}=Math
const V=(...p)=>new T.Vector3(...p)

// At the spring a roll pays out only along the falling line. Once a
// sleeve is engaged the last span hangs from the actual socket instead.
// The rolling end reuses two buffers. Nothing is filed for collisions.
export function cable(game,layout){
 const root=new T.Group(),mat=new T.MeshStandardMaterial({color:0x252e2c,roughness:.61})
 game.dress?.(mat)
 root.name='wl.payout';root.userData.solid=false;game.scene.add(root)
 function mesh(name,geometry){
  const m=new T.Mesh(geometry,mat)
  m.name='wl.'+name;m.receiveShadow=true;m.userData.solid=false
  root.add(m);m.visible=false;return m
 }
 const path=mainRun(layout),knots=[]
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[a,b]=path[i],n=Math.ceil(Math.hypot(a-x,b-z)*5)
  for(let j=i===1?0:1;j<=n;j++){
   const u=x+(a-x)*j/n,v=z+(b-z)*j/n
   knots.push(V(u,ground(u,v)+.017,v))
  }
 }
 const curve=new T.CatmullRomCurve3(knots),sides=6,rows=12
 const points=curve.getSpacedPoints(knots.length-1)
 const main=mesh('fall',new T.TubeGeometry(curve,points.length-1,.016,sides,false))
 const span=mesh('tail',new T.CylinderGeometry(.014,.014,1,sides,rows,true))
 const g=span.geometry,p=g.attributes.position,n=g.attributes.normal
 p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage)
 const centres=Array.from({length:rows+1},()=>V())
 const start=V(),tip=V(),v=V(),r=V(),u=V(),side=V(),last=V(Infinity,0,0),far=V()
 const room=(q)=>game.walk?.ways?.room?.(q.x,q.y,q.z)||''
 function hang(groundY){
  const length=start.distanceTo(tip)
  if(length<.024||length>2.45||room(start)!==room(tip))return
  if(last.distanceToSquared(tip)<1e-6&&far.distanceToSquared(start)<1e-6){span.visible=true;return}
  // Test the whole free reach. In particular a person just outside a
  // corner cannot leave a rubber chord across the wall.
  const name=room(start)
  for(let i=0;i<=rows;i++){
   const f=i/rows,q=centres[i]
   q.lerpVectors(start,tip,f)
   if(i&&i<rows)q.y=max((name?groundY:ground(q.x,q.z))+.019,q.y-min(.92,length)*1.32*f*(1-f))
   if(room(q)!==name)return
   if(!name)for(const key of ['sole','faggio']){
    const [a,b,c,d]=game.store.plan[key].box
    if(q.x>a&&q.x<c&&q.z>b&&q.z<d)return
   }
  }
  last.copy(tip);far.copy(start);span.visible=true
  // Parallel-transport the frame along the hanging pipe. In particular
  // there is no visible flip when a vertical end passes the low point.
  u.set(1,0,0)
  for(let i=0,j=0;i<=rows;i++){
   v.subVectors(centres[min(i+1,rows)],centres[max(0,i-1)]).normalize()
   if(v.lengthSq()<.5)v.set(0,1,0)
   if(abs(v.dot(u))>.98)abs(v.z)<.75?u.set(0,0,1):u.set(0,1,0)
   side.crossVectors(v,u).normalize();u.crossVectors(side,v).normalize()
   for(let a=0;a<=sides;a++,j++){
    const angle=-2*PI*a/sides
    r.copy(u).multiplyScalar(cos(angle)).addScaledVector(side,sin(angle))
    n.setXYZ(j,r.x,r.y,r.z)
    r.multiplyScalar(.014).add(centres[i]);p.setXYZ(j,r.x,r.y,r.z)
   }
  }
  p.needsUpdate=n.needsUpdate=true
  g.computeBoundingSphere()
 }
 function pose(held,receiver,first){
  main.visible=span.visible=false
  if(!held)return
  tip.set(.035,.146,-.073).applyQuaternion(held.root.quaternion).add(held.root.position)
  if(first){
   let nearest=0,best=Infinity
   for(let j=0;j<points.length;j++){
    const q=points[j],d=(q.x-tip.x)**2+(q.z-tip.z)**2
    if(d<best){best=d;nearest=j}
   }
   main.geometry.setDrawRange(0,nearest*sides*6)
   main.visible=nearest>0
   start.copy(points[nearest])
  }
  if(receiver&&receiver.joint.getWorldPosition(v).distanceToSquared(tip)>2.45**2)receiver=null
  if(receiver)receiver.joint.localToWorld(start.set(0,0,.052))
  else if(!first)return
  hang(receiver?.t.base[1]??start.y)
 }
 return {pose,dispose(){root.removeFromParent();main.geometry.dispose();span.geometry.dispose();mat.dispose()}}
}
