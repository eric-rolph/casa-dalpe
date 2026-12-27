import * as T from 'three'

const {PI,sin,cos,sqrt,hypot,abs,atan2,acos,min,max,exp}=Math
const V=(...args)=>new T.Vector3(...args),Q=()=>new T.Quaternion(),TAU=PI*2
const clamp=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const valid=a=>a&&Number.isFinite(a[0])&&Number.isFinite(a[1])&&Number.isFinite(a[2])
const skyNames=['morning','gold','evening','blue','night'],sky=[.91,.76,.39,.12,.025]
const actions=['idle','walk','greet','offer','work','sit','eat','rest']

// Individual stances in metres and radians. Outward stance, forward bend,
// head tilt, resting smile, smile imbalance, grin, ease of gesture, lead hand.
const manners={
 teresa:  [.147,.013,-.036,.28,.14,.38,.82,1],
 aldo:    [.135,.066,.022,.29,-.05,.22,.72,1],
 viola:   [.105,.028,-.045,.23,-.08,.28,.86,1],
 jaco:    [.118,.087,.056,.11,.19,.38,.92,-1],
 noemi:   [.122,.012,.069,.14,-.09,.72,.78,1],
 delfina: [.129,.024,-.039,.35,-.08,.80,1.06,1],
 boubacar:[.124,-.009,.026,.19,.09,.31,.89,1],
 nadia:   [.121,.008,-.043,.15,.15,.26,.77,-1],
 arben:   [.167,.033,.004,.12,-.04,.11,.70,1],
 zaira:   [.119,.026,.055,.29,.13,.56,1.10,1],
 marta:   [.129,.048,.033,.15,.08,.22,.91,-1],
 costanzo:[.133,.073,-.017,.07,-.11,.19,.74,1],
 lihua:   [.158,.029,.027,.18,-.08,.60,.78,1],
 irma:    [.104,.059,-.034,.20,.11,.46,.71,1],
 mireille:[.116,.092,.028,.31,-.07,.64,.64,1],
 ada:     [.129,.040,-.034,.30,.09,.71,1.13,-1],
 tobia:   [.108,.066,.006,.08,.03,.13,.79,1],
 ornella: [.140,.014,-.044,.22,.16,.52,.95,-1],
 beppe:   [.145,.046,.041,.32,-.06,.70,.81,1]
}
export const cast=Object.freeze(Object.keys(manners))

// Pelvis centre above a plank in millimetres. Measured with the compressed
// work outfit on both seats, including the change in thigh angle uphill.
const clearance={
 teresa:122,aldo:105,viola:118,jaco:105,noemi:121,delfina:121,boubacar:110,
 nadia:117,arben:122,zaira:114,marta:118,costanzo:126,lihua:119,irma:117,
 mireille:120,ada:111,tobia:116,ornella:124,beppe:119
}

// The rig has identity rest rotations. Work in its own metre space (-Z
// forward) and convert to a bone's local frame only when committing a turn.
function frames(nodes){
 const b=Object.create(null)
 for(const node of nodes){
  const parent=b[node.parent.name],offset=node.position.clone()
  const rest=offset.clone()
  if(parent)rest.add(parent.rest)
  b[node.name]={node,parent,offset,rest,p:rest.clone(),q:Q()}
 }
 return b
}
function locate(a){
 return a.p.copy(a.offset).applyQuaternion(a.parent.q).add(a.parent.p)
}
function turn(a,q){
 a.q.copy(q)
 a.node.quaternion.copy(a.parent.q).invert().multiply(q)
}
function free(a){
 locate(a)
 a.q.copy(a.parent.q)
 a.node.quaternion.identity()
}
function limb(b,first,second,last){
 const a=b[first],b2=b[second],c=b[last]
 const x=b2.offset.length(),y=c.offset.length()
 const u=b2.offset.clone().normalize(),v=c.offset.clone().normalize()
 const ax=V(),side=V(),top=V(),bottom=V(),r=Q(),bend=Q(),roll=Q()
 function solve(goal,pole,orientation,twist){
  const origin=locate(a)
  ax.subVectors(goal,origin)
  const range=ax.length(),d=clamp(range,abs(x-y)+.006,x+y-.0002)
  if(range<.00001)ax.set(0,-1,0)
  else ax.divideScalar(range)
  const t=(d*d+x*x-y*y)/(2*d)
  side.copy(pole).addScaledVector(ax,-pole.dot(ax))
  if(side.lengthSq()<.00001){
   side.set(abs(ax.x)>.8?0:1,0,abs(ax.x)>.8?1:0)
   side.addScaledVector(ax,-side.dot(ax))
  }
  side.setLength(sqrt(max(0,x*x-t*t)))
  top.copy(ax).multiplyScalar(t).add(side).normalize()
  bottom.copy(ax).multiplyScalar(d-t).sub(side).normalize()
  r.setFromUnitVectors(u,top)
  turn(a,r)
  locate(b2)
  bend.setFromUnitVectors(top.copy(v).applyQuaternion(r),bottom).multiply(r)
  if(twist){
   // Carry pronation back into the forearm without moving the wrist.
   roll.copy(bend).invert().premultiply(orientation)
   const dot=bottom.x*roll.x+bottom.y*roll.y+bottom.z*roll.z
   const angle=2*atan2(dot*(roll.w<0?-1:1),abs(roll.w))
   bend.premultiply(roll.setFromAxisAngle(bottom,twist*angle))
  }
  turn(b2,bend)
  locate(c)
  turn(c,orientation)
 }
 return {a,c,reach:x+y,solve}
}
function handRig(b,s,u){
 const arm=limb(b,'upperarm_'+u,'lowerarm_'+u,'hand_'+u)
 const finger=n=>b[n+'_01_'+u].offset
 const origin=finger('middle').clone().lerp(finger('ring'),.3)
 const normal=finger('pinky').clone().cross(finger('index')).multiplyScalar(-s).normalize()
 const centre=origin.clone().multiplyScalar(.65).addScaledVector(normal,.009)
 const x=V(),y=V(),z=V(),frame=new T.Matrix4(),grip=Q(),point=V()
 function orient(forward,palm){
  y.copy(forward).normalize()
  x.crossVectors(y,palm)
  if(x.lengthSq()<1e-6)x.crossVectors(y,abs(y.x)>.91?z.set(0,1,0):z.set(1,0,0))
  x.normalize()
  z.crossVectors(x,y)
  return grip.setFromRotationMatrix(frame.makeBasis(x,y,z))
 }
 const back=orient(origin,normal).clone().invert()
 const fingers=['index','middle','ring','pinky','thumb'].map((name,k)=>{
  const joints=[1,2,3].map(i=>b[name+'_0'+i+'_'+u])
  const dir=joints[1].offset.clone().normalize()
  const under=k===4?normal.clone().multiplyScalar(.25).addScaledVector(finger('pinky'),8).normalize():normal
  return {joints,axis:dir.cross(under).normalize(),factor:[.76,.89,1,1.11,.61][k]}
 })
 const palm=V(),goal=V(),axis=V(),fingerLine=V(),adjust=Q(),partial=Q()
 function pose(target,forward,inside,pole,curl,open,hook){
  orient(forward,inside).multiply(back)
  // A hand offered beside or behind the hip must turn along the lower arm.
  // Solve again about the same palm point, with bounded wrist flexion.
  for(let pass=0;pass<4;pass++){
   goal.copy(target).sub(point.copy(centre).applyQuaternion(grip))
   arm.solve(goal,pole,grip,.54)
   if(pass===3)break
   axis.subVectors(arm.c.p,arm.c.parent.p).normalize()
   fingerLine.copy(origin).applyQuaternion(grip).normalize()
   const cosAngle=axis.dot(fingerLine)
   if(cosAngle>=.70)break
   const angle=acos(clamp(cosAngle,-1,1))
   adjust.setFromUnitVectors(fingerLine,axis)
   grip.premultiply(partial.identity().slerp(adjust,1-.69/angle))
  }
  palm.copy(centre).applyQuaternion(grip).add(arm.c.p)
  for(let k=0;k<fingers.length;k++){
   const {joints,axis,factor}=fingers[k]
   const bend=factor*curl+(k===4?.2*hook:0)
   joints[0].node.quaternion.setFromAxisAngle(axis,.60*bend)
    .multiply(grip.setFromAxisAngle(normal,s*open*(k===4?.29:(1.35-k)*.087)))
   joints[1].node.quaternion.setFromAxisAngle(axis,bend)
   joints[2].node.quaternion.setFromAxisAngle(axis,.58*bend)
  }
 }
 return {arm,palm,pose}
}
function side(b,s){
 const u=s<0?'l':'r'
 return {s,u,hip:b['thigh_'+u],toe:b['ball_'+u],clavicle:b['clavicle_'+u],eye:b['eye_'+u],
  leg:limb(b,'thigh_'+u,'calf_'+u,'foot_'+u),hand:handRig(b,s,u),
  target:V(),ankle:V(),pole:V(),fingers:V(),palm:V(),eyeAxis:V(),
  sample:{x:Infinity,z:Infinity,h:0},floor:{y:0},tiltPlane:Q(),phase:0}
}
function expressions(meshes,about,b){
 const morphs=meshes.filter(m=>m.morphTargetDictionary)
 const drivers=(about.drivers||[]).map(k=>({
  ...k,centres:k.centres.map(c=>V(...c)),angles:new Float32Array(k.centres.length)
 }))
 const v=V(),values=Object.create(null)
 return function set(face,asym,brow,level){
  const {blink,squint,smile,laugh,pitch,jaw}=face
  values.seatFold=face.seat
  const l=1-blink,up=max(0,pitch),down=max(0,-pitch)
  // The denser smile lines on the older faces also lift the lower lids.
  const close=about.id==='teresa'||about.id==='aldo'||about.id==='beppe'||about.id==='costanzo'?.37:.15
  values.blinkL=blink*(1-close*clamp(smile+asym))
  values.blinkR=(blink*blink*.13+blink*.87)*(1-close*clamp(smile-asym))
  values.smileL=clamp(smile+asym)
  values.smileR=clamp(smile-asym)
  values.squintL=clamp(squint+asym*.25)*l
  values.squintR=clamp(squint-asym*.25)*l
  values.laugh=laugh
  values.browUp=max(brow,0)
  values.browDown=max(-brow,0)
  values.lookUp=min(1,up/.4)*l
  values.lookDown=min(1,down/.50)*l
  values.jawOpen=jaw
  for(const d of drivers){
   v.copy(d.centres[0]).applyQuaternion(b[d.bone].node.quaternion)
   for(let i=0;i<d.angles.length;i++)d.angles[i]=acos(clamp(v.dot(d.centres[i]),-1,1))
   for(let j=0;j<d.shapes.length;j++){
    let weight=0
    for(let i=0;i<d.angles.length;i++)weight+=d.angles[i]*d.matrix[i][j]
    values[d.shapes[j]]=clamp(weight,0,1.1)
   }
  }
  for(const m of morphs){
   if(m.userData.level!==level)continue
   const slots=m.morphTargetDictionary
   for(const name in slots)m.morphTargetInfluences[slots[name]]=values[name]||0
  }
 }
}

export function animation(game,root,pack,bones,meshes,wardrobe){
 const {about}=pack,id=about.id
 const [stance,stoop,tilt,baseSmile,asym,laughter,ease,lead]=manners[id]
 const height=about.stature,seed=(cast.indexOf(id)+1)*2.39996
 const b=frames(bones),sides=[side(b,-1),side(b,1)],expression=expressions(meshes,about,b)
 const pelvis=b.pelvis,hip=pelvis.rest
 const chestReach=id==='arben'?.091:['ornella','noemi','beppe','delfina','teresa'].includes(id)?.052:.015
 const eyes=meshes.find(m=>m.name==='eyes').geometry.attributes.position
 for(const a of sides)a.eyeAxis.fromBufferAttribute(eyes,a.s<0?0:eyes.count/2).sub(a.eye.rest).normalize()
 const inv=new T.Matrix4(),model=new T.Matrix4(),flip=new T.Matrix4().makeRotationY(PI)
 const aim=V(),hand=V(),at=V(),local=V(),pos=V(),end=V(),vec=V(),up=V(),faceDir=V()
 const rot=Q(),rot2=Q(),e=new T.Euler(0,0,0,'YXZ')
 const angle=(x,y,z)=>rot.setFromEuler(e.set(x,y,z))
 const state={blink:0,smile:0,laugh:0,squint:0,pitch:0,jaw:0}
 let action='',first=true,seated=false,phase=.03,breath=seed,gait=0,seat=0,bend=0,meal=0,hello=0,give=0
 const seatProbe={y:0}
 let seatHeight=.414
 let carrying=0,lower=0,idle=0,faceYaw=0,facePitch=0,contact=lead,level=0
 const restHeight=hip.y
 const chairLift=clearance[id]*.001
 function floor(a){
  const ways=game.walk?.ways
  if(!ways?.stand){a.tiltPlane.identity();a.sample.x=Infinity;return 0}
  local.set(a.ankle.x,0,a.ankle.z).applyMatrix4(model)
  const {sample,floor}=a
  const x=local.x,z=local.z,m=model.elements
  const moved=abs(x-sample.x)+abs(z-sample.z)+abs(pos.y-(sample.y??0))
  if(moved>(level===2?.045:.012)||abs(m[0]-sample.cos)+abs(m[2]-sample.sin)>.084){
   // Three points on the footprint. Only re-sample a planted foot when
   // it has actually moved. Tall furniture is never treated as ground.
   const height=(dx,dz)=>{
    ways.stand(x+dx*m[0]+dz*m[8],pos.y,z+dx*m[2]+dz*m[10],.265,floor)
    return Number.isFinite(floor.y)&&abs(floor.y-pos.y)<.27?floor.y-pos.y:0
   }
   const a0=height(-.067,.034),a1=height(.067,.034),fore=height(0,-.155)
   const rear=(a0+a1)*.5,dx=clamp((a1-a0)/.134,-.42,.42),dz=clamp((rear-fore)/.189,-.48,.48)
   a.tiltPlane.setFromUnitVectors(up.set(0,1,0),vec.set(-dx,1,-dz).normalize())
   sample.x=x;sample.y=pos.y;sample.z=z;sample.cos=m[0];sample.sin=m[2]
   sample.h=rear-dz*.034+a.leg.c.rest.y*(hypot(1,dx,dz)-1)
  }
  return sample.h
 }
 function step(a,stride){
  const {s,ankle,leg}=a
  const t=(phase+(s>0?.5:0))%1,plant=.535
  const swing=smooth((t-plant)/(1-plant)),lift=sin(PI*clamp((t-plant)/(1-plant)))
  const drive=(t-plant*.5-swing)*stride
  const pitch=.13*smooth(1-t/.10)-.23*smooth((t-.43)/.106)*(1-swing)+.13*swing
  const toe=pitch*gait
  a.phase=t
  a.tilt=toe
  ankle.x=s*(stance+(.083-stance)*gait+.016*seat)
  ankle.z=mix(.036+s*.041*cos(seed)*(1-gait)+gait*drive,-.155+s*.049,seat)
  ankle.y=leg.c.rest.y+floor(a)+gait*(.097*lift*lift+abs(pitch)*(pitch<0?.165:.065))
  const start=locate(a.hip)
  const dx=start.x-ankle.x,dz=start.z-ankle.z
  const limit=sqrt(max(.03,(leg.reach-.0012)**2-dx*dx-dz*dz))
  return ankle.y+limit-(start.y-pelvis.p.y)
 }
 function legs(stride,breathing){
  const crossing=sin(TAU*phase),roll=sin(TAU*(phase+.09))
  const lowWork=validHand?clamp(.758-hand.y,0,.16):0
  pelvis.p.set(
   (.012*sin(breath*.48)+.008*sin(seed))*(1-gait)+.034*roll*gait,
   restHeight-.009-.122*lower-.007*(.5+.5*breathing)-(.101+lowWork+.057*smooth((height-1.66)/.19))*bend-.011*cos(2*TAU*phase)*gait,
   .003+.061*bend+.016*sin(seed)*(1-gait))
  if(seat>.001&&game.walk?.ways?.stand){
   // Company registers this board through ways.add. Both ends of the
   // bench share one plank, while the slope runs underneath the feet.
   local.set(0,0,.24).applyMatrix4(model)
   game.walk.ways.stand(local.x,pos.y,local.z,.59,seatProbe)
   const rise=seatProbe.y-pos.y
   if(rise>.28&&rise<.59&&seatProbe.id==='co.seat')seatHeight=rise
  }
  pelvis.p.lerp(end.set(.008*sin(seed),seatHeight+chairLift,.218),seat)
  turn(pelvis,angle(-bend*.23+seat*.069,.13*crossing*gait,-.027*roll*gait-.008*breathing))
  const low=min(step(sides[0],stride),step(sides[1],stride))
  pelvis.p.y=min(pelvis.p.y,low)
  pelvis.node.position.subVectors(pelvis.p,pelvis.parent.p)
  for(const a of sides){
   const s=a.s,bow=id==='costanzo'?.31:id==='mireille'?.005:.114
   a.leg.solve(a.ankle,a.pole.set(s*bow,.02,-1),angle(a.tilt,-s*(.08-.05*gait),0).premultiply(a.tiltPlane),0)
   free(a.toe)
   if(a.tilt<0)a.toe.node.quaternion.setFromAxisAngle(vec.set(1,0,0),-a.tilt*.75)
  }
 }
 function trunk(dt,breathing){
  const lean=stoop+gait*.082+lower*.33+bend*.55+seat*(.099+.052*meal)+.009*breathing
  const sway=.013*cos(breath*.82)+.031*gait*sin(TAU*phase+.59)
  const twist=.117*gait*sin(TAU*phase)+.012*sin(breath*.39)-.098*give*contact
  locate(b.spine_01)
  turn(b.spine_01,angle(-lean*.38,twist*.14,sway*.5))
  locate(b.spine_02)
  turn(b.spine_02,angle(-lean*.76,twist*.56,sway*.78))
  locate(b.spine_03)
  turn(b.spine_03,angle(-lean,twist,sway))
  const neck=locate(b.neck_01)
  local.copy(aim).sub(neck).addScaledVector(vec.set(0,1,0),b.neck_01.rest.y-b.eye_l.rest.y)
  const angleTo=atan2(-local.x,-local.z),rise=atan2(local.y,max(.02,hypot(local.x,local.z)))
  const away=smooth((abs(angleTo)-1.88)/.95)
  const shift=first?1:1-exp(-dt*6.4)
  const nod=.012*sin(breath*1.16)+hello*.051*sin(breath*3.66)+.045*meal*sin(breath*1.8)
  faceYaw=mix(faceYaw,clamp(angleTo,-1.01,1.01)*.78*(1-away)+twist*.26,shift)
  facePitch=mix(facePitch,clamp(.71*rise,-.54,.36)-.51*bend-.031*idle+nod,shift)
  turn(b.neck_01,angle(mix(-lean,facePitch,.50),mix(twist,faceYaw,.45),tilt*.51+sway))
  locate(b.head)
  turn(b.head,angle(facePitch,faceYaw,tilt*(1-.72*gait)+sway*.54+.011*sin(breath)))
 }
 function face(dt,light){
  const gaze=first?1:1-exp(-dt*21)
  let pitchSum=0
  const glance=.012*Math.tanh(8*sin(1.48*breath+.27*sin(breath*3.1)))
  const blinkWave=breath*(.886+.033*cos(seed))+.36*sin(breath*.39)+seed
  const shut=smooth((cos(blinkWave)-.9885)/.0104)
  rot2.copy(b.head.q).invert()
  for(const a of sides){
   const origin=locate(a.eye)
   local.copy(aim).sub(origin).applyQuaternion(rot2)
   const back=smooth((local.z+.01)/.18)
   const yaw=clamp(atan2(-local.x,-local.z),-.41,.41)*(1-back)+glance
   const pitch=clamp(atan2(local.y,max(.05,hypot(local.x,local.z))),-.39,.29)*(1-back)
   a.yaw=mix(a.yaw||0,yaw,gaze)
   a.pitch=mix(a.pitch||0,pitch,gaze)
   pitchSum+=a.pitch
   faceDir.set(0,0,-1).applyQuaternion(angle(a.pitch,a.yaw,0))
   a.eye.node.quaternion.setFromUnitVectors(a.eyeAxis,faceDir)
   a.eye.node.scale.setScalar(1-shut*.078)
   a.eye.q.multiplyQuaternions(b.head.q,a.eye.node.quaternion)
  }
  const joy=clamp(.58*hello+.38*give+.22*seat+.14*idle+.07*(1+sin(.63*breath)))
  state.pitch=pitchSum*.5
  state.blink=shut
  state.seat=smooth((seat-.22)/.78)
  state.smile=clamp((baseSmile+.38*joy)*(1-.64*bend-.47*meal))
  state.laugh=id==='teresa'?0:laughter*joy*(.57+.3*sin(breath*1.69))*(1-meal)
  state.squint=clamp(.018+.13*joy+max(0,light-.56)*.14+(id==='arben'?.12:0))
  state.jaw=.028*joy+state.laugh*.29+meal*(.109+.064*cos(5.2*breath))+(id==='ornella'?.093:0)
  const brow=(id==='tobia'||id==='costanzo'?-.135:.031)+.22*hello-.142*bend+.039*sin(breath*.71)
  expression(state,asym*(.54+joy*.62),brow,level)
  // jawOpen moves the teeth together with the lips. The jaw joint is an
  // alternative driver for these rigs and must remain at rest here.
  // Follow the free lens on its cord when Viola leans over the table.
  if(b.x_lens)b.x_lens.node.quaternion.slerp(angle(-.38*bend,.041*sin(breath),.032*gait*sin(TAU*phase)),gaze)
 }
 function arm(a,dt){
  const {s,target,pole,fingers,palm,hand:h}=a
  const strong=s===lead,wave=strong?hello:.05*hello
  locate(a.clavicle)
  turn(a.clavicle,rot2.copy(b.spine_03.q).multiply(angle(0,s*(.09*bend+.08*give),s*(wave*.16-.115*seat*give))))
  const shoulder=locate(h.arm.a),armLength=h.arm.reach
  const stride=sin(TAU*(a.phase-.23))
  const x=s*(max(abs(shoulder.x)+.071,.225)+chestReach*.71+.008*cos(breath+s))
  target.set(x,shoulder.y-armLength*.993-.029+.008*sin(breath*1.7+s)+.038*gait*abs(stride),
   shoulder.z-.079-chestReach*.42-stride*gait*armLength*.41)
  fingers.set(-s*.07,-1,-.27-.36*gait*stride)
  palm.set(-s,-.10,-.11)
  pole.set(s*.41,-.6,.79)
  let curl=.41+.048*sin(breath*.65+s),open=.09
  if(seat>.001){
   target.lerp(end.set(s*(.118+.018*idle),seatHeight+.221+.009*cos(breath+s),-.071-.036*idle),seat)
   fingers.lerp(end.set(-s*.32,-.16,-.93),seat)
   palm.lerp(end.set(-s*.26,-.95,.08),seat)
   curl=mix(curl,.22,seat)
  }
  if(wave>.001){
   const reach=.093*sin(breath*3.9)+.029*sin(breath*5.71)
   target.lerp(end.set(shoulder.x+s*(.112+reach*ease),shoulder.y+armLength*.33,shoulder.z-.31),wave)
   fingers.lerp(end.set(s*(.16+2.36*reach),.94,-.13),wave)
   palm.lerp(end.set(-s*.24,.05,-1),wave)
   pole.lerp(end.set(s*.64,-1,.24),wave)
   curl=mix(curl,.094,wave)
   open+=wave*.94
  }
  if(meal>.001){
   const take=strong?smooth((sin(1.25*breath)+.75)/1.4):0
   at.set(s*.139,shoulder.y-.354,shoulder.z-.334)
   end.set(s*.065,-.094,-.177).applyQuaternion(b.head.q).add(b.head.p)
   target.lerp(at.lerp(end,take),meal)
   fingers.lerp(end.set(-s*.48,.2+.15*take,-.59+1.36*take),meal)
   palm.lerp(end.set(-s*.52,.93,.08),meal)
   curl=mix(curl,strong?.69:.34,meal)
  }
  const reach=clamp(give+bend+carrying)
  if(reach>.001){
   const main=s===contact
   if(validHand)at.copy(hand)
   else at.set(s*.099,shoulder.y-.304,shoulder.z-.426)
   if(!main)at.x+=s*.19
   if(bend>.001&&!validHand)at.z+=.067*sin(breath*2.62+s)*bend
   if(bend>.001&&!main)at.z+=.031*sin(breath*2.6+s)*bend
   const weight=main?reach:clamp(reach*(1-.80*give))
   target.lerp(at,weight)
   fingers.lerp(end.set(-s*.30,-.19*bend+.11*give,-.96),weight)
   palm.lerp(end.set(-s*(.30+.38*bend),give-bend-.31*carrying,-.13),weight)
   pole.lerp(end.set(s*.55,-1,.43),weight)
   curl=mix(curl,.25*give+.79*(1-give),weight)
   open+=give*.23
  }
  // Resolve a target leaving the frame from the last actual contact.
  if(!first){
   const smoothHand=1-exp(-dt*(validHand?25:16))
   target.copy(a.previous.lerp(target,smoothHand))
  }else a.previous=target.clone()
  h.pose(target,fingers,palm,pole,curl,open,bend)
 }
 let validHand=false
 function tick(delta,pose,which){
  const dt=Number.isFinite(delta)?clamp(delta,0,.2):0
  level=which
  const move=actions.includes(pose.action)?pose.action:'idle'
  model.multiplyMatrices(root.matrixWorld,flip)
  inv.copy(model).invert()
  pos.setFromMatrixPosition(model)
  validHand=valid(pose.hand)
  if(validHand){
   hand.fromArray(pose.hand).applyMatrix4(inv)
   const hold=(move==='walk'||move==='work')&&(action==='walk'||action==='work')
   if(abs(hand.x)>(hold?.082:.046))contact=hand.x<0?-1:1
   else if(!hold&&move!==action)contact=lead
  }else contact=lead
  if(valid(pose.look))aim.fromArray(pose.look).applyMatrix4(inv)
  else if(validHand&&move==='work')aim.copy(hand)
  else aim.set(.13*sin(.8*breath),height-.17-.46*seat,-3)
  if(move!==action){
   if(move==='sit')seated=true
   else if(move==='rest'||move==='eat'||move==='offer'){
    // Ambiguous after a reload. Query the visitor's destination once at
    // the transition, without persisting a second copy of their visit.
    const visitor=Object.hasOwn(game,'company')?game.company?.report?.()?.walkers?.find(w=>w.id===id):null
    if(visitor)seated=visitor.here&&visitor.goal==='bench'
    else if(move==='offer'&&validHand)seated=hand.y<.66
   }else seated=false
   action=move
  }
  const blend=first?1:1-exp(-dt*7.4),slow=first?1:1-exp(-dt*5.75)
  const speed=move==='walk'?clamp(Number.isFinite(pose.speed)?pose.speed:1.2,0,2.6):0
  seat=mix(seat,+seated,slow)
  gait=mix(gait,smooth(speed/.64),blend)
  // Keep the free end in the hand even at shuffling speed. Lower the
  // shoulders for a low handle, preserving the loaded foot's support.
  const load=move==='walk'&&validHand
  carrying=mix(carrying,+load,slow)
  lower=mix(lower,load?smooth((height*.82-hand.y-.115)/.45):0,slow)
  bend=mix(bend,+(move==='work'),slow)
  meal=mix(meal,+(move==='eat'),blend)
  hello=mix(hello,+(move==='greet'),blend)
  give=mix(give,+(move==='offer'),blend)
  idle=mix(idle,+(move==='rest'),slow)
  const stride=clamp(height*.71+.39*(speed-1),.79,height*.84)
  phase=(phase+speed*dt/stride)%1
  breath+=dt*(1.19+.36*ease+.12*cos(seed)+.31*gait)
  legs(stride,sin(breath))
  trunk(dt,sin(breath))
  const now=game.journey?.now
  const at=Number.isFinite(now?.at)?now.at:skyNames.indexOf(now?.light)
  const scale=clamp(at,0,4),i=Math.floor(scale)
  const light=Number.isFinite(now?.light)?clamp(now.light):mix(sky[i],sky[min(i+1,4)],scale-i)
  face(dt,light)
  for(const a of sides)arm(a,dt)
  const drift=.0016*sin(breath)+.005*gait*sin(phase*TAU-.8)
  wardrobe.update(state,drift,.001*cos(breath*.89)+.005*gait*cos(phase*TAU),now,light)
  first=false
 }
 function report(){
  const world=v=>v.clone().applyMatrix4(model).toArray()
  return {action,seated,seat,phase,contact:contact===1?'r':'l',blink:state.blink,
   pelvis:world(pelvis.p),palms:sides.map(a=>world(a.hand.palm)),ankles:sides.map(a=>world(a.leg.c.p))}
 }
 return {tick,report,isSeated:()=>seat>.93}
}
