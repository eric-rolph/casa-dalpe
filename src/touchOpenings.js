import * as T from 'three'
import {cabins} from './world.js'
import {leaves,gap} from './leaves.js'
import {knock,chime} from './knock.js'
import {tone,breath,heard} from './sound.js'
import {joineryMaterial,Leaves,follow,reveal} from './joinery.js'
import {roomlight,spots} from './roomlight.js'
import {windows,onWall,door as D,coatPegs,doorLeaf,doorEdge,shutterEdge,latchRing,latchBar,shutterPin,shutterFoot,shutterLeaf,dogShape,dogAt,dogOrigin,sashPin,sash,pane,latchButton,buttonAt,fixtures} from './leafwork.js'
import {drapes} from './touchDrapes.js'
import {hides} from './touchHides.js'
import {hearts} from './roomKit.js'
import {candles} from './touchCandles.js'

// The doors, shutters and windows of both cabins. A shut leaf darkens the
// room, holds back the weather and leaves the candles still. An open one
// lets all of it in.
const V=(...a)=>new T.Vector3(...a),{clamp,smoothstep}=T.MathUtils,{sin,cos,abs,max,min,PI,random}=Math
const paint={A:0x5f747c,B:0x5f7a70}

// Dry iron on iron, or a wooden stile in its socket. Every hinge has its own
// pitch, and it sticks and slips faster as the leaf speeds up.
export function groan({hz,grit,wood},speed,vol,pan,near){
 const v=vol*near*clamp(speed*.8,.12,1);if(v<.006)return
 heard('hinge',v)
 const n=wood?3:2,f=hz*(.94+.1*random()+.09*min(1.4,speed))
 for(let i=0;i<n;i++){
  const at=i*(.021+.018*random())
  tone(f*(1+.05*random()),(wood?.05:.021)*v,wood?.045:.1,at,f*(1.03+.1*grit),pan,.006)
  if(!wood)tone(f*2.43,.007*v,.07,at,f*2.55,pan,.01)
  breath(f*(wood?5:3.1),.05*v*grit,.03,at,2.4,pan)
 }
}
const clack=(vol,pan,near,size=.13)=>{knock('iron','iron',vol,size,pan,near);knock('iron','wood',vol*.7,size*2,pan,near)}

export function openings(kit){
 const {game,state:s,walk,hands,world}=kit,{scene}=game
 const rooms={}
 const pan=p=>hands.pan(p),near=p=>hands.near(p)
 // A leaf that comes to rest exactly at its catch without a knock still drops
 // its latch.
 const settle=t=>{
  if(t.latched||t.free||t.goal!=null||t.moving||t.latchAt==null||abs(t.value-t.latchAt)>.004||hands.grip?.thing===t)return
  t.value=t.last=t.latchAt;t.v=0;t.latched=true;t.pose(t.value);t.sounds.latch(.5,pan(t.root.getWorldPosition(V())));hands.store(t)
 }
 for(const h of cabins)rooms[h.id]=room(h)
 leaves.rooms=rooms

 function room(h){
  const id=h.id,A=id==='A',cabin=scene.getObjectByName('Baita '+id)
  cabin.updateWorldMatrix(true,true)
  const built=()=>!s.farm||s.farm.base[id]>=8
  const old=removeOld(cabin,id,A)
  const light=roomlight(cabin,id)
  const material=joineryMaterial(cabin.getObjectByName(id+'/larch').material,paint[id],id).at(cabin)
  const C={id,A,x:h.x,z:h.z,h,cabin,built,light,material,old,air:1,dirty:true,win:[],hatch:[0,0],
   local:p=>cabin.worldToLocal(tmp.copy(p)),
   world:p=>V(...p).applyMatrix4(cabin.matrixWorld)}
  const tmp=V()

  // Shapes first, then one buffer for all of them.
  const shapes={door:doorLeaf(A),ring:latchRing(),bar:latchBar(),dog:dogShape(),button:latchButton(),fixed:fixtures(A)}
  const list=Object.values(shapes)
  for(const w of windows){const q={...w,s:{},open:0,day:1};for(const k of [-1,1]){q.s[k]={shutter:shutterLeaf(w,k,A),sash:sash(w,k,A),pane:pane(w,k)};list.push(q.s[k].shutter,q.s[k].sash)}C.win.push(q)}
  const extra=C.extra=hides.shapes(C,kit);list.push(...extra.list)
  C.wood=new Leaves(scene,cabin,material,list,{name:'Joinery '+id})
  const glassSource=cabin.getObjectByName(id+'/glass').material,glass=glassSource.clone()
  // A candle by the pane shows in it as a small second flame, not as a star.
  glass.onBeforeCompile=(sh,r)=>{glassSource.onBeforeCompile.call(glass,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.95,.6,.26));')};glass.customProgramCacheKey=()=>'pane';glass.name='Casement panes '+id
  C.glass=new Leaves(scene,cabin,glass,C.win.flatMap(w=>[w.s[-1].pane,w.s[1].pane]),{name:'Casement panes glass '+id,cast:false})
  C.glass.mesh.renderOrder=cabin.getObjectByName(id+'/glass').renderOrder
  const fixed=C.wood.leaf(shapes.fixed,[0,0,0],'Fittings '+id)
  fixed.userData.hard=true;C.fixed=fixed

  frontDoor(C,shapes)
  for(const w of C.win){
   w.centre=C.world(onWall(w,0,w.sill+w.h*.5,.1));w.inside=C.world(onWall(w,0,w.sill+.4,-.45));w.sun=V(...onWall(w,0,0,1)).sub(V(...w.at)).transformDirection(cabin.matrixWorld)
   for(const k of [-1,1]){shutter(C,w,k,shapes);casement(C,w,k,shapes)}
  }
  candles(C,kit);drapes(C,kit);hides.build(C,kit)
  C.draught=p=>{
   const q=C.local(p),dx=q.x,dz=q.z-2.2
   let g=.014+.3*C.flow[0]/(1+1.6*(dx*dx+dz*dz)),through=0
   for(let i=1;i<7;i++){
    const o=spots[i],f=C.flow[i];if(!f)continue
    through+=f;g+=.8*f/(1+3.4*((q.x-o[0])**2+(q.z-o[2])**2)+(i>4?.8*(q.y-o[1])**2:0))
   }
   return min(.86,g+.05*min(1,through)*C.flow[0])
  }
  C.flow=[1,0,0,0,0,0,0]
  measure(C);return C
 }

 // What every leaf lets through, for the light, the ear and the draught.
 function measure(C){
  C.dirty=false
  const wide=smoothstep(C.door?.value??D.wide,.03,1.35),air=[wide],flow=[wide],shut=[0,0,0]
  let clear=0,wind=0
  for(const w of C.win){
   const a=smoothstep(w.shutter[-1].value,.02,1.3),b=smoothstep(w.shutter[1].value,.02,1.3),leaf=(a+b)/2
   const cloth=w.cover?.()??0,open=(smoothstep(w.sash[-1].value,.02,1.1)+smoothstep(w.sash[1].value,.02,1.1))/2
   w.open=open;w.day=(.045+.955*leaf);clear+=leaf/4
   air.push(w.day*(1-.7*cloth));flow.push(open*(.12+.88*leaf)*(1-.35*cloth));wind+=flow.at(-1)
   if(w.chink>=0)shut[w.chink]=(1-max(a,b))*(1-cloth*.8)
  }
  for(let i=0;i<2;i++){air.push(C.hatch[i]);flow.push(C.hatch[i]*.5);wind+=C.hatch[i]*.12}
  C.flow=flow;C.shut=shut
  C.air=.84*wide+.16*clear+.42*wind
  C.light.set({air,shut,door:1-smoothstep(C.door?.value??D.wide,.004,.09),gloom:.24+.5*(1-(s.tarp?.[C.id]?6:s.build[C.id+'roof']||0)/8),
   wick:C.sideCandle?.()??1,night:!!world.sky().night})
 }

 // ── The front door ───────────────────────────────────────────────────
 function frontDoor(C,shapes){
  const {id}=C,[px,,pz]=D.pin,root=C.wood.leaf(shapes.door,D.pin,'Cabin door '+id)
  const part=(g,at,name)=>{const o=new T.Group();o.name=name;o.position.set(at[0]-px,at[1],at[2]-pz);root.add(o);return C.wood.twin(o,g,new T.Matrix4().makeTranslation(-at[0],-at[1],-at[2]))}
  const glowRoot=edge(root,D.pin,doorEdge())
  const ring=part(shapes.ring,D.ring,'Latch ring'),bar=part(shapes.bar,D.bar,'Latch bar')
  const hinge=C.world(D.pin),voice=C.A?{hz:112,grit:.9,wood:true}:{hz:236,grit:.5}
  const handle=C.world([.4,1.2,2.33]),v=V(),e=V(),out=V(0,0,1).transformDirection(C.cabin.matrixWorld)
  const pegs=coatPegs.map(([x,y,z],i)=>{const q=hands.peg('door '+id+' '+i,C.world([x,y,z]),{yaw:C.h.angle+PI,r:.13,when:C.built,material:'wood'});q.local=V(x-px,y,z-pz);return q})
  let creaked=0,lift=0,goalLift=0,last=D.wide,left=null
  let t;t=C.door=hands.hinge('cabin door '+id,root,{min:0,max:D.wide,start:D.wide,glowRoot,mass:6.2,friction:.85,bounce:.07,drag2:.62,material:'wood',size:1.25,
   latchAt:0,latchPull:.045,creak:null,when:C.built,reach:2.6,cursor:'push',big:true,knob:[{at:[1.441,1.005,.031],out:[0,0,1],face:[0,1,0],r:.007,as:'sheet'},{at:[1.33,1.163,-.12],out:[0,0,-1],face:[0,1,0],r:.012,as:'sheet'}],
   shape:R=>[R.ColliderDesc.cuboid(.79,1.077,.036).setTranslation(.823,1.249,-.03),R.ColliderDesc.cuboid(.05,.06,.045).setTranslation(1.441,1.09,.04)],
   sounds:{
    start:()=>{goalLift=1},
    unlatch:(vol,p)=>{goalLift=1;clack(.32,p,near(root.position),.1)},
    latch:(vol,p)=>{clack(.5,p,near(root.position),.16);goalLift=.9},
    stop:(vol,p)=>{knock('wood',t.value<.1?'wood':'stone',min(1,vol*1.5),1.5,p,near(root.position))}},
   grabbed(){goalLift=1},
   dropped(x){goalLift=0;if(x<.03){t.latched=true;t.value=0;t.v=0;t.pose(0);t.changed(0);t.sounds.latch(.6,pan(handle))}},
   changed(x,quiet,speed=0){
    t??=this;root.getWorldPosition(v)
    if(!quiet&&walk.data&&x!==last)crowd(t,last,speed)
    if(quiet||t.goal!=null||hands.grip?.thing===t)left=t.value
    follow(root);follow(ring);follow(bar);C.dirty=true
    for(const q of pegs){q.at.copy(q.local).applyMatrix4(root.matrixWorld);q.yaw=C.h.angle+PI+t.value;if(q.on&&!quiet){q.on.svx+=cos(q.yaw)*speed*.02;q.on.svz-=sin(q.yaw)*speed*.02}}
    if(!quiet){
     creaked+=abs(t.value-last)
     const step=C.A?.045:.075
     if(creaked>step){creaked=0;groan(voice,abs(speed),.55,pan(handle),near(handle))}
    }
    last=t.value
   },
   stopped(edge,speed){
    if(speed<1.25)return
    // A slammed door shakes the panes and brings dust off the lintel.
    const hard=clamp((speed-1.2)/2.6,0,1),at=C.world(edge?[-1.9,2.1,2.2]:[0,2.34,2.36])
    world.emit('dust',{at,n:5+hard*12|0,box:edge?V(.1,.3,.1):V(.7,.02,.12),dir:V(0,-1,0),speed:.2,spread:.8})
    if(edge)return
    for(const w of C.win)if(!w.open)knock('glass','wood',.09+.2*hard,.5,pan(w.centre),near(w.centre))
    if(C.A&&hard>.35){const p=C.world([-3.7,1.95,.1]);for(const f of [392,466,587])chime(f*(.98+.04*random()),.1*hard,'pan',pan(p),near(p))}
    for(const w of C.win)w.kick=(w.kick||0)+.5*hard
    for(const c of C.candles||[])if(c.flame?.lit)c.flame.lean.set(out.x*-hard,out.z*-hard)
   },
   tick(dt){
    settle(t)
    // The bar lifts under the ring and drops of itself.
    if(t.latched&&!(hands.grip?.thing===t))goalLift=0
    else if(t.value>.03&&t.goal==null&&hands.grip?.thing!==t)goalLift=0
    if(abs(goalLift-lift)>.002){
     const from=lift;lift+=(goalLift-lift)*min(1,dt*(goalLift>lift?14:19))
     ring.rotation.z=-.62*lift;bar.rotation.z=.2*lift;root.updateMatrixWorld(true);follow(ring);follow(bar)
     if(from>.1&&lift<=.1&&t.value>.1)knock('iron','iron',.12,.12,pan(handle),near(handle))
    }
    if(!C.built()||t.latched)return
    const far=root.position.distanceTo(hands.camera.position);if(far>26)return
    // It stays where it was left and gusts only rock it. Barely ajar, it falls to.
    if(hands.grip?.thing===t||t.goal!=null)return
    const x=t.value;if(x>D.wide-.03&&t.v===0)return
    const w=world.wind(e.copy(root.position).addScaledVector(out,1.1)),a=C.h.angle
    const push=-(w.x*sin(a)+w.z*cos(a))*2.1*(.35+.65*sin(min(PI/2,x)))+.5*sin(world.now*.9+(C.A?0:2))*w.power*min(1.6,.6+C.flow[1]+C.flow[2]+C.flow[3]+C.flow[4])
    const slope=x>1.9?.5:x<.45?-.42:0
    const off=x-(left??=x),loose=x<.35
    if(!loose&&abs(off)>.15&&off*t.v>0)t.v*=-.25
    if((loose||abs(off)<.11||off*push<0)&&(abs(push+slope)>.95||t.moving&&abs(t.v)>.02)){t.v+=(push+slope)*dt;hands.physics?.movers.add(t);t.moving=true}
   }})
  t.latched=!!(s.things?.['cabin door '+id]&&t.value===0)
  t.room=C
  const entry=C.entry={cabin:C.h,x:hinge.x,z:hinge.z,length:D.length,half:.045,wide:D.wide,leaned:0,on:C.built,angle:()=>t.value,
   open(){if(t.goal!==t.max||t.latched){if(t.latched)t.sounds.unlatch(.5,pan(handle));t.latched=false;t.goal=t.max;hands.physics?.movers.add(t);t.moving=true;goalLift=1}},
   press(speed,at,dt){
    if(hands.grip?.thing===t)return
    if(t.latched||t.value<.02&&speed<0){
     // Shoulder on the boards, then the hand finds the latch.
     entry.leaned+=dt
     if(entry.leaned>.5){entry.leaned=0;entry.open()}
     return
    }
    entry.leaned=0
    if(t.goal!=null)return
    left=t.value;t.v+=(speed/max(.45,at)-t.v)*min(1,dt*7);hands.physics?.movers.add(t);t.moving=true
   }}
  const indoors=C.world([.45,0,.35]),step=C.world([.1,0,3.2])
  leaves.doors.push(entry)
  // Swinging towards someone, it makes them step back out of its arc. With no
  // room behind them it comes to rest against their shoulder.
  function crowd(t,from,speed){
   const b=leaves.body;if(!b||!entry.on())return
   const g=gap(entry,b.x,b.z)
   if(g.far>.255||g.side>0!==t.value>from)return
   // Back into the room as it opens, out onto the step as it shuts.
   const sgn=g.side>0?1:-1,nx=g.ez*sgn,nz=-g.ex*sgn,to=t.value>from?indoors:step
   let dx=to.x-b.x,dz=to.z-b.z,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l
   if(dx*nx+dz*nz<.3){dx+=nx*.8;dz+=nz*.8;l=Math.hypot(dx,dz)||1;dx/=l;dz/=l}
   const need=min(.09,(.262-g.far)/max(.3,dx*nx+dz*nz))
   if(!walk.shove(dx*need,dz*need)&&!walk.shove(nx*need,nz*need)||gap(entry,b.x,b.z).far<.17){t.value=from;t.v=0;t.pose(from)}
  }
 }

 // ── Shutters ─────────────────────────────────────────────────────────
 function shutter(C,w,k,shapes){
  const q=w.s[k],pin=shutterPin(w,k),id='shutter '+C.id+' '+w.key+' '+(k<0?'left':'right'),wide=3.09
  const root=C.wood.leaf(q.shutter,onWall(w,...pin),id),foot=shutterFoot(w),tall=(w.sill+w.h-.08-foot)/2,half=(w.w/2-.02)/2
  // The dog hangs on its own spike and is turned by the leaf's latch.
  const hook=new T.Group(),at=dogAt(w,k);hook.name=id+' dog'
  hook.position.copy(C.world(onWall(w,...at)));hook.quaternion.setFromAxisAngle(V(0,1,0),C.h.angle+w.turn);scene.add(hook)
  C.wood.twin(hook,shapes.dog,new T.Matrix4().makeTranslation(...dogOrigin.map(n=>-n)))
  const still=hook.quaternion.clone(),roll=new T.Quaternion(),axis=V(0,0,1)
  const seed=C.id.charCodeAt(0)*31+w.slot*7+k*3,oiled=seed%5===0,voice={hz:330+(seed*83%520),grit:.35+(seed%4)*.18}
  let turned=1,last=wide,creaked=0,banged=0
  const n=V(),dir=V(),across=C.h.angle+w.turn
  w.shutter??={}
  let t;t=w.shutter[k]=hands.hinge(id,root,{axis:V(0,k,0),min:0,max:wide,start:wide,glowRoot:edge(root,onWall(w,...pin),shutterEdge(w,k)),mass:2.7,friction:.8,bounce:.24,drag2:.5,material:'wood',size:.62,when:C.built,
   latched:true,latchPull:.05,creak:null,reach:2.75,sign:'turn',big:true,knob:{at:turnBy(w,[-k*(w.w/2+.003-.075),foot+.52,.05-.1]),axis:[0,1,0],out:turnBy(w,[0,0,-1]),r:.0056,as:'pinch'},
   shape:R=>[R.ColliderDesc.cuboid(...sized(w,half,tall,.03)).setTranslation(...turnBy(w,[-k*(half+.014),foot+tall,-.014]))],
   sounds:{
    start:null,
    unlatch:(vol,p)=>{turned=0;clack(.24,p,near(root.position),.09)},
    latch:(vol,p)=>{turned=t.value>1?1:0;clack(.26,p,near(root.position),.1)},
    stop:(vol,p)=>{if(world.now-banged>.12){banged=world.now;knock('wood',t.value>1?'stone':'wood',min(.9,vol*(t.free?.8:1.3)),.7,p,near(root.position))}}},
   // A push carries it over and the dog takes it. E turns the dog alone and
   // leaves the shutter to the wind.
   tap(){t.free=false;return false},
   act(){
    t.free=t.latched;t.latched=!t.free
    if(t.free){t.v=(t.value>1?-1:1)*.35;t.sounds.unlatch(.4,pan(root.position));hands.physics?.movers.add(t);t.moving=true}
    else if(t.value>.12&&t.value<wide-.12){t.goal=t.value>1.5?wide:0;t.latched=false;hands.physics?.movers.add(t);t.moving=true}
    else t.sounds.latch(.4,pan(root.position))
    hands.store(t)
   },
   grabbed(){t.free=false;if(t.latched&&t.value>1)turned=0},
   dropped(x){if(x<.09||x>wide-.09)t.goal=x>1?wide:0;else t.free=true},
   keep:()=>t.latched?1:0,
   restore(v){t??=this;t.latched=v==null?true:!!v;t.free=!t.latched;turned=t.latched&&t.value>1?1:0},
   changed(x,quiet,speed=0){
    t??=this;follow(root);C.dirty=true;t.latchAt=t.free?null:x>1.5?wide:0
    if(!quiet){creaked+=abs(x-last);if(creaked>(oiled?.3:.11)){creaked=0;groan(voice,abs(speed)*.6,oiled?.14:.34,pan(root.position),near(root.position))}}
    last=x
    if(!quiet)w.brush?.(k,x,speed)
   },
   stopped(edge,speed){if(speed>2.4&&!edge)knock('glass','wood',.12,.5,pan(w.centre),near(w.centre))},
   tick(dt){
    settle(t)
    const now=hook.userData.a??1
    if(abs(now-turned)>.004){const a=now+(turned-now)*min(1,dt*11);hook.userData.a=a;hook.quaternion.copy(still).multiply(roll.setFromAxisAngle(axis,(1-a)*1.45*k));hook.updateMatrixWorld(true);follow(hook)}
    if(t.latched||!t.shown||hands.grip?.thing===t||t.goal!=null)return
    if(root.position.distanceToSquared(hands.camera.position)>900)return
    // Gusts lift a loose shutter off the wall and let it fall back.
    const wd=world.wind(root.position),a=across+(k>0?PI:0)+k*t.value
    dir.set(cos(a),0,-sin(a));n.set(dir.z,0,-dir.x).multiplyScalar(k)
    const eddy=sin(world.now*2.3+seed)*sin(world.now*.83+seed*2)
    t.v+=((wd.x*n.x+wd.z*n.z)*2.4+eddy*wd.power*3.1+(t.value>2.2?.75:t.value<.5?-.3:0))*dt
    hands.physics?.movers.add(t);t.moving=true
   }})
  t.latchAt=t.value>1.5?wide:0
 }

 // ── Casements ────────────────────────────────────────────────────────
 function casement(C,w,k,shapes){
  const q=w.s[k],id='window '+C.id+' '+w.key+' '+(k<0?'left':'right'),wide=1.54
  const root=C.wood.leaf(q.sash,onWall(w,...sashPin(w,k)),id),ph=onWall(w,...sashPin(w,k))
  C.glass.twin(root,q.pane,new T.Matrix4().makeTranslation(-ph[0],-ph[1],-ph[2]))
  const wood=root.userData.proxies
  let knob=null,turn=0,last=0,creaked=0,left=null
  if(k>0){
   knob=new T.Group();knob.name=id+' button'
   const b=onWall(w,...buttonAt(w));knob.position.set(b[0]-ph[0],b[1]-ph[1],b[2]-ph[2]);knob.rotation.y=w.turn;root.add(knob);C.wood.twin(knob,shapes.button)
  }
  const half=(w.w-.25)/2,tall=(w.h-.259)/2,voice={hz:470+(w.slot*97+k*41+(C.A?0:130))%330,grit:.7,wood:w.slot%2===1}
  const grip=V(),mid=C.world(onWall(w,k*.25,w.sill+.7,-.22))
  w.sash??={}
  let t;t=w.sash[k]=hands.hinge(id,root,{axis:V(0,-k,0),min:0,max:wide,start:0,mass:1.15,friction:2.1,bounce:.12,drag2:1.6,material:'wood',size:.45,when:C.built,
   latched:true,latchAt:0,latchPull:.05,creak:null,reach:2.5,big:true,knob:knob&&{part:knob,at:[0,0,-.012],out:[0,0,-1],r:.011,as:'pinch'},
   shape:R=>[R.ColliderDesc.cuboid(...sized(w,half*.5+.0015,tall,.02)).setTranslation(...turnBy(w,[-k*(half*.5-.002),w.sill+.1+tall,.022]))],
   sounds:{start:null,
    unlatch:(vol,p)=>{turn=1;knock('iron','wood',.2,.1,p,near(root.position))},
    latch:(vol,p)=>{turn=0;knock('iron','wood',.26,.1,p,near(root.position));knock('glass','wood',.1,.4,p,near(root.position))},
    stop:(vol,p)=>{knock('wood',t.value<.1?'wood':'stone',vol*.8,.4,p,near(root.position));knock('glass','wood',vol*.5,.45,p,near(root.position))}},
   tap(){const other=w.sash[-k];if(k<0&&other.latched)other.sounds.unlatch(.3,pan(mid)),other.latched=false;return false},
   dropped(x){if(x<.04){t.value=0;t.v=0;t.latched=true;t.pose(0);t.changed(0);t.sounds.latch(.4,pan(mid))}},
   changed(x,quiet,speed=0){
    t??=this
    if(!quiet){
     // It comes to rest against whatever stands on the sill, a blind that is
     // down, or the leaf that shuts over it.
     const lim=limit(C,w,k)
     if(x>lim&&x>last){if(abs(speed)>.35)w.bump?.(k,abs(speed));t.value=x=max(last,lim);t.v=0;t.goal=null;t.pose(x)}
     if(k<0&&x>.004&&x<.13){const o=w.sash[1];if(o.value<x+.03){o.latched=false;o.value=x+.03;o.pose(o.value);o.changed(o.value,true)}}
     creaked+=abs(x-last);if(creaked>.09){creaked=0;groan(voice,abs(speed)*.7,.2,pan(mid),near(mid))}
    }
    for(const p of wood)p.userData.put()
    if(knob)follow(knob)
    if(quiet||t.goal!=null||hands.grip?.thing===t)left=x
    C.dirty=true;last=x
   },
   tick(dt){
    settle(t)
    if(knob){const g=t.latched?0:1,n=knob.userData.a??0;if(abs(n-g)>.004){knob.userData.a=n+(g-n)*min(1,dt*13);knob.rotation.z=-1.35*knob.userData.a;knob.updateMatrixWorld(true);follow(knob)}}
    if(t.latched||hands.grip?.thing===t||t.goal!=null||t.value<.03)return
    if(root.position.distanceToSquared(hands.camera.position)>200)return
    // The stay is stiff. A real blow rattles it about the place it was left.
    const off=t.value-(left??=t.value);if(abs(off)>.07&&off*t.v>0)t.v*=-.3
    const wd=world.wind(w.centre),into=-(wd.x*w.sun.x+wd.z*w.sun.z)
    const push=into*3.2*w.day+.8*sin(world.now*2.7+w.slot)*wd.power
    if(abs(push)>2.15&&(abs(off)<.05||off*push<0)){t.v+=push*dt;hands.physics?.movers.add(t);t.moving=true}
   }})
  t.latched=t.value<.01;turn=t.latched?0:1
  // Nobody reaches round it through the glass: a closed one is pushed open
  // from outside with a flat hand.
  const own=t.knob,out=onWall({...w,at:[0,0,0]},0,0,1);Object.defineProperty(t,'knob',{get(){
   if(t.value>.12)return own
   const e=C.local(hands.camera.position);return (e.x-w.at[0])*out[0]+(e.z-w.at[2])*out[2]>0?false:own
  }})
 }
 // How far a leaf can swing before it meets something.
 function limit(C,w,k){
  let far=1.54
  if(w.drop&&w.drop()>.24)far=min(far,.72)
  for(const o of hands.things){
   if(o.kind!=='loose'||!o.shown||o.held||abs(o.root.position.x-w.inside.x)>.9||abs(o.root.position.z-w.inside.z)>.9)continue
   const p=C.local(o.root.position);if(p.y<w.sill+.02||p.y>w.sill+1.1)continue
   // Into the frame of the wall, measured from the hinge.
   const c=cos(w.turn),q=sin(w.turn),dx=p.x-w.at[0],dz=p.z-w.at[2],x=dx*c-dz*q,z=dx*q+dz*c
   const u=(sashPin(w,k)[0]-x)*k,d=-.2-z,r=Math.hypot(u,d),size=o.size?min(.09,(o.box?o.box.max.x-o.box.min.x:.1)/2):.05
   if(r>(w.w-.25)/2+size*.7||u<-.02||d<-.05)continue
   far=min(far,max(0,Math.atan2(max(0,d-.03),max(.001,u))-(size+.012)/max(.1,r)))
  }
  return far
 }

 // Work on a cabin lays its tools out by an open door and folded shutters.
 // They stand that way until it is done, and then go back to how they were.
 function working(C,on){
  if(on===!!C.aside)return
  const list=[C.door,...C.win.flatMap(w=>[w.shutter[-1],w.shutter[1]])]
  if(on)C.aside=list.map(t=>[t.value,t.latched,t.free])
  list.forEach((t,i)=>{
   const [x,latched,free]=on?[t.home,t!==C.door,false]:C.aside[i]
   t.goal=null;t.v=0;t.value=t.last=x;t.latched=latched;t.free=free;t.pose(x);t.changed(x,true)
   // Its solid follows without the new angle being written down.
   t.moving=true;hands.physics?.movers.add(t)
  })
  if(!on)C.aside=null
  hands.shadow()
 }
 const at=(C,task)=>task&&(task.id?.[0]===C.id&&/^[AB](wall|gutter|home|roof|beam|lime|footing|treenail)/.test(task.id)||task.pos&&Math.hypot(task.pos.x-C.x,task.pos.z-C.z)<4.9)
 // Over the bare ruins hangs no shutter, from the first picture on.
 const stands=C=>{const on=C.built();reveal(C.fixed,on);if(C.wood.mesh.visible!==on)C.wood.mesh.visible=C.glass.mesh.visible=on;return on}
 for(const id in rooms)stands(rooms[id])
 let poll=0
 world.rules.push((dt,t)=>{
  poll-=dt
  for(const id in rooms)if(rooms[id].built())working(rooms[id],!!at(rooms[id],hands.task))
  for(const id in rooms){
   const C=rooms[id]
   if(stands(C))glow(C)
   if(C.dirty||poll<0)measure(C)
  }
  if(poll<0){poll=.4;rain(rooms)}
 })
 // The panes show what burns behind them, and the yard gets its share.
 function glow(C){
  const i=C.A?0:1;let sills=0;for(const c of C.candles)if(c.flame.lit)sills+=c.flame.heat??1
  C.light.shine(min(1.15,.62*hearts.lamp.value[i].w+.26*hearts.fire.value[i].w+.05*sills),s.hour,C.glass.mesh.material)
 }
 // Rain finds an open window and wets the sill.
 function rain(rooms){
  if(!world.sky().rain)return
  for(const id in rooms){
   const C=rooms[id];if(!C.built())continue
   for(const w of C.win)if(w.open>.2&&w.day>.4&&random()<.5&&w.inside.distanceToSquared(hands.camera.position)<60){
    const at=C.world(onWall(w,(random()-.5)*.8,w.sill+.1,-.1-random()*.36))
    world.mark('wet',at,V(0,1,0),.02+.03*random());world.emit('drop',{at,n:2,dir:V(0,1,0),speed:.4,spread:.8,floor:at.y})
    if(random()<.5)breath(3100,.012*near(at),.02,0,1.2,pan(at))
   }
  }
 }
 kit.rooms=rooms
}
// An undrawn outline that only takes the light under the hand.
const edge=(root,pivot,g)=>{const o=new T.Group(),m=new T.Mesh(g);m.position.set(...pivot.map(n=>-n));m.layers.disableAll();o.add(m);root.add(o);return o}
// A point of the wall frame, turned into the frame of the leaf's root.
const turnBy=(w,[x,y,z])=>{const c=cos(w.turn),s=sin(w.turn);return [x*c+z*s,y,z*c-x*s]}
// Width and thickness of a leaf there. In a side wall they change places.
const sized=(w,x,y,z)=>abs(sin(w.turn))>.7?[z,y,x]:[x,y,z]

// Take the fixed leaves out of the cabin batches. The miniature on the
// workbench borrows those batches, so it keeps a copy of what was removed.
function removeOld(cabin,id,A){
 const kept=new Map(),p=V()
 const mesh=k=>cabin.getObjectByName(id+'/'+k)
 const take=(m,list)=>{
  if(!list.length)return 0
  const g=m.geometry,pos=g.attributes.position,store=kept.get(m)||kept.set(m,[]).get(m)
  for(const t of list){for(let k=0;k<3;k++)store.push(3*t+k)}
  kept.set(m,store);return list.length
 }
 const inBoxes=(m,boxes)=>{
  const pos=m.geometry.attributes.position,list=[]
  for(let t=0;t<pos.count/3;t++)if(boxes.some(b=>[0,1,2].every(k=>b.containsPoint(p.fromBufferAttribute(pos,3*t+k)))))list.push(t)
  return take(m,list)
 }
 // The open door shares its corner with the hinge pins. Find its run instead.
 const run=(m,count,box)=>{
  const pos=m.geometry.attributes.position,has=i=>box.containsPoint(p.fromBufferAttribute(pos,i))
  for(let i=0;i+count<=pos.count;i+=3){
   if(!has(i)||!has(i+count-1))continue
   let j=1;while(j<count&&has(i+j))j++
   if(j===count)return take(m,Array.from({length:count/3},(_,n)=>i/3+n))
   i+=j-j%3
  }
  return 0
 }
 const box=(a,b)=>new T.Box3().setFromPoints([V(...a),V(...b)])
 const wall=(w,x0,y0,z0,x1,y1,z1)=>box(onWall(w,x0,y0,z0),onWall(w,x1,y1,z1))
 const doorBox=box([-2.229,.139,1.819],[-.778,2.336,2.421])
 const n=[run(mesh('larch'),900,doorBox),run(mesh('iron'),2256,doorBox)]
 const leaf=windows.flatMap(w=>[-1,1].map(k=>{const xs=[k*w.w/2-k*.0125,k*(w.w+.0)].map(x=>x);return wall(w,k*(w.w/2-.025),w.sill+.08,.06,k*(w.w/2+.63),w.sill+w.h-.08,.19)}))
 const frame=windows.map(w=>{const e=(w.w-.25)/2+.0009;return wall(w,-e,w.sill+.05,-.28,e,w.sill+w.h,-.146)})
 for(const k of ['larch','iron'])n.push(inBoxes(mesh(k),leaf))
 for(const k of ['larch','plain','glass'])n.push(inBoxes(mesh(k),frame))
 const cloth=windows.map(w=>wall(w,-.56,w.sill+.1,-.448,.56,w.sill+w.h-.12,-.31))
 for(const k of A?['ticking']:['ticking','larch','plain','iron'])n.push(inBoxes(mesh(k),cloth))
 const wax=windows.map(w=>wall(w,-.236,w.sill+.098,-.388,-.078,w.sill+.396,-.230))
 for(const k of ['iron','plain','glow'])n.push(inBoxes(mesh(k),wax))
 let panel=0
 for(const m of cabin.children)if(m.isMesh&&m.name.startsWith(id)&&m.name.endsWith('/plain'))panel+=inBoxes(m,[box([-4,3.7,-.45],[-3.6,4.8,.45]),box([3.6,3.7,-.45],[4,4.8,.45])])
 n.push(panel)
 if(n.includes(0))console.warn('Openings '+id+': a fixed leaf was not found',n.join())
 const glass=mesh('glass').material
 for(const [m,index] of kept){
  const g=m.geometry,copy=new T.BufferGeometry()
  for(const [name,a] of Object.entries(g.attributes)){
   const out=new a.array.constructor(index.length*a.itemSize)
   index.forEach((i,j)=>{for(let k=0;k<a.itemSize;k++)out[j*a.itemSize+k]=a.array[i*a.itemSize+k]})
   copy.setAttribute(name,new T.BufferAttribute(out,a.itemSize,a.normalized))
  }
  const a=g.attributes.position
  for(let i=0;i<index.length;i+=3)for(let k=1;k<3;k++)a.setXYZ(index[i+k],a.getX(index[i]),a.getY(index[i]),a.getZ(index[i]))
  a.needsUpdate=true
  // Never drawn at full size.
  const twin=new T.Mesh(copy,m.material)
  twin.name=id+'/'+m.name.split('/')[1]+' of the leaves';twin.visible=false;twin.castShadow=m.castShadow;twin.userData.touch='miniature'
  cabin.add(twin)
 }
 return {glass,counts:n}
}
