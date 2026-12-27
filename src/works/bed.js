import * as T from 'three'
import {solve} from '../clasp.js'
import {poses,beads,digitFrame,BEADS} from '../hand.js'
import {tone,breath,sound,friction,heard} from '../sound.js'

// Bedding a stone. What is seen is what touches: a stone is the hull of its
// corners, and its underside is laid on the tops of the stones below, point by
// point. Three points carry it. Lean on it outside of those three and it tips
// until a fourth one knocks. Nothing is rolled with dice and nothing is
// scored: a stone is quiet when no hand can find a corner that gives.
const V=(...a)=>new T.Vector3(...a)
const {abs,min,max,hypot,cos,sin,PI,sqrt,exp,floor}=Math,{clamp,lerp,smoothstep}=T.MathUtils,turned=a=>Math.atan2(sin(a),cos(a))
export const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// ── A stone ──────────────────────────────────────────────────────────────
// Schist splits in plates: a crooked outline and two faces. It splits along
// its leaves, so a stone is one, two or three leaves thick and hardly anything
// between, and a low place can be made up again by what is missing.
// A good face is a little hollow and stands on its rim. A bad one has a belly,
// low for the one below and high for the one above, or it is twisted. One sees
// it, and one can turn the stone over.
export const LEAF=.031
const HEAVY=2650
export function shape(seed,{long=.36,deep=.26,thick=.062,rough=.0012,dish=.0042,low=0,high=0,twist0=.0012,twist1=.0012,corners=0}={}){
 const r=dice(seed*7919+13),n=corners||6+floor(r()*3),ring=[],turns=[],lean=(r()-.5)*.012,tip=(r()-.5)*.012,f0=r()*PI,f1=r()*PI
 // A box with its corners knocked off, not an egg: four corners, one of them
 // knocked off further, and between them a break in two or more of the sides.
 for(let i=0;i<4;i++)turns.push([(i+.5+(r()-.5)*.20)/2*PI,.93+.07*r()]);turns[floor(r()*4)][1]-=.10*r()
 const from=floor(r()*4);for(let i=0;i<n-4;i++){const k=(from+[0,2,1,3][i%4])%4;turns.push([(k+(r()-.5)*.44)/2*PI,.96+.09*r()])}
 for(const [a,far] of turns.sort((a,b)=>turned(a[0])-turned(b[0]))){
  const c=cos(a),s=sin(a),k=1/max(abs(c),abs(s)),q=lerp(1,k,.94)*far
  ring.push({a,x:c*q,z:s*q,r0:r()-.5,r1:r()-.5,i0:.005+.009*r(),i1:.005+.009*r(),c0:.006+.009*r(),c1:.006+.009*r()})
 }
 // It is as long and as deep as was asked for.
 const wx=max(...ring.map(o=>o.x))-min(...ring.map(o=>o.x)),wz=max(...ring.map(o=>o.z))-min(...ring.map(o=>o.z)),mx=(max(...ring.map(o=>o.x))+min(...ring.map(o=>o.x)))/2,mz=(max(...ring.map(o=>o.z))+min(...ring.map(o=>o.z)))/2
 for(const o of ring){
  o.x=(o.x-mx)/wx*long;o.z=(o.z-mz)/wz*deep;const l=hypot(o.x,o.z),e=thick*.3
  o.in0=1-o.i0/l;o.in1=1-o.i1/l;o.c0=min(o.c0,e);o.c1=min(o.c1,e)
  o.y0=-thick/2+low+o.r0*2*rough+twist0*cos(2*(o.a-f0));o.y1=thick/2-high+o.r1*2*rough+twist1*cos(2*(o.a-f1))+o.x*lean+o.z*tip
 }
 const s=stone({ring,y0:-thick/2+(low?0:dish*(.6+.8*r())),y1:thick/2-(high?0:dish*(.4+.8*r()))},seed);s.bad=[low||twist0>.003,high||twist1>.003].map(Boolean);return s
}
// Everything that is asked of a stone later, measured on its own faces: a fan
// of triangles above, one below, a band of edges between them.
export function stone({ring,y0,y1},seed=1){
 const n=ring.length,rows=[[],[],[],[]],mid=V(),x=V(),tri=[]
 for(const o of ring){
  rows[0].push(V(o.x*o.in0,o.y0,o.z*o.in0));rows[1].push(V(o.x,o.y0+o.c0,o.z))
  rows[2].push(V(o.x,o.y1-o.c1,o.z));rows[3].push(V(o.x*o.in1,o.y1,o.z*o.in1))
 }
 const foot=V(0,y0,0),head=V(0,y1,0)
 for(let i=0;i<n;i++){
  const j=(i+1)%n;tri.push(foot,rows[0][i],rows[0][j],head,rows[3][j],rows[3][i])
  for(let k=0;k<3;k++)tri.push(rows[k][i],rows[k+1][i],rows[k+1][j],rows[k][i],rows[k+1][j],rows[k][j])
 }
 // Weight and its middle.
 let vol=0
 for(let i=0;i<tri.length;i+=3){const v=tri[i].dot(x.crossVectors(tri[i+1],tri[i+2]))/6;vol+=v;mid.addScaledVector(x.copy(tri[i]).add(tri[i+1]).add(tri[i+2]),v/4)}
 mid.divideScalar(vol)
 if(vol<0)for(let i=0;i<tri.length;i+=3)[tri[i+1],tri[i+2]]=[tri[i+2],tri[i+1]]
 const verts=[...rows.flat(),foot,head];for(const p of verts)p.sub(mid)
 const edge=rows[1].map(p=>[p.x,p.z]),turns=edge.map(([a,b])=>Math.atan2(b+mid.z,a+mid.x))
 const box=new T.Box3().setFromPoints(verts),size=box.getSize(V()),mass=abs(vol)*HEAVY
 // Height of a face over a point: find the slice of the fan, then its plane.
 const slice=(u,v)=>{const a=Math.atan2(v+mid.z,u+mid.x);for(let i=0;i<n;i++){let d=a-turns[i],w=turns[(i+1)%n]-turns[i];if(w<0)w+=2*PI;d-=2*PI*Math.floor(d/(2*PI));if(d<=w)return i}return 0}
 const plane=(A,B,C,u,v)=>{const x1=B.x-A.x,z1=B.z-A.z,x2=C.x-A.x,z2=C.z-A.z,d=x1*z2-x2*z1,p=((u-A.x)*z2-(v-A.z)*x2)/d,q=((v-A.z)*x1-(u-A.x)*z1)/d;return A.y+p*(B.y-A.y)+q*(C.y-A.y)}
 const face=(top,out,inner,side)=>(u,v)=>{const i=slice(u,v),j=(i+1)%n,a=plane(top,inner[i],inner[j],u,v),b=plane(inner[i],out[i],out[j],u,v),A=inner[i],B=inner[j];return (B.x-A.x)*(v-A.z)-(B.z-A.z)*(u-A.x)>=0?a:side*max(side*a,side*b)}
 // Each side once as a line of length one: asked for thousands of times.
 const side=new Float64Array(n*3);for(let i=0;i<n;i++){const a=edge[i],b=edge[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;side.set([x,z,x*a[1]-z*a[0]],i*3)}
 return {seed,verts,tri,edge,rows,ring,y0,y1,box,size,mass,mid,span:hypot(size.x,size.z)/2,thick:size.y,
  under:face(foot,rows[1],rows[0],1),over:face(head,rows[2],rows[3],-1),
  inside(u,v,room=0){for(let i=0;i<side.length;i+=3)if(side[i]*v-side[i+1]*u-side[i+2]<room)return false;return true}}
}

// ── What it rests on ─────────────────────────────────────────────────────
// Points where the two surfaces could meet, as [u,v,d]: d is how high the
// stone would have to stand for the bed to touch it there. Only the corners of
// the hull over all of these can ever carry anything.
const STEP=.013
export function touch(s,x,z,yaw,height,shrink=.002){
 const c=cos(yaw),n=sin(yaw),list=[]
 const put=(a,b)=>{const u=a*c+b*n,v=-a*n+b*c,h=height(x+u,z+v);if(h>-5)list.push([u,v,h-s.under(a,b)])}
 const {min:lo,max:hi}=s.box
 for(let a=lo.x;a<=hi.x;a+=STEP)for(let b=lo.z;b<=hi.z;b+=STEP)if(s.inside(a,b,shrink))put(a,b)
 for(const p of s.verts)if(p.y<0&&s.inside(p.x*.985,p.z*.985,0))put(p.x*.985,p.z*.985)
 return list
}
// The plane h+a*u+b*v that lies on these points and carries a weight at (p,q):
// the lowest one there that no point sticks through. Found by going from three
// carrying points to a better three until none is better.
export function rest(list,p=0,q=0){
 if(list.length<3)return null
 // Start on the highest point and swing down.
 let best=null
 const solve=(A,B,C)=>{const x1=B[0]-A[0],y1=B[1]-A[1],x2=C[0]-A[0],y2=C[1]-A[1],d=x1*y2-x2*y1;if(abs(d)<1e-7)return null;const h1=B[2]-A[2],h2=C[2]-A[2],a=(h1*y2-h2*y1)/d,b=(x1*h2-x2*h1)/d;return {a,b,h:A[2]-a*A[0]-b*A[1],on:[A,B,C]}}
 // A far away floor under everything keeps the search inside.
 const far=[[9,0,-50],[-9,9,-50],[-9,-9,-50]]
 let now=solve(...far)
 for(let turn=0;turn<60;turn++){
  let worst=null,most=1e-6
  for(const o of list){const over=o[2]-(now.h+now.a*o[0]+now.b*o[1]);if(over>most){most=over;worst=o}}
  if(!worst){best=now;break}
  // The new point replaces the one that leaves the weight inside the three.
  let next=null
  for(let i=0;i<3;i++){const on=[...now.on];on[i]=worst;if(holds(on,p,q)){const k=solve(...on);if(k&&(!next||k.h+k.a*p+k.b*q>next.h+next.a*p+next.b*q))next=k}}
  if(!next)return null
  now=next
 }
 if(!best)return null
 best.fast=best.on.every(o=>o[2]>-5)
 return best
}
const holds=([A,B,C],p,q)=>{const s=(P,Q)=>(Q[0]-P[0])*(q-P[1])-(Q[1]-P[1])*(p-P[0]),a=s(A,B),b=s(B,C),c=s(C,A);return a>=-1e-9&&b>=-1e-9&&c>=-1e-9||a<=1e-9&&b<=1e-9&&c<=1e-9}

// Lean on every corner in turn, as hard as one leans on a thing of that size.
// How far does the worst one give? The weight of the stone holds against the
// hand, so a heavy one is the calmer one.
export const palmOf=s=>min(150,48+7*s.mass)
const partOf=s=>{const f=palmOf(s);return .86*f/(f+s.mass*9.81)}
export function rocks(s,yaw,list,still=rest(list)){
 // far: how steep it stands at most while somebody leans.
 if(!still?.fast)return {give:1,at:null,still,far:1}
 const c=cos(yaw),n=sin(yaw),part=partOf(s);let give=0,at=null,far=0
 for(const [a,b] of s.edge){
  const u=(a*c+b*n)*part,v=(-a*n+b*c)*part,k=rest(list,u,v)
  const x=a*c+b*n,y=-a*n+b*c,d=k?.fast?still.h+still.a*x+still.b*y-(k.h+k.a*x+k.b*y):.2
  if(d>give){give=d;at=[x,y]}
  if(k?.fast)far=max(far,hypot(k.a,k.b))
 }
 return {give,at,still,far}
}

// ── How it comes to lie ──────────────────────────────────────────────────
// A plate that moves up, down and tips, on hard points, in steps of half a
// millisecond. hands and palms push on it as forces, the bed pushes back. Each
// time a point meets the bed it tells how fast, and that is the sound.
const TICK=.0005,G=9.81
// Earth and crumbs lie between the stones. The last two millimetres go soft.
export const GRIT=.0024
export function bedded(s,x,z,yaw,height,pads=[]){
 const list=[...touch(s,x,z,yaw,height),...pads],still=rest(list),c=cos(yaw),n=sin(yaw)
 // Points that can ever carry: those of the hull over all of them.
 const hard=new Set();for(const far of [.25,.6,1,1.6,3])for(let i=0;i<14;i++){const a=i/14*2*PI+far,k=rest(list,cos(a)*s.span*far,sin(a)*s.span*far);if(k)for(const o of k.on)if(o[2]>-5)hard.add(o)}
 if(still)for(const o of still.on)if(o[2]>-5)hard.add(o)
 // How its weight is spread, a hand's breadth is a hand's breadth.
 let uu=0,vv=0,uv=0,m=0
 for(let i=0;i<19;i++)for(let j=0;j<19;j++){const p=lerp(s.box.min.x,s.box.max.x,i/18),q=lerp(s.box.min.z,s.box.max.z,j/18);if(!s.inside(p,q))continue;const u=p*c+q*n,v=-p*n+q*c;uu+=u*u;vv+=v*v;uv+=u*v;m++}
 uu=uu/m+s.thick**2/12;vv=vv/m+s.thick**2/12;uv/=m;const det=uu*vv-uv*uv,A=vv/det,B=-uv/det,C=uu/det
 const pts=[...hard].map(o=>({u:o[0],v:o[1],d:o[2],p:0,open:0,m:1/(1+A*o[0]*o[0]+2*B*o[0]*o[1]+C*o[1]*o[1])})),soft=list.filter((_,i)=>i%5===0),near=soft.length/list.length
 const me={s,x,z,yaw,list,pts,still,h:0,a:0,b:0,vh:0,va:0,vb:0,force:[],knocks:[],age:0,calm:0,spread:0,
  at(u,v){return me.h+me.a*u+me.b*v},speed(u,v){return me.vh+me.va*u+me.vb*v},
  gap(u,v){let g=9;for(const o of list){const d=hypot(o[0]-u,o[1]-v);if(d<.05)g=min(g,me.at(o[0],o[1])-o[2])}return g},
  to(k){me.h=k.h;me.a=k.a;me.b=k.b;me.vh=me.va=me.vb=0;for(const o of pts)o.open=max(0,me.at(o.u,o.v)-o.d-2.5e-4);return me},
  low(){let g=9;for(const o of pts)g=min(g,me.at(o.u,o.v)-o.d);return g},
  // Which corner stands highest, and how high, as it lies now.
  high(){let g=0,at=null;for(const [a,b] of s.edge){const u=(a*c+b*n)*.9,v=(-a*n+b*c)*.9,d=me.gap(u,v);if(d<1&&d>g){g=d;at=[u,v]}}return {g,at}},
  push(u,v,f){me.vh+=f/s.mass*TICK;const p=f/s.mass*TICK;me.va+=(A*u+B*v)*p;me.vb+=(B*u+C*v)*p},
  // drive runs before each small step and may push. Returns the knocks.
  run(dt,drive){
   const out=me.knocks;out.length=0
   for(let t=dt;t>1e-7;t-=TICK){
    me.age+=TICK;drive?.(me,TICK);me.vh-=G*TICK;me.va*=1-2.2*TICK;me.vb*=1-2.2*TICK
    let bite=0
    // Grit: many points close together take the speed out of it.
    for(const o of soft){const g=me.at(o[0],o[1])-o[2];if(g<GRIT){const w=1-max(0,g)/GRIT,v=me.speed(o[0],o[1]);bite+=w;if(v<0){const p=min(.5,95*TICK*w/soft.length*9)*-v/ (1+A*o[0]*o[0]+2*B*o[0]*o[1]+C*o[1]*o[1])*.6;me.vh+=p;me.va+=(A*o[0]+B*o[1])*p;me.vb+=(B*o[0]+C*o[1])*p}}}
    me.spread=bite/soft.length
    for(const o of pts){o.g=me.at(o.u,o.v)-o.d;o.v0=me.speed(o.u,o.v);o.p=0;o.want=o.g>0?-o.g/TICK:min(.03,max(0,-o.g-5e-5)*20);if(o.g<2e-4&&o.v0<-.10&&o.open)o.want=-o.v0*.16;o.open=max(o.open,o.g>2.5e-4?o.g:0)}
    for(let k=0;k<12;k++)for(const o of pts){
     if(o.g>.004)continue
     const p=max(-o.p,(o.want-me.speed(o.u,o.v))*o.m);if(!p)continue
     o.p+=p;me.vh+=p;me.va+=(A*o.u+B*o.v)*p;me.vb+=(B*o.u+C*o.v)*p
    }
    me.h+=me.vh*TICK;me.a+=me.va*TICK;me.b+=me.vb*TICK
    for(const o of pts){
     // It has to have stood off a hair's breadth before it can knock again.
     if(o.p>0){if(o.open&&o.v0<-.03)out.push({u:o.u,v:o.v,speed:-o.v0,push:o.p*s.mass,spread:me.spread,t:dt-t});o.open=0}
    }
    const e=me.vh**2+uu*me.va**2+vv*me.vb**2;me.calm=e<2.5e-5?me.calm+TICK:0
   }
   return out
  }
 }
 return me
}

// ── Sound ────────────────────────────────────────────────────────────────
// Free, a plate rings, a heavy one lower. The more of it
// lies on something, the less it can. So the same blow is a clack or a thud.
export const say={tone,breath,sound,friction,heard}
const rnd=(a,b)=>a+Math.random()*(b-a)
// One hears how heavy it is.
export const pitch=s=>clamp(1500*(9/max(.5,s.mass))**.45,620,1800)
export function clack(s,speed,free=1,pan=0){
 const v=clamp(speed*1.7,0,1)**.8;if(v<.035)return 0
 const hz=pitch(s)*rnd(.985,1.015),low=150*(13/max(3,s.mass))**.33,f=clamp(free,0,1)
 say.heard('clack')
 say.breath(rnd(4300,6100),.17*v*(.4+.6*f),.010,0,.8,pan)
 say.breath(rnd(1100,1700),.20*v,.030+.012*f,0,1,pan)
 say.tone(hz,.105*v*f,(.040+.055*f)*rnd(.9,1.1),0,hz*.985,pan,.0012)
 say.tone(hz*(1.83+.07*(s.seed%5)),.066*v*f,.034+.02*f,0,hz*1.8,pan,.0012)
 say.tone(hz*2.76,.034*v*v*f,.022,0,hz*2.7,pan,.001)
 say.tone(low,.17*v*(1.15-.5*f),.075,0,low*.72,pan,.002)
 if(v>.16)say.sound('schist',.62*v*(.35+.65*f),{width:clamp(max(s.size.x,s.size.z),.2,.5),pan})
 return v
}
// A stone that gives nowhere. Earth and weight, no ring at all.
export function thud(s,force,pan=0){
 const v=clamp(force,0,1);if(v<.04)return 0
 const low=clamp(108*(13/max(3,s.mass))**.28,82,150)*rnd(.96,1.04)
 say.heard('thud')
 say.tone(low,.34*v,.15,0,low*.58,pan,.004)
 say.tone(low*2.3,.085*v,.07,0,low*1.5,pan,.004)
 // What is left of it on a small loudspeaker: a short, closed knock, as of a
 // fist on a full sack. It has a place and no note.
 const k=clamp(620*(9/max(3,s.mass))**.10,530,700)*rnd(.96,1.04),b=clamp(.92+.022*s.mass,1,1.5)
 say.tone(k,.150*v*b,.034,0,k*.80,pan,.0025);say.tone(k*1.43,.060*v*b,.022,0,k*1.1,pan,.002);say.breath(k*1.05,.46*v*b,.036,0,1.3,pan)
 say.breath(rnd(230,300),.42*v,.115,0,.8,pan)
 say.breath(rnd(520,720),.17*v,.055,.004,1,pan)
 for(let i=0;i<3;i++)say.breath(rnd(1500,2900),.022*v*rnd(.4,1),.02,rnd(.03,.13),1.8,pan+rnd(-.1,.1))
 return v
}

// ── Hands on a plate ─────────────────────────────────────────────────────
// Fingers a hand's breadth under its edge, the thumb against the front. Found once for every thickness by the
// same search that finds a hand on a mug.
const EDGE=new Map(),ONE=V(1,1,1),UP=V(0,1,0)
const OPEN=[-.16,.03,.02, -.15,.03,.02, -.15,.04,.02, -.13,.05,.03, 0,0,.9]
export const PALMS=Float32Array.from([...poses.flat,.12])
function edgeSolved(key){
 if(EDGE.has(key))return EDGE.get(key)
 const h=key*.012,c=[],d=.0045;for(let x=-.2;x<=0;x+=d)for(let z=-.16;z<=.16;z+=d)c.push(x,-h/2,z,x,h/2,z);for(let y=-h/2;y<=h/2;y+=d)for(let z=-.16;z<=.16;z+=d)c.push(0,y,z)
 // One way of holding for all of them, or the hand would jump between two: from
 // above the edge, because the shoulder is a good deal higher than the stone.
 const x=V(-.78,-.22,-.58).normalize(),y=V(0,-1,0).addScaledVector(x,x.y).normalize(),plan=[{x,y,z:V().crossVectors(x,y),rest:V(.09,-(.0166+h/2),-.004),kind:'edge',press:.012,start:[-.05,.02,0],open:OPEN,thumb:[[.55],[1.25]],lie:[.6,1.25]}]
 const r=solve({cloud:new Float32Array(c),q:new T.Quaternion(),at:V(),flip:1,plan}),g={p:r.p,q:r.q,a:r.a};EDGE.set(key,g);return g
}
const eg={m:new T.Matrix4(),a:new Float32Array(16)},ep=V(),eq=new T.Quaternion()
export function edgeGrip(h){
 const k=clamp(h/.012,3,11),i=min(10,floor(k)),f=k-i,A=edgeSolved(i),B=edgeSolved(i+1)
 eg.m.compose(ep.lerpVectors(A.p,B.p,f),eq.slerpQuaternions(A.q,B.q,f),ONE);for(let j=0;j<16;j++)eg.a[j]=lerp(A.a[j],B.a[j],f);return eg
}
const fx=V(),fy=V(),fz=V(),f1=new T.Matrix4()
// Where a hand sits on the outline, in the space of the stone. way is the
// direction from its middle, side 1 the right hand and -1 the left.
const rim={far:0,x:0,z:0}
function outline(s,way){
 const x=cos(way),z=sin(way);rim.far=.05;rim.x=x;rim.z=z
 for(let i=0,n=s.edge.length;i<n;i++){
  const [ax,az]=s.edge[i],[bx,bz]=s.edge[(i+1)%n],ex=bx-ax,ez=bz-az,d=x*ez-z*ex;if(abs(d)<1e-9)continue
  const t=(ax*ez-az*ex)/d,w=(ax*z-az*x)/d;if(t>0&&w>=-1e-6&&w<=1.000001&&t>rim.far){rim.far=t;const l=hypot(ex,ez);rim.x=ez/l;rim.z=-ex/l;if(rim.x*x+rim.z*z<0){rim.x=-rim.x;rim.z=-rim.z}}
 }
 return rim
}
export function grip(s,way,side,out,flip=1){
 // Over a corner a hand turns slowly: it looks at a stretch of the edge.
 let nx=0,nz=0;for(let i=-6;i<=6;i++){const o=outline(s,way+i*.075),w=7-abs(i);nx+=o.x*w;nz+=o.z*w}
 const x=cos(way),z=sin(way),far=outline(s,way).far,l=hypot(nx,nz)||1
 fx.set(nx/l+x*.6,0,nz/l+z*.6).normalize();const q=1-.035/far,lo=s.under(x*far*q,z*far*q),hi=s.over(x*far*q,z*far*q),g=edgeGrip(hi-lo)
 fz.crossVectors(fx,UP).multiplyScalar(side*flip);out.m.makeBasis(fx,fy.set(0,flip,0),fz).setPosition(x*far,(lo+hi)/2,z*far).multiply(g.m);out.a=g.a
 ;(out.n??=V()).copy(fx);return out
}
// A flat palm on a surface, fingers running away from the body.
export function palm(point,normal,ahead,side,out){
 fy.copy(normal);fx.copy(ahead).addScaledVector(fy,-ahead.dot(fy)).normalize();fz.crossVectors(fx,fy).multiplyScalar(side)
 out.m.makeBasis(fx,fy,fz).setPosition(fz.x*0+point.x+fy.x*.0165-fx.x*.07,point.y+fy.y*.0165-fx.y*.07,point.z+fy.z*.0165-fx.z*.07);out.a=PALMS;return out
}


// ── The work ─────────────────────────────────────────────────────────────
// A long wall with holes in it. Before each hole lies what fell out of it. Lay
// it in again: the hole closes, the slabs go on top, and the next hole can be
// seen from there. Everything the hands do follows from two presses, one on a
// stone and one on a place.
const q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),v0=V(),v1=V(),v2=V(),m0=new T.Matrix4(),m1=new T.Matrix4(),bead=new Float32Array(BEADS*4)
const near=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),square=a=>Math.round(a/(PI/2))*PI/2
// Turned round the plumb line first, then leaning by its two slopes.
const lie=(yaw,a,b,out)=>out.setFromUnitVectors(UP,v0.set(-a,1,-b).normalize()).multiply(q0.setFromAxisAngle(UP,yaw))
// What gives less than this is quiet. What gives more than SWAY goes over. A
// crooked one stays where it is: whoever goes on above it will see.
export const QUIET=.0042,SWAY=.045,STEEP=.30
export const SPAN=2.5,CAP=.050
// Leaves of the courses that stand, of those that fell out, and how wide each
// of these is open. off: how far beside the middle. The first one is small.
const HOLES=[
 {base:[3,3,2,3],gone:[2,3,2],wide:[.52,.72,.90],cap:1.04},
 {base:[3,3,2],gone:[3,2,3,2],wide:[.46,.66,.86,1.02],off:[.24,.16,.08,0],cap:1.16},
 {base:[3,3,3,2],gone:[3,2,2],wide:[1.06,1.20,1.30],cap:1.40}]
// From there on each one has fallen out in its own way, and no two that follow
// each other in the same: a wedge, a narrow shaft, one that leans, a low wide
// one, stairs, and one with a piece left standing in it.
const WAYS=[
 r=>({w:.42+.3*r(),more:.08+.2*r()}),
 r=>({base:[3,2],w:.44+.08*r(),more:.02+.04*r()}),
 r=>({w:.60+.12*r(),more:.02,lean:.09+.04*r()}),
 r=>({base:[3,3,3,2],w:1.10+.15*r(),more:.05+.06*r()}),
 r=>({w:.44+.1*r(),more:.17+.04*r(),stair:1}),
 r=>({base:[3,3,2],w:1.16+.06*r(),more:.03,left:.26+.05*r()})]
function hole(i,r){
 if(i<HOLES.length)return HOLES[i]
 const {base=r()<.4?[3,3,2]:[3,3],w,more,lean=0,stair=0,left:keep=0}=WAYS[[1,2,0,5,3,4][(i-HOLES.length)%6]](r),side=r()<.5?-1:1,gone=[],wide=[],off=[],stay=[]
 let left=18-base.reduce((a,b)=>a+b)
 // Thin ones or thick ones: some walls are laid of slates, some of blocks.
 const thick=.2+.6*r();for(let k=0;left>0;k++){const u=left===3||left===2?left:left===4?2:r()<thick?3:2;gone.push(u);left-=u;wide.push(min(1.34,w+more*k*(.8+.4*r())))}
 const n=gone.length;for(let k=0;k<n;k++){off.push(side*(lean*(k-(n-1)/2)+(stair?(wide[k]-wide[n-1])/2:0))+(lean||stair?0:(r()-.5)*.12));stay.push(keep&&k<n-2?keep+(.08*k):0)}
 return {base,gone,wide,off,stay,cap:min(1.44,wide[n-1]+.06)}
}
// Where the heap, the slabs and the splinters lie, seen from the middle of a hole.
const SPOT={z:.62,w:.68,d:.17,caps:{x:-.97,z:.56},tray:{x:.94,z:.52}}
export function bed(game,{wall={z:0,deep:.33},spot:where=()=>SPOT,chips:bits=20,seed=3,start=0}){
 const {scene,camera,loose}=game,stones=[],live=new Set(),group=new T.Group(),bays=[];group.name='Bed';scene.add(group)
 const skin=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.96,flatShading:true}),dark=new T.MeshStandardMaterial({color:0x141414,roughness:1})
 let serial=0,bay=null,laid=[]
 function mesh(s,tone){
  const g=new T.BufferGeometry(),p=new Float32Array(s.tri.length*3),c=new Float32Array(s.tri.length*3),k=dice(s.seed*31+7)
  for(let i=0;i<s.tri.length;i++){s.tri[i].toArray(p,3*i);if(i%3===0){const t=tone*(.93+.14*k());c.fill(t,3*i,3*i+9)}}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals()
  const o=new T.Mesh(g,skin);o.castShadow=o.receiveShadow=true;return o
 }
 function make(s,tone){
  const o={id:++serial,s,mesh:mesh(s,tone),where:'air',x:0,z:0,yaw:0,k:{h:0,a:0,b:0},bed:null,quiet:false,by:null,on:null,pad:[],body:null,tone};o.mesh.userData.stone=o
  group.add(o.mesh);stones.push(o);return o
 }
 // sag: how far the arms give under it. The frame is where the hands are, the
 // stone may roll over in it.
 const side=V()
 const show=(o,sag=0)=>{
  const q=o.mesh.quaternion,e=o.sway;o.mesh.position.set(o.x,o.k.h+sag+(e?e.h:0),o.z);lie(o.yaw,o.k.a+(e?e.a:0),o.k.b+(e?e.b:0),q)
  // What is left of the way it lay in the heap goes while it is lifted.
  if(o.skew>0)q.premultiply(q0.identity().slerp(o.askew,smoothstep(o.skew,0,1)))
  o.mesh.updateMatrixWorld();(o.frame??=new T.Matrix4()).copy(o.mesh.matrixWorld)
  if(o.roll){q.setFromUnitVectors(UP,v0.set(-o.k.a,1,-o.k.b).normalize()).multiply(q0.setFromAxisAngle(side.set(cos(game.yaw),0,-sin(game.yaw)),o.roll)).multiply(q0.setFromAxisAngle(UP,o.yaw));o.mesh.updateMatrixWorld()}
 }
 const pan=x=>clamp((x-camera.position.x)*.55,-.6,.6)

 // ── The top of what is laid ──────────────────────────────────────────
 let owner=null
 // not: a stone that is left out, or it and all that lies on it. beside: what
 // stands at its sides and is never under it.
 function near2(x,far,not=null,beside=null){
  const l=[];for(const o of laid)if(o!==not&&!not?.pile?.has(o)&&!beside?.has(o)&&abs(o.x-x)<o.s.span+far){if(o.yc!==o.yaw){o.yc=o.yaw;o.cy=cos(o.yaw);o.sy=sin(o.yaw)}l.push(o)}
  return (X,Z)=>{
   let h=-9;owner=null
   for(const o of l){
    const u=X-o.x,v=Z-o.z,S=o.s;if(u*u+v*v>S.span*S.span)continue
    const c=o.cy,n=o.sy,p=u*c-v*n,q=u*n+v*c;if(!S.inside(p,q))continue
    const y=o.k.h+o.k.a*u+o.k.b*v+S.over(p,q);if(y>h){h=y;owner=o}
   }
   return h
  }
 }
 const height=(X,Z,not=null)=>near2(X,0,not)(X,Z)
 // A wall is not hollow. What is left open between two stones is filled with
 // crumbs as one goes on, nearly up to their tops. A joint as wide as a hand is
 // no pit for the next stone, it only lets it down a little. The same behind a
 // stone that does not reach through the wall: it stands flush with the front,
 // and rubble carries what comes on top of it.
 // Where one has gone over twice more of it lies: nobody shall despair of one
 // place.
 const FILL=.0032,CX=.015,CZ=.03,went=[],over2=x=>went.reduce((n,v)=>n+(abs(v-x)<.13),0)
 function filled(x,far,not=null,beside=null,lid=9){
  const D=near2(x,far,not,beside),H=beside?near2(x,far+.09,not):D,x0=x-far-.02,n=Math.ceil((2*far+.04)/CX)+1,w=4+3*min(2,(not?.more??over2(x))>>1),m=11,tops=[],g=[],b=[]
  const topOf=j=>{if(tops[j])return tops[j];const z=wall.z+(j-5)*CZ,top=new Float32Array(n+2*w);for(let i=0;i<n+2*w;i++)top[i]=H(x0+(i-w)*CX,z);return tops[j]=top}
  const row=j=>{if(g[j])return g[j];const top=topOf(j),out=new Float32Array(n);for(let i=0;i<n;i++){let a=-9,b=-9;for(let k=0;k<=w;k++){a=max(a,top[i+w-k]);b=max(b,top[i+w+k])}out[i]=min(a,b)-FILL}return g[j]=out}
  const back=j=>{if(b[j])return b[j];const out=new Float32Array(n).fill(-9);if(j<m-1){const f=row(j+1),t=topOf(j+1),far=back(j+1);for(let i=0;i<n;i++){const v=max(f[i],t[i+w]-FILL);out[i]=v>lid?far[i]:max(v,far[i])}}return b[j]=out}
  return (X,Z)=>{const h=D(X,Z),j=Math.round((Z-wall.z)/CZ)+5,i=Math.round((X-x0)/CX);if(j<0||j>=m||i<0||i>=n)return h;const f=max(row(j)[i]>lid?-9:row(j)[i],back(j)[i]);return max(h,f)}
 }
 // Which of the stones below come near enough to carry it.
 const carriers=o=>{const on=new Set(),k=o.k,H=near2(o.x,o.s.span,o,o.beside),l=touch(o.s,o.x,o.z,o.yaw,H),n=l.length;for(let i=0;i<n;i+=2){const [u,v,d]=l[i];if(k.h+k.a*u+k.b*v-d<.03){H(o.x+u,o.z+v);if(owner)on.add(owner)}}return on}
 const corners=(s,x,z,yaw)=>{const c=cos(yaw),n=sin(yaw);return s.edge.map(([a,b])=>[x+a*c+b*n,z-a*n+b*c])}
 const reachOf=(s,yaw)=>{const l=corners(s,0,0,yaw);let x0=9,x1=-9,z0=9,z1=-9;for(const [x,z] of l){x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}return {x0,x1,z0,z1,x:x1-x0,z:z1-z0}}
 // Left and right end of an outline in one row across it.
 function ends(list,z){let lo=9,hi=-9;for(let i=0,n=list.length;i<n;i++){const a=list[i],b=list[(i+1)%n];if(a[1]<=z!==b[1]<=z){const x=a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);lo=min(lo,x);hi=max(hi,x)}}return hi<lo?null:[lo,hi]}
 // Slide it along the wall until it stands beside its neighbours. What stands
 // half a leaf higher than the bed is a neighbour, the rest is the bed. A stone
 // that is too long for the hole below the hand comes to lie across it.
 const JOINT=.004
 function clear(s,x,z,yaw,not=null,H=near2(x,s.span+.1,not)){
  const w=reachOf(s,yaw),front=(wall.deep-w.z)/2;z=wall.z+clamp(z-wall.z,max(-max(.012,front),front-.030),max(.012,front+.006))
  // What is meant is the course below the hand, not the joint it points into.
  const start=x,by=laid.filter(o=>o!==not&&!not?.pile?.has(o)&&abs(o.x-x)<o.s.span+s.span+.1),topOf=o=>o.k.h+o.s.thick/2;let floor=[-.06,-.03,0,.03,.06].map(d=>H(clamp(x+d,bay.x0+.02,bay.x1-.02),z)).sort((a,b)=>a-b)[2],tight=null
  for(let level=0;level<5;level++){
   x=start;tight=null;let next=9
   for(let turn=0;turn<6;turn++){
    const me=corners(s,x,z,yaw);let push=0,back=0,left=null,right=null
    for(const o of by){
     if(topOf(o)<floor+LEAF*.55)continue
     const he=o.out??=corners(o.s,o.x,o.z,o.yaw)
     for(let i=0;i<9;i++){const row=z-.16+.04*i,a=ends(me,row),b=ends(he,row);if(!a||!b||a[1]<b[0]-JOINT||a[0]>b[1]+JOINT)continue
      if(o.x<x){const d=b[1]+JOINT-a[0];if(d>push){push=d;left=o}}else{const d=b[0]-JOINT-a[1];if(d<back){back=d;right=o}}}
    }
    if(!push&&!back)break
    if(left)next=min(next,topOf(left));if(right)next=min(next,topOf(right))
    // A finger's breadth too long still goes in with a push.
    if(push&&back){if(push-back>.018)tight=push>-back?left:right;x+=(push+back)/2;break}
    x+=push+back;if(turn===5)tight=left||right
   }
   if(!tight&&abs(x-start)>.12)tight=by[0]
   // A narrow gap beside it: the hand pushes it against its neighbour, or into
   // the middle when both are near.
   if(!tight){
    const me=corners(s,x,z,yaw);let l=9,r=9
    for(const o of by){if(topOf(o)<floor+LEAF*.55)continue;const he=o.out;for(let i=0;i<9;i++){const row=z-.16+.04*i,a=ends(me,row),b=ends(he,row);if(!a||!b)continue;if(o.x<x)l=min(l,a[0]-b[1]-JOINT);else r=min(r,b[0]-a[1]-JOINT)}}
    if(l+r<.07)x+=(r-l)/2;else if(min(l,r)<.055)x+=l<r?-l:r
   }
   if(!tight||next>8)break
   floor=max(floor+.004,next)
  }
  return {x,z,tight,floor,lid:floor+LEAF*.4,beside:new Set(by.filter(o=>topOf(o)>=floor+LEAF*.55))}
 }
 function place(s,x,z,yaw,not=null){
  const p=clear(s,x,z,yaw,not),H=filled(p.x,s.span+.02,not,p.beside,p.lid),list=touch(s,p.x,p.z,yaw,H),still=rest(list),slope=still?hypot(still.a,still.b):1
  return {...p,yaw,list,still,why:p.tight?'tight':!still?.fast||slope>STEEP?'steep':'',ok:!p.tight&&!!still?.fast&&slope<=STEEP}
 }

 // ── What stands, and what fell out ───────────────────────────────────
 // The courses that stand were laid long ago and lie level. Nobody asks how.
 function course(x0,x1,low,level,r,cap){
  let x=x0
  while(x1-x>.12){
   let long=(cap?.36:.24)+.2*r();const left=x1-x-JOINT*1.5;if(left-long<.2)long=left>.52?left*(.45+.1*r()):left
   const s=shape(1000+serial+seed*70,{long,deep:cap?.375:wall.deep*(.94+.08*r()),thick:level-low}),o=make(s,.15+.12*r());o.x=x+long/2+JOINT*.75;o.z=wall.z+(r()-.5)*.012;o.yaw=o.turn=floor(r()*2)*PI
   o.k={h:level-(s.box.max.y+s.y1)/2,a:0,b:0};o.where='wall';o.by='found';o.quiet=true;o.give=0;o.on=new Set();o.bay=bay;laid.push(o);show(o);solid(o);x+=long+JOINT*.75
  }
 }
 function solid(o){o.out=null;loose.fix(o,o.s.verts,v1.set(o.x,o.k.h,o.z),lie(o.yaw,o.k.a,o.k.b,q1))}
 // Cut a length into stones that a pair of hands can lift.
 function cut(w,r,most){const n=max(1,Math.round(w/(most*.86)));const l=Array.from({length:n},()=>.8+.4*r()),k=l.reduce((a,b)=>a+b);return l.map(v=>(w-.007*n-.010)*v/k)}
 // One of three has a bad face, one of twenty has two.
 function faces(r){const bad=()=>r()<.7?{b:.006+.006*r()}:{t:.0035+.003*r()},a=r(),o={},put=(k,f)=>{if(f.b)o[k?'high':'low']=f.b;else o['twist'+k]=f.t};if(a<.34)put(a<.17?0:1,bad());else if(a<.39){put(0,bad());put(1,bad())}return o}
 function* raise(i){
  const r=dice(seed*977+i*131+5),plan=hole(i,r),x=i*SPAN,w=where(),me={i,x,spot:{x,z:w.z,w:w.w,d:w.d,caps:{x:x+w.caps.x,z:w.caps.z},tray:{x:x+w.tray.x,z:w.tray.z}},still:[],x0:x-SPAN/2,x1:x+SPAN/2,laid:[],gone:[],heap:[],chips:[],done:false,plan}
  for(let k=0;k<4;k++)r();bays[i]=me
  let level=0,n=0;const all=[...plan.base.map(u=>({u})),...plan.gone.map((u,k)=>({u,w:plan.wide[k],off:plan.off?.[k],stay:plan.stay?.[k]})),{cap:true,w:plan.cap,off:plan.off?.at(-1)}]
  for(const c of all){
   // Neighbouring pieces of wall take hold of each other.
   const j=(n%2?.11:-.11)*(c.cap?.3:1),x0=me.x0+(i?j:0),x1=me.x1+j,low=level,was=bay,had=laid;level+=c.cap?CAP:c.u*LEAF;bay=me;laid=me.laid
   if(c.w){
    // One gap, or two with a piece between them that stayed.
    const mid=x+(c.off??(r()-.5)*.12),e=[x0,mid-c.w/2,mid+c.w/2,x1];if(c.stay)e.splice(2,0,mid-c.stay/2,mid+c.stay/2)
    const runs=[];for(let q=0;q<e.length;q+=2){const k=laid.length;course(e[q],e[q+1],low,level,r,c.cap);const l=laid.slice(k).flatMap(o=>corners(o.s,o.x,o.z,o.yaw).map(p=>p[0]));runs.push([min(...l),max(...l)])}
    for(let q=0;q<runs.length;q++){if(q)me.gone.push({a:runs[q-1][1],b:runs[q][0],low,level,u:c.u,cap:!!c.cap});core(me,q?runs[q][0]+.05:x0,q<runs.length-1?runs[q][1]-.05:x1,low,level)}
   }else{course(x0,x1,low,level,r);core(me,x0,x1,low,level);me.base=level}
   if(was){bay=was;laid=had}n++;yield
  }
  me.top=level
  // What fell out: the hole itself, cut into stones, and a few from elsewhere.
  const fell=[];for(const g of me.gone){
   const w=g.b-g.a;if(g.cap){for(const long of cut(w,r,.46))fell.push({long,deep:.35+.02*r(),thick:CAP-.002,cap:true});for(const long of [.12,.17,.24])fell.push({long:long+.02*r(),deep:.35,thick:CAP-.002,cap:true});continue}
   for(const long of cut(w,r,.36)){const deep=.285+.045*r(),two=g.u===3&&long>.24&&r()<.3?[1,2]:[g.u];for(const u of two)fell.push({long,deep,thick:u*LEAF-.002,...faces(r)})}
   fell.push({long:.15+.13*r(),deep:.28+.05*r(),thick:g.u*LEAF-.002,...faces(r)})
  }
  for(let k=0;k<5-clamp(fell.length-20,0,3);k++)fell.push({long:[.105,.12,.145,.18,.21][k]+.015*r(),deep:.28+.05*r(),thick:[2,3,2,2,1][k]*LEAF-.002,...faces(r)})
  // Thick ones below, thin ones above, and otherwise as it comes.
  me.fell=fell;for(const f of fell)f.key=r()-f.thick*4;fell.sort((a,b)=>a.key-b.key)
  yield;tip(me,fell.filter(f=>!f.cap),r,fell.filter(f=>f.cap));yield
  splinters(me,r)
  return me
 }
 // The dark inside a wall, seen only through its joints.
 function core(me,x0,x1,y0,y1){if(x1-x0<.1)return;const m=new T.Mesh(new T.BoxGeometry(x1-x0-.08,y1-y0,wall.deep*.42),dark);m.position.set((x0+x1)/2,(y0+y1)/2-.022,wall.z-.02);group.add(m);me.still.push(m)}
 // The lowest place that is still open, as an eye sees it from the front:
 // what is narrower than wide is a joint and is bridged.
 function open(wide=.13,dip=.028){
  const w=Math.round(wide*50)
  const a=min(...bay.gone.map(g=>g.a))-.10,b=max(...bay.gone.map(g=>g.b))+.10,n=Math.round((b-a)/.01),H=near2((a+b)/2,(b-a)/2),y=[],up=[],l=[]
  for(let i=0;i<=n;i++)y.push(max(H(a+i*.01,wall.z),H(a+i*.01,wall.z+.07),H(a+i*.01,wall.z-.07)))
  for(let i=0;i<=n;i++){let h=-9;for(let j=max(0,i-w);j<=min(n,i+w);j++)h=max(h,y[j]);up.push(h)}
  for(let i=0;i<=n;i++){let h=9;for(let j=max(0,i-w);j<=min(n,i+w);j++)h=min(h,up[j]);l.push(h)}
  let best=null,run=null;const low=bay.top-dip;for(let i=0;i<=n;i++){const h=l[i];if(h>=low){run=null;continue}if(!run||abs(h-run.y)>LEAF*.5){run={a:a+i*.01,b:a+i*.01,y:h};if(!best||h<best.y-.004)best=run}else run.b=a+i*.01;if(run.y<best.y-.004||run!==best&&abs(run.y-best.y)<=.004&&run.b-run.a>best.b-best.a)best=run}
  if(!best)return null
  const at=x=>max(H(x,wall.z),H(x,wall.z+.06)),L=at(best.a-.03),R=at(best.b+.03);return {a:best.a-.005,b:best.b+.005,x:(best.a+best.b)/2,y:best.y,left:L-best.y,right:R-best.y,room:bay.top-best.y}
 }
 const EPS=1e-4
 // It is closed when an eye finds no open place at the height of the slabs, or
 // when nothing that is left could go into it. A dip in the crown that is less
 // deep than a slab, or no wider than a hand is long, is nothing to fill.
 const closed=()=>{
  const p=open(.14,.075)||open(.20,.044);if(!p)return true
  const w=p.b-p.a+.012;return !stones.some(o=>o.where==='heap'&&o.bay===bay&&(o.s.size.x<w&&o.s.size.z<.42||o.s.size.z<w&&o.s.size.x<.42)&&o.s.thick<p.room+.045)
 }
 // The heap. Thick ones came down first. Let go a hand above each other, and
 // left until they lie. The long flat ones for the top are stacked beside it.
 function tip(me,list,r,caps){
  const h=me.spot,put=(f,x,y,z,e)=>{
   const o=make(shape(1+serial+seed*400,f),.17+.14*r())
   o.where='heap';o.cap=false;o.bay=me;me.heap.push(o)
   const {position,quaternion}=o.mesh
   quaternion.setFromEuler(e)
   // The lowest corner of a tilted slab can be below the floor even when
   // its centre clears it. Give the whole hull room to fall under gravity.
   for(const v of o.s.verts)y=max(y,.003-v0.copy(v).applyQuaternion(quaternion).y)
   position.set(x,y,z);loose.free(o,o.s.verts,o.s.mass,position,quaternion)
  }
  list.forEach((f,i)=>{const n=h.w>.5?6:3,k=i%n,j=i/n|0;put(f,h.x+((k+.5+(j%2?.25:-.25))/n*2-1)*h.w*.92+(r()-.5)*.04,.08+.12*j+.02*k,h.z+((i+j)%2?1:-1)*h.d*.55+(r()-.5)*.05,new T.Euler((r()<.5?0:PI)+(r()-.5)*.8,r()*7,(r()-.5)*.8))})
  // The slabs were stacked by somebody: each one lies on the one below it, and
  // stays there until it is taken.
  const pile=[];for(const f of [...caps].sort((a,b)=>b.long-a.long)){
   const o=make(shape(1+serial+seed*400,f),.24+.14*r()),x=h.caps.x+(r()-.5)*.03,z=h.caps.z+(r()-.5)*.02,yaw=PI/2+(r()-.5)*.14
   const on=(X,Z)=>{let y=0;for(const p of pile){const u=X-p.x,v=Z-p.z,c=cos(p.yaw),n=sin(p.yaw),a=u*c-v*n,b=u*n+v*c;if(p.s.inside(a,b))y=max(y,p.k.h+p.k.a*u+p.k.b*v+p.s.over(a,b))}return y}
   const list=touch(o.s,x,z,yaw,on),k=rest(list);Object.assign(o,{where:'heap',cap:true,bay:me,x,z,yaw,k:k?.fast?{h:k.h,a:k.a,b:k.b}:{h:max(...list.map(l=>l[2])),a:0,b:0}});me.heap.push(o);pile.push(o);show(o);solid(o)
  }
 }
 // A flat box with splinters for the joints: thin at one end.
 function splinters(me,r){
  const t=me.spot.tray,box=(x,y,z,w,h,d,v)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:new T.Color(v,v,v),roughness:.95}));m.position.set(t.x+x,y,t.z+z);m.castShadow=m.receiveShadow=true;group.add(m);me.still.push(m)}
  box(0,.012,0,.25,.024,.21,.16);for(const [x,z,w,d] of [[-.125,0,.012,.21],[.125,0,.012,.21],[0,-.105,.26,.012],[0,.105,.26,.012]])box(x,.032,z,w,.064,d,.20)
  const e=[];for(const x of [-.131,.131])for(const y of [-.032,.032])for(const z of [-.111,.111])e.push(V(x,y,z));loose.fix({},e,V(t.x,.032,t.z),new T.Quaternion())
  for(let i=0;i<bits;i++){
   const w=.034+.02*r(),l=.062+.03*r(),th=.013+.009*r(),g=new T.BufferGeometry(),k=[[-l/2,0,-w*.35],[-l/2,0,w*.3],[l/2,-th/2,-w/2],[l/2,-th/2,w/2],[l/2,th/2,-w*.42],[l/2,th/2,w*.45]]
   const f=[0,2,3,0,3,1,0,4,2,1,3,5,2,4,5,2,5,3,0,1,5,0,5,4],p=[];for(let j=0;j<f.length;j+=3)p.push(...k[f[j]],...k[f[j+2]],...k[f[j+1]])
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.length).fill(.30+.10*r()),3));g.computeVertexNormals()
   const m=new T.Mesh(g,skin);m.castShadow=m.receiveShadow=true
   const n=i/8|0,o={chip:true,mesh:m,l,w,thick:th,t0:'c'+me.i+'.'+i,bay:me,where:'floor',home:V(t.x+.058*((i%4)-1.5)+.012*(r()-.5),.026+th/2+.015*n,t.z+.085*((i>>2)%2-.5)+.02*(r()-.5)),spin:r()*6}
   m.userData.stone=o;m.position.copy(o.home);m.rotation.set((r()-.5)*.3*n,o.spin,(r()-.5)*.3*n);group.add(m);me.chips.push(o);chips.push(o)
  }
 }
 const chips=[]
 function enter(me){if(me===bay)return;bay=me;laid=me.laid;bow.post.x=me.x}
 let growing=null
 const grow=i=>{if(!bays[i]&&!growing)growing=raise(i)}

 // ── Hands ────────────────────────────────────────────────────────────
 const want={right:null,left:null},R={m:new T.Matrix4(),key:'',time:.2},L={m:new T.Matrix4(),key:'',time:.2},gr={m:new T.Matrix4()},ahead=V(),fingers=[new Float32Array(16),new Float32Array(16)]
 const hold=[{side:1,way:.6,re:1,from:0,n:0},{side:-1,way:2.5,re:1,from:0,n:0}]
 // Seen from the middle of the stone, a hand likes to be on its own side and
 // a little towards the body.
 // front: at its near edge and no further out than the stone is wide, because
 // there are neighbours beside it.
 // On an outlying slab the far hand hooks round the nearer corner. A
 // square grip there would force the elbow outside the line of the arm.
 const likes=(side,front,o)=>{
  const across=o?.where==='heap'?smoothstep(side*(o.x-game.eye.x),.5,.98):0
  const angle=front?o?Math.atan2(o.s.size.z*.5,clamp(reachOf(o.s,o.yaw).x/2-.052,.046,.13)):.92:.62+.44*across
  return (side>0?0:PI)+side*angle-game.yaw
 }
 // held: the stone in the hands and what is being done with it. goal: the place
 // that was pressed. over: the place the pointer is above. errand: a stone that
 // one has to walk to first.
 let tick=1/60,held=null,chip=null,pace=1,last=-9,now=0,goal=null,over=null,press=null,dip=0,dipv=0,hum=null,line=null,feeling=null,errand=null,fresh=null,view=null
 // What this person has done with his own hands. Until then the hands show it.
 const knows={over:false,chip:false,shown:0,lent:0}
 const bow={at:V(),k:0,look:null,post:{x:0,back:0}}
 const drag=()=>hum??=say.friction('slate')
 const there=()=>game.there?.()??true
 const learn=n=>{pace=clamp(pace+n,1,1.25);last=now}

 function gripOn(o,dt,front=false){
  const s=o.s
  for(const h of hold){
   const t=likes(h.side,front,o)+o.yaw,off=turned(t-h.way),other=hold[h.side>0?1:0]
   // It holds on while the stone turns, then takes a new hold. Never both.
   // The one that is bent further goes first.
   // Keep the clear side chosen on the heap until the fingers are above
   // its neighbours. Recentering earlier sweeps knuckles through the pile.
   const nestled=o.phase==='x'||o.where==='heap'&&(o.phase==='reach'||o.phase==='strain'||(o.phase==='carry'&&o.slip>.04))
   if(!nestled&&h.re>=1&&other.re>=1&&!o.roll&&abs(off)>(front?.34:.50)&&abs(off)>=abs(turned(likes(other.side,front,o)+o.yaw-other.way))){h.re=0;h.from=h.way;h.to=t;if(o.phase==='carry')say.breath(rnd(700,1000),.03,.05,0,1,pan(o.x))}
   if(h.re<1){h.to=near(h.to,h.from+turned(t-h.from),14,dt);const re=h.re,W=turned(h.to-h.from),at=e=>h.from+W*e*e*(3-2*e),where=way=>{grip(s,way,h.side,gr);return v1.setFromMatrixPosition(gr.m)};v2.copy(where(h.way));h.re=min(1,re+dt*5.2*clamp(.75/abs(W),.55,1))
    // Round a corner a small turn is a long way. No hand is quicker than this.
    const d=where(at(h.re)).distanceTo(v2)/(2.4*dt);if(d>1)h.re=re+(h.re-re)/d
    h.way=at(h.re)}
   const w=h.side>0?R:L,r=o.roll||0,mid=sin(r)**2;grip(s,h.way-h.side*.52*mid,h.side,gr);w.m.copy(gr.m)
   const air=sin(PI*h.re)*(h.re<1?1:0),open=o.roll?(.034+o.s.thick*.5)*sqrt(abs(sin(o.roll)))*(1-.3*smoothstep(-o.roll,1.45,1.98)):0,slip=.045*air+(o.slip||0)+open,up=(o.phase==='reach'||o.phase==='strain'||o.phase==='carry'?(o.slip||0)*.52:0);if(slip)w.m.premultiply(m0.makeTranslation(gr.n.x*slip,up-.022*air,gr.n.z*slip))
   w.m.premultiply(o.frame)
   // While it goes over the hands go with it to the ends of the line it turns
   // round, and take it from the other side there.
   if(r){q0.setFromAxisAngle(side.set(cos(game.yaw),0,-sin(game.yaw)),.55*sin(2*r));w.m.premultiply(m0.compose(v1.copy(o.mesh.position).applyQuaternion(q0).sub(o.mesh.position).negate(),q0,ONE))}
   // Tipped up it is held like a picture by its frame: the fingers behind it, the
   // thumbs on the side that is seen. One hand after the other takes that hold.
   const nip=r<-1.4&&(h.side>0?o.peek>.44&&o.peek<1.52:o.peek>.70&&o.peek<1.26);if(nip){grip(s,h.way-h.side*.52*mid,h.side,gr,-1);w.m.multiplyMatrices(o.mesh.matrixWorld,gr.m)}
   w.a=fingers[h.side>0?0:1];w.a.set(gr.a);w.keep=o.phase==='x';w.key='grip'+o.id+'.'+o.grips+(nip?'n':'');w.time=r<-1.4&&o.peek>.44?.22:o.roll?.26:.16;w.hurry=1;w.off=o.phase==='shuffle'||nip?.03:.11;w.via=o.where==='wall'||o.where==='wall-off'?over1.set(sin(game.yaw)*.11,.03,cos(game.yaw)*.11):null;(w.out??=V()).copy(gr.n).transformDirection(nip?o.mesh.matrixWorld:o.frame);around(o,w)
  }
  want.right=R;want.left=L
 }
 // No underside is flat. A finger that would be in it opens until it lies on it.
 function around(o,w){
  const a=w.a;m1.copy(o.mesh.matrixWorld).invert().multiply(w.m)
  for(let f=0;f<5;f++)for(let i=0;i<8;i++){
   let deep=0;if(f<4)beads(f,a[3*f],a[3*f+1],a[3*f+2],digitFrame(f,a,q1),bead);else beads(4,a[12],a[13],0,digitFrame(4,a,q1),bead);for(let k=4;k<4*BEADS;k+=4){v0.set(bead[k],bead[k+1],bead[k+2]).applyMatrix4(m1);if(o.s.inside(v0.x,v0.z))deep=max(deep,min(o.s.over(v0.x,v0.z)-v0.y,v0.y-o.s.under(v0.x,v0.z))+bead[k+3]*.8)}
   if(deep<.003)break;if(f>3){if(a[14]>1.45)break;a[14]+=.10;a[12]*=.85;a[13]*=.85;continue}const d=min(.12,deep/.07+.02);if(a[3*f]>-.40)a[3*f]-=d;else if(a[3*f+1]>.05)a[3*f+1]-=d;else break
  }
 }
 // Check the hand at the rim before reaching for it. Sampling only the
 // underside misses the next stone against the palm during the initial lift.
 // One test per candidate grip, never a per-frame scene traversal.
 const pads=[V(.018,0,0),V(.046,0,-.025),V(.046,0,.025),V(.080,0,-.027),V(.080,0,.027)]
 const fingersAt=Array.from({length:5*3},()=>V())
 const beside=(o,way,side)=>{
  grip(o.s,way,side,gr)
  m1.makeTranslation(gr.n.x*.080,.080*.52,gr.n.z*.080).multiply(gr.m).premultiply(o.mesh.matrixWorld)
  const a=gr.a
  for(let f=0;f<5;f++){
   const j=f*3
   beads(f,a[j],a[j+1],f<4?a[j+2]:0,digitFrame(f,a,q1),bead)
   for(let k=0;k<3;k++)fingersAt[j+k].fromArray(bead,4*(k*3+2))
  }
  let bad=0
  v0.setFromMatrixPosition(m1)
  for(const e of stones){
   if(e===o||e.mesh.position.distanceToSquared(v0)>.36)continue
   m0.copy(e.mesh.matrixWorld).invert().multiply(m1)
   let deep=0
   for(const points of [pads,fingersAt])for(const tip of points){
    v1.copy(tip).applyMatrix4(m0)
    if(!e.s.inside(v1.x,v1.z))continue
    const d=min(e.s.over(v1.x,v1.z)-v1.y,v1.y-e.s.under(v1.x,v1.z))
    deep=max(deep,d+(points===pads?.014:.008))
   }
   bad+=deep
  }
  return bad
 }
 const first=o=>{
  o.grips=(o.grips||0)+1
  for(const h of hold){
   h.re=1;const w=likes(h.side,false,o)+o.yaw;let best=Infinity
   for(const d of [0,.25,-.25,.5,-.5,.75,-.75]){
    if(abs(d)*.012>=best)break
    const c=(o.where==='wall-off'||o.where==='wall'?0:beside(o,w+d,h.side))+abs(d)*.012
    if(c<best){best=c;h.way=w+d}
   }
  }
 }
 // Where a hand lies that leans on this point: the palm three fingers inside
 // the edge, and the fingers on the stone, not beside it in the air. It turns a
 // little for that. At the far edge they hang over it.
 const PALM=.034,TIP=.098,TIPS=.012,FAN=.034,put2={x:0,z:0,a:0,c:9}
 function onIt(o,x,z,way){
  const c=cos(o.yaw),n=sin(o.yaw),l=o.s.edge,w=hypot(way.x,way.z)||1;put2.c=9
  for(const over of [0,.034])for(const a of [0,.3,-.3,.6,-.6]){
   const X=(way.x*cos(a)+way.z*sin(a))/w*TIP,Z=(-way.x*sin(a)+way.z*cos(a))/w*TIP,p0=x*c-z*n,q0=x*n+z*c,tp=X*c-Z*n,tq=X*n+Z*c,sp=-tq/TIP*FAN,sq=tp/TIP*FAN;let p=p0,q=q0
   for(let k=0;k<9;k++)for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],e=hypot(b[0]-a[0],b[1]-a[1])||1,ex=(b[0]-a[0])/e,ez=(b[1]-a[1])/e,s=ex*-a[1]-ez*-a[0]>0?1:-1
    for(const [u,v,far] of [[p+tp+sp,q+tq+sq,TIPS-over],[p+tp-sp,q+tq-sq,TIPS-over],[p,q,PALM]]){const d=far-s*(ex*(v-a[1])-ez*(u-a[0]));if(d>0){p-=s*ez*d;q+=s*ex*d}}}
   const cost=hypot(p-p0,q-q0)+.030*abs(a)+(over?.020:0);if(cost<put2.c-.002){put2.c=cost;put2.a=a;put2.x=p*c+q*n;put2.z=-p*n+q*c}
  }
  way.set(way.x*cos(put2.a)+way.z*sin(put2.a),way.y,-way.x*sin(put2.a)+way.z*cos(put2.a));return put2
 }
 // The fingers go down until their tips lie on it, or bend over its edge.
 const soft=[new Float32Array(16),new Float32Array(16)]
 function touching(o,w,h){
  const a=soft[h>0?0:1];a.set(PALMS);m1.copy(o.mesh.matrixWorld).invert().multiply(w.m)
  // How much air is left between the finger and the stone, and is its tip over it.
  const air=f=>{let e=9,on=false;beads(f,a[3*f],a[3*f+1],a[3*f+2],digitFrame(f,a,q1),bead);for(let k=8;k<4*BEADS;k+=4){v0.set(bead[k],bead[k+1],bead[k+2]).applyMatrix4(m1);on=o.s.inside(v0.x,v0.z,-.004);if(on)e=min(e,v0.y-o.s.over(v0.x,v0.z)-bead[k+3]+.001)}return on||e>8?e:-e-1}
  for(let f=0;f<4;f++){let e=air(f);if(e>-.9){for(let i=0;i<3&&e<8;i++){a[3*f]=clamp(a[3*f]+e/.085,-.30,.50);e=air(f);if(e<-.9)break}}
   if(e<-.9){a[3*f+1]=.78;a[3*f+2]=.55;for(let d=.5;d>-.45;d-=.05){a[3*f]=d;e=air(f);if(e<-.9?-e-1>0:e>0)break}}}
  w.a=a
 }
 // One palm on its back, at (x,z) from its middle. On its way it goes round
 // the edge and not through it.
 const over1=V(),NONE={h:0,a:0,b:0}
 function palmAt(o,h,[x,z],time,tag=''){
  const c=o.bed,e=o.sway||NONE;ahead.set(-sin(game.yaw),-.18,-cos(game.yaw));over1.set(sin(game.yaw)*.14,.10,cos(game.yaw)*.14);v0.copy(ahead);v0.x-=h*.34;{const p=onIt(o,x,z,v0);x=p.x;z=p.z}
  const w=h>0?R:L,y=c.at(x,z)+e.h+e.a*x+e.b*z,yaw=o.yaw,p=x*cos(yaw)-z*sin(yaw),q=x*sin(yaw)+z*cos(yaw)
  v1.set(o.x+x,y+o.s.over(p,q),o.z+z);v2.set(-c.a-e.a,1,-c.b-e.b).normalize()
  palm(v1,v2,v0.clone(),h,w);touching(o,w,h);w.key='palm'+o.id+tag;w.time=time;w.keep=false;w.hurry=1;w.off=.05;w.via=over1;w.out=null
  if(h>0)want.right=w;else want.left=w
  return w
 }
 // Whichever hand is on that side leans, the other one is out of the way.
 const sideOf=(o,u)=>abs(u)>.04?Math.sign(u):o.x-game.eye.x>=0?1:-1
 // Inside its outline, a finger's breadth from the edge.
 function fit(o,[u,v],k=.80){const c=cos(o.yaw),n=sin(o.yaw);for(let i=0;i<14;i++){if(o.s.inside((u*c-v*n)/k,(u*n+v*c)/k))break;u*=.9;v*=.9}return [u,v]}

 // ── Taking ───────────────────────────────────────────────────────────
 // Any lie as a turn about the plumb line and two slopes.
 function fromPose(o,asis=false){
  v0.set(0,1,0).applyQuaternion(o.mesh.quaternion);if(v0.y<0&&!asis)turnOver(o)
  v1.set(0,1,0).applyQuaternion(o.mesh.quaternion);o.x=o.mesh.position.x;o.z=o.mesh.position.z;const n=max(.35,v1.y);o.k={h:o.mesh.position.y,a:clamp(-v1.x/n,-1.2,1.2),b:clamp(-v1.z/n,-1.2,1.2)}
  q1.setFromUnitVectors(v1,UP).multiply(o.mesh.quaternion);v0.set(1,0,0).applyQuaternion(q1);o.yaw=Math.atan2(-v0.z,v0.x)
  o.askew=(o.askew||new T.Quaternion()).copy(o.mesh.quaternion).multiply(lie(o.yaw,o.k.a,o.k.b,q1).invert());o.skew=1
 }
 // The same stone described from its other side: half a turn about its length.
 const other=s=>{const o=stone({ring:s.ring.map(p=>({x:p.x,z:-p.z,in0:p.in1,in1:p.in0,y0:-p.y1,y1:-p.y0,c0:p.c1,c1:p.c0})).reverse(),y0:-s.y1,y1:-s.y0},s.seed);o.bad=[s.bad[1],s.bad[0]];return o}
 function turnOver(o){
  const s=other(o.s);o.s=s;const old=o.mesh,m=mesh(s,o.tone);m.userData.stone=o
  // Both have their origin in the middle of the weight, so only the turn changes.
  m.position.copy(old.position);m.quaternion.copy(old.quaternion).multiply(q1.setFromAxisAngle(v2.set(1,0,0),PI));group.remove(old);old.geometry.dispose();group.add(m);o.mesh=m;m.updateMatrixWorld()
  if(o.body)loose.free(o,s.verts,s.mass,m.position,m.quaternion)
 }
 // In the hands: it goes round the line between them, the far edge up and over.
 const right=out=>out.set(cos(game.yaw),0,-sin(game.yaw))
 function flip(o){
  if(o.roll&&!o.peek||o.phase!=='carry')return false
  const seen=o.peek?-o.roll:0;o.peek=0
  if(goal){goal.yaw=undefined;goal.felt=false;feeling=null}
  const over=y=>{q1.setFromAxisAngle(right(v1),PI).multiply(q0.setFromAxisAngle(UP,y)).multiply(q2.setFromAxisAngle(v2.set(1,0,0),PI));v0.set(1,0,0).applyQuaternion(q1);return Math.atan2(-v0.z,v0.x)}
  const y=over(o.yaw),t=over(o.turn);turnOver(o);o.yaw=y;o.turn=y+turned(t-y);o.roll=PI-seen;o.rollv=0;for(const h of hold){h.re=1;h.way=likes(h.side,false)+o.yaw}o.grips++
  say.breath(rnd(620,900),.07,.10,0,.9,pan(o.x));say.breath(rnd(2300,3000),.03,.05,.02,1.4,pan(o.x));dipv-=.0011*o.s.mass;api.log?.push(['over',+now.toFixed(3),0,0,o.id]);return true
 }
 const topmost=o=>!o.bay?.laid.some(p=>p!==o&&p.on?.has(o))
 // Others on its back? Those first.
 function covered(o){let n=0;for(const [a,b] of [[0,0],[.55,0],[-.55,0],[0,.55],[0,-.55]]){const u=a*o.s.size.x/2,v=b*o.s.size.z/2;v0.set(0,1,0).applyQuaternion(o.mesh.quaternion);v1.set(u,v0.y<0?o.s.under(u,v):o.s.over(u,v),v).applyMatrix4(o.mesh.matrixWorld);if(stones.some(e=>e!==o&&e.where==='heap'&&e.mesh.position.distanceToSquared(v1)<.08&&[.02,.05].some(h=>{v2.copy(v1);v2.y+=h;v2.applyMatrix4(m0.copy(e.mesh.matrixWorld).invert());return e.s.inside(v2.x,v2.z)&&v2.y<e.s.over(v2.x,v2.z)&&v2.y>e.s.under(v2.x,v2.z)})))n++}return n>1}
 function lift(o){const l=o.bay?.laid||laid,i=l.indexOf(o);if(i>=0)l.splice(i,1);for(const p of l)if(p.pressed===o){p.flat=false;p.pressed=null}o.lame=null;o.more=undefined;live.delete(o);o.bed=null;o.quiet=false;o.on=null;unpin(o)}
 function unpin(o){for(const c of chips)if(c.under===o){c.under=null;c.where='air';c.v=V(0,0,.5)}o.pad=[]}
 function take(o){
  view=null;if(!o.chip)fresh=null
  if(o.chip){chip=o;o.pv?.set(0,0,0);o.yaw=undefined;o.near=null;o.set=false;o.side=1;if(o.under){const s=o.under;s.pad=s.pad.filter(p=>p.chip!==o);o.under=null;wake(s)}o.where='hand';o.t=0;o.go=null;learn(.01);return}
  if(o.where==='heap')bay.odd=false
  held=o;o.phase='reach';o.t=0;o.slip=.09;o.then=null;o.home=null;o.v=V();o.av=0;o.sag=0;o.sagv=0;o.roll=0;o.peek=0;o.heave=null;o.calm=0;o.peeked=false;goal=null;o.stuck=o.where==='wall'?!topmost(o):covered(o)
  if(o.where==='wall'&&!o.stuck)lift(o);const fromWall=o.where==='wall-off'||o.where==='wall';if(!fromWall)fromPose(o,o.stuck)
  // The hands bring its long side along the wall without being asked.
  o.turn=o.stuck?o.yaw:fromWall?o.yaw+turned(square(o.yaw)-o.yaw):o.yaw+turned(Math.round(o.yaw/PI)*PI-o.yaw)
  o.start={x:o.x,y:o.k.h,z:o.z};o.free=0;o.t0off=o.where==='heap'?.10:.045;show(o)
  first(o);learn(now-last<5?.01:-.05)
 }
 const wake=o=>{o.bed=bedOf(o,o);o.bed.to({h:o.k.h,a:o.k.a,b:o.k.b});live.add(o)}
 // What lies on a stone is not its bed.
 function piled(o){
  const l=new Set([o]);for(let n=0;n<l.size;){n=l.size;for(const p of laid)if(!l.has(p)&&p.on)for(const q of l)if(p.on.has(q)){l.add(p);break}}
  o.pile=l.size>1?l:null;return o
 }
 const bedOf=(o,p)=>piled(o)&&bedded(o.s,p.x,p.z,p.yaw,filled(p.x,o.s.span+.02,o,o.beside,o.lid),o.pad)

 // ── Putting ──────────────────────────────────────────────────────────
 // A hand that is nearly right finds the rest by itself, but one sees it: the
 // stone is put down where it was meant, and is shuffled by at most a finger's
 // breadth. Looked for while it is on its way, a little in each frame.
 const FEEL=[[0,.010,0],[0,-.010,0],[.008,0,0],[-.008,0,0],[0,0,.05],[0,0,-.05],[0,.008,.04],[0,-.008,-.04]]
 // Where it would only go over, the hands find the nearest place where it stays,
 // within a hand's breadth. Beyond that it rocks or goes over where it was
 // meant. Once it has gone over they also turn it by a quarter, or
 // the other side up. So one also sees that this can be done.
 // Whoever only points sees it already: this is found out while the pointer
 // rests, and the stone hovers above the place where it will lie (trial).
 let falls=0,trial=null
 const NIGH=[0,.015,-.015,.03,-.03,.045,-.045,.06,-.06,.075,-.075,.09,-.09]
 const RETRY=[...NIGH,.115,-.115,.14,-.14,.16,-.16,.18,-.18]
 const ALSO=[[0,false],[1,false],[-1,false],[0,true],[1,true],[-1,true]],SAME=ALSO.slice(0,1)
 const LIES=[[0,0],[-.03,0],[.03,0],[0,.08],[0,-.08],[-.03,.08],[-.03,-.08],[.03,.08],[.03,-.08]]
 const hers=g=>goal===g||trial===g
 // Both searches yield between contact solves. Limit the work per frame
 // without letting other work on the PC change which fit the player gets.
 function finished(search){
  for(let i=0;i<3;i++)if(search.next().done)return true
  return false
 }
 function* feel(o,g){
  const p=place(o.s,g.x,g.z,o.turn);g.better=null
  const e0=p.ok?rocks(o.s,p.yaw,p.list,p.still):{give:1,far:1};let best=e0.give;if(best<QUIET)return
  if(best>SWAY*.80||e0.far>.27){
   // A joint remembers its own failed attempts even after another stone
   // has been seated elsewhere. On a retry either end may go in first.
   const x=g.x,turn=o.turn,retry=!g.self&&(falls||over2(x)>0),s2=retry&&!g.over?other(o.s):null
   let b=null,c0=9;yield
   // Try a finger farther into the joint, then cant the irregular rim
   // slightly. After a fall the hands can follow it a little farther.
   // Measure from the player's mark. The first collision can already have
   // pushed the trial to the wrong side of an adjacent stone.
   const reach=retry?.205:g.self?.066:.095
   for(const [dz,dy] of LIES){
    if(b)break
    const straight=!dz&&!dy
    for(const d of retry&&straight?RETRY:NIGH){
     if(abs(d)*.10+QUIET>c0)break
     for(const [quarter,flipSide] of retry&&straight?ALSO:SAME){
      const s=flipSide?s2:o.s,q=quarter*PI/2+dy,more=(quarter?.006:0)+(flipSide?.004:0)
      if(!s||!d&&!quarter&&!flipSide&&straight)continue
      const k=place(s,x+d,g.z+dz,turn+q);yield;if(!hers(g))return
      const travel=hypot(k.x-x,k.z-g.z)
      if(!k.ok||k.x<bay.x0+.05||k.x>bay.x1-.05||travel>reach)continue
      const {give:e,far}=rocks(s,k.yaw,k.list,k.still);yield;if(!hers(g))return
      const c=max(e,QUIET)+travel*.10+more
      // Keep the tested input. The output has already been nudged to a
      // neighbour. Sending that through clear() twice can change courses.
      if(e<SWAY*.8&&far<.27&&c<c0){c0=c;b={x:x+d,z:g.z+dz,quarter,flipSide,yaw:k.yaw}}
     }
    }
   }
   if(b){
    g.x=b.x;g.z=b.z;g.yaw=b.yaw;g.moved=true
    if(b.quarter){o.spun=now;say.breath(rnd(700,1000),.03,.06,0,1,pan(o.x))}
    if(b.flipSide){g.over=true;o.then={yaw:b.yaw}}
    else if(b.quarter)o.turn=b.yaw
   }
   return
  }
  yield
  for(const [dx,dz,dy] of FEEL){
   const k=place(o.s,p.x+dx,p.z+dz,p.yaw+dy);yield;if(!hers(g))return;if(!k.ok||hypot(k.x-p.x,k.z-p.z)>.016)continue
   const {give:e,far}=rocks(o.s,k.yaw,k.list,k.still);yield;if(e<best*.6&&far<.29){best=e;g.better=k;if(e<QUIET)return}
  }
 }
 // The place that is meant, and where the stone hovers above it already.
 const goes=(x,z)=>{const t=trial;trial=feeling=null;return t?.done&&t.o===held&&t.s===held.s&&hypot(x-t.ax,z-t.az)<.03?{x:t.x,z:t.z,ax:x,az:z,t:0,felt:true,better:t.better,yaw:t.yaw}:{x,z,ax:x,az:z,t:0}}
 function trying(o,risen){
  const t=trial;if(t&&(t.o!==o||t.s!==o.s||t.n!==laid.length||abs(turned(t.turn-o.turn))>.01||hypot(over.x-t.ax,over.z-t.az)>.018))trial=feeling=null
  if(!trial&&risen===1&&!o.roll&&!o.then&&o.skew<=0&&!o.stuck&&now-over.at>(falls?.30:.08)&&abs(turned(o.turn-square(o.turn)))<.01){trial={x:over.x,z:over.z,ax:over.x,az:over.z,o,s:o.s,turn:o.turn,n:laid.length};feeling=feel(o,trial)}
  return trial?.done?trial:over
 }
 function lower(o,p){
  o.phase='down';o.t=0;o.put=undefined;o.more=over2(p.x);o.beside=p.beside;o.lid=p.lid;const B=o.bed=bedOf(o,p),k=o.still=B.still||{h:max(...B.list.map(l=>l[2]))+.002,a:0,b:0}
  B.h=o.k.h;B.a=o.k.a;B.b=o.k.b;B.vh=clamp(o.v.y,-.6,.05);for(const q of B.pts)q.open=1
  o.lame=null;o.off={x:o.x-p.x,z:o.z-p.z,yaw:turned(o.yaw-p.yaw)};o.x=p.x;o.z=p.z;o.yaw=o.turn=p.yaw;o.met=o.let=false;o.heard=0;o.low=o.k.h;o.tilt=null;o.half=0;o.rung=-1;const k0=o.k;o.k={h:k.h,a:k.a,b:k.b};weigh(o);o.k=k0
 }
 // Both hands at the near edge. The far edge comes down first, then the near
 // one, and for the last centimetre the fingers have to be gone.
 function lowering(o){
  const k=o.still,edge=o.s.size.z*.42
  return (me,dt)=>{
   if(o.let)return
   o.low-=.44*dt
   if(o.met){o.tilt=max(k.b-.01,(o.tilt??me.b)-1.05*dt);const off=me.at(0,edge)-(k.h+k.b*edge);if(off<.05)o.slip=min(.095,o.slip+1.15*dt);if(off<.0115)o.tilt+=1.05*dt;if(off<.0125&&o.slip>.088){o.let=true;o.half=1;return}}
   const want=o.met?o.tilt:max(k.b+.125,.08),h=o.met?k.h+(o.tilt-k.b)*edge*.9:o.low
   me.vh+=(clamp((h-me.h)*900-me.vh*52+G,0,G*2.6))*dt
   me.va+=((k.a-me.a)*760-me.va*46)*dt;me.vb+=((want-me.b)*760-me.vb*46)*dt
  }
 }
 // Leaning on it, as hard as an arm leans. Whoever feels that it goes further
 // than it can lie lets up before it is over.
 const leaning=(o,u,v,part)=>me=>{const st=me.still,far=st&&o.swing!=null?1-smoothstep(hypot(me.a-st.a,me.b-st.b),o.swing*1.1+.015,o.swing*1.4+.06):1,f=palmOf(o.s)*part*far*(1-clamp(-me.speed(u,v)/.45,0,1));if(f>0)me.push(u,v,-f)}
 // One lean, one clack: the first knock of every half of the movement counts,
 // what trembles after it is not heard.
 function knocks(o,list){
  let most=null;for(const q of list)if(!most||q.speed*q.push>most.speed*most.push)most=q
  if(!most)return
  const B=o.bed,soft=o.phase==='down'&&!o.let;o.met=true;o.last=now
  if(o.rung===o.half&&now-(o.rangAt||-9)<1.2)return
  if(most.speed<.045&&o.phase)return
  o.rung=o.half;o.rangAt=now
  // How much of it can still ring: what does not lie on anything.
  const free=clamp(1.08-B.spread*3.4,.15,1)
  clack(o.s,most.speed*(soft?.6:1.5)+(soft?0:.10),soft?free*.45:max(.55,free),pan(o.x+most.u))
  game.puff?.(o.x+most.u,B.at(most.u,most.v)-o.s.thick/2,o.z+most.v,clamp(most.speed*.8,.05,.3))
  if(!soft)dipv-=most.speed*o.s.mass*.0009
  api.log?.push(['clack',+now.toFixed(3),+most.speed.toFixed(3),+free.toFixed(2),o.id])
 }
 function sits(o,force){
  thud(o.s,force,pan(o.x));o.thud=now
  dipv-=.012*force
  for(let i=0;i<3;i++)game.puff?.(o.x+rnd(-.4,.4)*o.s.size.x,o.k.h-o.s.thick*.45,o.z+o.s.size.z*.45,.22*force)
  api.log?.push(['thud',+now.toFixed(3),+force.toFixed(2),0,o.id])
 }
 const gone=o=>o.bed.a**2+o.bed.b**2>.13||o.bed.h<(o.still?.h??o.bed.h)-.07
 // Is it quiet? One hand goes to the corner that stands highest and leans on it.
 // What rocks is held down the second time, long enough to look at it.
 const LEAN=.30,BEAT=.56,LONG=.64
 function test(o,t0){
  const g=rocks(o.s,o.yaw,o.bed.list);o.give=g.give;o.at=g.at;o.quiet=g.give<QUIET+.0007;rocky(o,g);let a=fit(o,g.give>.0025&&g.at||[sideOf(o,0)*o.s.size.x*.3,.02],.88);if(hypot(...a)<.05)a=fit(o,[sideOf(o,0)*o.s.size.x*.3,.03])
  o.lean=a;o.hand=sideOf(o,a[0]);o.phase='test';o.t=0;o.wait=0;o.t0=t0;o.told=false
 }
 // ── What the eye gets of it ──────────────────────────────────────────
 // Six millimetres under a corner are plain to a hand and nothing to an eye two
 // arms away. So the picture tips it three times as far as it really goes, but
 // never into what lies below it: it stands on the corner that has met, and the
 // other one gapes. Nothing is decided by this, only drawn.
 // What rocks stays tipped when the hand is gone. One sees which ones they are
 // until something lies on them, or a splinter holds them.
 const TIP3=3,TIP2=2
 function rocky(o,g){
  o.lame=null;o.swing=null;if(!o.bed||!g.at||g.give>SWAY)return
  const list=o.bed.list,st=g.still||o.bed.still,f=partOf(o.s),k=rest(list,g.at[0]*f,g.at[1]*f);if(!k?.fast||!st)return
  const a=k.a-st.a,b=k.b-st.b,d=hypot(a,b);o.swing=d;if(o.quiet||d<1e-4)return
  let n=clamp(TIP3,.078/d,.128/d);while(n>1.2&&above(list,k.h,st.a+a*n,st.b+b*n)>.038)n*=.93
  o.lame={a,b,sa:st.a,sb:st.b,n:max(1,n),stay:max(1,n)*TIP2/TIP3}
 }
 const above=(list,h,a,b)=>{let y=0;for(const o of list){const d=o[2]-h-a*o[0]-b*o[1];if(d>y)y=d}return y}
 // on: a hand is on it now.
 function sways(o,on=false){
  const l=o.lame,e=o.sway??={h:0,a:0,b:0};let a=0,b=0,k=16
  if(l&&!o.quiet&&!o.flat&&o.bed){if(on){a=(l.n-1)*(o.bed.a-l.sa);b=(l.n-1)*(o.bed.b-l.sb);k=46}else{a=l.a*l.stay-(o.bed.a-l.sa);b=l.b*l.stay-(o.bed.b-l.sb);k=11}}
  if(!a&&!b&&!e.a&&!e.b&&!e.h)return false
  const was=e.a+e.b*3+e.h*7,f=1-exp(-k*tick);e.a+=(a-e.a)*f;e.b+=(b-e.b)*f;if(!a&&!b&&hypot(e.a,e.b)<2e-4)e.a=e.b=0
  e.h=!e.a&&!e.b||!o.bed?0:above(o.bed.list,o.k.h,o.k.a+e.a,o.k.b+e.b);return abs(e.a+e.b*3+e.h*7-was)>1e-6
 }
 // Another one comes to lie on it: it is pressed flat, and one hears that.
 function weigh(o){for(const p of carriers(o))if(p.lame&&!p.flat){p.flat=true;p.pressed=o}}
 // What is laid later is never under what lies already: a quiet one stays quiet
 // when it gets a neighbour.
 function lay(o){o.where='wall';o.bay=bay;o.out=null;if(!laid.includes(o))laid.push(o);for(const p of laid)if(p!==o&&abs(p.x-o.x)<1)(p.beside??=new Set()).add(o)}
 function letgo(o){held=null;o.phase=null;falls=0;if(o.by==='found'){o.bed=null;return}live.add(o);o.tended=0;o.put??=now;o.half=(o.half||0)+1;last=now;feeling=null}
 function follow(o,on=false){const B=o.bed;o.k.h=B.h;o.k.a=B.a;o.k.b=B.b;sways(o,on);show(o)}
 // It lies. Whoever leans on it later hears whether it is quiet.
 function settle(o){
  live.delete(o);o.k={h:o.bed.h,a:o.bed.a,b:o.bed.b};const g=rocks(o.s,o.yaw,o.bed.list,o.k.a||o.k.b?{...o.k,fast:true}:null);o.give=g.give;o.at=g.at;o.quiet=g.give<QUIET+.0007;rocky(o,g);o.on=carriers(o);show(o);solid(o);if(o.by==='hand'&&!o.told&&o.quiet){o.told=true;sits(o,.4+.02*o.s.mass)}
  o.bay.fresh=true;o.bay.at=now;o.bay.odd=o.by==='hand'&&!o.quiet
 }
 // The hole is closed. Half a step back, a look along the wall, and there is
 // the next one.
 function finish(){
  view={t:0,x:bay.x};if(bay.done)return;bay.done=true;grow(bay.i+2);say.breath(240,.05,1.5,.1,.5,0);say.breath(560,.02,1.2,.5,.6,.2);api.log?.push(['closed',+now.toFixed(3),bay.i,0,0])
 }
 function fall(o){api.log?.push(['fall',+now.toFixed(3),+o.bed.a.toFixed(2),+o.bed.b.toFixed(2),o.id]);const B=o.bed;lift(o);o.where='heap';o.phase=null;if(held===o)held=null;loose.free(o,o.s.verts,o.s.mass,o.mesh.position,o.mesh.quaternion,{v:V(0,B?.vh||0,.25),w:V(B?.vb||0,0,-(B?.va||0))})}
 // It does not lie there. It goes over under the hand, knocks, and the hands
 // take it up again.
 function tips(o){
  const B=o.bed,k=o.k,g=rocks(o.s,o.yaw,B.list),d=B.still&&hypot(B.still.a,B.still.b)>.06?[-B.still.a,-B.still.b]:g.at||[k.a>0?-1:1,0]
  first(o);hollow(o,B.list,d,{h:k.h,a:k.a,b:k.b,x:o.x,z:o.z},0);went.push(o.x);api.log?.push(['tip',+now.toFixed(3),+min(g.give,.2).toFixed(3),0,o.id])
 }
 // Why it does not stay there can be seen. Where nothing carries one side of it,
 // it goes down slowly on that side until it meets something, and the hands hold
 // it there for a moment.
 const lowest=(list,a,b)=>{let h=-9,on=null;for(const l of list){const y=l[2]-a*l[0]-b*l[1];if(y>h){h=y;on=l}}return [h,on]}
 function hollow(o,list,[dx,dz],from,wait){
  const l=hypot(dx,dz)||1;dx/=l;dz/=l;let psi=.10;for(;psi<.34;psi+=.02){const [,on]=lowest(list,from.a-psi*dx,from.b-psi*dz);if(on&&on[0]*dx+on[1]*dz>o.s.span*.30)break}
  o.phase='tip';o.t=0;o.way=[dx,dz];o.pose={...from,list,wait,psi:max(.14,psi),long:false,time:.62};o.slip=.03;falls++
 }
 // Too long for the hole: one end knocks against the top of its neighbour and
 // stays up there, the other one is down in the hole.
 function overlong(o,p){
  const list=touch(o.s,p.x,p.z,o.yaw,near2(p.x,o.s.span+.02,o)),n=p.tight,s=Math.sign(n.x-p.x)||1,k=rest(list),a=s*clamp(abs(k?.a||0),.17,.30),[h]=lowest(list,a,0),w=reachOf(o.s,o.yaw)
  o.phase='tip';o.t=0;o.way=[-s,0];o.pose={x:p.x,z:p.z,h,a,b:0,list,wait:.17,psi:0,long:true,time:.16,end:s>0?w.x1:w.x0};o.slip=.03;o.bed=null;falls++;if(falls>2)went.push(p.x)
 }

 // ── One frame with a stone ───────────────────────────────────────────
 function work(o,dt){
  o.t+=dt;const m=o.s.mass,tough=1/(1+m*.055);if(o.sway&&o.phase!=='test'&&o.phase!=='lean'&&o.phase!=='touch'){const l=o.lame;o.lame=null;if(o.bed)sways(o);else for(const c of ['h','a','b'])o.sway[c]*=exp(-12*dt);o.lame=l}
  if(o.phase==='reach'){
   show(o);gripOn(o,dt);bow.at.set(o.x,o.k.h,o.z);bow.k=.5
   if(o.t>.13&&there()||o.t>.7){o.phase='strain';o.t=0;say.breath(rnd(520,700),.075,.05,0,.9,pan(o.x));say.tone(pitch(o.s)*.5,.012,.03,0,pitch(o.s)*.48,pan(o.x),.002)}
   return
  }
  if(o.phase==='strain'){
   // The arms take it up before it moves. The heavier, the longer.
   const T=min(.62,.04+.023*m),e=min(1,o.t/T);o.slip=lerp(.09,.07,e);show(o);gripOn(o,dt);dip=near(dip,-.0028*min(m,20)*e,12,dt);bow.at.set(o.x,o.k.h,o.z);bow.k=.5
   if(o.stuck){dipv-=.012*sin(o.t*60)*e*dt*60*.02;if(o.t>.32){held=null;o.phase=null;say.breath(420,.12,.09,0,1,pan(o.x))}return}
   if(e>=1){
    o.phase='carry';o.t=0;o.sagv=-.028*m*.35;loose.leave(o);dipv-=.0016*m;if(o.home&&!goal)goal={...o.home,t:0,self:true}
    drag().slide('stone',.02,pan(o.x),.5);say.tone(pitch(o.s)*.42,.02,.06,0,pitch(o.s)*.4,pan(o.x),.004);say.breath(rnd(300,380),.012*sqrt(m),.16,0,.7,pan(o.x))
   }
   return
  }
  if(o.phase==='carry')return carrying(o,dt,m,tough)
  if(o.phase==='down'){
   const list=o.bed.run(dt,lowering(o));follow(o);const f=o.off,k=exp(-dt*22);f.x*=k;f.z*=k;f.yaw*=k
   o.mesh.position.x+=f.x;o.mesh.position.z+=f.z;if(abs(f.yaw)>1e-4)o.mesh.quaternion.multiply(q0.setFromAxisAngle(UP,f.yaw));o.mesh.updateMatrixWorld();o.frame.copy(o.mesh.matrixWorld);knocks(o,list)
   gripOn(o,dt,true);bow.at.set(o.x,o.k.h,o.z);bow.k=1
   if(o.let||o.t>1.2){o.let=true;o.by='hand';learn(.012);if(o.better){o.phase='shuffle';o.t=0;o.from={x:o.x,z:o.z,yaw:o.yaw,k:{...o.k}};o.slip=.03;first(o)}else test(o,.20)}
   return
  }
  if(o.phase==='shuffle'){
   // A finger's breadth to and fro, until it sits.
   const T=.26+.004*m,e=clamp((o.t-.12)/T,0,1),u=e*e*(3-2*e),b=o.better,f=o.from,st=b.still,w=sin(e*PI*3)*(1-e)*.35;o.x=lerp(f.x,b.x,u+w);o.z=lerp(f.z,b.z,u+w);o.yaw=f.yaw+turned(b.yaw-f.yaw)*(u+w)
   o.k.h=lerp(f.k.h,st.h,u)+.004*sin(PI*e);o.k.a=lerp(f.k.a,st.a,u);o.k.b=lerp(f.k.b,st.b,u);show(o);gripOn(o,dt,true);bow.at.set(o.x,o.k.h,o.z);bow.k=1
   drag().slide('stone',.10+.12*sin(PI*e),pan(o.x),clamp(.25+m*.02,.3,.75))
   if(e>=1){o.beside=b.beside;o.lid=b.lid;const B=o.bed=bedOf(o,o);o.turn=o.yaw;o.still=B.still;B.h=o.k.h+.001;B.a=o.k.a;B.b=o.k.b;for(const q of B.pts)q.open=1;o.better=null;o.half++;test(o,.20)}
   return
  }
  if(o.phase==='tip'){
   const p=o.pose,t=o.t-p.wait,T=p.time,[dx,dz]=o.way
   if(t<0){const e=near(0,1,18,dt);o.x=lerp(o.x,p.x,e);o.z=lerp(o.z,p.z,e);o.k.h=lerp(o.k.h,p.h+.002,e);o.k.a=lerp(o.k.a,p.a,e);o.k.b=lerp(o.k.b,p.b,e)}
   else{
    // The hands lean on the end that is down: it gives nowhere.
    const e=clamp(t/T,0,1),psi=p.psi*e**1.7,push=p.long?-.0025*sin(PI*clamp((t-.10)/.30,0,1)):0;o.k.a=p.a-psi*dx;o.k.b=p.b-psi*dz;o.k.h=p.long?p.h+push:lowest(p.list,o.k.a,o.k.b)[0];o.x=p.x+dx*psi*.10;o.z=p.z+dz*psi*.10
   }
   show(o);gripOn(o,dt,true);bow.at.set(o.x,o.k.h,o.z);bow.k=1
   if(p.wait&&!p.met&&t>=-.02){p.met=true;const u=p.long?p.end*.8:0;clack(o.s,p.long?.55:.20,p.long?.95:.5,pan(o.x+u));if(p.long){dipv-=.0016*m;for(const z of [0,.09])game.puff?.(o.x+u,o.k.h+o.k.a*u-o.s.thick/2,wall.z+z,.34)}}
   if(!p.long&&t>=0&&t<T)drag().slide('stone',.05+.14*(t/T),pan(o.x),clamp(.3+m*.02,.35,.8))
   if(t>=T&&!p.rung){p.rung=true;if(p.long)clack(o.s,.16,.5,pan(o.x-p.end*.7));else{clack(o.s,.34,.7,pan(o.x+dx*.1));dipv-=.0016*m;game.puff?.(o.x+dx*.12,o.k.h-o.s.thick/2,o.z+dz*.12,.24)}}
   if(t>T+(p.long?.44:.52)){lift(o);loose.leave(o);o.where='hand';o.phase='carry';o.t=0;o.v.set(0,0,0);o.av=0;o.free=1;o.start.y=-9;o.skew=0;o.roll=0;o.peek=0;o.calm=0;goal=null;o.sag=0;o.sagv=-.1;o.turn=o.yaw;if(press)press.place=false}
   return
  }
  if(o.phase==='test'){
   if(o.t>=o.t0&&!o.told&&o.wait<.35&&!there()){o.t=o.t0;o.wait+=dt}
   // Lean, let go, lean, let go. What is quiet needs it once.
   const t=o.t-o.t0,beats=o.quiet?1:2,i=min(beats-1,max(0,floor(t/BEAT))),u=t-i*BEAT,last=!o.quiet&&i===beats-1,long=last?LONG:LEAN,on=t>0?smoothstep(u,0,.13)*(1-smoothstep(u,long,long+.07)):0,half=2+i*2+(u>long+.02?1:0);if(t>0&&half>o.half)o.half=half
   const list=o.bed.run(dt,leaning(o,...o.lean,on));follow(o,t>0&&!(last&&u>long));knocks(o,list);const w=palmAt(o,o.hand,o.lean,o.t0-.02,'t');w.press=on;bow.at.set(o.x,o.k.h,o.z);bow.k=1
   if((o.give>SWAY||hypot(o.bed.still?.a||0,o.bed.still?.b||0)>STEEP)&&t>.10||gone(o)){want.right=want.left=null;tips(o);return}
   if(!o.told&&t>.15&&o.quiet){o.told=true;sits(o,.55+.02*m)}
   if(press?.shove){shoving(o);return}
   if(o.quiet?t>LEAN:last&&u>long+.24){if(!o.quiet)fresh=o;if(press){o.phase='lean';o.t=0;o.t0=.13;o.told=true;o.spot=press.on?spotOn(o,press.on):o.lean}else letgo(o)}
   return
  }
  if(o.phase==='lean'||o.phase==='touch'){
   if(press?.on)o.spot=spotOn(o,press.on)
   const [u,v]=o.spot,part=press?smoothstep(o.t,o.t0,o.t0+.13):(o.part||0)*exp(-dt*22);o.part=part
   // Every time the weight goes over to the other side it may knock once.
   const side=u*(o.at?.[0]||0)+v*(o.at?.[1]||0)>0;if(side!==o.over){o.over=side;o.half++}
   const list=o.bed.run(dt,leaning(o,u,v,part));follow(o,part>.03);knocks(o,list);palmAt(o,o.hand=o.hand||sideOf(o,u),[u,v],o.t0||.12,'h');bow.at.set(o.x,o.k.h,o.z);bow.k=o.by==='found'?.3:1
   if(gone(o)&&o.by!=='found'){fall(o);return}
   if(!o.told&&o.t>o.t0+.12){o.told=true;if(o.quiet)sits(o,.45+.02*m)}
   if(press){
    if(press.shove&&!o.quiet){shoving(o);return}
    if(press.shove&&o.quiet){stroke(o);return}
    if(o.t>.3)o.phase='lean'
   }else if(o.t>o.t0+.20&&part<.05){if(!o.quiet)fresh=o;letgo(o)}
   return
  }
  if(o.phase==='shove'){
   const a=press?.on,had=[o.x,o.z,o.yaw];let k=0
   if(a){
    // Dragged at the place that was taken: it comes along and swings round.
    const c=cos(o.yaw),n=sin(o.yaw),[p,q]=o.grab,rx=p*c+q*n,rz=-p*n+q*c,ex=a.x-(o.x+rx),ez=a.z-(o.z+rz),g=1-exp(-dt*22*tough),k2=.30*o.s.span**2,j=1/(1+(rx*rx+rz*rz)/k2*.5)
    o.x+=ex*g*j;o.z+=ez*g*j;o.turn+=clamp((rz*ex-rx*ez)/(k2+rx*rx+rz*rz)*g,-.2,.2)
   }
   const e=turned(o.turn-o.yaw);o.yaw+=clamp(e*(1-exp(-dt*24*tough)),-7*dt,7*dt)
   const spin=abs(turned(o.turn-o.yaw))>.02,c=clear(o.s,o.x,o.z,o.yaw,o);o.x=near(o.x,c.x,30,dt);o.z=near(o.z,c.z,30,dt)
   const moved=hypot(o.x-had[0],o.z-had[1])+abs(turned(o.yaw-had[2]))*o.s.span*.6;k=moved/max(dt,.004)
   const st=rest(touch(o.s,o.x,o.z,o.yaw,filled(o.x,o.s.span+.02,o,o.beside=c.beside,o.lid=c.lid)));if(!st?.fast||hypot(st.a,st.b)>.3){fall(o);return}
   o.up=near(o.up,spin||k>.12?.007:.0045,14,dt);o.k.h=near(o.k.h,st.h+o.up,26,dt);o.k.a=near(o.k.a,st.a,22,dt);o.k.b=near(o.k.b,st.b+.012,22,dt);show(o)
   drag().slide('stone',moved,pan(o.x),clamp(.25+m*.02,.3,.75));bow.at.set(o.x,o.k.h,o.z);bow.k=1;gripOn(o,dt,true)
   o.idle=k<.035&&!spin?o.idle+dt:0
   if(o.idle>.10||!press&&o.idle>.04){const B=o.bed=bedOf(o,o);o.still=B.still;B.h=o.k.h+.002;B.a=o.k.a;B.b=o.k.b;for(const q of B.pts)q.open=1;o.half=(o.half||0)+1;test(o,.18);o.half=1;if(press){press.shove=false;press.from=press.on?.clone();press.base=press.on?.clone()}}
  }
 }
 // Going back to its place by itself: first quite up, then turned, then down.
 const waits=(o,g)=>g.self&&((o.free||0)<.985||!!o.roll||!!o.then||now-(o.spun||-9)<.42)
 // On its way. Before the empty place one holds it in front of it and compares;
 // pressed, it goes up and over and down.
 function carrying(o,dt,m,tough){
  if(o.then&&o.skew<=0&&flip(o)){
   // Rolling onto the other face reverses yaw. Keep the tested end
   // pointing into the joint and let the usual inertia carry it round.
   if(o.then.yaw!=null)o.turn=o.yaw+turned(o.then.yaw-o.yaw)
   o.then=null
  }
  if(!press?.twist&&!o.roll&&now-(o.spun||-9)>.22)o.turn=square(o.turn)
  if(!goal&&over&&!press?.twist)trying(o,o.free||0);else if(!goal&&trial&&!over)trial=feeling=null
  const g=goal,at=g||over&&(trial?.done?trial:over),w=17*tough,heavy=smoothstep(m,3.5,17),risen=o.free=max(o.free||0,smoothstep(o.k.h,o.start.y+.015,o.start.y+o.t0off)),tall=camera.aspect<.8;let to=v2,tilt=0,p=null,face=0
  if(at){
   const yaw=at.yaw??o.turn,c=o.seen;p=c&&c.for===at&&c.ax===at.x&&c.az===at.z&&c.ay===yaw&&c.s===o.s&&c.n===laid.length?c.p:null
   if(!p){p=place(o.s,at.x,at.z,yaw);o.seen={for:at,ax:at.x,az:at.z,ay:yaw,s:o.s,n:laid.length,p}}
   if(g&&g.yaw!=null)o.turn=g.yaw
   const flat=p.still?.fast&&hypot(p.still.a,p.still.b)<.35,y=flat?p.still.h:max(-1,...p.list.map(l=>l[2])),span=reachOf(o.s,o.yaw),front=wall.z+wall.deep/2+span.z/2+.035
   if(g){
    const far=hypot(o.x-p.x,o.z-p.z);to.set(p.x,y+.026+.06*smoothstep(far,.012,.14)+(waits(o,g)?.10:0),p.z);if(waits(o,g))to.y=max(to.y,o.start.y+.08);tilt=max(.10,(flat?p.still.b:0)+.08)
    // Up beside the wall first, then over it.
    const top=max(p.floor,height(clamp(o.x,bay.x0,bay.x1),wall.z+wall.deep*.4),p.floor+o.s.thick*.5)
    if(o.k.h-o.s.thick/2<top+.012&&o.z>wall.z+.12){to.z=max(to.z,front);to.y=max(to.y,top+o.s.thick/2+.07)}
    bow.at.set(p.x,y,p.z);bow.k=1
   }else{
    // Compare over the front arris. Keep the last reach for the press, with
    // the heavier edge closer to the chest and the shoulders taking its load.
    const half=span.x*.5;let top=-9;for(const u of [-1,-.5,0,.5,1])top=max(top,height(clamp(o.x+u*half,bay.x0,bay.x1),wall.z+.04))
    const reach=lerp(.16,.21,heavy),eye=camera.position
    // Leave a clear sightline under the leading edge to the joint. The
    // comparison pose stays below the eyes even on the last course.
    const sight=p.floor+(eye.y-p.floor)*clamp((reach+span.z1)/max(.1,eye.z-p.z),0,.72)
    const clearView=min(eye.y-.16,sight-o.s.box.min.y+.045)
    // A neighbour may push the eventual seat a whole palm to one side.
    // While comparing above the wall follow the pointer. Show the first
    // part of the adjustment now and glide the rest of the way on press.
    const x=over.x+clamp(p.x-over.x,-.055,.055)
    to.set(x,max(y+lerp(.345,.32,heavy),top+o.s.thick/2+.045,clearView),p.z+reach)
    face=.10;bow.at.set(x,y,p.z);bow.k=risen*lerp(tall?.52:.32,tall?1:.90,heavy)
   }
  }else{
   // Before the belly, its face turned up to the eyes.
   v0.set(-sin(game.yaw),0,-cos(game.yaw));to.set(game.eye.x,game.eye.y-lerp(tall?.70:.55,tall?.84:.71,heavy),game.eye.z).addScaledVector(v0,lerp(tall?.41:.50,tall?.34:.37,heavy));face=lerp(.50,.30,heavy);bow.k=0
  }
  // A blind push is a small effort against the same load, not a throw.
  // Keep it in the target of the spring so damping cannot swallow the gesture.
  if(o.heave){
   if(g||o.heave.lengthSq()<1e-8)o.heave=null
   else{to.add(o.heave);o.heave.multiplyScalar(exp(-7*dt))}
  }
  const ca=cos(game.yaw),sa=sin(game.yaw)
  to.x=lerp(o.x,to.x,risen);to.z=lerp(o.z,to.z,risen);to.y=max(to.y,o.start.y+(o.t0off+.05)*(1-risen));if(o.roll)to.y+=.05*abs(sin(o.roll));haul(o,to,w,dt)
  // Turning has weight too, and the stone hangs a little in the turn.
  const wt=13/(1+m*.04),e=o.roll>.30?0:turned((at?.yaw??o.turn)-o.yaw);o.av+=(e*wt*wt-1.75*wt*o.av)*dt
  // It turns no faster than the hands can follow it round, and first over, then
  // round.
  {const bent=max(...hold.map(h=>abs(turned(likes(h.side,false)+o.yaw-h.way)))),most=lerp(lerp(6.5,2.6,smoothstep(bent,.55,1.05)),.5,smoothstep(bent,1.05,1.5));if(abs(o.av)>most)o.av=near(o.av,Math.sign(o.av)*most,30,dt)}o.yaw+=o.av*dt
  // Whoever holds one and has never turned one over is shown its underside: the
  // near edge up, a moment, and down again. A press on it then takes it over.
  if(over&&hypot(over.x-(o.lookx??9),over.z-(o.lookz??9))>.03){o.lookx=over.x;o.lookz=over.z;o.calm=0}else if(g||press||risen<1||o.stuck||hypot(o.v.x,o.v.z)>.25)o.calm=0;else o.calm=(o.calm||0)+dt
  if(!o.peek&&!o.roll&&!o.peeked&&!knows.over&&knows.shown<3&&o.calm>1.5){o.peek=.0001;o.peeked=true;knows.shown++;say.breath(rnd(620,900),.05,.12,0,.9,pan(o.x));dipv-=.0006*m}
  if(o.peek){
   if(g||press&&!press.twist)o.peek=max(o.peek,1.26);o.peek+=dt;const to=-2.0*smoothstep(o.peek,0,.60)*(1-smoothstep(o.peek,1.54,2.14));o.roll=near(o.roll,to,g?30:18,dt);if(o.peek>2.14&&o.roll>-.02){o.roll=0;o.peek=0;say.breath(rnd(900,1200),.03,.06,0,1,pan(o.x))}
  }else if(o.roll){const k=11/(1+m*.035);o.rollv+=((0-o.roll)*k*k-1.7*k*o.rollv)*dt;o.rollv=max(o.rollv,-9);o.roll+=o.rollv*dt;if(o.roll<.02){o.roll=0;dipv-=.0010*m;clack(o.s,.07,.2,pan(o.x))}}
  // Fingertips lift the edge, then the fingers go under.
  if(o.k.h>o.start.y+.025)o.slip=max(0,o.slip-.55*dt)
  o.skew=max(0,o.skew-dt*2.8)
  const ka=near(o.k.a,(p?.still?.fast&&g?clamp(p.still.a,-.2,.2):0)*.5-o.v.x*.10-face*sa+o.av*.012,11,dt),kb=near(o.k.b,tilt-o.v.z*.05-face*ca,11,dt),kr=4.5*dt;o.k.a+=clamp(ka-o.k.a,-kr,kr);o.k.b+=clamp(kb-o.k.b,-kr,kr)
  // The weight comes into the arms: a sink, and once back.
  const S=-.0021*min(m,26);o.sagv+=((S-o.sag)*150-9.5*o.sagv)*dt;o.sag+=o.sagv*dt
  show(o,o.sag*risen);gripOn(o,dt,!!g)
  if(g&&risen>.98&&!o.roll){
   if(!g.felt){g.felt=true;feeling=feel(o,g)}
   // A finger that still wanders is still looking.
   if(g.self&&!p.ok&&!waits(o,g)){goal=null;o.home=null}
   else if(!waits(o,g)&&hypot(p.x-o.x,p.z-o.z)<.010&&abs(turned((g.yaw??o.turn)-o.yaw))<.03&&(!press||press.still>.05||g.t>.9)&&!feeling&&o.skew<=0){
    o.k.h+=o.sag;goal=null;o.better=g.better||null
    if(p.ok){lay(o);lower(o,p)}
    else{
     // Too long, or nothing there to lie on: it touches with one edge.
     if(p.tight)overlong(o,p);else{const hi=lowest(p.list,0,0),on=hi[1]||[1,0],st=p.still,d=st&&hypot(st.a,st.b)>.06?[-st.a,-st.b]:[-on[0],-on[1]];o.bed=null;hollow(o,p.list,d,{x:p.x,z:p.z,h:hi[0],a:0,b:0},.17);went.push(p.x)}
     api.log?.push(['tip',+now.toFixed(3),0,p.tight?1:0,o.id])
    }
   }
   g.t=(g.t||0)+dt
  }
 }
 // Two arms have only so much strength over: a heavy stone starts late, is
 // slower on its way, and has to be slowed down early.
 function haul(o,to,w,dt){
  const m=o.s.mass,A=clamp(300/m-6,6.5,34)*.8,fast=clamp(2.25*(4/m)**.55,.8,2.25)*pace,dx=to.x-o.x,dy=to.y-o.k.h,dz=to.z-o.z,d=hypot(dx,dy,dz),v=min(fast,d*w*.62,sqrt(1.5*A*d))/max(d,1e-6)
  let ax=(dx*v-o.v.x)*w*1.9,ay=(dy*v-o.v.y)*w*1.9,az=(dz*v-o.v.z)*w*1.9;const a=hypot(ax,ay,az),k=a>A?A/a:1
  o.v.x+=ax*k*dt;o.v.y+=ay*k*dt;o.v.z+=az*k*dt;o.x+=o.v.x*dt;o.k.h+=o.v.y*dt;o.z+=o.v.z*dt
 }
 const spotOn=(o,p)=>fit(o,[p.x-o.x,p.z-o.z],.84)
 function shoving(o){
  const p=press?.base||press?.on;if(p){const u=p.x-o.x,v=p.z-o.z,c=cos(o.yaw),n=sin(o.yaw);o.grab=[u*c-v*n,u*n+v*c]}
  o.phase='shove';o.slip=.075;o.t=0;o.up=.002;o.idle=0;o.turn=o.yaw;unpin(o);live.delete(o);first(o)
 }

 // ── A chip where one wants it ────────────────────────────────────────
 let pinched=null
 function pinch(c){
  if(!pinched){
   const p=[],l=.07,t=.012,w=.045;for(let x=-l/2;x<=l/2;x+=.0035)for(let z=-w/2;z<=w/2;z+=.0035)for(const y of [-t/2,t/2])p.push(x,y,z)
   const idle={2:[.72,.88,.5],3:[.86,.95,.5]},plan=[[-.30,-.35,-.88,.15,.9,-.4],[-.42,-.12,-.9,.35,.92,-.1],[-.2,-.5,-.84,.1,.86,-.5]].map(k=>{const y=V(k[3],k[4],k[5]).normalize(),x=V(k[0],k[1],k[2]).addScaledVector(y,-V(k[0],k[1],k[2]).dot(y)).normalize();return {x,y,z:V().crossVectors(x,y),rest:V(.1285,-.0455,-.0175),kind:'pinch',idle,open:[.34,.30,.16,.40,.34,.18,.72,.88,.5,.86,.95,.5,0,0,.6],close:[.98,1.02,.5,1.04,1.06,.52,.9,1,.5,1,1,.5,0,0,.6],thumb:[[.35,.5,.65,.8],[.75,1,1.25,1.45]],lie:[.55,1.1]}})
   // Its thin end looks away from the hand.
   const q=new T.Quaternion().setFromAxisAngle(UP,-PI/2),r=solve({cloud:new Float32Array(p),q,at:V(.016,0,0),flip:1,plan});pinched={m:new T.Matrix4().compose(r.p,r.q,ONE).premultiply(new T.Matrix4().makeTranslation(...V(.016,0,0).applyQuaternion(q).toArray())),a:r.a,q}
  }
  return pinched
 }
 // The joint that is pointed at: which stone, and where along its front. The
 // wall has a front, and in front is where the hand gets at it. The other hand
 // leans on the far side of the stone, so that one sees what opens.
 function jointAt(p){
  let o=null,d0=.13;for(const e of laid){if(e.by==='found'||!topmost(e))continue;const c=reachOf(e.s,e.yaw),d=max(abs(p.x-e.x)-c.x/2,0)+max(abs(p.z-e.z)-c.z/2,0)*.5+(e.quiet?.045:0);if(d<d0){d0=d;o=e}}
  if(!o)return null
  const w=reachOf(o.s,o.yaw);return joint(o,clamp(p.x-o.x,-w.x*.42,w.x*.42))
 }
 // The place in the joint that lies this far beside the middle of the stone.
 function joint(o,x){
  let z=0;const l=corners(o.s,0,0,o.yaw);for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length];if(a[0]<=x!==b[0]<=x)z=max(z,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}
  const far=hypot(x,z)||.1,u=x/far,v=z/far;return {o,u,v,far,lean:fit(o,[-u*o.s.span*.8,-v*o.s.span*.8],.86)}
 }
 // The joint in its front that opens furthest while one leans on the other side,
 // but no further than a splinter is thick.
 function gaping(o){
  const w=reachOf(o.s,o.yaw).x,c=cos(o.yaw),n=sin(o.yaw);let best=null,most=-9
  for(const t of [-.36,-.24,-.12,.12,.24,.36]){
   const j=joint(o,w*t),k=rest(o.bed.list,...j.lean),u=j.u*(j.far-.015),v=j.v*(j.far-.015);if(!k)continue
   const e=k.h+k.a*u+k.b*v+o.s.under(u*c-v*n,u*n+v*c)-height(o.x+u,o.z+v,o);if(e<.021&&e>most&&hypot(k.a-o.bed.still.a,k.b-o.bed.still.b)<(o.swing||.2)*1.1){most=e;best=j}
  }
  return best||joint(o,0)
 }
 // Six points where a chip holds the stone up.
 const padsOf=({u,v,bite:b},k)=>{const l=[];for(const w of [-.32,0,.32])for(const d of [0,-.012]){const x=u*(b+d)-v*chip.w*w,z=v*(b+d)+u*chip.w*w;l.push(Object.assign([x,z,k.h+k.a*x+k.b*z-.0002],{chip}))}return l}
 // How far in until it bites, by its own thickness and the real gap.
 function bites(g,k){
  const {o,u,v}=g,c=chip,co=cos(o.yaw),n=sin(o.yaw);piled(o);let far=.05;for(let l=.05;l<.4;l+=.004)if(o.s.inside((u*co-v*n)*l,(u*n+v*co)*l))far=l
  const H=near2(o.x,o.s.span+.1,o),gap=l=>{const x=u*l,z=v*l,y=H(o.x+x,o.z+z);return y<-5?1:k.h+k.a*x+k.b*z+o.s.under(x*co-z*n,x*n+z*co)-y}
  g.far=far;g.deep=0;g.bite=0
  for(let deep=.010;deep<c.l*.92;deep+=.002)for(let x=.002;x<=deep;x+=.004){const l=far-.004-(deep-x);if(l<.02)break;const q=gap(l);if(q>.0008&&c.thick*x/c.l+.0014>=q){g.deep=deep;g.bite=l;g.G=q;return g}}
  return g
 }
 // A splinter that is pushed in nearly at the right place finds it by itself: a
 // hand's breadth along the joint there is one where it holds, and where the
 // stone gives least afterwards. Looked for while it comes up to the joint.
 function* seek(g,k){
  const {o}=g,x0=g.u*g.far,w=reachOf(o.s,o.yaw).x*.46,c=chip;let best=9,b=null
  for(const d of [0,.02,-.02,.04,-.04,.065,-.065,.09,-.09]){
   const x=x0+d;if(abs(x)>w)continue;const j=joint(o,x),e={...j,o};bites(e,k);if(e.deep<.010){yield;if(chip!==c)return;continue}
   yield;if(chip!==c)return;const list=[...o.bed.list,...padsOf(e,k)],give=rocks(o.s,o.yaw,list).give,cost=max(give,QUIET*.8)+abs(d)*.02;if(cost<best){best=cost;b=e}yield;if(chip!==c)return
  }
  if(b)for(const n of ['u','v','far','deep','bite','G'])g[n]=b[n]
 }
 function chipping(c,dt){
  c.t+=dt;const hand=pinch(c),e=smoothstep(c.t,0,.20);let to=v2,yaw=game.yaw,j=c.go
  if(!j&&over&&c.t>.25){const n=jointAt(over);if(n&&c.near?.o===n.o){n.t=c.near.t;n.side=c.near.side}c.near=n;j=n}else if(!j)c.near=null
  // Taken without being asked: it is held at the joint, opened, and goes back.
  if(c.lent){
   j=c.near=c.lent;if(c.t>2.9){c.lent=null;toss(c,c.home);live.add(j.o);return}
  }
  if(j){
   // The other hand leans, and the stone opens where the chip points. The hands
   // do not cross: on the left of a stone the left one has the chip.
   if(!c.go||!c.set)c.side=(c.side||1)*j.u<-.22?-(c.side||1):c.side||1;if(c.go)c.set=true
   const o=j.o,B=o.bed||(o.bed=bedOf(o,o).to(o.k));j.t=(j.t||0)+dt;if(o.leaned!==j.o)o.leaned=j.o
   const side=Math.sign(j.lean[0]*(o.at?.[0]||0)+j.lean[1]*(o.at?.[1]||0));if(side!==o.over){o.over=side;o.half=(o.half||0)+1}
   live.add(o);const list=B.run(dt,leaning(o,...j.lean,.8*smoothstep(j.t,.10,.24)));follow(o,true);knocks(o,list);palmAt(o,-c.side,j.lean,.16,'c');bow.at.set(o.x,o.k.h,o.z);bow.k=1;o.tended=now
  }
  if(c.go){
   const g=c.go,{o,u,v}=g,B=o.bed;g.push=(g.push||0)+dt
   if(!g.look&&g.push>.12&&g.w==null)g.look=seek(g,{h:B.h,a:B.a,b:B.b})
   if(g.look&&g.w==null&&finished(g.look)){g.no=!(g.deep>=.010);if(g.no)g.deep=.004;g.w=-.05}
   const w=g.w??-.05,left=(g.deep||0)-w;if(g.w!=null&&(g.w>-.05||c.mesh.position.distanceTo(v0.set(o.x+u*(g.far+.05+c.l/2),c.mesh.position.y,o.z+v*(g.far+.05+c.l/2)))<.008))g.w=min(g.deep,g.w+dt*clamp(left*9+.05,.05,.6))
   const l=g.far-(g.w??-.05)+c.l/2,x=o.x+u*l,z=o.z+v*l,y=height(o.x+u*(g.far-.012),o.z+v*(g.far-.012),o);yaw=Math.atan2(u,v)
   to.set(x,(y>-5?y:o.k.h-o.s.thick)+c.thick*.42+.0015,z);if(g.w>0){const n=Math.floor(g.w/.009);if(n!==g.n){g.n=n;const k=g.w/g.deep;say.breath(rnd(2600,3600)*(1+k*.5),.06+.05*k,.018,0,1.6,pan(x));say.tone(1500+900*k+rnd(-60,60),.012+.02*k,.022,0,1500+900*k,pan(x),.001)}}
   if(g.w!=null&&g.w>=g.deep-.0006){
    // It finds nothing to hold, or it bites.
    if(g.no){clack({...o.s,size:{x:.07,z:.05,y:.01},thick:.02,mass:.2},.12,.8,pan(x));c.go=null;c.near=null;live.add(o);fresh=o;o.last=now;api.log?.push(['skid',+now.toFixed(3),0,0,o.id])}
    else{
     o.pad.push(...padsOf(g,B));c.under=o;c.where='wall';say.tone(2650*rnd(.95,1.05),.05,.05,0,2600,pan(x),.001);say.breath(3900,.10,.014,0,1,pan(x));api.log?.push(['chip',+now.toFixed(3),+g.deep.toFixed(3),+g.G.toFixed(4),o.id])
     const k={h:B.h,a:B.a,b:B.b};o.bed=bedOf(o,o);o.bed.to(k);place3(c,to,yaw,1);chip=null;learn(.01);last=now
     // And at once one leans on it: does it hold?
     held=o;o.half=(o.half||0)+1;o.still=o.bed.still;test(o,.22);o.half=1;return
    }
   }
  }else if(j){const l=j.far+.055+c.l/2,o=j.o,y=height(o.x+j.u*(j.far-.012),o.z+j.v*(j.far-.012),o);to.set(o.x+j.u*l,(y>-5?y:o.k.h-o.s.thick)+.022,o.z+j.v*l);yaw=Math.atan2(j.u,j.v)}
  else{
   v0.set(-sin(game.yaw),0,-cos(game.yaw));v1.set(cos(game.yaw),0,-sin(game.yaw))
   if(over)to.set(over.x,height(over.x,wall.z)+.06,wall.z+.26),bow.k=0
   else{to.set(game.eye.x,game.eye.y-.42,game.eye.z).addScaledVector(v0,.52).addScaledVector(v1,.13*min(1,camera.aspect));bow.k=c.t<.3?.5:0;if(c.t<.3)bow.at.copy(c.home)}
  }
  place3(c,to,yaw,c.go&&c.go.w>-.05?1:.5,c.t<.17,dt)
  const s=c.side||1,H=s>0?R:L;H.m.compose(c.mesh.position,q0.setFromAxisAngle(UP,c.yaw??yaw),ONE);if(s<0)H.m.multiply(m0.makeScale(-1,1,1));H.m.multiply(hand.m);H.a=hand.a;H.key='chip'+c.t0;H.time=.17;H.keep=false;H.hurry=1;H.via=null;H.off=c.go?.09:.03;H.out=c.go?(outward.set(c.go.u,.25,c.go.v).normalize()):null;if(s>0)want.right=R;else want.left=L
 }
 const outward=V()
 // On its way it has a little weight; once at the joint it goes where it is pushed.
 function place3(c,to,yaw,k,wait,dt=1){
  c.yaw??=yaw;if(!wait){
   const p=c.mesh.position,w=15,q=c.pv??=V();c.yaw+=clamp(turned(yaw-c.yaw)*min(1,k*1.3),-4.6*dt,4.6*dt)
   if(k===1)p.copy(to);else{q.x+=((to.x-p.x)*w*w-1.9*w*q.x)*dt;q.y+=((to.y-p.y)*w*w-1.9*w*q.y)*dt;q.z+=((to.z-p.z)*w*w-1.9*w*q.z)*dt;q.clampLength(0,2.2);p.addScaledVector(q,dt)}
  }
  c.mesh.quaternion.setFromAxisAngle(UP,c.yaw-PI/2);c.mesh.updateMatrixWorld()
 }

 // ── A palm along the crown ───────────────────────────────────────────
 // It lays nothing and moves nothing. What lies well stays silent under it,
 // what rocks knocks once.
 function stroke(o){held=null;live.add(o);o.phase=null;line={at:o.x,y:null,o:null,was:o,t:0}}
 function stroking(dt){
  const l=line,at=press?.on;l.t+=dt;if(!at){line=null;return}
  const v=clamp((at.x-l.at)*14,-1.4,1.4);l.at+=v*dt;const x=l.at,z=wall.z+.045,y=height(x,z),o=owner&&owner.by!=='found'?owner:null,top=y>-5?y:l.y??bay.top
  l.y=l.y==null?top:near(l.y,top,22,dt)
  if(o!==l.o){if(l.o)l.o.half=(l.o.half||0)+1;l.o=o;if(o){o.half=(o.half||0)+1;if(o.quiet)say.breath(rnd(320,420),.10*min(1,abs(v)+.3),.05,0,.9,pan(x))}else say.breath(rnd(380,460),.06,.05,0,.9,pan(x))}
  if(o&&!o.quiet){const B=o.bed||(o.bed=bedOf(o,o).to(o.k));live.add(o);o.push=[x-o.x,z-o.z]}
  v1.set(x,l.y,z);ahead.set(-sin(game.yaw)+Math.sign(v||1)*.3,-.1,-cos(game.yaw));palm(v1,UP,ahead,1,R);R.key='along';R.time=.14;R.keep=true;R.off=.03;R.via=null;want.right=R;bow.at.copy(v1);bow.k=.5
  if(abs(v)>.05&&l.t%.05<dt)say.breath(rnd(800,1300),.030*min(1,abs(v)*2),.07,0,.8,pan(x))
 }

 // ── The pointer ──────────────────────────────────────────────────────
 const ray=new T.Raycaster(),plane=new T.Plane(),hitp=V()
 const cross=(r,y,out)=>{plane.set(UP,-y);return r.intersectPlane(plane,out)}
 const free=()=>held&&(held.phase==='carry'||held.phase==='reach'||held.phase==='strain')
 // The face of the wall is a line that the hands keep by themselves. One points
 // at the front of it and means the middle.
 const flush=z=>wall.z+clamp((z-wall.z)*.35,-.030,.014)
 // The place on the wall that is meant: the top of what lies there now. The
 // front of it counts too, and the side of a stone means the place beside it.
 function spot(r){
  ray.set(r.origin,r.direction);ray.far=9;const hit=ray.intersectObjects(laid.map(o=>o.mesh),false)[0]
  if(hit){
   const o=hit.object.userData.stone,n=v0.copy(hit.face.normal).applyQuaternion(o.mesh.quaternion);hitp.copy(hit.point)
   if(n.y<.5){
    if(abs(n.x)>.7)hitp.x+=Math.sign(n.x)*.06
    const t=height(hitp.x,wall.z);if(hitp.y<t-.24)return null;hitp.y=t;hitp.z=wall.z+.04
   }
   return hitp
  }
  let y=bay.top;for(let i=0;i<3;i++){if(!cross(r,y,hitp))return null;const h=height(clamp(hitp.x,bay.x0+.03,bay.x1-.03),wall.z);if(h>-5)y=h}
  return hitp.x>bay.x0-.05&&hitp.x<bay.x1+.05&&abs(hitp.z-wall.z)<wall.deep/2+.13?hitp:null
 }
 const reachable=o=>abs(o.mesh.position.x-game.eye.x)<4.6
 function pick(r){
  ray.set(r.origin,r.direction);ray.far=6
  // Small things first, with a finger's breadth of kindness.
  let c=null,d=.030;if(!held&&!chip)for(const k of chips){if(k.where==='air')continue;const q=r.distanceSqToPoint(k.mesh.position)**.5;if(q<d){d=q;c=k}}
  // The box they lie in is one thing: anywhere on it takes the nearest.
  if(!c&&!held&&!chip&&cross(r,.05,hitp)){let e=.13;for(const k of chips)if(k.where==='floor'&&abs(hitp.x-k.bay.spot.tray.x)<.155&&abs(hitp.z-k.bay.spot.tray.z)<.135){const q=hypot(k.mesh.position.x-hitp.x,k.mesh.position.z-hitp.z)-k.mesh.position.y;if(q<e){e=q;c=k}}}
  const hit=ray.intersectObjects(stones.filter(o=>o!==held&&reachable(o)).map(o=>o.mesh),false)[0],s=hit?.object.userData.stone,far=p=>r.origin.distanceTo(p)
  if(c&&(!hit||hit.distance>far(c.mesh.position)-.06))return {stone:c,distance:far(c.mesh.position),point:c.mesh.position.clone()}
  if(free()&&!goal){const h=ray.intersectObject(held.mesh,false)[0];if(h&&(!hit||h.distance<hit.distance)){
   // It hovers above the wall, and may be before the place that is meant. Only
   // where there is no wall behind it the stone itself is meant.
   const p=over&&!held.peek&&!held.roll&&!held.stuck?spot(r):null;if(!p)return {inHand:true,distance:h.distance,point:h.point};return {place:p.clone(),distance:far(p),point:p.clone()}}}
  if(held||chip){
   if(s?.where==='wall'&&s.bay!==bay)return {other:s.bay,distance:hit.distance,point:hit.point}
   if(s?.where!=='heap'){const p=spot(r);if(p)return {place:p.clone(),distance:far(p),point:p.clone(),stone:s}}
  }
  if(hit)return {stone:s,distance:hit.distance,point:hit.point,normal:hit.face.normal.clone().applyQuaternion(hit.object.quaternion)}
  if((held||chip)&&cross(r,.02,hitp)&&abs(hitp.x-bay.x)<SPAN/2&&hitp.z>wall.z+wall.deep/2&&hitp.z<wall.z+1.3)return {floor:hitp.clone(),distance:far(hitp),point:hitp.clone()}
  return null
 }
 // Where the pointer is on the back of a stone that the hands are on.
 const backOf=(o,r,out)=>cross(r,o.k.h+o.s.thick/2,out)
 // A stone that was laid long ago gives nowhere. It is only felt.
 const firm=o=>({h:o.k.h,a:0,b:0,pts:[],list:[],still:{...o.k,fast:true},calm:0,spread:1,at:()=>o.k.h,speed:()=>0,push(){},run:()=>[],to(){return this}})
 function pressed(r,hit,touchy){
  view=null;press={t:0,still:0,on:null,touchy,shove:false,spun:0}
  if(hit.other&&!hit.stone){enter(hit.other);if(held)goal=null;return true}
  if(held){
   const o=held
   if(free()){
    if(hit.inHand){press.twist=true;return true}
    if(hit.place&&!o.stuck){goal=goes(hit.place.x,flush(hit.place.z));press.place=true;press.on=hit.place.clone();return true}
    // A finger may be the first of two that turn it: wait until it lifts.
    if(hit.stone&&!hit.stone.chip&&hit.stone.where==='heap'){if(touchy)press.swap=hit.stone;else swap(o,hit.stone);return true}
    if(hit.floor){if(touchy)press.put=hit.point.clone();else letDown(o,hit.point);return true}
    return false
   }
   // Busy with one, and already the next: let that one lie.
   if(hit.stone&&hit.stone!==o&&(hit.stone.chip||hit.stone.where==='heap')){errand={o:hit.stone,t:0};if(o.phase==='test'||o.phase==='lean'||o.phase==='touch'){letgo(o);learn(.03)}return true}
   if(o.phase==='lean'||o.phase==='test'){press.on=backOf(o,r,V());press.from=press.on?.clone();press.base=press.on?.clone();press.lean=true}
   return true
  }
  if(chip){
   if(chip.go)return true
   if(chip.lent&&(hit.place||hit.stone?.where==='wall'))knows.chip=true
   chip.lent=null
   if(hit.place||hit.stone?.where==='wall'){const g=jointAt(hit.point);if(g){if(chip.near?.o===g.o)g.t=chip.near.t;chip.go=g;return true}return true}
   const c=chip;toss(c,hit.stone||c.home.distanceTo(hit.point)<.22?c.home:hit.point);if(hit.stone&&hit.stone!==c)errand={o:hit.stone,t:0};return true
  }
  let o=hit.stone;if(!o)return false
  if(o.chip||o.where==='heap'){
   if(o.bay!==bay)enter(o.bay)
   if(stones.some(s=>s.down)||abs(o.mesh.position.x-game.eye.x)>1.12){errand={o,t:0};return true}
   if(o.chip)knows.chip=true;take(o);press.took=o;return true
  }
  if(o.where==='wall'){
   if(o.bay!==bay){enter(o.bay);if(abs(hit.point.x-game.eye.x)>.95)return true}
   // The front of an old wall: the hand goes onto what lies above.
   if(!topmost(o)){if(o.by==='found'){height(hit.point.x,wall.z);if(!owner||!topmost(owner))return true;o=owner}else{take(o);return true}}
   // A palm first. Off again at once, and the hands close on it.
   const just=now-(o.put??-9)<.30
   held=o;o.phase='touch';o.t=0;o.t0=.10;o.told=false;o.part=0;o.over=null;o.half=(o.half||0)+1;o.hand=0
   if(o.by==='found')o.bed=firm(o);else if(!o.bed||!live.has(o))o.bed=bedOf(o,o).to(o.k)
   live.delete(o);o.still=o.bed.still;press.on=V(hit.point.x,hit.point.y,clamp(hit.point.z,o.z-.1,o.z+.1));press.from=press.on.clone();press.base=press.on.clone();press.lean=just||o.by==='found';o.spot=spotOn(o,press.on);o.turn=o.yaw
   return true
  }
  return false
 }
 // A splinter is thrown back.
 function toss(c,to){const t=.34,p=c.mesh.position;chip=null;c.where='air';c.to=to.clone();c.v=V((to.x-p.x)/t,(to.y+c.thick/2-p.y)/t+4.9*t,(to.z-p.z)/t);last=now}
 // Rather that one: this one goes back to where it came from.
 function swap(o,to){if(o.phase!=='carry'||to.where!=='heap')return;letDown(o,V(o.start.y<-5?bay.spot.x:o.start.x,.05,o.start.y<-5?bay.spot.z:o.start.z));errand={o:to,t:0};if(to.bay!==bay)enter(to.bay)}
 // Back onto the heap, laid and not thrown.
 function letDown(o,p){
  o.phase=null;held=null;goal=null;o.where='heap';o.bay=bay;o.roll=0;if(!bay.heap.includes(o))bay.heap.push(o);loose.leave(o);const l=wall.z+wall.deep/2+o.s.size.z/2+.02;let y=.0
  // On top of what lies there.
  for(const e of stones)if(e!==o&&e.where==='heap'&&hypot(e.mesh.position.x-p.x,e.mesh.position.z-max(p.z,l))<(e.s.span+o.s.span)*.72)y=max(y,e.mesh.position.y+e.s.thick/2)
  const from=V(o.x,o.k.h+o.sag,o.z),to=V(p.x,y+o.s.thick*.5+.030,max(p.z,l))
  // Follow the load back to the heap with the same grip. A long reach
  // needs more of the arm than setting it down by the feet.
  const speed=lerp(3.8,2.9,smoothstep(o.s.mass,4,17))
  o.down={t:0,from,to,duration:max(.30,1.5*from.distanceTo(to)/speed)};last=now
 }
 // still: the finger rests and only the head has moved.
 function moved(r,still=false){
  if(!press)return
  if(line){const p=cross(r,line.y??bay.top,V());if(p)press.on=p;return}
  const o=held;if(!o)return
  if(goal&&press.place){const s=spot(r);if(s&&!still){const z=flush(s.z),d=hypot(s.x-(goal.ax??goal.x),z-(goal.az??goal.z));if(d>.008){goal.x=goal.ax=s.x;goal.z=goal.az=z;goal.felt=false;goal.yaw=undefined;goal.better=null;feeling=null;press.still=0;press.on=s.clone()}}return}
  if(o.phase==='lean'||o.phase==='touch'||o.phase==='shove'||o.phase==='test'){
   const p=backOf(o,r,V());if(!p)return;if(still&&press.on&&o.phase!=='shove'){press.from?.add(p).sub(press.on);press.base?.add(p).sub(press.on)}press.on=p;press.from??=p.clone();press.base??=p.clone()
   // Leaning wanders over the back of the stone. Pulling it takes a real pull.
   if(o.phase!=='shove'&&p.distanceTo(press.from)>(press.touchy?.038:.030))press.shove=true
   return
  }
  // Taken and carried in one go, straight to the wall.
  if(press.took===o&&!o.stuck){const s=spot(r);if(s&&o.phase!=='reach'){aimAt(s);press.carry=true}else if(!s)over=null}
 }
 // The place that is pointed at. Trembling moves nothing.
 function aimAt(s){const z=flush(s.z);if(!over)over={x:s.x,z,at:now};else if(hypot(s.x-over.x,z-over.z)>.003){over.x=s.x;over.z=z;over.at=now}}
 function released(){
  const p=press;press=null;if(!p)return
  if(line){line=null;return}
  const o=held;if(!o)return
  if(p.twist){if(p.t<.35&&p.spun<.16)tipUp(o);else o.turn=square(o.turn);return}
  if(p.swap){if(p.t<.6)swap(o,p.swap);return}
  if(p.put){if(p.t<.45&&o.phase==='carry')letDown(o,p.put);return}
  if(o.phase==='touch'&&p.t<.24&&!p.shove&&!p.lean){lift(o);loose.leave(o);held=null;o.where='wall-off';take(o);return}
  if(p.carry&&over&&o.phase==='carry'){goal=goes(over.x,over.z);over=null}
 }
 const tipUp=o=>{knows.over=true;if(!flip(o)&&free()&&!o.roll)o.then='over'}
 // The one that was just laid and rocks: once more, and otherwise. It goes back
 // to the same place by itself, unless the pointer goes elsewhere.
 const again=()=>{const o=fresh;if(held||chip||line||!o||o.where!=='wall'||now-o.last>12||!topmost(o))return null;press=null;lift(o);loose.leave(o);const x=o.x,z=o.z;o.where='wall-off';take(o);o.home={x,z};return o}
 // What lies far behind is taken down.
 function forget(me){for(const o of [...me.laid,...me.heap,...me.chips]){if(o===held||o===chip||!o.chip&&o.bay!==me)continue;loose.leave(o);group.remove(o.mesh);o.mesh.geometry.dispose();const l=o.chip?chips:stones,i=l.indexOf(o);if(i>=0)l.splice(i,1);live.delete(o)}for(const m of me.still||[]){group.remove(m);m.geometry.dispose()}me.away=true}
 const api={
  name:'stones',group,stones,live,chips,want,bow,bays,height,filled,place,open,closed,log:null,wall,pick,down:pressed,move:moved,up:released,covered,topmost,reachOf,
  // Two fingers are there: what the first one began does not count.
  rest(){if(!press||!held)return;press.put=press.swap=null;if(goal&&press.place&&held.phase==='carry')goal=null;press.carry=press.place=false;press.took=null;press.twist=true;press.spun=1},
  // Whoever goes away puts down what he has in his hands.
  leave(){const o=held;press=null;over=null;line=null;errand=null;view=null;if(o&&free()){if(o.phase==='carry')letDown(o,V(o.start.x,.02,o.start.z));else{held=null;o.phase=null}}else if(o)letgo(o);if(chip)toss(chip,chip.home)},
  // Pointed at something that no stone can lie on: what is in the hands is
  // heaved that way once, and hangs back again.
  nod(r){const o=held;if(!o||o.phase!=='carry'||goal)return;o.heave=(o.heave??V()).copy(r.direction).setY(max(.15,r.direction.y+.5)).setLength(.055/(1+o.s.mass*.025));say.breath(rnd(320,420),.05,.12,0,.8,pan(o.x))},
  get laid(){return laid},get bay(){return bay},get held(){return held},get chip(){return chip},get pace(){return pace},set pace(v){pace=v},get dip(){return dip},get line(){return line},get goal(){return goal},get trial(){return trial},get over(){return over},get fresh(){return fresh},get phase(){return held?.phase||(line?'along':chip?'chip':null)},
  // Seen from above, how one reaches the pointer without a button: only a mouse.
  hover(r){
   if(!r||!held&&!chip){over=null;return}
   if(held&&!free()&&held.phase!=='tip')return
   const self=goal?.self?goal:chip?.lent;if(self){const d=v0.copy(r.direction).applyQuaternion(q0.copy(camera.quaternion).invert()),f=self.from??=[d.x/d.z,d.y/d.z];if(hypot(d.x/d.z-f[0],d.y/d.z-f[1])<.05){if(chip)over=null;return}if(chip)chip.lent=null;else{goal=null;held.home=null}}
   // The pointer on the stone itself does not chase it away. Only where the wall
   // is behind it one goes on along the wall.
   let on=false;if(held&&!goal){
    // Moving across a broad slab on the way to a joint isn't idle. Compare
    // the ray in eye space so the body leaning over it cannot fake a move.
    const d=v0.copy(r.direction).applyQuaternion(q0.copy(camera.quaternion).invert())
    if(held.aimX==null||hypot(d.x-held.aimX,d.y-held.aimY)>.003){
     held.aimX=d.x;held.aimY=d.y;held.calm=0
    }
    ray.set(r.origin,r.direction);ray.far=4;on=!!ray.intersectObject(held.mesh,false)[0]
   }
   const s=on&&(!over||held.peek||held.roll)?null:spot(r);if(s)aimAt(s);else if(!on)over=null
  },
  // What is under the pointer just now, as long as nothing is decided. As it is,
  // not as it is meant: the eyes stay on it while the body leans.
  meant(r){if(goal||!(held?.phase==='carry'||chip&&!chip.go))return null;ray.set(r.origin,r.direction);ray.far=9;return ray.intersectObjects(laid.map(o=>o.mesh),false)[0]?.point||cross(r,bay.top,V())},
  // For the shape of the pointer: what a press would do here.
  hot(r){const h=pick(r);if(!h)return '';if(h.inHand)return 'turn';if(h.place)return held?.stuck?'':'put';if(h.stone)return h.stone.chip||h.stone.where==='heap'?'take':h.stone.by==='found'?'':'take';return h.floor?'put':''},
  // A little further, as a thumb or a second finger takes it. It comes to rest
  // in the nearest quarter.
  turn(a){const o=held;if(press)press.spun+=abs(a);if(!o||!free())return;o.turn+=a;o.spun=now;if(goal){goal.yaw=undefined;goal.felt=false;feeling=null}},
  // One notch of a wheel: a quarter.
  quarter(n){let o=held;if(!o)o=again();if(!o)return;if(o.phase==='test'||o.phase==='lean'){if(o.quiet)return;letgo(o);fresh=o;o=again();if(!o)return}if(!free())return;o.turn=square(o.turn)+n*PI/2;o.spun=now;if(goal){goal.yaw=undefined;goal.felt=false;feeling=null}say.breath(rnd(700,1000),.03,.06,0,1,pan(o.x))},
  // The other side up.
  flip(){let o=held;if(o&&(o.phase==='test'||o.phase==='lean')&&!o.quiet){letgo(o);fresh=o;o=null}if(!o)o=again();if(o)tipUp(o)},
  tick(dt){
   now+=dt;tick=dt;want.right=want.left=null;bow.k=0
   if(press){press.t+=dt;press.still+=dt}
   // The next piece of wall is built while nobody is looking, a course a frame.
   if(growing){if(growing.next().done)growing=null}
   else for(let i=bay.i+1;i<=bay.i+(bay.done?3:2);i++)if(!bays[i]){grow(i);break}
   if(bays[bay.i-3]&&!bays[bay.i-3].away)forget(bays[bay.i-3])
   if(feeling&&held&&(goal||trial)){
    if(finished(feeling)){feeling=null;if(trial&&!goal){trial.done=true;trial.turn=held.turn}}
   }else feeling=null
   if(errand&&!held&&!chip&&!stones.some(o=>o.down)){const o=errand.o;errand.t+=dt;if(o.where!=='heap'&&!o.chip)errand=null;else{
     // Too far for the arms: a step towards it.
     const dx=o.mesh.position.x-game.eye.x;if(abs(dx)<1.12||errand.t>4){errand=null;take(o)}else bow.post.x=o.mesh.position.x-Math.sign(dx)*1.06
    }
   }else if(!held||held.phase!=='reach'&&held.phase!=='strain')bow.post.x=bay.x
   // When the last one still rocks, a moment for it: any press ends the look.
   // Whoever has pressed and then does nothing more is shown the way again.
   if((bay.fresh||bay.done)&&!bay.looked&&!view&&!errand&&!held&&!chip&&!press&&!live.size&&now-max(bay.at,last)>(bay.fresh?bay.odd?.75:0:1.6)){const f=bay.fresh;bay.fresh=false;if(!f||closed())finish()}
   // One rocks, nobody goes on, and he has never used a splinter: a hand fetches
  // one, shows where it would go, and brings it back. Twice, then never again.
  if(fresh&&!knows.chip&&knows.lent<2&&!fresh.lent&&!held&&!chip&&!line&&!press&&!errand&&!view&&!bay.done&&!live.size&&now-last>1.4&&fresh.where==='wall'&&fresh.by==='hand'&&!fresh.quiet&&topmost(fresh)&&!closed()){
   const o=fresh,c=bay.chips.filter(c=>c.where==='floor').sort((a,b)=>b.thick-a.thick)[0]
   if(c){o.lent=true;knows.lent++;take(c);fresh=o;c.lent=gaping(o)}
  }
  if(held)work(held,dt);else if(line)stroking(dt);else if(chip)chipping(chip,dt)
   for(const o of live){
    if(o===held||o.tended===now)continue
    if(o.push){const p=o.push;o.push=null;const list=o.bed.run(dt,leaning(o,...fit(o,p),.55));follow(o,true);knocks(o,list);continue}
    const list=o.bed.run(dt,null);follow(o);knocks(o,list)
    if(gone(o)){fall(o);continue}
    if(o.bed.calm>.16)settle(o)
   }
   for(const o of laid)if(o!==held&&!live.has(o)&&o.bed&&(o.lame||o.sway)&&sways(o)){show(o);if(o.flat&&o.pressed&&!o.said&&hypot(o.sway.a,o.sway.b)<.012){o.said=true;thud(o.s,.30,pan(o.x))}if(!o.flat)o.said=false}
   for(const o of stones)if(o.down){const d=o.down;d.t+=dt/d.duration;const e=smoothstep(d.t,0,1);o.x=lerp(d.from.x,d.to.x,e);o.z=lerp(d.from.z,d.to.z,e);o.k.h=lerp(d.from.y,d.to.y,e)+.04*sin(PI*e);o.k.a*=exp(-9*dt);o.k.b*=exp(-9*dt);o.phase='x';show(o);gripOn(o,dt);o.phase=null;bow.at.copy(d.to);bow.k=.5;if(d.t>=1){o.down=null;loose.free(o,o.s.verts,o.s.mass,o.mesh.position,o.mesh.quaternion,{v:V(0,-.2,0)})}}
   for(const c of chips)if(c.where==='air'){c.v.y-=9.8*dt;c.mesh.position.addScaledVector(c.v,dt);const low=c.v.y<0&&c.to?c.to.y:c.thick*.5+.002;if(c.mesh.position.y<low){c.mesh.position.y=low;c.to=null;c.where='floor';say.tone(2300*rnd(.9,1.1),.02,.03,0,2200,pan(c.mesh.position.x),.001);say.breath(3600,.05,.012,0,1,pan(c.mesh.position.x))}}
   // After the last slab: half a step back, the eyes along the wall, and on to
   // the next hole. The first press ends it.
   if(view){view.t+=dt;if(view.t>2)bay.looked=true;if(held||chip||press||errand)view=null;else{const n=bays[bay.i+1];bow.look=view.t<.12?null:view.t<2.1||!n?gaze.set(bay.x,bay.top*.72,wall.z):gaze.set(n.x-.10,n.top*.55,wall.z+.25);bow.post.back=view.t<.12?0:.34}}
   if(!view){bow.look=null;bow.post.back=0}
   // Whoever walks along the wall works where he stands.
   if(!held&&!chip&&!errand&&!view&&!press){const x=game.eye.x;if(abs(x-bay.x)>SPAN*.62){const n=bays[Math.round(x/SPAN)];if(n&&!n.away&&n.chips.length)enter(n)}}
   // What the body feels of it, and forgets again.
   const rest=held&&held.phase==='carry'?-.0021*min(held.s.mass,20):0;dipv+=((rest-dip)*130-15*dipv)*dt;dip+=dipv*dt
   if(now-last>9)pace=near(pace,1,.12,dt)
  },
  refresh(){},dispose(){for(const o of stones)loose.leave(o);scene.remove(group);hum?.stop()}
 }
 const gaze=V()
 // The first piece stands before anybody comes, and the two that can be seen
 // from there.
 {for(let i=start;i<start+3;i++){const b=raise(i);while(!b.next().done);}bay=bays[start];laid=bay.laid;bow.post.x=bay.x}
 return api
}
