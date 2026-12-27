// node --max-old-space-size=2048 tests/dayCoffee.mjs   coffee on the new page, by hand
// The real hands and the real Rapier, a finger that presses, and time that runs
// by frames. Nothing is drawn. Everything is done the way a player does it:
// look there, press, wait.
import v8 from 'node:v8'
import {coffeeMaterials} from './pitcherMaterials.mjs'
import {page,V,far} from './stub/hand.mjs'
import {T,check,done,site,drawer} from './stub/day.mjs'
import {BREW} from '../src/day/coffee.js'
import * as air from '../src/day/coffeeAir.js'
import * as shapes from '../src/day/coffeeWare.js'
const {abs,max,min,hypot}=Math,names={crate:'coffee crate',board:'crate board',ring:'gas ring',base:'moka base',top:'moka jug',tin:'coffee tin',spoon:'coffee spoon',matches:'matches',can:'canister',cup1:'coffee cup 1',cup2:'coffee cup 2'}
const at=(t,x=0,y=0,z=0)=>V(x,y,z).applyQuaternion(t.root.quaternion).add(t.root.position),level=t=>1-2*(t.root.quaternion.x**2+t.root.quaternion.z**2),cm=v=>(v*100).toFixed(1)+' cm'
async function kitchen(box){
 const p=await page(box),{hands,camera,run,face,tap,middle}=p,t={};for(const k in names)t[k]=hands.get(names[k]);run(.8)
 const press=(q,s=.6)=>{face(q);run(.05);tap(q);run(s);return hands.held}
 return {...p,t,press,report:()=>t.crate.report(),
  // The bench of Sole is 36 cm high and 34 deep. The crate stands at its end.
  out(){const c=t.crate.root.position,d=p.walk.data;p.go(c.x+(d.x-c.x)*.55,c.z+(d.z-c.z)*.55);press(at(t.crate,.05,.12,.158));const held=hands.held;p.go(1.35,1.5);press(V(1.35,.36,.24),1);p.go(1.75,1.12);return held},
  bench:(x,z=.22)=>V(x,.36,z)}
}
{
 // What faces the wrong way is not drawn at all, and nobody notices before the
 // card draws it: shoot at each thing from all round, and the first wall that
 // is met must look back. Lids are left out, whose inner side is open.
 const wrong=[],a=V(),b=V(),c=V(),d=V(),o=V(),u=V(),hit=V();let seed=7,met=0;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 const outward=(name,g,only)=>{const p=g.attributes.position,ix=g.index?.array,n=(ix?.length||p.count)/3,A=new Float64Array(n*9);for(let i=0;i<n*3;i++)a.fromBufferAttribute(p,ix?ix[i]:i).toArray(A,i*3)
  g.computeBoundingSphere();const {center,radius}=g.boundingSphere;let hits=0,bad=0
  for(let q=0;q<260;q++){only?d.set(rnd()-.5,-2,rnd()-.5).normalize():d.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize();u.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).cross(d).normalize().multiplyScalar(radius*.8*Math.sqrt(rnd()));o.copy(center).add(u).addScaledVector(d,-radius*2.2);let near=1e9,face=0
   for(let i=0;i<n*9;i+=9){b.set(A[i+3]-A[i],A[i+4]-A[i+1],A[i+5]-A[i+2]);c.set(A[i+6]-A[i],A[i+7]-A[i+1],A[i+8]-A[i+2]);u.crossVectors(d,c);const det=b.dot(u);if(abs(det)<1e-16)continue;hit.set(o.x-A[i],o.y-A[i+1],o.z-A[i+2]);const x=hit.dot(u)/det;if(x<0||x>1)continue;hit.cross(b);const y=d.dot(hit)/det;if(y<0||x+y>1)continue;const t=c.dot(hit)/det;if(t>0&&t<near){near=t;face=det}}
   if(near<1e9){hits++;if(face<0)bad++}}
  met+=hits;if(bad>hits*.03)wrong.push(`${name}: ${bad} of ${hits} looks meet a back`)}
 for(const [n,...a] of [['crate'],['lid'],['boiler'],['sieve'],['jug'],['cap'],['cup',21],['cup',22],['burner'],['wheel'],['tin'],['matches'],['match'],['canister']])outward(n,shapes[n](...a).geometry)
 const f=air.face(shapes.CUP.inner,{floor:shapes.CUP.floor,brim:shapes.CUP.high});f.set(.04,0,0,.5);outward('the coffee in a cup',f.mesh.geometry,true)
 check('nothing is turned inside out',wrong,met+' looks')
}
const box=drawer(),k=await kitchen(box),{t,hands,run,press,bench,report,camera}=k
{
 const wrong=[],b=new T.Box3().setFromObject(t.crate.root),size=t.crate.box.getSize(V()),c=t.crate.root.position,see=c.clone().setY(c.y+.15).project(camera),kg=[...Object.values(t)].filter(o=>o!==t.crate).reduce((s,o)=>s+o.mass,t.crate.mass)
 if(abs(size.x-.45)>.002||abs(size.z-.32)>.002||abs(size.y-.28)>.002)wrong.push('it measures '+size.toArray().map(cm))
 if(abs(kg-9)>.1)wrong.push(`it weighs ${kg.toFixed(2)} kg`)
 if(abs(see.x)>.8||see.y<-1||see.y>.3)wrong.push('it is not in the first picture: '+see.toArray().map(v=>v.toFixed(2)))
 // On a telephone held upright the picture is four tenths as wide as it is far.
 {const e=camera.position,yaw=k.walk.data.yaw;for(const x of [-.225,.225])for(const z of [-.16,.16]){const q=at(t.crate,x,.14,z).sub(e),ahead=-Math.sin(yaw)*q.x-Math.cos(yaw)*q.z,side=Math.cos(yaw)*q.x-Math.sin(yaw)*q.z;if(abs(side/ahead)>.36)wrong.push('a telephone shows it cut off: '+(side/ahead).toFixed(2))}}
 const p0=c.clone();run(3);if(p0.distanceTo(c)>.001||level(t.crate)<.9999)wrong.push('it does not stand still')
 for(const [dx,dz] of [[-.2,-.13],[.2,-.13],[-.2,.13],[.2,.13]]){const q=at(t.crate,dx,0,dz),gap=q.y-site.ground(q.x,q.z);if(gap<-.03)wrong.push('a corner is '+cm(-gap)+' in the turf')}
 for(const o of Object.values(t))if(o!==t.crate&&!o.peg)wrong.push(o.id+' does not stand in its place')
 check('a crate stands beside the start',wrong,`${kg.toFixed(2)} kg, ${far(c,V(k.walk.data.x,c.y,k.walk.data.z)).toFixed(2)} m away`)
}
{
 const wrong=[],inside=Object.values(t).filter(o=>o!==t.crate).map(o=>[o,t.crate.root.worldToLocal(o.root.position.clone())]),got=k.out();if(got!==t.crate)wrong.push('a press on its front takes '+got?.id)
 for(const [o,p] of inside){const q=t.crate.root.worldToLocal(o.root.position.clone());if(q.distanceTo(p)>.004)wrong.push(o.id+' has moved in it by '+cm(q.distanceTo(p)))}
 if(abs(t.crate.root.position.y-.36)>.015||level(t.crate)<.997)wrong.push('it does not stand on the bench')
 check('it is carried to the bench with all that is in it',wrong)
}
{
 // The bench may be of split stone, so it is level within three degrees.
 // One after the other out of the crate onto the bench, the sill and the board
 // that lies on the crate, and back into the place where it was.
 const wrong=[],told=[];
 const stands=(o,y,where)=>{if(hands.held)wrong.push(`${o.id}: the hand keeps ${hands.held.id} over ${where}, ${hands.hover?.thing?.id} ${hands.hover?.point.toArray().map(v=>v.toFixed(2))} ${report().act}`);else if(abs(o.root.position.y-y)>.015||level(o)<.997)wrong.push(`${o.id} does not stand on ${where}: ${cm(o.root.position.y-y)} above, ${level(o).toFixed(4)}`)}
 for(const n of ['top','can','cup1','cup2','tin','matches']){
  const o=n==='top'?t.ring:t[n],home=o.peg?.id,p=o.root.position.clone();if(press(k.middle(t[n]))!==o){wrong.push(`${n}: the hand has ${hands.held?.id}`);if(hands.held)press(bench(2.6));continue}
  press(bench(2.05),1);stands(o,.36,'the bench');press(n==='top'?at(t.ring,0,.035,.045):k.middle(o));if(hands.held!==o){wrong.push(`${o.id} is not taken again from the bench but ${hands.held?.id}`);if(hands.held)press(bench(2.8));continue}
  press(p.clone().setY(p.y+(n==='can'||n==='top'?.1:.002)),1);if(o.peg?.id!==home||o.root.position.distanceTo(p)>.004)wrong.push(`${o.id} does not find home: ${o.peg?.id}, ${cm(o.root.position.distanceTo(p))}`)
 }
 k.go(22,41);k.run(.5);press(k.middle(t.cup1),.1);if(hands.held)wrong.push('the arm is twenty metres long')
 check('everything comes out, stands and goes home again',wrong)
 k.go(1.75,1.12)
}
let first,bent
{
 const wrong=[],ring=()=>at(t.ring,0,.128,0),pot=()=>at(t.base,0,.072,0),want=(ok,what)=>{if(!ok)wrong.push(what+' '+JSON.stringify(report()).slice(0,400))}
 press(k.middle(t.top));press(bench(1.95,.24),1);want(t.base.peg?.seat.host.thing===t.ring&&t.ring.root.position.y<.37,'the ring with the moka does not stand on the bench')
 press(at(t.top,0,.04,.03),1.6);want(hands.held===t.top,'a press does not undo the moka');press(bench(2.4,.2),1)
 press(k.middle(t.can));press(pot(),1.3);{const p=t.base.root.getObjectByName('Moka sieve'),q=p.getWorldPosition(V()),up=V(0,1,0).applyQuaternion(p.getWorldQuaternion(new T.Quaternion()));want(up.y<-.999&&abs(q.y-.36-.0013)<.013&&Math.hypot(q.x-t.ring.root.position.x,q.z-t.ring.root.position.z)<.13,'the sieve does not lie on its rim beside the pot: '+q.toArray().map(v=>v.toFixed(3)))}
 run(3.7);{const p=t.base.root.getObjectByName('Moka sieve');want(p.position.length()<.078&&p.quaternion.w>.9999,'the sieve does not go home')}const w=report();want(abs(w.pot.water-BREW.pot)<1&&abs(w.canister-2000+w.pot.water)<.1,'the water');press(bench(2.72,.24),1);want(!hands.held,'the canister stays in the hand')
 // The head goes down to it, the pot keeps its place in the picture, and one step takes the head back.
 press(k.middle(t.spoon));k.face(pot());run(.05);const see=()=>pot().project(camera),s0=see();k.tap(pot());let slip=0,close=9;for(let i=0;i<32;i++){run(.1);const v=see();slip=max(slip,hypot((v.x-s0.x)*innerWidth/2,(v.y-s0.y)*innerHeight/2));close=min(close,camera.position.distanceTo(pot()))}
 bent=[close,slip];want(close<1.05,`the head stays ${close.toFixed(2)} m away`);want(slip<innerHeight*.3,`the pot slips by ${slip.toFixed(0)} points`)
 for(let i=0;i<2;i++)press(pot(),3.2);want(report().pot.coffee>.99,'three spoons do not fill it');press(k.middle(t.tin),1);want(!hands.held&&t.spoon.peg,'the spoon does not go home')
 press(k.middle(t.top));press(pot(),2.6);want(report().jug.twist===1&&t.top.peg,'it is not screwed together')
 press(k.middle(t.matches));press(at(t.ring,.02,.08,.03),2.4);want(report().ring.lit,'no flame');press(bench(2.25,.1),1);want(!hands.held,'the matches stay in the hand')
 let s=0,drop=0;while(report().pot.water>5&&s<120){run(.5);s+=.5;if(!drop&&report().jug.ml>1)drop=s}
 want(drop>20&&drop<45,`the first drop after ${drop} s`);want(s-drop>14&&s-drop<40,`it comes for ${s-drop} s`);first=[drop,s]
 want(report().jug.ml>125&&report().jug.warm>.9&&report().pot.used,'the jug')
 press(k.middle(t.cup1));press(bench(2.25,.28),1);press(k.middle(t.cup2));press(bench(2.42,.33),1)
 press(at(t.base,0,.03,.03));want(hands.held===t.base&&t.top.peg,'the moka is not taken in one piece')
 press(k.middle(t.cup1),6);press(k.middle(t.cup2),6);const c=report().cups;want(abs(c[0].ml-BREW.serve)<2&&c[1].ml>50&&report().jug.ml<1,'two cups');want(c[0].warm>.8,'it is cold in the cup')
 press(bench(1.7,.3),1)
 // A cup in the hand, some steps, and one press at the open air for each sip.
 press(k.middle(t.cup1),1);want(hands.held===t.cup1,'the cup');k.go(4.2,3.4);k.face(V(-2,3,-14));run(.5);const ml=report().cups[0].ml;k.tap([640,150]);run(2);want(abs(ml-report().cups[0].ml-BREW.sip)<.6&&hands.held===t.cup1,'a press at the sky is no sip')
 // So does one at a wall, for a cup is not laid at the foot of it.
 const m1=report().cups[0].ml;k.go(3.2,1.3);k.face(V(3.2,1.5,0));run(.3);k.tap(V(3.2,1.5,0));run(2);want(hands.hover?.normal?.y<.6&&abs(m1-report().cups[0].ml-BREW.sip)<.6&&hands.held===t.cup1,'a press at a wall is no sip: '+hands.hover?.normal?.toArray());k.go(4.2,3.4);k.face(V(-2,3,-14));run(.5)
 const warm=report().cups[0].warm;run(20);want(report().cups[0].warm<warm-.03,'it does not cool');let sips=1;while(report().cups[0].ml>0&&sips<12){k.tap(k.middle(t.cup1));run(2);sips++}
 want(report().drunk&&report().cups[0].ml===0&&sips>=3&&sips<=5,`after ${sips} sips`)
 check('from the crate to the last sip',wrong,`first drop after ${first[0]} s, all of it after ${first[1]}, ${sips+1} sips, the head comes to ${(bent[0]*100).toFixed(0)} cm, the pot moves ${bent[1].toFixed(0)} points`)
}
{
 // The day stands still in the gold light until somebody has had a cup.
 const wrong=[],q=await page(drawer()),j=q.w.journey,has=id=>j.now&&true;j.wait('gold.lantern',()=>true);j.worked(30);for(let i=0;i<330*30;i++)q.w.tick(1/30);if(j.now.light!=='gold')wrong.push('without a cup it is '+j.now.light);q.leave()
 const w=k.w;w.journey.wait('gold.lantern',()=>true);w.journey.worked(30);for(let i=0;i<330*30&&!/evening|blue|night/.test(w.journey.now.light);i++)w.tick(1/30);if(!(w.journey.now.light==='evening'||w.journey.now.light==='blue'||w.journey.now.light==='night'))wrong.push('with a cup it is '+w.journey.now.light)
 check('the journey hears of the cup',wrong)
}
{
 // Saved in the middle of it, and there again as it was.
 const wrong=[],a=report();k.w.store.tick?.(9);const kept=k.leave(),n=await kitchen(box),b=n.report();for(const [x,y,what] of [[a.canister,b.canister,'the canister'],[a.tin,b.tin,'the tin'],[a.cups[1].ml,b.cups[1].ml,'the second cup'],[a.cups[0].mark,b.cups[0].mark,'the line in the first'],[+a.pot.used,+b.pot.used,'the used coffee'],[a.jug.twist,b.jug.twist,'the thread'],[a.matches,b.matches,'the matches']])if(!(abs(x-y)<1.5))wrong.push(`${what}: ${x} and ${y}`)
 for(const o of ['base','top','ring','can'])if(n.t[o].root.position.distanceTo(t[o].root.position)>.01)wrong.push(o+' stands elsewhere')
 check('it is all there after a reload',wrong,`${kept?.length} letters`)
 // It is left on the flame. Nothing burns: it runs over, and a cloth of nothing
 // but a finger takes the stain away.
 const w2=[],{press:tap2,bench:be}=n;const h=n.t;n.go(1.75,1.12)
 n.t.base.restore({n:[0,1,1,1,0,1]});n.t.top.restore({n:[120,1,1,0,1]});n.t.ring.restore({n:[.92]})
 if(h.base.peg?.seat?.host.thing!==h.ring){tap2(at(h.base,0,.03,.03));tap2(at(h.ring,0,.128,0),1)}
 n.run(20);if(n.report().jug.stain>0)w2.push('it runs over at once');n.run(25);const over=n.report().jug;if(!(over.stain>.9)||over.ml>100||over.ml<40)w2.push('left alone: '+JSON.stringify([over,n.report().ring,n.report().pot,h.base.peg?.id,n.hands.held?.id]));n.run(30);if(n.report().jug.ml<40||n.report().jug.ml!==0&&n.report().jug.stain<1)w2.push('nothing is left of it: '+n.report().jug.ml)
 // Whoever stands before it has to see what is to be wiped away.
 let plain=0;for(const t of [h.top,h.base])t.root.traverse(o=>{const c=o.isMesh&&o.visible&&o.renderOrder===2&&o.geometry.attributes.color;if(!c||c.itemSize!==4||c.count%88)return;const {position:q,normal:m}=o.geometry.attributes;for(let i=0;i<c.count;i++){if(c.getW(i)<.4)continue;const a=V().fromBufferAttribute(q,i).applyMatrix4(o.matrixWorld),b=V().fromBufferAttribute(m,i).transformDirection(o.matrixWorld);if(b.dot(n.camera.position.clone().sub(a).normalize())>.35)plain++}});if(plain<80)w2.push('the stain is on the far side, '+plain+' points of it are seen')
 const p=at(h.top,-.03,.05,.02);n.face(p);n.run(.1);n.down(p);n.run(.1);const o=n.on(p);for(let i=0;i<14&&n.report().jug.stain;i++)n.move([o[0]+(i%2?-45:45),o[1]+(i%3-1)*14],.25);n.up();n.run(.3)
 if(n.report().jug.stain)w2.push('it cannot be wiped away: '+n.report().jug.stain);if(n.hands.held||h.top.peg===null)w2.push('wiping takes it')
 // The wheel turns the flame off.
 n.press(at(h.ring,.046,.0835,0));if(n.report().ring.lit)w2.push('the wheel does not turn it off')
 check('left on the flame it runs over, and that can be wiped away',w2)
 // The spent coffee comes out with the spoon, and a second pot can be made.
 const w3=[],pot=()=>at(h.base,0,.072,0)
 h.top.restore({n:[0,.1,1,0,1]});n.press(at(h.top,0,.04,.03),1.6);if(n.hands.held!==h.top)w3.push('the empty moka is not undone');n.press(be(2.55,.12),1)
 n.press(n.middle(h.spoon));n.press(pot(),3);if(n.report().pot.used||n.report().pot.coffee)w3.push('the spent coffee stays in: '+JSON.stringify(n.report().pot));n.press(pot(),3.4);if(!(n.report().pot.coffee>.3))w3.push('no fresh spoon after it')
 // Whoever is impatient presses again while the spoon is still over the pot.
 n.t.base.restore({n:[150,0,0,0,0,0]});n.press(pot(),1.1);n.press(pot(),1.4);if(n.hands.held!==h.spoon)w3.push('a second press lays the spoon away');n.run(5);const twice=n.report().pot.coffee;if(!(twice>.6&&twice<.75))w3.push('two presses gave '+twice);if(n.hands.held!==h.spoon)w3.push('the spoon is gone')
 check('the spent coffee comes out again, and a hasty press waits its turn',w3)
 // ── What it costs ─────────────────────────────────────────────────
 const w4=[],told=[],total=()=>v8.getHeapStatistics().total_allocated_bytes,left=f=>{let c=0,least=Infinity;for(let i=0;i<500;i++)f(c++);for(let r=0;r<6;r++){const a=total();for(let i=0;i<60;i++)f(c++);least=min(least,(total()-a)/60/1024)}return least}
 if(n.hands.held)n.press(n.middle(h.tin),1);n.go(30,60);const bare=left(()=>n.frame());n.go(1.75,1.12);n.face(n.middle(h.top));n.t.ring.restore({n:[.92]});n.t.base.restore({n:[150,1,0,.9,0,0]});const by=left(()=>n.frame());told.push(`far from it ${bare.toFixed(1)}, beside it ${by.toFixed(1)} kB a frame`);if(by-bare>9)w4.push(told[0])
 const mine=coffeeMaterials(n.w)
 told.push(`${mine.size} materials`);if(mine.size>9)w4.push(mine.size+' materials');check('it costs little',w4,told.join(', '))
 n.leave()
}
{
 // Sill, terrace, floor and step: a cup stands wherever a hand's breadth is level.
 const wrong=[],n=await kitchen(drawer()),c=n.t.crate.root.position,d=n.walk.data,cup=n.t.cup1;n.go(c.x+(d.x-c.x)*.6,c.z+(d.z-c.z)*.6);n.run(1);n.press(n.middle(cup));if(n.hands.held!==cup)wrong.push('the cup is not taken')
 for(const [what,x,z,cx,cz] of [['sill',1.95,-.28,1.8,-1.15],['floor',.95,-1.22,1.7,-1.1],['terrace',-2.06,-5.09,-1.2,-4.6],['meadow',-.05,.12,.7,.7]]){
  if(n.hands.held!==cup)n.press(n.middle(cup),.8);if(n.hands.held!==cup){wrong.push('it is not taken before the '+what);break}
  n.go(cx,cz);n.run(1.5)
  const h=n.hands.physics.cast(V(x,n.camera.position.y,z),V(0,-1,0),3),q=h.point.clone()
  // The old mark at (.95,-.75) now lands on the leaning grey door.
  // Verify a board under the cup, including the line from the player's eye.
  if(what==='floor'){
   const eye=n.camera.position
   const seen=n.hands.physics.cast(eye,q.clone().sub(eye).normalize(),3,{skip:cup})
   if(h.mesh?.name!=='Floor S.hill'||h.normal.y<.985||seen?.mesh!==h.mesh||seen.point.distanceTo(q)>.02)
    wrong.push('floor: expected visible boards, got '+(seen?.thing?.id||seen?.mesh?.name))
  }
  n.press(q,1.2);const r=cup.root.position;if(n.hands.held||hypot(r.x-q.x,r.z-q.z)>.12||abs(r.y-q.y)>.02||level(cup)<.985)wrong.push(`${what}: ${n.hands.held?'still in the hand':`${cm(hypot(r.x-q.x,r.z-q.z))} off, ${cm(r.y-q.y)} high, level ${level(cup).toFixed(3)}`}`)
 }
 check('it stands on sill, floor, terrace and meadow',wrong);n.leave()
}
{
 // A telephone, upright, and a thumb of ten points. Whoever stands still before
 // the things sees them come nearer, until each is large enough to be meant.
 const wrong=[],told=[],W=innerWidth,H=innerHeight;innerWidth=390;innerHeight=844;const n=await kitchen(drawer()),{hands:h,w}=n;w.resize(390,844,2);n.run(.3)
 const thumb=(x,y)=>({pointerId:1,button:0,clientX:x,clientY:y,pointerType:'touch',timeStamp:performance.now()}),on=q=>{const v=q.clone().project(n.camera);return [(v.x+1)*195,(1-v.y)*422]},touch=(q,s=.8)=>{const p=on(q);h.down(thumb(...p));n.run(.08);h.up(thumb(...p));n.run(s);return h.held}
 const c=n.t.crate.root.position,d=n.walk.data;n.go(c.x+(d.x-c.x)*.5,c.z+(d.z-c.z)*.5);n.face(at(n.t.crate,.05,.12,.158));if(touch(at(n.t.crate,.05,.12,.158))!==n.t.crate)wrong.push('the crate is not taken');n.go(1.35,1.5);n.face(V(1.35,.36,.24));n.run(.3);touch(V(1.35,.36,.24),1);n.go(1.5,1.12);n.face(at(n.t.crate,0,.2,0));n.run(3)
 const zoom=n.camera.zoom;let small=99;for(const k of ['top','can','cup1','cup2','tin','spoon','matches']){const t=n.t[k],q=n.middle(t),[x,y]=on(q),px=t.size*844/(2*Math.tan(n.camera.fov*Math.PI/360)/zoom*q.distanceTo(n.camera.position));small=min(small,px);if(x<4||x>386||y<4||y>840)wrong.push(`${k} is out of the picture`);h.down(thumb(x,y));n.run(.05);if(h.grip?.thing!==t&&h.grip?.thing!==n.t.base)wrong.push(`${k}: the thumb finds ${h.grip?.thing?.id}`);h.up(thumb(x,y),true);n.run(.05)}
 told.push(`${zoom.toFixed(2)} times nearer, the smallest is ${small.toFixed(0)} points`);if(small<26)wrong.push(told[0])
 // The stove with the moka on it covers much of a narrow picture. A thumb that
 // points past it at the bench still means the bench.
 n.go(1.75,1.12);let put=0;for(const x of [1.75,1.95,2.15,2.3,2.4,2.55]){const r=n.t.ring,q=r.root.position,e=n.camera.position,m=r.peg?n.middle(n.t.top):V(e.x-q.x,0,e.z-q.z).setLength(.045).setY(.03).add(q);n.face(m);touch(m,.9);n.face(V(x,.36,.22));n.run(.4);touch(V(x,.36,.22),1);if(!h.held&&abs(q.x-x)<.08)put++;else{wrong.push('the stove is not put down at '+x);break}}
 told.push(put+' of 6 times put down')
 check('a thumb finds each of them, and the bench behind them',wrong,told.join());n.leave();innerWidth=W;innerHeight=H
}
done('The coffee is good')
