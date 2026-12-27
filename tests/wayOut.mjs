// node tests/wayOut.mjs     work on the houses never shuts anybody in, and the
// furniture leaves room for the stairs and for what was there before
import assert from 'node:assert/strict'
import {drawer} from './stub/day.mjs'
import {page} from './stub/hand.mjs'
import {apply,clean,found,STEPS,stepOut} from '../src/plans.js'
import {furnishing,intersects,joints,offer} from '../src/day/dwellingPlan.js'
import {fixedPlace,layout} from '../src/day/dwellingFlights.js'
import {positions} from '../src/day/winterWork.js'
const mark=(plan,key)=>joints(plan).find(p=>p.key===key),after=(plan,op)=>apply(plan,op.deeds.map(d=>({by:1,...d})))
// ── Thresholds ──
const doors={'F.pass.stable':[-3.35,-2.8,Math.PI/2*-1],'S.pass.stable-1':[.72,-2.35,Math.PI/2]}
for(const [slot,low] of Object.entries(STEPS))for(const side of [1,-1]){
 const op=offer(found,mark(found,'slot.'+slot),'beam',side,6);assert(op,slot)
 for(const d of op.deeds)if(d.do==='open')assert(d.sill>=low-1e-6,slot+' goes down to '+d.sill)
}
for(const [slot,[x,y,yaw]] of Object.entries(doors)){
 // A save of the first evening, with the threshold as low as it went then.
 const deep=slot[0]==='F'?{size:[.9,1.7],sill:-2.7}:{size:[.9,1.65],sill:-2}
 const deed={do:'open',slot,...deep,posts:true,lintel:'old',by:1,n:1,day:1},box=drawer()
 const top=deep.sill+deep.size[1],now=stepOut(clean(deed));assert.equal(now.sill,STEPS[slot]);assert(Math.abs(now.sill+now.size[1]-top)<1e-6)
 box.setItem('casa-dalpe.journey.1',JSON.stringify({v:1,deeds:[deed],things:{},days:null,walk:null}))
 const g=await page(box),{walk}=g,d=walk.data,o=g.w.store.plan[slot[0]==='F'?'faggio':'sole'].open[slot];assert.equal(o.sill,STEPS[slot])
 let out=0,n=0
 for(const deg of [-30,-15,0,15,30])for(const dz of [-.18,-.09,0,.09,.18]){
  walk.place(x,o.at+dz,yaw+deg*Math.PI/180,0,y);walk.keys.add('KeyW');g.run(3);walk.keys.delete('KeyW');g.run(.05);n++;if(!d.room||d.x>-3.3&&d.x<.5||slot[0]==='F'&&d.room[0]==='S')out++
 }
 assert(out>=n-1,slot+': only '+out+' of '+n+' come out');g.w.dispose()
}
// ── Beds and tables ──
const at=positions(found),[bx,,bz]=at.block,[rx,,rz]=at.rack,stock=[[bx-.22,bz-.37,bx+.22,bz+.37],[rx-.52,rz-.2,rx+.52,rz+.2],at.hearth]
for(const kind of ['sleep','work'])for(const s of stock)assert(!intersects(furnishing(found,'S.low',kind),s),'S.low, '+kind+' stands in the stove, the block or the rack')
for(const [home,room] of [['faggio','F.down'],['faggio','F.up'],['sole','S.hill'],['sole','S.deep']])for(const m of ['larch','beam','slate']){
 // A stair or a ladder first, then somebody's table under or over it.
 const op=offer(found,mark(found,'way.'+home),m,1,6);if(!op)continue
 const plan=after(found,op);assert(layout(plan[home],home),home+' '+m)
 for(const thing of ['larch','slate']){
  const t=offer(plan,mark(plan,'room.'+room),thing,1,6);if(!t)continue
  assert(layout(after(plan,t)[home],home),`a table in ${room} ends the ${plan[home].levels[0].kind} of ${home}`)
 }
}
assert(fixedPlace('F.down',found.faggio.rooms.down.box))
// ── Fires upstairs in the small cabin ──
for(const stack of ['slate','lime','iron']){
 const plan=after(found,offer(found,mark(found,'stack.F.up'),stack,1,6))
 for(const m of ['iron','lime','slate'])assert(offer(plan,mark(plan,'grate.F.up'),m,1,6),`no ${m} fire at a ${stack} stack`)
}
console.log('PASS thresholds, beds, tables, stairs and fires');process.exit()
