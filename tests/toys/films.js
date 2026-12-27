import * as T from 'three'
import {AT} from './room.js'
// Short scenes for the eye: before, during and after every movement. The same
// ones run without a page (strip.mjs) and in a real browser (film.js).
// snap() keeps the picture as it is now. all(n) keeps every nth one from here.
const V=(...a)=>new T.Vector3(...a),X=AT.broom,{cos,sin}=Math
const stroke=(P,a,b,s=.5)=>{P.to(V(X+a[0],0,a[1]),.25);P.press();P.wait(.05);P.to(V(X+b[0],0,b[1]),s);P.up()}
// Walk the door to its pins, in as many pulls as it takes.
const D=AT.door,walk=P=>{const s=P.R.toy.s,tall=P.touch;for(let i=0;i<8&&s.e>.036;i++){P.to([tall?.7:.6,.5],.2);P.press(V(D+s.e+(tall?.3:.45),1.05,-.55));P.wait(.5);P.guide(()=>[-.5,0],2.4,()=>s.e<.036||P.mark[0]<.06,.22);if(s.e>.036){P.up();P.wait(.2)}}}
const raise=(P,h,t=.8)=>{const m=[...P.mark],n=Math.round(t*60);for(let i=1;i<=n;i++){P.R.point(m[0],m[1]-h*i/n,P.touch);P.frame()}}
export const films={
 // A stroke to the door, then rest: the broom comes along.
 broom(P,snap,all){P.R.go('broom');P.wait(.8);snap();all(9);stroke(P,[-.2,.9],[.05,-.9],.6);all(15);P.wait(3);all(0)},
 // Close to the feet, along the left wall, at the end wall.
 near(P,snap,all){P.R.go('broom');P.wait(.8);all(10);stroke(P,[.1,1.35],[.1,.5],.5);P.wait(.4);stroke(P,[-.86,.9],[-.86,-.6],.6);P.wait(.4);stroke(P,[.8,-1.0],[-.1,-.7],.6);P.wait(.4);all(0)},
 // The last handful, and the look out.
 end(P,snap,all){P.R.go('broom');P.wait(.8);const L=P.R.toy.leaves;L.forEach((l,i)=>{if(i%12)Object.assign(l,{out:true,x:X-.3+.6*((i*37%100)/100),z:-1.5-.2*((i*53%100)/100),y:-.156,vx:0,vz:0})});all(20);stroke(P,[0,.6],[0,-.6],.5);P.wait(8);all(0);P.tap([.5,.8]);all(12);P.wait(1);all(0)},
 // Pressed beside the boards and drawn, and what the view does then.
 beside(P,snap,all){P.R.go('broom');P.wait(.8);snap();P.to([.97,.6],.3);P.press();P.wait(.05);all(8);P.to([.55,.75],.6);P.up();all(20);P.wait(1);all(0);
  // Far up beside it one still looks round, and comes back.
  P.to([.95,.05],.3);P.press();all(12);P.to([.5,.3],.5);P.up();P.wait(2);all(0)},
 // The door: how it stands, walked, lifted, on its pins.
 door(P,snap,all){P.R.go('door');P.wait(1);snap();all(24);walk(P);all(10);raise(P,.2);P.wait(.5);P.up();P.wait(1.4);all(0)},
 // Lifted not far enough, and let go.
 short(P,snap,all){P.R.go('door');P.wait(.5);walk(P);all(8);raise(P,.055);P.wait(.5);P.up();P.wait(1.6);all(0)},
 // Off its pins again: wide open, then upwards.
 off(P,snap,all){P.R.go('door');P.wait(.5);const s=P.R.toy.s,hold=()=>{P.press(V(D+cos(s.a)*.9,1.3,-.6+sin(s.a)*.9+.03));P.wait(.5)},up=(n,v)=>{const m=[...P.mark];for(let i=0;i<n;i++){P.R.point(m[0],m[1]-=v,P.touch);P.frame()}};Object.assign(s,{state:'hung',e:0,y:.014,a:.38,back:0,in:1});P.wait(2);all(20);
  hold();up(45,.006);P.wait(.3);P.up();P.wait(1);hold();up(50,.006);P.wait(.8);P.up();P.wait(1.4);all(0)},
 // Two stones as somebody lays them who only looks at their length: from the
 // moment the place is pressed until they lie.
 lay(P,snap,all){const B=P.R.toys.stones;P.R.go('stones');P.wait(.3);for(let i=0;i<2;i++){const b=P.choose('naive');if(!b)return;P.to(b.o.mesh.position,.3);all(12);P.tap(b.o.mesh.position);P.until(()=>B.held===b.o&&b.o.phase==='carry',2);P.to(V(b.x,b.y,.03),.4);P.wait(.2);all(7);P.tap(V(b.x,b.y,.03));P.until(()=>!B.held||B.held.phase==='carry'&&!B.goal,5);P.wait(.6);all(0);if(B.held){B.leave();P.wait(.4)}}},
 // The lightest and the heaviest that lie on top: taken, held, to the wall.
 weight(P,snap,all){const B=P.R.toys.stones,l=P.seen().filter(o=>!B.covered(o)).sort((a,b)=>a.s.mass-b.s.mass);for(const o of [l[0],l.at(-1)]){P.to(o.mesh.position,.3);all(8);P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',2);P.wait(.9);const p=B.open(),g=V(p.x,p.y,.03);all(12);P.to(g,.4);P.wait(.5);all(0);snap();B.leave();P.wait(.8)}},
 // Held and nothing done: its underside. Then a press on it: over it goes.
 over(P,snap,all){const B=P.R.toys.stones,o=P.seen()[1];P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',2);P.wait(1);snap();all(10);P.until(()=>o.roll<-.1,3);P.until(()=>!o.roll,3);all(0);P.wait(.3);all(6);P.tap(o.mesh.position);P.wait(1.1);all(0);B.leave()},
 // One that rocks: tried, a splinter shown at its joint, and then one put in.
 rock(P,snap,all){const B=P.R.toys.stones;for(let i=0;i<8;i++){const b=P.choose('naive');if(!b)return;const n=P.R.now;if(!P.set(b,()=>all(14))){all(0);B.leave();P.wait(.4);continue}if(b.o.quiet)continue;all(16);P.wait(5.2);all(14);P.chip(b.o,1);P.wait(.8);all(0);return}},
 // The last ones, the hole closed, a look along the wall to the next.
 close(P,snap,all){const B=P.R.toys.stones;for(let i=0;i<40&&!B.closed();i++){const b=P.choose('practised')||P.choose('naive');if(!b){P.wait(.5);continue}if(!P.set(b)&&B.held){B.leave();P.wait(.4)}}snap();all(24);P.wait(5);all(0)},
 // Pressed where there is nothing.
 miss(P,snap,all){for(const [u,v] of [[.5,.12],[.12,.30],[.85,.45]]){P.to([u,v],.2);snap();all(6);P.tap([u,v]);P.wait(.9);all(0);P.wait(.8)}P.R.go('broom');P.wait(.8);all(5);P.tap([.5,.08]);P.wait(.5);all(0);P.R.go('door');P.wait(.8);snap();all(7);P.tap([.2,.4]);P.wait(.9);all(0)}
}
