import assert from 'node:assert/strict'
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a)
const mm=x=>Math.round(1000*x)
const note=(peak,k,x)=>{peak[k]=Math.max(peak[k]||0,x)}
const names=['morning','gold','evening','blue','night']
// Local tangent planes from ground() at the two ends of the Faggio bench.
// Rows are x, z, ground y, dY/dX, dY/dZ. Its wooden top is horizontal.
const spots=[[-5.541,.604,.483652556,-.0291222,.31775008],[-6.235,.604,.499924114,-.01896514,.32553359]]
const board=.880776229,nearPalm=[-5.345,board+.09,.48]
const onSeat=(x,z)=>Math.abs(x+5.403)<1.125&&Math.abs(z-.3)<.22
const work=[-8.198,.793271557,1.336],tool=[-8.286,1.46154191,.944]
const both=['l','r']

function shaderValues(uniforms){
 for(const u of uniforms){
  const a=u.value
  if(a?.isTexture)continue
  assert.ok((a.toArray?.()??[a]).every(Number.isFinite),'non-finite material input')
 }
}
// Intersect an eye's centre line with the actual deformed face. A ray
// starting at the pupil should see skin ahead only during a full blink.
function lids(f,id,shut){
 const root=f.root,skin=root.getObjectByName('skin'),eyes=root.getObjectByName('eyes')
 const pos=skin.geometry.attributes.position,idx=skin.geometry.index.array
 const hit=V(),ray=new T.Ray(),points=new Array(pos.count)
 const at=i=>points[i]??(points[i]=skin.getVertexPosition(i,V()).applyMatrix4(skin.matrixWorld))
 for(const [j,s] of both.entries()){
  const eye=root.getObjectByName('eye_'+s).getWorldPosition(V())
  const point=eyes.getVertexPosition(eyes.geometry.attributes.position.count*j/2,V()).applyMatrix4(eyes.matrixWorld)
  ray.direction.subVectors(point,eye).normalize()
  ray.origin.copy(point)
  let covered=false
  for(let i=0;i<idx.length;i+=3){
   if(ray.intersectTriangle(at(idx[i]),at(idx[i+1]),at(idx[i+2]),false,hit)&&hit.distanceTo(point)<.03){
    covered=true;break
   }
  }
  assert.equal(covered,shut,id+' '+s+' lid at blink '+f.report().blink)
 }
}
function checkPosture(f,id,peak){
 const root=f.root
 root.updateMatrixWorld(true)
 const world=n=>root.getObjectByName(n).getWorldPosition(V())
 root.traverse(m=>{
  if(m.isBone){
   assert.ok(m.matrixWorld.elements.every(Number.isFinite))
   assert.ok(Math.abs(m.quaternion.length()-1)<1e-5)
  }
  if(!m.isMesh)return
  assert.equal(m.visible,f.report().level===m.userData.level)
  if(m.morphTargetInfluences)assert.ok(m.morphTargetInfluences.every(x=>Number.isFinite(x)&&x>=0&&x<=1.11))
 })
 for(const s of both){
  const wrist=world('hand_'+s),arm=world('lowerarm_'+s),knuckle=world('middle_01_'+s)
  const wristAngle=knuckle.sub(wrist).angleTo(wrist.sub(arm))*180/Math.PI
  note(peak,'wristDegrees',Math.ceil(wristAngle))
  assert.ok(wristAngle<59,id+' wrist '+wristAngle)
 }
 assert.ok(root.getObjectByName('jaw').quaternion.angleTo(new T.Quaternion())<1e-6)
}
// Numeric silhouette check using the transformed surface, including hair
// and held trim. No camera projection, image generation or GPU readback.
function outline(f,id,game,height,peak){
 const r=f.root,p=V(),bounds=[]
 const eye=r.getObjectByName('eye_r').getWorldPosition(V()).y
 for(let k=0;k<3;k++){
  game.camera.position.set(0,1.6,[2,10,25][k])
  f.tick(0,{action:'idle',look:[0,1.59,2.2]})
  r.updateMatrixWorld(true)
  let floor=10,top=-10,half=0,head=0,depth=0
  r.traverse(m=>{
   if(!m.isMesh||!m.visible)return
   const P=m.geometry.attributes.position
   for(let i=0;i<P.count;i++){
    m.getVertexPosition(i,p)
    if(!m.boundingSphere.containsPoint(p))assert.fail(id+' outside culling volume')
    p.applyMatrix4(m.matrixWorld)
    floor=Math.min(floor,p.y)
    top=Math.max(top,p.y)
    half=Math.max(half,Math.abs(p.x))
    if(p.y>=eye-.06)head=Math.max(head,Math.abs(p.x))
    depth=Math.max(depth,Math.abs(p.z))
   }
  })
  assert.ok(Math.abs(floor)<.008&&Math.abs(top-height/100)<.113,id+' head and soles')
  assert.ok(half>.21&&half<.46&&head>.063&&head<.20&&depth<.4,id+' silhouette '+[k,half,head,depth])
  bounds.push([top,half,head])
 }
 for(const b of bounds.slice(1)){
  const [h,w,head]=b.map((x,i)=>Math.abs(x-bounds[0][i]))
  note(peak,'lodHeightMm',mm(h))
  assert.ok(h<.031&&w<.044&&head<.052,id+' silhouette changed at distance')
 }
 for(const [z,k] of [[5.5,0],[6.15,1],[5.95,1],[5.55,0],[20.1,2],[19.4,2],[18.85,1],[2,0]]){
  game.camera.position.set(0,0,z)
  f.tick(0,{action:'idle'})
  assert.equal(f.report().level,k)
 }
 game.camera.position.set(0,1.6,2)
}
function solePoints(root,id,k){
 const sole=root.getObjectByName((id==='teresa'?'trim':'cloth')+['','_mid','_far'][k])
 const a=sole.geometry.attributes.position,points=[]
 for(let i=0;i<a.count;i++)if(a.getY(i)<.065)points.push(i)
 assert.ok(points.length>12)
 const v=V()
 return ground=>{
  const low=[9,9]
  for(const i of points){
   sole.getVertexPosition(i,v).applyMatrix4(sole.matrixWorld)
   const s=a.getX(i)<0?0:1
   low[s]=Math.min(low[s],v.y-ground(v.x,v.z))
  }
  return low
 }
}
function measureSeat(f,id,level,peak){
 const m=f.root.getObjectByName('cloth'+['','_mid','_far'][level])
 assert.ok(Object.hasOwn(m.morphTargetDictionary,'seatFold'))
 const a=m.geometry.attributes.position,p=V()
 let low=10
 for(let i=0;i<a.count;i++){
  if(a.getY(i)<.40||a.getY(i)>1.19)continue
  m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld)
  if(onSeat(p.x,p.z))low=Math.min(low,p.y)
 }
 const diff=low-board
 note(peak,level===2?'distantSeatMm':'seatMm',mm(Math.abs(diff)))
 assert.ok(Math.abs(diff)<(level===2?.018:.008),id+' seated contact '+diff)
}
function reach(f,id,goal,peak){
 const r=f.report(),p=V().fromArray(r.palms[r.contact==='l'?0:1])
 const error=p.distanceTo(V(...goal))
 note(peak,'palmMm',mm(error))
 assert.ok(error<.004,id+' '+r.action+' palm misses by '+mm(error)+' mm')
}
export function exercise(f,id,game,uniforms,height,peak,states,gestures){
 const {root}=f,now=game.journey.now,cam=game.camera.position,pose={action:'idle',look:[0,1.59,2.2]}
 function tick(action,n=1,hand=null){
  pose.action=action;pose.hand=hand
  for(let i=0;i<n;i++)f.tick(1/30,pose)
  root.updateMatrixWorld(true)
 }
 const world=n=>root.getObjectByName(n).getWorldPosition(V())
 const sole=solePoints(root,id,0),flat=()=>0
 now.at=0;now.light='morning';now.year=1
 tick('idle',32)
 assert.ok(Math.abs(world('eye_l').y-height*.01)<.19)
 const eyes=root.getObjectByName('eyes'),mid=eyes.geometry.attributes.position.count/2
 for(const [i,s] of both.entries()){
  const eye=world('eye_'+s),point=eyes.getVertexPosition(i*mid,V()).applyMatrix4(eyes.matrixWorld)
  assert.ok(point.z>eye.z,'front of cornea must face local +Z')
  const angle=point.sub(eye).angleTo(V(...pose.look).sub(eye))
  note(peak,'gazeDegrees',Math.round(angle*1800/Math.PI)/10)
  assert.ok(angle<.033,id+' gaze at conversational distance')
 }
 checkPosture(f,id,peak)
 for(const y of sole(flat))assert.ok(Math.abs(y)<.009,id+' standing sole')
 outline(f,id,game,height,peak)
 const initial=f.report(),restHands=initial.palms
 let shut=0,opened=0,previousPupil=0,previousDrift=NaN
 for(const [i,name] of names.entries()){
  now.at=i;now.light=name;now.rain=i===2;now.season=i===4?'winter':'autumn';now.year=i>2?2:1
  for(let j=0;j<48;j++){
   f.tick(1/30,pose)
   const blink=f.report().blink
   if(blink>.96&&++shut===1){root.updateMatrixWorld(true);lids(f,id,true)}
   if(blink<.015&&++opened===1){root.updateMatrixWorld(true);lids(f,id,false)}
  }
  shaderValues(uniforms)
  const pupil=states.irisState.value.x,drift=states.hairDrift.value.x
  assert.ok(pupil>previousPupil&&pupil<.45,id+' pupil dilation at '+name)
  assert.notEqual(drift,previousDrift)
  previousPupil=pupil;previousDrift=drift
  assert.equal(states.skinState.value.z,+(i===4))
  assert.equal(states.fabricState.value.y,+(i===2))
  assert.equal(states.fabricState.value.z,+(i>2&&id==='tobia'))
  assert.deepEqual(states.wardrobeDye.value.toArray(),['ada','delfina','boubacar'].map(who=>+(id===who)))
 }
 delete now.rain
 assert.ok(shut>0&&opened>166,id+' blink range')
 tick('greet',37)
 gestures.add(f.report().palms.flat().map((x,i)=>mm(x-restHands.flat()[i])).join(','))
 assert.ok(f.report().palms.some((p,i)=>p[1]-restHands[i][1]>.37))
 checkPosture(f,id,peak)

 // A target in a rotated and translated parent frame. The caller owns the
 // transform. Neither an interrupted reach nor an impossible one may move it.
 const parent=new T.Group()
 game.scene.add(parent);parent.position.set(3.4,.35,-1);parent.rotation.y=.57
 parent.add(root);root.position.set(-.36,.12,1.07);root.rotation.y=-.21
 const target=root.localToWorld(V(.315,.97,-.228)).toArray()
 const p=root.position.clone()
 tick('offer',56,target);reach(f,id,target,peak);checkPosture(f,id,peak)
 tick('offer',13,[7,5,3])
 assert.ok(root.position.equals(p))
 for(const s of both){
  const span=world('hand_'+s).distanceTo(world('upperarm_'+s))
  assert.ok(span>.16&&span<.74,id+' unreachable pose')
 }
 parent.removeFromParent();game.scene.add(root)
 root.position.fromArray(work);root.rotation.y=Math.PI
 cam.set(work[0]+.42,work[1]+1.6,work[2]+1.53)
 pose.look=tool;tick('work',57,tool);reach(f,id,tool,peak);checkPosture(f,id,peak)
 assert.ok(f.report().pelvis[1]-work[1]<initial.pelvis[1]-.058)

 for(const [slot,[x,z,y,dx,dz]] of spots.entries()){
  const ground=(a,c)=>y+(a-x)*dx+(c-z)*dz
  game.walk={ways:{stand(a,h,c,up,out){
   const hit=onSeat(a,c)&&board<=h+up
   out.y=hit?board:ground(a,c)
   out.id=hit?'co.seat':'ground'
   return out
  }}}
  root.position.set(x,y,z);root.rotation.y=.28
  pose.look=[-4.63,board+.77,.3]
  for(let k=0;k<3;k++){
   cam.set(x,y+1.36,z+[2,9,23][k])
   tick('sit',k?2:61)
   assert.equal(f.report().level,k)
   assert.ok(f.report().seat>.995)
   checkPosture(f,id,peak)
   measureSeat(f,id,k,peak)
   for(const distance of solePoints(root,id,k)(ground)){
    note(peak,'slopeMm',mm(Math.abs(distance)))
    assert.ok(Math.abs(distance)<.012,id+' sole on slope '+distance)
   }
  }
  cam.set(x,y+1.5,z+2)
  if(!slot){
   tick('offer',45,nearPalm)
   reach(f,id,nearPalm,peak);checkPosture(f,id,peak)
   assert.ok(f.report().seated)
  }
  tick('eat',42);checkPosture(f,id,peak)
  assert.ok(f.report().seated)
  tick('rest',44);assert.ok(f.report().seated)
 }
 delete game.walk
 cam.set(0,1.62,2)
 root.position.set(0,0,0);root.rotation.y=0
 pose.look=[0,1.45,3]
 tick('idle',46)
 pose.speed=1.26
 let lift=0
 for(let i=0;i<39;i++){
  root.position.z+=pose.speed/30
  tick('walk')
  if(i<9)continue
  const clearance=sole(flat),contact=Math.min(...clearance)
  lift=Math.max(lift,...clearance)
  note(peak,'strideMm',mm(Math.abs(contact)))
  assert.ok(contact>-.009&&contact<.012,id+' moving ground contact '+contact)
 }
 assert.ok(lift>.051&&lift<.16,id+' swing clearance')
 assert.ok(!f.report().seated)
 checkPosture(f,id,peak)
 // Walking with the crate's free handle 395 mm ahead, then coming
 // to a stop without letting go. The company caller owns translation.
 for(const [speed,y] of [[1.2,.84],[.21,.94],[1.8,1.12]]){
  pose.speed=speed
  let hand
  for(let i=0;i<54;i++){
   root.position.z+=speed/30
   hand=[0,y,root.position.z+.395]
   tick('walk',1,hand)
   if(i<28)continue
   const r=f.report(),p=V().fromArray(r.palms[r.contact==='l'?0:1])
   const error=p.distanceTo(V(...hand))
   note(peak,'carryMm',mm(error))
   assert.ok(error<.004,id+' carrying at '+speed+' m/s, '+mm(error)+' mm')
   checkPosture(f,id,peak)
  }
  pose.speed=0
  tick('work',48,hand);reach(f,id,hand,peak);checkPosture(f,id,peak)
 }
 root.position.z=0
 // Fresh load when already eating on the bench, then the same verb standing.
 game.company={report:()=>({walkers:[{id,goal:'bench',here:true}]})}
 tick('eat',45);assert.ok(f.report().seated)
 tick('idle',44)
 game.company={report:()=>({walkers:[{id,goal:'table',here:true}]})}
 tick('eat',43);assert.ok(!f.report().seated)
 delete game.company
 shaderValues(uniforms)
}
