// node tests/toys/check.mjs. The three toys played by script, with numbers.
import assert from 'node:assert/strict'
import {workshopBoundary} from './isolation.mjs'
import {listen,render,measure} from './listen.mjs'
import {player,watchful,T} from './play.mjs'
import {page,sound} from './page.mjs'
import {AT} from './room.js'
import {rocks,touch,clack,thud,shape,rest} from '../../src/works/bed.js'
const V=(...a)=>new T.Vector3(...a),isolation=workshopBoundary();let now=()=>0,failed=0
const calls=listen(()=>now()),test=async(name,f)=>{const t=performance.now();try{const said=await f();console.log('ok   '+name+(said?'  '+said:''))}catch(e){failed++;console.log('FAIL '+name+'  '+e.message.split('\n')[0])}if(process.argv[2]==='time')console.log('     '+((performance.now()-t)/1000).toFixed(1)+' s')}
const mm=v=>(v*1000).toFixed(1)
// How loud it was between two moments.
const measure2=(a,b)=>{const d=render(calls,a,b);let m=0;for(const l of d.length===2?d:[d])for(const v of l)m=Math.max(m,Math.abs(v));return [m]}

// ── Stones ───────────────────────────────────────────────────────────────
await test('a flat plate on three points gives nowhere, on two it rocks',()=>{
 const s=shape(7,{long:.36,deep:.28,thick:.07}),flat=(u,v,h)=>[u,v,h],three=[flat(-.14,-.1,0),flat(.14,-.1,0),flat(0,.11,0)],cross=[flat(-.13,-.1,0),flat(.13,.1,0),flat(-.13,.1,-.012),flat(.13,-.1,-.012)]
 const a=rocks(s,0,three.map(p=>[...p])),b=rocks(s,0,cross.map(p=>[...p]));assert.ok(b.give>.010,'cross '+mm(b.give));assert.ok(rest(cross).on.length>=2);return 'the cross gives '+mm(b.give)+' mm, three points '+(a.give>.1?'tip outside them':mm(a.give)+' mm')
})
let P=await player(),R=P.R,B=R.toys.stones;now=()=>R.now;B.log=[]
const heap=()=>B.stones.filter(o=>o.where==='heap'&&o.bay===B.bay),carry=o=>{P.to(o.mesh.position,.3);P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',3);assert.ok(B.held===o,'not taken (told apart with ===: assert.equal on two meshes makes Node print the whole scene, 37 GB of it)')}
await test('a hole in a wall, and before it what fell out of it',()=>{
 const h=heap(),m=h.map(o=>o.s.mass),p=B.open();assert.ok(p&&p.b-p.a>.12);assert.ok(h.length>=12);assert.ok(Math.max(...m)/Math.min(...m)>2.2);assert.ok(P.seen().length>=6,'seen '+P.seen().length);P.wait(3);assert.ok(B.bays[1]&&B.bays[2],'no next hole')
 return `${h.length} stones of ${Math.min(...m).toFixed(1)} to ${Math.max(...m).toFixed(1)} kg, ${P.seen().length} can be taken at once, the lowest place ${((p.b-p.a)*100).toFixed(0)} cm wide`
})
await test('nothing hangs before a first press: the first picture may even be older than the clock',()=>{const x=R.now;R.tick(-.01);assert.equal(R.now,x);const L=R.toys.broom.leaves;assert.equal(L.length,300);assert.ok(L.every(l=>Number.isFinite(l.x+l.y+l.z+l.vx+l.vz)))})
await test('from the grip on, a heavy one takes longer to leave the ground, and it hangs lower',()=>{
 const all=P.seen().sort((a,b)=>a.s.mass-b.s.mass),out=[];for(const o of [all[0],all.at(-1)]){P.to(o.mesh.position,.3);const y=o.mesh.position.y;let t1=0;P.press(o.mesh.position);let up=0;for(let i=0;i<120;i++){P.frame();if(!t1&&B.phase==='strain')t1=R.now;if(!up&&o.mesh.position.y>y+.03)up=R.now-t1;if(i===4)P.up()}P.wait(.6);out.push([o.s.mass,up,R.game.eye.y-o.mesh.position.y]);B.leave();P.wait(1);assert.ok(B.held===null,'something is in the hands')}
 const [a,b]=out;if(b[0]/a[0]>1.3){assert.ok(b[1]>a[1],a+' | '+b);assert.ok(b[2]>a[2],a+' | '+b)}return out.map(o=>`${o[0].toFixed(1)} kg after ${(o[1]*1000).toFixed(0)} ms, ${(o[2]*100).toFixed(1)} cm under the eye`).join('; ')
})
await test('a notch is a quarter, a short press turns it over',()=>{
 const o=P.seen()[0];carry(o);P.wait(1);const y=o.yaw,up=()=>V(0,1,0).applyQuaternion(o.mesh.quaternion).y;R.quarter(1);P.wait(1);const d=Math.abs(o.yaw-y)*57.3%180;assert.ok(Math.abs(d-90)<5,d.toFixed(1)+' degrees')
 const bad=[...o.s.bad],h=o.s.y1;R.flip();P.wait(1);assert.ok(Math.abs(-o.s.y0-h)<1e-9,'not turned over');assert.deepEqual([...o.s.bad],[bad[1],bad[0]]);assert.ok(up()>.85);assert.ok(B.held===o,'another thing or nothing is held (told apart with ===: assert.equal on two meshes makes Node print the whole scene, 37 GB of it)');R.flip();P.wait(1);B.leave();P.wait(1)
})
await test('a mouse that rests holds the stone where it points',()=>{
 const out=[];carry(P.seen()[0]);for(const x of [-.35,.35]){P.to(V(x,.45,0),.4);P.wait(3);assert.ok(B.held,'gone from the hands at '+x);const s=B.held.mesh.position.x;out.push(s-x);assert.ok(Math.abs(s-x)<.09,x+' became '+s.toFixed(2))}
 return out.map(v=>(v*100).toFixed(1)).join(' and ')+' cm beside it after three seconds'
})
await test('whoever goes away puts the stone down first',()=>{const o=B.held;assert.ok(o);R.go('door');P.wait(.8);assert.ok(B.held===null,'something is in the hands');assert.equal(o.where,'heap');assert.ok(o.mesh.position.y<.6);R.go('stones');P.wait(.3)})
await test('a stone that rocks: two clacks or more, each in the frame of its knock, and no thud',()=>{
 P.wait(.5);let met=0,late=0,o=null;P.watch(()=>{const k=o?.bed?.knocks?.filter(k=>k.speed>.12)||[];if(k.length){met++;if(!calls.some(c=>c[0]>R.now-.02&&c[1]==='heard'))late++}})
 let from=0;for(let i=0;i<12;i++){const b=P.choose('naive');assert.ok(b,'nothing fits');o=b.o;met=late=0;calls.length=0;from=B.log.length;if(P.set(b)&&!o.quiet)break}P.watch(null)
 assert.ok(!o.quiet&&o.where==='wall','none rocks');const l=B.log.slice(from).filter(l=>l[4]===o.id||l[0]==='thud').map(l=>l[0]);assert.ok(met>=2,'knocks '+met);assert.ok(late<=met*.35,late+' silent of '+met);assert.ok(!l.includes('thud'));P.bad=o;return `gives ${mm(o.give)} mm, ${met} knocks`
})
await test('a chip under it, or the other side up, and it lies quiet',()=>{
 let o=P.bad;const was=o.give;let how='a chip';P.chip(o,2);for(let i=0;i<4&&!o.quiet;i++){how='after turning';if(!B.topmost(o)){break}if(i%2)R.quarter(1);else R.flip();P.until(()=>!B.held&&!B.live.size,6)}
 assert.ok(o.quiet,'still gives '+mm(o.give));assert.ok(B.log.some(l=>l[0]==='thud'));return `${how}: ${mm(was)} to ${mm(o.give)} mm, and a thud`
})
await test('one that rocks is turned with one press and lies down again by itself, unless the pointer goes elsewhere',()=>{
 const rocky=()=>{for(let i=0;i<14;i++){const b=P.choose('naive');assert.ok(b,'nothing fits');if(P.set(b)&&!b.o.quiet&&B.topmost(b.o))return b.o;if(B.held){B.leave();P.wait(.5)}}assert.fail('none rocks')};let o=rocky();const x=o.x,z=o.z,h=o.s.y1;R.flip();const t=P.until(()=>B.held===o&&B.goal?.self,2)+P.until(()=>!B.held,6);assert.ok(o.where==='wall','still in the hands');assert.ok(t<4,t.toFixed(1)+' s');assert.ok(Math.hypot(o.x-x,o.z-z)<.05,'somewhere else');assert.ok(Math.abs(-o.s.y0-h)<1e-9);P.wait(1)
 if(o.quiet||!B.topmost(o))o=rocky();R.quarter(1);P.until(()=>B.held===o&&o.phase==='carry',2);P.to([P.mark[0]+.12,P.mark[1]],.1);P.wait(2);assert.ok(B.held===o,'laid although the pointer went away');B.leave();P.wait(.8);return `one press, ${t.toFixed(1)} s`
})
await test('what is quiet is quiet by its contact and by nothing else',()=>{let n=0;for(const o of B.laid)if(o.by==='hand'&&B.topmost(o)){const g=rocks(o.s,o.yaw,[...touch(o.s,o.x,o.z,o.yaw,B.filled(o.x,o.s.span+.02,o,o.beside,o.lid)),...(o.pad||[])],o.k.a||o.k.b?{...o.k,fast:true}:null).give;assert.equal(o.quiet,g<.0049,o.id+' '+mm(g)+' '+mm(o.give));n++}assert.ok(n);return n+' looked at'})

// A whole hole, looked at in every frame, and what comes after it.
P=await player({settle:.5,seed:31});R=P.R;B=R.toys.stones;B.log=[];now=()=>R.now;const W=watchful(P)
const game=(kind,most)=>{
 const r={laid:0,quiet:0,over:0,stuck:0,closed:[]},T0=R.now;while(R.now-T0<most){
  if(B.bay.done){r.closed.push(R.now-T0);P.wait(6);const o=B.bays[B.bay.i+1].heap.filter(o=>P.sees(o)&&!B.covered(o))[0];assert.ok(o,'the next heap is not seen from here');P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',5);B.leave();P.wait(.6);continue}
  const b=P.choose(kind)||P.choose('naive');if(!b){P.wait(.6);if(B.bay.done||P.choose('naive'))continue;const o=P.seen()[0];if(!o||++r.stuck>3)break;P.tap(o.mesh.position);P.wait(.6);B.leave();P.wait(.7);continue}
  const n=B.log.length;if(P.set(b)){r.laid++;if(b.o.quiet)r.quiet++;else if(kind!=='naive')P.chip(b.o)}else{if(B.log.slice(n).some(l=>l[0]==='tip'))r.over++;if(B.held){B.leave();P.wait(.5)}}
 }return r}
await test('one hole closes, one looks along the wall and sees the next',()=>{
 const X=[],Y=[];let yaw=0,fast=0,was=null;P.watch(()=>{W.look();if(B.bay.done)return;const [x,y]=P.at(V(0,.35,.1)),p=[x*1280,y*720];if(was)fast=Math.max(fast,Math.hypot(p[0]-was[0],p[1]-was[1]));was=p;X.push(p[0]);Y.push(p[1]);yaw=Math.max(yaw,Math.abs(R.camera.rotation.y)*57.3)})
 const T0=R.now;while(!B.bay.done&&R.now-T0<180){const b=P.choose('practised')||P.choose('naive');if(!b){P.wait(.6);continue}P.set(b);if(b.o.where==='wall'&&!b.o.quiet)P.chip(b.o);if(B.held){B.leave();P.wait(.5)}}
 assert.ok(B.bay.done,'still open');const t=R.now-T0;P.watch(null);let most=0;for(let i=0;i<60*6;i++){P.frame();most=Math.max(most,-R.camera.rotation.y*57.3)}assert.ok(most>25,'looks '+most.toFixed(0));const o=B.bays[1].heap.filter(o=>P.sees(o)&&!B.covered(o));assert.ok(o.length>=3,'seen '+o.length)
 P.tap(o[0].mesh.position);P.until(()=>B.held===o[0]&&B.held.phase==='carry',5);assert.ok(B.held===o[0],'another or none in the hands');P.wait(2);assert.equal(B.bay.i,1);assert.ok(Math.abs(R.me.x-2.5)<.2);assert.ok(Math.abs(R.camera.rotation.y)<.2,'looks back')
 const q=(l,k)=>[...l].sort((a,b)=>a-b)[Math.floor(l.length*k)],w=q(X,.98)-q(X,.02),v=q(Y,.98)-q(Y,.02);assert.ok(w<90&&v<60,'the picture wanders '+w.toFixed(0)+' by '+v.toFixed(0));assert.ok(fast<9,'fastest '+fast.toFixed(1));assert.ok(yaw<8,'turned '+yaw.toFixed(1))
 return `${t.toFixed(0)} s, ${o.length} stones of the next heap in sight; until then the picture wanders ${w.toFixed(0)} by ${v.toFixed(0)} of 1280 by 720 pixels, at most ${fast.toFixed(1)} in a frame, turned ${yaw.toFixed(1)} degrees at most`
})
await test('nothing jumps while this is looked at frame by frame',()=>{const j=W.seen.jumps,h=j.filter(j=>/right|left/.test(j[0]));assert.ok(h.length<=8,h.length+' jumps of a hand');assert.ok(j.filter(j=>j[0]==='head').every(j=>j[2]<=18));return `${W.seen.frames} frames, ${h.length} sudden moves of a hand (most ${Math.max(0,...h.map(j=>j[2]))} mm), ${W.seen.wrist.length} times a wrist past 77 degrees, ${W.seen.deep.length} looks with a finger over 20 mm in a neighbour`})
await test('three kinds of people over several holes: all go on, and looking pays',async()=>{
 const say=[],rate={};for(const kind of ['naive','practised']){let l=0,q=0,o=0,c=0,first=0,rest=0,fl=0,rl=0;for(const seed of [6,13]){P=await player({settle:.5,seed});R=P.R;B=R.toys.stones;B.log=[];const a=game(kind,75),b=game(kind,75);l+=a.laid+b.laid;q+=a.quiet+b.quiet;o+=a.over+b.over;c+=a.closed.length+b.closed.length;first+=a.quiet;fl+=a.laid;rest+=b.quiet;rl+=b.laid;assert.ok(a.stuck+b.stuck<4,kind+' '+seed+' does not get on');assert.ok(a.closed.length+b.closed.length,kind+' '+seed+' closes nothing in 150 s')}
  rate[kind]=q/l;assert.ok(rest/rl>first/fl-.3,'it gets worse: '+first+'/'+fl+', '+rest+'/'+rl);assert.ok(o<l*.25,o+' went over of '+l);say.push(`${kind} ${q} of ${l} quiet at once, ${o} went over, ${c} holes`)}
 assert.ok(rate.naive>.25&&rate.naive<.75,'naive '+rate.naive);assert.ok(rate.practised>.6&&rate.practised>rate.naive+.1,'practised '+rate.practised);return say.join('; ')
})
P=await player();R=P.R;B=R.toys.stones;now=()=>R.now

// ── Broom ────────────────────────────────────────────────────────────────
R.go('broom');P.wait(.4);const X=AT.broom,S=R.toy,here=()=>S.leaves.filter(l=>!l.out)
await test('leaves go before the bristles, ride along, a few slip under, the stripe is pale',()=>{
 let ahead=0,load=0,under=0;const tone=(x,z)=>S.field.tone(S.field.at(x,z)),was=tone(X,.2);P.to(V(X,0,.75),.25);P.press(V(X,0,.75));P.wait(.15);P.watch(()=>{const h=S.h;if(!h.down)return;for(const l of here()){if(l.under>0)under++;if(Math.abs(l.x-h.x)<.17&&l.z<h.z-.05&&l.z>h.z-.35&&l.vz<-.15)ahead=Math.max(ahead,h.z-l.z)}load=Math.max(load,h.load)});P.to(V(X,0,-.45),.6);P.wait(.15);P.up();P.watch(null);P.wait(.6)
 const pale=tone(X,.2),beside=tone(X+.35,.2);assert.ok(ahead>.06,'ahead '+ahead);assert.ok(load>=6,'load '+load);assert.ok(pale>was*1.15&&pale>beside*1.1,was+' '+pale);return `${(ahead*100).toFixed(0)} cm ahead, ${load.toFixed(0)} in the swathe, floor ${was.toFixed(3)} to ${pale.toFixed(3)}`
})
await test('a quick stroke is not lost, nor one that begins at the wall',()=>{let n=0;for(let i=0;i<8;i++){const x=[X-.88,X-.4,X+.1,X+.88][i%4],a=V(x,0,.5-.1*(i%3));P.to(a,.18);P.press(a);let far=9;P.watch(()=>{if(S.h.down)far=Math.min(far,S.h.z)});P.to(V(x,0,-.5),.16);P.up();P.wait(.55);P.watch(null);if(far<-.3)n++}assert.equal(n,8);return '8 of 8'})
await test('the draught draws them to the door without a hand',()=>{
 // A whole gust, not the end of one that is dying down.
 S.refresh();const near=here().filter(l=>l.z<-.35&&Math.abs(l.x-X)<.6),z=near.map(l=>l.z),o=S.out;let t=0;while(t<14&&!(S.gust.on&&S.gust.a<.1))P.frame(),t+=1/60;P.wait(2.4);const m=near.filter((l,i)=>l.out||z[i]-l.z>.03).length;assert.ok(m>=5,m+' of '+near.length);assert.ok(m<near.length*.95);return `${m} of ${near.length} close to it moved, ${S.out-o} went out by themselves`})
await test('the last push sends them over the sill',()=>{S.leaves.forEach((l,i)=>i<30?Object.assign(l,{out:false,x:X-.14+.28*((i*7%30)/30),z:-1.02+.16*((i*11%30)/30),y:0,vx:0,vz:0}):Object.assign(l,{out:true,x:X,z:-2,y:-.16}));const o=S.out;P.to(V(X,0,-.5),.3);P.press(V(X,0,-.5));P.wait(.15);P.to(V(X,0,-1.3),.33);P.up();P.wait(.6);assert.ok(S.out-o>=24,S.out-o+' of 30');return S.out-o+' of 30'})
await test('a hand that rests lets the broom rest, although the body steps after it',()=>{S.refresh();P.wait(1);P.press(V(X+.2,0,.9));P.to(V(X+.2,0,-.2),.35);P.wait(.5);const a=[S.h.x,S.h.z],z=R.me.z;P.wait(2);assert.ok(Math.hypot(S.h.x-a[0],S.h.z-a[1])<.03,'went '+Math.hypot(S.h.x-a[0],S.h.z-a[1]).toFixed(2));P.up();return `the body went ${(Math.abs(R.me.z-z)*100).toFixed(0)} cm, the broom ${(Math.hypot(S.h.x-a[0],S.h.z-a[1])*1000).toFixed(0)} mm`})
await test('whoever sweeps what he sees sees again what is left, and the last few go by themselves',()=>{
 S.refresh();R.go('broom');P.wait(1);const T0=R.now,stroke=(x,z,u,w,d)=>{P.to(V(x,0,z),.22);P.press();P.wait(.05);P.to(V(u,0,w),d);P.wait(.04);P.up();P.wait(.15)};let idle=0,half=0
 while(R.now-T0<150&&here().length){if(!half&&here().length<150)half=R.now-T0;const seen=here().filter(l=>{const [u,v]=P.at(V(l.x,0,l.z));return u>.03&&u<.97&&v>.1&&v<.96});if(seen.length<4){P.wait(1);if(++idle>30)break;continue}
  let b=null;for(const l of seen){const k=seen.filter(m=>Math.abs(m.x-l.x)<.17&&m.z<l.z+.02&&m.z>l.z-.6).length+l.z*6;if(!b||k>b.k)b={k,l}}const x=b.l.x,z=b.l.z+.06,go=Math.max(-1.25,z-.75);stroke(x,z,x+Math.max(-.3,Math.min(.3,-(x-X)*.6))*(go<-.6?1:.6),go,.45)}
 const n=here().length;assert.ok(n<=12,n+' stay');return `half are out after ${half.toFixed(0)} s, ${n} of 300 stay after ${(R.now-T0).toFixed(0)}`
})

// ── Door ─────────────────────────────────────────────────────────────────
R.go('door');P.wait(.5);const D=R.toy,s=D.s,pin=V(AT.door,0,-.6),of=n=>D.log.filter(l=>l[1]===n);D.log=[]
const atPin=()=>{for(let i=0;i<5&&s.e>.036;i++){P.to([.6,.5],.2);P.press(V(pin.x+s.e+.45,1.05,pin.z+.05));P.wait(.5);P.guide(()=>[-.5,0],2.4,()=>s.e<.036||P.mark[0]<.06,.22);if(s.e>.036){P.up();P.wait(.2)}}}
await test('it walks as far as the hand went and rests when the hand rests',()=>{
 P.press(V(pin.x+s.e+.45,1.05,pin.z+.05));P.wait(.8);const a=s.e;P.guide(()=>[-.5,0],.8,()=>false,.25);P.wait(1.4);const b=s.e;P.wait(1.5);const c=s.e;P.up();P.wait(.8);assert.ok(a-b>.05,'went '+(a-b).toFixed(2));assert.ok(Math.abs(c-b)<.015,'goes on by itself '+(b-c).toFixed(3));return `${((a-b)*100).toFixed(0)} cm, then ${mm(Math.abs(c-b))} mm in a second and a half`
})
await test('let go in the air it falls, louder than a step',()=>{
 P.to([.6,.5],.2);P.press(V(pin.x+s.e+.45,1.05,pin.z+.05));P.wait(.6);P.guide(()=>[0,.1-s.y],2,()=>s.y>.07);assert.ok(s.y>.05,'lifted '+s.y);assert.ok(of('off the floor').length);const y=s.y,t=R.now;calls.length=0;P.up();P.until(()=>s.y===0,1);const d=R.now-t;P.wait(.4);const f=of('floor').at(-1);assert.ok(d<.2,'took '+d.toFixed(2));assert.ok(f[2]>.7);const fell=Math.max(...measure2(t,t+.4));return `${(y*100).toFixed(0)} cm in ${(d*1000).toFixed(0)} ms, peak ${fell.toFixed(2)}`
})
await test('it walks on its corners, knocks against the pin, is lifted on and let down',()=>{
 const t=R.now;let high=0;P.watch(()=>high=Math.max(high,s.y));atPin();const t1=R.now-t;assert.ok(s.e<.036,'at '+s.e);const steps=of('step');for(let i=1;i<steps.length;i++)assert.ok(steps[i][0]-steps[i-1][0]>.3);P.guide(()=>[0,.092-s.y],2.5,()=>s.y>.0815,.3);const [ex,ey]=P.at(V(pin.x,1.45,pin.z));assert.ok(ex>.1&&ex<.7&&ey>.1&&ey<.8,'the pin at '+ex+' '+ey);P.guide(()=>[-.02-s.e,0],1.2,()=>Math.abs(s.e)<.004);P.wait(.2);P.guide(()=>[0,-.10],1.8,()=>s.state==='hung');P.up();P.watch(null);P.wait(.4)
 assert.equal(s.state,'hung');assert.ok(of('step').length>=4);assert.ok(of('against the pin').length>=1);assert.ok(of('lower pin')[0][0]<of('upper pin')[0][0]);assert.ok(high<.09);return `${of('step').length} steps, at the pin after ${t1.toFixed(1)} s, lifted ${(high*100).toFixed(1)} cm, lower pin ${((of('upper pin')[0][0]-of('lower pin')[0][0])*1000).toFixed(0)} ms before the upper, hangs at ${(s.a*57.3).toFixed(0)} degrees; the pin was at ${ex.toFixed(2)}, ${ey.toFixed(2)} of the picture`
})
// The front of the diagonal brace is 30 mm along the leaf's LOCAL normal.
// At an oblique angle adding 30 mm in world Z hits the latch-side grip instead.
const spot=()=>D.leaf.localToWorld(V(.62,1.12,.030)),push=t=>{const hit=P.press(spot());assert.equal(D.phase,'hung finger');assert.ok(Math.abs(hit.u-.62)<.005,'wrong lever arm');let f=0;for(let i=0;i<t*60;i++){P.frame();f=Math.max(f,Math.abs(s.force||0))}P.up();return f}
await test('a short touch is one small push',()=>{const a=s.a;P.tap(spot());P.wait(2.5);assert.ok(a-s.a>3/57.3&&a-s.a<30/57.3,((a-s.a)*57.3).toFixed(1));return `${(a*57.3).toFixed(0)} to ${(s.a*57.3).toFixed(0)} degrees`})
await test('drawn upwards by its edge it comes off its pins again, let down it hangs again',()=>{
 const up=(deg,u,h)=>{Object.assign(s,{a:deg/57.3,w:0,shut:false});P.wait(1.5);const m=P.at(V(pin.x+Math.cos(s.a)*u,h,pin.z+Math.sin(s.a)*u+.03));P.press(m);P.wait(.5);let y=m[1],t=0;for(;t<60&&s.state==='hung';t++){R.point(m[0],y-=.006,true);P.frame()}return t*.006}
 const a=up(35,.9,1.4);assert.equal(s.state,'hung');P.up();P.wait(1);const b=up(70,.9,1.4);assert.equal(s.state,'lift','not off');assert.ok(b>.03,'comes off at a touch');P.wait(.3);P.up();P.wait(1);assert.equal(s.state,'hung');assert.ok(a>b);assert.ok(of('off its pins').length);return `after ${(b*100).toFixed(0)} hundredths of the height when wide open; at 35 degrees the same movement shuts it`
})
await test('one finger moves it: it swings on, slows and finds its rest',()=>{Object.assign(s,{a:1.1,w:0,shut:false});P.wait(1.5);const a=s.a,f=push(.55),a1=s.a;assert.ok(f<=22.01&&f>5,f+' N');let t=0;while(Math.abs(s.w)>1e-3&&t<20)P.frame(),t+=1/60;assert.ok(a1-s.a>4/57.3,'swung on '+((a1-s.a)*57.3).toFixed(1));assert.ok(t>1);const b=s.a;P.wait(1);assert.ok(Math.abs(s.a-b)<.002);return `${f.toFixed(0)} N, from ${(a*57.3).toFixed(0)} to ${(a1*57.3).toFixed(0)} under the finger, to ${(s.a*57.3).toFixed(0)} alone in ${t.toFixed(1)} s`})
await test('with a little more it shuts, and then the latch falls',()=>{for(let i=0;i<6&&!s.shut;i++){push(1.4);P.wait(2.5)}P.wait(.5);assert.ok(s.shut);const a=of('shut').at(-1),b=of('latch falls').at(-1);assert.ok(b[0]>a[0]&&b[0]-a[0]<.3);assert.equal(s.latch,0);return `at ${a[2]} rad/s, the latch ${((b[0]-a[0])*1000).toFixed(0)} ms later`})
await test('a hand at the edge lifts the latch and opens it',()=>{P.press(V(pin.x+.9,1.05,pin.z+.05));P.wait(.6);P.guide(()=>[-.12,-.05],1.4);P.up();P.wait(1);assert.ok(!s.shut&&s.a>.2,(s.a*57.3).toFixed(1));return (s.a*57.3).toFixed(0)+' degrees'})

// ── Sound ────────────────────────────────────────────────────────────────
await test('clack and thud cannot be mistaken, heavy is lower, no two are the same',()=>{
 let t=.1;now=()=>t;const one=f=>{calls.length=0;f();return measure(render(calls,0,1))},l=[...B.stones].sort((a,b)=>a.s.mass-b.s.mass),mean=(o,f,n=8)=>{const m=[...Array(n)].map(()=>one(()=>f(o.s)));return {all:m,middle:Math.exp(m.reduce((s,v)=>s+Math.log(v.middle),0)/n)}}
 const c=s=>clack(s,.45,1),d=s=>thud(s,.8),light=mean(l[1],c,16),heavy=mean(l.at(-2),c,16),dull=mean(l[1],d);assert.ok(light.middle>4*dull.middle);assert.ok(light.middle>heavy.middle);assert.equal(new Set(light.all.map(m=>m.peak+'/'+m.middle)).size,16);assert.ok(dull.all.every(m=>m.phone>.05));return `clack ${light.middle.toFixed(0)} Hz at ${l[1].s.mass.toFixed(0)} kg, ${heavy.middle.toFixed(0)} at ${l.at(-2).s.mass.toFixed(0)} kg; thud ${dull.middle.toFixed(0)}`
})

// ── A thumb, 390 by 844 ──────────────────────────────────────────────────
P=await player({aspect:390/844,touch:true});R=P.R;now=()=>R.now;R.go('stones');P.wait(.2)
await test('upright with one thumb: take, turn round, turn over, lay',()=>{
 const B=R.toy,b=P.choose('naive'),o=b.o;P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',3);assert.ok(B.held===o,'another thing or nothing is held (told apart with ===: assert.equal on two meshes makes Node print the whole scene, 37 GB of it)');P.wait(.6);const c=P.at(o.mesh.position),t=o.turn,k=390/844,r=.11;P.press([c[0]+r,c[1]]);assert.equal(R.hold,'turn');for(let i=1;i<=24;i++){const g=i/24*Math.PI/2;R.point(c[0]+r*Math.cos(g),c[1]+r*k*Math.sin(g),true);P.frame()}P.up();P.wait(.4);const round=(o.turn-t)*57.3;assert.ok(Math.abs(round+90)<2,round.toFixed(0))
 const y=o.s.y1;P.tap(o.mesh.position);P.wait(1);assert.ok(Math.abs(-o.s.y0-y)<1e-9,'not turned over');P.tap(o.mesh.position);P.wait(1);R.quarter(1);P.wait(.8);const at=V(b.x,b.y,.03),u=P.at(at);assert.ok(u[0]>.08&&u[0]<.92&&u[1]>.2,'place at '+u);P.tap(at);P.until(()=>!B.held,5);assert.equal(o.where,'wall');return `a quarter round turns it ${(-round).toFixed(0)} degrees, the place at ${u.map(v=>v.toFixed(2))} of the picture`
})
await test('three quick taps with a thumb: up, over, down, also while it still rocks',()=>{
 const B=R.toy;let n=0,ok=0;for(let i=0;i<16&&n<4;i++){const b=P.choose('naive');if(!b)break;if(!P.set(b)){if(B.held){B.leave();P.wait(.5)}continue}const o=b.o;if(o.quiet||!B.topmost(o))continue;P.wait(.4);n++;const h=o.s.y1;P.tap(V(o.x,o.k.h+o.s.thick/2,o.z));P.until(()=>B.held===o&&o.phase==='carry',2);if(B.held!==o)continue;P.wait(.2);P.tap(o.mesh.position);P.wait(.7);const over=Math.abs(-o.s.y0-h)<1e-9;P.tap(V(b.x,b.y,.03));P.until(()=>!B.held,5);if(o.where==='wall'&&over)ok++;if(B.held){B.leave();P.wait(.5)}}
 assert.ok(n>1,'none rocked');assert.ok(ok>=n-1,ok+' of '+n);return ok+' of '+n
})
await test('the door too',()=>{R.go('door');P.wait(.4);const s=R.toy.s,x=AT.door;for(let i=0;i<8&&s.e>.036;i++){P.to([.7,.5],.2);P.press(V(x+s.e+.3,1.05,-.55));P.wait(.5);P.guide(()=>[-.5,0],2.2,()=>s.e<.036||P.mark[0]<.06,.3);if(s.e>.036){P.up();P.wait(.2)}}assert.ok(s.e<.036,'at '+s.e);P.guide(()=>[0,.092-s.y],2.5,()=>s.y>.0815,.3);P.guide(()=>[-.02-s.e,0],1.2,()=>Math.abs(s.e)<.004);const l=P.at(V(x,1.45,-.6));P.wait(.2);P.guide(()=>[0,-.10],1.8,()=>s.state==='hung');P.up();assert.equal(s.state,'hung');assert.ok(l[0]>.05&&l[0]<.7,'pin at '+l);return `upper pin at ${l.map(v=>v.toFixed(2))} of the picture`})

await test('from the clink straight up and let go: it hangs, wide and upright, without aiming',async()=>{
 for(const o of [{},{aspect:390/844,touch:true},{slow:true},{aspect:390/844,touch:true,slow:true}]){const P=await player({settle:.3,...o}),{R}=P;R.go('door');P.wait(.5);const s=R.toy.s,tall=!!o.touch
  for(let i=0;i<8&&s.e>.036;i++){P.to([.7,.5],.2);P.press(V(AT.door+s.e+(tall?.3:.45),1.05,-.55));P.wait(.5);P.guide(()=>[-.5,0],2.4,()=>s.e<.036||P.mark[0]<.06,.22);if(s.e>.036){P.up();P.wait(.2)}}
  // Once briskly, once by somebody who takes nine seconds for it.
  const m=[...P.mark],n=o.slow?540:42;for(let i=1;i<=n;i++){R.point(m[0],m[1]-.2*i/n,tall);P.frame()}P.wait(.8);R.release();P.wait(1.2);assert.equal(s.state,'hung',(tall?'upright':'wide')+(o.slow?' slowly':'')+' at '+s.e+' '+s.y)}
})

// ── The page ─────────────────────────────────────────────────────────────
// The program of the page itself, through the events a browser sends, with
// stand-ins for the document, the graphics card and the sound.
const at=(p,x,y,z)=>{const [w,h]=p.toys.renderer.size,c=V(x,y,z).project(p.toys.R.camera);return [(c.x+1)/2*w,(1-c.y)/2*h]},top=p=>{const {R,renderer}=p.toys,[w,h]=renderer.size,B=R.toys.stones;return B.stones.filter(o=>o.where==='heap'&&!B.covered(o)).find(o=>{const [x,y]=at(p,...o.mesh.position);return y>60&&B.pick(R.ray(x/w,y/h))?.stone===o})}
await test('the page: mouse, wheel, keys, buttons, sound',async()=>{
 const p=await page();p.run(2.6);const {R,renderer}=p.toys,B=R.toys.stones,o=top(p),go=(k,...v)=>p.pointer(k,...at(p,...v));assert.ok(renderer.drawn>150);go('pointermove',...o.mesh.position);go('pointerdown',...o.mesh.position);p.run(.05);go('pointerup',...o.mesh.position);p.run(.7);assert.ok(B.held===o,'another thing or nothing is held (told apart with ===: assert.equal on two meshes makes Node print the whole scene, 37 GB of it)')
 const t=o.turn;p.canvas.fire('wheel',{deltaY:100,deltaMode:0,timeStamp:1000});p.run(.5);assert.ok(Math.abs(Math.abs(o.turn-t)-Math.PI/2)<.02,'one notch '+(o.turn-t));for(let i=0;i<12;i++)p.canvas.fire('wheel',{deltaY:-9,deltaMode:0,timeStamp:3000+16*i});p.run(.5);assert.ok(Math.abs(o.turn-t)<.02,'a trackpad turns more than once')
 const y=o.s.y1;p.pointer('pointerdown',...at(p,...o.mesh.position),{button:2});p.pointer('pointerup',...at(p,...o.mesh.position),{button:2});p.run(.8);assert.ok(Math.abs(-o.s.y0-y)<1e-9,'the right button');p.win.fire('keydown',{code:'KeyF'});p.win.fire('keyup',{code:'KeyF'});p.run(.8);assert.ok(Math.abs(o.s.y1-y)<1e-9,'the key')
 const g=[.12,.16,.22,.3].map(w=>B.open(w)).find(g=>g),w=[g.x,g.y,.03];for(let i=0;i<40;i++){go('pointermove',...w);p.run(1/60)}go('pointerdown',...w);p.run(.05);go('pointerup',...w);p.run(4);assert.ok(o.where==='wall'||B.held===o)
 // A click on the sky, with the dust of the page in the way.
 if(B.held)B.leave();p.run(3);p.pointer('pointermove',640,40);p.pointer('pointerdown',640,40);p.run(.05);p.pointer('pointerup',640,40);p.run(.5);assert.ok(R.hands.right.on||R.hands.left.on,'a click on the sky is not answered')
 p.names[1].fire('click');p.run(.4);assert.equal(R.toy.name,'broom');assert.equal(p.names[1].attrs['aria-pressed'],true);const S=R.toy,lie=()=>S.leaves.filter(l=>Math.abs(l.x-AT.broom)<.15&&l.z>-.3&&l.z<.6).length,n=lie();go('pointerdown',AT.broom,0,.8);p.run(.3);for(let i=1;i<=40;i++){go('pointermove',AT.broom,0,.8-1.2*i/40);p.run(1/60)}go('pointerup',AT.broom,0,-.4);p.run(.5);assert.ok(lie()<n/3,n+' to '+lie())
 const x=R.me.x;p.win.fire('keydown',{code:'KeyD'});p.run(.5);p.win.fire('keyup',{code:'KeyD'});assert.ok(R.me.x>x+.3);p.names[2].fire('click');p.run(.4);const s=R.toy.s;go('pointerdown',AT.door+s.e+.5,1,-.55);p.run(.3);assert.equal(R.hold,'toy');p.win.fire('blur');assert.equal(R.hold,null)
 assert.ok(sound.calls>100);assert.deepEqual(sound.missing,[]);return `${sound.calls} sounds begun, none with a value that is no number, ${new Set(sound.files).size} sound files there`
})
await test('the page on a phone: a finger takes, a second one turns',async()=>{
 const p=await page({w:390,h:844});p.run(2.6);const {R}=p.toys,B=R.toys.stones,o=top(p),f=(k,id,x,y)=>p.pointer(k,x,y,{pointerId:id,pointerType:'touch'}),[x,y]=at(p,...o.mesh.position);f('pointerdown',1,x,y);p.run(.05);f('pointerup',1,x,y);p.run(1.4);assert.ok(B.held===o,'another thing or nothing is held (told apart with ===: assert.equal on two meshes makes Node print the whole scene, 37 GB of it)')
 const t=o.turn;f('pointerdown',1,60,700);f('pointerdown',2,200,700);for(let i=1;i<=20;i++){const a=i/20*.8;f('pointermove',2,60+140*Math.cos(a),700+140*Math.sin(a));p.run(1/60)}f('pointerup',2,157,800);f('pointerup',1,60,700);const d=(o.turn-t)*57.3;p.run(.5);const d2=(o.turn-t)*57.3;assert.ok(Math.abs(d)>40&&Math.abs(d)<95,d.toFixed(0));assert.ok(Math.abs(Math.abs(d2)%90)<2||Math.abs(Math.abs(d2)%90)>88,d2.toFixed(0));assert.ok(B.held===o,'it was put down (told apart with ===: assert.equal on two meshes makes Node print the whole scene, 37 GB of it)');let u=0,v=0;for(let y=560;y<840&&!v;y+=20)for(let x=20;x<380&&!v;x+=20){const h=B.pick(R.ray(x/390,y/844));if(h?.floor&&!h.stone&&!h.inHand)u=x,v=y}assert.ok(v,'no free ground');f('pointerdown',1,u,v);p.run(.05);assert.ok(B.held===o,'down before the finger lifts');f('pointerup',1,u,v);p.run(1);assert.ok(B.held===null,'still in the hands');assert.equal(o.where,'heap');return `46 degrees of two fingers turn it ${(-d2).toFixed(0)}`
})
await test('no word on the page but three names, nothing else of the game touched',isolation)
console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0)
