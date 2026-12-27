import * as T from 'three'
import {appraise,quill,tips,turned} from './clasp.js'
import {within as reaches,aimed,drop,flight,slant,lipOf} from './pour.js'

// How a held thing rides at the side of the view. Its grip hangs on a spring
// fixed to the head, so steps, turns and weight show without any jitter from
// the frame rate, and a wall draws the arm in before anything reaches it.
const {clamp,lerp,smoothstep:ease}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
const {sin,cos,abs,min,max,hypot,exp}=Math,UP=V(0,1,0),X=V(1,0,0),Z=V(0,0,1)
// Where the grip sits for each way of holding, right, up and ahead.
const seat={handle:[.215,-.185,-.47],bail:[.205,-.095,-.53],shaft:[.225,-.215,-.50],wrap:[.185,-.19,-.47],palm:[.18,-.17,-.45],pinch:[.15,-.135,-.42],edge:[.155,-.155,-.47],under:[.165,-.25,-.50],two:[0,-.24,-.52],tray:[0,-.24,-.52],knob:[.18,-.12,-.46],write:[.135,-.150,-.40],open:[.125,-.175,-.42]}

export function riding({game,walk}){
 const {camera}=game
 let yaw0=null,pitch0=0,yr=0,pr=0,phase=0,lx=0,lz=0,pace=0,fwd=0,vf=0,surge=0
 // Felt once a frame, whether anything is held or not.
 function feel(dt){
  const {x,z,yaw,pitch,vx,vz}=walk.data
  if(yaw0===null){yaw0=yaw;pitch0=pitch;lx=x;lz=z}
  const k=1-exp(-dt/.05),h=max(dt,.004),turn=Math.atan2(sin(yaw-yaw0),cos(yaw-yaw0))
  yr+=(clamp(turn/h,-7,7)-yr)*k;pr+=(clamp((pitch-pitch0)/h,-5,5)-pr)*k;yaw0=yaw;pitch0=pitch
  const step=hypot(x-lx,z-lz);lx=x;lz=z
  if(step<.5)phase+=step*3.81
  pace+=(min(1.4,step<.5?step/h/2.16:0)-pace)*(1-exp(-dt/.12))
  // Setting off and stopping push a hanging thing back and forth.
  fwd=-(vx*sin(yaw)+vz*cos(yaw));vf+=(fwd-vf)*(1-exp(-dt/.09));surge=(fwd-vf)/.09
 }
 const within=(o,root)=>{for(;o;o=o.parent)if(o===root)return true;return false}
 const apart=new T.Matrix4(),qs=new T.Quaternion(),q=new T.Quaternion(),r=new T.Quaternion(),flat=new T.Quaternion(),tilt=new T.Quaternion(),act=new T.Quaternion(),g=V(),goal=V(),t1=V(),t2=V(),lean=V(),eye=V(),lip=V()
 // The way a thing is turned in the hand, relative to the way you face.
 function manner(t,left){
  const f=appraise(t),rel=new T.Quaternion(),side=left?-1:1
  if(f.kind==='tray'){
   // Flat before the body with its longer side across, tilted a little so that
   // the upper face is seen. One that leaned on a wall is laid down first.
   const n=f.axes[2].d,l=f.axes[0].d,u=abs(n.y)>.5?Math.sign(n.y):Math.sign(n.z)||1,s=Math.sign(abs(l.x)>.5?l.x:l.z)||1
   return turned([n.x*u,n.y*u,n.z*u],[0,.97,.24],[l.x*s,l.y*s,l.z*s],[1,0,0])
  }
  if(t.gripTurn||t.face!=null&&f.kind!=='handle'&&f.kind!=='bail'){rel.setFromAxisAngle(UP,t.face||0);if(t.gripTurn)rel.multiply(t.gripTurn);return rel}
  // A pencil lies in the hand that writes with it, a coin shows its face.
  if(f.kind==='write')return t.gripSide?turned(f.axis.toArray(),[quill.x*side,quill.y,quill.z],t.gripSide,[-.5*side,.6,.4]):rel.setFromUnitVectors(f.axis,t2.copy(quill).setX(quill.x*side))
  if(f.kind==='pinch'&&!f.r&&f.dims[2]<.42*f.dims[1])return rel.setFromUnitVectors(f.axes[2].d,t2.set(-tips.away[0]*side,-tips.away[1],-tips.away[2]).normalize())
  if(f.kind==='handle'&&f.out){const o=f.out;return rel.setFromAxisAngle(UP,Math.atan2(o.z,o.x)-Math.atan2(.30,side))}
  if(f.kind==='bail'){
   // The bar lies across the view, a little askew. Its front stays in front.
   const a=t1.copy(f.axis);if(t.gripRest)a.applyQuaternion(t.gripRest);let w=Math.atan2(a.z,a.x)-Math.atan2(-.72,side);w=Math.atan2(sin(w),cos(w));if(abs(w)>Math.PI/2)w-=Math.sign(w)*Math.PI
   return rel.setFromAxisAngle(UP,w)
  }
  if(f.kind==='shaft'||f.kind==='pinch'&&f.r){
   const long=f.dims[0],to=f.kind==='pinch'?t2.set(-.34*side,.80,-.50):long<.55?t2.set(-.20*side,.70,-.68):long<1.15?t2.set(-.13*side,.88,-.45):t2.set(-.07*side,.97,-.22)
   return rel.setFromUnitVectors(f.axis,to.normalize())
  }
  // The side that gets bitten first is turned towards the mouth.
  if(t.bites!=null&&(f.kind==='palm'||f.kind==='under'))return rel.setFromAxisAngle(UP,-Math.PI/2+.25*side)
  if(f.kind==='two'&&f.box.max.z-f.box.min.z>(f.box.max.x-f.box.min.x)*1.25)rel.setFromAxisAngle(UP,Math.PI/2)
  return rel
 }
 function begin(t,left){
  const f=appraise(t),rel=manner(t,left),o=t.ride={rel,left,f,off:V(),vel:V(),now:t.root.quaternion.clone().premultiply(q.setFromAxisAngle(UP,-walk.data.yaw)),px:0,pz:0,vx:0,vz:0,pull:1,tip:0,over:0,sup:0,nod:0,fresh:true,mouth:null,q:new T.Quaternion()}
  // Turned this way when it is put down again.
  if(t.face==null&&!t.gripTurn&&(f.kind==='handle'||f.kind==='bail'))t.turned=2*Math.atan2(rel.y,rel.w);else t.turned=0
  o.at=anchor(t,f,rel,left);o.hold=t.hold&&[...t.hold];o.turn=t.gripTurn?.clone().invert()
  return o
 }
 function anchor(t,f,rel,left){
  const side=left?-1:1,s=seat[f.kind]||seat.palm,p=V(...s),half=Math.tan(camera.fov*Math.PI/360)*-p.z*camera.aspect
  if(f.kind==='two'){const d=f.dims[0];const deep=min(f.dims[1],.36);p.z=-(.46+deep*.6);p.y=-(.125+min(.24,(f.box.max.y-f.box.min.y)*.5))-(d>.5?.03:0)}
  if(f.kind==='tray'){
   // Low before the body, far enough away for both hands to be seen.
   p.z=-clamp(max(.5+min(.14,f.dims[1]*.2),f.dims[0]*.5/(Math.tan(camera.fov*Math.PI/360)*max(1,camera.aspect)*.8)),.46,.86)}
  if(t.hand)p.set(...t.hand)
  else if(t.hold&&!['write','open','two','tray'].includes(f.kind)){
   // A place chosen for the thing itself. Keep the hand in sight.
   const at=t2.copy(f.at).applyQuaternion(rel)
   p.set(t.hold[0],t.hold[1],t.hold[2]).add(at)
   p.x=clamp(p.x,.10,.30);p.y=clamp(p.y,-.30,t.gripTurn?.02:-.075);p.z=clamp(p.z,-.78,t.gripTurn?-.30:-.40)
  }else if(f.kind!=='two'&&f.kind!=='tray')p.y-=min(.05,(t.mass||.2)*.012)
  // On a narrow screen everything comes in towards the middle.
  const tight=clamp(half/.40,.42,1);p.x*=tight*side;if(camera.aspect<1){p.y*=1.42;p.z*=1.2;if(f.kind==='bail')p.x*=.8}
  return p
 }
 // A pail or a watering can is tipped with both hands. The lip goes out to the
 // side of the hand that holds it and the base to the other hand, so neither
 // arm has to pass the vessel and the water is seen from the side. A can held
 // from above pours ahead and a little across with one hand, or that arm would
 // hide the rose. Farther across, the rear handle meets the sleeve.
 function stance(t,o,v,slung,side){
  const above=!slung&&o.f.at.y>v.rim&&hypot(o.f.at.x-v.centre[0],o.f.at.z-v.centre[1])<v.radius
  const D=(slung?V(.93*side,0,.36):above?V(-.50*side,0,-.86):V(.86*side,0,-.50)).normalize(),yaw=2*Math.atan2(o.rel.y,o.rel.w),turn=(x,z)=>{const a=Math.atan2(D.x,D.z)-Math.atan2(x,z)-yaw;return Math.atan2(sin(a),cos(a))}
  let x=0,z=1;if(slung){if(abs(turn(0,-1))<abs(turn(0,1)))z=-1}else{const l=hypot(v.tip[0],v.tip[2]);x=v.tip[0]/l;z=v.tip[2]/l}
  const rel=new T.Quaternion().setFromAxisAngle(UP,turn(x,z)+yaw),axis=V().crossVectors(UP,D)
  // Where the other hand helps: a handle at the back, or the base near its
  // lower edge and close to you, so the wrist is already past the rim.
  const b=v.radius*.36,brace=above?null:t.brace||{kind:'base',at:V(x*b-z*b*1.25*side,.004,z*b+x*b*1.25*side)}
  return {rel,D,axis,z,brace,lean:new T.Quaternion().setFromAxisAngle(axis,slung?1:.6).multiply(rel),fits:null}
 }
 // Point of the thing that the hand holds, from its origin, in world axes.
 function grip(t,o,out){
  const {f}=o
  if(f.part===t.root)return out.copy(f.at).applyQuaternion(t.root.quaternion)
  if(o.bond)return out.copy(f.at).applyMatrix4(o.bond).applyQuaternion(t.root.quaternion)
  f.part.updateWorldMatrix(true,false)
  return f.part.getWorldQuaternion(r),out.copy(f.at).applyQuaternion(r).add(f.part.getWorldPosition(t1)).sub(t.root.position)
 }
 // The hand that holds a thing belongs in the picture, however low or wide
 // the thing itself hangs and wherever the head is turned.
 function sight(t,f,side,k){
  const s=t.shaped;if(!s||k<=0)return
  if(f.part===t.root)r.copy(t.root.quaternion);else f.part.getWorldQuaternion(r)
  r.premultiply(q.copy(camera.quaternion).invert())
  const high=Math.tan(camera.fov*Math.PI/360),wide=high*camera.aspect*.80;let lift=-1e3,high1=-1e3,push=0,back=0
  for(const h of [s.right,s.left])if(h){
   t1.copy(h.palm).sub(f.at).applyQuaternion(r).add(goal);const z=max(.2,-t1.z),w=h.side*side*t1.x-wide*z
   lift=max(lift,-t1.y-high*.64*z);high1=max(high1,t1.y-high*.10*z);if(w>0){if(h.side>0)push=w;else back=w}
  }
  // Two hands farther apart than the picture is wide are held farther away.
  if(push&&back)goal.z-=min(.25,(push+back)*.5/wide)*k
  else goal.x-=(push-back)*side*k
  goal.y+=lift>0?lift*k:-min(-lift,max(0,high1))*k
 }
 // hover: what lies under the pointer, so that a jug is brought over a cup.
 function carry(t,dt,{busy=false,cock=0,hover=null,sweep}={}){
  const o=t.ride&&t.ride.left===busy?t.ride:begin(t,busy),{f}=o,side=busy?-1:1,m=t.mass||.2
  const yaw=walk.data.yaw,src=t.pourer?.()||t
  // The upper half of a moka pot stands on the half that is held.
  if(src!==t){t.root.updateWorldMatrix(true,false);src.root.updateWorldMatrix(true,false);apart.copy(t.root.matrixWorld).invert().multiply(src.root.matrixWorld)}
  // Held by a part that only stands on it. That part follows a moment later.
  if(!within(f.part,t.root)){t.root.updateWorldMatrix(true,false);f.part.updateWorldMatrix(true,false);(o.bond??=new T.Matrix4()).copy(t.root.matrixWorld).invert().multiply(f.part.matrixWorld)}
  // ── Turn
  // Over the cup first, then tilt. The other order waters the table.
  const over=t.pouring&&src.vessel&&reaches(camera.position,hover,src.vessel)
  o.over+=((t.pouring?1:0)-o.over)*(1-exp(-dt*(t.pouring?7.5:6)))
  const tipped=t.pouring?over?ease(o.over,.8,.975):1:0
  o.tip+=(tipped-o.tip)*(1-exp(-dt*(t.pouring?5.2:8)));t.tip=o.tip
  const twist=(t.yaw||0),shown=Math.sign(twist)*(1-exp(-abs(twist)*.6))*.55
  // A pail hangs from its bail and tips between the ears.
  const slung=f.kind==='bail'&&f.part!==t.root&&src.vessel&&!src.vessel.tip
  const both=t.pouring&&(slung||src.vessel?.rose)?o.stance??=stance(t,o,src.vessel,slung,side):o.over>.1?o.stance:null
  if(both)o.now.slerp(both.rel,1-exp(-dt*9))
  else o.now.slerp(q.copy(o.rel).premultiply(r.setFromAxisAngle(UP,shown)),1-exp(-dt*11))
  flat.setFromAxisAngle(UP,yaw)
  // Lag and weight lean it a few degrees. A thing on a bail swings instead.
  if(f.kind==='bail'){
   // It hangs from the hand, bail and all, and comes to rest within a second.
   const len=f.part===t.root?max(.12,(f.at.y-f.box.min.y)*.62):clamp((t.size||.3)*.5,.12,.36),w2=9.81/len,n=max(1,Math.ceil(dt/.006)),h=dt/n
   const ax=clamp(-surge*.62,-4,4)+1.1*pace*sin(phase),az=clamp(yr*.95,-3,3)*(1+pace*.4)+.55*pace*sin(phase*.5)
   for(let i=0;i<n;i++){o.vx+=(-w2*o.px-2.6*o.vx+ax/len*.34)*h;o.vz+=(-w2*o.pz-2.6*o.vz+az/len*.34)*h;o.px+=o.vx*h;o.pz+=o.vz*h}
   o.px=clamp(o.px,-.42,.42);o.pz=clamp(o.pz,-.42,.42)
  }
  o.q.copy(flat).multiply(o.now)
  tilt.setFromAxisAngle(X,o.px+clamp(-o.vel.z*.05-o.off.y*.5,-.12,.12)).multiply(q.setFromAxisAngle(Z,o.pz-clamp(o.vel.x*.07,-.14,.14)))
  // It leans further as it empties, the way anyone pours.
  const spill=(t.tilt||0)+o.tip*(src.vessel&&!src.vessel.rose?slant(src.vessel):t.pourTilt??1.5)
  // From a handle it pours across the body, from a bail or bowl it pours away.
  const across=f.kind==='handle'||f.kind==='wrap'||f.kind==='palm'
  // The bail leans after the water and leaves the raised rim its room.
  if(slung)t.swing=both?both.z*(.5*o.tip-spill):0
  if(spill)tilt.multiply(both?q.setFromAxisAngle(both.axis,spill):across?q.setFromAxisAngle(Z,spill*side):q.setFromAxisAngle(X,-spill))
  let up=0,nod=0
  if(o.mouth){
   const u=(o.mouth.age+=dt)/o.mouth.time;up=u<.72?1:0;nod=u>.12&&u<.66?o.mouth.tilt:0
   if(!o.mouth.met&&u>=o.mouth.at){o.mouth.met=true;o.mouth.done?.()}
   if(!t.root.parent||t.gone!=null)return
   if(o.mouth&&u>=1)o.mouth=null
  }
  // A second bite carries on from wherever the hand is by then.
  o.sup+=(up-o.sup)*(1-exp(-dt*(up?13:8)));o.nod+=(nod-o.nod)*(1-exp(-dt*11));const sup=o.sup<.004?0:o.sup
  if(abs(o.nod)>.001)tilt.multiply(q.setFromAxisAngle(X,o.nod))
  // A blow or a shake turns the thing and the hand together.
  if(t.gripTurn){act.copy(t.gripTurn);if(o.turn){act.multiply(o.turn);if(t.face)act.premultiply(q.setFromAxisAngle(UP,t.face)).multiply(q.invert())}}else act.identity()
  t.root.quaternion.copy(flat).multiply(tilt).multiply(act).multiply(o.now)
  t.root.updateMatrixWorld(true)
  grip(t,o,g)
  // ── Place
  goal.copy(o.at);if(both)goal.lerp(t1.set(.04*side,-.17,-.68),o.over);else{goal.y+=.05*o.tip*(t.pouring&&!across?1:.4);goal.z-=.06*o.tip;goal.x-=.05*o.tip*side}
  goal.y+=.055*cock;goal.z+=.17*cock;goal.x+=.05*cock*side
  // A stab, a stroke or a scribble moves the place it is held at.
  if(o.hold&&t.hold){goal.x+=(t.hold[0]-o.hold[0])*side;goal.y+=t.hold[1]-o.hold[1];goal.z+=t.hold[2]-o.hold[2]}
  if(o.over>.02&&src.vessel){
   // Bring the lower lip over whatever is being pointed at.
   const v=src.vessel
   if(reaches(camera.position,hover,v)){
    qs.copy(t.root.quaternion);if(src!==t)qs.multiply(q.setFromRotationMatrix(apart))
    lipOf(v,qs,lip,lean);if(src!==t)lip.add(t1.setFromMatrixPosition(apart).applyQuaternion(t.root.quaternion))
    // It leaves the lip with some speed, so the lip stays that much behind.
    const high=drop(v,!!hover.thing?.vessel);eye.copy(aimed(hover)).addScaledVector(UP,high).addScaledVector(lean,-flight(v)*high).sub(lip).add(g)
    camera.worldToLocal(eye);eye.z=clamp(eye.z,-1.86,-.34);eye.y=clamp(eye.y,-.75,max(.38,-.57*eye.z));eye.x=clamp(eye.x,-.42,.46)
    goal.lerp(eye,o.over)
   }
  }
  if(sup>0){
   // To the lips: the near rim of a cup, the middle of a loaf.
   const v=t.vessel;if(v)lip.set(v.centre[0],v.rim,v.centre[1]).applyQuaternion(t.root.quaternion).add(t2.set(0,0,v.radius*.9).applyQuaternion(flat));else lip.copy(f.mid).applyQuaternion(t.root.quaternion)
   eye.copy(g).sub(lip).applyQuaternion(r.copy(camera.quaternion).invert()).add(t2.set(0,-.092,v?-.125:-.165-min(.05,(t.size||.1)*.3)))
   goal.lerp(eye,sup)
  }
  sight(t,f,side,(1-o.over)*(1-sup)*(1-cock))
  // Keep clear of walls, posts and the table when leaning over it.
  let free=1
  // While it pours the pointer has already found a clear way there.
  if(sweep&&o.over<.25){
   camera.getWorldPosition(eye);eye.y-=.12
   t1.copy(goal).applyMatrix4(camera.matrixWorld);const far=t1.distanceTo(eye),ball=clamp((t.size||.1)*.36,.045,.13)
   t1.sub(eye).divideScalar(far||1);const hit=sweep(eye,t1,far+.05,ball,t)
   if(hit!=null&&hit<far+.05)free=clamp((hit-.01)/(far+.05),.30,1)
  }
  o.pull+=(free-o.pull)*(1-exp(-dt*(free<o.pull?24:7)))
  if(o.pull<.999)goal.lerp(t1.set(.17*side,-.30,-.20),1-o.pull)
  // A handle that starts far away must not whip past the hand.
  if(o.fresh){o.fresh=false;o.off.copy(t.root.position).add(g);camera.worldToLocal(o.off).sub(goal);o.vel.set(0,0,0)}
  const w=13.5/(1+m*.10),far=o.off.length(),z=lerp(m>.7?.60:.74,1,clamp((far-.07)/.22,0,1))
  const tx=clamp(yr*.0135,-.05,.05)*side*side+.0065*pace*sin(phase*.5),ty0=clamp(-pr*.012,-.04,.04)-.0085*pace*sin(phase-.5)-.004*pace*min(2,m),tz=clamp(surge*.0022,-.03,.03)
  // Nobody holds a cup perfectly still.
  o.age=(o.age||0)+dt;const life=.0011*sin(o.age*1.7)+.0007*sin(o.age*2.9+1)
  const n=max(1,Math.ceil(dt/.005)),h=dt/n
  for(let i=0;i<n;i++){
   o.vel.x+=((tx-o.off.x)*w*w-2*z*w*o.vel.x)*h;o.vel.z+=((tz-o.off.z)*w*w-2*z*w*o.vel.z)*h
   // Up first, so it clears the table edge on the way.
   const wy=w*1.22;o.vel.y+=((ty0+life-o.off.y)*wy*wy-2*z*wy*o.vel.y)*h
   o.off.addScaledVector(o.vel,h)
  }
  goal.add(o.off).applyMatrix4(camera.matrixWorld)
  t.root.position.copy(goal).sub(g);t.root.updateMatrixWorld(true)
  ;(t.lag??=V()).copy(t.root.position)
 }
 // Lift it to the mouth and back. done runs when it gets there.
 function taste(t,{tilt=0,time=.95,at=.42,done}={}){
  if(!t.ride){done?.();return}
  if(t.ride.mouth&&!t.ride.mouth.met)t.ride.mouth.done?.()
  t.ride.mouth={age:0,tilt,time,at,done,met:false}
 }
 return {feel,carry,taste,grip,begin,get pace(){return pace},get yawRate(){return yr}}
}
