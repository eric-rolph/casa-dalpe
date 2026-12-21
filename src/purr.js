import {soundBus,recordedPurr} from './sound.js'

// Two breathing cycles, each composed of uneven glottal pulses with a
// softer, slightly higher intake. Both ends of the loop are at a quiet point.
let sample
function breathing(ac){
 const frames=Math.floor(ac.sampleRate*5.24),buffer=ac.createBuffer(1,frames,ac.sampleRate),wave=buffer.getChannelData(0)
 let seed=931,phase=0,warm=0,slow=0,shape=0
 const {sin,cos,PI}=Math
 for(let i=0;i<frames;i++){
  const n=2*i/frames,t=i/ac.sampleRate,p=2*PI*n
  const noise=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1
  const breath=sin(p+.11*sin(p/2))
  const hz=24.3+1.9*breath+.72*sin(12*t)+.62*cos(17*t)+.36*sin(33*t)
  phase+=hz/ac.sampleRate
  if(phase>=1){phase--;shape=noise}
  const ring=phase*2*PI,weight=Math.exp(-phase*4.2)
  const chest=sin(3*ring)+.78*sin(4*ring)+.58*sin(5*ring+.21)+.47*sin(6*ring)+.22*sin(8*ring)
  warm+=.064*(noise-warm)
  slow+=.013*(warm-slow)
  const air=(warm-slow)*(.21+weight*.71)
  const level=(.06+Math.abs(breath)**.64)*(.72+.09*breath+.07*shape+.042*sin(7*t))
  const fade=Math.min(1,t*20,(frames-i-1)*20/ac.sampleRate)
  wave[i]=(air+.26*chest*weight+.064*sin(2*ring)+.04*sin(ring))*level*fade
 }
 return buffer
}

export function purr(){
 const bus=soundBus()
 if(!bus)return {set(){},stop(){}}
 const take=recordedPurr()
 if(take)return {set(v){take.set(.48*v,0,.951+.077*v,4300,.164)},stop:take.stop}
 const ac=bus.context,source=ac.createBufferSource(),amplitude=ac.createGain()
 sample??=breathing(ac)
 source.buffer=sample
 source.loop=true
 amplitude.gain.value=0
 const rumble=ac.createBiquadFilter()
 rumble.type='highpass'
 rumble.frequency.value=26
 rumble.Q.value=.65
 source.connect(rumble).connect(amplitude).connect(bus)
 source.start()
 source.onended=()=>{amplitude.disconnect();rumble.disconnect();source.disconnect()}
 let active=true
 return {
   set(value){
     if(!active)return
     amplitude.gain.setTargetAtTime(.55*value,ac.currentTime,.075)
     source.playbackRate.setTargetAtTime(.946+.082*value,ac.currentTime,.4)
   },
   stop(){
     if(!active)return
     active=false
     amplitude.gain.setTargetAtTime(0,ac.currentTime,.018)
     source.stop(ac.currentTime+.19)
   }
 }
}
