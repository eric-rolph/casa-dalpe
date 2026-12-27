// CPU checks for the same water from the sky to the roof to a row of beans.
import * as T from 'three'
import assert from 'node:assert/strict'
import {forecast,weather,windAt} from '../src/day/forecast.js'
import {precipitation,shelter} from '../src/day/rain.js'
import {DOTS,rainTop} from '../src/daylight.js'
import {house} from './tableFixture.mjs'
const {abs,min,max}=Math
const day={day:1,nights:0,year:1,month:10,at:0,season:'autumn'}
const read=weather({now:day}),first=read()
assert.equal(first.snow+first.rain+first.flakes+first.wet+first.whiteout,0)
day.rain=1;assert.equal(read().rain,1)
delete day.rain;assert.equal(read().rain,0)
let wet=0,dry=0,snow=0,warm=0
for(const season of ['winter','spring','summer','autumn'])for(let year=1;year<=3;year++)for(let nights=0;nights<14;nights++){
 const clock={...day,day:2+nights,season,year,nights}
 const noon=forecast(clock)
 for(let moment=0;moment<=400;moment+=4){
  const w=forecast({...clock,at:moment/100})
  for(const k of ['snow','wet','rain','flakes','whiteout'])assert(w[k]>=0&&w[k]<=1,k)
  assert.equal(w.snow,noon.snow,'snow must not move in the middle of a carry')
  assert(!w.flakes||!w.rain)
  if(w.snow)snow++
  else warm++
  if(w.rain>.16)wet++
  else if(w.rain===0)dry++
 }
}
assert(wet&&snow&&warm&&dry)
console.log('Weather samples',{snow,warm,wet,dry})
const pressure=windAt([2,.9,.8,.6],{x:3,z:4},1,{})
const quiet=windAt([2,.9,.8,.6],{x:3,z:4},.06,{})
assert(pressure.power>0&&abs(pressure.power*.06-quiet.power)<1e-9)

// Both ridge directions, on both slopes, with exactly one hole in
// one ninth of one atlas pixel. A pane seals the hole after a repair.
for(const alongX of [true,false])for(const flip of [-1,1]){
 const h=.8*flip
 const f={at:[2,3,4],u:alongX?[1,0,0]:[0,0,1],v:alongX?[0,.6,h]:[h,.6,0],len:1,up:1}
 const q={f,w:DOTS,h:DOTS,lies:new Map(),pic:{bits:new Uint16Array(DOTS*DOTS).fill(511)}}
 const u=(14+.5)/(3*DOTS),v=(19+.5)/(3*DOTS)
 const point=(u,v)=>alongX?[2+u,4+v*h]:[2+v*h,4+u]
 const [x,z]=point(u,v)
 const top=()=>rainTop([q],x,z)
 assert(abs(top()-3-.6*v)<1e-9)
 q.pic.bits[6*DOTS+4]&=~(1<<5)
 assert.equal(top(),-Infinity)
 assert(rainTop([q],...point(u-1/(3*DOTS),v))>3)
 q.pane={box:[u-.01,v-.01,u+.01,v+.01]}
 assert(top()>3+.6*v)
 assert.equal(rainTop([q],...point(-.005,v)),-Infinity)
}
console.log('Rain through an open joint on all four roof faces. Curb and pane seal it.')

// A covered garden, a missing tile and an open bed see the same storm.
const h=house(),g=h.game
h.tap('cover.0')
h.tap('row.4')
h.tap('row.5')
const coords=h.report().at
const covered=coords['row.2'],exposed=coords['row.5'],shed=coords['row.4']
assert(g.table.rainTop(covered[0],covered[2])>covered[1])
assert(g.table.rainTop(exposed[0],exposed[2])<exposed[1])
g.daylight={rainTop:(x,z)=>abs(x-shed[0])<.2&&abs(z-shed[2])<.2?shed[1]+2:-Infinity}
const storm={day:2,rain:.7,snow:0,flakes:0}
g.weather=()=>storm
h.frame()
const rows=()=>h.report().rows
assert(!rows()[2].wet&&rows()[5].wet&&!rows()[4].wet)
assert.equal(h.events.filter(a=>a.e==='watered').length,0,'no credit for an action we did not perform')
h.tap('cover.0');assert(rows()[2].wet)
g.daylight.rainTop=()=>-Infinity
h.frame();assert(rows()[4].wet)
const stock=h.report().rain
assert(stock)
const stored=h.save()
h.close()
const back=house(stored)
back.game.weather=()=>storm
back.frame()
assert(back.report().rows[2].wet&&back.report().rows[4].wet&&back.report().rows[5].wet)
assert.equal(back.report().rain,stock)
back.close()
console.log('Only uncovered rows drink. Stored water and rows survive return.')

// No browser or rasterizer. Inspect actual submitted instances in both
// budgets, including a second moving camera and a roof raised mid-shower.
for(const mobile of [false,true]){
 const eye={position:new T.Vector3(0,1.68,0)},other={position:new T.Vector3(17,1.68,0)}
 let sealed=false,sinceSeal=0
 const game={scene:new T.Scene(),camera:eye,daylight:{rainTop:(x,z)=>sealed||x<0?3.4:-Infinity},walk:{ways:{stand(x,y,z,up,out){out.y=.07;return out}}}}
 const sky=precipitation(game,mobile)
 assert(shelter(game,-.5,1,0)&&!shelter(game,1,1,0))
 const mesh=game.scene.children.at(-1),point=mesh.geometry.attributes.drift
 let hits=0,count=0
 function picture(){
  const r=sky.report()
  assert(r.used<=point.count)
  assert.equal(mesh.geometry.instanceCount,r.used)
  for(let i=0;i<r.used;i++){
   const x=point.getX(i),y=point.getY(i),z=point.getZ(i)
   assert(Number.isFinite(x+y+z)&&y>=.07-1e-6)
   // An impact that landed before the last slab keeps its existing
   // ripple for up to 180 ms. No falling water can follow it in.
   if(y<game.daylight.rainTop(x,z)-1e-4){
    assert.equal(mesh.geometry.attributes.drop.getW(i),-1,'falling water inside')
    assert(sealed&&sinceSeal<=.18,'new impact inside')
   }
  }
  hits+=r.splash;count+=r.used
 }
 for(let i=0;i<100;i++){
  if(i===50)game.tandem={camera:other}
  eye.position.z+=.036
  sky.tick(1/60,storm);picture()
 }
 assert(count>1500&&hits>0)
 sealed=true
 for(let i=0;i<20;i++){sinceSeal+=1/60;sky.tick(1/60,storm);picture()}
 for(let i=0;i<30;i++){sky.tick(1/60,{day:3,flakes:.9});picture()}
 assert(sky.report().flakes>0&&sky.report().drops===0)
 sky.tick(.01,{day:4});assert(!mesh.visible&&sky.report().used===0)
 sky.dispose();assert(!game.scene.children.length)
 console.log(mobile?'Phone':'Desktop',count,'samples,',hits,'wet impacts')
}
