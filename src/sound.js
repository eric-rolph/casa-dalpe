// Only synthesized sources. Each strike has a transient, a material and a tail.
let ac,dry,buf,level,wind,rain,wood,fireGain=0,moon=false,muted=false,nextCall=0,master,events=[],bird=0
const hits={}
const rand=(a,b)=>a+Math.random()*(b-a)
function env(source,gain,duration,delay=0,attack=.006,pan=0,fx){
 const t=ac.currentTime+delay,g=ac.createGain(),p=ac.createStereoPanner()
 p.pan.value=pan;g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(Math.max(.00002,gain),t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
 if(fx)source.connect(fx).connect(g);else source.connect(g)
 g.connect(p).connect(dry);source.start(t);source.stop(t+duration+.015)
}
function ring(freq,vol,dur,delay=0,to=freq,pan=0,attack=.004){
 const o=ac.createOscillator();o.frequency.value=freq;o.frequency.setValueAtTime(freq,ac.currentTime+delay);o.frequency.exponentialRampToValueAtTime(to,ac.currentTime+delay+dur*.56)
 env(o,vol,dur,delay,attack,pan)
}
function noise(freq,q=.7){const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=buf[Math.random()<.5?0:1];s.loop=true;s.playbackRate.value=rand(.824,1.16);f.type='bandpass';f.frequency.value=freq;f.Q.value=q;return [s,f]}
function rustle(hz,vol,dur,delay=0,q=.7,pan=0){const [s,f]=noise(hz,q);env(s,vol,dur,delay,.008,pan,f)}
function layer(hz,amount,q,rate,pan){
 const [s,f]=noise(hz,q),p=ac.createStereoPanner(),g=ac.createGain(),h=ac.createGain()
 p.pan.value=pan;g.gain.value=amount;h.gain.value=0
 s.connect(f).connect(g).connect(h).connect(p).connect(dry);s.start()
 let osc=ac.createOscillator(),scale=ac.createGain();scale.gain.value=.42*amount
 osc.frequency.value=rate;osc.connect(scale).connect(g.gain);osc.start();return h.gain
}
export function audioStart(m){
 muted=m
 if(!ac){
  ac=new AudioContext();master=ac.createDynamicsCompressor();master.threshold.value=-17;master.ratio.value=5;master.connect(ac.destination)
  dry=ac.createGain();dry.gain.value=muted?0:.84;dry.connect(master)
  const reverb=ac.createConvolver(),response=ac.createBuffer(2,ac.sampleRate*1.7,ac.sampleRate)
  for(let c=0;c<2;c++){let arr=response.getChannelData(c);for(let j=0;j<arr.length;j++)arr[j]=rand(-1,1)*Math.exp(-j/12000)}
  reverb.buffer=response;let room=ac.createGain();room.gain.value=.15;dry.connect(reverb).connect(room).connect(master)
  buf=[0,1].map(i=>{const b=ac.createBuffer(1,ac.sampleRate*7,ac.sampleRate);const ch=b.getChannelData(0);for(let n=0;n<ch.length;n++)ch[n]=rand(-1,1);return b})
  wind=[layer(200,.048,.62,.083,-.23),layer(1540,.012,.81,.128,.4),layer(4250,.008,.66,.19,-.74)]
  rain=[layer(5300,.018,.45,.125,.6),layer(1190,.021,.73,.07,-.57)]
  wood=layer(227,.095,.48,.32,-.1);nextCall=ac.currentTime+6
 }else dry.gain.setTargetAtTime(muted?0:.84,ac.currentTime,.03)
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
export function sound(type,vol=1){
 if(!ac||muted)return
 const stamp=ac.currentTime
 const sharp=['wood','stone','metal','leaves','gravel'].includes(type)
 if(stamp-(hits[type]??-1)<(sharp?.052:.034))return
 hits[type]=stamp
 let v=Math.min(1.5,Math.max(.01,+vol||1)),p=rand(-.15,.15),r=rand(.89,1.1)
 events.push([type,Math.round(performance.now()),ac.state]);if(events.length>64)events.shift()
 if(type==='leaves'){rustle(2860,.173*v,.312,0,1,p);rustle(748,.145*v,.29,.045,1,p);return}
 if(type==='coffee'){rustle(610,.25*v,.267,0,.83,p);for(let i=0;i<6;i++)rustle(rand(1700,3200),.078*v,.061,i*.022,2,p);return}
 switch(type){
 case 'pencil':rustle(2810,.159*v,.168,0,1.35,p);rustle(1180,.193*v,.123,.012,1.02,p);break
 case 'brush':
   rustle(1250,.25*v,.61,0,.73,p);rustle(4980,.151*v,.53,.037,1.18,p);rustle(362,.192*v,.381,.011,.9,p);break
 case 'simmer':
   rustle(2880,.132*v,1.02,0,.76,p);rustle(583,.174*v,.79,0,1.5,p)
   for(let i=0;i<15;i++){const a=rand(370,780);ring(a,v*.028,.123,rand(.016,.98),a*.58,p)}break
 case 'metal':case 'chisel':case 'chiselHit':
   rustle(3800,.19*v,.099,0,1,p);ring(242*r,.15*v,.125,0,133,p);[1080,2073,3400].forEach((a,i)=>ring(a*r,v*.06/(i+1),.248+i*.093,.004,a*r,p));break
 case 'wood':case 'floor':
   ring(144*r,v*.17,.18,.006,92*r,p);ring(355*r,v*.06,.104,0,230,p);rustle(840,.184*v,.167,0,.94,p);break
 case 'stone':
   ring(125*r,.185*v,.26,.001,82*r,p);rustle(727,.141*v,.33,.052,.87,p);rustle(1440,.178*v,.132);ring(468*r,v*.118,.181,.006,438*r,p);ring(1168*r,v*.085,.154,0,775*r,p);rustle(280,.318*v,.323,.03);rustle(3640,.103*v,.109,.012,1.3,p);break
 case 'gravel':case 'step':case 'snow':
   rustle(type==='snow'?700:187,.285*v,.264,0,.52,p)
   for(let i=0;i<13;i++)rustle(rand(500,type==='snow'?1200:3450),rand(.03,.11)*v,rand(.033,.135),rand(0,.103),1.1,p);break
 case 'paper':case 'leaves':case 'mortar':
   rustle(type==='mortar'?845:3270,.137*v,.44,0,.84,p);rustle(6600,.087*v,.34,.022,1,p)
   if(type==='mortar')for(let i=0;i<6;i++)rustle(rand(700,1700),.055*v,.142,i*.031,2,p);break
 case 'fire':
   for(let i=0;i<8;i++)rustle(rand(710,5100),.16*v,.041+Math.random()*.083,.38*Math.random(),.63,p);break
 case 'water':case 'coffee':
   rustle(1730,.114*v,.544);for(let i=0;i<11;i++){const a=rand(347,1433);ring(a,v*.027,.13,rand(0,.31),a*1.86,p)}break
 case 'howl':
   for(let k=0;k<4;k++){
    let o=ac.createOscillator(),t=ac.currentTime+(k%2)*1.75,kf=(k<2?1:2)*(k%2?.847:1)
    for(let [d,h] of [[0,284],[.44,421],[1.39,426],[1.86,387],[2.67,308],[3.62,267]])o.frequency.linearRampToValueAtTime(h*kf,t+d)
    env(o,(k<2?.038:.008)*v,4.3,t-ac.currentTime,.843,k%2?-.6:.61)
   }break
 case 'bell':case 'success':
   ;(type==='bell'?[392,587.33]:[329.628,493.88]).forEach((h,i)=>{
    ring(h,.028*v,1.69,i*.183,h,p,.025);ring(h*2.003,.012*v,1.36,i*.183,h*2,p,.013)
   });break
 default:rustle(1650,.113*v,.13)
 }
}
export const audioEvents=()=>events.slice()
export function ambient(sky,near,inside,dt,extra,roof=0){
 if(!ac||muted)return
 let time=ac.currentTime
 if(sky.night&&!moon)nextCall=time+1.3
 moon=!!sky.night
 fireGain=Math.max(.01,Math.min(1,(extra?1.65:1)*(1-near/5)))
 if(Math.random()<dt*(fireGain*4.5))rustle(rand(800,5900),rand(.023,.21)*fireGain,.03+Math.random()*.19,0,.73,rand(-.6,.6))
 if(sky.rain&&Math.random()<dt*9)rustle(rand(500,4000),rand(.007,.031),rand(.041,.23),0,1.46,rand(-.9,.9))
 if(time>nextCall){
  if(moon)sound('howl',.61)
  else if(!sky.rain&&!sky.flakes){
   const f=rand(1780,2910);for(let i=0;i<4;i++)ring(f*(1+.061*i),.013,.235,i*.147,rand(1.1,1.47)*f,.61,.028)
  }nextCall=time+(moon?rand(47,85):rand(13,32))
 }
 if(time-bird<.13)return
 bird=time
 for(let n of wind)n.setTargetAtTime(inside?.42:1,time,.328)
 for(let n of rain)n.setTargetAtTime(sky.rain?(inside?.73-.073*roof:1):0,time,.39)
 wood.setTargetAtTime(fireGain,time,.16)
}
