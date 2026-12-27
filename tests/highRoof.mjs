// Run against the integrated journey tree. Real workshop, deed gate, day
// book, cold reloads and stock. No renderer or storage outside this test.
import assert from 'node:assert/strict'
import {openStore} from '../src/store.js'
import {apply,found,hash,may} from '../src/plans.js'
import {daily} from '../src/day/daily.js'
import {workshop} from '../src/day/dwellingWork.js'
import {MATERIALS,offer} from '../src/day/dwellingPlan.js'
import {closedHead,hasPoles,roofDry} from '../src/day/highRoof.js'
import {there} from '../src/slabs.js'

const homes=['sole','faggio']
let actions=0,returns=0
function shop(){
 const box={getItem(){return this.raw},setItem(k,t){this.raw=t}}
 const now={day:5,month:6},waits=new Map(),notes=[],heard=[]
 const journey={now,worked(n){assert(n>0)},wait(id,f){waits.set(id,f);return ()=>waits.delete(id)}}
 let store,day,w
 function open(){
  store=openStore({box})
  if(box.raw)assert(store.load())
  let last=store.plan
  store.hear((d,p)=>{
   assert.equal(may(last,d,now.month),true)
   assert.equal(hash(p),hash(apply(found,store.deeds)))
   last=p
  })
  day=daily(store);day.on('built',e=>notes.push(e))
  w=workshop({store,daily:day,journey,sound(id,v){assert(id&&v>0&&v<=1);heard.push(id)}})
 }
 open()
 function stock(){
  const s=w.s
  for(const m of MATERIALS)if(m!=='iron'){
   const held=Object.values(s.work).filter(j=>j.m===m).length
   const fixed=Object.values(s.fitted).filter(v=>v===m).length
   const salvage=m==='slate'?4*homes.filter(h=>s.cut[h]).length:0
   assert.equal((s.out[m]?.n||0)+(s.heap[m]||0)+held+fixed,(s.fresh[m]||0)+salvage,m+' stock')
   assert((s.heap[m]||0)>=(s.clean[m]||0))
  }
 }
 function dispose(){w.dispose();day.dispose();assert.equal(waits.size,0)}
 function reload(){
  stock()
  const old=hash(store.plan),before=structuredClone(w.s)
  assert(store.write());dispose();open()
  assert.equal(hash(store.plan),old);assert.deepEqual(w.s,before)
  returns++
 }
 const fits=(key,m,side=1)=>w.fits(w.find(key),m,side)
 function start(key,m,side=1){
  assert(w.issue(m))
  const p=w.find(key),op=offer(store.plan,p,m,side,now.month)
  assert(op,key+' '+m)
  let plan=store.plan
  for(const d of op.deeds){assert.equal(may(plan,d,now.month),true);plan=apply(plan,[d])}
  assert(w.tryOn(p,m,side));stock()
 }
 function stroke(key){
  const p=w.find(key),j=w.s.work[key]
  assert(j)
  const count=()=>there(store.plan,p.home).length
  const before=j.rows&&count()
  assert(w.stroke(p,j.ends?.[0]>j.ends?.[1]?1:0),key+' '+j.kind)
  if(j.rows)assert((count()-before)*j.rows>0,'empty or reversed row')
  stock()
 }
 function finish(key,cold=false){
  const n=notes.length
  for(let i=0;w.s.work[key];i++){assert(i<42);stroke(key);if(cold)reload()}
  assert.equal(notes.length,n+1);actions++
 }
 const doIt=(key,m,side=1,cold=false)=>{start(key,m,side);finish(key,cold)}
 const cancel=key=>{assert(w.cancel(w.find(key)));stock()}
 return {get w(){return w},get store(){return store},get plan(){return store.plan},waits,
  reload,dispose,start,stroke,finish,doIt,cancel,fits,heard,stock}
}

for(const home of homes){
 const a=shop(),{doIt,stroke,cancel,start,fits,finish,reload}=a
 const r='roof.'+home,t='cleat.'+home,p='prop.'+home
 const c=()=>a.plan[home],roof=()=>c().roof,count=()=>there(a.plan,home).length
 const light='sky.'+Object.keys(c().open).find(k=>Array.isArray(c().open[k].at))
 assert(!fits(r,'slate')&&!fits(r,'iron')&&!fits(t,'beam'))
 doIt(p,'beam')
 // A second worker takes out the sole prop while a sling is waiting.
 // The next draw must return the loose beam, never forge a bearing.
 start(t,'beam',-1);stroke(t)
 doIt(p,'iron');assert.equal(a.w.stroke(a.w.find(t)),false)
 assert.equal(roof().beams,undefined);a.stock()
 doIt(p,'beam')
 doIt(r,'slate');assert.equal(roof().state,'mended')
 assert(a.waits.get('summer.roof')()&&roofDry(c()))
 const intact=count()
 start(r,'iron');stroke(r);stroke(r);stroke(r);cancel(r)
 assert(!roofDry(c())&&!fits(p,'iron'));reload()
 start(r,'slate')
 assert(a.w.s.work[r].continueAt)
 stroke(r);assert(count()<intact);cancel(r)
 doIt(r,'slate',1,true);assert.equal(count(),intact)
 doIt(r,'iron');assert.equal(roof().state,'gone')
 assert(hasPoles(c())&&!roofDry(c())&&!fits(r,'slate'))
 doIt(r,'beam')
 assert(!closedHead(c())&&fits(r,'larch'))
 for(const f of c().firm.faces){
  assert(!fits(r,'slate'));doIt('upper.'+f,'larch')
 }
 assert(closedHead(c())&&!roof().beams&&fits(r,'slate'))
 doIt(light,'glass',-1)
 assert.deepEqual(c().open[light.slice(4)].size,[.6,.9])
 start(r,'slate',-1)
 for(let i=0;i<5;i++)stroke(r)
 cancel(r);reload()
 const partial=count(),left=a.w.s.out.slate?.n
 assert(!fits(p,'iron')&&!fits(light,'iron')&&!roofDry(c()))
 start(r,'iron');stroke(r);stroke(r);cancel(r)
 assert(roof().off&&roof().on);reload()
 start(r,'slate',1);assert(a.w.s.work[r].continueAt)
 stroke(r);assert(count()<partial);stroke(r);assert.equal(count(),partial)
 assert.equal(a.w.s.out.slate?.n,left)
 finish(r,true)
 assert(roofDry(c()))
 assert.deepEqual([roof().look,roof().moss,roof().edge,roof().under],['part','brushed','thin','poles'])
 assert(!roof().beams)
 doIt(t,'iron',-1);assert.equal(roof().edge,'deep')
 doIt(r,'larch');assert.equal(roof().rain,'larch')
 doIt(r,'iron',-1);assert.equal(roof().rain,'drip')
 doIt(light,'iron');assert.equal(count(),intact)
 doIt(p,'iron');assert.deepEqual(roof().props,[])
 doIt(p,'beam');doIt(r,'iron');doIt(r,'larch')
 assert(!roofDry(c()));doIt(r,'iron')
 assert.equal(roof().under,'poles');assert(!fits(r,'iron'))
 doIt(r,'slate');doIt(r,'slate');doIt(t,'iron')
 assert(!fits(t,'iron',1));assert.equal(roof().look,'sorted')
 assert(a.heard.includes('brush')&&a.heard.includes('schistLift'))
 assert.equal(roof().moss,'brushed');reload();a.dispose()
}

for(const home of homes){
 const a=shop(),{doIt,fits}=a,r='roof.'+home,t='cleat.'+home,p='prop.'+home
 const roof=()=>a.plan[home].roof
 doIt(p,'beam')
 for(const [k,s] of [[t,-1],[r,1],[t,1]])doIt(k,'beam',s)
 assert.deepEqual(roof().beams,[[0,'half'],[1,'half'],[2,'half']])
 doIt(r,'iron');assert(!fits(r,'iron'))
 doIt(r,'beam')
 for(const [k,s] of [[r,1],[t,1],[t,-1]])doIt(k,'beam',s)
 assert.deepEqual(roof().beams,[[0,'new'],[1,'new'],[2,'new']])
 assert(!fits(t,'beam',1)&&!fits(t,'beam',-1)&&!fits(r,'beam'))
 for(const k of ['purlin.0','purlin.2','beam','ring'])assert.equal(a.w.s.fitted[r+'.'+k],'beam')
 doIt(r,'larch')
 for(const f of a.plan[home].firm.faces)doIt('upper.'+f,'slate')
 doIt(r,'slate')
 assert(!fits(r,'beam'));a.reload();a.dispose()
}

{
 const a=shop(),{doIt,fits}=a
 for(const h of homes){
  doIt('prop.'+h,'beam');doIt('roof.'+h,'iron');doIt('roof.'+h,'beam')
 }
 doIt('upper.S.valley','glass')
 assert(!fits('upper.F.wood','glass'))
 doIt('upper.S.valley','slate')
 doIt('upper.F.wood','glass')
 assert(!fits('upper.S.valley','glass'))
 doIt('upper.F.wood','larch');assert(fits('upper.S.valley','glass'))
 a.reload();a.dispose()
}

{
 const a=shop(),{doIt,fits}=a,h='faggio',r='roof.'+h
 doIt('prop.'+h,'beam');doIt(r,'iron');doIt(r,'beam')
 doIt('sky.F.sky.valley','glass');assert(!fits(r,'iron'))
 doIt('sky.F.sky.valley','iron');doIt(r,'iron')
 doIt('prop.'+h,'iron');a.reload()
 const c=a.plan[h]
 assert(!c.upper.frame&&!c.roof.props.length&&!hasPoles(c)&&!roofDry(c))
 assert.equal(c.upper.kind,'none');assert(!fits('sky.F.sky.valley','glass'))
 assert(!a.w.s.fitted[r+'.ring']&&!a.w.s.fitted['prop.'+h])
 assert(!fits(r,'iron')&&!fits(r,'slate'))
 doIt(r,'beam')
 const deeds=[{do:'floor',room:'F.up',kind:'planks',gap:[-7.25,-6.65,-5.25,-2.75]},
  {do:'fire',room:'F.down',kind:'ring',base:'ground',at:[-7,-6,-6.4,-5.4]}]
 for(const d of deeds)assert.equal(a.store.deed({...d,by:1}),true)
 assert.equal(may(a.plan,{do:'skin',home:h,under:'boards'}),'smoke')
 assert(!fits(r,'larch'))
 for(const f of c.firm.faces)doIt('upper.'+f,'slate')
 doIt(r,'slate');a.reload()
 assert.deepEqual(a.plan[h].rooms.up.gap,deeds[0].gap)
 assert.equal(a.plan[h].roof.under,'poles')
 assert.equal(a.plan[h].flue.state,'none')
 a.dispose()
}
console.log('High roof workshop passed',actions,'completed jobs,',returns,'cold reloads')
