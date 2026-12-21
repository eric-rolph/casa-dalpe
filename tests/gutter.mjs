// Replay the rig's drawknife, lift, stop insertion and strike on every bay.
import assert from 'node:assert/strict'
import * as T from 'three'
import {house} from '../src/houses.js'
import {stage} from './stage.mjs'
T.TextureLoader.prototype.load=()=>new T.Texture()
const mm=x=>+(1000*x).toFixed(4)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,`${x} vs ${y}`)
const report=[]
// Shear y by the fall so a single separating plane spans the entire run.
// Include all vertices of each triangle reaching the trough's rear limit.
function envelope(meshes,zMin=-Infinity){
 const b=new T.Box3()
 for(const mesh of meshes){
  const p=mesh.geometry.attributes.position
  for(let i=0;i<p.count;i+=3){
   if(Math.max(p.getZ(i),p.getZ(i+1),p.getZ(i+2))<zMin)continue
   for(let j=i;j<i+3;j++)b.expandByPoint(new T.Vector3(p.getX(j),p.getY(j)+.012*p.getX(j),p.getZ(j)))
  }
 }
 assert.ok(!b.isEmpty())
 return b
}
for(const id of ['A','B']){
 const scene=new T.Scene(),update=house({id,scene,x:0,y:0,z:0,angle:0,block(){}})
 const get=key=>scene.getObjectByName(id+key)
 const rear=envelope([get('gutter/larch')]).min.z
 const roof=envelope([get('/schist'),get('roof/schist')],rear)
 const arms=envelope([get('/iron')],rear)
 near(arms.max.z,3.723)
 let hooks=0,roofGap=Infinity,slideGap=Infinity,seatGap=Infinity,stopGap=Infinity,pinGap=Infinity
 let lastStop=-Infinity
 for(let level=0;level<8;level++){
  const first=stage(scene,update,id,level,false,'gutter'),site=first.parent
  const pin=site.children.find(o=>o.userData.borrowed)
  const trough=site.children.find(o=>o.children.some(c=>c.userData.borrowed))
  const staves=trough.children.filter(m=>m.isMesh)
  assert.equal(staves.length,2,'both timber halves are present alongside the hand rig')
  const wood=envelope(staves)
  assert.ok(lastStop<wood.min.x,'previous stops outside lift path')
  first.move(1);first.done()
  const lift=first.current()
  for(let i=0;i<=200;i++){
   lift.move(i/200,new T.Vector3(.3,-.3,.3))
   assert.ok(!pin.visible&&trough.visible)
   const {x,y,z}=trough.position
   near(x,0)
   assert.ok(z>=-1e-8)
   if(i===0){near(y,-.236);near(z,.32)}
   const gap=Math.max(wood.min.z+z-arms.max.z,wood.min.y+y-arms.max.y)
   roofGap=Math.min(roofGap,Math.max(wood.min.z+z-roof.max.z,roof.min.y-wood.max.y-y))
   if(z>1e-8)slideGap=Math.min(slideGap,gap)
   seatGap=Math.min(seatGap,gap)
  }
  near(trough.position.length(),0)
  lift.done()
  const insert=first.current(),a=pin.geometry.attributes.position.array
  const part=(i,n)=>new T.Box3().setFromArray(a.subarray(3*i,3*(i+n)))
  const pairs=[]
  for(let n=-5;n<=5;n++){
   const x=n*.836,y=3.295-.012*x-.128
   if(Math.floor((x+4.49)/1.1225)!==level)continue
   const start=pairs.length*120,stop=part(start,36),dowel=part(start+36,84)
   const center=dowel.getCenter(new T.Vector3())
   near(center.x,x);near(center.y,y)
   near(dowel.min.z,3.49);near(dowel.max.z,3.781)
   near(stop.min.z,arms.max.z);near(stop.min.y,y)
   near(stop.getCenter(new T.Vector3()).x,x)
   pairs.push({stop,dowel})
   lastStop=stop.max.x
   hooks++
  }
  assert.equal(a.length,pairs.length*120*3)
  function checkPin(offset){
   assert.ok(pin.visible)
   near(pin.position.x,0);near(pin.position.y,0);near(pin.position.z,offset)
   for(const {stop,dowel} of pairs){
    stopGap=Math.min(stopGap,stop.min.z+pin.position.z-wood.max.z)
    pinGap=Math.min(pinGap,wood.min.y-dowel.max.y-.012*dowel.max.x)
   }
  }
  for(let i=0;i<=200;i++){
   insert.move(i/200,new T.Vector3(-.3,.3,.3))
   checkPin(.302-.265*i/200)
  }
  insert.done()
  assert.equal(first.current().mode,'tap')
  first.current().done()
  checkPin(0)
 }
 assert.equal(hooks,11)
 // The sloped arm and stave must meet within four micrometres.
 assert.ok(Math.abs(seatGap)<4e-6&&slideGap>0&&roofGap>0&&stopGap>0&&pinGap>0,
   JSON.stringify({seatGap,slideGap,roofGap,stopGap,pinGap}))
 report.push({id,bays:8,hooks,samplesPerStroke:201,minRoofGapMm:mm(roofGap),minSlideGapMm:mm(slideGap),
  minSignedSeatGapMm:mm(seatGap),minStopGapMm:mm(stopGap),minDowelGapMm:mm(pinGap)})
}
console.log(JSON.stringify(report,null,2))
