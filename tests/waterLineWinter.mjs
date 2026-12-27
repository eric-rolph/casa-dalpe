import assert from 'node:assert/strict'
import {work} from '../src/day/winterWork.js'
import {fixture} from './waterLineFixture.mjs'

const open=opts=>fixture({winterWork:work,...opts})
const again=g=>{const memory=g.save();g.close();return open({memory})}
const water=g=>g.life.count('water')
let integrated=false
{
 let g=open()
 integrated=typeof g.winter.fillAt==='function'
 if(process.argv.includes('--integrated'))assert(integrated,'connect the Winter fill callback first')
 const {actions:a}=g.winter
 assert(a.spring());assert(g.s.source&&!g.s.tap)
 g.couple('inside');assert(!g.line.report().original)
 assert(g.press('inside.valve'))
 assert.equal(water(g),0)
 assert(g.offer('inside.draw',g.bucket));assert.equal(water(g),3)
 assert(g.offer('inside.draw'));assert.equal(water(g),3)
 assert.equal(g.s.bucket,3)
 assert.equal(g.events.filter(([e])=>e==='drew').length,1)
 g.release()
 assert(g.offer('inside.draw',g.can));assert.equal(g.can.n,2000)
 assert.equal(water(g),3);g.release()
 assert(a.rack())
 for(let i=0;i<4;i++)assert(a.stove())
 assert(g.winter.warm());assert(a.stove(g.bucket));assert(g.s.hot)
 assert(a.basin(g.bucket));assert.equal(g.s.bowl,'warm')
 assert.equal(water(g),2);assert.equal(g.s.bucket,2)
 assert(a.basin());assert.equal(g.s.washed,1)
 assert(g.life.spend({water:2}));g.frame()
 assert(!g.s.hot&&!g.s.bucket)
 assert(g.offer('inside.draw',g.bucket));assert.equal(water(g),3)
 g.release()
 assert(a.spring());assert(!g.s.source);assert(!g.press('inside.draw'))
 g=again(g)
 assert.equal(g.can.n,2000);assert.equal(water(g),3);assert(g.winter.warm())
 assert(!g.line.report().running);assert(g.winter.actions.spring())
 assert(g.line.report().running)
 assert(g.press('inside.draw'));assert.equal(water(g),4)
 assert(g.press('pin'));assert(g.winter.runs())
 assert(g.winter.actions.tap(g.bucket));assert.equal(water(g),4)
 assert(g.winter.actions.tap({id:'winter hose'}));assert(g.winter.branch())
 assert(!g.press('pin'))
 assert(g.winter.actions.coil());assert(!g.winter.branch())
 assert(g.s.source&&g.s.tap);g.close()
}

// The old dry fitting, its independent source and the roll return route.
{
 let g=open()
 const a=g.winter.actions
 assert(a.tap());assert(!g.s.source&&g.s.tap)
 assert(g.press('rack'));assert(!g.offer('trunk.join'))
 assert(g.line.report().original);assert(g.offer('rack'))
 assert(a.spring());assert(g.winter.runs());assert(a.tap(g.bucket))
 assert.equal(water(g),3);g.couple('trunk')
 assert(g.winter.runs()&&g.line.report().running)
 if(integrated){
  assert(a.spring());assert(!g.s.source);assert(g.line.report().original)
  g=again(g)
  assert(!g.s.source&&g.s.tap);assert(!g.line.report().running)
  assert(g.winter.actions.spring());assert(g.line.report().running)
  assert(g.press('pin'));assert(g.press('pin'))
  assert(!g.winter.runs());assert(!g.s.tap&&!g.s.flow&&!g.s.line&&g.s.source)
  assert(g.line.report().running)
  assert.equal(g.winter.actions.tap(),false)
  g=again(g)
  assert(!g.line.report().original&&g.line.report().running)
  assert.equal(water(g),3)
  assert(g.press('pin'));assert(g.winter.runs())
 }
 g.close()
}

// Use the one real spring wait after integration. One wet night, a dry
// interruption, and another wet night count without the old service.
if(integrated){
 const g=open({season:2})
 assert.equal(g.journey.now.season,'spring')
 g.couple('trunk')
 g.journey.night();assert(!g.journey.keep().warm.spring)
 assert(g.winter.actions.spring())
 g.journey.night();assert.equal(g.journey.keep().warm.spring,1)
 assert(g.press('trunk.valve'))
 for(let i=0;i<4;i++)g.journey.night()
 assert.equal(g.journey.now.season,'spring')
 assert.equal(g.journey.keep().warm.spring,1)
 assert(g.press('trunk.valve',2))
 g.journey.night();assert.equal(g.journey.now.season,'summer')
 assert.equal(water(g),0)
 g.close()
}
console.log('Winter bucket, canister, warm wash, spring and old service passed.',
 integrated?'Integrated valve and calendar checks passed.':'Parent valve and calendar hooks pending.')
