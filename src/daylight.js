import {hasPoles} from './day/highRoof.js'
import * as T from 'three'
import {dress} from './day/dress.js'
import {ground,limits,sun,wallHead} from './site.js'
import {found} from './foundState.js'
import {meets,subtract,upperCut} from './day/frameCuts.js'
import {CANDELA as CANDLE,lamps as pool} from './lamps.js'
import * as country from './day/landscape.js'
import {YARD,dome,haze,yard} from './day/sky.js'

// The light of the place: one sun, the sky, and what of both gets into a stone
// house with hardly a window. A closed room here has a four hundredth of the
// light outside. So a room does not take a share of the sky as the meadow does,
// it is worked out: every opening and every gap in the roof, seen from a grid
// of points, with the light the walls throw back. A door that moves changes
// only how much its own part counts for.
//
// All brightness is in one unit, the one the sun and the sky of the meadow are
// written in. A lamp is worth more of it in the evening than at noon, and the
// eye opens in the dark. Both are done here and nowhere else.
//
// Pictures a material looks at: its own three, two shadows of the sun, one of
// the lamp, the rooms, the gaps. That is eight of the sixteen there are.
const {abs,atan,ceil,cos,exp,floor,hypot,log,max,min,round,sin,sqrt,tan,PI}=Math,RAD=PI/180
const {clamp,lerp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
export const phone=!!(globalThis.casaPhone??globalThis.matchMedia?.('(pointer:coarse)').matches)

// ── The hours ────────────────────────────────────────────────────────
// By the height of the sun in degrees. sun and sky: how strong, and which
// colour, the sky of a clear day. lux: how much of real light one unit of the
// sky stands for, and with it how bright a lamp looks. Then the picture of the
// sky: over the ridges, right above, and what still glows where the sun is or
// went. In October it stands no higher than half way up. So its light is warm
// all day, five times as strong as that of the sky, and shade is blue.
const raw=h=>new T.Color(h).toArray(),lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],tint=(h,l)=>{const c=raw(h),k=l/lum(c);return c.map(v=>v*k)}
const table=[
 //  height  sun            sky                    lux    low                 top                 glow
 [-16,0,   0xffb070, .105,0x7096ea,.34,    .215, 0x5877bd,.0125, 0x3a57a6,.0062, 0x6a78b0,.000],
 [-9, 0,   0xffa060, .20, 0x6f9ae8,.35,    .42, 0x5a80c6,.030,  0x34569f,.0125, 0x9a7a88,.010],
 [-4, 0,   0xff9450, .345, 0x7ba4ec,.41,    1.15, 0x7f9acb,.066,  0x3f66b0,.030,  0xf29058,.070],
 [0,  1.4, 0xff8a48, .92, 0x98afe6,.47,    100, 0xc3a8b4,.190,  0x527abb,.067,  0xff9a58,.17],
 [6,  6.2, 0xffb26c,1.42, 0xb0bfe8,.58,   2500, 0xe6cdbb,.400,  0x5b84c8,.130,  0xffb877,.16],
 [20, 10,  0xffdcb0,1.78, 0xb4ccf4,.72,   4900, 0xd3dee9,.600,  0x5489cc,.185,  0xffe2b8,.06],
 [40, 11.5,0xfff0dc,1.95, 0xbcd4f8,.80,   6150, 0xcfe0f0,.680,  0x4f86cb,.205,  0xfff2dc,.03]].map(([at,a,b,c,d,l,f,g,h,i,j,m,n])=>[at,a,...raw(b),c,...tint(d,l),log(f),...tint(g,h),...tint(i,j),...tint(m,n||1e-4)])
// Dry grass, and what the sun and the sky together make of it: that is what
// lights a wall from below. In fog it is dim, on a clear noon nearly as bright
// as the sky.
const MEADOW=[.215,.19,.135],below=h=>{for(let j=0;j<3;j++)h.earth[j]=MEADOW[j]*(h.skyHue[j]+h.sun*h.up*h.sunHue[j]/h.sky)}
export function hours(height,out={sun:0,sunHue:[0,0,0],sky:0,skyHue:[0,0,0],earth:[0,0,0],lux:1,low:[0,0,0],top:[0,0,0],glow:[0,0,0],up:0}){
 let i=0;while(i<table.length-2&&height>table[i+1][0])i++
 const a=table[i],b=table[i+1],k=smoothstep(height,a[0],b[0]),q=n=>a[n]+(b[n]-a[n])*k
 out.sun=q(1);out.sky=q(5);out.lux=exp(q(9));out.up=max(0,sin(height*RAD))
 for(let j=0;j<3;j++){out.sunHue[j]=q(2+j);out.skyHue[j]=q(6+j);out.low[j]=q(10+j);out.top[j]=q(13+j);out.glow[j]=q(16+j)}
 below(out);return out
}

// ── Rooms and their openings ─────────────────────────────────────────
// Where each wall lies, along which axis one looks through it, and which way
// is in. The passage runs between the houses, so they face it differently.
const face=(home,c,name)=>{
 const [a,b,p,q]=c.box
 return name==='hill'?[2,-1,q]:name==='valley'?[2,1,b]:name==='wood'||name==='pass'&&home==='sole'?[0,1,a]:[0,-1,p]
}
// Two slopes of a roof as frames: a corner, the way along the eaves, the way
// up, how long each is. The plane is the one the slabs lie on.
export function slopes(home,c){
 const [a,b,p,q]=c.box,s=c.over.side,k=tan(c.pitch*RAD),C=cos(c.pitch*RAD),S=sin(c.pitch*RAD),y=c.eave-k*s
 if(c.ridge==='x'){const g=c.over.gable,len=p-a+2*g,up=((q-b)/2+s)/C;return [{at:[a-g,y,b-s],u:[1,0,0],v:[0,S,C],len,up},{at:[a-g,y,q+s],u:[1,0,0],v:[0,S,-C],len,up}]}
 const len=q-b+c.over.hill+c.over.valley,z=b-c.over.valley,up=((p-a)/2+s)/C
 return [{at:[a-s,y,z],u:[0,0,1],v:[C,S,0],len,up},{at:[p+s,y,z],u:[0,0,1],v:[-C,S,0],len,up}]
}
// Trace a vertical line through the very same 3 by 3 sub-pixels that
// admit the light. A patched course, pole or roof window keeps the rain
// off the floor below it. Do not turn a small gap into a metre-wide leak.
export function rainTop(slopes,x,z){
 let y=-Infinity
 for(let i=0;i<slopes.length;i++){
  const q=slopes[i],f=q.f,across=f.u[0]!==0
  const u=across?x-f.at[0]:z-f.at[2]
  if(u<0||u>f.len)continue
  const rise=across?f.v[2]:f.v[0],v=(across?z-f.at[2]:x-f.at[0])/rise
  if(v<0||v>f.up)continue
  const height=f.at[1]+v*f.v[1],glass=q.pane?.box
  if(glass&&u>=glass[0]&&u<=glass[2]){
   // Include the curb between the cut and the raised glass.
   const up=.15/abs(rise)
   if(v<=glass[3]&&v+up*f.v[1]>=glass[1])y=max(y,height+up)
  }
  if(!q.lies)continue
  const a=min(q.w*3-1,floor(u*DOTS*3)),b=min(q.h*3-1,floor(v*DOTS*3))
  if(q.pic.bits[floor(b/3)*q.w+floor(a/3)]&(1<<(b%3*3+a%3)))y=max(y,height)
 }
 return y
}
// The joints of a wall are seven centimetres deep. So a room ends behind them,
// and with the door closed just behind the boards. As long as nobody has said
// how deep in the wall they hang, that is LEAF from the inner face.
const homes=['faggio','sole'],LEAK=.006,LEAF=.18
// How much of an opening is open before anybody touches it. Boards are shut
// until mix() says how far they stand open. A pane gives light by itself and
// never less than this: glass and bars of wood keep a fifth of it.
const BOARDS=new Set(['old','plank','board']),AT_REST={hole:1,bar:.85,filled:0},GLASS=.8
// The openings of one room. What is still as it was in `was` is the same
// object again, so whoever holds it need not ask whether something changed.
// A face can be taken back to its firm course independently of the next.
// Keep one record per physical slot, even when only an L remains. Bounds
// are for the reveal, tiles are the non-overlapping areas that admit light.
function openings(plan,home,room,was=[]){
 const c=plan[home],where=c.rooms[room],out=[]
 const add=(id,o,rest)=>{
  const filled=o.leaf==='filled',leaf=BOARDS.has(o.leaf),share=leaf?0:AT_REST[o.leaf]??GLASS,q={id,home,room,kind:o.leaf,at:o.at,hu:o.size[0]/2,y:o.sill+o.size[1]/2,hv:o.size[1]/2,filled,leaf,least:share,share,reach:0,top:0,low:0,sees:null,sunAt:new Float64Array(3),sunlit:[0,0],pic:null,...rest}
  q.key=[q.at,q.hu,q.y,q.hv,q.tiles,q.origin].join()
  const old=was.find(p=>p.id===id);if(old?.key===q.key){if(old.kind===q.kind)return out.push(old);q.reach=old.reach;q.top=old.top;q.low=old.low;q.sees=old.sees}else if(!q.next)look(plan,q)
  if(old?.leaf&&leaf)q.share=old.share
  out.push(q)
 }
 const wall=(id,o,tiles,origin)=>{
  const [axis,side,far]=face(home,c,id.split('.')[1])
  if(tiles){
   if(!tiles.length)return
   let a=Infinity,b=Infinity,x=-Infinity,y=-Infinity
   for(const [u,v,w,h] of tiles){a=min(a,u);b=min(b,v);x=max(x,w);y=max(y,h)}
   o={leaf:o.leaf,at:(a+x)/2,sill:b,size:[x-a,y-b]}
  }
  add(id,o,{axis,side,out:far,in:far+side*c.wall,tiles,origin,upper:!!tiles&&!origin})
 }
 for(const [id,o] of Object.entries(c.open)){
  if(o.room!==room||Array.isArray(o.at)||o.leaf==='shut')continue
  const cut=where.level&&upperCut(c,id.slice(0,id.lastIndexOf('.')))
  // Cladding has cutouts for every retained leaf or hole, but its solid
  // backing replaces the high part of an old filled slot.
  if(cut&&(cut.kind!=='boards'||o.leaf==='filled')){
   const [w,h]=o.size,box=[o.at-w/2,o.sill,o.at+w/2,o.sill+h]
   if(meets(box,cut.rect)){
    wall(id,o,subtract(box,cut.rect).filter(a=>a[2]-a[0]>1e-6&&a[3]-a[1]>1e-6),[o.at,o.sill+h/2])
    continue
   }
  }
  wall(id,o)
 }
 if(where.level&&c.upper?.kind!=='found')for(const id of c.firm.faces){
  const cut=upperCut(c,id)
  if(!cut||cut.kind==='boards')continue
  const [axis,side,far]=face(home,c,id.split('.')[1]),i=axis/2,j=1-i
  // The long house has a cross wall. Never give the far room its
  // neighbour's gable, or either room the length of the whole side.
  if(abs(where.box[i+(side<0?2:0)]-far-side*c.wall)>.01)continue
  if(cut.kind==='glass'){wall(id+'.upper',{leaf:'pane'},[cut.rect]);continue}
  const a=where.box[j],b=where.box[j+2],lo=c.firm.y
  const gable=(c.ridge==='x')===(axis===0),tiles=[]
  // A gable is triangular above the eaves. Paired strips put the ridge
  // on a division, so their integrated area equals the pitched opening.
  const n=gable?2*ceil((b-a)/.50):1
  for(let k=0;k<n;k++){
   const l=lerp(a,b,k/n),h=lerp(a,b,(k+1)/n),u=(l+h)*.5
   const top=axis?wallHead(c,u,far):wallHead(c,far,u)
   if(top>lo)tiles.push([l,lo,h,top])
  }
  wall(id+'.upper',{leaf:'hole'},tiles)
 }
 // A door from one room into the next shows each of them the other.
 if(room==='hill'||room==='view')for(const [id,o] of Object.entries(c.cross?.open||{})){
  const [z0,z1]=c.cross.z;add(id,o,room==='hill'?{axis:2,next:'view',side:1,in:z1,out:z0}:{axis:2,next:'hill',side:-1,in:z0,out:z1})
 }
 return out
}
const within=(b,x,z)=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]
const housed=(plan,x,y,z)=>{for(const h of homes){const c=plan[h];if(within(c.box,x,z)&&y<wallHead(c,x,z)+.06)return true}return false}
// How steep one looks up to the slope or a house, from a place along one way,
// and how far off that is.
let off=0
function rise(plan,x,y,z,dx,dz){
 let best=0;off=30;const see=(k,d)=>{if(k>best){best=k;off=d}}
 for(let d=.3;d<60;d+=d<14?.45:4){const X=x+dx*d,Z=z+dz*d;see((ground(X,Z)-y)/d,d);for(const h of homes)if(within(plan[h].box,X,Z))see((wallHead(plan[h],X,Z)+.1-y)/d,d)}
 return best
}
// What stands before an opening, the slope or the other house: how far away, how
// high, and where the foot of a wall is. From the floor one sees more sky over
// it than from the window, and from under the roof more of the ground.
function look(plan,o){
 let steep=0,far=0;for(const turn of [-.6,0,.6]){const f=-o.side*cos(turn),g=sin(turn),k=o.axis?rise(plan,o.at,o.y,o.out,g,f):rise(plan,o.out,o.y,o.at,f,g);steep+=atan(k)/3;far+=off*cos(turn)/3}
 o.reach=far;o.top=o.low=o.y+tan(steep)*far
 const at=e=>{const f=o.out-o.side*e;return o.axis?[o.at,f]:[f,o.at]};if(homes.some(h=>within(plan[h].box,...at(far+.4))))o.low=ground(...at(far-.2))
}
// Does the sun reach a point outside?
function clear(plan,x,y,z,s){
 for(let t=.25;t<44;t*=1.33){const X=x+s[0]*t,Y=y+s[1]*t,Z=z+s[2]*t;if(ground(X,Z)>Y||housed(plan,X,Y,Z))return false}
 return true
}
// The places one sees through an opening: the ground before it and, over the
// passage, the wall of the other house. what(x,y,z,wall) says how bright one is.
// Two answers: what lies below, and what stands upright before one.
const SIDEWAYS=[-.8,0,.8],HEIGHTS=[-.6,.1,.8]
function before(plan,o,what){
 const sum=[0,0],n=[0,0]
 for(const g of SIDEWAYS)for(let d=.5;d<7;d+=1.1){
  const f=o.out-o.side*d,u=o.at+g*(.4+d*.5),x=o.axis?u:f,z=o.axis?f:u,h=homes.find(h=>within(plan[h].box,x,z))
  if(!h){n[0]++;sum[0]+=what(x,ground(x,z)+.05,z,false);continue}
  // Behind the wall there is nothing more to see.
  const e=plan[h].box[(o.axis?1:0)+(o.side<0?0:2)]+o.side*.05;n[1]++;for(const y of HEIGHTS)sum[1]+=what(o.axis?u:e,o.y+y,o.axis?e:u,true)/3;break
 }
 const low=sum[0]/max(1,n[0]);return [low,n[1]?sum[1]/n[1]:low]
}
// The share of the sky that lights those places. In the passage it is less than
// half, and what they give back is a fifth of that.
const sees=(plan,o)=>before(plan,o,(x,y,z,wall)=>{
 let sum=0
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4,dx=sin(a),dz=cos(a),h=atan(rise(plan,x,y,z,dx,dz))
  if(wall){const c=(o.axis?dz:dx)*o.side;if(c>0)sum+=c*((PI/2-h)/2-sin(2*h)/4)/4}else sum+=cos(h)**2/8
 }
 return sum
})
// How much sun falls on them, one if it stood straight above all of them.
function front(plan,o,s){
 const q=o.sunAt;if(hypot(q[0]-s[0],q[1]-s[1],q[2]-s[2])<.03)return o.sunlit
 q[0]=s[0];q[1]=s[1];q[2]=s[2]
 return o.sunlit=before(plan,o,(x,y,z,wall)=>{const k=max(0,wall?s[o.axis]*o.side:s[1]);return k&&clear(plan,x,y,z,s)?k:0})
}

const STEP=.28,six=new Float64Array(18)
// Light that arrives at p from a small piece of brightness one, on faces that
// look the six ways, or on one face with the normal n. Sky, ground and the wall
// opposite apart. `o` is the opening, none of them where only sky is behind.
function drop(p,n,X,Y,Z,cosine,A,o){
 const x=X-p[0],y=Y-p[1],z=Z-p[2],r2=x*x+y*y+z*z,r=sqrt(r2),w=cosine*A/(r2+A*.3)/PI;let k=1,m=0
 if(o){const soft=.03*o.reach+.04,h=Y+y/max(1e-4,abs(o.axis?z:x))*o.reach;k=smoothstep(h,o.top-soft,o.top+soft);if(o.low<o.top)m=(1-k)*smoothstep(h,o.low-soft,o.low+soft)}
 const g=1-k-m
 if(n){const c=(x*n[0]+y*n[1]+z*n[2])/r*w;if(c>0){six[0]+=c*k;six[6]+=c*g;six[12]+=c*m}return}
 for(let i=0;i<3;i++){const d=i?i>1?z:y:x,j=2*i+(d>0?0:1),c=abs(d)/r*w;six[j]+=c*k;six[j+6]+=c*g;six[j+12]+=c*m}
}
// An opening in a thick wall: the outer edge of it, as far as the inner one
// lets it be seen.
function pour(p,n,o){
 const a=o.axis,b=2-a,d=(p[a]-o.in)*o.side,t=abs(o.out-o.in),D=max(.06,d+t)
 let u0=o.at-o.hu,u1=o.at+o.hu,v0=o.y-o.hv,v1=o.y+o.hv
 if(d>.001){const s=(d+t)/d;u0=max(u0,p[b]+(u0-p[b])*s);u1=min(u1,p[b]+(u1-p[b])*s);v0=max(v0,p[1]+(v0-p[1])*s);v1=min(v1,p[1]+(v1-p[1])*s)}
 if(u1-u0<1e-4||v1-v0<1e-4)return
 if(o.tiles&&o.tiles.length>1){
  for(let i=0;i<o.tiles.length;i++){
   const q=o.tiles[i]
   sample(p,n,o,D,max(u0,q[0]),min(u1,q[2]),max(v0,q[1]),min(v1,q[3]),o.tiles.length>4)
  }
 }else sample(p,n,o,D,u0,u1,v0,v1,false)
}
function sample(p,n,o,D,u0,u1,v0,v1,strip){
 if(u1-u0<1e-4||v1-v0<1e-4)return
 const a=o.axis,nu=strip?1:clamp(ceil((u1-u0)/.2),2,6),nv=clamp(ceil((v1-v0)/.2),2,8),A=(u1-u0)*(v1-v0)/nu/nv
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const u=u0+(u1-u0)*(i+.5)/nu,v=v0+(v1-v0)*(j+.5)/nv,x=a?u:o.out,z=a?o.out:u
  drop(p,n,x,v,z,D/hypot(p[0]-x,p[1]-v,p[2]-z),A,o.next?null:o)
 }
}
// Gaps in a roof or between stones: small, many, and each just a point.
// The pane stands 15 cm above the cut, measured along the slope normal.
// Project each sample to the glass and take the area clear of both curbs.
// x,y,z point from the room outwards. d is their outward normal component.
function skylight(h,x,y,z,d){
 const {box:b,f}=h.pane,a=h.box,t=.15/d
 const u=(f.u[0]*x+f.u[2]*z)*t,v=(f.v[0]*x+f.v[1]*y+f.v[2]*z)*t
 const w=min(b[2],a[2]+u)-max(b[0],a[0]+u),l=min(b[3],a[3]+v)-max(b[1],a[1]+v)
 return w>0&&l>0?GLASS*w*l/((a[2]-a[0])*(a[3]-a[1])):0
}
function seep(p,n,{list,o}){
 for(let i=0;i<list.length;i++){
  const h=list[i],x=p[0]-h.at[0],y=p[1]-h.at[1],z=p[2]-h.at[2],d=x*h.n[0]+y*h.n[1]+z*h.n[2]
  if(d<=0)continue
  const g=h.pane?skylight(h,-x,-y,-z,d):1
  if(g>0)drop(p,n,h.at[0],h.at[1],h.at[2],d/(hypot(x,y,z)||1),h.A*g,o)
 }
}

// AGAIN is what the ground and the walls outside throw to and fro.

// ── One room ─────────────────────────────────────────────────────────
const OWN=[.0008,.00095,.0012],WALL=[.180,.170,.152],BOARD=[.215,.185,.150],LID=[.120,.108,.090],EARTH=[.21,.20,.14],NONE=[0,0],AGAIN=1.15
const underfoot=word=>word==='planks'||word==='larch'?BOARD:word==='slabs'?WALL:LID
// What never changes about it: its box, the grid, and floor, walls and roof in
// a few large pieces that throw light back.
function chamber(plan,home,name){
 const c=plan[home],r=c.rooms[name],[x0,z0,x1,z1]=r.box,up=r.level===1,lo=c.floors[r.level],roof=up?(x,z)=>wallHead(c,x,z)-.03:()=>c.floors[1]-c.deck-.01
 const mx=(x0+x1)/2,mz=(z0+z1)/2,hi=up?wallHead(c,(c.box[0]+c.box[2])/2,(c.box[1]+c.box[3])/2):c.floors[1]-c.deck
 // The grid goes on through the thickness of the walls, so that the sides of a
 // doorway get their light from it too. Between two rooms it ends in the wall.
 const edge=[0,1,2,3].map(i=>abs(abs(r.box[i]-c.box[i])-c.wall)<.02?c.box[i]:(r.box[i]+(c.cross?i===1?c.cross.z[0]:c.cross.z[1]:r.box[i]))/2)
 const a=[edge[0],lo-.06,edge[1]],b=[edge[2],hi+.04,edge[3]],n=[0,1,2].map(i=>max(2,ceil((b[i]-a[i])/STEP)+1)),m=n.map(v=>max(2,ceil(v/2.4)+1)),N=n[0]*n[1]*n[2],M=m[0]*m[1]*m[2]
 // A piece is given by its middle and its two sides. Nine points stand for it, or
 // a corner would get too little from the wall right beside it and too much from
 // the bright one opposite.
 const plates=[],plate=(c0,n0,u,v,hue)=>{const at=[];for(const i of [-1,0,1])for(const j of [-1,0,1])at.push(...c0.map((e,k)=>e+(u[k]*i+v[k]*j)/3));plates.push({c:c0,n:n0,A:hypot(...u)*hypot(...v),at,hue})}
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)plate([lerp(x0,x1,(i+.5)/3),lo+.01,lerp(z0,z1,(j+.5)/3)],[0,1,0],[(x1-x0)/3,0,0],[0,0,(z1-z0)/3],underfoot(r.floor))
 for(const [axis,at,s] of [[0,x0,1],[0,x1,-1],[2,z0,1],[2,z1,-1]])for(let i=0;i<3;i++){
  const u=axis?lerp(x0,x1,(i+.5)/3):lerp(z0,z1,(i+.5)/3),x=axis?u:at,z=axis?at:u,h=roof(x,z)-lo,w=(axis?x1-x0:z1-z0)/3
  for(const k of [.25,.75])plate([axis?u:at+s*.01,lo+h*k,axis?at+s*.01:u],axis?[0,0,s]:[s,0,0],axis?[w,0,0]:[0,0,w],[0,h/2,0],WALL)
 }
 const slant=up?c.pitch*RAD:0
 for(const s of [-1,1])for(const t of [-1,1]){
  const along=c.ridge==='x',x=along?mx+t*(x1-x0)/4:mx+s*(x1-x0)/4,z=along?mz+s*(z1-z0)/4:mz+t*(z1-z0)/4
  const i=along?0:2,m=[0,-cos(slant),0],u=[0,0,0],v=[0,0,0];m[2-i]=-s*sin(slant);u[i]=(i?z1-z0:x1-x0)/2;v[2-i]=(i?x1-x0:z1-z0)/2;v[1]=-s*tan(slant)*v[2-i];plate([x,roof(x,z)-.02,z],m,u,v,LID)
 }
 const P=plates.length,G=new Float32Array(P*P)
 plates.forEach((p,i)=>{for(let k=0;k<27;k+=3){const at=p.at.slice(k,k+3);for(let j=0;j<P;j++)if(i!==j)G[i*P+j]+=seen(at,p.n,plates[j])}whole(G,i*P,P)})
 const F=k=>new Float32Array(k),room={
  home,name,c,box:r.box,floor:lo,top:hi,up,roof,edge,a,b,n,step:n.map((v,i)=>(b[i]-a[i])/(v-1)),N,m,M,plates,P,G,
  // `openings` and `holes` as they are now, `sets` the light of each as far as
  // it has been worked out.
  openings:[],holes:new Map(),gaps:[],sets:[],nodes:null,knots:null,K:null,
  light:F(N*18),back:F(P*3),D:F(P*3),E:F(P*3),coarse:F(M*6),deep:F(m[0]*m[1]*n[2]),tall:F(m[0]*n[1]*n[2]),mean:0,last:0,ready:false,stale:true,dirty:false,mark:F(8),marks:-1,
  at:(p,v,out=[0,0,0])=>arriving(room,p,v,out)}
 return room
}
// How much of what p sees, looking along n, is the plate q.
function seen(p,m,{at,n,A}){
 let sum=0;A/=9
 for(let k=0;k<27;k+=3){
  const x=at[k]-p[0],y=at[k+1]-p[1],z=at[k+2]-p[2],r2=x*x+y*y+z*z,g=-(x*n[0]+y*n[1]+z*n[2]),h=x*m[0]+y*m[1]+z*m[2]
  if(g>0&&h>0)sum+=g*h/r2*A/(r2*PI+A)
 }
 return sum
}
// A room is closed, so from every place the plates together fill the view.
function whole(row,at,P){let s=0;for(let j=0;j<P;j++)s+=row[at+j];if(s>0)for(let j=0;j<P;j++)row[at+j]/=s}
// A point inside a wall takes the light of the nearest place in the room, one
// in an opening stays there. The stones beside an opening are lit through it,
// so a point in them that is no further off than the grid is wide goes there
// too, or the sides of every doorway would fade to the black of the room. Only
// near the inner face it does not, or the floor beside the door would shine.
function settle(r,list,p){
 for(const o of list){
  const i=o.axis,j=2-i,d=(o.in-p[i])*o.side;if(d<-.03)continue
  const deep=d>.4*r.step[i],u=deep?r.step[j]:.02,v=deep?r.step[1]:.05
  if(abs(p[j]-o.at)<o.hu+u&&abs(p[1]-o.y)<o.hv+v){p[j]=clamp(p[j],o.at-o.hu+.03,o.at+o.hu-.03);p[1]=clamp(p[1],o.y-o.hv+.03,o.y+o.hv-.03);return}
 }
 const [x0,z0,x1,z1]=r.box;p[0]=clamp(p[0],x0+.03,x1-.03);p[2]=clamp(p[2],z0+.03,z1-.03);p[1]=clamp(p[1],r.floor+.02,max(r.floor+.1,r.roof(p[0],p[2])-.02))
}
// All points of a grid, and which of them have moved since `was`.
function spread(r,list,n,was){
 const at=new Float32Array(n[0]*n[1]*n[2]*3),moved=[],p=[0,0,0];let i=0
 for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++,i+=3){
  p[0]=lerp(r.a[0],r.b[0],x/(n[0]-1));p[1]=lerp(r.a[1],r.b[1],y/(n[1]-1));p[2]=lerp(r.a[2],r.b[2],z/(n[2]-1));settle(r,list,p);at.set(p,i)
  if(!was||was[i]!==at[i]||was[i+1]!==at[i+1]||was[i+2]!==at[i+2])moved.push(i/3)
 }
 return {at,moved}
}
const WAYS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
// The light of one opening, or of the gaps in one place, at every point: first
// what comes from the sky, then what comes from below. `old` is the same thing
// before, and only the points that have moved are asked again. It stops now and
// then, so that nobody has to wait for all of it.
function* gather(r,{at,moved},old,src){
 const {N,P,plates}=r,p=[0,0,0],from=src.list?seep:pour,what=src.list?src:src.o
 if(old&&!moved.length)return Object.assign(src,{sky:old.sky,low:old.low,wall:old.wall,plates:old.plates})
 const s=Object.assign(src,{sky:old?old.sky.slice():new Float32Array(N*6),low:old?old.low.slice():new Float32Array(N*6),wall:old?old.wall.slice():new Float32Array(N*6),plates:old?old.plates:new Float32Array(P*3)}),n=old?moved.length:N
 for(let j=0;j<n;j++){
  const i=old?moved[j]:j;p[0]=at[3*i];p[1]=at[3*i+1];p[2]=at[3*i+2];six.fill(0);from(p,null,what)
  for(let d=0;d<6;d++){s.sky[d*N+i]=min(1,six[d]);s.low[d*N+i]=min(1,six[d+6]);s.wall[d*N+i]=min(1,six[d+12])}
  if((j&15)===15)yield
 }
 if(!old)for(let i=0;i<P;i++){const q=plates[i];six.fill(0);for(let k=0;k<27;k+=3){for(let j=0;j<3;j++)p[j]=q.at[k+j];from(p,q.n,what)}for(let j=0;j<3;j++)s.plates[3*i+j]=min(1,six[6*j]/9);if((i&3)===3)yield}
 return s
}
// Works out what is missing in a room, a little at a time. Meanwhile it stays
// as it was, and then all of the new is there at once.
function* renew(r,plan){
 const list=r.openings,holes=[...r.holes],{M,P,plates}=r,nodes=spread(r,list,r.n,r.nodes),knots=spread(r,list,r.m,r.knots);yield
 const K=r.K?r.K.slice():new Float32Array(M*6*P),p=[0,0,0]
 for(const [j,i] of knots.moved.entries()){
  for(let d=0;d<3;d++)p[d]=knots.at[3*i+d]
  for(let w=0;w<6;w++){const at=(6*i+w)*P;for(let q=0;q<P;q++)K[at+q]=seen(p,WAYS[w],plates[q]);whole(K,at,P)}
  if((j&15)===15)yield
 }
 const had=id=>r.sets.find(s=>s.id===id),sets=[],fresh=()=>({a:new Float64Array(3),b:new Float64Array(3),e:new Float64Array(3)})
 for(const o of list){if(!o.next&&!o.sees){o.sees=sees(plan,o);yield}if(!o.filled){const old=had(o.id);sets.push(yield* gather(r,nodes,old?.key===o.key?old:null,{id:o.id,o,key:o.key,...fresh()}))}}
 for(const [id,{list:l,o}] of holes)if(l.length){const old=had(id);sets.push(yield* gather(r,nodes,old?.list===l?old:null,{id,o,list:l,...fresh()}))}
 return {nodes:nodes.at,knots:knots.at,K,sets}
}
// The light at a place for a face that looks along v.
const cell=new Int32Array(3),part=new Float64Array(3)
function arriving(r,p,v,out){
 const {n,a,step,N,light}=r;for(let i=0;i<3;i++){const g=clamp(((i?i>1?p.z:p.y:p.x)-a[i])/step[i],0,n[i]-1.001);cell[i]=g;part[i]=g-cell[i]}
 const at=cell[0]+n[0]*(cell[1]+n[1]*cell[2]),x=v.x*v.x,y=v.y*v.y,z=v.z*v.z,X=(v.x>0?0:1)*N+at,Y=(v.y>0?2:3)*N+at,Z=(v.z>0?4:5)*N+at
 for(let j=0;j<3;j++){
  let e=0
  for(let k=0;k<8;k++){const w=(k&1?part[0]:1-part[0])*(k&2?part[1]:1-part[1])*(k&4?part[2]:1-part[2]);if(w){const q=6*N*j+(k&1)+n[0]*((k>>1&1)+n[1]*(k>>2));e+=w*(x*light[X+q]+y*light[Y+q]+z*light[Z+q])}}
  out[j]=e
 }
 return out
}
// Where a ray of the sun ends inside.
function land(r,p,s,out){
 const b=r.box;let t=99;for(let i=0;i<3;i+=2)if(s[i])t=min(t,((s[i]>0?b[i?1:0]:b[i?3:2])-p[i])/-s[i]);if(s[1]>0)t=min(t,(p[1]-r.floor)/s[1])
 if(!(t>.02))return null
 for(let i=0;i<3;i++)out[i]=p[i]-s[i]*t
 return out
}
// How much of a gap the sun finds open, by its slant and the thickness there.
const through=(h,s,plan)=>{
 const f=-(s[0]*h.n[0]+s[1]*h.n[1]+s[2]*h.n[2])
 if(h.pane){
  if(f<=.05)return 0
  const share=skylight(h,s[0],s[1],s[2],f),t=.15/f
  return share&&clear(plan,h.at[0]+s[0]*t,h.at[1]+s[1]*t,h.at[2]+s[2]*t,s)?f*share:0
 }
 if(!(f>0&&h.deep))return f
 const o=h.edge,t=h.back/f,b=2-o.axis;if(abs(h.at[b]+s[b]*t-o.at)>o.hu+.1||abs(h.at[1]+s[1]*t-o.y)>o.hv+.1)return 0
 return f*max(0,1-h.deep*sqrt(1-f*f)/f/h.wide)
}
const spot=[0,0,0],from=[0,0,0]
// A piece of sunlight of the size A ends on one of the plates.
function beam(r,p,A,now,s){
 if(!land(r,p,s,spot))return
 const {plates,P,D}=r;let i=0,d=1e9;for(let j=0;j<P;j++){const q=plates[j].c,e=(q[0]-spot[0])**2+(q[1]-spot[1])**2+(q[2]-spot[2])**2;if(e<d){d=e;i=j}}
 for(let j=0;j<3;j++)D[3*i+j]+=now.sun*A/plates[i].A*now.sunHue[j]
}
// Integrate each part of the outer opening once. Test the inner reveal
// against the whole aperture, not an imaginary jamb between two strips.
function sunlit(r,plan,now,s,o,k,f,u0,v0,u1,v1,n){
 const A=(u1-u0)*(v1-v0)*f*k/(5*n),t=abs(o.in-o.out)/f,b=2-o.axis
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){
  const u=lerp(u0,u1,(i+.5)/n),v=lerp(v0,v1,(j+.5)/5)
  from[o.axis]=o.out;from[b]=u;from[1]=v
  if(abs(u-s[b]*t-o.at)>o.hu||abs(v-s[1]*t-o.y)>o.hv||!clear(plan,from[0]-(o.axis?0:o.side*.05),v,from[2]-(o.axis?o.side*.05:0),s))continue
  beam(r,from,A,now,s)
 }
}
// All light of a room at one hour. `s` is the way to the sun, `flames` the list
// of claims, `unit` what one candela is worth by now, `next` the room behind an
// inner door.
const glow=new Float64Array(3)
function mix(r,plan,now,s,flames,unit,next){
 const {light,sets,plates,P,N,D,E,G,K,M,back:B,coarse,deep,tall}=r,sunny=now.sun>.004&&s[1]>0;D.fill(0)
 for(let q=0;q<sets.length;q++){
  const set=sets[q],o=set.o,k=set.k=o&&!set.list?(o.upper?o.share:LEAK+(1-LEAK)*o.share):1,{a,b,e}=set
  if(o?.next){if(next?.last){spotAt.set(o.at,o.y,o.out);facing.set(0,0,-o.side);arriving(next,spotAt,facing,glow)}else glow.fill(0);for(let j=0;j<3;j++)a[j]=glow[j]*k}
  else{
   // What the ground and the wall opposite give back, in the sun or not.
   const lit=o&&sunny?front(plan,o,s):NONE,see=o?o.sees:NONE
   for(let j=0;j<3;j++){const d=now.sky*now.skyHue[j],l=now.sun*now.sunHue[j];a[j]=d*k;b[j]=(see[0]*d+lit[0]*l)*EARTH[j]*AGAIN*k;e[j]=(see[1]*d+lit[1]*l)*WALL[j]*AGAIN*k}
  }
  for(let i=0;i<P;i++)for(let j=0;j<3;j++)D[3*i+j]+=set.plates[3*i]*a[j]+set.plates[3*i+1]*b[j]+set.plates[3*i+2]*e[j]
  // The sun itself through an open door ends as a bright patch somewhere.
  if(o&&!set.list&&!o.next&&sunny){
   const f=-s[o.axis]*o.side
   if(f>.02){
    if(o.tiles)for(let i=0;i<o.tiles.length;i++){
     const q=o.tiles[i]
     sunlit(r,plan,now,s,o,k,f,q[0],q[1],q[2],q[3],o.tiles.length>4?1:5)
    }
    else sunlit(r,plan,now,s,o,k,f,o.at-o.hu,o.y-o.hv,o.at+o.hu,o.y+o.hv,5)
   }
  }
 }
 if(sunny)for(let q=0;q<r.gaps.length;q++){const l=r.gaps[q].list;for(let i=0;i<l.length;i++){const h=l[i],f=through(h,s,plan);if(f>.05)beam(r,h.at,h.A*f,now,s)}}
 for(let c=0;c<flames.length;c++){
  const f=flames[c];if(f.room!==r.k||f.power<=.004)continue
  // Rough stone and its joints keep a quarter of what a flame throws on them.
  const e=.22*CANDLE*f.power*unit
  for(let i=0;i<P;i++){
   const {at,n}=plates[i];let g=0;for(let k=0;k<27;k+=3){const x=f.at.x-at[k],y=f.at.y-at[k+1],z=f.at.z-at[k+2],r2=x*x+y*y+z*z+.05,c=x*n[0]+y*n[1]+z*n[2];if(c>0)g+=c/sqrt(r2)/r2*e/9}
   D[3*i]+=f.hue.r*g;D[3*i+1]+=f.hue.g*g;D[3*i+2]+=f.hue.b*g
  }
 }
 // Back and forth between the walls. The third time hardly adds anything.
 for(let i=0;i<P;i++)for(let j=0;j<3;j++)B[3*i+j]=D[3*i+j]*plates[i].hue[j]
 for(let turn=0;turn<3;turn++){
  E.set(D);for(let i=0;i<P;i++)for(let q=0;q<P;q++){const g=G[i*P+q];if(g){E[3*i]+=g*B[3*q];E[3*i+1]+=g*B[3*q+1];E[3*i+2]+=g*B[3*q+2]}}
  for(let i=0;i<P;i++)for(let j=0;j<3;j++)B[3*i+j]=E[3*i+j]*plates[i].hue[j]
 }
 const mx=r.m[0],my=r.m[1],mz=r.m[2],nx=r.n[0],ny=r.n[1],nz=r.n[2];let sum=0
 for(let j=0;j<3;j++){
  for(let i=0;i<M*6;i++){let e=0;for(let q=0;q<P;q++)e+=K[i*P+q]*B[3*q+j];coarse[i]=e}
  // From the few points of the bounce to the many of the grid, one axis after
  // the other.
  for(let d=0;d<6;d++){
   for(let z=0,i=0;z<nz;z++){const Z=z*(mz-1)/(nz-1),q=min(mz-2,floor(Z)),f=Z-q;for(let k=0;k<mx*my;k++){const e=coarse[(k+mx*my*q)*6+d];deep[i++]=e+(coarse[(k+mx*my*(q+1))*6+d]-e)*f}}
   for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++){const Y=y*(my-1)/(ny-1),q=min(my-2,floor(Y)),f=Y-q,at=mx*(q+my*z);for(let x=0;x<mx;x++){const e=deep[at+x];tall[i++]=e+(deep[at+mx+x]-e)*f}}
   for(let k=0,i=(j*6+d)*N;k<ny*nz;k++)for(let x=0;x<nx;x++){const X=x*(mx-1)/(nx-1),q=min(mx-2,X|0),e=tall[k*mx+q];light[i++]=e+(tall[k*mx+q+1]-e)*(X-q)}
  }
  const to=j*6*N;for(let q=0;q<sets.length;q++){const {sky:S,low:L,wall:W,a,b,e}=sets[q],p=a[j],g=b[j],w=e[j];for(let i=0,n=N*6;i<n;i++)light[to+i]+=S[i]*p+L[i]*g+W[i]*w}
  // Flames without a lamp shine on the grid itself.
  for(let c=0;c<flames.length;c++){
   const f=flames[c];if(f.light||f.room!==r.k||f.power<=.004)continue
   const g=CANDLE*f.power*unit*(j?j>1?f.hue.b:f.hue.g:f.hue.r),at=r.nodes
   for(let i=0;i<N;i++){const x=f.at.x-at[3*i],y=f.at.y-at[3*i+1],z=f.at.z-at[3*i+2],r2=x*x+y*y+z*z+.09,k=g/r2/sqrt(r2);light[to+(x>0?0:N)+i]+=abs(x)*k;light[to+(y>0?2:3)*N+i]+=abs(y)*k;light[to+(z>0?4:5)*N+i]+=abs(z)*k}
  }
  // The low-light response preserves a hint of direction in the slivers
  // of winter sky. Only incident light contributes. A sealed surface keeps
  // exactly the old black level, and daylight keeps its measured lux.
  const toe=.012*(1-smoothstep(now.sky,.105,.39))
  for(let i=to,e=to+N*6,f=OWN[j]*OWN[j];i<e;i++){const l=light[i];sum+=light[i]=sqrt(l*l+f+toe*min(l,.00035))}
 }
 r.mean=sum/(N*18);r.dirty=false
}
const spotAt=V(),facing=V()

// ── Pictures of the gaps ─────────────────────────────────────────────
// Nine points in every square centimetre say whether something lies there.
export const DOTS=phone?50:100
const OPEN=Uint8Array.from({length:512},(_,b)=>{let k=9;while(b){b&=b-1;k--}return round(k*255/9)})
export function cover(w,h){
 const bits=new Uint16Array(w*h),F=DOTS*3,cut=[]
 return {w,h,bits,
  // One plate or pole, given by its corners in metres, or only the part of it
  // that lies in a rectangle of points.
  lay(pts,x0=0,y0=0,x1=w,y1=h){
   let lo=1e9,hi=-1e9;for(const p of pts){lo=min(lo,p[1]);hi=max(hi,p[1])}
   for(let r=max(y0*3,ceil(lo*F-.5)),e=min(y1*3-1,floor(hi*F-.5));r<=e;r++){
    const y=(r+.5)/F;cut.length=0
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(a[1]>y!==b[1]>y)cut.push((b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])}
    cut.sort((a,b)=>a-b)
    const row=floor(r/3)*w,shift=r%3*3
    for(let k=0;k+1<cut.length;k+=2)for(let s=max(x0*3,ceil(cut[k]*F-.5)),t=min(x1*3-1,floor(cut[k+1]*F-.5));s<=t;s++)bits[row+(s/3|0)]|=1<<shift+s%3
   }
  },
  // How open each point is, 0 to 255.
  picture(){return Uint8Array.from(bits,b=>OPEN[b])}
 }
}
// The bare spots of such a picture: middle, area, and how wide at least. Only
// those that begin in the rectangle. Where a roof is half gone the hole is no
// point any more, so a large one is handed on in squares of a foot.
const BIG=.12,FOOT=.3
let been=new Int32Array(0),queue=been,lap=0
export function spots(pic,w,h,least=.00005,x0=0,y0=0,x1=w,y1=h){
 const out=[],put=q=>{if(q.A/DOTS/DOTS>=least)out.push({u:q.u/q.A/DOTS,v:q.v/q.A/DOTS,A:q.A/DOTS/DOTS,box:[q.x0/DOTS,q.y0/DOTS,(q.x1+1)/DOTS,(q.y1+1)/DOTS]})}
 const none=()=>({A:0,u:0,v:0,x0:w,x1:0,y0:h,y1:0}),add=(s,k)=>{const x=k%w,y=k/w|0,q=pic[k]/255;s.A+=q;s.u+=q*(x+.5);s.v+=q*(y+.5);s.x0=min(s.x0,x);s.x1=max(s.x1,x);s.y0=min(s.y0,y);s.y1=max(s.y1,y)}
 if(been.length<w*h){been=new Int32Array(w*h);queue=new Int32Array(w*h)}lap++
 for(let y=y0;y<y1;y++)for(let i=y*w+x0,e=y*w+x1;i<e;i++){
  if(pic[i]<60||been[i]===lap)continue
  const s=none();let n=1;queue[0]=i;been[i]=lap
  for(let j=0;j<n;j++){
   const k=queue[j],x=k%w;add(s,k)
   if(x&&pic[k-1]>=60&&been[k-1]!==lap){been[k-1]=lap;queue[n++]=k-1}
   if(x<w-1&&pic[k+1]>=60&&been[k+1]!==lap){been[k+1]=lap;queue[n++]=k+1}
   if(k>=w&&pic[k-w]>=60&&been[k-w]!==lap){been[k-w]=lap;queue[n++]=k-w}
   if(k+w<w*h&&pic[k+w]>=60&&been[k+w]!==lap){been[k+w]=lap;queue[n++]=k+w}
  }
  if(s.A/DOTS/DOTS<=BIG){put(s);continue}
  const cells=new Map(),f=FOOT*DOTS;for(let j=0;j<n;j++){const k=queue[j],c=((k%w)/f|0)+1000*((k/w|0)/f|0);let q=cells.get(c);if(!q)cells.set(c,q=none());add(q,k)}
  for(const q of cells.values())put(q)
 }
 return out.sort((a,b)=>b.A-a.A)
}

// ── What every material shares ───────────────────────────────────────
// Plain float arrays and the elements of a list are handed on as they are when
// three copies a set of uniforms, so writing here reaches every material. The
// two pictures are made once, as large as they will ever have to be.
const ROW=7,MORE=64,set=n=>({value:new Float32Array(n)}),names=homes.flatMap(h=>Object.keys(found[h].rooms).map(k=>[h,k])),ROOMS=names.length
const size=[1,1,1],tiles=[]
for(const [h,name] of names){
 const c=found[h],r=c.rooms[name],w=c.wall,b=r.box,n=[b[2]-b[0]+2*w,(r.level?wallHead(c,(c.box[0]+c.box[2])/2,(c.box[1]+c.box[3])/2)-c.floors[1]:c.floors[1]-c.floors[0])+.1,b[3]-b[1]+2*w].map(v=>ceil(v/STEP)+1)
 tiles.push(size[2]);size[0]=max(size[0],n[0]);size[1]=max(size[1],n[1]*6);size[2]+=n[2]
}
// Behind the rooms in the same picture lies the yard, see day/sky.js.
const YARD_AT=size[2];size[0]=max(size[0],YARD.n[0]);size[2]+=YARD.n[2]
const field=new T.Data3DTexture(new Uint16Array(size[0]*size[1]*size[2]*4),...size)
Object.assign(field,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,needsUpdate:true})
// Every slope and every opening has one place in the picture of the gaps, for
// ever. It is as large as the largest frame the record allows there, so an
// opening can be changed as often as one likes. A hand's breadth between them
// keeps the smaller copies apart.
const GAP=ceil(.08*DOTS),SHEET=[0,0]
export const slots=new Map()
{
 const all=[];for(const h of homes){slopes(h,found[h]).forEach((f,i)=>all.push([h+i,f.len,f.up]));for(const [id,o] of Object.entries(found[h].open))if(!Array.isArray(o.at))all.push([id,max(o.size[0],o.max[0]),max(o.size[1],o.max[1])])}
 for(const q of all){q[1]=ceil(q[1]*DOTS-.001);q[2]=ceil(q[2]*DOTS-.001)}
 all.sort((a,b)=>b[2]-a[2]);const least=max(...all.map(q=>q[1]))+2*GAP
 // In rows, the tall ones first, in the width that leaves least over.
 for(let W=least;W<2*least;W+=8){
  const rows=[],put=new Map();let H=0
  for(const [id,w,h] of all){let s=rows.find(s=>s.x+w+2*GAP<=W);if(!s){rows.push(s={x:0,y:H});H+=h+2*GAP}put.set(id,{x:s.x+GAP,y:s.y+GAP,w,h});s.x+=w+2*GAP}
  if(!SHEET[0]||W*H<SHEET[0]*SHEET[1]){SHEET[0]=W;SHEET[1]=H;slots.clear();for(const [id,q] of put)slots.set(id,q)}
 }
}
const sheet=new T.DataTexture(new Uint8Array(SHEET[0]*SHEET[1]),...SHEET,T.RedFormat)
Object.assign(sheet,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,unpackAlignment:1,needsUpdate:true})
// Two slopes for each room under a roof, and all openings.
export const PANES=2*names.filter(([h,k])=>found[h].rooms[k].level).length+slots.size-4
export const light={dayRoom:{value:[field]},dayGaps:{value:[sheet]},dayBox:set(ROOMS*ROW*4),dayPane:set(PANES*12),dayRoof:set(16),dayDot:{value:new Float32Array(size.map(v=>1/v))},dayLamp:{value:new Float32Array(4).fill(-1)},dayWick:{value:new Float32Array([0,1,0,-1])},dayEye:{value:new Float32Array([1,0,1,-1])}}
for(const lib of Object.values(T.ShaderLib))if(lib.fragmentShader?.includes('<opaque_fragment>'))Object.assign(lib.uniforms,light)
const C=T.ShaderChunk,swap=(name,a,b)=>{if(!C[name].includes(a))throw Error('three has changed '+name);C[name]=C[name].replace(a,()=>b)}
// What the eye makes of a brightness. Four numbers: how wide it is, how far the
// head is inside, how much it leaves of the light out of doors, and which room
// the head is in. From the dark of a room the day is thirty times too bright,
// and a picture that keeps only one of the two shows either a black room or a
// white hole. The real eye has both: it takes each place by the light that
// falls there. So a room's own light says how much of the width of the eye it
// gets, and out of doors it is one number for everything, or the sun and the
// shade there would become alike. Colours of things do not count for it.
// A shader of its own puts this into its text, light.dayEye into its uniforms,
// and ends with dayShow(colour), or with dayOut(colour) for what is out of
// doors. What dazzles keeps its colour at first and turns white in the end, and
// has an end above, or the smoothed edge of a doorway is all steps.
// The same for a colour that is worked out here.
export const end=(r,g,b,to=[0,0,0])=>{const m=max(r,g,b),o=max(0,m-1.2),e=1.2+.15*o/(o+.6),k=o?e/m*(1-o/(o+3)):1,w=o?e*o/(o+3):0;to[0]=r*k+w;to[1]=g*k+w;to[2]=b*k+w;return to}
const EASE={from:1.5,by:.8,to:.6},LUM=[.2126,.7152,.0722]
export const ease=(light,wide,inside)=>wide*(1+EASE.by*max(0,light*wide/EASE.from-1))**(-EASE.to*inside)
export const eye=`uniform float dayEye[4];
vec3 dayEnd(vec3 c){float m=max(c.r,max(c.g,c.b)),o=max(0.,m-1.2);if(o<=0.)return c;m=(1.2+.15*o/(o+.6))/m;return mix(c*m,vec3(1.2+.15*o/(o+.6)),o/(o+3.));}
vec3 dayShow(vec3 c){return dayEnd(c*dayEye[0]);}
vec3 dayOut(vec3 c){return dayEnd(c*dayEye[2]);}
`
C.common+='\n'+eye
C.opaque_fragment+=`
#ifdef DAY_LIGHTS
gl_FragColor.rgb=dayEnd(gl_FragColor.rgb*dayWide);
#else
gl_FragColor.rgb=dayShow(gl_FragColor.rgb);
#endif
`
// Fog is laid over the picture last, in a colour that the eye has widened too.
// It is the air out of doors: of the way from the head to a place only that
// part counts which is not in a room, or every dark corner would shine through
// an open door like milk. Towards the sun the haze is brighter.
// Only the thickness is multiplied and the haze added. How the fog lies, and
// what colour it has where, may be somebody else's, before this or after it.
swap('fog_fragment','#ifdef USE_FOG',`#ifdef USE_FOG
float dayAir=1.;
#ifdef DAY_LIGHTS
if(dayFar>0.)dayAir=dayOutside();
#endif
if(dayAir>0.){`)
swap('fog_fragment','exp( - ','exp( - dayAir * dayAir * ')
swap('fog_fragment','fogFactor );\n#endif',`fogFactor );
#ifdef DAY_LIGHTS
if(dayFar>0.)gl_FragColor.rgb+=dayHaze(dot(dayTo,daySunTo),daySunHue)*dayEye[2]*fogFactor;
#endif
}
#endif`)
// The share of a flame that glass and tin around it send to all sides.
// It ends within the thickness of a wall, and so gently that nobody sees where.
export const GLOW=.085,glass=r=>{const k=Math.max(0,1-r*r/.3364);return GLOW*k*k}
// A flame is as large as a thumb and the glass round it as a fist, so a hand or
// a wall beside it does not turn all white. The corners of a
// room get what they got before.
export const FALL=[1.12,.18]
swap('lights_pars_begin','1.0 / max( pow( lightDistance, decayExponent ), 0.01 )',`${FALL[0]} / ( pow( lightDistance, decayExponent ) + ${FALL[1]} )`)
C.lights_pars_begin+=`
uniform highp sampler3D dayRoom[1];uniform sampler2D dayGaps[1];uniform vec4 dayBox[${ROOMS*ROW}],dayPane[${PANES*3}],dayRoof[4];uniform vec3 dayDot;uniform float dayLamp[4];uniform vec4 dayWick;
int dayAt=-1;float dayIn=0.,daySoft=0.,dayLid=0.,dayWide=1.,dayFar=0.;vec3 dayTo=vec3(0.),dayP=vec3(0.),daySunTo=vec3(0.),daySunHue=vec3(0.);
${haze}
// Which room a place belongs to, and how little of the open sky is left there.
// In a doorway one goes over into the other: daySoft, for the light of the sky,
// takes a hand's breadth more for that where the way is open.
void dayFind(vec3 q){
 float best=0.;vec4 w,h;
 for(int i=0;i<${ROOMS*ROW};i+=${ROW}){
  w=dayBox[i+2];h=dayBox[i+3];vec4 r=dayBox[i+4],d=vec4(q.x-w.x,q.z-w.y,w.z-q.x,w.w-q.z);
  float e=min(min(d.x,d.y),min(d.z,d.w));
  if(e<=best||q.y<h.x)continue;
  float top=min(h.y,r.x+r.y*(abs(r.w)-abs((r.w>0.?q.x:q.z)-r.z)))-q.y;
  if(top<=0.)continue;
  best=e;dayAt=i;dayLid=dayBox[i+6].w-top;
  float lid=h.y<50.?1.:smoothstep(0.,.03,top);vec4 u=dayBox[i+5],k=max(-u,vec4(0.));d+=max(u,vec4(0.));u=smoothstep(vec4(.08),vec4(.17)+k,d);
  dayIn=smoothstep(.08,.17,min(min(d.x,d.y),min(d.z,d.w)))*lid;daySoft=min(min(u.x,u.y),min(u.z,u.w))*lid;
 }
 // A shut leaf, or the stones that fill an opening, stand somewhere in the
 // thickness of the wall. What lies before them is out of doors, as wide as the
 // opening is and no wider, and what lies behind them is all room.
 if(best<=0.||best>1.)return;
 w=dayBox[dayAt+2];h=dayBox[dayAt+3];
 for(int i=int(h.z);i<int(h.z+h.w);i++){
  float shut=dayPane[i*3+2].z;bool z=abs(shut)>2.5;shut=fract(abs(shut));if(shut<.01)continue;
  vec4 a=dayPane[i*3],c=dayPane[i*3+1];vec2 m=vec2(z?q.z-a.z:q.x-a.x,q.y-a.y);float side=z?(w.x+w.z)*.5-a.x:(w.y+w.w)*.5-a.z,deep=(z?q.x-a.x:q.z-a.z)*sign(side);
  // Beside the opening that holds for the stones of the reveal, but not for the
  // joints of the wall next to them.
  float past=max(max(-m.x,m.x-a.w),max(-m.y,m.y-c.w));if(past>.25)continue;
  shut*=1.-smoothstep(.02,.07,past+min(deep,0.));deep=smoothstep(-.05,.012,deep);dayIn=mix(dayIn,deep,shut);daySoft=mix(daySoft,deep,shut);
 }
}
// Of the way from the head to this place, how much is not in a room.
float dayLeave(vec3 p,vec3 d,vec4 w){vec2 t=(mix(w.xy,w.zw,step(0.,d.xz))-p.xz)/(d.xz+vec2(1e-6));return clamp(min(t.x,t.y),0.,1.);}
float dayOutside(){vec3 d=dayP-cameraPosition;int h=int(dayEye[3]);return max(0.,1.-(dayIn>0.?dayIn*dayLeave(dayP,-d,dayBox[dayAt+2]):0.)-(h>=0?dayEye[1]*dayLeave(cameraPosition,d,dayBox[h+2]):0.));}
// The sky that is left between the houses: where it lies, and how much of it.
vec4 dayYard(vec3 p){
 vec3 g=(p-vec3(${YARD.at.map(v=>v.toFixed(3))}))*vec3(${YARD.step.map(v=>(1/v).toFixed(5))}),e=min(g,vec3(${YARD.n.map(v=>(v-1).toFixed(1))})-g);float k=clamp(min(e.x,min(e.y,e.z)),0.,1.);
 vec4 o=vec4(0.,.5,0.,.5);if(k<=0.)return o;
 return mix(o,textureLod(dayRoom[0],(g+vec3(.5,.5,${(YARD_AT+.5).toFixed(1)}))*dayDot,0.)*2.-1.,k);
}
// Six directions lie above each other in the picture, three of them count.
vec3 dayLight(vec3 p,vec3 n){
 vec4 a=dayBox[dayAt],s=dayBox[dayAt+1];vec3 g=clamp((p+n*.04-a.xyz)*s.xyz,vec3(0.),dayBox[dayAt+6].xyz)+.5,w=n*n,e=vec3(0.);
 g.z+=a.w;
 ${phone?'w-=min(w.x,min(w.y,w.z));w/=w.x+w.y+w.z;':''}
 if(w.x>0.)e+=w.x*textureLod(dayRoom[0],(g+vec3(0.,n.x>0.?0.:s.w,0.))*dayDot,0.).rgb;
 if(w.y>0.)e+=w.y*textureLod(dayRoom[0],(g+vec3(0.,n.y>0.?2.*s.w:3.*s.w,0.))*dayDot,0.).rgb;
 if(w.z>0.)e+=w.z*textureLod(dayRoom[0],(g+vec3(0.,n.z>0.?4.*s.w:5.*s.w,0.))*dayDot,0.).rgb;
 return e*${(1/MORE).toFixed(6)};
}
// One side of a picture of gaps lies along x or along z. Three vectors for each
// of them, because a phone may have no more than 224 for a whole material.
vec3 daySide(float k){return abs(k)>2.5?vec3(0.,0.,1.):vec3(1.,0.,0.);}
// Back along the sun to the roof, or to stones or boards in an opening. The sun
// is half a degree wide: a gap smaller than that makes a round and paler spot.
float dayGap(vec3 p,vec3 s,float far){
 vec4 h=dayBox[dayAt+3];float sum=0.;
 for(int i=int(h.z);i<int(h.z+h.w);i++){
  vec4 a=dayPane[i*3],c=dayPane[i*3+1],d=dayPane[i*3+2];vec3 b=daySide(d.z);
  if(d.z<0.)continue;
  vec3 N=cross(b,c.xyz);float f=dot(s,N);if(abs(f)<.03)continue;
  float t=dot(a.xyz-p,N)/f;
  // The stones round such a hole stand in the shadow of its own sides.
  if(t<0.||d.w>.028&&t*abs(f)<.2)continue;
  vec3 q=p+s*t-a.xyz;vec2 m=vec2(dot(q,b),dot(q,c.xyz));
  if(min(m.x,m.y)<0.||m.x>a.w||m.y>c.w)continue;
  // A glazed cut also opens the actual roof shadow geometry. Trust its
  // shadow, including intervening rafters. Only small cracks need recovery.
  if(d.w<0.){vec4 pane=dayRoof[int(-d.w)-1];if(all(greaterThanEqual(m,pane.xy))&&all(lessThanEqual(m,pane.zw)))return 0.;}
  float wide=max(.0046*t,.004);
  float lod=log2(max(1.,max(wide*${(DOTS*.95).toFixed(1)},far*${(DOTS*.0016).toFixed(3)})));
  vec3 e1=normalize(cross(s,abs(s.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),e2=cross(s,e1);e1-=s*dot(e1,N)/f;e2-=s*dot(e2,N)/f;
  vec2 u=vec2(dot(e1,b),dot(e1,c.xyz))*wide*.68,v=vec2(dot(e2,b),dot(e2,c.xyz))*wide*.68,o=d.xy+m*${DOTS}.,k=vec2(${(1/SHEET[0]).toFixed(9)},${(1/SHEET[1]).toFixed(9)});
  // It stands somewhere in the wall, and a low sun does not get past its edge.
  if(d.w>0.){vec4 w=dayBox[dayAt+2];float deep=b.x>.5?min(abs(a.z-w.y),abs(w.w-a.z)):min(abs(a.x-w.x),abs(w.z-a.x));vec2 e=m+vec2(dot(s,b),dot(s,c.xyz))*(deep/abs(f));if(min(e.x,e.y)<-.1||e.x>a.w+.1||e.y>c.w+.1)continue;}
  // A stone or a board is thick. What gets in at the front has to come out behind.
  vec2 thick=d.w>0.?vec2(dot(s,b),dot(s,c.xyz))/f*d.w*.5:vec2(0.);if(d.w>0.){o-=thick*${DOTS}.;}
  float g=${phone?'textureLod(dayGaps[0],o*k,lod+.6).r':`(textureLod(dayGaps[0],o*k,lod).r+textureLod(dayGaps[0],(o+u*${DOTS}.)*k,lod).r+textureLod(dayGaps[0],(o-u*${DOTS}.)*k,lod).r+textureLod(dayGaps[0],(o+v*${DOTS}.)*k,lod).r+textureLod(dayGaps[0],(o-v*${DOTS}.)*k,lod).r)*.2`};
  if(d.w>0.)g*=textureLod(dayGaps[0],(o+thick*2.*${DOTS}.)*k,lod).r;
  sum=max(sum,g);
 }
 return sum;
}
// Among the slabs, seen from below: where the picture has a gap the edges of the
// slabs round it are in the open air.
float dayHole(vec3 p){
 vec4 h=dayBox[dayAt+3];float sum=0.;
 for(int i=int(h.z);i<int(h.z+h.w);i++){
  vec4 a=dayPane[i*3],c=dayPane[i*3+1],d=dayPane[i*3+2];vec3 b=daySide(d.z),q=p-a.xyz;
  if(d.w>0.||abs(dot(q,cross(b,c.xyz)))>.25)continue;
  vec2 m=vec2(dot(q,b),dot(q,c.xyz));if(min(m.x,m.y)<0.||m.x>a.w||m.y>c.w)continue;
  sum=max(sum,smoothstep(.1,.45,textureLod(dayGaps[0],(d.xy+m*${DOTS}.)*vec2(${(1/SHEET[0]).toFixed(9)},${(1/SHEET[1]).toFixed(9)}),${phone?'.5':'1.5'}).r));
 }
 return sum;
}
// Whoever carries a lantern has the hand above its lid, in the shadow, and sees
// the side of it that looks away from the flame. But the glass and the tin shine
// too, from all around, so this hand is in the light. An arm's length away that
// is over. 'to' goes from the flame to the place.
float dayHand(vec3 n,vec3 to){float d=length(to),k=max(0.,1.-d*d/.3364);return ${GLOW}*k*k*(.55-.45*dot(n,to)/max(d,.0001));}
// The folded cap and pressed foot have radii of about 10 cm. Close
// to the tin their shadow has a core. The frosted glass fills it further
// out. h is distance along the actual lantern axis, positive towards the bail.
float dayIron(float r2,float h){
 float z=abs(h),side=max(0.,r2-h*h),up=step(0.,h);
 float gap=max(0.,z-mix(.137,.084,up)),blur=.026+.55*gap;
 float rim=mix(.095,.109,up)+.18*gap;
 float core=1.-smoothstep(max(0.,rim-blur),rim+blur,sqrt(side));
 float contact=core*smoothstep(.052,.093,z)*(1.-smoothstep(.0,.52,gap));
 return (1.-.91*contact)*(1.-.42*h*h/max(r2,.0001));
}
// Keep the measured inverse square light at one and two metres. At the
// glass soften the source and roll off highlights before material colour,
// leaving relief and the PCF shadow intact. No cap on the flame sprite.
float dayGlass(float r2,float exposure){
 float near=max(0.,1.-r2),base=r2+${FALL[1]},spread=base+.35*near*near;
 float hot=exposure*(${FALL[0]}/6.25)/spread;
 return base/spread*inversesqrt(1.+hot*hot);
}
// A lamp without a shadow stays in its room, one out of doors stays outside. At
// night it is hundreds of times brighter than what is on the other side, so it
// ends well before the room does, or the joints of the wall would shine.
float dayPass(float room){return room<-1.5?1.:room<-.5?1.-smoothstep(0.,.6,dayIn):float(dayAt)==room*${ROW}.?smoothstep(.4,1.,dayIn):0.;}
// From a dark room the eye takes a lamp that burns out of doors, or in the next
// room, as it takes the day in a doorway: bright, but one still sees the stones.
// What somebody carries is near, and that is left alone.
float dayDim(vec3 c,float near){
 float s=dayEye[3]>=0.&&float(dayAt)!=dayEye[3]?dayEye[1]:dayEye[1]*(1.-dayIn);s*=1.33*smoothstep(1.2,3.,near);
 return s>0.?pow(1.+${EASE.by}*max(0.,dot(c,vec3(${LUM}))*mix(dayEye[2],dayEye[0],dayIn)*${(1/EASE.from).toFixed(4)}-1.),-${EASE.to}*s):1.;
}
// Metal and glaze draw their own picture of the sky and the sun, from the
// colours of these two lights. In a dark room they would shine like out of
// doors. So from here on the two names mean what is left of them at this place.
#if NUM_DIR_LIGHTS>0
 DirectionalLight dayKey[NUM_DIR_LIGHTS];
#endif
#if NUM_HEMI_LIGHTS>0
 HemisphereLight dayAir[NUM_HEMI_LIGHTS];
#endif
#define DAY_LIGHTS
void dayBegin(){
 #if NUM_DIR_LIGHTS>0
 daySunHue=directionalLights[0].color;daySunTo=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
 for(int i=0;i<NUM_DIR_LIGHTS;i++)dayKey[i]=directionalLights[i];
 #endif
 #if NUM_HEMI_LIGHTS>0
 for(int i=0;i<NUM_HEMI_LIGHTS;i++)dayAir[i]=hemisphereLights[i];
 #endif
}
#define directionalLights dayKey
#define hemisphereLights dayAir
`
// The first piece of every main().
C.clipping_planes_fragment+='\n#ifdef DAY_LIGHTS\ndayBegin();\n#endif\n'
swap('lights_fragment_begin','IncidentLight directLight;',`IncidentLight directLight;
dayP=cameraPosition+(vec4(geometryPosition,0.)*viewMatrix).xyz;vec3 dayN=inverseTransformDirection(geometryNormal,viewMatrix);
dayFar=length(geometryPosition);dayTo=(dayP-cameraPosition)/max(dayFar,1e-4);
dayFind(dayP+dayN*.08);if(dayIn>0.&&dayLid>0.){float dayUp=1.-dayHole(dayP);dayIn*=dayUp;daySoft*=dayUp;}`)
swap('lights_fragment_begin','		RE_Direct( directLight, geometryPosition',`		#if UNROLLED_LOOP_INDEX < 4
		// Only a surface actually sampling the cube can rely on it to
		// block a wall. Other receivers use the same room test as a phone.
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		if(!receiveShadow)
		#endif
		directLight.color *= dayPass( dayLamp[ i ] );
		if(dayWick.w==float(UNROLLED_LOOP_INDEX)){
		 vec3 ray=geometryPosition-pointLight.position;
		 float r2=dot(ray,ray),wide=mix(dayEye[2],dayEye[0],daySoft);
		 directLight.color*=dayGlass(r2,dot(pointLight.color,vec3(${LUM}))*wide);
		 if(r2<.3364){
		  // The wrap under the handle obeys the same walls and shadow as
		  // the direct light. It reaches round the tin, never round a door.
		  reflectedLight.indirectDiffuse+=directLight.color*(2.*dayHand(geometryNormal,ray))*BRDF_Lambert(material.diffuseColor);
		 }
		 directLight.color*=dayIron(r2,dot((vec4(ray,0.)*viewMatrix).xyz,dayWick.xyz));
		}else{
		 directLight.color *= dayDim( directLight.color, length( pointLight.position ) );
		 #if UNROLLED_LOOP_INDEX == 0
		 {vec3 v=geometryPosition-pointLight.position;float d=length(v);
		  if(d<.58)reflectedLight.indirectDiffuse+=pointLight.color*dayPass(dayLamp[ i ])*dayHand(geometryNormal,v)/max(d*d,.01)*BRDF_Lambert(material.diffuseColor);
		  #if NUM_POINT_LIGHT_SHADOWS == 0
		  directLight.color*=1.-smoothstep(.76,.84,(vec4(v,0.)*viewMatrix).y/max(.0001,d))*(1.-smoothstep(.36,.58,d));
		  #endif
		 }
		 #endif
		}
		#endif
		RE_Direct( directLight, geometryPosition`)
{
 // One sun. The second one is black and only lends its wider shadow, so nothing
 // is lit twice.
 const s=C.lights_fragment_begin,a=s.indexOf('#pragma unroll_loop_start',s.indexOf('DirectionalLight directionalLight;')),end='#pragma unroll_loop_end',b=s.indexOf(end,a)+end.length
 if(a<0||b<a)throw Error('three has changed the loop over its suns')
 C.lights_fragment_begin=s.slice(0,a)+`
 getDirectionalLightInfo(directionalLights[0],directLight);
 float daySun=1.;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
 if(receiveShadow){
  vec2 dayEdge=abs(vDirectionalShadowCoord[0].xy-.5);float dayNear=smoothstep(.5,.47,max(dayEdge.x,dayEdge.y));
  #if NUM_DIR_LIGHT_SHADOWS>1
  if(dayNear<1.)daySun=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,1.,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]);
  #endif
  if(dayNear>0.)daySun=mix(daySun,getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]),dayNear);
 }
 #endif
 if(dayIn>.5&&daySun<1.&&dot(directLight.color,vec3(1.))>.001&&dot(directLight.direction,geometryNormal)>0.)daySun=max(daySun,dayGap(dayP,inverseTransformDirection(directLight.direction,viewMatrix),length(geometryPosition)));
 directLight.color*=daySun;dayKey[0].color*=daySun;
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
`+s.slice(b)
}
swap('lights_fragment_begin','#if defined( RE_IndirectSpecular )',`#if defined( RE_IndirectDiffuse )
 dayWide=dayEye[2];
 #if NUM_HEMI_LIGHTS>0
 if(daySoft<1.){
  // Out of doors a wall stands in the way of the sky, softly. What it hides
  // gives back a little of the light that it gets itself.
  vec4 dayWhere=dayYard(dayP+dayN*.3);float dayShare=clamp(dayWhere.w+dot(dayWhere.xyz,dayN),0.,1.),dayMore=mix(.34,1.,min(1.,dayWhere.w*2.));
  irradiance=dayAir[0].skyColor*dayShare+dayAir[0].groundColor*(1.-dayShare)*dayMore;dayAir[0].skyColor*=dayMore;dayAir[0].groundColor*=dayMore;
 }
 #endif
 if(dayIn>0.){
  vec3 dayHere=dayLight(dayP,dayN);irradiance=mix(irradiance,dayHere,daySoft);
  float dayMuch=dot(dayHere,vec3(${LUM}))*dayEye[0];dayWide=mix(dayWide,dayEye[0]*pow(1.+${EASE.by}*max(0.,dayMuch*${(1/EASE.from).toFixed(4)}-1.),-${EASE.to}*dayEye[1]),daySoft);
  #if NUM_HEMI_LIGHTS>0
  dayAir[0].skyColor=mix(dayAir[0].skyColor,dayHere,daySoft);dayAir[0].groundColor=mix(dayAir[0].groundColor,dayHere,daySoft);
  #endif
 }
#endif
#if defined( RE_IndirectSpecular )`)
// The same bits as in a short float, for numbers that are neither below nought
// nor very large.
const wide=new Float32Array(1),bits=new Uint32Array(wide.buffer),half=v=>{wide[0]=v;const b=bits[0];return b<0x38800000?0:(b>>>13)-0x1c000}

// ── The eye ──────────────────────────────────────────────────────────
// By how much it may open and close, and how long that takes: opening is slow,
// closing quick. It never quite gets to the end of its way, so a room without
// any light stays darker than one with a little.
// Down to a twentieth of the light outside it makes up for nearly all of it. In
// light brighter than outside, a lamp at night, it leaves some of it over.
export const EYE={most:28,least:.02,bright:.78,open:.315,close:.11}
export const wanted=ratio=>max(EYE.least,ratio<1?(EYE.most**-4+max(ratio,0)**4)**-.25:ratio**-EYE.bright)

// An eye in one room cannot meter a wick on the other side of solid
// masonry. For a lamp beyond a doorway check both reveals. A little of
// its glare counts as the wick comes into view, fading at the jamb.
function glimpse(r,other,a,b){
 if(other&&r.next!==other)return 0
 let share=0
 for(let i=0;i<r.openings.length;i++){
  const o=r.openings[i]
  if(o.filled||o.share<=0||!!o.next!==!!other)continue
  const x=o.axis?a.z:a.x,dx=(o.axis?b.z:b.x)-x
  if(dx*o.side>=-1e-6||(x-o.out)*o.side<0||(x+dx-o.in)*o.side>0)continue
  const u=(o.axis?a.x:a.z)-o.at,du=o.axis?b.x-a.x:b.z-a.z,v=a.y-o.y,dv=b.y-a.y
  const p=clamp((o.in-x)/dx,0,1),q=clamp((o.out-x)/dx,0,1)
  const edge=min(o.hu-max(abs(u+p*du),abs(u+q*du)),o.hv-max(abs(v+p*dv),abs(v+q*dv)))
  share=max(share,o.share*smoothstep(edge,0,.075))
 }
 return .1*share
}

// ── The part ─────────────────────────────────────────────────────────
// How many beams of dust there are at most, and for how many milliseconds of
// one picture a room may be worked at.
const DUST=16,SLICE=4
// Fog takes the sun away and leaves the sky. How much of it comes through is
// known to whoever makes the land, if anybody does.
const {air:mist}=country
export function make(game,plan=found,{air=mist}={}){
 const {scene,renderer,camera,journey}=game,mid=([a,b])=>(a+b)/2,middle=V(mid(limits.x),0,mid(limits.z));middle.y=ground(middle.x,middle.z)
 const sky=new T.HemisphereLight(0xffffff,0x888888,1),key=new T.DirectionalLight(0xffffff,1),wideKey=new T.DirectionalLight(0x000000,1)
 // The picture of the shadow is looked up as far as a point and a half away, to
 // both sides. With less than this a wall in the sun gets stripes of its own.
 const box=(l,r,points)=>{l.castShadow=true;l.shadow.autoUpdate=false;l.shadow.mapSize.set(points,points);l.shadow.bias=-.00035;l.shadow.normalBias=2.4*2*r/points;Object.assign(l.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:4*r+60});l.userData={r,point:2*r/points,at:V(0,-999,0),dirty:true};l.shadow.camera.updateProjectionMatrix()}
 box(key,24,phone?2048:3072);if(!phone)box(wideKey,65,1024)
 scene.add(sky,key,key.target);if(!phone)scene.add(wideKey,wideKey.target)
 const back=scene.background,open=scene.background=new T.Color()
 Object.assign(renderer.shadowMap,{enabled:true,type:T.PCFSoftShadowMap,autoUpdate:false,needsUpdate:true})
 const lamps=pool(scene,{shadow:!phone}),first=lamps.lights[0]
 const now={plan,sun:[0,1,0],hour:hours(40)},stats={mixes:0,near:0,far:0,lamp:0,mixMs:0,ratio:1,eye:1}

 // ── Rooms ──
 // Where they lie is known from the first moment. Their light comes later, and
 // until then they are black.
 const rooms=names.flatMap(([h,name],i)=>plan[h].rooms[name]?Object.assign(chamber(plan,h,name),{tile:tiles[i]}):[]),byId=new Map(rooms.map(r=>[r.home+'.'+r.name,r])),B=light.dayBox.value
 B.fill(-9);rooms.forEach((r,k)=>{r.k=k})
 // One room ends and the one below begins under the boards, and well away from
 // where their two faces are asked for, or a board shows a bit of both.
 const UNDER=.02
 for(const r of rooms){
  const {c,edge:e}=r,x=c.ridge==='z',inner=r.inner=e.map((v,i)=>abs(v-c.box[i])<.01?0:9),lap=i=>inner[i]?(i<2?-.16:.16):0
  B.set([...r.a,r.tile,...r.step.map(v=>1/v),r.n[1],e[0]+lap(0),e[1]+lap(1),e[2]+lap(2),e[3]+lap(3),r.up?c.floors[1]-UNDER:c.floors[0]-.3,r.up?99:c.floors[1]-UNDER,0,0,
   ...(r.up?[c.eave,tan(c.pitch*RAD),x?(c.box[0]+c.box[2])/2:(c.box[1]+c.box[3])/2,(x?c.box[2]-c.box[0]:c.box[1]-c.box[3])/2]:[99,0,0,1]),...inner,...r.n.map(v=>v-1),0],r.k*ROW*4)
 }
 field.image.data.fill(0);field.needsUpdate=true
 // A wall ends a hand behind its joints. Where nothing is in the way of the sky
 // but air, its light goes over into that of the room a little slower.
 function edges(r){
  for(let i=0;i<4;i++)if(!r.inner[i]){
   let open=1,some=false;for(const o of r.openings)if(!o.next&&o.axis===(i%2?2:0)&&o.side===(i<2?1:-1)&&!(o.filled&&o.y-o.hv>r.floor+.9)){some=true;open=min(open,o.filled?0:o.share)}
   B[(r.k*ROW+5)*4+i]=some?-.17*open:0
  }
 }

 // ── Pictures of the gaps ──
 const skins=new Map(),asked=new Map(),swings=new Map(),parts=[]
 light.dayRoof.value.fill(0)
 for(const h of homes)slopes(h,plan[h]).forEach((f,side)=>{
  const {w,h:high}=slots.get(h+side),n=[f.u[1]*f.v[2]-f.u[2]*f.v[1],f.u[2]*f.v[0]-f.u[0]*f.v[2],f.u[0]*f.v[1]-f.u[1]*f.v[0]];if(n[1]>0)for(let i=0;i<3;i++)n[i]*=-1
  skins.set(h+side,{home:h,side,index:skins.size,pane:null,f,n,w,h:high,pic:cover(w,high),out:new Uint8Array(w*high),lies:null,holes:[],slot:slots.get(h+side)})
 })
 const point=(f,u,v)=>[0,1,2].map(i=>f.at[i]+f.u[i]*u+f.v[i]*v)
 // One fitted sky slot on each slope. Use the same eave coordinates
 // as houses.shut, which already subtracts the projecting slate lip.
 // The glass never makes a second hole. It filters only uncovered cells.
 function glazed(q){
  const {home,f,index}=q,c=now.plan[home],roof=c.roof
  let pane=null
  if(hasPoles(c))for(const [id,o] of Object.entries(c.open)){
   if(o.leaf!=='sky'||!Array.isArray(o.at))continue
   const j=f.u[0]?0:1,u=o.at[j]-f.at[2*j],v=(o.at[1-j]-f.at[2-2*j])/f.v[2-2*j]
   if(v<0||v>f.up)continue
   const a=o.size[0]/2,b=o.size[1]/2
   pane={id,room:o.room,f,box:[u-a,v-b,u+a,v+b]};break
  }
  if(!pane&&!q.pane||pane&&q.pane&&pane.id===q.pane.id&&pane.box.every((v,i)=>v===q.pane.box[i]))return false
  q.pane=pane
  light.dayRoof.value.set(pane?pane.box:[0,0,0,0],index*4)
  if(q.lies){
   q.holes=q.holes.map(h=>tag(q,{...h}))
   distribute(q)
  }
  return true
 }
 function tag(q,h){
  const p=q.pane,b=p?.box
  h.pane=p&&h.u>=b[0]&&h.u<=b[2]&&h.v>=b[1]&&h.v<=b[3]?p:null
  return h
 }
 function distribute(q){
  for(const r of rooms)if(r.home===q.home&&r.up)leaks(r,'roof'+q.side,q.holes.filter(g=>g.pane?g.pane.room===r.name:within(r.box,g.at[0],g.at[2])),null)
 }
 // What is known by a number of its own, so that one slab that was pushed back
 // is found among three hundred.
 const stamp=pts=>{let a=7,b=11;for(const p of pts)for(let i=0;i<2;i++){const v=round(p[i]*8000);a=Math.imul(a^v,16777619);b=Math.imul(b^v,2654435761)^b>>>15}return (a>>>0)*2097152+(b>>>11)}
 const extent=(pts,q)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){a=min(a,p[0]);b=min(b,p[1]);c=max(c,p[0]);d=max(d,p[1])}return {pts,x0:max(0,floor(a*DOTS)-1),y0:max(0,floor(b*DOTS)-1),x1:min(q.w,ceil(c*DOTS)+1),y1:min(q.h,ceil(d*DOTS)+1)}}
 // The roof as it lies now. slabs: outlines in the frame of slopes(), bars: the
 // same for poles, which stay black. The whole list comes every time, and only
 // where it differs from the last one something is done.
 function roof(home,side,slabs,bars=[]){
  const q=skins.get(home+side),{w,h,pic,out,slot}=q,lies=new Map();for(const s of slabs){const p=s.pts||s;lies.set(stamp(p),extent(p,q))}for(const p of bars)lies.set(stamp(p),extent(p,q))
  let x0=w,y0=h,x1=0,y1=0;const grow=e=>{x0=min(x0,e.x0);y0=min(y0,e.y0);x1=max(x1,e.x1);y1=max(y1,e.y1)}
  if(!q.lies){x0=y0=0;x1=w;y1=h}else{for(const [k,e] of lies)if(!q.lies.has(k))grow(e);for(const [k,e] of q.lies)if(!lies.has(k))grow(e)}
  const start=!q.lies;q.lies=lies;if(x0>=x1||y0>=y1)return q.holes
  for(let y=y0;y<y1;y++)pic.bits.fill(0,y*w+x0,y*w+x1)
  for(const e of lies.values())if(e.x0<x1&&e.x1>x0&&e.y0<y1&&e.y1>y0)pic.lay(e.pts,x0,y0,x1,y1)
  // The last texel can straddle the ridge. Its unused fraction is
  // outside this slope, not a second slit across a newly boarded roof.
  if(y1===h&&q.f.up*DOTS<h)pic.lay([[0,q.f.up],[q.f.len,q.f.up],[q.f.len,h/DOTS],[0,h/DOTS]],x0,h-1,x1,h)
  for(let y=y0;y<y1;y++){for(let i=y*w+x0,e=y*w+x1;i<e;i++)out[i]=OPEN[pic.bits[i]];sheet.image.data.set(out.subarray(y*w+x0,y*w+x1),(slot.y+y)*SHEET[0]+slot.x+x0)}
  parts.push([slot.x+x0,slot.y+y0,x1-x0,y1-y0])
  // A gap that touches the place is looked for again, all of it.
  const near=2/DOTS,stay=[];for(const g of q.holes){const [a,b,c,d]=g.box;if(a>x1/DOTS+near||c<x0/DOTS-near||b>y1/DOTS+near||d<y0/DOTS-near)stay.push(g);else grow({x0:floor(a*DOTS),y0:floor(b*DOTS),x1:ceil(c*DOTS),y1:ceil(d*DOTS)})}
  const found=spots(out,w,h,.00005,x0,y0,min(w,x1),min(h,y1)).filter(g=>!stay.some(s=>s.box[0]===g.box[0]&&s.box[1]===g.box[1]&&s.box[2]===g.box[2]&&s.box[3]===g.box[3]))
  for(const g of found)tag(q,Object.assign(g,{at:point(q.f,g.u,g.v),n:q.n,wide:min(g.box[2]-g.box[0],g.box[3]-g.box[1])}))
  q.holes=[...stay,...found].sort((a,b)=>b.A-a.A)
  distribute(q)
  if(start)hang();return q.holes
 }
 // The gaps of one place, by its name. The light they give is worked out later.
 function leaks(r,id,list,o){
  const old=r.holes.get(id)?.list;if(old&&old.length===list.length&&list.every((h,i)=>h===old[i]))return
  if(list.length)r.holes.set(id,{list,o});else if(!r.holes.delete(id))return
  if(busy===r)busy=job=null
  r.gaps=[...r.holes.values()];r.stale=true;hazy=true
 }
 // What is left open in a wall of loose stones, or between the boards of a
 // door: rectangles from the middle of the opening, or `pts`, their true outline. `behind` is how far behind
 // the outer face it lies, `deep` how far one looks through it.
 function erase(o){
  if(!o.pic)return
  const {x,y,w,h}=o.pic.slot,W=SHEET[0],data=sheet.image.data
  for(let i=0;i<h;i++){const a=(i+y)*W+x;data.fill(0,a,a+w)}
  parts.push([x,y,w,h]);o.pic=null
 }
 function fill(id,holes,{behind,deep:thick}={}){
  if(holes)asked.set(id,[holes,{behind,deep:thick}]);else asked.delete(id)
  let r,o;for(const q of rooms)for(const p of q.openings)if(p.id===id&&!p.next){r=q;o=p}
  if(!o||!o.filled&&!o.leaf)return
  if(!holes){erase(o);leaks(r,id,[],o);hang();return}
  const said=[behind,thick,...holes.flatMap(h=>[h.u,h.v,h.w,h.h,h.pts])].join()
  if(o.pic?.of===said)return
  const at=[0,o.y-o.hv,0];at[o.axis]=behind===undefined?(o.in+o.out)/2:o.out+o.side*behind;at[2-o.axis]=o.at-o.hu
  const f={at,u:o.axis?[1,0,0]:[0,0,1],v:[0,1,0],len:2*o.hu,up:2*o.hv}
  const slot=slots.get(id),w=ceil(f.len*DOTS-.001),h=ceil(f.up*DOTS-.001),pic=cover(w,h);if(w>slot.w||h>slot.h)throw Error(id+' is larger than the record allows')
  const deep=thick??(o.leaf?.026:.1),n=[0,0,0];n[o.axis]=o.side
  // A mason reports joints about the original centre, even after part of
  // that stone has gone. Clip both the painted mask and the bounce points.
  const left=at[2-o.axis],bottom=at[1],du=(o.origin?.[0]??o.at)-left,dv=(o.origin?.[1]??o.y)-bottom
  const tiles=o.tiles?.map(([a,b,c,d])=>[a-left,b-bottom,c-left,d-bottom])||[[0,0,f.len,f.up]],list=[]
  for(const q of holes){
   const x=q.u+du,y=q.v+dv,a=x-q.w/2,b=y-q.h/2,c=x+q.w/2,d=y+q.h/2
   const poly=q.pts?q.pts.map(([u,v])=>[u+du,v+dv]):[[a,b],[c,b],[c,d],[a,d]]
   for(const [l,s,r,t] of tiles){
    pic.lay(poly,round(l*DOTS),round(s*DOTS),round(r*DOTS),round(t*DOTS))
    if(!o.filled)continue
    const u=max(a,l),v=max(b,s),U=min(c,r),V=min(d,t)
    if(U>u&&V>v)list.push({at:point(f,(u+U)/2,(v+V)/2),n,A:(U-u)*(V-v)*.6,wide:min(U-u,V-v),deep,edge:o,back:abs(at[o.axis]-o.out)})
   }
  }
  for(let y=0;y<slot.h;y++){const e=(slot.y+y)*SHEET[0]+slot.x;for(let x=0;x<slot.w;x++)sheet.image.data[e+x]=y<h&&x<w?255-OPEN[pic.bits[y*w+x]]:0}
  // Several rectangles can share a single slot. Keep the empty quadrant
  // of an L out of the closed-door test as well as the sun test.
  const panels=tiles.map(([a,b,c,d])=>({f:{...f,at:point(f,a,b),len:c-a,up:d-b},slot:{x:slot.x+a*DOTS,y:slot.y+b*DOTS}}))
  parts.push([slot.x,slot.y,slot.w,slot.h]);o.pic={f,slot,panels,deep,of:said}
  if(o.filled)leaks(r,id,list,o)
  hang()
 }
 // Which panes belong to which room, for the shader. The cracks of a door count
 // while it is shut. A leaf that swings into the room lets the light of the room
 // out into the doorway, little by little.
 const closed=o=>o.filled?.99:o.leaf?.99*(1-smoothstep(o.share,.04,.6)):0
 function hang(){
  const P=light.dayPane.value;let i=0
  const put=(f,slot,open,deep,shut=0)=>{if(i===PANES)throw Error('more pictures of gaps than the shader looks at');P.set([...f.at,f.len,...f.v,f.up,slot.x,slot.y,(open?1:-1)*((f.u[0]?1:3)+shut),deep],i++*12)}
  const masks=r=>{for(const o of r.openings)if(o.pic)for(const p of o.pic.panels)put(p.f,p.slot,!o.leaf||o.share<.02,o.pic.deep,closed(o))}
  const range=(r,from)=>{B[(r.k*ROW+3)*4+2]=from;B[(r.k*ROW+3)*4+3]=i-from}
  P.fill(0)
  // Sole's two upper rooms share both slopes. Overlap their contiguous
  // ranges at the roof, leaving the spare records for split infill.
  for(let j=0;j<rooms.length;j++){
   const r=rooms[j],next=rooms[j+1],pair=r.up&&next?.up&&r.home===next.home
   const from=i
   if(pair)masks(r)
   const shared=i
   if(r.up)for(let s=0;s<2;s++){const q=skins.get(r.home+s);if(q.lies)put(q.f,q.slot,true,q.pane?-q.index-1:0)}
   if(!pair)masks(r)
   range(r,from)
   if(pair){masks(next);range(next,shared);j++}
  }
 }
 // The house is another one. Only the rooms are touched whose own openings are
 // not what they were, and those stay as they are until renew() is through.
 function refit(plan){
  // A pane can cover a leaf completely. Remember its angle while the
  // leaf still exists, including motion while that opening is hidden.
  for(const id of swings.keys())if(!BOARDS.has(plan[id[0]==='S'?'sole':'faggio'].open[id]?.leaf))swings.delete(id)
  now.plan=plan;let some=false
  for(const q of skins.values())if(glazed(q))some=true
  for(const r of rooms){
   const list=openings(plan,r.home,r.name,r.openings),hue=underfoot(plan[r.home].rooms[r.name].floor);if(r.plates[0].hue!==hue){for(let i=0;i<9;i++)r.plates[i].hue=hue;r.dirty=true}
   if(list.length===r.openings.length&&list.every((o,i)=>o===r.openings[i]))continue
   for(const o of r.openings)if(!list.includes(o)){erase(o);leaks(r,o.id,[],o)}
   if(busy===r)busy=job=null
   r.openings=list;r.stale=some=true;r.next=null;for(const o of list)if(o.next)r.next=byId.get(r.home+'.'+o.next)
   for(const o of list){
    if(o.leaf&&swings.has(o.id))o.share=swings.get(o.id)
    if(!o.pic&&asked.has(o.id))fill(o.id,...asked.get(o.id))
   }
   edges(r)
  }
  if(some)hang()
 }
 // The room that is being worked at. The nearest one that needs it is next.
 let busy=null,job=null,turned=false,hazy=false
 const swap=(r,made)=>{Object.assign(r,made,{ready:true,dirty:true});turned=true}
 function work(ms){
  if(!busy){let i=0;while(i<rooms.length&&!rooms[i].stale)i++;if(i===rooms.length)return}
  const t=performance.now()
  do{
   if(!busy){let near=1e9;for(let i=0;i<rooms.length;i++){const r=rooms[i];if(!r.stale)continue;const d=away(r);if(d<near){near=d;busy=r}}if(!busy)return;busy.stale=false;job=renew(busy,now.plan)}
   const s=job.next();if(s.done){swap(busy,s.value);busy=job=null}
  }while(performance.now()-t<ms)
 }
 // All of one room at once, for the first picture.
 function finish(r){if(busy===r)busy=job=null;r.stale=false;const all=renew(r,now.plan);let s;do s=all.next();while(!s.done);swap(r,s.value)}
 const away=r=>max(0,abs(head.x-(r.box[0]+r.box[2])/2)-2)+max(0,abs(head.z-(r.box[1]+r.box[3])/2)-2)+(r.floor-.3<head.y&&head.y<r.top+.5?0:3)
 // The same question as in the shader.
 function find(p){
  let best=0,k=-1;find.share=0
  for(let i=0;i<rooms.length;i++){
   const b=i*ROW*4,w=p.x-B[b+8],s=p.z-B[b+9],e=B[b+10]-p.x,n=B[b+11]-p.z,m=min(min(w,s),min(e,n));if(!(m>best)||p.y<B[b+12])continue
   const top=min(B[b+13],B[b+16]+B[b+17]*(abs(B[b+19])-abs((B[b+19]>0?p.x:p.z)-B[b+18])))-p.y;if(top<=0)continue
   best=m;k=i;let v=B[b+13]<50?1:smoothstep(top,0,.03);for(let j=0;j<4;j++){const u=B[b+20+j];v=min(v,smoothstep((j?j>1?j>2?n:e:s:w)+max(0,u),.08,.17+max(0,-u)))}find.share=v
  }
  if(k>=0&&best<1){
   const l=rooms[k].openings
   for(let i=0;i<l.length;i++){
    const o=l[i],panels=o.pic?.panels;if(!panels)continue
    const c=closed(o),z=o.axis===0;if(c<.01)continue
    for(let j=0;j<panels.length;j++){
     const f=panels[j].f,u=(z?p.z:p.x)-f.at[2-o.axis],v=p.y-f.at[1]
     const past=max(-u,u-f.len,-v,v-f.up),deep=((z?p.x:p.z)-f.at[o.axis])*o.side
     if(past<=.25)find.share+=(smoothstep(deep,-.05,.012)-find.share)*c*(1-smoothstep(past+min(deep,0),.02,.07))
    }
   }
  }
  return k
 }
 find.share=0

 // ── The pictures on the card ──
 const gl=renderer.getContext?.(),there=t=>renderer.properties?.get(t).__webglTexture
 function send(room){
  const {N,n,light:L,tile}=room,[W,H]=size,D=field.image.data
  for(let d=0;d<6;d++)for(let z=0,i=0;z<n[2];z++)for(let y=0;y<n[1];y++){let at=((tile+z)*H+d*n[1]+y)*W*4;for(let x=0;x<n[0];x++,i++){const k=d*N+i;D[at]=half(L[k]*MORE);D[at+1]=half(L[6*N+k]*MORE);D[at+2]=half(L[12*N+k]*MORE);at+=4}}
  // Only the slices of this room, once the picture is there.
  const on=there(field)
  if(!on||!gl?.texSubImage3D||field.version!==sent){sent=field.version+1;field.needsUpdate=true;return}
  renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_3D,on);plainly()
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,tile,W,H,n[2],gl.RGBA,gl.HALF_FLOAT,D,tile*W*H*4)
 }
 const plainly=()=>{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)}
 // Of the gaps only the places that were painted. The card makes the smaller
 // copies itself.
 function sendGaps(){
  const on=there(sheet),[W]=SHEET
  if(!on||!gl?.texSubImage2D||sheet.version!==sentGaps){sentGaps=sheet.version+1;sheet.needsUpdate=true;parts.length=0;return}
  renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D,on);plainly();gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,W)
  for(const [x,y,w,h] of parts)gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,w,h,gl.RED,gl.UNSIGNED_BYTE,sheet.image.data,y*W+x)
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.generateMipmap(gl.TEXTURE_2D);parts.length=0
 }
 let sent=-1,sentGaps=-1
 // The yard goes behind the rooms. Its numbers may be below nought.
 function sendYard(o){const [nx,ny,nz]=YARD.n,[W,H]=size,D=field.image.data;for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++){let at=((YARD_AT+z)*H+y)*W*4;for(let x=0;x<4*nx;x++)D[at++]=half(o[i++]*.5+.5)}field.needsUpdate=true;sent=field.version}
 {let e;const all=yard(plan);do e=all.next();while(!e.done);sendYard(e.value)}
 const vault=dome(scene,{rough:phone}),look=vault.u;game.name(vault.mesh.name,vault.mesh)

 // ── Dust ──
 // Where the sun comes through a larger gap its way is seen in the air.
 const quad=new T.InstancedBufferGeometry(),from=new T.InstancedBufferAttribute(new Float32Array(DUST*4),4),into=new T.InstancedBufferAttribute(new Float32Array(DUST*4),4)
 quad.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,-1,1,0,1,1,0]),3));quad.setIndex([0,1,2,2,1,3]);quad.setAttribute('from',from);quad.setAttribute('into',into);quad.instanceCount=0
 const dust=new T.Mesh(quad,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,side:T.DoubleSide,uniforms:{dayEye:light.dayEye,hue:{value:new T.Color()},clock:{value:0}},
  vertexShader:`attribute vec4 from,into;varying vec3 k;varying vec3 w;
   void main(){float t=position.y;vec3 p=mix(from.xyz,into.xyz,t),way=into.xyz-from.xyz,to=cameraPosition-p;float l=length(way);
    float wide=from.w*.5+.0046*l*t;vec3 side=normalize(cross(way,to));
    // Seen from close by it is wide and thin, from afar narrow, with the same light in it.
    p+=side*position.x*wide*2.;k=vec3(position.x*2.,t*l,into.w*from.w/(from.w+.0092*l*t));w=p;
    // Dust throws the light on, mostly forwards: against the sun one sees it, with
    // the sun in the back hardly.
    float c=dot(way/l,normalize(to));k.z*=.13+.87*pow(max(0.,.5+.5*c),3.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform vec3 hue;uniform float clock,dayEye[2];varying vec3 k;varying vec3 w;
   float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float puff(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+vec3(1.)),f.x),f.y),f.z);}
   void main(){float far=length(cameraPosition-w),x=exp(-k.x*k.x*1.7)*smoothstep(2.,1.4,abs(k.x));
    vec3 q=w+vec3(clock*.021,clock*-.013,clock*.016);float veil=.16+1.5*pow(puff(q*2.3),1.5)*(.35+puff(q*7.7+4.));
    // Single grains, bright for a moment.
    vec3 g=w*210.+vec3(clock*2.1,-clock*1.3,clock*.9),c=floor(g);float mote=step(.9925,h3(c))*(1.-smoothstep(.12,.45,length(fract(g)-.5)))*smoothstep(2.6,.7,far);
    gl_FragColor=vec4(min(hue*k.z*x*(veil+mote*30.)*smoothstep(.0,.12,k.y)*smoothstep(.45,1.9,far)*dayEye[0],vec3(1.2)),0.);}`}))
 game.name('dust in the sun',dust);dust.userData.solid=false;dust.frustumCulled=false;dust.renderOrder=7;dust.visible=false;scene.add(dust)
 function beams(room){
  const s=now.sun,list=[];let n=0
  if(room&&now.hour.sun>.01&&s[1]>.02)for(const {list:l} of room.gaps)for(const h of l){const f=through(h,s,now.plan);if(f>.1)list.push([h,h.A*f])}
  list.sort((a,b)=>b[1]-a[1])
  for(const [h] of list){if(n===DUST)break;if(!land(room,h.at,s,spot))continue;const w=min(h.wide,sqrt(h.A));from.array.set(h.at,n*4);from.array[n*4+3]=w;into.array.set(spot,n*4);into.array[n*4+3]=1;n++}
  from.needsUpdate=into.needsUpdate=true;quad.instanceCount=n;dust.visible=n>0
  // How much of the light on its way one grain in the air throws to the eye.
  dust.material.uniforms.hue.value.fromArray(now.hour.sunHue).multiplyScalar(now.hour.sun*.0015)
 }

 // ── Dust round a lamp ──
 // Grains that hang in the room, and near a flame one sees them. They stay
 // where they are when the lamp is carried past, so it is the air that is lit.
 const grains=new T.BufferGeometry(),GRAINS=phone?70:130
 {const p=new Float32Array(GRAINS*3);let k=.37;for(let i=0;i<p.length;i++){k=(k*997.13+.1731*i+.619)%1;p[i]=k}grains.setAttribute('position',new T.BufferAttribute(p,3))}
 const motes=new T.Points(grains,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{dayEye:light.dayEye,at:{value:first.position},hue:{value:first.color},power:{value:0},clock:{value:0},high:{value:720}},
  vertexShader:`uniform vec3 at;uniform float clock,high,power;varying float k;
   void main(){
    vec3 s=position,q=s*2.4+vec3(clock*.012,clock*.007,-clock*.009)+.05*sin(vec3(.31,.23,.27)*clock+s.yzx*40.),r=mod(q-at,2.4)-1.2;float d=length(r);
    // The flame draws the air up.
    r.y+=.10*exp(-dot(r.xz,r.xz)*14.);vec4 p=viewMatrix*vec4(at+r,1.);gl_Position=projectionMatrix*p;
    float px=high*projectionMatrix[1][1]*.5*(.0007+.0011*s.x*s.x)/max(.08,-p.z);gl_PointSize=clamp(px,1.5,7.);
    k=power*min(1.,px*px/2.2)*smoothstep(1.2,.35,d)*smoothstep(.05,.13,d)/(d*d+.03)*(.35+.65*pow(.5+.5*sin(clock*(.4+s.y)+s.z*50.),3.));
   }`,
  fragmentShader:'uniform vec3 hue;uniform float dayEye[4];varying float k;void main(){vec2 c=gl_PointCoord-.5;gl_FragColor=vec4(min(hue*k*dayEye[0]*.030*smoothstep(.5,.1,length(c)),vec3(.8)),0.);}'}))
 game.name('dust by the lamp',motes);motes.userData.solid=false;motes.raycast=()=>{};motes.frustumCulled=false;motes.renderOrder=7;motes.visible=false;scene.add(motes)

 // ── What the others ask for ──
 let lamp=false,over=false,redrawn=false
 const wick=light.dayWick.value,shadowAt=V(0,-99,0)
 // The lamp pool runs first. The hand can move the glass later in this
 // same frame, so compare against the position used for the last cube,
 // including that last correction. Small displacements accumulate.
 function cube(){
  if(phone||!first.intensity||(!lamp&&shadowAt.distanceToSquared(first.position)<=6e-5))return
  shadowAt.copy(first.position);first.shadow.needsUpdate=renderer.shadowMap.needsUpdate=true
  if(!redrawn)stats.lamp++
  redrawn=true;lamp=false
 }
 game.shadow={
  // Something near `at` has moved. The next tick decides which picture.
  ask(at,r=0){
   // Footprints use [x,z], a hand or a moving body gives [x,y,z].
   // Work in plan for both, including typed coordinates and camera fallback.
   const x=at?at[0]:camera.position.x,z=at?at[at.length===2?1:2]:camera.position.z,c=key.userData.at
   const dx=x-c.x,dz=z-c.z,d=sqrt(dx*dx+dz*dz)
   renderer.shadowMap.needsUpdate=true
   if(phone||!at||d<24+r)key.userData.dirty=true
   if(!phone&&(!at||d>18-r))wideKey.userData.dirty=true
   if(first.intensity){const a=x-first.position.x,b=z-first.position.z;if(sqrt(a*a+b*b)<9+r)lamp=true}
  }}
 game.lamps={claim:lamps.claim}
 const roofs=Array.from(skins.values())
 game.daylight={
  rainTop:(x,z)=>rainTop(roofs,x,z),
  // Called after the hand and pendulum have moved. The pool keeps ownership
  // of all four slots. Only the one assigned to this wick has a shade.
  wick(c,axis){
   const l=c.light
   if(!l||over)return
   const slot=lamps.lights.indexOf(l)
   if(slot<0)return
   l.intensity=c.power>.004?CANDLE*c.power/now.hour.lux:0
   if(!l.intensity)return
   l.position.copy(c.at);c.room=find(c.at)
   light.dayLamp.value[slot]=c.room
   wick[0]=axis.x;wick[1]=axis.y;wick[2]=axis.z;wick[3]=slot
   if(l===first)cube()
  },
  // How far a door is open, 0 to 1. A pane goes on giving its share.
  mix(id,k){
   if(BOARDS.has(now.plan[id[0]==='S'?'sole':'faggio'].open[id]?.leaf))swings.set(id,clamp(k,0,1))
   for(let i=0;i<rooms.length;i++){
    const r=rooms[i],l=r.openings
    for(let j=0;j<l.length;j++){const o=l[j],v=max(o.least,clamp(k,0,1));if(o.upper||o.id!==id||abs(o.share-v)<=.004)continue;const shut=o.share<.02;o.share=v;r.dirty=turned=true;edges(r);if(shut!==v<.02)hang()}
   }
  },
  roof,fill,eye:light.dayEye.value,rooms:()=>rooms,find,hour:()=>now.hour,seen:()=>({...stats})}
 game.dress=dress

 const at={dir:[0,1,0],height:0},clear={sun:1,density:0},drawn=V(),mixed=V(),to=V(),head=V(),ahead=V(),right=V(),up=V(),Y=V(0,1,0),E=[0,0,0]
 // The card translates a material and takes a shape when they are first drawn,
 // and that stops the picture. So before anybody sees one, `draw` is called
 // once with all there is: what is hidden, what lies behind one's back, and
 // every shadow. The next picture has its shadows drawn as they should be.
 game.daylight.warm=draw=>{
  const off=[],cut=[],lit=[],all=()=>{for(const l of lit)l.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true}
  scene.traverse(o=>{if(!o.visible){off.push(o);o.visible=true}if(o.frustumCulled){cut.push(o);o.frustumCulled=false}if(o.isLight&&o.castShadow)lit.push(o)})
  all();draw();for(const o of off)o.visible=false;for(const o of cut)o.frustumCulled=true;all()
 }
 // The box moves in whole points, or every edge would crawl as it goes along.
 const aim=(l,x,y,z)=>{
  const {r,point,at}=l.userData;right.crossVectors(Y,to).normalize();up.crossVectors(to,right)
  at.set(x,y,z);const a=round(at.dot(right)/point)*point-at.dot(right),b=round(at.dot(up)/point)*point-at.dot(up)
  l.target.position.copy(at).addScaledVector(right,a).addScaledVector(up,b);l.position.copy(l.target.position).addScaledVector(to,2*r+20);l.userData.dirty=true
 }
 // What the light of a room depends on: the hour, the room next door and the
 // flames in it. Is it another one than last time?
 let note=new Float32Array(64)
 function changed(r){
  const h=now.hour,l=lamps.claims;let n=6;if(note.length<6+5*l.length)note=new Float32Array(12+10*l.length)
  note[0]=to.x*40;note[1]=to.y*40;note[2]=to.z*40;note[3]=log(h.sky)*30;note[4]=h.sun*8;note[5]=r.next?log(max(1e-5,r.next.mean))*6:0
  for(let i=0;i<l.length;i++){const c=l[i];if(c.room!==r.k||c.power<=.004)continue;note[n++]=c.at.x*9;note[n++]=c.at.y*9;note[n++]=c.at.z*9;note[n++]=c.power*20;note[n++]=c.light?1:0}
  if(r.marks!==n)return n
  for(let i=0;i<n;i++)if(abs(note[i]-r.mark[i])>1)return n
  return 0
 }
 // Slabs lie on each other like scales, and in the slits between them one sees
 // from below what the next one covers: the tops of slabs and poles. By their
 // place they are out of doors, and to an eye that is used to the dark they
 // would be a net of white lines. So as long as the head is under a roof, all of
 // it up to the last slab belongs to the room.
 const LIFT=.16,lid=(k,up)=>{if(k>=0&&rooms[k].up){B[(k*ROW+4)*4]=rooms[k].c.eave+up;B[(k*ROW+6)*4+3]=up}}
 let gone=0,seconds=0,x=NaN,v=0,where=-1,under=-1,last=-2,wait=NaN;const dusty=V()
 let bright=0,turn=false,thick=0,sunny=0,sill=0
 // Cool light from the cloud deck, with warmer light scattered by the sun.
 const GREY=tint(0xd2e4ee,.8)
 // The clock can stand still for many frames. The sky can still change
 // independently, as can the eye, the lamps, shadow requests and the rooms.
 let month=NaN,time=NaN,lastSun=NaN,lastDensity=NaN,lastStorm=NaN
 // Sun, sky and lamps as the clock has them.
 function hour(){
  const t=journey.now,h=now.hour,weather=air?air(t,clear,game.weather?.()):null
  const k=weather?.sun??1,density=weather?.density??0,storm=weather?.whiteout??0
  camera.getWorldPosition(head)
  if(time===t.hour&&month===t.month&&lastSun===k&&lastDensity===density&&lastStorm===storm)return
  time=t.hour;month=t.month;lastSun=k;lastDensity=density;lastStorm=storm
  to.fromArray(sun(month,time,at).dir);hours(at.height,h);now.sun=at.dir
  // What fog takes from the sun it scatters, and a fifth of that arrives from
  // everywhere, in the colour of the sun. Without it a morning in the fog would
  // be as dark as dusk. And nobody sees a blue sky through it.
  sunny=h.sun;thick=0
  if(air){
   const more=h.sun*(1-k)*h.up*.2,grey=lum(h.skyHue)/.8;thick=density?1-exp(-((density/.006)**2)):1-k
   for(let i=0;i<3;i++)h.skyHue[i]+=(GREY[i]*grey-h.skyHue[i])*thick*.85
   const all=h.sky+more;for(let i=0;i<3;i++)h.skyHue[i]=(h.skyHue[i]*h.sky+h.sunHue[i]*more)/all;h.sky=all;h.sun*=k
  }
  below(h)
  key.intensity=h.sun;key.color.setRGB(h.sunHue[0],h.sunHue[1],h.sunHue[2]);sky.intensity=h.sky;sky.color.setRGB(h.skyHue[0],h.skyHue[1],h.skyHue[2]);sky.groundColor.setRGB(h.earth[0],h.earth[1],h.earth[2])
 }
 function tick(dt){
  if(over)return
  seconds+=dt;gone+=dt;hour();const h=now.hour
  // A shadow that has moved by less than its own soft edge is not drawn again.
  if(h.sun>.004&&(to.distanceToSquared(drawn)>4e-5||hypot(head.x-key.userData.at.x,head.z-key.userData.at.z)>6)){drawn.copy(to);aim(key,head.x,head.y,head.z)}
  if(!phone&&h.sun>.004&&to.distanceToSquared(mixed)>3e-4){mixed.copy(to);aim(wideKey,middle.x,middle.y,middle.z)}

  // ── Lamps ──
  const unit=1/h.lux;redrawn=false;wick[3]=-1
  lamps.tick(head,unit,find);lamps.rooms(light.dayLamp.value)

  // ── Rooms ──
  where=find(head);if(where!==under){lid(under,0);lid(under=where,LIFT)}
  const inside=where<0?0:find.share,here=where<0?null:rooms[where]
  // Whoever wakes up in a room sees it in the first picture.
  // Before that picture there is time, so all that is known by then is done.
  if(x!==x){for(const r of rooms){if(!r.ready)finish(r);mix(r,now.plan,h,at.dir,lamps.claims,unit,r.next);r.last=1e-6;send(r)}}
  // The nearest room that is no longer right, one in a frame. A flame that is
  // carried along is followed ten times a second.
  let pick=null,near=1e9
  for(let i=0;i<rooms.length;i++){
   const r=rooms[i];if(!r.ready||!r.dirty&&!changed(r))continue
   const d=away(r)+(r.last?0:-20)-min(20,(seconds-r.last)*(r.dirty?2:.7));if(d<near){near=d;pick=r}
  }
  if(pick&&(gone>(turned?.03:.09)||!pick.last)){
   const r=pick,t0=performance.now(),n=changed(r);gone=0;turned=false
   if(n){if(r.mark.length<n)r.mark=new Float32Array(note.length);for(let i=0;i<n;i++)r.mark[i]=note[i];r.marks=n}
   mix(r,now.plan,h,at.dir,lamps.claims,unit,r.next);r.last=max(seconds,1e-6);send(r);stats.mixes++;stats.mixMs=performance.now()-t0
  }else work(SLICE)
  if(parts.length)sendGaps()
  if(where!==last||hazy||dusty.distanceToSquared(to)>1e-4||abs(h.sun-bright)>.1){hazy=false;dusty.copy(to);bright=h.sun;beams(here)}
  last=where;dust.material.uniforms.clock.value=seconds
  {const u=motes.material.uniforms;if(motes.visible=first.intensity>0){u.power.value=first.intensity;u.clock.value=seconds;u.high.value=renderer.domElement?.height||720}}

  // ── The eye ──
  // It goes by the light that comes from where one looks, and a little by the
  // room as a whole. So the view through a door closes it, and turning back into
  // the dark it opens again. Of a room nobody has worked out yet it knows nothing.
  if(!here||here.last){
   // Out of doors the sun narrows it a little.
   const day=1/(1+.052*h.sun);let ratio=1
   // hour() has already updated the world matrix, including a parent rig.
   ahead.setFromMatrixColumn(camera.matrixWorld,2).normalize().negate();sill=0
   // Whoever comes up to an open door and looks in begins to see the room before
   // the foot is over the sill.
   if(inside<1)for(let i=0;i<rooms.length;i++){
    const r=rooms[i];if(!r.last||!r.up||away(r)>4)continue
    for(let j=0;j<r.openings.length;j++){const o=r.openings[j];if(o.next||o.filled||o.hv<.6||o.share<.1)continue;const a=o.axis,d=((a?head.z:head.x)-o.out)*-o.side,k=smoothstep(1.25-d,0,1.25)*(1-smoothstep(abs((a?head.x:head.z)-o.at),o.hu,o.hu+.35))*smoothstep((a?ahead.z:ahead.x)*o.side,.3,.8)*smoothstep(o.share,.1,.6)*.5;if(d>-.3&&k>sill){sill=k;ratio=lerp(1,min(1,r.mean/h.sky),k)}}
   }
   if(here){arriving(here,head,ahead,E);ratio=min(ratio,lerp(1,((.3*E[0]+.6*E[1]+.1*E[2])*.65+here.mean*.35)/h.sky,inside))}
   let glare=0
   for(let i=0;i<lamps.claims.length;i++){
    const f=lamps.claims[i],l=f.light
    if(!l||!l.intensity)continue
    const share=f.room===where?1:here?glimpse(here,rooms[f.room],head,l.position):glimpse(rooms[f.room],null,l.position,head)
    glare=max(glare,l.intensity*share/(2.2+l.position.distanceToSquared(head)))
   }
   ratio+=.125*glare/h.sky
   // One gradual opening before the critically damped response. Three
   // cascaded delays had left almost the entire first second blind.
   let goal=log(wanted(ratio))+(1-max(inside,sill))*log(day)
   goal=wait=goal>wait?wait+(goal-wait)*(1-exp(-dt/EYE.open)):goal
   if(x!==x)x=goal
   else{const T=goal>x?EYE.open:EYE.close,d=x-goal,k=(v+d/T)*dt,e=exp(-dt/T);x=goal+(d+k)*e;v=(v-k/T)*e}
   light.dayEye.value[0]=exp(x);stats.ratio=ratio;stats.eye=exp(x)
  }
  const eye=light.dayEye.value;eye[1]=max(inside,sill);eye[3]=where<0?-1:where*ROW
  // What is left of the light out of doors, and with it the sky and the fog.
  // From a room with a lamp the night is not black either, but a deep blue.
  // Both have the hue of the light that comes down from them, or the meadow
  // would be blue in the evening under a grey sky.
  const much=lum(h.skyHue)*h.sky*(1+.4*h.sun),out=eye[2]=ease(much,eye[0],inside)*max(1,.2/(much*eye[0]))**(.38*inside),f=clamp(h.sky*.53,.05,1)*(1+.12*min(1,sunny/8)),c=h.skyHue,m=lum(c)
  for(let i=0;i<3;i++){E[i]=lerp(h.low[i],c[i]/m*.34*f,thick);ending[i]=lerp(h.top[i],E[i],thick*(.42+.58*lastStorm))}
  show(open,E,out);show(look.low.value,E,out);show(look.top.value,ending,out);show(look.warm.value,h.glow,out*(1-thick));show(look.lit.value,lit(h),out)
  look.sun.value.setFromColor(key.color).multiplyScalar(h.sun*out);look.to.value.copy(to);look.veil.value=thick;look.cloud.value=1-thick;look.clock.value=seconds

  // ── Shadows ──
  // The near and the far picture never in the same frame, and when both have to
  // be drawn they take turns. Each is drawn once in the fog as well, so that
  // nothing has to be made ready when the sun comes out.
  if(h.sun>.004||!stats.near||!phone&&!stats.far){
   const a=key.userData.dirty,b=!phone&&wideKey.userData.dirty;if(a&&!(b&&turn)){draw(key);turn=true;stats.near++}else if(b){draw(wideKey);turn=false;stats.far++}
  }
  cube()
 }
 // A colour as the eye has it, and the light on a high cloud.
 const ending=[0,0,0],cloud=[0,0,0],show=(o,c,k)=>{end(c[0]*k,c[1]*k,c[2]*k,shown);o.isColor?o.setRGB(shown[0],shown[1],shown[2]):o.set(shown[0],shown[1],shown[2])},shown=[0,0,0]
 const lit=h=>{for(let i=0;i<3;i++)cloud[i]=h.low[i]*.9+h.glow[i]*1.1+h.sunHue[i]*h.sun*.028;return cloud}
 const draw=l=>{l.userData.dirty=false;l.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true}
 refit(plan);hour()
 return {tick,refresh(deed,plan){refit(plan);game.shadow.ask()},
  // Afterwards a last picture may still be asked for. It finds the page as it was.
  dispose(){over=true;if(game.find('dust in the sun')===dust)game.name('dust in the sun',null);if(game.find(vault.mesh.name)===vault.mesh)game.name(vault.mesh.name,null);vault.dispose();if(game.find('dust by the lamp')===motes)game.name('dust by the lamp',null);scene.remove(sky,key,key.target,wideKey,wideKey.target,dust,motes);grains.dispose();motes.material.dispose();for(const l of [key,wideKey,sky])l.dispose();lamps.dispose();quad.dispose();dust.material.dispose();scene.background=back;light.dayEye.value.set([1,0,1,-1]);B.fill(-9);light.dayLamp.value.fill(-1);light.dayWick.value[3]=-1;light.dayRoof.value.fill(0)}}
}
