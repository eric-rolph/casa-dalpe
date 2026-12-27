import * as T from 'three'

const {abs,min,max,round}=Math
const REACH=2.75
const visible=(o,scene)=>{
 for(;o;o=o.parent){
  if(!o.visible)return false
  if(o===scene)return true
 }
 return false
}
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)
const visit=/^co\.(?:row|meal|sheet|(?:hello|cup|gift)\.[a-z]+)$/
const lift=/^dw\.1\./
// Holding's straight world-space query, with no forgiving a near miss.
// Its static Rapier cells normally follow the host. When the two are
// apart, check the filed source triangles on the short segment as well.
// No whole-scene traversal, including when a controller is held down.
function sight(game,camera,occludes){
 const {scene,hands}=game,ray=new T.Raycaster(),eye=ray.ray.origin,dir=ray.ray.direction
 const temp=new T.Vector3(),box=new T.Box3(),segment=new T.Box3(),found=[]
 const direct=o=>{
  if(!o.isMesh||!o.geometry?.attributes.position||o.material?.visible===false)return false
  found.length=0
  o.raycast(ray,found)
  return found.some(v=>v.distance>=ray.near&&v.distance<ray.far)
 }
 function carried(o){
  if(!o.visible)return false
  if(direct(o))return true
  for(const child of o.children)if(carried(child))return true
  return false
 }
 function obscured(phys,q){
  if(occludes(ray))return true
  const held=hands.held
  if(held){
   held.root.updateWorldMatrix(true,true)
   if(carried(held.root))return true
   for(const c of held.cargo||[]){
    c.o.root.updateWorldMatrix(true,true)
    if(carried(c.o.root))return true
   }
  }
  if(phys?.ready?.(eye.x,eye.z)&&phys.ready(q.x,q.z))return false
  // Both the floor slabs and the side of a closed room count from
  // either side even if its drawn triangles happen to be one-sided.
  const ways=game.walk.ways
  for(const w of ways.walls||[]){
   const [a,b,c,d]=w.box
   box.min.set(a,w.low,b);box.max.set(c,w.high,d)
   if(ray.ray.intersectBox(box,temp)&&temp.distanceTo(eye)<ray.far)return true
  }
  if(phys?.sources){
   segment.makeEmpty().expandByPoint(eye).expandByPoint(q)
   for(const src of phys.sources){
    if(!src.box.intersectsBox(segment)||!ray.ray.intersectsBox(src.box)||!visible(src.mesh,scene))continue
    if(direct(src.mesh))return true
   }
  }
  return false
 }
 return function pick(){
  camera.getWorldPosition(eye);camera.getWorldDirection(dir)
  if(!finite(eye)||!finite(dir)||abs(dir.lengthSq()-1)>.0001)return null
  const phys=hands.physics
  const h=hands.cast?hands.cast(eye,dir,REACH):phys?.cast(eye,dir,REACH)
  const t=h?.thing,d=h?.distance,q=h?.point
  if(!t||typeof t.id!=='string'||!Number.isFinite(d)||d<camera.near||d>REACH||
    !Number.isFinite(t.reach??REACH)||d>(t.reach??REACH)||!finite(q)||
    temp.copy(eye).addScaledVector(dir,d).distanceToSquared(q)>.000004)return null
  if(t.shown===false||t.gone!=null||t.held||hands.held===t||hands.get(t.id)!==t||
    !visible(t.root,scene)||t.when&&!t.when(hands.state)||t.root.userData.present&&!t.root.userData.present())return null
  if(!t.id.startsWith('ta.')&&!visit.test(t.id)&&!lift.test(t.id)&&!(t.waterPair&&t.id.startsWith('wl.')))return null
  const centre=t.root.getWorldPosition(new T.Vector3())
  if(!finite(centre))return null
  // A moving proxy must have caught up with its visible owner.
  if(t.body){
   if(!t.body.isEnabled()||centre.distanceToSquared(t.body.translation())>.0016)return null
  }
  ray.near=camera.near;ray.far=d-.002
  if(obscured(phys,q))return null
  return {thing:t,distance:d,point:new T.Vector3().copy(q),centre,
   normal:finite(h.normal)?new T.Vector3().copy(h.normal):dir.clone().negate(),
   player:2,day:game.journey.now.day}
 }
}
function slot(target,point){
 if(target.slots===1)return 0
 const n=target.slots,j=target.axis==='z'?2:0,span=target.size[j]
 return min(n-1,max(0,round((point[target.axis]-target.at[j])*n/span+(n-1)/2)))
}
// Keep a press on a parcel or one portion attached to the people who
// were actually there when the finger came down.
function companyView(api,id,daily){
 const r=api.report(),t=r.today
 if(id==='co.meal')return JSON.stringify([daily.bag,t.active.map(k=>[k,t.visits[k].hello,t.visits[k].served])])
 if(id==='co.row')return JSON.stringify([!!t.row,!!t.row?.done,t.active])
 if(id==='co.sheet')return !!t.sheet
 const k=id.split('.')[2]
 if(id.startsWith('co.cup.'))return !!r.calls?.includes(k)
 const v=t.visits[k]
 return v?.here?JSON.stringify([v.hello,v.carried,v.brings]):null
}
export function gestures(game,camera,bodies){
 const pick=sight(game,camera,bodies.blocks)
 let grip=null,last=null,busy=false
 // Phase goes from rest to contact and back. The first half raises
 // the wrist. The second seats a peg, passes the bowl or opens a palm.
 const pose={phase:0,kind:'',point:null,normal:null,accepted:false}
 function cancel(source){
  if(source&&grip?.source!==source)return
  grip=null;pose.phase=0;pose.kind='';pose.point=pose.normal=null;pose.accepted=false
 }
 function start(kind,source){
  if(busy||grip)return
  if(kind==='wave'){
   grip={source,day:game.journey.now.day}
   pose.phase=0;pose.kind='wave';pose.accepted=false;pose.point=pose.normal=null
   game.sound?.('cloth',.17)
   return
  }
  const h=pick()
  if(!h)return
  const t=h.thing,id=t.id
  const water=id.startsWith('wl.')&&t.waterPair
  const api=water?game.winter:id.startsWith('ta.')?game.table:visit.test(id)?game.company:game.dwelling
  if(!api?.report||!water&&!api.cooperate)return
  const g={source,day:h.day,api,t,id,centre:h.centre,stroke:kind==='draw',point:h.point}
  if(water){
   g.water=h
   t.grabbed(h)
  }else if(api===game.table){
   g.target=api.report().targets.find(o=>o.id===id)
   if(!g.target)return
   g.intent=api.intent(id,slot(g.target,h.point),g.stroke)
   if(!g.intent)return
   if(id==='ta.pass'||id==='ta.share'&&g.stroke)kind='pass'
   else if(id==='ta.guest'||id==='ta.eat')kind='take'
  }else if(api===game.company){
   g.view=companyView(api,id,game.daily)
   if(g.view==null)return
   if(id.startsWith('co.hello.'))kind='greet'
  }else{
   const key=t.dwellingJoint,j=api.report().work?.[key]
   if(t.dwellingEnd!==1||id!=='dw.1.'+key||!j?.ends||j.ends[1]>=2)return
   g.intent={id,end:1,mark:j.mark,notch:j.ends[1]}
   kind='lift'
  }
  pose.phase=0;pose.kind=kind;pose.accepted=false;pose.point=h.point;pose.normal=h.normal
  grip=g
 }
 function current(g){
  const h=pick()
  if(!h||g.t!==h.thing||g.id!==h.thing.id||h.day!==g.day||h.centre.distanceToSquared(g.centre)>.0016||
    h.point.distanceToSquared(g.point)>.0256)return false
  if(g.water){
   if(!g.t.waterPair||g.api!==game.winter)return false
  }else if(g.target){
   if(game.table!==g.api||slot(g.target,h.point)!==g.intent.slot)return false
  }else if(visit.test(g.id)){
   if(game.company!==g.api||companyView(g.api,g.id,game.daily)!==g.view)return false
  }else if(game.dwelling!==g.api)return false
  pose.point=h.point;pose.normal=h.normal
  return h
 }
 function commit(g){
  const h=g.hit
  // Greeting is a distant open-palm motion. Everything else must
  // physically touch the hit, including the second sling.
  if(!h||pose.kind!=='greet'&&!bodies.touches(pose))return false
  h.stroke=g.stroke
  if(g.intent)h.intent=g.intent
  busy=true
  try{return (g.water?g.t.act(g.water):g.api.cooperate(h))===true}
  finally{busy=false}
 }
 function tick(dt){
  const g=grip
  if(!g)return
  if(g.day!==game.journey.now.day){cancel();return}
  const rate=pose.kind==='wave'?1.95:pose.kind==='lift'||pose.kind==='draw'?3.15:4.8
  pose.phase=min(g.met?2:1,pose.phase+dt*rate)
  if(!g.met&&g.t&&pose.phase>=1)g.hit=current(g)
  if(pose.phase>=2)cancel()
 }
 function contact(){
  const g=grip
  if(g&&!g.met&&pose.phase>=1){
   g.met=true
   if(g.t){
    const ok=commit(g)
    if(grip!==g)return
    pose.accepted=ok
    last={id:g.id,day:g.day,accepted:ok,at:pose.point.toArray(),stroke:g.stroke}
   }
  }
 }
 return {pose,start,cancel,tick,contact,report:()=>({action:pose.kind||null,phase:pose.phase,
  target:grip?.id||null,at:pose.point?.toArray()??null,last:last&&{...last,at:last.at.slice()}})}
}
