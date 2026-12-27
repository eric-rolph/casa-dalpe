// node tests/toys/hear.mjs <folder>: twenty seconds of each toy as a file, and
// what an ear would tell apart, in numbers.
import {listen,render,wav,measure} from './listen.mjs'
import {player,T} from './play.mjs'
import {AT} from './room.js'
import {clack,thud,stone,dice,pitch} from '../../src/works/bed.js'
import * as BED from '../../src/works/bed.js'
const out=process.argv[2],V=(...a)=>new T.Vector3(...a);let t=0;const calls=listen(()=>t)
const P=await player();const {R}=P,B=R.toy
const one=f=>{calls.length=0;t=.1;f();return render(calls,0,1.2)}
const row=[...B.stones].sort((a,b)=>a.s.mass-b.s.mass),three=[row[0],row[row.length>>1],row.at(-1)]
for(const o of three)for(const [name,f] of [['clack',()=>clack(o.s,.45,1)],['clack soft',()=>clack(o.s,.12,.6)],['thud',()=>thud(o.s,.8)]])console.log(o.s.mass.toFixed(1)+' kg',(pitch(o.s)|0)+' Hz',name.padEnd(11),JSON.stringify(measure(one(f))))
// Never the same twice: how far two of the same lie apart.
{const o=three[1],a=[...Array(8)].map(()=>measure(one(()=>clack(o.s,.45,1))));console.log('eight alike clacks, middle',a.map(m=>m.middle).join(' '),'peak',a.map(m=>m.peak).join(' '))}
// All stones of the heap one after the other, light to heavy.
{calls.length=0;row.slice(0,20).forEach((o,i)=>{t=.1+i*.35;clack(o.s,.45,1)});wav(out+'/heap.wav',render(calls,0,7.4))}
// Real play.
calls.length=0;P.watch(()=>t=R.now)
const T0=R.now,practise=()=>{const b=P.choose('practised')||P.choose('naive');if(!b)return false;if(P.set(b)){for(let i=0;i<2&&!b.o.quiet;i++)P.chip(b.o)}else if(B.held){B.leave();P.wait(.4)}return true};while(R.now-T0<22&&practise());
let d=render(calls,T0,T0+22);wav(out+'/stones.wav',d);console.log('stones, calls',calls.length,JSON.stringify(measure(d)))
R.go('broom');P.wait(.3);calls.length=0;const T1=R.now;for(let i=0;i<14;i++){const X=AT.broom,x=X-.5+(i*.37)%1;P.to(V(x,0,.7-.1*(i%3)),.25);P.press(V(x,0,.7-.1*(i%3)));P.wait(.05);P.to(V(X+(x-X)*.5,0,-.4),.5);if(i%2){P.to(V(X,0,-.2),.2);P.to(V(X,0,-1.3),.4)}P.up();P.wait(.1)}
d=render(calls,T1,T1+20);wav(out+'/broom.wav',d);console.log('broom, calls a second',(calls.length/(R.now-T1)).toFixed(0),JSON.stringify(measure(d)))
// The door: walked, lifted on, pushed, shut.
R.go('door');P.wait(.4);calls.length=0;const D=R.toy,s=D.s,T2=R.now,pin=V(AT.door,0,-.6);D.log=[]
for(let i=0;i<5&&s.e>.036;i++){P.to([.6,.5],.2);P.press(V(pin.x+s.e+.45,1.05,pin.z+.05));P.wait(.4);P.guide(()=>[-.5,0],2.4,()=>s.e<.036||P.mark[0]<.06,.22);if(s.e>.036){P.up();P.wait(.2)}}
P.guide(()=>[0,.092-s.y],2.5,()=>s.y>.0815,.3);P.guide(()=>[-.02-s.e,0],1.2,()=>Math.abs(s.e)<.004);P.guide(()=>[0,-.10],1.8,()=>s.state==='hung');P.up();P.wait(.4)
const f=()=>V(pin.x+Math.cos(s.a)*.62,1.12,pin.z+Math.sin(s.a)*.62+.03);for(let i=0;i<4&&!s.shut;i++){P.press(f());P.wait(1.0);P.up();P.wait(2.4)}
d=render(calls,T2,T2+20);wav(out+'/door.wav',d);console.log('door',s.state,s.shut?'shut':(s.a*57.3).toFixed(0)+' deg',D.log.map(l=>(l[0]-T2).toFixed(1)+' '+l[1]).join(', '))
for(const n of ['off the floor','step','against the pin','hangs','shut','latch falls']){const l=D.log.find(l=>l[1]===n);if(l)console.log(n.padEnd(16),JSON.stringify(measure(render(calls,l[0]-.03,l[0]+.5))))}
