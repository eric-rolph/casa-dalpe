import * as T from 'three'
import {rocks,stone,dice} from '../../src/works/bed.js'
// Somebody who plays the toys at 60 pictures a second: looks through the camera
// and points at places in the picture. Runs without a page and in one.
export function person(R,{touch=false,seed=3}={}){
 const dt=1/60,p=new T.Vector3(),mark=R.mark;let watch=null
 const P={R,mark,touch,
  frame(n=1){for(let i=0;i<n;i++){R.tick(dt);watch?.()}},
  wait(s){P.frame(Math.round(s/dt))},
  at(v){R.camera.updateMatrixWorld();p.copy(v).project(R.camera);return [(p.x+1)/2,(1-p.y)/2]},
  // The hand on the mouse moves with a start and an end.
  to(v,s=.25){const a=[...mark],n=Math.max(1,Math.round(s/dt));for(let i=1;i<=n;i++){const e=i/n,k=e*e*(3-2*e),b=v.isVector3?P.at(v):v;R.point(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,touch);P.frame()}},
  // The eye sees what is still missing, the hand goes on until it is right:
  // at most a third of the picture a second.
  guide(err,t,done=()=>false,most=.35){let vx=0,vy=0;for(let i=Math.round(t/dt);i--&&!done();){const [x,y]=err();vx+=(Math.max(-most,Math.min(most,x*1.6))-vx)*.18;vy+=(Math.max(-most,Math.min(most,-y*4))-vy)*.18;R.point(Math.max(.02,Math.min(.98,mark[0]+vx*dt)),Math.max(.02,Math.min(.98,mark[1]+vy*dt)),touch);P.frame()}},
  press(v){if(v){const b=v.isVector3?P.at(v):v;R.point(...b,touch)}return R.press(...mark,touch)},
  up(){R.release()},
  tap(v,s=.07){const h=P.press(v);P.wait(s);P.up();return h},
  watch(f){watch=f}
 }
 const B=R.toys.stones,V=(...a)=>new T.Vector3(...a),r=dice(seed*7+1),{min,max,abs,PI,cos}=Math
 // Stones that can be seen and taken now, with none on top of them.
 P.sees=o=>B.pick(new T.Ray(R.camera.position.clone(),o.mesh.position.clone().sub(R.camera.position).normalize()))?.stone===o
 P.seen=()=>B.stones.filter(o=>o.where==='heap'&&o.bay===B.bay&&!B.covered(o)&&P.sees(o))
 // How the stone would look from its other side.
 const other=s=>{const s2=stone({ring:s.ring.map(p=>({x:p.x,z:-p.z,in0:p.in1,in1:p.in0,y0:-p.y1,y1:-p.y0,c0:p.c1,c1:p.c0})).reverse(),y0:-s.y1,y1:-s.y0},s.seed);s2.bad=[s.bad[1],s.bad[0]];return s2}
 // Three people. The first one takes what fits by its length and lays it as it
 // comes. The second one also looks at the height that is missing and at the
 // underside. The third one has the eye that comes with a hundred stones.
 P.choose=(kind='practised')=>{for(const w of [.12,.16,.22,.30]){const p=B.open(w),b=p&&choose(kind,p);if(b)return b}return null}
 const choose=(kind,p)=>{
  const w=p.b-p.a,miss=min(...[p.left,p.right,p.room].filter(v=>v>.012));let b=null
  // What has just gone over there is not tried a second time in the same way.
  const key=p.x.toFixed(1)+p.y.toFixed(2)
  for(const o of P.seen()){
   const up=o.mesh.matrixWorld.elements[5]>0
   for(const over of kind==='naive'?[0]:[0,1])for(const quarter of kind==='naive'&&o.s.size.x<w?[0]:[0,1]){
    const s=over===(up?0:1)?o.s:other(o.s),L=quarter?s.size.z:s.size.x,D=quarter?s.size.x:s.size.z,left=w-L;if(left<-.012||D>.42||o.tried?.has(key+over+quarter))continue
    const x=p.a+(left<.05?w/2:L/2+.002)
    let g=left>.05&&left<.12?.02:0
    if(kind==='naive')g+=left*.5+r()*.1
    else{const h=abs(s.thick-miss);g+=h<.012?0:h*.5;g+=s.bad[0]?.03:0;g+=s.bad[1]?.006:0;g+=left*.02;g+=r()*.004
     if(kind==='practised'){const k=B.place(o.s===s?s:s,x,0,quarter*PI/2);if(!k.ok)continue;g+=rocks(s,k.yaw,k.list,k.still).give*3}}
    if(!b||g<b.g)b={o,over,quarter,x,y:p.y,g,p,key:key+over+quarter}
   }
  }
  return b
 }
 P.until=(f,most=4)=>{let t=0;while(!f()&&t<most){P.frame();t+=dt}return t}
 // Take it, turn it in the hands, lay it down. q: how much time is taken.
 P.set=(b,q=1)=>{
  const {o}=b,at=V(b.x,b.y,.03);P.to(o.mesh.position,.32*q);P.tap(o.mesh.position);if(P.until(()=>B.held===o&&o.phase==='carry',2)>1.9){(o.tried??=new Set()).add(b.key);return false}
  if(b.over){P.wait(.1*q);touch?P.tap(o.mesh.position):R.flip();P.wait(.15*q)}
  if(b.quarter){P.wait(.1*q);R.quarter(1);P.wait(.1*q)}
  P.to(at,.42*q);P.wait(.12*q);P.tap(at);P.until(()=>B.held!==o||o.phase==='carry'&&!B.goal,5);if(o.where!=='wall')(o.tried??=new Set()).add(b.key);return o.where==='wall'
 }
 // The eye looks along the front of a stone for the place that opens furthest
 // while the other hand leans.
 P.gap=(o,x)=>{const u=x-o.x,c=cos(o.yaw),n=Math.sin(o.yaw);for(let v=.2;v>0;v-=.006){const p=u*c-v*n,q=u*n+v*c;if(!o.s.inside(p,q,.008))continue;return o.k.h+o.k.a*u+o.k.b*v+o.s.under(p,q)-B.height(x,o.z+v,o)}return 0}
 P.chip=(o,times=2)=>{
  for(let turn=0;turn<times&&!o.quiet&&o.where==='wall'&&B.topmost(o);turn++){
   const c=B.chips.filter(c=>c.where==='floor'&&c.bay===B.bay&&P.sees(c)).sort((a,b)=>b.thick-a.thick)[0];if(!c)return false;P.to(c.mesh.position,.3);P.tap(c.mesh.position);P.until(()=>B.chip,1)
   const w=B.reachOf(o.s,o.yaw).x,look=x=>{P.to(V(x,o.k.h,o.z+.15),.3);P.wait(.35);return P.gap(o,x)},l=[-.36,.36].map(k=>[look(o.x+w*k),o.x+w*k]).sort((a,b)=>b[0]-a[0])[0]
   if(l[0]<.0012){P.tap(c.home);P.wait(.2);return false}
   P.to(V(l[1],o.k.h,o.z+.15),.3);P.wait(.3);P.tap();P.until(()=>!B.chip&&!B.held||B.chip&&!B.chip.go,3);if(B.chip){P.tap(c.home);P.wait(.2)}P.wait(.1)
  }
  return o.quiet}
 return P
}
