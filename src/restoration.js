// Work in the cabin's coordinates. Each moving assembly is a slice of the same
// non-indexed, vertex-coloured batch that will take its place when we commit.
import {prepareJoint,schistChock,schistSurface,pointing,aggregate,seams,jointProfile} from './masonry.js'
import {pointingTool,pointLime} from './pointer.js'
import {tieSlings} from './haul.js'
import {shaftHand,pouringGrip,supportRim} from './toolHands.js'
import {rainShoe} from './spout.js'
import {chiselIron,campEnamel,malletHead} from './enamel.js'
import {screwProp,honedBlade,drawknifeIron} from './toolMetal.js'
import {tampSoil} from './windowSoil.js'
import {runoff} from './sound.js'
import {dryingRack} from './loft.js'
import {weatherSlate} from './oldStone.js'
import {weave} from './houses.js'
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const pt=v=>v.isVector3?v.clone():V(...v)
const offset=(a,b)=>pt(a).add(pt(b))
const mix=(a,b,u)=>pt(a).lerp(pt(b),u)
const sat=u=>Math.max(0,Math.min(1,u))
const ease=u=>u*u*(3-2*u)
const wave=u=>Math.sin(Math.PI*u)
const sweep=(u,n)=>1-Math.abs((u*n%2)-1)

// Lift clear first, then lower the grip past the bottom of the frame.
function putAway(r,tool,pass,seconds=.31){
 const start=tool.position.clone(),rest=tool.quaternion.clone()
 const local=p=>tool.parent.worldToLocal(r.camera.localToWorld(p))
 const end=local(V(.17,-.53,-.27))
 const lift=local(V(0,.076,.083)).sub(local(V()))
 const axis=local(V(1,0,0)).sub(local(V())).normalize()
 // When taking a tool off the work the fist stays closed on the handle.
 // Only a hand leaving an installed part opens before retreating.
 const fingers=(tool.userData.handles||[]).filter(h=>h.release)
 r.tween(seconds,t=>{
   const u=ease(t)
   for(let i=0;i<fingers.length;i++)fingers[i].open=ease(sat((t-.095*i)/.39))
   tool.position.lerpVectors(start,end,u*u).addScaledVector(lift,wave(u))
   tool.quaternion.setFromAxisAngle(axis,.39*u).multiply(rest)
 },()=>{tool.visible=false;pass()})
}

const BAR=84, FLAT=36, SLATE=150, POT=792

export function setup(r){
 const id=r.id[0],cabin=r.scene.getObjectByName('Baita '+id),site=r.group()
 site.position.copy(cabin.position)
 site.quaternion.copy(cabin.quaternion)
 const parts=cabin.children.filter(m=>m.isMesh&&m.name.startsWith(r.id+'/'))
 const saved=r.state.build[r.id],show=n=>r.game.preview(id,r.kind,n)
 r.cleanup(()=>show(saved))
 const cuts=n=>{
  show(n)
  return Object.fromEntries(parts.map(o=>[o.name.split('/')[1],o.geometry.drawRange.count]))
 }
 const start=cuts(r.level),end=cuts(r.level+1),pieces=[]
 show(r.level)
 const count=key=>end[key]-start[key]
 function piece(key,first=0,n=count(key)-first,parent=site){
  const o=parts.find(o=>o.name.endsWith('/'+key))
  const geo=new T.BufferGeometry(),s=start[key]+first
  for(const [name,attr] of Object.entries(o.geometry.attributes)){
   const k=attr.itemSize
   geo.setAttribute(name,new T.BufferAttribute(attr.array.slice(s*k,(s+n)*k),k))
  }
  const m=r.mesh(geo,o.material,[0,0,0],parent)
  m.userData.borrowed=true
  r.cleanup(()=>geo.dispose())
  return m
 }
 function bundle(...ranges){
  const group=r.group([0,0,0],site)
  for(const item of ranges){
   const [key,i=0,n=count(key)-i]=typeof item==='string'?[item]:item
   piece(key,i,n,group)
  }
  return group
 }
 const stages=[]
 function step(spec,enter,exit){
   // A quick flick can request the whole stroke between two frames.
   // Limit the speed of a loaded edge, then finish the last few cm
   // before passing the tool on. A slow hand still drives it directly.
   if(spec.strokeTime&&r.afterPose){
     const {move,done,strokeTime}=spec
     let target=0,at=0,finish
     spec.move=p=>{target=p;if(at===0&&target===0)move(0)}
     spec.done=pass=>{target=1;finish=pass}
     r.update((_,dt)=>{
       if(at!==target){
         at=T.MathUtils.clamp(target,at-dt/strokeTime,at+dt/strokeTime)
         move(at)
       }
       if(at===1&&finish){
         const pass=finish;finish=null
         if(done)done(pass);else pass()
       }
     })
   }
   stages.push({spec,enter,exit})
 }
 function next(){
  if(!stages.length){
   if(r.to>r.level+1){
    for(const m of pieces)m.visible=false
    show(r.to)
    r.sound(r.kind==='wall'?'mortar':'wood',.66)
   }
   if(r.cover){
    const covers=r.state.covers??={}
    covers[id]=r.cover
    r.save()
   }
   r.finish()
   return
  }
  const {spec,enter,exit}=stages.shift()
  enter?.()
  const {done,settleView,...params}=spec
  // Do not advertise a movable pickup until it is under the pointer.
  if(settleView)r.tween(settleView,()=>{},present)
  else present()
  function present(){r.step({parent:site,...params,done(){
   const pass=()=>{exit?.();next()}
   if(done)done(pass)
   else pass()
  }})}
 }
 // A drag picks the model up at the actual grip. Its resting transform is
 // identity, so the final frame matches the static cabin down to the last peg.
 function fit(model,hint,delta,grip,sound='wood',lift=.055,after){
  const target=pt(grip),shift=pt(delta)
  model.visible=false
  step({hint,mode:'place',from:offset(target,shift),to:target,
   move(p,delta){model.position.copy(shift).multiplyScalar(1-p);model.position.y+=lift*wave(p);if(delta)model.position.add(delta)},
   done(pass){r.sound(sound,.82);if(after)after(pass);else pass()}
  },()=>{model.visible=true})
 }
 function view(eye,aim,fov=48,base=site){
  r.view(eye,aim,fov,base)
  r.light(mix(eye,aim,.22),Math.max(.34,pt(eye).distanceTo(pt(aim))**2*.54),4,base)
 }
 const shared={r,id,site,step,view,piece,count,bundle,fit}
 ;({roof,wall,beam,gutter,home})[r.kind](shared)
 pieces.push(...site.children)
 r.total=stages.length
 next()
}

// Mallet face sits at local z=0 at impact. The handle projects out to one
// side, leaving the contact patch visible even in the narrow gable shots.
function strike({r,step,site},at,normal,hint,fx,hit,scale=1,after,beam=null){
 const base=r.group(at,site),tool=r.group([0,0,0],base)
 base.quaternion.setFromUnitVectors(V(0,0,1),pt(normal).normalize())
 base.scale.setScalar(scale)
 if(beam&&beam.side*beam.z<0)base.rotateZ(Math.PI)
 const oak=r.wood(0xaf753e),face=r.wood(0x754025),brass=r.metal(0xb78146)
 malletHead(r,tool,oak,face,brass)
 shaftHand(r,tool,[.292,-.069,.114],[.207,-.041,.014],.064,beam?-beam.side*beam.z:1,'Mallet')
 base.visible=false
 step({hint,mode:'tap',from:beam?()=>site.worldToLocal(tool.localToWorld(V(0,0,.089))):at,settleView:beam?.25:0,done(pass){
  let struck=false
  r.tween(.46,p=>{
   if(!struck&&p>=.42){struck=true;r.sound(fx,.97);hit?.()}
   const recover=(p-.42)/.58
   const swing=p<.42?1-(p/.42)**2:.39*ease(recover)+.21*Math.sin(Math.PI*recover*2.7)*Math.exp(-recover*5)
   tool.position.z=swing*.156
   tool.position.y=.016*wave(sat(swing))
   tool.rotation.y=swing*.45
   tool.rotation.z=-.08*wave(sat(swing))
  },()=>putAway(r,base,()=>{if(after)after(pass);else pass()},.25))
 }},()=>{
   if(beam){
     const {x,y,z}=pt(at)
     r.view([x+.694*beam.side,y-.516,z-.794*beam.z],[x+.118*beam.side,y-.035,z-.157*beam.z],51,site,.24)
   }
   base.visible=true;tool.position.z=.156;tool.rotation.y=.45
 },()=>{
   base.visible=false
   if(beam)r.view([beam.x+beam.side*.65,2.37,beam.z*.21],beam.target,54,site,.24)
 })
}

function roof(w){
 const {r,id,site,piece,count,step,view}=w
 const slope=Math.atan(.687),up=V(0,Math.sin(slope),-Math.cos(slope)),out=V(0,Math.cos(slope),Math.sin(slope))
 // Trace the convex edge of the actual loose stone in roof coordinates.
 // A single reusable chalk mark stays on the work surface during a lift.
 const outline=r.mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
  color:0xffe9ac,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.91
 }),[0,0,0],site)
 outline.visible=false
 let marking=false,traced=null
 r.update(()=>{outline.visible=marking&&!r.state.freehand})
 function trace({m,c},preview=false){
  marking=true
  outline.material.opacity=preview?.64:.91
  if(traced===m)return
  traced=m
  const p=m.geometry.attributes.position,points=[],v=V()
  let h=-Infinity
  for(let i=FLAT;i<p.count;i++){
   v.fromBufferAttribute(p,i).sub(c)
   points.push(new T.Vector2(v.x,v.dot(up)))
   h=Math.max(h,v.dot(out))
  }
  points.sort((a,b)=>a.x-b.x||a.y-b.y)
  function side(list){
   const edge=[]
   for(const t of list){
    while(edge.length>1){
     const a=edge.at(-2),b=edge.at(-1)
     if((b.x-a.x)*(t.y-a.y)-(b.y-a.y)*(t.x-a.x)>1e-6)break
     edge.pop()
    }
    edge.push(t)
   }
   edge.pop()
   return edge
  }
  const edge=side(points).concat(side(points.reverse())),pos=[],idx=[]
  for(const [i,pt] of edge.entries()){
   for(const f of [1.004,.926]){
    const q=c.clone().addScaledVector(out,h+.008).addScaledVector(up,pt.y*f)
    pos.push(q.x+pt.x*f,q.y,q.z)
   }
   const a=2*i,b=(a+2)%(edge.length*2)
   idx.push(a,b,b+1,a,b+1,a+1)
  }
  outline.geometry.dispose()
  const geo=outline.geometry=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx)
 }
 const all=[]
 for(let i=0;i<count('schist');i+=SLATE){
  const m=piece('schist',i,SLATE)
  m.geometry.computeBoundingBox()
  const box=m.geometry.boundingBox,c=box.getCenter(V())
  all.push({m,c,width:box.max.x-box.min.x})
  m.visible=false
 }
 // Unfinished courses retain every stone already set, even if the player
 // leaves for an entire winter. Present up to three neighbours at a time.
 r.hide(r.scene.getObjectByName('Inlaid '+id))
 const recording=r.state.build[r.id]<8
 const bedded=recording?(r.state.slates?.[r.id]||[]):r.practice
 r.slateCount=()=>{
   const n=(recording?r.state.slates?.[r.id]:r.practice)?.length||0
   if(n===all.length)return 'Finishing · '+n+' slates seated'
   return n+' / '+all.length+' seated'+(recording&&r.state.stock?'  ·  '+r.state.stock+' reclaimed':'')
 }
 function seat(stone){
  if(recording){
   const rows=r.state.slates??={}
   ;(rows[r.id]??=[]).push(stone.index)
   if(stone.recovered){
    r.state.stock--
    const reuse=r.state.reuse??={}
    ;(reuse[r.id]??=[]).push([r.level,stone.index])
   }
   r.save()
  }else bedded.push(stone.index)
  r.refreshCount()
 }
 if(!r.state.rack)r.offset=bedded.length
 const groups=[]
 // A resumed rack is already trued. On a new section only the first
 // uneven full load needs correcting, never every two or three lifts.
 let trued=bedded.length>0
 let reserve=recording?r.state.stock||0:0
 for(const [index,stone] of all.entries()){
  stone.index=index
  if(bedded.includes(index)){stone.m.visible=true;continue}
  if(reserve>0){
   reserve--;stone.recovered=true
   weatherSlate(stone.m.geometry.attributes.color,0)
  }
  const last=groups.at(-1)
  if(!last||last.length===3||Math.abs(last[0].c.y-stone.c.y)>.098||Math.abs(last[0].c.x-stone.c.x)>1.07)groups.push([stone])
  else last.push(stone)
 }
 if(!groups.length)groups.push([])
 const larch=r.wood(0xa96b39),hide=r.mat(0x67412c),peg=r.metal(0x735033)
 for(const [course,row] of groups.entries()){
 const patch=row.length?row:[all.at(-1)]
 const aim=patch.reduce((a,s)=>a.add(s.c),V()).divideScalar(patch.length).addScaledVector(up,.214)
 const eye=aim.clone().addScaledVector(out,1.63).addScaledVector(up,-.95)
 eye.x+=id==='A'?.22:-.22
 const origin=aim.clone().addScaledVector(up,.28).addScaledVector(out,.112)
 const teach=r.state.rack==null&&(course>0||bedded.length>=3)
 const useBatten=r.state.rack||teach
 const rest=row.length&&(!useBatten||row.length===1)?r.group(origin,site):null
 if(rest){
  rest.name='Slate staging trestle'
  rest.rotation.x=slope
  rest.visible=false
  // The feet straddle a real cross batten, including the short final
  // interval at the ridge. Local +Z runs down the pitch.
  const ridge=V(0,5.52,0),rise=3.354/Math.cos(slope),spacing=rise/16
  const run=origin.clone().sub(ridge).dot(up)
  const line=Math.min(15,Math.max(0,2*Math.round(((run+rise)/spacing-.382)/2)))
  const z=run+rise-(line+.382)*spacing
  const foot=.212-origin.clone().sub(ridge).dot(out)
  const span=.51+.533*(row.length-1)
  r.box(larch,[0,-.082,.111],[span,.06,.094],.005,rest)
  for(const side of [-1,1]){
   const x=side*(span/2-.067)
   r.box(larch,[x,(-.11+foot)/2,z],[.066,-.11-foot,.065],.004,rest)
   r.box(larch,[x,-.124,(z+.111)/2],[.064,.03,Math.abs(z-.111)+.083],.004,rest)
   r.rod(peg,[x,-.091,.153],[x,-.091,.162],.009,.009,rest)
  }
 }
 const focus=()=>{
  r.view(eye,aim,51,site,.001)
  if(rest)rest.visible=true
  for(const {m} of row)m.visible=true
 }
 if(!course){focus();r.light(eye,1.26,4,site)}
 // A fan of loose schist on the battens. Sort by actual measured width,
 // widest to narrowest. Separate bedding is visible only after placement.
 row.sort((a,b)=>b.width-a.width)
 const order=row.length===3?[1,0,2]:row.length===1?[0]:[1,0],loose=[]
 row.forEach(({m,c},i)=>{
  const tray=origin.clone()
  tray.x+=(order[i]-(row.length-1)/2)*.533
  const d=tray.clone().sub(c)
  const weight=sat((row[i].width-.29)/.235)
  const bank=(order[i]-.82)*.10
  const face=c.clone().addScaledVector(out,.047)
  if(rest){
   // Measure only the exposed slab, skipping the installed bedding.
   // The back is planar with a 1:0.11 tuck under the next course.
   const pos=m.geometry.attributes.position,point=V()
   const normal=out.clone().addScaledVector(up,.11)
   let back=Infinity
   for(let j=FLAT;j<pos.count;j++)back=Math.min(back,point.fromBufferAttribute(pos,j).sub(c).dot(normal))
   const shoe=r.group([tray.x-origin.x,back,0],rest)
   shoe.rotation.set(-Math.atan(.11),bank,0,'YXZ')
   const width=row[i].width*.55
   r.box(larch,[0,-.035,0],[width,.054,.303],.005,shoe)
   r.box(hide,[0,-.005,0],[width+.006,.01,.311],.003,shoe)
  }
  m.visible=!course;m.geometry.setDrawRange(FLAT,SLATE-FLAT)
  function set(p,turn=0){
   const q=1-p
   m.quaternion.setFromAxisAngle(out,bank*q+.045*weight*wave(p)+turn*(1-ease(sat((p-.61)/.39))))
   m.position.copy(c).sub(c.clone().applyQuaternion(m.quaternion)).addScaledVector(d,q).addScaledVector(out,(.153-.085*weight)*wave(p))
   if(p===1){
    m.geometry.setDrawRange(0,SLATE)
    if(i===row.length-1&&course===groups.length-1)m.position.addScaledVector(out,.025)
   }
  }
  set(0)
  const name=i===0?'widest':i===row.length-1?'narrowest':'middle'
  loose.push({from:offset(face,d),to:face,i,m,set,label:(row[i].recovered?'Bed the reclaimed ':'Bed the ')+name+' stone · '+Math.round(row[i].width*100)+' cm'})
 })
 // A larch batten can carry two or three neighbours at once.
 // Align with the finished seam before lifting. Resumed, partial courses still
 // only include the missing stones.
 if(useBatten&&row.length>1){
  const center=aim.clone().addScaledVector(up,-.214).addScaledVector(out,.085)
  const approach=(course+r.level)%4,reach=[.235,-.31,.096,-.185][approach]
  const lift=up.clone().multiplyScalar([.43,.36,.55,.455][approach]).addScaledVector(out,.148)
  lift.x=reach
  const span=Math.max(...row.map(s=>Math.abs(s.c.x-center.x)+s.width*.4))*2
  const jig=r.group(center,site),oak=r.wood(0xae6d36),nut=r.metal(0x734732)
  jig.quaternion.setFromUnitVectors(V(0,1,0),out)
  jig.visible=false
  r.box(oak,[0,0,0],[span,.055,.098],.008,jig)
  for(const side of [-1,1]){
   r.box(nut,[side*.103,.048,0],[.03,.103,.033],.004,jig)
   r.rod(nut,[side*(span/2-.05),.022,0],[side*(span/2-.05),.036,0],.014,.014,jig)
  }
  r.rod(oak,[-.14,.098,0],[.14,.098,0],.023,.023,jig)
  shaftHand(r,jig,[.006,.098,0],[1,0,0],.047,1,'Setting batten')
  const grip=center.clone().addScaledVector(out,.098)
  const imbalance=row[0].width-row.at(-1).width
  const square=!trued&&Math.abs(imbalance)>.052&&(course>0||r.level>1)
  if(square)trued=true
  const orientation=jig.quaternion.clone()
  let guiding=false
  const marks=[]
  r.update(()=>{for(const o of marks)o.visible=guiding&&!r.state.freehand})
  const loaded=()=>{
   if(teach&&r.state.rack==null){
    r.state.rack=true
    r.battenReady?.()
    r.save()
   }
   if(course)focus()
   // Each stone in the sling gets a separate chalk contour at its seat.
   for(const stone of row){
     trace(stone,true)
     const mark=r.mesh(outline.geometry.clone(),outline.material,[0,0,0],site)
     marks.push(mark)
   }
   marking=false;guiding=true
   jig.visible=true
   for(const {m} of row){m.quaternion.identity();m.position.copy(lift)}
   jig.position.copy(center).add(lift)
  }
  if(square){
   step({mode:'turn',turns:.28,surface:'batten',from:offset(grip,lift),hint:'Turn the batten parallel to the eaves',fx:'wood',move(p){
    const q=new T.Quaternion().setFromAxisAngle(out,(1-p)*Math.sign(imbalance)*.32)
    jig.quaternion.copy(q).multiply(orientation)
    for(const {m} of row){
     m.quaternion.copy(q)
     m.position.copy(center).sub(center.clone().applyQuaternion(q)).add(lift)
    }
   }},loaded)
  }
  const grips=[{from:offset(grip,lift),to:grip,side:0,label:'Lower the whole row evenly'}]
  const leather=r.mat(0x503224,{roughness:.92}),twine=r.mat(0xd3af78)
  for(const side of [-1,1]){
   const end=side*(span/2-.12)
   r.box(leather,[end,.005,0],[.116,.062,.103],.009,jig)
   for(const f of [-.037,.037])r.box(twine,[end+f,.005,0],[.009,.069,.108],.003,jig)
   const to=offset(center,[end,0,0]).addScaledVector(out,.036)
   grips.push({from:offset(to,lift),to,side,label:side<0?'Bed the left edge first':'Bed the right edge first'})
  }
  let side=0
  const axis=up.clone().negate(),pivot=V(),rot=new T.Quaternion()
  // Lead with one leather cuff and roll the plank onto the opposite end.
  // Rotation is about the bearing edge, so the first stone stays planted.
  function lean(slope,translation){
   rot.setFromAxisAngle(axis,-side*slope)
   pivot.copy(center).addScaledVector(out,-.084)
   pivot.x+=side*span*.50
   const d=pivot.clone().sub(pivot.clone().applyQuaternion(rot)).add(translation)
   for(const {m} of row){m.quaternion.copy(rot);m.position.copy(d)}
   jig.position.copy(center).applyQuaternion(rot).add(d)
   jig.quaternion.copy(rot).multiply(orientation)
  }
  step({mode:'place',surface:'batten',grips:true,choices:()=>grips,choose:g=>side=g.side,
   from:offset(grip,lift),to:grip,hint:!course?'Lower both ends together or lead with either leather grip':[
    'Keep the batten level above the seam','Seat the left edge or lower both ends',
    'Lower the row into its chalk outline','Follow the chalk along the rise'
   ][approach],
   move(p,delta){
    const d=lift.clone().multiplyScalar(1-p).addScaledVector(out,.063*wave(p))
    if(delta)d.add(delta)
    lean(.196*ease(p),d)
    if(p===1)for(const {m} of row)m.geometry.setDrawRange(0,SLATE)
   },
   done(pass){
    guiding=false
    const order=[...row].sort((a,b)=>(b.c.x-a.c.x)*side)
    const contact=(stone,v)=>{
     seat(stone)
     stone.m.position.set(0,0,0);stone.m.quaternion.identity()
     r.sound('schist',v,{width:stone.width,pan:(stone.c.x-center.x)*1.3})
    }
    if(side)contact(order[0],.94)
    else{
     order.forEach(seat)
     r.sound('schist',.93,{width:row[0].width,pan:reach,stack:row.length})
    }
    let struck=1
    const release=()=>{
     if(course===groups.length-1)row.at(-1).m.position.addScaledVector(out,.025)
     r.tween(.32,u=>{jig.position.copy(center).addScaledVector(out,.16*u).addScaledVector(up,-.5*u*u)},pass)
    }
    if(!side)return release()
    r.tween(.68,u=>{
     lean(.196*(1-ease(u)),V())
     for(let j=0;j<struck;j++){
      order[j].m.position.set(0,0,0);order[j].m.quaternion.identity()
     }
     while(struck<order.length&&u>=struck/(order.length-1))contact(order[struck++],.72)
    },release)
   }
  },square?null:loaded,()=>{jig.visible=false})
 }else for(let n=0;n<row.length;n++){
  let current,turn=0
  const action={mode:'place',rowKey:row,grips:true,choices:()=>loose,choose:s=>{current=s;turn=0},
   mark:preview=>trace(row[current.i],preview),
   turnInHand:sign=>{turn=T.MathUtils.clamp(turn+sign*Math.PI/24,-Math.PI/4,Math.PI/4)},
   hint:row.length===1?'Fit the edge stone into the course':n===0?'Lay a slate · keep holding to pick up the next':n===row.length-1?'Close this gap between the stones':'Choose the next stone to bed',
   move(p,delta){
    if(!p&&!delta)turn=0
    if(!p&&!delta)trace(row[current.i],true)
    if(p===1)marking=false
    current.set(p,turn)
    if(delta)current.m.position.add(delta)
    // Leave the trestle under all waiting pieces. A missed drag returns
    // it to the batten together with the last stone.
    if(loose.length===1){
     const retreat=ease(sat((p-.22)/.66))
     rest.position.copy(origin).addScaledVector(out,.12*retreat).addScaledVector(up,1.75*retreat*retreat)
     rest.visible=retreat<1
    }
   },
   done(pass){
    loose.splice(loose.indexOf(current),1)
    const tile=row[current.i]
    const screen=site.localToWorld(tile.c.clone()).project(r.camera)
    r.sound('schist',.73+.18*(row.length-current.i)/row.length,{width:tile.width,pan:Math.max(-.8,Math.min(.8,1.68*screen.x))})
    seat(tile)
    const raised=tile.m.position.clone(),weight=sat((tile.width-.29)/.235)
    const continueRow=loose.length>0
    r.tween(.081+weight*.062,p=>{
      tile.m.position.copy(raised).addScaledVector(out,(1-p)*(.018+.012*weight)*Math.abs(Math.cos(p*4.58)))
    },continueRow?null:pass)
    if(continueRow)pass()
   }}
  step(action,()=>{
   if(n===0&&course)focus()
   current=loose[0];action.from=current.from;action.to=current.to
  })
 }
 if(course!==groups.length-1)continue
 const last=patch.at(-1)
 const final=last.c.clone().addScaledVector(out,.067)
 const inspect=done=>{
  const bounds=new T.Box3()
  for(const stone of all)bounds.union(stone.m.geometry.boundingBox)
  const center=bounds.getCenter(V())
  const span=bounds.getSize(V()).x
  const at=center.clone().addScaledVector(out,Math.max(1.93,span*.8)).addScaledVector(up,-.68)
  at.x+=.18
  r.view(at,center,53,site,.51)
  r.hint('The course is seated')
  r.tween(.54,null,done)
 }
 const clip=r.level%2===1,check=r.level===2||r.level===6
 strike(w,final,out,'Tap the raised edge flush','schist',()=>last.m.position.set(0,0,0),.86,clip||check?null:inspect)
 // Draw the graduated straightedge along the slate. The bright line beneath
 // the rule traces its contact with the stone and disappears when lifted.
 if(check){
  const rule=r.group([0,0,0],site),brass=r.metal(0xb8834b)
  rule.quaternion.setFromAxisAngle(V(1,0,0),slope-Math.PI/2)
  r.box(r.wood(0xa57443),[0,0,0],[.82,.065,.043],.004,rule)
  r.box(brass,[0,-.027,0],[.822,.011,.045],.002,rule)
  for(let j=-18;j<=18;j++)r.box(brass,[j*.02,-.01,.0215],[.002,j%5?.014:.037,.002],0,rule)
  for(const x of [-.387,.387]){
   r.box(brass,[x,0,0],[.033,.068,.045],.003,rule)
   r.rod(brass,[x,0,.021],[x,0,.027],.009,.009,rule)
  }
  rule.visible=false
  const center=last.c.clone().addScaledVector(out,.078)
  const a=center.clone().addScaledVector(up,-.123),b=center.clone().addScaledVector(up,.124)
  step({mode:'drag',from:a,to:b,hint:'Draw the rule uphill to feel for a proud edge',fx:'wood',
   move(p){rule.position.copy(a).lerp(b,p).addScaledVector(out,.006*wave(p))},
   done(pass){r.tween(.26,t=>rule.position.copy(b).addScaledVector(out,.19*t),()=>{rule.visible=false;inspect(pass)})}
  },()=>{rule.visible=true})
 }
 if(clip){
  const keeper=piece('iron')
  keeper.geometry.computeBoundingBox()
  const center=keeper.geometry.boundingBox.getCenter(V())
  const grip=center.clone().addScaledVector(out,.033)
  const lift=up.clone().multiplyScalar(.265).addScaledVector(out,.119)
  lift.x=id==='A'?-.23:.23
  const refocus=()=>r.view(center.clone().addScaledVector(out,1.12).addScaledVector(up,-.49),center,47,site,.3)
  keeper.visible=false
  step({mode:'place',from:offset(grip,lift),to:grip,hint:'Slip the copper keeper under the lower edge',fx:'metal',
   move(p,d){
    keeper.position.copy(lift).multiplyScalar(1-p).addScaledVector(out,.075*wave(p))
    if(d)keeper.position.add(d)
   }
  },()=>{refocus();keeper.visible=true})
  strike(w,grip,out,'Close the copper keeper against the slate','metal',null,.74,inspect)
 }
 }
}

function beam(w){
 const {r,site,piece,count,bundle,step,fit,view}=w
 const tie=piece('larch',0,BAR)
 tie.geometry.computeBoundingBox()
 const x=tie.geometry.boundingBox.getCenter(V()).x
 piece("iron",0,count("iron"),tie)
 const side=[1,-1,1,-1,-1,-1,1,-1][r.level],z=[1,1,1,-1,1,-1,1,-1][r.level]
 const target=[x,3.43,z*1.76]
 r.view([x+side*.65,2.37,z*.21],target,54,site)
 // Keep the source behind the shoulder. The prop is drawn across the
 // old light position on removal and would clip to white at short range.
 r.light([x+side*1.03,2.58,-z*.37],1.59,4.8,site)
 const rest=bundle(['larch',BAR,2*BAR]),front=bundle(['larch',3*BAR,2*BAR])
 const near=z>0?front:rest,far=z>0?rest:front
 far.visible=false
 if(w.id==='B')faggioLift(w,tie,x,z,side)
 else {
   const hitch=tieSlings(r,site,tie,x,z,side)
   step({hint:'Guide the sling up the iron rails',mode:'place',from:[x,2.681,z*1.398],to:[x,3.301,z*1.398],fx:'wood',
    move(p){tie.position.set(0,-.62*(1-p),0);hitch.move()},
    done:pass=>putAway(r,hitch.hand,pass,.41)
   },()=>hitch.show(true),()=>hitch.show(false))
 }
 const joint=V(x+side*.074,3.45,z*(side>0?1.62:2.11))

 // A temporary screw prop bears the load while the shoulder is cut.
 const sag=w.id==='B'?[0,2,5,7].includes(r.level):[3,7].includes(r.level)
 const post=r.group([x,3.31,z*1.23],site)
 const screw=r.group([0,-.113,0],post)
 if(sag){
  const timber=r.wood(0xa77b52),iron=r.metal(0x59514b)
  r.box(timber,[0,-1.867,0],[.137,2.672,.137],.009,post)
  const lever=r.group([0,-.381,0],screw)
  const thread=screwProp(r,screw,post,lever)
  r.box(timber,[0,.023,0],[.242,.105,.291],.006,screw)
  r.rod(iron,[-.248,0,0],[.248,0,0],.016,.016,lever)
  for(let j of [-1,1])r.rod(timber,[.21*j,0,0],[.284*j,0,0],.029,.029,lever)
  const knuckle=r.group([side*.246,0,0],lever)
  const grip=shaftHand(r,knuckle,[0,0,0],[1,0,0],.058,-side*z,'Jack')
  // Split the loaded turn into three pulls. A short dwell arrests the
  // screw while the open hand arcs around the post to the other end.
  let demand=0,cursor=0,finish=null,running=false
  function jack(p,exchange){
    screw.position.y=.113*(p-1)
    thread.rotation.y=lever.rotation.y=p*5.53
    const free=wave(exchange)
    knuckle.position.set(side*.246*(1-2*exchange),.078*free,-.283*z*free*Math.cos(lever.rotation.y))
    knuckle.position.x-=.283*z*free*Math.sin(lever.rotation.y)
    knuckle.rotation.y=-exchange*Math.PI
    if(grip)grip.open=Math.min(1,free*1.7)
    // Slide the tommy bar through its collar at the west gable. Each end
    // retracts as it approaches the wall, leaving 6 mm at the ferrule.
    if(w.id==='B'&&r.level===0){
     const a=lever.rotation.y,slide=.119*Math.cos(a)
     lever.position.set(slide*Math.cos(a),-.381,-slide*Math.sin(a))
    }
    tie.position.y=Math.max(-.045,screw.position.y)
  }
  function guide(u){
   const a=sat((u-.19)/.16),b=sat((u-.716)/.16)
   // The motion of the hand consumes time but no travel at the jack.
   jack(sat((u-.16*(a+b))/.68),ease(a)-ease(b))
  }
  r.update((elapsed,dt)=>{
    if(!running)return
    cursor=Math.min(demand,cursor+Math.min(.032,dt*.58))
    guide(cursor)
    if(cursor===1&&finish){
     const pass=finish
     running=false;finish=null
     putAway(r,knuckle,pass,.39)
    }
  })
  step({from:[x,2.93,z*1.23],mode:'turn',turns:.88,hint:'Turn the jack until the prop supports the tie',fx:'wood',
    move(p){
      demand=p
      if(!grip)jack(p,0)
    },
    done(pass){if(grip)finish=pass;else pass()}
  },()=>{post.visible=true;running=true;guide(0)})
 }
 post.visible=false
 const chisel=r.group(joint,site)
 chisel.rotation.y=side*Math.PI/2
 chisel.rotation.x=.22
 const steel=r.metal(0x817f72),grip=r.wood(0x9b4d2b),ring=r.metal(0xb9843f)
 chiselIron(r,chisel,honedBlade(r))
 r.rod(steel,[0,0,.123],[0,0,.204],.018,.014,chisel)
 r.rod(grip,[0,0,.194],[0,0,.362],.033,.043,chisel)
 for(const z of [.192,.345])r.rod(ring,[0,0,z],[0,0,z+.021],z>.3?.044:.036,z>.3?.044:.036,chisel)
 shaftHand(r,chisel,[0,0,.274],[0,0,1],.071,-side*z,'Chisel')
 const shavings=[]
 for(let i=0;i<11;i++){
  const curl=[]
  for(let k=0;k<10;k++){
   const a=k*.41+.19*i
   curl.push(V(.012*Math.cos(a),.012*Math.sin(a),k*.0011))
  }
  const bit=r.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curl),16,.003,4,false),0xe8bf84,joint,site)
  bit.scale.set(1,.54,1.33)
  bit.visible=false;shavings.push(bit)
 }
 chisel.visible=false
 let last=0
 const crosscut=w.id==='B'?r.level%3!==0:r.level%3===2
 step({settleView:.62,done:pass=>putAway(r,chisel,pass,.4),hint:crosscut?'Draw the chisel down the scored shoulder':'Hold to pare the shoulder for the brace',mode:crosscut?'scrub':'hold',passes:2,from:()=>chisel.position,to:crosscut?offset(joint,[0,-.32,0]):undefined,seconds:1.07,
  move(p){
   const beat=p*4+(w.id==='A'?.052:-.121)*Math.sin(3*Math.PI*p)
   chisel.position.y=joint.y+.073-p*.126
   chisel.position.x=joint.x+side*.08*(1-sat((beat%1)*1.4))
   chisel.rotation.z=.39+.18*wave(beat)
   const hit=Math.floor(beat+.31)
   if(hit>last){
    r.sound('chisel',hit===4?.78:.56+.094*Math.sin(hit*4.3+r.level),{pan:-side*z*.25})
    last=hit
   }
   shavings.forEach((bit,i)=>{
    const a=sat((p-.103-i*.071)*4.85)
    bit.visible=a>0&&a<1
    bit.position.copy(joint).add(V(side*(.015+.163*a),.069-.009*i+.045*wave(a)-a*a*.37,(i%3-1)*.13*a))
    bit.rotation.set(i+a*6,4*a,i)
   })
  }
 },()=>{
   // Wait for the cut to the shoulder before bringing the iron up.
   // The wide shot includes the entire below-frame pickup position.
   r.tween(.61,t=>{
     if(t<.39)return
     if(!chisel.visible)r.hint?.(crosscut?'Draw the chisel down the scored shoulder':'Hold to pare the shoulder for the brace')
     chisel.visible=true
     const u=1-ease(sat((t-.39)/.61))
     chisel.position.copy(joint).add(V(side*(.08+.101*u),.073-.724*u,-z*.21*u))
     chisel.rotation.z=.39+.24*u
   })
   r.view([joint.x+side*.192,3.204,joint.z-z*.664],[joint.x+side*.158,3.398,joint.z],51,site,.23)
 },()=>{
   chisel.visible=false;shavings.forEach(o=>o.visible=false)
   r.view([x+side*.65,2.37,z*.21],target,54,site,.23)
 })
 const braceGrip=r.group([x+.076,3.707,z*1.588],near)
 shaftHand(r,braceGrip,[0,0,0],[0,.901,-z*.107],.082,-side*z,'Brace')
 fit(near,'Slide the braces under the purlin',[side*.149,-.557,-z*.021],[x+.076,3.707,z*1.588],
  'wood',.02,pass=>{
   far.visible=true;r.tween(.27,t=>{far.position.y=(ease(t)-1)*.29})
   putAway(r,braceGrip,pass,.39)
  })
 strike(w,[joint.x+side*.05,joint.y,joint.z],[side,0,0],'Tap the heel of the brace home','wood',null,1.12,null,{side,z,x,target})
 const propGrip=r.group([0,-.381,0],screw)
 propGrip.visible=false
 shaftHand(r,propGrip,[0,0,0],[0,1,0],.081,-side*z,'Prop')
 if(sag){
   // Keep the foot planted in depth. A pull towards the eye would bring
   // the screw through the near plane as it passes shoulder height.
   let demand=0,pull=0,leave=null
   function lean(angle){
     post.position.set(x+side*3.203*Math.sin(angle),
       .107+3.203*Math.cos(angle)+.0685*Math.sin(angle),z*1.23)
     post.rotation.z=-side*angle
   }
   function draw(p){
     screw.position.y=-.113*ease(sat(p/.28))
     lean(.209*ease(sat((p-.28)/.72)))
   }
   r.update((_,dt)=>{
     if(!propGrip.visible||!r.afterPose)return
     if(pull<demand){pull=Math.min(demand,pull+Math.min(.045,dt*1.51));draw(pull)}
     if(pull===1&&leave){
       const pass=leave
       leave=null
       r.tween(.82,t=>lean(.209+.77*ease(t)),pass)
     }
   })
   step({from:[x,2.9,z*1.23],to:[x+.56*side,2.72,z*1.23],hint:'Lower the prop and draw it out',fx:'wood',
     move(p){demand=p;if(!r.afterPose)draw(p)},
     done(pass){if(!r.afterPose)pass();else{demand=1;leave=pass}}
   },()=>propGrip.visible=true,()=>post.visible=false)
 }
}


// Follow the slight waviness of the actual horizontal bed joint, avoiding
// window hardware, scaffolding and door lintels. Coordinates are wall-local.
function wall(w){
 const {r,id,site,step,view}=w
 const [face,x,y,reach]=seams[r.level]
 const parent=r.group([[0,0,2.8],[0,0,-2.8],[-4,0,0],[4,0,0]][face],site)
 const yaw=[0,Math.PI,-Math.PI/2,Math.PI/2][face]
 parent.rotation.y=yaw
 if(face===2)r.hide(r.scene.getObjectByName('Side scaffold '+id))
 const dir=r.level%2? -1:1
 const at=jointProfile(r.level,r.scene.getObjectByName('Baita '+id))
 const standoff=Math.max(.79,2.29*reach)
 const wallEye=[x+.039,y+(y>3?-.116:.152),standoff]
 view(wallEye,[x,y,.006],56,parent)
 const handle=r.wood(0x984f2f),metal=r.metal(0x696359),brass=r.metal(0xc48c48)
 const stone=schistSurface(r.scene,id),map=aggregate()
 const pasteSurface={map,bumpMap:map,bumpScale:.0017}
 const scraper=r.group([0,0,0],parent)
 r.box(metal,[0,0,.095],[.036,.015,.19],.003,scraper)
 r.box(0xd2cab9,[0,0,.009],[.039,.018,.012],.001,scraper)
 r.rod(brass,[0,0,.161],[0,0,.191],.023,.028,scraper)
 r.rod(handle,[0,0,.187],[0,0,.329],.031,.036,scraper)
 r.sphere(handle,[0,0,.329],[.036,.036,.03],scraper)
 shaftHand(r,scraper,[0,0,.257],[0,0,1],.066,-dir,'Scraper')
 scraper.visible=false
 const grit=Array.from({length:id==='A'?22:0},(_,i)=>{
  const stone=r.mesh(new T.DodecahedronGeometry(.006+.002*(i%4)),i%2?0x9f8c6b:0xc9ac87,at(i/22),parent)
  stone.visible=false
  return stone
 })
 const job=(r.level+(id==='B'?2:0))%5
 const gritPasses=(job===1||job===3)?3:2
 // Bedding at the foot and at the flue uses a wetter mix. At the dry
 // joints lift the remnant of the old wedge before working the seam.
 if(job===0||job===4){
  // At the high lintel the underside of the eaves crosses the usual eye line.
  const mixingY=y<3.3?Math.min(y,2.002):y
  const bowl=r.group([x,mixingY,.18],parent),scale=standoff*.84
  bowl.scale.setScalar(scale)
  const tin=r.metal(0x736b62),cream=r.mat(0xc9b494,pasteSurface),sand=r.mat(0x9f8869,pasteSurface)
  const dust=r.mat(0xe7d3b4,{...pasteSurface,vertexColors:true,roughness:.58})
  const mortar=r.group([0,-.142,.306],bowl)
  const lip=new T.LatheGeometry([[.001,0],[.158,0],[.183,.011],[.23,.125],[.225,.136],[.219,.137],[.21,.119],[.15,.02],[.001,.021]].map(p=>new T.Vector2(...p)),40)
  r.mesh(lip,tin,[0,0,0],mortar)
  const bead=r.mesh(new T.TorusGeometry(.224,.006,8,48),brass,[0,.132,0],mortar)
  bead.rotation.x=Math.PI/2
  r.box(r.wood(0x805233),[0,-.022,.034],[.56,.035,.525],.009,mortar)
  r.rod(handle,[-.193,-.076,.369],[-.093,-.053,.108],.035,.027,mortar)
  for(let i=0;i<2;i++)r.rod(brass,[-.193+.009*i,-.076,.369-.024*i],[-.189+.009*i,-.076,.359-.024*i],.036,.036,mortar)
  const paste=new T.BufferGeometry()
  // Build a ridged lime surface on concentric rings.
  const top=[],indices=[],tints=[],phase=[],uv=[]
  for(let ring=0;ring<=32;ring++)for(let k=0;k<84;k++){
   const d=(ring+.01)*.0064,a=2*Math.PI*k/84,x=Math.sin(a)*d,z=Math.cos(a)*d
   const noise=(Math.sin(k*1936.185+ring*32)+Math.cos(k*4.26-ring*.808))*.5
   const shade=.655+.157*Math.sin(a*3+d*47)+.143*noise
   phase.push([a,d,noise]);tints.push(shade,shade*.982,shade*.94)
   top.push(x,.101,z);uv.push(x*6.4,z*6.4)
   if(ring){
    const i=ring*84+k,j=ring*84+(k+1)%84
    indices.push(i-84,i,j,j,j-84,i-84)
   }
  }
  paste.setAttribute('position',new T.Float32BufferAttribute(top,3))
  paste.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paste.setIndex(indices)
  paste.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  dust.side=T.DoubleSide
  r.mesh(paste,dust,[0,0,0],mortar)
  function fold(p,bearing){
   const pos=paste.attributes.position,color=paste.attributes.color
   phase.forEach(([a,d,noise],i)=>{
    const turn=a-bearing*(1.31-2.8*d)
    const crest=Math.sin(turn*3-d*58+noise*.75)
    const wave=Math.cos(turn*2+d*112+Math.sin(turn*7))*.39
    const wake=Math.exp(-Math.pow((d-.108)*25,2))*Math.max(0,Math.cos(a+bearing-1.571))**6
    pos.setY(i,.103+(.011-.007*p)*(crest+wave+noise*.23)*Math.min(1,d*22)-.013*wake)
    const t=.61+.09*p+(.24-.155*p)*(crest*.67+noise*.79)
    color.setXYZ(i,t,t*.968,t*.914)
   })
   pos.needsUpdate=color.needsUpdate=true;paste.computeVertexNormals()
  }
  const lumps=[]
  for(let j=0;j<69;j++){
    const a=j*2.4,radius=.177*Math.sqrt(j/69)
    const bit=r.mesh(new T.IcosahedronGeometry(.003+(j%7)*.0013,0),j%3?sand:cream,[radius*Math.cos(a),.102,radius*Math.sin(a)],mortar)
    bit.rotation.y=j*52;bit.scale.set(.76+(j%3)*.42,.38,.83);lumps.push(bit)
  }
  const hoe=r.group([0,.11,0],mortar)
  r.box(tin,[0,.017,0],[.072,.07,.014],.004,hoe)
  r.rod(brass,[0,.044,0],[0,.125,0],.008,.012,hoe)
  r.rod(handle,[0,.119,0],[0,.26,0],.021,.025,hoe)
  hoe.rotation.z=-.49
  shaftHand(r,hoe,[0,.193,0],[0,1,0],.047,1,'Lime mixer')
  const fresh=r.state.water===r.state.day
  step({parent:mortar,mode:'turn',done:pass=>putAway(r,hoe,pass),turns:fresh?.77:1.4,from:[0,.098,0],hint:fresh?'Fold the spring water through the lime':'Stir the grit into the lime until smooth',fx:'mortar',
    move(p){
      const a=p*Math.PI*(fresh?1.54:2.8)
      hoe.position.set(.108*Math.cos(a),.098,.108*Math.sin(a))
      hoe.rotation.set(.18*Math.sin(a),-.11*Math.sin(a+.41),-.41-.22*Math.cos(a))
      fold(p,a)
      cream.color.setHex(0xc6b295).lerp(new T.Color(0xb8a889),p)
      sand.color.setHex(0xb79c76).lerp(cream.color,p)
      lumps.forEach((bit,j)=>{
        const k=j*2.4+a*(1.4-.009*j),d=.177*Math.sqrt(j/69)
        bit.position.set(d*Math.cos(k),.103-.024*p*p,d*Math.sin(k))
      })
    }
  },()=>r.view([x+.186*scale,mixingY+.536*scale,.821*scale+.229],[x,mixingY+.032*scale,.304*scale+.18],48,parent),
    ()=>{bowl.visible=false;r.view(wallEye,[x,y,.006],56,parent,.001)})
 }
 if(job===2||job===3){
   const loose=r.mesh(schistChock(reach,at,.47),r.mat(0x897f73,stone),at(.47,.003),parent)
   loose.scale.set(1.06,1.13,.91)
   const pinch=r.group(at(.47,.069),parent)
   for(const k of [-1,1]){
     r.rod(metal,[0,k*.018,-.045],[0,0,.078],.011,.017,pinch)
     r.rod(handle,[0,0,.078],[0,-k*.061,.19],.012,.019,pinch)
     r.rod(brass,[0,-k*.057,.183],[0,-k*.061,.19],.019,.0195,pinch)
     r.sphere(handle,[0,-k*.061,.19],[.0188,.0188,.012],pinch)
   }
   const pin=r.metal(0xb2814c)
   r.rod(pin,[-.026,0,.078],[.026,0,.078],.014,.014,pinch,20)
   for(const k of [-1,1]){
    r.rod(metal,[0,k*.018,-.045],[0,k*.009,-.063],.012,.008,pinch)
    r.sphere(pin,[.026*k,0,.078],[.006,.012,.012],pinch)
   }
   shaftHand(r,pinch,[0,0,.142],[0,0,1],.082,1,'Pincers')
   pinch.rotation.y=.99
   step({parent,mode:'place',done:pass=>{pinch.attach(loose);putAway(r,pinch,pass)},from:at(.47,.003),to:at(.83,.247).add(V(0,-standoff*.14,0)),hint:'Pull the cracked wedge clear with the pincers',fx:'stone',
    move(p,delta){
      loose.position.lerpVectors(at(.47,.003),at(.83,.247),p);loose.position.y-=standoff*.14*p
      if(delta)loose.position.add(delta)
      loose.rotation.y=p*.46
      pinch.rotation.y=.99+p*.27
      pinch.position.copy(loose.position).add(V(.045*Math.sin(pinch.rotation.y),0,.025+.045*Math.cos(pinch.rotation.y)))
    }
   },null,()=>{loose.visible=pinch.visible=false})
 }
 let passNo=0
 if(id==='B')prepareJoint(w,parent,at,standoff,dir,scraper)
 else step({parent,done:pass=>putAway(r,scraper,pass),hint:job===1?'Rake out the deep bed beneath the sill':job===2?'Clean both sides of the open socket':job===3?'Scour the damp channel back to dry stone':job===4?'Key the old lime with the scraper':'Scrape back and forth along the loose joint',mode:'scrub',passes:gritPasses,from:at(0),to:at(1),
  move(p){
   const t=sweep(p,gritPasses)
   scraper.position.copy(at(t,.021))
   scraper.rotation.set(.36,-dir*(.45+.214*Math.sin(t*15)),0)
   const n=Math.ceil(p*5)
   if(n>passNo){passNo=n;r.sound('gravel',.47)}
   grit.forEach((chip,i)=>{
    const u=sat((p-.77*i/22)*5.1)
    chip.visible=u>0&&u<1
    chip.position.copy(at(sweep(.77*i/22,gritPasses))).add(V(.058*Math.cos(i*27)*u,-u*u*.549,.016+.103*u))
    chip.rotation.set(u*11+i,3*u,i)
   })
  }
 },()=>{scraper.visible=true},()=>{scraper.visible=false;grit.forEach(o=>o.visible=false)})
 const {trowel,wet}=pointingTool(r,parent,handle,metal,brass,map,pasteSurface)
 shaftHand(r,trowel,[0,.052,.306],[0,0,1],.06,1,'Trowel')
 trowel.visible=false
 const lay=pointing(r,parent,at,reach,dir,job)
 step({parent,strokeTime:.58,hint:'Draw the trowel across to press in fresh lime',from:at(0),to:at(1),fx:'mortar',
  move(p){
   pointLime(trowel,wet,at,p,dir,r.level,false)
   lay(p)
   // Local lime is laid first. The permanent bedding replaces it on commit.
  }
 },()=>{trowel.visible=true})
 if(job===1||job===2){
   const flake=r.mesh(schistChock(reach,at),r.mat(0x9f9b94,stone),at(.46),parent)
   flake.visible=false
   const rest=at(.46,-.002),start=at(.19,.15).add(V(0,-standoff*.14,0))
   step({parent,hint:'Seat the flat chock on the bed of lime',from:start,to:rest,mode:'place',fx:'stone',
    move(p,delta){
      // Square up over the socket before pressing into the lime.
      const align=sat(p/.76)
      flake.position.lerpVectors(start,rest,delta?p:align)
      if(!delta)flake.position.z=start.z+(rest.z-start.z)*p*p
      if(delta)flake.position.add(delta)
      flake.rotation.z=(1-align)*.45
    }
   },()=>{flake.visible=true;trowel.visible=false},()=>{trowel.visible=true})
 }
 step({parent,strokeTime:.49,done:pass=>putAway(r,trowel,pass),hint:job===3?'Strike a slope so the rain drains away':job===1||job===2?'Pack the edges around the chock':'Pull the edge back to smooth the seam',from:at(1),to:at(0),fx:'mortar',
  move(p){
   pointLime(trowel,wet,at,p,dir,r.level,true)
   lay(1-p,true)
  }
 },()=>{wet.visible=false},()=>{trowel.visible=false})
}

function gutter(w){
 const {r,site,piece,fit,step,view}=w
 const back=piece('larch',0,4*FLAT),lip=piece('larch',4*FLAT),pin=piece('iron')
 back.geometry.computeBoundingBox()
 const x=back.geometry.boundingBox.getCenter(V()).x,y=3.295-.012*x
 const trough=r.group([0,0,0],site)
 trough.add(back,lip)
 const side=r.level%2?1:-1
 const seatView=()=>r.view([x+.178*side,y+.475,4.848],[x,y-.127,3.73],47,site,.32)
 view([x+.66*side,y+.493,4.358],[x+.025*side,y-.246,4.155],57)
 const hold=V(0,-.236,.57)
 trough.position.copy(hold)
 // A single bent edge runs tangent to the seven flat stave faces.
 // The cutting profile is swept across the steel and relieved behind
 // the leading edge. The wings turn up above the rims into the handles.
 const near=V(x-.412*side,y+.012*.412*side-.0685,3.603).add(hold)
 const far=near.clone().add(V(side*.824,-.012*.824*side,0))
 const tool=r.group(near,site),iron=r.metal(0x858378),beech=r.wood(0x995330)
 const profile=new T.Shape()
 profile.moveTo(-.151,.092)
 profile.lineTo(-.094,.081)
 profile.lineTo(-.073,.071)
 function bowl(rad,sign){
  for(let i=-28;i<=28;i++){
   const a=i*.443/8*sign
   profile.lineTo(rad*Math.sin(a),.0685-rad*Math.cos(a))
  }
 }
 bowl(.0685,1)
 profile.lineTo(.073,.071)
 profile.lineTo(.094,.081)
 profile.lineTo(.151,.092)
 profile.lineTo(.151,.106)
 profile.lineTo(.091,.094)
 profile.lineTo(.064,.081)
 bowl(.057,-1)
 profile.lineTo(-.064,.081)
 profile.lineTo(-.091,.094)
 profile.lineTo(-.151,.106)
 profile.closePath()
 const steel=new T.ExtrudeGeometry(profile,{depth:.051,bevelEnabled:false})
 steel.translate(0,0,-.0255).rotateY(-Math.PI/2)
 const vertices=steel.attributes.position
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i)
  vertices.setY(i,y-.012*x+(.0255-x*side)*.041)
 }
 steel.computeVertexNormals()
 const toolFace=r.mesh(steel,drawknifeIron(r,steel,side),[0,0,0],tool)
 toolFace.name='Hollow drawknife'
 // Turn the beech and rolled brass on one spindle. Start the ferrule
 // beyond the full width of the forged wing, leaving only the tang inside.
 const brass=r.metal(0xc59a58)
 function turn(points){
  const geo=new T.LatheGeometry(points.map(([h,d])=>new T.Vector2(d*.001,h*.001)),32)
  // One triangle per sector at each pole. Run the grain along the shaft.
  const n=points.length,uv=geo.attributes.uv
  geo.setIndex(Array.from(geo.index.array).filter((_,i)=>{
   const j=Math.floor(i/3)%(2*(n-1))
   return j!==0&&j!==2*n-3
  }))
  for(let i=0;i<uv.count;i++)uv.setXY(i,points[i%n][0]/128,1-uv.getX(i))
  return geo
 }
 const collar=turn([[0,0],[0,19],[.6,21],[2,22],[4,22],[5,21.5],[6,22],
  [16,22],[17,21.5],[18,22],[20,22],[21,21],[21,0]])
 const handle=turn([[21,0],[21,20],[23,20],[32,19],[46,20],[68,23],[88,25],
  [99,27.5],[104,28],[108,27],[112,24],[115,18],[117,10],[117.5,0]])
 for(const k of [-1,1]){
  const spindle=r.group([0,.101,k*.157],tool)
  spindle.quaternion.setFromUnitVectors(V(0,1,0),V(0,.183,k).normalize())
  r.rod(iron,[0,-.024,0],[0,.008,0],.009,.011,spindle,24)
  r.mesh(collar,brass,[0,0,0],spindle)
  r.mesh(handle,beech,[0,0,0],spindle)
  shaftHand(r,spindle,[0,.068,0],[0,1,0],.047,-k*side,'Drawknife')
 }
 const curls=[]
 for(let i=0;i<9;i++){
  const curl=r.mesh(new T.TorusGeometry(.019,.004,4,14,5.25),0xf1c382,[0,0,0],site)
  curl.visible=false;curls.push(curl)
 }
 const passes=r.level%2?3:2
 const testFlow=(w.id==='B'?[0,3,5,7]:[1,4,7]).includes(r.level)
 const seated=testFlow&&r.state.spillways?.[r.id]===r.level
 // Once the two cuts at the eaves have been learned the straight
 // sections come pre-hollowed. Only joints at a change of pitch need paring.
 const straight=r.state.activity?.gutter>=2&&[2,3,5,6].includes(r.level)
 const liftingHands=r.group([x,y,3.603],trough)
 liftingHands.visible=false
 for(const k of [-1,1])supportRim(r,liftingHands,k*.361,k)
 function lowerHands(pass){
   r.tween(.62,t=>{
     liftingHands.userData.unhook=ease(sat(t/.27))
     const u=ease(sat((t-.16)/.84))
     liftingHands.position.z=3.603+.457*u
     liftingHands.position.y=y-.39*u*u
   },()=>{liftingHands.visible=false;pass()})
 }
 if(seated)r.offset=4
 if(!seated){
 if(straight){
   tool.visible=false;trough.position.z=.32;seatView()
 }else step({strokeTime:.84*passes,done(pass){
   // Break contact with a vertical lift before retracting along
   // the axis of the cut. The edge stays above the two rims.
   r.tween(.57,t=>{
     const u=ease(sat((t-.24)/.76))
     tool.position.copy(near).add(V(.49*side*u,.109*ease(sat(t/.41))+.026*u,0))
     tool.rotation.z=side*.12*u
   },pass)
 },hint:'Shave the hollow with the drawknife',mode:'scrub',passes,from:near,to:far,
  move(p){
   const u=ease(sweep(p,passes))
   tool.position.copy(mix(near,far,u))
   curls.forEach((curl,i)=>{
    const t=sat((p-.09*i-.026)*4.1)
    curl.visible=t>0&&t<1
    curl.position.copy(mix(near,far,ease(sweep((.09*i+.026)*passes,1)))).add(V(.05*t,.122*wave(t)-.187*t*t,.152*t))
    curl.rotation.set(t*5,2*t,i+t)
   })
  }
 },null,()=>{
   tool.visible=false;curls.forEach(o=>o.visible=false)
   seatView()
   r.tween(.31,p=>{trough.position.z=.57-.25*ease(p)})
 })
 step({settleView:.33,strokeTime:.74,done:lowerHands,hint:straight?'Seat the pre-cut length on the iron saddles':r.level?'Lift the trough to meet the last length':'Slide the trough onto the iron saddles',
  from:offset([x,y-.044,3.678],[0,-.236,.32]),to:[x,y-.044,3.678],fx:'wood',
  move(p){
   // Lift clear outboard of the saddles, slide in under the eaves and
   // settle onto the flat seats. The stops are still off the brackets.
   const lift=ease(sat(p/.43)),slide=ease(sat((p-.43)/.49)),drop=ease(sat((p-.92)/.08))
   trough.position.set(0,hold.y*(1-lift)+.003*(lift-drop),.32*(1-slide))
  }
 },()=>{liftingHands.visible=true})
 }else{
  trough.position.set(0,0,0);tool.visible=false;seatView()
 }
 const hooks=[]
 for(let n=-5;n<=5;n++){
  const u=n*.836
  if(Math.floor((u+4.49)/1.1225)===r.level)hooks.push(V(u,3.295-.012*u-.128,3.781))
 }
 const end=hooks.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]
 if(!seated){
  pin.visible=false
  const handle=offset(end,[0,0,.037])
  step({hint:hooks.length>1?'Slide both stops into the iron arms':'Slide the stop into the iron arm',
   from:offset(end,[0,0,.302]),to:handle,fx:'metal',mode:'place',
   move(p){pin.position.z=.302-.265*p}
  },()=>{pin.visible=true;pin.position.z=.302})
 strike(w,handle,[0,0,1],'Tap the iron pin flush','pin',()=>{
  pin.position.z=0
  if(testFlow){(r.state.spillways??={})[r.id]=r.level;r.save()}
 },.73)
 }

 if(testFlow){
   const water=r.mat(0xbedae1,{metalness:.035,roughness:.15,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide})
   water.forceSinglePass=true
   water.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       float reflection=1.-abs(dot(normal,normalize(vViewPosition)));
       diffuseColor.a=.089+.28*pow(reflection,3.);
       outgoingLight=min(outgoingLight,vec3(.43,.52,.58))+vec3(.3,.48,.57)*pow(reflection,5.);
       #include <opaque_fragment>`)
   }
   const mug=r.group([x-.297,y+.132,3.797],site),tin=campEnamel(r)
   // The roof's furthest point is z=3.604. The enamel cup rotates about
   // local X. Even its full diagonal remains clear of the final roof.
   const body=r.mesh(new T.CylinderGeometry(.078,.069,.132,32,1,true),tin,[0,-.005,0],mug)
   body.material.side=T.DoubleSide
   r.rod(tin,[0,-.071,0],[0,-.068,0],.069,.069,mug,32)
   const foot=r.metal(0x99a9a3)
   r.mesh(new T.TorusGeometry(.066,.0037,9,36),foot,[0,-.070,0],mug).rotation.x=Math.PI*.5
   r.mesh(new T.TorusGeometry(.049,.0013,6,32),tin,[0,-.071,0],mug).rotation.x=Math.PI*.5
   r.mesh(new T.TorusGeometry(.078,.004,6,32),r.metal(0xe0d9be),[0,.06,0],mug).rotation.x=Math.PI*.5
   const fill=r.rod(water,[0,-.002,0],[0,.002,0],.069,.069,mug,26)
   // Soldered straps meet the tapered enamel wall below the rolled lip.
   // Only the ends of the C touch the body. Nothing crosses the opening.
   const handle=new T.CubicBezierCurve3(V(-.076,.031,0),V(-.149,.043,0),V(-.149,-.055,0),V(-.071,-.042,0))
   r.mesh(new T.TubeGeometry(handle,32,.008,12,false),tin,[0,0,0],mug)
   for(const u of [0,1]){
    const mount=handle.getPoint(u)
    r.sphere(tin,mount,[.006,.014,.013],mug)
   }
   pouringGrip(r,mug)
   const spill=r.group([0,0,0],site)
   const foam=r.mat(0xe4faf9,{emissive:0x87b5c2,emissiveIntensity:.16,transparent:true,opacity:.55,depthWrite:false})
   // A swept cross-section narrows from the cup, spreads along the hollow
   // and rolls over the outlet. The same strip carries two fine glints.
   const n=112,ring=12,path=[],verts=new T.BufferAttribute(new Float32Array((n+1)*ring*3),3)
   const surface=new T.BufferGeometry(),indices=[]
   for(let i=0;i<=n;i++){
    const t=i/n,fall=sat(t/.25),d=sat((t-.25)/.61),over=sat((t-.86)/.14)
    const u=-.297+.861*d*d+.058*over
    path.push(V(x+u,y-.050-.012*u+.108*(1-fall*fall)-over*over*.235,3.726-.123*fall))
    if(i<n)for(let j=0;j<ring;j++){
     const a=i*ring+j,b=i*ring+(j+1)%ring
     indices.push(a,b,a+ring,b,b+ring,a+ring)
    }
   }
   surface.setAttribute('position',verts);surface.setIndex(indices)
   const ribbon=r.mesh(surface,water,[0,0,0],spill)
   ribbon.frustumCulled=false
   const mask=back.material.userData.casaSurface.runoff
   mask.drying=0
   const wet=mask.value
   r.cleanup(()=>{if(wet.z>.3)mask.drying=performance.now()})
   const frame=path.map((at,i)=>{
    const forward=path[Math.min(n,i+1)].clone().sub(path[Math.max(i-1,0)]).normalize()
    const broad=V().crossVectors(forward,V(0,0,1)).normalize()
    return [broad,V().crossVectors(forward,broad).normalize()]
   })
   const glints=Array.from({length:16},()=>r.sphere(foam,[0,0,0],[.016,.0013,.0016],spill))
   const falling=Array.from({length:13},(_,i)=>r.sphere(i%3?water:foam,[0,0,0],[.002,.007,.003],spill))
   const spray=Array.from({length:9},()=>r.sphere(foam,[0,0,0],[.001,.003,.001],spill))
   spill.visible=false
   // Slide a removable copper shoe beneath the outlet. The two ears
   // carry blue enamel for the barrel and leaf green for the garden.
   const divert=w.id==='B'&&(r.level===0||r.level===7)
   const shoe=r.group([x+.596,y-.153,3.603],site)
   shoe.visible=false
   let selected
   if(divert){
     r.hide(r.scene.getObjectByName('Fitted rain shoe'))
     const paths=[-1,1].map(side=>{
       const branch=r.group([0,0,0],shoe)
       const runner=rainShoe(branch,side)
       const stream=r.box(water,[0,.012,0],[.218,.008,.048],.003,runner)
       stream.visible=false
       const to=V(x+.796+(side-1)*.2,y-.133,3.676)
       const from=to.clone().add(V(side*.079,0,.246))
       return {side,branch,stream,from,to,label:side<0?'Left · Fill the rain barrel':'Right · Water the garden'}
     })
     selected=paths[0]
     step({mode:'place',grips:true,equalGrips:true,settleView:.18,from:selected.from,to:selected.to,choices:()=>paths,choose:q=>selected=q,
       hint:'Fit a spout · left for the barrel, right for the garden',fx:'metal',
       move(p){
         for(const q of paths){
           const t=q===selected?1-p:1
           q.branch.position.set(q.side*.079*t,0,.246*t)
           q.branch.visible=q===selected||p<.9
         }
       }
     },()=>{
       shoe.visible=true
       r.view([x+.611,y+.523,4.549],[x+.595,y-.112,3.726],43,site,.17)
     })
   }
   const flow=runoff()
   let landed=false
   r.cleanup(flow.stop)
   mug.visible=false
   step({done:pass=>putAway(r,mug,pass,.34),settleView:divert?.18:0,hint:'Tip a cup at the high end and follow the fall',from:[x-.297,y+.132,3.797],mode:'hold',seconds:2.26,
    move(p){
     mug.rotation.x=-1.44*ease(sat(p/.19))*(1-ease(sat((p-.61)/.34)))
     fill.position.y=.035-.095*sat((p-.16)/.38)
     fill.visible=p<.56
     flow.move(p)
     const front=(p-.123)*2.51,tail=(p-.594)*2.51
     if(divert&&front>1.04&&!landed){
       landed=true
       r.sound(selected.side<0?'water':'sprinkle',.51,{pan:selected.side*.55})
     }
     const length=sat((front-.25)/.61)**2
     wet.set(x-.297,.858*length,sat((front-.21)*9))
     const lip=V(0,.06,-.078).applyQuaternion(mug.quaternion).add(mug.position)
     for(let j=0;j<28;j++){
      const k=j/28
      path[j].y=lip.y+(y-.047-lip.y)*k*k
      path[j].z=lip.z+(3.603-lip.z)*k
     }
     const lo=Math.floor(n*sat(tail)),hi=Math.ceil(n*sat(front))
     for(let i=lo;i<=hi;i++){
      const t=i/n,run=ease(sat((t-.235)/.036))*(1-ease(sat((t-.84)/.06)))
      const size=Math.sqrt(Math.max(.002,sat((front-t)*35)*sat((t-tail)*27)))*(1-ease(sat((t-.88+.008*Math.sin(p*71))/.064)))
      const ripple=Math.sin(69*t-p*87)*.19+Math.sin(123*t-p*106)*.08
      const [a,b]=frame[i]
      for(let j=0;j<ring;j++){
       const rad=j*Math.PI*2/ring
       const A=size*(.009+.002*run)*(1+ripple)*Math.cos(rad)
       const B=size*(.009+.020*run)*(1+ripple*.55)*Math.sin(rad)
       const c=path[i]
       verts.setXYZ(i*ring+j,c.x+A*a.x+B*b.x,c.y+A*a.y+B*b.y,c.z+A*a.z+B*b.z)
      }
     }
     verts.needsUpdate=true
     surface.setDrawRange(lo*ring*6,(hi-lo)*ring*6)
     surface.computeVertexNormals()
     if(divert){
       const fill=sat((front-.942)*8)*(1-sat((tail-.94)*7))
       selected.stream.visible=fill>0
       selected.stream.scale.x=Math.max(.001,fill)
       selected.stream.position.x=selected.side*.109*fill
     }
     falling.forEach((o,i)=>{
      const q=(p*(5.5+.84*Math.sin(i*26))+i*.381966)%1
      o.visible=front>.907+.13*q&&tail<.907+.13*q
      o.position.set(x+.591+q*(.032+.03*Math.sin(i*29)),y-.098-.22*q*(q+.12),3.603+(.006+q*.022)*Math.sin(i*34))
      if(divert)o.position.set(x+.596+selected.side*(.21+.04*q),y-.21-.16*q*q,3.603+.012*Math.sin(i*34))
      o.scale.setScalar((.0041+.0011*Math.sin(i*11))*(1-.37*q));o.scale.y*=1.3+3.7*q
     })
     glints.forEach((o,i)=>{
      const t=(p*1.42+i*.131)%1
      o.visible=t>.30&&t<.84&&t<front-.02&&t>tail+.01
      o.position.copy(path[Math.round(t*n)])
      o.position.z+=.016*Math.cos(i*32)
      o.position.y+=.010
      o.scale.x=.003+.012*wave((t-.3)/.54)
     })
     spray.forEach((o,i)=>{
      const t=(p*(5+Math.sin(i))+i*.618)%1
      o.visible=p>.23&&p<.675
      o.position.set(x-.297+(.062+.036*Math.cos(i))*t*Math.sin(i*19),y-.042+(.019+.023*Math.cos(i*4))*wave(t),3.603+.029*Math.cos(i*28)*t)
      o.scale.setScalar(.0024*wave(t));o.scale.y*=1.65
     })
    }
   },()=>{
    if(divert)r.view([x+.225,y+.91,4.875],[x+.19,y-.054,3.66],48,site,.17)
    else r.view([x-.166,y+.78,4.611],[x+.031,y+.016,3.642],45,site,.001)
    mug.visible=spill.visible=true
   },()=>{
    if(divert){
      r.state.runoff=selected.side<0?'barrel':'garden'
      r.save()
    }
    shoe.visible=mug.visible=spill.visible=false
   })
 }
}


// The first and sixth furnishings share the carpenter's trestle construction.
// Leave the slats out of the base so they can actually be lowered onto it.
// Ratchet and brace. Place the driving tip at the joint and rotate the crank
// about its axis while the head seats against the wood.
function tighten(w,at,normal,hint,scale=1){
 const {r,site,step}=w
 const jig=r.group(at,site),tool=r.group([0,0,0],jig)
 jig.quaternion.setFromUnitVectors(V(0,0,1),pt(normal).normalize())
 jig.scale.setScalar(scale)
 const iron=r.metal(0x514c44),wood=r.wood(0xb97542),copper=r.metal(0xc58a42)
 const bar=(a,b,s,m=iron)=>r.rod(m,a,b,s,s,tool)
 bar([0,0,-.04],[0,0,.07],.013)
 bar([0,0,0],[0,0,.013],.028,copper)
 bar([0,0,.052],[0,0,.095],.024)
 bar([0,0,.094],[.133,0,.109],.013)
 bar([.133,0,.108],[.133,0,.247],.014)
 bar([.133,0,.127],[.133,0,.228],.027,wood)
 bar([.133,0,.121],[.133,0,.131],.028,copper)
 bar([.133,0,.225],[.133,0,.235],.028,copper)
 bar([.133,0,.246],[0,0,.258],.013)
 bar([0,0,.258],[0,0,.286],.023)
 r.sphere(wood,[0,0,.298],[.046,.046,.024],tool)
 jig.visible=false
 let tick=0
 step({mode:'turn',from:at,hint,turns:.88,fx:'wood',move(p){
  tool.rotation.z=-Math.PI*1.76*p
  tool.position.z=.039*(1-p)
  if(p>tick){r.sound('metal',.36);tick=p+.225}
 }},()=>{jig.visible=true},()=>{jig.visible=false})
}

function trestle(w,cot){
 const {bundle,piece,fit}=w
 const frame=bundle(['larch',0,6*BAR],['larch',10*BAR,7*BAR],'iron')
 const slats=piece('larch',6*BAR,4*BAR)
 const x=cot?2.981:-3.146,y=cot?.407:.638,z=cot?.656:.73
 fit(frame,cot?'Set the bed frame by the window':'Stand the trestle under the copper pans',
  [cot?-.675:.679,.236,-.271],[x,y-.165,z-.22])
 fit(slats,cot?'Lower the slats onto the rails':'Lower the top across both trestles',
  [cot?-.136:.149,.422,.098],[x,y,z])
}

function home(w){
 const {r,site,piece,bundle,count,fit,step,view}=w
 if(w.id==='B'&&r.level===3)return dryingRack(w)
 switch(r.level){
 case 0:{
  view([.53,1.802,1.623],[2.91,.59,.63],49)
  trestle(w,true)
  const ends=piece('larch',17*BAR)
  ends.visible=false
  step({hint:'Slot both end boards between the posts',mode:'place',fx:'wood',
   from:[2.93,.92,1.723],to:[2.93,.527,1.723],
   move(p){ends.position.set(0,.393*(1-p),0)}
  },()=>{ends.visible=true})
  strike(w,[2.45,.525,1.718],[-1,0,0],'Tap the footboard into its slot','wood',null,1.15)
  const bedding=piece('ticking')
  // The head and foot panels leave only a narrow throat. Hold the
  // bolster between the posts while the hand lowers the ticking.
  bedding.visible=false
  step({hint:'Lay the ticking and bolster on the slats',mode:'place',fx:'cloth',
   from:[2.92,1.052,.525],to:[2.92,.591,.525],
   move(p){bedding.position.set(0,.461*(1-p),0)}
  },()=>{bedding.visible=true})
  const quilt=piece(w.id==='A'?'madder':'bracken')
   const first=w.id==='A'?'madder':'bracken'
   const samples=[first,first==='madder'?'bracken':'madder'].map((name,i)=>{
    const from=[2.931,.638,.43+i*.692],mat=r.mat(0xfff9ed,{map:weave(name)})
    const obj=r.box(mat,from,[.58,.114,.515],.041,site)
    obj.visible=false;obj.rotation.y=i?.08:-.034
    return {from,name,obj,label:name==='madder'?'Madder wool':'Bracken wool'}
   })
   let selection=samples[0]
   step({mode:'tap',grips:true,equalGrips:true,hint:'Choose a cover · tap either wool or use ← →',from:samples[0].from,
    choices:()=>samples,choose:s=>selection=s,fx:'cloth'
   },()=>samples.forEach(s=>s.obj.visible=true),()=>{
    samples.forEach(s=>s.obj.visible=false)
    r.cover=selection.name
    const original=quilt.material.map
    quilt.material.map=weave(r.cover)
    r.cleanup(()=>{quilt.material.map=original})
   })
  step({hint:'Pull the wool cover up to the pillow',from:[2.96,.697,1.28],to:[2.96,.697,.238],fx:'cloth',
   move(p){
    quilt.scale.z=.216+.784*p
    quilt.position.z=1.652*(1-quilt.scale.z)
    quilt.scale.y=1.54-.54*p
    quilt.position.y=.544*(1-quilt.scale.y)
   }
  },()=>{quilt.visible=true})
  quilt.visible=false
  break
 }
 case 1:{
  view([.717,2.65,1.667],[.41,.178,.307],52)
  const rug=piece('plain',0,3*FLAT),fringe=piece('plain',3*FLAT,52*FLAT)
  const roll=r.group([0,0,0],site)
  r.rod(0x803d2d,[0,0,-.861],[0,0,.861],.108,.108,roll,24)
  for(const side of [-1,1]){
   for(let i=0;i<4;i++){
    const radius=.096-.022*i
    r.mesh(new T.TorusGeometry(radius,.006,6,26),0xd69452,[0,0,.865*side],roll)
   }
   r.rod(0xd3a462,[0,0,.686*side],[0,0,.709*side],.111,.111,roll,24)
  }
  step({hint:'Unroll the wool rug across the floor',from:[-.683,.237,.312],to:[1.702,.237,.312],fx:'cloth',
   move(p){
    roll.position.set(-.683+2.385*p,.231-.078*p,.312)
    roll.rotation.z=-p*24
    roll.scale.x=roll.scale.y=1-.8*p
    rug.scale.x=fringe.scale.x=.073+.927*p
    rug.position.x=fringe.position.x=-.872*(1-rug.scale.x)
   }
  },null,()=>{roll.visible=false})
  const loom=r.group([1.716,.215,.31],site)
  const frame=r.wood(0x8a5232),copper=r.metal(0xce9b53)
  r.rod(frame,[0,0,-.918],[0,0,.93],.054,.054,loom)
  for(const k of [-1,1]){
   r.rod(copper,[0,0,.81*k],[0,0,.86*k],.069,.069,loom)
   r.rod(frame,[0,-.147,.88*k],[0,.147,.88*k],.019,.019,loom)
  }
  loom.visible=false
  step({hint:'Turn the roller to tension the warp',mode:'turn',turns:.8,from:[1.716,.218,-.57],fx:'wood',
   move(p){
    loom.rotation.z=-p*Math.PI*1.6
    rug.scale.z=fringe.scale.z=.949+p*.051
    rug.position.z=fringe.position.z=.31*(1-rug.scale.z)
   }
  },()=>{loom.visible=true},()=>{loom.visible=false})

  const shuttle=r.group([0,0,0],site)
  const spindle=r.wood(0x754028)
  r.sphere(spindle,[0,0,0],[.056,.022,.162],shuttle)
  r.box(0x381e11,[0,.016,0],[.063,.017,.19],.007,shuttle)
  r.rod(0xe2bf78,[0,.031,-.077],[0,.031,.077],.026,.026,shuttle)
  for(let j=0;j<8;j++)r.rod(0xc19454,[0,.031,-.07+j*.02],[0,.031,-.066+j*.02],.027,.027,shuttle)
  for(let side of [-1,1]){
   const diamonds=piece('plain',(55+(side===1?14:0))*FLAT,14*FLAT)
   diamonds.visible=false
   const a=V(-.641,.169,.31+side*.273),b=V(1.437,.169,a.z)
   step({hint:side<0?'Weave the first row of diamonds':'Pass the shuttle along the second row',
    from:a,to:b,fx:'cloth',move(p){
     shuttle.position.copy(mix(a,b,p));shuttle.position.z+=.173*Math.sin(14*p*Math.PI)
     shuttle.rotation.y=1.571+.53*Math.cos(p*14*Math.PI)
     diamonds.geometry.setDrawRange(0,FLAT*Math.round(p*14))
    }
   },()=>{diamonds.visible=shuttle.visible=true},()=>{shuttle.visible=false})
  }
  break
 }
 case 2:{
  view([1.617,1.925,-.131],[1.915,1.832,-2.191],49)
  for(let j=0;j<2;j++){
   const height=1.57+j*.54
   const support=piece('larch',(3*j+1)*BAR,2*BAR)
   const board=piece('larch',3*j*BAR,BAR)
   fit(support,j?'Line the upper brackets up with the lower pair':'Set the two corbels against the stone',
    [j?.298:-.291,.016,.317],[1.909,height-.139,-2.206])
   fit(board,j?(w.id==='B'?'Fit the high shelf for the drying rack':'Fit the high shelf beneath the herbs'):'Rest the low shelf on its brackets',
    [0,.235,.297],[1.912,height,-2.084])
   if(j)strike(w,[2.639,height,-2.024],[0,0,1],'Tap the upper shelf against the stone','wood',null,.93)
   else tighten(w,[1.167,height,-2.024],[0,0,1],'Turn the brace to secure the lower shelf')

  }
  break
 }
 case 3:{
  view([1.914,1.968,-.427],[1.875,1.97,-2.164],46)
  const pottery=piece('plain',0,POT*5),books=piece('plain',POT*5,BAR*5)
  const candle=bundle(['plain',POT*5+BAR*5],'iron'),flame=piece('glow')
  flame.visible=false
  fit(pottery,'Slide the jars onto the lower shelf',[.087,.152,.431],[1.882,1.65,-2.12],'stone')
  fit(books,'Stand the notebooks upright',[.292,-.238,.304],[1.37,2.262,-2.14],'paper')
  fit(candle,'Set the brass saucer by the books',[.448,-.209,.224],[2.055,2.187,-2.162],'metal')
  const match=r.group([2.061,2.37,-2.161],site)
  r.rod(0xd9ba7c,[.015,.012,0],[.196,-.061,.047],.007,.007,match)
  r.sphere(0x5d2c1e,[.01,.011,0],[.014,.016,.014],match)
  r.sphere(new T.MeshBasicMaterial({color:0xffb756}),[.011,.033,0],[.013,.034,.013],match)
  const glow=r.light([2.05,2.413,-2.074],0,1.28,site)
  match.visible=false
  step({hint:'Hold the match to the wick',from:[2.061,2.37,-2.161],mode:'hold',seconds:.84,fx:'fire',
   move(p){
    match.position.x=2.061+.199*(1-p)**3
    flame.visible=p>.6
    glow.intensity=.21*p*p
   }
  },()=>{match.visible=true},()=>{match.visible=false})
  break
 }
 case 4:{
  view([-1.12,1.53,-.267],[-2.594,1.135,-1.814],56)
  const ledge=piece('larch',0,BAR)
  fit(ledge,'Slip the mantel behind the stovepipe',[.482,.14,0],[-2.849,1.655,-2.069])
  tighten(w,[-2.49,1.644,-2.044],[0,0,1],'Turn the brace to anchor the mantel')
  for(let j=0;j<3;j++){
   const poker=bundle(['larch',BAR+96*j,96],['iron',180*j,180])
   fit(poker,['Stand the first iron by the stove','Nest the next tool alongside it','Fit the last handle in the rack'][j],
    [.378-.033*j,.301,.244],[-2.31+.117*j,1.041,-1.923],'metal')
  }
  break
 }
 case 5:{
  view([-.942,1.558,.193],[-3.072,.589,.731],51)
  trestle(w,false)
  tighten(w,[-2.818,.586,.73],[1,0,0],'Turn the brace to fix the jug board')
  for(let j=0;j<2;j++){
   const jars=piece('plain',2*POT*j,2*POT)
   fit(jars,j?'Set down the two remaining jugs':'Set the first pair under the pans',
    [.279,.304,j?-.284:.279],[-3.222,.718,.33+j*.738],'stone')
  }
  break
 }
 default:planters(w)
 }
}

function planters(w){
 const {r,site,view,step,fit,piece,count}=w
 const planting=r.level===7
 const cam=x=>[x+.193,planting?2.205:1.75,planting?4.434:4.846],aim=x=>[x,planting?1.23:1.124,3.265]
 view(cam(-2.38),aim(-2.38),46)
 r.light([2.224,1.72,4.056],1.15,3,site)
 let cursor=0
 function pan(pass){
  r.view(cam(2.38),aim(2.38),46,site,.88)
  r.tween(.93,()=>{},pass)
 }
 for(const sign of [-1,1]){
  const x=2.38*sign,after=sign<0?pan:null
  if(!planting){
   const span=count('larch')/2,first=sign<0?0:span
   const brackets=piece('larch',first+span-2*BAR,BAR*2)
   const box=piece('larch',first,span-2*BAR)
   fit(brackets,'Seat the two supports beneath the sill',[.289,-.174,.219],[x,.922,3.303])
   if(sign<0)tighten(w,[x-.44,.928,3.383],[0,0,1],'Turn the brace to fix the sill bracket',.83)
   else strike(w,[x+.44,.928,3.383],[0,0,1],'Tap the bracket into the socket','wood',null,.86)
   fit(box,'Lower the larch box onto its supports',[-.054,.392,.196],[x,1.106,3.29],'wood',.03,after)
   continue
  }
  const bed=piece('botany',cursor)
  const a=bed.geometry.attributes.position
  let n=0
  while(n<a.count&&a.getX(n)*sign>0)n++
  bed.geometry.setDrawRange(0,n)
  cursor+=n
  bed.visible=false
  const half=count('loam')/2
  const soil=piece('loam',sign<0?0:half,half)
  const compact=tampSoil(soil.geometry,x)
  function settle(p){
    const edge=x-.54+1.08*sweep(p,2)
    tamp.position.set(edge,compact(p,edge),3.242)
    tamp.rotation.z=.026*Math.sin(4*Math.PI*p)
  }
  soil.visible=false
  const tamp=r.group([0,0,0],site)
  r.box(r.wood(0x92502c),[0,0,0],[.152,.037,.18],.012,tamp)
  r.rod(r.wood(0xb7804a),[0,.01,0],[0,.162,.035],.024,.036,tamp)
  r.rod(r.metal(0x9e7a54),[0,.022,.003],[0,.039,.007],.029,.029,tamp)
  shaftHand(r,tamp,[0,.102,.021],[0,.152,.035],.063,1,'Tamper')
  tamp.visible=false
  step({done:pass=>putAway(r,tamp,pass),hint:'Rub back and forth to pack the soil',mode:'scrub',passes:2,from:[x-.54,1.16,3.26],to:[x+.54,1.16,3.26],fx:'gravel',
   move:settle
  },()=>{soil.visible=tamp.visible=true},()=>{tamp.visible=false})
  fit(bed,'Tuck the flowering herbs into the soil',[.113,.312,.097],[x,1.311,3.317],'leaves',.02,after)
 }
}

// Choose a lifting rig for the second cabin. Reuse the same setup as work moves
// down the loft, including after a saved visit and an overnight stay.
function faggioLift({r,site,step},tie,x,z,side){
 // A practice lift in a finished room needs the same clear headroom.
 r.scene.traverse(o=>{if(o.name.startsWith('Bcreels/'))r.hide(o)})
 const hoist=r.group([x,3.23,z*1.65],site)
 hoist.visible=false
 const iron=r.metal(0x454439),hemp=r.wood(0xb28b54),oak=r.wood(0x9b6738)
 const wheel=r.group([side*.37,-.1,0],hoist)
 const bronze=r.metal(0xb88847)
 // The bearing bridges the gap between the mast and the turning drum.
 r.rod(iron,[side*.111,-.1,0],[side*.261,-.1,0],.023,.023,hoist)
 for(const t of [.127,.24])r.rod(bronze,[side*(t-.009),-.1,0],[side*(t+.009),-.1,0],.04,.04,hoist,18)
 r.rod(iron,[side*.1,0,0],[side*.139,0,0],.028,.028,wheel)
 r.rod(bronze,[side*.131,0,0],[side*.151,0,0],.018,.018,wheel,6)
 r.rod(iron,[-.115,0,0],[.115,0,0],.09,.09,wheel,24)
 for(const s of [-1,1])r.rod(oak,[s*.094,0,0],[s*.112,0,0],.121,.121,wheel,22)
 for(let j=-4;j<=4;j++)r.mesh(new T.TorusGeometry(.091,.011,6,24),hemp,[j*.02,0,0],wheel).rotation.y=Math.PI/2
 r.rod(iron,[side*.12,0,0],[side*.12,-.183,0],.018,.018,wheel)
 r.rod(oak,[side*.12,-.183,0],[side*.253,-.183,0],.027,.023,wheel)
 const crankPalm=r.group([side*.188,-.183,0],wheel)
 crankPalm.visible=false
 shaftHand(r,crankPalm,[0,0,0],[1,0,0],.052,-side*z,'Winch')
 r.rod(oak,[side*.189,-3.123,0],[side*.189,.843,0],.056,.049,hoist)
 r.box(oak,[side*.183,.823,.037],[.63,.068,.253],.009,hoist)
 // Two grooved sheaves carry the line in a plane clear of the mast.
 const lineZ=.091
 function cord(a,b,parent=hoist,length=V(...a).distanceTo(V(...b))){
  const obj=r.rod(hemp,a,b,.012,.012,parent,16)
  obj.geometry.dispose()
  obj.geometry=new T.CylinderGeometry(.012,.012,length,18,Math.ceil(128*length))
  const pos=obj.geometry.attributes.position
  const tone=new T.Color(),buf=[]
  for(let j=0;j<pos.count;j++){
   const twist=Math.atan2(pos.getZ(j),pos.getX(j))*3 + pos.getY(j)*Math.PI*48
   const relief=.96+.075*Math.cos(twist)
   pos.setXYZ(j,pos.getX(j)*relief,pos.getY(j),pos.getZ(j)*relief)
   tone.setHex(0xffe9c1).multiplyScalar(.76+.23*Math.cos(twist))
   buf.push(tone.r,tone.g,tone.b)
  }
  obj.geometry.computeVertexNormals()
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(buf,3))
  return obj
 }
 hemp.vertexColors=true
 for(const part of wheel.children)if(part.material===hemp)part.material=oak
 for(let j=0;j<2;j++){
  const cx=side*(j?.062:.308)
  for(const k of [-1,1]){
   const z=lineZ+k*.048
   r.box(iron,[cx,.731,z],[.046,.166,.012],.004,hoist)
   r.rod(iron,[cx,.662,z-.009],[cx,.662,z+.009],.066,.066,hoist,24)
  }
  r.rod(bronze,[cx,.662,.021],[cx,.662,.161],.017,.017,hoist,8)
  r.rod(iron,[cx,.662,.057],[cx,.662,.125],.05,.05,hoist,24)
  const arc=new T.CatmullRomCurve3(Array.from({length:10},(_,i)=>{
   const u=Math.PI/2*(i/9+j)
   return V(cx+side*.062*Math.cos(u),.662+.062*Math.sin(u),lineZ)
  }))
  r.mesh(new T.TubeGeometry(arc,14,.012,10,false),oak,[0,0,0],hoist)
 }
 cord([side*.37,-.1,lineZ],[side*.37,.662,lineZ])
 cord([side*.308,.724,lineZ],[side*.062,.724,lineZ])
 // The sling origin follows the centre of the 149 × 187 mm tie.
 // Touch the underside across its whole width before turning up the sides.
 const sling=r.group([0,0,lineZ],hoist),eye=.219
 const halfWidth=.149/2+.012,bottom=-.187/2-.013
 for(const d of [-1,1]){
  const base=[d*halfWidth,bottom,0],shoulder=[d*halfWidth,.107,0]
  cord(base,shoulder,sling)
  cord(shoulder,[0,eye,0],sling)
  for(const corner of [base,shoulder])r.sphere(oak,corner,[.012,.012,.012],sling)
 }
 r.rod(oak,[-halfWidth,bottom,0],[halfWidth,bottom,0],.013,.013,sling)
 r.sphere(oak,[0,eye,0],[.016,.021,.016],sling)
 const rope=cord([0,0,lineZ],[0,1,lineZ])
 const hand=[x,2.84,z*1.9],seat=[x,3.46,z*1.9],handle=[x+side*.49,3.13,z*1.65]
 let tooth=0,lastClick=-Infinity,lastCreak=-Infinity
 function raise(p){
  const angle=p*.62/.091
  const next=r.state.winch?Math.floor(angle*18/(2*Math.PI)):Math.floor(p*5)
  const now=performance.now()
  if(next>tooth&&p<.973){
   if(r.state.winch&&now-lastClick>=62){r.sound('tooth',.28);lastClick=now}
   if(now-lastCreak>=441){r.sound('strain',r.state.winch?.28:.42);lastCreak=now}
  }
  tooth=Math.max(next,tooth)
  tie.position.set(0,-.62*(1-p),0)
  // The shoes take the lateral load. Only vertical travel is possible.
  wheel.rotation.x=angle
  crankPalm.rotation.x=-angle+.124*Math.sin(angle)
  sling.position.y=3.479-3.23+tie.position.y
  const h=.662-sling.position.y-eye
  rope.scale.y=h;rope.position.y=.662-h/2
 }
 if(r.state.winch==null){
   const choices=[{from:handle,label:'Use a hand winch',winch:true},{from:hand,label:'Lift the timber by hand',winch:false}]
   step({mode:'tap',from:handle,grips:true,equalGrips:true,choices:()=>choices,choose:c=>r.state.winch=c.winch,
    hint:'Choose for this loft · touch the winch or the timber',
    done(pass){r.state.winch??=true;r.save();pass()}
   },()=>{hoist.visible=true;raise(0)})
 }
 const hitch=tieSlings(r,site,tie,x,z,side)
 const lift={move(p){raise(p);hitch.move()},fx:'wood',done(pass){
   if(!r.state.winch){putAway(r,hitch.hand,pass,.41);return}
   putAway(r,crankPalm,pass,.39)
 }}
 step(lift,()=>{
  const crank=r.state.winch
  hitch.show(!crank)
  crankPalm.visible=hoist.visible=crank
  if(crank){
    r.view([x+side*1.02,2.68,z*.79],[x+side*.315,3.184,z*1.59],55,site,.24)
  }
  Object.assign(lift,crank?{mode:'turn',turns:1.09,from:handle,hint:'Wind the drum to raise the sling'}:
   {mode:'place',from:hand,to:seat,hint:'Lift the timber up the iron guides'})
  raise(0)
 },()=>{
  hoist.visible=false;hitch.show(false)
  if(r.state.winch)r.view([x+side*.65,2.37,z*.21],[x,3.43,z*1.76],54,site,.19)
 })
}
