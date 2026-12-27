import * as T from 'three'
import {cloth,lengths} from './tandemCloth.js'

const {cos,sin,PI,min,max,abs,sqrt,hypot,exp,atan2}=Math
const {clamp,lerp,smoothstep}=T.MathUtils
const V=(...a)=>new T.Vector3(...a)
const wrap=a=>atan2(sin(a),cos(a))

// A pair of two-link chains on each side. The outward knee/elbow pole
// chooses the bend, even with a hand straight out in front of the coat.
function person(game,suit,host){
 const {root,bone,body,arm}=suit
 const up=V(0,1,0),side=V(),along=V(),pole=V(),normal=V(),spare=V(),offset=V()
 const upper=V(),joint=V(),end=V(),ankle=V(),spot=V(),aim=V(),touch=V(),tip=V(),grip=V()
 const frame=new T.Matrix4(),q=new T.Quaternion(),a=new T.Quaternion(),b=new T.Quaternion()
 const xAxis=V(1,0,0),forward=V(0,0,-1),floor={},ways=game.walk.ways
 const last=V(),local=V(),feet=[V(),V()],shoe=V()
 const held=[null,null],phaseOf=s=>phase+(s===1?.5:0)
 let phase=0,swing=0,breathe=host?.95:0,started=false,waist=0,action='',seat='',reach=0
 function stretch(o,p,r,length){
  o.position.copy(p);along.subVectors(r,p)
  o.scale.y=along.length()/length
  o.quaternion.setFromUnitVectors(up,along.normalize())
 }
 function bend(start,goal,L,R,out){
  along.subVectors(goal,start)
  const d=clamp(along.length(),abs(L-R)+.003,L+R-.0001)
  if(along.lengthSq()<1e-9)along.set(0,-1,0)
  else along.normalize()
  goal.copy(start).addScaledVector(along,d)
  const f=(d*d+L*L-R*R)/(2*d)
  out.addScaledVector(along,-along.dot(out))
  if(out.lengthSq()<1e-6)out.set(1,0,0).addScaledVector(along,-along.x)
  joint.copy(start).addScaledVector(along,f).addScaledVector(out.normalize(),sqrt(max(0,L*L-f*f)))
 }
 function leg(s,p,low,lying,c,stride){
  const boot=bone['boot'+s],f=feet[s<0?0:1]
  const t=phaseOf(s)%1,z=cos(t*2*PI)*stride*.298
  // The planted foot stays on its patch. Release it on the swing,
  // a direction reversal or a turn, so ankles cannot wind up in place.
  const lift=max(0,-sin(t*2*PI))*stride
  const toe=lying?-1.315:low?-.394:s===1?min(0,bone.coat.position.z*.58):0
  shoe.set(s*(low?.144:.105)+z*c.x,0,toe+z*c.z)
  local.copy(shoe).applyQuaternion(root.quaternion).add(root.position)
  if(!started||low||stride<.04||lift>.015||local.distanceToSquared(f)>.32**2){
   f.copy(local)
  }else{
   f.y=p.y
   shoe.copy(f).sub(root.position).applyAxisAngle(up,-waist)
  }
  // Do not plant on the high side of a nearby wall or on the seat.
  const height=ways.stand(f.x,p.y,f.z,.42,floor)
  let y=height.surface==='wall'||abs(height.y-p.y)>.36||low?0:height.y-p.y
  const tx=f.x-.12*sin(waist),tz=f.z-.12*cos(waist)
  const front=ways.stand(tx,p.y,tz,.42,floor)
  const delta=front.y-p.y-y
  const tilt=!low&&front.surface!=='wall'&&abs(delta)<.102?atan2(delta,.12):0
  if(lying)y=bone.coat.position.y-.07
  boot.position.set(shoe.x,y+lift*.12,shoe.z)
  boot.rotation.set(lying?1.18:tilt+lift*.16,-.079*s,0,'YXZ')
  upper.copy(bone.coat.position);upper.x+=s*.094
  ankle.set(0,.102,0).applyQuaternion(boot.quaternion).add(boot.position)
  pole.set(s*.135,.1,-1)
  if(lying)pole.set(.09*s,1,0)
  bend(ankle,upper,.4,.434,pole)
  stretch(bone['calf'+s],ankle,joint,.4)
  stretch(bone['thigh'+s],joint,boneEnd(s),.434)
 }
 // Find the fingertip in palm coordinates from exactly the same three
 // joints used in fingers(). Subtract the offset before solving the elbow.
 const pad=V(-.0315,.083,0)
 q.setFromAxisAngle(forward,-.08)
 for(const length of lengths[0]){
  q.multiply(a.setFromAxisAngle(xAxis,-.04))
  pad.addScaledVector(spare.copy(up).applyQuaternion(q),length)
 }
 function boneEnd(s){return spare.copy(bone.coat.position).setX(bone.coat.position.x+s*.094)}
 function fingers(s,hand,curve,point){
  for(let i=0;i<5;i++){
   const thumb=i===4,n=thumb?2:3
   const x=thumb?-.036:(i-1.5)*.021,y=thumb?.033:i===1?.086:i===3?.074:.083
   offset.set(x*s,y,thumb?-.012:0).applyQuaternion(hand.quaternion).add(hand.position)
   q.copy(hand.quaternion).multiply(a.setFromAxisAngle(forward,s*(thumb?-.64:(i-1.6)*.05)))
   for(let j=0;j<n;j++){
    const digit=bone['finger'+s+'.'+i+'.'+j]
    const k=thumb?.26+curve*.34:!i&&point?.04:.08+curve*(j===1?1.28:.78)
    q.multiply(a.setFromAxisAngle(xAxis,-k))
    digit.position.copy(offset);digit.quaternion.copy(q)
    offset.addScaledVector(spare.copy(up).applyQuaternion(q),lengths[i][j])
   }
   if(!i&&s===1)tip.copy(offset).applyQuaternion(root.quaternion).add(root.position)
  }
 }
 function armAt(s,p,pose,sitting,lying,weight){
  const palm=bone['palm'+s],h=held[s<0?0:1]
  const works=s>0&&weight>0
  const phase=pose?.phase||0,kind=pose?.kind
  const wave=kind==='wave'||kind==='greet'
  const pulling=kind==='lift'||kind==='draw'||kind==='take'
  const curl=kind==='lift'||kind==='take'
  const elbow=bone['lower'+s]
  upper.set(s*.191,.416,.006).applyQuaternion(bone.coat.quaternion).add(bone.coat.position)
  const swingZ=.155*sin(phaseOf(s)*2*PI)*swing
  end.set(s*.265,upper.y-.523,-.134+swingZ)
  if(sitting)end.set(s*.183,upper.y-.335,-.405)
  if(lying)end.set(s*.217,upper.y+.133,-.58)
  // Resting palms face the coat. The host's active wrist comes from
  // grasp's solved physical hand, never from the other camera.
  palm.rotation.set(-2.79,-s*1.25,0,'YXZ')
  if(sitting||lying)palm.rotation.set(-1.7,0,0)
  let closure=.34,point=false
  if(h){
   h.hand.root.getWorldPosition(spot)
   end.copy(spot).sub(root.position).applyAxisAngle(up,-waist)
   h.hand.root.updateWorldMatrix(true,false)
   const m=h.hand.root.matrixWorld
   along.setFromMatrixColumn(m,0).normalize().applyAxisAngle(up,-waist)
   normal.setFromMatrixColumn(m,1).normalize().applyAxisAngle(up,-waist)
   side.crossVectors(along,normal).normalize()
   palm.quaternion.setFromRotationMatrix(frame.makeBasis(side,along,normal))
   closure=.63
  }else if(works){
   if(wave){
    aim.set(.316+.077*sin(phase*PI*3),upper.y+.018,-.385)
    b.setFromEuler(waving.set(-.37,.22,cos(phase*PI*3)*.29,'YXZ'))
    closure=lerp(closure,.03,weight)
   }else{
    const back=smoothstep(phase,1,1.53)
    aim.copy(touch)
    if(pulling&&pose.accepted){
     aim.y+=back*(kind==='lift'?.147:.074)
     aim.z+=back*(kind==='take'?.27:.071)
    }
    if(kind==='pass'){aim.x-=.076*back;aim.z-=.115*back}
    along.subVectors(aim,upper).normalize()
    // The index pad leads on a touch. On the sling the grip lies
    // across the fingers, closer to the wrist.
    side.crossVectors(along,up)
    if(side.lengthSq()<.02)side.set(1,0,0).addScaledVector(along,-along.x)
    side.normalize();normal.crossVectors(side,along)
    b.setFromRotationMatrix(frame.makeBasis(side,along,normal))
    if(curl)aim.addScaledVector(along,-.108)
    else aim.sub(spare.copy(pad).applyQuaternion(b))
    point=!curl
    closure=lerp(closure,curl?.92:.62,weight)
   }
   end.lerp(aim,weight);palm.quaternion.slerp(b,weight)
  }
  pole.set(s*.67,-.68,.73)
  bend(upper,end,.307,.286,pole)
  stretch(bone['upper'+s],upper,joint,.308)
  stretch(elbow,joint,end,.286)
  palm.position.copy(end)
  fingers(s,palm,closure,point)
  if(s===1)grip.copy(up).applyQuaternion(palm.quaternion).multiplyScalar(.108)
   .add(palm.position).applyQuaternion(root.quaternion).add(root.position)
 }
 const waving=new T.Euler(),heading=V(),to=V()
 function tick(dt,p,eye,pose,chair){
  const sitting=!!chair,lying=!!chair?.lying
  const next=lying?'lying':sitting?'seated':''
  seat=next
  const target=sitting&&Number.isFinite(chair.yaw)?chair.yaw:p.yaw
  if(!started)waist=target
  const diff=wrap(target-waist)
  waist+=diff*(1-exp(-12*dt))+clamp(diff- clamp(diff,-.64,.64),-.48,.48)
  root.position.set(p.x,p.y,p.z);root.rotation.y=waist
  const moved=started?min(.25,hypot(p.x-last.x,p.z-last.z)):0
  phase=(phase+moved/1.37)%1
  if(moved>.0001){
   heading.subVectors(root.position,last);heading.y=0;heading.normalize().applyAxisAngle(up,-waist)
  }
  const speed=min(1,hypot(p.vx||0,p.vz||0)/1.38)
  swing+=((sitting?0:speed)-swing)*(1-exp(-13*dt))
  last.copy(root.position)
  const k=pose?.phase||0
  reach=smoothstep(k,0,.95)*(1-smoothstep(k,1.24,2))
  if(pose?.point)touch.copy(pose.point).sub(root.position).applyAxisAngle(up,-waist)
  const hand=pose?.point&&pose.kind!=='greet'?reach:0
  const height=clamp(eye-p.y,.27,1.79)
  const lower=hand*clamp(1.11-touch.y,0,.68)
  const lean=hand*clamp((-touch.z-.445)*1.16+.08,.05,1.06)
  const reachOver=hand*clamp(-touch.z-1.03,0,.445)
  breathe+=dt*(1.76+speed)
  const y=lying?height-.13:sitting?height-.746:height-.728-lower*.62-lean*.057
  const coat=bone.coat,head=bone.head
  coat.position.set(.012*swing*sin(phase*2*PI)-.038*lean,y,.014-.32*lean-.24*reachOver)
  coat.rotation.set(lying?1.49:-.044-.07*swing-lean,
   swing*.1*sin(phase*2*PI),.024*swing*cos(phase*2*PI)+.002*sin(breathe),'YXZ')
  head.position.set(0,.726,0).applyQuaternion(coat.quaternion).add(coat.position)
  head.position.y+=.004*sin(breathe)
  head.rotation.set(lying?1.26:clamp(p.pitch*.70,-.62,.57),clamp(wrap(p.yaw-waist),-.91,.91),.008*sin(breathe),'YXZ')
  const winter=game.journey.now.season==='winter'
  bone.wrap.quaternion.copy(coat.quaternion);bone.wrap.position.copy(coat.position)
  bone.wrap.scale.setScalar(winter?1:.001)
  action=pose?.kind||next||(speed>.07?'walk':'idle')
  if(host){
   const limbs=game.hands.limbs
   held[0]=limbs?.left?.on?limbs.left:null
   held[1]=limbs?.right?.on?limbs.right:null
  }
  for(const s of [-1,1]){
   leg(s,p,sitting,lying,heading,swing)
   armAt(s,p,pose,sitting,lying,reach)
  }
  root.updateMatrixWorld(true)
  started=true
 }
 function show(self,together){
  root.visible=self?!host&&reach>.001:!together
  body.visible=!self
  arm.visible=true
 }
 function blocks(ray){
  if(!root.visible||!body.visible||root.position.distanceToSquared(ray.ray.origin)>(ray.far+2)**2)return false
  const hits=[]
  body.raycast(ray,hits);arm.raycast(ray,hits)
  return hits.length>0
 }
 function report(){
  return {action,seat,at:root.position.toArray(),tip:tip.toArray(),grip:grip.toArray(),reach,
   boots:[bone['boot-1'].getWorldPosition(to).toArray(),bone.boot1.getWorldPosition(to).toArray()],
   triangles:suit.triangles}
 }
 function touches(pose){
  const pad=pose.kind==='take'||pose.kind==='lift'?grip:tip
  return !!pose.point&&pad.distanceToSquared(pose.point)<=.04**2
 }
 return {tick,show,blocks,touches,report,dispose:suit.dispose}
}

export function pair(game,camera){
 const kit=cloth(game),host=person(game,kit.person(true),true),second=person(game,kit.person(false),false)
 const close=()=>camera.position.distanceToSquared(game.camera.position)<.42**2
 function view(n){
  const overlap=close()
  host.show(n===1,overlap);second.show(n===2,overlap)
 }
 return {
  touches:second.touches,
  tick(dt,p,pose,prepare){
   host.tick(dt,game.walk.data,game.camera.position.y,null,game.walk.seat?.climbing?null:game.walk.seat)
   prepare?.(dt)
   second.tick(dt,p,camera.position.y,pose,null)
   view(1)
  },
  blocks(ray){
   // The host is absent in view one. Query only the geometry that
   // would be visible from the second seat.
   if(close())return false
   host.show(false,false)
   try{return host.blocks(ray)}finally{host.show(true,false)}
  },
  view,report:()=>({host:host.report(),second:second.report()}),
  dispose(){host.dispose();second.dispose();kit.dispose()}
 }
}
