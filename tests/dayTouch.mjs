// node tests/dayTouch.mjs     how the hands of the new entry let go, lean
// things on a wall, take a slab out of a roof and work from a heap
import v8 from 'node:v8'
import {T,site,check,done,drawer} from './stub/day.mjs'
import {V,far,page,wall} from './stub/hand.mjs'
const {flicks}=await import('../src/day/holding.js'),cm=v=>(100*v).toFixed(1)+' cm',KEY='casa-dalpe.journey.1'
// A floor with a wall behind it, on the flat grass beside the car.
const X=26,Z=47;let Y=-99;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)Y=Math.max(Y,site.ground(X+i,Z+j)+.01)
const room=async box=>{
 const g=await page(box);g.mesh(new T.BoxGeometry(4.4,.3,4.4).translate(X,Y-.15,Z),'wood','floor');g.mesh(new T.BoxGeometry(4.4,3,.4).translate(X,Y+1.5,Z-1.7),'stone','wall');g.hands.sync()
 const stand=(x=X,z=Z+.3)=>g.go(x,z);stand();g.run(1.2)
 return Object.assign(g,{stand,floor:(x,z)=>V(x,Y,z)})
}
const WALL=Z-1.5
// Everything there is to let go of, from a cup to a plank.
const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
const goods=g=>({
 cup:()=>g.cup('cup'),
 slab:()=>g.thing('slab',box(.42,.03,.3),{material:'slate',mass:9.8,sort:'slab'}),
 stone:()=>g.thing('stone',box(.22,.14,.18),{material:'stone',mass:13,sort:'stone'}),
 billet:()=>g.thing('billet',box(.3,.07,.07),{material:'wood',mass:.9,sort:'billet'}),
 plank:()=>g.thing('plank',box(1.9,.025,.16),{material:'wood',mass:2.6,sort:'plank'}),
 broom:()=>g.thing('broom',box(.3,1.4,.05).translate(0,.7,0),{material:'wood',mass:.8,sort:'broom',lean:true})
})
const set=(g,t,x,z,yaw=0)=>{g.hands.put(t,{x,y:Y,z},yaw);g.run(.5);return t}
const speed=t=>{const v=t.body.linvel();return Math.hypot(v.x,v.y,v.z)}
{
 // Taken, held as long as one likes, moved about, and let go again: whatever
 // the pointer did before, nothing flies unless the last moment was a flick.
 const g=await room(),{hands}=g,wrong=[],make=goods(g);let n=0,seed=5;const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const [k,f] of Object.entries(make)){
  const t=f()
  for(let i=0;i<9;i++){
   set(g,t,X-.3+.6*dice(),Z-.75+.3*dice(),dice()*6);g.stand();if(!g.take(t)){wrong.push(`${k}: not taken`);break}
   // A press beside it that rests, wanders over floor, wall and sky, and ends slowly.
   g.face(V(X,Y+.5+dice(),WALL));g.down([g.W*(.25+.3*dice()),g.H*(.3+.4*dice())]);g.run(.25+dice())
   for(let j=0;j<3;j++)g.move([g.W*dice(),g.H*dice()],.05+.3*dice())
   if(i%3)g.run(.12);else g.move([g.W*(.3+.4*dice()),g.H*(.5+.4*dice())],1.2)
   const from=t.root.position.clone();g.up();let fast=0,out=0
   g.run(1.5,()=>{if(hands.held===t)return;const v=t.body.linvel();fast=Math.max(fast,Math.hypot(v.x,v.z));out=Math.max(out,t.travel?0:far(t.root.position,g.camera.position))});n++
   if(fast>.5)wrong.push(`${k}: flies off with ${fast.toFixed(1)} m/s`)
   if(hands.held===t)hands.setDown(false),g.run(.5)
   if(hands.held)wrong.push(k+': it cannot be laid down')
   if(speed(t)>.05||t.root.position.y<Y-.05&&site.lost(...t.root.position.toArray()))wrong.push(k+': does not come to rest')
  }
  hands.remove(t.id)
 }
 check('letting go never throws',wrong.slice(0,8),`${n} times, ${Object.keys(make).join(' ')}`)
 g.leave()
}
{
 const g=await room(),{hands}=g,wrong=[],make=goods(g),told=[]
 const get=(k,x=X,z=Z-.7)=>{if(hands.held){hands.setDown(false);g.run(.8)}const t=hands.get(k)||make[k]();set(g,t,x,z);g.stand();if(!g.take(t))wrong.push(k+' is not taken');return t}
 const gap=t=>Math.hypot(t.root.position.x-g.camera.position.x,t.root.position.z-g.camera.position.z)
 // The flick itself, from the thing in the hand and out of a rest.
 const flick=(t,s,rest=0)=>{const a=g.on(g.middle(t));g.down(a);g.run(.04+rest);g.move([a[0]-60,a[1]-.32*g.H],s);g.up()}
 g.face(V(X,Y+1.4,WALL));let c=get('cup',X,Z-.7);g.face(V(X+3,Y+1.2,Z+3));g.run(.3);let was=gap(c);flick(c,.08);const v=speed(c);g.run(2)
 if(hands.held||gap(c)<1.6||v<2)wrong.push(`a flick throws the cup ${cm(gap(c))} far, with ${v.toFixed(1)} m/s`);told.push(`cup ${v.toFixed(1)} m/s`)
 c=get('cup');g.face(V(X+3,Y+1.2,Z+3));g.run(.3);flick(c,.08,.6);if(hands.held||speed(c)<2)wrong.push('a flick after a rest does not throw');g.run(2)
 // As far, but slowly: it stays where it is, or lies down.
 c=get('cup');g.face(V(X+3,Y+1.2,Z+3));g.run(.3);flick(c,.6);if(speed(c)>.3)wrong.push('a slow pull throws');g.run(1)
 c=get('cup');g.face(V(X+3,Y+1.2,Z+3));g.run(.3);{const a=g.on(g.middle(c));g.down(a);g.run(.04);g.move([a[0]-60,a[1]-.32*g.H],.08);g.run(.1);g.up();if(speed(c)>.3)wrong.push('it is thrown though the pointer had come to rest')}g.run(1)
 for(const k of ['stone','plank','broom','slab']){const t=get(k);g.face(V(X+3,Y+1.2,Z+3));g.run(.3);flick(t,.08);let fast=0;g.run(1.2,()=>{if(hands.held!==t&&!t.travel)fast=Math.max(fast,speed(t))});if(fast>1)wrong.push(`${k}, ${t.mass} kg and ${cm(t.size)} long, is thrown`);if(hands.held)hands.setDown(false);g.run(.6);hands.remove(k)}
 // Beside the thing a swipe turns the head, as with an empty hand.
 c=get('cup');g.face(V(X,Y+1.4,WALL));g.run(.2);g.down([g.W*.2,g.H*.3]);if(g.move([g.W*.35,g.H*.3],.08)!=='look'||hands.held!==c)wrong.push('a swipe beside the cup does not turn the head')
 // A tap on nothing keeps it. The key lays it down, short or long.
 g.face(V(X+3,Y+3,Z+3));g.tap([g.W/2,g.H*.2]);g.run(.3);if(hands.held!==c)wrong.push('a tap at the sky takes it out of the hand')
 g.face(V(X,Y+3,Z+3));hands.wind(performance.now());g.run(1);hands.unwind(true,performance.now());let fast=0;g.run(1.2,()=>{if(!c.travel)fast=Math.max(fast,Math.hypot(c.body.linvel().x,c.body.linvel().z))});if(hands.held||fast>.3)wrong.push(`the key held long: held ${hands.held?.id}, ${fast.toFixed(1)} m/s`)
 if(gap(c)>1.4)wrong.push(`laid by the key it lies ${cm(gap(c))} away`)
 // The hand is needed for something else.
 c=get('cup',X-.3);const s=make.stone();set(g,s,X+.4,Z-.7);hands.take(s);fast=0;g.run(1,()=>{if(!c.travel)fast=Math.max(fast,speed(c))});if(hands.held!==s||fast>.6||far(c.root.position,g.camera.position)>2.6)wrong.push(`the first thing is not laid down: ${fast.toFixed(1)} m/s`)
 hands.setDown(false);g.run(.6);hands.remove('stone')
 check('a flick throws what is light and short, and nothing else does',wrong,told.join(', '))
 g.leave()
}
{
 // Dragged from where it lies, without taking it into the hand.
 const g=await room(),{hands}=g,wrong=[],make=goods(g)
 for(const k of ['cup','stone','slab','billet']){
  const t=set(g,make[k](),X-.4,Z-.8);g.stand();g.face(V(X,Y+.4,Z-1.2));g.run(.2)
  const goal=V(X+.45,Y,Z-.7);g.down(g.on(g.middle(t)));g.move(V(X-.2,Y+.5,Z-1),.3);if(!t.held)wrong.push(k+' does not come along');g.move(goal,.5);g.run(.15);g.up();let fast=0;g.run(1.2,()=>{if(!t.travel)fast=Math.max(fast,Math.hypot(t.body.linvel().x,t.body.linvel().z))})
  if(fast>.3||Math.hypot(t.root.position.x-goal.x,t.root.position.z-goal.z)>.2)wrong.push(`${k}: ${cm(Math.hypot(t.root.position.x-goal.x,t.root.position.z-goal.z))} beside the pointer, ${fast.toFixed(1)} m/s`)
  hands.remove(k)
 }
 const c=set(g,make.cup(),X,Z-.8);g.face(V(X,Y+.6,Z-1.2));g.run(.2);const a=g.on(g.middle(c));g.down(a);g.move([a[0],a[1]-120],.4);g.move([a[0]-20,a[1]-120-.3*g.H],.07);g.up();const v=speed(c);if(v<1)wrong.push(`a flick at the end of a drag: ${v.toFixed(1)} m/s`)
 check('what is dragged lies under the pointer when it is let go, or flies when it is flicked',wrong)
 g.leave()
}
{
 // Pressed against the wall and let go.
 const store=drawer(),g=await room(store),{hands}=g,wrong=[],make=goods(g),told=[],at={};let x=X-1.3
 for(const k of ['plank','broom','slab','billet','cup','stone']){
  const t=set(g,make[k](),X,Z-.6);g.stand();if(!g.take(t)){wrong.push(k+' is not taken');continue}
  g.stand(x,Z);const spot=V(x,Y+.9,WALL);g.face(spot);g.run(.2);g.down(spot);g.run(.9)
  // Held out, it is already where it is going to stand.
  const shown=t.root.position.clone(),{ask}=g.w.shadow;let lit=0;g.w.shadow.ask=(...a)=>{let casts=false;t.root.traverse(o=>casts||=o.isMesh&&o.castShadow);if(casts&&!t.travel)lit++;return ask(...a)}
  g.up();g.run(1.2);g.w.shadow.ask=ask;if(!lit)wrong.push(k+': its shadow is never drawn')
  const gone=far(shown,t.root.position),line=g.w.store.thing(k),tilt=Math.acos(Math.min(1,Math.max(...[[1,0,0],[0,1,0],[0,0,1]].map(v=>Math.abs(V(...v).applyQuaternion(t.root.quaternion).y)))))*57.3
  const low=new T.Box3().setFromObject(t.root),squat=k==='cup'||k==='stone'
  if(hands.held)wrong.push(k+' is still in the hand')
  if(gone>.03)wrong.push(`${k}: ${cm(gone)} away from where it was held out`)
  if(line.state!==(squat?'lying':'leaning'))wrong.push(`${k}: the store says ${line.state}`)
  if(Math.abs(low.min.y-Y)>.012||low.min.z<WALL-.002||low.min.z>WALL+(squat?.12:.02))wrong.push(`${k}: ${cm(low.min.y-Y)} above the floor, ${cm(low.min.z-WALL)} before the wall`)
  if(!squat&&(tilt<8||tilt>35))wrong.push(`${k} leans ${tilt.toFixed(0)} degrees`)
  told.push(`${k} ${squat?'stands':tilt.toFixed(0)}`);at[k]=t.root.position.clone();x+=.5
 }
 // They really lean: awake they hold themselves.
 for(const k of ['plank','slab','billet'])hands.physics.rest(hands.get(k));g.run(4)
 for(const k of ['plank','slab','billet'])if(far(at[k],hands.get(k).root.position)>.03)wrong.push(`${k}: awake it goes ${cm(far(at[k],hands.get(k).root.position))} away`);else at[k]=hands.get(k).root.position.clone()
 g.leave();const b=await room(store),again=goods(b);for(const k of Object.keys(at))again[k]();b.run(3)
 for(const k of Object.keys(at)){const t=b.hands.get(k),d=far(at[k],t.root.position);if(!(d<.02))wrong.push(`${k}: after a reload ${cm(d)} away`)}
 // Knocked over, it lies.
 const p=b.hands.get('plank');b.stand(X-1.3,Z);b.run(.5);p.body.setAngvel({x:4,y:0,z:0},true);p.body.setLinvel({x:0,y:0,z:1.5},true);b.hands.physics.rest(p);b.run(6);{const l=b.w.store.thing('plank');if(l.state!=='lying'||!(far(V(...l.at),p.root.position)<.01))wrong.push(`the plank fell across the broom, and the store has it ${l.state}, ${cm(far(V(...l.at),p.root.position))} away`)}
 // In front of something low it leans further. And a door of boards on battens
 // is a wall like any other, while the edge of a shelf stands for the shelf.
 {const e=await room(),slab=goods(e).slab(),lies=e.mesh(box(2,.12,.1),'wood','a beam at the wall'),press=(x,y,out=0)=>{e.stand(x,Z);const p=V(x,Y+y,WALL+out);e.face(p);e.run(.2);e.down(p);e.run(.9);e.up();e.run(1);const now=e.w.store.thing('slab');return {...now,held:e.hands.held===slab,off:e.hands.held?9:new T.Box3().setFromObject(slab.root).min.z-WALL}}
  lies.position.set(X-1,Y+.06,WALL+.05);lies.updateMatrixWorld()
  for(const [x,y,w,h,d,z] of [[.6,.6,.8,1.2,.024,.045],[.6,.35,.7,.12,.024,.021],[.6,.95,.7,.12,.024,.021]])e.mesh(box(w,h,d).translate(X+x,Y+y,WALL+z),'wood','door')
  e.mesh(box(.9,.03,.3).translate(X+1.7,Y+.9,WALL+.15),'wood','shelf');e.hands.sync();e.run(.5)
  const get=()=>{if(e.hands.held===slab)return;e.stand(slab.root.position.x,Z);if(!e.take(slab))wrong.push('the slab is not taken again')}
  set(e,slab,X,Z-.6);get();let r=press(X-1,.5);if(r.held||r.state!=='leaning'||r.off>.02)wrong.push(`in front of a beam it is ${r.held?'in the hand':r.state}, ${cm(r.off)} from the wall`)
  get();r=press(X+.6,.3,.057);if(r.held||r.state!=='leaning')wrong.push(`at a door it is ${r.held?'in the hand':r.state}`)
  get();r=press(X+1.7,.9,.3);if(r.held||r.state!=='lying'||Math.abs(slab.root.position.y-Y-.93)>.03)wrong.push(`at the edge of a shelf it is ${r.held?'in the hand':r.state}, ${cm(slab.root.position.y-Y)} high`)
  e.leave()}
 check('pressed against a wall and let go it leans there, or stands at its foot',wrong,told.join(', '))
 b.leave()
}
{
 // One thumb on a narrow screen: what is in the hand is seen, is put and flicked.
 const was=[innerWidth,innerHeight];globalThis.innerWidth=390;globalThis.innerHeight=844
 const g=await room(),{hands}=g,wrong=[],make=goods(g),event=g.event;g.w.resize(390,844,2);g.event=(...a)=>({...event(...a),pointerType:'touch'});g.run(.2)
 for(const k of Object.keys(make)){
  const t=set(g,make[k](),X,Z-.7);g.stand();if(!g.take(t)){wrong.push(k+' is not taken');continue}
  g.face(V(X,Y+.5,WALL));g.run(1);const [u,v]=g.on(g.middle(t));if(u<20||u>370||v<20||v>824)wrong.push(`${k} is in the hand at ${u.toFixed()}, ${v.toFixed()}, and nobody sees it`)
  const p=V(X-.1,Y,Z-.7);g.face(p);g.run(.3);g.down(p);g.run(.5);g.up();g.run(1.2);if(hands.held||Math.hypot(t.root.position.x-p.x,t.root.position.z-p.z)>.25)wrong.push(k+' is not put where the thumb was');if(hands.held)hands.setDown(false);hands.remove(k)
 }
 const c=set(g,make.cup(),X,Z-.7);g.take(c);g.face(V(X+3,Y+1.2,Z+3));g.run(.5);const a=g.on(g.middle(c));g.down(a);g.run(.04);g.move([a[0]-30,a[1]-270],.08);g.up();if(hands.held||speed(c)<2)wrong.push('the thumb does not flick it');g.run(1)
 globalThis.innerWidth=was[0];globalThis.innerHeight=was[1];g.w.resize(...was,1)
 check('with one thumb on a narrow screen it is seen in the hand, put down and flicked',wrong);g.leave()
}
{
 // Held by a second thing.
 const store=drawer(),g=await room(store),wrong=[],t=set(g,goods(g).billet(),X,Z-.6);g.hands.fix(t,'wedge');g.stand();g.face(g.middle(t));g.tap(g.middle(t));g.run(.3);if(g.hands.held)wrong.push('a wedged billet comes away');if(g.w.store.thing('billet').by!=='wedge')wrong.push('the store does not know the wedge')
 g.leave();const b=await room(store),u=goods(b).billet();b.run(1);if(!u.fixed||far(t.root.position,u.root.position)>.002)wrong.push('after a reload it is loose');b.hands.fix(u,null);if(!b.take(u))wrong.push('without the wedge it is not taken')
 check('a wedge holds a thing, also after a reload, until it is taken out',wrong);b.leave()
}

// ── Lending ──────────────────────────────────────────────────────────
// Twelve slabs in one mesh on a slope, each with nine crooked corners. Drawn
// in three ways, as a maker may choose.
const P=[[0,.02],[.2,0],[.38,.03],[.4,.1],[.39,.45],[.36,.5],[.05,.5],[0,.46],[.01,.1]]
const roof=way=>{
 const at=[],slabs=[],turn=new T.Quaternion().setFromEuler(new T.Euler(-.6,0,0)),area=P.reduce((s,p,i)=>{const q=P[(i+1)%9];return s+(p[0]*q[1]-q[0]*p[1])/2},0)
 for(let n=0;n<12;n++){
  const t=.03+.002*(n%4),low=P.map(([u,v])=>[u,0,-v]),top=P.map(([u,v])=>[u,t,-v]),l=[],tri=(...c)=>l.push(...c.flat());for(let i=1;i<8;i++){tri(top[0],top[i],top[i+1]);tri(low[0],low[i+1],low[i])}for(let i=0,k=8;i<9;k=i++){tri(low[k],low[i],top[i]);tri(low[k],top[i],top[k])}
  slabs.push({n,from:at.length/3,count:l.length/3,kg:area*t*2750,t,move:V((n%4)*.42,(n/4|0)*.3,-(n/4|0)*.42)});for(let i=0;i<l.length;i+=3)at.push(...V(l[i],l[i+1],l[i+2]).applyQuaternion(turn).add(slabs[n].move).toArray())
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.computeVertexNormals();if(way!=='indexed')return {g,slabs}
 // Every slab shares its own corners, and none with another.
 const own=[],index=[];for(const s of slabs){const seen=new Map();for(let j=s.from;j<s.from+s.count;j++){const k=at.slice(j*3,j*3+3).join();if(!seen.has(k)){seen.set(k,own.length/3);own.push(...at.slice(j*3,j*3+3))}index.push(seen.get(k))}}
 const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(own,3));h.setIndex(index);h.computeVertexNormals();return {g:h,slabs}
}
for(const way of ['plain','indexed','instances']){
 const g=await room(),{hands}=g,wrong=[],{g:geo,slabs}=roof(way);let m,piece
 if(way==='instances'){
  const one=roof('plain'),k=one.slabs[0],single=new T.BufferGeometry();for(const n of ['position','normal'])single.setAttribute(n,new T.BufferAttribute(one.g.attributes[n].array.slice(0,k.count*3),3))
  m=new T.InstancedMesh(single,new T.MeshStandardMaterial(),12);slabs.forEach((s,i)=>m.setMatrixAt(i,new T.Matrix4().makeRotationZ(0).setPosition(s.move)));Object.assign(m.userData,{solid:true,surface:'slate'});g.w.scene.add(m);piece=n=>({id:'slab '+n,mesh:m,i:n,mass:slabs[0].kg})
 }else{m=g.mesh(geo,'slate','roof');piece=n=>({id:'slab '+n,mesh:m,from:slabs[n].from,count:slabs[n].count,mass:slabs[n].kg,sort:'slab',n})}
 m.position.set(X-.8,Y+.8,Z-.5);m.rotation.y=.2;m.updateMatrixWorld(true);hands.sync();g.stand();g.run(.5)
 const numbers=()=>way==='instances'?m.instanceMatrix.array:way==='indexed'?m.geometry.index.array:m.geometry.attributes.position.array,before=numbers().slice(),n=5
 // Seen from above, the slope holds a cup.
 const mid=V(),like=hands.likeness(piece(n));mid.copy(like.p);const ray=()=>hands.physics.cast(V(mid.x,mid.y+.7,mid.z),V(0,-1,0),1)
 const h0=ray();if(!h0||h0.thing)wrong.push('the roof does not hold')
 if(Math.abs(like.k.volume-slabs[way==='instances'?0:n].kg/2750)>1e-5)wrong.push(`its volume is ${like.k.volume.toFixed(5)}`)
 const t=hands.lend(piece(n)),size=t.box.getSize(V());g.run(1);hands.physics.rest(t);g.run(1)
 if(Math.abs(size.y-slabs[way==='instances'?0:n].t)>.002||size.x<size.z||Math.abs(size.x-.5)>.02)wrong.push('it is '+size.toArray().map(v=>v.toFixed(3)))
 if(Math.abs(t.body.mass()-t.mass)>.01||Math.abs(t.mass-slabs[way==='instances'?0:n].kg)>1e-6)wrong.push(`it weighs ${t.body.mass().toFixed(2)} kg`)
 if(far(t.root.position,mid)>.02)wrong.push(`lent, it moves ${cm(far(t.root.position,mid))}`)
 if(hands.lend(piece(n))!==t)wrong.push('lent twice it is two things')
 if(!(far(hands.likeness(piece(n)).p,mid)<1e-9))wrong.push('while it is out nobody knows where it belongs')
 if(hands.lend({...piece(n),id:'once more'})!==null)wrong.push('an empty place lends a thing')
 if(!g.take(t))wrong.push('it is not taken');const h1=ray();if(h1&&h1.distance<h0.distance+.2&&!h1.thing)wrong.push('where it was, there is still something')
 hands.setDown(false);g.run(1);if(hands.held)wrong.push('it cannot be laid down')
 if(!hands.giveBack(t))wrong.push('it does not go back');g.run(.6)
 if(numbers().some((v,i)=>v!==before[i]))wrong.push('the numbers of the mesh are others than before');if(hands.get('slab '+n)||g.w.store.thing('slab '+n))wrong.push('it is still a thing')
 const h2=ray();if(!h2||h2.thing||Math.abs(h2.distance-h0.distance)>1e-4)wrong.push('the roof has a hole there')
 // To a place that somebody names, and home from there.
 const u=hands.lend(piece(n)),q=u.root.quaternion.clone(),to=mid.clone().add(V(0,.35,0));if(!hands.giveBack(u,{p:to,q}))wrong.push('it does not go to another place');g.run(.6)
 const again=hands.likeness(piece(n));if(far(again.p,to)>1e-3||V(0,1,0).applyQuaternion(again.q).dot(V(0,1,0).applyQuaternion(q))<.99999)wrong.push(`at the other place it is ${cm(far(again.p,to))} off`)
 const h3=ray();if(!h3||Math.abs(h0.distance-h3.distance-.35)>.001)wrong.push(`felt at the new place: ${h3?cm(h0.distance-h3.distance):'nothing'}`)
 check(`a slab is lent and goes back to the last digit, ${way==='instances'?'one of many instances':way+' triangles'}`,wrong,`${t.mass.toFixed(1)} kg`)
 g.leave()
}
{
 // Out of the roof, and the page is loaded again.
 const store=drawer(),g=await room(store),wrong=[],{g:geo,slabs}=roof('plain'),m=g.mesh(geo,'slate','roof');m.position.set(X-.8,Y+.8,Z-.5);m.updateMatrixWorld(true);g.hands.sync();g.run(.5)
 const piece=(m,n)=>({id:'S.slab.'+n,mesh:m,from:slabs[n].from,count:slabs[n].count,mass:slabs[n].kg,sort:'slab'}),t=g.hands.lend(piece(m,6));g.stand();g.take(t);g.face(V(X+.6,Y,Z-.5));g.tap(V(X+.6,Y,Z-.5));g.run(1.5);const was=t.root.position.clone();g.leave()
 const b=await room(store),k=b.mesh(roof('plain').g,'slate','roof');k.position.copy(m.position);k.updateMatrixWorld(true);b.hands.sync()
 if(b.w.store.thing('S.slab.6')?.kind!=='slab')wrong.push('the store has forgotten it')
 for(let n=0;n<12;n++)if(b.w.store.thing('S.slab.'+n))b.hands.lend(piece(k,n));b.stand();b.run(2);const u=b.hands.get('S.slab.6');if(!u||!(far(u.root.position,was)<.01))wrong.push('it lies '+(u?cm(far(u.root.position,was))+' away':'nowhere'))
 if(u&&!b.hands.giveBack(u))wrong.push('it does not go home any more')
 // The roof is drawn anew while one of them is out.
 {const w=b.hands.lend(piece(k,2));b.hands.take(w);b.run(.5);k.geometry.dispose();k.geometry=roof('plain').g;const whole=k.geometry.attributes.position.array.slice(),p=b.hands.likeness(piece(k,2)).p,z=()=>b.hands.physics.cast(V(p.x,p.y+.7,p.z),V(0,-1,0),.8);b.hands.refile(k);b.stand();b.run(.5);if(!z()||z().thing)wrong.push('the new roof is not felt')
 if(b.hands.lend(piece(k,2))!==w||b.hands.held!==w)wrong.push('lent out of the new roof it is another thing');b.run(.5);if(z()&&!z().thing)wrong.push('in the new roof it is there twice')
 if(!b.hands.giveBack(w)||k.geometry.attributes.position.array.some((v,i)=>v!==whole[i])||b.hands.held)wrong.push('it does not go back into the new roof')}
 // A face that was drawn alone gets a back.
 const f=b.mesh(new T.PlaneGeometry(.5,.3),'stone','face');f.position.set(X,Y+1,Z);const s=b.hands.likeness({id:'x',mesh:f,deep:.08,material:'stone'});if(Math.abs(s.k.volume-.5*.3*.08)>1e-6||Math.abs(s.mass-30)>.01)wrong.push(`a face with a back weighs ${s.mass.toFixed(2)} kg`)
 // And a box without a bottom is closed.
 const lidless=new T.BoxGeometry(.4,.2,.3).toNonIndexed(),open=new T.BufferGeometry();open.setAttribute('position',new T.BufferAttribute(lidless.attributes.position.array.filter((v,i)=>(i/18|0)!==3),3));const o=b.hands.likeness({id:'y',mesh:b.mesh(open,'stone','lidless'),material:'stone'});if(Math.abs(o.k.volume-.024)>1e-6)wrong.push(`a box without a bottom has ${o.k.volume.toFixed(5)} m3`)
 check('a lent slab lies where it was left after a reload, and still finds home',wrong);b.leave()
}
{
 // The real roofs, as soon as the land lane has them: each slab with 96 corners
 // in the order of userData.slabs, and its weight from slabs.js.
 const g=await page(),{hands}=g,wrong=[],roofs=['sole','faggio'].map(h=>[h,g.w.find('Slabs '+h)]).filter(([,m])=>m?.userData.slabs);let told='there are none here yet'
 if(roofs.length){
  const {lay}=await import('../src/slabs.js');let all=0,off=0,slow=0,lent=0
  for(const [home,m] of roofs){
   const {slabs}=lay(home),P=m.geometry.attributes.position,before=P.array.slice(),list=m.userData.slabs,each=P.count/list.length,piece=k=>{const s=slabs.find(s=>s.n===list[k]);return {id:`${home} slab ${s.n}`,mesh:m,from:k*each,count:each,mass:s.kg,sort:'slab',n:s.n,home}}
   for(let k=0;k<list.length;k++){const p=piece(k),l=hands.likeness(p);all++;if(!l||Math.abs(l.k.volume*2750-p.mass)>p.mass*.2)off++}
   // Every fortieth is taken off, lies on the grass, and goes back.
   for(let k=3;k<list.length;k+=40){
    const at=hands.likeness(piece(k)).p;g.go(at.x+.6,at.z,at.y-1);g.run(1);let t=wall();const u=hands.lend(piece(k));g.frame();slow=Math.max(slow,wall()-t);g.run(.3);lent++
    if(far(at,u.root.position)>.001)wrong.push(`${u.id} moves ${cm(far(at,u.root.position))} when it is lent`)
    hands.take(u);g.run(.4);g.go(21,40);g.run(.8);hands.put(u,{x:21.8,y:site.ground(21.8,40),z:40});g.run(.8);const h=u.root.position.y-site.ground(21.8,40);if(Math.abs(h)>.12)wrong.push(`${u.id} lies ${cm(h)} above the grass`)
    if(!hands.giveBack(u))wrong.push(u.id+' does not go back')
   }
   if(P.array.some((v,i)=>v!==before[i]))wrong.push(home+': the roof is another one than before')
  }
  if(off)wrong.push(`${off} of ${all} weigh more than a fifth beside their volume`)
  told=`${all} slabs, ${lent} lent, at most ${slow.toFixed(0)} ms in the frame`
 }
 check('slabs out of the real roofs, onto the grass and back',wrong.slice(0,8),told);g.leave()
}
{
 // A heap is one mesh and one body, and only what lies on top is a thing.
 const store=drawer(),wrong=[],N=14,likes=h=>n=>h.hands.likeness({id:'l',mesh:h.kind[n%4],material:'slate'})
 const make=async()=>{const g=await room(store);g.kind=[0,1,2,3].map(i=>{const o=new T.Mesh(new T.BoxGeometry(.5-.03*i,.035+.004*i,.36).translate(0,0,0),new T.MeshStandardMaterial());return o});let y=0;const rows=[];for(let n=0;n<N;n++){const h=.035+.004*(n%4);rows.push([n,.01*Math.sin(n*9),y+h/2,.01*Math.cos(n*7),0,Math.sin(.04*Math.sin(n*5)),0,Math.cos(.04*Math.sin(n*5))]);y+=h+.0005}g.heap=g.hands.stack('heap',{at:V(X,Y+.001,Z-.8),rows,likes:likes(g),name:'slab ',kind:'slab'});g.stand();g.run(1.5);return g}
 const g=await make(),{hands,heap}=g,bodies=()=>hands.things.filter(t=>t.body&&/^(heap|slab )/.test(t.id)).length,count=()=>hands.things.filter(t=>t.id.startsWith('slab ')).length
 const b0=bodies();if(count()!==1||heap.top.id!=='slab 13')wrong.push(`${count()} things, on top is ${heap.top?.id}`);if(b0!==2)wrong.push(`${b0} bodies: the heap and one slab would be two`)
 const start=heap.rows.map(r=>r.slice()),y=heap.top.root.position.y;if(Math.abs(y-(Y+.001+start.at(-1)[2]))>.004)wrong.push(`the top one lies ${cm(y-Y-.001-start.at(-1)[2])} too high`)
 // Pressing anywhere on it takes the top one.
 g.face(V(X,Y+.2,Z-.62));g.tap(V(X,Y+.2,Z-.62));g.run(.6);const t=hands.held;if(t?.id!=='slab 13'||heap.rows.length!==N-1||heap.top?.id!=='slab 12')wrong.push(`in the hand is ${t?.id}, on top ${heap.top?.id}, ${heap.rows.length} in the list`)
 const top=heap.top.root.position.clone();g.run(1);if(far(top,heap.top.root.position)>.004)wrong.push('the next one does not lie still')
 const on=()=>V(X,heap.top.root.position.y+.025,Z-.8)
 // Beside it, then two more, then one of them back on top.
 for(const [i,x] of [[13,-.75],[12,-.75],[11,.75]]){if(i!==13){g.face(on());g.tap(on());g.run(.6)}const q=V(X+x,Y,Z-.4-(i%3)*.45);g.face(q);g.tap(q);g.run(.8);if(hands.held)wrong.push('slab '+i+' is not laid down')}
 // What was taken is gone for good: a ray from above meets the top one first.
 const seen=hands.physics.cast(V(X,Y+2,Z-.8),V(0,-1,0),3),high=new T.Box3().setFromObject(heap.top.root).max.y;if(seen?.thing!==heap.top||Math.abs(seen.point.y-high)>.004)wrong.push(`above the heap there is still something, ${cm(seen.point.y-high)} high`)
 if(count()!==4||heap.rows.length!==11)wrong.push(`after three: ${count()} things, ${heap.rows.length} in the list`)
 const back=hands.get('slab 12');g.take(back);g.face(on());g.tap(on());g.run(1.5);if(heap.top!==back||heap.rows.at(-1)[0]!==12||heap.rows.length!==12||count()!==3)wrong.push(`laid back, on top is ${heap.top?.id}, ${heap.rows.length} in the list, ${count()} things`)
 if(!hands.giveBack(hands.get('slab 13'),heap))wrong.push('it is not given back to the heap')
 else{const u=heap.top;g.run(.5);if(u.id!=='slab 13')wrong.push('given back, on top is '+u.id)}
 g.run(1);const rows=JSON.stringify(heap.rows),line=g.w.store.thing('heap'),poses=hands.things.filter(t=>t.id.startsWith('slab ')).map(t=>[t.id,t.root.position.clone()]);if(!line||line.keep.rows.length!==13*8||!line.keep.rows.every(Number.isFinite))wrong.push('it is not kept as a list of numbers')
 const size=g.leave().length,h=await make();if(JSON.stringify(h.heap.rows)!==rows)wrong.push('after a reload it is another heap')
 for(const [id,p] of poses){const u=h.hands.get(id);if(!u||!(far(u.root.position,p)<.01))wrong.push(`${id} is ${u?cm(far(u.root.position,p))+' away':'gone'} after a reload`)}
 // Down to the last one.
 let n=0;while(h.heap.top&&n<20){n++;const u=h.heap.take();h.run(.1);h.hands.remove(u.id)}if(n!==13||h.heap.rows.length||h.heap.mesh.visible)wrong.push(`${n} could be taken`)
 check('a heap is one mesh and one body, and only the top of it is a thing',wrong,`13 slabs are ${line?JSON.stringify(line).length:0} letters in a save of ${size}`);h.leave()
}
{
 // Slabs carried from a roof to a heap. Whoever draws the roof asks for each of
 // them whether it is away, and after a reload there are still twelve, whether
 // the heap or the roof is made first.
 const wrong=[],{g:shape,slabs}=roof('plain'),told=[]
 const make=async(store,first)=>{
  const g=await room(store),m=g.mesh(shape.clone(),'slate','roof');m.position.set(X-.8,Y+.8,Z-.9);m.updateMatrixWorld(true)
  g.piece=n=>({id:'slab '+n,mesh:m,from:slabs[n].from,count:slabs[n].count,mass:slabs[n].kg,sort:'slab',n})
  const roofs=()=>{for(let n=0;n<12;n++)if(g.hands.away('slab '+n))g.hands.lend(g.piece(n))},heaps=()=>g.heap=g.hands.stack('heap',{at:V(X+1.5,Y+.001,Z-.2),rows:[],likes:n=>g.hands.likeness(g.piece(n)),name:'slab ',kind:'slab'})
  if(first==='roof'){roofs();heaps()}else{heaps();roofs()}
  g.hands.sync();g.run(.6)
  // Drawn in the roof, in the heap, and lying about.
  g.count=()=>{const p=m.geometry.attributes.position.array;let drawn=0,about=0;for(let n=0;n<12;n++){const {from,count}=slabs[n];let flat=true;for(let i=from*3+3;flat&&i<(from+count)*3;i++)flat=p[i]===p[from*3+i%3];if(!flat)drawn++;const t=g.hands.get('slab '+n);if(t&&!t.heap)about++}return [drawn,g.heap.rows.length,about]}
  g.pile=k=>{for(let n=0;n<k;n++){const t=g.hands.lend(g.piece(n));g.hands.put(t,{x:X+1.5,y:Y+.06+.036*n,z:Z-.2});g.run(.6);if(n%2)g.hands.take(t);if(!g.hands.giveBack(t,g.heap)||g.hands.held)wrong.push(`slab ${n} does not go onto the heap`);g.run(.3)}return g}
  g.lift=()=>{g.stand(X+.9,Z+.5);const p=g.heap.top.root.position.clone();g.face(p);g.tap(p);g.run(.5);return g.hands.held?.id}
  return g
 }
 for(const first of ['roof','heap']){
  const store=drawer(),g=(await make(store,first)).pile(4),{hands,heap}=g;let n=g.count().join();if(n!=='8,4,0')wrong.push('carried over there are '+n)
  // One is lifted off again and laid down beside it.
  if(g.lift()!=='slab 3')wrong.push('the top one is not lifted');g.face(V(X+.4,Y,Z+1.1));g.tap(V(X+.4,Y,Z+1.1));g.run(1);n=g.count().join();if(n!=='8,3,1')wrong.push('one lifted off, there are '+n)
  g.leave();const b=await make(store,first);n=b.count().join();told.push(n);if(n!=='8,3,1')wrong.push(`${first} first, after a reload there are ${n}`)
  const top=b.hands.get('slab 2');if(b.heap.top!==top||b.hands.lend(b.piece(2))!==top)wrong.push('lent once more, the top of the heap is another thing');if(b.hands.lend(b.piece(1))!==null)wrong.push('from the middle of the heap somebody gets a slab')
  if(b.count().join()!=='8,3,1')wrong.push('lent once more there are '+b.count());b.leave()
 }
 // The top goes back into the roof, or is taken away, and the heap goes on.
 for(const how of ['giveBack','remove']){
  const g=(await make(drawer(),'roof')).pile(3),{hands,heap}=g;try{
   const ok=how==='remove'?(hands.remove(heap.top.id),true):hands.giveBack(heap.top);if(!ok||heap.rows.length!==2||heap.top?.id!=='slab 1'||hands.get('slab 1')!==heap.top)wrong.push(`${how}: ${heap.rows.length} in the heap, on top ${heap.top?.id}`)
   if(how==='giveBack'&&g.count().join()!=='10,2,0')wrong.push('given back there are '+g.count())
   const got=g.lift();if(got!=='slab 1')wrong.push(`${how}: the next press takes ${got}`);g.leave()
  }catch(e){wrong.push(`${how}: ${e.message}`)}
 }
 check('what was carried from a roof to a heap is there once, also after a reload',wrong,`in the roof, in the heap, about: ${told.join(' and ')}`)
}
{
 // Lent, and laid somewhere by a script that never took it.
 const g=await room(),{hands}=g,wrong=[],{g:geo,slabs}=roof('plain'),m=g.mesh(geo,'slate','roof'),stand=g.mesh(box(.8,.5,.8),'wood','stand');m.position.set(X-.8,Y+.8,Z-.9);m.updateMatrixWorld(true);stand.position.set(X+.9,Y+.25,Z-.4);stand.updateMatrixWorld();hands.sync();g.run(.5)
 const t=hands.lend({id:'slab 4',mesh:m,from:slabs[4].from,count:slabs[4].count,mass:slabs[4].kg,sort:'slab'});hands.put(t,{x:X+.9,y:Y+.5,z:Z-.4});g.run(1);const y=t.root.position.y;if(Math.abs(y-Y-.5)>.05)wrong.push(`it lies ${cm(y-Y-.5)} above the stand`)
 stand.removeFromParent();hands.refile(stand);g.run(2);if(t.root.position.y-Y>.06)wrong.push(`without the stand it hangs ${cm(t.root.position.y-Y)} above the floor`)
 // A name that the store does not take is refused at once.
 for(const id of ['S.roof/3','tetto \u00e0 1','a'.repeat(41)]){let said='';try{g.cup(id)}catch(e){said=e.message}if(!/called/.test(said))wrong.push(`nobody says that "${id}" will never be kept`);if(hands.get(id))wrong.push(`"${id}" is a thing all the same`)}
 let said='';try{hands.stack('other',{at:V(X,Y,Z),rows:[[1,0,0,0,0,0,0,1]],likes:()=>null,name:'S/'})}catch(e){said=e.message}if(!/called/.test(said))wrong.push('nobody says it of a heap')
 check('a lent slab that a script lays down is as loose as any other, and a name that is never kept is refused',wrong);g.leave()
}
{
 // Weight. The same box hangs lower the heavier it is, 1 cm at 5 kg and 3 cm at
 // 15, and takes longer to lay down.
 const wrong=[],sunk=[],lay=[]
 for(const kg of [.5,5,15,30]){
  const g=await room(),{hands}=g,t=g.thing('b',box(.4,.08,.5),{material:'slate',mass:kg,sort:'slab'});set(g,t,X,Z-.5);g.stand(X,Z+.7);g.face(V(X,Y,Z-.5));g.run(.5);g.tap(V(X,Y+.08,Z-.5));g.run(3)
  if(hands.held!==t)wrong.push(`${kg} kg is not in the hand`);sunk.push(g.camera.worldToLocal(t.root.position.clone()).y)
  const q=V(X+.3,Y,Z-.4);g.face(q);g.run(.3);g.tap(q);let n=0;while(n<300&&!t.body.isSleeping()){g.frame();n++}lay.push(n);g.leave()
 }
 const low=sunk.map(y=>100*(sunk[0]-y));if(Math.abs(low[1]-1)>.25||Math.abs(low[2]-3)>.25||low[3]<low[2])wrong.push(`they hang lower by ${low.map(v=>v.toFixed(1)).join(', ')} cm`);if(!(lay[0]<lay[1]&&lay[1]<lay[2]&&lay[2]<lay[3]))wrong.push(`laid down in ${lay.join(', ')} frames`)
 // Above 35 kg nobody carries it. It is dragged and tipped, some of it always
 // stays on the ground, and it cannot be thrown.
 const shapes={roll:[()=>new T.CylinderGeometry(.18,.18,1.2,16).rotateZ(Math.PI/2).translate(0,.18,0),'cloth',38],stove:[()=>box(.42,.6,.42).translate(0,.3,0),'iron',42],slab:[()=>box(1.3,.06,.95),'slate',140]},went=[]
 for(const [k,[shape,material,mass]] of Object.entries(shapes)){
  const g=await room(),{hands}=g,t=g.thing(k,shape(),{material,mass,sort:k}),ends=()=>{const a=t.root.geometry||t.root.children[0].geometry,p=a.attributes.position,v=V();let lo=1e9,hi=-1e9;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(t.root.matrixWorld);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)}return [lo-Y,hi-Y]}
  set(g,t,X,Z-.4);g.run(1);g.stand(X,Z+.9);const top=ends()[1],edge=V(X,Y+top,k==='slab'?Z:Z-.4),a=t.root.position.clone();g.face(edge);g.run(.2)
  g.tap(edge);g.run(1);if(hands.held||hands.take(t)!==false||hands.held||far(a,t.root.position)>.01)wrong.push(`${k}: one press moves ${mass} kg`)
  let high=0;const drag=(p,to,s)=>{const q=V();g.face(p);g.run(.1);g.down(p);g.run(.05);for(let i=1;i<=s*60+30;i++){g.move(q.lerpVectors(p,to,Math.min(1,i/s/60)),1/60);high=Math.max(high,ends()[0])}}
  drag(edge,V(X+.7,Y+top,edge.z+.1),1.2);g.up();g.run(2.5);const d=Math.hypot(t.root.position.x-a.x,t.root.position.z-a.z);went.push(`${k} ${cm(d)}`);if(d<.2)wrong.push(`${k} is dragged only ${cm(d)}`)
  if(k==='slab'){
   // One end is raised, held for a while, and falls back when the hand opens.
   set(g,t,X,Z-.4);g.run(1);drag(edge,V(X,Y+.95,Z-.3),1.2);g.run(1.2);const up=ends()[1];g.up();g.run(3);if(up<.6)wrong.push(`its end comes up only ${cm(up)}`);if(ends()[1]>.08||!t.body.isSleeping())wrong.push(`let go it stays ${cm(ends()[1])} up`);went.push(`its end up ${cm(up)}`)
  }
  set(g,t,X,Z-.4);g.run(1);const b=t.root.position.clone();g.face(edge);g.run(.1);g.down(edge);for(let i=1;i<=6;i++)g.move(V(X+.15*i,Y+top+.1*i,edge.z),1/60);g.up();for(let i=0;i<90;i++){g.frame();high=Math.max(high,ends()[0])}
  if(far(b,t.root.position)>.3)wrong.push(`${k} is thrown ${cm(far(b,t.root.position))} far`);if(high>.03)wrong.push(`${k} is lifted ${cm(high)} off the ground`);if(!hands.get(k)||g.w.store.thing(k)?.held)wrong.push(k+' is in the hand in the store');g.leave()
 }
 check('weight is seen in the hand, and what is over 35 kg is dragged and tipped but not carried',wrong,`lower by ${low.map(v=>v.toFixed(1)).join(', ')} cm, laid in ${lay.join(', ')} frames, dragged: ${went.join(', ')}`)
}
{
 // A phone has no wheel. While one finger holds something out, or drags it, a
 // second one turns it. Otherwise that one may look about.
 const wrong=[],g=await room(),{hands}=g,t=g.thing('b',box(.3,.05,.6),{material:'slate',mass:9,sort:'slab'}),finger=(id,x,y)=>({...g.event(x,y),pointerId:id,pointerType:'touch',isPrimary:id===1});set(g,t,X,Z-.5);g.stand(X,Z+.7);const q=V(X,Y,Z-.4);g.face(q)
 const stroke=(want,name)=>{const was=t.root.quaternion.clone();g.run(.4);const got=!!hands.down(finger(2,700,500));for(let i=1;i<=20;i++){hands.move(finger(2,700+i*8,500));g.frame()}g.run(.6);const a=was.angleTo(t.root.quaternion);if(got!==want||(a>.6)!==want)wrong.push(`${name}: down ${got}, turned ${a.toFixed(2)}`);if(hands.up(finger(2,860,500))!==want)wrong.push(name+': up does not answer like down');return a}
 let p=g.on(V(X,Y+.05,Z-.5));hands.down(finger(1,...p));for(let i=1;i<=10;i++){hands.move(finger(1,p[0]+i*4,p[1]-i*4));g.frame()}const a=stroke(true,'dragged');if(!t.held)wrong.push('the second finger lets go of it');hands.up(finger(1,p[0]+40,p[1]-40));g.run(1)
 hands.take(t);g.run(1);if(hands.down(finger(1,...g.on(q)))!==true)wrong.push('the first finger is not heard');g.run(.5);const b=stroke(true,'held out');const yaw=t.yaw;hands.up(finger(1,...g.on(q)));g.run(1.5);if(hands.held||t.yaw!==yaw)wrong.push('it is not laid as it was turned')
 // One finger on nothing, or on something in the hand that is not held out.
 hands.take(t);g.run(1);if(hands.down(finger(2,700,500))!==true)wrong.push('alone the second finger is no finger');hands.up(finger(2,700,500),true)
 check('a second finger turns what the first one holds out or drags',wrong,`${a.toFixed(2)} and ${b.toFixed(2)}`);g.leave()
}
{
 // Whoever asks for new shadows says where: around the place that something
 // left and around the one it came to, and not half the meadow besides.
 const g=await room(),{hands}=g,wrong=[],asks=[],was=g.w.shadow.ask;g.w.shadow.ask=(at,r)=>{asks.push([at,r]);was(at,r)}
 const told=(name,places,most)=>{
  g.run(.3);if(!asks.length)wrong.push(name+': nobody asks')
  if(asks.some(([at])=>!at))wrong.push(`${name}: ${asks.filter(([at])=>!at).length} of ${asks.length} without a place`)
  for(const [p,r] of places)if(!asks.some(([at,far])=>at&&Math.hypot(p.x-at[0],p.z-at[1])+r<=far+.02))wrong.push(name+': a place is left out')
  const far=Math.max(0,...asks.filter(([at])=>at).map(([,r])=>r));if(far>most)wrong.push(`${name}: ${far.toFixed(1)} m around it`);asks.length=0
 }
 const c=g.cup('c'),a=V(X-.5,Y,Z-.4),b=V(X+.7,Y,Z-.5);g.run(1);asks.length=0
 hands.put(c,a);g.run(1);asks.length=0;g.stand(X,Z+.6);g.face(a);g.tap(a);told('a cup is taken',[[a,.04]],1);g.run(2);if(asks.length)wrong.push('a cup in the hand asks '+asks.length+' times')
 g.face(b);g.run(.3);asks.length=0;g.tap(b);g.run(1.5);told('it is laid down',[[b,.04]],1.2)
 const d=V(X-.3,Y,Z-.7);hands.put(c,d);told('a script lays it elsewhere',[[b,.04],[d,.04]],1.6)
 const slab=set(g,g.thing('plank',box(1.9,.025,.16),{material:'wood',mass:2.6,sort:'plank'}),X,Z-.8);g.run(1);asks.length=0;hands.put(slab,{x:X,y:Y,z:Z-.5});told('a plank is moved a little',[[V(X,Y,Z-.8),.9],[V(X,Y,Z-.5),.9]],3)
 hands.remove('plank');told('it is gone',[[V(X,Y,Z-.5),.9]],2.4)
 const {g:geo,slabs}=roof('plain'),m=g.mesh(geo,'slate','roof');m.position.set(X-.8,Y+.8,Z-.9);m.updateMatrixWorld(true);hands.refile(m);const all=new T.Box3().setFromObject(m);told('a mesh is drawn',[[all.getCenter(V()),.5]],3)
 const t=hands.lend({id:'slab 4',mesh:m,from:slabs[4].from,count:slabs[4].count,mass:slabs[4].kg,sort:'slab'}),home=t.root.position.clone();told('a slab is lent',[[home,.2]],1.5);hands.put(t,{x:X+.9,y:Y,z:Z-.4});g.run(1);asks.length=0;hands.giveBack(t);told('it goes back',[[home,.2],[V(X+.9,Y,Z-.4),.2]],2.5)
 check('new shadows are asked for where something moved',wrong);g.leave()
}
{
 // What a frame leaves behind to be swept away, in kilobytes, beyond a frame in
 // which nothing is there. The least of several rounds, for whatever is compiled
 // later or runs beside it only adds to it.
 const total=()=>v8.getHeapStatistics().total_allocated_bytes,wrong=[],told=[],g=await room(),{hands}=g
 const left=f=>{let k=0,least=Infinity;for(let i=0;i<700;i++)f(k++);for(let r=0;r<6;r++){const a=total();for(let i=0;i<60;i++)f(k++);least=Math.min(least,(total()-a)/60/1024)}return least}
 if(total()===undefined)check('a frame leaves next to nothing behind',wrong,'this Node does not count it')
 else{
  const bare=left(()=>g.frame()),most=(name,kb,f)=>{const n=left(f)-bare;told.push(`${name} ${n.toFixed(0)}`);if(n>kb)wrong.push(`${name}: ${n.toFixed(1)} kB a frame, at most ${kb}`)}
  for(let i=0;i<60;i++)hands.put(g.cup('n'+i),{x:X-1.8+.4*(i%10),y:Y,z:Z+1+.18*(i/10|0)});g.stand(X,Z-.3);g.face(V(X,Y,Z+1.3));g.run(3);hands.pointer.inside=true;const over=i=>{hands.move(g.event(300+i*7%700,300+i*3%200));g.frame()}
  most('60 cups about',14,over)
  const t=set(g,g.thing('plank',box(1.9,.025,.16),{material:'wood',mass:2.6,sort:'plank'}),X,Z-.8);g.stand(X,Z+.5);hands.take(t);g.run(1);most('a plank in the hand',20,()=>g.frame())
  const stone=V(X,Y+.9,WALL);g.face(stone);g.down(stone);g.run(1);const slide=(y,z)=>i=>{hands.move(g.event(...g.on(V(X-1+2*Math.abs(Math.sin(i/90)),y,z))));g.frame()}
  most('held out along a wall',40,slide(Y+.9,WALL));most('over the floor',40,slide(Y,Z-.9))
  check('a frame leaves next to nothing behind',wrong,told.join(', ')+` kB, and ${bare.toFixed(0)} with nothing there`)
 }
 g.leave()
}
performance.now=wall;done('The hands let go')
