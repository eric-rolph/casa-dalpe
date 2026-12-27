import {BODY} from '../contract.js'
import {may} from '../plans.js'
import {meets} from './frameCuts.js'

// A stair box runs uphill along its long dimension. The ladder origin is
// the top of a pair of stiles, .90 above the floor, not a foothold.
export const steps={
 sole:{stair:[1.27,-4.42,2.00,-1.87],ladder:[1.66,-4.06],room:'S.hill'},
 faggio:{stair:[-5.02,-5.92,-4.30,-3.56],ladder:[-4.71,-5.92],room:'F.up'}}
const {abs,min,max,hypot}=Math
const mm=n=>Math.round(n*1000)/1000
const same=(a,b)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((v,i)=>abs(v-b[i])<1e-6)
const inside=([a,b,x,z],[l,s,u,v],r=0)=>a>=l+r&&b>=s+r&&x<=u-r&&z<=v-r
const square=(x,z,r)=>[x-r,z-r,x+r,z+r]
const stair=at=>at.length===4?at:[at[0]-.4,at[1]-1.3,at[0]+.4,at[1]+1.3]
export const gapFor=(a,k)=>k==='ladder'?[a[0]-.37,a[1]-.08,a[0]+.37,a[1]+.8]:stair(a)
const near=(x,z,[a,b,p,q],r)=>hypot(max(a-x,0,x-p),max(b-z,0,z-q))<r
const id=(home,name)=>(home==='sole'?'S.':'F.')+name
const quiet=(c,name)=>c.winter?.room===name&&c.winter.state==='stands'&&c.winter.kind!=='lime'
const R=BODY.radius+.006

export function fixedPlace(room,[a,b,p,q]){
 // Keep windows and both sides of every passage door free. The deep
 // stall, the little stove below and the first bed remain in their lanes.
 return ({
  'S.hill':[p-.50,-2.81,p-.06,-1.76],'S.view':[a+.08,b+.35,a+.50,b+1.58],
  'S.low':[p-.48,b+.53,p-.08,b+1.74],'S.deep':[a+.12,q-.56,a+1.34,q-.08],
  'F.up':[-5.91,-6.46,-4.96,-5.97],'F.down':[-5.95,-6.52,-4.96,-6.07]})[room]
}

// Test retained things in the plan too. A stove imported from an earlier
// household need not have a live collision fixture in the current room.
function clear(c,name,x,z){
 const room=c.rooms[name]
 if(!inside(square(x,z,R),room.box))return false
 if(c.beds.some(b=>b.room===name&&near(x,z,b.at,R))||c.fires.some(f=>f.room===name&&near(x,z,f.at,R)))return false
 if(!c.beds.some(b=>b.room===name)&&room.use.some(u=>u==='work'||u==='sit')){
  const box=fixedPlace(id(c.ridge==='z'?'sole':'faggio',name),room.box)
  if(box&&near(x,z,box,R))return false
 }
 if(c.flue.state!=='none'&&(c.flue.from==='down'||room.level)&&near(x,z,c.flue.box,R))return false
 return !c.roof.props.some(([u,v,m])=>(!room.level||m===undefined)&&hypot(u-x,v-z)<R+.08)
}
export function stairRun(at){
 const box=stair(at),[a,b,x,z]=box,along=x-a>z-b
 const point=(s,h)=>along?[s,h,(b+z)/2]:[(a+x)/2,h,s]
 return {box,along,point,from:along?a:b,to:along?x:z}
}

// A climber steps sideways off the last rung, away from both the rails
// and the hole. A full-width loft can have only one usable side.
export function layout(c,home,l=c.levels[0]){
 if(!l?.at||c.fill)return null
 const [x,z]=l.at,[low,high]=c.floors
 const pair=level=>Object.keys(c.rooms).find(n=>{
  const r=c.rooms[n]
  return r.level===level&&inside(square(x,z,0),r.box)
 })
 const u=pair(1),d=pair(0)
 if(!u||!d)return null
 const gap=c.rooms[u].gap
 if(!gap||quiet(c,u)&&meets(gap,c.winter.box))return null
 const route={home,kind:l.kind,at:l.at,low,high,gap,upper:id(home,u),lower:id(home,d)}
 if(l.kind==='ladder'){
  // Room for boots and shoulders where they actually meet the deck,
  // with the same lean as timber.climb and surfaces.press.
  const lean=.62/(high+.9-low),foot=[x,low,z+1.15],crown=[x,high,z+.49]
  const below=[x,low,z+(high+.9-low-1.47)*lean+.294]
  if(!inside([x-R,z+.9*lean,x+R,z+(.9+c.deck)*lean+.294+R],gap))return null
  if(!clear(c,d,x,foot[2])||!clear(c,d,x,z+.62)||!clear(c,u,x,crown[2]))return null
  const exits=[]
  for(const edge of [gap[2],gap[0]]){
   const X=mm(edge+(edge>x?.31:-.31))
   if(abs(X-x)>1.03||!clear(c,u,X,crown[2]))continue
   if(!clear(c,u,(X+x)/2,crown[2]))continue
   exits.push([X,high,crown[2]])
  }
  return exits.length?{...route,lean,foot,crown,below,exits}:null
 }
 if(l.kind!=='stair'&&l.kind!=='steel')return null
 const run=stairRun(l.at),{box,point,from,to}=run
 // The top tread must actually reach the board. Even a narrow slot
 // beyond that tread is a full-storey drop for the walking surface.
 if(abs(to-gap[run.along?2:3])>1e-6)return null
 if(!inside(box,gap)||min(box[2]-box[0],box[3]-box[1])<2*R||to-from<1.8)return null
 const foot=point(from-.31,low),top=point(to+.31,high)
 if(!clear(c,d,foot[0],foot[2])||!clear(c,u,top[0],top[2])||near(top[0],top[2],gap,R))return null
 for(let i=0;i<=12;i++){
  const [a,,b]=point(from+(to-from)*i/12,low)
  if(!clear(c,d,a,b)||!clear(c,u,a,b))return null
 }
 return {...route,run,foot,exits:[top]}
}

function* marks(home,kind,gap){
 const w=steps[home],ladder=kind==='ladder',at=ladder?w.ladder:w.stair
 yield at
 if(gap){
  // No saw near a retained opening. Try a rail on either jamb, starting
  // with the foot nearest the ordinary workshop approach.
  const [a,b,x,z]=gap
  if(ladder){
   for(const v of [at[1],b+.65,z-1.37,(b+z)/2-.58,b+.32])
    for(const u of [x-.32,a+.32,(a+x)/2])yield [mm(u),mm(v)]
  }else{
   // Keep a distinct opening on later removal. Fit under its header,
   // leaving the old bottom trimmer just in front of the first riser.
   const k=x-a>z-b?0:1,cut=[...gap]
   cut[k]=mm(gap[k]+max(0,min(.05,(gap[k+2]-gap[k]-1.8)/2)))
   yield cut
  }
  return
 }
 // A cupboard, bedding or a flue may be taking the first mortise.
 for(const [dx,dz] of [[.18,0],[-.18,0],[.42,0],[-.42,0],[0,.37],[.68,.32],[-.68,.32]])
  yield at.map((v,i)=>mm(v+(i%2?dz:dx)))
 if(!ladder){
  // Try the full tread pitch, then trim only the distance needed at
  // the foot of the run. A short run ducks under its own higher treads.
  for(const trim of [0,.1,.2,.31,.47])for(const dx of [0,.18,-.18,.42,-.42]){
   const tail=min(.47-trim,home==='sole'?.47:.24)
   yield [mm(at[0]+dx),mm(at[1]+tail+trim),mm(at[2]+dx),mm(at[3]+tail)]
  }
 }
}

// Only the exact opening of a fitted flight is its own to take up. In
// particular an existing smoke loft survives a rehang AND a later removal.
export function fittingFor(plan,home,kind){
 const c=plan[home],old=c.levels[0],room=steps[home].room,key=room.slice(2),r=c.rooms[key]
 if(c.fill||!kind)return null
 const keep=r.gap&&!(old?.at&&same(r.gap,gapFor(old.at,old.kind)))?r.gap:null
 const floor=gap=>({do:'floor',room,kind:r.floor,gap})
 const set=at=>({do:'levels',home,kind,at})
 if(kind==='slope'){
  if(old.kind==='slope')return null
  return keep?[set(undefined)]:[floor(undefined),set(undefined)]
 }
 if(old.kind===kind&&layout(c,home))return null
 for(const at of marks(home,kind,keep)){
  const gap=keep||gapFor(at,kind),l=set(at)
  if(keep&&same(keep,gapFor(at,kind)))continue
  if(!inside(gap,r.box)||!keep&&quiet(c,key)&&meets(gap,c.winter.box))continue
  if(!keep&&may(plan,floor(gap))!==true||may(plan,l)!==true)continue
  const roomAfter={...r,gap}
  const next=keep?c:{...c,rooms:{...c.rooms,[key]:roomAfter}}
  if(!layout(next,home,l))continue
  return keep?[l]:[floor(gap),l]
 }
 return null
}
