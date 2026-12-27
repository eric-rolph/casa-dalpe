import {lay} from '../slabs.js'
import {SKIN} from './stone.js'
import {fittedPlate,openingsIn,roofLights} from './frameRoof.js'

// These three widths were surveyed across the actual rents on the small
// stone pitch, in slope metres. Height, position, bow and bearing come
// from the same slab layout used by hands and by the rain mask.
const edges=[[.985,1.585],[2.075,2.285],[2.755,3.215]]
const seated=new Map()
function repairs(home){
 if(seated.has(home))return seated.get(home)
 const {holes,slabs}=lay(home)
 const caps=[...holes].sort((a,b)=>a.u-b.u).map((o,i)=>{
  const [l,h]=edges[i],a=l-.082,b=h+.079,lo=o.low-.086,hi=o.top+.073
  const pts=[[a+.034,lo],[(a+b)*.5,lo-.008],[b-.027,lo],[b,lo+.029],
   [b-.006,hi-.034],[b-.046,hi],[a+.039,hi],[a+.008,hi-.037],[a,lo+.045]]
  const rest=[]
  let from=Infinity,to=-1
  // Find the stone underneath both ends of the lap. Like the parent
  // settlement, a linear underside only needs testing at interval ends.
  for(const s of slabs){
   if(s.side!==o.side||s.a>=b||s.b<=a||s.lo>=hi||s.hi<=lo)continue
   from=Math.min(from,s.n);to=Math.max(to,s.n)
   for(const v of [Math.max(lo,s.lo),Math.min(hi,s.hi)])
    rest.push([(v-lo)/(hi-lo),s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo)+s.t])
  }
  // The least lift that bears at both ends without turning uphill water
  // back towards the ridge. Fit once per layout, never during a tick.
  const length=hi-lo
  let best=Infinity,foot=0,head=0
  for(let j=-30;j<=18;j++){
   const rise=j*.005*length
   let y=0
   for(const [t,z] of rest)y=Math.max(y,z-t*rise)
   if(y+rise*.5<best){best=y+rise*.5;foot=y;head=y+rise}
  }
  // n seeds the cleavage and patina only. Laps are fixed to the bed,
  // never registered as a duplicate loose piece or saved with a new ID.
  return {side:o.side,a,b,lo,hi,pts,t:.029+.002*i,n:slabs.length+i,foot,head,from,to}
 })
 seated.set(home,caps)
 return caps
}

const span=s=>s?s.split('-').map(Number):null
export function fixedLaps(c,home,sky=roofLights(c)){
 const r=c.roof,list=[]
 if(r.state==='gone')return list
 const on=span(r.on),off=span(r.off)
 const laid=(a,b)=>!(on&&(a<on[0]||b>on[1])||off&&a<=off[1]&&b>=off[0])
 if(r.state==='new'||r.state==='mended')
  for(const q of repairs(home))if(laid(q.from,q.to))list.push(q)
 // there() withdraws the entire numbered slab when its centre is in the
 // opening. Re-bed only its cut ends as fixed flashing. A stone that the
 // player lifted by hand elsewhere never qualifies for this treatment.
 for(const {f,rect:[a,b,x,y]} of sky){
  for(const s of lay(home).slabs){
   if(s.side!==f.side||!laid(s.n,s.n))continue
   const u=(s.a+s.b)/2,v=(s.lo+s.hi)/2
   if(u>a&&u<x&&v>b&&v<y&&(s.a<a||s.b>x||s.lo<b||s.hi>y))list.push(s)
  }
 }
 return list
}

// Sorting changes the range of cleavage tones along each course. Brushing
// takes moss off the lip, leaving mineral crust, soot and growth in cracks.
// Preserve all the original grain coordinates, triangle order and masses.
export function dressedPlate(put,f,s,tone,sky,r){
 const mixed=s.n%7===3?1.2:s.n%5===1?.82:1
 const row=s.row??0
 const grade=r.look==='sorted'?.96+.022*((row*3+s.side)%5):
  r.look==='part'&&(row+s.side)%3===0?1.13:mixed
 if(r.moss!=='brushed')return fittedPlate(put,f,s,tone*grade,sky)
 const brushed={...put,skin(layer,dir,at,other,growth){
  put.skin(layer,dir,at,other,typeof growth==='function'?p=>{
   const v=growth(p)
   return v<0?v*.13:v
  }:growth)
 }}
 fittedPlate(brushed,f,s,tone*grade,sky)
}

// Cut the numbered pieces FIRST. Return the same list with the same
// indices, including the exact vertex offsets that loose hands use.
// Fixed flashing has no graspable duplicate in the picker.
export function cover(put,plan,home,letter,sky,list,tone){
 const {sides}=lay(home),c=plan[home],r=c.roof
 const draw=s=>dressedPlate(put,sides[s.side],s,tone,sky,r)
 const pieces=list.map(s=>{
  const from=put.count
  draw(s)
  return {id:letter+'.slab.'+s.n,from,count:put.count-from,mass:s.kg,material:'slate',sort:'slab',n:s.n}
 })
 for(const s of fixedLaps(c,home,sky))draw(s)
 return {slabs:list.map(s=>s.n),pieces}
}

// Keep the board reaching right to the glazed cheek. Cutting a board all
// the way across at the first touched corner left daylight beside the curb.
export function sarking(k,c,side,oak,sap){
 const lights=roofLights(c).filter(q=>q.f.side===side.side)
 const n=Math.ceil(side.len/.182)
 const P=(x,y,z=-.028)=>side.at(x,y,z)
 for(let i=0;i<n;i++){
  const a=side.len*i/n+.0015,b=side.len*(i+1)/n-.0015
  for(const [l,s,r,t] of openingsIn([[a,0,b,side.V]],lights)){
   if(r-l<.0001||t-s<.0001)continue
   const col=i%4?sap:oak
   k.quad(P(l,s),P(r,s),P(r,t),P(l,t),col,.77)
   k.quad(P(l,s,-.048),P(l,t,-.048),P(r,t,-.048),P(r,s,-.048),col,.64)
   // End grain on the two downhill edges of the cut.
   for(const v of [s,t])if(v>0&&v<side.V)
    k.quad(P(l,v,-.048),P(r,v,-.048),P(r,v),P(l,v),oak,.61)
  }
 }
}

// A double shore normally bears through a joist. Where an open loft or
// stair interrupts that joist, pack the gap between the two log ends.
// Keep this inside the existing post footprint and out of the smoke path.
export function propSeats(c){
 const blocks=[]
 for(const [x,z,short] of c.roof.props){
  if(short!==undefined)continue
  for(const room of Object.values(c.rooms)){
   if(!room.level||!room.gap)continue
   const [a,b,u,v]=room.gap
   const l=Math.max(a,x-.066),r=Math.min(u,x+.066),s=Math.max(b,z-.066),t=Math.min(v,z+.066)
   if(r-l>.001&&t-s>.001)blocks.push([l,s,r,t])
  }
 }
 return blocks
}
export function packProps(put,c,tone){
 const Y=c.floors[1],low=Y-c.deck+.014,high=Y-.004
 for(const [x,z,u,v] of propSeats(c)){
  const band=low+(high-low)*.73
  put.skin(SKIN.brown,[0,1,0],[x,z])
  put.box(x,low,z,u,band,v,tone*.83)
  put.skin(SKIN.silver,[1,0,0],[z,x])
  put.box(x,band,z,u,high,v,tone*1.1)
 }
}
