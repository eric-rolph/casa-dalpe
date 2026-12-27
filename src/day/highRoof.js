import {GLASS} from '../plans.js'
import {lay} from '../slabs.js'

// Work from the upper floor. The little twin cleat beside the main fall
// takes the two side purlins and the two tools used to finish the eave.
export function roofJoints(add,home,c,propAt,position){
 const S=home==='sole',[x,z]=propAt[home],Y=c.floors[1],r=c.roof
 // The prop itself stays on its deed. The driving shoe and both
 // trestles must stay on the remaining joists beside the smoke well.
 add('prop',home,[x+(S?.17:.22),Y+.065,z],S?0:Math.PI/2,{foot:true,shoe:S?[-.17,0]:[0,-.22]})
 const at=S?[.71,1.33,-3.91]:[-4.64,.43,-6.46],yaw=S?Math.PI/2:0,floor=at[1]-Y
 add('roof',home,at,yaw,{rope:true,floor})
 add('cleat',home,position({at,yaw},-.355,.134,0),yaw,{
  rope:true,floor:floor+.134,spread:S?.49:.205,thin:r.edge==='thin',brush:r.moss==='kept',
  ends:[0,2].map(at=>!!timber(c,home,at))
 })
}

const work=(kind,deeds,n=2,extra)=>({kind,deeds:[].concat(deeds),n,...extra})
const skin=(home,more)=>({do:'skin',home,...more})
const fullProp=r=>r.props.some(a=>a.length===2)
const framed=c=>c.upper.kind!=='found'&&(c.upper.kind!=='none'||!!c.upper.frame)
const cut=r=>!!(r.on||r.off)
const whole=r=>!cut(r)&&(r.state==='mended'||r.state==='new')
export const hasPoles=c=>!c.fill&&(c.roof.state!=='gone'||c.roof.under==='boards'||
 c.upper.kind==='found'||framed(c))

// The untouched wall heads still stand. A ring on its own is open even
// though the plan records the names of *all* the faces on the ring.
export const closedHead=c=>c.upper.kind==='found'||(c.upper.kind!=='none'&&
 c.firm.faces.every(f=>c.upper.faces.includes(f)))
export const roofDry=c=>!!c&&!c.fill&&closedHead(c)&&whole(c.roof)

// Actual slab numbers, in the maker's order. Do not keep a second copy of
// the slab geometry or invent numbers for packing, laps or roof lights.
const runs=new Map()
export function courses(home){
 if(!runs.has(home)){
  const rows=[]
  for(const s of lay(home).slabs){
   const last=rows.at(-1)
   if(last&&last.row===s.row&&last.side===s.side)last.to=s.n
   else rows.push({from:s.n,to:s.n,side:s.side,row:s.row})
  }
  runs.set(home,rows)
 }
 return runs.get(home)
}

// Two courses per draw. A strip and a re-cover can coexist. The store
// interprets the first skin in that case as closing the cut, NOT extending
// the roof. Shrink a long lifted tail first so no draw restores a whole pitch.
export function rowDeeds(home,op,plan){
 const rows=courses(home),last=rows.at(-1).to,r=plan[home].roof
 const on=r.on?Number(r.on.split('-')[1]):-1,off=r.off?Number(r.off.split('-')[0]):last+1
 const forward=op.rows>0,groups=[],d=op.deeds[0]
 if(forward&&r.off){
  const top=r.on?on:last
  const back=rows.filter(q=>q.to>=off&&q.to<=top)
  for(let i=2;i<back.length;i+=2)groups.push({do:'strip',home,slabs:back[i].from+'-'+last})
  groups.push({...d,slabs:'0-'+top})
  if(!r.on)return groups
 }
 const bounds=forward?rows.map(q=>q.to).filter(k=>k>on):
  rows.map(q=>q.from).reverse().filter(k=>k<off&&(on<0||k<=on))
 for(let i=0;i<bounds.length;i+=2){
  const k=bounds[Math.min(i+1,bounds.length-1)]
  groups.push({...d,slabs:forward?'0-'+k:k+'-'+last})
 }
 return groups
}

function timber(c,home,at){
 const r=c.roof,bare=r.state==='gone'
 if(cut(r)||(!bare&&!fullProp(r)))return null
 if(bare&&!framed(c))return at===1?work('ring',{do:'frame',home,kind:'ring'},4,{lift:true}):null
 const old=r.beams?.find(q=>q[0]===at)?.[1]
 // A patched end may later give way to a complete member. A sound new
 // beam is never cut back to half simply because the cover is on again.
 if(old==='new'||old==='half'&&!bare)return null
 return work('beam',{do:'beam',home,at,kind:bare?'new':'half'},4,{lift:true})
}

function main(c,home,m,side){
 const r=c.roof,bare=r.state==='gone'
 if(m==='beam')return timber(c,home,1)
 if(m==='iron'){
  if(bare){
   if(r.under==='boards')return work('unboard',{do:'strip',home},4)
   // Strike the ring only while the uppers are still free. No sawing
   // through a fitted light or erasing a committed beam to make a garden.
   if(!(c.upper.kind==='found'||c.upper.kind==='none'&&c.upper.frame)||
    r.beams?.length||Object.values(c.open).some(o=>o.leaf==='sky'))return null
   return work('strike',{do:'frame',home,kind:'none'},4)
  }
  if(!cut(r)&&r.rain==='larch'&&side<0)return work('ungutter',skin(home,{rain:'drip'}),3)
  if(!fullProp(r)&&!cut(r))return null
  return work('strip',{do:'strip',home},4,{rows:-1})
 }
 if(m==='larch'){
  if(bare&&framed(c)&&r.under!=='boards')return work('sarking',skin(home,{under:'boards'}),4)
  if(!bare&&!cut(r)&&r.rain!=='larch')return work('gutter',skin(home,{rain:'larch'}),3)
  return null
 }
 if(m!=='slate')return null
 if(bare||r.on){
  if(!framed(c)||!closedHead(c))return null
  // Only the first pallet sets the lay. Returning on the other handle
  // must not re-sort, re-colour or re-edge stones already in place.
  const start=side<0?{look:'part',moss:'brushed',edge:'thin'}:{look:'mixed',moss:'kept',edge:'deep'}
  return work('skin',skin(home,bare?start:{}),4,{rows:1})
 }
 if(r.off)return work('skin',skin(home,{cloth:false}),4,{rows:1})
 if(r.state==='found'){
  if(!fullProp(r))return null
  return work('mend',skin(home,{mend:true,slabs:'0-'+courses(home).at(-1).to,
   cloth:false,look:side<0?'sorted':'mixed'}),5)
 }
 if(!whole(r))return null
 const look=side<0?'part':r.look==='sorted'?'mixed':'sorted'
 return look===r.look?null:work('slate',skin(home,{look}),3)
}

// Just the workshop's intent. The caller continues through offer/allowed
// and store.deed for every contact. Do not set posts, force a flue, write
// a plan, or relax the pane limit here.
export function highRoof(plan,p,m,side,propAt,coat){
 const {home,id}=p,c=plan[home],r=c.roof,take=m==='iron'
 const garden=c.fill||home==='faggio'&&plan.site.garden?.kind==='walls'
 if(p.kind==='prop'){
  const at=propAt[home],old=r.props.find(v=>v[0]===at[0]&&v[1]===at[1])
  if(take&&old&&!cut(r))return work('release',{do:'prop',home,level:0,at,gone:true},3)
  if(!garden&&m==='beam'&&old?.length!==2&&hasPoles(c))
   return work('shore',[...(!old?[{do:'prop',home,level:0,at}]:[]),{do:'prop',home,level:1,at}],3,{lift:true})
  return null
 }
 if(garden)return null
 switch(p.kind){
 case 'roof':return main(c,home,m,side)
 case 'cleat':
  if(m==='beam')return timber(c,home,side<0?0:2)
  if(!take||!whole(r))return null
  if(side<0)return work('drip',skin(home,{edge:r.edge==='deep'?'thin':'deep'}),3)
  if(r.moss==='kept')return work('brush',skin(home,{moss:'brushed'}),4)
  return null
 case 'upper':{
  if(!framed(c)||!c.firm.faces.includes(id))return null
  const kind=m==='glass'&&GLASS[id]?'glass':m==='slate'?'stone':m==='larch'?'boards':null
  if(!kind||coat(c,id)===kind)return null
  return work('upper',{do:'upper',kind,face:id},kind==='stone'?4:3)
 }
 case 'sky':{
  const o=c.open[id]
  if(!o||!Array.isArray(o.at)||cut(r))return null
  if((take||m==='slate')&&o.leaf==='sky')return work('close',{do:'close',slot:id},3)
  if(m==='glass'&&o.leaf==='shut'&&hasPoles(c))
   return work('skylight',{do:'open',slot:id,size:side<0?[.6,.9]:[...o.max]},3)
 }
 }
 return null
}

// Released wood must go back to the same receipt that held it. The
// lateral picks share a cleat, but never a timber or the ridge receipt.
export function roofReceipt(p,op){
 const key='roof.'+p.home+'.'
 if(p.kind==='cleat')return op.kind==='beam'?key+'purlin.'+op.deeds[0].at:p.key
 if(p.kind!=='roof')return null
 return key+({strip:'skin',mend:'skin',slate:'skin',strike:'ring',unboard:'sarking',ungutter:'gutter'}[op.kind]||op.kind)
}

// Keep the existing mark for pre-upgrade, resumable work. Unlike the
// main fall the cleat must notice a lifted course on the main fall.
export const cleatLens=c=>[c.roof,c.upper.kind,c.upper.frame]

const sounds={
 shore:['strain','pin'],release:['wood','lath'],ring:['wood','pin'],beam:['strain','pin'],
 strike:['pin','lath'],sarking:['wood','pin'],unboard:['pin','lath'],
 gutter:['wood','lath'],ungutter:['pin','wood'],drip:['schistLift','schist'],
 strip:['schistLift','schistLift'],mend:['schistLift','schist'],skin:['schist','schist'],
 slate:['schistLift','schist'],brush:['brush','brush'],skylight:['wood','pin'],close:['pin','schist']
}
export function roofSound(sound,p,j,last=false){
 if(!['roof','cleat','upper','prop','sky'].includes(p.kind))return false
 const pair=j.kind==='upper'?(j.m==='slate'?sounds.mend:j.m==='glass'?sounds.skylight:sounds.sarking):sounds[j.kind]
 if(!pair)return false
 sound(pair[+last],last?.46:.29+.035*(j.k%3))
 return true
}
