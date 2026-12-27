import {art} from './art.js'
import * as T from 'three'
import {soundBus} from '../sound.js'
import {brook} from '../places.js'
import {eaves} from './eaves.js'
import {breeze,dice} from './skins.js'
import {trees} from './trees.js'

// What one hears out of doors, each from where it is: the wind in the dry
// grass, drops from the twigs in fog, the brook on the side of the wood, bells
// and now and then a tractor down in the valley, a jay, a robin, an owl at
// night. Nothing comes back after a fixed time. Recordings are played in pieces
// of ever other length, and what there is no recording of is worked out here.
const {abs,atan2,cos,exp,hypot,max,min,PI,random,sin,tanh}=Math,{clamp,smoothstep}=T.MathUtils
export const RATE=24000
const between=(a,b)=>a+random()*(b-a)

// ── Worked out ───────────────────────────────────────────────────────
// A filter that lets one height of tone through, for a list of numbers.
function band(x,f,q){let a=0,b=0;const out=new Float32Array(x.length);for(let i=0;i<x.length;i++){const w=2*sin(PI*min(.24,(typeof f==='function'?f(i/x.length):f)/RATE)),h=x[i]-a-b/q;b+=w*h;a+=w*b;out[i]=b}return out}
const level=(x,top)=>{let m=1e-9;for(const v of x)m=max(m,abs(v));for(let i=0;i<x.length;i++)x[i]*=top/m;return x}
// A jay: a hoarse screech, two or three times, each like cloth being torn.
export function jay(seed){
 const r=dice(seed),n=2+(r()<.45?1:0),out=new Float32Array(RATE*(.2+n*.56)|0);let at=.03
 for(let k=0;k<n;k++){
  const long=.27+.13*r(),m=long*RATE|0,raw=new Float32Array(m),beat=58+16*r();let turn=0
  for(let i=0;i<m;i++){const t=i/m;turn+=(beat*(1.12-.25*t)+4*sin(t*31))/RATE;const s=turn%1;raw[i]=(r()*2-1)*(.18+.82*exp(-s*5.5))+.5*(exp(-s*26)-.04)}
  const a=band(raw,t=>2050-520*t,5),b=band(raw,t=>3350-700*t,6),c=band(raw,1250,4),o=at*RATE|0
  for(let i=0;i<m;i++){const t=i/m;out[o+i]+=tanh((a[i]+.75*b[i]+.3*c[i])*1.6)*min(1,t*22)*(1-t)**.55}
  at+=long+.09+.09*r()
 }
 return level(out,.8)
}
// A small tractor two fields further down: three beats to a turn, never quite
// even, and all of it dull, because the fog keeps the high tones.
export function tractor(seed){
 const r=dice(seed),n=RATE*7,x=new Float32Array(n);let t=0,k=0
 while(t<n){const hit=[1,.78,.9][k++%3]*(.82+.36*r()),f=62+9*r(),m=RATE*.075|0;for(let i=0;i<m;i++){const s=i/RATE;x[(t+i|0)%n]+=hit*(sin(2*PI*f*s)*exp(-s*44)+.28*(r()*2-1)*exp(-s*90))}t+=RATE/27.4*(1+.045*(r()-.5))}
 let a=0,b=0;for(let j=0;j<2;j++)for(let i=0;i<n;i++){a+=(x[i]-a)*.09;b+=(a-b)*.09;if(j)x[i]=b}
 let mid=0;for(const v of x)mid+=v/n;for(let i=0;i<n;i++)x[i]-=mid
 return level(x,.8)
}
// A drop that falls on a leaf, on grass, or into water.
export function drop(kind,seed){
 const r=dice(seed),n=RATE*(kind===2?.16:.05)|0,x=new Float32Array(n),f=kind===2?620+500*r():kind?1500+900*r():2700+1900*r();let p=0
 for(let i=0;i<n;i++){const s=i/RATE;if(kind===2){p+=(f*(1+2.2*s*9*exp(-s*22)))/RATE;x[i]=sin(2*PI*p)*exp(-s*34)*min(1,s*900)}else x[i]=(sin(2*PI*f*s)*.6+(r()*2-1)*.7)*exp(-s*(kind?170:240))}
 return level(x,.7)
}
// Air: the noise itself, long enough that nobody hears it begin again.
export function air(seed,long){const r=dice(seed),n=RATE*long|0,x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=r()*2-1;return x}

// ── In the ear ───────────────────────────────────────────────────────
// How loud, from which side, how dull. Behind the head it is a little duller.
const heard={gain:0,pan:0,cut:0}
export function ear(x,z,yaw,at,reach,out=heard){
 const dx=at[0]-x,dz=at[1]-z,d=hypot(dx,dz),a=atan2(dx,-dz)+yaw,side=sin(a),back=max(0,-cos(a))
 out.gain=1/(1+(d/reach)**1.7);out.pan=clamp(side*min(1,d/2.5)*.85,-1,1);out.cut=(700+15000/(1+d/26))*(1-.35*back);return out
}
const FILES={spring:'alpe-spring',pasture:'alpe-pasture',robin1:'valle-robin-1',robin2:'valle-robin-2',tit1:'valle-greatTit-1',tit2:'valle-greatTit-2',owl:'valle-owl-1',buzzard:'valle-buzzard-1'}
const VALLEY=[70,-120],FIELD=[96,-70]

export function make(game,sky){
 const {camera,journey}=game,{near,birch}=trees(),stand=[...near,...birch].map(t=>[t[0],t[1]]),bank={},events=[],by=[0,0]
 let ac,shut,wind,weather,over=false,check=0,next=null
 const buffer=x=>{const b=ac.createBuffer(1,x.length,RATE);b.copyToChannel(x,0);return b}
 const note=k=>{events.push([k,+ac.currentTime.toFixed(2)]);if(events.length>48)events.shift()}
 function begin(out){
  ac=out.context;shut=ac.createBiquadFilter();shut.type='lowpass';shut.frequency.value=18000;const all=ac.createGain();all.gain.value=.72;shut.connect(all).connect(out);shut.all=all
  for(let i=0;i<3;i++)bank['jay'+i]=buffer(jay(5+i));for(let k=0;k<3;k++)for(let i=0;i<4;i++)bank['drop'+k+i]=buffer(drop(k,11*k+i));bank.tractor=buffer(tractor(3))
  weather=eaves(game,out,stand,bank,RATE)
  // Two winds: one in the air and the trees, one in the stalks close by.
  wind=[[air(1,9.7),520,.6,-.25],[air(2,7.3),3600,.75,.3],[air(3,8.9),6200,1.1,-.45]].map(([x,f,q,p])=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),pan=ac.createStereoPanner();s.buffer=buffer(x);s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=0;pan.pan.value=p;s.connect(b).connect(g).connect(pan).connect(shut);s.start();return {s,b,g,pan}})
  const t=ac.currentTime;next={jay:t+between(3,6),bells:t+.6,tractor:t+between(9,14),bird:t+between(14,24),owl:t+between(4,9),drop:t+.5,brook:t}
  for(const k in FILES)fetch(art('./assets/'+FILES[k]+'.mp3')).then(f=>f.ok?f.arrayBuffer():Promise.reject(f.status)).then(b=>over?null:ac.decodeAudioData(b)).then(b=>{if(!over)bank[k]=b}).catch(()=>{})
 }
 // One piece of a sound from one place, faded in and out. It stays where it is
 // while one turns the head: `live` are those that last long enough for that.
 const live=[],playing=new Set()
 function ended(v){
  if(!playing.delete(v))return
  v.s.onended=null
  for(const n of [v.s,v.f,v.g,v.e,v.p])n.disconnect()
  const i=live.indexOf(v);if(i>=0)live.splice(i,1)
 }
 function play(key,at,loud,reach,{from=0,long,fade=.02,rate=1,loop=false,cut=1}={}){
  const b=bank[key];if(!b)return 0
  const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),e=ac.createGain(),p=ac.createStereoPanner(),h=ear(camera.position.x,camera.position.z,camera.rotation.y,at,reach);long??=b.duration/rate-from
  if(game.path?.fieldCall?.(key,s)===false)return 0
  s.buffer=b;s.loop=loop;s.playbackRate.value=rate;f.type='lowpass';f.frequency.value=h.cut*cut;g.gain.value=h.gain*loud;p.pan.value=h.pan
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+fade);e.gain.setValueAtTime(1,t+max(fade,long-fade));e.gain.linearRampToValueAtTime(0,t+long)
  s.connect(f).connect(g).connect(e).connect(p).connect(shut);s.start(t,from);s.stop(t+long+.05)
  const v={s,f,g,e,p,at,loud,reach,cut};playing.add(v)
  if(long>1)live.push(v)
  s.onended=()=>ended(v)
  return long
 }
 const spread=(at,w)=>[at[0]+between(-w,w),at[1]+between(-w,w)]
 function tick(){
  if(over)return
  if(globalThis.document?.hidden||(ac?.state&&ac.state!=='running')){weather?.interrupt();return}
  if(!ac){const out=soundBus();if(out?.context&&(!out.context.state||out.context.state==='running'))begin(out);return}
  const t=ac.currentTime;if(t<check)return;check=t+.08
  const {x,z}=camera.position,yaw=camera.rotation.y,now=journey.now,fog=smoothstep(sky.density,.006,.03),night=now.at>=2.6
  // The same gusts that bend the grass.
  const w=breeze[0]*2.6,qx=x-breeze[2]*w,qz=z-breeze[3]*w,gust=clamp(.5+.3*sin(qx*.31+1.3*sin(qz*.17))+.2*sin(qz*.53-qx*.23+breeze[0]*.4),0,1)*breeze[1]
  // Snow absorbs the fine rustle first. Keep the low wind, and leave the
  // household bus alone. On the dry approach these are the original levels.
  const {cut,level,hush,rain}=weather.tick(now,gust)
  shut.frequency.setTargetAtTime(cut,t,.12);shut.all.gain.setTargetAtTime(level,t,.12)
  wind[0].g.gain.setTargetAtTime((.010+.20*gust*gust+.018*breeze[1])*(1-.14*hush),t,.5)
  wind[1].g.gain.setTargetAtTime((.0022+.075*gust*gust)*(1-.49*hush)*(1-.13*rain),t,.35)
  wind[2].g.gain.setTargetAtTime((.0008+.040*gust**2.4)*(1-.81*hush)*(1-.37*rain),t,.22)
  for(const v of live){const h=ear(x,z,yaw,v.at,v.reach);v.g.gain.setTargetAtTime(h.gain*v.loud,t,.09);v.p.pan.setTargetAtTime(h.pan,t,.07);v.f.frequency.setTargetAtTime(h.cut*v.cut,t,.1)}
  if(t>=next.brook&&bank.spring){
   // The nearest piece of it. Two always run into each other.
   by[0]=brook[0][0];by[1]=clamp(z,brook[1][1],brook[0][1]);const long=between(5,8.5);play('spring',[by[0],by[1]+between(-1.5,1.5)],.62,7.5,{from:between(0,bank.spring.duration-long-.1),long,fade:2.1});next.brook=t+long-2.1
  }
  if(t>=next.bells&&bank.pasture){const long=between(4.5,9);if(!night){play('pasture',spread(VALLEY,25),.95,70,{from:between(20.4,33.7-long),long,fade:1.4,rate:between(.94,1.04)});note('bells')}next.bells=t+long+between(9,34)}
  if(t>=next.tractor){const long=between(17,30);if(now.at<2){play('tractor',spread(FIELD,18),1.5,60,{long,fade:6,loop:true,rate:between(.86,1.1)});note('tractor')}next.tractor=t+long+between(60,170)}
  if(t>=next.jay){if(now.at<2.2){const p=near[random()*near.length|0];if(play('jay'+(random()*3|0),[p[0],p[1]],.60,30,{rate:between(.94,1.07)}))note('jay')}next.jay=t+between(45,140)}
  if(t>=next.bird){if(!night){const p=stand[random()*stand.length|0],k=fog>.3?'robin'+(1+(random()*2|0)):['robin1','robin2','tit1','tit2','buzzard'][random()*5|0];if(play(k,p,k==='buzzard'?.3:.34,16))note(k)}next.bird=t+between(24,75)}
  if(t>=next.owl){if(now.at>=3.2){play('owl',[-27+between(-4,4),9+between(-9,9)],.55,34);note('owl')}next.owl=t+between(16,60)}
  if(t>=next.drop&&rain<=.001&&hush<.18){
   // Under a tree it drips, out on the meadow hardly at all.
   let best=99,p=null;for(const s of stand){const d=hypot(s[0]-x,s[1]-z)+between(0,3);if(d<best){best=d;p=s}}
   const here=smoothstep(best,9,2.5);if(fog>.05&&p&&here>.02){const k=random()<.62?0:1;play('drop'+k+(random()*4|0),spread(p,2.6),between(.05,.16)*(k?.7:1),3.2,{rate:between(.8,1.3)})}
   next.drop=t+between(.12,.9)/max(.12,here*fog)
  }
 }
 return {tick,events,report:()=>weather?.report()??null,dispose(){
  if(over)return
  over=true
  if(!ac)return
  weather.dispose()
  for(const v of playing){v.s.stop();ended(v)}
  for(const w of wind){w.s.stop();w.s.disconnect();w.b.disconnect();w.g.disconnect();w.pan.disconnect()}
  shut.disconnect();shut.all.disconnect()
  for(const key in bank)bank[key]=null
  wind=weather=shut=ac=null
 }}
}
