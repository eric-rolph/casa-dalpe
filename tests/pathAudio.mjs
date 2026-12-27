// Run in a fresh Node process. Supply only local bytes to the existing
// loaders, and inspect the routing decisions without opening an audio device.
import assert from 'node:assert/strict'
import * as T from 'three'
import {recordings} from './pathRecordings.mjs'
import {make} from '../src/day/path.js'
import {voices} from '../src/day/pathVoice.js'
import {daily} from '../src/day/daily.js'
import {openStore} from '../src/store.js'
import {ground} from '../src/site.js'
import {surfaces} from '../src/surfaces.js'
import {startJourney} from '../src/journey.js'
import {audioStart,soundBus,soundReport,fieldReport,sound} from '../src/sound.js'

class Parameter {
 constructor(value=0){this.value=value}
 setValueAtTime(v){assert.ok(Number.isFinite(v));this.value=v;return this}
 setTargetAtTime(v,t,k){this.k=k;return this.setValueAtTime(v)}
 linearRampToValueAtTime(v){return this.setValueAtTime(v)}
 exponentialRampToValueAtTime(v){return this.setValueAtTime(v)}
 cancelScheduledValues(){return this}
}
class Wire extends EventTarget{
 constructor(context){
  super();this.context=context;this.links=[]
 }
 connect(to){this.links.push(to);return to}
 disconnect(){this.links.length=0}
 get next(){return this.links[0]}
}
class Source extends Wire{
 playbackRate=new Parameter(1)
 frequency=new Parameter()
 loop=false
 start(t=this.context.currentTime,from=0){
  assert.ok(!this.started);this.started=true
  this.at=t;this.from=from
  this.end=this.loop||!this.buffer?Infinity:t+(this.buffer.duration-from)/this.playbackRate.value
  this.context.all.push(this)
 }
 stop(t=this.context.currentTime){this.end=Math.min(t,this.end)}
 finish(){
  if(this.done)return
  this.done=true
  this.dispatchEvent(new Event('ended'));this.onended?.()
 }
}
class Graph {
 state='running'
 currentTime=0
 sampleRate=24000
 all=[]
 destination=new Wire(this)
 createDynamicsCompressor(){return Object.assign(new Wire(this),{threshold:new Parameter(),ratio:new Parameter()})}
 createConvolver(){return new Wire(this)}
 createBufferSource(){return new Source(this)}
 createOscillator(){return new Source(this)}
 createGain(){return Object.assign(new Wire(this),{gain:new Parameter(1)})}
 createStereoPanner(){return Object.assign(new Wire(this),{pan:new Parameter()})}
 createBiquadFilter(){return Object.assign(new Wire(this),{frequency:new Parameter(),Q:new Parameter(),gain:new Parameter()})}
 createBuffer(ch,n,sampleRate){
  const arrays=Array.from({length:ch},()=>new Float32Array(n))
  return {sampleRate,duration:n/sampleRate,getChannelData:k=>arrays[k],copyToChannel:(x,k)=>arrays[k].set(x)}
 }
 async decodeAudioData(input){
  const take=[...recordings.values()].find(r=>r.bytes.equals(Buffer.from(input)))
  assert.ok(take,'Only bundled recordings should be requested')
  // The shape is enough for graph tests. Signal measurements are separate.
  const test=new Float32Array(500).fill(.15)
  return {label:take.name,duration:take.duration,sampleRate:take.rate,getChannelData:()=>test}
 }
 advance(t){
  assert.ok(t>=this.currentTime)
  this.currentTime=t
  for(const s of this.all)if(s.end<=t)s.finish()
 }
 running(){return this.all.filter(s=>!s.done)}
}

const requests=[],doc=new EventTarget()
let seed=5830
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
const {make:place,ear}=await import('../src/day/place-sound.js')
Object.assign(globalThis,{window:globalThis,AudioContext:Graph,document:doc,fetch:async path=>{
 assert.ok(path.startsWith('./assets/'))
 const name=path.slice(9),r=recordings.get(name)
 assert.ok(r,name);requests.push(name)
 return {ok:true,arrayBuffer:async()=>Uint8Array.from(r.bytes).buffer}
}})
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve()}
const store=openStore({box:null}),camera=new T.PerspectiveCamera()
const ways=surfaces({},store.plan),walk={ways,data:{}}
const game={scene:new T.Scene(),camera,walk,store,daily:daily(store),hands:{active:true},journey:startJourney(),sound}
function stand(x,z,y=ground(x,z),yaw=0){
 Object.assign(walk.data,{x,y,z,room:ways.room(x,y,z)})
 camera.position.set(x,y+1.635,z);camera.rotation.y=yaw;camera.updateMatrixWorld(true)
}
stand(-6,4)
audioStart(false)
const dry=soundBus(),ac=dry.context,level=dry.next.next.gain
await flush()
assert.deepEqual(fieldReport().errors,[]);assert.deepEqual(soundReport().errors,[])
assert.equal(fieldReport().loaded,13);assert.equal(soundReport().loaded,10)
assert.equal(requests.length,recordings.size)
const models=ac.running().filter(s=>s.loop&&s.buffer)
assert.equal(models.length,6)
const silent=()=>models.every(s=>s.next.next.next.gain.value===0)
assert.ok(silent())
const density={density:.02},land=place(game,density)
land.tick();await flush()
const winds=ac.running().filter(s=>s.loop&&!models.includes(s))
assert.equal(winds.length,3)
const outside=winds[0].next.next.next.next
assert.equal(outside.type,'lowpass');assert.equal(outside.next.next,dry)
function area(t,indoor=false){
 ac.advance(t);land.tick()
 assert.equal(!!walk.data.room,indoor)
 assert.equal(outside.frequency.value,indoor?950:18000)
 assert.equal(outside.next.gain.value,indoor?.34:.72)
 assert.equal(outside.frequency.k,.12)
}
area(.1)
assert.ok(winds.every(s=>s.next.next.gain.value>0))
const stream=ac.running().find(s=>s.buffer?.label==='alpe-spring.mp3')
assert.ok(stream&&!stream.loop)
const far=stream.next.next.gain.value
stand(-16,8);area(.2);assert.ok(stream.next.next.gain.value>far)
const pan=stream.next.next.next.next.pan.value
stand(-16,8,ground(-16,8),Math.PI);area(.3)
assert.ok(pan*stream.next.next.next.next.pan.value<0)
for(const [x,z,y,name] of [[.56,-1.55,0,'S.hill'],[-3.26,-3.75,-.75,'F.up'],[1,-1.5,-2.35,'S.deep'],[-4,-3.8,-2.8,'F.down']]){
 stand(x,z,y);area(ac.currentTime+.12,true);assert.equal(walk.data.room,name)
 stand(-1,z,0);area(ac.currentTime+.12)
}
doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(level.value,0)
doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(level.value,1)
audioStart(true);assert.equal(level.value,0)
audioStart(false);assert.equal(level.value,1)
assert.ok(ear(-17,8,0,[-18,9],7.5,{}).cut<ear(-17,8,Math.PI,[-18,9],7.5,{}).cut)

// Seasonal contact with exactly the same turf. Water takes priority over
// snow. Explicit snow depth checks the selector, independent of the land.
let foot=0
for(const [x,z,m,depth,expected] of [[-20.5,13.6,10,0,'leaves'],[-20.5,13.6,7,0,'grass'],[-20.5,13.6,1,.05,'snow'],
 [-18,9,1,.08,'water'],[9,26,10,0,'trail']]){
 const surface=ways.sole({surface:'turf'},x,z,m,depth)
 assert.equal(surface,expected)
 ac.advance(ac.currentTime+.8)
 sound(surface==='leaves'||surface==='snow'?surface:'step',.62,{surface,foot:++foot,speed:1.3,depth})
 assert.equal(soundReport().history.at(-1)[0],'walk-'+expected)
}
for(const [kind,take] of [['root',/^grit[23]?$/],['leaves',/^leaves$/],['pluck',/^leaves$/]]){
 ac.advance(ac.currentTime+.8);sound(kind,.51)
 assert.match(soundReport().history.at(-1)[0],take)
}
const run=(span,label)=>{
 const prior=ac.currentTime
 let spring=0
 for(let i=1;i<=span*4;i++){
  ac.advance(prior+i*.25);land.tick()
  const active=ac.running()
  const water=active.filter(s=>s.buffer?.label==='alpe-spring.mp3')
  assert.ok(water.length<=2&&water.every(w=>!w.loop))
  spring=Math.max(water.length,spring)
  assert.ok(active.filter(s=>s.loop&&s.buffer&&s.end===Infinity).length===9)
  assert.ok(active.filter(s=>s.loop&&s.end<Infinity&&s.buffer?.duration===7).length<=1)
  assert.ok(active.every(s=>!(s.loop&&s.buffer?.label)))
 }
 const events=land.events.filter(([,t])=>t>prior).map(([k])=>k)
 assert.ok(silent());assert.equal(spring,2)
 assert.deepEqual(fieldReport().active,[]);assert.deepEqual(soundReport().beds,{})
 console.log(label,events.join(' '))
 return events
}
stand(-16,8)
const daylight=run(105,'Fog in October')
assert.ok(daylight.includes('jay')&&daylight.includes('bells')&&daylight.includes('tractor'))
assert.ok(daylight.some(k=>k.startsWith('robin'))&&!daylight.includes('owl'))
for(let i=0;i<4;i++)game.journey.tick(1,{rest:1})
assert.equal(game.journey.now.at,4)
stand(-23,9)
const dark=run(97,'Night in October')
assert.ok(dark.length&&dark.every(k=>k==='owl'))
game.journey.drive();game.journey.night()
assert.equal(game.journey.now.season,'winter')
density.density=.004
const winter=run(104,'January morning')
assert.ok(!winter.includes('owl'))
assert.equal(new Set(requests).size,recordings.size)
console.log('Read requests',requests.length,'including',requests.length-recordings.size,'repeated bank reads')
land.dispose()
ac.advance(ac.currentTime+45)
assert.equal(ac.running().filter(s=>s.loop&&s.buffer).length,6)
assert.ok(silent())

// The real perch positions choose the caller. A nearby bird yields to an
// existing landscape phrase. Once it starts, no second phrase can join.
async function encounter(season,day,x,z,name){
 game.journey=startJourney({kept:{season,day,nights:2,light:1,goal:1}})
 stand(x,z)
 const part=make(game,store.plan)
 await flush();assert.equal(game.path.report().singing,null)
 const existing=ac.createBufferSource()
 assert.equal(game.path.fieldCall('robin2',existing),true)
 const step=async()=>{part.tick(.04);await flush()}
 stand(...(name==='robin'?[-7.3,4]:[11,7.4]))
 await step()
 assert.equal(game.path.report().fieldCalls,1)
 assert.equal(game.path.report().singing,null)
 existing.finish()
 ac.state='suspended';await step();ac.state='running'
 assert.equal(game.path.report().singing,null)
 doc.hidden=true;await step();doc.hidden=false
 assert.equal(game.path.report().singing,null)
 const before=ac.all.length
 await step()
 assert.equal(game.path.report().singing,name)
 assert.equal(ac.all.length-before,1)
 const s=ac.all.at(-1),cut=s.next,pan=cut.next,gain=pan.next.gain
 assert.equal(s.buffer.label,'valle-'+name+'-1.mp3')
 assert.equal(s.loop,false);assert.equal(pan.next.next,dry)
 assert.ok(gain.value>0&&gain.value<.16&&cut.frequency.value>3500)
 assert.equal(game.path.fieldCall('jay0',new EventTarget()),false)
 assert.equal(game.path.fieldCall('robin1',new EventTarget()),false)
 assert.equal(game.path.fieldCall('spring',new EventTarget()),true)
 assert.equal(game.path.fieldCall('owl',new EventTarget()),true)
 const side=pan.pan.value,loud=gain.value
 camera.rotation.y=Math.PI;camera.updateMatrixWorld(true);await step()
 assert.ok(side*pan.pan.value<0)
 walk.data.room='S.hill';await step()
 assert.equal(cut.frequency.value,950);assert.ok(gain.value<loud*.5)
 walk.data.room='';await step()
 const bird=game.path.report().birds.find(b=>b.species===name)
 if(season===0){
  stand(bird.at[0]+.55,bird.at[2]);await step()
  assert.equal(game.path.report().singing,null)
  assert.ok(s.end-ac.currentTime<.061)
 }else if(season===2){
  game.journey.tick(1,{rest:1});game.journey.tick(.61,{rest:1})
  assert.equal(game.path.report().singing,name);await step();assert.equal(game.path.report().singing,null)
 }
 ac.advance(ac.currentTime+4);await step()
 assert.ok(s.done&&!s.links.length&&!cut.links.length&&!pan.links.length)
 assert.equal(game.path.report().lastDay,day)
 assert.equal(game.path.report().singing,null)
 assert.equal(JSON.parse(store.text()).books.path.called,day)
 stand(...(name==='robin'?[-7.3,4]:[11,7.4]));part.dispose()
 const reload=make(game,store.plan)
 await flush();assert.equal(game.path.report().singing,null)
 reload.dispose()
}
for(const [i,s] of ['robin','robin','blackbird','blackbird'].entries())await encounter(i,i*12+1,1,1,s)

// A codec can finish after a bird is gone, or after the whole part was
// released. Never spend the day's call on an abandoned decode.
stand(0,0)
const bird={mesh:new T.Mesh(),species:'robin'}
bird.mesh.position.copy(camera.position);bird.mesh.position.x+=5
const book={},alt=new Graph(),out=alt.createGain()
let release
alt.decodeAudioData=()=>new Promise(ok=>{release=ok})
const voice=voices(game,book,()=>out),now=game.journey.now
voice.tick(bird,now);voice.tick(null,now)
release(alt.createBuffer(1,100,24000));await flush()
assert.equal(alt.all.length,0);assert.ok(!book.called)
voice.tick(bird,now);await flush()
assert.equal(alt.all.length,1);assert.equal(voice.note(bird),0)
voice.hush();voice.dispose()
assert.ok(!alt.all[0].links.length)
const pending=voices(game,{},()=>out)
pending.tick(bird,now);pending.dispose()
release(alt.createBuffer(1,100,24000));await flush()
assert.equal(alt.all.length,1)
alt.decodeAudioData=async()=>{throw Error('No decoder')}
const missing=voices(game,{},()=>out)
missing.tick(bird,now);await flush()
assert.equal(missing.report().lastDay,0)
missing.dispose()
assert.equal(game.scene.children.length,0)
console.log('Path audio OK. Seasonal callers, one-shot policy, phase, room, bearing, footfalls, release and interruptions.')

// Deliberately enter during a distant phrase. This measures the difference
// with and without the optional handoff. --paired requires the integrated case.
game.journey=startJourney({kept:{day:112}})
stand(2,1)
const patch=make(game,store.plan),wood=place(game,{density:.025})
wood.tick();await flush()
for(let i=0;i<250&&!wood.events.some(([k])=>k.startsWith('robin'));i++){
 ac.advance(ac.currentTime+.11);wood.tick()
}
assert.ok(wood.events.some(([k])=>k.startsWith('robin')))
const paired=game.path.report().fieldCalls>0
stand(-7.3,4);patch.tick(.025);await flush()
const collision=game.path.report().singing==='robin'
if(paired)assert.ok(!collision)
console.log('Landscape handoff',paired?'connected':'absent','overlap on entry during a distant robin',collision)
if(process.argv.includes('--paired'))assert.ok(paired&&!collision)
ac.advance(ac.currentTime+5);patch.tick(.025);await flush()
if(paired)assert.equal(game.path.report().singing,'robin')
wood.dispose();patch.dispose()
assert.equal(game.scene.children.length,0)

// Coffee may burn within earshot. The two filters must share one source,
// then let it go. The existing gas voice owns that lifecycle.
const {gasVoice}=await import('../src/day/coffeeSound.js')
const gas=gasVoice()
ac.advance(ac.currentTime+40)
const loops=()=>ac.running().filter(s=>s.loop&&s.buffer)
assert.equal(loops().length,6)
gas.move(.1,1,-.2,false)
const flame=loops().at(-1)
assert.equal(flame.links.length,2)
assert.equal(flame.next.next.gain.value,0)
for(let i=0;i<60;i++){ac.advance(ac.currentTime+.1);gas.move(.1,.6,.45,true)}
assert.equal(loops().length,7)
assert.ok(flame.next.next.gain.value>0)
for(let i=0;i<23;i++){ac.advance(ac.currentTime+.1);gas.move(.1,0,0,false)}
assert.ok(flame.done)
assert.equal(loops().length,6)
gas.stop()
console.log('Gas OK. One hiss and roar source released on shutoff.')

// The arrival kit can be unpacked one piece at a time. Test on the
// same graph as the recordings, including the journey's mute control.
{
 const {kitStep,kitSound,closeGrip}=await import('../src/knock.js')
 const {audioEvents}=await import('../src/sound.js')
 const crate={id:'coffee crate',carried:true,material:'wood',size:.44},hands=new Map()
 hands.held=crate
 const on=thing=>({peg:{seat:{host:{thing}}}}),board=on(crate),ring=on(crate)
 const step=()=>kitStep(hands,1,1.94,0)
 const count=()=>ac.all.length
 const empty=count()
 step()
 assert.equal(count(),empty)
 hands.set('coffee cup 1',on(board))
 hands.set('moka jug',on(on(ring)))
 crate.fetch={}
 step()
 crate.fetch=null
 kitStep(hands,1,.04,0)
 assert.equal(count(),empty)
 step()
 assert.ok(count()>empty)
 assert.equal(audioEvents().at(-1)[0],'kit:full')
 board.peg=null
 step()
 assert.equal(audioEvents().at(-1)[0],'kit:pot')
 board.peg=on(crate).peg;ring.peg=null
 kitSound(crate,hands,.8)
 assert.equal(audioEvents().at(-1)[0],'kit:cup')
 audioStart(true)
 const silent=count()
 step()
 assert.equal(count(),silent)
 audioStart(false)
 const calls=[]
 for(const t of [crate,{sort:'keepsake',material:'iron',size:.12}])closeGrip(t,hands,0,key=>calls.push(key))
 assert.deepEqual(calls,['strain','cloth'])
 ac.advance(ac.currentTime+1)
 console.log('Arrival OK. Closed grip, nested seats, empty crate, quiet steps and mute.')
}
