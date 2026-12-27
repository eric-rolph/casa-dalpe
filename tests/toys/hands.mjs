// Every frame of a minute of masonry, looked at for what an eye stumbles over.
import {player,png,sheet,T,watchful} from './play.mjs'
const out=process.argv[2],P=await player(),{R}=P,B=R.toy,W=watchful(P),V=(...a)=>new T.Vector3(...a);B.log=[]
const ring=[];let last0=null;let want=process.argv[3]?+process.argv[3]:0
P.watch(()=>{W.look();if(want&&R.now>want-.25&&R.now<want+.35){ring.push(P.shot(480));const L=R.hands[process.argv[4]||'right'],m=new T.Matrix4();L.world(m);const v=V().setFromMatrixPosition(m);console.log(R.now.toFixed(3),B.phase,L.key,'u',L.u.toFixed(2),'time',L.time.toFixed(3),v.toArray().map(x=>x.toFixed(3)).join(' '),'step',last0?(v.distanceTo(last0)*1000).toFixed(0):'','bend',(L.bend*57).toFixed(0));last0=v}})
const T0=R.now;let n=0,quiet=0,first=0
while(R.now-T0<60){const b=P.choose('practised')||P.choose('naive');if(!b)break;if(P.set(b)){n++;if(b.o.quiet)first++;for(let i=0;i<2&&!b.o.quiet;i++)P.chip(b.o);if(b.o.quiet)quiet++}else if(B.held){B.leave();P.wait(.4)}}
const s=W.seen,by=l=>{const m={};for(const j of l){const k=j[0]+' '+j[3];(m[k]??=[]).push(j)}return Object.entries(m).map(([k,v])=>k+': '+v.length+' (most '+Math.max(...v.map(j=>j[2]))+' at '+v.sort((a,b)=>b[2]-a[2])[0][1]+')').join(', ')}
console.log('laid',n,'quiet',quiet,'quiet at once',first,'in',(R.now-T0).toFixed(1),'s,',s.frames,'frames')
console.log('jumps',s.jumps.length,by(s.jumps));console.log('wrist',s.wrist.length,by(s.wrist));console.log('deep',s.deep.length,by(s.deep))
if(ring.length)png(out+'/hands.png',sheet(ring.slice(0,36),6))
