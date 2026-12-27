// Non-render input, obstruction, conservation and recovery checks.
import assert from 'node:assert/strict'
import {Group} from 'three'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {apply,found,may} from '../src/plans.js'
import {steps,gapFor,layout} from '../src/day/dwellingFlights.js'
import {route,landing} from '../src/day/dwellingFlightsWalk.js'
import {rig} from './dayFlightRig.mjs'
import {checkDeck} from './dayFlightTimber.mjs'

const homes=['sole','faggio']
const xyz=([x,y,z])=>({x,y,z})
function tick(f,n=1){
 for(let i=0;i<n;i++){f.walking.tick(1/60);f.tick()}
}
function at(f,p,room){
 assert(!f.walk.seat&&!f.book.climb)
 assert.equal(f.walk.data.room,room)
 assert(f.pose().every((n,i)=>Math.abs(p[i]-n)<.002))
 assert(landing(f.ways,f.pose(),room))
}
function reload(f){
 const save=f.save()
 f.dispose()
 return rig([],save)
}
const block=(f,[x,y,z],id='overhead')=>f.ways.add({id,box:[x-.07,z-.06,x+.07,z+.06],low:y+.96,y:y+1.17})

function peg(home){
 const key='way.'+home,f=rig(),before=f.store.plan
 const ds=f.offered(key,'larch').deeds,r=layout(apply(before,ds)[home],home)
 const saved=structuredClone(f.book.fitted)
 f.start(key,'larch')
 for(let i=0;i<3;i++)assert(f.contact(key))
 const pending=structuredClone(f.book.work[key])
 const held=()=>{
  assert.equal(f.contact(key),false)
  assert.deepEqual(f.book.work[key],pending)
  assert.deepEqual(f.book.fitted,saved)
  assert.equal(f.store.plan,before)
  assert.equal(f.changes.length+f.built.length,0)
 }
 assert(landing(f.ways,r.crown,r.upper))
 f.stand(r.crown)
 held()
 const edge=[r.gap[2]+.09,r.high,r.crown[2]]
 f.stand(edge)
 assert(landing(f.ways,edge,r.upper))
 held()
 f.stand(r.exits[0])
 f.game.tandem={report:()=>({active:true,data:xyz(r.crown)})}
 held()
 f.game.tandem=null
 for(const p of [r.crown,r.foot,[r.crown[0],r.low+.44,r.crown[2]+.06]]){
  const remove=block(f,p)
  held()
  remove()
 }
 const walls=f.ways.fixtures
 const fault=()=>{throw new Error('obstacle query')}
 f.game.obstacles.push(fault)
 assert.throws(()=>f.contact(key),/obstacle query/)
 f.game.obstacles.pop()
 assert.deepEqual(f.ways.fixtures,walls)
 assert(landing(f.ways,r.crown,r.upper),'temporary survey leaked')
 assert(f.contact(key))
 assert.equal(f.changes.length,2)
 f.put()
 const current=route(f.ways,f.store.plan[home],home)
 assert(current)
 const old=f.hands.get('dw.ladder.'+home+0)
 const heap=f.book.heap.larch,newWood=f.book.fresh.larch
 f.job(key,'iron')
 assert.equal(f.book.heap.larch,heap+1)
 assert(!f.hands.get(old.id))
 assert(!old.tap({distance:1}))
 assert.equal(f.store.plan[home].levels[0].kind,'slope')
 const reused=f.job(key,'larch')
 assert(reused.reused)
 assert.equal(f.book.fresh.larch,newWood)
 assert.equal(f.book.heap.larch,heap)
 assert(!old.tap({distance:1}))
 assert.deepEqual(route(f.ways,f.store.plan[home],home).top,current.top)
 f.dispose()
}

function interrupt(home,end){
 let f=rig()
 f.job('way.'+home,'larch')
 const r=route(f.ways,f.store.plan[home],home)
 const from=end?r.top:r.foot,to=end?r.foot:r.top,room=end?r.upper:r.lower
 f.stand(from)
 const wrong=f.hands.get('dw.ladder.'+home+(1-end))
 assert(!wrong.act(f.hit(wrong)))
 f.take('iron')
 assert(!f.grip(home,end))
 f.put()
 f.game.tandem={report:()=>({active:true,data:xyz(to)})}
 assert(!f.grip(home,end))
 f.game.tandem=null
 const ceiling=block(f,r.crown)
 assert(!f.grip(home,end))
 ceiling()
 const blocker=(x,z,rad,y)=>Math.abs(x-r.crown[0])<.12&&Math.abs(z-r.crown[2])<.14&&y>r.high-.2
 f.game.obstacles.push(blocker)
 assert(!f.grip(home,end))
 f.game.obstacles.pop()
 at(f,from,room)
 assert(f.grip(home,end))
 tick(f,65)
 assert(f.walk.seat?.climbing)
 assert.equal(f.book.climb.end,end)
 f=reload(f)
 at(f,from,room)
 assert(f.grip(home,end))
 tick(f,51)
 f.walk.stand();f.tick()
 at(f,from,room)
 assert(f.grip(home,end))
 tick(f,20)
 const remove=block(f,to)
 tick(f,205)
 remove()
 at(f,from,room)
 // If a crate now covers each grip, the first safe stance on
 // the departure floor wins over an unchecked fallback.
 assert(f.grip(home,end))
 tick(f,12)
 const fromBox=block(f,from),toBox=block(f,to)
 tick(f,165)
 assert(!f.walk.seat&&!f.book.climb)
 assert(landing(f.ways,f.pose(),room))
 fromBox();toBox()
 f.stand(from)
 // A deed in the other cabin keeps both the grip and the route alive.
 const other=homes.find(h=>h!==home)
 const t=f.hands.get('dw.ladder.'+home+end)
 f.walking.tick(0)
 t.rub(28,28,{hit:f.hit(t)})
 assert(f.walk.seat?.climbing)
 tick(f,20)
 const d={do:'floor',room:steps[other].room,kind:'larch'}
 assert.equal(may(f.store.plan,d,6),true)
 assert.equal(f.store.deed({...d,by:1},{month:6}),true)
 assert(f.walk.seat?.climbing)
 assert.equal(f.hands.get(t.id),t)
 tick(f,280)
 at(f,to,end?r.lower:r.upper)
 f.dispose()
}

function custom(home){
 const {ladder:at,room}=steps[home],g=gapFor(at,'ladder').map((v,i)=>v+(i<2?-.06:.06))
 const r=found[home].rooms[room.slice(2)]
 let f=rig([{do:'floor',room,kind:r.floor,gap:g},{do:'levels',home,at,kind:'ladder'}])
 const ready=()=>{
  const c=f.store.plan[home],l=route(f.ways,c,home)
  assert.deepEqual(c.rooms[room.slice(2)].gap,g)
  assert(l&&!f.joint('hatch.'+home)&&!f.offered('way.'+home,'larch'))
  return checkDeck(c,l)
 }
 const before=ready()
 f=reload(f)
 assert.equal(ready(),before)
 f.job('way.'+home,'iron')
 assert.deepEqual(f.changes.map(d=>d.do),['levels'])
 assert.deepEqual(f.store.plan[home].rooms[room.slice(2)].gap,g)
 f.job('way.'+home,'larch')
 assert.equal(ready(),before)
 f.dispose()
}

function retained(home){
 const key='hatch.'+home,{stair:at,room}=steps[home]
 const f=rig([{do:'levels',home,kind:'stair',at}]),[y,Y]=f.store.plan[home].floors
 const [x,b,u]=at,X=(x+u)*.5
 assert(Number.isNaN(f.ways.pass(X,y,b-.31,X,b+.01)))
 f.start(key,'hand')
 assert(f.contact(key))
 f.take('iron')
 assert(f.contact(key))
 f.put()
 assert.deepEqual(f.book.work,{})
 assert(!f.changes.length)
 assert.deepEqual(f.book.heap,{})
 f.start(key,'hand')
 // A legal independent survey already fitted this gap. Its stale
 // temporary cleat must release the pending work and both targets.
 const d={do:'floor',room,kind:'planks',gap:at,by:1}
 assert.equal(may(f.store.plan,d,6),true)
 assert.equal(f.store.deed(d,{month:6}),true)
 f.tick()
 assert.deepEqual(f.book.work,{})
 assert(!f.hands.get('dw.pull.'+home)&&!f.hands.get('dw.hatch.'+home))
 const r=route(f.ways,f.store.plan[home],home)
 assert(r&&r.high===Y)
 assert(f.ways.pass(X,y,b-.31,X,b+.01)>y)
 f.dispose()
}

function partner(f,key){
 const t=f.hands.get('dw.1.'+key),j=f.book.work[key],camera=new Group()
 camera.position.copy(t.root.position)
 camera.position.z-=.8
 f.game.tandem={camera,report:()=>({active:true})}
 const msg={thing:t,player:2,day:f.game.journey.now.day,distance:.8,point:t.root.position.clone(),
  intent:{id:t.id,end:1,mark:j.mark,notch:j.ends[1]}}
 assert(f.game.dwelling.cooperate(msg))
 assert(!f.game.dwelling.cooperate(msg))
 f.tick()
}
function joinery(home){
 const key='way.'+home
 let f=rig()
 f.start(key,'beam')
 const plan=apply(f.store.plan,f.offered(key,'beam').deeds)
 const r=layout(plan[home],home)
 for(let i=0;i<2;i++){
  assert(f.contact(key,0))
  partner(f,key)
  assert.deepEqual(f.book.work[key].ends,[i+1,i+1])
  if(!i)f=reload(f)
 }
 assert(!f.changes.length)
 const mid=r.run.point((r.run.from+r.run.to)/2,(r.high+r.low)/2)
 const remove=block(f,mid)
 assert(!f.contact(key))
 assert.deepEqual(f.book.work[key].ends,[2,2])
 assert.equal(f.book.work[key].helper,2)
 remove()
 const built=f.finish(key)
 assert.equal(built.helper,2)
 assert.deepEqual(f.store.plan,plan)
 assert(route(f.ways,f.store.plan[home],home))
 f.job(key,'iron')
 f.game.daily.emit('welcomed',{id:'visitor'})
 f.start(key,'beam')
 assert(f.contact(key,0))
 assert.deepEqual(f.book.work[key].ends,[1,1])
 assert.equal(f.finish(key).helper,'visitor')
 assert.equal(f.book.fresh.beam,1)
 f.dispose()
}
for(const h of homes){
 peg(h)
 for(const end of [0,1])interrupt(h,end)
 custom(h)
 retained(h)
 joinery(h)
}
// Optional separate, read-only copy of the base, with only the rig
// and sink added to its tests directory. Keep all saves in memory.
if(process.argv[2]){
 const old=await import(pathToFileURL(resolve(process.argv[2],'tests/dayFlightRig.mjs')))
 assert.notEqual(old.rig,rig)
 let count=0
 for(const home of homes)for(const m of ['larch','beam','slate']){
  const key='way.'+home,past=old.rig()
  past.start(key,m)
  assert(past.contact(key)&&past.contact(key))
  const pending=structuredClone(past.book.work[key])
  assert.equal(pending.k,2)
  assert(!pending.ends)
  const mid=past.save()
  past.finish(key)
  const complete=past.save(),target=past.store.plan
  past.dispose()
  for(const [save,early] of [[mid,true],[complete,false]]){
   const f=rig([],save)
   assert(!f.changes.length&&!f.built.length)
   if(early){
    assert.deepEqual(f.book.work[key],pending)
    f.finish(key)
   }
   assert.deepEqual(f.store.plan,target)
   assert(!f.joint('hatch.'+home))
   assert(route(f.ways,target[home],home))
   assert.equal(f.book.fitted[key],m)
   f.dispose();count++
  }
 }
 console.log('Old workshop saves recovered',count)
}
console.log('Both cabins — obstructed pegs, interrupted and cold climbs, retained cuts, salvage, paired slings and visitor OK')
