import * as T from 'three'

// Where a carried thing would come to rest. The base is tried on the real
// surface: it keeps clear of edges, walls and neighbours, leans with a slope
// and needs headroom under a shelf. The same answer draws the faint preview
// and moves the hand, so a cup lands where it was shown.
const {clamp}=T.MathUtils,UP=new T.Vector3(0,1,0),DOWN=new T.Vector3(0,-1,0)
const at=new T.Vector3(),from=new T.Vector3(),way=new T.Vector3(),tilt=new T.Quaternion(),n=new T.Vector3()
const lo=new T.Vector3(),hi=new T.Vector3(),c=new T.Vector3(),ex=new T.Vector3(),ez=new T.Vector3()
const off=[0,1,2,3].map(()=>new T.Vector3()),ys=[0,0,0,0],bump=[0,0,0,0],from2=new T.Vector3(),ray=new T.Vector3()
// Bounds of the thing as it will stand, seen along its own turned axes.
function stance(t,upright){
 const b=t.box;lo.setScalar(Infinity);hi.setScalar(-Infinity)
 for(let i=0;i<8;i++){
  c.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z)
  if(upright)c.applyQuaternion(upright)
  lo.min(c);hi.max(c)
 }
}
// How much of its width a thing really stands on: a bowl has a small foot
// under a wide rim. Measured once, from the lowest part of its shape.
const inv=new T.Matrix4(),mat=new T.Matrix4()
function footing(t){
 if(t.foot!=null)return [t.foot,t.foot]
 if(t.shape==='ball')return [.3,.3]
 if(t.footing)return t.footing
 const cx=(lo.x+hi.x)/2,cz=(lo.z+hi.z)/2,line=lo.y+Math.max(.004,(hi.y-lo.y)*.07),X=(hi.x-lo.x)/2,Z=(hi.z-lo.z)/2;let x=0,z=0,corner=0
 t.root.updateMatrixWorld(true);inv.copy(t.root.matrixWorld).invert()
 t.root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.userData.trim||!o.visible)return
  const p=o.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/3000));mat.multiplyMatrices(inv,o.matrixWorld)
  for(let i=0;i<p.count;i+=step){c.fromBufferAttribute(p,i).applyMatrix4(mat);if(t.upright)c.applyQuaternion(t.upright);corner=Math.max(corner,Math.abs(c.x-cx)/X+Math.abs(c.z-cz)/Z);if(c.y<line){x=Math.max(x,Math.abs(c.x-cx));z=Math.max(z,Math.abs(c.z-cz))}}
 })
 const part=(v,w)=>clamp(v/Math.max(1e-4,w),.22,1)*.8
 t.boxy=t.shape==='box'||corner>1.6
 return t.footing=[part(x,X),part(z,Z)]
}
// An axe or a broom cannot stand on its end. Lay it on its broadest side.
function lying(t){
 if(t.upright!==undefined||t.lean)return
 const b=t.box,x=b.max.x-b.min.x,y=b.max.y-b.min.y,z=b.max.z-b.min.z
 t.upright=null
 if(y<.28)return
 stance(t,null);const [fx,fz]=footing(t)
 if(Math.min(fx*x,fz*z)>y*.13)return
 t.upright=new T.Quaternion().setFromAxisAngle(x>=z?new T.Vector3(1,0,0):new T.Vector3(0,0,1),Math.PI/2);t.footing=null
}
export function placing({cast,eye}){
 const under=(p,up,far,skip)=>cast(from.copy(p).addScaledVector(UP,up),DOWN,far,{skip})
 // yaw turns it about the vertical. Returns null when it does not fit there.
 function spot(t,hit,yaw){
  lying(t);stance(t,t.upright)
  const turn=new T.Quaternion().setFromAxisAngle(UP,yaw),wide=(hi.x-lo.x)/2,deep=(hi.z-lo.z)/2,high=hi.y-lo.y
  const base=new T.Vector3((lo.x+hi.x)/2,lo.y,(lo.z+hi.z)/2)
  ex.set(1,0,0).applyQuaternion(turn);ez.set(0,0,1).applyQuaternion(turn)
  const [fx,fz]=footing(t)
  off[0].copy(ex).multiplyScalar(wide*fx);off[1].copy(ex).multiplyScalar(-wide*fx);off[2].copy(ez).multiplyScalar(deep*fz);off[3].copy(ez).multiplyScalar(-deep*fz)
  const p=hit.point.clone(),rough=/turf|gravel|snow/.test(hit.surface);let slope=hit.normal
  // The rounded edge of a board leans, the board does not.
  if(!rough&&slope.y<.985)for(let i=0;i<8;i++){
   const h=under(way.set(p.x+Math.cos(i*Math.PI/4)*.045,p.y,p.z+Math.sin(i*Math.PI/4)*.045),.04,.08,t)
   if(h&&h.normal.y>.99){p.copy(h.point);slope=h.normal;break}
  }
  const rise=v=>slope.y>.3?-(slope.x*v.x+slope.z*v.z)/slope.y:0
  // A saucer is something to stand beside, a tussock is not.
  const step=rough?.09:.022,over=rough?.144:.011
  let blocked=false,crowd=0
  for(let round=0;round<7;round++){
   at.set(0,0,0);let bad=0;crowd=0
   for(let i=0;i<4;i++){
    const o=off[i],want=p.y+rise(o),h=under(way.copy(p).add(o).setY(want),Math.min(.16,high*.7+.03),.4,t)
    ys[i]=h?h.point.y:-99
    if(ys[i]<want-step||ys[i]>want+over){bad++;at.addScaledVector(o,-1)}
   }
   // Nothing may stick up under the rest of it: a stone, a book, a saucer.
   for(let i=0;i<4;i++){
    const k=t.boxy?.97:.7;way.copy(ex).multiplyScalar((i&1?1:-1)*wide*k).addScaledVector(ez,(i&2?1:-1)*deep*k)
    const y=p.y+rise(way),h=under(from2.copy(p).add(way).setY(y),Math.min(.16,high*.7+.03),.2,t)
    if(h&&h.point.y>y+over){bad++;at.addScaledVector(way,-.6)}
    bump[i]=h&&h.point.y<y+over?h.point.y-y:0
   }
   // Walls, shelf backs and other cups are pushed away from, not into.
   const mid=p.y+clamp(high*.5,.012,.3)
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,k=Math.cos(a),q=Math.sin(a),r=1/Math.max(1e-4,t.boxy||!t.shape&&wide>deep*1.5?Math.max(Math.abs(k)/wide,Math.abs(q)/deep):Math.hypot(k/wide,q/deep))+.004
    way.set(0,0,0).addScaledVector(ex,k).addScaledVector(ez,q)
    // Along the slope: a level look runs into the hill or out from under it.
    const up=rise(way),long=Math.hypot(1,up);ray.copy(way).setY(up).divideScalar(long)
    // A pail is waist high to a mug, so look near its foot as well.
    const h=cast(from.copy(p).setY(mid),ray,r*long,{skip:t})||!rough&&mid>p.y+.05&&cast(from.setY(p.y+.03),ray,r*long,{skip:t})
    // A hump in the open ground may shift it a little, but it takes no room.
    if(h){const deep=r-h.distance/long;at.addScaledVector(way,-deep*1.6);bad++;if(h.thing||!/turf|gravel|snow/.test(h.surface))crowd=Math.max(crowd,deep)}
   }
   // Shelves have a ceiling. Slide it out toward the shoulder until it fits.
   const lid=cast(from.copy(p).addScaledVector(UP,.01),UP,high+.004,{skip:t})
   blocked=!!lid
   if(lid){way.copy(eye).sub(p).setY(0).normalize();at.addScaledVector(way,.05/.3);bad++}
   if(!bad||at.lengthSq()<1e-7)break
   way.copy(p).addScaledVector(at,.3)
   const next=under(way.setY(p.y+rise(at)*.3),.05,.12,t)
   if(next&&next.normal.y>.34)p.copy(next.point)
   // The step itself went over the edge or into a wall. Try half of it.
   else{const half=under(way.copy(p).addScaledVector(at,.12).setY(p.y+rise(at)*.12),.05,.12,t);if(!half||half.normal.y<.34)break;p.copy(half.point)}
  }
  if(blocked)return null
  // Three sides of the base must bear, or it would only fall off again.
  let bears=0;for(let i=0;i<4;i++)if(Math.abs(ys[i]-p.y-rise(off[i]))<(/stone|slate/.test(hit.surface)?.035:.014))bears++
  if(bears<3&&!rough)return null
  // The slope under the whole base, not of the one pebble below the pointer.
  const good=i=>Math.abs(ys[i]-p.y-rise(off[i]))<step*1.6
  const lean=(i,j,l)=>good(i)&&good(j)&&l>.003?(ys[i]-ys[j])/(2*l):null
  const sx=lean(0,1,wide*fx),sz=lean(2,3,deep*fz),plain=(axis)=>rise(axis)
  const gx=sx??plain(ex),gz=sz??plain(ez)
  n.copy(UP).addScaledVector(ex,-gx).addScaledVector(ez,-gz).normalize()
  const r=turn.clone();if(t.upright)r.multiply(t.upright)
  tilt.identity()
  // A bottle on a meadow is worked into the turf nearly upright. Square to
  // the slope it would only topple.
  const bed=rough&&n.y<.985&&n.y>.6&&high>Math.min(wide,deep)*2.6
  if(bed)n.lerp(UP,.72).normalize()
  if(n.y>.6&&n.y<.9995){tilt.setFromUnitVectors(UP,n);r.premultiply(tilt)}
  // Rest on the highest point under the base.
  let lift=0
  if(!bed)for(let i=0;i<4;i++)if(good(i))lift=Math.max(lift,ys[i]-(p.y+(n.y>.6?-(n.x*off[i].x+n.z*off[i].z)/n.y:0)))
  if(!bed&&rough)for(const b of bump)lift=Math.max(lift,Math.min(b,.04))
  base.applyQuaternion(turn).applyQuaternion(tilt)
  return {p:p.clone().sub(base).addScaledVector(UP,Math.min(lift,.05)).addScaledVector(n,.0015),r,point:p.clone().addScaledVector(UP,Math.min(lift,.05)),normal:n.clone(),wide:Math.max(wide,.01),deep:Math.max(deep,.01),yaw,surface:hit.surface,on:hit.thing,
   // How deep it still stands in something else after all that shuffling.
   crowd:crowd>.012?crowd:0,
   // Turf holds what is laid on it. Only a ball rolls off down the meadow.
   bed:bed||rough&&t.shape!=='ball'&&n.y>.76}
 }
 // Into a bowl, a pail or a basket: the lowest free place near the pointer.
 function into(t,hit,r){
  const on=hit.thing,w=on.well,root=on.root
  c.copy(UP).applyQuaternion(root.quaternion);if(c.y<.9)return null
  root.worldToLocal(at.copy(hit.point));at.x-=w.x;at.z-=w.z
  if(Math.hypot(at.x,at.z)>w.r*1.12||at.y<w.low-.01)return null
  const px=at.x,pz=at.z
  stance(t,null)
  const mid=t.box.getCenter(new T.Vector3()).applyQuaternion(r),half=Math.max(hi.x-lo.x,hi.z-lo.z)/2,high=hi.y-lo.y
  if(t.upright||half>w.r*.94)return null
  let best=null,least=Infinity
  for(let i=0;i<9;i++){
   const free=Math.max(0,w.r*.8-half),a=i*Math.PI/4,k=i?Math.min(1,.62+.38*(i&1)):0
   ex.set(w.x+Math.cos(a)*free*k,w.top+high*.5+.02,w.z+Math.sin(a)*free*k);root.localToWorld(ez.copy(ex))
   let top=-Infinity
   for(let j=0;j<5;j++){
    const q=j*Math.PI/2,o=j<4?half*.62:0
    way.set(ez.x+Math.cos(q)*o,ez.y,ez.z+Math.sin(q)*o)
    const h=cast(way,DOWN,w.top-w.low+high+.3,{skip:t});if(h)top=Math.max(top,h.point.y-(t.shape==='ball'&&j<4?half*.2:0))
   }
   if(top===-Infinity)continue
   const score=top+Math.hypot(ex.x-w.x-px,ex.z-w.z-pz)*.12+(i?.004:0)
   if(score<least){least=score;best=[ez.x,top+.002,ez.z]}
  }
  if(!best)return null
  const p=new T.Vector3(...best),base=new T.Vector3(mid.x,mid.y-high/2,mid.z)
  return {p:p.clone().sub(base),r,point:p,normal:UP.clone(),wide:half,deep:half,yaw:0,surface:on.material||hit.surface,on}
 }
 return {spot,into}
}
