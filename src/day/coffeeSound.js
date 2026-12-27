import {soundBus} from '../sound.js'

// The voice of the gas. A flame is one breath without an end, so it is one
// voice as long as it burns and not many short ones, which would beat. There is
// a low roar that comes with the flame and a thin hiss that is there before it.
const STEP=.06,LONG=4
let grain=null
function start(bus){
 const ac=bus.context;if(grain?.sampleRate!==ac.sampleRate){grain=ac.createBuffer(1,ac.sampleRate*LONG,ac.sampleRate);const d=grain.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const from=ac.createBufferSource(),side=ac.createStereoPanner(),way=(type,f,q)=>{const b=ac.createBiquadFilter(),g=ac.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;from.connect(b).connect(g).connect(side);return g.gain}
 from.buffer=grain;from.loop=true;side.connect(bus);const v={ac,from,side,roar:way('bandpass',430,.55),thin:way('bandpass',3300,.5),rest:0};from.start(0,Math.random()*LONG);return v
}
export function gasVoice(){
 let v=null,next=0,sway=0
 return {
  // loud from nought to one, side from left to right.
  move(dt,loud,side,lit){
   if((next-=dt)>0)return;next=STEP
   const bus=soundBus();if(!bus||!v&&loud<=0)return
   v??=start(bus);const t=v.ac.currentTime;sway+=(Math.random()*2-1-sway)*.25
   v.roar.setTargetAtTime(lit?.030*loud*(1+.35*sway):0,t,.14);v.thin.setTargetAtTime(loud*(lit?.0062:.020)*(1+.12*sway),t,lit?.1:.03);v.side.pan.setTargetAtTime(Math.max(-1,Math.min(1,side)),t,.08)
   // Shut off, it is let go after a moment.
   v.rest=loud>0?0:v.rest+STEP;if(v.rest>1)this.stop()
  },
  stop(){if(!v)return;v.from.stop();v.side.disconnect();v=null}
 }
}
