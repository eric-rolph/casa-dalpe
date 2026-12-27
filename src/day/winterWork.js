import {ground,wallHead} from '../site.js'
import {may} from '../plans.js'
import {spots} from '../places.js'
import {firesides} from './roomHeat.js'

// The low room faces the passage. The stove looks down the valley and its
// short elbow turns through the cross wall into the shaft owned by houses.
export function positions(plan){
 const {sole:c,site}=plan,[a,z,b,q]=c.rooms.low.box,y=c.floors[0]
 const [x0,z0,x1,z1]=c.stove2,x=(x0+x1)/2
 const [f,g,h,i]=c.flue.box,shaft=[(f+h)/2,(g+i)/2]
 const [u,v,w,t]=c.box,ridge=wallHead(c,(u+w)/2,(v+t)/2)
 const outside=([x,z])=>[x,ground(x,z),z]
 const spring=outside(site.water.box||spots.spring)
 const tap=outside(site.water.ends.find(e=>e.kind==='old-tap')?.at||spots.deadTap)
 const stove=[x,y,Math.min((z0+z1)/2,q-.45)]
 return {
  stove,shaft,top:Math.ceil((ridge+.62)*10)/10,hearth:[x-.36,stove[2]-.38,x+.36,stove[2]+.32],
  rack:[b-.70,y,z+.255],block:[b-1.82,y,z+.46],
  lamp:[a+.72,c.floors[1]-c.deck,q-.87],wall:w,edge:b,
  stone:[tap[0]+.211,tap[1]+.066,tap[2]],
  spring,tap,coil:outside([spring[0]+.94,spring[2]-.32]),
  // Keep the wash pipe beyond the eave and leave both approaches to the tap.
  basin:outside([w+.74,t+.92]),panel:outside([w+1.47,q-.92])
 }
}

const seed={
 bedded:false,starter:true,split:false,loaded:false,fire:0,soot:0,
 source:false,tap:false,line:false,flow:false,bowl:'',washed:0,
 bucket:0,hot:false,ice:false,rainDay:0,brushed:0,laid:0,
 panel:false,steep:false,wired:false,switch:'auto'
}
const litNow=now=>now.at??({morning:0,gold:1,evening:2,blue:3,night:4}[now.light]||0)
const volume=3

// The bag is the one inventory. A stack shows the dry billets in it. A full
// bucket shows up to three portions of that same water, never a second supply.
// A billet in the hand, or a bucket of unmelted snow, is outside the bag.
export function work(game,plan,at,tools){
 const {daily:d,journey:j,store}=game,s=d.book('winter',{...seed}),off=[]
 // Books can also arrive from an older household. Keep other fields, and
 // only mend impossible quantities or states before using them as geometry.
 let repaired=false
 for(const [key,value] of Object.entries(seed)){
  const n=s[key]
  if(typeof value!==typeof n||typeof value==='number'&&(!Number.isSafeInteger(n)||n<0)||
   key==='fire'&&n>2||key==='bucket'&&n>volume||key==='soot'&&n>9||
   key==='switch'&&!['auto','on','off'].includes(n)||key==='bowl'&&!['','water','warm','rain'].includes(n)){
   s[key]=value;repaired=true
  }
 }
 if(s.ice&&s.bucket){s.ice=false;repaired=true}
 if(!s.bucket&&s.hot){s.hot=false;repaired=true}
 if(repaired)d.save()
 const {voice,takeBundle,consume,takeHose}=tools
 const now=()=>j.now,wood=()=>d.count('wood'),water=()=>d.count('water')
 const hasFire=()=>plan.sole.fires.some(f=>f.room==='low')
 const installed=()=>hasFire()&&plan.sole.flue.state!=='none'&&plan.sole.flue.from==='down'
 const runs=()=>s.source&&s.tap,branch=()=>runs()&&s.line
 const pipe=()=>plan.site.water.ends.find(e=>e.kind==='old-tap')
 const deed=o=>store.deed({by:1,...o},{month:now().month})===true
 const keep=(mins=0)=>{if(mins)j.worked(mins);d.save();return true}
 const change=(place,sound,mins,gain=.65)=>{voice(place,sound,gain);return keep(mins)}
 const rooms=firesides(game,plan)
 const warm=()=>installed()&&!!s.fire
 const homeWarm=()=>warm()||rooms.warm
 const weather={snow:false,snowDepth:0,rain:false,wet:0,covered:false,dusk:0,charge:0,light:0}
 function air(){
  // Read the sky over the yard even when the player is inside. A measured
  // zero is a thaw. The calendar only stands in for an absent weather feed.
  const n=now(),w=game.weather?.()
  weather.wet=w?.rain>0?Math.min(1,w.rain):0
  weather.rain=weather.wet>0
  const depth=w?.snow??(w?.flakes>0||n.season==='winter'&&!weather.rain?1:0)
  weather.snowDepth=depth>0?Math.min(1,depth):0
  weather.snow=weather.snowDepth>0
  weather.covered=weather.snow&&s.brushed!==n.day
  const t=Math.max(0,Math.min(1,(litNow(n)-1.84)/1.22))
  weather.dusk=t*t*(3-2*t)
  // A small reserve keeps a reading light even on a white day. Tilting the
  // frame or clearing snow buys light, never extra chores before nightfall.
  const winter=n.month<=3.4||n.month>=10.6
  const sky=(1-.32*weather.wet)*(1-(weather.covered?.58*weather.snowDepth:0))
  weather.charge=s.wired&&s.panel?sky*(s.steep===winter?1:.77):0
  weather.light=weather.charge*(s.switch==='off'?0:s.switch==='on'?1:.17+.83*weather.dusk)
 }
 function reconcile(){
  const left=Math.min(s.bucket,water())
  if(left===s.bucket)return
  s.bucket=left;if(!left)s.hot=false
  keep()
 }
 function tick(){
  air();reconcile()
  if(weather.rain&&s.rainDay!==now().day&&!s.bowl&&!branch()){
   s.bowl='rain';s.rainDay=now().day;keep()
  }
 }
 function night(info){
  let changed=rooms.bank()
  // The stone keeps the warmth. It takes no more fuel to live here.
  if(s.fire===2){s.fire=1;changed=true}
  if(s.hot){s.hot=false;changed=true}
  if(s.bowl==='warm'){s.bowl='water';changed=true}
  if(info?.help?.includes('wood')&&!wood()&&!s.starter){s.starter=true;changed=true}
  if(changed)keep()
  tick()
 }
 // A home received by postcard can already have a connected tap or a stove.
 if(!pipe()&&(s.tap||s.line||s.flow)){s.tap=s.line=s.flow=false;keep()}
 if(pipe()?.runs&&!s.tap){s.source=s.tap=true;keep()}
 if(!pipe()?.runs&&runs()){s.source=false;keep()}
 if(installed()&&!s.bedded){s.bedded=true;keep()}
 if(!runs()&&s.flow){s.flow=false;keep()}
 off.push(j.wait('snow.stove',homeWarm),j.wait('snow.wood',()=>wood()>0),
  // Before the second winter it takes wood that was laid in this autumn.
  j.wait('autumn.wood',()=>s.laid===now().year),
  j.wait('spring.water',()=>runs()||s.source&&plan.site.water.ends.some(e=>e.kind!=='old-tap'&&e.runs)),j.hear((event,data)=>{if(event==='night')night(data)}))

 function rack(held){
  if(held){
   const n=consume(held,'billet');if(!n)return false
   d.give('wood',n)
  }else if(s.starter){
   s.starter=false;d.give('wood',3);voice('rack','tie',.5)
  }else if(s.split){
   s.split=false;d.give('wood',3)
  }else if(wood()&&takeBundle(1,'rack')){d.take('wood');return change('rack','wood',.18)}
  else return false
  if(now().season==='autumn')s.laid=now().year
  return change('rack','wood',.18)
 }
 function block(){
  if(!s.split){s.split=true;return change('block','axe',.48,.94)}
  if(!takeBundle(3,'block'))return rack()
  s.split=false;return change('block','wood',.12)
 }
 function fit(){
  // Each step can be resumed if another part has already placed a flue.
  const c=plan.sole
  const flue=c.flue,hay=c.rooms.hill.use.includes('store')
  const kind=flue.state==='piers'||hay?'piers':'pipe'
  const fireplace={do:'fire',room:'S.low',kind:'little',at:at.hearth,base:'slabs',by:1}
  if(flue.state==='none'||flue.from!=='down'){
   // Keep an upstairs chimney and its height. Check both locations before
   // changing the plan in case another household used the floor for a bed.
   const down={...flue,state:kind,from:'down',top:Math.max(at.top,flue.top||0)}
   if(!hasFire()&&may({...plan,sole:{...c,flue:down}},fireplace,now().month)!==true)return false
   if(!deed({do:'flue',home:'sole',kind,from:'down',top:down.top}))return false
   plan=store.plan
  }
  if(!hasFire()){
   if(!deed(fireplace))return false
   plan=store.plan
  }
  return change('stove','ironLid',1.1)
 }
 function feed(h,key,held){
  if(held){
   const n=consume(held,'billet');if(!n)return false
   if(n>1)d.give('wood',n-1)
  }else if(!d.take('wood'))return false
  h.loaded=true
  return change(key,'wood',.14)
 }
 function burn(h,key,home){
  h.loaded=false;h.fire=2;h.soot=Math.min(9,h.soot+1)
  rooms.changed()
  change(key,'fire',.35,.91);d.emit('heated',{home})
  return true
 }
 function tend(h,key,home,held){
  if(held?.id==='bucket'){
   reconcile()
   if(!h.fire||!s.ice&&!s.bucket||s.hot)return false
   if(s.ice){s.ice=false;s.bucket=2;d.give('water',2)}
   s.hot=true;return change(key,'simmer',.34)
  }
  if(held?.id==='lantern'){
   if(!held.lit){
    if(!h.fire||!held.setLit)return false
    held.setLit(true);voice(key,'fire',.28);return true
   }
   if(!h.loaded&&!h.fire&&!feed(h,key))return false
   return h.fire===2?false:burn(h,key,home)
  }
  if(held){if(h.loaded||!feed(h,key,held))return false;return h.fire?burn(h,key,home):true}
  if(h.loaded)return burn(h,key,home)
  if(!h.fire)return feed(h,key)
  // Close the draught for the night, or open it on the same bed of coals.
  if(h.fire===2){h.fire=1;return change(key,'metal',.04,.38)}
  return burn(h,key,home)
 }
 function stove(held){
  if(!s.bedded){s.bedded=true;return change('stove','schist',.8)}
  if(!installed())return fit()
  return tend(s,'stove','sole',held)
 }
 function stoke(id,held){
  const g=rooms.grates.get(id)
  if(!g?.connected)return false
  return tend(g.s,id,g.home,held)
 }

 // Close the stopcock to drain the pipe, open it to hear water again.
 // The union at the other end stays mended whatever order the ends went on.
 function connect(source,tap){
  const running=source&&tap,was=runs()
  if(!!pipe()?.runs!==running&&(running||!plan.site.water.ends.some(e=>e.kind!=='old-tap'))){
   if(!deed({do:'water',end:'old-tap',at:[at.tap[0],at.tap[2]],runs:running}))return false
   plan=store.plan
  }
  s.source=source;s.tap=tap
  if(!running)s.flow=false
  if(running&&!was){voice('spring','water',.58);d.emit('watered',{id:'old-tap'})}
  return true
 }
 function spring(held){
  if(held){if(!s.source&&!connect(true,s.tap))return false;return fill('spring',held)}
  if(!connect(!s.source,s.tap))return false
  return change('spring','metal',.34)
 }
 function coil(held){
  if(held){if(!consume(held,'hose'))return false}
  else if(s.line){
   if(branch()&&!s.bowl)s.bowl='water'
   s.line=false
  }else if(!takeHose())return false
  return change('coil','tie',.24)
 }
 // Use the opening, not the origin. A tipped bucket lying beside the
 // stone should neither catch the jet nor shorten it in the air.
 function underTap(bucket){
  if(!bucket)return false
  const {position:p,quaternion:q}=bucket.root
  if(Math.abs(p.y-at.tap[1])>=.16||q.x*q.x+q.z*q.z>.08)return false
  const dx=p.x+.5*(q.x*q.y-q.w*q.z)-at.tap[0]-.13
  const dz=p.z+.5*(q.y*q.z+q.w*q.x)-at.tap[2]
  return dx*dx+dz*dz<.132**2
 }
 function tap(held){
  if(!pipe())return false
  if(held?.id==='winter hose'){
   if(!connect(s.source,true)||!consume(held,'hose'))return false
   s.line=true;return change('tap','metal',1.22)
  }
  if(!s.tap){
   if(!connect(s.source,true))return false
   change('tap','metal',.45)
   if(!held||!s.source)return true
  }
  if(!runs()){voice('tap','metal',.25);return false}
  if(held){s.flow=true;return fill('tap',held)}
  s.flow=!s.flow
  if(!s.flow)return change('tap','metal',0,.42)
  const bucket=game.hands.get('bucket')
  return fill('tap',underTap(bucket)?bucket:null)
 }
 function fill(where,held){
  reconcile()
  if(held?.id==='canister'){
   // Use the existing two-litre coffee can, including its save format.
   const kept=held.keep?.()
   if(!held.restore||!Number.isFinite(kept?.n)||kept.n>=2000)return change(where,'water',0,.35)
   held.restore({...kept,n:2000});game.hands.store(held)
  }else if(held?.id==='bucket'){
   if(s.bucket>=volume)return change(where,'water',0,.28)
   // Running water can rinse a snow-filled bucket before the first fire.
   s.ice=false
   d.give('water',volume-s.bucket);s.bucket=volume;s.hot=false
  }else if(!held)d.give('water')
  else return false
  return change(where,'water',.16,.82)
 }
 function basin(held){
  reconcile()
  if(held?.id==='bucket'&&s.bucket&&(!s.bowl||s.hot&&s.bowl!=='warm')){
   if(!d.take('water'))return false
   s.bowl=s.hot?'warm':'water';s.bucket--;if(!s.bucket)s.hot=false
   return change('basin','water',.12)
  }
  if(held){
   if(branch())return fill('basin',held)
   if(s.bowl==='rain'&&held.id==='bucket'&&!s.ice&&s.bucket<volume){
    s.bowl='';d.give('water');s.bucket++;s.hot=false;return change('basin','water',.12)
   }
   return false
  }
  if(!s.bowl&&!branch()){
   if(!d.take('water'))return false
   s.bowl='water';reconcile();return change('basin','water',.12)
  }
  const heated=s.bowl==='warm'
  s.bowl='';s.washed++;voice('basin',heated?'simmer':'sprinkle',.48)
  return change('basin','cloth',.24)
 }
 function lift(){s.panel=true;s.steep=now().month<=3.4||now().month>=10.6}
 function panel(held){
  air()
  if(held?.id==='bucket'&&weather.rain)return fill('panel',held)
  if(weather.covered){
   if(held?.id==='bucket'&&!s.bucket&&!s.ice)s.ice=true
   s.brushed=now().day;air()
   return change('panel',held?.id==='old broom'?'brush':'snow',.18)
  }
  if(held)return false
  if(!s.panel)lift()
  else s.steep=!s.steep
  air();return change('panel','pin',.5)
 }
 function battery(){
  if(!s.panel)lift()
  s.wired=!s.wired;air()
  return change('battery','metal',.28)
 }
 function lamp(){
  if(!s.wired)return change('lamp','metal',0,.2)
  s.switch=s.switch==='auto'?'on':s.switch==='on'?'off':'auto'
  air();return change('lamp','pin',0,.34)
 }
 const actions={rack,block,stove,spring,tap,coil,basin,panel,battery,lamp}
 const hints={stove:['Bed the hearthstone','Fit the flue','Lay the wood','Light the stove'],rack:['Stack the dry wood'],block:['Split a round'],
  spring:['Open the spring'],tap:['Mend the tap','Draw water'],basin:['Fill the basin','Wash'],panel:['Lift the sun panel','Brush the snow'],battery:['Connect the battery']}
 function guide(){
  const hint=(key,i=0)=>({at:[...tools.targets[key]],label:hints[key][i]})
  if(now().day===1&&!s.bedded)return null
  if(!homeWarm()){
   for(const g of rooms.grates.values())if(g.connected&&tools.targets[g.id]){
    if(g.s.loaded||wood())return {at:[...tools.targets[g.id]],label:hints.stove[g.s.loaded?3:2]}
    return hint(s.split||s.starter?'rack':'block')
   }
   if(!s.bedded)return hint('stove')
   if(!installed())return hint('stove',1)
   if(s.loaded)return hint('stove',3)
  }
  if(!wood()&&(!homeWarm()||now().season==='autumn'))return hint(s.split||s.starter||game.hands.held?.id==='winter billet'?'rack':'block')
  if(!homeWarm())return hint('stove',2)
  if(!s.panel||weather.covered&&!s.wired)return hint('panel',weather.covered?1:0)
  if(!s.wired)return hint('battery')
  if(!s.source)return hint('spring')
  if(!pipe())return !s.washed&&(s.bowl||water())?hint('basin',s.bowl?1:0):null
  if(!s.tap)return hint('tap')
  if(!s.washed)return !s.bowl&&!branch()&&!water()?hint('tap',1):hint('basin',s.bowl||branch()?1:0)
  return null
 }
 off.push(d.guide('winter',guide))
 tick()
 return {s,weather,installed,runs,branch,wood,warm,rooms,stoke,actions,underTap,tick,
  fillAt:(held,{at})=>s.source&&fill(at,held),
  refresh(deed,next){
   plan=next||store.plan
   if(!deed||deed.do==='fire'||deed.do==='flue'||deed.do==='frame'||deed.do==='floor'||deed.do==='levels'||deed.do==='fill')rooms.sync(plan)
   if(installed()&&!s.bedded){s.bedded=true;keep()}
   if(!pipe()&&(s.tap||s.line||s.flow)){s.tap=s.line=s.flow=false;keep()}
   else if(pipe()&&deed?.do==='water'&&deed.end==='old-tap'&&!!pipe()?.runs!==runs()){
    if(pipe()?.runs)s.source=s.tap=true
    else s.source=s.flow=false
    keep()
   }
  },
  report:field=>Object.freeze({...s,...weather,...field,installed:installed()||rooms.grates.size>0,warm:homeWarm(),grates:rooms.report(),running:runs(),basinFed:branch(),wood:wood(),water:water(),room:'S.low'}),
  dispose(){for(const f of off)f?.()}}
}
