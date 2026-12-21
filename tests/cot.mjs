// Inspect the actual non-indexed batches used in the first furnishing step.
import * as T from 'three'
import assert from 'node:assert/strict'
import {stage} from './stage.mjs'
import {house} from '../src/houses.js'
T.TextureLoader.prototype.load=()=>new T.Texture()
const results=[]
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,[a,b].join(' vs '))
for(const id of ['A','B']){
 const scene=new T.Scene()
 const update=house({scene,id,x:0,y:0,z:0,angle:0,block(){}})
 update({home:.125})
 const mesh=type=>scene.getObjectByName(id+'home/'+type).geometry
 const timber=mesh('larch'),ticking=mesh('ticking')
 const endIndex=timber.drawRange.count
 const part=(start,n)=>new T.Box3().setFromArray(timber.attributes.position.array.subarray(start*252,(start+n)*252))
 const deck=part(6,4)
 for(let i=0;i<4;i++){
  const top=part(i,1).max.y
  almost(top,part(10,1).min.y)
  almost(part(i,1).min.y,part(11,1).max.y)
  almost(part(6+i,1).min.y,part(10,1).max.y)
  almost(part(6+i,1).min.y,part(13,1).max.y)
 }
 for(const i of [4,5,16])almost(part(i,1).max.y,deck.min.y)
 const edges=new Map()
 const pos=ticking.attributes.position
 const key=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)].map(f=>Math.round(1e6*f)).join(',')
 for(let i=0;i<pos.count;i+=3)for(let j=0;j<3;j++){
  const edge=[key(i+j),key(i+(j+1)%3)].sort().join('/')
  edges.set(edge,(edges.get(edge)||0)+1)
 }
 const open=[...edges.values()].filter(n=>n!==2).length
 const mattress=new T.Box3().setFromArray(pos.array.subarray(0,3*(24*18*6+48*3)))
 almost(mattress.min.y,deck.max.y)
 const before=deck.min.z-part(17,1).max.z,after=part(18,1).min.z-deck.max.z
 assert.ok(before>=0&&after>=0)
 assert.equal(open,0,'ticking must close around the pillow and mattress')
 const wool=mesh(id==='A'?'madder':'bracken').attributes.position
 let worst=-Infinity,closest=Infinity
 for(let i=0;i<34*44*6;i++){
  if(Math.abs(wool.getX(i)-2.981)>.02||wool.getZ(i)<.46)continue
  const d=wool.getY(i)-mattress.max.y
  worst=Math.max(d,worst);closest=Math.min(d,closest)
 }
 assert.ok(closest>=-1e-5&&worst<.011)
 // Exercise the same placement callback that gets the unprojected
 // pointer delta. Ignore lateral drift while inside the pegged opening.
 const first=stage(scene,update,id,0,false,'home')
 for(let n=0;n<4;n++){
  const action=first.current()
  if(action.mode==='place')action.move(1)
  action.done()
 }
 const lay=first.current()
 assert.ok(lay.hint.includes('bolster'))
 const model=lay.parent.children.find(o=>o.geometry?.attributes.position.count===pos.count)
 const mid=.656
 const z=timber.attributes.position
 let limit=Infinity
 // Both endboards and their caps and pegs belong to the first home stage.
 for(let i=17*84;i<endIndex;i++)limit=Math.min(limit,Math.abs(z.getZ(i)-mid))
 let throat=Infinity
 for(let j=0;j<=100;j++){
  lay.move(j/100,new T.Vector3(.4,.33,-.57))
  const hull=new T.Box3().setFromObject(model,true)
  assert.ok(hull.min.y>=deck.max.y-1e-6)
  almost(model.position.x,0)
  almost(model.position.z,0)
  throat=Math.min(throat,limit-Math.max(mid-hull.min.z,hull.max.z-mid))
 }
 assert.ok(throat>.008,'insertion clearance')
 results.push({id,strokeSamples:101,minimumEndClearanceMm:+(1000*throat).toFixed(2),openEdges:open,deckClearanceMm:[before,after].map(v=>Math.round(v*1000)),
  railTopMm:Math.round(1000*deck.min.y),maxCenterlineAirMm:+(worst*1000).toFixed(2)})
}
console.log(JSON.stringify(results,null,2))
