import assert from 'node:assert/strict'
import {assembly} from './companyFixture.mjs'

export const boxes={
 'S.hill':[2.84,-3.07,3.73,-1.14],
 'S.view':[.68,-8.25,1.68,-6.32],
 'F.up':[-7.06,-5.33,-6.16,-3.40]
}
export const holes={'S.hill':[1.27,-4.42,2,-1.87],'F.up':[-5.02,-5.92,-4.3,-3.56]}
export const house=r=>r.startsWith('S.')?'sole':'faggio'
export const door=r=>r[0]+'.pass.door'
export function build(store,room,{leaf,stairs=false,plank,bed=true}={}){
 const home=house(room),slot=home==='sole'?'S.field.eye':'F.valley.eye'
 const deeds=[{do:'put',what:'home',is:home},{do:'skin',home,mend:true},
  {do:'lime',room,inside:'white'},{do:'leaf',slot,leaf:'pane'}]
 if(bed)deeds.push({do:'bed',room,kind:'plain',at:boxes[room],wakes:room==='S.hill'?'S.hill.hay':slot},
  {do:'put',what:'use',room,are:['sleep']})
 if(leaf)deeds.push({do:'leaf',slot:door(room),leaf})
 if(stairs){
  const top=home==='sole'?'S.hill':'F.up',gap=holes[top]
  deeds.push({do:'floor',room:top,kind:'larch',gap},{do:'levels',home,kind:'stair',at:gap})
 }
 if(plank)deeds.push({do:'put',what:'use',room:plank,are:['work']})
 for(const d of deeds)assert(store.deed({...d,by:1}),JSON.stringify(d))
 return store.plan
}
export async function refresh(a){
 const p=a.store.plan
 a.walk.ways.follow(p);a.part.refresh(null,p);await a.flush()
}
export async function made(room,options,load){
 const a=assembly(null,load)
 build(a.store,room,options)
 await refresh(a)
 return a
}
export function hinge(a,id,angle=0){
 const key=(a.store.plan[house(id)].open[id]?.leaf==='glass'?'dw.hinge.':'hinge ')+id
 const item={id:key,value:angle}
 a.registered.set(key,item)
 return {set(n){item.value=n},off(){a.registered.delete(key)}}
}
export const walker=(a,id='teresa')=>a.rep().walkers.find(v=>v.id===id)
export const near=(x,y,d=.0001)=>Math.abs(x-y)<d
export function travel(a,predicate,id='teresa',dt=.06){
 const points=[],w=a.walk.ways
 let was=walker(a,id)?.at
 for(let i=0;i<750;i++){
  a.part.tick(dt)
  const v=walker(a,id)
  if(!v){assert(predicate(null),'departed unexpectedly');return points}
  assert(!v.error&&!v.blocked,JSON.stringify(v))
  const [x,y,z]=v.at
  assert(Number.isFinite(y))
  const foot=w.stand(x,y,z,.42)
  assert(near(y,foot.y,.005),JSON.stringify({actual:v.at,foot}))
  assert.notEqual(foot.surface,'wall')
  if(was){
   const d=Math.hypot(x-was[0],z-was[2])
   assert(d<=dt*1.32+.001,JSON.stringify({was,at:v.at}))
   assert(Math.abs(y-was[1])<=.421)
  }
  points.push({x,y,z,room:w.room(x,y,z),floor:foot.id})
  was=v.at
  if(predicate(v))return points
 }
 assert.fail('walk did not settle '+JSON.stringify(walker(a,id)))
}
export const arrive=w=>w?.here
export const gone=w=>!w
export async function call(a){
 await a.go('cover')
 await a.walkIn()
 assert.equal(walker(a).goal,'turn')
 await a.go('hello.teresa')
 assert.equal(walker(a).goal,'supper')
}
