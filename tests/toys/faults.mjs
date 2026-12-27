// node tests/toys/faults.mjs [number ...]: what a tester has found, one check
// for each. TOYS=<folder> looks at the toys of another copy instead of these,
// so that one sees that a check fails where the fault still is.
import assert from 'node:assert/strict'
import {pathToFileURL,fileURLToPath} from 'node:url'
const root=process.env.TOYS?pathToFileURL(process.env.TOYS.replace(/\\/g,'/').replace(/\/?$/,'/')).href:new URL('../../',import.meta.url).href
const {player,T}=await import(root+'tests/toys/play.mjs'),{listen,render,measure}=await import(root+'tests/toys/listen.mjs'),{AT}=await import(root+'tests/toys/room.js'),bed=await import(root+'src/works/bed.js'),{beads,digitFrame,BEADS}=await import(root+'src/hand.js')
const V=(...a)=>new T.Vector3(...a),{abs,min,max,hypot,cos,sin,PI,round}=Math,only=process.argv.slice(2),deg=a=>(a*57.3).toFixed(0),cm=v=>(v*100).toFixed(1)
let now=()=>0,failed=0;const calls=listen(()=>now())
const test=async(n,name,f)=>{if(only.length&&!only.includes(String(n)))return;try{const said=await f();console.log('ok   '+n+' '+name+(said?'  '+said:''))}catch(e){failed++;console.log('FAIL '+n+' '+name+'  '+(e.code==='ERR_ASSERTION'?e.message.split('\n')[0]:e.stack.split('\n').slice(0,3).join(' ')))}}
const KINDS={wide:{},phone:{aspect:390/844,touch:true}},each=async(f,o={})=>{const l=[];for(const k in KINDS){const P=await player({settle:.3,...KINDS[k],...o});now=()=>P.R.now;l.push(k+': '+await f(P,P.R,k==='phone'))}return l.join('; ')}
// From the shoulder, where it is in a body, to the wrist: an arm has 58 cm of
// bones, and the shoulder comes 28 cm after it when one leans into it.
const mw=new T.Matrix4(),sh=V(),wrist=V(),ARM=.86
const reach=(R,L)=>{const a=R.me.yaw,x=.185*L.side,z=.05,p=R.camera.position;sh.set(p.x+x*cos(a)+z*sin(a),p.y-.215,p.z-x*sin(a)+z*cos(a));L.world(mw);return wrist.set(-.021,0,0).applyMatrix4(mw).distanceTo(sh)}
const arms=R=>[R.hands.right,R.hands.left].filter(L=>L.on&&L.u>=1)
const X=AT.broom,lies=S=>S.leaves.filter(l=>!l.out)

// ── The broom ────────────────────────────────────────────────────────────
await test(1,'a stroke that begins beside the boards sweeps, and the view stays or comes back',()=>each((P,R,tall)=>{
 R.go('broom');P.wait(1);const S=R.toy,yaw=R.camera.rotation.y,pitch=R.camera.rotation.x,out=[]
 // A hand's breadth beside the boards, on both sides and behind the door sill.
 for(const [x,z] of [[X+1.05,.3],[X-1.05,.1],[X+1.15,-.2],[X-.7,-1.35]]){const a=P.at(V(x,0,z));if(a[0]<.01||a[0]>.99)continue;P.to(a,.25);P.press();assert.equal(R.hold,'toy',`pressed at ${cm(x-X)}, ${cm(z)} it holds the view`);let down=false;P.watch(()=>down||=S.h.down);P.wait(.1);P.to(V(X,0,min(z,.2)-.4),.5);P.up();P.watch(null);assert.ok(down,'the broom stays up');P.wait(.4);out.push(1)}
 assert.ok(out.length>1,'nothing beside the boards in the picture')
 // Who really looks round comes back by himself.
 P.wait(2);for(const [a,b] of [[[.5,.04],[.95,.3]],[[.5,.04],[.06,.02]]]){P.to(a,.2);P.press();if(R.hold!=='look'){P.up();continue}P.to(b,.4);const far=abs(R.camera.rotation.y-yaw)*57.3;P.up();P.wait(3.2);const left=abs(R.camera.rotation.y-yaw)*57.3;assert.ok(far>8,'looked round '+far.toFixed(0));assert.ok(left<2.5&&abs(R.camera.rotation.x-pitch)*57.3<2.5,`turned ${far.toFixed(0)} degrees, after three seconds still ${left.toFixed(0)}`);out.push(far)}
 return `${out.length-2} strokes from beside it, looked round ${out.slice(-2).map(v=>v.toFixed(0)).join(' and ')} degrees and back`
}))
await test(2,'both arms stay arms, in every stroke and at rest, and the broom comes along',()=>each((P,R)=>{
 R.go('broom');P.wait(1);const S=R.toy;let most=0,when='',far=0,rest=0,n=0;P.watch(()=>{for(const L of arms(R)){const d=reach(R,L);n++;if(d>most){most=d;when=(R.hold?'in a stroke':'at rest')+' '+R.now.toFixed(1)}}if(!R.hold)rest+=1/60;else rest=0;if(rest>1.6)far=max(far,hypot(S.h.x-R.game.eye.x,S.h.z-R.game.eye.z))})
 for(let i=0;i<9;i++){const x=X-.5+(i*.37)%1;P.to(V(x,0,.7-.1*(i%3)),.25);P.press();P.wait(.05);P.to(V(X+(x-X)*.5,0,-.6),.5);if(i%2)P.to(V(X,0,-1.2),.3);P.up();P.wait(i%3?.2:2.6)}
 P.wait(4);assert.ok(n>600,'both hands are on it');assert.ok(most<ARM,`the wrist is ${cm(most)} cm from the shoulder ${when}`);assert.ok(far<1.3,`the broom stays ${cm(far)} cm away`);return `at most ${cm(most)} cm from shoulder to wrist, at rest the broom ${cm(far)} cm away`
}))
await test(8,'the last handful goes by itself, wherever it lies, and then one looks out',()=>each((P,R)=>{
 const said=[];for(let seed=0;seed<3;seed++){R.go('broom');P.wait(.5);R.toy.refresh();const S=R.toy
  // Along the walls, at the end wall, in the corners.
  S.leaves.forEach((l,i)=>{if(i<25){const w=i%4;Object.assign(l,{x:w===0?X-.87:w===1?X+.87:X-.85+1.7*((i*37+seed*13)%100)/100,z:w<2?-1.05+2.4*((i*53+seed*29)%100)/100:w===2?-1.07:-.9+.4*(i%5)/5,vx:0,vz:0,vy:0,y:0,under:0})}else Object.assign(l,{out:true,x:X,z:-1.6,y:-.156,vx:0,vz:0})})
  P.to(V(X,0,.4),.3);P.press();P.wait(.1);P.to(V(X,0,-.2),.4);P.up();const t=R.now;while(R.now-t<9&&lies(S).length)P.frame();assert.equal(lies(S).length,0,lies(S).length+' of 25 stay');const bare=R.now-t,z=R.me.z;P.wait(3);const [pu,pv]=P.at(V(X,-.14,-1.62));assert.ok(z-R.me.z>.15||R.me.z<.2,'does not step to the door');assert.ok(pu>.25&&pu<.75&&pv>.2&&pv<.7,`does not look out: the pile is at ${pu.toFixed(2)}, ${pv.toFixed(2)}`);said.push(bare.toFixed(1))

  // Any press ends it, also one beside the boards: the broom is there again.
  if(seed===1){P.tap([.5,.12]);P.wait(1.6);const [u,v]=P.at(S.group.children.find(o=>o.isGroup).getWorldPosition(V()));assert.ok(u>0&&u<1&&v>0&&v<1&&R.camera.getWorldDirection(V()).y<-.5,`a press beside the boards leaves one looking out: ${R.camera.getWorldDirection(V()).y.toFixed(2)}, the broom at ${u.toFixed(2)}, ${v.toFixed(2)}`)}
  P.to(V(X,0,.2),.3);P.press();P.wait(.8);P.up();P.wait(1.5)}
 return 'bare after '+said.join(', ')+' s'
}))

// ── The stones ───────────────────────────────────────────────────────────
// Lay as somebody does who takes what fits and lets it rock.
const closeOne=(P,R,kind,most=150)=>{const B=R.toys.stones,T0=R.now;while(!B.closed()&&R.now-T0<most){const b=P.choose(kind)||P.choose('naive');if(!b){P.wait(.4);continue}P.set(b);if(B.held){B.leave();P.wait(.4)}}return B.closed()}
await test(7,'when the hole is closed one steps back at once, also when the last stone rocks',async()=>{
 const said=[];let rocky=0;for(const seed of [3,6,13,21,31,40]){const P=await player({settle:.3,seed}),{R}=P,B=R.toys.stones;now=()=>R.now;if(!closeOne(P,R,'naive'))continue;P.until(()=>!B.held&&!B.live.size,4);const last=B.laid.filter(o=>o.by==='hand').sort((a,b)=>b.put-a.put)[0],odd=!last.quiet,z=R.me.z,t=R.now;while(R.now-t<7&&R.me.z<z+.02)P.frame();const s=R.now-t;said.push((odd?'rocks ':'quiet ')+s.toFixed(1));if(odd)rocky++;assert.ok(s<1.6,`${odd?'the last one rocks: ':''}after ${s.toFixed(1)} s`);if(said.length>3&&rocky)break}
 assert.ok(rocky,'none of the last ones rocked');return said.join(', ')+' s'
})
// How far a stone is drawn beside the way it lies when nobody leans on it.
const tilts=(()=>{const up=V();return o=>{up.set(0,1,0).applyQuaternion(o.mesh.quaternion);const st=o.bed?.still||{a:0,b:0};return hypot(-up.x/up.y-st.a,-up.z/up.y-st.b)*57.3}})()
await test(4,'what rocks tips so far that an eye sees it, is held there for half a second, and stays crooked',async()=>{
 const said=[],q=V(),inv=new T.Matrix4(),t=new Float32Array(16),qq=new T.Quaternion(),b=new Float32Array(BEADS*4);let rocks=0,still=0,looks=0,on=0
 for(const k in KINDS)for(const seed of k==='wide'?[3,6,13]:[3,13]){const P=await player({settle:.3,seed,...KINDS[k]}),{R}=P,B=R.toys.stones;now=()=>R.now
  for(let i=0;i<8;i++){const c=P.choose('naive');if(!c)break;const o=c.o,l=[];let run=0,most=0,deep=0
   P.watch(()=>{if(o.phase!=='test'||!o.bed)return;const d=tilts(o);run=d>3.2?run+1/60:0;most=max(most,run);l.push(d);for(const [u,v,h] of o.bed.list){q.set(0,1,0).applyQuaternion(o.mesh.quaternion);deep=min(deep,o.mesh.position.y-q.x/q.y*u-q.z/q.y*v-h)}
    // The palm lies three fingers inside the edge, on the side that goes down,
    // and the fingers lie on the stone or bend over its far edge.
    if(o.quiet)return;for(const L of arms(R)){if(!L.key.startsWith('palm'))continue;looks++;L.world(mw);inv.copy(o.mesh.matrixWorld).invert();q.set(.07,0,0).applyMatrix4(mw).applyMatrix4(inv);let ok=o.s.inside(q.x,q.z,.026);const c=cos(o.yaw),n=sin(o.yaw);if(o.at&&(q.x*c+q.z*n)*o.at[0]+(-q.x*n+q.z*c)*o.at[1]<=0)ok=false;let tips=0;for(let f=0;f<4;f++){beads(f,L.a[3*f],L.a[3*f+1],L.a[3*f+2],digitFrame(f,L.a,qq),b);const i=4*BEADS-4;q.set(b[i],b[i+1],b[i+2]).applyMatrix4(mw).applyMatrix4(inv);if(q.y-o.s.over(q.x,q.z)<(o.s.inside(q.x,q.z,-.004)?.014:.026))tips++}if(ok&&tips>=3)on++}})
   const lies=P.set(c);P.watch(null);if(!lies){if(B.held){B.leave();P.wait(.4)}continue}P.wait(1.2);const left=tilts(o);assert.ok(deep>-.002,`it goes ${(deep*-1000).toFixed(1)} mm into what lies below`)
   if(o.quiet){still++;q.set(0,1,0).applyQuaternion(o.mesh.quaternion);const odd=hypot(-q.x/q.y-o.k.a,-q.z/q.y-o.k.b)*57.3;assert.ok(odd<.3&&left<2.2,`${k} ${seed}: a quiet one lies ${left.toFixed(1)} degrees crooked`)}else{rocks++;assert.ok(most>.5,`${k} ${seed}: gives ${(o.give*1000).toFixed(1)} mm, for ${most.toFixed(2)} s one sees it, at most ${max(...l).toFixed(1)} degrees`);assert.ok(left>2.6,`${k} ${seed}: gives ${(o.give*1000).toFixed(1)} mm and lies only ${left.toFixed(1)} degrees crooked`);said.push([max(...l),most,left])}}}
 assert.ok(rocks>8&&still>8,`${rocks} rock, ${still} are quiet`);assert.ok(on/looks>.95,`only in ${round(on/looks*100)} % of the looks the palm and the fingers lie on the corner that gives`)
 return `${rocks} that rock tip at least ${min(...said.map(v=>v[0])).toFixed(1)} degrees for ${min(...said.map(v=>v[1])).toFixed(2)} s and stay at least ${min(...said.map(v=>v[2])).toFixed(1)} degrees crooked, ${still} quiet ones lie flat`
})
await test(5,'what is stacked stays stacked, here and at the next holes, also when one is taken from it',async()=>{
 const said=[];for(const k in KINDS)for(const seed of k==='wide'?[3,6,13,21]:[3,6]){const P=await player({settle:0,seed,...KINDS[k]}),{R}=P,B=R.toys.stones;now=()=>R.now;const all=()=>B.stones.filter(o=>o.where==='heap').map(o=>[o,o.mesh.position.clone(),o.mesh.quaternion.clone()]),far=(l,f)=>max(0,...l.filter(([o])=>f(o)&&o.where==='heap').map(([o,p,q])=>o.mesh.position.distanceTo(p)*1000+o.mesh.quaternion.angleTo(q)*100))
  P.wait(1);let l=all();P.wait(30);const slabs=far(l,o=>o.cap),rest=far(l,o=>!o.cap);assert.ok(slabs<4,`${k} ${seed}: untouched for half a minute the slabs go ${slabs.toFixed(0)} mm`);assert.ok(rest<4,`${k} ${seed}: untouched for half a minute the heap goes ${rest.toFixed(0)} mm`)
  // One lies on the other: nothing hangs in the air, nothing is inside another.
  const pile=B.bay.heap.filter(o=>o.cap).sort((a,b)=>a.mesh.position.y-b.mesh.position.y);let y=0;for(const o of pile){const low=o.mesh.position.y-o.s.thick/2;assert.ok(abs(low-y)<.012,`${cm(low-y)} cm between two slabs`);y=o.mesh.position.y+o.s.thick/2}
  const o=pile.at(-1);l=all();P.to(o.mesh.position,.3);P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',4);assert.ok(B.held===o,'the top one cannot be taken');P.wait(2);const left=far(l,e=>e.cap&&e!==o);assert.ok(left<4,'taken from above the others go '+left.toFixed(0)+' mm');said.push(max(slabs,left).toFixed(1))}
 return 'at most '+said.join(', ')+' mm in half a minute'
})
await test(6,'the thud of a stone that lies quiet is there on a telephone too',async()=>{
 let t=.1;now=()=>t;const P=await player({settle:0}),row=[...P.R.toys.stones.stones].sort((a,b)=>a.s.mass-b.s.mass),said=[];for(const o of [row[0],row[row.length>>1],row.at(-1)]){const one=f=>{const l=[];for(let i=0;i<8;i++){calls.length=0;f();l.push(measure(render(calls,0,1)))}return {phone:l.reduce((a,m)=>a+m.phone,0)/8,middle:l.reduce((a,m)=>a+m.middle,0)/8}},d=one(()=>bed.thud(o.s,.8)),c=one(()=>bed.clack(o.s,.45,1));assert.ok(d.phone>.13,`of ${o.s.mass.toFixed(1)} kg ${d.phone.toFixed(3)} is left, of the clack ${c.phone.toFixed(3)}`);assert.ok(c.middle>4*d.middle,'it is no thud any more');said.push(`${o.s.mass.toFixed(1)} kg ${d.phone.toFixed(2)} to ${c.phone.toFixed(2)}`)}
 return said.join(', ')
})
// Somebody who takes a stone that looks right by its length and presses where
// it could go (sure), or takes any and presses anywhere in the hole. How often
// it does not stay, and how many times running. Where the stone in the hands
// hides the place he first looks past it.
const ray=new T.Raycaster(),hides=(P,R,o,at)=>{const s=P.at(at);ray.setFromCamera({x:s[0]*2-1,y:1-s[1]*2},R.camera);return ray.intersectObject(o.mesh,true).length>0}
const tries=async(k,seed,sure,most=110)=>{const P=await player({settle:.5,seed,...KINDS[k]}),{R}=P,B=R.toys.stones,r=bed.dice(seed*31+5),T0=R.now;B.log=[];now=()=>R.now;let n=0,back=0,run=0,worst=0,none=0
 while(R.now-T0<most){
  if(B.bay.done){P.wait(5);const o=B.bays[B.bay.i+1].heap.filter(o=>P.sees(o)&&!B.covered(o))[0];if(!o)break;P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',5);B.leave();P.wait(.6);continue}
  const p=B.open(.14)||B.open(.10);if(!p){P.wait(.5);if(++none>40)break;continue}const w=p.b-p.a,all=P.seen(),l=sure?all.filter(o=>o.s.size.x<w+.05):all;if(!l.length&&!all.length){P.wait(.4);if(++none>40)break;continue}
  const o=l.length?l[r()*l.length|0]:all[0],L=o.s.size.x,left=w-L,x=p.a+(left<.06?w/2:r()<.5?L/2:w-L/2)+(r()-.5)*.07;P.to(o.mesh.position,.3);P.tap(o.mesh.position);if(P.until(()=>B.held===o&&o.phase==='carry',2)>1.9)continue;P.wait(.3)
  const g=B.bay.gone.at(-1),any=g.a+.05+r()*(g.b-g.a-.1),at=sure?V(x,p.y,.03+(r()-.5)*.06):V(any,max(0,B.height(any,.03)),.03+(r()-.5)*.06);P.to(at,.4);P.wait(.1);if(hides(P,R,o,at)){P.to(V(at.x+(at.x>o.x?.5:-.5),at.y,at.z),.2);P.to(at,.3);P.wait(.1);if(hides(P,R,o,at))continue}const from=B.log.length;P.tap(at);P.until(()=>B.held!==o||o.phase==='carry'&&!B.goal,6);n++
  if(o.where!=='wall'||B.log.slice(from).some(l=>l[0]==='tip'||l[0]==='fall')){back++;worst=max(worst,++run);if(B.held){B.leave();P.wait(.5)}}else run=0}
 return [n,back,worst]}
await test(10,'nearly every stone stays when it is laid where there is room, and nobody is refused again and again',async()=>{
 const said=[];for(const [sure,most,running] of [[true,.07,2],[false,.26,3]]){let n=0,b=0,w=0;for(const k in KINDS)for(const seed of [3,6,13,21]){const [a,c,d]=await tries(k,seed,sure);n+=a;b+=c;w=max(w,d)}const s=`${sure?'with some sense':'at random'} ${b} of ${n} come back, ${w} running`;assert.ok(n>80,s);assert.ok(b/n<most&&w<=running,s);said.push(s)}
 return said.join('; ')
})
await test(10,'no hole is like one of the three before it',async()=>{
 // Its two edges at every height, seen from here or from the other side.
 const shape=b=>{const l=[];for(let y=.03;y<.5;y+=.03){const g=b.gone.filter(g=>g.low<=y).filter((g,i,a)=>g.low===max(...a.map(e=>e.low)));l.push(g.length?[min(...g.map(g=>g.a))-b.x,max(...g.map(g=>g.b))-b.x,g.length>1?g.reduce((s,g)=>s+g.b-g.a,0):0]:[0,0,0])}return l},flip=l=>l.map(([a,b,c])=>[-b,-a,c]),off=(p,q)=>p.reduce((s,e,i)=>s+abs(e[0]-q[i][0])+abs(e[1]-q[i][1])+abs(e[2]-q[i][2])*.5,0)/p.length/2,far=(p,q)=>min(off(p,q),off(p,flip(q)))
 let least=9;for(const seed of [3,6,13]){const P=await player({settle:.1,seed}),{R}=P,B=R.toys.stones;now=()=>R.now;for(let i=0;i<10;i++){R.me.x=i*2.5;R.me.free=false;B.bay.done=true;for(let k=0;k<400&&!B.bays[i]?.chips.length;k++)P.frame();if(i<9){B.bow.post.x=R.me.x=(i+1)*2.5;P.wait(.1);if(B.bays[i+1]?.heap[0]){B.down({origin:R.camera.position},{other:B.bays[i+1]},false);B.up();P.wait(.3)}}}
  const l=B.bays.slice(0,10).map(shape);assert.equal(l.length,10);for(let i=1;i<10;i++)for(let j=max(0,i-3);j<i;j++)least=min(least,far(l[i],l[j]))}
 assert.ok(least>.055,`two holes are only ${cm(least)} cm apart`);return `at least ${cm(least)} cm between their edges`
})
await test(10,'a wide slab hangs lower and nearer than a small stone, comes slower, and pulls the head down',async()=>{
 const said=[];for(const k in KINDS){const one=async heavy=>{const P=await player({settle:.5,seed:3,...KINDS[k]}),{R}=P,B=R.toys.stones;now=()=>R.now;const l=B.stones.filter(o=>o.where==='heap'&&o.bay===B.bay&&!B.covered(o)&&P.sees(o)).sort((a,b)=>a.s.mass-b.s.mass),o=heavy?l.at(-1):l[0];P.to(o.mesh.position,.3);const eye=R.camera.position.y;let low=9;P.watch(()=>low=min(low,R.camera.position.y));P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',3);P.wait(1.5)
   const h=R.camera.position.y-o.mesh.position.y,d=R.me.z-o.mesh.position.z,p=B.open(),g=V(p.x,p.y,.03)
   // Match the approach, even when the slab hides the joint. Come across
   // the wall as in tries(), then use the same final movement and pause.
   if(!KINDS[k].touch)P.to(V(g.x+.46,g.y,g.z),.24)
   P.to(g,.4);P.wait(.8)
   assert.ok(B.held===o&&o.phase==='carry'&&o.z>=.14,k+' must start in front of the wall')
   P.press(P.at(g));assert.ok(B.goal,k+' press missed the joint')
   const t=R.now;P.wait(.07);P.up();P.until(()=>o.z<.14||B.held!==o||o.phase!=='carry',6)
   assert.ok(o.z<.14&&R.now-t<6,k+' never reached the wall')
   return {m:o.s.mass,h,d,t:R.now-t,low:eye-low}},a=await one(false),b=await one(true),s=`${k}: ${a.m.toFixed(1)} and ${b.m.toFixed(1)} kg, ${cm(a.h)} and ${cm(b.h)} cm below the eye, ${cm(a.d)} and ${cm(b.d)} cm before it, ${a.t.toFixed(2)} and ${b.t.toFixed(2)} s to the wall, the head sinks ${cm(a.low)} and ${cm(b.low)} cm`
  assert.ok(b.h-a.h>.06&&a.d-b.d>.03&&b.t>a.t*1.35&&b.low>a.low*1.5&&b.low>.03,s);said.push(s)}
 return said.join('; ')
})
await test(10,'the picture is where it was when the next stone is chosen, the wrists stay sound, no hand goes into a stone',async()=>{
 const said=[],q=V(),v=V(),inv=new T.Matrix4();for(const k in KINDS){let drift=0,looks=0,bent=0,most=0,all=0,deep=0,worst=0,frames=0
  for(const seed of [3,13]){const P=await player({settle:.5,seed,...KINDS[k]}),{R}=P,B=R.toys.stones,w=k==='phone'?390:1280,h=k==='phone'?844:720,at=()=>{const a=P.at(V(B.bay.x,.5,0));return [a[0]*w,a[1]*h]},first=at(),T0=R.now;now=()=>R.now
   P.watch(()=>{const look=!(frames++%3);for(const L of [R.hands.right,R.hands.left]){if(!L.on)continue;looks++;most=max(most,L.bend);if(L.bend>1.6)bent++;if(!look)continue;all++;L.world(mw);const g=L.hand.meshes[0].geometry.attributes.position;let in0=0
     for(let i=0;i<g.count;i+=11){v.fromBufferAttribute(g,i).applyMatrix4(mw);for(const o of B.stones){if(o.mesh.position.distanceToSquared(v)>.09)continue;q.copy(v).applyMatrix4(inv.copy(o.mesh.matrixWorld).invert());if(!o.s.inside(q.x,q.z,.004))continue;let d=min(o.s.over(q.x,q.z)-q.y,q.y-o.s.under(q.x,q.z));while(d>in0&&!o.s.inside(q.x,q.z,d))d-=.002;in0=max(in0,d)}}
     if(in0>.015)deep++;worst=max(worst,in0)}})
   for(let i=0;R.now-T0<70&&!B.bay.done;i++){const c=P.choose(i%2?'naive':'practised')||P.choose('naive');if(!c)break;if(!P.set(c)){B.leave();P.wait(.4)}else if(!c.o.quiet&&i%3===0)P.chip(c.o,1);P.wait(.35);const p=at();if(!B.bay.done)drift=max(drift,hypot(p[0]-first[0],p[1]-first[1]))}}
  const s=`${k}: ${drift.toFixed(0)} px, wrists over 92 degrees in ${(bent/looks*100).toFixed(1)} % of the frames, at most ${deg(most)}, deeper than 15 mm in ${(deep/all*100).toFixed(1)} % of the looks, at most ${(worst*1000).toFixed(0)} mm`;said.push(s)
  assert.ok(drift<10&&bent/looks<.01&&most*57.3<106&&deep/all<.08,s)}
 return said.join('; ')
})

// ── The door ─────────────────────────────────────────────────────────────
const D=AT.door,LEDGE=1.355
// Walk it to its pins: how many pulls it takes.
const walk=(P,R,tall,most=8)=>{const s=R.toy.s;let n=0;while(n<most&&s.e>.036){n++;P.to([tall?.7:.6,.5],.2);P.press(V(D+s.e+(tall?.3:.45),1.05,-.55));P.wait(.5);P.guide(()=>[-.5,0],2.4,()=>s.e<.036||P.mark[0]<.05,.22);if(s.e>.036){P.up();P.wait(.2)}}return n}
// Up by so many pixels of the picture, in so many seconds.
const raise=(P,R,tall,px,t)=>{const m=[...P.mark],n=round(t*60),h=px/(tall?844:720);for(let i=1;i<=n;i++){R.point(m[0],m[1]-h*i/n,tall);P.frame()}}
await test(3,'a door that is not lifted high enough does not look like one that hangs, and a hand width is enough',async()=>{
 const said=[];for(const k in KINDS){const tall=k==='phone',one=async(px,t)=>{const P=await player({settle:.1,...KINDS[k]}),{R}=P,s=R.toys.door.s;now=()=>R.now;R.go('door');P.wait(.4);walk(P,R,tall);assert.ok(s.e<.036,'not at its pins');raise(P,R,tall,px,t);P.wait(.1);P.up();P.wait(2.2);return s}
  const short=[];for(const px of [16,26]){const s=await one(px,.6);assert.notEqual(s.state,'hung');assert.ok(s.e>.10,`lifted ${px} px it stands ${cm(s.e)} cm beside its pins`);assert.ok(s.back*57.3>9,'it leans '+deg(s.back)+' degrees');short.push(cm(s.e))}
  const bad=[];for(const t of [.2,.6,1.6])for(const px of [65,90,130])if((await one(px,t)).state!=='hung')bad.push(px+' px in '+t+' s');assert.ok(!bad.length,k+': '+bad.join(', ')+' and it does not hang')
  said.push(`${k}: too little and it springs back ${short.join(' and ')} cm, from 65 px on it hangs`)}
 return said.join('; ')
})
await test(9,'two hands hold the ledge while the door is lifted, the pins are in the picture, and off it goes upwards',()=>each(async(P,R,tall)=>{
 R.go('door');P.wait(1);const S=R.toy,s=S.s,q=V(),see=(x,y,z,edge=1)=>{q.set(x,y,z).project(R.camera);return abs(q.x)<edge&&abs(q.y)<1}
 for(const y of [.35,1.42])assert.ok(see(D,y,-.6,.97),'the pins are not in the first picture');assert.ok(see(D-.08,1.2,-.6)&&see(D+s.e+.95,1.2,-.6,1.02),'the left post and the whole door are not in the first picture')
 // The tips of the four fingers, seen from the door: below the ledge and
 // between the planks and its front.
 const t=new Float32Array(16),qq=new T.Quaternion(),b=new Float32Array(BEADS*4),leaf=new T.Matrix4();let n=0,held=0,long=0,far=0,near1=0,seen=0,two=0
 P.watch(()=>{if(s.state==='hung'||!R.hold)return;const l=arms(R);if(!l.length)return;leaf.copy(S.leaf.matrixWorld).invert();if(l.length>1)two++;for(const L of l){n++;L.world(mw);let ok=0;for(let f=0;f<4;f++){beads(f,L.a[3*f],L.a[3*f+1],L.a[3*f+2],digitFrame(f,L.a,qq),b);const i=4*BEADS-4;q.set(b[i],b[i+1],b[i+2]).applyMatrix4(mw).applyMatrix4(leaf);if(q.y>LEDGE-.034&&q.y<LEDGE+.004&&q.z>0&&q.z<.050)ok++}if(ok>=3)held++;const d=reach(R,L);if(d>ARM)long++;far=max(far,d)}if(s.e<.3){near1++;if(see(D,1.42,-.6))seen++}})
 const pulls=walk(P,R,tall);raise(P,R,tall,170,.8);P.wait(.5);P.up();P.wait(.2);P.watch(null);P.wait(1.4);assert.equal(s.state,'hung');assert.ok(n>300);assert.ok(held/n>.9,`only in ${round(held/n*100)} % of the looks the fingers are under the ledge`);assert.ok(two*2/n>.95,'one hand only');assert.ok(long/n<.03&&far<1,`in ${round(long/n*100)} % of the looks an arm is too long, at most ${cm(far)}`);assert.ok(seen/near1>.97,`the upper pin is seen in ${round(seen/near1*100)} %`);assert.ok(pulls<=(tall?2:2),pulls+' pulls to its pins')
 // Half open and drawn upwards: it opens until it is wide, and then comes off.
 const off=[];for(const a of [.38,.7,1.2]){Object.assign(s,{state:'hung',e:0,y:.014,a,w:0,back:0,in:1,shut:false});P.wait(1.2);let least=s.a,k=0;const a0=s.a;while(s.state==='hung'&&k<5){k++;P.press(V(D+cos(s.a)*.9,1.05,-.6+sin(s.a)*.9+.03));P.wait(.5);const m=[...P.mark];for(let i=0;i<60&&s.state==='hung';i++){least=min(least,s.a);R.point(m[0],max(.02,m[1]-=.006),tall);P.frame()}if(s.state!=='hung')break;P.up();P.wait(.7);least=min(least,s.a)}
  assert.ok(least>a0-.12,`drawn upwards at ${deg(a0)} degrees it shuts to ${deg(least)}`);assert.notEqual(s.state,'hung','it does not come off');P.up();P.wait(2.5);off.push(k)}
 return `${pulls} pulls to its pins, off again after ${off.join(', ')} pulls upwards, arms at most ${cm(far)} cm`
}))

// ── A newcomer ───────────────────────────────────────────────────────────
await test(11,'a press that meets nothing is answered, by a hand and by a sound, with empty hands and with full ones',()=>each(async(P,R,tall)=>{
 // The page has clouds of dust in the scene, nothing to press on.
 R.scene.add(new T.Sprite());const m=V(),was=[V(),V()],B=R.toys.stones,said=[],spots=[];for(const u of [.08,.3,.5,.7,.92])for(const v of [.06,.2,.35,.5,.65,.8,.94])spots.push([u,v])
 const missed=()=>{let n=0,dumb=[];for(const s of spots){const eye=R.me.x+R.me.z*9;P.to(s,.1);if(R.toy.pick(R.ray(...s)))continue;P.wait(.1);
   // Where the hands are and what they hold, before it and after it.
   const at=()=>[R.hands.right,R.hands.left].map((L,i)=>L.on?L.world(m2)&&V().setFromMatrixPosition(m2).sub(R.camera.position):null),a=at(),held=R.toy.held?.mesh.position.clone(),broom=R.toy===R.toys.broom&&R.toy.group.children[0];calls.length=0;P.press(s);P.wait(.07);P.up();let far=0;for(let i=0;i<36;i++){P.frame();const b=at();for(const k of [0,1])if(b[k])far=max(far,a[k]?a[k].distanceTo(b[k]):.3);if(held&&R.toy.held)far=max(far,R.toy.held.mesh.position.distanceTo(held)*2)}
   n++;if(!(far>.02&&calls.length||R.me.to||hypot(R.me.x+R.me.z*9-eye)>.05))dumb.push(s.join(','));P.wait(1.6)}
  return [n,dumb]}
 const m2=new T.Matrix4();for(const name of ['stones','full','broom','door']){R.go(name==='full'?'stones':name);P.wait(1.2);if(name==='full'){const o=P.seen()[0];P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',3);P.wait(1)}const [n,dumb]=missed();if(name==='full'){B.leave();P.wait(1)}assert.ok(!dumb.length,`${name}: ${dumb.length} of ${n} presses on nothing are not answered, at ${dumb[0]}`);said.push(name+' '+n)}
 return said.join(', ')
}))
await test(11,'anywhere on the box of splinters a hand takes one',()=>each(async(P,R)=>{
 const B=R.toys.stones,t=B.bay.spot.tray;let n=0,took=0;for(const x of [-.12,-.08,-.04,0,.04,.08,.12])for(const z of [-.09,-.045,0,.045,.09]){n++;if(R.toy.pick(R.ray(...P.at(V(t.x+x,.05,t.z+z))))?.stone?.chip)took++}
 assert.ok(took>n*.97,`on ${took} of ${n} places of it`);P.tap(V(t.x+.09,.06,t.z+.09));P.wait(.5);assert.ok(B.chip,'none is taken');return took+' of '+n
}))
await test(11,'whoever holds a stone and does nothing sees its underside, until he has turned one over himself',()=>each(async(P,R)=>{
 const B=R.toys.stones,up=V(),eye=V(),take=()=>{const o=P.seen().filter(o=>!B.covered(o)).sort((a,b)=>b.s.size.x-a.s.size.x)[0];P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',3);assert.ok(B.held===o);return o},look=(o,t)=>{let best=-1;P.watch(()=>{up.set(0,-1,0).applyQuaternion(o.mesh.quaternion);best=max(best,up.dot(eye.copy(R.camera.position).sub(o.mesh.position).normalize()))});P.wait(t);P.watch(null);return best}
 let o=take();const s=o.s,l=look(o,4.5);assert.ok(l>.5,`its underside is never seen: ${l.toFixed(2)}`);assert.ok(o.s===s&&!o.roll,'it does not lie in the hands again as before')
 // Pressed while it is shown: over it goes, from where it is.
 B.leave();P.wait(.8);o=take();P.until(()=>o.roll<-1.2,4);assert.ok(o.roll<-1.2,'not shown a second time');const a=o.s;P.tap(o.mesh.position);P.wait(1.2);assert.ok(o.s!==a&&!o.roll,'pressed it does not go over')
 B.leave();P.wait(.8);o=take();const again=look(o,5);assert.ok(again<.2,'shown to somebody who knows it');return `seen at ${deg(Math.acos(l))} degrees from straight on`
}))
await test(11,'a stone that is shown from below is held: fingers behind it, thumbs in front, one hand always on it',()=>each(async(P,R)=>{
 const B=R.toys.stones,m=new T.Matrix4(),b=new Float32Array(4*BEADS),q=new T.Quaternion(),p=V();let held=0,n=0,thumbs=0,loose=0,longest=0,wr=0
 // How far a finger is from the stone, and on which side of it: 1 behind it.
 const tip=(L,o,f)=>{const a=L.a;beads(f,a[3*f],a[3*f+1],a[3*f+2],digitFrame(f,a,q),b);let best=9,side=0;m.copy(o.mesh.matrixWorld).invert().multiply(L.world(mw));for(let j=4;j<4*BEADS;j+=4){if(!b[j+3])continue;p.set(b[j],b[j+1],b[j+2]).applyMatrix4(m);const c=p.y-(o.s.over(0,0)+o.s.under(0,0))/2;let d=max(o.s.under(p.x,p.z)-p.y,p.y-o.s.over(p.x,p.z),0),out=0;while(!o.s.inside(p.x*(1-out),p.z*(1-out))&&out<.6)out+=.02;d=hypot(d,out*hypot(p.x,p.z))-b[j+3];if(d<best){best=d;side=c}}return [best,side]}
 for(let i=0;i<3;i++){const o=P.seen().filter(o=>!B.covered(o)&&o.where==='heap')[i];if(!o)break;P.tap(o.mesh.position);P.until(()=>B.held===o&&o.phase==='carry',3);if(B.held!==o)continue;let off=0
  P.watch(()=>{if(!(o.roll<-.4))return;const on=arms(R).map(L=>{wr=max(wr,L.bend);const f=[0,1,2,3].map(k=>tip(L,o,k)),t=tip(L,o,4);return {touch:min(...f.map(e=>e[0]),t[0])<.012,behind:f.filter(e=>e[0]<.008&&e[1]>0).length,front:t[0]<.025&&f.every(e=>t[1]<e[1]-.02)}});off=on.some(e=>e.touch)?0:off+1/60;longest=max(longest,off)
   if(o.peek>.92&&o.peek<1.20){n++;held+=on.length===2&&on.every(e=>e.behind>=3);thumbs+=on.every(e=>e.front)}});P.until(()=>o.roll<-1.2,4);P.until(()=>!o.roll,3);P.watch(null);B.leave();P.wait(.8)}
 assert.ok(n>30,'never shown');assert.ok(held>n*.9,`in ${held} of ${n} looks both hands have their fingers behind it`);assert.ok(thumbs>n*.9,`thumbs on it in front in ${thumbs} of ${n}`);assert.ok(longest<.14,`${longest.toFixed(2)} s without a hand on it`)
 return `${held} of ${n} looks, never longer than ${longest.toFixed(2)} s without a hand on it, wrists at most ${deg(wr)}`
}))
await test(11,'after the first that rocks a hand holds a splinter at its open joint and brings it back, twice at most',()=>each(async(P,R)=>{
 const B=R.toys.stones;let shown=0,rocks=0,first=null,at3=null;for(let i=0;i<14&&!B.closed();i++){const c=P.choose('naive');if(!c)break;P.set(c);if(B.held){B.leave();P.wait(.4);continue}const o=c.o;if(o.quiet||o.where!=='wall')continue;rocks++
  const t=R.now;let at=0,gap=0,near=9;P.watch(()=>{if(!B.chip)return;at||=R.now-t;const p=B.chip.mesh.position;if(B.chip.t>1.2)at3??=p.clone();const x=o.x+(p.x-o.x)*.68;near=min(near,hypot(p.x-o.x,p.z-o.z)-o.s.span);gap=max(gap,P.gap(o,x))});P.wait(6);P.watch(null)
  if(!at)continue;shown++;assert.ok(at<3,'after '+at.toFixed(1)+' s');assert.ok(near<.14,`it stays ${cm(near)} cm away`);assert.ok(gap>.004,`the joint opens by ${cm(gap)} cm`);assert.ok(!B.chip,'it keeps the splinter in its hand');assert.ok(B.chips.every(c=>!c.under),'it puts it in');
  // Done the same by hand, it holds.
  if(!first){const c=B.chips.filter(c=>c.where==='floor'&&c.bay===B.bay&&P.sees(c)).sort((a,b)=>b.thick-a.thick)[0];P.to(c.mesh.position,.3);P.tap(c.mesh.position);P.until(()=>B.chip,1);P.to(at3,.4);P.wait(.4);P.tap();P.wait(2);assert.ok(B.chips.some(c=>c.under),'in that place a splinter does not hold')}
  first??=[at,gap];if(rocks>3)break}
 assert.ok(rocks,'none rocked');assert.ok(shown>0&&shown<=2,`${rocks} rocked, ${shown} times it was shown`);return `after ${first[0].toFixed(1)} s, the joint open by ${cm(first[1])} cm, ${shown} times`
}))
await test(11,'a stone that rocks may stay: the next one on top presses it flat',async()=>{
 const said=[];for(const seed of [3,6,13]){const P=await player({settle:.3,seed}),{R}=P,B=R.toys.stones;now=()=>R.now;const rocky=[];for(let i=0;i<16&&!B.closed();i++){const c=P.choose('naive');if(!c)break;P.set(c);if(B.held){B.leave();P.wait(.4);continue}if(c.o.where==='wall'&&!c.o.quiet)rocky.push([c.o,tilts(c.o)]);P.wait(.8);for(const [o,a] of rocky)if(o.where==='wall'&&!B.topmost(o)){const b=tilts(o);if(!said.some(e=>e[2]===o))said.push([a,b,o])}}}
 assert.ok(said.length>3,'only '+said.length+' came under another');for(const [a,b] of said)assert.ok(b<1.2&&a>2.6,`${a.toFixed(1)} degrees crooked, with one on top ${b.toFixed(1)}`);return `${said.length} of them, at most ${max(...said.map(e=>e[1])).toFixed(1)} degrees left`
})
console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0)
