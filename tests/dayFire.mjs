// No renderer or game bootstrap. The workshop, store, stove, first-winter
// journey, surface queries, door geometry and lamp claims are the real ones.
import assert from 'node:assert/strict'
import {fixture} from './winterFixture.mjs'
import {workshop} from '../src/day/dwellingWork.js'
import {pieces} from '../src/day/houses.js'

let g,w
function change(next){
 w?.dispose()
 g=next==='reload'?g.again():fixture()
 w=workshop(g.game)
}
function close(){
 w.dispose();w=null;g.close()
}
function fit(key,material,side=1,interrupted=false){
 let p=w.find(key)
 assert(p&&w.issue(material)&&w.tryOn(p,material,side),key+' '+material)
 assert(w.stroke(p))
 if(interrupted)change('reload')
 while(w.s.work[key])assert(w.stroke(w.find(key)))
 w.returnBundle(material)
 g.frame(2)
}
function heat(x,y,z){return g.game.winter.heatAt(x,y,z)}
const near=(x,y,eps=1e-6)=>assert(Math.abs(x-y)<eps,x+' '+y)
const mark=id=>'hearth '+id
function checkGaps(h){
 const part=[...pieces(g.store.plan)].find(t=>t.name==='Flue '+h)
 const boxes=[]
 part.cut({skin(){},box(...b){boxes.push(b)},pole(a,b,r){assert(b[1]>a[1]&&r>0)}})
 for(const b of boxes){assert(b.every(Number.isFinite));for(let j=0;j<3;j++)assert(b[j]<b[j+3])}
 for(const hull of part.way()){
  assert(hull.every(Number.isFinite))
  assert(hull[0]<hull[2]&&hull[1]<hull[3]&&hull[4]<hull[5])
 }
}
change()
assert(!w.fits(w.find('grate.F.down'),'iron'))
assert(!w.fits(w.find('smoke.F.down'),'slate'))
fit('stack.F.down','lime',1,true)
assert.equal(g.store.plan.faggio.flue.state,'stump')
fit('grate.F.down','iron',1,true)
const id=mark('F.down')
assert(!g.read().warm&&!g.press(id))
g.press('rack')
assert(g.press(id));assert(g.read().grates['F.down'].loaded)
change('reload')
assert.equal(g.read().wood,2)
assert(g.press(id));assert.equal(g.read().grates['F.down'].fire,2)
assert.deepEqual(g.events,[['heated',{home:'faggio'}]])
assert(!g.journey.missing('snow').includes('stove'))
checkGaps('faggio')
const fresh=heat(-6.83,-2.24,-6)
assert(fresh>.23)
assert(heat(-6.9,-.3,-6)>.13)
assert.equal(heat(-7.62,-2.2,-6),0)
assert.equal(heat(-6.2,-.87,-5),0)
assert.equal(heat(2.9,1,-5),0)
assert(g.lights.claims.some(q=>q.owner==='winter '+id&&q.power>.3))
g.offer(id,g.lantern);assert(g.lantern.lit);g.release()
g.camera.position.set(-4.33,-1.4,-5.7);g.frame(10)
assert(g.read().fireGain>0)
g.journey.night();g.frame()
near(heat(-6.83,-2.24,-6),fresh*.45)
change('reload')
near(heat(-6.83,-2.24,-6),fresh*.45)
assert(g.press(id));assert.equal(g.read().wood,2)
fit('grate.F.down','slate')
assert(!g.read().warm);assert.equal(g.read().grates['F.down'].kind,'oven')
// A player can cross the middle of the stable threshold with the
// oven standing. A player should never have to scrape the jamb.
const gap=g.store.plan.faggio.open['F.pass.stable']
for(const p of pieces(g.store.plan))if(p.name==='Flue faggio')for(const [x,z,u,v,low,y] of p.way())
 g.steps.add({box:[x,z,u,v],low,y,id:p.name})
for(let k=0;k<80;k++){
 const x=-2.55-.025*k
 assert(!g.steps.blocked(x,x<-3.25?-2.8:gap.sill,gap.at,.245))
}
const real=g.target(id)
assert(real.root.children.length>3)
for(const child of real.root.children){
 const pos=child.geometry?.attributes?.position
 if(pos)assert(pos.array.every(Number.isFinite))
}
assert(g.press(id));assert.equal(g.read().wood,1)
fit('grate.F.down','iron')
assert(!g.target(id));assert.equal(g.read().wood,2)
fit('stack.F.down','iron')
assert.equal(g.store.plan.faggio.flue.state,'none')
assert.equal(g.lights.claims.length,2)
close()

change()
fit('stack.S.hill','slate')
fit('grate.S.hill','lime')
assert.equal(g.store.plan.sole.fires[0].base,'pier')
g.press('rack');g.press(mark('S.hill'))
g.lantern.lit=true;g.offer(mark('S.hill'),g.lantern);g.release()
assert(heat(1.2,.58,-7)>.12)
assert.equal(heat(2,-1.74,-7),0)
assert.equal(heat(1.9,.4,-5.41),0)
fit('grate.S.view','iron')
const src=mark('S.view')
assert.equal(g.read().wood,2)
assert(g.press('rack'))
g.offer(src)
assert(!g.hands.held);assert(g.press(src))
assert.equal(g.read().wood,1)
assert(heat(1.2,.58,-7)>.24)
assert(g.press('stove'));assert(g.press('stove'))
assert.equal(g.store.plan.sole.flue.from,'down')
assert(g.read().grates['S.view'].fire)
checkGaps('sole')
assert(g.press('stove'));assert(g.press('stove'))
assert.equal(g.read().wood,0)
assert(heat(2,-1.74,-7)>.24)
assert.equal(g.scene.children.filter(t=>t.isPointLight).length,4)
change('reload')
assert.equal(g.read().wood,0)
assert.equal(g.read().grates['S.view'].fire,2)
assert.equal(g.read().grates['S.hill'].fire,2)
close()

change()
fit('loft.F.up','iron')
assert.deepEqual(g.store.plan.faggio.rooms.up.gap,[-7.25,-6.65,-5.2,-2.75])
fit('smoke.F.down','slate')
assert.equal(g.store.plan.faggio.flue.state,'none')
g.press('rack');assert(g.press(id));assert(g.press(id))
assert(heat(-6.2,-2.35,-5.1)>.25)
assert.equal(heat(-6.2,.4,-5.1),0)
assert(!w.fits(w.find('loft.F.up'),'larch'))
assert(g.read().warm)
close()
console.log('Workshop heat, shared shafts, loft opening, light, banking, exchanges, stoking and return passed')
