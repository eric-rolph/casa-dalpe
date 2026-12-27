import {ground} from '../site.js'
import {hoses,spots} from '../places.js'

const mm=v=>Math.round(v*1000)/1000
const inBox=([x,z],[a,b,p,q])=>x>=a&&x<=p&&z>=b&&z<=q
const same=([x,z],[u,v])=>Math.abs(x-u)+Math.abs(z-v)<.001
function covered(c,at){
 if(c.roof.state==='gone'&&c.roof.under!=='boards')return false
 const [a,b,p,q]=c.box,o=c.over
 return inBox(at,c.ridge==='x'?[a-o.gable,b-o.side,p+o.gable,q+o.side]:[a-o.side,b-o.valley,p+o.side,q+o.hill])
}

// Coordinates of grips and pipe centres in the carpenter's frame. +Z faces
// the person at the sink. Only the riser and the small recess behind it
// occupy the passage. The trough is cut back towards the wall.
const fit={
 trunk:{yaw:-Math.PI/2,post:[.21,-.26],lip:[.21,.763,-.073],joint:[-.235,.648,-.171],
  pool:[0,.433,-.082,.396,.098],foot:[0,-.092,.91,.274,.485]},
 inside:{yaw:Math.PI/2,post:[.108,-.286],lip:[.108,1.018,-.125],joint:[-.165,.947,-.184],
  pool:[0,.745,-.151,.208,.112],foot:[0,-.163,.478,.294,.78]},
 barrel:{yaw:0,post:[.153,-.259],lip:[.153,.98,-.012],joint:[-.154,.885,-.19],
  pool:[0,.689,0,.201,.201],foot:[0,0,.43,.43,.724]},
 tap:{yaw:0,post:[0,-.09],lip:[0,.746,.173],joint:[-.125,.509,-.013],
  pool:[0,.045,.173,.115,.105],foot:[-.033,-.075,.19,.1,.95]},
 tub:{yaw:0,post:[-.327,-.402],lip:[-.327,.875,-.106],joint:[.276,.799,-.326],
  pool:[0,.506,0,.656,.269]},
 vat:{yaw:0,post:[-.226,-.33],lip:[-.226,.867,-.057],joint:[.223,.816,-.25],
  pool:[0,.521,0,.451,.263],foot:[0,0,1.01,.62,.564]}
}
function sheltered(plan,at){
 if(covered(plan.sole,at)||covered(plan.faggio,at))return true
 const {passage,front}=plan.site
 const [x,z]=at
 if(front.kind==='porch'&&front.floor&&inBox(at,front.floor))return true
 return passage?.kind==='roof'&&!!passage.edge&&x>=plan.faggio.box[2]&&x<=plan.sole.box[0]&&
  z>=Math.min(...passage.edge)&&z<=Math.max(...passage.edge)
}
function footing(plan,at){
 const [x,z]=at,front=plan.site.front,[a,,b,q]=plan.sole.box
 // The centre of the particular flag carrying the shoe determines its
 // height, matching the seven by four course laid at the porch.
 if(plan.site.passage?.paved==='slabs'&&x>=-1.22&&x<=-.04){
  const j=Math.round((-z-2.73)/.43)
  if(j>=0&&j<8&&Math.abs(z+2.73+j*.43)<=.217)return ground(-.65,-2.73-j*.43)+.06
 }
 const floor=front.floor||[a+.2,q,b-.1,q+2.2]
 if((front.kind==='porch'||plan.site.yard==='terrace')&&inBox(at,floor)){
  const [u,v,m,n]=floor,w=(m-u)/7,d=(n-v)/4
  const i=Math.min(6,Math.floor((x-u)/w)),j=Math.min(3,Math.floor((z-v)/d))
  return ground(u+(i+.5)*w,v+(j+.5)*d)+.077
 }
 return ground(x,z)
}
function socket(plan,kind,key,at,installed,iron){
 const [x,z]=at
 const room=[plan.sole,plan.faggio].find(c=>Object.values(c.rooms).some(r=>r.level===1&&inBox(at,r.box)))
 // Houses seats the iron shell on terrain even under a new upper floor.
 // In that case build a timber cover and a staved liner above the shell.
 const y=room?room.fill?.y??room.floors[1]:iron?ground(x,z):footing(plan,at)
 const raised=!!(iron&&room&&ground(x,z)<y-.34)
 const style=kind==='tub'&&(!iron||raised)?'vat':kind
 return {key,kind,style,at,base:[x,y,z],installed,raised,...fit[style],
  outside:!sheltered(plan,at)}
}

// Anchors are suggestions only. A saved socket owns its position, even
// where there has since been work on the roof, the floor or the terrace.
export function sites(plan){
 const {sole:s,faggio:f,site}=plan,{water:w}=site
 const [a,,,q]=f.box,[x,,b,z]=s.box,[u,v]=s.rooms.hill.box,[c,d]=f.rooms.up.box
 const end=k=>w.ends.find(e=>e.kind===k),socketAt=(kind,offer)=>{
  const e=end(kind)
  return socket(plan,kind,kind,e?.at||offer.map(mm),!!e,false)
 }
 const bath=site.things.find(t=>t.thing==='tub')?.at
 const garden=[mm(c+.95),mm(d+.95)]
 const meadow=bath&&!same(bath,garden)?bath:spots.tub
 const sockets=[
  socketAt('trunk',[x-.4,z-3.5]),socketAt('inside',[u+.35,v+.6]),
  socketAt('tap',[b-.3,z+.7]),socketAt('barrel',[b+.4,z-.3])
 ]
 // The spare wooden vat has the same tailpiece as the iron bath. A single
 // diverter serves either. Moving it leaves the bath itself in the meadow.
 const tub=end('tub'),here=tub?.at
 function bathAt(key,at){
  sockets.push(socket(plan,'tub',key,at,!!tub,!!bath&&same(bath,at)))
 }
 if(tub)bathAt(same(here,garden)?'vat':'tub',here)
 else{
  bathAt('tub',meadow)
  if(!same(meadow,garden))bathAt('vat',garden)
 }
 const [sx,sz]=w.box||spots.spring,old=end('old-tap')
 return {sockets,spring:[sx,sz],rack:[mm(sx+.88),mm(sz+.54)],old:old?.at||spots.deadTap,
  ditch:[mm(a+.9),mm(q+.64)],corner:[mm(a-.45),mm(q+.56)],toe:[mm(a-.45),mm(f.box[1]-.28)]}
}

// A soft, low run. Follow the spine used by the plan's length check.
// Branches disappear into a buried sleeve before crossing masonry. Never
// draw a straight chord through a room from the spring to a tap.
export function mainRun(layout){
 const {rack,spring}=layout,[,knee,fork]=hoses.passage
 // Stay one hose width outside Winter's basin lead through the gully.
 return [[spring[0]+.42,spring[1]+.1],rack,[knee[0]+.085,knee[1]], [fork[0]+.084,fork[1]]]
}

export function feed(plan,layout){
 const ends=plan.site.water.ends.filter(e=>e.kind!=='old-tap')
 const paths=[]
 if(ends.length){
  const lead=mainRun(layout),fork=lead.at(-1),sunny=[3.86,1.04]
  paths.push(lead)
  let split=false
  for(const e of ends){
   const t=layout.sockets.find(r=>r.kind===e.kind&&r.installed)
   if(!t)continue
   const [x,z]=t.at,[u,v]=t.post,cs=Math.cos(t.yaw),sn=Math.sin(t.yaw)
   const foot=[x+u*cs+v*sn,z+v*cs-u*sn]
   if(t.kind==='trunk'&&x<plan.sole.box[0]&&x>plan.faggio.box[2]&&z<.85){
    paths.push([fork,[-.26,.84],[-.20,Math.max(z,-2.21)],foot])
   }else if((t.kind==='tap'||t.kind==='barrel')&&(z>.28||x>plan.sole.box[2]+.25)||t.kind==='tub'&&x>plan.sole.box[2]+.7){
    if(!split)paths.push([fork,[.05,1.26],sunny])
    split=true
    if(t.kind==='tub')paths.push([sunny,[5.34,1.85],[6.75,-1.27],foot])
    else if(z<.25)paths.push([sunny,[4.82,.58],foot])
    else paths.push([sunny,foot])
   }else paths.push([fork,[fork[0]+(x-fork[0])*.09,fork[1]-.51]])
  }
 }
 // Draw only exposed stretches. The coil is bedded into the soil. Around
 // a changed house the ends pass under the sill and surface at the riser.
 return paths.map(path=>{
  const points=[]
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[p,q]=path[i],n=Math.max(1,Math.ceil(Math.hypot(p-a,q-b)/.245))
   for(let j=i===1?0:1;j<=n;j++){
    const x=a+(p-a)*j/n,z=b+(q-b)*j/n
    const buried=[plan.faggio,plan.sole].some(h=>inBox([x,z],h.box))
    points.push([x,ground(x,z)+(buried?-.27:.014),z])
   }
  }
  if(path.length===2&&path[0]===paths[0].at(-1))points.at(-1)[1]-=.11
  return points
 })
}
