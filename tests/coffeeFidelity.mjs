// Compare the exact draw data with dcd3143. Run with Node 26 from a
// frozen build for the baseline, or directly in this tree for regression.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const read=f=>import(new URL(f,pathToFileURL(process.cwd()+'/')))
const {T}=await read('tests/stub/day.mjs')
const {face}=await read('src/day/coffeeAir.js')
const {CUP}=await read('src/day/coffeeWare.js')
const {birds}=await read('src/day/pathBirds.js')
const {ground}=await read('src/site.js')
const {lerp,clamp}=T.MathUtils
const hash=()=>createHash('sha256')
const check=(what,h,ref)=>{
 const digest=h.digest('hex')
 console.log(what,digest)
 if(ref)assert.equal(digest,ref)
}
const pool=hash(),boil=hash(),feathers=hash(),slope=hash()
const pot=y=>y<.0635?lerp(.0415,.0338,clamp((y-.008)/.05,0,1)):.0258
const wall=(await read('src/day/coffeeAir.js')).potWall||pot
for(let j=0;j<=1000;j++)assert.equal(wall(j/10000),pot(j/10000))
// Include the little slope where a player actually set the base down.
// Check all four streams while its level drops and the water flashes dry.
const up=new T.Vector3(0,1,0).applyQuaternion(new T.Quaternion(.0038620598644876812,-.5252368125310676,.00015013395918383457,.8509473251115).invert())
const parts=face(wall,{floor:.0045,brim:.0762,stuff:[0x2b3438,.05]})
for(const dir of [up,new T.Vector3(0,1,0),up]){
 for(let i=450;i>=0;i--){
  parts.set(.0045+.0715*i/450,dir.x,dir.z)
  boil.update(String(parts.mesh.visible))
  for(const attr of ['position','normal','color','finish'])boil.update(parts.mesh.geometry.attributes[attr].array)
 }
}
parts.mesh.geometry.dispose()
check('1353 levels at rest',boil,'c1e5f98346a8a120f6a66f5d46ebb73e4f79f509e89cdcca8e3f0f6d35f21f01')
const jug=y=>lerp(.0292,.0384,clamp((y-.0135)/.062,0,1)**1.15)
for(const [inner,floor,brim] of [[wall,.0045,.0762],[CUP.inner,CUP.floor,CUP.high-.0012],[jug,.0136,.0778],[()=>.045,.004,.08]]){
 const part=face(inner,{floor,brim})
 const g=part.mesh.geometry
 for(let i=0;i<120;i++){
  const rad=[0,.000002,.24,.72,.97][i%5]
  const k=i*.615
  part.set(lerp(floor,brim,(i%31)/30),rad*Math.sin(k),rad*Math.cos(k),(i%13)/12)
  pool.update(String(part.mesh.visible))
  for(const name of ['position','normal','color','finish']){
   const a=g.attributes[name].array
   assert.ok(a.every(Number.isFinite))
   pool.update(a)
  }
 }
 g.dispose()
}
const root=new T.Group(),now={day:1,month:10,at:0,season:'autumn',light:'morning'}
const p={x:0,z:0,room:'',vx:0,vz:0}
const model=birds({sound(){},hands:{din:0,active:false},walk:{data:p},daily:{save(){}},journey:{now}},root,{})
const site=id=>{const i=['beech','crab','coppice','shell','rill','hedge','cotogno'].indexOf(id)
 const x=-4-i*1.41,z=16+i*.87
 return {perch:[x,ground(x,z)+2,z],p:{x,z}}
}
model.dawn(now,site)
for(let i=0;i<380;i++){
 p.x=-8+.16*Math.sin(i*.036);p.z=8+i*.051
 if(i===300){now.at=4;now.light='night'}
 model.tick(1/60,i/60,p,now)
 assert.equal(root.children.length,2)
 for(const o of root.children){
  assert.ok(o.instanceMatrix.array.every(Number.isFinite))
  feathers.update(o.instanceMatrix.array)
 }
}
model.dispose()
const heights=new Float64Array(128*128)
for(let i=0;i<heights.length;i++)heights[i]=ground(-34+i%128*.82,-34+(i>>7)*.81)
slope.update(heights)
check('480 pours',pool,'83d3731bc074f9d9f668ae246891e6d5f48a59f720f7fcdf7efc5c74dba4bff8')
check('760 bird poses',feathers,'cfe1583c2fbad706ac2b1b15c5c4beafd105826731655142b4feccc0c32f6d9c')
check('16384 heights',slope,'44ce6eeadb3aa9d72397b42b69b7a5cb67fd532c398243079949c0ed39527142')
