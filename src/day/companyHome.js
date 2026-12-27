import {ground} from '../site.js'
import {shelter} from './companyStay.js'

// The pass doors are the entrances to the lived-in storeys. A bed below
// does not make a stable door, a light or a hole in the floor a safe route.
const {abs,max,hypot}=Math
const finite=Number.isFinite
const extent=(b,x,z)=>hypot(max(b[0]-x,x-b[2],0),max(b[1]-z,z-b[3],0))
const letter=home=>home==='sole'?'S.':'F.'
export const closeTo=(a,b)=>abs(a-b)<.045

export function footing(ways,x,y,z){
 const out={}
 return ways.stand(x,y,z,.42,out)||out
}

// Coordinates on the cloth. Positive z is the long, free edge. A bench
// made from a door in either of Sole's rooms has its long side along z.
export function onBoard(site,x,y,z){
 const {at,turn}=site
 return [at[0]+(turn?turn*z:x),at[1]+y,at[2]+(turn?-turn*x:z)]
}
function arrange(plan,home,room,w,fixtures){
 const c=plan[home],r=c.rooms[room],id=letter(home)+room
 if(!r||r.level!==1||!r.floor||r.floor==='none')return null
 const y=c.floors[r.level],[a,b,m,n]=r.box,choices=[]
 // Reuse the actual plank if the player put it there. A standing supper
 // also fits on two folding brackets against an otherwise free wall.
 const plank=fixtures.find(f=>f.id==='dw.bed.'+id&&finite(f.y)&&abs(f.y-y-.74)<.02)
 if(plank){
  const [u,v,x,z]=plank.box
  choices.push([(u+x)/2,(v+z)/2,x-u>z-v?0:room==='view'?1:-1,true])
 }
 for(const x of home==='faggio'?[m-.83,m-1.18,a+.94]:[m-1.16,m-.69,a+.69]){
  choices.push([x,b+.26,0,false])
 }
 const avoid=[r.gap,...c.beds.filter(e=>e.room===room).map(e=>e.at),
  ...(c.fires||[]).filter(f=>f.room===room).map(f=>f.at)]
 for(const f of fixtures)if(f!==plank&&finite(f.y)&&f.y>y+.07&&!(f.low>y+1.2))avoid.push(f.box)
 const clear=(x,z,d)=>x>a+d&&x<m-d&&z>b+d&&z<n-d&&
  !avoid.some(rect=>rect&&extent(rect,x,z)<d)&&!w.blocked?.(x,y,z,d)&&
  closeTo(footing(w,x,y,z).y,y)&&(w.lid?.(x,y,z)??Infinity)>y+(d<.1?1.18:1.87)
 for(const [x,z,turn,reuse] of choices){
  if(!reuse){
   if(plank&&extent(plank.box,x,z)<.57)continue
   if(room==='hill'&&abs(x-c.cross.open['S.in.door']?.at)<.94)continue
   if(![-.39,0,.39].every(dx=>[-.155,.155].every(dz=>clear(x+dx,z+dz,.085))))continue
  }
  const at=[x,y+.74,z],site={home,room,id,y,turn,at,reuse}
  const stand=onBoard(site,.19,-.74,.55),other=onBoard(site,-.27,-.74,.67)
  if(!clear(stand[0],stand[2],.25)||!clear(other[0],other[2],.245))continue
  if(w.room&&w.room(...stand)!==id)continue
  site.stand=stand
  site.key=[home,room,x,z,turn,+reuse].join('/')
  return site
 }
 return null
}

export function supperRoom(game,plan,own=plan?.site?.home){
 const w=game.walk?.ways
 if(!w?.pass||!w.stand||!plan?.site)return null
 const options=own?[own]:['sole','faggio'].filter(h=>plan[h]?.beds?.length)
 if(options.length!==1)return null
 const home=options[0],c=plan[home]
 if(!c?.beds?.length||shelter(plan,home))return null
 const report=Object.hasOwn(game,'dwelling')?game.dwelling?.report?.()?.homes?.[home]:null
 if(report?.dry===false||report?.furnished===false)return null
 // With no designated home, a guest bunk by itself is not an invitation.
 if(!own&&!report?.finished&&!c.beds.some(e=>c.rooms[e.room]?.use?.includes('sleep')&&
  !c.rooms[e.room]?.use?.includes('guests')))return null
 const fixtures=w.fixtures||[]
 const used=k=>c.rooms[k]?.use?.some(s=>s==='work'||s==='sit'||s==='cook')
 const back=home==='sole'&&!used('hill')&&(used('view')||c.beds.some(e=>e.room==='view')&&!c.beds.some(e=>e.room==='hill'))
 for(const room of home==='faggio'?['up']:back?['view','hill']:['hill','view']){
  const site=arrange(plan,home,room,w,fixtures)
  if(site&&passages(plan,site).every(p=>!p.door||possible(opening(plan,home,p.door))))return site
 }
 return null
}

export function opening(plan,home,id){
 const c=plan[home]
 return c?.open?.[id]||c?.cross?.open?.[id]
}
function possible(o){
 return o?.size?.[0]>=.65&&o.size[1]>=1.70&&['old','plank','glass','hole'].includes(o.leaf)
}
export function ajar(game,o,id){
 if(!possible(o))return false
 if(o.leaf==='hole')return true
 const item=game.hands.get((o.leaf==='glass'?'dw.hinge.':'hinge ')+id)
 return finite(item?.value)&&abs(item.value)>=1.14&&item.shown!==false
}

// Gates belong to the link, not to the destination. They are tested in
// *both* directions. The two broad ends of a link leave room for a swing.
export function passages(plan,site){
 const {home,room,stand}=site,c=plan[home],sole=home==='sole'
 const id=letter(home)+'pass.door',z=opening(plan,home,id)?.at??(sole?-1.55:-3.75)
 const face=sole?c.box[0]:c.box[2],y=c.floors[1]
 const path=[{at:[-1.78,ground(-1.78,1.63),1.63]}]
 if(sole)path.push({at:[face-1.14,ground(face-1.14,z),z]})
 else path.push({at:[face+.86,c.terrace.top,z]})
 path.push({at:[face+(sole?c.wall+1.06:-c.wall-.695),y,z],door:id})
 if(room==='view'){
  const key='S.in.door',x=(opening(plan,home,key)?.at??1.15)+.055
  path.push({at:[x,y,c.cross.z[1]+.47],room:'hill'})
  path.push({at:[x,y,c.cross.z[0]-.347],door:key})
 }
 path.push({at:stand,room})
 return path
}
