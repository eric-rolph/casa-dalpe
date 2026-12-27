import {canFit} from './dwellingFlightsWalk.js'
import {found,stamp} from '../plans.js'
import {charges,coat,DOORS,HOMES,MATERIALS,joints,offer,position} from './dwellingPlan.js'

// A bundle is either on the trestle, out in the world, or split between
// pending and fitted work. Reclaimed pieces go out first in the next bundle.
// This book holds only our loose materials and unfinished strokes.
export function seed(){
 return {out:{},heap:{},clean:{},fitted:{},work:{},fresh:{},used:{},cut:{},split:{},
  company:null,guest:null,heated:{},last:null}
}
export const rackId=m=>'dw.rack.'+m
export const toolId=m=>'dw.carry.'+m
export const jointId=p=>'dw.'+p.key
export function endPoints(p){
 // Slings are short enough to clear the adjoining returns. The two handles
 // are reachable from a single stance, including at the passage pocket.
 if(p.kind==='join')return [[-.33,.46,-2.95],[-1.85,.46,-2.95]]
 if(p.kind==='front')return [[2.39,.82,1.65],[3.85,.82,1.65]]
 if(p.kind==='way')return [position(p,-.45,.70),position(p,.45,.70)]
 const dx=p.spread??(p.kind==='slot'?.26:.49),y=p.foot?.64:-.19
 return [position(p,-dx,y,.27),position(p,dx,y,.27)]
}
const pay=m=>MATERIALS.includes(m)&&m!=='iron'
const add=(o,k,n=1)=>o[k]=(o[k]||0)+n
const has=(o,k)=>Object.hasOwn(o,k)
const credit=(s,m,n=1)=>{if(pay(m))add(s.heap,m,n)}
const hot=(c)=>c.winter?.state==='stands'
import {roofDry as dry,roofReceipt,cleatLens,roofSound} from './highRoof.js'
const sheltered=c=>dry(c)&&!c.roof.on&&['new','mended'].includes(c.roof.state)&&c.beds.length&&
 Object.values(c.open).some(o=>['sash','glass','pane','deep','sky'].includes(o.leaf))
const ready=c=>!!(sheltered(c)&&Object.values(c.rooms).some(r=>['boards','half','white','band','recessed'].includes(r.inside)||r.floor==='larch'))
const placeOf=p=>p.kind==='stack'?'stack.'+p.home:p.kind==='winter'?'winter.'+p.home:p.key
const extract=(c,id)=>id&&c.rooms[id.slice(2)]

// A door can change its job. Fitting it as a leaf uses the plan's "from"
// relationship. Making a level top uses the same board at its new place.
function receipt(p,op){
 const key=placeOf(p)
 if(p.kind==='slot')return key+({shutters:'.outer',shade:'.outer',unhook:'.outer',untrim:'.frame',border:'.frame',lintel:'.header'}[op.kind]||'.leaf')
 if(op.kind==='paving')return key+'.paved'
 if(p.kind==='roof'||p.kind==='cleat')return roofReceipt(p,op)
 return key
}
function releases(s,p,op){
 const key=receipt(p,op),keys=[key]
 if(p.kind==='slot'&&['open','close','unseat','lintel'].includes(op.kind)){
  const all=op.deeds[0].do!=='leaf'
  for(const tail of ['.leaf','.outer','.frame',...(all?['.header']:[])])keys.push(p.key+tail)
 }
 if(op.kind==='strip')keys.push(p.key+'.gutter',p.key+'.sarking')
 return [...new Set(keys)].filter(k=>has(s.fitted,k))
}
function lens(plan,p){
 const c=plan[p.home],s=plan.site
 switch(p.kind){
 case 'loft':case 'stack':case 'grate':case 'smoke':return [c.flue,c.fires,c.rooms[p.id.slice(2)].gap]
 case 'slot':case 'sky':return c.open[p.id]
 case 'outer':return c.walls[p.id]
 case 'inside':return extract(c,p.id).inside
 case 'upper':return coat(c,p.id)
 case 'floor':return extract(c,p.id).floor
 case 'winter':return c.winter
 case 'prop':return c.roof.props
 case 'way':return c.levels
 case 'room':return [extract(c,p.id).use,c.beds.filter(b=>b.room===p.id.slice(2)),s.home]
 case 'roof':return [c.roof.state,c.roof.on,c.roof.off,c.roof.under,c.roof.beams,c.roof.look,c.roof.rain]
 case 'cleat':return cleatLens(c)
 case 'join':return s.passage
 case 'front':return [s.front,s.yard]
 }
}
// A change on the other side of the valley need not waste a stroke.
// A change to this very mortise, even by another player, invalidates it.
const mark=(plan,p,op)=>stamp(JSON.stringify([op.kind,op.deeds,lens(plan,p)]))
const tones={loft:'lath',stack:'schist',grate:'ironLid',open:'chisel',close:'stone',hang:'pin',glaze:'pin',border:'brush',shutter:'lath',shutters:'lath',
 shade:'cloth',strip:'schistLift',mend:'schist',skin:'schist',slate:'schist',insulate:'tie',unseat:'lath',unhook:'pin',untrim:'chisel',
 render:'mortar',shore:'hammer',upper:'hammer',paving:'stone',floor:'floor',lining:'brush',release:'lath'}
export function workshop(game){
 const {store,daily,journey}=game,s=daily.book('dwelling',seed()),off=[]
 const plan=()=>store.plan,save=()=>daily.save(),sound=(name,v=.44)=>game.sound?.(name,v)
 // A household member may be down in the valley. Check the visit on the
 // stroke itself, including on saves made before a person walked away.
 const available=id=>!!id&&(game.company?.present?.(id)??true)
 const help=()=>available(s.company)?s.company:s.guest?.day===journey.now.day&&available(s.guest.id)?s.guest.id:null
 const active=()=>{
  const h=plan().site.home||s.last?.home||'sole',other=h==='sole'?'faggio':'sole'
  return ready(plan()[h])&&!ready(plan()[other])?other:h
 }
 let busy=false,spots=joints(plan()),seen=plan()
 const locations=()=>{if(seen!==plan()){seen=plan();spots=joints(seen)}return spots}
 const find=key=>locations().find(p=>p.key===key)
 const when=(name,fn)=>off.push(journey.wait(name,fn))
 const listen=(event,fn)=>off.push(daily.on(event,fn))
 listen('joined',({id})=>{if(typeof id==='string'){s.company=id;save()}})
 listen('welcomed',({id})=>{if(typeof id==='string'){s.guest={day:journey.now.day,id};save()}})
 function release(id,parted){
  let changed=false
  if(parted&&s.company===id){s.company=null;changed=true}
  if(s.guest?.id===id){s.guest=null;changed=true}
  if(changed)save()
 }
 listen('departed',({id})=>release(id,false))
 listen('parted',({id})=>release(id,true))
 listen('heated',({home})=>{if(HOMES.includes(home)){s.heated[home]=true;save()}})
 // The two passage entrances are the exposed repairs. The plank already
 // on the field side cannot count. Until a bed is chosen, either home fits.
 when('snow.door',()=>{
  const p=plan()
  return HOMES.some(h=>(!p.site.home||p.site.home===h)&&
   ['plank','glass'].includes(p[h].open[h==='sole'?'S.pass.door':'F.pass.door'].leaf))
 })
 // A curtained bed retains its old shelter credit. A stove on its own
 // must reach a bed in this house, even when another house is warm.
 function bedHeat(c){
  if(!game.winter?.heatAt)return 0
  let heat=0
  for(const {room,at:[x,z,u,v]} of c.beds)
   heat=Math.max(heat,game.winter.heatAt((x+u)*.5,c.floors[c.rooms[room].level]+.57,z+(v-z)*.2))
  return heat
 }
 function warm(h,c){
  return hot(c)||bedHeat(c)>0||ready(c)&&!!s.heated[h]&&!c.fires.length
 }
 when('winter.warm',()=>HOMES.some(h=>warm(h,plan()[h])))
 when('summer.roof',()=>HOMES.some(h=>dry(plan()[h])))
 when('autumn.slabs',()=>HOMES.some(h=>dry(plan()[h])||!!plan()[h].roof.on))
 function issue(m){
  if(!MATERIALS.includes(m))return false
  if(!s.out[m]){
   const n=charges[m],pile=s.heap[m]||0,spare=Math.min(pile,n)
   const used=Math.min(spare,Math.max(0,pile-(s.clean[m]||0)))
   if(spare)s.heap[m]-=spare
   if(spare>used)s.clean[m]-=spare-used
   if(pay(m))add(s.fresh,m,n-spare)
   s.out[m]={n,used}
  }
  save();return true
 }
 function returnBundle(m){
  const b=s.out[m];if(!b)return
  credit(s,m,b.n)
  if(pay(m)&&b.n>b.used)add(s.clean,m,b.n-b.used)
  delete s.out[m];save()
 }
 function reclaim(j){
  if(pay(j.m)){
   const b=s.out[j.m]
   if(b&&b.n<charges[j.m]){b.n++;if(j.reused)b.used++}
   else{
    credit(s,j.m)
    if(!j.reused)add(s.clean,j.m)
   }
   if(j.reused)add(s.used,j.m,-1)
  }
 }
 const current=(p,j)=>offer(plan(),p,j.m,j.side,journey.now.month)
 const fits=(p,m,side=1)=>!!offer(plan(),p,m,side,journey.now.month)
 function tryOn(p,m,side=1){
  if(!p||busy||s.work[p.key])return false
  const op=offer(plan(),p,m,side,journey.now.month)
  if(!op)return false
  let reused=false
  if(pay(m)){
   const b=s.out[m]
   if(!b||!b.n)return false
   // A course laid in a previous visit is still on the roof. Continue
   // its pallet, leaving the piece in hand free for the next fitting.
   if(op.kind==='skin'&&(plan()[p.home].roof.on||plan()[p.home].roof.off)&&s.fitted[receipt(p,op)]===m){
    op.continueAt=receipt(p,op)
    delete s.fitted[op.continueAt]
   }else{
    if(b.used){b.used--;reused=true;add(s.used,m)}
    if(!--b.n)delete s.out[m]
   }
  }else if(DOORS.includes(m)){
   if(!plan().site.things.some(t=>t.thing===m&&t.rule===3)||Object.values(s.work).some(j=>j.m===m))return false
  }else if(m!=='hand'&&m!=='iron')return false
  s.work[p.key]={m,side,kind:op.kind,n:op.n,k:0,mark:mark(plan(),p,op),reused,
   ...(op.rows?{rows:op.rows}:{}),...(op.continueAt?{continueAt:op.continueAt}:{}),...(op.lift?{ends:[0,0]}:{})}
  sound(op.lift?'strain':op.kind==='open'?'chisel':m==='lime'?'mortar':m==='cloth'?'cloth':m==='slate'?'schist':'wood')
  save()
  return true
 }
 function cancel(p){
  if(!p||busy)return false
  const j=s.work[p.key];if(!j)return false
  if(j.continueAt)s.fitted[j.continueAt]=j.m
  else if(!j.rows||!j.k)reclaim(j)
  else if(j.rows>0)s.fitted['roof.'+p.home+'.skin']=j.m
  delete s.work[p.key];save();sound('lath',.32)
  return true
 }
 function check(p,j){
  const op=current(p,j)
  return op&&mark(plan(),p,op)===j.mark?op:null
 }
 // Restore a table to the pile before its place is used by another thing.
 function deeds(p,j,op){
  const out=op.rows?[op.deeds[0]]:[...op.deeds]
  if(p.kind==='room')for(const k of releases(s,p,op)){
   const old=s.fitted[k]
   if(DOORS.includes(old)&&old!==j.m)out.push({do:'put',...found.site.things.find(t=>t.thing===old)})
  }
  return out
 }
 function account(p,j,op,before){
  for(const key of releases(s,p,op)){credit(s,s.fitted[key]);delete s.fitted[key]}
  if(pay(j.m)||DOORS.includes(j.m))s.fitted[receipt(p,op)]=j.m
  // A blocked opening yields the very stones needed to fill it again.
  // A lifted roof yields a pallet of good slabs and a few for paving.
  if((j.kind==='open'||j.kind==='lintel')&&before[p.home].open[p.id]?.leaf==='filled'&&!s.cut[p.id]){
   credit(s,'slate');s.cut[p.id]=1
  }
  if(j.kind==='strip'&&!s.cut[p.home]){credit(s,'slate',4);s.cut[p.home]=1}
  if(j.kind==='floor'&&j.m==='larch'&&extract(before[p.home],p.id).floor==='planks'&&!s.cut[p.id]){credit(s,'larch',1);s.cut[p.id]=1}
  if(j.m==='beam'&&!s.split[p.home]){s.split[p.home]=1;daily.give('wood',1)}
 }
 function commit(p,j,op){
  if(p.kind==='way'&&game.walk?.ways&&!canFit(game,p,op)){sound('wood',.17);return false}
  const before=plan(),ds=deeds(p,j,op)
  busy=true
  try{
   for(const d of ds){
    if(store.deed({...d,by:1},{month:journey.now.month})!==true)return false
   }
   if(j.rows&&j.k+1<j.n){
    j.k++
    const next=current(p,j)
    if(next){j.mark=mark(plan(),p,next);journey.worked(.38);save();if(!roofSound(sound,p,j))sound(tones[j.kind]);return true}
   }
   delete s.work[p.key];account(p,j,op,before)
   s.last={home:p.home,kind:j.kind,id:p.id,material:j.m,reused:j.reused,helper:j.helper||null}
   save()
  }finally{busy=false}
  journey.worked(j.ends?2.3:j.rows?.65:1.12)
  if(!roofSound(sound,p,j,true))sound(tones[j.kind]||'hammer',.62)
  daily.emit('built',{...s.last})
  return true
 }
 function stroke(p,end=0){
  if(!p||busy)return false
  const j=s.work[p.key];if(!j)return false
  const op=check(p,j)
  if(!op){
   // Lime can wait for a warm month on its float.
   const waiting=j.kind==='render'&&offer(plan(),p,j.m,j.side,6)
   if(waiting&&mark(plan(),p,waiting)===j.mark)return false
   cancel(p);return false
  }
  if(j.ends&&!j.ends.every(v=>v>=2)){
   // A trestle catches each end at the next notch. A second hand holds
   // the opposite sling up, never making the final peg for the player.
   const i=end?1:0,k=1-i,helper=help(),a=j.ends
   if(a[i]>=2||a[i]>a[k]&&!helper)return false
   a[i]=Math.min(2,a[i]+1)
   if(helper){a[k]=Math.max(a[k],a[i]);j.helper=helper}
   j.k=a[0]+a[1];sound(a[0]===a[1]?'wood':'strain')
   save();return true
  }
  if(j.rows||j.ends||j.k+1>=j.n)return commit(p,j,op)
  j.k++
  if(!roofSound(sound,p,j))sound(j.m==='lime'?'mortar':j.m==='cloth'?'tie':j.m==='slate'?'schist':j.kind==='open'?'chisel':j.k%2?'saw':'pin',.38)
  save();return true
 }
 function report(){
  const p=plan(),homes={}
  for(const h of HOMES){
   const c=p[h]
   homes[h]={dry:dry(c),warm:warm(h,c),bedHeat:bedHeat(c),furnished:!!c.beds.length,finished:ready(c),
    roof:c.roof.state,winter:c.winter?.state==='stands'?c.winter.kind:null,way:c.levels[0].kind}
  }
  const lifts=locations().filter(p=>s.work[p.key]?.ends).map(p=>({id:p.key,at:endPoints(p),ends:s.work[p.key].ends,helper:help()}))
  return structuredClone({homes,lifts,...s})
 }
 return {s,issue,returnBundle,tryOn,fits,cancel,stroke,check,locations,find,active,help,report,
  dispose(){for(const f of off)f?.()}}
}
