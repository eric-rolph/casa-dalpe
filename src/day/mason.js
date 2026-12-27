import {eaveSeat,meets,outside as saw,recess,upperCut} from './frameCuts.js'
import {found} from '../foundState.js'
import {lintelOf,regions,wallOf} from '../plans.js'
import {ground,sun,wallHead} from '../site.js'
import {TONE} from '../timber.js'
import {HUE,SIZE,SKIN} from './stone.js'

// The mason. He lays split schist without mortar, stone by stone, and writes
// every stone down: on which face, from where to where, how it lies, and a
// number of its own. Everything else about it, its broken edge, its colour,
// how far it stands out, comes out of that number alone. So a wall that was
// opened and laid again in one place is the same wall everywhere else.
//
// Faces count along s, which runs to the right for somebody who stands before
// them, and up along y. h stands out of the face.
const {abs,ceil,cos,exp,floor,hypot,max,min,PI,round,sin}=Math
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
export const seedOf=s=>{let n=7;for(const c of s)n=Math.imul(n,31)+c.charCodeAt(0)|0;return n}
const LETTER={faggio:'F',sole:'S'},CELL=.01
// How far a joint can be looked into, and where the rubble behind it begins.
const DEEP=-.05
export const CORE=.044
// The side that the sun never sees.
const NORTH=(()=>{const [x,,z]=sun(10,12.4).dir,l=hypot(x,z);return [-x/l,-z/l]})()

// ── The heap ─────────────────────────────────────────────────────────
// Corners of all stones of a wall in one buffer, with a way to add some later.
// Each stone knows its corners and two lists of triangles: itself, and only
// its face, for whoever stands further off.
export class Heap{
 constructor(corners=2048){this.n=0;this.room(corners)}
 room(size){
  const old=this.p&&[this.p,this.m,this.c,this.g];this.size=size
  this.p=new Float32Array(3*size);this.m=new Int8Array(4*size);this.c=new Uint16Array(4*size);this.g=new Float32Array(4*size)
  if(old)[this.p,this.m,this.c,this.g].forEach((a,i)=>a.set(old[i].subarray(0,min(old[i].length,a.length))))
 }
 add(x,y,z,c,k,u,v,layer,grown){
  if(this.n===this.size)this.room(ceil(this.size*1.6))
  const i=this.n++,p=this.p,q=this.c,g=this.g,a=3*i,b=4*i;p[a]=x;p[a+1]=y;p[a+2]=z;k*=65535
  for(let j=0;j<3;j++){const v=c[j]*k;q[b+j]=v>65535?65535:v}
  g[b]=u;g[b+1]=v;g[b+2]=layer;g[b+3]=grown;return i
 }
 // Which way the corners from `from` on look: the mean of their triangles, large ones first.
 turn(from,list,at=0,to=list.length){
  const n=this.n-from,N=sums.length<3*n?(sums=new Float32Array(6*n)):sums,p=this.p;N.fill(0,0,3*n)
  for(let k=at;k<to;k+=3){
   const a=3*list[k],b=3*list[k+1],c=3*list[k+2],ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
   for(const q of [a,b,c]){const o=q-3*from;if(o<0)continue;N[o]+=x;N[o+1]+=y;N[o+2]+=z}
  }
  for(let i=0;i<n;i++){const l=127/(hypot(N[3*i],N[3*i+1],N[3*i+2])||1),o=4*(from+i);for(let j=0;j<3;j++)this.m[o+j]=round(N[3*i+j]*l)}
 }
}
let sums=new Float32Array(3*4096)

// ── Laying ───────────────────────────────────────────────────────────
// Stone by stone upward. Each centimetre of the wall knows how high it stands
// and what it will run into next. The lowest level place gets the next stone.
// `small` is for what is walled up later, by one man and from the inside.
// It can stop after any stone and go on in the next picture.
function* laying({s0,s1,base,top,stops,seed,put,small=1}){
 const r=dice(seed),n=round((s1-s0)/CELL);if(n<2)return
 const h=new Float32Array(n),lid=Array.from({length:n},()=>[]),at=new Uint8Array(n),done=new Uint8Array(n),seam=new Uint8Array(n+1)
 for(const [a,lo,b,hi] of stops)for(let i=max(0,ceil((a-s0)/CELL-.5));i<min(n,floor((b-s0)/CELL+.5));i++)lid[i].push([lo,hi])
 const head=Float64Array.from({length:n},(_,i)=>top(s0+(i+.5)*CELL)),roof=i=>{const l=lid[i],k=at[i];return k<l.length?l[k][0]:head[i]},LEAST=.017*small
 const settle=i=>{while(!done[i]&&roof(i)-h[i]<LEAST){if(at[i]<lid[i].length){h[i]=max(h[i],lid[i][at[i]++][1])}else done[i]=1}}
 for(let i=0;i<n;i++){lid[i].sort((p,q)=>p[0]-q[0]);h[i]=base(s0+(i+.5)*CELL);settle(i)}
 for(let guard=0;guard<12000;guard++){
  if(guard%40===39)yield
  let m=-1,low=1e9;for(let i=0;i<n;i++)if(!done[i]&&h[i]<low){low=h[i];m=i}
  if(m<0)break
  let l=m,q=m+1;const level=(i,j)=>i>=0&&i<n&&!done[i]&&abs(h[i]-h[j])<.0085&&h[i]-low<.02
  while(level(l-1,l))l--;while(level(q,q-1))q++
  const L=l>0&&!done[l-1]?h[l-1]-h[l]:9,R=q<n&&!done[q]?h[q]-h[q-1]:9,W=(q-l)*CELL,rise=min(L,R)
  let room=9;for(let i=l;i<q;i++)room=min(room,roof(i)-h[i])
  // Too narrow for a stone: a splinter driven in, or two, or just the dark.
  if(W<.045){
   const up=min(rise,room,.02+.05*r()),driven=W>.022&&up>.012&&r()<.9;if(driven)put({a:s0+l*CELL,b:s0+q*CELL,h,l,q,s0,t:up,chip:true,slope:0,roof,tilt:0,n:r()*2**31|0})
   const on=rise<9?driven&&rise-up>.018?up:min(rise,.09):.04
   for(let i=l;i<q;i++){h[i]=min(roof(i),h[i]+on);settle(i)}
   continue
  }
  // How thick. Most are as thin as they split, two or three fingers. Often it is
  // what brings the bed level with its neighbour again.
  let k=r(),t=(k<.36?mix(.024,.045,r()):k<.74?mix(.04,.075,r()):k<.93?mix(.07,.115,r()):mix(.11,.165,r()))*small
  if(rise<.11&&rise>.022&&r()<.5)t=rise+(r()-.5)*.007
  else if(rise<.024&&k<.74&&r()<.7)t=rise+mix(.026,.05,r())
  // How long. Thin ones break short or run on.
  let w=t>.11?t*mix(1.5,3.8,r()):clamp(t*mix(3,r()<.35?13:8,r()),.085*small,t>.07?.72:.6)
  if(W-w<.06)w=W<.74?W:W/2
  const left=w>=W?true:L<R?r()<.72:r()<.28
  let a=left?l:q-round(w/CELL),b=left?l+round(w/CELL):q;b=min(b,q);a=max(a,l)
  // Never a joint above a joint.
  if(b-a<q-l)for(let j=0;j<7;j++){const e=left?b:a;let bad=false;for(let i=max(0,e-3);i<=min(n,e+3);i++)if(seam[i])bad=true;if(!bad)break;if(left)b=min(q,b+(j%2?-j:j+1)*2);else a=max(l,a-(j%2?-j:j+1)*2)}
  if(b-a<5){if(left)b=min(q,a+6);else a=max(l,b-6)}
  room=9;for(let i=a;i<b;i++)room=min(room,roof(i)-h[i])
  if(room-t<.026)t=room<.13?room:t>.055?t-.028:t
  t=min(t,room)
  // It lies on what is below it, straight, and touches it at the highest points.
  const over=put({a:s0+a*CELL,b:s0+b*CELL,h,l:a,q:b,s0,t,roof,tilt:(r()-.5)*.07,n:r()*2**31|0})
  for(let i=a;i<b;i++){h[i]=min(roof(i),max(h[i]+.014,over(s0+(i+.5)*CELL)));settle(i)}
  seam.fill(0,a+1,b);seam[a]=seam[b]=1
 }
}
const lay=o=>{for(const _ of laying(o));}
// What is written down about a laid stone: its two ends, the line it lies on,
// the line of its back, and its number.
function entry(face,{a,b,h,l,q,s0,t,chip,roof,tilt,n}){
 const W=b-a,mid=(a+b)/2;let sx=0,sy=0,sxx=0,sxy=0,N=0
 for(let i=l;i<q;i++){const x=s0+(i+.5)*CELL-mid;sx+=x;sy+=h[i];sxx+=x*x;sxy+=x*h[i];N++}
 const slope=chip||N<3?0:clamp((N*sxy-sx*sy)/(N*sxx-sx*sx||1),-.1,.1);let off=-9;for(let i=l;i<q;i++)off=max(off,h[i]-slope*(s0+(i+.5)*CELL-mid))
 const up=chip?0:clamp(slope*.5+tilt,-.09,.09),bow=chip?0:((n>>>7&255)/255*.009-.004)*min(1,W/.3);let T=t
 const over=x=>off+T+up*(x-mid)+bow*(1-((x-mid)*2/W)**2)
 if(!chip){let low=9;for(let i=l;i<q;i++)low=min(low,roof(i)-over(s0+(i+.5)*CELL));if(low<0)T+=low}
 return [{face,kind:chip?'chip':'stone',a,b,y:off,slope,t:T,up,bow,n,box:[a,off-abs(slope)*W/2,b,off+T+abs(up)*W/2]},over]
}

// ── Colours ──────────────────────────────────────────────────────────
// The hues of the stone in the old walls round there: grey-brown, and warmer
// where iron came out of it, on the average as bright as schist is.
const PALETTE=[[0x9a917e,.25,0],[0x857f73,.21,0],[0xa3967b,.12,1],[0xa58c66,.055,1.6],[0x6c6860,.11,-1],[0xb3a994,.07,.3],[0x5d5b56,.07,-1.2],[0x8f6f50,.012,1.5],[0x7a7b76,.06,-1.1]].map(([c,k,w])=>[[c>>16,c>>8&255,c&255].map(v=>(v/255)**2.2),k,w])
// The photograph has a warm hue of its own, which is taken out again here.
const GREY=[1.13,.985,.86]
{ // Closer to each other than a paint box: it is all one mountain.
 const m=[0,0,0];let n=0;for(const [c,k] of PALETTE){n+=k;for(let j=0;j<3;j++)m[j]+=k*c[j]}
 for(const [c] of PALETTE){const l=.2126*c[0]+.7152*c[1]+.0722*c[2],a=(.2126*m[0]+.7152*m[1]+.0722*m[2]);for(let j=0;j<3;j++)c[j]=mix(m[j]*mix(1,l/a,.72),c[j],.46)/GREY[j]}
}
const FAIR=TONE.schist*1.6/PALETTE.reduce((s,[c,k])=>s+k*(.2126*c[0]+.7152*c[1]+.0722*c[2]),0)/PALETTE.reduce((s,[,k])=>s+k,0)
const tint=[0,0,0]
function tone(r,x,y,z,out=tint){
 const d=.55*sin(x*1.3+y*1.7+z*.9)+.45*sin(x*.7-y*2.6+z*1.9);let sum=0;for(const [,k,w] of PALETTE)sum+=k*exp(w*d*.6)
 let k=r()*sum,i=0;while(i<PALETTE.length-1&&(k-=PALETTE[i][1]*exp(PALETTE[i][2]*d*.6))>0)i++
 const g=FAIR*mix(.84,1.16,r()),o=mix(-.03,.03,r()),c=PALETTE[i][0];out[0]=c[0]*g*(1+o);out[1]=c[1]*g;out[2]=c[2]*g*(1-o);return out
}

// ── One stone ────────────────────────────────────────────────────────
// Columns along the wall (two faces for a corner stone), rows up it. Mica
// splits off in sheets, so a face goes back by steps and not by slopes; the
// edge is broken all round, and the sides run back into the dark.
const split=(H,r,q)=>{
 const e=min(.2,.0055/H),row=H<.03?[]:H<.055?[q(.35,.65)]:H<.1?(k=>r()<.6?[k,k+.05]:[q(.26,.4),q(.6,.74)])(q(.3,.62)):((k,l)=>[k,k+.035,l,l+.035])(q(.22,.4),q(.56,.74))
 return [0,e,...row,1-e,1]
}
const X=new Float32Array(32),NX=new Float32Array(32),NZ=new Float32Array(32),PX=new Float32Array(32),PZ=new Float32Array(32),UX=new Float32Array(32),UZ=new Float32Array(32),HO=new Float32Array(32)
let grid=new Int32Array(24*16)
function stone(heap,e,flat){
 const {face,kind}=e,r=dice(e.n),q=(a,b)=>a+(b-a)*r(),chip=kind==='chip',corner=kind==='corner';let K=0,W=0
 // The plan of it.
 const col=(f,s,at,c)=>{X[K]=at;PX[K]=f.x+f.rx*s;PZ[K]=f.z+f.rz*s;NX[K]=f.nx;NZ[K]=f.nz;UX[K]=f.rx;UZ[K]=f.rz;HO[K]=f.calm===0?1:0;K++}
 const g0=q(.0012,.0045),g1=q(.0012,.0045)
 if(corner){
  const c=q(.004,.011),A=e.face,B=e.next,na=flat?1:max(2,round(e.la/.1)),nb=flat?1:max(2,round(e.lb/.1)),la=e.la-c-g0,lb=e.lb-c-g1
  // Right and left of the edge a point more, so that it stays an edge.
  for(let i=0;i<=na;i++){if(i===na&&!flat)col(A,e.sa-c-.012,la-.012);col(A,e.sa-e.la+g0+la*i/na,la*i/na)}
  for(let i=0;i<=nb;i++){col(B,e.sb+c+lb*i/nb,la+c*1.4+lb*i/nb);if(!i&&!flat)col(B,e.sb+c+.012,la+c*1.4+.012)}
  W=la+c*1.4+lb
 }else{
  W=e.b-e.a-g0-g1;const N=flat?1:chip?1:clamp(round(W/.075),1,8)
  // Close to its ends a point more: a split stone is broken off there, not rounded.
  for(let i=0;i<=N;i++){const s=W*(i+(i&&i<N?q(-.28,.28):0))/N;if(!flat&&i===N)col(face,e.a+g0+W-min(.007,W*.12),W-min(.007,W*.12));col(face,e.a+g0+s,s);if(!flat&&!i)col(face,e.a+g0+min(.007,W*.12),min(.007,W*.12))}
 }
 const gap=q(.001,.0036)*(flat?.2:1),p0=q(0,9),mid=W/2,LO=s=>corner?e.y0+gap+e.tilt*(s/W-.5)+.002*sin(s*31+p0):e.y+e.slope*(s-mid)+gap+.0016*sin(s*61+p0),HI=s=>corner?e.y1-gap+e.tilt2*(s/W-.5)+.003*sin(s*23+p0*2):max(LO(s)+.009,e.y+e.t+e.up*(s-mid)+e.bow*(1-((s-mid)*2/W)**2)-gap+.002*sin(s*43+p0*2)),H=HI(mid)-LO(mid)
 const small=min(1,H/.05),R0=flat?[0,1]:chip?[0,.5,1]:split(H,r,q),R=R0.length
 const lean=q(-.1,.13)*min(H,.1),turn=q(-.035,.035)*min(1,.3/W),cut=min(.2*H,q(.002,.006)),slip=q(-.3,.3)*min(H,.1),slip2=q(-.3,.3)*min(H,.1)
 const // A phone draws the face alone, and there every bitten corner would be a hole.
 nip=min(H,.06+.22*max(0,H-.09))*(flat?.4:1),bite=()=>{const k=r();return (k<.72?.02+.16*k:.2+1.1*(k-.72))*nip},n0=bite(),n1=bite(),n2=bite(),n3=bite()
 // A few stand well out of the wall and catch the low sun, a few lie back.
 const far=r(),f=face,out=(corner?q(.008,.03):f.flush?q(-.002,.008):f.inside?mix(.001,.02,r()):chip?q(-.012,.004):far<.13?q(.026,.042):far<.27?q(-.012,-.002):q(.002,.024))*(f.calm||1),shy=-q(.001,.011)
 const led=[];for(let j=0;j<R;j++)led.push(j&&R0[j]-R0[j-1]<.07?led[j-1]+(r()<.5?-1:1)*(R0[j]-R0[j-1]>.07?q(0,.003):q(.003,.0095)):q(-.0032,.0032))
 // What has come over it. Lichen likes the open side, moss the foot and the north.
 const c=[...tone(r,PX[0],LO(mid),PZ[0])],ym=(LO(mid)+HI(mid))/2,sky=e.sky||f.weather,w=sky?sky(PX[K>>1],ym,PZ[K>>1],r):null,grown=w?w.grown:0
 if(w)for(let j=0;j<3;j++)c[j]*=w.tone*(w.tint?w.tint[j]:1)
 const ou=q(0,9),ov=q(0,9),mirror=r()<.5?-1:1,skin=r()<.3?SKIN.face:SKIN.edge,[U,V]=SIZE[skin],from=heap.n,fine=[],plain=[]
 const rows=R+2;if(grid.length<(K+2)*rows)grid=new Int32Array((K+2)*rows)
 const edge=flat?0:1
 for(let i=-edge;i<K+edge;i++){
  const k=clamp(i,0,K-1),end=i<0||i>=K,s=X[k],k0=max(0,1-s/.045),k1=max(0,1-(W-s)/.045),b=LO(s)+(n0*k0+n1*k1)*.5,t=max(b+.004,HI(s)-(n2*k0+n3*k1))
  for(let j=-edge;j<R+edge;j++){
   const back=end||j<0||j>=R,v=j<0?0:j>=R?1:R0[j],rim=j<=0||j>=R-1,side=!corner&&(i<=0||i>=K-1)||corner&&(i<=0||i>=K-1)
   if(end&&(j<0||j>=R)){grid[(i+1)*rows+j+1]=-1;continue}
   const own=HO[k]?shy:out;let h=back?DEEP+min(0,own):own+lean*(v-.5)*2+turn*(s-mid)+(rim||side?-cut*q(.4,1.6):led[j]+q(-.0028,.0028))
   if(!back)h=max(h,DEEP+.02)
   const y=mix(b,t,v)+(rim&&!back?q(-.0018,.0018)*small:0)+(back&&!end?(j<0?-.002:.002):0),along=(i<=0?slip:i>=K-1?slip2:0)*(v-.5)*2
   // Light from above: the lower edge of a stone is darker than its shoulder.
   const shade=back?.05:rim?(j<=0?.62:.92):side?.8:mix(.92,1.05,v)
   grid[(i+1)*rows+j+1]=heap.add(PX[k]+NX[k]*h+UX[k]*along,y,PZ[k]+NZ[k]*h+UZ[k]*along,c,shade,ou+mirror*(s+along+(end?(i<0?h:-h):0))/U,ov+(y-(e.slope||0)*(s-mid)+(back&&!end?(j<0?h:-h):0))/V,skin,grown)
  }
 }
 const G=(i,j)=>grid[(i+1)*rows+j+1],quad=(a,b,c,d,odd)=>odd?fine.push(a,b,c,a,c,d):fine.push(a,b,d,b,c,d)
 for(let i=-edge;i<K-1+edge;i++)for(let j=-edge;j<R-1+edge;j++){
  if((i<0||i===K-1)&&(j<0||j===R-1))continue
  quad(G(i,j),G(i+1,j),G(i+1,j+1),G(i,j+1),(i+j)&1)
 }
 // From afar: the face alone, bent once.
 if(!flat){const m=R>>1,ks=[0];for(let i=2;i<K-1;i+=2)ks.push(i);ks.push(K-1)
  for(let k=0;k<ks.length-1;k++){const a=ks[k],b=ks[k+1];if(R>4)plain.push(G(a,0),G(b,0),G(b,m),G(a,0),G(b,m),G(a,m),G(a,m),G(b,m),G(b,R-1),G(a,m),G(b,R-1),G(a,R-1));else plain.push(G(a,0),G(b,0),G(b,R-1),G(a,0),G(b,R-1),G(a,R-1))}}
 heap.turn(from,fine);return {from,count:heap.n-from,fine,plain:flat?fine:plain}
}

// ── One block ────────────────────────────────────────────────────────
// A lintel, a sill, a step: a single worn stone or a hewn beam that one sees
// from several sides. [a,b] along the wall, [lo,hi] up, [d0,d1] into it. `wear`
// lowers the middle of its back, where the feet go, `wood` makes it a beam.
const CUTS=n=>{const o=[0];for(let i=1;i<n;i++)o.push(i/n);o.push(1);return o}
export function block(heap,at,[a,lo,d0,b,hi,d1],{n=1,wood=0,wear=0,tone:k=1,grown=0,color=null,flat=false,rough=1,sides='all',belly=0,small=false,joint=0}={}){
 const r=dice(n),q=(a,b)=>a+(b-a)*r(),L=b-a,H=hi-lo,D=abs(d1-d0),nx=flat?1:small?2:clamp(round(L/.11),2,14),ny=flat||small&&H<.09?1:H>.09&&!small?3:2,nz=flat||small?1:clamp(round(D/.12),2,5),xs=CUTS(nx),ys=CUTS(ny),zs=CUTS(nz)
 // Points near an edge lie close to it, so that the edge is broken and not round.
 const near=(t,len,e)=>t===0||t===1?t:t
 const bev=(flat?0:wood?.012:.009)*rough,wave=q(0,99),wave2=q(0,99),amp=(wood?.004:.0045)*rough,lean=q(-.012,.012)*rough,c=color?[...color]:wood?HUE[wood].map(v=>v*TONE.larch):[...tone(r,...at(a,lo,d0),[0,0,0])],ou=q(0,9),ov=q(0,9)
 for(let j=0;j<3;j++)c[j]*=k
 const tip=[q(.2,1),q(.2,1),q(.2,1),q(.2,1)]
 const place=(u,v,w)=>{
  // How many edges a point lies on says how far it is broken away.
  const ex=u===0||u===1,ey=v===0||v===1,ez=w===0||w===1,m=(ex+ey+ez>1?1:0)*bev,s=a+L*u,j=(p,o)=>sin(s*p+o+v*5+w*3)
  let S=s+(ex?(u?-1:1)*m*(1+.8*sin(v*4+w*7+wave)):0),Y=lo+H*v+(ey?(v?-1:1)*m*(1+.7*j(29,wave)):0)+amp*j(9,wave2)*(ey?1:.4)+lean*(u-.5),Z=d0+(d1-d0)*w+Math.sign(d1-d0)*(ez?(w?-1:1)*m*(1+.7*j(23,wave2)):0)-Math.sign(d1-d0)*amp*1.3*sin(s*13+wave+v*3)*(w<.01?1:0)
  // A bench made of two slabs has a rubbed bed and a dressed butt
  // joint. The outside edges can still be deeply chipped. Work the
  // actual stone, so a vessel rests on the face seen by the player.
  if(joint&&v===1){
   const seam=joint===1?u:1-u
   const inner=ex&&seam===1
   if(inner)S=s
   if(!ez&&(!ex||inner))Y=hi+.00065*j(9,wave2)
   else Y=hi+(Y-hi)*.54
  }
  if(wear&&v===1)Y-=wear*(1-((u-.5)*2)**2)**.8*(1-.35*abs(w*2-1))
  if(belly&&v===0)Y-=belly*(1-((u-.5)*2)**2)
  return [S,Y,Z]
 }
 const from=heap.n,fine=[],mid=at((a+b)/2,(lo+hi)/2,(d0+d1)/2)
 const face=(A,B,fix,which,layer,shade)=>{
  const id=[];for(const p of A)for(const o of B){
   const t=which===0?[fix,o,p]:which===1?[p,fix,o]:[p,o,fix],P=place(...t),[x,y,z]=at(...P);let u,v
   // Along the grain or the bed of the stone, and where one looks on the bed, on its back.
   if(wood){const along=P[0],across=which===2?P[1]:which===1?P[2]:P[1]+P[2];u=ou+across/.4;v=ov+along/(which===0?4:1)}
   else if(layer===SKIN.face){u=ou+P[0]/.6;v=ov+P[2]/.6}else{u=ou+(which===0?P[2]:P[0])/.5;v=ov+P[1]/.5}
   id.push(heap.add(x,y,z,c,shade*(which===2?mix(.82,1.04,t[1]):1),u,v,layer,grown))
  }
  const m=B.length,at0=fine.length;for(let i=0;i<A.length-1;i++)for(let j=0;j<m-1;j++)fine.push(id[i*m+j],id[(i+1)*m+j],id[(i+1)*m+j+1],id[i*m+j],id[(i+1)*m+j+1],id[i*m+j+1])
  // The whole side is turned outward at once, whichever way the wall runs.
  const p=heap.p;let out=0;for(let i=at0;i<fine.length;i+=3){
   const A=3*fine[i],B=3*fine[i+1],C=3*fine[i+2],ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2]
   out+=(uy*vz-uz*vy)*(p[A]-mid[0])+(uz*vx-ux*vz)*(p[A+1]-mid[1])+(ux*vy-uy*vx)*(p[A+2]-mid[2])}
  if(out<0)for(let i=at0;i<fine.length;i+=3){const t=fine[i+1];fine[i+1]=fine[i+2];fine[i+2]=t}
 }
 const E=wood||SKIN.edge,F=wood||SKIN.face,want=s=>sides==='all'||sides.includes(s)
 if(want('f'))face(xs,ys,0,2,E,1);if(want('b'))face(xs,ys,1,2,E,.95);if(want('u'))face(xs,zs,1,1,F,1.05);if(want('d'))face(xs,zs,0,1,F,.55);if(want('l'))face(zs,ys,0,0,E,.8);if(want('r'))face(zs,ys,1,0,E,.8)
 heap.turn(from,fine);return {from,count:heap.n-from,fine,plain:fine}
}

// ── The faces of a cabin ─────────────────────────────────────────────
const side=(home,c,name)=>{
 const [a,b,p,q]=c.box
 return name==='hill'?{z:false,at:q,in:-1,from:a,to:p}:name==='valley'?{z:false,at:b,in:1,from:a,to:p}:name==='wood'||name==='pass'&&home==='sole'?{z:true,at:a,in:1,from:b,to:q}:{z:true,at:p,in:-1,from:b,to:q}
}
// One face: where s begins, which way it runs and which way it looks.
function plane(z,at,n,from,to,more){
 const nx=z?n:0,nz=z?0:n,rx=nz,rz=-nx,dir=z?rz:rx
 return {z,at,n,nx,nz,rx,rz,dir,x:z?at:0,z0:0,s0:min(dir*from,dir*to),s1:max(dir*from,dir*to),...more,...(z?{x:at,z:0,along:true}:{x:0,z:at,along:false})}
}
const span=(f,o)=>f.dir>0?[o.at-o.size[0]/2,o.at+o.size[0]/2]:[-o.at-o.size[0]/2,-o.at+o.size[0]/2]
const isIn=(id,name)=>id.startsWith(name+'.')
export const slots=(c,id)=>Object.entries(id.endsWith('.cross')?c.cross?.open||{}:c.open).filter(([k,o])=>!Array.isArray(o.at)&&(id.endsWith('.cross')||isIn(k,id)))
// How the weather has been to a face.
function outside(home,c,f,id){
 const shade=clamp(.5+.5*(f.nx*NORTH[0]+f.nz*NORTH[1])),door=home==='faggio'&&id==='F.pass'?c.open['F.pass.door']:null
 return (x,y,z,r)=>{
  const up=y-ground(x,z),eave=wallHead(c,x,z)-y,wet=exp(-max(0,up)/.32),patch=.5+.5*sin(x*2.1+z*1.7+y*1.3)*sin(x*.9-z*1.3+y*2.2+1)
  let tone=1-.38*wet-.1*shade,grown=0;const k=r()
  if(k<.10+.62*wet*(.35+.65*shade)+.16*shade*patch)grown=-(.12+.42*wet*r()+.2*shade*r())
  else if(k<.62)grown=(.06+.34*r()*patch)*(.6+.6*(1-shade))*(eave<.25?.4:1)
  // Many years of smoke went out over the passage door.
  let tint=null;if(door){const dx=abs(z-door.at),top=door.sill+door.size[1],dy=y-top;if(dy>-.35){const s=exp(-((dx/(.46+.4*max(0,dy)))**4))*exp(-max(0,dy)/1.15)*(dy<0?smooth(1+dy/.35):1);tone*=1-.86*s;grown*=1-s;tint=[1-.06*s,1-.1*s,1-.13*s]}}
  return {tone,grown,tint}
 }
}
// Where a fire was kept on a flat stone, in the corner of the small cabin.
export const HEARTH=[-6.73,-5.8]
function indoors(home,c,level,room){
 const y0=c.floors[level],soot=room.inside==='soot',fire=level&&home==='faggio'
 return (x,y,z,r)=>{const up=y-y0,damp=level?0:exp(-max(0,up)/.35),black=fire?1-.8*exp(-(((x-HEARTH[0]+.5)/(.7+.3*up))**2+((z-HEARTH[1])/(.45+.35*up))**2))*clamp(.5+up):1;return {tone:black*(level?.92:.8)*(1-.3*damp)*(soot?mix(.75,.4,clamp(up/2)):1)*(level&&!soot?mix(1,.72,clamp((up-1.2)/1.2)):1),grown:!level&&r()<.12*damp?-(.1+.15*r()):0,tint:[1.02,1,.95]}}
}
export function facesOf(plan,home){
 const c=plan[home],L=LETTER[home],w=c.wall,walls=new Map()
 for(const id of Object.keys(c.walls||{})){
  const name=id.slice(2),s=side(home,c,name),out=plane(s.z,s.at,-s.in,s.from,s.to,{id,inside:false,depth:w,level:-1})
  out.weather=outside(home,c,out,id);out.base=t=>{const u=out.dir*t,[x,z]=s.z?[s.at,u]:[u,s.at];return min(floor((ground(x,z)-.1)/.07)*.07,99)};out.top=t=>{const u=out.dir*t;return s.z?wallHead(c,s.at,u):wallHead(c,u,s.at)}
  const list=[out],at=s.at+s.in*w
  for(const [room,o] of Object.entries(c.rooms)){
   const [x0,z0,x1,z1]=o.box;if(!(s.z?abs((s.in>0?x0:x1)-at)<.02:abs((s.in>0?z0:z1)-at)<.02))continue
   const f=plane(s.z,at,s.in,s.z?z0:x0,s.z?z1:x1,{id:id+' '+room,inside:true,depth:w,level:o.level,room,area:o.box});f.weather=indoors(home,c,o.level,o)
   f.base=()=>c.floors[o.level]-.02;f.top=o.level?t=>{const u=f.dir*t;return s.z?wallHead(c,at,u):wallHead(c,u,at)}:()=>c.floors[1];list.push(f)
  }
  walls.set(id,list)
 }
 if(c.cross){
  const [z0,z1]=c.cross.z,id=L+'.cross',list=[]
  for(const [room,o] of Object.entries(c.rooms)){
   const hill=abs(o.box[1]-z1)<.02,valley=abs(o.box[3]-z0)<.02;if(!hill&&!valley)continue
   const at=hill?z1:z0,f=plane(false,at,hill?1:-1,o.box[0],o.box[2],{id:id+' '+room,inside:true,depth:w,level:o.level,room,area:o.box,second:valley});f.weather=indoors(home,c,o.level,o)
   f.base=()=>c.floors[o.level]-.02;f.top=o.level?t=>wallHead(c,f.dir*t,at):()=>c.floors[1];f.depth=z1-z0;list.push(f)
  }
  walls.set(id,list.sort((a,b)=>a.second-b.second))
 }
 return walls
}

// ── Openings ─────────────────────────────────────────────────────────
// Whether somebody has walled it up, and how thick. Two were closed in haste:
// they are thinner than the wall, a niche is left inside, and day comes
// through some of the joints.
export const HASTE={'S.hill.hay':10,'F.pass.gable':4},THIN=.13,FRONT=.012
// Where such a joint lies, and how wide it is at a depth: [left, low, right,
// high] in the plan. Behind the stones of the face there is room, for the space
// between two rows is loose. The row that one sees from the room leaves no more
// than a splinter again, so what is seen there is a point and not a box.
const known=new Map()
export function joints(id,o){
 const key=id+JSON.stringify([o.at,o.size,o.sill]);if(known.has(key))return known.get(key)
 const want=HASTE[id]||0,r=dice(seedOf(id)+11),[W,H]=o.size,small=W<.6,out=[]
 for(let k=0;k<4000&&out.length<want;k++){
  const w=small?.017+.009*r():.022+.014*r(),h=small?.026+.014*r():.034+.026*r(),u=-W/2+.075+(W-.15)*r(),v=small?-H/2+.13+(H-.2)*r():-H/2+.06+(H-.13)*r(),free=(small?.15:.3)*(1-k/5000)
  if(out.every(e=>hypot((e.u-u)*1.1,e.v-v)>free&&abs(e.v-v)>.02))out.push({id,u,v,w,h,n:r()*2**31|0})
 }
 known.set(key,out);return out
}
// It also leans, so that it points at the eye of somebody in the middle of the
// room: how high that is, and how far away.
const NARROW=[.25,.18],EYE={'S.hill.hay':[1.6,3],'F.pass.gable':[.85,1.5]}
export const cut=(o,j,d,g=0)=>{const e=max(0,d-FRONT),[h,far]=EYE[j.id],u=o.at+j.u-j.u*e/far,y0=o.sill+o.size[1]/2+j.v,y=y0+(h-y0)*e/far,k=.62*min(e,.04)-NARROW[0]*max(0,e-.04),l=.45*min(e,.04)-NARROW[1]*max(0,e-.04);return [u-j.w/2-k-g,y-j.h/2-l-g,u+j.w/2+k+g,y+j.h/2+l*.35+g]}

// The stones round an opening. The hole is as the plan says, and no stone
// stands into it: jambs that reach round the edge by turns, one worn block
// below and one above that lie in the wall.
export function frame(o){const W=o.size[0],bear=o.lintel==='long'?.25:.2,L=lintelOf(W,o.lintel);return {a:o.at-W/2,b:o.at+W/2,lo:o.sill,hi:o.sill+o.size[1],bear,L}}
const beamed=(id,o)=>o.size[0]>1||o.lintel==='long'
function opening(faces,id,o,seed,write,within=null){
 const r=dice(seed),q=(a,b)=>a+(b-a)*r(),{lo,hi,bear,L}=frame(o),W=o.size[0],cross=faces[0].inside,level=faces.find(f=>f.room===o.room)?.level??0,outer=cross?faces.find(f=>!f.second&&f.level===level):faces[0],w=outer.depth,inner=faces.find(f=>cross?f.second&&f.level===level:f.room===o.room),door=o.size[1]>1.25&&!beamed(id,o),filled=o.leaf==='filled',thin=HASTE[id]&&filled
 const courses=[];let y=lo;while(y<hi-.02){let H=q(.07,.2);if(r()<.3)H*=.6;if(hi-y-H<.06)H=hi-y;courses.push([y,y+H]);y+=H}
 for(const end of [0,1]){
  // The edge as a face of its own, w deep. From outside its left edge comes last
  // on the wall and first in the hole, and the right one the other way round.
  const [a,b]=span(outer,o),[c,d]=inner?span(inner,o):[0,0],px=t=>outer.x+outer.rx*t,pz=t=>outer.z+outer.rz*t,s=end?b:a
  const hole=end?{x:px(s)-outer.nx*w,z:pz(s)-outer.nz*w,rx:outer.nx,rz:outer.nz,nx:-outer.rx,nz:-outer.rz}:{x:px(s),z:pz(s),rx:-outer.nx,rz:-outer.nz,nx:outer.rx,nz:outer.rz}
  Object.assign(hole,{s0:0,s1:w,inside:outer.inside,calm:0,id:outer.id+' edge'})
  // Where the wall is laid anew in one place only, no jamb reaches out of that place.
  const most=within?end?within[2]-(o.at+W/2):o.at-W/2-within[0]:9,least=within?end?o.at-W/2-within[0]:within[2]-(o.at+W/2):9,room=outer.dir>0?most:least
  courses.forEach(([y0,y1],k)=>{
   const long=(k+end)&1,fa=min(room,long?q(.3,.46):q(.13,.2)),da=long?q(.17,.23):q(.28,.36),fb=min(room,long?q(.12,.2):q(.26,.42)),n=()=>r()*2**31|0,tall={y0,y1,tilt:q(-.006,.006),tilt2:q(-.006,.006),kind:'corner',slot:id}
   const outerCorner=(la,ld)=>end?{...tall,sky:outer.weather,face:hole,next:outer,sa:w,sb:s,la:ld,lb:la,n:n()}:{...tall,face:outer,next:hole,sa:s,sb:0,la,lb:ld,n:n()}
   write(outer,outerCorner(fa,da),end?[s,y0,s+fa,y1]:[s-fa,y0,s,y1])
   if(inner){const t=end?c:d;write(inner,end?{...tall,face:inner,next:hole,sa:t,sb:0,la:fb,lb:w-da,n:n()}:{...tall,sky:inner.weather,face:hole,next:inner,sa:w,sb:t,la:w-da,lb:fb,n:n()},end?[t-fb,y0,t,y1]:[t,y0,t+fb,y1])}
  })
 }
 const at=(u,y,d)=>[outer.along?outer.at-outer.nx*d:u,y,outer.along?u:outer.at-outer.nz*d],lump=(box,o,stop,f=outer)=>write(f,{kind:'block',at,size:box,o:{n:r()*2**31|0,...o},slot:id},stop),stop=(f,a,lo,b,hi)=>f.dir>0?[a,lo,b,hi]:[-b,lo,-a,hi]
 // Above: outside a long worn stone or, where it had to carry much, a beam.
 // Behind it lie two old beams, black where the smoke has gone along them.
 const u0=o.at-W/2,u1=o.at+W/2,e0=bear-.03*r(),e1=bear-.03*r(),wood=beamed(id,o),d1=wood?.2:.24,soot=id==='F.pass.door'?.16:1
 lump([u0-e0,hi,-(wood?.004:.012+.012*r()),u1+e1,hi+L,d1],wood?{wood:SKIN.silver,tone:1.25,rough:1.3}:{tone:.95*soot+.05,grown:soot<1?0:.18,rough:1.5,belly:0},stop(outer,u0-e0,hi,u1+e1,hi+L))
 const m=mix(d1,w,.52),h1=min(L,.15);lump([u0-bear-.02,hi+.002,d1+.006,u1+bear+.01,hi+h1,m],{wood:SKIN.black,tone:.5});lump([u0-bear+.02,hi+.004,m+.008,u1+bear+.03,hi+L,w+.006],{wood:SKIN.black,tone:.55,rough:1.4},inner&&stop(inner,u0-bear+.02,hi,u1+bear+.03,hi+L),inner||outer)
 // Below: hollowed by feet where it is a door.
 // One stone through the whole wall, unless something stands on it that parts
 // the inside from the outside anyway.
 const T=door?.09:.065,split=filled?.26:w+.006;lump([u0-.05*r()-.03,lo-T,-(outer.inside?.003:.022+.015*r()),u1+.05*r()+.03,lo,split],{wear:door?.014:.004,tone:.95,grown:door?0:.2,rough:1.4},stop(outer,u0-.05,lo-T,u1+.05,lo))
 const more=[u0-.04*r()-.02,lo-T-.014,split+.006,u1+.04*r()+.02,lo-.002,w+.006];if(filled)lump(more,{wear:.004,tone:.85,rough:1.4},inner&&stop(inner,u0-.04,lo-T,u1+.04,lo),inner||outer);else if(inner)write(inner,null,stop(inner,u0-.05,lo-T,u1+.05,lo))
 for(const f of [outer,inner])if(f){const [a,b]=span(f,o);write(f,null,[a,lo,b,hi])}
 if(!filled)return
 // Walled up with what lay about, thinner stones than the wall has.
 const list=thin?joints(id,o):[]
 for(const f of [outer,inner]){
  if(!f)continue
  const back=f===inner,D=back?thin?w-THIN:.03:.02,[a,b]=span(f,o),face={...f,x:f.x-f.nx*D,z:f.z-f.nz*D,calm:.6,flush:true,id:f.id+' fill',inside:back||f.inside},stops=list.map(j=>{const [p,l,q,h]=cut(o,j,back?THIN:FRONT,-.001);return f.dir>0?[p,l,q,h]:[-q,l,-p,h]})
  lay({s0:a+.002,s1:b-.002,base:()=>lo,top:()=>hi,stops,seed:seed+(back?77:55),small:W<.6?.62:.86,put(p){const [e,over]=entry(face,p);write(f,{...e,slot:id},null);return over}})
 }
}

// ── A whole cabin ────────────────────────────────────────────────────
// What the walls of a plan are laid of. First as they were found; then every
// region whose openings are no longer as they were found is taken down and
// laid again with its own dice, and everything outside of it stays.
const shape=o=>JSON.stringify([o.at,o.size,o.sill,o.lintel,o.leaf==='filled'?1:0])
const meet=(a,b)=>a[0]<b[2]-1e-6&&a[2]>b[0]+1e-6&&a[1]<b[3]-1e-6&&a[3]>b[1]+1e-6
const reach=o=>{const f=frame(o);return [f.a-f.bear,f.lo-.09,f.b+f.bear,f.hi+f.L]}
const ways=(f,[a,lo,b,hi])=>f.dir>0?[a,lo,b,hi]:[-b,lo,-a,hi]
// Of two holes in one place the open one stays, and the mason lays the rest of
// the old one into the wall. The same goes for the bed of a beam.
export const standing=(c,id)=>{const all=slots(c,id),free=all.filter(([,o])=>o.leaf!=='filled').map(([,o])=>reach(o));return all.filter(([,o])=>o.leaf!=='filled'||!free.some(q=>meet(q,reach(o))))}
export const pockets=(c,id)=>{const h=c.holes?.[id];return h?h.at.map(u=>[u-.08,h.y,u+.08,h.y+.16]).filter(b=>!slots(c,id).some(([,o])=>o.leaf!=='filled'&&meet(b,reach(o)))):[]}
const note=(f,e,box,more)=>({...e,...more,of:f,box:e.box||box||null})
export function* masonry(plan,home){
 // The doorway between two rooms is no opening of the outer walls and has no
 // region: its wall is laid as it is now.
 const now=plan[home],c={...now,open:found[home].open},walls=facesOf({...plan,[home]:c},home),books=new Map([...walls].map(([id,faces])=>[id,{id,home,faces,base:[],list:[]}]))
 const outs=[...walls.values()].map(l=>l[0]).filter(f=>!f.inside),stops=new Map([...walls.values()].flat().map(f=>[f,[]])),r=dice(seedOf(home)+c.roof.skin.seed)
 // Corner stones first. They tie both walls, long and short by turns.
 for(const A of outs)for(const B of outs){
  const ax=A.x+A.rx*A.s1,az=A.z+A.rz*A.s1,bx=B.x+B.rx*B.s0,bz=B.z+B.rz*B.s0;if(A===B||hypot(ax-bx,az-bz)>1e-6)continue
  let y=floor((ground(ax,az)-.16)/.07)*.07,j=r()<.5?1:0;const y1=wallHead(c,ax,az)
  while(y<y1-.025){
   let H=r()<.34?mix(.07,.12,r()):mix(.12,.25,r());if(y1-y-H<.05)H=y1-y
   const long=j++%2,la=long?mix(.36,.7,r()):mix(.17,.3,r()),lb=long?mix(.17,.3,r()):mix(.36,.7,r()),e={kind:'corner',face:A,next:B,sa:A.s1,sb:B.s0,la,lb,y0:y,y1:y+H,tilt:mix(-.008,.008,r()),tilt2:mix(-.008,.008,r()),n:r()*2**31|0},box=[A.s1-la,y,A.s1,y+H]
   books.get(A.id).base.push(note(A,e,box));stops.get(A).push(box);stops.get(B).push([B.s0,y,B.s0+lb,y+H]);y+=H
  }
 }
 yield
 for(const book of books.values()){
  const say=(f,e,box)=>{if(box&&f)stops.get(f)?.push(box);if(e)book.base.push(note(f,e,box))}
  for(const [id,o] of standing(c,book.id))opening(book.faces,id,o,seedOf(id),say)
  for(const b of pockets(c,book.id))for(const f of book.faces)if(!f.inside)stops.get(f).push(ways(f,b))
  yield
  for(const f of book.faces){yield* laying({s0:f.s0,s1:f.s1,base:f.base,top:f.top,stops:stops.get(f),seed:seedOf(f.id),put(p){const [e,over]=entry(f,p);book.base.push(note(f,e));return over}});yield}
  again(book,now)
 }
 return books
}
// Quoins belong to just one book but turn onto the next face. Keep the
// stones that still tie a standing wall, and trim either leg at a pane.
// Each new entry points to the very same course and random seed. The
// original list is never shortened, so undo can put the old stones back.
function dressed(book,c,list){
 const upper=upperCut(c,book.id),pocket=recess(c,book.id),seat=eaveSeat(c,book.id)
 if(!seat&&!pocket&&!upper&&(!c.upper||c.upper.kind==='found'))return list
 const out=[]
 for(const e of list){
  const corner=e.kind==='corner'&&!e.slot,other=corner?upperCut(c,e.next.id):null
  const cuts=[]
  let discard=false
  function fit(h,b){
   if(!h||!meets(b,h.rect,.065))return
   const [a,y,x,t]=h.rect
   if(h.kind&&b[0]>a+.065&&b[1]>y+.065&&b[2]<x-.065&&b[3]<t-.065)discard=true
   else cuts.push(h.cut)
  }
  const b=e.kind==='block'?[e.size[0],e.size[1],e.size[3],e.size[4]]:ways(e.of,e.box)
  if(!corner||upper?.kind==='glass'||other&&other.kind!=='glass')fit(upper,b)
  if(other?.kind==='glass')fit(other,ways(e.next,[e.sb,e.y0,e.sb+e.lb,e.y1]))
  if(seat&&e.of.inside)fit(seat,b)
  if(pocket&&(e.of.room===c.niche.room||e.kind==='block'||e.slot))fit(pocket,b)
  if(!discard)out.push(cuts.length?{...e,trims:cuts}:e)
 }
 return out
}
// All that was changed in a wall since it was found, always in the same order,
// so that it does not matter in which order the hands did it. The answer is
// what goes out and what comes in.
const same=e=>e.region+e.kind+e.of.id+e.n+'|'+(e.size?e.size.join():e.box.join()+(e.y||0))+'|'+JSON.stringify(e.trims)
export function again(book,c){
 let list=book.base;for(const g of regions)if(g.wall===book.id){
  const was=found[book.home].open;if(g.slots.some(s=>shape(was[s])!==shape(c.open[s])))list=relay(c,book,g,list)
 }
 list=dressed(book,c,list)
 // Whatever was laid anew the same way is the same stone.
 const old=new Map();for(const e of book.list)if(e.region||e.trims)old.set(same(e),e)
 const had=new Set(book.list),out=list.map(e=>(e.region||e.trims)&&old.get(same(e))||e),keep=new Set(out),gone=book.list.filter(e=>!keep.has(e)),fresh=out.filter(e=>!had.has(e))
 book.list=out;return {gone,fresh}
}
// One region, taken down and laid again as the plan says now.
function relay(c,book,g,list){
 const all=standing(c,g.wall).filter(([k])=>g.slots.includes(k)),fresh=[],stops=new Map(book.faces.map(f=>[f,[]])),say=(f,e,box)=>{if(box&&f)stops.get(f)?.push(box);if(e)fresh.push(note(f,e,box,{region:g.seed}))}
 for(const [k,o] of all)opening(book.faces,k,o,g.seed^seedOf(k),say,g.box)
 const went=e=>e.slot?g.slots.includes(e.slot):e.kind!=='corner'&&e.box&&meet(e.box,ways(e.of,g.box)),gone=list.filter(went),stay=list.filter(e=>!went(e)),rooms=new Set(g.slots.map(k=>c.open[k].room))
 for(const f of book.faces){
  if(f.inside&&!rooms.has(f.room)){for(const e of gone)if(e.of===f&&!e.slot)stay.push(e);continue}
  const [a,lo,b,hi]=ways(f,g.box),mine=gone.filter(e=>e.of===f&&e.box&&e.kind!=='block'),L=stops.get(f)
  const s0=max(f.s0,min(a,...mine.map(e=>e.box[0]))),s1=min(f.s1,max(b,...mine.map(e=>e.box[2]))),y0=min(lo,...mine.map(e=>e.box[1])),y1=max(hi,...mine.map(e=>e.box[3]))
  // What still stands round about is the rim, and so is every joint of it.
  for(const e of stay)if(e.of===f&&e.box&&meet(e.box,[s0,y0,s1,y1]))L.push(e.box)
  if(!f.inside)for(const p of pockets(c,g.wall))L.push(ways(f,p))
  lay({s0:round(s0/CELL)*CELL,s1:round(s1/CELL)*CELL,base:s=>max(f.base(s),y0),top:s=>min(f.top(s),y1),stops:L,seed:g.seed+seedOf(f.id),put(p){const [e,over]=entry(f,p);say(f,e);return over}})
 }
 return [...stay,...fresh]
}
// Cuts one entry of the book out of the rock.
export function hew(heap,e,flat=false){
 const s=e.kind==='block'?block(heap,e.at,e.size,{...e.o,flat}):stone(heap,e,flat)
 if(!e.trims)return s
 const get=(v,i)=>heap.p[3*v+i]
 // Keep all three vertex streams and the layer of the original surface.
 // Both index ranges (near and far) must be sawn before packing the heap.
 function split(a,b,t){
  if(heap.n===heap.size)heap.room(ceil(heap.size*1.6))
  const k=heap.n++
  for(const key of ['p','m','c','g']){
   const q=heap[key],n=key==='p'?3:4
   for(let i=0;i<n;i++){
    const x=q[a*n+i],y=q[b*n+i],v=x+(y-x)*t
    q[k*n+i]=key==='m'||key==='c'||key==='g'&&i===2?round(v):v
   }
  }
  return k
 }
 function sawn(ix){
  for(const cut of e.trims){
   const out=[]
   for(let i=0;i<ix.length;i+=3){
    for(const p of saw([ix[i],ix[i+1],ix[i+2]],cut,get,split)){
     for(let j=2;j<p.length;j++)out.push(p[0],p[j-1],p[j])
    }
   }
   ix=out
  }
  return ix
 }
 const fine=sawn(s.fine),plain=s.plain===s.fine?fine:sawn(s.plain)
 // Only the rim survives in some stones. Do not upload orphan vertices
 // or let them enlarge the bounds used for streaming and shadows.
 const remap=new Uint32Array(heap.n-s.from)
 for(const ix of [fine,plain])for(const i of ix)remap[i-s.from]=1
 let to=s.from
 for(let i=s.from;i<heap.n;i++)if(remap[i-s.from]){
  remap[i-s.from]=to
  if(to!==i)for(const key of ['p','m','c','g']){
   const n=key==='p'?3:4
   heap[key].copyWithin(n*to,n*i,n*(i+1))
  }
  to++
 }
 for(let i=0;i<fine.length;i++)fine[i]=remap[fine[i]-s.from]
 if(plain!==fine)for(let i=0;i<plain.length;i++)plain[i]=remap[plain[i]-s.from]
 heap.n=to
 return {from:s.from,count:to-s.from,fine,plain}
}

// ── Stones that lie about ────────────────────────────────────────────
// The same for what is no wall: into a pile of triangles (timber.js).
const table=new Heap(4096)
export function rock(put,[x0,y0,z0,x1,y1,z1],o={}){table.n=0;const {fine}=block(table,(u,y,d)=>[u,y,d],[x0,y0,z1,x1,y1,z0],o);put.take(table,fine)}
// A split slab that lies as it was put down: its outline from above, each
// corner with its own height, and how thick it is. The edge is broken in two
// steps, between the corners a point more.
// One that lies in the ground has `soil` on it: washed over its edge, trodden
// into its hollows, and gone where people step.
const MUD=[.071,.059,.045]
export function flag(put,top,t,{n=1,tone:k=1,grown=0,round:near=.012,cuts=2,wild=.045,soil=0}={}){
 const r=dice(n),q=(a,b)=>a+(b-a)*r(),m=[0,1,2].map(i=>top.reduce((s,p)=>s+p[i]/top.length,0)),line=[];top.forEach((p,i)=>{const e=top[(i+1)%top.length];line.push(p);for(let j=1;j<cuts;j++){const f=(j+q(-.2,.2))/cuts,b=q(0,wild);line.push(p.map((v,a)=>{const w=v+(e[a]-v)*f;return a===1?w:w+(m[a]-w)*b}))}})
 const c=tone(r,...m,[0,0,0]).map(v=>v*k),ring=(dy,by,s)=>line.map(p=>{const l=hypot(m[0]-p[0],m[2]-p[2])||1,b=by()/l;return [p[0]+(m[0]-p[0])*b,p[1]+(m[1]-p[1])*b+dy(),p[2]+(m[2]-p[2])*b,s*q(.9,1.08)]})
 const T=ring(()=>-q(0,.002),()=>q(.5,1.5)*near,1),M=ring(()=>-t*q(.25,.5),()=>0,.85),B=ring(()=>-t,()=>q(0,.6)*near,.4),mid=[m[0],m[1]+q(-.002,.002),m[2],1],low=[m[0],m[1]-t,m[2],.4],own=p=>c.map((v,i)=>{const e=(p[4]||0)*soil;return (v+(MUD[i]-v)*e)*p[3]}),at=[q(0,9),q(0,9)]
 let s=0;for(let i=0;i<top.length;i++){const a=top[i],b=top[(i+1)%top.length];s+=(b[0]-a[0])*(a[2]-m[2])-(b[2]-a[2])*(a[0]-m[0])}
 const tri=s>0?(a,b,c)=>put.tri(a,b,c,own):(a,b,c)=>put.tri(a,c,b,own),N=line.length,w=r()<.5
 // Two rings on its back, so that light runs over it and not from a point.
 if(soil)for(const [R,a,b] of [[T,.5,1.1],[M,.7,1.2],[B,1,1]])for(const p of R)p[4]=min(1,q(a,b))
 const lie=(s,a,b)=>{const g=soil?q(-.06,.06):0,e=s+g;return p=>[p[0]+(m[0]-p[0])*e,p[1]+(m[1]-p[1])*e,p[2]+(m[2]-p[2])*e,q(.9,1.06),q(a,b)]}
 const Z=soil?T.map(p=>lie(.17,-.35,.75)(p)):null;if(Z)for(const p of Z)p[4]=max(0,p[4])
 const I=T.map((p,i)=>[p[0]+(m[0]-p[0])*.45,p[1]+(m[1]-p[1])*.45+q(-.0025,.0025),p[2]+(m[2]-p[2])*.45,q(.92,1.06),max(0,q(-.3,.3))])
 put.skin(SKIN.face,w?[1,0,0]:[0,0,1],at,SKIN.face,grown);for(let i=0;i<N;i++){const j=(i+1)%N,E=Z||T;if(Z){tri(T[i],T[j],Z[j]);tri(T[i],Z[j],Z[i])}tri(E[i],E[j],I[j]);tri(E[i],I[j],I[i]);tri(I[i],I[j],mid)}
 put.skin(SKIN.edge,[0,1,0],at,SKIN.face,grown*.8);for(let i=0;i<N;i++){const j=(i+1)%N;tri(M[i],M[j],T[j]);tri(M[i],T[j],T[i]);tri(B[i],B[j],M[j]);tri(B[i],M[j],M[i]);tri(B[j],B[i],low)}
}
// A small dry wall that one sees from all sides: courses of blocks round a dark
// heart. `open` leaves out the side that nobody sees.
export function stack(put,[x0,z0,x1,z1],low,top,{n=1,deep=.17,grown=()=>0,tone:k=1,open=''}={}){
 const r=dice(n),q=(a,b)=>a+(b-a)*r(),e=.035
 put.skin(SKIN.face,[0,1,0],[.2,.6]);put.box(x0+e+.012,low+.004,z0+e+.012,x1-e-.012,top-.02,z1-e-.012,[.062,.058,.05])
 let y=low,row=0;while(y<top-.02){
  let h=r()<.3?q(.04,.07):q(.08,.16);if(top-y-h<.05)h=top-y;// A rough stone is smaller than the room it is given. They get a little more.
  const Y=[y-q(.004,.009),y+h+q(.003,.008)];row++
  for(const side of ['n','s','w','e']){
   if(open.includes(side))continue
   const x=side==='n'||side==='s',[a,b]=x?[x0,x1]:[z0,z1],own=x===!!(row&1),room=side=>own||open.includes(side)?0:deep+.004,A=a+room(x?'w':'n'),B=b-room(x?'e':'s')
   for(let u=A;u<B-.01;){let l=q(.16,.46);if(B-u-l<.12)l=B-u;const d=deep*q(.55,1),s=q(-.012,.012),g=q(.02,.034),u0=max(a-.012,u-g),u1=min(b+.012,u+l+g),o={n:r()*2**31|0,tone:k*q(.85,1.1),grown:grown((Y[0]+Y[1])/2,r),rough:1.1,small:true}
    if(x)rock(put,side==='n'?[u0,Y[0],z0-s,u1,Y[1],z0+d]:[u0,Y[0],z1-d,u1,Y[1],z1+s],o)
    else rock(put,side==='w'?[x0-s,Y[0],u0,x0+d,Y[1],u1]:[x1-d,Y[0],u0,x1+s,Y[1],u1],o)
    u+=l}
  }
  y+=h}
}
