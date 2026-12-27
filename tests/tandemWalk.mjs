import assert from 'node:assert/strict'
import * as T from 'three'
import {ground,within} from '../src/site.js'
import {walker} from '../src/day/tandemWalk.js'
import {fittings} from '../src/day/dwellingFinish.js'
import {shop} from '../src/day/dwellingCraft.js'
import {workshop} from '../src/day/dwellingWork.js'
import {world,controls} from './tandemFixture.mjs'
const env=controls()
try{
 const f=world(),{game}=f,{store,walk}=game,{ways}=walk
 f.host(11,1)
 const camera=new T.PerspectiveCamera(60,1,.05,400)
 const person=walker(game,camera,store.plan,null),p=person.data
 const off=store.hear((_d,next)=>person.refresh(next))
 const at=(x,z,yaw,y=ground(x,z))=>{
  assert(person.put({x,y,z,yaw,pitch:0}))
  assert(Math.hypot(p.x-x,p.z-z)<.005,'blocked start '+[x,y,z]+': '+JSON.stringify(p))
 }
 const sample=(seconds,u={},fps=60)=>{
  const input={x:0,z:0,turn:0,nod:0,...u}
  for(let i=0;i<Math.round(fps*seconds);i++){
   person.tick(1/fps,input)
   assert(within(p.x,p.z,.24499));assert(Number.isFinite(p.eye))
   assert(p.eye<ways.lid(p.x,p.y,p.z)-.06)
   assert(p.eye>p.y+.68,'eyes above feet '+JSON.stringify(p))
   assert.equal(camera.position.y,p.eye)
  }
 }
 const go=(time,fps=60)=>sample(time,{z:-1},fps)
 // Time step independence and a small stick on a real sloping meadow.
 const ends=[]
 for(const fps of [30,60,144]){
  at(10,20,.3)
  go(2,fps);sample(1,{x:1},fps);sample(1,{z:1},fps)
  sample(1.5,{x:-1,z:-1},fps)
  ends.push([p.x,p.y,p.z])
 }
 for(const q of ends)assert(Math.hypot(...q.map((n,i)=>n-ends[1][i]))<.055,JSON.stringify(ends))
 const first=p.stride
 sample(1,{x:.27});assert(p.stride>first+.1)
 sample(1,{duck:true});assert(p.eye-p.y<1.17)
 sample(1);assert(Math.abs(p.eye-p.y-1.635)<.01)
 // Same surfaces as the host. A closed block stops a person. Hiding
 // it lets them walk through. A new one overlapping them lets them out.
 const block=new T.Group(),y=ground(10,20)
 game.solids.push([9.1,20.4,10.9,20.7,2,block,y-.1,y+2])
 at(10,19.3,Math.PI);go(2);assert(p.z<20.16)
 block.visible=false;go(.31);assert(p.z>20.44)
 const away=p.z>20.55?1:-1
 block.visible=true;sample(.8,{z:-away})
 assert(away>0?p.z>21:p.z<20.15,'can leave an obstacle '+JSON.stringify(p))
 game.solids.pop()
 const down=ways.add({id:'overhead',box:[9,20,11,21.7],low:(x,z)=>ground(x,z)+1.59,y:(x,z)=>ground(x,z)+1.74,surface:'wood'})
 at(10,19,Math.PI);go(3)
 assert(p.z>21.8,'cleared the lintel '+JSON.stringify(p));down()
 for(const deg of [38,47]){
  const k=Math.tan(deg*Math.PI/180)
  const remove=ways.add({box:[9,20,11,25],y:(_x,z)=>y+.03+(z-20)*k,id:'bank',surface:'wood'})
  at(10,19.72,Math.PI);go(2)
  assert.equal(p.z>21,deg===38,'slope '+deg+' gave '+JSON.stringify(p))
  remove()
 }
 at(2.25,-2.9,0,0);assert.equal(p.room,'S.hill');assert.equal(p.level,1)
 at(2.25,-2.9,0,-2.35);assert.equal(p.room,'S.deep');assert.equal(p.level,0)
 at(-5,-5,0,-.75);assert.equal(p.room,'F.up')
 at(-5,-5,0,-2.8);assert.equal(p.room,'F.down')
 at(-1.3,-1.55,-Math.PI/2);go(2.4)
 assert.equal(p.room,'S.hill');assert(f.sounds.some(o=>o.name==='floor'))
 at(-1.2,-5.95,Math.PI/2);go(3.3);assert.equal(p.room,'F.down')
 // Fit the actual flights and walk the new gap, both directions.
 const w=workshop(game),kit=shop(game),parts=fittings(game,kit)
 for(const home of ['sole','faggio']){
  const key='way.'+home,j=w.find(key)
  assert(w.issue('beam'));assert(w.tryOn(j,'beam'))
  // The beam goes up in two slings, one after the other.
  for(let n=0;n<16&&w.s.work[key];n++){const e=w.s.work[key].ends;assert(w.stroke(j,e&&e[0]>e[1]?1:0))}
  parts.refresh(store.plan);person.refresh(store.plan)
  const cabin=store.plan[home],l=cabin.levels[0],[a,b,c,d]=l.at,x=(a+c)/2
  assert.equal(l.kind,'stair')
  for(const sign of [1,-1]){
   const z=sign>0?b-.31:d+.31,floor=cabin.floors[sign>0?0:1]
   at(x,z,sign>0?Math.PI:0,floor)
   for(let n=0;n<480&&sign*p.z<(sign>0?d:-b)+.28;n++)go(1/60)
   assert(Math.abs(p.y-cabin.floors[sign>0?1:0])<.01,home+' stair '+sign+' gave '+JSON.stringify(p))
  }
 }
 parts.dispose();kit.dispose();w.dispose()
 at(10,61.3,Math.PI);go(4);assert(p.z<61.76)
 for(const q of [{x:NaN,y:0,z:0},{x:100000,z:0,y:1,yaw:0,pitch:0},{x:0,yaw:'bad'},{}]){
  assert(person.put(q));assert(Number.isFinite(p.x+p.y+p.z+p.yaw+p.pitch))
 }
 off();f.close()
 console.log('tandemWalk: 30/60/144 Hz, blockers, low clearance, 38/47 degree slopes, both cabins and stairs, bounds OK')
}finally{env.restore()}
