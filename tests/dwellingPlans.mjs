import assert from 'node:assert/strict'
import {there} from '../src/slabs.js'
import {openStore} from '../src/store.js'
import {apply,found,hash,kept,may} from '../src/plans.js'
import {HOMES,MATERIALS,courses,joints,offer,propAt,steps} from '../src/day/dwellingPlan.js'
import {workshop} from '../src/day/dwellingWork.js'

function makeFixture(){
 const box={getItem(){return this.raw},setItem(_,t){this.raw=t}},heard=new Map(),waits=new Map(),events=[],bag={}
 let saves=0,minutes=0,state={},store=openStore({box}),ws
 const now={month:6,day:7}
 const journey={now,worked(n){minutes+=n},wait(id,fn){assert(!waits.has(id));waits.set(id,fn);return ()=>waits.delete(id)}}
 const daily={book:(id,o)=>state[id]??=o,save(){saves++},on(id,f){heard.set(id,f);return ()=>heard.delete(id)},
  give(k,n=1){return bag[k]=(bag[k]||0)+n},emit(id,v){if(id==='built')events.push(v);heard.get(id)?.(v)}}
 function reload(){
  if(ws){
   const h=hash(store.plan)
   ws.dispose();assert.equal(waits.size+heard.size,0)
   assert(store.write());store=openStore({box});assert(store.load());assert.equal(hash(store.plan),h)
   state=JSON.parse(JSON.stringify(state))
  }
  ws=workshop({store,journey,daily})
 }
 reload()
 function start(key,m,side=1){
  if(MATERIALS.includes(m))assert(ws.issue(m))
  assert(ws.tryOn(ws.find(key),m,side),key+' '+m+' cannot fit')
 }
 function finish(key,interrupt=false){
  let n=0
  while(ws.s.work[key]){
   const w=ws.s.work[key],end=w.ends?.[0]>w.ends?.[1]?1:0
   assert(++n<40)
   assert(ws.stroke(ws.find(key),end),key+' '+w.kind+' stroke '+n+' '+JSON.stringify(w))
   if(interrupt)reload()
  }
  return n
 }
 function doIt(key,m,side=1,interrupt=false){
  const a=events.length
  start(key,m,side)
  const n=finish(key,interrupt)
  assert.equal(events.length,a+1)
  assert.equal(hash(store.plan),hash(apply(found,store.deeds)))
  return n
 }
 return {get w(){return ws},get p(){return store.plan},get store(){return store},start,finish,doIt,reload,now,events,bag,daily,waits,
  done(){assert(saves>0&&minutes>0);ws.dispose();assert.equal(waits.size+heard.size,0)}}
}

const locations=joints(found)
assert.equal(new Set(locations.map(p=>p.key)).size,locations.length)
for(const p of locations){
 assert(!kept(found[p.home],...p.at),p.key)
 for(const m of MATERIALS)for(const side of [-1,1]){
  const op=offer(found,p,m,side,6)
  if(!op)continue
  let cur=found
  for(const d of op.deeds){assert.equal(may(cur,d,6),true);cur=apply(cur,[d])}
 }
}
for(const home of HOMES){
 const F=home==='faggio',L=F?'F':'S',f=found[home],h=makeFixture(),{doIt,events}=h
 const high=F?'F.up':'S.view',low=F?'F.down':'S.low',door=L+'.pass.door',sky=F?'F.sky.valley':'S.sky.pass'
 const win=F?'F.valley.eye':'S.field.eye',gable=F?'F.wood':'S.valley',roof='roof.'+home,prop='prop.'+home
 const count=F?315:246
 assert.equal(courses(home).at(-1).to,count-1)
 assert(!h.waits.get('winter.warm')())
 doIt('slot.'+door,'larch')
 assert.equal(h.p[home].open[door].leaf,'plank')
 doIt('slot.'+door,'iron')
 assert.equal(h.p[home].open[door].leaf,f.open[door].leaf)
 doIt('winter.'+high,'cloth',1,true)
 assert(h.waits.get('winter.warm')())
 doIt('winter.'+high,'larch')
 assert.equal(h.p[home].winter.kind,'boards')
 doIt('winter.'+high,'iron')
 assert.equal(h.p[home].winter.state,'used')
 doIt('winter.'+low,'lime')
 assert.equal(h.p[home].rooms[low.slice(2)].inside,'white')
 doIt('winter.'+low,'iron')
 doIt('winter.'+low,'iron')
 assert.equal(h.p[home].winter,null)
 assert.equal(h.p[home].rooms[low.slice(2)].inside,f.rooms[low.slice(2)].inside)
 doIt('floor.'+low,'slate')
 doIt('floor.'+low,'iron')
 assert.equal(h.p[home].rooms[low.slice(2)].floor,'edge')
 doIt('way.'+home,'larch')
 assert.equal(h.p[home].levels[0].kind,'ladder')
 doIt('way.'+home,'beam')
 doIt('way.'+home,'slate')
 assert.equal(h.p[home].levels[0].kind,'steel')
 doIt('way.'+home,'iron')
 assert(!h.p[home].rooms[steps[home].room.slice(2)].gap)
 assert(!h.w.fits(h.w.find(roof),'iron'))
 assert.equal(doIt(prop,'beam',1,true),5)
 assert.deepEqual(h.p[home].roof.props,[propAt[home]])
 assert.equal(h.bag.wood,1)
 doIt(roof,'beam')
 assert.deepEqual(h.p[home].roof.beams,[[1,'half']])
 doIt(roof,'slate')
 assert.equal(h.p[home].roof.state,'mended')
 assert(h.waits.get('summer.roof')())
 h.daily.emit('welcomed',{id:'viola'})
 doIt(roof,'iron',1,true)
 assert.equal(h.p[home].roof.state,'gone')
 assert(h.w.s.heap.slate>=4)
 assert.equal(doIt(roof,'beam'),3)
 assert.equal(events.at(-1).helper,'viola')
 h.now.day++
 assert.equal(doIt(roof,'beam'),5)
 doIt(roof,'larch')
 assert.equal(h.p[home].roof.under,'boards')
 doIt('sky.'+sky,'glass')
 assert.equal(h.p[home].open[sky].leaf,'sky')
 doIt('sky.'+sky,'iron')
 assert(!h.w.fits(h.w.find(roof),'slate'))
 for(const f of h.p[home].firm.faces)doIt('upper.'+f,f===gable?'glass':'larch')
 assert.equal(h.p[home].upper.pane.face,gable)
 doIt('upper.'+gable,'slate')
 assert.equal(h.p[home].upper.pane,null)
 // Turn back and then resume in the middle of a course, including
 // a save where the plan carries both the "on" and "off" ranges.
 h.start(roof,'slate')
 const cover=()=>there(h.p,home).length
 const tap=()=>{
  const n=cover()
  assert(h.w.stroke(h.w.find(roof)))
  assert.notEqual(cover(),n,'empty course at '+n)
  h.reload()
 }
 const leave=()=>{assert(h.w.cancel(h.w.find(roof)));h.reload()}
 for(let i=0;i<3;i++)tap()
 leave()
 const partial=cover(),left=h.w.s.out.slate.n
 for(let i=0;i<3;i++){
  h.start(roof,'slate')
  assert(h.w.s.work[roof].continueAt)
  assert.equal(h.w.s.out.slate.n,left)
  leave()
  assert.equal(h.w.s.fitted[roof+'.skin'],'slate')
 }
 h.start(roof,'iron')
 tap();leave()
 assert(h.p[home].roof.off&&h.p[home].roof.on&&cover()<partial)
 h.start(roof,'slate')
 tap()
 assert.equal(cover(),partial)
 h.finish(roof,true)
 assert.equal(cover(),count)
 assert.equal(h.w.s.out.slate.n,left)
 assert.equal(h.p[home].roof.state,'new')
 assert.equal(h.p[home].roof.on,undefined)
 assert(h.waits.get('autumn.slabs')())
 doIt(prop,'iron')
 assert.deepEqual(h.p[home].roof.props,[])
 doIt('slot.'+win,'glass')
 doIt('slot.'+win,'larch',-1)
 assert.equal(h.p[home].open[win].outer,'slats')
 doIt('slot.'+win,'glass',-1)
 assert.equal(h.p[home].open[win].leaf,'deep')
 doIt('slot.'+win,'lime')
 const head=h.p[home].open[win]
 doIt('slot.'+win,'iron',-1,true)
 assert.deepEqual(h.p[home].open[win],{...head,outer:'none'})
 assert.equal(h.w.s.fitted['slot.'+win+'.leaf'],'glass')
 doIt('slot.'+win,'iron',-1)
 assert.deepEqual(h.p[home].open[win],{...head,outer:'none',frame:'none'})
 assert(!h.w.s.fitted['slot.'+win+'.frame'])
 doIt('room.'+high,'cloth')
 doIt('inside.'+high,'larch',-1)
 doIt('floor.'+high,'larch')
 assert.equal(h.w.report().homes[home].finished,true)
 doIt('slot.'+win,'iron')
 assert.equal(h.p[home].open[win].leaf,'hole')
 assert.equal(h.bag.wood,1)
 h.reload();h.done()
}
console.log('dwelling plans: both homes, real store, courses, reversals, solo and shared lifts')
