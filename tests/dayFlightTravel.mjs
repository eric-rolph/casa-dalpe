// Standalone CPU check. Optional argument points at the integrator's
// private, strictly admissible v2 fixture. It is never printed or bundled.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {faults,found,hash,apply,may} from '../src/plans.js'
import {PERSON} from '../src/surfaces.js'
import {steps} from '../src/day/dwellingPlan.js'
import {route,landing} from '../src/day/dwellingFlightsWalk.js'
import {rig} from './dayFlightRig.mjs'
import {checkDeck} from './dayFlightTimber.mjs'

const args=process.argv.slice(2)
const source=args.find(s=>!s.startsWith('--')),feet=args.includes('--feet')
const stats={installs:0,refits:0,loads:0,ascents:0,descents:0,deckSamples:0,retained:0,controls:0,oldStarts:0,headers:0}
const close=(a,b)=>Math.abs(a-b)<.002
function load(f){
 const before=f.store.plan,book=structuredClone(f.book),save=f.save()
 f.dispose()
 const g=rig([],save)
 assert.deepEqual(g.store.plan,before)
 assert.deepEqual(g.book,book)
 stats.loads++
 return g
}

function traverse(f,r,i,a=i?r.top:r.foot){
 const {walk:w,ways}=f,b=i?r.foot:r.top
 const room=i?r.lower:r.upper
 f.stand(a,r.run?.along?(i?Math.PI/2:-Math.PI/2):i?0:Math.PI)
 assert(landing(ways,a,i?r.upper:r.lower))
 assert(landing(ways,b,room))
 assert(f.pose().every((x,k)=>close(x,a[k])))
 const ascending=!i
 if(r.run)w.keys.add('KeyW')
 else{
  assert(visible(f,f.hands.get('dw.ladder.'+r.home+i)),'grip occluded')
  assert(f.grip(r.home,i))
  assert(w.seat?.climbing&&!w.seat.lying)
  assert.deepEqual(f.pose(),a,'grip jumped before crossing')
 }
 const body=w.data,high=r.high
 let last=w.eye,lastY=a[1],samples=0,risers=new Set(),clear=0
 // On a short retained run the current walker ducks in anticipation
 // of its own higher treads. Bound this separately from new work.
 const limit=r.run&&r.run.to-r.run.from<2.2?1350:800
 for(;samples<limit;samples++){
  f.walking.tick(1/60);f.tick()
  const {x,y,z}=body,eye=w.eye
  assert(Number.isFinite(x+y+z+eye))
  assert(Math.abs(eye-last)<.065,'vertical jump')
  assert([r.upper,r.lower].includes(ways.room(x,y,z)),'left cabin')
  if(feet&&!r.run){
   assert(Math.abs(y-lastY)<.065,'abrupt foot height during climb')
   if(y>high-f.store.plan[r.home].deck&&y<high-.01){
    const [a,b,u,v]=r.gap
    assert(x>a&&x<u&&z>b&&z<v,'feet crossed outside opening')
   }
   lastY=y
  }
  if(r.run){
   assert(ways.lid(x,y,z)>=y+PERSON.low)
   if(eye<high-.23)assert(eye<ways.lid(x,y,z)-.052)
   risers.add(Math.round(y*1000))
  }
  if(eye>=high-f.store.plan[r.home].deck-.025&&eye<=high+.06){
   const [a,b,p,q]=r.gap
   assert(x>a+.10&&x<p-.10&&z>b+.10&&z<q-.10,'eye clipped the deck')
   // From a stair, the neighbouring tread is overhead only for a
   // person under the flight. Measure from the current supporting step.
   assert(ways.lid(x,r.run?y:r.low,z)>high+.1,'blocked shaft')
   clear++
  }
  last=eye
  if(r.run?Math.hypot(x-b[0],z-b[2])<.049:!w.seat)break
 }
 assert(samples<limit&&samples>20,'movement completed '+[r.home,i,...f.pose(),...b,body.room,w.eye,risers.size])
 assert(clear>1,'missed the opening')
 stats.deckSamples+=clear
 if(r.run)assert.equal(risers.size,Math.round((r.high-r.low)/.2)+1)
 else assert(!f.book.climb&&!w.seat)
 assert.equal(body.room,room)
 assert(close(body.y,b[1]))
 assert(landing(ways,f.pose(),room))
 w.stop()
 if(ascending)stats.ascents++
 else stats.descents++
}
function check(f,h){
 const c=f.store.plan[h],r=route(f.ways,c,h)
 assert(r,'no live route')
 const digest=checkDeck(c,r)
 for(const i of [0,1]){
  traverse(f,r,i)
  const old=f.pose()
  f=load(f)
  assert(f.pose().every((x,k)=>close(x,old[k])),'return landing changed')
  const after=route(f.ways,f.store.plan[h],h)
  assert.equal(JSON.stringify(after),JSON.stringify(r))
  assert.equal(checkDeck(f.store.plan[h],after),digest)
  traverse(f,after,1-i)
 }
 f.dispose()
}
function visible(f,t){
 const hit=f.hit(t)
 if(hit.distance>t.reach)return null
 const eye=f.game.camera.position,d=hit.point.clone().sub(eye)
 const pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 if(pitch< -1.34||pitch>1.24)return null
 const ray={radius:.012,up:0,low:.024,down:0}
 for(let i=1;i<24;i++){
  const p=eye.clone().addScaledVector(d,i/24)
  if(f.ways.press(p.x,p.y,p.z,ray)>0)return null
 }
 return hit
}
function fresh(home,m){
 const f=rig(),at=steps[home]
 const before=hash(f.store.plan)
 const key='way.'+home,[x,,z]=f.joint(key).at
 const y=f.store.plan[home].floors[1]
 const a=home==='sole'?[x,y,z+.54]:[x-.76,y,z+.16]
 assert(landing(f.ways,a,at.room))
 f.stand(a);f.take(m)
 function contact(i){
  const t=f.hands.get('dw.'+(i===undefined?'':i+'.')+key)
  assert(t)
  const q=visible(f,t),h=f.hands.held
  assert(q,'joint beyond reach '+t.id)
  assert(h?t.accepts(h,q)&&t.accept(h,q):t.tap(q))
  f.tick()
 }
 contact()
 if(m==='beam')for(const i of [0,1,0,1])contact(i)
 else for(let n=0;n<3;n++)contact()
 assert(!f.changes.length)
 contact()
 assert.equal(f.built.length,1)
 assert.equal(f.built[0].kind,'way')
 f.put()
 assert(landing(f.ways,a,at.room))
 assert.notEqual(hash(f.store.plan),before)
 const c=f.store.plan[home]
 assert.deepEqual(c.levels[0].at,m==='larch'?at.ladder:at.stair)
 assert.deepEqual(c.open,found[home].open)
 stats.installs++
 check(f,home)
}

// A repair has an upper dog and a hanging pull. Either one can finish
// the other one's stroke. Use a real standing height and reach.
function touch(f,h,upper){
 const id='dw.'+(upper?'hatch.':'pull.')+h,t=f.hands.get(id)
 assert(t,id)
 const {x,z}=t.root.position
 const y=f.store.plan[h].floors[Number(upper)]
 let ok=false
 for(const [dx,dz] of [[0,.53],[.52,0],[-.52,0],[0,-.53],[.42,.38],[-.42,.38]]){
  const X=x+dx,Z=z+dz,room=f.ways.room(X,y,Z)
  if(!room||!landing(f.ways,[X,y,Z],room))continue
  f.stand([X,y,Z])
  const hit=visible(f,t)
  if(!hit)continue
  ok=t.tap(hit);f.tick()
  if(ok)break
 }
 assert(ok,'unreachable repair '+id)
}
function old(deeds,h,upper,reference=false){
 let f=rig(deeds)
 const before=f.store.plan,c=before[h],kind=c.levels[0].kind
 const other=h==='sole'?'faggio':'sole'
 const key='hatch.'+h,high=steps[h].room.slice(2)
 assert(!route(f.ways,c,h))
 assert(!f.hands.get('dw.ladder.'+h+'0'))
 assert(!f.hands.get('dw.ladder.'+h+'1'))
 if(kind!=='ladder'){
  assert(f.ways.fixtures.some(q=>q.id==='dw.brace.'+h))
  assert(!f.ways.fixtures.some(q=>q.id==='dw.stair.'+h))
 }
 const op=f.offered(key,'hand')
 assert(op)
 let target=before
 for(const d of op.deeds){
  assert.equal(may(target,d,f.game.journey.now.month),true)
  target=apply(target,[d])
 }
 touch(f,h,upper);touch(f,h,upper)
 assert.equal(f.book.work[key].k,1)
 assert.equal(f.changes.length,0)
 f=load(f)
 assert.deepEqual(f.store.plan,before)
 touch(f,h,!upper);touch(f,h,!upper);touch(f,h,!upper)
 assert.equal(f.built.length,1)
 assert.equal(f.changes.length,op.deeds.length)
 assert(f.changes.every(d=>d.by===1))
 assert.deepEqual(f.store.plan,target)
 assert.deepEqual(f.store.plan[other],before[other])
 assert.deepEqual(f.store.plan.site,before.site)
 const after=f.store.plan[h]
 assert.equal(after.levels[0].kind,kind)
 for(const entry of ['open','beds','fires','roof','winter','flue'])assert.deepEqual(after[entry],c[entry])
 const g=c.rooms[high].gap
 if(g){
  assert.deepEqual(after.rooms[high].gap,g)
  assert.deepEqual(f.changes.map(d=>d.do),['levels'])
  stats.retained++
 }else assert(after.rooms[high].gap)
 assert(!f.hands.get('dw.pull.'+h)&&!f.hands.get('dw.hatch.'+h))
 assert(!f.ways.fixtures.some(q=>q.id==='dw.brace.'+h))
 assert.deepEqual(f.book.work,{})
 assert.deepEqual(f.book.fitted,{})
 assert.deepEqual(f.book.fresh,{})
 // Replay the former approach, including the displaced opening whose
 // ascending grip used to leave the building. The old far end may now
 // be beyond arm's reach. Never use a remote grip in that case.
 if(reference&&upper&&kind==='ladder'){
  const i=g?0:1,[x,z]=c.levels[0].at
  const a=[x,c.floors[i],z+(i?-.39:1.15)]
  f.stand(a)
  const t=f.hands.get('dw.ladder.'+h+i),hit=f.hit(t)
  if(hit.distance<=t.reach){
   const r=route(f.ways,after,h,a)
   assert(r)
   traverse(f,r,i,a)
   stats.oldStarts++
  }else assert(!t.tap(hit))
 }
 stats.refits++
 check(f,h)
}
for(const h of ['sole','faggio']){
 for(const m of ['larch','beam','slate'])fresh(h,m)
 const {ladder,stair}=steps[h]
 for(const kind of ['ladder','stair','steel']){
  const at=kind==='ladder'?ladder:stair
  old([{do:'levels',kind,at,home:h}],h,kind==='steel')
 }
}
// The old run ends 8 cm before an otherwise legal header. An actor
// walking down from that edge would face a whole-storey drop. Keep
// the opening, put the last tread against the existing header and
// travel in both long-axis directions, including across the ridge.
for(const h of ['sole','faggio']){
 const {room,stair}=steps[h]
 const at=h==='sole'?[1.22,-3.44,3.17,-2.69]:[...stair]
 const gap=[...at]
 gap[h==='sole'?2:3]+=.08
 const deeds=[{do:'floor',room,kind:found[h].rooms[room.slice(2)].floor,gap},
  {do:'levels',home:h,kind:h==='sole'?'steel':'stair',at}]
 const f=rig(deeds),key='hatch.'+h
 assert(!route(f.ways,f.store.plan[h],h))
 assert(f.ways.fixtures.some(q=>q.id==='dw.brace.'+h))
 f.job(key,'hand')
 assert.deepEqual(f.changes.map(d=>d.do),['levels'])
 assert.deepEqual(f.store.plan[h].rooms[room.slice(2)].gap,gap)
 const after=route(f.ways,f.store.plan[h],h)
 assert(after)
 assert.equal(after.run.to,gap[after.run.along?2:3])
 stats.headers++
 check(f,h)
}
if(source){
 const raw=readFileSync(source)
 assert.equal(createHash('sha256').update(raw).digest('hex'),'bbc0e9c59bc4d01b1e4172ea3d027245e0ba62af4d6b87d69da750ae755d914a')
 const doc=JSON.parse(raw)
 assert.equal(doc.v,2)
 let repaired=0
 for(const goal of Object.values({...doc.also,...doc.homes})){
  const {deeds,plan,bad}=faults(goal,{strict:true})
  assert.deepEqual(bad,[])
  const f=rig(deeds)
  assert.deepEqual(f.store.plan,plan)
  f.dispose()
  for(const h of ['faggio','sole'])if(plan[h].levels[0].at){
   old(deeds,h,true,true);old(deeds,h,false,true);repaired++
  }
  stats.controls++
 }
 assert.equal(stats.controls,7)
 assert.equal(repaired,6)
 assert.equal(stats.retained,2)
 assert.equal(stats.oldStarts,3)
 assert(raw.equals(readFileSync(source)))
}
assert.equal(stats.installs,6)
assert.equal(stats.refits,source?18:6)
assert.equal(stats.loads,source?70:34)
assert.equal(stats.ascents,source?53:28)
assert.equal(stats.descents,source?54:28)
console.log('Flights and returns',stats,feet?'with foot interpolation':'')
