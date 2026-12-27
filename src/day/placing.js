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
// ── Leaning ──────────────────────────────────────────────────────────
// Its real corners in its own frame, and which side of it is the long one.
// `m` and `a` span the broad face, `c` goes through it.
function corners(t){
 if(t.corners)return t.corners
 const pts=[],size=t.box.getSize(new T.Vector3()).toArray(),[a,m,k]=[0,1,2].sort((i,j)=>size[j]-size[i])
 t.root.updateMatrixWorld(true);inv.copy(t.root.matrixWorld).invert()
 t.root.traverse(o=>{
  if(!o.isMesh||o.userData.trim)return
  const p=o.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/1500));mat.multiplyMatrices(inv,o.matrixWorld)
  for(let i=0;i<p.count;i+=step)pts.push(c.fromBufferAttribute(p,i).applyMatrix4(mat).toArray())
 })
 const mid=t.box.getCenter(new T.Vector3()).toArray()
 return t.corners={pts,size,mid,a,m,k,hand:(m+1)%3===a?1:-1,rim:rim(pts.map(p=>[p[m],p[a]]))}
}
// The outline round a cloud of points, against the clock.
export function rim(pts){
 const l=[...pts].sort((p,q)=>p[0]-q[0]||p[1]-q[1]),half=l=>{const h=[];for(const p of l){while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(p[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(p[0]-h.at(-2)[0])<=1e-9)h.pop();h.push(p)}h.pop();return h}
 return [...half(l),...half(l.reverse())]
}
// The sides it can stand on, each as a turn within its broad face. The middle
// has to be above what touches the ground, or it would roll over the corner.
function sides(o,yaw){
 if(o.turned===yaw)return o.sides
 const {rim:l,mid,m,a}=o,out=[]
 for(let i=0;i<l.length;i++){
  const p=l[i],q=l[(i+1)%l.length],turn=-Math.atan2(q[1]-p[1],q[0]-p[0]),k=Math.cos(turn),s=Math.sin(turn)
  let low=Infinity,lo=Infinity,hi=-Infinity;for(const r of l)low=Math.min(low,r[0]*s+r[1]*k)
  for(const r of l)if(r[0]*s+r[1]*k<low+.004){const u=r[0]*k-r[1]*s;lo=Math.min(lo,u);hi=Math.max(hi,u)}
  const u=mid[m]*k-mid[a]*s;if(u<lo+.002||u>hi-.002)continue
  out.push({turn,far:Math.abs(Math.atan2(Math.sin(turn-yaw),Math.cos(turn-yaw)))})
 }
 o.turned=yaw;return o.sides=out.sort((p,q)=>p.far-q.far).slice(0,5)
}
const U=new T.Vector3(),W=new T.Vector3(),spy=new T.Vector3(),foot=new T.Vector3(),base=new T.Matrix4(),axis=[0,1,2].map(()=>new T.Vector3()),grade=new T.Vector3()
// Every look below is answered in here, so an answer is good until the next one.
const but={skip:null,into:{distance:0,normal:new T.Vector3(),point:new T.Vector3(),thing:null,surface:''}}
const LEVELS=14,BREADTH=[-.4,0,.4],MIDST=[0]
export function placing({cast,eye,site=false,tried=function*(){return true}}){
 const see=(p,way,far,t)=>{but.skip=t;return cast(p,way,far,but)},under=(p,up,far,t)=>see(from.copy(p).addScaledVector(UP,up),DOWN,far,t)
 // yaw turns it about the vertical. Returns null when it does not fit there.
 // flat: what else would stand on its end is laid down for once, and where
 // there is a site, also on every slope.
 function spot(t,hit,yaw,flat=site&&hit.normal.y<.999){
  if(flat&&t.lean){const {upright,footing}=t;t.lean=false;t.upright=undefined;t.footing=null;const at=spot(t,hit,yaw,false);Object.assign(t,{lean:true,upright,footing});return at}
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
   if(h&&h.normal.y>.99){p.copy(h.point);slope=grade.copy(h.normal);break}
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
    const h=see(from.copy(p).setY(mid),ray,r*long,t)||!rough&&mid>p.y+.05&&see(from.setY(p.y+.03),ray,r*long,t)
    // A hump in the open ground may shift it a little, but it takes no room.
    if(h){const deep=r-h.distance/long;at.addScaledVector(way,-deep*1.6);bad++;if(h.thing||!/turf|gravel|snow/.test(h.surface))crowd=Math.max(crowd,deep)}
   }
   // Shelves have a ceiling. Slide it out toward the shoulder until it fits.
   const lid=see(from.copy(p).addScaledVector(UP,.01),UP,high+.004,t)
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
    const h=see(way,DOWN,w.top-w.low+high+.3,t);if(h)top=Math.max(top,h.point.y-(t.shape==='ball'&&j<4?half*.2:0))
   }
   if(top===-Infinity)continue
   const score=top+Math.hypot(ex.x-w.x-px,ex.z-w.z-pz)*.12+(i?.004:0)
   if(score<least){least=score;best=[ez.x,top+.002,ez.z]}
  }
  if(!best)return null
  const p=new T.Vector3(...best),base=new T.Vector3(mid.x,mid.y-high/2,mid.z)
  return {p:p.clone().sub(base),r,point:p,normal:UP.clone(),wide:half,deep:half,yaw:0,surface:on.material||hit.surface,on}
 }
 // Propped on a wall: its foot as far out as it needs, its back on the highest
 // stone that it meets. What holds on a floor falls over on a bank, so several
 // ways are thought of, the one that looks best first, and each is tried before
 // anybody lets go. yaw turns it within its broad face, from one side it can
 // stand on to the next. Null for what is too squat, or stands by itself, and
 // where no way holds. how: {quick} is one guess for a pointer that still moves,
 // {ms} spends so long on it and goes on from there when it is asked again.
 function against(t,hit,yaw=0,how={}){
  how.asked=true
  if(!how.search){
   const {size,a,k}=corners(t)
   if(t.shape==='ball'||size[a]<.22||size[k]>size[a]*.4)return over(how)
   if(!t.lean&&a===1){const {upright}=t;t.upright=null;t.footing=null;stance(t,null);const [fx,fz]=footing(t);t.footing=null;t.upright=upright;if(Math.min(fx*size[0],fz*size[2])>size[1]*.13)return over(how)}
   if(how.quick)return over(how,ways(t,hit,yaw,true).next().value)
   how.search=search(t,hit,yaw)
  }
  for(const until=performance.now()+(how.ms??1e4);;){
   const {done,value}=how.search.next();if(done)return over(how,value)
   if(performance.now()>until)return null
  }
 }
 function* search(t,hit,yaw){
  let n=0;for(const way of ways(t,hit,yaw)){yield;if(way){if(yield* tried(t,way))return way;if(++n===TRIES)break}}
 }
 const TRIES=16,over=(how,s=null)=>{how.done=true;return s}
 function* ways(t,hit,yaw,quick){
  const o=corners(t),n=new T.Vector3().copy(hit.normal).setY(0).normalize(),s=new T.Vector3().crossVectors(UP,n)
  // How much room there is before the wall: a passage is narrow. And how the
  // ground runs along it.
  const front=see(spy.copy(hit.point).addScaledVector(n,.02),n,1,t),room=front?front.distance:1
  const half=clamp(o.size[o.m]/2,.12,.5),end=k=>see(spy.copy(hit.point).addScaledVector(s,k*half).addScaledVector(n,.15),DOWN,2.6,t)?.point.y,l=end(-1),r=end(1),bank=l===undefined||r===undefined?0:Math.atan2(r-l,2*half)
  for(const {turn} of sides(o,yaw))for(let more=0;more<4;more++){
   const f=form(o,turn,0,more);if(!f)break
   // What is broad lies along the bank with its lower side. What is tall would
   // go over there: it stands on its upper corner and leans up the slope, until
   // its middle is above that.
   const go=Math.sign(bank),lie=f.high*Math.tan(Math.abs(bank))<f.half*.9,tip=-go*Math.atan2(f.half,f.high),rolls=lie?[bank]:[tip,tip*.5]
   if(lie&&Math.abs(bank)>.05&&Math.abs(tip)<.6)rolls.push(tip)
   if(!lie||Math.abs(bank)>.05)rolls.push(0)
   for(const roll of rolls){yield prop(t,hit,n,s,room,form(o,turn,roll,more),quick,yaw);if(quick)break}
  }
 }
 // The thing turned within its broad face and leant back, as numbers: u along
 // the wall, up, and out from it. The points it can stand on, and how far back
 // it reaches at so many heights.
 function form(o,turn,roll,more){
  const key=(Math.round(turn*1e3)*1e3+Math.round(roll*115))*8+more,known=(o.forms??=new Map()).get(key);if(known!==undefined)return known
  if(o.forms.size>400)o.forms.clear()
  const {pts,mid,a,m,k,hand}=o,lay=(p,c,s)=>[p[m]*c-p[a]*s,p[m]*s+p[a]*c,hand*p[k]],first=pts.map(p=>lay(p,Math.cos(turn),Math.sin(turn))),t=turn+Math.round(roll*115)/115,co=Math.cos(t),si=Math.sin(t)
  let v0=Infinity,v1=-Infinity,w0=Infinity,w1=-Infinity;for(const [,v,w] of first){v0=Math.min(v0,v);v1=Math.max(v1,v);w0=Math.min(w0,w);w1=Math.max(w1,w)}
  const lean=Math.max(.17,Math.atan((w1-w0)/(v1-v0))+.1)+more*.11;if(lean>.56){o.forms.set(key,null);return null}
  const cl=Math.cos(lean),sl=Math.sin(lean),put=p=>{const [u,v,w]=lay(p,co,si);return [u,v*cl+w*sl,w*cl-v*sl]},all=pts.map(put),c=put(mid)
  let low=Infinity,top=-Infinity,l=Infinity,r=-Infinity;for(const [u,y] of all){low=Math.min(low,y);top=Math.max(top,y);l=Math.min(l,u);r=Math.max(r,u)}
  // The lower outline from left to right. Only what a bank can reach counts.
  const chain=[];for(const p of [...all].sort((p,q)=>p[0]-q[0]||p[1]-q[1])){while(chain.length>1&&(chain.at(-1)[0]-chain.at(-2)[0])*(p[1]-chain.at(-2)[1])-(chain.at(-1)[1]-chain.at(-2)[1])*(p[0]-chain.at(-2)[0])<=1e-9)chain.pop();chain.push(p)}
  const at=chain.reduce((a,p)=>p[1]<a[1]?p:a)[0],near=chain.filter(p=>p[1]-low<.65*Math.abs(p[0]-at)+.006),feet=[]
  near.forEach((p,i)=>{const q=near[i-1];if(q&&p[0]-q[0]>.16)feet.push(p.map((v,j)=>(v+q[j])/2));if(!q||p[0]-q[0]>.03||i===near.length-1)feet.push(p)})
  const back=rim(all.map(([,y,w])=>[w,y])),level=y=>{let x=Infinity;for(let i=0;i<back.length;i++){const p=back[i],q=back[(i+1)%back.length];if((p[1]-y)*(q[1]-y)<=0){const f=q[1]===p[1]?0:(y-p[1])/(q[1]-p[1]);x=Math.min(x,p[0]+(q[0]-p[0])*f)}}
   let a=Infinity,b=-Infinity;for(let i=0;i<flat.length;i++){const p=flat[i],q=flat[(i+1)%flat.length];if((p[1]-y)*(q[1]-y)<=0){const f=q[1]===p[1]?0:(y-p[1])/(q[1]-p[1]),u=p[0]+(q[0]-p[0])*f;a=Math.min(a,u);b=Math.max(b,u)}}
   return {y,x,u:[.14,.5,.86].map(k=>a+(b-a)*k-c[0])}},flat=rim(all)
  // Asked at so many heights, closer below its top, and once where it reaches
  // back the furthest.
  const far=level(back.reduce((p,q)=>q[0]<p[0]?q:p)[1]),levels=[...Array.from({length:LEVELS},(_,i)=>level(low+(top-low)*(i+1)/(LEVELS+1))),...[.06,.035,.015].map(d=>level(top-d)),far]
  const wide=chain.filter(p=>p[1]<low+.006),f={co,si,cl,sl,feet,levels,few:[levels[4],levels[9],far],low,top,tip:-far.x,middle:c[1],mid:c[0],out:Math.max(...feet.map(p=>p[2])),width:r-l,thick:(w1-w0)*cl,reach:(top-low)/cl-.05,back:(top-low)*Math.tan(lean)+w1-w0+.05,high:c[1]-low,half:Math.max(.002,(wide.at(-1)[0]-wide[0][0])/2)}
  o.forms.set(key,f);return f
 }
 function prop(t,hit,n,s,room,f,quick,yaw){
  if(!f)return null
  // From the wall to the floor and back once more, for each moves the other.
  // The look at the wall begins just before the thing, for further out the
  // ground may be higher.
  const {point}=hit,start=Math.min(room,f.back);let D=.24-f.out,y=0,floor='',under=null,on=null,touch=0
  for(let round=quick?1:0;;round++){
   y=-Infinity
   for(const p of f.feet){
    const h=see(spy.copy(point).addScaledVector(s,p[0]-f.mid).addScaledVector(n,Math.max(.02,D+p[2])),DOWN,2.6,t)
    if(!h||h.normal.y<.34||h.thing?.alive||h.thing&&h.thing.size<.3)return null
    if(h.point.y-p[1]>y){y=h.point.y-p[1];floor=h.surface;under=h.thing}
   }
   if(round===2)break
   D=-Infinity;W.copy(n).negate()
   for(const l of quick?f.few:f.levels)for(let i=quick?1:0;i<(quick?2:3);i++){
    const h=see(spy.copy(point).addScaledVector(s,l.u[i]).addScaledVector(n,start).setY(y+l.y),W,start+.5,t)
    if(!h||h.thing?.alive)continue
    const d=start-h.distance-l.x;if(d>D){D=d;touch=l.y;on=h.thing}
   }
   if(D===-Infinity)return null
   D+=.003
  }
  // It has to touch above its middle, or it would tip over the edge.
  if(D+f.out>room||touch<f.middle)return null
  // Held by its last centimetres on a lip it would slip off over it.
  if(!quick&&touch>f.top-.04){const h=see(spy.copy(point).addScaledVector(n,start).setY(y+f.top+.03),W.copy(n).negate(),start+.5,t);if(!h||h.distance>start-D+f.tip+.012)return null}
  // No beam and no neighbour in the way, all along its height.
  foot.copy(point).addScaledVector(n,D+f.out).setY(y+f.low);U.copy(UP).multiplyScalar(f.cl).addScaledVector(n,-f.sl);W.copy(n).multiplyScalar(f.cl).addScaledVector(UP,f.sl)
  const {co,si}=f,{m,a,k,hand}=corners(t)
  for(const u of quick?MIDST:BREADTH){
   // On a bank it begins above the ground on that side.
   const rise=Math.max(0,...f.feet.map(p=>(p[0]-f.mid)*u>0?p[1]-f.low:0))
   if(see(spy.copy(foot).addScaledVector(s,u*f.width).addScaledVector(W,f.thick*.6).addScaledVector(UP,.045+rise),U,f.reach-rise,t))return null
  }
  // The three sides of it, turned into the world.
  axis[m].copy(s).multiplyScalar(co).addScaledVector(U,si);axis[a].copy(s).multiplyScalar(-si).addScaledVector(U,co);axis[k].copy(W).multiplyScalar(hand)
  return {p:point.clone().addScaledVector(s,-f.mid).addScaledVector(n,D).setY(y+.001),r:new T.Quaternion().setFromRotationMatrix(base.makeBasis(...axis)),point:foot.clone(),normal:n.clone(),wide:f.width/2,deep:f.thick/2,yaw,surface:floor,on:on||under,crowd:0,bed:true,leans:true}
 }
 return {spot,into,against}
}
