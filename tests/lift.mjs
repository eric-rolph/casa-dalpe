// Run with node tests/lift.mjs. All distances in the JSON report are millimetres.
import assert from 'node:assert/strict'
import * as T from 'three'
import {house} from '../src/houses.js'
import {stage} from './stage.mjs'

T.TextureLoader.prototype.load=()=>new T.Texture()
const vec=p=>p?.isVector3?p.clone():new T.Vector3(...p)
const center=b=>b.getCenter(new T.Vector3())
const bounds=o=>new T.Box3().setFromObject(o,true)
const mm=x=>Number((1000*x).toFixed(3))
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-6,`${label}: ${a} != ${b}`)
const xGap=(a,b)=>Math.max(a.min.x-b.max.x,b.min.x-a.max.x)
const zFace=(b,s)=>s>0?b.max.z:-b.min.z

// Bound the two gable walls by the innermost vertex of every stone triangle
// overlapping the crank's vertical travel and its full 410 mm swing radius.
function crankWalls(scene,id,z){
 const a=scene.getObjectByName(id+'/schist').geometry.attributes.position
 const box=new T.Box3()
 let west=-Infinity,east=Infinity
 for(let i=0;i<a.count;i+=3){
  box.setFromArray(a.array.subarray(i*3,i*3+9))
  if(box.max.y<2.78||box.min.y>2.97||box.max.z<z-.41||box.min.z>z+.41)continue
  if(box.max.x<-3)west=Math.max(west,box.max.x)
  if(box.min.x>3)east=Math.min(east,box.min.x)
 }
 assert.ok(Number.isFinite(east-west),'missing gable masonry')
 return {west,east}
}

// Static larch and iron are separate non-indexed batches. Find the first
// guide by its bottom corner, then walk all 16 pairs of wood/iron ranges.
function fixtures(scene,id){
 function batch(type,left){
  const a=scene.getObjectByName(id+'/'+type).geometry.attributes.position
  let i=0
  while(i<a.count && !(Math.abs(a.getX(i)-left)<1e-6 && Math.abs(a.getY(i)-2.654)<1e-6 && a.getZ(i)<-2.2))i++
  assert.ok(i<a.count,'missing '+type+' guides')
  return n=>{
   const b=new T.Box3().setFromArray(a.array.subarray(i*3,(i+n)*3))
   i+=n
   return b
  }
 }
 const wood=batch('larch',-3.4685),iron=batch('iron',-3.475)
 const guides=Array.from({length:8},()=>[-1,1].map(s=>{
  const backing=wood(84),left=iron(36),right=iron(36)
  iron(4*84) // fastening pins
  close(-zFace(backing,-s),2.248,'backing')
  for(const rail of [left,right])close(zFace(rail,s),2.248,'rail')
  return {s,backing,left,right}
 }))
 const frames=[-2.0885,1.2515].map(x=>{
  const frame=wood(6*84).union(iron(3*84+6*96))
  close(center(frame).x,x,'king post')
  close(frame.max.z,2.61,'king-post tie')
  close(frame.min.z,-2.61,'king-post tie')
  close(frame.max.x-x,.107,'frame including pins')
  return frame
 })
 return {guides,frames}
}

function winch(site){
 const hoist=site.children.find(o=>o.children.some(c=>c.geometry?.type==='TubeGeometry'))
 assert.ok(hoist?.visible,'missing winch')
 const wheel=hoist.children.find(o=>o.children.some(c=>c.geometry?.type==='TorusGeometry'))
 const sling=hoist.children.find(o=>o.isGroup&&o!==wheel)
 const mast=hoist.children.find(o=>o.geometry?.parameters.height>3)
 const line=hoist.children.find(o=>o.geometry?.attributes.color && Math.abs(o.quaternion.z)>.5)
 const strap=sling.children.find(o=>o.geometry?.type==='CylinderGeometry'&&!o.geometry.attributes.color)
 assert.ok(wheel&&mast&&line&&strap,'incomplete winch')
 return {hoist,wheel,mast,line,strap}
}

const report=[]
for(const id of ['A','B']){
 const scene=new T.Scene()
 const update=house({id,scene,x:0,y:0,z:0,angle:0,block(){}})
 const {guides,frames}=fixtures(scene,id)
 const tracks=[]
 for(let level=0;level<8;level++){
  // A pointer can drift across both screen axes or outside the guides.
  // Replay large deltas and an aborted lift on both hand-driven models.
  const hand=stage(scene,update,id,level,false)
  const held=hand.parent.children.find(o=>o.userData.borrowed)
  for(let i=0;i<=100;i++){
   hand.move(i/100,new T.Vector3(.36*Math.sin(i),.11,.45*Math.cos(i)))
   close(held.position.x,0,'lock X')
   close(held.position.z,0,'lock Z')
   close(held.position.y,-.62*(1-i/100),'travel along rail')
  }
  hand.move(.7,new T.Vector3(.2,-.3,-.5));hand.move(0)
  close(held.position.y,-.62,'reset on release')
  const step=stage(scene,update,id,level)
  const tie=step.parent.children.find(o=>o.userData.borrowed)
  const shoes=tie.children[0]
  assert.ok(tie.visible&&shoes.visible&&shoes.userData.borrowed)
  const beam=tie.geometry.boundingBox,size=beam.getSize(new T.Vector3())
  const x=center(beam).x
  close(x,-3.341+.835*level,'track')
  close(size.x,.149,'width')
  close(size.y,.187,'height')
  close(size.z,4.448,'length')
  // Check the two end plates independently, including the face contacting
  // the timber. The first 36 vertices at each end are its bottom flange.
  const iron=shoes.geometry.attributes.position
  for(const [index,s] of [-1,1].entries()){
   const start=iron.count/2*index
   const slice=(i,n)=>new T.Box3().setFromArray(iron.array.subarray(3*(start+i),3*(start+i+n)))
   const flange=slice(0,36),plate=slice(36,36)
   close(center(plate).x,x,'shoe centre')
   close(-zFace(plate,-s),zFace(beam,s),'shoe to timber')
   close(zFace(plate,s),2.248,'outer shoe face')
   close(flange.max.y,beam.min.y,'shoe under timber')
  }
  const rig=id==='B'?winch(step.parent):null
  const min={},measure=(key,value)=>{
   assert.ok(value>0,`${id}${level} ${key}: ${value}`)
   min[key]=Math.min(min[key]??Infinity,mm(value))
  }
  let separation=0
  for(let i=0;i<=100;i++){
   step.move(i/100)
   step.parent.updateMatrixWorld(true)
   const timber=beam.clone().applyMatrix4(tie.matrixWorld),shoe=bounds(shoes)
   close(center(timber).y,2.859+.62*i/100,'travel')
   for(const {s,backing,left,right} of guides[level]){
    close(center(backing).x,x,'guide centre')
    close(zFace(timber,s),2.224,'tie end')
    close(zFace(shoe,s),-zFace(backing,-s),'shoe against guide')
    measure('railSide',Math.min(shoe.min.x-left.max.x,right.min.x-shoe.max.x))
    for(const rail of [left,right])measure('railEnd',Math.min(shoe.min.y-rail.min.y,rail.max.y-shoe.max.y))
   }
   for(const frame of frames)measure('tieAndShoesToFrame',xGap(timber.clone().union(shoe),frame))
   if(rig){
    const {hoist,wheel,mast,line,strap}=rig
    const post=bounds(mast),top=bounds(line),under=bounds(strap)
    close(post.min.y,.107,'mast floor support')
    measure('wheelToMast',xGap(bounds(wheel),post))
    assert.ok(xGap(top,post)<0,'line must cross above mast in X')
    measure('topLineToMast',top.min.z-post.max.z)
    close(wheel.rotation.x*.091,center(timber).y-2.859,'drum take-up')
    const hoistBounds=bounds(hoist)
    for(const frame of frames)measure('hoistToFrame',xGap(hoistBounds,frame))
    assert.ok(under.min.x<timber.min.x&&under.max.x>timber.max.x,'sling spans timber')
    assert.ok(under.min.z>timber.min.z&&under.max.z<timber.max.z,'sling inside ends')
    close(center(under).x,x,'sling centre')
    close(under.max.y,timber.min.y,'underside contact')
    separation=Math.max(separation,Math.abs(under.max.y-timber.min.y))
   }
  }
  // The jack head takes up free travel before it bears the timber. Record
  // the base height relative to the plank surface rather than a rounded zero.
  let jack
  if((id==='A'?[3,7]:[0,2,5,7]).includes(level)){
   step.done()
   const lift=step.current()
   assert.ok(lift.hint.includes('jack'))
   const post=step.parent.children.find(o=>o.visible&&o.isGroup&&
    o.children.some(c=>c.geometry?.parameters.height>2.6))
   const base=post.children.find(c=>c.geometry?.parameters.height>2.6)
   const head=post.children[0].children.find(c=>Math.abs((c.geometry?.parameters.width??0)-.242)<1e-5)
   const rest=bounds(base).min.y
   close(rest,.107,'floor support')
   const lever=post.children[0].children.find(c=>c.isGroup&&Math.abs(c.position.y+.381)<1e-6)
   const {west,east}=crankWalls(scene,id,post.position.z)
   let gap=0,wallGap=Infinity
   for(let i=0;i<=100;i++){
    lift.move(i/100);post.updateWorldMatrix(true,true)
    const bar=bounds(lever)
    wallGap=Math.min(wallGap,bar.min.x-west,east-bar.max.x)
    const clearance=beam.min.y+tie.position.y-bounds(head).max.y
    close(bounds(base).min.y,rest,'prop foot drift')
    close(clearance,Math.max(.068-.113*i/100,0),'screw head clearance')
    if(i>60)gap=Math.max(gap,Math.abs(clearance))
   }
   close(tie.position.y,0,'tie after jack stroke')
   assert.ok(wallGap>.005,`${id} track ${level+1} jack wall margin ${mm(wallGap)} mm`)
   jack={strokeSamples:101,baseAbovePlank:mm(rest-.107),maxLoadedGap:mm(gap),minBarToGables:mm(wallGap)}
  }
  tracks.push({jack,track:level+1,x:mm(x),timber:size.toArray().map(mm),minimumGaps:min,
   ...(rig&&{maxAbsSlingContactError:Number((separation*1000).toPrecision(5))})})
 }
 report.push({id,samplesPerTrack:101,handOffsetSamplesPerTrack:101,tracks})
}
console.log(JSON.stringify({units:'mm',tolerance:0.001,guideFaceAbsZ:2248,travel:620,
 method:'Axis-aligned bounds of mesh vertices in cabin coordinates, sampled at 1% increments on the intended lift path.',
 report},null,2))
