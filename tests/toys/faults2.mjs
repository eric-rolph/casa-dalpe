// node tests/toys/faults2.mjs [number ...]: what the second tester has found,
// one check for each, numbered on from faults.mjs. TOYS=<folder> looks at the
// toys of another copy, so that one sees that a check fails where the fault is.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const root=process.env.TOYS?pathToFileURL(process.env.TOYS.replace(/\\/g,'/').replace(/\/?$/,'/')).href:new URL('../../',import.meta.url).href
const {player,T}=await import(root+'tests/toys/play.mjs'),{listen,render,measure}=await import(root+'tests/toys/listen.mjs'),{AT}=await import(root+'tests/toys/room.js'),bed=await import(root+'src/works/bed.js'),{beads,digitFrame,BEADS,elbowOf}=await import(root+'src/hand.js')
const V=(...a)=>new T.Vector3(...a),{abs,min,max,hypot,cos,sin,PI,round,acos,atan2}=Math,only=process.argv.slice(2),deg=a=>(a*57.3).toFixed(0),cm=v=>(v*100).toFixed(1)
let now=()=>0,failed=0;const calls=listen(()=>now())
const test=async(n,name,f)=>{if(only.length&&!only.includes(String(n)))return;const t=performance.now();try{const said=await f();console.log('ok   '+n+' '+name+(said?'  '+said:''))}catch(e){failed++;console.log('FAIL '+n+' '+name+'  '+(e.code==='ERR_ASSERTION'?e.message.split('\n')[0]:e.stack.split('\n').slice(0,3).join(' ')))}if(process.env.TIME)console.log('     '+((performance.now()-t)/1000).toFixed(1)+' s')}
const KINDS={wide:{},phone:{aspect:390/844,touch:true}},each=async(f,o={})=>{const l=[];for(const k in KINDS){const P=await player({settle:.3,...KINDS[k],...o});now=()=>P.R.now;l.push(k+': '+await f(P,P.R,k==='phone'))}return l.join('; ')}
const px=tall=>tall?[390,844]:[1280,720],mw=new T.Matrix4(),m0=new T.Matrix4(),p0=V(),q0=new T.Quaternion()

// ── The door ─────────────────────────────────────────────────────────────
const D=AT.door,Z=-.6,WIDE=.95
// Hung, and standing open so far. Then a moment for it.
const hung=(P,R,a,t=1.4)=>{R.go('door');P.wait(.3);const S=R.toy,s=S.s;S.log=[];Object.assign(s,{state:'hung',e:0,y:.014,a:a/57.3,w:0,back:0,in:1,shut:a===0,off:null,put:0});P.wait(t);return S}
const edgeAt=(s,v=1.15,u=.92)=>V(D+cos(s.a)*u,v,Z+sin(s.a)*u+.01)
await test(12,'drawn up by its edge and then aside it comes off its pins, and leans beside them',()=>each((P,R,tall)=>{
 const said=[];for(const [up,side,t] of [[.35,.4,1.2],[.45,.7,.7],[.25,.3,1.6],[.42,.55,1]]){const S=hung(P,R,84),s=S.s;P.to(edgeAt(s),.3);assert.ok(P.press(),'missed');P.wait(.6);const m=[...P.mark];P.to([m[0],max(.02,m[1]-up)],.7);P.wait(.15);P.to([min(.98,m[0]+side),max(.02,m[1]-up)],t);P.wait(.3);const far=s.e;P.up();P.wait(4);
  assert.notEqual(s.state,'hung',`up ${up} and ${side} aside it hangs again, at most ${cm(far)} cm away`);assert.ok(s.e>.18&&s.back>.1&&s.a<.09&&s.y===0,`up ${up} and ${side} aside: ${s.state}, ${cm(s.e)} cm beside its pins, leaning ${deg(s.back)}, open ${deg(s.a)} degrees`);said.push(cm(s.e))
  // The same door goes on again.
 }return 'leans '+said.join(', ')+' cm beside them'
}))
await test(13,'with empty hands the free edge and the whole frame are in the picture, however far it stands open',()=>each((P,R,tall)=>{
 const see=(x,y,z)=>{const [u,v]=P.at(V(x,y,z));return u>0&&u<1&&v>0&&v<1},said=[];for(const a of [0,20,45,66,83,100]){const S=hung(P,R,a,.2),s=S.s;P.to(edgeAt(s,1.1),.2);P.press();P.wait(.9);P.up();P.wait(2.6)
  for(const [n,...p] of [['the left post',D,1.1,Z],['the right post',D+.96,1.1,Z],['the upper pin',D,1.42,Z],['the free edge',...edgeAt(s,1.1,WIDE).toArray()]])assert.ok(see(...p),`open ${deg(s.a)} degrees ${n} is at ${P.at(V(...p)).map(v=>v.toFixed(2))} of the picture`);said.push(deg(s.a))}
 // And whoever has looked round finds it again.
 const s=R.toy.s;for(const u of [.92,.08]){P.to([.5,.06],.2);P.press();if(R.hold==='look')P.to([u,.06],.4);P.up();P.wait(3);assert.ok(see(...edgeAt(s,1.1,WIDE).toArray()),'looked round, and it is gone')}
 return said.join(', ')+' degrees'
}))
await test(20,'a door that is drawn against the push comes, held by its edge',()=>each((P,R,tall)=>{
 const said=[];for(const [a,dir] of [[78,1],[100,1],[22,-1],[30,-1]]){const S=hung(P,R,a),s=S.s,was=s.a,back=a>50;
  // On its planks, a good hand away from the free edge.
  let u=.45,p=V(D+cos(s.a)*u,1.1,Z+sin(s.a)*u+(back?-.03:.03)),h=null;P.to(p,.3);P.press();P.wait(.35);const kind=R.toy.phase;const m=[...P.mark];P.to([min(.98,max(.02,m[0]+(back?.30:-.16))),min(.97,m[1]+(back?0:.05))],.8);P.wait(.5);const on=R.hands.right.key;P.up();P.wait(.2);const d=(s.a-was)*57.3
  assert.ok(back?d<-14:d>14,`at ${a} degrees drawn it goes ${d.toFixed(0)} (${kind}, ${on})`);assert.ok(/pull/.test(on||''),'the hand is '+on);P.wait(1);said.push(`${a} to ${deg(s.a)}`)}
 // At a flat angle its edge is as wide as a finger.
 const S=hung(P,R,87),s=S.s,[W,H]=px(tall),e=P.at(edgeAt(s,1.1,WIDE));let wide=0;for(let i=0;i<=(tall?40:20);i+=4){let ok=false;for(const k of [-1,1]){const r=R.ray(e[0]+k*i/W,e[1]),h=R.toy.pick(r);if(h){R.toy.down(r,h,tall);ok||=/edge/.test(R.toy.phase);R.toy.up()}}if(ok)wide=i;else break}assert.ok(wide>=(tall?40:20),`its edge is ${wide} pixels to one side`)
 return said.join(', ')+` degrees, the edge ${wide} px wide to a side`
}))
await test(21,'leaning it stands before the posts, and no iron comes through its planks',()=>each((P,R)=>{
 R.go('door');P.wait(1);const S=R.toy,s=S.s,least={post:9,iron:9};const look=()=>{S.leaf.updateMatrixWorld(true);for(let i=0;i<=24;i++)for(let j=0;j<=22;j++){p0.set(WIDE*i/24,1.76*j/22,-.022).applyMatrix4(S.leaf.matrixWorld);const x=p0.x-D;if(p0.y<1.90&&(x>-.15&&x<0||x>.95&&x<1.10))least.post=min(least.post,p0.z-(Z-.03));if(abs(x-.995)<.025&&abs(p0.y-1.045)<.0375)least.iron=min(least.iron,p0.z-(Z+.038))}}
 look();const first={...least};P.watch(look);P.to(V(D+s.e+.45,1.05,-.55),.3);P.press();P.wait(.5);P.guide(()=>[-.5,0],1.2,()=>s.e<.3||P.mark[0]<.05,.22);P.up();P.wait(1.6);P.watch(null)
 assert.ok(first.post>=0&&first.post<.02,`at first the planks are ${(first.post*-1000).toFixed(0)} mm inside the post`);assert.ok(least.post>-.004,`walked they go ${(least.post*-1000).toFixed(0)} mm into it`);assert.ok(least.iron>.004,`the keeper of the latch goes ${(-least.iron*1000).toFixed(0)} mm into the planks`)
 return `${(first.post*1000).toFixed(0)} mm before the post, the keeper ${(first.iron*1000).toFixed(0)} mm behind the planks`
}))
await test(22,'lifted off it keeps its angle, turns slowly while it is walked away, and is never without a hand',()=>each((P,R,tall)=>{
 const said=[];for(const a of [70,86,100]){const S=hung(P,R,a),s=S.s;P.to(edgeAt(s),.3);P.press();P.wait(.7);const m=[...P.mark];P.to([m[0],max(.02,m[1]-.3)],.6);const t0=S.log.find(l=>l[1]==='off its pins');assert.ok(t0,'not off');P.wait(.2);const a1=s.a;assert.ok(abs(a1*57.3-a)<12,`lifted it goes from ${a} to ${deg(a1)} degrees`)
  let fast=0,was=s.a,free=0,most=0,off=0,worst=0;P.watch(()=>{fast=max(fast,abs(s.a-was)*60*57.3);was=s.a;if(s.state==='lean'&&!S.want.right)return;
   // How far the nearer palm is from the door.
   let d=9;for(const L of [R.hands.right,R.hands.left]){if(!L.on)continue;p0.set(.07,0,0).applyMatrix4(L.world(mw)).applyMatrix4(m0.copy(S.leaf.matrixWorld).invert());d=min(d,hypot(max(0,-p0.x,p0.x-WIDE),max(0,-p0.y,p0.y-1.76),max(0,abs(p0.z)-.03)))}if(d>.10){free+=1/60;worst=max(worst,d<9?d:0)}else free=0;most=max(most,free)})
  P.to([min(.98,m[0]+.45),max(.02,m[1]-.3)],1.3);P.wait(.5);P.up();P.wait(2.8);P.watch(null);assert.ok(fast<61.5,`it turns with ${fast.toFixed(0)} degrees a second`);assert.ok(most<.22,`${most.toFixed(2)} s without a hand on it, ${cm(worst)} cm away`);assert.notEqual(s.state,'hung');said.push(`${fast.toFixed(0)} a second, ${most.toFixed(2)} s`)}
 return said.join('; ')
}))
await test(31,'the iron of the pins is heard beside the wood, and the floor also on a small loudspeaker',async()=>{
 const P=await player({settle:.1}),{R}=P,S=R.toys.door,s=S.s;now=()=>R.now;R.go('door');P.wait(.3);S.log=[];
 const loud=(a,b,f)=>{let m=0;for(let k=0;k<5;k++)m+=max(...render(f?calls.filter(f):calls,a,b).map(abs))/5;return m},db=v=>(20*Math.log10(v+1e-9)).toFixed(1)
 // Walked on by script, so that every sound comes as in the hand.
 const walk=()=>{for(let i=0;i<6&&s.e>.036;i++){P.to([.6,.5],.2);P.press(V(D+s.e+.45,1.05,-.55));P.wait(.5);P.guide(()=>[-.5,0],2.4,()=>s.e<.036||P.mark[0]<.06,.22);if(s.e>.036){P.up();P.wait(.2)}}}
 walk();P.guide(()=>[0,.092-s.y],2.5,()=>s.y>.0815,.3);P.guide(()=>[-.02-s.e,0],1.2,()=>abs(s.e)<.004);P.guide(()=>[0,-.10],1.8,()=>s.state==='hung');P.up();P.wait(.6);const at=n=>S.log.find(l=>l[1]===n)?.[0],metal=c=>c[1]==='tone'&&c[2]>1100||c[1]==='breath'&&c[2]>2500,lower=loud(at('lower pin')-.02,at('lower pin')+.05),t=at('hangs'),m=loud(t-.02,t+.12,metal),w=loud(t-.02,t+.12,c=>!metal(c))
 assert.ok(20*Math.log10(lower)>-19,`the eye over its pin has ${db(lower)} dB`);assert.ok(20*Math.log10(m/w)>-11,`when it hangs the iron has ${db(m)} dB beside ${db(w)} of the wood`)
 // From the hand to the floor.
 calls.length=0;Object.assign(s,{state:'lift',e:.7,y:.08,vy:0,a:0,back:0,in:0,up:true,off:null,put:0});P.wait(.6);const f=S.log.filter(l=>l[1]==='floor').at(-1);assert.ok(f);const all=render(calls,f[0]-.02,f[0]+.4),k=measure(all);assert.ok(k.phone/k.peak>.16,`on a small loudspeaker ${k.phone} of ${k.peak} is left of the floor`);return `the pin ${db(lower)} dB, iron ${db(m)} beside wood ${db(w)}, of the floor ${k.phone} of ${k.peak} is left above 400 Hz`
})
await test(33,'a press beside the door that is held is answered, and one just beside it takes it; the wall over the sill means the floor',()=>each((P,R,tall)=>{
 const [W,H]=px(tall),S=hung(P,R,60),s=S.s,e=P.at(edgeAt(s,1.1,WIDE)),far=(tall?40:20)/W;let k=1;if(R.toy.pick(R.ray(e[0]+.004,e[1]))&&R.toy.pick(R.ray(e[0]+far+.02,e[1])))k=-1
 P.to([e[0]+k*far,e[1]],.2);assert.ok(P.press(),`${tall?40:20} px beside its edge it is not meant`);P.up();P.wait(1)
 // On the sky, held for a second.
 P.to([.5,.08],.2);assert.ok(!P.press());let on=false;P.watch(()=>on||=R.hands.right.on||R.hands.left.on);P.wait(1);P.watch(null);P.up();assert.ok(on,'held for a second beside everything no hand comes');P.wait(1.5)
 R.go('broom');P.wait(.8);const X=AT.broom;for(const [x,y] of [[X-.75,.35],[X+.72,.6],[X-.6,.8]]){const a=P.at(V(x,y,-1.1));if(a[0]<0||a[0]>1||a[1]<0)continue;P.to(a,.2);const h=P.press();assert.ok(h&&R.hold==='toy',`on the wall beside the door, ${cm(y)} cm up, nothing is meant`);assert.ok(abs(h.point.x-x)<.12&&h.point.z<-1,`another place is meant: ${(h.point.x-x).toFixed(2)}, ${h.point.z.toFixed(2)}, ${y}`);P.wait(.3);P.to(V(X,0,-1),.5);P.up();P.wait(.6)}
 return 'yes'
}))

// ── The broom ────────────────────────────────────────────────────────────
const X=AT.broom,sill=-1.1,lies=S=>S.leaves.filter(l=>!l.out),STROKES=[[0,.3,0,-.8,.7],[-.6,-1,.6,-1,.8],[.6,-1,-.6,-1,.8],[-.85,-.95,0,-1.05,.7],[-.6,.2,.6,.2,.6],[0,-.9,0,.2,.7],[.7,-.9,-.4,-.9,.6]]
await test(15,'both hands stay on the broom in every stroke, and it is not flung',()=>each((P,R)=>{
 R.go('broom');P.wait(1);const S=R.toy;let worst=0,quick=0,elbow=0,which=0,last=null,lp=null;const said=[];
 for(let i=0;i<STROKES.length;i++){const [a,b,c,d,t]=STROKES[i];if(i===6){P.to(V(X-.6,0,.2),.3);P.press();P.wait(.05);P.to(V(X-.6,0,-.8),.5);P.up();P.wait(.35)}
  last=null;P.watch(()=>{for(const k of ['right','left']){const L=R.hands[k],w=S.want[k];if(!L.on||!w)continue;const d=p0.setFromMatrixPosition(L.world(mw)).distanceTo(V().setFromMatrixPosition(w.m));if(d>worst){worst=d;which=i}}const h=V(S.h.x,0,S.h.z);if(last)quick=max(quick,h.distanceTo(last)*60);last=h})
  P.to(V(X+a,0,b),.3);P.press();P.wait(.1);P.to(V(X+c,0,d),t);P.wait(.1);P.up();P.wait(.8);P.watch(null);P.wait(1.2)}
 assert.ok(worst<.012,`in stroke ${which} a hand is ${cm(worst)} cm beside the shaft`);assert.ok(quick<4,`it flies with ${quick.toFixed(1)} m a second`);return `at most ${(worst*1000).toFixed(0)} mm beside the shaft, ${quick.toFixed(1)} m/s`
}))
await test(19,'leaves that are pressed against the wall beside the opening run along it and out',()=>each((P,R)=>{
 R.go('broom');P.wait(.5);const S=R.toy,said=[];for(const side of [-1,1]){S.refresh();S.leaves.forEach((l,i)=>i<60?Object.assign(l,{out:false,x:X+side*(.52+.34*((i*7%60)/60)),z:-1.06+.22*((i*11%60)/60),y:0,vx:0,vz:0}):Object.assign(l,{out:true,x:X,z:-2,y:-.156,vx:0,vz:0}));
  const n=lies(S).length;for(let i=0;i<4;i++){S.gust.t=9;const x=X+side*[.72,.62,.70,.6][i];P.to(V(x,0,-.55),.25);P.press();P.wait(.06);P.to(V(x,0,-1.12),.35);P.wait(.05);P.up();P.wait(.5)}
  const left=lies(S).length;assert.ok(left<n*.55,`${left} of ${n} still lie in the corner after four strokes`);said.push(`${n} to ${left}`)}
 return said.join(', ')+' after four strokes'
}))
await test(23,'the floor stays under the hand while the feet go after it, and after a rest one sees all that is left',()=>each((P,R,tall)=>{
 const [W,H]=px(tall),said=[];R.go('broom');P.wait(1);const S=R.toy;for(const [a,b,c,d] of [[0,.3,0,-.8],[-.6,.2,.6,.2],[-.6,-1,.6,-1]]){const f=V(X+a,0,b);P.to(f,.3);P.press();P.wait(.5);const s=P.at(f),e=P.at(V(X+c,0,d));let most=0;P.watch(()=>{const q=P.at(f);most=max(most,hypot((q[0]-s[0])*W,(q[1]-s[1])*H))});P.to(e,.7);P.watch(null);P.up();said.push(most);P.wait(2.5)}
 assert.ok(max(...said)<(tall?130:190),`the floor runs ${said.map(v=>v.toFixed(0)).join(', ')} px away under the stroke`)
 // A few leaves and dirty boards here and there, and a second of rest.
 const see=[];for(const [x,z] of [[-.7,1.0],[.7,.2],[-.6,-.9],[.75,1.2]]){S.refresh();S.leaves.forEach((l,i)=>i<30?Object.assign(l,{out:false,x:X+x+.12*sin(i*5),z:z+.12*cos(i*3),y:0,vx:0,vz:0}):Object.assign(l,{out:true,x:X,z:-2,y:-.156}));S.field.dust.fill(.05);const f=S.field;for(let j=0;j<f.h;j++)for(let i=0;i<f.w;i++)if(hypot(i*f.cell-.9+x*.8,j*f.cell-1.1+z*.5)<.16)f.dust[j*f.w+i]=.8;f.dirty=true
  P.to(V(X,0,-.2),.2);P.press();P.wait(.2);P.to(V(X,0,-.4),.2);P.up();P.wait(5);const out=[...lies(S).map(l=>[l.x,l.z]),[X-x*.8,-z*.5]].filter(([x,z])=>{const [u,v]=P.at(V(x,0,z));return u<0||u>1||v<0||v>1}).length;see.push(out)}
 assert.ok(max(...see)<=1,`after a rest ${see.join(', ')} of 31 are outside the picture`);return `at most ${max(...said).toFixed(0)} px, all in the picture`
}))
await test(24,'when it is over no dirt is seen: no patches, no prints, nothing at the sill',()=>each((P,R)=>{
 R.go('broom');P.wait(.5);const S=R.toy,f=S.field;S.refresh();S.leaves.forEach((l,i)=>i<12?0:Object.assign(l,{out:true,x:X,z:-2,y:-.156,vx:0,vz:0}))
 // Swept as people sweep, with prints where the head came down.
 for(let i=0;i<8;i++){const x=X+[-.7,-.35,0,.35,.7,0,.2,-.2][i];P.to(V(x,0,.3),.2);P.press();P.wait(.05);P.to(V(x*.6+X*.4,0,-1.1),.45);P.up();P.wait(.15)}
 // At the lift near the sill what it carried went over it.
 let line=0,n=0;for(let i=0;i<60;i++){line+=f.dust[f.at(X-.3+.01*i,-1.1+.05)];n++}const print=line/n;for(let i=0;i<900&&!(lies(S).length===0&&S.gust.last!==true);i++)P.frame();P.wait(3);const p=f.patches?f.patches(.12).length:-1,mean=f.dust.reduce((a,b)=>a+b,0)/f.dust.length,most=[...f.dust].sort((a,b)=>b-a)[60];assert.equal(lies(S).length,0);assert.ok(mean<.06&&most<.12,`${(mean*100).toFixed(0)} % of the dust stays, up to ${(most*100).toFixed(0)}`);assert.ok(print<.55,`a line of ${print.toFixed(2)} at the sill`);return `${(mean*100).toFixed(0)} % left, at most ${(most*100).toFixed(0)}`
}))
await test(25,'at the end one sees the pile outside and then the bare boards, not the sky',()=>each((P,R)=>{
 R.go('broom');P.wait(.5);const S=R.toy;S.refresh();S.leaves.forEach((l,i)=>Object.assign(l,{out:true,x:X-.3+.6*((i*37%100)/100),z:-1.45-.5*((i*61%100)/100),y:-.156,vx:0,vz:0,hold:9}));S.field.dust.fill(.03);S.field.dirty=true;P.to(V(X,0,.3),.3);P.press();P.wait(.1);P.to(V(X,0,.1),.2);P.up()
 // How much of the picture is boards, and how much is nothing at all.
 const ray=new T.Raycaster();ray.camera=R.camera;const look=()=>{let none=0,boards=0,n=0;for(let j=0;j<12;j++)for(let i=0;i<9;i++){const r=R.ray((i+.5)/9,(j+.5)/12),t=r.direction.y<-.01?-r.origin.y/r.direction.y:99,z=r.origin.z+r.direction.z*t,x=r.origin.x+r.direction.x*t;n++;ray.set(r.origin,r.direction);if(z>-1.1&&abs(x-X)<.9)boards++;else if(!ray.intersectObjects(R.scene.children,true).length)none++}return [boards/n,none/n]}
 let pile=0,bare=0,none=0;for(let i=0;i<600;i++){P.frame();const [u,v]=P.at(V(X,-.14,-1.65));if(u>.2&&u<.8&&v>.25&&v<.75)pile+=1/60;if(i%60===30){const [b,k]=look();if(i>420)bare=max(bare,b);if(i>90)none=max(none,k)}}
 const s=`${pile.toFixed(1)} s the pile, then ${(bare*100).toFixed(0)} % boards, never more than ${(none*100).toFixed(0)} % nothing`;assert.ok(pile>1.2&&none<.40&&bare>.30,s);return s
}))
await test(27,'on the phone the sleeves leave the floor free',async()=>{
 const P=await player({settle:.3,...KINDS.phone}),{R}=P;R.go('broom');P.wait(1);const ray=new T.Raycaster();ray.camera=R.camera;let most=0,when='',sum=0,n=0
 const cover=()=>{let c=0;for(const L of [R.hands.right,R.hands.left]){if(!L.on)continue;L.group.updateMatrixWorld(true);L.sleeve.mesh.material.side=T.DoubleSide;L.sleeve.mesh.geometry.computeBoundingSphere();for(let j=0;j<26;j++)for(let i=0;i<12;i++){const r=R.ray((i+.5)/12,(j+.5)/26);ray.set(r.origin,r.direction);ray.near=.04;if(ray.intersectObject(L.sleeve.mesh,false).length)c++}}return c/312}
 for(const [a,b,c,d,t] of STROKES){let i=0;P.watch(()=>{if(i++%6)return;const v=cover();sum+=v;n++;if(v>most){most=v;when=`${[a,b,c,d]} ${(i/60).toFixed(2)}`}});P.to(V(X+a,0,b),.3);P.press();P.wait(.1);P.to(V(X+c,0,d),t);P.wait(.1);P.up();P.wait(.6);P.watch(null)}
 assert.ok(most<=.12,`they cover up to ${(most*100).toFixed(0)} % of the picture (${when}), ${(sum/n*100).toFixed(0)} on average`);return `at most ${(most*100).toFixed(0)} %, on average ${(sum/n*100).toFixed(1)}`
})
console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0)
