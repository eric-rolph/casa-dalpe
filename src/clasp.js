import * as T from 'three'
import {digits,thumb,beads,digitFrame,poses,BEADS} from './hand.js'

// How a hand finds its place on a thing. The surface near the grip is turned
// into a cloud of points. The palm moves in until it touches, each finger
// closes until its flesh meets the surface, and the thumb looks for the best
// spot opposite. Nothing here knows about mugs or lanterns.
const V=(...a)=>new T.Vector3(...a)
const {clamp,lerp}=T.MathUtils,{abs,min,max,hypot,cos,sin,PI}=Math
const UP=V(0,1,0)

// ── Surface points ───────────────────────────────────────────────────────
const a=V(),b=V(),c=V(),m=new T.Matrix4(),inst=new T.Matrix4(),inv=new T.Matrix4(),ONE=V(1,1,1)
const rigid=(o,out)=>out.compose(o.getWorldPosition(a),o.getWorldQuaternion(q0),ONE)
const q0=new T.Quaternion()
// Points of everything drawn under root, in its own frame without scale.
// near: only within reach of a point. Triangles are filled at the given pitch.
export function surface(root,pitch,near=null,reach=0,most=24000){
 root.updateWorldMatrix(true,true)
 rigid(root,inv).invert()
 const out=[],seen=new Set(),k=1/pitch,r2=(reach+.02)**2
 const put=(x,y,z)=>{
  if(near&&(x-near.x)**2+(y-near.y)**2+(z-near.z)**2>r2)return
  const key=(Math.round(x*k)+512)*1048576+(Math.round(y*k)+512)*1024+Math.round(z*k)+512
  if(seen.has(key))return
  seen.add(key);out.push(x,y,z)
 }
 // Halve a large triangle until its pieces are small or out of reach.
 const patch=(ax,ay,az,bx,by,bz,cx,cy,cz,deep)=>{
  const u=hypot(bx-ax,by-ay,bz-az),v=hypot(cx-ax,cy-ay,cz-az),w=hypot(cx-bx,cy-by,cz-bz),long=max(u,v,w)
  if(near){const x=(ax+bx+cx)/3-near.x,y=(ay+by+cy)/3-near.y,z=(az+bz+cz)/3-near.z;if(hypot(x,y,z)>reach+long)return}
  if(long>pitch*12&&deep<9){
   const px=(ax+bx)/2,py=(ay+by)/2,pz=(az+bz)/2,qx=(bx+cx)/2,qy=(by+cy)/2,qz=(bz+cz)/2,rx=(ax+cx)/2,ry=(ay+cy)/2,rz=(az+cz)/2
   patch(ax,ay,az,px,py,pz,rx,ry,rz,deep+1);patch(px,py,pz,bx,by,bz,qx,qy,qz,deep+1);patch(rx,ry,rz,qx,qy,qz,cx,cy,cz,deep+1);patch(px,py,pz,qx,qy,qz,rx,ry,rz,deep+1)
   return
  }
  const n=max(1,Math.ceil(long*k))
  for(let i=0;i<=n;i++)for(let j=0;i+j<=n;j++)put(ax+(bx-ax)*i/n+(cx-ax)*j/n,ay+(by-ay)*i/n+(cy-ay)*j/n,az+(bz-az)*i/n+(cz-az)*j/n)
 }
 const walk=o=>{
  if(!o.visible||o.userData.trim||o.name==='liquid')return
  const g=o.isMesh&&o.geometry,p=g&&g.attributes.position,mat=p&&(Array.isArray(o.material)?o.material[0]:o.material)
  if(p&&mat?.blending!==T.AdditiveBlending&&!mat?.isShaderMaterial){
   const ix=g.index,n=ix?ix.count:p.count,{start,count}=g.drawRange,to=min(n,start+count),many=o.isInstancedMesh?min(o.count,60):1
   if(near&&!g.boundingSphere)g.computeBoundingSphere()
   for(let w=0;w<many;w++){
    m.multiplyMatrices(inv,o.matrixWorld)
    if(o.isInstancedMesh){o.getMatrixAt(w,inst);m.multiply(inst)}
    if(near&&a.copy(g.boundingSphere.center).applyMatrix4(m).distanceTo(near)>g.boundingSphere.radius*m.getMaxScaleOnAxis()+reach)continue
    for(let i=start;i+2<to&&out.length<most*3;i+=3){
     a.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(m);b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(m);c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(m)
     patch(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,0)
    }
   }
  }
  for(const child of o.children)walk(child)
 }
 walk(root)
 return new Float32Array(out)
}

// A small box of buckets, filled anew for each thing taken up.
const CELL=.008,SIDE=48,heads=new Int32Array(SIDE**3)
let next=new Int32Array(8192),pts=new Float32Array(24576),used=0
const ox=-SIDE*CELL/2
function fill(cloud,q,at,flip){
 heads.fill(-1);used=0
 if(cloud.length>pts.length){pts=new Float32Array(cloud.length);next=new Int32Array(cloud.length/3)}
 for(let i=0;i<cloud.length;i+=3){
  a.set(cloud[i],cloud[i+1],cloud[i+2]).sub(at).applyQuaternion(q);if(flip<0)a.x=-a.x
  const x=(a.x-ox)/CELL|0,y=(a.y-ox)/CELL|0,z=(a.z-ox)/CELL|0
  if(a.x<ox||a.y<ox||a.z<ox||x>=SIDE||y>=SIDE||z>=SIDE)continue
  const k=(x*SIDE+y)*SIDE+z
  pts[3*used]=a.x;pts[3*used+1]=a.y;pts[3*used+2]=a.z;next[used]=heads[k];heads[k]=used++
 }
}
// Distance to the nearest point of the surface, or far when there is none.
export function gap(x,y,z,far){
 let best=far*far
 const x0=max(0,(x-far-ox)/CELL|0),x1=min(SIDE-1,(x+far-ox)/CELL|0),y0=max(0,(y-far-ox)/CELL|0),y1=min(SIDE-1,(y+far-ox)/CELL|0),z0=max(0,(z-far-ox)/CELL|0),z1=min(SIDE-1,(z+far-ox)/CELL|0)
 for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)for(let k=z0;k<=z1;k++)for(let n=heads[(i*SIDE+j)*SIDE+k];n>=0;n=next[n]){
  const d=(pts[3*n]-x)**2+(pts[3*n+1]-y)**2+(pts[3*n+2]-z)**2
  if(d<best)best=d
 }
 return Math.sqrt(best)
}

// ── Shape ────────────────────────────────────────────────────────────────
// Principal axes by a few Jacobi turns.
export function principal(p){
 const n=p.length/3,mid=V();for(let i=0;i<p.length;i+=3)mid.x+=p[i],mid.y+=p[i+1],mid.z+=p[i+2]
 mid.divideScalar(n||1)
 const A=[[0,0,0],[0,0,0],[0,0,0]],E=[[1,0,0],[0,1,0],[0,0,1]]
 for(let i=0;i<p.length;i+=3){const d=[p[i]-mid.x,p[i+1]-mid.y,p[i+2]-mid.z];for(let r=0;r<3;r++)for(let s=0;s<3;s++)A[r][s]+=d[r]*d[s]}
 for(let it=0;it<18;it++){
  let r=0,s=1;for(const [x,y] of [[0,2],[1,2]])if(abs(A[x][y])>abs(A[r][s]))r=x,s=y
  if(abs(A[r][s])<1e-12)break
  const th=.5*Math.atan2(2*A[r][s],A[s][s]-A[r][r]),C=cos(th),S=sin(th)
  for(let k=0;k<3;k++){const x=A[k][r],y=A[k][s];A[k][r]=C*x-S*y;A[k][s]=S*x+C*y}
  for(let k=0;k<3;k++){const x=A[r][k],y=A[s][k];A[r][k]=C*x-S*y;A[s][k]=S*x+C*y}
  for(let k=0;k<3;k++){const x=E[k][r],y=E[k][s];E[k][r]=C*x-S*y;E[k][s]=S*x+C*y}
 }
 const ax=[0,1,2].map(k=>{
  const d=V(E[0][k],E[1][k],E[2][k]).normalize();let lo=1e9,hi=-1e9
  for(let i=0;i<p.length;i+=3){const v=(p[i]-mid.x)*d.x+(p[i+1]-mid.y)*d.y+(p[i+2]-mid.z)*d.z;lo=min(lo,v);hi=max(hi,v)}
  return {d,lo,hi,len:hi-lo}
 }).sort((x,y)=>y.len-x.len)
 return {mid,ax}
}
// Look at the thing itself and say how a person would take it.
export function appraise(t){
 if(t.clasp)return t.clasp
 const part=t.gripPart||t.root,size=t.size||.2
 const pitch=clamp(size/46,.0035,.02),p=surface(part,pitch),box=new T.Box3()
 for(let i=0;i<p.length;i+=3)box.expandByPoint(a.set(p[i],p[i+1],p[i+2]))
 if(box.isEmpty())box.set(V(-.03,0,-.03),V(.03,.06,.03))
 const dims=box.getSize(V()),mid=box.getCenter(V()),{mid:heavy,ax}=principal(p.length?p:new Float32Array([0,0,0,.05,.05,.05]))
 const f=t.clasp={part,box,mid,pitch,mass:t.mass||.3,open:t.grip==='open'}
 const at=t.gripAt&&V(...(t.gripAt.isVector3?t.gripAt.toArray():t.gripAt)),axis=t.gripAxis&&V(...(t.gripAxis.isVector3?t.gripAxis.toArray():t.gripAxis)).normalize()
 const loop=()=>handleOf(p,box,t),arch=()=>archOf(p,box,t),rod=()=>rodOf(p,ax,heavy)
 const [A,B,C]=ax.map(o=>o.len)
 let kind=t.grip&&t.grip!=='none'?t.grip:null,found=null
 if(!kind){
  // A dent in a stone is no handle, a crooked stick no bail.
  const made=!/stone|slate|bark|bone|fruit|bread|wax|paper/.test(t.material)&&A<2.6*B
  if(made&&B>.075&&(found=arch()))kind='bail'
  else if(made&&(found=loop())&&f.mass<5)kind='handle'
  else if(B<.108&&A/B>1.35&&/glass|ceramic|wax/.test(t.material)&&ax[0].d.y**2>.6)kind='wrap'
  // A cone or a carrot stump is stout enough to lie in the palm.
  else if(A<.15&&A<3.6*B&&B>.03&&B<.09&&C>.6*B)kind='palm'
  else if((found=rod())&&f.mass<4.5)kind=A<.21&&found.r<.0135||found.r<.0062&&f.mass<.3?'pinch':'shaft'
  else if(f.mass>5.5||B>.31||A>.42&&(B>.17||f.mass>1.4)||A>.25&&B>.2&&/cloth|wool/.test(t.material))kind='two'
  else if(A<.062||C<.016&&A<.15)kind='pinch'
  else if(C<.058&&B>.075)kind='edge'
  else if(B<.108)kind=A/B<1.35?'palm':'wrap'
  // A jar or a crock that one hand does not reach round is taken by both.
  else if(f.mass<1.7&&B<.29&&A<.31&&!(C>.16||C>.12&&A>1.2*B&&ax[0].d.y**2>.6))kind='under'
  else kind='two'
 }else found=kind==='handle'?loop():kind==='bail'?arch()||{at:V(mid.x,box.max.y-.006,mid.z),axis:dims.x>dims.z?V(1,0,0):V(0,0,1)}:kind==='shaft'?rod():null
 // A slate, a board or a folded sheet is carried by its two side edges.
 if(kind==='two'&&!t.grip&&A<1&&C<(/cloth|wool/.test(t.material)?.2:.125)&&C<.45*B)kind='tray'
 // The author may say which way the face of a dish looks.
 if(kind==='edge'&&axis)ax[2]={...ax[2],d:axis}
 f.kind=kind;f.axes=ax;f.dims=[A,B,C]
 f.at=at||found?.at||mid.clone();f.axis=axis||found?.axis||(kind==='wrap'?(A/B<1.35?UP.clone():ax[0].d.clone()):kind==='shaft'?ax[0].d.clone():UP.clone());f.out=t.gripOut?V(...t.gripOut):found?.out||null
 // Somebody who names the place on a handle also knows which way the tool
 // points. The rest is measured there.
 f.r=at&&(kind==='shaft'||kind==='bail'||kind==='handle')?girth(part,f.at,f.axis)||found?.r:kind==='knob'?ball(part,f.at,f.axis):found?.r
 f.fixed=!!at;f.told=!!at&&!!axis
 // The part of a long thing that is not the handle points up and away.
 if(!axis&&(kind==='shaft'||kind==='wrap'||kind==='pinch')&&found?.head)f.axis=found.head.clone()
 return f
}
// How thick a handle is where the hand goes.
export function girth(part,at,axis){
 const p=surface(part,.003,at,.05),l=[]
 for(let i=0;i<p.length;i+=3){a.set(p[i],p[i+1],p[i+2]).sub(at);const u=a.dot(axis);if(abs(u)<.016)l.push(Math.sqrt(max(0,a.lengthSq()-u*u)))}
 l.sort((x,y)=>x-y);return l.length>5?clamp(l[l.length*.7|0],.003,.045):null
}
// How thick a round knob is. The hem of a cloth or a loop is none.
function ball(part,at,axis){
 const p=surface(part,.003,at,.05),u=V().crossVectors(axis,abs(axis.y)<.8?UP:V(1,0,0)).normalize(),v=V().crossVectors(axis,u),far=new Float32Array(8)
 for(let i=0;i<p.length;i+=3){a.set(p[i],p[i+1],p[i+2]).sub(at);if(abs(a.dot(axis))<.012){const x=a.dot(u),y=a.dot(v),k=(Math.atan2(y,x)/PI*4+8.5|0)%8;far[k]=max(far[k],hypot(x,y))}}
 return min(...far)
}
// A turn that brings one direction of a thing to another in the view, and a
// second one as near as it will go. Right, up and back are positive.
export function turned(axis,to,side,by){
 return new T.Quaternion().setFromRotationMatrix(square(V(...to),V(...by)).multiply(square(V(...axis),V(...side)).invert()))
}
const median=(p,k)=>{const l=[],step=3*max(1,p.length/3000|0);for(let i=k;i<p.length;i+=step)l.push(p[i]);l.sort((x,y)=>x-y);return l[l.length>>1]||0}
// A loop at the side of a mug, jug or basket: something past the body with
// daylight between.
function handleOf(p,box,t){
 const cy=box.min.y,h=box.max.y-box.min.y;if(h<.03)return null
 const S=36,far=new Float32Array(S)
 let cx,cz,R
 {
  // Centre of the body: the middle of the widest slice, without outliers.
  cx=median(p,0);cz=median(p,2)
  for(let turn=0;turn<5;turn++){
   far.fill(0)
   for(let i=0;i<p.length;i+=3){const x=p[i]-cx,z=p[i+2]-cz,k=((Math.atan2(z,x)/(2*PI)+1)%1*S)|0;far[k]=max(far[k],hypot(x,z))}
   const sorted=[...far].sort((u,v)=>u-v);R=sorted[S>>1]
   let sx=0,sz=0,n=0;for(let k=0;k<S;k++)if(far[k]<R*1.14&&far[k]>R*.7){sx+=cos((k+.5)/S*2*PI)*far[k];sz+=sin((k+.5)/S*2*PI)*far[k];n++}
   if(n){cx+=sx/n;cz+=sz/n}
  }
 }
 if(R<.02)return null
 far.fill(0)
 for(let i=0;i<p.length;i+=3){const x=p[i]-cx,z=p[i+2]-cz,k=((Math.atan2(z,x)/(2*PI)+1)%1*S)|0;far[k]=max(far[k],hypot(x,z))}
 let best=-1;for(let k=0;k<S;k++)if(best<0||far[k]>far[best])best=k
 const top=far[best],out=top-R
 if(out<.016||out>.13)return null
 const th=(best+.5)/S*2*PI,ux=cos(th),uz=sin(th);let wide=0
 // One lobe only. The four corners of a box are not handles.
 for(let k=0;k<S;k++)if(far[k]>R+out*.45){const off=abs((k-best+S*1.5)%S-S/2);if(off>S*.17)return null;wide++}
 if(wide>S*.3)return null
 // Points of the outer bar, and whether the middle of the loop is open.
 let n=0,sx=0,sy=0,sz=0,lo=9,hi=-9,inner=0
 for(let i=0;i<p.length;i+=3){
  const x=p[i]-cx,z=p[i+2]-cz,along=x*ux+z*uz,side=-x*uz+z*ux
  if(abs(side)>.045||along<R+out*.62)continue
  n++;sx+=p[i];sy+=p[i+1];sz+=p[i+2];lo=min(lo,p[i+1]);hi=max(hi,p[i+1])
 }
 if(n<4||hi-lo<.018)return null
 const y=(lo+hi)/2
 for(let i=0;i<p.length;i+=3){
  const x=p[i]-cx,z=p[i+2]-cz,along=x*ux+z*uz,side=-x*uz+z*ux
  if(abs(side)<.006&&abs(p[i+1]-y)<(hi-lo)*.2&&along>R+out*.2&&along<R+out*.55)inner++
 }
 if(inner>2)return null
 return {at:V(sx/n,y,sz/n),axis:UP.clone(),out:V(ux,0,uz),r:.006,tall:hi-lo}
}
// A bail or ring over the top, with air beneath its highest point.
function archOf(p,box,t){
 const h=box.max.y-box.min.y;if(h<.05)return null
 const top=t.hang&&t.hang.y>box.min.y+h*.6?min(box.max.y,t.hang.y+.012):box.max.y
 let n=0,x=0,z=0;for(let i=0;i<p.length;i+=3)if(p[i+1]>top-.012&&p[i+1]<top+.02){n++;x+=p[i];z+=p[i+2]}
 if(n<2)return null
 x/=n;z/=n
 let air=true,xx=0,zz=0,xz=0,k=0,wide=0
 for(let i=0;i<p.length;i+=3){
  const dx=p[i]-x,dz=p[i+2]-z,dy=top-p[i+1]
  if(dy>.026&&dy<.045&&hypot(dx,dz)<.022)air=false
  if(dy<.03&&dy>-.02){xx+=dx*dx;zz+=dz*dz;xz+=dx*dz;k++;wide=max(wide,hypot(dx,dz))}
 }
 if(!air||wide<.012||wide>.3)return null
 const th=.5*Math.atan2(2*xz,xx-zz),axis=V(cos(th),0,sin(th)),l1=xx*cos(th)**2+zz*sin(th)**2+2*xz*sin(th)*cos(th),l2=xx+zz-l1
 // A bar is much longer than it is thick. A rim is not a bar.
 if(l2>l1*.2)return null
 // The back of a log is as long as a bar and far too broad.
 let broad=0;for(let i=0;i<p.length;i+=3)if(top-p[i+1]<.03&&top-p[i+1]>-.02)broad=max(broad,abs((p[i]-x)*axis.z-(p[i+2]-z)*axis.x))
 if(broad>.03)return null
 let y=0,c=0;for(let i=0;i<p.length;i+=3)if(p[i+1]>top-.02&&p[i+1]<top+.02&&hypot(p[i]-x,p[i+2]-z)<.012){y+=p[i+1];c++}
 return {at:V(x,c?y/c:top-.006,z),axis,r:.005}
}
// The straight thin stretch of a stick, spoon, pan or axe.
function rodOf(p,ax,mid){
 const [L,W]=ax;if(L.len<.075)return null
 const N=20,d=L.d,cx=new Float32Array(N*3),n=new Int32Array(N),r=new Float32Array(N)
 const bin=i=>min(N-1,((((p[i]-mid.x)*d.x+(p[i+1]-mid.y)*d.y+(p[i+2]-mid.z)*d.z)-L.lo)/L.len*N)|0)
 for(let i=0;i<p.length;i+=3){const k=bin(i);n[k]++;cx[3*k]+=p[i];cx[3*k+1]+=p[i+1];cx[3*k+2]+=p[i+2]}
 for(let k=0;k<N;k++)if(n[k])for(let j=0;j<3;j++)cx[3*k+j]/=n[k]
 for(let i=0;i<p.length;i+=3){const k=bin(i);a.set(p[i]-cx[3*k],p[i+1]-cx[3*k+1],p[i+2]-cx[3*k+2]);const along=a.dot(d);r[k]=max(r[k],Math.sqrt(max(0,a.lengthSq()-along*along)))}
 // A spoon or a match has a head that is thin too, only less so.
 const usual=[...r].filter((_,k)=>n[k]).sort((x,y)=>x-y)[(n.filter(v=>v).length*.4)|0]||.01,limit=min(.029,max(usual*1.75,.007))
 let best=[0,0],from=-1
 for(let k=0;k<=N;k++){const thin=k<N&&n[k]>0&&r[k]<limit;if(thin&&from<0)from=k;if(!thin&&from>=0){if(k-from>best[1]-best[0])best=[from,k];from=-1}}
 const run=(best[1]-best[0])/N*L.len,rs=[...r.slice(best[0],best[1])].sort((x,y)=>x-y),rr=rs[rs.length>>1]||.01
 if(run<.07||run<rr*4.2||L.len<W.len*1.45&&run<.11)return null
 // Which way is the head: the side of the thick part, else the top.
 let below=0,above=0;for(let k=0;k<N;k++)if(k<best[0])below+=r[k]*(n[k]>0);else if(k>=best[1])above+=r[k]*(n[k]>0)
 const s=abs(d.y)>.55?Math.sign(d.y):above+below>.02?(above>=below?1:-1):d.y>=-.2?1:-1
 // Near the balance, but always on the thin part and clear of its end.
 const bal=clamp(-L.lo/L.len*N,best[0],best[1]),room=min((best[1]-best[0])/2,.055/L.len*N)
 let k=clamp(bal-s*(above+below>.02?.22:.08)*N,best[0]+room,best[1]-room)
 const u=(k/N)*L.len+L.lo,i=clamp(k|0,0,N-1),at=V(cx[3*i],cx[3*i+1],cx[3*i+2])
 at.addScaledVector(d,u-(a.copy(at).sub(mid).dot(d)))
 return {at,axis:d.clone(),head:d.clone().multiplyScalar(s),r:rr,run}
}

// ── Fingers ──────────────────────────────────────────────────────────────
// Where the forearm would like to come from, in the space of the view.
const FORE=V(.36,-.50,.78).normalize()
const palm=[[.006,.0010,-.010,.0225],[.006,.001,.012,.0225],[.034,-.001,-.021,.0225],[.034,-.001,.002,.0228],[.034,-.002,.025,.0215],[.060,0,-.026,.0200],[.060,.001,-.002,.0205],[.058,-.001,.022,.0195],[.078,.001,-.026,.0165],[.081,.002,-.004,.0165],[.077,.001,.017,.0160],[.068,-.002,.036,.0145]]
const bead=new Float32Array(BEADS*4),R=new T.Matrix4(),qq=new T.Quaternion(),h=V(),w=V()
const others=[];let blockers=0
export function solve({cloud,q,at,flip=1,plan}){
 // Everything happens around the grip, in view directions.
 fill(cloud,q,at,flip)
 let best=null
 for(const o of plan)o.ease=ease(o)
 if(plan.length>9)plan=plan.sort((x,y)=>y.ease-x.ease).slice(0,9)
 for(const o of plan){
  R.makeBasis(o.x,o.y,o.z)
  const s=place(o)
  if(!best||s>best.s)best={s,o,p:o.pos.clone()}
 }
 const {o}=best;o.pos.copy(best.p);R.makeBasis(o.x,o.y,o.z)
 const angles=new Float32Array(16),touch=[0,0,0,0,0]
 angles.set(poses.rest);angles[15]=.62
 blockers=0
 // A pen is held one way only. The fingers know their places.
 if(o.set){
  angles.set(o.set)
  for(let n=0;n<5;n++){const q=digitFrame(n,angles,qq);if(n<4)beads(n,angles[3*n],angles[3*n+1],angles[3*n+2],q,bead);else beads(4,angles[12],angles[13],0,q,bead);if(clear(BEADS,n<4?1:3,o)<.0035)touch[n]=nearest+1}
  return {q:new T.Quaternion().setFromRotationMatrix(R),p:o.pos.clone(),a:angles,touch,score:best.s,kind:o.kind}
 }
 for(let n=0;n<4;n++)touch[n]=curl(n,o,angles)
 touch[4]=oppose(o,angles)
 return {q:new T.Quaternion().setFromRotationMatrix(R),p:o.pos.clone(),a:angles,touch,score:best.s,kind:o.kind}
}
const ease=o=>-FORE.dot(o.x)*1.15+o.y.x*.34+o.y.y*.22+o.y.z*.12+(o.like||0)
const into=(x,y,z,o)=>h.set(x,y,z).applyMatrix4(R).add(o.pos)
function palmGap(o){
 let d=1
 for(const [x,y,z,r] of palm){into(x,y,z,o);d=min(d,gap(h.x,h.y,h.z,r+.012)-r)}
 return d
}
// Lay the palm on the thing: back off until clear, then come in to touch.
function place(o){
 w.copy(o.rest).applyMatrix4(R);o.pos=V().copy(o.grip||ZERO).sub(w)
 if(o.set)return o.ease
 let off=0,d=palmGap(o)
 while(d<0&&off<.10){const s=max(.002,-d*.7);off+=s;o.pos.addScaledVector(o.y,s);d=palmGap(o)}
 if(!off&&o.press)for(let k=0;k<14&&d>.0004&&off>-o.press;k++){const s=min(d,o.press+off);off-=s;o.pos.addScaledVector(o.y,-s);d=palmGap(o)}
 // A finger that starts inside the thing cannot take hold of it.
 let buried=0
 for(let n=0;n<4;n++){beads(n,...(o.start||[-.05,.02,.0]),digitFrame(n,poses.open,qq),bead);for(let i=4;i<BEADS*4;i+=8){into(bead[i],bead[i+1],bead[i+2],o);if(gap(h.x,h.y,h.z,.012)<bead[i+3]*.5)buried++}}
 return o.ease-max(0,off-.012)*22-buried*.16
}
const ZERO=V()
const HARD=.94
function clear(count,from,o){
 let d=.02,seg=3
 for(let i=from;i<count;i++){
  into(bead[4*i],bead[4*i+1],bead[4*i+2],o);const r=bead[4*i+3]*HARD
  let g=gap(h.x,h.y,h.z,r+.02)-r
  for(let k=0;k<blockers;k++){const s=others[k],u=hypot(s.x-h.x,s.y-h.y,s.z-h.z)-s.r-r*.97;if(u<g)g=u}
  if(g<d-1e-5){d=g;seg=i/3|0}
 }
 nearest=seg;return d
}
let nearest=0
// Close one finger from open towards a fist. A bone that touches stops,
// and the joints beyond it go on until they touch as well.
function curl(n,o,out){
 const lo=o.open||poses.open,hi=o.close||poses.fist,q=digitFrame(n,poses.open,qq)
 const A=[lo[3*n],lo[3*n+1],lo[3*n+2]],B=[hi[3*n],hi[3*n+1],hi[3*n+2]],now=[...A];let free=0,touched=0
 const still=o.idle?.[n]
 if(still){for(let j=0;j<3;j++)now[j]=still[j]}
 else{
  // Start wide open if the usual start is inside something.
  beads(n,...now,q,bead)
  for(let k=0;k<6&&clear(BEADS,1,o)<-.0005;k++){now[0]-=.09;now[1]*=.6;now[2]*=.5;beads(n,...now,q,bead)}
  A[0]=now[0];A[1]=now[1];A[2]=now[2]
  let u=0
  for(let it=0;it<90&&free<3&&u<1;it++){
   beads(n,...now,q,bead)
   const d=clear(BEADS,free*3+(free?0:1),o)
   if(d<.0007){free=nearest+1;touched=max(touched,nearest+1);continue}
   // Never travel farther than the gap.
   const lever=(free===0?.10:free===1?.055:.026)*2.6,s=clamp(d/lever,.004,.09);u=min(1,u+s)
   for(let j=free;j<3;j++)now[j]=min(B[j]>A[j]?B[j]:A[j],now[j]+(B[j]-A[j])*s*(1+.35*free))
  }
 }
 for(let j=0;j<3;j++)out[3*n+j]=now[j]
 digitFrame(n,out,q);beads(n,...now,q,bead)
 for(let i=2;i<BEADS;i++){into(bead[4*i],bead[4*i+1],bead[4*i+2],o);const s=others[blockers]||(others[blockers]={});s.x=h.x;s.y=h.y;s.z=h.z;s.r=bead[4*i+3]*.97;blockers++}
 return touched
}
// The thumb tries a fan of swings and keeps the one whose pad lands flat.
function oppose(o,out){
 let best=-1e9,hit=0
 const spreads=o.thumb?.[0]||[.32,.55,.8,1.05],rounds=o.thumb?.[1]||[.05,.45,.85,1.2,1.5]
 for(const spread of spreads)for(const round of rounds){
  trial[14]=spread;trial[15]=round
  const q=digitFrame(4,trial,qq);let u=-.12,touched=0
  beads(4,u*1.0,u*.9,0,q,bead)
  if(clear(BEADS,2,o)<-.001)continue
  for(let it=0;it<44&&u<1;it++){
   beads(4,u*1.0,u*1.05,0,q,bead)
   const d=clear(BEADS,3,o)
   if(d<.0008){touched=nearest+1;break}
   u=min(1,u+clamp(d/.13,.006,.12))
  }
  // Its pad should press towards the grip, and lie where it is comfortable.
  const i=4*7;into(bead[i],bead[i+1],bead[i+2],o)
  // Round a bar it closes over the fingers instead of lying along it.
  const dist=h.length(),along=o.bar?max(0,abs(h.dot(o.bar))-.040)*14:0,d=clear(BEADS,6,o)
  const s=(touched===3?1.1:touched===2?.35:0)-max(0,d)*26-dist*(o.kind==='shaft'||o.kind==='handle'||o.kind==='bail'?5.5:2.2)-abs(spread-(o.lie?.[0]??.62))*.5-abs(round-(o.lie?.[1]??.7))*.34-max(0,u-.75)*.5-along
  if(s>best){best=s;hit=touched;out[12]=u*1.0;out[13]=u*1.05;out[14]=spread;out[15]=round}
 }
 if(best===-1e9){out[12]=.1;out[13]=.15;out[14]=.9;out[15]=.1}
 return hit
}
const trial=new Float32Array(16)

// ── Ways to take hold ────────────────────────────────────────────────────
const frame=(x,y)=>{const Y=y.clone().normalize(),X=x.clone().addScaledVector(Y,-x.dot(Y)).normalize();return {x:X,y:Y,z:V().crossVectors(X,Y)}}
const square=(x,y)=>{const X=x.clone().normalize(),Y=y.clone().addScaledVector(X,-y.dot(X)).normalize();return new T.Matrix4().makeBasis(X,Y,V().crossVectors(X,Y))}
// A bar, stick, neck or handle lying across the fingers. out: the side the
// palm must come from, when there is only one.
// skew: the bar may also cross the palm at a slant, as a tool does. thumb: only
// with the thumb towards the working end. deep: how far from the wrist it lies.
export function around(axis,r,{out=null,kind='shaft',swing=[-.7,-.35,0,.35,.7],thumbUp=false,skew=[0],thumb=false,deep=.0905}={}){
 const list=[],fat=clamp((r-.008)/.034,0,1)
 const rest=V(lerp(deep,.060,fat),-(lerp(thumb?.0185:.0145,.0225,fat)+r),-.002)
 const base=out?out.clone().addScaledVector(axis,-out.dot(axis)).normalize():null
 const start=base||V(0,0,1).addScaledVector(axis,-axis.z).normalize();if(start.lengthSq()<.1)start.set(1,0,0)
 const turns=base?swing:Array.from({length:16},(_,i)=>i*PI/8)
 for(const s of thumb?[-1]:[1,-1])for(const t of turns)for(const k of skew){
  const y=start.clone().applyAxisAngle(axis,t),z=axis.clone().multiplyScalar(s),x=V().crossVectors(y,z)
  if(k){x.multiplyScalar(cos(k)).addScaledVector(axis,-s*sin(k));z.crossVectors(x,y)}
  // Thumb towards the top of an upright thing. A palm that would have to face
  // away from the body is no way to hold a tool, and with the back of the hand
  // on top the fist would hide behind its own cuff.
  list.push({x,y,z,rest,kind,bar:axis,press:.02,like:(thumb?-1.2*max(0,-y.x-.1)-.9*max(0,y.y-.2)-k*.12:thumbUp?-z.y*.9:-z.y*.18)-(base?abs(t)*.16:0),lie:kind==='bail'?[.45,1.1]:[.6,.95]})
 }
 return list
}
export function plans(f,view,turn){
 // view: directions of the thing's own axes once held. turn: its rotation.
 const {kind}=f,axis=f.axis.clone().applyQuaternion(turn),flip=view.flip||1,out=f.out&&f.out.clone().applyQuaternion(turn)
 if(flip<0){axis.x*=-1;if(out)out.x*=-1}
 if(kind==='handle')return around(axis,f.r||.006,{out:out||V(1,0,.3).normalize(),kind,thumbUp:true})
 if(kind==='bail')return around(axis,f.r||.005,{out:UP,kind,swing:[-.5,-.25,0,.25,.5]})
 if(kind==='shaft')return around(axis,f.r||.012,{out,kind,thumbUp:abs(axis.y)>.45,...f.told&&!out?{thumb:true,skew:[0,.3,.6],deep:.076}:f.told?{deep:.081}:{}})
 if(kind==='wrap')return around(axis,min(.055,f.dims[1]/2),{kind,thumbUp:abs(axis.y)>.45})
 const list=[]
 if(kind==='palm'){
  const r=f.dims[1]/2
  for(const [x,y] of [[V(-.10,.05,-.99),V(.84,-.52,.12)],[V(-.25,.12,-.96),V(.70,-.70,.0)],[V(-.05,.0,-1),V(.96,-.25,.12)],[V(-.35,.25,-.9),V(.45,-.88,-.1)]])
   list.push({...frame(x,y),rest:V(.070,-(.0205+r),-.004),kind,press:.02,lie:[.75,.95]})
  return list
 }
 if(kind==='write'){
  // Whatever way the pencil was turned, the hand follows it round.
  const list=[],home=new T.Matrix4().makeBasis(pen.x,pen.y,pen.z)
  for(const k of [0]){const q=new T.Quaternion().setFromUnitVectors(quill,axis),g=home.clone().premultiply(m.makeRotationFromQuaternion(q)),x=V(),y=V(),z=V();g.extractBasis(x,y,z);list.push({x,y,z,rest:pen.at,kind,set:pen.set})}
  return list
 }
 if(kind==='open'){
  // It lies in the hollow of the hand, the fingers a little raised round it.
  for(const [x,y] of [[V(-.42,.16,-.89),V(-.06,-.93,-.30)],[V(-.62,.14,-.77),V(-.02,-.93,-.30)]])
   list.push({...frame(x,y),rest:V(.074,-.0190,-.001),kind,press:.02,open:flatOpen,close:bowl,thumb:[[.75,.95],[.1,.3]],lie:[.9,.2]})
  return list
 }
 if(kind==='pinch'){
  // Tips of thumb and first two fingers, the rest folded out of the way. The
  // hand comes from below and the thing stands clear above it, a coin with its
  // face and a flower with its stem between the tips.
  const flat=f.dims[2]<.42*f.dims[1],rod=f.r&&!flat,out=rod?axis:V(...tips.stands),press=V(...tips.away),list=[]
  if(flat){press.copy(f.axes[2].d).applyQuaternion(turn);if(flip<0)press.x*=-1;if(press.z>0)press.negate()}
  if(abs(out.dot(press))>.93)out.set(-.3,.6,-.6)
  // A stem runs up past the forefinger instead of down the hand.
  const from=square(tips.press,rod?V().crossVectors(tips.press,tips.out):tips.out).invert()
  for(const t of rod?[-.9,-.45,0,.45,.9,1.4]:flat?[0]:[-.3,0,.3])for(const u of flat?[-.5,0,.4]:[0]){
   const o=out.clone(),p=press.clone();if(rod){p.addScaledVector(o,-p.dot(o)).normalize().applyAxisAngle(o,t)}else{o.addScaledVector(p,-o.dot(p)).normalize();o.applyAxisAngle(p,flat?u:0);p.applyAxisAngle(o,t)}
   const g=square(p,o).multiply(from),x=V(),y=V(),z=V();g.extractBasis(x,y,z)
   list.push({x,y,z,rest:tips.at,kind,like:-abs(t)*.25-abs(u)*.2,idle:f.dims[0]<.03?{2:[.80,.98,.42],3:[.92,1.05,.45]}:{3:[.95,1.05,.45]},open:pinchOpen,close:pinchClose,start:[.05,.45,.15],thumb:[[.66,.83,1.0],[1.0,1.15,1.29,1.42]],lie:[.83,1.29]})
  }
  return list
 }
 if(kind==='knob'&&f.r>.021){
  // One too thick for the tips of three fingers fills the hollow of the hand,
  // all five fingers down round its sides.
  for(const [x,y] of [[V(-.55,-.24,-.80),V(-.10,.95,-.30)],[V(-.80,-.24,-.55),V(-.10,.95,-.30)],[V(-.35,-.30,-.89),V(.05,.95,-.32)],[V(-.62,-.45,-.64),V(-.2,.88,-.43)]])
   list.push({...frame(x,y),rest:V(.083,-(.0205+f.r+.013),-.010),kind,open:poses.open,close:poses.fist,thumb:[[.55,.7,.85,1.0,1.15],[.45,.7,.95,1.2,1.4]],lie:[.9,1.0]})
  return list
 }
 if(kind==='knob'){
  // From above, the fingertips round it and the lid hanging below.
  const from=square(tips.press,tips.out).invert()
  for(const lean of [.95,.7,.4])for(let i=0;i<12;i++){const down=V(-.3*sin(lean),-cos(lean),-.95*sin(lean)).normalize(),p=V(cos(i*PI/6),0,sin(i*PI/6));p.addScaledVector(down,-p.dot(down)).normalize();const g=square(p,down).multiply(from),x=V(),y=V(),z=V();g.extractBasis(x,y,z);list.push({x,y,z,rest:tips.at,kind,like:-lean*.12,idle:{3:[.95,1.05,.45]},open:pinchOpen,close:pinchClose,start:[.05,.45,.15],thumb:[[.40,.55,.70,.85,1.0],[.85,1.0,1.15,1.29,1.42]],lie:[.83,1.29]})}
  return list
 }
 if(kind==='edge'){
  // Fingers flat underneath, thumb over the top, at the right-hand edge.
  const n=f.axes[2].d.clone().applyQuaternion(turn);if(flip<0)n.x*=-1;if(n.y<0||abs(n.y)<.2&&n.z>0)n.negate()
  // Of a tray the hand takes only the rim, so that it is seen beside it, and
  // both hands carry it from below. Gloves are grabbed from above, and a
  // pillow is pressed between two hands that slope down over its ends.
  const over=out&&out.dot(n)>0
  if(over&&f.wide){
   for(const [x,y] of [[V(-.70,.1,-.71),V(.34,.94,-.02)],[V(-.80,.1,-.60),V(.30,.95,-.02)],[V(-.60,.1,-.79),V(.40,.91,-.02)]])
    list.push({...frame(x,y),rest:V(.066,-.035,-.004),kind,press:.07,open:flatOpen,close:cradle,thumb:[[.6,.8,1.0],[.6,.9,1.2,1.5]],lie:[.8,1.2]})
   return list
  }
  for(const x of f.front?[V(-.22,.08,-.97),V(-.40,.08,-.91),V(-.08,.08,-.99)]:f.wide?[V(-.86,.10,-.50),V(-.95,.05,-.28),V(-.70,.12,-.70)]:[V(-.72,.10,-.69),V(-.9,.05,-.42),V(-.42,.12,-.9)])for(const s of over?[1]:f.wide?[-1]:[-1,1])
   list.push({...frame(x,n.clone().multiplyScalar(s)),rest:V(over?.066:f.wide?.080:.052,-(.0185+(f.thick??f.dims[2])/2),-.004),kind,press:.012,like:s<0?.75:0,start:[-.05,.02,0],open:flatOpen,thumb:over?[[.55,.8,1.05],[1.0,1.25,1.5]]:[[.35,.55,.8],[1.0,1.25,1.5]],lie:[.6,1.25]})
  return list
 }
 if(kind==='below'){
  for(const x of [V(-.45,.10,-.88),V(-.7,.1,-.7),V(-.2,.12,-.97)])
   list.push({...frame(x,V(.12,-.98,.08)),rest:V(.078,-.0205,-.002),kind,press:.03,open:flatOpen,close:cradle,lie:[.95,.35]})
  return list
 }
 if(kind==='under'){
  // A loaf or a bowl lies in the fingers with the thumb up over its side.
  for(const [x,y] of [[V(-.22,.02,-.97),V(.80,-.58,.10)],[V(-.35,.10,-.93),V(.62,-.78,.05)],[V(-.12,-.05,-.99),V(.92,-.38,.1)]])
   list.push({...frame(x,y),rest:V(.070,-.0205,-.004),kind,press:.05,open:flatOpen,lie:[.8,.8]})
  return list
 }
 // Two hands, one under each side.
 for(const [x,y] of [[V(-.22,-.12,-.96),V(.97,-.22,-.05)],[V(-.30,.0,-.95),V(.86,-.50,0)],[V(-.2,-.34,-.91),V(.98,-.12,-.1)]])
  list.push({...frame(x,y),rest:V(.074,-.0205,.0),kind:'two',press:.06,open:flatOpen,lie:[.8,.75]})
 return list
}
// Three fingers round a pencil: where it runs through the hand from its point
// to its end, and how the hand lies while it waits to write.
const pen={set:[.71,.84,.31, .69,1.03,.49, .95,1.15,.5, 1.05,1.15,.5, .33,.40,.62,1.14],at:V(.1101,-.0663,-.0184),along:V(-.227,.896,-.382),...frame(V(-.62,.10,-.78),V(.40,.86,-.22))}
export const quill=pen.along.clone().applyMatrix4(new T.Matrix4().makeBasis(pen.x,pen.y,pen.z)).normalize()
// Tips of thumb and forefinger: which way they press and where a coin sticks
// out from between them, in the hand and in the picture.
export const tips={at:V(.092,-.0705,-.0278),press:V(.55,.83,.02),out:V(.78,-.52,.35),stands:[-.52,.84,.12],away:[-.40,-.12,-.91]}
const pinchOpen=[.12,.62,.24, .20,.66,.26, .72,.9,.42, .92,1.05,.45, 0,0,.8]
const pinchClose=[1.02,1.30,.66, 1.06,1.30,.62, 1.0,1.15,.5, 1.0,1.1,.5, 0,0,.8]
const flatOpen=[-.16,.03,.02, -.15,.03,.02, -.15,.04,.02, -.13,.05,.03, 0,0,.9]
const bowl=[.34,.36,.20, .30,.34,.20, .32,.36,.20, .40,.40,.22, 0,0,.9]
const cradle=[.62,.62,.32, .62,.62,.32, .66,.66,.32, .74,.7,.32, 0,0,.9]
