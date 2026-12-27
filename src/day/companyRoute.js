import {passages,opening,ajar,footing,closeTo} from './companyHome.js'

const {hypot,min,max,ceil,atan2,abs}=Math
const finite=Number.isFinite
const within=(box,x,z,r)=>box&&x>box[0]-r&&x<box[2]+r&&z>box[1]-r&&z<box[3]+r
const dist=(a,b)=>hypot(a[0]-b[0],a[2]-b[2])

// A path consists of short outdoor and indoor walks joined by exact sill
// crossings. Doorways are never goals for an unrestricted valley search.
// The same links are walked back out, even on a different errand.
export function walkHome(game,plan){
 const w=game.walk.ways
 function begin(a,site){
  const v=a.visit
  // Only the walker's current link and last foothold need saving. The
  // moving leaf, all clearance checks and bends are live after a reload.
  v.trip={home:site.home,room:site.room,stand:site.stand.slice(),leg:1}
  v.foot=a.figure.root.position.toArray()
  game.daily.save()
  reset(a)
 }
 function reset(a){
  a.links=null;a.link=null;a.waiting=null;a.low=false
 }
 function prepare(a,trip,n){
  const house=plan()[trip.home],node=a.links[n]
  const from=a.links[n-1].at,to=node.at
  const link={from,to,door:node.door,room:node.room,avoid:[],index:0,turns:[]}
  if(link.room){
   const r=house.rooms[link.room]
   link.box=r.box;link.y=house.floors[r.level]
   if(r.gap)link.avoid.push(r.gap)
   for(const bed of house.beds)if(bed.room===link.room)link.avoid.push(bed.at)
   for(const f of house.fires||[])if(f.room===link.room)link.avoid.push(f.at)
   // A low mattress is a step as far as the player is concerned. Company
   // goes around it, including when only the plan is present.
   // Other fittings can move. Consult pass() for those at every step.
  }
  return link
 }
 function step(link,x,y,z,u,v){
  const h=w.pass(x,y,z,u,v)
  if(!finite(h)||abs(h-y)>.42+1e-5)return NaN
  if((w.lid?.(u,h,v)??Infinity)<h+1.70-1e-5)return NaN
  if(link.room){
   if(!closeTo(h,link.y)||!within(link.box,u,v,-.24))return NaN
   for(const b of link.avoid)if(within(b,u,v,.216))return NaN
  }else if(link.door){
   const s=footing(w,u,h,v)
   if(s.surface==='wall'||!closeTo(s.y,h)||/^dw\.(bed|stair)\./.test(s.id))return NaN
  }
  return h
 }
 function line(link,start,end,keep=false){
  let [x,y,z]=start
  const n=max(1,ceil(dist(start,end)/.065))
  for(let i=1;i<=n;i++){
   const u=start[0]+(end[0]-start[0])*i/n,v=start[2]+(end[2]-start[2])*i/n
   const h=step(link,x,y,z,u,v)
   if(!finite(h)){
    if(keep)link.obstruction=[x,y,z,u,v]
    return false
   }
   x=u;y=h;z=v
  }
  return closeTo(y,end[1])
 }
 // Most rooms are one straight walk. A hearth, bed or an open stair may
 // divide one. Search only that room, on demand, at most one small grid
 // per blocked link. Never walk across a gap even if a stair fits below.
 function* around(link,start,end){
  const [left,top,right,bottom]=link.box,y=link.y
  const cols=ceil((right-left-.51)/.21),rows=ceil((bottom-top-.51)/.21)
  if(cols<1||rows<1||(cols+1)*(rows+1)>540)return null
  const dx=(right-left-.51)/cols,dz=(bottom-top-.51)/rows
  const points=[],q=[],seen=new Set()
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const id=points.length,x=left+.255+i*dx,z=top+.255+j*dz
   const at=[x,y,z],p={at,id,i,j,d:dist(at,end)}
   points.push(p)
   if(dist(start,at)<.44&&line(link,start,at)){q.push(p);seen.add(id)}
  }
  let expanded=0
  while(q.length){
   // A bounded number of neighbours per frame, independent of hardware.
   if(++expanded%12===0)yield
   let k=0
   for(let i=1;i<q.length;i++)if(q[i].d<q[k].d)k=i
   const p=q[k];q[k]=q[q.length-1];q.pop()
   if(p.d<.62&&line(link,p.at,end)){
    const raw=[end]
    for(let a=p;a;a=a.parent)raw.push(a.at)
    const turns=[]
    let at=start
    for(let i=raw.length-1;i>0;){
     let j=max(0,i-10)
     while(j<i&&!line(link,at,raw[j]))j++
     at=raw[j];if(j)turns.push(at)
     i=j-1
    }
    return turns
   }
   for(let j=max(0,p.j-1);j<=min(rows,p.j+1);j++)for(let i=max(0,p.i-1);i<=min(cols,p.i+1);i++){
    const n=points[j*(cols+1)+i]
    if(seen.has(n.id)||!line(link,p.at,n.at))continue
    n.parent=p;q.push(n);seen.add(n.id)
   }
  }
  return null
 }
 function clear(a,link,trip,p,to){
  if(link.door){
   const o=opening(plan(),trip.home,link.door)
   if(!ajar(game,o,link.door)){a.waiting=link.door;link.checked=false;return false}
  }
  if(link.checked)return true
  if(link.search)return detour(a,link)
  if(link.obstruction){
   // Retest just the blocked step while the player is moving a load.
   if(!finite(step(link,...link.obstruction))){a.waiting='path';return false}
   link.obstruction=null
  }
  const start=p.toArray()
  if(!line(link,start,to,true)){
   if(!link.room){a.waiting='path';return false}
   link.search=around(link,start,to)
   return detour(a,link)
  }
  if(link.door&&!line(link,to,start,true)){a.waiting='path';return false}
  link.checked=true
  return true
 }
 function detour(a,link){
  const next=link.search.next()
  if(!next.done)return false
  link.search=null
  if(!next.value?.length){a.waiting='path';return false}
  link.turns=next.value;link.index=0;link.obstruction=null;link.checked=true
  return true
 }
 function advance(a,p,dt,arrived,outside){
  const v=a.visit,t=v.trip,inward=v.goal==='supper'
  if(!w?.pass||!w.stand){a.waiting='path';return 0}
  if(!a.links)a.links=passages(plan(),t)
  let moved=0
  a.low=false
  while(dt>0){
   const link=a.link??=prepare(a,t,t.leg),end=inward?link.to:link.from
   if(hypot(end[0]-p.x,end[2]-p.z)<.001&&closeTo(end[1],p.y)){
    a.link=null;a.waiting=null
    if(inward&&t.leg===a.links.length-1){
     arrived(a.id);a.final=true;break
    }
    if(!inward&&t.leg===1){
     delete v.trip;reset(a);outside(a);break
    }
    t.leg+=inward?1:-1
    game.daily.save()
    continue
   }
   if(!clear(a,link,t,p,end)){
    // Just inside the cross-wall there is hardly a pace to the bed.
    // Keep the head down even when the leaf takes a while to open.
    a.low=link.door==='S.in.door'
    a.bearing=atan2(end[0]-p.x,end[2]-p.z)
    break
   }
   a.waiting=null
   const q=link.turns[link.index]||end,dx=q[0]-p.x,dz=q[2]-p.z,d=hypot(dx,dz)
   if(d<.0001){
    if(q===end){a.waiting='floor';break}
    link.index++;continue
   }
   const speed=link.door?.794:link.room?.918:1.16
   const stride=min(.061,d,dt*speed),x=p.x+dx/d*stride,z=p.z+dz/d*stride
   const y=step(link,p.x,p.y,p.z,x,z)
   if(!finite(y)){
    a.waiting='path';link.checked=false;link.turns=[];link.index=0
    break
   }
   p.set(x,y,z);p.toArray(v.foot);a.bearing=atan2(dx,dz)
   const next=a.links[t.leg+(inward?1:-1)]
   a.low=!!link.door||!!next?.door&&hypot(end[0]-p.x,end[2]-p.z)<.86
   moved+=stride;dt-=stride/speed
   if(stride===d&&q!==end)link.index++
  }
  return moved
 }
 return {begin,reset,advance}
}
