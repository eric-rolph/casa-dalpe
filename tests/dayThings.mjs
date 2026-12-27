// node tests/dayThings.mjs     what lies about on the first day, seats, doors
// under a thumb, the floors and the broom, and the way of the light from the
// first morning to the second.
import {V,far,page} from './stub/hand.mjs'
import {T,check,done,drawer,say as tell,site} from './stub/day.mjs'
import {first} from '../src/places.js'
import {skin} from '../src/ware.js'
const {abs,hypot,PI}=Math,n2=v=>v.toFixed(2),deg=a=>(a*180/PI).toFixed(0),UP=V(0,1,0)
// Where one stands to take each of them.
const beside={lantern:[-1.9,-4.2,-.7],'old broom':[-1.9,-4.2,-.7],sack:[-5.4,-3.6,-.7],pail:[-4.6,-5.2,-2.7],'hay fork':[-4.6,-5.4,-2.7],'cow bell':[-4.8,-5.6,-2.7],stool:[1.9,-1.8,.1],'loose board 2':[1.8,-1.3,.1],'loose board 1':[6,-1.6],'loose slab 5':[5.6,-.6],'loose slab 1':[5.6,2.9],'loose slab 2':[5.3,5.6],'loose slab 3':[7,2.6],'loose slab 4':[4.6,4],bucket:[5,1.6]},ids=Object.keys(beside)
const reachFor=(g,id)=>{const t=g.hands.get(id);g.go(...beside[id]);g.run(1.2);g.face(g.middle(t));g.run(.2);return g.take(t)}
const seen=(g,id)=>{const t=g.hands.get(id);return {at:t.root.position.clone(),q:t.root.quaternion.clone(),up:UP.clone().applyQuaternion(t.root.quaternion).y}}
{
 // As it is found: it stands still, on something, and nothing is written down.
 const g=await page(),{w,hands}=g,wrong=[],more=[];let kg=0
 for(const id of ids){
  const t=hands.get(id),was=seen(g,id);g.go(...beside[id]);g.run(4);const now=seen(g,id);g.run(4);const still=far(now.at,seen(g,id).at)
  if(still>.0005)wrong.push(`${id} moves ${n2(still*100)} cm in four seconds`)
  if(far(was.at,now.at)>.13)wrong.push(`${id} was drawn ${n2(far(was.at,now.at)*100)} cm from where it lies`)
  if(w.store.thing(id))wrong.push(id+' is written down and nobody has touched it')
  if(t.startPeg&&!t.peg)wrong.push(id+' does not hang on its nail')
  if(first[id==='old broom'?'broom':id==='hay fork'?'fork':'']?.wall&&!t.leans)wrong.push(id+' does not lean')
  let shadow=false;t.root.traverse(o=>{shadow||=o.castShadow});if(!shadow)wrong.push(id+' has no shadow')
  if(!t.mass)wrong.push(id+' has no weight');kg+=t.mass;more.push(`${id} ${t.mass.toFixed(1)}`)
 }
 check('fifteen things lie, lean and hang where they were left',wrong,more.join(', ')+` kg, together ${kg.toFixed(0)}`);w.dispose()
}
{
 // Taken with a press, put down with a press, and there again after a reload.
 const box=drawer(),g=await page(box),{w,hands}=g,wrong=[],kept=new Map();let worst=0
 ids.forEach((id,i)=>{
  const t=hands.get(id);if(!reachFor(g,id)){wrong.push(id+' cannot be taken');return}
  const x=24+i%4*1.3,z=36+(i>>2)*1.6,y=site.ground(x,z),p=V(x,y,z);g.go(x-1.1,z+.5,undefined,p);g.run(.8);g.face(p);g.run(.1)
  const close=far(g.camera.position,g.middle(t));if(close<.45)wrong.push(`${id} is held ${n2(close)} m before the eye`)
  g.tap(p);g.run(3);if(hands.held){wrong.push(id+' is not put down');hands.grab?.();g.run(2)}
  const s=seen(g,id);if(far(s.at,p)>1.1)wrong.push(`${id} lies ${n2(far(s.at,p))} m from where it was put`);kept.set(id,s)
 })
 g.run(4);for(const id of ids){const d=far(seen(g,id).at,kept.get(id)?.at||V());if(d>.03)wrong.push(`${id} went ${n2(d*100)} cm further on the grass`);kept.set(id,seen(g,id))}
 g.leave();const h=await page(box);h.go(25.5,43.5,undefined,V(25.5,site.ground(25.5,40),40));h.run(3)
 for(const id of ids){const a=kept.get(id),b=seen(h,id),d=far(a.at,b.at),turn=2*Math.acos(Math.min(1,abs(a.q.dot(b.q))));worst=Math.max(worst,d);if(d>.02||turn>.06)wrong.push(`${id} is ${n2(d*100)} cm away and ${deg(turn)} degrees round after a reload`)}
 check('each is taken, put on the meadow, and lies there tomorrow',wrong,`at most ${(worst*1000).toFixed(1)} mm away after a reload`);h.w.dispose()
}
{
 // The long ones lean where a hand holds them against a wall.
 const box=drawer(),g=await page(box),{hands}=g,wrong=[],more=[],want=new Map()
 for(const [id,z] of [['loose board 1',-6.4],['old broom',-7.1],['hay fork',-2.2],['loose slab 5',-5.6]]){
  const t=hands.get(id);if(!reachFor(g,id)){wrong.push(id+' cannot be taken');continue}
  g.go(5.9,z);const p=V(4.51,site.ground(4.9,z)+.75,z);g.face(p);g.run(1);g.tap(p);g.run(3);const s=seen(g,id);more.push(`${id} ${t.leans?'leans':'lies'}`)
  if(hands.held){wrong.push(id+' is still in the hand');hands.grab();g.run(1);continue}
  if(!t.leans)wrong.push(id+' does not lean');want.set(id,s.at)
 }
 g.leave();const h=await page(box);h.go(6.2,-6.6);h.run(3);for(const [id,p] of want){const t=h.hands.get(id);if(far(p,t.root.position)>.02||!t.leans)wrong.push(`${id} after a reload: ${n2(far(p,t.root.position)*100)} cm, ${t.leans?'leans':'does not lean'}`)}
 check('what is long is put against a wall',wrong,more.join(', '));h.w.dispose()
}
{
 // A press sits down, a step stands up, and the head is where it should be.
 const g=await page(),{w,hands,walk}=g,wrong=[],more=[],leaf=hands.get('hinge F.pass.door')
 leaf.value=1.6;leaf.latched=false;g.run(.5)
 const stool=hands.get('stool').root.position
 for(const [name,from,p,eye,id] of [['bench',[2.2,1.6],[2.2,.36,.22],1.13,'bench'],['stool',[1.9,-1.7,.1],[stool.x,stool.y+.39,stool.z],1.17,null],['bed',[-5.3,-4.2,-.7],[-6.6,-.6,-3.8],-.2,null],['sill of Sole, from within',[1.5,-1.55,.1],[.3,.02,-1.55],.79,'S.pass.door'],['sill of Sole, from outside',[-1,-1.55],[.2,.02,-1.55],.79,'S.pass.door'],['sill of Faggio',[-1.7,-3.75,-.7],[-2.9,-.73,-3.75],.04,'F.pass.door'],['edge of the terrace',[-2,-4.3,-.7],[-2,-.78,-5.2],0,'edge'],['stable sill',[-1.2,-4.45],[.2,-1.75,-4.45],-.98,'S.pass.stable-1']]){
  const to=V(...p),y=from[2];g.go(from[0],from[1],y);g.run(.8);g.face(to);g.run(.1);hands.pointer.inside=true;hands.move(g.event(...g.on(to)));g.run(.15)
  if(hands.answer!=='seat')wrong.push(`${name}: the pointer says ${hands.answer}`)
  const back=[walk.data.x,walk.data.z];g.tap(to);g.run(3);const s=walk.seat
  if(!s||id&&s.id!==id){wrong.push(`${name}: ${s?'one sits on '+s.id:'nobody sits'}`);continue}
  if(abs(g.camera.position.y-eye)>.08)wrong.push(`${name}: the eye is at ${n2(g.camera.position.y)}, not ${n2(eye)}`);more.push(`${name} ${n2(g.camera.position.y)}`)
  walk.keys.add('KeyW');g.run(.3);walk.keys.clear();g.run(1.5);if(walk.seat)wrong.push(name+': a step does not get one up')
  else if(!s.lying&&hypot(walk.data.x-back[0],walk.data.z-back[1])>.5)wrong.push(`${name}: one stands ${n2(hypot(walk.data.x-back[0],walk.data.z-back[1]))} m from before`)
 }
 // A pull across a seat turns the head and does not sit.
 {const p=V(2.2,.36,.22);g.go(2.2,1.6);g.run(.5);g.face(p);g.run(.1);g.down(p);const [x,y]=g.on(p);const r=g.move([x+80,y],.2);g.up();g.run(1);if(walk.seat||r!=='look')wrong.push('a pull over the bench sits down, or does not look: '+r)}
 check('one sits on the bench, the stool, a sill, the edge, and lies on the leaves',wrong,'the eye at '+more.join(', '));w.dispose()
}
{
 // A door under a thumb and under a press, and how it falls shut.
 const g=await page(),{w,hands}=g,wrong=[],more=[],touch=(id,a,b,px)=>{
  const t=hands.get('hinge '+id),s=id[0]==='F'?-1:1,p=t.root.localToWorld(V(s<0?.03:0,b,s*a));g.face(p);g.run(.1);const e=g.event(...g.on(p),5);e.pointerType='touch'
  hands.down({...e});let r;for(let i=0;i<10;i++){e.clientY-=px/10;e.timeStamp+=16;r=hands.move({...e});g.frame();if(r==='look')break}hands.up({...e});g.run(1.5);return r==='look'?'looks':'pulls'}
 const height=1.71
 // Set by hand, with its body, and nothing left of what it was about to do.
 const set=(t,v)=>{t.goal=null;t.v=0;t.value=v;t.latched=!v;t.pose(v);t.body.setTranslation(t.root.getWorldPosition(V()),true);t.body.setRotation(t.root.getWorldQuaternion(new T.Quaternion()),true)}
 for(const [id,from] of [['F.pass.door',[-1.7,-3.75,-.7]],['S.field.door',[5.8,-3.65]]]){
  const t=hands.get('hinge '+id);g.go(...from);g.run(.6)
  const got=[[.1,1.05],[.4,1.05],[.75,1.05],...(id[0]==='F'?[[.4,height*.82]]:[])].map(([a,b])=>touch(id,a,b,60)),want=['looks','looks','pulls',...(id[0]==='F'?['pulls']:[])]
  // One finger from the free edge towards the pin opens it far enough to walk through.
  if(id[0]==='F'){set(t,0);g.run(.2);const p=t.root.localToWorld(V(.03,1.05,-.72));g.face(V(-3.2,.25,-3.8));g.run(.1);const e=g.event(...g.on(p),5);e.pointerType='touch';hands.down({...e});for(let i=0;i<14;i++){e.clientX-=13;e.timeStamp+=16;hands.move({...e});g.frame()}hands.up({...e});g.run(3);if(abs(t.value)<.8)wrong.push(`${id}: a stroke of 180 points towards the pin leaves it at ${deg(abs(t.value))}`);else more.push(`a stroke of 180 points opens it ${deg(abs(t.value))}`)}
  set(t,0);g.run(.2)
  if(got.join()!==want.join())wrong.push(`${id}: at the pin, the middle, the free edge${id[0]==='F'?' and the batten':''} it ${got.join(', ')}`);more.push(got.join(' '))
  // Drawn open by less than ten degrees and let go, it falls into its latch.
  const F=id[0]==='F',board=V(F?.03:0,1.05,(F?-1:1)*.75),hold=()=>t.root.localToWorld(board.clone());g.face(hold());g.run(.1);g.down(hold());const [a,b]=g.on(hold());let far=0;for(let i=1;i<=120&&abs(t.value)<.10;i++){far=i;g.move([a,b+(F?-1:1)*i*2],1/60);if(i%4===0)g.run(.3)}
  const most=abs(t.value);g.up();let s=0;while(!t.latched&&s<5){g.run(.05);s+=.05}
  if(!(most>.05&&most<.17))wrong.push(`${id}: ${far*2} points draw it to ${deg(most)} degrees`);if(!t.latched)wrong.push(`${id}: let go at ${deg(most)} degrees it stops at ${deg(abs(t.value))}`);else more.push(`from ${deg(most)} degrees shut in ${s.toFixed(1)} s`)
  // And from there a press always opens it.
  for(const from of [0,3,8]){set(t,(t.max>-t.min?1:-1)*from*PI/180);const p=t.root.localToWorld(V(id[0]==='F'?.03:0,1.05,(id[0]==='F'?-1:1)*.4));g.face(p);g.tap(p);g.run(2.6);if(abs(t.value)<1.1)wrong.push(`${id}: a press at ${from} degrees leaves it at ${deg(abs(t.value))}`);set(t,0);g.run(.3)}
 }
 check('a thumb looks past a door unless it is on its edge, and an open crack falls shut',wrong,more.join(', '));w.dispose()
}
{
 // What is round and falls on its side in the grass stays where it fell.
 const g=await page(),{w,hands}=g,wrong=[],n=[0,0,0];let long=0,most=0,creep=0
 g.cup('mug',V(24,30,40));g.thing('tin',new T.CylinderGeometry(.045,.045,.11,20).translate(0,.055,0),{material:'tin',mass:.35,shape:'can'},V(24,30,40));g.thing('ball',new T.SphereGeometry(.05,16,12),{material:'wood',mass:.4,shape:'ball'},V(24,30,40));g.thing('log',new T.CylinderGeometry(.06,.065,.4,20).translate(0,.2,0),{material:'wood',mass:3,shape:'can'},V(24,30,40))
 for(const [x,z] of [[24,40],[10,-14],[30,12]]){
  site.lean(x,z,n);const down=Math.atan2(n[0],n[2]),q=new T.Quaternion().setFromAxisAngle(V(Math.sin(down),0,Math.cos(down)),PI/2);g.go(x+1.2,z);g.run(3)
  for(const id of ['mug','tin','ball','log','bucket','pail','old broom','hay fork','stool','lantern']){
   const t=hands.get(id),h=site.ground(x,z)+.25;g.go(x+1.2,z);g.run(.5);hands.unhang?.(t);hands.put(t,{x,y:h,z},0);g.run(.2);t.leans=null;t.root.position.set(x,h,z);t.root.quaternion.copy(q)
   t.body.setEnabled(true);t.body.setTranslation({x,y:h,z},true);t.body.setRotation(q,true);t.body.setLinvel({x:0,y:0,z:0},true);t.body.setAngvel({x:0,y:0,z:0},true);hands.physics.awake.add(t)
   let s=0;while(hands.physics.awake.has(t)&&s<30){g.run(.1);s+=.1}const at=t.root.position.clone(),d=hypot(at.x-x,at.z-z);g.run(1);creep=Math.max(creep,far(at,t.root.position));long=Math.max(long,s);most=Math.max(most,d)
   if(s>4||d>1.2)wrong.push(`${id} at ${x} ${z}: ${s.toFixed(1)} s and ${n2(d)} m`);hands.put(t,{x:x+20,y:site.ground(x+20,z)+.1,z},0)
  }
 }
 if(creep>.002)wrong.push(`something creeps on by ${(creep*1000).toFixed(0)} mm in a second`)
 check('round things come to rest in the grass',wrong,`ten things on banks of 19 to 25 degrees, the longest ${long.toFixed(1)} s, the furthest ${n2(most)} m`);w.dispose()
}
{
 // A floor is swept by hand: what lies on it goes where the twigs go, the dust
 // goes, and both are still gone tomorrow.
 const box=drawer(),g=await page(box),{w,hands,walk}=g,wrong=[],f=w.find('first day').userData.floors[0],[x0,z0,x1,z1]=f.room.box,inside=()=>f.list.filter(l=>l.x>x0&&l.x<x1&&l.z>z0&&l.z<z1).length,part=()=>{let n=0;for(let i=0;i<f.dust.length;i++)n+=f.dust[i]<120;return n/f.dust.length}
 const leaf=hands.get('hinge F.pass.door');leaf.value=1.7;leaf.latched=false;const before=[inside(),part()],t=hands.get('old broom');if(!reachFor(g,'old broom'))wrong.push('there is no broom in the hand')
 const light=w.journey.now.at,y=f.room.y;let strokes=0,s=0
 const stroke=(a,b,sec=.55)=>{const A=V(a[0],y,a[1]),B=V(b[0],y,b[1]);g.down(A);g.move(B,sec);g.up();g.run(.12);strokes++;s+=sec+.12}
 // From the far corner towards the door, standing behind what one pushes.
 for(const [sx,sz,to] of [[-5.9,-6.0,[-4.6,-4.6]],[-5.4,-5.2,[-3.9,-4.0]],[-4.8,-4.3,[-3.4,-3.75]],[-4.4,-3.9,[-2.9,-3.75]]]){
  g.go(sx,sz,y,V(sx+(to[0]-sx)*.75,y,sz+(to[1]-sz)*.75));g.run(.5);const l=hypot(to[0]-sx,to[1]-sz),u=[(to[0]-sx)/l,(to[1]-sz)/l]
  for(let i=0;i<9;i++){const k=(i-4)*.14,a=[sx+u[0]*.6-u[1]*k,sz+u[1]*.6+u[0]*k],b=[sx+u[0]*1.65-u[1]*k,sz+u[1]*1.65+u[0]*k];stroke(a,b)}
 }
 const after=[inside(),part()];if(hands.held!==t)wrong.push('the broom was put down while sweeping')
 if(!(after[1]>before[1]+.12))wrong.push(`swept ${(before[1]*100).toFixed(0)} to ${(after[1]*100).toFixed(0)} % of the floor`);if(!(after[0]<before[0]))wrong.push(`${before[0]} leaves before and ${after[0]} after`)
 if(!(w.journey.now.at>=light))wrong.push('it is no work')
 g.run(3);const goal=JSON.stringify(f.keep()).length;g.leave();const h=await page(box),k=h.w.find('first day').userData.floors[0];let off=0;for(let i=0;i<f.dust.length;i++)off+=abs(f.dust[i]-k.dust[i])/255;off/=f.dust.length;if(off>.05)wrong.push(`the dust is off by ${(off*100).toFixed(1)} % after a reload`)
 let away=0;f.list.forEach((l,i)=>{const m=k.list[i];if(m)away=Math.max(away,hypot(l.x-m.x,l.z-m.z))});if(k.list.length!==f.list.length||away>.06)wrong.push(`${f.list.length} leaves, ${k.list.length} after a reload, one ${n2(away)} m away`)
 check('the broom sweeps, and swept it stays',wrong,`${strokes} strokes in ${s.toFixed(0)} s: ${before[0]} leaves within, then ${after[0]}, ${(before[1]*100).toFixed(0)} then ${(after[1]*100).toFixed(0)} % clean, ${goal} letters in the save`);h.w.dispose()
}
{
 // Nothing stands still for whoever only looks: the light creeps.
 const g=await page(),{w,walk}=g,wrong=[],j=w.journey,suns=()=>V(...site.sun(j.now.month,j.now.hour).dir),more=[]
 g.go(22,41);g.run(2);const a=j.now.at,p=suns(),h=j.now.hour;g.run(60);const turn=p.angleTo(suns())
 if(!(j.now.at>a&&j.now.at-a<.1))wrong.push(`in a minute the light goes on by ${(j.now.at-a).toFixed(3)}`);if(!(turn>.01))wrong.push(`the sun moves ${deg(turn)} degrees`);more.push(`${((j.now.hour-h)*60).toFixed(0)} minutes of the sun in one that one looks, ${(turn*180/PI).toFixed(1)} degrees`)
 // Sitting it goes faster, and lying down by day it is a rest with moving light.
 const sit=V(2.2,.36,.22);g.go(2.2,1.6);g.run(.5);g.face(sit);g.tap(sit);g.run(3);let b=j.now.at;g.run(60);const seat=j.now.at-b;if(!walk.seat||!(seat>1.7*(1/16)))wrong.push(`a minute on the bench is worth ${seat.toFixed(3)}`);more.push(`a minute on the bench ${seat.toFixed(2)}`)
 walk.stand();g.run(2);const bed=V(-6.6,-.6,-3.8);g.go(-5.3,-4.2,-.7);g.run(1);g.face(bed);g.tap(bed);g.run(5);b=j.now.at;g.run(30);const rest=j.now.at-b;if(!walk.seat?.lying||!(rest>.3&&rest<.6)||j.now.day!==1)wrong.push(`half a minute on the leaves by day is worth ${rest.toFixed(3)}`);more.push(`on the leaves ${(rest*2).toFixed(2)}`)
 check('the light creeps, goes on while one sits and flies while one lies',wrong,more.join(', '));w.dispose()
}
{
 // With a wall close by on the right a hand holds what it carries this side of it.
 const g=await page(),{hands}=g,wrong=[],more=[],p=V()
 for(const id of ['lantern','bucket','stool','cow bell']){
  const t=hands.get(id);hands.take(t);g.go(-2.38,-5.3,-.7,V(-2.55,.4,-2.5));g.run(1.5);let deep=0;const b=t.box
  for(let i=0;i<8;i++)deep=Math.max(deep,-2.7-p.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(t.root.matrixWorld).x)
  more.push(`${id} ${n2(deep*100)}`);if(deep>.03)wrong.push(`${id} is ${n2(deep*100)} cm deep in the wall`);if(hands.held!==t)wrong.push(id+' is not in the hand');hands.put(t,{x:12,y:site.ground(12,-8),z:-8});g.run(.5)
 }
 // A flame beside a wall is held back, in the middle of a room and on its nail it is not.
 const lamp=hands.get('lantern'),lights=[],bright=()=>{let n=0;for(let i=0;i<60;i++){g.frame();for(const l of lights)n+=l.intensity/60}return n};g.w.scene.traverse(o=>{if(o.isPointLight)lights.push(o)});hands.take(lamp);lamp.setLit(true);g.go(-4.6,-4.6,-.7,V(-6,.2,-4.6));g.run(3);const free=bright();g.go(-2.38,-5.3,-.7,V(-2.55,.4,-2.5));g.run(3);const wall=bright();hands.put(lamp,{x:-2.62,y:-.7,z:-5.3});g.run(5);const down=bright()
 if(!(wall<.5*free))wrong.push(`the flame is ${n2(wall/free)} as bright beside a wall`);if(!(free>0&&down>.8*free))wrong.push(`the flame is ${n2(free)} in a room and ${n2(down)} on the floor`);more.push(`a flame beside a wall ${n2(wall/free)}`)
 check('what is carried stays this side of a wall',wrong,`centimetres in it: ${more.join(', ')}`)
 // The light of a lamp is held back by the eye alone, also on old ware.
 const no=[];for(const both of [false,true]){const sh={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};skin(undefined,both).onBeforeCompile(sh);if(/-hot;/.test(sh.fragmentShader))no.push('what shines is held back before the eye sees it');if(!/day$/.test(skin(undefined,both).customProgramCacheKey()))no.push('it would be taken for the ware of the old game')}
 check('ware in the light of the new page',no);g.w.dispose()
}
{
 // The whole way of the first day as somebody might go it: a few pieces of work
 // with a look round between them, a seat in the gold light, the lantern lit in
 // the evening, in through the door, hung up, and to bed.
 const box=drawer(),g=await page(box),{w,hands,walk}=g,wrong=[],log=[],j=w.journey,lids=()=>document.body.children?.length??0;let time=0
 const run=s=>{g.run(s);time+=s},mark=what=>log.push(`${what} ${(time/60).toFixed(1)}`),marks={};const own=w.journey
 const see=()=>{const l=j.now.light;if(marks[l]===undefined){marks[l]=time;mark(l)}}
 const wander=(x,z,y,to,s=14)=>{g.go(x,z,y,to);for(let i=0;i<s;i+=2){run(2);see()}}
 const press=p=>{g.face(p);run(.2);g.tap(p);run(1.6);see()}
 // Coffee has a test of its own. Here it is drunk whenever the light asks.
 j.wait('gold.cup',()=>true)
 see();wander(20,38,undefined,V(0,0,0),30);wander(6,1,undefined,V(6,.8,4),20)
 // The bucket is set upright by the bench, two slabs go to the wall.
 const bring=(id,x,z,y,p)=>{if(!reachFor(g,id)){wrong.push(id+' cannot be taken');return}time+=3;wander(x,z,y,p);press(p);if(hands.held){wrong.push(id+' is not put down');hands.grab();run(1)}}
 bring('bucket',1.2,1.6,undefined,V(1,site.ground(1,.8),.8))
 bring('loose slab 1',5.8,-3.1,undefined,V(4.5,.8,-3.0))
 {const p=V(-2.7,.32,-3.9);wander(-1.9,-3.9,-.7,p,8);press(p);run(1);if(abs(hands.get('hinge F.pass.door').value)<1)wrong.push('the door does not open')}
 bring('loose slab 2',5.8,-3.9,undefined,V(4.5,.8,-4.3))
 bring('stool',-1.7,-3.2,-.7,V(-2.0,-.78,-3.9))
 bring('loose board 2',-1.8,-4.4,-.7,V(-1.6,-.78,-3.3))
 wander(-4.6,-4.4,-.7,V(-6.6,-.5,-3.5),30);wander(-1.5,8,undefined,V(0,0,-20),30)
 const morning=time;while(j.now.at<1&&time<1500)wander(3,6,undefined,V(-20,2,-20),20)
 see();const p=V(2.2,.36,.22),sit=()=>{g.go(2.2,1.6);g.run(.5);press(p);if(!walk.seat)wrong.push('nobody sits on the bench')};sit();for(let i=0;i<60;i++)run(5),see()
 // The gold light has all the time in the world, until the lantern was in a hand.
 if(!(j.now.at>1.1&&j.now.at<1.31)||!j.now.stands)wrong.push(`the gold stands at ${n2(j.now.at)}`);walk.stand();run(2)
 if(!reachFor(g,'lantern'))wrong.push('the lantern stays on its nail');mark('lantern taken');wander(1.3,1.5,undefined,V(1.2,.36,.25),6);press(V(1.2,.36,.25));if(hands.held){wrong.push('the lantern does not stand on the bench');hands.grab();run(1)}
 sit();{const t=time;while(j.now.at<2&&time<t+600)run(5),see()}walk.stand();run(2)
 // In the evening it waits, out of doors and without a light, and yet it drifts.
 const e=j.now.at;wander(1.5,1.6,undefined,V(1.2,.4,.25),90);if(!(j.now.at>e&&j.now.at<2.31)||!j.now.stands)wrong.push(`the evening stands at ${n2(j.now.at)}`)
 {const t=hands.get('lantern');g.face(g.middle(t));run(.3);if(!g.take(t))wrong.push('the lantern stays on the bench')}hands.use();run(1.5);const lamp=hands.get('lantern');if(!lamp.lit)wrong.push('the lantern does not burn');mark('lit')
 const claim=w.lamps?.claims?.find?.(c=>c.name==='lantern');see();wander(-1.2,-1,undefined,V(-2,-.5,-5),40);let n=0;while(j.now.at<3&&n++<40)wander(-1.2,-2,undefined,V(-2,-.5,-5),10)
 if(j.now.light!=='blue')wrong.push('there is no blue hour: '+j.now.light);const door=hands.get('hinge F.pass.door');if(abs(door.value)<1){const p=V(-2.7,.32,-3.9);g.go(-1.8,-3.9,-.7,p);press(p)}
 // In, and the lantern on the nail over the bed.
 const nail=first.nails.find(n=>n[0]==='nail bed')[1],on=V(nail[0],nail[1],nail[2]);g.go(-5.5,-4.1,-.7,on);run(1);g.face(on);run(.6);g.tap(on);run(2);if(lamp.peg?.id!=='nail bed'){wrong.push(`the lantern ${lamp.peg?'hangs on '+lamp.peg.id:hands.held?'stays in the hand':'lies somewhere'}`);if(hands.held){hands.grab();run(1)}}
 const bed=V(-6.6,-.6,-3.8);g.go(-5.3,-4.2,-.7,bed);run(.8);press(bed);if(!walk.seat?.lying)wrong.push('nobody lies on the leaves');mark('in bed');let s=0;while(j.now.day===1&&s<40){run(.5);s+=.5}
 if(j.now.day!==2||j.now.light!=='morning')wrong.push(`after ${s} s in bed it is ${j.now.light} of day ${j.now.day}`);mark('second morning');if(lamp.lit)wrong.push('the lantern burns all night');run(12);if(j.now.at>.1)wrong.push(`the morning is over before one is up: ${n2(j.now.at)}`)
 walk.keys.add('KeyW');run(.4);walk.keys.clear();run(2);if(walk.seat)wrong.push('nobody gets up');if(j.now.day!==2)wrong.push('up again it is day '+j.now.day)
 const where=new Map(ids.map(id=>[id,hands.get(id).root.position.clone()]));run(6);g.leave();const h=await page(box);h.go(-1.9,-4.2,-.7);h.run(3);h.go(5.5,0);h.run(3)
 if(h.w.journey.now.day!==2)wrong.push('loaded it is day '+h.w.journey.now.day);for(const id of ids){const d=far(where.get(id),h.hands.get(id).root.position);if(d>.02)wrong.push(`${id} is ${n2(d*100)} cm away the next day`)}
 check('one goes from the first morning to the second',wrong,'minutes: '+log.join(', '));h.w.dispose()
}
done('The first day has things in it')
