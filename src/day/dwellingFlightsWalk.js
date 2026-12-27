import {apply} from '../plans.js'
import {follow} from '../site.js'
import {PERSON,surfaces} from '../surfaces.js'
import {layout,stairRun} from './dwellingFlights.js'

const {min,max,abs,ceil,hypot,round}=Math
const close=(x,y)=>abs(x-y)<.003
const low=PERSON.low+.012
const slice={...PERSON,up:0,down:0,low:.065}
const point=p=>[p.x,p.y,p.z]
const roomAt=(r,i)=>i?r.upper:r.lower
const safeHead=(w,x,y,z)=>w.lid(x,y,z)>=y+low

// Never let walk.place choose a substitute in the yard. The actual
// walking surface must be the landing, not a chair or a stair below it.
export function landing(w,p,room){
 const [x,y,z]=p,f=w.stand(x,y,z)
 return f.id===room&&close(f.y,y)&&w.room(x,y,z)===room&&
  w.press(x,y,z,PERSON)<=0&&safeHead(w,x,y,z)
}
function approach(w,a,b,room){
 const n=max(1,ceil(hypot(b[0]-a[0],b[2]-a[2])/.055))
 let [x,y,z]=a
 for(let i=1;i<=n;i++){
  const u=a[0]+(b[0]-a[0])*i/n,v=a[2]+(b[2]-a[2])*i/n
  y=w.pass(x,y,z,u,v)
  if(!close(y,b[1])||w.room(u,y,v)!==room||!safeHead(w,u,y,v))return false
  x=u;z=v
 }
 return true
}
function clearEnd(w,p,room){
 if(!landing(w,p,room))return false
 for(const [dx,dz] of [[0,.23],[0,-.23],[.23,0],[-.23,0]]){
  const next=[p[0]+dx,p[1],p[2]+dz]
  if(landing(w,next,room)&&approach(w,p,next,room)&&approach(w,next,p,room))return true
 }
 return false
}

// Walk the installed tread surfaces in BOTH directions. A continuous
// lid or a high riser invalidates the run even if both endpoints fit.
function stairs(w,r){
 for(const sign of [1,-1]){
  const [a,b]=sign>0?[r.foot,r.exits[0]]:[r.exits[0],r.foot]
  const n=ceil(hypot(a[0]-b[0],a[2]-b[2])/.038)
  let [x,y,z]=a
  for(let i=1;i<=n;i++){
   const X=a[0]+(b[0]-a[0])*i/n,Z=a[2]+(b[2]-a[2])*i/n
   const Y=w.pass(x,y,z,X,Z)
   if(!Number.isFinite(Y)||(Y-y)*sign<-.001||!safeHead(w,X,Y,Z))return false
   const f=w.stand(X,Y,Z)
   if(!close(f.y,Y)||![r.lower,r.upper,'dw.stair.'+r.home].includes(f.id))return false
   x=X;y=Y;z=Z
  }
  if(!close(y,b[1]))return false
 }
 return true
}

// Check the whole leaning body against the stiles. A vertical cylinder
// would hit the ladder with its knees and miss a beam above the shoulders.
// Every slice retains the walker's radius. The deck edges are checked by
// layout and by the real lid query from underneath the cut.
function shaft(w,r,exit){
 const [x,z]=r.at,H=r.high
 // Step up against the first rung. From here on the shoulders lean
 // with the two stiles, and the eye settles over the hatch.
 if(!approach(w,r.foot,[x,r.low,z+.914],r.lower))return false
 const n=ceil((H-r.low)/slice.low)
 for(let i=0;i<=n;i++){
  const y=r.low+(H-r.low)*i/n,Z=z+(H+.9-y)*r.lean+.294
  if(w.press(x,y,Z,slice)>0)return false
 }
 const [X,,Z]=r.crown
 for(let i=0;i<=4;i++)if(w.lid(X,r.low,Z+(r.below[2]-Z)*i/4)<H+low)return false
 const steps=ceil(abs(exit[0]-X)/.047)
 for(let i=0;i<=steps;i++){
  const u=X+(exit[0]-X)*i/steps
  if(w.press(u,H,Z,PERSON)>0||!safeHead(w,u,H,Z))return false
 }
 return true
}
export function route(w,c,home,from){
 const r=layout(c,home)
 if(!r||!clearEnd(w,r.foot,r.lower))return null
 if(from&&close(from[1],r.high))r.exits.sort((a,b)=>abs(a[0]-from[0])-abs(b[0]-from[0]))
 for(const top of r.exits){
  if(!clearEnd(w,top,r.upper))continue
  if(r.run?!stairs(w,r):!shaft(w,r,top))continue
  return {...r,top}
 }
 return null
}

// The same rise and boxes as dwellingFinish.climbing. They exist only
// during a final dry fit. Never add a fictitious ramp to the live walker.
function treads(w,c,home){
 const l=c.levels[0]
 if(!l?.at||l.kind==='ladder')return
 const {box:[a,b,x,z],along,from,to}=stairRun(l.at),[y,Y]=c.floors
 const n=round((Y-y)/.2),run=(to-from)/n
 for(let i=0;i<n;i++){
  const h=y+(Y-y)*(i+1)/n,s=from+run*i
  w.add({box:along?[s,b,s+run,z]:[a,s,x,s+run],y:h,low:h-.065,id:'dw.stair.'+home,surface:'wood'})
 }
}
function standsClear(w,p,home,cut,high){
 if(!p)return true
 const {x,y,z}=p
 if(![x,y,z].every(Number.isFinite))return false
 const room=w.room(x,y,z)
 if(cut&&close(y,high)){
  const [a,b,u,v]=cut
  if(hypot(max(a-x,0,x-u),max(b-z,0,z-v))<PERSON.radius)return false
 }
 if(!room.startsWith(home==='sole'?'S.':'F.'))return true
 const f=w.stand(x,y,z)
 return close(f.y,y)&&w.press(x,y,z,PERSON)<=0&&safeHead(w,x,y,z)
}

// One synchronous preview at the final peg. Surfaces consumes a plan;
// site.standing has one active plan. Restore that survey in finally,
// before any sound, save, deed or observer. No live fixture is replaced.
export function canFit(game,p,op){
 const before=game.store.plan,next=apply(before,op.deeds),home=p.home,c=next[home]
 const fixtures=game.walk?.ways?.fixtures
 if(!fixtures)return false
 const actor=game.walk.data,other=game.tandem?.report?.()?.data
 const w=surfaces(game,next)
 for(const f of fixtures){
  if(f.id!=='dw.stair.'+home&&f.id!=='dw.brace.'+home)w.add(f)
 }
 treads(w,c,home)
 try{
  follow(next)
  if(c.levels[0].at&&!route(w,c,home))return false
  const cut=op.deeds.find(d=>d.do==='floor')?.gap
  return [actor,other].every(p=>standsClear(w,p,home,cut,c.floors[1]))
 }finally{follow(before)}
}

// Walk's supported pose has its own bounded movement and natural settling
// under beams. Use three holds (turn in, rise, step sideways) and the
// actual hand height on the stiles. No clock, new walking surface or
// camera writes. The only place() is on a checked, solid landing.
const rung='dw.hold.'
const samePoint=(a,b)=>a.every((n,i)=>close(n,b[i]))
function leading(w,from,p,room){
 if(!landing(w,from,room))return null
 if(samePoint(from,p))return []
 if(approach(w,from,p,room))return [p]
 for(const mid of [[p[0],p[1],from[2]],[from[0],p[1],p[2]]])
  if(landing(w,mid,room)&&approach(w,from,mid,room)&&approach(w,mid,p,room))return [mid,p]
 return null
}
const space=(game,p)=>{
 const other=game.tandem?.report?.()?.data
 return !other||abs(other.y-p[1])>PERSON.low||hypot(other.x-p[0],other.z-p[2])>2*PERSON.radius
}
export function climber(game,book){
 const {walk,store,journey,hands,daily}=game,w=walk.ways
 let grip=null
 const cap=([x,y,z])=>min(y+1.635,w.lid(x,y,z)-.21)
 const put=(p,room,yaw)=>{
  if(!landing(w,p,room))return false
  walk.place(p[0],p[2],yaw,walk.data.pitch,p[1])
  return samePoint(point(walk.data),p)&&w.room(...point(walk.data))===room
 }
 function clear(){
  grip=null
  if(book.climb){delete book.climb;daily.save()}
 }
 // A crate may have been set on the old stance during the climb.
 // Prefer another support on that same floor to the opposite end.
 function returnTo(r,end,from,yaw){
  const room=roomAt(r,end),same=end?r.exits:[r.foot]
  if(put(from,room,yaw))return true
  for(const p of same)if(put(p,room,yaw))return true
  for(const p of [from,...same]){
   const q=w.free(p[0],p[1],p[2],false,PERSON,.86)
   if(q&&close(q.y,p[1])&&put(point(q),room,yaw))return true
  }
  for(const p of end?[r.foot]:r.exits)if(put(p,roomAt(r,1-end),yaw))return true
  return false
 }
 function recover(){
  const b=book.climb
  if(!b||!w)return
  const r=['sole','faggio'].includes(b.home)&&[0,1].includes(b.end)&&Number.isFinite(b.yaw)&&
   layout(store.plan[b.home],b.home)
  if(r&&Array.isArray(b.from)&&b.from.length===3&&b.from.every(Number.isFinite))
   returnTo(r,b.end,b.from,b.yaw)
  clear()
 }
 function cancel(){
  if(!grip)return
  const {from,end,r,yaw}=grip
  if(returnTo(r,end,from,yaw))clear()
  else grip.waiting=true
 }
 function hold(){
  const g=grip,{stops,from,r}=g
  if(!stops.length){
   if(!space(game,g.to)||!put(g.to,roomAt(r,1-g.end),walk.data.yaw)){cancel();return}
   clear()
   journey.worked(.12);game.sound('wood',.33)
   return
  }
  const {at:[x,y,z],eye}=g.stop=stops.shift()
  const yaw=!stops.length&&g.end?Math.PI:0
  walk.sit({id:rung+r.home,x,y,z,head:eye,yaw,climbing:true,exit:[from[0],from[2],from[1]]})
  game.sound('wood',.22)
 }
 function grab(home,end,hit){
  if(grip?.waiting&&home===grip.r.home){cancel();return !grip}
  if(grip||hands.held||walk.seat||!w||typeof walk.sit!=='function'||hit?.distance>2.71)return false
  const from=point(walk.data),c=store.plan[home],r=route(w,c,home,from)
  if(!r||r.run)return false
  const room=roomAt(r,end),a=end?r.top:r.foot,to=end?r.foot:r.top
  if(!close(from[1],a[1])||!space(game,to))return false
  const path=leading(w,from,a,room)
  if(!path)return false
  const stops=path.map(at=>({at,eye:cap(at)}))
  const rail=[{at:r.below,eye:r.low+1.47},{at:r.crown,eye:cap(r.crown)}]
  stops.push(...(end?rail.reverse():rail),{at:to,eye:cap(to)})
  const yaw=walk.data.yaw
  grip={from,r,end,to,stops,yaw}
  // A save taken with both feet off the floor resumes from the last
  // checked support, never from the shadow of the ladder downstairs.
  book.climb={home,end,from,yaw}
  daily.save()
  hold()
  return true
 }
 function tick(){
  if(!grip)return
  if(grip.waiting){
   // Both floors are temporarily occupied. Keep the last rung until
   // a support is free. Try again on an explicit move, not every frame.
   if(walk.seat?.id!==rung+grip.r.home)cancel()
   return
  }
  const {r,stop:{at:[x,,z],eye}}=grip
  if(walk.seat?.id!==rung+r.home){cancel();return}
  if(!close(walk.data.x,x)||!close(walk.data.z,z)||!close(walk.eye,eye))return
  // Recheck at each handover, including furniture put down meanwhile.
  if(!clearEnd(w,r.top,r.upper)||!clearEnd(w,r.foot,r.lower)||!shaft(w,r,r.top)){cancel();return}
  hold()
 }
 function refresh(next){
  if(!grip)return
  const {r}=grip,now=layout(next[r.home],r.home)
  if(!now||now.kind!==r.kind||!samePoint(now.at,r.at)||!samePoint(now.gap,r.gap)||
    !now.exits.some(p=>samePoint(p,r.top)))cancel()
 }
 return {grab,tick,recover,refresh,get busy(){return !!grip}}
}
