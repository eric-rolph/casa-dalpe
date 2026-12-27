// Motion has to keep the full coat. Compare every update against the
// generic normal pass on the actual articulated leg triangles.
import assert from 'node:assert/strict'
import * as T from 'three'
import {roe} from '../src/day/pathRoe.js'

const root=new T.Group(),game={hands:{din:0},daily:{save(){}}},herd=roe(game,root,{})
const p={x:2,z:1,vx:0,vz:0}
const REF=new T.BufferGeometry(),poses=new Map(),modes=new Set()
let compared=0,vert=0
function compare(mesh){
 const g=mesh.geometry
 if(!mesh.name.endsWith('.coat')||poses.get(mesh)===g.attributes.position.version)return
 poses.set(mesh,g.attributes.position.version)
 const n=4*13*10,tri=4*12*10*2,base=g.attributes.position.count-n
 const ix=g.index.array.slice(-tri*3)
 for(let j=0;j<ix.length;j++){assert.ok(ix[j]>=base);ix[j]-=base}
 REF.setIndex(new T.BufferAttribute(ix,1))
 REF.setAttribute('position',new T.BufferAttribute(g.attributes.position.array.subarray(base*3),3))
 REF.computeVertexNormals()
 const a=REF.attributes.normal.array,b=g.attributes.normal.array.subarray(base*3)
 assert.equal(a.length,b.length)
 for(let i=0;i<a.length;i++)assert.ok(a[i]===b[i]&&Number.isFinite(b[i]),'leg normal '+i+' differs on '+mesh.name)
 compared++;vert+=n
}
for(const [i,season] of ['autumn','winter','summer'].entries()){
 const now={season,day:i+1,month:[10,1,7][i],light:'morning'}
 herd.dawn(now)
 const family=herd.report().herd
 assert.equal(family.length,season==='winter'?1:2)
 const [x,,z]=family[0].at
 for(let k=0;k<180;k++){
  p.x=x+Math.max(1,12-k*.13);p.z=z+.34
  if(k===110)herd.rustle(x,z)
  herd.tick(1/60,k/60,p,now)
  if(k%6===0)for(const d of herd.report().herd)modes.add(d.mode)
  root.traverse(o=>{if(o.isMesh)compare(o)})
 }
}
assert.ok(compared>700)
assert.ok(modes.has('bound')&&modes.has('watch'))
herd.dispose();REF.dispose()
assert.equal(root.children.length,0)
console.log('Full resolution coats,',compared,'poses,',vert,'leg vertices matched Three.js',Array.from(modes))
