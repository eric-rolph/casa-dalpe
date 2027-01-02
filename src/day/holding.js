import * as T from 'three'
import {bodies,groups,loadPhysics} from './bodies.js'
import {knock,scrape,closeGrip,kitSound} from '../knock.js'
import {placing} from './placing.js'
import {drifts} from './drifts.js'
import {ground} from '../site.js'
import {within as reaches} from '../pour.js'

// This is reach.js of the old game, taught the new manners. The old game keeps
// its own. Without `site` it still does as on the farm.
//
// Everything within an arm's length can be handled. A press takes hold, a
// drag moves the thing itself, and letting go leaves it to its own weight.
// Doors keep swinging, cups land where they were put, and all of it stays
// that way after the page is closed.
const {clamp,lerp}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
const REACH=2.75,UP=V(0,1,0)
// Where letting go lays a thing down, a throw is a flick: this many heights of
// the screen a second, over the last so many milliseconds. What is heavier or
// longer than a forearm is never thrown. A press that rests holds a thing out.
export const flicks={speed:1.2,over:80,mass:3,size:.45},REST=200
// What is heavier than this is not carried by one pair of arms. They raise one
// end of it, turn it over, walk it along or drag it, with so many newtons at
// most, and never bear more than this part of its weight: some of it stays on
// the ground. `two` on a thing says that somebody has the other end.
export const heavy={from:35,pull:520,part:.62}
const round=n=>Math.round(n*1000)/1000
// Rough weight per cubic metre, grip and bounce.
export const materials={
 wood:[620,.62,.18],stone:[2500,.8,.06],slate:[2600,.74,.07],iron:[3200,.5,.12],tin:[900,.45,.22],brass:[3000,.48,.16],
 ceramic:[1500,.55,.1],glass:[1500,.4,.14],cloth:[240,.95,0],paper:[260,.7,.02],wicker:[180,.7,.2],bread:[330,.8,.04],
 fruit:[800,.6,.16],bark:[420,.8,.14],wool:[160,.95,.05],snow:[420,.9,0],wax:[900,.6,.05],bone:[1200,.5,.2]
}

// For a while the range gave way under its pots whenever a task drew its own.
// They sank into the iron or fell through it, mostly on their heads, and that
// was remembered. No hand can put a thing into the iron, so that goes back up.
// Two of the seven in there or on their heads below say what happened. Then the
// ones that rolled out on their side or came to stand right at the legs go back
// as well. What else lies under or beside the range was put there. One look per
// save.
const RANGE=['espresso cup','saucer','pot lid','stockpot','moka','moka top','trivet'],IRON=[2.18,2.62,3.28,3.36]
export function mend(s){
 if(s.mended)return
 s.mended=1
 if(s.farm&&s.farm.heat<2)return
 const at=s.things||{},free=id=>at[id]?.length>6&&!at[id][8],tilted=a=>1-2*(a[3]*a[3]+a[5]*a[5])<.9
 const beside=a=>Math.hypot(Math.max(IRON[0]-a[0],a[0]-IRON[2],0),Math.max(IRON[1]-a[2],a[2]-IRON[3],0))
 const inside=a=>a[1]<.88&&!beside(a),sunk=a=>a[1]>.3&&inside(a)
 const fell=RANGE.filter(id=>free(id)&&inside(at[id])&&(sunk(at[id])||tilted(at[id]))).length>1
 // The coffee pot comes along with the trivet that sank from under it.
 const low=RANGE.filter(id=>free(id)&&sunk(at[id])).map(id=>at[id]),above=a=>low.some(b=>a[1]>b[1]&&Math.hypot(a[0]-b[0],a[2]-b[2])<.05)
 for(const id of Object.keys(at)){
  const a=at[id];if(!free(id))continue
  if(sunk(a)||above(a)||fell&&RANGE.includes(id)&&(inside(a)||(tilted(a)?a[1]<.4&&beside(a)<.9:a[1]<.12&&beside(a)<.35)))delete at[id]
 }
}
// `site` comes from a page that knows its own ground: {limits, lost, earth,
// standing, store}. With it the hands follow the newer manners: whatever is let
// go lies or leans, and nothing flies unless it was flicked. Without it all is
// as it was on the farm.
export function reach({game,state:s,save,sound,walk,site=null}){
 if(!site)mend(s)
 const {scene,camera}=game,things=new Map(),all=[],small=[]
 let phys=null,loading=false,hover=null,grip=null,held=null,active=false,elapsed=0,dirty=false,saveIn=0
 let pointer={x:0,y:0,fresh:0,inside:false,type:'mouse'},lastShadow=0,shadowWanted=false,shadowEvery=2,frame=0
 const eye=V(),dir=V(),view=new T.Vector2(),tmp=V(),tmp2=V(),tmp3=V(),q=new T.Quaternion(),q2=new T.Quaternion(),m=new T.Matrix4()
 const rest=placing({cast:(from,way,far,how)=>phys.cast(from,way,far,how),eye,site:!!site,tried:(t,s)=>phys.tries(t,s.p,s.r,s.normal,()=>skin(phys.R,t))})
 const snow=drifts(all),listeners={knock:[],place:[],use:[],take:[],rest:[],sit:[]}
 const emit=(name,...a)=>{for(const fn of listeners[name])fn(...a)}
 const memory=()=>{if(!s.things)book=s.things={};return s.things}
 const known=id=>site?row(site.store.thing(id)):s.things?.[id],forget=id=>{if(site)site.store.drop(id);else if(s.things)delete s.things[id]}
 let book=null
 const white=()=>game.weather?.().snow||0
 const present=t=>t.gone==null&&(!t.root?.userData.present||t.root.userData.present())&&(!t.when||t.when(s))

 // ── Registering ──────────────────────────────────────────────────────
 function add(t){
  if(things.has(t.id))throw new Error('Two things are called '+t.id)
  if(site&&!t.brief)for(const n of [t.id,t.sort||(t.kind==='loose'?t.material||'wood':t.kind)])if(!site.named(n))throw new Error('The store cannot keep a thing called '+n)
  t.root.userData.touch=t.id
  t.material??='wood';t.reach??=REACH
  t.root.updateMatrixWorld(true)
  things.set(t.id,t);all.push(t)
  // Local bounds are fixed at registration. Keep the centre in object
  // space so a carried, rolling or newly turned piece stays pickable.
  if(t.kind==='loose'||t.small){
   const c=t.box?.getCenter(V())
   small.push({t,c,r:c?Math.abs(c.x)+Math.abs(c.y)+Math.abs(c.z)+1e-8:0,loose:t.kind==='loose',root:t.root})
  }
  t.shown=true
  if(phys)embody(t)
  recall(t,true)
  if(phys&&t.drift?.raw)snow.settle(white())
  if(site)t.darkAt=t.root.getWorldPosition(V())
  return t
 }
 // One degree of freedom: doors, lids, drawers, bolts, cranks. pose(value)
 // draws it. drag(value,point) gives the world direction of travel.
 function axis(id,o){
  const t={kind:'axis',id,min:0,max:1,start:0,mass:1,friction:1.2,spring:0,rest:null,bounce:.13,v:0,...o}
  t.value=t.start;t.home=t.start
  // The leaf of a door, no lid and no crank. It has a latch where it is shut.
  if(site&&t.turning&&!t.spins&&t.mass>=8&&t.latchAt===undefined&&t.min<=0&&t.max>=0){t.latchAt=0;t.falls=FALLS}
  t.pose(t.value)
  return add(t)
 }
 // Below ten degrees a leaf goes on by itself and falls into its latch, and a
 // press on it there always opens it.
 const FALLS=.175,ajar=t=>Math.abs(t.value-t.latchAt)
 // root must have its origin on the hinge. axis is in the parent's space.
 function hinge(id,root,{axis:ax=UP,...o}={}){
  const zero=root.quaternion.clone(),line=V().copy(ax).normalize()
  // The turn happens in the parent's frame so a carved door keeps its rest pose.
  const pose=a=>{root.quaternion.copy(zero).premultiply(q.setFromAxisAngle(line,a));root.updateMatrixWorld(true)}
  const drag=(_,p)=>{
   const world=line.clone().transformDirection(root.parent.matrixWorld)
   return world.cross(tmp.copy(p).sub(root.getWorldPosition(V())))
  }
  return axis(id,{root,pose,drag,turning:true,min:0,max:1.7,...o})
 }
 function slide(id,root,{along=V(0,0,1),...o}={}){
  const zero=root.position.clone(),line=V().copy(along).normalize()
  const pose=a=>{root.position.copy(zero).addScaledVector(line,a);root.updateMatrixWorld(true)}
  return axis(id,{root,pose,drag:()=>line.clone().transformDirection(root.parent.matrixWorld),max:.3,...o})
 }
 // Free turning: wheels, cranks, a stool seat.
 const spin=(id,root,o={})=>hinge(id,root,{min:-Infinity,max:Infinity,friction:.35,...o,spins:true})
 // Hung things. Two angles about a hook, given in world space.
 function swing(id,root,{hook,length=.4,damp=.55,limit=1.1,wind=.4,...o}={}){
  const at=hook?hook.clone():root.getWorldPosition(V())
  // Keep the hook as the origin while the rest of the object hangs from it.
  const pivot=new T.Group();pivot.name=root.name;pivot.position.copy(at);scene.add(pivot);pivot.updateMatrixWorld(true)
  const was=root.userData.present;pivot.attach(root);pivot.userData.present=was
  const t={kind:'swing',id,root:pivot,x:0,z:0,vx:0,vz:0,length,damp,limit,wind,...o}
  t.pose=()=>{pivot.quaternion.setFromEuler(new T.Euler(t.z,0,-t.x));pivot.updateMatrixWorld(true)}
  return add(t)
 }
 // A tap with an outcome: valves, strings, latches, a cat's chin.
 const press=(id,root,o)=>add({kind:'press',id,root,down:0,...o})
 // These grips are defined against the models in roadArt, lantern and
 // crate. Keep each prop intact, including whatever is packed inside.
 const fitted=new WeakSet()
 function fitGrip(t,size){
  if(t.grip||t.gripAt||t.gripAxis||t.gripOut||t.hand||t.gripTurn)return
  if(t.sort==='keepsake'&&t.id==='field key'){
   // The iron is tied to the map. Pinch the teeth under the thumb with
   // three pads under the card, leaving the ring and red yarn clear.
   t.grip='pinch';t.gripAt=[-.020,.016,.069];t.hand=[.183,-.162,-.51]
   t.gripTurn=new T.Quaternion().setFromEuler(new T.Euler(.8,-.16,-.09,'YXZ'))
  }else if(t.sort==='keepsake'&&t.id==='mushroom basket'){
   t.grip='bail';t.gripAt=[0,.26,-.012];t.gripAxis=[1,0,0]
   t.hand=[.226,-.055,-.573];t.gripTurn=new T.Quaternion().setFromAxisAngle(UP,.78)
  }else if(t.sort==='lantern'){
   // The wire folds down at rest. Follow its winding as it rises, with
   // the hot glass hanging well clear of the fingers.
   const wire=t.root.children.find(m=>/lantern bail$/i.test(m.name))
   if(!wire)return
   t.grip='bail';t.gripPart=wire;t.gripRest=new T.Quaternion()
   t.gripAt=[0,.1463,0];t.gripAxis=[1,0,0]
   t.hand=[.30,.006,-.746];t.gripTurn=new T.Quaternion().setFromAxisAngle(UP,.78)
  }else if(t.sort==='crate'&&t.id==='coffee crate'){
   // Keep both end grips in view even when the box is empty.
   t.grip='two';t.hand=[0,-.195,-.74]
  }else if(t.sort==='fork'&&size.y>1.2){
   // Centre and tangent of the curved handle in oldWare.shapes.fork.
   // Holding below the split keeps the tines clear when looking down.
   t.grip='shaft';t.gripAt=[-.0008,.80,.0031];t.gripAxis=[-.03,1,.01]
   t.gripOut=[0,0,-1];t.hand=[.255,-.19,-.50]
   t.gripTurn=new T.Quaternion().setFromEuler(new T.Euler(.31,0,.10))
  }else return
  fitted.add(t)
 }
 // The grip spring starts at the point of contact. Bring a narrow view
 // in towards the centre, even if the player turns the phone mid-carry.
 function frameGrip(t,o){
  if(!o||o.aspect===camera.aspect)return
  const narrow=1-T.MathUtils.smoothstep(camera.aspect,.48,1.48),p=t.hand
  // Screen width changes immediately. Match that horizontal shift
  // now and leave the vertical change to the existing arm spring.
  const y=p[1]*(1+.42*narrow)
  if(!o.fresh)o.off.y+=o.at.y-y
  o.at.set(p[0]*(o.left?-1:1)*(1-.58*narrow),y,p[2]*(1+.20*narrow))
  o.aspect=camera.aspect
 }
 // Anything that can be picked up.
 function loose(id,root,o={}){
  root.updateMatrixWorld(true)
  if(root.parent!==scene)scene.attach(root)
  const t={kind:'loose',id,root,...o}
  t.home={p:root.position.clone(),q:root.quaternion.clone()}
  // Bounds in the object's own frame, for setting it down on its base.
  const inv=root.matrixWorld.clone().invert(),b=new T.Box3()
  root.traverse(k=>{
   if(!k.isMesh||k.userData.trim)return
   const p=k.geometry.attributes.position;m.multiplyMatrices(inv,k.matrixWorld)
   const step=Math.max(1,Math.floor(p.count/2400))
   for(let i=0;i<p.count;i+=step)b.expandByPoint(tmp.fromBufferAttribute(p,i).applyMatrix4(m))
  })
  t.box=o.box||b
  const size=t.box.getSize(V())
  t.size=Math.max(size.x,size.y,size.z)
  if(site)fitGrip(t,size)
  t.mass??=clamp(size.x*size.y*size.z*.45*(materials[t.material||'wood']?.[0]||600),.03,60)
  return add(t)
 }
 // Snowballs, crusts and pulled grass. Never saved, and the oldest goes first.
 const briefs=[]
 function spawn(root,o={}){
  const t=loose('brief '+(spawn.n=(spawn.n||0)+1),root,{...o,brief:true})
  briefs.push(t);t.born=elapsed
  while(briefs.length>30){const old=briefs.find(b=>b!==held&&b!==grip?.thing);if(!old)break;remove(old.id)}
  return t
 }
 // Eaten, burnt or melted. It comes back some mornings later.
 function vanish(t){
  if(t.brief||site)return remove(t.id)
  if(t.held){release(t);if(held===t)held=null}
  if(grip?.thing===t)grip=null
  unhang(t);t.gone=s.day;t.shown=false;t.root.visible=false
  if(t.body){t.body.setEnabled(false);phys.awake.delete(t)}
  memory()[t.id]=[s.day];dirty=true;saveIn=.8;shadow(t)
 }
 // Hooks, nails, branch stubs and rail ends. Anything with a hang point stays
 // where it is hung and sways there.
 const pegs=[]
 const peg=(id,at,o={})=>{const q={id,at,on:null,yaw:0,r:.15,...o};pegs.push(q);if(site){const t=all.find(t=>t.by===id&&t.hang);if(t){fix(t,null,true);hang(t,q)}}return q}
 // Held by a second thing: a wedge, a peg, a stone, lime. It does not move and
 // no hand takes it, until that is taken out again: fix(thing,null).
 function fix(t,by=null,quiet){
  t.by=by||undefined;t.fixed=!!by
  if(t.body){t.body.setBodyType(phys.R.RigidBodyType[by?'Fixed':'Dynamic'],false);phys.touch();if(by)phys.awake.delete(t);else if(!quiet)phys.rest(t)}
  if(!quiet)store(t);return t
 }
 function hang(t,q){t.peg=q;q.on=t;t.sx=t.sz=t.svx=t.svz=0;t.root.position.copy(t.home.p);drape(t);if(t.body)t.body.setBodyType(phys.R.RigidBodyType.KinematicPositionBased,true)}
 function unhang(t){if(!t.peg)return;t.peg.on=null;t.peg=null;if(t.body)t.body.setBodyType(phys.R.RigidBodyType.Dynamic,true)}
 function drape(t){
  q.setFromAxisAngle(UP,t.peg.yaw+(t.face||0));if(t.hangTurn)q.multiply(t.hangTurn)
  q.premultiply(q2.setFromEuler(new T.Euler(t.sz,0,-t.sx)))
  t.root.quaternion.copy(q);t.root.position.copy(t.peg.at).sub(tmp.copy(t.hang).applyQuaternion(q));t.root.updateMatrixWorld(true)
  if(t.body){t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);phys.touch()}
 }
 function sway(t,dt,breeze){
  const len=t.hangLength??Math.max(.12,t.size*.55),w2=9.81/len,k=(t.sail??.25)/Math.max(.3,t.mass)
  const e=Math.abs(t.sx)+Math.abs(t.sz)+(Math.abs(t.svx)+Math.abs(t.svz))*.2
  if(e<.001&&breeze.power*k<.02)return
  const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n
  for(let i=0;i<n;i++){t.svx+=(-w2*Math.sin(t.sx)-.9*t.svx+breeze.x*k*6)*h;t.svz+=(-w2*Math.sin(t.sz)-.9*t.svz+breeze.z*k*6)*h;t.sx=clamp(t.sx+t.svx*h,-.9,.9);t.sz=clamp(t.sz+t.svz*h,-.9,.9)}
  drape(t);if(e>.1)shadow(t)
 }
 // keep: only this maker lets go of it. Its line in the store stays, and
 // whoever makes it anew finds it where it lay.
 function remove(id,keep){
  const t=things.get(id);if(!t)return
  // What lies on top of a heap is gone from the heap as well.
  if(!keep)t.heap?.leave?.(t)
  unload(t);if(t.aboard?.cargo)t.aboard.cargo=t.aboard.cargo.filter(c=>c.o!==t)
  if(held===t)held=null
  if(hover?.thing===t)hover=null
  if(grip?.thing===t)grip=null
  if(t.peg)t.peg.on=null
  if(briefs.includes(t))briefs.splice(briefs.indexOf(t),1)
  shadow(t)
  phys?.detach(t);t.root.removeFromParent();things.delete(id);all.splice(all.indexOf(t),1)
  const j=small.findIndex(a=>a.t===t);if(j>=0)small.splice(j,1)
  if(!keep)forget(id)
 }

 // ── Bodies ───────────────────────────────────────────────────────────
 function shape(R,t){
  if(t.shape instanceof Function)return t.shape(R,t)
  const b=t.box||new T.Box3().setFromObject(t.root),c=b.getCenter(V()),z=b.getSize(V())
  const put=d=>d.setTranslation(c.x,c.y,c.z)
  if(t.shape==='ball')return [put(R.ColliderDesc.ball(Math.max(z.x,z.y,z.z)/2))]
  if(t.shape==='box')return [put(R.ColliderDesc.cuboid(Math.max(.004,z.x/2),Math.max(.004,z.y/2),Math.max(.004,z.z/2)))]
  if(t.shape==='can')return [put(R.ColliderDesc.cylinder(Math.max(.004,z.y/2),Math.max(z.x,z.z)/2))]
  if(t.shape==='tub')t.well={x:c.x,z:c.z,low:b.min.y+(t.wall||.014),top:b.min.y+z.y*(t.brim??1),r:Math.max(z.x,z.z)/2-(t.wall||.014)*1.5}
  if(t.shape==='tub')return tub(R,Math.max(z.x,z.z)/2,z.y,t.wall||.014).map(d=>{const p=d.translation;return d.setTranslation(p.x+c.x,p.y+c.y,p.z+c.z)})
  return hollow(R,t,b,c,z)||hulls(R,t.root)
 }
 // Bowls, pans and baskets that nobody described: when the middle lies well
 // below a round rim, build a floor and ten staves, so that an apple can rest inside.
 function hollow(R,t,b,c,z){
  const r=Math.max(z.x,z.z)/2
  if(t.shape||r<.055||z.y<r*.22||Math.min(z.x,z.z)<r*1.84)return null
  const inv=t.root.matrixWorld.clone().invert(),rim=[0,0,0,0,0,0];let bed=-1,n=0
  t.root.traverse(k=>{
   if(!k.isMesh||k.isInstancedMesh||k.userData.trim)return
   const p=k.geometry.attributes.position;m.multiplyMatrices(inv,k.matrixWorld)
   for(let i=0;i<p.count;i++){
    tmp.fromBufferAttribute(p,i).applyMatrix4(m);const d=Math.hypot(tmp.x-c.x,tmp.z-c.z),y=(tmp.y-b.min.y)/z.y
    if(d<r*.4){bed=Math.max(bed,y);n++}
    const l=Math.min(5,Math.floor(y*6));rim[l]=Math.max(rim[l],d)
   }
  })
  if(!n||bed>.5||rim[5]<r*.7)return null
  const wall=Math.max(.008,r*.07),low=Math.max(rim[0],r*.3),y0=b.min.y,y1=b.max.y,floor=y0+Math.max(.006,bed*z.y)
  t.well={x:c.x,z:c.z,low:floor,top:y1,r:r-wall*1.5}
  const list=[R.ColliderDesc.cylinder((floor-y0)/2,low).setTranslation(c.x,(floor+y0)/2,c.z)]
  for(let i=0;i<10;i++){
   const pts=[]
   for(const a of [i-.52,i+.52])for(const [q,y] of [[low,y0],[low-wall,y0],[r,y1],[r-wall,y1]])pts.push(c.x+Math.sin(a*Math.PI/5)*q,y,c.z+Math.cos(a*Math.PI/5)*q)
   const d=R.ColliderDesc.convexHull(new Float32Array(pts));if(d)list.push(d)
  }
  return list
 }
 // A pail or basket needs a hollow to drop things into.
 function tub(R,r,h,wall){
  const list=[R.ColliderDesc.cylinder(wall/2,r*.94).setTranslation(0,-h/2+wall/2,0)]
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5
   list.push(R.ColliderDesc.cuboid(r*.34,h/2,wall/2).setTranslation(Math.sin(a)*(r-wall/2),0,Math.cos(a)*(r-wall/2)).setRotation(q.setFromAxisAngle(UP,a)))
  }
  return list
 }
 function hulls(R,root){
  const pts=[],inv=m.copy(root.matrixWorld).invert().clone()
  root.traverse(k=>{
   if(!k.isMesh||k.userData.trim)return
   const p=k.geometry.attributes.position,local=new T.Matrix4().multiplyMatrices(inv,k.matrixWorld),step=Math.max(1,Math.floor(p.count/900))
   for(let i=0;i<p.count;i+=step){tmp.fromBufferAttribute(p,i).applyMatrix4(local);pts.push(tmp.x,tmp.y,tmp.z)}
  })
  const hull=R.ColliderDesc.convexHull(new Float32Array(pts))
  if(hull)return [hull]
  const b=new T.Box3().setFromArray(pts),c=b.getCenter(V()),z=b.getSize(V())
  return [R.ColliderDesc.cuboid(Math.max(.003,z.x/2),Math.max(.003,z.y/2),Math.max(.003,z.z/2)).setTranslation(c.x,c.y,c.z)]
 }
 const LOOSE=groups(['loose'],['ground','loose','moving','foot','held']),MOVING=groups(['moving'],['loose','held']),HELD=groups(['held'],['ground','loose','moving']),NONE=groups(['held'],[])
 function skin(R,t){
  const isLoose=t.kind==='loose',[,friction,bounce]=materials[t.material]||materials.wood,descs=shape(R,t)
  for(const d of descs){
   d.setFriction(t.friction??friction).setRestitution(bounce).setCollisionGroups(isLoose?LOOSE:MOVING)
   if(isLoose){
    d.setMass(t.mass/descs.length).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(t.mass*26)
   }
  }
  return descs
 }
 function embody(t){
  const {R,world}=phys
  t.root.updateMatrixWorld(true)
  const p=t.root.getWorldPosition(V()),r=t.root.getWorldQuaternion(new T.Quaternion())
  const isLoose=t.kind==='loose'
  // Whatever already hangs is carried by its peg from the first step.
  const desc=(isLoose&&(t.by||site&&t.bed)?R.RigidBodyDesc.fixed():isLoose&&!t.peg?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(p.x,p.y,p.z).setRotation(r)
  if(isLoose)desc.setLinearDamping(.12).setAngularDamping(t.shape==='ball'?.9:t.shape==='can'||t.shape==='tub'?2.6:1.3).setCcdEnabled(true).setSleeping(true).setEnabled(false)
  const body=world.createRigidBody(desc),descs=skin(R,t)
  phys.attach(t,body,descs)
  if(!isLoose&&t.shown===false)body.setEnabled(false)
  if(isLoose)phys.loose.add(t)
  // Something heavy that was tipped until it met a wall leans there.
  const own=t.settled;t.settled=()=>{if(isLoose&&lump(t)&&!leant(t,t.root.position,t.root.quaternion))t.leans=slants(t.root.quaternion)&&phys.braced(t)?{p:t.root.position.clone(),q:t.root.quaternion.clone()}:null;store(t);shadow(t);own?.()}
 }
 async function wake(){
  if(loading)return;loading=true
  try{
   const R=await loadPhysics()
   phys=snow.phys=bodies(R,game,site?.limits);phys.survey();phys.hold(!!task)
   for(const t of all)embody(t)
   foot=phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-50,0))
   legs.c=phys.world.createCollider((site?R.ColliderDesc.cylinder((LEG.high-LEG.over)/2,LEG.r).setTranslation(0,(LEG.high+LEG.over)/2-.36,0).setSolverGroups(0):R.ColliderDesc.capsule(.16,.17).setFriction(.3)).setCollisionGroups(groups(['foot'],['loose'])),foot)
  }catch(e){console.warn('Handling is unavailable',e);phys=null;lame=true}
 }
 let foot=null,lame=false
 const drowsy=[],came=[]
 // ── Walking into things ──────────────────────────────────────────────
 // On the farm the foot was a body that nothing withstands. It trod slabs into
 // the ground, and only while the hands were full, for otherwise no step was
 // taken. With a site one steps over whatever is lower than a step. What is
 // higher is felt and pushed aside, level and no harder than a leg does it.
 const LEG={over:.12,high:.69,r:.17,push:160},legs={c:null,t:null,x:NaN,z:NaN,vx:0,vz:0,left:0},side=V(),blow=V()
 function walks(x,y,z,dt){
  const dx=x-legs.x,dz=z-legs.z,d=Math.hypot(dx,dz);legs.x=x;legs.z=z;legs.vx=legs.vz=0
  // Whoever sits down lifts the feet over the edge of the bed.
  if(walk.seat){foot.setTranslation(tmp.set(x,-50,z),false);return}
  foot.setTranslation(tmp.set(x,y+.36,z),false)
  // A leap is no stride.
  if(!(d>1e-5&&d<1)||!dt)return
  const k=Math.min(1/dt,3/d);legs.vx=dx*k;legs.vz=dz*k
  for(const o of phys.loose){const p=o.root.position,r=o.size+.2;if(Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r&&p.y>y-r&&p.y<y+LEG.high+r){phys.touch();break}}
 }
 const shove=(m,flipped)=>{
  if(!m.numContacts()||m.contactDist(0)>.004)return
  // Only a side of it is pushed. On its top one would be standing.
  m.normal(side);if(Math.abs(side.y)>.5)return
  side.setY(0).normalize();if(flipped)side.negate()
  const {body}=legs.t,v=body.linvel(),lack=legs.vx*side.x+legs.vz*side.z-v.x*side.x-v.z*side.z
  if(lack<=0)return
  const j=Math.min(lack*legs.t.mass,legs.left);legs.left-=j;if(j>0)body.applyImpulseAtPoint(blow.copy(side).multiplyScalar(j),side.multiplyScalar(LEG.r).add(foot.translation()).setY(body.worldCom().y),true)
 }
 // One slips past what leans on a wall, or every walk along it would end in noise.
 const meets=c=>{const t=phys.owners.get(c.handle);if(!t?.body||t.held||t.travel||t.settling||!t.body.isDynamic()||leant(t,t.root.position,t.root.quaternion))return;legs.t=t;phys.world.contactPair(legs.c,c,shove)}

 // ── Remembering ──────────────────────────────────────────────────────
 // The page with a site keeps no list of numbers here. There each thing has a
 // line in the store that says what it is, where, and what holds it.
 const row=o=>o&&(o.keep?.v!==undefined?[o.keep.v,o.keep.own]:[...o.at,...o.turn,o.keep,o.state==='fixed'?o.by:undefined])
 // Neither flat nor upright.
 const slants=({x,y,z,w})=>Math.max(Math.abs(x*y+w*z),Math.abs(.5-x*x-z*z),Math.abs(y*z-w*x))<.498
 // It leans as long as it has not slipped from where it was leant.
 const leant=(t,p,r)=>{const l=t.travel?.leans?{p:t.travel.to,q:t.travel.r}:t.leans;return !!l&&l.p.distanceTo(p)<.05&&Math.abs(l.q.dot(r))>.9986}
 function jot(t,parked){
  const own=t.keep?.()
  if(t.kind!=='loose'){t.root.getWorldPosition(tmp);t.root.getWorldQuaternion(q);return site.store.put(t.id,{kind:t.sort||t.kind,at:tmp.toArray(),turn:q.toArray(),state:'fixed',by:t.by||'hinge',on:undefined,keep:{v:round(t.spins?t.value%(2*Math.PI):t.value),own}})}
  const {p,q:r}=snow.bare(t,parked),by=t.peg?.id||t.by,held=!parked&&(t.held||t.carried),on=!held&&!by&&phys?.cast(t.box.getCenter(V()).applyQuaternion(r).add(p),V(0,-1,0),t.size+.05,{skip:t})?.thing
  site.store.put(t.id,{kind:t.sort||t.material,at:p.toArray(),turn:r.toArray(),state:held?'held':by?'fixed':leant(t,p,r)?'leaning':'lying',held:held?site.by||1:null,by,on:on?.kind==='loose'&&!on.brief?on.id:undefined,keep:own})
 }
 function store(t,parked){
  if(t.brief||t.gone!=null||t.heap)return
  if(site)return jot(t,parked)
  const at=memory()
  if(t.kind==='loose'){
   const {p,q:r}=snow.bare(t,parked)
   at[t.id]=[...p.toArray(),...r.toArray()].map(round)
  }else if(t.kind==='axis')at[t.id]=[round(t.spins?t.value%(2*Math.PI):t.value)]
  const extra=t.keep?.()
  if(extra!==undefined)(at[t.id]??=[0])[t.kind==='loose'?7:1]=extra
  if(t.peg){at[t.id][7]??=0;at[t.id][8]=t.peg.id}
  dirty=true;saveIn=.8
 }
 // Closing the page mid-roll keeps things where they were seen last.
 const settle=()=>{
  for(const t of phys?.awake||[])if(!t.carried&&!t.travel)store(t)
  for(const t of all){
   if(t.kind==='axis'&&(t.moving||grip?.thing===t))store(t)
   else if(t.travel||t===held||site&&t.held)lodge(t)
   t.parked=false
  }
  dirty=false
 }
 // Something still in the hand is found again on the ground at your feet.
 function lodge(t){
  if(t.brief||!phys)return
  const along=(p,r)=>{for(const c of t.riders||[]){new T.Matrix4().compose(p,r,ONE).multiply(new T.Matrix4().compose(c.p,c.q,ONE)).decompose(tmp,q,tmp2);park(c.t,tmp,q)}}
  if(t.travel){along(t.travel.to,t.travel.r);park(t,t.travel.to,t.travel.r);if(t.travel.peg&&!site)memory()[t.id][8]=t.travel.peg.id;return}
  const spot=feet(t)
  if(!spot){along(t.root.position,t.root.quaternion);return store(t)}
  park(t,spot.p,spot.r);along(spot.p,spot.r)
  for(const c of t.cargo||[]){new T.Matrix4().compose(spot.p,spot.r,ONE).multiply(c.m).decompose(tmp,q,tmp2);park(c.o,tmp,q)}
 }
 // Before one's own feet, or as near to that as it fits.
 function feet(t){
  camera.getWorldPosition(eye);const at=clearStart(t),hit=phys.cast(at.clone().setY(Math.min(at.y+.2,eye.y)),V(0,-1,0),3,{skip:t}),spot=hit&&rest.spot(t,hit,walk.data.yaw+(t.face??t.turned??0))
  return site&&hit&&(!spot||spot.crowd)?beside(t,hit)||spot:spot
 }
 // Remember a thing where it will be, not where it is.
 function park(t,at,turned){const {position:p,quaternion:r}=t.root,a=p.clone(),b=r.clone();p.copy(at);r.copy(turned);if(!t.brief)store(t,t.parked=true);p.copy(a);r.copy(b)}
 function recall(t,quiet){
  let kept=known(t.id)
  if(t.kind==='loose'){
   if(kept?.length===1){
    if(s.day-kept[0]<(t.returns??1)){t.gone=kept[0];t.shown=false;t.root.visible=false;return}
    delete s.things[t.id];kept=null
   }
   if(t.gone!=null)t.gone=null,t.shown=null,t.fresh?.()
   unhang(t)
   if(kept){t.root.position.fromArray(kept);t.root.quaternion.fromArray(kept,3).normalize();if(site){afoot(t);t.leans=site.store.thing(t.id).state==='leaning'?{p:t.root.position.clone(),q:t.root.quaternion.clone()}:null}}
   else{t.root.position.copy(t.home.p);t.root.quaternion.copy(t.home.q)}
   snow.read(t,kept)
   t.root.updateMatrixWorld(true)
   if(t.body){t.body.setTranslation(t.root.position,false);t.body.setRotation(t.root.quaternion,false);t.body.setLinvel({x:0,y:0,z:0},false);t.body.setAngvel({x:0,y:0,z:0},false);phys.seat(t)}
   t.was=null
   const q=kept?pegs.find(q=>q.id===kept[8]):!kept&&t.startPeg
   if(q&&!q.on&&t.hang)hang(t,q)
   else if(site&&kept?.[8])fix(t,kept[8],true)
  }else if(t.kind==='axis'){t.value=kept?kept[0]:t.home;t.v=0;if(t.falls)t.latched=ajar(t)<1e-6;t.pose(t.value);t.changed?.(t.value,true)}
  t.restore?.(kept?.[t.kind==='loose'?7:1])
  if(!quiet)shadow(t)
 }
 // The store knows no shapes. What was in a hand when the page went away it
 // puts on the floor by its origin, turned as it was carried. So it is laid
 // there once more, as a hand would do it.
 function afoot(t){
  const {x,y,z}=t.root.position,floor=site.standing(x,y,z,.01);t.put=null
  if(site.store.thing(t.id).state!=='lying'||Math.abs(y-floor.y)>.0011)return
  tmp.copy(UP);if(floor.id==='ground'){const n=[0,1,0];site.lean(x,z,n);tmp.fromArray(n)}
  if(low(t,t.root.quaternion).y<-.004||tmp.dot(tmp2.copy(UP).applyQuaternion(t.root.quaternion))<.997)t.put={x,y,z,yaw:heading(t)}
 }
 const heading=t=>{tmp2.set(0,0,1).applyQuaternion(t.root.quaternion);return Math.hypot(tmp2.x,tmp2.z)>.2?Math.atan2(tmp2.x,tmp2.z):0}
 // Set down by a script the way a hand does it: on what lies below this point
 // and along its slope. Where the ground is not filed yet, that waits for it.
 // quiet: nobody has touched it yet, so nothing is written down. wall: the way
 // [x,z] out of a wall it is to lean on, which is looked for from this point.
 function put(t,{x,y,z},yaw=0,{quiet=false,wall=null}={}){
  if(t.held)release(t,STILL,STILL)
  // A lent piece was held by nothing but its old place.
  t.loosen?.()
  unhang(t);t.travel=null;t.leans=null;t.put={x,y,z,yaw,quiet,wall};if(!wall)t.root.position.set(x,y-low(t,t.root.quaternion).y+.002,z);t.root.updateMatrixWorld(true)
  if(t.body){t.body.setEnabled(false);t.body.setTranslation(t.root.position,false);phys.awake.delete(t)}
  if(!quiet)store(t);return t
 }
 // Inside a heap or a pipe the ground looks free as well. There the lid is the
 // same skin from below and from above, while a table is as thick as its board.
 // The answer is the hit on top of it.
 function shut(p,t){
  const lid=phys.cast(tmp.copy(p).setY(p.y+.004),UP,1.5,{skip:t});if(!lid)return null
  const top=phys.cast(tmp.copy(lid.point).setY(lid.point.y+.3),DOWN,.31,{skip:t});return top&&Math.abs(top.point.y-lid.point.y)<.003?top:null
 }
 function lay(t){
  const {x,y,z,yaw,quiet,wall:out}=t.put;t.put=null;eye.set(x,y+1.6,z)
  let hit=null,spot=null
  // Not every stone of a floor holds the foot of a pole, but one beside it does.
  if(out)for(const by of [0,.07,-.07,.15,-.15,.24,-.24]){
   const h=phys.cast(tmp.set(x+out[0]*.5-out[1]*by,y+.5,z+out[1]*.5+out[0]*by),tmp2.set(-out[0],0,-out[1]),1.3,{skip:t}),s=h&&Math.abs(h.normal.y)<.34&&rest.against(t,h,yaw)
   if(s?.leans){spot=s;t.leans={p:s.p.clone(),q:s.r.clone()};break}
  }
  for(const up of [.3,.06])if(!spot){
   const h=phys.cast(tmp.set(x,y+up,z),DOWN,3+up,{skip:t});if(!h)continue
   hit=h;const top=shut(h.point,t);spot=rest.spot(t,top||h,yaw);if(top)hit=top
  }
  // On a peg or against a wall there is no room, but there is beside it.
  if(hit&&(!spot||spot.crowd)){eye.setY(Math.max(eye.y,hit.point.y+1));spot=beside(t,{point:tmp3.copy(hit.point).setY(Math.min(hit.point.y,y+.06))})||spot}
  // Nothing under it for three metres: it goes back to where it came from.
  if(spot){t.root.position.copy(spot.p);t.root.quaternion.copy(spot.r)}
  else if(hit){t.root.quaternion.setFromAxisAngle(UP,yaw);t.root.position.copy(hit.point).setY(hit.point.y-low(t,t.root.quaternion).y+.004)}
  else{t.root.position.copy(t.home.p);t.root.quaternion.copy(t.home.q)}
  t.root.updateMatrixWorld(true);t.body.setTranslation(t.root.position,false);t.body.setRotation(t.root.quaternion,false);t.body.setLinvel(STILL,false);t.body.setAngvel(STILL,false);t.was=null
  phys.touch();if(!quiet)store(t);shadow(t)
 }
 // Called after the game applies a new day, a finished repair or a reset.
 function sync(){
  if(!site&&book!==s.things){book=s.things;for(const t of all)recall(t,true)}
  for(const t of all)if(t.gone!=null)recall(t,true)
  for(const t of all){
   const here=present(t)
   if(here===t.shown)continue
   t.shown=here;t.root.visible=here&&!t.aside
   if(!here&&held===t){unuse();release(t);forget(t.id);dirty=true;recall(t,true)}
   if(t.kind==='loose'&&t.body&&!here){t.body.setEnabled(false);phys.awake.delete(t)}
   // A lid that is not there must not stop a hand or a stone.
   if(t.kind!=='loose'&&t.body){t.body.setEnabled(here);phys.touch()}
  }
  // The snow of the day lies under everything, and only then is the ground
  // filed that it all stands on.
  if(snow.settle(white())){phys?.flood();for(const t of all)if(t.kind==='cloth')t.stir?.()}
  phys?.survey()
  phys?.stale()
  shadow()
 }

 // ── Aiming ───────────────────────────────────────────────────────────
 function sight(x,y,out=dir){
  view.set(x/innerWidth*2-1,1-y/innerHeight*2)
  camera.getWorldPosition(eye)
  return out.set(view.x,view.y,.5).unproject(camera).sub(eye).normalize()
 }
 function screen(p){tmp2.copy(p).project(camera);return [(tmp2.x+1)*innerWidth/2,(1-tmp2.y)*innerHeight/2,tmp2.z<1]}
 const marks={over:null},aimPoint=V()
 // While looking, keep the ray in a pair of reusable records. A click,
 // drag or placement search always gets its own snapshot.
 // The frame borrows two hit records. Once a consumer observes one,
 // the consumer can keep it through pickup, release and all later frames.
 const previewRay={skip:null,into:{point:V(),normal:V(),distance:0,thing:null,surface:null,centre:false,straight:null,
  source:null,find:null,get mesh(){const p=this.point;return this.source?this.find(this.source,p.x,p.y,p.z)?.mesh:undefined}}}
 let published=null
 const forgiven={point:V(),normal:UP.clone(),distance:0,thing:null,surface:null,centre:false,straight:null}
 function look(passive=false){
  if(!phys)return null
  // Turning the head from the keyboard aims with the middle of the view.
  for(const k of walk.keys)if(/^Arrow|^Key[ZX]$/.test(k)){pointer.keyed=elapsed;break}
  const centre=pointer.centre=!pointer.inside||pointer.keyed>pointer.fresh||elapsed-pointer.fresh>2.4&&walk.moving
  // The small mark of a task lies in front of what is behind it.
  if(!held&&!grip&&marks.over?.(centre?innerWidth/2:pointer.x,centre?innerHeight/2:pointer.y,centre))return null
  sight(centre?innerWidth/2:pointer.x,centre?innerHeight/2:pointer.y)
  if(passive)previewRay.skip=held
  const straight=phys.cast(eye,dir,REACH+.8,passive?previewRay:{skip:held})
  if(passive)previewRay.skip=null
  let hit=straight
  // Forgive a near miss on something small, but never through a wall.
  if(!hit?.thing||hit.thing.kind==='axis'&&hit.thing.big){
   const margin=pointer.type==='touch'?.085:.05,maxPad=.12
   const limit=hit?Math.min(REACH,hit.distance+.12):REACH
   let best=null,score=margin,depth=0
   for(let i=0;i<small.length;i++){
    const pick=small[i],t=pick.t
    if(!t.shown||t===held||t.aboard||t.riding)continue
    const root=pick.root
    const c=pick.loose||root.parent===scene&&root.matrixAutoUpdate?tmp3.copy(root.position):root.getWorldPosition(tmp3)
    if(pick.c){
     // Before rotating the centre, reject roots too far from the ray for
     // any orientation to hit. The centre can move by at most its radius
     // from the root, even on a long tool whose origin is at one end.
     const radius=pick.r
     const x=c.x-eye.x,y=c.y-eye.y,z=c.z-eye.z,d=x*dir.x+y*dir.y+z*dir.z
     if(d+radius<.15||d-radius>limit)continue
     const reach=radius+maxPad+margin
     if(x*x+y*y+z*z-d*d>reach*reach)continue
     c.add(tmp2.copy(pick.c).applyQuaternion(pick.root.quaternion))
    }
    // A mark on the boards overhead is not reached from the room below. A slab
    // of the roof is.
    if(site&&t.kind==='press'&&!walk.data.level&&hit&&hit.normal.y<-.6&&c.y>hit.point.y+.03)continue
    const along=tmp2.copy(c).sub(eye).dot(dir)
    if(along<.15||along>limit)continue
    const off=c.distanceTo(tmp2.copy(eye).addScaledVector(dir,along))-Math.min(maxPad,(t.size||.1)*.4)
    if(off<score){score=off;best=t;depth=along;aimPoint.copy(c)}
   }
   if(best){
    if(passive){hit=forgiven;hit.point.copy(aimPoint);hit.normal.copy(UP);hit.distance=depth;hit.thing=best;hit.surface=best.material}
    else hit={thing:best,distance:depth,point:aimPoint.clone(),normal:UP.clone(),surface:best.material}
   }
  }
  // Looking downhill over a large load, the ground seen past the rim
  // can lie beyond reach. Offer the visible ground on this side of it.
  // Keep the same support for a preview and for a tap. Never reach
  // through a wall, a threshold or another object.
  if(site&&held?.grip==='two'&&dir.y<-.34&&(!hit||hit.distance>REACH&&!hit.thing&&hit.normal.y>.58)){
   const depth=1.16/Math.max(.1,Math.hypot(dir.x,dir.z))
   spy.copy(eye).addScaledVector(dir,depth).setY(eye.y-.17)
   const base=phys.cast(spy,DOWN,REACH,{skip:held})
   if(base&&!base.thing&&base.normal.y>.62){
    const reach=line.copy(base.point).sub(eye).length()
    if(reach<=REACH&&reach>1&&!phys.cast(eye,line.divideScalar(reach),reach-.035,{skip:held})){
     base.distance=reach;hit=base
    }
   }
  }
  if(hit){hit.centre=centre;hit.straight=straight}
  if(hit?.thing&&(hit.distance>hit.thing.reach||!hit.thing.shown||hit.thing.when&&!hit.thing.when(s)))hit={...snapshot(hit),thing:null}
  return hit
 }

 // ── Taking hold ──────────────────────────────────────────────────────
 const lump=t=>!!site&&t.mass>heavy.from&&!t.two
 function take(t){
  if(lump(t))return false
  if(held)setDown()
  unhang(t)
  held=t;t.held=true;t.carried=true;t.yaw=0;t.lag=null;t.travel=null;t.mid=false;t.leans=t.put=null
  load(t)
  t.body.setEnabled(true);t.body.setGravityScale(0,true);t.body.setLinvel(STILL,false);t.body.setAngvel(STILL,false)
  for(const c of t.colliders)c.setCollisionGroups(NONE)
  phys.awake.add(t)
  t.root.traverse(o=>{if(o.isMesh){o.userData.cast??=o.castShadow;o.castShadow=false}})
  // It stays where it is until the hand has closed on it.
  t.fetch={age:0,time:limbs?.reachTime(t)??0}
  const ride=limbs?.taking(t,riding)
  if(ride&&fitted.has(t)){
   // While reaching for a bail it still points the way it hangs.
   ride.q.copy(t.root.quaternion);frameGrip(t,ride)
  }
  t.taken?.();if(site&&!t.brief)store(t)
  emit('take',t)
  // In the hand it throws none.
  shadow(t);t.darkAt=null;return true
 }
 const STILL={x:0,y:0,z:0}
 let limbs=null,riding=false
 function release(t,v,w){
  t.held=false;t.carried=false
  if(t.byHand){t.byHand=false;t.body.setEnabled(true);phys.touch()}
  t.body.setGravityScale(1,true)
  for(const c of t.colliders)c.setCollisionGroups(LOOSE)
  if(v)t.body.setLinvel(v,true)
  if(w)t.body.setAngvel(w,true)
  t.root.traverse(o=>{if(o.isMesh&&o.userData.cast!==undefined)o.castShadow=o.userData.cast})
  // What is laid down may sleep at once. The sun has to hear of it all the same.
  if(site)shadow(t)
  t.sunk=0
  phys.awake.add(t);t.freed?.()
  unload(t,v)
  if(held===t)held=null
 }
 // Apples in a bowl and kindling in a basket come along when it is lifted.
 const ONE=V(1,1,1),NOTHING=[],extent=new T.Box3(),rel=new T.Matrix4()
 function load(t){
  const w=t.well;t.cargo=null
  if(!w)return
  t.root.updateMatrixWorld(true);m.copy(t.root.matrixWorld).invert()
  const above=[]
  for(const o of phys.loose){
   if(o===t||!o.shown||o.held||o.peg||o.travel||o.aboard||o.mass>t.mass*3+1||o.root.position.distanceToSquared(t.root.position)>1.2)continue
   o.box.getCenter(tmp).applyMatrix4(o.root.matrixWorld).applyMatrix4(m)
   if(Math.hypot(tmp.x-w.x,tmp.z-w.z)>w.r*1.05||tmp.y<w.low-.02||tmp.y>w.top+(w.top-w.low)*.9+o.size*.6)continue
   const b=extent.copy(o.box).applyMatrix4(rel.multiplyMatrices(m,o.root.matrixWorld));above.push({o,low:b.min.y,top:b.max.y,m:rel.clone()})
  }
  // In it, on its rim, or piled on something that is. A basin on a shelf over
  // the jug has nothing to do with the jug.
  above.sort((a,b)=>a.low-b.low);let reach=w.top
  for(const c of above){
   if(c.low>reach+.015)break
   reach=Math.max(reach,c.top);c.o.aboard=t;c.o.body.setEnabled(false);phys.awake.delete(c.o);(t.cargo??=[]).push({o:c.o,m:c.m})
  }
 }
 function bear(t){
  if(!t.cargo)return
  // Tipped up, everything falls out.
  if(tmp.copy(UP).applyQuaternion(t.root.quaternion).y<.45)return unload(t,STILL)
  for(const {o,m:rel} of t.cargo){m.multiplyMatrices(t.root.matrixWorld,rel).decompose(o.root.position,o.root.quaternion,tmp);o.root.updateMatrixWorld(true)}
 }
 function unload(t,v=STILL){
  for(const {o} of t.cargo||[]){
   o.aboard=null;if(!o.body)continue
   o.body.setEnabled(true);o.body.setTranslation(o.root.position,true);o.body.setRotation(o.root.quaternion,true);o.body.setLinvel(v,true);o.body.setAngvel(STILL,true)
   o.was=null;phys.awake.add(o)
  }
  t.cargo=null
 }
 // Where it does not fit, the nearest free place around the pointer does:
 // first on the same board, then on whatever stands a little higher or lower.
 // Only what the eye can see counts, so nothing goes behind a door.
 const around=[.07,.13,.2,.28,.36].flatMap((r,j)=>[...Array(8)].map((_,i)=>[Math.sin((i+j%2/2)*Math.PI/4)*r,Math.cos((i+j%2/2)*Math.PI/4)*r])),DOWN=V(0,-1,0),spy=V(),line=V()
 // at remembers how far it got, so a frame spends two milliseconds on it.
 function beside(t,hit,at={k:0,n:0},ms=1e3){
  const start=performance.now(),yaw=Math.atan2(eye.x-hit.point.x,eye.z-hit.point.z)+(t.yaw||0)+(t.face??t.turned??0),{x,y,z}=hit.point
  for(;at.k<around.length*2&&at.n<14;){
   if(performance.now()-start>ms)return null
   const [a,b]=around[at.k>>1],up=at.k++&1?.42:.05,h=phys.cast(spy.set(x+a,y+up,z+b),DOWN,up+.3,{skip:t})
   if(!h||h.distance<.004||h.normal.y<.8||h.thing?.alive)continue
   const d=line.copy(h.point).setY(h.point.y+.03).sub(eye).length(),seen=phys.cast(eye,line.divideScalar(d),d,{skip:t})
   if(d>REACH||seen&&seen.distance<d-.05)continue
   const s=rest.spot(t,h,yaw)
   if(s&&!s.crowd&&!s.on?.alive&&!hidden(t,s)&&s.point.distanceTo(hit.point)<.5)return s
   at.n++
  }
  return null
 }
 // Find the spot under the pointer and stand the object on its base there.
 // how: as for a wall below.
 const same=(t,hit)=>shown?.t===t&&shown.hit===!!hit&&(!hit||shown.at.distanceToSquared(hit.point)<4e-6)&&shown.yaw===t.yaw&&shown.turned===t.turned
 function landing(t,hit,how){
  // What was held out until the hand opened is laid as it was shown.
  if(!how&&shown?.sure&&same(t,hit))return shown.spot
  if(t.hang){
   let best=null,far=.2
   for(const g of pegs){
    if(g.on||g.when&&!g.when(s)||g.takes&&!g.takes(t))continue
    const along=clamp(tmp.copy(g.at).sub(eye).dot(dir),.2,REACH),ray=g.at.distanceTo(tmp.copy(eye).addScaledVector(dir,along)),d=hit?Math.min(g.at.distanceTo(hit.point),ray):ray
    if(d<Math.max(far,g.r)&&(!hit||along<=hit.distance+.3)){far=d;best=g}
   }
   if(best){
    const r=new T.Quaternion().setFromAxisAngle(UP,best.yaw+(t.face||0));if(t.hangTurn)r.multiply(t.hangTurn)
    return {p:best.at.clone().sub(t.hang.clone().applyQuaternion(r)),r,surface:best.material||'wood',peg:best}
   }
  }
  if(!hit||hit.distance>REACH||hit.thing?.alive)return null
  if(hit.normal.y<.34){
   // The front of a table or shelf stands for the board just above it.
   const lip=phys.cast(tmp.copy(hit.point).addScaledVector(hit.normal,-.035).setY(hit.point.y+.2),V(0,-1,0),.21,{skip:t})
   // A batten within a door is no shelf: there is no way in above it.
   const closed=site&&lip&&phys.cast(tmp.copy(hit.point).addScaledVector(hit.normal,.01).setY(lip.point.y+.015),tmp2.copy(hit.normal).negate(),.045,{skip:t})
   if(lip&&lip.normal.y>.6&&lip.distance>.01&&lip.thing?.kind!=='axis'&&!closed)hit=lip
  }
  const flat=hit.normal.y
  if(flat<.34&&(site||!t.lean))return site&&flat>-.5?wall(t,hit,how):null
  const yaw=Math.atan2(eye.x-hit.point.x,eye.z-hit.point.z)+(t.yaw||0)+(t.face??t.turned??0)
  const r=new T.Quaternion().setFromAxisAngle(UP,yaw)
  if(t.upright)r.multiply(t.upright)
  if(t.lean&&flat<.34){
   // Prop it on the wall with its foot a little way out.
   const n=hit.normal.clone().setY(0).normalize(),foot=phys.cast(hit.point.clone().addScaledVector(n,.24).setY(hit.point.y+.05),V(0,-1,0),2.6,{skip:t})
   if(!foot)return null
   r.setFromAxisAngle(UP,Math.atan2(n.x,n.z)).multiply(q2.setFromAxisAngle(V(1,0,0),-.17))
   return {p:foot.point.clone().sub(low(t,r)).addScaledVector(UP,.006),r,surface:foot.surface,on:foot.thing}
  }
  const at=hit.thing?.well&&rest.into(t,hit,r)||rest.spot(t,hit,yaw)
  return at&&(at.on?.alive||at.crowd>.04||hidden(t,at))?null:at
 }
 // Moved along step by step it can end behind a thin panel, in the shut back of
 // a car, where no hand finds it again.
 function hidden(t,s){
  if(!site)return false
  const d=line.copy(s.point).setY(s.point.y+(/turf|gravel|snow/.test(s.surface)?.12:.03)).sub(eye).length(),seen=phys.cast(eye,line.divideScalar(d),d,{skip:t})
  return !!seen&&seen.distance<d-.05
 }
 // Against a wall it leans. What is too squat for that stands at its foot.
 function wall(t,hit,how){
  const s=rest.against(t,hit,t.yaw||0,how);if(s||how&&!how.done)return s
  // A broom does not stand there by itself. It is laid along the wall.
  const n=V().copy(hit.normal).setY(0).normalize(),z=t.box.getSize(V()),flat=!!t.lean,foot=phys.cast(n.clone().multiplyScalar((flat?Math.min(z.x,z.z):Math.max(z.x,z.z))/2+(flat?.12:.03)).add(hit.point),DOWN,2.6,{skip:t})
  if(!foot||foot.normal.y<.34||foot.thing?.alive||foot.point.distanceTo(eye)>REACH+.6)return null
  const at=rest.spot(t,foot,Math.atan2(n.x,n.z)+(flat?Math.PI/2:(t.yaw||0)+(t.face??t.turned??0)),flat);return at&&(at.on?.alive||at.crowd>.04)?null:at
 }
 // The preview keeps its last answer while the pointer and the feet are still.
 let shown=null
 function preview(ghost=true){
  const t=held,hit=hover
  if(!t||t.fetch||t.travel||t.pouring||ghost&&(grip?.mode==='hand'&&performance.now()-grip.start>270||walk.data.vx**2+walk.data.vz**2>.04)||hit?.thing?.accepts?.(t,hit)){shown=null;return null}
  if(same(t,hit)){
   // The look around waits until the pointer rests, and so does the trial
   // whether it would stay there. Until then it is shown where it might.
   if(shown.how.asked&&!shown.sure){
    if(elapsed-pointer.fresh>.07){if(shown.how.quick)shown.how={ms:3};const s=landing(t,hit,shown.how);if(shown.how.done){shown.spot=s;shown.sure=true}}
   }else if((!shown.spot||shown.spot.crowd)&&hit&&hit.distance<=REACH&&!bump&&elapsed-pointer.fresh>.07)shown.spot=beside(t,hit,shown.seek,2)||shown.spot
   return shown.spot
  }
  shown={t,seek:{k:0,n:0},hit:!!hit,at:hit?hit.point.clone():V(),yaw:t.yaw,turned:t.turned,how:{quick:true}}
  const start=hit&&{...hit,normal:hit.normal.clone(),point:shown.at}
  shown.spot=landing(t,start,shown.how)
  return shown.spot
 }
 // Lowest corner below the origin once turned.
 function low(t,r){
  let y=Infinity;const b=t.box
  for(let i=0;i<8;i++){tmp.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyQuaternion(r);y=Math.min(y,tmp.y)}
  const c=b.getCenter(V()).applyQuaternion(r)
  return V(c.x,y,c.z)
 }
 function setDown(hit=false,sure=false){
  const t=held;if(!t)return false
  const near=hit&&hit.distance<=REACH;let spot=hit!==false&&landing(t,hit)
  if(near&&(!spot||spot.crowd))spot=beside(t,hit)||spot
  // Too low, too narrow or too full, and nothing free beside it.
  // The key and the button that only put down let go of it at a wall. Here it
  // is laid before one's feet, and so is what takes both arms: nobody looks
  // for a place on the frame of a window with a crate before the chest.
  const drops=!!near&&!hit.thing?.alive&&(sure||site&&t.grip==='two')
  if(!spot&&near&&!(drops&&(site||hit.normal.y<=.6))){touchOn(t,hit);return false}
  // Nothing in reach. Where letting go never throws, the thing stays in the
  // hand, or is laid before one's feet when the hand is needed.
  if(site&&!spot){if(hit!==false&&!sure&&!drops)return false;spot=feet(t)}
  unuse();t.fetch=null
  if(spot){send(t,spot);return true}
  // Let it go in front, softly.
  const start=clearStart(t);t.root.position.copy(start);t.body.setTranslation(start,true)
  if(site)release(t,STILL,STILL)
  else{sight(innerWidth/2,innerHeight/2);limbs?.thrown(t,dir);release(t,{x:dir.x*1.1,y:.5,z:dir.z*1.1})}
  return true
 }
 function send(t,spot){
  if(held===t)held=null
  t.carried=false;limbs?.placing(t)
  t.travel={from:t.root.position.clone(),q:t.root.quaternion.clone(),to:spot.p,r:spot.r,surface:spot.surface,on:spot.on,peg:spot.peg,bed:spot.bed,leans:spot.leans,age:0,time:clamp(t.root.position.distanceTo(spot.p)*.24,.16,.34)*(1+strain(t)*.04)}
 }
 // ── Held out, flicked, let go ────────────────────────────────────────
 // While the press lasts, the thing waits a finger's breadth before the place
 // it points at, and goes along with the pointer. Opening the hand lays it there.
 const out={t:null,k:0,p:V(),q:new T.Quaternion()}
 function holdOut(t,dt){
  const g=grip?.mode==='hand'&&!grip.strokes&&grip;if(g&&performance.now()-g.start>REST)g.out=true
  if(out.t!==t){out.t=t;out.k=0}
  const spot=g?.out?preview(false):null
  if(spot){
   if(out.k<.01){out.p.copy(t.root.position);out.q.copy(t.root.quaternion)}
   const f=1-Math.exp(-dt*14);out.p.lerp(tmp.copy(spot.p).addScaledVector(spot.normal||UP,.012),f);out.q.slerp(spot.r,f)
  }
  out.k=lerp(out.k,spot?1:0,1-Math.exp(-dt*9));if(!spot&&out.k<.01){out.k=0;return}
  t.root.position.lerp(out.p,out.k);t.root.quaternion.slerp(out.q,out.k);t.root.updateMatrixWorld(true)
 }
 const time=e=>e.timeStamp||performance.now()
 // Where the pointer has been lately, by the clock of its own events.
 function trace(g,e){const l=g.trace??=[];l.push([e.clientX,e.clientY,time(e)]);while(l.length>2&&l[1][2]<time(e)-flicks.over)l.shift()}
 // Heights of the screen a second over the last moment. A pointer that rests
 // sends nothing, so a gap between two events is a rest and no slow move.
 function speed(g,e){
  const now=time(e),from=now-flicks.over,l=g.trace||[];let a=l[0],b=null
  for(const p of l)if(p[2]<=from)a=p;else{b=p;break}
  if(!a)return 0
  let [x,y,t]=a;if(b&&b!==a&&t<from&&b[2]-t<50){const k=(from-t)/(b[2]-t);x+=(b[0]-x)*k;y+=(b[1]-y)*k}
  return Math.hypot(e.clientX-x,e.clientY-y)/innerHeight*1e3/flicks.over
 }
 const weight=t=>{let n=t.mass;for(const c of t.cargo||NOTHING)n+=c.o.mass;return n},light=t=>weight(t)<=flicks.mass&&t.size<=flicks.size
 // What the arms feel of it, in kilograms. On the farm they felt nothing.
 const strain=t=>site?Math.min(heavy.from,weight(t)):0
 const sag=t=>Math.min(.05,strain(t)*.002)
 // The grip solver keeps the palms in the picture, overriding the height
 // of a heavy tray. Settle the load after that fit, before reaching out.
 // The fingers, cargo and physical body then follow the same translation.
 const armDown=V()
 function settleLoad(t,dt,cock){
  const ride=t.ride
  if(!site||!ride)return
  const kind=ride.f.kind
  // The shared spring already lowers ordinary one-handed grips. An
  // explicit anchor or a two-hand pose does not get that allowance.
  const own=t.hand||kind==='tray'||kind==='two'||(t.hold&&kind!=='write'&&kind!=='open')
  const extra=Math.max(0,sag(t)-(own?0:Math.min(.05,t.mass*.012)))
  const drop=ride.drop||0
  ride.drop=drop+(extra-drop)*(1-Math.exp(-dt*9))
  // A sip and the lip of a pouring pot have exact targets of their own.
  const dy=ride.drop*(1-ride.sup)*(1-ride.over)*(1-cock)*ride.pull
  const hanging=ride.pull<.999&&kind==='bail'&&fitted.has(t)
  if(dy>0||hanging){
   t.root.position.addScaledVector(armDown.setFromMatrixColumn(camera.matrixWorld,1),-dy)
   if(hanging)clear(t,t.root.position,true)
   t.lag?.copy(t.root.position)
   t.root.updateMatrixWorld(true)
  }
 }
 // A swipe over the thing in the hand moves the thing. Beside it, it turns the head.
 function onHand(e){
  const [u,v,front]=screen(held.box.getCenter(V()).applyMatrix4(held.root.matrixWorld)),px=innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(.3,held.root.position.distanceTo(eye)))
  return front&&Math.hypot(u-e.clientX,v-e.clientY)<clamp(held.size*.45*px,40,innerHeight*.17)
 }
 // The hand opens. True when that was all there was to do.
 function open(g,e){
  const v=speed(g,e);if(v<=flicks.speed||!light(held))return false
  toss(clamp((v-flicks.speed)/3+.12,.12,1));return true
 }
 // What was dragged is laid where the pointer is, or straight below. What only
 // one end was raised of goes down by its own weight.
 function letGo(t,hit){
  if(lump(t))return release(t)
  let spot=hit&&hit.distance<=REACH?landing(t,hit):null
  if(hit&&hit.distance<=REACH&&(!spot||spot.crowd))spot=beside(t,hit)||spot
  if(!spot){const below=phys.cast(t.box.getCenter(V()).applyMatrix4(t.root.matrixWorld),DOWN,4,{skip:t});spot=below&&rest.spot(t,below,heading(t))}
  if(spot)send(t,spot);else release(t,STILL,STILL)
 }
 // Brought to the place that will not have it, it touches there and comes
 // back to the side. Nobody has to guess whether the click was heard.
 let bump=null
 function touchOn(t,hit){
  if(bump?.t===t||t.fetch)return
  const c=t.box.getCenter(V()).applyQuaternion(t.root.quaternion).add(t.root.position),z=t.box.getSize(V()),small=Math.min(z.x,z.y,z.z)/2
  const way=V().copy(hit.point).addScaledVector(hit.normal,Math.abs(hit.normal.y)>.6?z.y/2:Math.min(z.x,z.z)/2).sub(eye),arm=c.distanceTo(eye)
  // Never closer to the face than it is carried.
  if(way.length()<arm)way.setLength(arm)
  way.add(eye).sub(c);const far=way.length();way.divideScalar(far||1)
  const free=hit.thing?.alive?far*.45:Math.min(far,phys.sweep(c,way,far,clamp(small,.02,.14),t)??far)
  bump={t,to:t.root.position.clone().addScaledVector(way,free),age:0,time:clamp(.13+free*.13,.16,.36),at:hit.point.clone(),surface:hit.surface,alive:hit.thing?.alive}
 }
 function touching(t,dt){
  const b=bump;if(b.t!==t){bump=null;return}
  b.age+=dt;const u=b.age/b.time
  if(u>=1&&!b.done){b.done=true;if(!b.alive)knock(t.material,b.surface,.42,t.size,pan(b.at),near(b.at));if(t.vessel)t.vessel.wave=Math.max(t.vessel.wave||0,.6)}
  const k=u<1?u*u*(2.2-1.2*u):1-T.MathUtils.smoothstep(b.age-b.time,.05,.42)
  t.root.position.lerp(b.to,k);t.root.updateMatrixWorld(true)
  if(b.age>b.time+.42)bump=null
 }
 function toss(strength){
  const t=held;if(!t)return
  unuse();t.fetch=null
  const free=pointer.inside&&!pointer.centre
  sight(free?pointer.x:innerWidth/2,free?pointer.y:innerHeight/2)
  const speed=lerp(2.2,10.5,strength)*Math.min(1,1.6/Math.sqrt(t.mass+.7))
  // Aim from the hand at what the pointer is on, not beside it, and never
  // start on the far side of a wall.
  const seen=phys.cast(eye,dir,14,{skip:t}),far=seen?seen.distance:14,from=clearStart(t)
  const line=V().copy(eye).addScaledVector(dir,Math.max(1.2,far)).sub(from),d=line.length();line.normalize()
  // Lob it a little. Slower throws need more height to get there.
  const drop=Math.min(2.4,9.81*d/(2*speed)*(strength<.35?.55:.8))
  t.body.setTranslation(from,true);t.root.position.copy(from)
  limbs?.thrown(t,line)
  release(t,{x:line.x*speed+walk.data.vx*.6,y:line.y*speed+Math.max(.5,drop),z:line.z*speed+walk.data.vz*.6},{x:dir.z*-5*strength,y:(Math.random()-.5)*4,z:dir.x*5*strength})
  t.thrown?.(strength)
  sound('linen',.3+.4*strength)
 }
 // A point near the hand with nothing between it and the shoulder.
 function clearStart(t){
  const c=t.box.getCenter(V()).applyQuaternion(t.root.quaternion),to=t.root.position.clone().add(c)
  camera.getWorldPosition(eye);const from=eye.clone();from.y-=.12
  const line=to.clone().sub(from),d=line.length();line.divideScalar(d||1)
  const r=Math.min(.16,Math.max(.02,t.size*.42)),hit=phys.sweep(from,line,d,r,t)
  return (hit!=null&&hit<d?from.addScaledVector(line,Math.max(0,hit-.02)):to).sub(c)
 }
 // E uses what is in the hand on what is under it. With an empty hand it
 // tries the second nature of the thing itself: light it, ring it, sit on it.
 // ── Sitting down ─────────────────────────────────────────────────────
 // A bench, a sill or a bed is no thing. Whoever knows of one says for a place
 // that is looked at where the body goes: {x,z,y,yaw,eye}, and lying if it lies.
 // A stool is a thing and says the same by itself, with seat(hit).
 const seats=[]
 const seatAt=hit=>{
  if(!site||!hit||held||walk.seat||hit.distance>REACH)return null
  if(hit.thing)return hit.thing.seat?.(hit)||null
  for(const f of seats){const to=f(hit);if(to)return to}
  return null
 }
 function sit(to){if(to.lying)walk.lie(to);else walk.sit(to);emit('sit',to);return true}
 // What the hand would find where the pointer is: 'hold' when it is full, 'pull'
 // while it draws at something, 'take',
 // 'seat', or nothing. The pointer looks different over each of them.
 function answer(){
  if(grip?.dragging||grip?.stroking)return 'pull'
  if(held)return 'hold'
  if(!hover)return null
  const t=hover.thing;return t?t.fixed?null:hover.normal&&t.seat?.(hover)?'seat':'take':seatAt(hover)?'seat':null
 }
 const word=(v,...a)=>typeof v==='function'?v(...a):v
 // Nothing is promised to a thing that the lip cannot be brought over.
 const short=(t,hit)=>t.vessel&&hit?.thing&&!reaches(camera.position,hit,t.vessel)
 function claims(near){
  if(!phys)return null
  const t=hover?.thing
  if(held){
   if(t?.accepts){const sign=t.accepts(held,hover);if(sign)return sign}
   const sign=held.vessel&&held.vessel.level>.02&&!held.sign?'pour':held.use?word(held.sign,held,hover)||null:null
   return sign==='pour'&&short(held,hover)?null:sign
  }
  if(!t||!t.act&&t.kind!=='press')return null
  // A marked task keeps the key while nobody is pointing at anything.
  if(near&&pointer.centre)return null
  return word(t.sign,t,hover)||(t.kind==='press'?'turn':null)
 }
 // An action can keep its hit after the next frame.
 function snapshot(hit){
  if(!hit)return null
  if(hit!==previewRay.into&&hit!==forgiven)return hit
  const out={thing:hit.thing,point:hit.point.clone(),normal:hit.normal.clone(),distance:hit.distance,surface:hit.surface,centre:hit.centre}
  if(hit===previewRay.into){const {source,find}=hit,{x,y,z}=hit.point
   if(source)Object.defineProperty(out,'mesh',{enumerable:true,get:()=>find(source,x,y,z)?.mesh})}
  out.straight=hit===hit.straight?out:snapshot(hit.straight)
  return out
 }
 function use(target=snapshot(hover)){
  const t=target?.thing
  if(held){
   const mine=held
   if(t?.accepts?.(mine,target)&&t.accept?.(mine,target,'use')!==false){emit('use',mine,t);return true}
   if(short(mine,target)&&(!mine.sign||word(mine.sign,mine,target)==='pour'))return false
   if(mine.vessel&&mine.vessel.level>.02&&!mine.use){mine.pouring=true;return true}
   if(!mine.use)return false
   mine.use(target,s);emit('use',mine,t);return true
  }
  if(!t)return false
  if(t.act){t.act(target,s);emit('use',null,t);return true}
  return t.kind==='press'?tap(target):false
 }
 const unuse=()=>{if(held){held.pouring=false;held.unuse?.()}}
 // G picks up and lets go, for anyone playing from the keyboard.
 const grab=()=>held?setDown(look(),true):!!(hover?.thing&&tap(snapshot(hover)))
 // A key or a button held down draws the arm back. A short press puts down.
 // Both take the time of the event: a slow frame must not make it a throw.
 function wind(at=performance.now()){
  if(!active||grip)return false
  if(!held)return grab()
  grip={mode:'hand',id:'key',start:at};return true
 }
 function unwind(put=true,at=performance.now()){
  if(grip?.id!=='key')return
  const time=at-grip.start;grip=null
  if(!held||put===null)return
  if(site){if(put||time>=270)setDown(look(),true);return}
  if(time<270){if(put)setDown(look(),true)}else toss(clamp((time-270)/900,.05,1))
 }
 // Looking away from the window lowers the arm. Nothing is thrown.
 const blurred=()=>{second=null;unwind(null);unuse()}
 addEventListener('blur',blurred)
 function tap(hit){
  const t=hit?.thing;if(!t)return false
  if(t.kind!=='loose')limbs?.lay(t,hit)
  if(t.seat&&!held){const to=seatAt(hit);if(to)return sit(to)}
  if(t.tap){const r=t.tap(hit,s);if(r!==false)return true}
  if(t.kind==='loose'){
   if(!t.body||t.fixed)return false
   // A hand is laid on it, and it stays where it is.
   if(lump(t))knock(t.material,'cloth',.16,t.size,pan(t.root.position),near(t.root.position));else take(t)
   return true
  }
  if(t.kind==='axis'){
   if(t.spins){t.v+=t.push??3.2;stir(t);return true}
   // One push carries a door all the way across.
   const mid=(t.min+t.max)/2
   t.goal=t.value>mid?t.min:t.max
   if(t.stops){const now=t.stops.findIndex(v=>Math.abs(v-t.value)<.02*(t.max-t.min)+1e-3);t.goal=t.stops[(now+1)%t.stops.length]}
   if(t.falls&&ajar(t)<t.falls)t.goal=t.latchAt===t.min?t.max:t.min
   if(t.falls&&t.latched)sound2(t,'unlatch',.7)
   t.latched=false;sound2(t,'start',.6);stir(t);return true
  }
  if(t.kind==='swing'){
   const push=tmp.copy(dir).setY(0).normalize()
   t.vx+=push.x*(t.push??1.7);t.vz+=push.z*(t.push??1.7);sound2(t,'tap',.7);return true
  }
  if(t.kind==='press'){t.down=1;t.act?.(hit,s);return true}
  return false
 }
 function sound2(t,when,vol){
  const fn=t.sounds?.[when]
  if(fn===null)return
  const at=t.root.getWorldPosition(V())
  if(typeof fn==='function')fn(vol,pan(at),t)
  else if(fn)sound(fn,vol*near(at),{pan:pan(at)})
  // Iron falls into iron, and the boards answer.
  else if(t.falls&&when==='latch'){knock('iron','iron',vol*.5,.09,pan(at),near(at));knock('wood',t.against||'wood',vol*.8,.9,pan(at),near(at))}
  else if(t.falls&&when==='unlatch')knock('iron','wood',vol*.5,.08,pan(at),near(at))
  else if(when==='stop'||when==='tap')knock(t.material,t.against||t.material,vol,t.size||.5,pan(at),near(at))
 }
 function pan(p){tmp2.copy(p).project(camera);return clamp((tmp2.x||0)*(tmp2.z<1?.7:-.7),-.8,.8)}
 const near=p=>1/(1+Math.max(0,camera.position.distanceTo(p)-1.2)**1.35*.32)
 const stir=t=>{phys?.movers.add(t);t.moving=true}

 const other=e=>grip&&grip.id!=='key'&&grip.id!==e.pointerId
 // While something is held out or dragged by one finger, another one turns it.
 // Otherwise that finger is free to look about.
 let second=null
 const turns=()=>site&&(grip?.mode==='hand'?grip.out&&held:grip?.dragging&&grip.thing.kind==='loose'&&!lump(grip.thing))
 function twist(n){if(grip.mode==='hand')held.yaw=(held.yaw||0)+n;else grip.turn.premultiply(q.setFromAxisAngle(UP,n))}
 function down(e){
  if((!second||second.id===e.pointerId)&&active&&phys&&other(e)&&turns()){second={id:e.pointerId,x:e.clientX};return true}
  // A second finger must not take over from the first.
  if(!active||!phys||e.button||other(e))return false
  pointer.type=e.pointerType;at(e)
  const hit=look()
  if(held){
   // Press with something in hand: quick to set down, held to throw.
  // Moving the pointer looks around as usual.
   grip={mode:'hand',id:e.pointerId,start:e.timeStamp||performance.now(),x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:0,hit}
   if(site){grip.own=onHand(e);trace(grip,e);grip.strokes=!!held.strokes?.(hit)}
   return true
  }
  if(!hit?.thing){const to=seatAt(hit);if(!to)return false;grip={mode:'seat',to,id:e.pointerId,start:e.timeStamp||performance.now(),x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:0};return true}
  const t=hit.thing
  grip={mode:t.kind,thing:t,id:e.pointerId,start:e.timeStamp||performance.now(),x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:0,hit,far:hit.distance,point:hit.point.clone(),local:t.root.worldToLocal(hit.point.clone()),face:hit.normal.clone().applyQuaternion(t.root.getWorldQuaternion(new T.Quaternion()).invert())}
  if(t.kind==='axis'){t.goal=null;grip.from=t.value;grip.want=t.value}
  t.grabbed?.(hit)
  return true
 }
 // So far a finger may stray and it is still a press.
 const PULL=e=>e.pointerType==='touch'?10:6
 function at(e){pointer.x=e.clientX;pointer.y=e.clientY;pointer.fresh=elapsed;pointer.inside=true;pointer.type=e.pointerType||pointer.type}
 function move(e){
  if(second?.id===e.pointerId){const n=(e.clientX-second.x)/innerHeight*7;second.x=e.clientX;if(turns())twist(n);return true}
  if(other(e))return false
  at(e)
  if(!grip||grip.id!==e.pointerId)return false
  const dx=e.clientX-grip.lx,dy=e.clientY-grip.ly
  grip.moved+=Math.abs(e.clientX-(grip.lx??grip.x))+Math.abs(e.clientY-(grip.ly??grip.y))
  grip.lx=e.clientX;grip.ly=e.clientY
  const t=grip.thing
  // A pull that begins on a seat looks round. One with a broom, that begins on
  // the floor, is a stroke of it, and wield() below hears where it goes.
  if(grip.mode==='seat'){if(grip.moved<PULL(e))return true;grip=null;return 'look'}
  if(grip.strokes){grip.stroking||=grip.moved>=PULL(e);return true}
  if(site){
   trace(grip,e)
   if(grip.mode==='hand'&&(grip.out||=time(e)-grip.start>REST||grip.own&&grip.moved>=14))return true
  }
  if(grip.mode==='hand'){if(grip.moved<14)return true;grip=null;return 'look'}
  if(!grip.dragging&&grip.moved<(site?PULL(e):5))return true
  if(!grip.dragging){
   // A shut door fills a telephone. A finger pulls it at its free edge or by a
   // ledge, and everywhere else on it one looks round.
   if(e.pointerType==='touch'&&leaf(t)){if(grip.moved<PULL(e))return true;if(!pulls(t,grip.local)){grip=null;return 'look'}}
   grip.dragging=true
   if(t.kind==='loose'&&t.fixed!==true){unhang(t);lift(t)}
  }
  if(t.kind==='axis'&&t.wheel){
   // Follow the pointer round the hub. A straight pull works as well.
   const hub=screen(t.root.getWorldPosition(V())),px=innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(.4,grip.far))
   const ox=grip.lx-hub[0],oy=grip.ly-hub[1],far=Math.hypot(ox,oy)
   if(!grip.pull){
    const a=screen(grip.point),b=screen(grip.point.clone().addScaledVector(t.drag(t.value,grip.point).clone(),.02))
    const x=(b[0]-a[0])/.02,y=(b[1]-a[1])/.02
    grip.pull=[x,y,x*x+y*y]
   }
   if(far>6&&far<t.wheel*px*1.7)grip.want+=(ox*dy-oy*dx)/(far*far)*(t.facing?.()??1)
   else if(grip.pull[2]>1)grip.want+=(dx*grip.pull[0]+dy*grip.pull[1])/grip.pull[2]
   grip.want=clamp(grip.want,t.min-.02,t.max+.02);stir(t)
  }else if(t.kind==='axis'){
   const p=t.root.localToWorld(tmp.copy(grip.local)).clone(),d=t.drag(t.value,p).clone()
   const a=screen(p),b=screen(p.clone().addScaledVector(d,.02))
   let jx=(b[0]-a[0])/.02,jy=(b[1]-a[1])/.02
   // Pushing the mouse away also pushes the door away.
   const px=innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(.4,grip.far))
   jy-=d.dot(camera.getWorldDirection(tmp2))*px*.62
   // Before a shut door its edge only goes away from one or comes nearer, and
   // on the screen that is next to nothing. But a hand that opens it also goes
   // towards the pin, so a stroke that way opens it as well.
   const door=leaf(t)
   if(door){const pin=screen(t.root.getWorldPosition(tmp3))[0]-a[0],open=t.max-t.latchAt>t.latchAt-t.min?1:-1;jx+=Math.sign(pin)*open*d.length()*px*.28*Math.max(0,Math.cos(t.value-t.latchAt))}
   // Which of the two a stroke means is told by where it goes.
   const g=jx*jx+jy*jy,e=px*px*.04,by=door?(dx*dx*dx*jx/(jx*jx+e)+dy*dy*dy*jy/(jy*jy+e))/(dx*dx+dy*dy||1):g>1?(dx*jx+dy*jy)/g:0
   grip.want=clamp(grip.want+by,t.min-.02,t.max+.02)
   if(t.latched&&Math.abs(grip.want-t.value)>(t.latchPull??.05)){t.latched=false;sound2(t,'unlatch',.7)}
   stir(t)
  }else if(t.kind==='swing'){
   const px=innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(.4,grip.far)),right=tmp.setFromMatrixColumn(camera.matrixWorld,0),fwd=camera.getWorldDirection(tmp2)
   const mx=dx/px/t.length,my=-dy/px/t.length
   t.x=clamp(t.x+right.x*mx+fwd.x*my*.7,-t.limit,t.limit);t.z=clamp(t.z+right.z*mx+fwd.z*my*.7,-t.limit,t.limit)
   t.vx=t.vz=0
  }else if(t.kind==='press')t.rub?.(dx,dy,grip,s)
  t.dragged?.(dx,dy,grip)
  return true
 }
 const leaf=t=>site&&t.kind==='axis'&&t.turning&&!t.spins&&t.mass>=8&&t.latchAt!=null
 // Where a leaf is drawn by: a hand's breadth and a half along the edge away from
 // the pin, and what stands out from its boards.
 const EDGE=.26,LEDGE=.012
 function leafOf(t){
  if(t.leaf)return t.leaf
  const inv=t.root.matrixWorld.clone().invert(),b=new T.Box3(),all=[]
  t.root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;m.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<p.count;i++){tmp.fromBufferAttribute(p,i).applyMatrix4(m);b.expandByPoint(tmp);all.push(tmp.clone())}})
  // It is long one way from the pin and thin the other, and which is which is a
  // matter of the wall. The boards are where most of it is, a batten lies on one
  // side of them.
  const wide=b.max.x-b.min.x>b.max.z-b.min.z?'x':'z',thin=wide==='x'?'z':'x',deep=all.map(p=>p[thin]).sort((a,b)=>a-b)
  const z0=deep[Math.floor(deep.length*.2)],z1=deep[Math.floor(deep.length*.8)],bars=[]
  // A leaf stops the hand like one flat box, so of what stands out it is the
  // height that tells: [which side, from, to]. A batten goes across most of it,
  // the heads of nails, a ring and the end of a strap do not.
  const far=Math.max(-b.min[wide],b.max[wide])
  for(const side of [-1,1]){
   const rows=new Map();for(const p of all)if(side<0?p[thin]<z0-LEDGE:p[thin]>z1+LEDGE){const k=Math.round(p.y/.03),r=rows.get(k)||rows.set(k,[9,-9]).get(k);r[0]=Math.min(r[0],p[wide]);r[1]=Math.max(r[1],p[wide])}
   const ys=[...rows].filter(([,r])=>r[1]-r[0]>.62*far).map(([k])=>k*.03).sort((a,b)=>a-b)
   for(const y of ys){const l=bars.at(-1);if(l&&l[0]===side&&y-l[2]<.2)l[2]=y;else bars.push([side,y,y])}
  }
  return t.leaf={wide,thin,far,mid:(z0+z1)/2,bars}
 }
 function pulls(t,p){const l=leafOf(t),side=p[l.thin]<l.mid?-1:1;return Math.abs(p[l.wide])>l.far-EDGE||l.bars.some(b=>b[0]===side&&p.y>b[1]-.03&&p.y<b[2]+.03)}
 function lift(t){
  t.held=true;t.leans=t.put=null;t.body.setEnabled(true);t.body.setGravityScale(lump(t)?1:0,true)
  for(const c of t.colliders)c.setCollisionGroups(HELD)
  phys.awake.add(t)
  grip.turn=t.root.quaternion.clone();grip.head=walk.data.yaw
  // Keep the picked point under the pointer rather than snapping to centre.
  grip.offset=t.root.position.clone().sub(grip.point)
  t.root.traverse(o=>{if(o.isMesh){o.userData.cast??=o.castShadow}})
  t.taken?.();emit('take',t)
 }
 function up(e,cancel=false){
  if(second?.id===e.pointerId){second=null;return true}
  if(!grip||grip.id!==e.pointerId)return false
  // The time of the event itself: a slow frame must not turn a tap into a throw.
  const g=grip,t=g.thing,long=time(e)-g.start;grip=null
  if(e.pointerType==='touch')pointer.inside=false
  if(g.mode==='seat'){if(!cancel&&long<700&&!walk.seat)sit(g.to);return true}
  if(g.mode==='hand'){
   if(cancel||!held||g.stroking)return true
   at(e)
   if(site&&open(g,e))return true
   if(site?!g.out||long<270&&g.moved<14:long<270){
    const hit=look()
    if(hit?.thing?.accepts?.(held,hit)&&hit.thing.accept?.(held,hit)!==false)return emit('use',held,hit.thing),true
    // Before a wall a full cup is drunk from, not laid at the foot of it.
    if(held.prefers?.(hit)){use(hit);held?.unuse?.();return true}
    // Tapping the thing in the hand itself uses it.
    const [hx,hy]=screen(held.root.position)
    if((held.use||held.vessel?.level>.02)&&(Math.hypot(hx-e.clientX,hy-e.clientY)<70||site&&onHand(e))){use(hit);const mine=held;if(mine?.pouring)setTimeout(()=>mine.pouring=false,900);else mine?.unuse?.();return true}
    setDown(hit)
   }else if(site){
    const hit=look()
    if(hit?.thing?.accepts?.(held,hit)&&hit.thing.accept?.(held,hit)!==false)emit('use',held,hit.thing)
    else setDown(hit)
   }else toss(clamp((long-270)/900,.05,1))
   return true
  }
  if(!g.dragging){if(!cancel&&(long<700||t.kind==='loose'))tap(g.hit);else if(t.kind==='loose')t.held=false;return true}
  if(t.kind==='loose'&&t.held&&site&&(cancel||speed(g,e)<=flicks.speed||!light(t))){
   at(e);held=t;const hit=cancel?null:look();held=null;letGo(t,hit)
  }else if(t.kind==='loose'&&t.held){
   const v=t.body.linvel(),k=Math.min(1,7/(Math.hypot(v.x,v.y,v.z)||1))
   release(t,{x:v.x*k,y:v.y*k,z:v.z*k})
  }
  // A heavy leaf comes after the hand. Let go, it still goes where the hand was,
  // and if that is nearly shut, it shuts.
  if(leaf(t)&&!cancel&&Math.abs(g.want-t.value)>.02){t.goal=Math.abs(g.want-t.latchAt)<t.falls?t.latchAt:g.want;stir(t)}
  if(t.kind==='axis')t.dropped?.(t.value)
  return true
 }
 function wheel(e){
  if(!active)return false
  const n=Math.sign(e.deltaY)*Math.min(1,Math.abs(e.deltaY)/90+.25)
  if(grip?.dragging&&grip.thing.kind==='loose'){
   if(e.shiftKey)grip.turn.premultiply(q.setFromAxisAngle(tmp.setFromMatrixColumn(camera.matrixWorld,0),n*.3))
   else if(e.altKey||e.ctrlKey)grip.far=clamp(grip.far-n*.14,.5,REACH)
   else grip.turn.premultiply(q.setFromAxisAngle(UP,n*.3))
   return true
  }
  if(held){held.yaw=(held.yaw||0)+n*.3;return true}
  return false
 }

 // ── Every frame ──────────────────────────────────────────────────────
 // On the new page a picture of the shadows is dear, and whoever asks for one
 // says where. What has moved names the place it left and the one it came to,
 // and one circle goes round all of that in a frame. shadow(t) for a thing,
 // shadow([x,z],r) for a place, and without either it is everything there is.
 const dark={any:false,all:false,x0:0,x1:0,z0:0,z1:0},DARK=V(),frame3=new T.Box3()
 function darken(x,z,r){
  if(!dark.any){dark.any=true;dark.x0=dark.z0=Infinity;dark.x1=dark.z1=-Infinity}
  dark.x0=Math.min(dark.x0,x-r);dark.x1=Math.max(dark.x1,x+r);dark.z0=Math.min(dark.z0,z-r);dark.z1=Math.max(dark.z1,z+r)
 }
 // How far it reaches from its origin, whichever way it is turned.
 function reachOf(t){
  if(t.darkFar)return t.darkFar
  frame3.setFromObject(t.root);t.root.getWorldPosition(DARK);if(frame3.isEmpty())return .3
  for(const k of ['x','y','z'])tmp[k]=Math.max(DARK[k]-frame3.min[k],frame3.max[k]-DARK[k],0)
  return t.darkFar=tmp.length()
 }
 function shadow(t,r=0){
  shadowWanted=true;if(!site)return
  if(Array.isArray(t))return darken(t[0],t[1],r)
  if(!t?.root||t.darkAt===undefined){dark.all=true;return}
  const w=reachOf(t);if(t.darkAt)darken(t.darkAt.x,t.darkAt.z,w)
  t.root.getWorldPosition(t.darkAt||=V());darken(t.darkAt.x,t.darkAt.z,w)
 }
 function forces(h){
  const g=grip
  if(legs.vx||legs.vz){legs.left=LEG.push*h;phys.world.contactPairsWith(legs.c,meets)}
  for(const t of phys.awake){
   if(t.travel||!t.body||t.peg||t.settling||t.mid)continue
   if(g?.dragging&&g.thing===t){
    sight(pointer.x,pointer.y)
    g.far=Math.min(g.far,REACH)
    if(lump(t)){heave(t,g,h);continue}
    const goal=tmp.copy(eye).addScaledVector(dir,g.far-(limbs?.bow.length()||0)).add(g.offset),p=t.body.translation()
    // A sack of lime follows more slowly than a teaspoon.
    const pull=clamp(17/(1+t.mass*.24),2.6,17),v=t.body.linvel()
    const vx=clamp((goal.x-p.x)*pull,-7,7),vy=clamp((goal.y-p.y)*pull,-7,7),vz=clamp((goal.z-p.z)*pull,-7,7),k=.42
    t.body.setLinvel({x:lerp(v.x,vx,k),y:lerp(v.y,vy,k),z:lerp(v.z,vz,k)},true)
    turn(t,q.copy(g.turn).premultiply(q2.setFromAxisAngle(UP,walk.data.yaw-g.head)),9)
   }
   t.force?.(h,t.body)
   // Turf, dents and handles bring a slow roll to an end.
   if(!t.held){
    const v=t.body.linvel(),slow=v.x*v.x+v.y*v.y+v.z*v.z
    if(slow<.12&&Math.abs(v.y)<.05){const w=t.body.angvel(),k=t.shape==='ball'?.965:.9;t.body.setAngvel({x:w.x*k,y:w.y*k,z:w.z*k},false);t.body.setLinvel({x:v.x*(k+.03),y:v.y,z:v.z*(k+.03)},false)}
   }
  }
 }
 // Pulled where the hand has it, towards the pointer and a little up, so that
 // this end comes off the ground and the other one drags or turns.
 const END=V()
 function heave(t,g,h){
  const m=t.mass,at=END.copy(g.local).multiply(t.root.scale).applyQuaternion(q.copy(t.body.rotation())).add(t.body.translation()),v=t.body.velocityAtPoint(at)
  // The hit distance is measured at the start of the reach. Leaning in
  // brings the eye closer. Using the old distance from there would pull
  // the picked edge down through the floor and leave its full weight on it.
  const goal=tmp.copy(eye).addScaledVector(dir,Math.max(0,g.far-(limbs?.bow.length()||0)))
  // Walked away from, it slips out of the hands.
  if(at.distanceTo(eye)>REACH+.7){grip=null;release(t);return}
  goal.sub(at).multiplyScalar(4);goal.y+=.4;goal.clampLength(0,.7)
  const jx=(goal.x-v.x)*m,jz=(goal.z-v.z)*m,most=heavy.pull*h,k=Math.min(1,most/(Math.hypot(jx,jz)||1))
  t.body.applyImpulseAtPoint(blow.set(jx*k,clamp((goal.y-v.y)*m,0,heavy.part*m*9.81*h),jz*k),at,true)
 }
 function turn(t,goal,rate){
  const r=t.body.rotation();q2.set(r.x,r.y,r.z,r.w).invert().premultiply(goal)
  if(q2.w<0)q2.set(-q2.x,-q2.y,-q2.z,-q2.w)
  const a=2*Math.acos(clamp(q2.w,-1,1)),k=Math.sin(a/2)
  if(k<1e-4)return t.body.setAngvel({x:0,y:0,z:0},true)
  const w=Math.min(14,a*rate)/k
  t.body.setAngvel({x:q2.x*w,y:q2.y*w,z:q2.z*w},true)
 }
 function hit(a,b,impulse){
  for(const [t,other] of [[a,b],[b,a]]){
   if(!t||t.kind!=='loose'||t.held&&!grip)continue
   const speed=impulse/t.mass
   if(speed<.34||elapsed-(t.heard||0)<.075)continue
   t.heard=elapsed
   const at=t.root.position,under=other?other.material:phys.cast(at,V(0,-1,0),t.size+.3,{skip:t})?.surface||'turf'
   const vol=clamp((speed-.25)*.24,.03,1)
   knock(t.material,under,vol,t.size,pan(at),near(at))
   t.knocked?.(speed,under,other);other?.knocked?.(speed,t.material,t)
   din=Math.max(din,vol*(t.mass>1?1:.6)*near(at))
   emit('knock',{thing:t,other,speed,under,at:at.clone()})
   if(other)break
  }
 }
 // Closest approach of a small ball swept from the shoulder, or null.
 const sweep=(from,to,far,radius,skip)=>phys.sweep(from,to,far,radius,skip)
 // A hand does not reach through a wall: beside a door or over a table what it
 // carries comes a little nearer, by as much as it would be inside.
 const bar={distance:0,normal:V(),point:V(),thing:null,surface:''},toBar={skip:null,into:bar},mid=V(),along=V()
 function clear(t,goal,hanging=false){
  camera.getWorldPosition(eye);t.box.getCenter(mid).applyQuaternion(t.root.quaternion).add(goal);along.subVectors(mid,eye);const far=along.length();if(far<.05)return
  const b=t.box,r=Math.min(.17,Math.max(.03,Math.min(b.max.x-b.min.x,b.max.z-b.min.z)*.5+.02));toBar.skip=t
  // The shared sweep stops at the fist. A lamp or basket hangs below
  // it. Look past the centre at a grazing angle and allow the full
  // width of the turned case along the wall normal.
  if(!phys.cast(eye,along.divideScalar(far),far+(hanging?3*r:r),toBar)||bar.normal.dot(along)>0)return
  let room=r
  if(hanging){
   const n=tmp3.copy(bar.normal).applyQuaternion(q.copy(t.root.quaternion).invert())
   room=.006+.5*(Math.abs(n.x)*(b.max.x-b.min.x)+Math.abs(n.y)*(b.max.y-b.min.y)+Math.abs(n.z)*(b.max.z-b.min.z))
  }
  const deep=bar.normal.dot(along.subVectors(bar.point,mid))+room
  if(deep>0)goal.addScaledVector(bar.normal,Math.min(deep,.55))
 }
 function carry(t,dt,busy){
  if(t.fetch){
   // Let the fingers finish closing on the stationary grip. On the
   // next step the load follows them out of the seat or off its nail.
   const age=t.fetch.age;t.fetch.age+=dt
   if((fitted.has(t)?age:t.fetch.age)<t.fetch.time){t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);t.body.setLinvel(STILL,true);t.body.setAngvel(STILL,true);return}
   t.fetch=null;closeGrip(t,things,pan(t.root.position),sound)
   // In a closed grip the hand supplies every transform. These shapes
   // already have collision group NONE. Don't keep the whole yard awake
   // to integrate a weightless, non-colliding body. Leave force-driven
   // items, contact drags and bodies still releasing a lock to Rapier.
   if(site&&limbs&&t.carried&&!t.force&&!t.wield&&!t.tucked&&!t.settling&&t.body.isDynamic()&&t.body.isEnabled()){
    t.byHand=true;t.body.setEnabled(false);phys.awake.delete(t);t.was=null;phys.touch()
   }
  }
  // A tool that has a way of its own to be held: a broom goes to the floor.
  if(t.wield){
   const on=!!grip?.stroking;if(on)sight(pointer.x,pointer.y);else camera.getWorldPosition(eye)
   if(t.wield(dt,on,eye,dir)){
    t.lag=null;t.root.updateMatrixWorld(true);if(site){if(bump)touching(t,dt);holdOut(t,dt)}
    t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);t.body.setLinvel(STILL,true);t.body.setAngvel(STILL,true);return
   }
  }
  if(limbs){
   const cock=grip?.mode==='hand'?clamp((performance.now()-grip.start-230)/900,0,1):0
   let step=dt
   if(fitted.has(t)&&t.ride){
    frameGrip(t,t.ride)
    // Ease a long pickup into the same spring that carries it at rest.
    const far=t.ride.fresh?1:T.MathUtils.smoothstep(t.ride.off.lengthSq(),.04,.49)
    step*=1-.24*far
   }
   limbs.carry(t,step,{busy,cock,hover,sweep})
   // The last bite leaves nothing to hold.
   if(held!==t||!t.body)return
   settleLoad(t,dt,cock)
   if(bump)touching(t,dt)
   if(site)holdOut(t,dt)
   t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);t.body.setLinvel(STILL,true);t.body.setAngvel(STILL,true)
   bear(t)
   return
  }
  // Ride low at the side of the view and trail a little behind each turn.
  const left=busy?-1:1,g=t.hold||[.25,-.215,-.52],far=Math.max(0,t.size-.24)*.60,bulk=Math.max(0,t.size-.55)
  const cock=grip?.mode==='hand'?clamp((performance.now()-grip.start-230)/900,0,1):0
  // A telephone held upright is narrow. There it stays in the picture.
  const side=site?Math.min(g[0],Math.tan(camera.fov*Math.PI/360)*camera.aspect*(far-g[2])*.5):g[0]
  // The arms sink a finger's breadth under a slab.
  const sink=sag(t)
  const goal=tmp.set(side*left*(1-.45*(t.tip||0)),g[1]-sink-far*.35-bulk*.20+.1*(t.tip||0)+.06*cock,g[2]-far-.09*(t.tip||0)+.2*cock).applyMatrix4(camera.matrixWorld)
  t.tip=lerp(t.tip||0,t.pouring?1:0,1-Math.exp(-dt*(t.pouring?3.2:9)))
  const tilt=(t.tilt||0)+t.tip*(t.pourTilt??1.5)
  if(site)clear(t,goal)
  t.lag??=t.root.position.clone()
  t.lag.lerp(goal,1-Math.exp(-dt*(16/(1+t.mass*.09))))
  if(t.lag.distanceTo(goal)>.34)t.lag.sub(goal).setLength(.34).add(goal)
  t.root.position.copy(t.lag)
  q.setFromAxisAngle(UP,walk.data.yaw+(t.face||0)+(t.yaw||0))
  if(t.gripTurn)q.multiply(t.gripTurn)
  if(tilt)q.premultiply(q2.setFromAxisAngle(tmp2.setFromMatrixColumn(camera.matrixWorld,0),-tilt))
  if(t.pouring)t.root.position.y+=.05*dt
  t.root.quaternion.slerp(q,1-Math.exp(-dt*13))
  t.root.updateMatrixWorld(true)
  if(site){if(bump)touching(t,dt);holdOut(t,dt)}
  t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true)
  t.body.setLinvel({x:0,y:0,z:0},true);t.body.setAngvel({x:0,y:0,z:0},true)
 }
 function travel(t,dt){
  const o=t.travel;o.age=Math.min(1,o.age+dt/o.time)
  const u=o.age*o.age*(3-2*o.age)
  t.root.position.lerpVectors(o.from,o.to,u);t.root.position.y+=Math.sin(Math.PI*u)*.035
  t.root.quaternion.slerpQuaternions(o.q,o.r,Math.min(1,u*1.3));t.root.updateMatrixWorld(true);bear(t)
  t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true)
  if(o.age<1)return
  t.travel=null;release(t,STILL,STILL);t.was=null
  // Laid down by a hand it is pressed into the grass, and has no way to roll.
  t.sunk=1.4;t.sunkAt?.copy(t.root.position);t.leans=o.leans?{p:o.to.clone(),q:o.r.clone()}:null
  if(o.bed)phys.seat(t)
  if(o.peg&&!o.peg.on){hang(t,o.peg);t.svx=(Math.random()-.5)*.9;t.svz=(Math.random()-.5)*.9;t.sx=.03;phys.awake.delete(t);o.peg.hung?.(t)}
  knock(t.material,o.surface||'wood',.2,t.size,pan(t.root.position),near(t.root.position))
  if(t.id==='coffee crate')kitSound(t,things,near(t.root.position)*(o.surface==='turf'?.35:.82),pan(t.root.position))
  emit('place',t,o.on,o.surface);t.placed?.(o.on,o.surface);store(t)
 }
 function axisTick(t,dt,breeze){
  const g=grip?.dragging&&grip.thing===t
  if(!g&&t.goal==null&&!t.moving&&!(t.wind&&breeze.power>.1&&!t.latched))return
  const span=Number.isFinite(t.max-t.min)?t.max-t.min:1
  let a=0,n=Math.max(1,Math.ceil(dt/.008)),h=dt/n,started=Math.abs(t.v)
  const before=t.value,arm=g&&leaf(t)
  for(let i=0;i<n;i++){
   if(g)a=arm?(grip.want-t.value)*460/t.mass-t.v*37/Math.sqrt(t.mass):(grip.want-t.value)*190/t.mass-t.v*23/Math.sqrt(t.mass)
   else if(t.falls&&!t.latched&&(t.goal==null||t.goal===t.latchAt)&&ajar(t)<t.falls&&t.v*(t.value-t.latchAt)<=.25*ajar(t)){
    const d=t.value-t.latchAt,f=Math.abs(d);t.goal=null
    if(f<1e-6){t.latched=true;t.v=a=0;sound2(t,'latch',.6)}
    else a=-Math.sign(d)*(1.1+1.6*(1-f/t.falls))-t.v*.9
   }else if(t.goal!=null){
    a=(t.goal-t.value)*34/t.mass-t.v*9.4/Math.sqrt(t.mass)
    if(Math.abs(t.goal-t.value)<.006*span&&Math.abs(t.v)<.04*span){
     t.value=t.goal;t.v=0;t.goal=null
     if(t.latchAt!=null&&!t.latched&&Math.abs(t.value-t.latchAt)<1e-6){t.latched=true;sound2(t,'latch',.6)}
    }
   }else{
    a=-Math.sign(t.v)*Math.min(t.friction,Math.abs(t.v)/h)-t.v*(t.drag2??.55)
    if(t.spring)a+=((t.rest??t.home)-t.value)*t.spring
    if(t.wind&&!t.latched)a+=t.wind*(t.gust?t.gust(breeze,t):breeze.x+breeze.z)
   }
   t.v+=a*h;t.value+=t.v*h
   if(t.value<t.min||t.value>t.max){
    // Its own weight alone, for one step, is lying still.
    const edge=t.value<t.min?t.min:t.max,speed=Math.abs(t.v),pull=t.wind&&t.gust?t.wind*t.gust(breeze,t):0,lies=!g&&t.goal==null&&pull*t.v>0&&speed<=Math.abs(pull)*h*1.5
    t.value=edge;t.v*=lies?0:-t.bounce
    if(!lies&&speed>.12*span)sound2(t,'stop',clamp(speed*.34/Math.max(.4,span),.08,1)),t.stopped?.(edge,speed)
    if(t.latchAt!=null&&Math.abs(edge-t.latchAt)<1e-6&&!g){t.latched=true;t.v=0;sound2(t,'latch',.6)}
   }
  }
  t.pose(t.value);t.changed?.(t.value,false,t.v)
  const moved=Math.abs(t.value-before)
  // Hinges speak while they turn, faster and higher with speed.
  if(moved>1e-5&&t.creak!==null){
   t.travelled=(t.travelled||0)+moved
   if(t.travelled>(t.creakEvery??.16)*span){t.travelled=0;const at=t.root.getWorldPosition(V());scrape(t.creak||t.material,clamp(Math.abs(t.v)/span*.4,.05,.6),t.size||.8,pan(at),near(at))}
  }
  if(t.body){t.root.getWorldPosition(tmp);t.root.getWorldQuaternion(q);t.body.setNextKinematicTranslation(tmp);t.body.setNextKinematicRotation(q)}
  if(moved>(t.soft||1e-5))shadow(t)
  // What is still to fall into its latch has only paused.
  if(!g&&t.goal==null&&Math.abs(t.v)<.004*span&&!(t.falls&&!t.latched&&ajar(t)<t.falls)&&!(t.spring&&Math.abs((t.rest??t.home)-t.value)>.01*span)){t.moving=false;phys?.movers.delete(t);if(started>=0&&t.last!==t.value){t.last=t.value;store(t);t.rested?.(t.value);emit('rest',t)}}
  else stir(t)
 }
 function swingTick(t,dt,breeze){
  if(grip?.dragging&&grip.thing===t){t.pose();shadow(t);return}
  const w2=9.81/t.length,pushX=breeze.x*t.wind,pushZ=breeze.z*t.wind
  const e=Math.abs(t.x)+Math.abs(t.z)+(Math.abs(t.vx)+Math.abs(t.vz))*.2
  if(e<.0012&&breeze.power<.05)return
  const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n
  for(let i=0;i<n;i++){
   const pvx=t.vx
   t.vx+=(-w2*Math.sin(t.x)-t.damp*t.vx+pushX)*h;t.vz+=(-w2*Math.sin(t.z)-t.damp*t.vz+pushZ)*h
   t.x=clamp(t.x+t.vx*h,-t.limit,t.limit);t.z=clamp(t.z+t.vz*h,-t.limit,t.limit)
   if(pvx*t.vx<0||Math.abs(t.vx)<.02){const size=Math.hypot(t.x,t.z);if(size>(t.strikeAt??.2)&&elapsed-(t.struck||0)>.18){t.struck=elapsed;t.strike?.(size,t)}}
  }
  t.pose();t.swayed?.(Math.hypot(t.x,t.z))
  if(e>.12)shadow(t)
 }
 const still={x:0,z:0,power:0},puff={x:0,z:0,power:0}
 let din=0
 // A bowl that trembles on its table casts the same shadow as before. Only what
 // has left the place where its shadow was last drawn asks for a new one.
 // A plank across a broom rocks on two points and never sleeps by itself, and
 // the store would never hear where it lies. Whatever has not left its spot
 // for so many seconds is at rest, however much it trembles there.
 const PLACE={far:.012,turn:Math.cos(.07),after:2.5}
 const roams=(o,dt)=>{const a=o.spot??={p:V(),q:new T.Quaternion(),s:0},r=o.root;if(a.p.distanceTo(r.position)<PLACE.far&&Math.abs(a.q.dot(r.quaternion))>PLACE.turn)return (a.s+=dt)<PLACE.after;a.p.copy(r.position);a.q.copy(r.quaternion);a.s=0;return true}
 const stirs=o=>{const a=o.cast??={p:V(),q:new T.Quaternion()},r=o.root;if(a.p.distanceToSquared(r.position)<1.6e-5&&Math.abs(a.q.dot(r.quaternion))>.99994)return false;a.p.copy(r.position);a.q.copy(r.quaternion);return true}
 let elements=null
 // A task lays out its own tools. Whatever was left lying on that spot is set
 // aside until the work is done. work(task)=>false hides a thing's own double.
 let task=null
 function aside(next){
  if(next===task)return
  task=next;phys?.hold(!!next)
  for(const o of all){
   const near=next?.pos&&!next.leave&&o.kind==='loose'&&o.root.position.distanceTo(next.pos)<1.35&&(o.peg?false:o.root.position.distanceTo(o.home.p)>.06)
   const hide=!!next&&(o.work?o.work(next)===false:near)
   if(hide!==!!o.aside){o.aside=hide;o.root.visible=hide?false:o.shown}
  }
  shadow()
 }
 // Gloves on a long board come and go with the board. The board reaches over
 // more squares, and without it they fall through its place.
 const long=[]
 function waits(o){const r=o.span||.2;for(const n of long)if(n.span>r&&n.root.position.distanceTo(o.root.position)<r+n.span)return true;return false}
 // Below the lowest floor of its place, or over the edge of the world: it lies
 // where somebody finds it again, on that floor or just inside the edge.
 function regain(o,p){
  const {x:[a,b],z:[c,d]}=site.limits,x=clamp(p.x,a+.5,b-.5),z=clamp(p.z,c+.5,d-.5)
  o.lost?.();o.body.setLinvel(STILL,false);o.body.setAngvel(STILL,false);o.was=null
  put(o,{x,y:(x===p.x&&z===p.z?site.standing(x,-99,z,0):site.standing(x,p.y,z,.05)).y,z},heading(o))
 }
 function tick(dt,t,on,{busy=false,hide=false,work=null}={}){
  aside(work)
  elapsed=t;frame++;active=on&&!!phys;din*=Math.exp(-dt*1.1)
  if(!loading&&frame>6)wake()
  if(!phys){limbs?.frame(dt,{hide:true});return}
  const {x,z}=walk.data
  if(!on&&grip){if(grip.thing?.held&&grip.thing!==held)release(grip.thing);grip=null}
  if(held){held.root.visible=!hide;for(const c of held.cargo||NOTHING)c.o.root.visible=!hide}
  phys.near(x,z,on?3:9)
  // Bodies join the simulation once there is ground beneath them.
  if(frame%7===0){long.length=0;for(const o of phys.loose)if(!o.aboard){o.based=o.shown&&phys.holds(o);if(o.shown&&!o.based&&o.span>.3&&!o.held&&!o.travel&&!o.peg&&!o.mid)long.push(o)}}
  if(frame%7===0)for(const o of phys.loose){
   if(o.aboard||o.put)continue
   const here=o.based&&(phys.awake.has(o)||!waits(o))
   if(!o.held&&!o.travel&&!o.mid)if(here!==o.body.isEnabled()){
    o.body.setEnabled(here);phys.touch()
    if(!here){if(phys.awake.delete(o))store(o)}
    else if(o.brief){o.body.wakeUp();phys.awake.add(o);o.was=null}
    else{phys.seat(o,o.nudge);o.nudge=false;came.push(o)}
   }else if(here&&o.nudge){o.nudge=false;phys.seat(o,true)}
   o.far=o.root.position.distanceTo(camera.position)
   if(o.size<.34&&!o.held)o.root.visible=o.shown&&!o.aside&&o.far<30
  }
  // A basin can be there before the stand that carries it. Asleep in the air
  // it would fall straight through, so the two find their feet together.
  if(came.length){
   for(const o of phys.loose)if(!came.includes(o)&&o.body.isEnabled()&&!o.held&&!o.travel&&!o.peg&&!o.aboard&&!o.settling&&came.some(n=>o.root.position.distanceTo(n.root.position)<(o.span||.2)+(n.span||.2)))phys.seat(o)
   came.length=0
  }
  const speed=Math.hypot(walk.data.vx,walk.data.vz)
  // Travelling from the journal is not a stride. A foot swept across the yard
  // in one step would kick everything on the way.
  const stride=camera.position.y-1.635+.36
  limbs?.lean(dt,on&&!busy)
  if(site)walks(x,walk.data.y,z,dt)
  else{
   const step={x,y:stride,z},stood=foot.translation()
   if(Math.hypot(stood.x-x,stood.z-z)>1)foot.setTranslation(step,false)
   foot.setNextKinematicTranslation(step)
  }
  published=null
  if(on)hover=look(!grip);else hover=null
  limbs?.feel(dt);riding=!!busy
  if(held&&!held.travel)carry(held,dt,riding)
  for(let i=0;i<all.length;i++)if(all[i].travel)travel(all[i],dt)
  // Thrown past the ground filed so far, a thing waits in the air for it and
  // then flies on.
  for(const o of phys.awake){
   if(o.held||o.travel||o.peg||o.carried||o.settling)continue
   const here=phys.holds(o)
   if(o.mid){if(here){o.mid=false;o.body.setEnabled(true);o.body.wakeUp();o.was=null;phys.touch()}}
   else if(!here&&o.body.isEnabled()){o.mid=true;o.body.setEnabled(false)}
  }
  const blend=phys.tick(dt,{onStep:forces,onHit:hit})
  // What a script set down is laid when its ground is whole and has been
  // through a step, for before that no ray would find it.
  if(site&&frame%7===3)for(const o of phys.loose)if(o.put&&!o.held&&o.shown&&phys.holds(o,true))lay(o)
  for(const o of phys.awake){
   if(o.travel||o.carried||o.peg||o.mid||o.settling)continue
   const p=o.body.translation(),r=o.body.rotation()
   if(o.was){o.root.position.lerpVectors(o.was.p,tmp.copy(p),blend);o.root.quaternion.slerpQuaternions(o.was.q,q.copy(r),blend)}
   else{o.root.position.copy(p);o.root.quaternion.copy(r)}
   o.root.updateMatrixWorld(true)
   // Off the edge of the meadow. Someone will bring it back up.
   if(site){if(site.lost(p.x,p.y,p.z)){regain(o,p);continue}}
   else if(p.y<ground(p.x,p.z)-2.4){o.body.setTranslation(tmp.set(p.x,ground(p.x,p.z)+.12,p.z),true);o.body.setLinvel(STILL,true);o.was=null;continue}
   else if(p.y<-14||p.x>16||p.z<-16||p.x<-38||p.z>42){o.lost?.();delete memory()[o.id];recall(o);snow.settle(game.weather().snow);continue}
   // What a hand holds still is not at rest: let go of, it falls.
   if(o.body.isSleeping()||site&&o.held){o.lull=0;if(o.spot)o.spot.s=0}
   else if(site&&!o.swim&&!roams(o,dt))drowsy.push(o)
   else if(stirs(o)){o.lull=0;shadow(o)}
   // Piled bowls can tremble on for seconds, and that is dear. Let them rest.
   else if((o.lull=(o.lull||0)+dt)>.8&&!o.swim)drowsy.push(o)
  }
  if(drowsy.length){phys.doze(drowsy);drowsy.length=0}
  for(let i=0;i<all.length;i++){
   const o=all[i];if(!o.shown)continue
   if(o.kind==='axis')axisTick(o,dt,o.wind&&elements?elements.wind(o.root.position,puff):still)
   else if(o.kind==='swing'&&(o.root.position.distanceTo(camera.position)<24))swingTick(o,dt,o.wind&&elements?elements.wind(o.root.position,puff):still)
   else if(o.kind==='press'&&o.down){o.down=Math.max(0,o.down-dt*5);o.pose?.(o.down)}
   else if(o.peg&&!o.peg.seat)sway(o,dt,elements?elements.wind(o.root.position,puff):still)
   o.tick?.(dt,t,s)
  }
  elements?.tick(dt,t,on)
  limbs?.frame(dt,{hide,busy:riding,on})
  // Let the sun follow moving things. Redraw its map less often on a slow
  // computer, and always once more when everything has come to rest.
  if(shadowWanted&&frame-lastShadow>=shadowEvery){
   shadowEvery=dt>.03?9:dt>.019?5:2
   shadowWanted=false;lastShadow=frame
   if(dark.all||!dark.any)game.shadow.ask()
   else game.shadow.ask([(dark.x0+dark.x1)/2,(dark.z0+dark.z1)/2],Math.hypot(dark.x1-dark.x0,dark.z1-dark.z0)/2)
   dark.any=dark.all=false
  }
  if(dirty&&(saveIn-=dt)<0){dirty=false;save()}
 }
 const describe=t=>{
  const p=t.root.getWorldPosition(V());if(t.box)p.add(t.box.getCenter(V()).applyQuaternion(t.root.quaternion))
  const [u,v,front]=screen(p)
  return {id:t.id,kind:t.kind,material:t.material,shown:t.shown,value:t.value===undefined?undefined:round(t.value),latched:!!t.latched,sway:t.x===undefined?undefined:round(Math.hypot(t.x,t.z)),at:p.toArray().map(round),u:Math.round(u),v:Math.round(v),front,mass:t.mass&&round(t.mass),awake:!!phys?.awake.has(t),lit:t.lit,fill:t.fill,peg:t.peg?.id,gone:t.gone,extra:t.report?.()}
 }
 // Everything goes, and the store keeps where it lay.
 function dispose(){removeEventListener('blur',blurred);lame=loading=true;for(const t of [...all])remove(t.id,true);pegs.length=0;phys?.close();phys=null}
 return {
  dispose,hinge,slide,spin,swing,press,loose,axis,remove,spawn,vanish,peg,pegs,hang,unhang,get din(){return din},add:add,get:id=>things.get(id),things:all,
  sync,settle,tick,down,move,up,wheel,use,unuse,grab,wind,unwind,claims,tap,setDown,put,fix,take,toss,release,pointer,store,shadow,knock,scrape,pan,near,cast:(...a)=>phys?.cast(...a),
  on:(name,fn)=>listeners[name].push(fn),
  leave(){pointer.inside=false},aim:look,look,marks,get preview(){return active?preview():null},taste:(...a)=>limbs?limbs.taste(...a):a[1]?.done?.(),
  // Somebody wrote its place from a list, as it would be without snow.
  belongs:snow.belongs,unsnowed:t=>snow.read(t,true),bare:snow.bare,
  set limbs(l){limbs=l},get limbs(){return limbs},
  set elements(e){elements=e},get elements(){return elements},
  get held(){return held},get hover(){return hover?(published??=snapshot(hover)):null},get grip(){return grip},get ready(){return !!phys},get lame(){return lame},get active(){return active},get physics(){return phys},
  sit:(...a)=>walk.sit(...a),seats,sitOn:sit,get answer(){return answer()},get time(){return elapsed},state:s,game,walk,scene,camera,
  report(full){return {ready:!!phys,hover:hover?.thing?.id||null,surface:hover?.surface||null,held:held?.id||null,grip:grip?.thing?.id||null,count:all.filter(t=>t.shown).length,total:all.length,awake:phys?.awake.size||0,cells:phys?[...phys.cells.values()].filter(c=>c.ready).length:0,things:full?all.map(describe):undefined}}
 }
}
