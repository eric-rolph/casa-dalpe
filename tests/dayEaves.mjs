// No device, assets, rendering or wall clock. The only clock belongs to
// the fake bus below. Run in a fresh process with node tests/dayEaves.mjs.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {getEventListeners} from 'node:events'
import {audioStart,soundBus} from '../src/sound.js'
import {ground,wallHead} from '../src/site.js'
import {found} from '../src/foundState.js'
import {BASIN,step} from '../src/day/meadow.js'

const {abs,min,max,hypot}=Math
const near=(x,y,d=1e-7)=>assert.ok(abs(x-y)<d,x+' vs '+y)
class Control {
 constructor(value=0){this.value=value;this.events=[]}
 setValueAtTime(n,t){assert.ok(Number.isFinite(n)&&Number.isFinite(t));this.events.push([t,n]);this.value=n;return this}
 setTargetAtTime(n,t,s){assert.ok(s>0);this.s=s;return this.setValueAtTime(n,t)}
 linearRampToValueAtTime(n,t){return this.setValueAtTime(n,t)}
 exponentialRampToValueAtTime(n,t){return this.setValueAtTime(n,t)}
 cancelScheduledValues(){}
}
class Node extends EventTarget{
 constructor(context,type){super();this.context=context;this.type=type;this.links=[];context.nodes.push(this)}
 connect(n){assert.ok(n);this.links.push(n);return n}
 disconnect(){this.links.length=0}
 get next(){return this.links[0]}
}
class Source extends Node{
 playbackRate=new Control(1)
 frequency=new Control()
 loop=false
 start(time=this.context.currentTime,offset=0){
  assert.ok(!this.started&&time>=0&&offset>=0)
  this.started=true;this.at=time;this.from=offset
  this.end=this.loop||!this.buffer?Infinity:time+(this.buffer.duration-offset)/this.playbackRate.value
  assert.ok(this.end>=time)
  this.context.playing.add(this);this.context.all.push(this)
 }
 stop(t=this.context.currentTime){assert.ok(this.started);this.end=min(t,this.end)}
}
let contexts=0
class Bus extends EventTarget{
 constructor(){
  super();contexts++;this.nodes=[];this.playing=new Set();this.all=[];this.buffers=[]
  this.destination=new Node(this,'end');this.state='running';this.currentTime=0;this.sampleRate=24000
 }
 createDynamicsCompressor(){return Object.assign(new Node(this,'compressor'),{threshold:new Control(),ratio:new Control()})}
 createConvolver(){return new Node(this,'reverb')}
 createGain(){return Object.assign(new Node(this,'gain'),{gain:new Control(1)})}
 createStereoPanner(){return Object.assign(new Node(this,'pan'),{pan:new Control()})}
 createOscillator(){return new Source(this,'osc')}
 createBufferSource(){return new Source(this,'buffer')}
 createBiquadFilter(){return Object.assign(new Node(this,'filter'),{frequency:new Control(),Q:new Control()})}
 createBuffer(channels,length,sampleRate){
  const data=Array.from({length:channels},()=>new Float32Array(length))
  const b={sampleRate,length,duration:length/sampleRate,numberOfChannels:channels,
   getChannelData:i=>data[i],copyToChannel:(x,i)=>data[i].set(x)}
  this.buffers.push(b);return b
 }
 async decodeAudioData(label){return {label,duration:80,getChannelData:()=>new Float32Array(16)}}
 advance(dt){
  this.currentTime+=dt
  for(const s of this.playing)if(s.end<=this.currentTime){
   this.playing.delete(s);s.dispatchEvent(new Event('ended'));s.onended?.()
  }
 }
}

// Everything requested by the old game-owned loaders stays in memory.
const doc=new EventTarget(),requests=[]
Object.assign(globalThis,{AudioContext:Bus,window:globalThis,document:doc,fetch:async label=>{
 requests.push(label)
 return {ok:true,arrayBuffer:async()=>label}
}})
let seed=1947
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
const {make,RATE}=await import('../src/day/place-sound.js')
const flush=async()=>{for(let i=0;i<14;i++)await Promise.resolve()}
const p={x:0,y:0,z:0},camera={position:p,rotation:{y:0}},walk={data:{room:''}}
const now={day:1,month:10,season:'autumn',at:0}
const game={camera,walk,journey:{now},store:{plan:found}}
function stand(x,z,y=ground(x,z),id='',yaw=0){
 Object.assign(p,{x,z,y:y+1.635});camera.rotation.y=yaw;walk.data.room=id
}
stand(22,41)
const part=make(game,{density:.024})
part.tick()
assert.equal(contexts,0,'no audio before the household starts it')
audioStart(false)
const bus=soundBus(),ac=bus.context,base=ac.buffers.length,first=ac.nodes.length
const level=bus.next.next.gain,master=bus.next
// Thirteen wildlife recordings and ten Foley banks load before the house.
const originalRequests=23
assert.equal(requests.length,originalRequests)
part.tick();await flush()
const listeners=()=>[getEventListeners(doc,'visibilitychange').length,getEventListeners(ac,'statechange').length]
const dryListeners=listeners()
const winds=[...ac.playing].filter(s=>s.loop).slice(6)
assert.equal(winds.length,3)
assert.equal(ac.buffers.length-base,19,'dry bank must be unchanged')
const field=winds[0].next.next.next.next
assert.equal(field.next.next,bus)
const go=(dt=.1)=>{ac.advance(dt);part.tick()}
const advance=(n,dt=.1)=>{for(let i=0;i<n;i++)go(dt)}
function listen(id,a,b){
 near(field.frequency.value,a);near(field.next.gain.value,b)
 assert.equal(field.frequency.s,.12)
 assert.equal(walk.data.room,id)
}
go();listen('',18000,.72)
stand(-3.26,-3.75,-.75,'F.up');go();listen('F.up',950,.34)
stand(22,41);advance(450)
const calls=part.events.map(e=>e[0])
for(const k of ['jay','bells','tractor'])assert.ok(calls.includes(k))
assert.ok(calls.some(k=>k.startsWith('robin'))&&!calls.includes('owl'))
assert.deepEqual(requests.slice(originalRequests).map(p=>p.split('/').at(-1)),[
 'alpe-spring.mp3','alpe-pasture.mp3','valle-robin-1.mp3','valle-robin-2.mp3',
 'valle-greatTit-1.mp3','valle-greatTit-2.mp3','valle-owl-1.mp3','valle-buzzard-1.mp3'])
console.log('dry October',part.events.map(e=>e.join('@')).join(' '))
now.at=4
const dusk=ac.currentTime
advance(370)
const night=part.events.filter(e=>e[1]>dusk)
assert.ok(night.length&&night.every(e=>e[0]==='owl'))
now.at=0
const dryCount=ac.buffers.length,dryLoops=()=>[...ac.playing].filter(s=>s.loop&&s.end===Infinity).length
assert.equal(dryLoops(),9)
assert.equal(dryCount,base+19)

// Use the house dimensions and doorway from the plan. The gap below
// is a test mask. Replace it with glass or slate without restarting sound.
const w={month:10,season:'autumn',wet:.8,rain:0,snow:0,flakes:0,whiteout:0}
game.weather=()=>w
const F=found.faggio,S=found.sole,door=F.open['F.pass.door']
const aperture={id:'F.pass.door',axis:0,kind:'old',share:0,out:F.box[2],in:F.box[2]-F.wall,
 at:door.at,hu:door.size[0]/2,y:door.sill+door.size[1]/2,hv:door.size[1]/2}
const rooms=[{home:'faggio',name:'up',up:true,box:F.rooms.up.box,openings:[aperture]},
 {home:'faggio',name:'down',up:false,box:F.rooms.down.box,openings:[]}]
const skyLight=F.open['F.sky.hill'],[sx,sz]=skyLight.at
const halfX=skyLight.size[0]/2,halfZ=skyLight.size[1]*Math.cos(F.pitch*Math.PI/180)/2
let probes=0,radius=0,gap=false,glass=false,cutSky=false
const top=(x,z)=>{
 probes++;radius=max(radius,hypot(p.x-x,p.z-z))
 if(x>F.box[0]-.25&&x<F.box[2]+.25&&z>F.box[1]-.2&&z<F.box[3]+.2){
  if(cutSky&&!glass&&abs(x-sx)<halfX&&abs(z-sz)<halfZ)return -Infinity
  if(gap&&abs(x+5.6)<.32&&abs(z+4.55)<.35&&!glass)return -Infinity
  return wallHead(F,x,z)
 }
 if(x>-.22&&x<S.box[2]+.22&&z>S.box[1]-.3&&z<1)return wallHead(S,x,z)
 return -Infinity
}
game.daylight={rooms:()=>rooms,rainTop:top}
stand(20,18)
const read=()=>part.report()
const wind=()=>winds.map(s=>s.next.next.gain.value)
const check=()=>{
 const before=probes,count=ac.buffers.length
 go()
 assert.ok(ac.buffers.length-count<=1)
 const out=read()
 assert.equal(out.probes,probes-before)
 assert.ok(out.probes<=17&&radius<=2.151)
 assert.ok(out.cut<=18000&&out.cut>0&&out.level<=.72&&out.level>=0)
 near(field.next.gain.value,out.level);near(field.frequency.value,out.cut)
 for(const lane of Object.values(out.sites)){
  assert.ok(lane.live<=2&&lane.pan>=-1&&lane.pan<=1)
  assert.ok(lane.gain>=0&&lane.gain<=.0451&&lane.cut>0&&lane.cut<=12000)
 }
 return out
}
check()
assert.equal(ac.buffers.length,dryCount);assert.equal(probes,0)
assert.deepEqual(read().sites,{})
assert.deepEqual(listeners(),dryListeners)
const beforeWind=wind()
Object.assign(w,{season:'winter',month:1,snow:1,flakes:.7,whiteout:.3})
const snow=check(),afterWind=wind()
assert.ok(snow.hush>.9&&snow.level<.55&&snow.cut<8000)
assert.ok(afterWind[0]/beforeWind[0]>.8&&afterWind[2]/beforeWind[2]<.28)
assert.equal(ac.buffers.length,dryCount)
Object.assign(w,{season:'summer',month:7,wet:1,snow:0,flakes:0,whiteout:0,rain:1})
const fieldRain=check()
assert.equal(fieldRain.probes,17)
assert.deepEqual(listeners(),dryListeners.map(n=>n+1))
assert.ok(fieldRain.sky>.99&&fieldRain.sites.grass.gain>.02)
for(const m of ['slate','water','canopy','eaves'])assert.equal(fieldRain.sites[m].gain,0)
assert.equal(ac.buffers.length,dryCount+1)
const at=probes
for(let i=0;i<180;i++)part.tick()
assert.equal(probes,at,'same audio quantum must do no extra probing')
const wetBuffers=()=>ac.buffers.slice(dryCount)
const active=()=>[...ac.playing].filter(s=>wetBuffers().includes(s.buffer))
assert.equal(active().length,1)
const grass=active()[0],filter=grass.next.next
assert.equal(filter.type,'lowpass')
assert.equal(filter.next.next.next,bus)
near(filter.next.gain.value,fieldRain.sites.grass.gain)
near(filter.frequency.value,fieldRain.sites.grass.cut)
assert.ok(filter.frequency.s>0&&filter.next.gain.s>0)
assert.ok(!grass.loop&&Number.isFinite(grass.end))
w.rain=.06
const drizzle=check()
assert.ok(drizzle.sites.grass.gain<fieldRain.sites.grass.gain*.30)
w.rain=1
// Stand next to the first birch, turn away from its crown, then
// follow the rain down to a hollow, the spring outfall and running water.
stand(19.05,35.75)
let a=check();advance(2)
assert.ok(a.sites.canopy.gain>.018&&a.sites.canopy.pan>.42)
camera.rotation.y=Math.PI
let b=check()
assert.ok(b.sites.canopy.pan<-.42)
w.month=11.8;assert.ok(check().sites.canopy.gain<a.sites.canopy.gain*.4)
w.month=7
const [px,pz,u,v]=step(BASIN)
stand(px-v*.03,pz+u*.03)
assert.ok(check().sites.water.gain>.012)
stand(-16.276,12.248)
assert.ok(check().sites.water.gain>.021)
stand(-16.85,6)
a=check()
assert.ok(a.sites.water.gain>.016&&a.sites.water.pan<-.40)
camera.rotation.y=Math.PI
assert.ok(check().sites.water.pan>.40)

// The bench overhang is outdoors. Standing on it from above must not
// put a roof over the ears. Step past the drip to reverse its bearing.
stand(2.25,.31)
const arrival=check()
assert.equal(Number(arrival.sites.slate.live>0)+Number(arrival.sites.eaves.live>0),1)
const bench=check()
assert.ok(bench.sky<.09&&bench.sites.slate.gain>.016&&bench.sites.eaves.gain>.008)
assert.ok(bench.sites.grass.gain<fieldRain.sites.grass.gain*.30)
advance(3)
stand(2.25,.31,wallHead(S,2.25,.31))
assert.ok(check().sky>.95)
stand(4.95,-3.55)
a=check()
camera.rotation.y=Math.PI;b=check()
assert.ok(a.sites.slate.pan<-.42&&b.sites.slate.pan>.42)
assert.ok(a.sites.eaves.pan<-.42&&b.sites.eaves.pan>.42)
w.wet=0;near(check().sites.eaves.gain,b.sites.eaves.gain*.61);w.wet=1
stand(-3.34,-3.75,-.75,'F.up')
const closed=check()
aperture.share=1
const open=check()
assert.ok(open.opening>.8&&open.cut>closed.cut*8&&open.sites.grass.gain>closed.sites.grass.gain*6)
assert.ok(open.sites.grass.pan>.28&&open.level>closed.level)
w.rain=.002
const trace=check()
assert.ok(trace.cut<1000&&trace.level<.35,'a trace of rain must not abruptly change the room')
w.rain=1
aperture.kind='pane';aperture.share=.8
assert.ok(check().opening<.07,'light through a pane is not an open window')
aperture.kind='old';aperture.share=1;aperture.next='view'
assert.equal(check().opening,0,'avoid double counting interior doors')
aperture.next=null;aperture.filled=true
assert.equal(check().opening,0)
aperture.filled=false
stand(-6.91,-4.6,-.75,'F.up')
const back=check()
assert.ok(back.cut<2800&&back.level<.40&&back.sites.slate.gain>0)
stand(-5.6,-4.55,-.75,'F.up')
aperture.share=0
const soundRoof=check()
gap=true
const broken=check()
assert.ok(broken.sky>.74&&broken.cut>soundRoof.cut*5&&broken.sites.eaves.gain>.012)
stand(-5.6,-4.55,-2.8,'F.down')
const cellar=check()
assert.equal(cellar.sky,0);assert.ok(cellar.sites.slate.gain<soundRoof.sites.slate.gain*.5)
stand(-5.6,-4.55,-.75,'F.up')
glass=true
near(check().sky,soundRoof.sky)
glass=false
const crossing=[]
for(let i=0;i<=20;i++){
 stand(-6.6+.1*i,-4.55,-.75,'F.up')
 crossing.push(check().sky)
}
assert.ok(crossing[0]<.01&&crossing[10]>.75&&crossing.at(-1)<.01&&new Set(crossing).size>=4)
gap=false
assert.equal(check().sky,0,'roof patch must take effect without rebuilding audio')
// Project the uphill light onto the floor. Test the acoustic distinction
// between a cut before glazing, glass in place and the original closed roof.
stand(sx,sz,F.floors[1],'F.up')
const covered=check()
cutSky=true
const exposed=check()
assert.ok(exposed.sky>.75&&exposed.cut>covered.cut*5)
assert.ok(exposed.sites.eaves.gain>covered.sites.eaves.gain+.009)
glass=true
const glazed=check()
near(glazed.sky,covered.sky);near(glazed.cut,covered.cut)
near(glazed.sites.slate.gain,covered.sites.slate.gain)
cutSky=glass=false
console.log('exposure and cut',...[fieldRain,bench,closed,open,back,broken,cellar].map(q=>q.sky.toFixed(2)+'/'+Math.round(q.cut)))

// The local banks are finite, non-repeating windows. Check actual samples,
// including both sides of the change in density, without producing audio.
function measure(x,from=0,to=x.length){
 let sum=0,ss=0,ds=0,peak=0
 for(let i=from;i<to;i++){
  const v=x[i]
  assert.ok(Number.isFinite(v))
  sum+=v;ss+=v*v;ds+=(v-(i===from?0:x[i-1]))**2;peak=max(peak,abs(v))
 }
 const n=to-from
 return {rms:Math.sqrt(ss/n),peak,mean:sum/n,brightness:Math.sqrt(ds/ss)}
}
const banks=wetBuffers(),hashes=new Set()
assert.equal(banks.length,5)
const bytes=banks.reduce((n,b)=>n+b.getChannelData(0).byteLength,0)
assert.ok(bytes<=1500000)
const metrics=banks.map(b=>{
 assert.equal(b.sampleRate,RATE);assert.equal(b.numberOfChannels,1)
 const x=b.getChannelData(0),split=Math.floor(1.28*RATE)
 const light=measure(x,0,split),strong=measure(x,split)
 assert.ok(light.rms>.012&&strong.rms>light.rms&&strong.rms<.1)
 assert.ok(light.peak<.44&&strong.peak<.561)
 assert.ok(abs(light.mean)<.0001&&abs(strong.mean)<.0001)
 for(const j of [0,split-1,split,x.length-1])near(x[j],0)
 hashes.add(createHash('sha256').update(x).digest('hex'))
 return measure(x)
})
assert.equal(hashes.size,5)
// Compare the energy in adjacent-sample differences. Sharp grass,
// resonant water and the softer leaves occupy different parts of the band.
assert.ok(metrics[0].brightness>1.4&&metrics[1].brightness<1.1&&metrics[2].brightness<.5)
console.log('mono bytes',bytes,'peak',max(...metrics.map(q=>q.peak)).toFixed(3),
 'RMS',metrics.map(q=>q.rms.toFixed(3)).join(' '))

// Alternate edges of the roof, water, shade and open turf while intensity
// varies. Bound the field contribution even at simultaneous sample peaks.
let most=0,peak=0
const listened=new Set()
for(let i=0;i<330;i++){
 if(i%55===0){
  const [x,z]=[[20,18],[20.7,35.75],[-17.6,6],[-8.34,-1.8],[4.95,-3.55],[2.25,.31]][i/55]
  stand(x,z)
 }
 w.rain=.5+.49*Math.cos(.031*i)
 camera.rotation.y+=.12
 const r=check(),live=active()
 most=max(most,live.length)
 assert.equal(live.length,Object.values(r.sites).reduce((n,s)=>n+s.live,0))
 assert.ok(live.length<=10)
 let bound=0
 for(const s of live){
  const env=s.next,lp=env.next,g=lp.next,pan=g.next
  assert.equal(pan.next,bus)
  assert.ok(abs(pan.pan.value)<=.84&&g.gain.value>=0&&lp.frequency.value>0)
  assert.ok(!s.loop&&s.end-s.at<.92&&s.from+(s.end-s.at)*s.playbackRate.value<=s.buffer.duration)
  assert.ok(s.at<=ac.currentTime+.111&&s.playbackRate.value>.83&&s.playbackRate.value<1.16)
  if(!listened.has(s)){
   listened.add(s)
   assert.deepEqual(env.gain.events.map(e=>e[1]),[0,1,1,0])
   near(env.gain.events[0][0],s.at);near(env.gain.events[3][0],s.end)
  }
  bound+=.561*g.gain.value
 }
 peak=max(peak,bound)
}
assert.ok(most>=4&&peak<.20)
assert.ok(listened.size>55&&listened.size<330)
assert.ok(new Set([...listened].map(s=>s.from.toFixed(4))).size>.95*listened.size)
assert.equal(ac.buffers.length,dryCount+5)
assert.equal(dryLoops(),9)
assert.equal(requests.length,originalRequests+8)
assert.equal(contexts,1)
assert.equal(bus.gain.value,1.39);assert.equal(level.value,1)
assert.equal(master.threshold.value,-13);assert.equal(master.ratio.value,5)
console.log('33 seconds, excerpts',listened.size,'most live',most,'sum of peak bounds',peak.toFixed(4))

w.rain=1
stand(-8.34,-1.8)
advance(5)
assert.ok(active().length)
const previous=ac.all.length
go(90)
assert.ok(ac.all.slice(previous).filter(s=>banks.includes(s.buffer)).length<=5,'no catch-up burst')
const hide=value=>{doc.hidden=value;doc.dispatchEvent(new Event('visibilitychange'));ac.advance(0)}
hide(true)
const hiddenAt=probes,stopped=ac.all.length
assert.equal(level.value,0)
assert.equal(active().length,0)
advance(20)
assert.equal(ac.all.length,stopped);assert.equal(probes,hiddenAt)
hide(false);advance(4)
assert.equal(level.value,1);assert.ok(active().length)
ac.state='suspended';ac.dispatchEvent(new Event('statechange'));ac.advance(0)
assert.equal(active().length,0)
advance(10);assert.equal(active().length,0)
ac.state='running';ac.dispatchEvent(new Event('statechange'));advance(3)
assert.ok(active().length)
audioStart(true);assert.equal(level.value,0)
audioStart(false);assert.equal(level.value,1);assert.equal(contexts,1)
w.whiteout=1;w.snow=1;w.flakes=1
const white=check()
assert.equal(white.rain,0);assert.equal(white.hush,1)
advance(12)
assert.equal(active().length,0)
assert.ok(Object.values(read().sites).every(s=>!s.gain&&!s.live))
Object.assign(w,{rain:0,wet:1,month:10,season:'autumn',snow:0,flakes:0,whiteout:0})
stand(20,18);check();listen('',18000,.72)
assert.deepEqual(wind(),beforeWind)
assert.equal(active().length,0,'wet ground alone must not start a shower')
game.daylight=undefined
w.rain=1;stand(-4,-4,-.75,'F.up')
assert.equal(check().sky,0)
stand(20,18)
assert.ok(check().sky>.99)
game.weather=undefined
advance(15);assert.equal(active().length,0)
game.weather=()=>w
advance(5);assert.ok(active().length)
assert.deepEqual(listeners(),dryListeners.map(n=>n+1))
part.dispose();part.dispose();go(0)
assert.deepEqual(listeners(),dryListeners)
assert.equal(active().length,0)
assert.equal(dryLoops(),6,'only the pre-existing engine loops remain')
assert.ok(ac.nodes.slice(first).every(n=>!n.links.length),'dangling landscape node')
const ended=ac.all.length
hide(true);hide(false);advance(12)
assert.equal(ac.all.length,ended);assert.equal(contexts,1);assert.equal(requests.length,originalRequests+8)
assert.equal(bus.next,master);assert.equal(level.value,1)
console.log('OK: field, shelter, materials, winter, budget, interruptions and disposal')
