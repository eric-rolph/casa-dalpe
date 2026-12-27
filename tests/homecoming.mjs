// node tests/homecoming.mjs     small ways in which a year or a household went astray
import assert from 'node:assert/strict'
import {T,makers,drawer} from './stub/day.mjs'
import {V,page} from './stub/hand.mjs'
import {world} from './companyFixture.mjs'
import {make} from '../src/day/company.js'
import {makeLife} from '../src/day/companyLife.js'
import {layout} from '../src/day/companyYard.js'
const KEY='casa-dalpe.journey.1'
makers.company=(g,p)=>make(g,p,async()=>({root:new T.Group(),tick(){},dispose(){}}))
const middle=t=>{const p=t.root.getWorldPosition(V());return t.box?p.copy(t.box.getCenter(V())).applyMatrix4(t.root.matrixWorld):p}
// Stand where the pointer in the middle of the picture meets it.
function before(a,t,type='mouse'){
 const c=middle(t)
 for(let r=.7;r<2.2;r+=.2)for(let k=0;k<12;k++){
  a.walk.place(c.x+r*Math.sin(k*Math.PI/6),c.z+r*Math.cos(k*Math.PI/6),0,0,c.y+.3);a.run(.05);a.face(c)
  a.hands.move({...a.event(a.W/2,a.H/2),pointerType:type});if(a.hands.look()?.thing===t)return true
 }
 return false
}
{
 // The key is turned and held round. That is one drive, and the calendar is
 // written together with the books.
 const a=await page(),{w,hands}=a,key=hands.get('ignition');a.run(1);let drives=0
 w.journey.hear(e=>{if(e==='night')drives++})
 assert(before(a,key));a.down([a.W/2,a.H/2]);let x=a.W/2,y=a.H/2
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])for(let i=0;i<14&&key.value<1.52&&hands.grip;i++){x+=dx*14;y+=dy*14;a.move([x,y],.04)}
 assert(key.value>1.5,'the key does not turn');a.run(.9)
 const kept=JSON.parse(a.box.getItem(KEY));assert.equal(kept.days.day,2);assert.equal(kept.books.arrival.visits,1)
 a.run(3);assert.equal(drives,1,'one turn of the key drives '+drives+' times');a.up();a.run(1)
 // Back at rest it can be turned again.
 key.act();a.run(2);assert.equal(drives,2)
 // The tin comes back full, and before that it is filled from the shelf.
 const tin=hands.get('coffee tin'),spoon=hands.get('coffee spoon');assert.equal(tin.keep().n[0],250)
 tin.restore({n:[0,0]});assert.equal(tin.accepts(spoon),null)
 w.daily.give('coffee');assert.equal(tin.accepts(spoon),'scoop');tin.accept(spoon);assert.equal(w.daily.count('coffee'),0);assert.equal(tin.keep().n[0],250)
 a.leave()
}
{
 // A finger that trembles by less than its own allowance has tapped.
 const a=await page(),{hands}=a,t=hands.get('field key');a.run(1);assert(before(a,t,'touch'))
 const e=x=>({...a.event(a.W/2+x,a.H/2,7),pointerType:'touch'})
 hands.down(e(0));a.frame();for(let i=1;i<=3;i++){hands.move(e(3*i));a.frame()}hands.up(e(9));a.run(.8)
 assert.equal(hands.held,t,'a tap of 9 points takes nothing');a.leave()
}
{
 // Wood that was stacked, or a row that was picked, ends the second autumn.
 const a=await page(),{w}=a,{journey,daily}=w;a.run(1)
 while(!(journey.now.year===2&&journey.now.season==='autumn'))journey.night()
 assert.equal(journey.missing('autumn').length,1)
 daily.book('winter').laid=1;assert.equal(journey.missing('autumn').length,1,'last year\'s wood counts')
 daily.book('winter').laid=2;assert.equal(journey.missing('autumn').length,0);a.leave()
}
for(const put of ['sole','faggio']){
 // Somebody who came to stay sleeps where the crate was put down, whichever
 // house gets the player's own first bed.
 const g=world(),{journey,daily,store}=g,a=makeLife(daily,journey,()=>store.plan,()=>{}),{s}=a,id='viola'
 const reached=()=>{for(const q of s.today.active.slice())if(!a.visit(q).here)a.reached(q)}
 for(let n=0;n<230&&!s.pair?.crate;n++){
  a.wake();reached();for(const q of s.today.active){if(!a.ready(q))a.welcome(q);a.offer(q)}reached()
  if(s.today.active.length){a.field();reached();a.field();reached();daily.emit('served',{key:'bread'});a.notice('served',{key:'bread'})}
  for(const q of s.today.active.slice()){a.sit(q);reached();a.remember(q);a.sit(q);a.hang(q);if(q!==id)continue
   if(!s.pair&&a.willing(q))a.hand(q);if(s.pair){a.stay(q);a.nail(q);a.settle(q)}}
  if(s.pair?.crate)break
  if(s.people[id]?.met&&!s.calls.includes(id))a.cup(id);journey.night()
 }
 assert(s.pair?.crate)
 const l=layout(store.plan,()=>store.plan),pos=put==='sole'?{x:.2,z:.81}:{x:-5.6,z:-1.51}
 a.move(l.where(pos,null));assert.equal(a.residence().home,put)
 const off=store.hear?.((()=>{let was=store.plan;return ()=>{a.rehome(was);was=store.plan}})())
 assert.equal(store.deed({by:1,do:'put',what:'home',is:'sole'}),true);if(!off)a.rehome({site:{}})
 assert.equal(a.residence().home,put,'the crate stands at '+put+' and the address is '+a.residence().home)
}
console.log('PASS one turn of the key, a trembling finger, the second autumn, the tin and the crate');process.exit()
