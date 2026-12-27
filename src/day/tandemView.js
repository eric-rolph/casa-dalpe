import * as T from 'three'
import {EYE,ease,wanted} from '../daylight.js'

const {min,max,exp,log,abs}=Math
// Keep the same room data and lamp solution. Adapt a second eye to the
// light in the guest’s line of sight. Only four values are borrowed while
// drawing. Do not run a second sun, clock, shadow pass or weather update.
function pupil(game,camera){
 const day=game.daylight,values=new Float32Array([1,0,1,-1]),previous=new Float32Array(4)
 const ahead=new T.Vector3(),field=[0,0,0],{smoothstep,lerp}=T.MathUtils
 let x=null,v=0,applied=false
 function tick(dt){
  if(!day?.eye||!day.find||!day.rooms||!day.hour)return
  const before=day.find.share,i=day.find(camera.position)
  const inside=i<0?0:T.MathUtils.clamp(day.find.share??1,0,1)
  if(before!==undefined)day.find.share=before
  const rooms=day.rooms(),r=i<0?null:rooms[i],h=day.hour(),sun=h?.sun??0
  if(!h||!Number.isFinite(h.sky)||!h.skyHue)return
  // daylight.js stores seven vec4 rows per room in dayBox.
  values[3]=i<0?-1:i*7
  const p=camera.position,sky=max(.00001,h.sky)
  camera.getWorldDirection(ahead)
  let ratio=1,sill=0
  // Begin adapting just outside an open doorway, when looking in.
  if(inside<1)for(const room of rooms){
   if(!room?.up||!room.last||!room.openings)continue
   for(const gap of room.openings){
    if(gap.next||gap.filled||gap.hv<.6||gap.share<.1||abs(p.y-gap.y)>gap.hv+.25)continue
    const a=gap.axis,d=((a?p.z:p.x)-gap.out)*-gap.side
    if(d<=-.3||d>=1.25)continue
    const k=smoothstep(1.25-d,0,1.25)*(1-smoothstep(abs((a?p.x:p.z)-gap.at),gap.hu,gap.hu+.35))*
     smoothstep((a?ahead.z:ahead.x)*gap.side,.3,.8)*smoothstep(gap.share,.1,.6)*.5
    if(k>sill){sill=k;ratio=lerp(1,min(1,room.mean/sky),k)}
   }
  }
  if(r?.last&&Number.isFinite(r.mean)){
   let light=r.mean
   if(r.at){
    r.at(p,ahead,field)
    light=.65*(.3*field[0]+.6*field[1]+.1*field[2])+.35*light
   }
   ratio=min(ratio,lerp(1,light/sky,inside))
  }
  values[1]=max(inside,sill)
  const goal=log(wanted(ratio))-(1-values[1])*log(1+.052*sun)
  if(x===null)x=goal
  const t=goal>x?EYE.open:EYE.close,d=x-goal,k=(v+d/t)*dt,e=exp(-dt/t)
  x=goal+(d+k)*e;v=(v-k/t)*e
  const wide=values[0]=exp(x),c=h.skyHue
  const much=max(.00001,(.2126*c[0]+.7152*c[1]+.0722*c[2])*h.sky*(1+.4*sun))
  values[2]=ease(much,wide,inside)*max(1,.2/(much*wide))**(.38*inside)
 }
 return {tick,
  apply(){
   if(x===null||applied)return
   previous.set(day.eye);day.eye.set(values);applied=true
  },
  restore(){if(applied){day.eye.set(previous);applied=false}},
  report:()=>x===null?null:[...values]}
}
export function views(game,camera,bodies){
 const {hands}=game,eye=pupil(game,camera),changed=[],arms=[]
 let second=false,placing=null
 function ordinary(o){
  const restore=o.userData.nearDraw
  if(!restore)return
  changed.push([o,o.onBeforeRender,o.onAfterRender])
  o.onBeforeRender=restore[0];o.onAfterRender=restore[1]
 }
 function after(){
  if(!second)return
  second=false
  // Cargo can be both a child and a separately registered accessory.
  while(arms.length){const [o,was]=arms.pop();o.visible=was}
  while(changed.length){const [o,b,a]=changed.pop();o.onBeforeRender=b;o.onAfterRender=a}
  eye.restore();bodies.view(1)
 }
 function before(n){
  after()
  bodies.view(n)
  if(n!==2)return
  second=true;eye.apply()
  for(const arm of [hands.limbs?.left?.group,hands.limbs?.right?.group]){
   if(arm){arms.push([arm,arm.visible]);arm.visible=false}
  }
  // grasp puts a lifted object in the host's near depth range. From
  // across the table it must go behind both the host and the walls.
  const close=hands.limbs?.near<1
  // The host may have released a bowl while it is still lowering
  // into place. The near-depth pass ends when that hand withdraws.
  placing=hands.held||(close?placing:null)
  const held=placing||hands.grip?.thing
  if(!held)return
  held.root.traverse(ordinary)
  for(const c of held.cargo||[])c.o.root.traverse(ordinary)
  if(close)for(const t of hands.things||[]){
   if(t.peg?.seat?.host===held||t.nest?.on===held)t.root.traverse(ordinary)
  }
 }
 return {before,after,tick:eye.tick,report:eye.report}
}
