// Geometric bounds on the new small fittings, plus real workshop
// callbacks for the cuts under the old heads and the screened bed.
import assert from 'node:assert/strict'
import {Group,MeshBasicMaterial} from 'three'
import {found,apply,largest} from '../src/plans.js'
import {steps,gapFor} from '../src/day/dwellingFlights.js'
import {brace,cleat,gripRope,pendant,score} from '../src/day/dwellingFlightsCraft.js'
import {batch,clear} from '../src/day/dwellingCraft.js'
import {rig} from './dayFlightRig.mjs'

let samples=0,max=0
function vertices(draw){
 const k=batch(149),root=new Group(),dry=new MeshBasicMaterial()
 draw(k);k.show(root,{dry})
 assert.equal(root.children.length,1)
 const g=root.children[0].geometry,n=g.attributes.position.count
 assert(n>36&&n<24000&&n%3===0)
 for(const key of ['position','normal','color','uv']){
  const a=g.attributes[key]
  assert.equal(a.count,n)
  assert(a.array.every(Number.isFinite))
 }
 assert(g.boundingSphere.radius<4)
 max=Math.max(max,n);samples++
 clear(root);dry.dispose()
 return n
}
for(const home of ['faggio','sole']){
 const {stair,ladder,room}=steps[home],c=found[home]
 const deed={do:'levels',home,kind:'stair',at:stair}
 const shell=apply(found,[deed])[home]
 const keep={do:'floor',room,kind:c.rooms[room.slice(2)].floor,gap:gapFor(ladder,'ladder')}
 const loft=apply(found,[keep])[home]
 vertices(k=>brace(k,shell))
 vertices(k=>gripRope(k,.62/(c.floors[1]+.9-c.floors[0])))
 const wide=apply(found,[{...keep,gap:stair}])[home]
 vertices(k=>pendant(k,c.floors[1]-c.deck-c.floors[0]-1.349,c.deck))
 let a=0,b=0
 for(let i=0;i<4;i++){
  vertices(k=>cleat(k,i))
  vertices(k=>score(k,wide,{k:i,n:4},{deeds:[deed]}))
  const n=vertices(k=>score(k,shell,{k:i},{deeds:[{...keep,gap:stair},deed]}))
  const m=vertices(k=>score(k,loft,{k:i},{deeds:[{...deed,kind:'ladder',at:ladder}]}))
  assert(n>a&&m>b)
  a=n;b=m
 }
}
const windows=['S.hill.hay','S.field.eye','F.valley.low']
const barns=['F.pass.stable','S.pass.stable-1','S.pass.stable-2']
for(const id of [...windows,...barns]){
 const f=rig(),key='slot.'+id,h=id.startsWith('S')?'sole':'faggio'
 const old=found[h].open[id],current=()=>f.store.plan[h].open[id]
 const large=f.offered(key,'beam',1),small=f.offered(key,'beam',-1)
 assert(large&&small)
 assert.notDeepEqual(large.deeds,small.deeds)
 for(const side of [-1,1]){
  f.job(key,'beam',side)
  const d=(side<0?small:large).deeds[0],o=current()
  assert.deepEqual(o.size,d.size)
  assert.equal(o.sill,d.sill)
  assert(o.sill>=largest(id).lo-1e-6)
  assert(!f.offered(key,'beam',side))
  if(side<0||barns.includes(id))assert(Math.abs(old.sill+old.size[1]-o.sill-o.size[1])<1e-6)
  f.job(key,'iron')
  assert.deepEqual(current().size,old.size)
  assert.equal(current().leaf,old.leaf)
  assert.equal(current().sill,old.sill)
 }
 if(barns.includes(id)){
  f.job(key,'larch')
  assert(!f.offered(key,'beam',-1)&&!f.offered(key,'beam',1))
 }
 f.dispose()
}
{
 const f=rig(),bed='room.S.hill',insulate='winter.S.hill'
 f.job(insulate,'cloth')
 f.job(bed,'cloth',-1)
 const c=f.store.plan.sole,sack=c.beds.find(b=>b.room==='hill')
 assert.equal(sack.kind,'sack')
 assert.equal(sack.wakes,'S.field.door')
 assert(sack.at.every((n,i)=>i<2?n>c.winter.box[i]:n<c.winter.box[i]))
 assert.equal(f.store.plan.site.home,'sole')
 assert(!f.offered('way.sole','beam'))
 f.job(bed,'iron')
 f.job(insulate,'iron')
 f.job(insulate,'iron')
 assert(!f.store.plan.sole.winter)
 assert(f.offered('way.sole','beam'))
 f.job(bed,'cloth')
 assert.equal(f.store.plan.sole.beds[0].kind,'box')
 f.job(bed,'cloth')
 assert.equal(f.store.plan.sole.beds[0].kind,'plain')
 f.job('room.F.up','cloth',-1)
 assert.equal(f.store.plan.site.home,'faggio')
 f.job(bed,'cloth',-1)
 assert.equal(f.store.plan.site.home,'sole')
 f.dispose()
}
console.log('Beam variants and bed returns OK, small woodwork batches',samples,'largest vertex count',max)
