import {apply,found,STEPS,largest,may,roomOf,slotOf,wallOf} from '../plans.js'
import {ground,wallHead} from '../site.js'
import {courses,rowDeeds,highRoof,roofJoints} from './highRoof.js'
export {courses,rowDeeds}
import {spots} from '../places.js'
import {firePlaces,firing} from './dwellingFire.js'
import {steps,fittingFor,layout,fixedPlace} from './dwellingFlights.js'
export {steps}

// A place on the building, in metres. Local +Z faces the hands. The
// joinery and the next possible fitting are measured against today's plan.
const {PI,min,max,round}=Math
export const HOMES=['sole','faggio']
export const MATERIALS=['larch','slate','lime','cloth','glass','beam','iron']
export const DOORS=['paintedDoor','greyDoor']
export const bench=[spots.slabHeap[0]-.35,spots.slabHeap[1]+1.53]
export const charges={larch:4,slate:3,lime:4,cloth:2,glass:2,beam:1,iron:1}
export const surface={larch:'wood',slate:'slate',lime:'stone',cloth:'cloth',glass:'glass',beam:'wood',iron:'iron',paintedDoor:'wood',greyDoor:'wood'}
export const propAt={sole:[2.25,-2.6],faggio:[-5.3,-4.7]}
export const stoop={kind:'porch',floor:[.2,0,4.4,2.2],column:[3.95,2,.29],pier:[.35,2,.55],beam:{z:2,y:2.01,size:.24}}
const quiet={'S.hill':[.65,-4.6,2.7,-2.6],'S.view':[.65,-8.35,3.85,-5.65],'F.up':[-7.15,-6.55,-4.35,-2.85]}
const beds={
 'S.view':[[.68,-8.25,1.68,-6.32],'S.field.eye'],
 // Along the cross wall beside the stove. The rack and the block have the
 // wall towards the valley.
 'S.low':[[.66,-6.64,2.63,-5.70],'S.valley.low'],
 'S.hill':[[2.84,-3.07,3.73,-1.14],'S.hill.hay'],
 'F.up':[[-7.06,-5.33,-6.16,-3.40],'F.valley.eye'],
 'F.down':[[-6.93,-6.56,-5.11,-5.66],'F.valley.low']}
const outside={
 'S.hill':3.54,'S.pass':-3.32,'S.field':-2.36,'S.valley':3.43,
 'F.hill':-4.34,'F.pass':-4.67,'F.wood':-5.49,'F.valley':-4.14}
export const isDoor=id=>/\.(door|stable(?:-\d)?)$/.test(id)
const other=h=>h==='sole'?'faggio':'sole'
export const coat=(c,f)=>c.upper.pane?.face===f?'glass':c.upper.faces.includes(f)?c.upper.mix?.[f]||c.upper.kind:'none'
export function faceAt(c,id,u,y,d=0){
 const [a,b,p,q]=c.box,s=id.split('.')[1],S=c.ridge==='z'
 if(s==='hill')return {at:[u,y,q+d],yaw:0}
 if(s==='valley')return {at:[u,y,b-d],yaw:PI}
 const east=s==='field'||s==='pass'&&!S
 return {at:[east?p+d:a-d,y,u],yaw:east?PI/2:-PI/2}
}
export function position(p,du=0,dy=0,dz=0){
 const [x,y,z]=p.at,c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 return [x+c*du+s*dz,y+dy,z-s*du+c*dz]
}

// Scribe marks beside the opening, clear of a moving leaf.
export function joints(plan){
 const at=[]
 for(const home of HOMES){
  const c=plan[home],S=home==='sole',L=S?'S':'F',Y=c.floors[1]
  const add=(kind,id,xyz,yaw=0,data={})=>at.push({key:kind+'.'+id,kind,id,home,at:xyz,yaw,...data})
  for(const [id,o] of Object.entries(c.open)){
   if(Array.isArray(o.at)){
    const [x,z]=o.at
    const head=wallHead(c,x,z),w=c.winter
    let y=head-.24
    if(w?.state==='stands'&&w.room===o.room&&w.kind!=='lime'){
     const [a,b,u,v]=w.box
     if(x>=a&&x<=u&&z>=b&&z<=v){
      const cap=w.kind==='cloth'?min(wallHead(c,a,b),wallHead(c,u,v))-.197:head-.169
      y=min(y,cap-.073,Y+w.height-.1)
     }
    }
    add('sky',id,[x,y,z],0,{overhead:true,chain:head-y+.027})
    continue
   }
   const f=wallOf(id),r=c.rooms[o.room],lo=c.floors[r.level]
   const s=['F.pass.door','S.pass.door','S.pass.slit','S.field.door','F.valley.low','S.pass.stable-1'].includes(id)?1:-1
   const span=/\.(hill|valley)$/.test(f)?0:1,edge=o.size[0]/2+.105
   let u=o.at+s*edge
   if(u<r.box[span]+.09||u>r.box[span+2]-.09)u=o.at-s*edge
   if(id==='F.pass.gable')u=o.at+.31
   const y=max(lo+.44,min(o.sill+o.size[1]*.55,lo+1.91)),p=faceAt(c,f,u,y,-c.wall-.06)
   add('slot',id,p.at,p.yaw+PI,{room:L+'.'+o.room,closed:o.leaf==='filled'})
  }
  roofJoints(add,home,c,propAt,position)
  add('way',home,S?[1.62,.044,-1.69]:[-4.58,-.706,-3.36],0,{foot:true})
  // The old flight supplies its own wood. Give that work a separate
  // receipt so it never returns a fitted beam to the stock pile.
  const old=c.levels[0]
  if(old.at&&!layout(c,home)){
   const ds=fittingFor(plan,home,old.kind)
   if(ds){
    const next=apply(plan,ds)[home],run=layout(next,home)
    const [x,,z]=run.exits[0]
    at.push({key:'hatch.'+home,kind:'way',id:home,home,at:[x,Y+.043,z],yaw:0,foot:true,hatch:true})
   }
  }
  for(const f of c.firm.faces){
   const u={'S.pass':-6.54,'S.field':-4.58,'S.valley':3.29,'F.wood':-4.79,'F.hill':-4.97,'F.valley':-6.29}[f]
   const p=faceAt(c,f,u,c.firm.y+.29,-c.wall-.078)
   add('upper',f,p.at,p.yaw+PI)
  }
  for(const f in c.walls){
   const u=outside[f],{at:[x,,z],yaw}=faceAt(c,f,u,0,.052)
   add('outer',f,[x,min(ground(x,z)+1.03,wallHead(c,x,z)-.32),z],yaw)
  }
  for(const [n,r] of Object.entries(c.rooms)){
   const id=L+'.'+n,y=c.floors[r.level],[x0,z0,x1,z1]=r.box
   const x=(x0+x1)/2,z=(z0+z1)/2
   add('floor',id,[S?x+.39:x-.56,y+.031,z+(id==='S.hill'?-.65:.08)],0,{foot:true})
   const [u,v,turn]={
    'S.view':[.65,-7.53,PI/2],'S.hill':[3.85,-2.25,-PI/2],'S.deep':[.65,-3.57,PI/2],
    'S.low':[3.85,-7.22,-PI/2],'F.up':[-4.31,-2.87,PI],'F.down':[-5.48,-2.87,PI]}[id]
   add('inside',id,[u,y+1.13,v],turn)
   if(quiet[id]||id==='S.low'||id==='F.down'){
    const [a,b,yaw]={'S.view':[3.79,-6.47,-PI/2],'S.hill':[.70,-2.91,PI/2],
     'S.low':[2.47,-8.32,0],'F.up':[-5.86,-6.48,0],'F.down':[-4.53,-6.51,0]}[id]
    add('winter',id,[a,y+.79,b],yaw)
   }
   const desk=S?[3.4,y+.042,z0+.53]:[-5.89,y+.042,-5.25]
   if(id==='S.hill'||id==='S.low')desk[0]=id==='S.low'?1.02:2.44
   add('room',id,desk,0,{foot:true})
   firePlaces(c,id,y,add)
  }
 }
 const passage=faceAt(plan.sole,'S.pass',-2.95,1.08,.095)
 at.push({kind:'join',key:'join.sole',home:'sole',id:'sole',...passage,rope:true})
 at.push({kind:'front',key:'front.sole',home:'sole',id:'sole',at:[3.91,ground(3.91,1.65)+(plan.site.yard==='terrace'?.103:.027),1.65],yaw:0,foot:true})
 return at
}

const work=(kind,deeds,n=2,more={})=>({kind,deeds:Array.isArray(deeds)?deeds:[deeds],n,...more})
const leaf=(slot,o)=>({do:'leaf',slot,leaf:o.leaf,outer:o.outer,frame:o.frame})
const set=(what,is)=>({do:'put',what,is})
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const revertSlot=(plan,id)=>{
 const o=slotOf(plan,id),f=slotOf(found,id)
 if(same(o,f))return null
 if(f.leaf==='filled'||f.leaf==='shut')return [{do:'close',slot:id}]
 const out=[]
 if(o.leaf==='filled'||o.lintel!==f.lintel||!same(o.size,f.size)||o.sill!==f.sill)
  out.push({do:'open',slot:id,size:f.size,sill:f.sill})
 out.push(leaf(id,f));return out
}
const mm=x=>round(x*1000)/1000
// Take a course out underneath the old lintel. Keep a way out.
function opening(plan,p,m,side){
 const {home,id:slot}=p,c=plan[home],o=c.open[slot],f=found[home].open[slot]
 const door=isDoor(slot),shut=o.leaf==='filled',hay=slot==='S.hill.hay'
 const fit=(what,more)=>work(what,{do:'leaf',slot,...more})
 const clear=()=>work('open',{do:'open',slot,size:f.size,sill:f.sill},3)
 if(slot==='F.pass.gable'&&shut&&plan.site.passage.kind==='roof')return null
 if(m==='hand')return shut?clear():null
 if(m==='iron'){
  if(shut)return clear()
  // Work from the edge to strip just the outer layer. The middle
  // still lifts the entire frame or returns the opening to its old size.
  if(side<0&&o.outer!=='none')return fit('unhook',{outer:'none'})
  if(side<0&&o.frame!=='none')return fit('untrim',{frame:'none'})
  if(!door&&o.leaf!=='hole')return fit('unseat',{leaf:'hole',outer:'none',frame:'none'})
  const ds=revertSlot(plan,slot)
  return ds?work('unseat',ds):null
 }
 if(m==='slate'){
  if(shut||door&&slot!=='S.field.door'||slot==='S.field.door'&&c.open['S.pass.door'].leaf==='filled')return null
  return work('close',{do:'close',slot},3)
 }
 // At the near end of the beam keep the old head. A shorter light
 // leaves a high sill by the bed. The two small windows can keep a
 // finger of stone at each cheek. Do not disturb hung stable leaves.
 const stable=/\.stable(?:-\d)?$/.test(slot)
 if(m==='beam'&&(stable&&o.leaf==='hole'||side<0&&(hay||slot==='F.valley.low'||slot==='S.field.eye'))){
  const [w,h]=f.size,[W,H]=f.max
  let size
  if(stable){
   // The lower door accepts either the full timber or a smaller pair
   // of jambs. On the uphill side take one more course below both doors.
   // Never so low that nobody gets out again.
   const most=mm(min(H,f.sill+h-Math.max(largest(slot).lo,STEPS[slot]??-Infinity)))
   size=side>0?[W,most]:home==='sole'?[w,mm(min(h+.1,most))]:[mm((w+W)/2),mm(min(H-.05,most))]
  }else size=hay?[w,1.2]:[mm(W-.02),mm(H-.02)]
  const sill=mm(f.sill+h-size[1])
  if(!shut&&same(o.size,size)&&o.sill===sill)return null
  return work('lintel',{do:'open',slot,size,sill,posts:true,lintel:'old'},3,{lift:true})
 }
 if(m==='beam'&&!door){
  const [w,h]=o.max,sill=mm(largest(slot).lo)
  const size=hay?[1.5,1.4]:[w,round(min(h,f.sill+f.size[1]-sill)*1000)/1000]
  if(same(o.size,size)&&!shut)return null
  return work('lintel',{do:'open',slot,size,sill:hay?.5:sill,posts:true,lintel:hay?'long':'old'},3,{lift:true})
 }
 if(shut)return null
 if(DOORS.includes(m)&&door)return fit('hang',{leaf:'plank',from:m})
 if(m==='larch'){
  if(door)return o.leaf==='plank'?null:fit('hang',{leaf:'plank'})
  if(['sash','pane','deep','glass'].includes(o.leaf)){
   const outer=side<0?'slats':o.outer==='two'?'scuretto':'two'
   return outer===o.outer?null:fit('shutters',{outer})
  }
  return o.leaf==='board'?null:fit('shutter',{leaf:'board'})
 }
 if(m==='cloth'&&o.outer!=='half')return fit('shade',{outer:'half'})
 if(m==='lime'){
  const frame=side<0?'white':'painted'
  return frame===o.frame?null:fit('border',{frame})
 }
 if(m==='glass'){
  if(door)return o.leaf!=='glass'?fit('glaze',{leaf:'glass'}):null
  // A divided sash does not spend the one shop pane.
  const pane=side<0?'deep':o.leaf==='pane'?'sash':'pane'
  const d={do:'leaf',slot,leaf:pane}
  if(o.leaf!==pane&&may(plan,d)===true)return work('glaze',d,3)
  if(o.leaf!=='sash')return fit('glaze',{leaf:'sash'})
 }
 return null
}


function way(plan,p,m){
 const home=p.home,old=plan[home].levels[0]
 const kind=p.hatch?(m==='hand'&&old.kind):{larch:'ladder',beam:'stair',slate:'steel',iron:'slope'}[m]
 if(!kind)return null
 const ds=fittingFor(plan,home,kind)
 return ds?work('way',ds,kind==='slope'?2:4,{lift:m==='beam'}):null
}
function winter(plan,p,m,side){
 const {home,id:room}=p,c=plan[home],r=roomOf(plan,room),w=c.winter,here=w?.room===room.slice(2)
 if(m==='iron'){
  if(!here)return null
  // Pencil-numbered boards. The frame is remembered after it has
  // become something else. The wall or bed is a separate fitting.
  if(w.state==='used')return work('unframe',{do:'frame',room,kind:'none'})
  const deeds=[{do:'frame',room,kind:w.kind,box:w.box,height:w.height,state:'used'}]
  if(w.kind==='lime'&&r.inside==='white')deeds.push({do:'lime',room,inside:roomOf(found,room).inside})
  return work('unframe',deeds,3)
 }
 const kind=m==='lime'&&!r.level?'lime':m==='cloth'&&r.level?'cloth':m==='larch'&&r.level?'boards':null
 if(!kind||here&&w.state==='stands'&&w.kind===kind||c.fill)return null
 const box=kind==='lime'?r.box:kind==='boards'?quiet[room]:
  room==='F.up'?[-7.12,-5.40,-5.12,-3.30]:room==='S.view'?[1.64,-7.78,3.64,-5.78]:quiet[room]
 if(r.gap&&intersects(r.gap,box))return null
 const height=kind==='lime'?mm(c.floors[1]-c.deck-c.floors[0]):home==='sole'&&kind==='boards'?2.1:2
 const deeds=[{do:'frame',kind,room,box,height,state:'stands'}]
 if(kind==='lime')deeds.push({do:'lime',room,inside:'white'})
 if(kind==='cloth')deeds.push({do:'put',what:'cloth',are:['wool',side<0?'brick':'indigo','stripe']})
 return work('insulate',deeds,kind==='cloth'?3:kind==='lime'?4:5)
}
export const intersects=(a,b)=>a&&b&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
export function furnishing(plan,room,kind){
 return kind==='sleep'?beds[room]?.[0]:fixedPlace(room,roomOf(plan,room).box)
}
function rooms(plan,p,m,side){
 const {id:room,home}=p,r=roomOf(plan,room),c=plan[home],s=plan.site
 const bed=c.beds.find(b=>b.room===room.slice(2))
 const kind={cloth:'sleep',larch:'work',slate:'sit',iron:'left',greyDoor:'work',paintedDoor:'work'}[m]
 if(!kind||c.fill)return null
 const ds=[],move=kind==='sleep'&&(!s.home||s.home!==home&&side<0)
 const use=kind==='left'?roomOf(found,room).use:kind==='sleep'&&!move&&s.home!==home?['guests','sleep']:[kind]
 // On the left edge of the cloth, unroll a sack along the foot
 // of the screened corner. Keep the usual bed and moving-house actions
 // available even when the cloth has been put away.
 const w=c.winter
 const sack=kind==='sleep'&&room==='S.hill'&&side<0&&(!s.home||s.home===home)&&
  w?.room==='hill'&&w.kind==='cloth'&&w.state==='stands'&&bed?.kind!=='sack'&&
  w.box[2]-w.box[0]>=2&&w.box[3]-w.box[1]>=1.2&&c.open['S.field.door'].leaf!=='filled'
 const box=sack?[w.box[0]+.05,w.box[1]+.1,w.box[0]+1.95,w.box[1]+1.1].map(mm):furnishing(plan,room,kind)
 if(kind!=='left'&&(!box||intersects(r.gap,box)||c.fires.some(f=>f.room===room.slice(2)&&intersects(box,f.at))))return null
 if(kind==='sleep')ds.push({do:'bed',room,kind:sack?'sack':bed?.kind==='box'?'plain':'box',at:box,wakes:sack?'S.field.door':beds[room][1]})
 else if(bed)ds.push({do:'bed',room,kind:'none'})
 if(!same(use,r.use))ds.push({do:'put',what:'use',room,are:use})
 if(move){
  ds.push(set('home',home))
  const otherHouse=plan[other(home)],rest=Object.values(otherHouse.rooms)
  const role=otherHouse.beds.length?'guests':rest.some(q=>q.use.includes('work'))?'workshop':rest.some(q=>q.use.includes('sit'))?'day':'left'
  if(role!==s.other)ds.push(set('other',role))
  for(const b of otherHouse.beds){
   const r=otherHouse.rooms[b.room]
   if(r.use.includes('sleep')&&!r.use.includes('guests'))
    ds.push({do:'put',what:'use',room:(home==='sole'?'F.':'S.')+b.room,are:['guests',...r.use]})
  }
 }else if(s.home===other(home)){
  const role=kind==='sleep'?'guests':kind==='work'?'workshop':kind==='sit'?'day':'left'
  if(s.other!==role)ds.push(set('other',role))
 }
 if(DOORS.includes(m))ds.push({do:'put',thing:m,at:[(box[0]+box[2])/2,(box[1]+box[3])/2],rule:1,y:c.floors[r.level]+.74})
 return ds.length?work('room',ds,3):null
}
function intent(plan,p,m,side){
 const {kind,id,home}=p,c=plan[home],s=plan.site,take=m==='iron'
 switch(kind){
 case 'loft':case 'stack':case 'grate':case 'smoke':return firing(c,p,m,side)
 case 'slot':return opening(plan,p,m,side)
 case 'sky':case 'prop':case 'upper':case 'roof':case 'cleat':
  return highRoof(plan,p,m,side,propAt,coat)
 case 'winter':return winter(plan,p,m,side)
 case 'floor':{
  const r=roomOf(plan,id),floor=take?roomOf(found,id).floor:m==='larch'?'larch':m==='slate'&&!r.level?'slabs':null
  if(!floor||r.floor===floor||c.fill)break
  return work('floor',{do:'floor',room:id,kind:floor,gap:r.gap},3)
 }
 case 'inside':{
  const r=roomOf(plan,id),inside=take?roomOf(found,id).inside:
   m==='lime'?side<0?'recessed':r.inside==='white'?'band':'white':m==='larch'?side<0?'half':'boards':null
  if(!inside||inside===r.inside)break
  return work('lining',{do:'lime',room:id,inside},3)
 }
 case 'outer':{
  const depth=take?found[home].walls[id]:m==='lime'?side<0?'recessed':c.walls[id]==='full'?'flush':'full':null
  if(!depth||depth===c.walls[id])break
  const ds=[{do:'lime',face:id,depth,at:p.at}]
  if(m==='lime'&&id==='S.hill')ds.push(set('earth',side<0?'white':s.look.earth==='ochre'?'cream':'ochre'))
  return work('render',ds,4)
 }
 case 'room':return rooms(plan,p,m,side)
 case 'way':return way(plan,p,m)
 case 'front':{
  if(m==='slate'&&s.front.kind!=='porch')return work('paving',{do:'path',yard:s.yard==='terrace'?'grass':'terrace'},3)
  const front=take?found.site.front:m==='beam'&&s.yard==='terrace'?stoop:m==='larch'?{kind:side<0?'kitchen':'work'}:null
  if(!front||front.kind===s.front.kind)break
  return work('front',{do:'front',...front},4,{lift:front.kind==='porch'})
 }
 case 'join':{
  const d=s.passage
  if(m==='slate')return work('paving',{do:'join',...d,paved:d.paved==='slabs'?'steps':'slabs'},3)
  if(take&&d.kind==='roof')return work('join',{do:'join',kind:'sky',paved:d.paved},3)
  if(m==='beam'&&d.kind==='sky')return work('join',{do:'join',kind:'roof',beams:found.sole.holes['S.pass'].at,edge:[-2.65,-5.9],paved:d.paved},4,{lift:true})
  break
 }
 }
 return null
}

// Check every cut before reserving a piece. The store still has the final
// say on *each* deed, even for two pegs laid in the same gesture.
export function allowed(plan,ds,month){
 for(let i=0;i<ds.length;i++){
  const d=ds[i]
  if(may(plan,d,month)!==true)return false
  if(i+1<ds.length)plan=apply(plan,[d])
 }
 return true
}
export function offer(plan,p,m,side=1,month){
 const op=intent(plan,p,m,side)
 if(!op)return null
 if(op.rows){
  op.deeds=rowDeeds(p.home,op,plan)
  if(!op.deeds.length||!allowed(plan,[op.deeds[0]],month))return null
  op.n=op.deeds.length
 }else if(!allowed(plan,op.deeds,month))return null
 return op
}
