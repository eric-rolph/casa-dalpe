import * as T from 'three'
import {turfAt,lying,BEARS,bankVersion} from './snowpack.js'

// Snow does not bury what lies about, it comes to lie beneath it. Every thing
// is remembered as it would lie on the bare turf, so a save means the same in
// every season. When the depth changes each one is set on the new surface
// where it is, with whatever stands on it, and nothing falls or wakes.
const {abs,min,max,hypot}=Math,LIE=.025,N=15,UP=new T.Vector3(0,1,0),DOWN=new T.Vector3(0,-1,0),ONE=new T.Vector3(1,1,1)
export function drifts(things){
 const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N),L=new Float32Array(N),at=[0,0]
 const p=new T.Vector3(),q=new T.Quaternion(),v=new T.Vector3(),n=new T.Vector3(),one=new T.Vector3(),turn=new T.Quaternion(),live=new T.Matrix4(),big=new T.Vector3()
 const axes=[new T.Vector3(),new T.Vector3(),new T.Vector3()],mid=new T.Vector3(),stage=new T.Matrix4()
 let borne=[],known=0,version=bankVersion,phys=null
 const same=(a,b)=>abs(a.x-b.x)+abs(a.y-b.y)+abs(a.z-b.z)<2e-4,turned=(a,b)=>abs(a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w)>.999999
 const fresh=()=>({p:new T.Vector3(),q:new T.Quaternion(),lp:new T.Vector3(),lq:new T.Quaternion(),up:new T.Matrix4(),down:new T.Matrix4(),inv:new T.Matrix4(),linv:new T.Matrix4()})
 // Fifteen points of the side it lies on, and how it leans.
 let tall=1,lean=0,long=0
 function spread(t,at,to){
  const b=t.box;b.getSize(big);b.getCenter(mid).applyQuaternion(to).add(at)
  axes[0].set(1,0,0).applyQuaternion(to);axes[1].set(0,1,0).applyQuaternion(to);axes[2].set(0,0,1).applyQuaternion(to)
  let k=0;for(let i=1;i<3;i++)if(abs(axes[i].y)>abs(axes[k].y))k=i
  const s=[big.x,big.y,big.z];let u=(k+1)%3,w=(k+2)%3;if(s[w]>s[u])[u,w]=[w,u]
  lean=abs(axes[k].y);tall=s[k]/max(.01,s[w]);long=s[u]
  const d=axes[k].y>0?-.5*s[k]:.5*s[k]
  for(let i=0;i<N;i++){v.copy(mid).addScaledVector(axes[k],d).addScaledVector(axes[u],(i%5/4-.5)*.96*s[u]).addScaledVector(axes[w],((i/5|0)/2-.5)*.96*s[w]);X[i]=v.x;Y[i]=v.y;Z[i]=v.z}
 }
 // Which lifted thing carries this point. dir 1 asks before the snow, -1 now.
 function bearer(i,t,dir){
  for(const c of borne){
   if(c===t||apart(c)||c.shown===false&&t.shown!==false)continue
   const k=c.drift.at,o=dir>0?k.p:k.lp;if(abs(o.x-X[i])>1.3||abs(o.z-Z[i])>1.3)continue
   if(dir<0&&!c.parked&&!same(c.root.position,k.lp))continue
   v.set(X[i],Y[i],Z[i]).applyMatrix4(dir>0?k.inv:k.linv);const b=c.box,e=.02
   if(v.x>b.min.x-e&&v.x<b.max.x+e&&v.y>b.min.y+.004&&v.y<b.max.y+e&&v.z>b.min.z-e&&v.z<b.max.z+e)return c
  }
  return null
 }
 // How the snow moves a thing from where it lies: into out, false for not at all.
 let deep=0,cap=9
 function lift(t,from,to,dir,out){
  const A=lying.value;deep=0
  if(!A||!t.box||t.box.isEmpty())return false
  spread(t,from,to);let m=0,sl=0,sx=0,sz=0,own=0,below=0,most=0,host=null,hosts=0,pin=-1
  for(let i=0;i<N;i++){
   turfAt(X[i],Z[i],at);const s=at[1]*BEARS*A,d=Y[i]-at[0]-s;let l=NaN
   // Keep a placed base's working clearance. Subtracting it here on
   // every ascent makes the reverse transform lose height on reload.
   // Only lift what bears on turf, or is reached by the rising surface.
   if(d<LIE){
    const gap=Y[i]-at[0],rest=gap*max(0,min(1,(gap-.015)/(LIE-.015)))
    l=dir>0?max(0,s-rest):min(s,cap)
   }
   if(s>.004&&d<LIE){below+=d/s;own++}
   const c=borne.length?bearer(i,t,dir):null
   if(c){v.set(X[i],Y[i],Z[i]).applyMatrix4(dir>0?c.drift.at.up:c.drift.at.down);const r=abs(v.y-Y[i]);if(!(l>r)){l=r;hosts++;host=c}}
   L[i]=l;if(l===l){m++;sl+=l;sx+=X[i];sz+=Z[i];most=max(most,l)}
  }
  if(own)deep=below/own
  if(!m||most<.0015)return false
  if(host&&hosts===m){out.copy(dir>0?host.drift.at.up:host.drift.at.down);return true}
  // What leans on a wall or a crate keeps its upper end where it is.
  if(lean<.985&&lean>.8&&m<N){for(let i=pin=0;i<N;i++)if(Y[i]>Y[pin])pin=i;if(L[pin]===L[pin])pin=-1;else{L[pin]=0;m+=3;sx+=3*X[pin];sz+=3*Z[pin]}}
  const mx=sx/m,mz=sz/m,ml=sl/m;let a=.0008*m,b=0,c=a,e=0,f=0
  for(let i=0;i<N;i++)if(L[i]===L[i]){const w=i===pin?3:1,x=X[i]-mx,z=Z[i]-mz,l=L[i]-ml;a+=w*x*x;b+=w*x*z;c+=w*z*z;e+=w*x*l;f+=w*z*l}
  const det=a*c-b*b;let gx=(e*c-f*b)/det,gz=(f*a-e*b)/det
  // A tall pot is not tipped, and neither is a crumb.
  // Nor a stone, for others may stand on it.
  if(tall>1.7||long<.09||long<.45&&t.material==='stone')gx=gz=0
  const g=hypot(gx,gz);if(g>.14){gx*=.14/g;gz*=.14/g}
  mid.set(X[7],Y[7],Z[7]);let y=ml+gx*(mid.x-mx)+gz*(mid.z-mz),worst=0
  for(let i=0;i<N;i++)if(L[i]===L[i])worst=max(worst,L[i]-y-gx*(X[i]-mid.x)-gz*(Z[i]-mid.z))
  y+=max(0,worst-.01)
  turn.setFromUnitVectors(UP,n.set(-dir*gx,1,-dir*gz).normalize())
  v.copy(mid).sub(p.copy(mid).applyQuaternion(turn));v.y+=dir*y;out.compose(v,turn,ONE)
  return true
 }
 const loose=t=>t.kind==='loose'&&!!t.box
 // A nail, a slab still in its roof and the crown of a fixed heap
 // have their own supports. Nothing in transit is on the ground.
 const apart=t=>t.held||t.peg||t.travel||t.aboard||t.carried||t.by||t.bed||t.heap||t.riding
 const NAMES=['p','q','lp','lq'],copy=(a,b)=>{for(const n of NAMES)a[n].copy(b[n])}
 const book=t=>t.drift??={at:null,home:null,raw:false,sill:0}
 // Note both places a thing has: k.p,k.q without snow and k.lp,k.lq with it.
 function note(t,k,up){
  const i=borne.indexOf(t);if(i>=0)borne.splice(i,1)
  if(!up)return k
  live.compose(k.lp,k.lq,ONE);k.linv.copy(live).invert();k.inv.compose(k.p,k.q,ONE).invert();k.up.multiplyMatrices(live,k.inv);k.down.copy(k.up).invert()
  borne.push(t);return k
 }
 function raise(t,k,stays=apart(t)){
  const up=!stays&&lift(t,k.p,k.q,1,stage)
  if(up)live.compose(k.p,k.q,ONE).premultiply(stage).decompose(k.lp,k.lq,one);else{k.lp.copy(k.p);k.lq.copy(k.q)}
  return up
 }
 // Where it would lie without the snow. Null when it lies far under the drawn
 // snow: then somebody put it on the turf from a list, and it is still to be
 // raised.
 function lower(t,a,b,k,stays=apart(t)){
  k.lp.copy(a);k.lq.copy(b);k.p.copy(a);k.q.copy(b)
  if(stays||!lying.value)return false
  // Under the snow there may be a stone, and then it thaws down only to that.
  cap=9;spread(t,a,b);turfAt(X[7],Z[7],at);const s=at[1]*BEARS*lying.value
  if(phys&&s>.02&&abs(Y[7]-at[0]-s)<LIE){const h=phys.cast(v.set(X[7],at[0]+s-.012,Z[7]),DOWN,s,{skip:t});if(h&&h.thing?.kind!=='loose')cap=h.distance+.012}
  const up=lift(t,a,b,-1,stage);cap=9
  if(deep<-.55)return null
  if(!up)return false
  live.compose(a,b,ONE).premultiply(stage).decompose(k.p,k.q,one)
  // Going up again has to end exactly here, or every reload shifts it.
  // On a slope the changed orientation moves the footprint sideways.
  // Take the inverse at the corrected footprint, including its turn.
  for(let i=0;i<3&&lift(t,k.p,k.q,1,stage);i++){
   live.compose(a,b,ONE).premultiply(stage.invert()).decompose(p,q,one)
   const done=p.distanceToSquared(k.p)<1e-12&&1-abs(q.dot(k.q))<1e-12
   k.p.copy(p);k.q.copy(q)
   if(done)break
  }
  return true
 }
 function bare(t,parked){
  const {position:a,quaternion:b}=t.root,d=book(t),k=d.at
  if(k&&same(a,k.lp)&&turned(b,k.lq)&&!parked)return k
  const n=d.at??=fresh(),o=d.home;let up
  if(o&&same(a,o.lp)&&turned(b,o.lq)){copy(n,o);up=!same(o.p,o.lp)}
  else up=lower(t,a,b,n,parked?false:undefined)
  d.raw=up===null
  return note(t,n,up)
 }
 // The place it belongs to is given the same way.
 function home(t){
  const h=t.home,d=book(t),k=d.home??=fresh()
  if(same(h.p,k.lp)&&turned(h.q,k.lq))return
  if(d.at&&same(h.p,d.at.lp)&&turned(h.q,d.at.lq))copy(k,d.at);else lower(t,h.p,h.q,k,false)
 }
 function put(t,a,b){
  const {position:x,quaternion:y}=t.root;if(same(x,a)&&turned(y,b))return
  x.copy(a);y.copy(b);t.root.updateMatrixWorld(true);t.was=null;(t.restedAt??=new T.Vector3()).copy(a);t.snowed=true
  if(t.body){t.body.setTranslation(a,false);t.body.setRotation(b,false);phys?.touch()}
 }
 return {
  set phys(p){phys=p},
  bare(t,parked){
   const k=bare(t,parked),row=t.drift.row
   // The store rounds turns. Normalising a rounded turn and writing
   // it again can change the last digit even without a single move.
   // Keep the original digits only while the bare pose still matches.
   if(row&&!parked&&k.p.equals(row.p)&&q.copy(row.q).normalize().equals(k.q))return row
   return k
  },
  // The place just written into t.home was meant for bare ground.
  belongs(t){const d=book(t),k=d.home??=fresh();k.p.copy(t.home.p);k.q.copy(t.home.q);raise(t,k,false);t.home.p.copy(k.lp);t.home.q.copy(k.lq)},
  // Its place was just read from the book, or it was sent back where it belongs.
  read(t,kept){
   const d=book(t)
   d.row=null
   if(Array.isArray(kept)&&kept.length>=7){
    q.fromArray(kept,3)
    // Below half a store step no component can cross a rounding
    // boundary. Most rows need no extra position or turn at all.
    const error=abs(q.length()-1)
    if(error>=.00005-1e-12&&error<.00015)d.row={p:new T.Vector3().fromArray(kept),q:q.clone()}
   }
   if(!kept){if(!d.home)return;d.at??=fresh();copy(d.at,d.home);t.root.position.copy(d.home.p);t.root.quaternion.copy(d.home.q)}
   d.raw=true
  },
  // Set everything on the snow that lies today. True when the ground moved.
  settle(amount){
   // A roof or a porch may have changed the bank since last time,
   // also between two days with exactly the same amount of snow.
   amount=Number.isFinite(amount)?max(0,min(1,amount)):0
   const change=amount!==known||amount>0&&version!==bankVersion,list=[]
   version=bankVersion
   let any=change
   lying.value=known
   for(const t of things)if(loose(t)){const d=book(t);if(known&&!d.raw&&t.shown!==false&&!apart(t))bare(t);if(d.raw)any=true;list.push(t)}
   lying.value=amount
   if(!any)return false
   lying.value=known
   for(const t of list){
    const d=t.drift
    if(d.raw){const k=d.at??=fresh();k.p.copy(t.root.position);k.q.copy(t.root.quaternion);d.raw=false}else bare(t)
    if(t.home)home(t)
   }
   known=lying.value=amount;borne=[]
   // From the ground up, so that a jug finds its basin already in place.
   for(const t of list)t.drift.sill=t.drift.at.p.y+t.box.min.y
   list.sort((a,b)=>a.drift.sill-b.drift.sill)
   for(const t of list){
    const {at:k,home:h}=t.drift;note(t,k,raise(t,k));if(!apart(t))put(t,k.lp,k.lq)
    if(!h)continue
    if(same(h.p,k.p)&&turned(h.q,k.q))copy(h,k);else raise(t,h,false)
    t.home.p.copy(h.lp);t.home.q.copy(h.lq)
   }
   return change
  }
 }
}
