import {wallHead} from '../site.js'
import {TONE} from '../timber.js'
import {outside,subtract,recess,upperCut} from './frameCuts.js'
import {plank} from './wood.js'
import {SKIN} from './stone.js'

const {min,max,ceil}=Math
export const wallCut=(c,id)=>upperCut(c,id)||recess(c,id)

// Split a solid rather than merely hiding its two faces. The same operation
// cuts lintels, sills and the boxes registered with the walking world.
function split(lo,hi,cut){
 for(const [i,l,h] of cut)if(hi[i]<=l||lo[i]>=h)return [[lo,hi]]
 const out=[]
 for(const [i,l,h] of cut){
  if(lo[i]<l){
   const end=hi.slice();end[i]=l
   out.push([lo,end]);lo=lo.slice();lo[i]=l
  }
  if(hi[i]>h){
   const start=lo.slice();start[i]=h
   out.push([start,hi]);hi=hi.slice();hi[i]=h
  }
 }
 return out
}
export function cutWay(way,work){
 if(!work||work.kind==='boards')return way
 return way.flatMap(([a,b,x,z,y,t])=>split([a,y,b],[x,t,z],work.cut)
  .map(([[a,y,b],[x,t,z]])=>[a,b,x,z,y,t]))
}
export function cutPanel(put,work){
 if(!work)return put
 return {...put,
  flat(points,n,k){for(const p of outside(points,work.cut))put.flat(p,n,k)},
  tri(a,b,c,k){
   for(const p of outside([a,b,c],work.cut))for(let i=2;i<p.length;i++)put.tri(p[0],p[i-1],p[i],k)
  },
  body(p,k){
   const mid=[0,1,2].map(i=>p.reduce((n,q)=>n+q[i],0)/8)
   for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
    const q=f.map(i=>p[i]),n=mid.map((m,i)=>(q[0][i]+q[1][i]+q[2][i]+q[3][i])/4-m)
    for(const part of outside(q,work.cut))put.flat(part,n,k)
   }
  },
  box(a,y,b,x,t,z,k){for(const [lo,hi] of split([a,y,b],[x,t,z],work.cut))put.box(...lo,...hi,k)}
 }
}
function block(put,P,[u,y,v,t],l,r,k){
 const a=P(u,y,l),b=P(v,t,r)
 put.box(min(a[0],b[0]),y,min(a[2],b[2]),max(a[0],b[0]),t,max(a[2],b[2]),k)
}

// A blind socket behind the removable round stone. No second moving
// face here. The joiner's plate, plug and liner occupy the reserved space.
function socket(put,see,c,{rect,pass,at,depth}){
 const [a,b,x,y]=rect,n=c.niche
 const P=pass?(u,h,d)=>[at+d,h,u]:(u,h,d)=>[u,h,at-d]
 const bed=(r,l,h,k)=>{
  block(put,P,r,l,h,TONE.schist)
  block(see,P,r,l,h,k)
 }
 const e=.012
 see.skin(SKIN.edge,[0,1,0],[.24,.45],SKIN.face)
 bed([a-e,b-e,x+e,y+e],depth,depth+e,.046)
 bed([a-e,b,a,y],.004,depth,.068)
 bed([x,b,x+e,y],.004,depth,.061)
 for(const h of [b-e,y])bed([a-e,h,x+e,h+e],.004,depth,.082)
 // The interior liner widens to the right. Leave its entire mouth free,
 // with the fixed stone plate in front overlapping the edges.
 const lip=[n.at-.045,n.y-.104,n.at+.112,n.y+.092]
 see.skin(SKIN.face,[0,1,0],[.52,.16],SKIN.edge)
 for(const r of subtract(rect,lip))bed(r,-.004,0,.121)
}

// Fit the splay to the underside of the skylight. The deep edge turns
// down into the room, leaving the lower sash clear along its normal.
export function bedSeat(put,see,P,w,seat){
 if(!seat)return
 const {rect:[a,,b],from,low,top}=seat
 const ring=u=>[P(u,low-.008,from-.005),P(u,low-.008,w+.005),
  P(u,low+.009,w+.005),P(u,top-.009,from-.005)]
 const pts=[...ring(a-.002),...ring(b+.002)]
 put.body(pts,TONE.larch)
 see.skin(SKIN.brown,P(1,0,0).map((x,i)=>x-P(0,0,0)[i]),[.4,.72],SKIN.black)
 see.body(pts,TONE.larch*.82)
}

export function finishWall(put,see,c,f,P,work,open){
 if(!work)return
 if(!work.kind){socket(put,see,c,work);return}
 const [a,y,b,t]=work.rect,w=c.wall
 const holes=open.filter(([,o])=>o.leaf!=='filled').map(([,o])=>[
  o.at-o.size[0]/2,o.sill,o.at+o.size[0]/2,o.sill+o.size[1]])
 const clear=r=>holes.reduce((areas,h)=>areas.flatMap(q=>subtract(q,h)),[r])
 let n=c.roof.skin.seed*3701+(f.z?113:0)
 if(work.kind==='glass'){
  // A through sill, two cheek linings and a lintel sitting 16 cm on
  // either pier. The older eye beside Sole's light shares its head.
  function frame(r,up,layer,tone){
   for(const [l,s,h,v] of clear(r)){
    if(h-l<.002||v-s<.002)continue
    const at=up?(i,j,k)=>P(l+j,s+i,-.022+k):(i,j,k)=>P(l+i,s+j,-.022+k)
    block(put,P,[l,s,h,v],-.022,w+.013,tone)
    plank(see,at,up?v-s:h-l,up?h-l:v-s,w+.035,
     {n:n++,tone,layer,back:SKIN.silver,bevel:.003,step:.29,
      shade:(s,w,h)=>.72+.28*Math.abs(2*h-1)})
   }
  }
  frame([a-.086,y-.068,b+.086,y],false,SKIN.silver,TONE.larch)
  frame([a-.056,y,a,t],true,SKIN.brown,.119)
  frame([b,y,b+.056,t],true,SKIN.brown,.119)
  frame([a-.16,t,b+.16,t+.135],false,SKIN.brown,.102)
  return
 }
 // The exposed top of a half-taken wall is bedded, including the ends.
 see.skin(SKIN.edge,f.z?[0,0,1]:[1,0,0],[.82,.52],SKIN.face)
 for(const r of clear([f.from,y-.038,f.to,y])){
  block(put,P,r,0,w,.115);block(see,P,r,.007,w-.007,.115)
 }
 if(work.kind!=='boards')return
 // Close the wall behind the existing exterior weatherboards. The outer
 // and inner heights differ by the pitch across the thickness of the wall.
 const head=(u,d)=>{const [x,,z]=P(u,0,d);return wallHead(c,x,z)-.008}
 const count=ceil((f.to-f.from)/.163),step=(f.to-f.from)/count
 for(let i=0;i<count;i++){
  const start=f.from+step*i
  for(const [l,s,h,v] of clear([start,y,start+step,Infinity])){
   if(h-l<.004)continue
   const top=(u,d)=>min(v,head(u,d)),middle=(l+h)/2
   if(top(middle,w)<=s+.01)continue
   const face=(u,d)=>P(u,max(s+.003,top(u,d)),d)
   const layer=d=>[P(l,s,d),P(h,s,d),face(h,d),face(l,d)]
   put.body([...layer(0),...layer(w)],TONE.larch)
   // A dark continuous back under the narrow joints.
   see.skin(SKIN.black,[0,1,0],[.23,.11])
   see.body([...layer(.003),...layer(w-.035)],.046)
   const length=top(middle,w)-s
   const at=(i,j,k)=>{
    const u=l+.001+j,d=w-.036+k
    return P(u,s+i*max(.004,top(u,d)-s)/length,d)
   }
   plank(see,at,length,h-l-.002,.036,{n:n++,layer:SKIN.brown,tone:.121,bevel:.002,step:.51,cup:-.001})
  }
 }
}
