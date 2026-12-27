// The toys heard without a browser: the same calls as in the page, put into a
// file with the same envelopes. Room and compressor of the game are left out,
// and of the game's own model under a recorded stone only its three loud tones
// are there.
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {say as stones} from '../../src/works/bed.js'
import {say as broom} from '../../src/works/sweep.js'
import {say as door} from '../../src/works/hang.js'
import {soundMap} from '../../src/soundMap.js'
const RATE=44100,{sin,PI,exp,min,max,abs,sqrt}=Math
let bench=null
// The recorded stone is part of a clack. Without ffmpeg it is left out.
function clip(name){
 if(!bench){const r=spawnSync('ffmpeg',['-v','error','-i',fileURLToPath(new URL('../../public/assets/alpe-bench.mp3',import.meta.url)),'-ac','1','-ar',String(RATE),'-f','f32le','-'],{maxBuffer:1<<28});bench=r.status===0?new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset,r.stdout.byteOffset+r.stdout.byteLength)):new Float32Array(0)}
 const [a,d]=soundMap.bench[name];return bench.subarray(a*RATE|0,(a+d)*RATE|0)
}
export function listen(clock){
 const calls=[],at=(...a)=>calls.push([clock(),...a])
 for(const s of [stones,broom,door]){s.tone=(...a)=>at('tone',...a);s.breath=(...a)=>at('breath',...a);s.sound=(...a)=>at('sound',...a);s.heard=n=>at('heard',n)}
 return calls
}
export function render(calls,from,to){
 const n=(to-from)*RATE|0,out=new Float32Array(n),rnd=(a,b)=>a+Math.random()*(b-a)
 calls=calls.flatMap(c=>{if(c[1]!=='sound'||c[2]!=='schist')return [c];const v=c[3]*.29,m=max(.05,min(1,((c[4]?.width||.346)-.29)/.235)),b=rnd(569,741)*(1-.52*m);return [c,[c[0],'tone',b,.084*v,rnd(.16,.29)-.093*m,0,b*.975,0],[c[0],'tone',b*3.77,.094*v,.087,0,b*3.47,0,.001],[c[0],'tone',b*2.59,.043*v,.18,.003,b*2.518,0]]})
 const shape=(t,g,attack,dur)=>t<0||t>dur+.01?0:t<attack?g*t/attack:t<dur?g*(1e-5/g)**((t-attack)/(dur-attack)):1e-5
 for(const [t0,kind,...a] of calls){
  if(t0<from-1||t0>to)continue
  if(kind==='tone'){
   const [f,vol,dur,delay=0,f1=f,,attack=.004]=a,s=(t0-from+delay)*RATE|0,g=max(2e-5,vol)*1.39;let ph=0
   for(let i=0;i<(dur+.01)*RATE;i++){const t=i/RATE,h=f*(f1/f)**min(1,t/(dur*.56));ph+=2*PI*h/RATE;if(s+i>=0&&s+i<n)out[s+i]+=sin(ph)*shape(t,g,attack,dur)}
  }else if(kind==='breath'){
   const [hz,vol,dur,delay=0,q=.7]=a,s=(t0-from+delay)*RATE|0,g=max(2e-5,vol)*1.39,w=2*PI*min(hz,20000)/RATE,al=sin(w)/(2*q),A=1+al,b0=al/A,a1=-2*Math.cos(w)/A,a2=(1-al)/A;let x1=0,x2=0,y1=0,y2=0
   for(let i=-400;i<(dur+.01)*RATE;i++){const x=Math.random()*2-1,y=b0*(x-x2)-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;if(i>=0&&s+i>=0&&s+i<n)out[s+i]+=y*shape(i/RATE,g,.008,dur)}
  }else if(kind==='sound'&&a[0]==='schist'){
   const c=clip(['stone','stone2','stone3'][Math.random()*3|0]),speed=max(.72,min(1.08,1.27-(a[2]?.width||.34))),s=(t0-from)*RATE|0,len=min(.42,c.length/RATE/speed)*RATE|0;for(let i=0;i<len&&s+i<n;i++)if(s+i>=0)out[s+i]+=(c[i*speed|0]||0)*a[1]*.224*1.39*min(1,i/88)*min(1,(len-i)/2000)
  }
 }
 return out
}
export function wav(path,d){
 const b=Buffer.alloc(44+d.length*2);b.write('RIFF',0);b.writeUInt32LE(36+d.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(RATE,24);b.writeUInt32LE(RATE*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(d.length*2,40)
 for(let i=0;i<d.length;i++)b.writeInt16LE(Math.tanh(d[i])*32000|0,44+2*i);fs.writeFileSync(path,b)
}
// Loudest moment, how long until it is 30 dB down, and where its middle lies.
export function measure(d){
 let peak=0,small=0,h=0,b=0,h2=0,b2=0;for(const v of d){peak=max(peak,abs(v));
  // A telephone plays nothing under 400 Hz.
  h=.945*(h+v-b);b=v;h2=.945*(h2+h-b2);b2=h;small=max(small,abs(h2))}
 const w=RATE/200|0,e=[];for(let i=0;i+w<d.length;i+=w){let s=0;for(let j=0;j<w;j++)s+=d[i+j]**2;e.push(sqrt(s/w))}
 const top=max(...e),k=e.indexOf(top);let end=e.length-1;while(end>k&&e[end]<top*.0316)end--
 // Energy per band, and the middle of it.
 const N=4096,a=max(0,min(d.length-N,(k*w)-N/8|0));let c=0,all=0,low=0,ring=0;for(let f=40;f<9000;f*=1.03){let r=0,i2=0;for(let i=0;i<N;i++){const v=(d[a+i]||0)*(.5-.5*Math.cos(2*PI*i/N));r+=v*Math.cos(2*PI*f*i/RATE);i2+=v*sin(2*PI*f*i/RATE)}const p=(r*r+i2*i2)*f;all+=p;c+=p*Math.log(f);if(f<250)low+=p;if(f>400&&f<2600)ring+=p}
 return {peak:+peak.toFixed(3),phone:+small.toFixed(3),ms:Math.round((end-k)*5),middle:Math.round(exp(c/all)),low:+(low/all).toFixed(2),ring:+(ring/all).toFixed(2)}
}
