// Arrival01 follow-up. No renderer. The whole hand and object are measured,
// not just their origins. Projection alone cannot prove occlusion or exposure.
import assert from 'node:assert/strict'
import {T,site} from './stub/day.mjs'
import {V,page,far,wall} from './stub/hand.mjs'
const {surface}=await import('../src/clasp.js')
const {beads,digitFrame,BEADS}=await import('../src/hand.js')
const round=n=>+n.toFixed(4),inside=p=>Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1
const sides=t=>t.id==='coffee crate'?['right','left']:['right']

function project(root,camera,lamp=false){
 const bounds=new T.Box3(),p=V()
 let total=0,visible=0
 root.updateWorldMatrix(true,true)
 root.traverseVisible(o=>{
  if(!o.isMesh||lamp&&o.userData.trim)return // skip the glow and flame effects
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera)
   total++;if(inside(p))visible++
   bounds.expandByPoint(p)
  }
 })
 assert.ok(total>0)
 const {min,max}=bounds
 return {width:(max.x-min.x)*.5,height:(max.y-min.y)*.5,shown:visible/total}
}

function pads(limb,part){
 part.updateWorldMatrix(true,true);limb.group.updateMatrixWorld(true)
 const local=part.matrixWorld.clone().invert().multiply(limb.hand.root.matrixWorld)
 const a=limb.a,q=new T.Quaternion(),row=new Float32Array(BEADS*4)
 return [0,1,2,3,4].map(n=>{
  beads(n,a[3*n],a[3*n+1],n===4?0:a[3*n+2],digitFrame(n,a,q),row)
  return Array.from({length:BEADS},(_,i)=>({p:V().fromArray(row,4*i).applyMatrix4(local),r:row[4*i+3]}))
 })
}
function gap(digit,cloud,from=1){
 let best=Infinity
 for(const {p,r} of digit.slice(from)){
  let d=Infinity
  for(let i=0;i<cloud.length;i+=3){
   const x=p.x-cloud[i],y=p.y-cloud[i+1],z=p.z-cloud[i+2]
   d=Math.min(d,x*x+y*y+z*z)
  }
  best=Math.min(best,Math.sqrt(d)-r)
 }
 return 1000*best
}
function contact(g,t){
 const {f,right}=t.shaped,part=f.part
 const row=pads(g.hands.limbs.right,part),cloud=surface(part,.002,right.at,.125,100000)
 if(t.id==='field key'){
  // The teeth are raised above the bottom of the map. Isolate the metal
  // here so resting on the paper beside the key cannot pass this check.
  const teeth=[]
  for(let i=0;i<cloud.length;i+=3){
   const x=cloud[i],y=cloud[i+1],z=cloud[i+2]
   if(y>.019&&Math.abs(x)<.018&&z>.048&&z<.081)teeth.push(x,y,z)
  }
  const under=row.slice(0,3).map(d=>gap(d,cloud,3)),thumb=gap(row[4],teeth,5)
  console.log('teeth to thumb mm',round(thumb),'paper to supporting pads',under.map(round))
  assert.ok(Math.abs(thumb)<1&&under.every(d=>Math.abs(d)<1))
  assert.ok(row.slice(0,3).every(d=>d[8].p.y<0)&&row[4][8].p.y>.027)
  const normal=V(0,1,0).applyQuaternion(t.root.quaternion)
  assert.ok(normal.dot(g.camera.position.clone().sub(g.middle(t)).normalize())>.80)
 }else if(t.grip==='bail'){
  // The load bears against the first phalanges. A thumb may lock over
  // the outside of the curled fingers instead of touching the handle.
  const hooked=row.slice(0,4).map(d=>gap(d,cloud))
  const thumb=gap(row[4],cloud,3)
  let fold=Infinity
  for(const a of row[4].slice(3))for(const d of row.slice(0,4))for(const b of d.slice(3))
   fold=Math.min(fold,(far(a.p,b.p)-a.r-b.r)*1000)
  console.log(t.id,'handle to fingers mm',hooked.map(round),'thumb to handle, curl',round(thumb),round(fold))
  assert.ok(hooked.every(d=>Math.abs(d)<1.5)&&t.shaped.right.touch.every(n=>n>0))
  assert.ok(Math.abs(thumb)<1.5||Math.abs(fold)<2.5)
  assert.ok(row.slice(0,4).every(d=>d[6].p.y<right.at.y-.012))
 }
}

function view(g,phone){
 innerWidth=phone?390:1360;innerHeight=phone?844:784
 g.w.resize(innerWidth,innerHeight,phone?2:1)
}
function arrival(g,phone){
 const {hands,camera,w,walk}=g
 view(g,phone)
 assert.ok(w.road.arrive());g.run(1)
 const home={...walk.data}
 function take(t){
  const first=g.middle(t),[x,y]=g.on(first)
  const e=()=>({...g.event(x,y),pointerType:phone?'touch':'mouse',isPrimary:true})
  assert.ok(hands.down(e()));g.run(.05);hands.up(e())
  assert.ok(hands.held===t,'could not take '+t.id)
  const which=sides(t)
  let caught=-1,lift=-1,peak=0,drift=0,last=first
  const check=()=>{
   assert.ok(hands.held===t)
   for(const side of which){
    const L=hands.limbs[side],fit=t.shaped[side]
    assert.ok(L.on&&L.met&&L.group.visible&&L.sleeve.mesh.visible)
    assert.ok(L.a.every(Number.isFinite)&&Number.isFinite(L.bend))
    L.group.updateMatrixWorld(true)
    const part=t.shaped.f.part
    part.updateWorldMatrix(true,false)
    const anchor=fit.at.clone().applyMatrix4(part.matrixWorld)
    const locked=fit.at.clone().applyMatrix4(fit.M.clone().invert()).applyMatrix4(L.hand.root.matrixWorld)
    drift=Math.max(drift,far(anchor,locked))
    assert.ok(inside(locked.project(camera)),t.id+' '+side+' off screen')
   }
  }
  g.run(1.9,i=>{
   const at=g.middle(t)
   if(caught<0&&which.every(side=>hands.limbs[side].met))caught=i
   if(lift<0&&far(at,first)>.004)lift=i
   peak=Math.max(peak,far(at,last));last=at
   if(caught>=0)check()
  })
  assert.ok(caught>=0&&caught<lift&&peak<.115,t.id+' moved before closure or jumped')
  const bounds=project(t.root,camera,t.id==='lantern')
  const glove=Math.min(...which.map(side=>project(hands.limbs[side].hand.root,camera).shown))
  console.log(t.id,'close and lift frames',caught+1,lift+1,'largest step m',round(peak),
   'viewport fraction width, height, mesh, glove',[bounds.width,bounds.height,bounds.shown,glove].map(round))
  assert.ok(glove>.99&&bounds.shown>.99&&bounds.width>.12&&bounds.height>.13)
  if(t.id==='mushroom basket'&&phone)assert.ok(bounds.width<.45)
  contact(g,t)
  if(t.id==='coffee crate'){
   // Ten movable parts are packed into the carried assembly. The depth
   // override must reach nested seats, never the unrelated room or road.
   let count=0
   for(const o of hands.things){
    let top=o
    while(top.peg?.seat?.host)top=top.peg.seat.host.thing||top.peg.seat.host
    if(top!==t||o===t)continue
    count++
    o.root.traverseVisible(m=>{if(m.isMesh)assert(m.userData.nearDraw,'contents hidden behind crate: '+o.id)})
   }
   assert.equal(count,10)
  }
  // Travel and yaw together, with the gaze above the load.
  g.go(26,47,undefined,V(26,site.ground(26,47)+1.25,44));g.run(1,check)
  if(t.id==='lantern'){
   t.setLit(true);g.run(1,check)
   const wick=t.root.localToWorld(V(0,.137,0)).project(camera)
   console.log('lit wick NDC',wick.toArray().map(round))
   assert.ok(t.lit&&inside(wick)&&wick.y<-.24&&wick.x>.20)
  }
  const p=camera.position.clone()
  walk.keys.add('KeyW');walk.keys.add('ArrowRight');g.run(.42,check)
  walk.keys.clear();g.run(.65,check)
  assert.ok(far(p,camera.position)>.1)
  // Reframe during the carry, then return before the next pointer event.
  view(g,!phone);g.run(.8,check);view(g,phone);g.run(.8,check)
  console.log(t.id,'maximum drift mm',round(1000*drift))
  assert.ok(drift<.0001)
  if(t.lit)t.setLit(false)
  let release=0,opening=false
  last=g.middle(t)
  assert.ok(hands.setDown())
  g.run(1.2,()=>{
   const at=g.middle(t),arm=hands.limbs.right
   if(t.travel)release=Math.max(release,far(last,at))
   if(arm.on&&!arm.met)opening=true
   last=at
  })
  assert.ok(opening&&release>0&&release<.16,t.id+' release step '+release)
  assert.ok(!hands.held&&!t.travel&&!t.held&&t.body.isEnabled())
  for(const side of which)assert.ok(!hands.limbs[side].group.visible)
  if(t.id==='coffee crate')for(const o of hands.things)o.root.traverse(m=>assert(!m.userData.nearDraw,o.id+' kept carried depth after release'))
 }
 for(const id of ['field key','mushroom basket']){
  walk.place(home.x,home.z,home.yaw,home.pitch,home.y);g.run(.45)
  take(hands.get(id))
 }
 const lamp=hands.get('lantern')
 g.go(-1.9,-4.2,-.7);g.run(1.2);g.face(g.middle(lamp));g.run(.2);take(lamp)
 const crate=hands.get('coffee crate')
 g.go(crate.root.position.x,crate.root.position.z+.95);g.face(g.middle(crate));g.run(.5);take(crate)
}

// The close wall and light ratios from dayThings, restricted to the lantern.
function nearWall(g){
 const t=g.hands.get('lantern'),lights=[],p=V(),b=t.box
 g.w.scene.traverse(o=>{if(o.isPointLight)lights.push(o)})
 const brightness=()=>{
  let sum=0
  for(let i=0;i<60;i++){g.frame();for(const l of lights)sum+=l.intensity/60}
  return sum
 }
 const wall=()=>g.go(-2.38,-5.3,-.7,V(-2.55,.4,-2.5))
 function overlap(){
  let deep=0
  for(let i=0;i<8;i++){
   p.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(t.root.matrixWorld)
   deep=Math.max(deep,-2.7-p.x)
  }
  assert.ok(deep<=.03&&g.hands.held===t)
  return round(deep)
 }
 g.hands.take(t);wall();g.run(1.5)
 const initial=overlap()
 g.hands.put(t,{x:12,y:site.ground(12,-8),z:-8});g.run(.5)
 g.hands.take(t);t.setLit(true);g.go(-4.6,-4.6,-.7,V(-6,.2,-4.6));g.run(3)
 const free=brightness()
 wall();g.run(3)
 const close=brightness(),lit=overlap()
 g.hands.put(t,{x:-2.62,y:-.7,z:-5.3});g.run(5)
 const down=brightness()
 console.log('wall penetration m unlit, lit',initial,lit,'light beside wall, floor relative to free',round(close/free),round(down/free))
 assert.ok(free>0&&close<.5*free&&down>.8*free)
}

const mode=process.argv[2]||'desktop'
assert.ok(['desktop','phone','lamp'].includes(mode))
innerWidth=mode==='phone'?390:1360;innerHeight=mode==='phone'?844:784
let g
try{
 g=await page()
 if(mode==='lamp')nearWall(g)
 else arrival(g,mode==='phone')
 console.log('ok',mode)
}finally{g?.leave();performance.now=wall}
