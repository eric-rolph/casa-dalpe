import assert from 'node:assert/strict'
import {assembly} from './companyFixture.mjs'
import {made,call,door,hinge,near,refresh,travel,arrive,walker,gone,holes} from './companyHomeFixture.mjs'

const paused=key=>w=>w?.waiting===key
const stays=(a,n=30)=>{
 const p=walker(a).at
 for(let k=0;k<n;k++)a.part.tick(.125)
 assert.deepEqual(walker(a).at,p)
 assert(!a.rep().today.visits.teresa.served&&!walker(a).here)
}
for(const room of ['F.up','S.hill','S.view']){
 const sole=room[0]==='S',id=door(room)
 const opts=sole?{leaf:'plank'}:{}
 let a=await made(room,opts)
 assert.equal(a.rep().supper?.room,room.slice(2))
 a.daily.give('bread')
 let outer=hinge(a,id),inner=room==='S.view'&&hinge(a,'S.in.door')
 await call(a)
 const before=travel(a,paused(id))
 const porch=before.at(-1)
 assert(sole?porch.x<-.7:porch.x>-2.7)
 if(!sole)assert.equal(porch.floor,'terrace')
 assert(!a.hands.get('co.meal'))
 outer.set(.44);stays(a)
 outer.set(sole?1.61:-1.58)
 // Reload in the wall, halfway along the sill. Neither an unloaded hinge
 // nor the act of saving should fast-forward the remainder of a visit.
 const sill=travel(a,v=>sole?v.at[0]>.13:v.at[0]<-2.84)
 assert.equal(sill.at(-1).floor,id)
 if(sole)assert(sill.some(p=>p.floor===id+'.step'&&near(p.y,-.23)))
 const saved=walker(a).at,raw=a.save()
 outer.off();if(inner)inner.off()
 a.close()
 a=assembly(raw);await a.flush();await a.flush()
 assert.deepEqual(walker(a).at,saved)
 a.part.tick(.1)
 assert.equal(walker(a).waiting,id)
 outer=hinge(a,id,1.66)
 if(inner){
  inner=hinge(a,'S.in.door')
  const hall=travel(a,paused('S.in.door'))
  assert.equal(hall.at(-1).room,'S.hill')
  stays(a)
  inner.set(1.63)
 }
 const arrival=travel(a,arrive)
 if(inner)assert(arrival.some(p=>p.floor==='S.in.door'))
 assert.equal(arrival.at(-1).room,room)
 assert.deepEqual(walker(a).at,a.rep().supper.stand)
 assert.equal(a.daily.count('bread'),1)
 assert(a.hands.get('co.meal'))
 outer.set(0)
 if(inner)inner.set(0)
 await a.go('satchel')
 assert(!a.company.present('teresa'))
 assert.equal(a.rep().today.setting,undefined)
 if(inner){
  const back=travel(a,paused('S.in.door'))
  assert.equal(back.at(-1).room,room)
  stays(a)
  inner.set(1.56)
 }
 const back=travel(a,paused(id))
 assert.equal(back.at(-1).room,sole?'S.hill':'F.up')
 stays(a)
 outer.set(1.57)
 const out=travel(a,gone)
 assert(out.some(p=>p.floor===id))
 assert(out.some(p=>p.floor===(sole?id+'.step':'terrace')))
 assert(!a.log.some(([k])=>k==='served'||k==='helped'))
 assert.equal(a.log.filter(([k])=>k==='departed').length,1)
 outer.off();if(inner)inner.off()
 a.close()
 console.log(room,'both directions through the real step and sill, live leaf and mid-sill reload')
}
{
 const a=await made('S.hill')
 const add=box=>a.walk.ways.add({box,id:'old dresser',low:-1,y:1.27,surface:'wood'})
 // The angle alone is never authority. A pile inside a clear opening
 // must stop the guest before the first step, until taken out.
 const clear=add([.12,-1.84,.37,-1.23])
 await call(a)
 const waiting=travel(a,paused('path'))
 assert(waiting.at(-1).x<-.7)
 stays(a);clear()
 // No refresh. Walk round this obstacle, not through or over it.
 const move=add([1.9,-3.48,2.55,-2.57])
 const inside=travel(a,arrive)
 assert(inside.some(p=>p.z< -2.6&&p.z> -3.4))
 assert(!inside.some(p=>p.z< -2.57&&p.z> -3.48&&p.x>1.66&&p.x<2.79))
 move()
 await a.go('place')
 travel(a,arrive)
 assert.equal(walker(a).goal,'bench')
 a.close()
}
for(const room of ['F.up','S.hill','S.view']){
 const a=await made(room,{stairs:true})
 const leaf=room==='F.up'?hinge(a,'F.pass.door',1.6):room==='S.view'?hinge(a,'S.in.door',1.6):null
 assert.equal(a.rep().supper?.room,room.slice(2))
 await call(a)
 const hole=holes[room==='F.up'?room:'S.hill']
 const trace=travel(a,arrive)
 assert(!trace.some(p=>p.x>=hole[0]&&p.z>=hole[1]&&p.x<=hole[2]&&p.z<=hole[3]))
 await a.go('satchel')
 travel(a,gone)
 leaf?.off();a.close()
}
{
 const a=await made('S.hill',{leaf:'glass'})
 const door=hinge(a,'S.pass.door')
 await call(a)
 travel(a,paused('S.pass.door'))
 await a.go('cover')
 travel(a,arrive)
 assert.equal(walker(a).goal,'bench')
 door.set(1.64)
 await a.go('place')
 a.camera.position.set(94,9,13)
 travel(a,arrive)
 const body=a.scene.getObjectByName('co.walker.teresa')
 assert(!body.visible)
 a.camera.position.set(2.49,1.64,-3.8);a.part.tick(.06)
 assert(body.visible)
 const old=a.hands.get('co.satchel')
 door.set(0);await a.go('place')
 travel(a,paused('S.pass.door'))
 await a.night()
 assert(!body.parent)
 assert(!old.act({player:1}))
 assert(!a.rep().today.setting)
 assert(!a.rep().today.visits.teresa?.trip)
 assert(!a.rep().pair)
 door.off();a.close()
}
{
 const a=await made('S.hill')
 await call(a)
 travel(a,w=>w.at[0]>.3)
 assert(a.store.deed({by:1,do:'leaf',slot:'S.pass.door',leaf:'plank'}))
 await refresh(a)
 const h=hinge(a,'S.pass.door')
 travel(a,paused('S.pass.door'));stays(a)
 h.set(1.62)
 travel(a,arrive)
 assert.equal(walker(a).goal,'supper')
 h.off();a.close()
}
console.log('Obstacle release, detour, stairs, glass, reversal, distance, night and rebuilding passed')
