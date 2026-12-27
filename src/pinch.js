import * as T from 'three'
import {beads,digitFrame,BEADS} from './hand.js'
import {surface} from './clasp.js'

// Thumb and two fingers on something small: a drawer knob, the rim of a tin,
// the hem of a cloth. A knob stands a finger's width off its board, so every
// finger is moved through its whole bend and keeps the place where it touches
// the knob without going into the board.
const V=(...a)=>new T.Vector3(...a),{lerp}=T.MathUtils
const {min,max,abs,cos,sin,sqrt}=Math
const CELL=.008,SIDE=26,HALF=SIDE*CELL/2
// Bend of a finger from open to shut: held out long, or hooked behind.
const LONG=[[.05,.10,.05],[1.02,1.08,.56]],HOOK=[[.30,.62,.32],[1.20,1.62,.92]]
// Where the knob lies in the hand.
const LONGAT=V(.1285,-.0455,-.0170),HOOKAT=V(.092,-.0525,-.0165)
// Ring and little finger folded away, a little or altogether.
const REST2=[[.58,.74,.42],[.95,1.2,.62],[1.36,1.7,.98]],REST3=[[.70,.82,.44],[1.05,1.25,.62],[1.40,1.66,.98]]
const BACK=[[.012,.004,-.012],[.012,.002,.022],[.045,-.004,-.012],[.045,-.004,.024],[.074,-.002,-.018],[.074,-.002,.026]]

// into: from the front of the knob to its board. arm: from the wrist to the
// shoulder. press: through a sheet, when there is one.
// along: which way it runs, if it is a rod.
export function ways(into,arm,press,along){
 const list=[],y0=V(),q=V(),tip=V()
 for(const mix of press?[-.3,.3,.9]:[-.55,0,.7]){
  const x=arm.clone().negate().addScaledVector(into,mix).normalize()
  y0.set(0,1,0).addScaledVector(x,-x.y);if(y0.lengthSq()<.04)y0.set(0,0,-1).addScaledVector(x,x.z);y0.normalize()
  // Nought is the palm down, a quarter turn has the thumb on top.
  for(const roll of [-.45,0,.45,.9,1.35,1.8,2.25,2.6])for(const h of [0,1]){
   const y=y0.clone().applyAxisAngle(x,roll),f=h?1.7:.8
   tip.copy(x).multiplyScalar(cos(f)).addScaledVector(y,-sin(f));q.copy(y).multiplyScalar(cos(f)).addScaledVector(x,sin(f))
   // A thin sheet lies between the fingers and not across them.
   const flat=press?abs(q.dot(press)):1
   list.push({flat,kin:roll+h*9,h,rest:h?HOOKAT:LONGAT,x,y,z:V().crossVectors(x,y),like:press?abs(q.dot(press))-.8+tip.dot(into)*.5:-abs(q.dot(into))*.4-(along?abs(q.dot(along))*1.2:0)})
  }
 }
 if(!press)return list
 const well=max(...list.map(o=>o.flat));return list.filter(o=>o.flat>=min(.72,well-.06))
}

// Points on a rod or a bunch of cloth that has no drawn surface of its own to
// stand still on, along x.
export function rod(r,long){
 const p=[],n=Math.max(8,Math.ceil(r*2000)),m=Math.ceil(long/.0036)
 for(let i=0;i<=m;i++)for(let k=0;k<n;k++){const a=(k+i%2*.5)/n*2*Math.PI;p.push((i/m-.5)*long,r*cos(a),r*sin(a))}
 return new Float32Array(p)
}

// Places round the rim of a wheel that lies flat, for its knob field.
export const rim=(R,r,y=0,n=12)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*2*Math.PI,c=cos(a),s=sin(a);return {at:[R*c,y,R*s],axis:[-s,0,c],out:[c*.5,.87,s*.5],r,as:'bar'}})

// Cloth is redrawn and never moved, so a hand on it goes by three points of
// the drawn mesh: where it holds, one farther along the edge and one inside.
// edge: the points of its free edge, of which the nearest is taken. beside:
// the other two. turns: how much of the turning of the cloth the hand goes
// along with, as cloth pivots in the fingers.
let leaf=null
// The cloth as it lies round the hand just now, seen from where it is held.
const ONE=V(1,1,1),m1=new T.Matrix4(),m2=new T.Matrix4(),v1=V(),v2=V(),q1=new T.Quaternion()
function lying(mesh,p,q){
 mesh.matrixWorld.decompose(v1,q1,v2);m1.compose(v1,q1,ONE);const near=v1.copy(p).applyMatrix4(m2.copy(m1).invert()).clone()
 const c=surface(mesh,.0034,near,.095);if(c.length<900)return patch()
 m2.compose(p,q,ONE).invert().multiply(m1);const o=new Float32Array(c.length);for(let i=0;i<c.length;i+=3)v1.set(c[i],c[i+1],c[i+2]).applyMatrix4(m2).toArray(o,i)
 return o
}
const patch=()=>{if(leaf)return leaf;const p=[];for(let i=-22;i<=22;i++)for(let j=0;j<=32;j++)p.push(i*.0025,.011-j*.0025,0);return leaf=new Float32Array(p)}
export function tag(mesh,point,edge,beside,{r=.004,turns=.4,on=null,wide=.19}={}){
 const a=V(),b=V(),c=V(),m=new T.Matrix4(),first=new T.Quaternion(),raw=new T.Quaternion(),{attributes:A}=mesh.geometry,P=A.position,N=A.normal;let begun=false
 mesh.updateWorldMatrix(true,false);mesh.worldToLocal(a.copy(point))
 let id=edge[0],best=1e9;for(const i of edge){const d=b.fromBufferAttribute(P,i).distanceToSquared(a);if(d<best){best=d;id=i}}
 const [along,within]=beside(id)
 // Between the fingers the cloth keeps the shape it was taken in and goes
 // with the hand. A little farther off it does what it likes.
 let part=null,drawn=null,mine=-1
 const clean=()=>{if(drawn&&P.version===mine){part.id.forEach((i,k)=>{P.setXYZ(i,drawn[6*k],drawn[6*k+1],drawn[6*k+2]);N.setXYZ(i,drawn[6*k+3],drawn[6*k+4],drawn[6*k+5])});P.needsUpdate=N.needsUpdate=true}drawn=null}
 const toHand=(p,q)=>m.copy(mesh.matrixWorld).invert().multiply(m2.compose(p,q,ONE))
 function take(p,q){
  toHand(p,q).invert();q1.setFromRotationMatrix(m);part={id:[],was:[],w:[]}
  for(let i=0;i<P.count;i++){v1.fromBufferAttribute(P,i).applyMatrix4(m);const d=v1.length();if(d<wide){part.id.push(i);part.was.push(...v1.toArray(),...v2.fromBufferAttribute(N,i).applyQuaternion(q1).toArray());part.w.push(1-T.MathUtils.smoothstep(d,.075,wide))}}
 }
 function now(p,q){
  clean();mesh.updateWorldMatrix(true,false);on?.touch()
  a.fromBufferAttribute(P,id).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(P,along).applyMatrix4(mesh.matrixWorld).sub(a).normalize();c.fromBufferAttribute(P,within).applyMatrix4(mesh.matrixWorld)
  p.copy(a);a.sub(c).addScaledVector(b,-a.dot(b)).normalize();c.crossVectors(b,a)
  q.setFromRotationMatrix(m.makeBasis(b,a,c));p.addScaledVector(a,-.011);raw.copy(q)
  if(!begun){begun=true;first.copy(q)}else if(turns<1)q.copy(b4.copy(first).slerp(q,turns))
 }
 return {at:[0,0,0],axis:[1,0,0],out:[0,1,0],face:[0,0,1],r,as:'sheet',soft:true,now,
  get cloud(){const p=V(),q=new T.Quaternion();now(p,q);if(!part&&wide)take(p,q);return lying(mesh,p,q)},
  // How far it has turned since it was taken.
  twist:()=>raw.angleTo(first),
  bend(p,q){
   if(!part||!wide)return
   toHand(p,q);q1.setFromRotationMatrix(m);drawn??=new Float32Array(part.id.length*6)
   part.id.forEach((i,k)=>{
    const w=part.w[k],s=6*k;v1.fromBufferAttribute(P,i).toArray(drawn,s);v2.fromBufferAttribute(N,i).toArray(drawn,s+3)
    v1.lerp(a.fromArray(part.was,s).applyMatrix4(m),w);v2.lerp(a.fromArray(part.was,s+3).applyQuaternion(q1),w).normalize();P.setXYZ(i,v1.x,v1.y,v1.z);N.setXYZ(i,v2.x,v2.y,v2.z)
   })
   P.needsUpdate=N.needsUpdate=true;mine=P.version
  },end:clean}
}
const b4=new T.Quaternion()
// Whether a hand is on it, softly. The knob says so in every frame it is asked.
export const pressed=()=>{let seen=0;return {k:0,touch(){seen=3},step(dt){const want=seen-->0?1:0,was=this.k;if(seen<0)seen=0;this.k+=(want-this.k)*(1-Math.exp(-dt*(want?16:9)));if(abs(want-this.k)<.01)this.k=want;return this.k!==was}}}

// press: through the sheet, if it is one. All fingers stay on one side of it.
// eye: the way back to the eye. Cloth goes on moving in the hand, so what is
// behind it keeps a little away and never shows through.
export function pincher({cloud,rel,at,side,own:mine,press,eye}){
 // The surface near the knob, in the directions of the view.
 const heads=new Int32Array(SIDE**3).fill(-1),n0=cloud.length/3,next=new Int32Array(n0),pt=new Float32Array(n0*3),a=V();let used=0
 for(let i=0;i<cloud.length;i+=3){
  a.set(cloud[i],cloud[i+1],cloud[i+2]).sub(at).applyQuaternion(rel);if(side<0)a.x=-a.x
  if(max(abs(a.x),abs(a.y),abs(a.z))>=HALF-1e-4)continue
  const k=(((a.x+HALF)/CELL|0)*SIDE+((a.y+HALF)/CELL|0))*SIDE+((a.z+HALF)/CELL|0)
  pt[3*used]=a.x;pt[3*used+1]=a.y;pt[3*used+2]=a.z;next[used]=heads[k];heads[k]=used++
 }
 const own=[];for(let i=0,s=max(3,3*Math.ceil(mine.length/540));i<mine.length;i+=s)own.push(mine[i],mine[i+1],mine[i+2])
 const cell=v=>min(SIDE-1,max(0,(v+HALF)/CELL|0))
 // Nearest surface, no farther than far.
 function gap(x,y,z,far){
  let best=far*far;const x1=cell(x+far),y0=cell(y-far),y1=cell(y+far),z0=cell(z-far),z1=cell(z+far)
  for(let i=cell(x-far);i<=x1;i++)for(let j=y0;j<=y1;j++)for(let k=z0;k<=z1;k++)for(let n=heads[(i*SIDE+j)*SIDE+k];n>=0;n=next[n]){const d=(pt[3*n]-x)**2+(pt[3*n+1]-y)**2+(pt[3*n+2]-z)**2;if(d<best)best=d}
  return sqrt(best)
 }
 function toOwn(x,y,z,far){let best=far*far;for(let k=0;k<own.length;k+=3){const d=(own[k]-x)**2+(own[k+1]-y)**2+(own[k+2]-z)**2;if(d<best)best=d}return sqrt(best)}
 const row=new Float32Array(BEADS*4),q=new T.Quaternion(),R=new T.Quaternion(),m=new T.Matrix4(),p=V(),h=V(),pose=new Float32Array(16)
 const out={deep:0,far:0},spare=[0,0]
 // How deep one finger is in the surface, and how far its last joint and tip
 // are from the knob.
 function feel(n,want=true){
  if(n===4)beads(4,pose[12],pose[13],0,digitFrame(4,pose,q),row);else beads(n,pose[3*n],pose[3*n+1],pose[3*n+2],digitFrame(n,pose,q),row)
  let deep=0,far=.05
  for(let i=n===4?3:1;i<BEADS;i++){
   h.set(row[4*i],row[4*i+1],row[4*i+2]).applyQuaternion(R).add(p);const r=row[4*i+3]+spare[n===4?1:0]
   deep=max(deep,r-gap(h.x,h.y,h.z,r+.001));if(deep>.006)break
   if(want&&i>5)far=min(far,toOwn(h.x,h.y,h.z,far+r)-r)
  }
  out.deep=deep;out.far=far
 }
 const bend=(n,way,u)=>{for(let j=0;j<3;j++)pose[3*n+j]=lerp(way[0][j],way[1][j],u)}
 const cost=()=>max(0,out.deep-.0012)*90+abs(out.far)*(out.far<0?60:30)
 function finger(n,h){
  let best=1e9,at=0,way=null
  for(const w of h?[HOOK]:[LONG,HOOK]){
   for(let u=0;u<=1.001;u+=.1){bend(n,w,u);feel(n);const c=cost()+(w===HOOK&&!h?.05:0);if(c<best){best=c;at=u;way=w}}
  }
  for(let s=.05;s>.005;s*=.5)for(const d of [-s,s]){bend(n,way,at+d);feel(n);const c=cost()+(way===HOOK&&!h?.05:0);if(c<best){best=c;at+=d;break}}
  bend(n,way,at);return best
 }
 const ends=[V(),V()]
 function thumb(){
  let best=1e9,b=[0,.8,1.1]
  const set=(u,s,r)=>{pose[12]=u;pose[13]=u*1.05;pose[14]=s;pose[15]=r}
  const look=(u,s,r)=>{
   set(u,s,r);feel(4);let c=cost()+abs(s-.62)*.22+abs(r-1.05)*.16+max(0,u-.7)*.4
   if(out.far<.02){h.set(row[32],row[33],row[34]).applyQuaternion(R).add(p).normalize();c+=max(0,h.dot(ends[0])+.35)*.55}
   if(c<best){best=c;b=[u,s,r];return true}
  }
  for(const s of [.35,.62,.9])for(const r of [.55,.95,1.35])for(let u=-.1;u<.95;u+=.15)look(u,s,r)
  for(let k=1;k>.2;k*=.6){look(b[0]+.07*k,b[1],b[2])||look(b[0]-.07*k,b[1],b[2]);look(b[0],b[1]+.12*k,b[2])||look(b[0],b[1]-.12*k,b[2]);look(b[0],b[1],b[2]+.18*k)||look(b[0],b[1],b[2]-.18*k)}
  set(...b);return best
 }
 // One way to take it, with what is wrong with it as a number.
 return function solve(o){
  m.makeBasis(o.x,o.y,o.z);R.setFromRotationMatrix(m);p.copy(o.rest).applyQuaternion(R).negate()
  let bad=0
  if(eye){const f=o.h?1.7:.8,back=h.copy(o.y).multiplyScalar(cos(f)).addScaledVector(o.x,sin(f)).dot(press)*press.dot(eye);spare[0]=back<0?.0055:0;spare[1]=back>0?.0055:0}
  for(const [x,y,z] of BACK){h.set(x,y,z).applyQuaternion(R).add(p);bad+=max(0,.0165-gap(h.x,h.y,h.z,.018))*60}
  const tip=[0,1].map(n=>{const c=finger(n,o.h);feel(n);h.set(row[32],row[33],row[34]).applyQuaternion(R).add(p);ends[n].copy(h).normalize();bad+=c*(n?.55:1);return out.far})
  for(const n of [2,3]){
   let low=1e9,keep=null
   for(const w of n===2?REST2:REST3){for(let j=0;j<3;j++)pose[3*n+j]=w[j];feel(n,false);let c=out.deep*80+(w===REST2[2]||w===REST3[2]?.05:0);if(press&&h.set(row[32],row[33],row[34]).applyQuaternion(R).add(p).dot(press)*ends[0].dot(press)<0)c+=1.2;if(c<low){low=c;keep=w}}
   for(let j=0;j<3;j++)pose[3*n+j]=keep[j];bad+=low
  }
  bad+=thumb();feel(4)
  return {q:R.clone(),p:p.clone(),a:pose.slice(),touch:[...tip.map(d=>d<.003?3:0),0,0,out.far<.003?3:0],bad}
 }
}
