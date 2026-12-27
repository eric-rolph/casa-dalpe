// node tests/dayHands.mjs     the hands of the new entry, by their owner:
// what stays where it was put, what is found again, what a changed wall does
import {T,site,check,done,drawer} from './stub/day.mjs'
import {V,far,page,wall} from './stub/hand.mjs'
const {spots,place}=await import('../src/places.js'),{found}=await import('../src/foundState.js')
const cm=v=>(100*v).toFixed(1)+' cm'
{
 const wrong=[],fine=[]
 for(const f of ['reach','bodies','placing','drifts','pour','sound','grasp','carve','motes','leaves','campTent','works/bed','works/sweep','works/hang'])try{await import(`../src/${f}.js`);fine.push(f)}catch(e){wrong.push(f+'.js does not load: '+e.message)}
 check('kept files that the hands need load on the new page',wrong,fine.join(' '))
}
// Where the houses have no rooms yet, the floors come from the plan. As soon
// as the land has its own, those are used.
const floors=g=>{
 // The page's own bucket stands where one of the cups will.
 if(g.hands.get('bucket'))g.hands.remove('bucket',true)
 const {hands,mesh}=g,built=[]
 for(const [n,s] of Object.entries(spots))if(s.length>2){
  const p=place(n);g.go(p.x,p.z,p.y);g.run(.6)
  const h=hands.physics.cast(V(p.x,p.y+.25,p.z),V(0,-1,0),.4);if(h&&Math.abs(h.point.y-p.y)<.05)continue
  mesh(new T.BoxGeometry(.9,.04,.9).translate(p.x,p.y-.02,p.z),/terrace|bench/.test(n)?'stone':'wood','floor of '+n);built.push(n)
 }
 // The car drives, so its seat is nobody's place. It is a box here.
 mesh(new T.BoxGeometry(.6,.62,.6).translate(...seat).translate(0,-.31,0),'cloth','seat')
 hands.sync();return built
}
const seat=[25.4,site.ground(25.4,50.6)+.62,50.6],all=Object.keys(spots).map(n=>[n,place(n)]).concat([['carSeat',{x:seat[0],y:seat[1],z:seat[2]}]])
const EDGE=new Set(['faggioDown','limeFaggio','soleLow','limeSole'])
const beside=(g,p)=>g.go(p.x+(p.x<50?.7:-.7),p.z,p.y)
{
 // The cup test.
 const box=drawer(),a=await page(box),wrong=[],woken=[],gone=[],taken=[],built=floors(a),cups=new Map();let worst=0
 for(const [n,p] of all){const c=a.cup('cup '+n);a.hands.put(c,p,1);cups.set(n,c)}
 for(const [n,p] of all){
  const c=cups.get(n);beside(a,p);a.run(1)
  if(!c.body.isEnabled())wrong.push(n+': it still waits for its ground')
  const at=c.root.position.clone();c.at=at;a.run(9)
  const off=Math.hypot(at.x-p.x,at.z-p.z),d=far(at,c.root.position);worst=Math.max(worst,d)
  // Where something stands by now, a heap or a tap, it is on it or beside it.
  const top=a.hands.physics.cast(V(p.x,p.y+1.3,p.z),V(0,-1,0),1.6,{skip:c}),full=top&&top.point.y>p.y+.05
  if(full){taken.push(n);if(off>.5||Math.abs(at.y-top.point.y)>.02&&off<.02)wrong.push(`${n}: ${cm(off)} beside its place, ${cm(at.y-top.point.y)} above what stands there`)}
  // On stones on edge the cup finds the next one that is level.
  else if(off>(EDGE.has(n)?.06:.02)||Math.abs(at.y-p.y)>.05)wrong.push(`${n}: set down ${cm(off)} beside its place, ${cm(at.y-p.y)} above it`)
  if(d>.02)wrong.push(`${n}: moved ${cm(d)} in ten seconds`)
  // A knock on the table, and it still stands there.
  a.hands.physics.rest(c);a.run(3);const k=far(at,c.root.position),up=V(0,1,0).applyQuaternion(c.root.quaternion).y;if(k>.02||up<.8)woken.push(`${n}: moved ${cm(k)}, ${(Math.acos(up)*57.3).toFixed(0)} degrees from upright`)
 }
 check('a cup set on every named place stays there for ten seconds',wrong,`${all.length} places, at most ${(1000*worst).toFixed(1)} mm. Floors from the plan: ${built.length}. Something else stands at: ${taken.join(' ')||'none'}`)
 check('and when something wakes it',woken)
 a.leave()
 const b=await page(box);floors(b)
 for(const [n] of all)cups.set(n,Object.assign(b.cup('cup '+n,V(24,site.ground(24,40),40)),{old:cups.get(n).at}))
 worst=0;for(const [n,p] of all){const c=cups.get(n);beside(b,p);b.run(3);const d=far(c.old,c.root.position);worst=Math.max(worst,d);if(!(d<=.02))gone.push(`${n}: ${cm(d)} away`)}
 check('saved and loaded, every cup stands within two centimetres',gone,`at most ${(1000*worst).toFixed(1)} mm`)
 b.leave()
}
{
 // Why one of them used to end up 12 cm further down: it does not slide. Set
 // upright on 26 degrees it stands on its uphill edge alone, swings down until
 // its foot lies flat, and on past 38 degrees, where it goes over.
 // A plate of its own, for the stone in the path is still being built.
 const g=await page(),steep=26,k=Math.tan(steep/57.3),p={x:24,z:40};p.y=site.ground(24,40)+1;const m=g.mesh(new T.BoxGeometry(1.4,.1,1.4).translate(0,-.05,0),'stone','a steep stone');m.position.set(p.x,p.y,p.z);m.rotation.x=steep/57.3;m.updateMatrixWorld();g.hands.sync()
 const c=g.cup('upright',V(p.x,p.y+.002,p.z)),d=g.cup('laid');g.hands.put(d,{x:p.x+.3,y:p.y,z:p.z});g.go(p.x+1.1,p.z);g.run(1)
 const a=c.root.position.clone(),b=d.root.position.clone(),q=d.root.quaternion.clone();c.root.position.y+=.02;c.body.setTranslation(c.root.position,true);g.hands.physics.rest(c);g.hands.physics.rest(d);g.run(3)
 const up=t=>Math.acos(V(0,1,0).applyQuaternion(t.root.quaternion).y)*57.3,wrong=[]
 if(far(b,d.root.position)>.01||Math.abs(up(d)-steep)>2)wrong.push(`the one laid by a hand moved ${cm(far(b,d.root.position))} and leans ${up(d).toFixed(0)} degrees`)
 check('on a stone as steep as the second one a cup stands along the slope',wrong,`laid by a hand ${(1000*far(b,d.root.position)).toFixed(1)} mm, dropped upright ${cm(far(a,c.root.position))} and ${up(c).toFixed(0)} degrees`)
 g.leave()
}
{
 // By script into a closed heap, into a pipe, under a table, on a table.
 const g=await page(),wrong=[],x=24,z=40,y=site.ground(x,z)+1,box=(n,w,h,d,at,s='stone')=>{const m=g.mesh(new T.BoxGeometry(w,h,d),s,n);m.position.set(...at);m.updateMatrixWorld();return m};box('floor',3,.1,3,[x,y-.05,z]);box('heap',.6,.46,.5,[x-.8,y+.22,z]);g.mesh(new T.CylinderGeometry(.02,.02,.7,12).translate(x,y+.32,z-.8),'iron','pipe');box('table top',.8,.03,.8,[x+.9,y+.72,z],'wood');g.hands.sync();g.go(x,z+1);g.run(1)
 const goes=(n,at)=>{const c=g.cup(n);g.hands.put(c,{x:at[0],y:at[1],z:at[2]});g.run(.8);const p=c.root.position.clone();g.hands.physics.rest(c);g.run(2);if(far(p,c.root.position)>.01)wrong.push(`${n}: awake it goes ${cm(far(p,c.root.position))} away`);return c.root.position}
 let p=goes('heap',[x-.8,y,z]);if(Math.abs(p.y-y-.45)>.01||Math.hypot(p.x-x+.8,p.z-z)>.02)wrong.push(`at the heap it is ${cm(p.y-y)} high`)
 p=goes('pipe',[x,y,z-.8]);if(Math.abs(p.y-y)>.01||Math.hypot(p.x-x,p.z-z+.8)<.05||Math.hypot(p.x-x,p.z-z+.8)>.3)wrong.push(`at the pipe it is ${cm(Math.hypot(p.x-x,p.z-z+.8))} beside, ${cm(p.y-y)} high`)
 p=goes('under',[x+.9,y,z]);if(Math.abs(p.y-y)>.01)wrong.push(`under the table it is ${cm(p.y-y)} high`)
 p=goes('on',[x+.9,y+.73,z]);if(Math.abs(p.y-y-.735)>.01)wrong.push(`on the table it is ${cm(p.y-y)} high`)
 check('a cup put into something closed stands on it or beside it, and under a table it stays below',wrong);g.leave()
}
{
 // An opening is made in a wall, and one second later a mug goes through it.
 const o=found.sole.open['S.hill.hay'],thick=found.sole.wall,[w,h]=o.size,at=V(24,site.ground(24,42)-.3,42),sill=1.1
 const whole=()=>new T.BoxGeometry(2.4,2.6,thick).translate(0,1.3,0).toNonIndexed()
 const holed=()=>{const parts=[[-1.2,-w/2,0,2.6],[w/2,1.2,0,2.6],[-w/2,w/2,0,sill],[-w/2,w/2,sill+h,2.6]].map(([a,b,c,d])=>new T.BoxGeometry(b-a,d-c,thick).translate((a+b)/2,(c+d)/2,0).toNonIndexed()),g=new T.BufferGeometry();for(const [k,s] of [['position',3],['normal',3],['uv',2]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(parts.flatMap(p=>[...p.attributes[k].array])),s));return g}
 const push=async(change,tell)=>{
  const g=await page(),m=g.mesh(whole(),'stone','a wall');m.position.copy(at);m.updateMatrixWorld();g.mesh(new T.BoxGeometry(1,.05,1.6).translate(at.x,at.y+sill-.03,at.z+thick/2+.8),'wood','board');g.mesh(new T.BoxGeometry(1,.05,1.6).translate(at.x,at.y+sill-.03,at.z-thick/2-.8),'wood','board')
  g.hands.sync();g.go(at.x+.9,at.z+1.6);g.run(1.5);const c=g.cup('mug',V(at.x,at.y+sill+.002,at.z+thick/2+.35));g.run(.6)
  if(change){change(m);tell?.(g,m)}
  g.run(1);const z=c.root.position.z;g.hands.physics.rest(c);let n=0
  while(n++<95){const v=c.body.linvel();c.body.setLinvel({x:0,y:v.y,z:-1.1},true);g.frame()}
  const r={gone:z-c.root.position.z,y:c.root.position.y-at.y-sill};g.leave();return r
 }
 const cutAway=m=>{const g=holed();m.geometry.dispose();m.geometry=g},wrong=[],shut=await push(),deaf=await push(cutAway),open=await push(cutAway,(g,m)=>g.hands.refile(m)),found2=await push(cutAway,g=>g.hands.sync())
 // The same wall, only its numbers are others: the hole grows shut again.
 if(shut.gone>.36)wrong.push('it goes through the wall '+cm(shut.gone))
 if(open.gone<thick+.7||open.y<-.02||open.y>.05)wrong.push(`after refile it gets ${cm(open.gone)} far and lies ${cm(open.y)} above the sill`)
 if(found2.gone<thick+.7)wrong.push(`after a deed it gets ${cm(found2.gone)} far`)
 if(deaf.gone>.36)wrong.push('it goes through without a word to the hands, so this test proves nothing')
 check('a mug goes through an opening one second after it was made',wrong,`shut ${cm(shut.gone)}, with refile ${cm(open.gone)}, after a deed ${cm(found2.gone)}, nobody told ${cm(deaf.gone)}`)
}
{
 // The largest mesh there is, filed anew while somebody stands on it.
 const g=await page(),m=g.w.find('Grey ground');if(m){
  g.go(20,30);g.run(2);const c=g.cup('cup');g.hands.put(c,{x:20.5,y:site.ground(20.5,30),z:30});g.run(1)
  const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-20.5,p.getZ(i)-30)<2)p.setY(i,p.getY(i)-.3);p.needsUpdate=true
  const y=c.root.position.y,n=(m.geometry.index.count/3|0),t=wall();g.hands.refile(m);let frames=0,most=0
  while(frames++<240){const a=wall();g.frame();most=Math.max(most,wall()-a);if(!c.body.isEnabled()||c.root.position.y<y-.25&&c.body.isSleeping())break}
  check('dug under it, a cup goes down with the ground',Math.abs(c.root.position.y-y+.3)<.02?[]:[`it is ${cm(c.root.position.y-y+.3)} off`],`${n} triangles, ${frames} frames, ${(wall()-t).toFixed(0)} ms`)
 }
 g.leave()
}
{
 // Below its lowest floor a thing is lost, and only there.
 const box=drawer(),g=await page(box),wrong=[];floors(g)
 for(const n of ['soleDeep','soleLow','faggioDown']){
  const p=place(n),c=g.cup('deep '+n);g.hands.put(c,p);g.go(p.x+.3,p.z,p.y);g.run(.8);g.hands.physics.rest(c);g.run(2)
  if(far(c.root.position,V(p.x,p.y,p.z))>(EDGE.has(n)?.06:.02))wrong.push(`${n}: the cup in the stable is ${cm(far(c.root.position,V(p.x,p.y,p.z)))} away`)
  // Down there it is two metres under the slope and still at home, also while
  // it falls. An old rule called it lost.
  let times=0;c.lost=()=>times++;c.root.position.y+=.7;c.body.setTranslation(c.root.position,true);g.hands.physics.rest(c);g.run(2);if(times)wrong.push(`${n}: falling in the stable it is lost ${times} times`)
  if(Math.abs(c.root.position.y-p.y)>.06)wrong.push(`${n}: it ends ${cm(c.root.position.y-p.y)} above the floor`)
 }
 const [x,z]=spots.brow,c=g.cup('cup'),drop=(x,y,z,s=3)=>{g.go(x+1,z);g.run(.6);c.put=null;c.root.position.set(x,y,z);c.body.setEnabled(true);c.body.setTranslation(c.root.position,true);g.hands.physics.rest(c);g.run(s);return c.root.position}
 g.go(x+1,z);g.run(1)
 let p=drop(x,site.earth(x,z)-.6,z);if(Math.hypot(p.x-x,p.z-z)>.03||Math.abs(p.y-site.ground(x,z))>.03)wrong.push(`fallen through the slope it is at ${p.toArray().map(v=>v.toFixed(2))}`)
 const [[x0,x1],[z0,z1]]=[site.limits.x,site.limits.z]
 for(const [a,b] of [[x1+.6,20],[x0-.6,20],[10,z1+.6],[10,z0-.6]]){p=drop(a,site.ground(a,b)+.3,b,4);if(!site.within(p.x,p.z)||site.lost(p.x,p.y,p.z)||Math.hypot(p.x-a,p.z-b)>1.4)wrong.push(`over the edge at ${a}, ${b} it is found at ${p.toArray().map(v=>v.toFixed(2))}`)}
 const kept=JSON.parse(g.leave()).things.cup;if(!kept||far(V(...kept.at),p)>.02)wrong.push('the store has it somewhere else')
 check('what falls below the lowest floor lies on it again, and nothing leaves the world',wrong)
}
{
 // In the hand when the page dies without a word: the store lays it down, and
 // the hands stand it on its foot.
 const box=drawer(),g=await page(box),b=V(21,site.ground(21,40),40),c=g.thing('jug',new T.CylinderGeometry(.05,.05,.2,16),{material:'ceramic',mass:.8,shape:'can'});g.hands.put(c,b);g.go(22,40);g.run(1);const wrong=[]
 if(!g.take(c))wrong.push('it is not taken');if(g.w.store.thing('jug')?.state!=='held')wrong.push('the store does not know that it is held')
 g.w.store.write();g.w.dispose()
 const h=await page(box),d=h.thing('jug',new T.CylinderGeometry(.05,.05,.2,16),{material:'ceramic',mass:.8,shape:'can'},V(24,20,44));h.go(22,40);h.run(2)
 const p=d.root.position,off=p.y-site.ground(p.x,p.z),up=V(0,1,0).applyQuaternion(d.root.quaternion)
 if(Math.hypot(p.x-b.x,p.z-b.z)>.05||Math.abs(off-.1)>.02||up.y<Math.cos((site.lean(p.x,p.z)+3)/57.3))wrong.push(`it stands ${cm(off)} above the ground, ${(Math.acos(up.y)*57.3).toFixed(0)} degrees from upright`)
 check('a jug in the hand when the page dies stands on the ground again',wrong)
 h.leave()
}
{
 // Leaving the page in good order lays it down first, and what is saved is
 // where it lies, not where the hand was.
 const box=drawer(),g=await page(box),wrong=[],c=g.cup('cup');g.hands.put(c,{x:21,y:site.ground(21,40),z:40});g.go(22,40);g.run(1);if(!g.take(c))wrong.push('it is not taken')
 const line=JSON.parse(g.leave()).things.cup;if(line.state!=='lying')wrong.push('it is saved as '+line.state)
 const off=line.at[1]-site.ground(line.at[0],line.at[2]);if(Math.abs(off)>.02)wrong.push(`it is saved ${cm(off)} above the ground`)
 const h=await page(box),d=h.cup('cup',V(24,20,44));h.go(22,40);h.run(2);if(!(far(d.root.position,V(...line.at))<.02))wrong.push(`loaded it is ${cm(far(d.root.position,V(...line.at)))} away`)
 check('a cup in the hand when somebody leaves the page is laid down before it is saved',wrong);h.leave()
}
{
 // Six times there and back over what lies on the ground, once with a cup in
 // the hand and once without. Nothing of it may be under the ground afterwards.
 const wrong=[],flat={plank:[.16,.025,1.9,4],door:[.78,.045,1.72,46],slate:[.42,.035,.3,11],slab:[.6,.05,.8,60],big:[.9,.07,1.2,140]};let most=0,far0=0
 const level={x:26,y:site.ground(26,47),z:47}
 const over=(g,p,times,side=0)=>{for(let r=0;r<times;r++){const way=r%2?-1:1;for(let i=0;i<=75;i++){const z=p.z+1.2*way-2.4*way*i/75;g.walk.place(p.x+side,z,0,-.3,site.standing(p.x,p.y+.5,z,.42).y);g.frame()}}}
 for(const [spot,p] of [['the stone',place('flatStone')],['the meadow',place('bendMeadow')],['the grass',level]])for(const full of [true,false]){
  const g=await page(),{hands}=g;g.go(p.x,p.z+1.3,p.y);g.run(1.2)
  const mug=g.cup('mug');for(const [k,[w,h,d,mass]] of Object.entries(flat)){
   const t=g.thing(k,new T.BoxGeometry(w,h,d),{material:'wood',mass,sort:k});hands.put(t,{x:p.x,y:p.y,z:p.z-.2},1.57);g.run(1);if(full&&!hands.held){hands.take(mug);g.run(.3)}
   const was=t.root.position.clone();over(g,p,6);g.run(.5);const up=V(0,1,0).applyQuaternion(t.root.quaternion).y<0?-1:1
   for(const u of [-.45,0,.45])for(const v of [-.45,0,.45]){const c=V(u*w,up*h/2,v*d).applyMatrix4(t.root.matrixWorld),r=hands.physics.cast(V(c.x,c.y+.5,c.z),V(0,-1,0),1,{skip:t}),e=r?r.point.y-c.y:-1;most=Math.max(most,e);if(e>.005)wrong.push(`${k} on ${spot}: a corner is ${cm(e)} under the ground`)}
   if(h>.03){far0=Math.max(far0,far(was,t.root.position));if(far(was,t.root.position)>.02)wrong.push(`${k} on ${spot}: it was moved ${cm(far(was,t.root.position))}`)}
   hands.remove(k)
  }
  g.leave()
 }
 // A crate stands in the way. A leg pushes it, with full and with empty hands.
 const went=[];for(const full of [true,false]){
  const g=await page(),p=level;g.go(p.x,p.z+1.3,p.y);g.run(1.2);const t=g.thing('crate',new T.BoxGeometry(.45,.28,.32).translate(0,.14,0),{material:'wood',mass:9}),mug=g.cup('mug');g.hands.put(t,{x:p.x,y:p.y,z:p.z-.2},1.57);g.run(1);if(full){g.hands.take(mug);g.run(.3)}
  const was=t.root.position.clone();over(g,p,1,.05);g.run(2);went.push(far(was,t.root.position));if(V(0,1,0).applyQuaternion(t.root.quaternion).y<.98)wrong.push('the crate is thrown over');g.leave()
 }
 const [a,b]=went
 if(a<.05||b<.05||Math.abs(a-b)>.03)wrong.push(`a crate is pushed ${cm(a)} with a cup in the hand and ${cm(b)} without`)
 check('walked over six times, nothing is trodden into the ground, and a crate is pushed',wrong.slice(0,8),`moved at most ${cm(far0)}, the crate ${cm(a)} and ${cm(b)}`)
}
{
 // Leant on the outside of both houses, where the meadow falls along the wall
 // and away from it. It has to stay there awake, when the ground is built anew,
 // when an opening is made in another wall, and after a reload.
 const wrong=[],told=[],kinds={slab:g=>g.thing('slab',new T.BoxGeometry(.42,.03,.3),{material:'slate',mass:9.8,sort:'slab'}),broom:g=>g.thing('broom',new T.BoxGeometry(.3,1.4,.05).translate(0,.7,0),{material:'wood',mass:.8,sort:'broom',lean:true}),plank:g=>g.thing('plank',new T.BoxGeometry(1.9,.025,.16),{material:'wood',mass:2.6,sort:'plank'})}
 let leaning=0,most=0
 for(const [home,far0,side,other] of [['faggio',.2,'x','F.valley.low'],['faggio',.5,'x','F.valley.low'],['sole',.5,'z','S.valley.hay'],['sole',.8,'z','S.valley.hay']])for(const [k,make] of Object.entries(kinds)){
  const [x0,z0,x1,z1]=found[home].box,p=side==='x'?[x0,z0+(z1-z0)*far0]:[x0+(x1-x0)*far0,z0],[nx,nz]=side==='x'?[-1,0]:[0,-1],store=drawer(),ex=p[0]+nx*1.25,ez=p[1]+nz*1.25,feet=site.standing(ex,99,ez,.42).y
  // The house itself, as long as nobody has built it.
  const house=g=>{g.go(ex,ez,feet);g.run(.3);if(g.hands.physics.cast(V(ex,feet+.8,ez),V(-nx,0,-nz),1.4))return;const t=found[home].wall;for(const [a,b,c,d] of [[x0,z0,x1,z0+t],[x0,z1-t,x1,z1],[x0,z0,x0+t,z1],[x1-t,z0,x1,z1]])g.mesh(new T.BoxGeometry(c-a,9,d-b).translate((a+c)/2,feet+1,(b+d)/2),'stone','wall');g.hands.sync();g.run(.5)}
  const g=await page(store),{hands}=g,name=`${k} at ${home} ${p.map(v=>v.toFixed(1)).join('/')}`,t=make(g);house(g);hands.take(t);g.run(.8)
  const spot=V(p[0],feet+.8,p[1]);g.face(spot);g.run(.2);g.down(spot);g.run(.9);g.up();g.run(1.5);if(hands.held===t){wrong.push(name+' stays in the hand');g.leave();continue}
  const state=()=>g.w.store.thing(k).state,was=state(),at=t.root.position.clone(),moved=what=>{const d=far(at,t.root.position);most=Math.max(most,d);if(d>.02||state()!==was)wrong.push(`${name}: ${what} it goes ${cm(d)} and is ${state()}`)}
  if(was==='leaning')leaning++;else told.push(name)
  const under=V(ex,feet+1,ez);let m=null;g.w.scene.traverse(o=>{if(o.isMesh&&!m&&o.visible&&!o.userData.touch){const r=new T.Raycaster(under,V(0,-1,0),0,3).intersectObject(o,false);if(r.length)m=o}})
  hands.refile(m);g.run(4);moved('when the ground is built anew')
  const o=found[home].open[other];g.w.store.deed({by:1,do:'open',slot:other,size:[...o.size],sill:o.sill});g.run(1);hands.sync();g.run(3);moved('after an opening elsewhere')
  hands.physics.rest(t);g.run(4);moved('awake')
  g.leave();const b=await page(store),u=make(b);house(b);b.run(4);const d=far(at,u.root.position);most=Math.max(most,d);if(d>.02||b.w.store.thing(k).state!==was)wrong.push(`${name}: after a reload it is ${cm(d)} away and ${b.w.store.thing(k).state}`);b.leave()
 }
 if(leaning<9)wrong.push(`only ${leaning} of 12 lean`)
 check('leant on a wall above a slope it stays, awake and when the ground is built anew',wrong.slice(0,10),`${leaning} of 12 lean, at most ${cm(most)}. At the foot of the wall lie: ${told.join(', ')||'none'}`)
}
performance.now=wall;done('The hands hold')
