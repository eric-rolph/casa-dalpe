// Probe the completed troughs and ironwork in house-local coordinates.
import * as T from 'three'
import assert from 'node:assert/strict'
import {house} from '../src/houses.js'
T.TextureLoader.prototype.load=()=>new T.Texture()
const results=[],mm=v=>+(v*1000).toFixed(4)
for(const id of ['A','B']){
 const scene=new T.Scene()
 house({scene,id,x:0,y:0,z:0,angle:0,block(){}})({gutter:1})
 const iron=scene.getObjectByName(id+'/iron')
 iron.material.side=T.DoubleSide
 for(const side of [1,-1]){
  const wood=scene.getObjectByName(id+(side===1?'gutter':'')+'/larch')
  const stops=side===1?scene.getObjectByName(id+'gutter/iron'):iron
  stops.material.side=T.DoubleSide
  wood.material.side=T.DoubleSide
  // Bound the outermost stave corner, including the angled lip.
  const p=wood.geometry.attributes.position
  let lip=0,error=0,depth=Infinity,clearance=Infinity,hooks=0
  for(let i=0;i<p.count;i++){
   if(Math.abs(p.getY(i)-3.295)<.18)lip=Math.max(lip,side*p.getZ(i))
  }
  assert.ok(lip>3.69)
  for(let n=-5;n<=5;n++){
   const u=n*.836,x=side*u,z=side*3.603,cy=3.295-.012*u
   const label=`${id} eave ${side} hook ${n}`
   // Sample the centre and just inside both sides of the 43 mm seat.
   for(const dx of [-.021,0,.021]){
    const y=cy-.012*dx
    const down=new T.Raycaster(new T.Vector3(x+side*dx,y+.05,z),new T.Vector3(0,-1,0),0,.24)
    const stave=down.intersectObject(wood)
    const floor=stave.at(0)?.point.y,bottom=stave.at(-1)?.point.y
    const crown=down.intersectObject(iron)[0]?.point.y
    assert.ok(Math.abs(floor-(y-.0685))<4e-6&&Math.abs(bottom-(y-.1055))<4e-6,label+' stave')
    assert.ok(Math.abs(crown-bottom)<4e-6&&crown<floor,label+' bearing')
    error=Math.max(error,Math.abs(crown-bottom))
    depth=Math.min(depth,floor-crown)
   }
   const out=new T.Raycaster(new T.Vector3(x,cy-.02,z),new T.Vector3(0,0,side),0,.2)
   const gap=side*out.intersectObject(stops)[0]?.point.z-lip
   assert.ok(gap>0,label+' upturn')
   clearance=Math.min(clearance,gap)
   hooks++
  }
  results.push({id,side,hooks,probesPerSeat:3,maxBearingErrorMm:mm(error),minCrownToFloorMm:mm(depth),minUpturnClearanceMm:mm(clearance)})
 }
}
console.log(JSON.stringify(results,null,2))
