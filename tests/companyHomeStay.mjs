// F03. Preserve the existing choice and history through the filled Faggio
// garden, a roof job, a lost bed, cold restores and later habitable rooms.
import assert from 'node:assert/strict'
import {ground} from '../src/site.js'
import {assembly,world} from './companyFixture.mjs'
import {makeLife} from '../src/day/companyLife.js'
import {shelter} from '../src/day/companyStay.js'
import {layout} from '../src/day/companyYard.js'
import {build,boxes,refresh,walker,travel,arrive,hinge} from './companyHomeFixture.mjs'

const deed=(store,...jobs)=>{for(const d of jobs)assert(store.deed({by:1,...d}),JSON.stringify(d))}
const bed={do:'bed',room:'F.up',kind:'plain',at:boxes['F.up'],wakes:'F.valley.eye'}
const remove={do:'bed',room:'F.up',kind:'none'}
const roof={do:'skin',home:'faggio',slabs:'0-314',under:'boards'}
function seed(id='viola',way='one'){
 const a=world(),s=makeLife(a.daily,a.journey,()=>a.store.plan,()=>{}).s
 build(a.store,'S.view')
 deed(a.store,{do:'strip',home:'faggio',slabs:'0-314'},{do:'frame',home:'faggio',kind:'ring'},
  {do:'close',slot:'F.pass.stable'},{do:'leaf',slot:'F.valley.low',leaf:'hole'},
  {do:'floor',room:'F.up',kind:'planks',fill:{y:-.75,drain:'F.valley.low',struts:[-5.8,-4.6]}})
 assert(a.store.plan.faggio.fill)
 assert.equal(a.store.plan.faggio.beds.length,0)
 assert.equal(a.store.plan.faggio.roof.state,'gone')
 // An established relationship at the end of the existing crate route.
 // Courtship itself is exercised by the unseeded company.mjs regression.
 for(let j=0;j<59;j++)a.journey.night()
 s.pair={id,hand:20,stayed:22,nail:44,settled:48,crate:51,way,since:51,atHome:true,contributions:4}
 s.people[id]={met:3,days:7,visits:11,ends:8,close:9,hung:16,sat:13,last:38,sign:0,inSeason:2,credit:2}
 return a.save()
}
const drop=async(a,x,z,id='viola')=>{
 const t=a.hands.get('co.crate.'+id)
 t.taken();t.held=true;t.root.position.set(x,ground(x,z),z)
 a.part.tick(.05)
 t.held=false;t.placed();await a.flush()
}
const check=(a,pending,reason=null,id='viola')=>{
 const r=a.rep(),h=r.house,l=layout(a.store.plan)
 assert.equal(h.with,id)
 assert.equal(h.way,'two')
 assert.equal(h.home,'faggio')
 assert.equal(h.pending,pending)
 assert.equal(h.reason,reason)
 assert.equal(h.stay,pending?'valley':'faggio')
 assert.equal(h.visit,pending?'beech':'faggio')
 assert.equal(r.pair.since,51)
 assert.equal(r.pair.hand,20)
 assert.equal(r.pair.settled,48)
 assert(!a.log.some(([k])=>k==='joined'||k==='parted'))
 if(!h.away){
  const pos=walker(a,id).at,expected=l.place(h.visit)
  assert(Math.hypot(pos[0]-expected[0],pos[2]-expected[2])<.03,JSON.stringify({pos,expected}))
  assert(!l.inside(pos[0],pos[2]))
 }
 const handle=a.hands.get('co.tools.'+id).root.position
 assert(Math.abs(handle.x-l.desk(h.visit)[0])<.02)
 if(pending)assert.equal(l.where(a.hands.get('co.crate.'+id).root.position,'sole'),null)
}
const start=async raw=>{
 const a=assembly(raw);await a.walkIn()
 for(let k=0;k<8&&a.rep().house.away;k++){await a.night();await a.walkIn()}
 assert(!a.rep().house.away)
 return a
}
{
 let a=await start(seed())
 assert.equal(a.rep().house.stay,'sole')
 const n=a.rep().pair.contributions
 await drop(a,-5.61,-1.31)
 await a.walkIn()
 check(a,true,'garden')
 assert.equal(a.rep().pair.contributions,n)
 assert.equal(a.log.find(([e])=>e==='moved')[1].home,'valley')
 assert(a.rep().parked)
 assert(!a.hands.get('co.cottage'))
 const raw=a.save();a.close()
 a=await start(raw)
 check(a,true,'garden')
 assert.equal(a.rep().pair.contributions,n)
 deed(a.store,{do:'floor',room:'F.up',kind:'planks'})
 await refresh(a);check(a,true,'roof')
 deed(a.store,roof)
 await refresh(a);check(a,true,'bed')
 const prior=walker(a,'viola').at
 deed(a.store,bed)
 await refresh(a)
 assert.deepEqual(walker(a,'viola').at,prior)
 const restored=travel(a,arrive,'viola')
 assert(restored.length>15)
 check(a,false)
 assert.equal(a.rep().pair.contributions,n)
 assert(a.rep().parked)
 const h=hinge(a,'F.pass.door')
 a.daily.give('bread')
 assert(!a.company.cooperate({thing:a.hands.get('co.cottage'),distance:1.22,player:2}))
 await a.go('cottage')
 const porch=travel(a,w=>w?.waiting==='F.pass.door','viola')
 assert.equal(porch.at(-1).floor,'terrace')
 h.set(-1.6)
 assert.equal(travel(a,arrive,'viola').at(-1).room,'F.up')
 assert.equal(a.rep().supper.home,'faggio')
 assert(!a.company.present('viola'))
 await a.go('meal');await a.go('twine');await a.go('finish')
 assert.equal(a.rep().pair.contributions,n)
 assert.equal(a.rep().stitch.home,'faggio')
 assert.equal(a.rep().stitch.id,'viola')
 await a.go('satchel')
 assert(travel(a,arrive,'viola').some(p=>p.floor==='F.pass.door'))
 assert.equal(a.rep().supper.home,'sole')
 assert(a.company.present('viola'))
 h.off()
 check(a,false)
 await a.night();await a.walkIn()
 assert(!a.rep().parked)
 assert.equal(layout(a.store.plan).where(a.hands.get('co.crate.viola').root.position,'sole'),'two')
 check(a,false)
 if(a.rep().house.away){await a.night();await a.walkIn()}
 // Already together. Losing a bed changes where they stay, never their
 // preference, the identity of a visitor, or a previous day's contribution.
 deed(a.store,remove);await refresh(a);await a.walkIn()
 check(a,true,'bed')
 const loss=a.save();a.close()
 a=await start(loss);check(a,true,'bed')
 deed(a.store,bed);await refresh(a);await a.walkIn();check(a,false)
 deed(a.store,{do:'strip',home:'faggio',slabs:'0-17'})
 await refresh(a);await a.walkIn();check(a,true,'roof')
 deed(a.store,{do:'skin',home:'faggio',mend:true})
 await refresh(a);await a.walkIn();check(a,false)
 assert.equal(a.log.filter(([k])=>k==='moved').length,0)
 a.close()
}
{
 const a=await start(seed('nadia','two'))
 check(a,true,'garden','nadia')
 await drop(a,.19,.82,'nadia')
 await a.walkIn()
 check(a,true,'garden','nadia')
 await drop(a,-10.58,3.15,'nadia')
 await a.walkIn()
 assert.equal(a.rep().house.stay,'valley')
 assert.equal(a.rep().house.way,'valley')
 deed(a.store,{do:'floor',room:'F.up',kind:'planks'},roof,bed)
 await refresh(a);await a.walkIn()
 assert.equal(a.rep().house.way,'valley')
 assert.equal(a.rep().house.stay,'valley')
 assert.equal(shelter(a.store.plan,'faggio'),null)
 await drop(a,-5.61,-1.36,'nadia')
 await a.walkIn();check(a,false,null,'nadia')
 a.close()
}
console.log('F03 garden, active repairs, absent bed, real saved choice, separate roof and return to an available secondary passed')

{
 // Construction and a save can happen before a logical step. Restore
 // the actual foothold and complete the move instead of working remotely.
 let a=await start(seed('viola','two'))
 const saved=walker(a,'viola').at,n=a.rep().pair.contributions
 deed(a.store,{do:'floor',room:'F.up',kind:'planks'},roof,bed)
 const built=a.save();a.close()
 a=assembly(built);await a.flush();await a.flush()
 assert.deepEqual(walker(a,'viola').at,saved)
 assert.equal(walker(a,'viola').here,false)
 travel(a,arrive,'viola')
 check(a,false)
 assert.equal(a.rep().pair.contributions,n)
 deed(a.store,remove)
 const lost=a.save();a.close()
 a=await start(lost)
 check(a,true,'bed')
 assert.equal(a.rep().pair.contributions,n)
 a.close()
 console.log('A cold restore between a deed and the next step rerouted in both directions')
}

{
 const a=await start(seed())
 await drop(a,-5.6,-1.33)
 await a.walkIn()
 await a.night();await a.walkIn()
 assert(a.rep().parked)
 const at=a.rep().crate
 deed(a.store,{do:'floor',room:'F.up',kind:'planks'},roof,bed)
 await refresh(a);await a.walkIn()
 assert.deepEqual(a.rep().crate,at)
 assert.equal(a.rep().house.stay,'faggio')
 // A hand takes precedence over the next morning's delivery.
 await drop(a,-8.29,2.94)
 assert(!a.rep().parked)
 const moved=a.rep().crate
 await a.night();await a.walkIn()
 assert.deepEqual(a.rep().crate,moved)
 assert.equal(a.rep().house.way,'two')
 deed(a.store,{do:'close',slot:'F.pass.door'})
 await refresh(a);await a.walkIn()
 assert.equal(a.rep().house.reason,'access')
 assert.equal(a.rep().house.stay,'valley')
 assert.equal(a.rep().house.way,'two')
 a.close()
 console.log('Later repairs, player override and sealed secondary entrance passed')
}
