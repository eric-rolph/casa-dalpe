import * as T from 'three'
import {riders} from '../riders.js'
import {sun as heaven} from '../site.js'
import {tone,breath,recordedMotion} from '../sound.js'
import {gasVoice} from './coffeeSound.js'
import {knock,scrape} from '../knock.js'
import {crates} from './crate.js'
import {BOARD,BOX,CANISTER,CRATE,CUP,HINGE,JETS,MOKA,RING,RUNS,SEAT,SIEVE,SPOON,TIN,boiler,burner,canister,cap,cup,jug,match,matches,onSide,outline,part,sieve,spoon,stopper,tin,tinLid,wheel} from './coffeeWare.js'
import {groups} from './bodies.js'
import {band,face,potWall,freeFilm,gas,specks,steam,thread,wick} from './coffeeAir.js'

// Coffee on any level place. What is needed stands in the crate and is taken out
// piece by piece: a gas ring, a moka in two halves, two cups, a tin with a
// spoon, matches, two litres of water. Nothing here is a task. Water goes where
// it is poured, coffee where the spoon is turned over, and when the pot has
// been on the flame for long enough, it comes up by itself.
//
// One hand holds one thing, and a press says what for: the canister on the pot
// fills it, the spoon on the sieve goes to the tin and comes back heaped, the
// matches on the ring light it, the pot on a cup pours. A short press does it
// once, and while the finger stays the pouring goes on. Two halves are screwed
// together when one is put on the other, and a turn by hand undoes them.
const {abs,atan2,cos,exp,floor,hypot,max,min,sign,sin,sqrt,PI}=Math,TAU=PI*2
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),{clamp,lerp,smoothstep}=T.MathUtils,UP=V(0,1,0),ZED=V(0,0,1),EX=V(1,0,0),rand=(a,b)=>a+Math.random()*(b-a)
const near01=(v,to,k,dt)=>v+(to-v)*(1-exp(-dt*k))
// Millilitres and seconds. The pot holds what goes in up to the valve, a cup
// takes half of what comes out, and one sip is a little less than one thinks.
export const BREW={pot:150,heat:33,flow:23,spit:5.5,patience:26,serve:72,sip:15,spoons:3,cool:210,tin:250}
// The heat of a full flame under a pot with so much in it, a second.
export const heating=(size,water)=>size*(.42+.58*size)/(BREW.heat*(.5+.5*clamp(water/BREW.pot,0,1)))
// How high it stands in a cup, and in the pot. The walls are not straight.
const filled=(inner,floor,brim)=>{const n=60,sum=[0];for(let i=1;i<=n;i++){const y=lerp(floor,brim,(i-.5)/n);sum.push(sum[i-1]+PI*inner(y)**2*(brim-floor)/n*1e6)}return ml=>{let i=1;while(i<n&&sum[i]<ml)i++;return floor+(brim-floor)*min(1,(i-1+clamp((ml-sum[i-1])/(sum[i]-sum[i-1]),0,1))/n)}}
const jugWall=y=>lerp(.0292,.0384,clamp((y-.0135)/.062,0,1)**1.15)
export const levels={cup:filled(CUP.inner,CUP.floor,CUP.high-.002),pot:filled(potWall,.0045,.076),jug:filled(jugWall,.0136,.0775)}

export function make(game,plan){
 const {scene,camera,hands,journey,sound}=game
 // Without hands there is nothing to take hold of it with.
 if(!hands?.loose)return {tick(){},refresh(){},dispose(){}}
 const still=!!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches,{walk}=game
 const rules=[],ride=riders(hands,{rules}),undo=[],own=[]
 // A seat on another thing, which itself may stand in a seat. While any of them
 // is in the hand, what stands on it is no target.
 const hosts=new Map(),up=t=>!!(t.held||t.travel||t.aboard||t.peg?.seat?.host&&up(t.peg.seat.host.thing))
 const host=t=>{let h=hosts.get(t);if(!h)hosts.set(t,h={thing:t,root:t.root,material:t.material,get held(){return up(t)},grips:o=>o.sort==='moka jug'&&J.twist>.5,get aboard(){return false},get shown(){return t.shown},get gone(){return t.gone}});return h}
 // A peg of the hands draws from two hands' breadths away. These things are small
 // and stand close together, so a seat counts only where one points at it. The
 // two big ones find home wherever the crate is pointed at.
 const seats={on(t,id,{takes,r=.1,...o}){const peg=ride.seat(id,{host:host(t),spill:.95,r,takes:x=>takes(x)&&!(hands.hover?.point.distanceTo(peg.at)>r&&!(r>.3&&hands.hover.thing===t)),...o});return peg}}

 // ── The things ───────────────────────────────────────────────────────
 const {crate,board,riding,dispose:closeCrate}=crates(game,seats)
 const group=(name,...meshes)=>{const g=new T.Group();g.name=name;g.add(...meshes);scene.add(g);for(const m of meshes)own.push(m);return g}
 const child=(parent,mesh,x=0,y=0,z=0)=>{mesh.position.set(x,y,z);mesh.userData.trim=true;parent.add(mesh);own.push(mesh);return mesh}
 const can=(r,h,y=h/2,x=0,z=0)=>R=>R.ColliderDesc.cylinder(h/2,r).setTranslation(x,y,z),block=(a,b,c,x,y,z)=>R=>R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(x,y,z),solid=(...l)=>R=>l.map(f=>f(R))
 const loose=(id,root,o)=>hands.loose(id,root,{hang:V(),sort:id,...o})
 const inCrate=(id,x,z,turn,r=.12)=>seats.on(crate,'crate '+id,{at:V(x,CRATE.floor+.0002,z),turn,r,takes:t=>t.id===id})
 const onBoard=(id,x,z,turn)=>seats.on(board,'board '+id,{at:V(x,BOARD.y+.0002,z),turn,r:.075,takes:t=>t.id===id})

 // The ring.
 const ringRoot=group('Gas ring',burner()),knob=child(ringRoot,wheel(),RING.wheel.x,RING.wheel.y,RING.wheel.z),fire=gas(JETS,RING.r);ringRoot.add(fire.mesh);fire.mesh.position.y=RING.fire
 const ring=loose('gas ring',ringRoot,{material:'tin',mass:.9,face:-.5,hold:[.2,-.22,-.46],startPeg:inCrate('gas ring',-.141,.066,.5,.36),shape:solid(can(.0507,.063),can(.024,.048,.088),can(.0565,.004,.1268),block(.02,.024,.024,.045,.0835,0))})
 const F={gas:0,lit:false,size:0,show:0}
 // The pot, its sieve, the jug and its lid.
 const baseRoot=group('Moka base',boiler()),pan=child(baseRoot,sieve(),0,SIEVE.rim,0)
 // It travels as it is used: screwed together, on its ring. So it looks out of
 // the crate, and one grip has the whole stove out.
 inCrate('moka base',-.024,-.074,.5);inCrate('moka jug',-.022,.07,-.75)
 const onRing=seats.on(ring,'pot on the ring',{at:V(0,RING.rest-.0002,0),turn:-.35,r:.09,takes:t=>t.id==='moka base',settled(){knock('tin','iron',.24,.12,hands.pan(ringRoot.position),hands.near(ringRoot.position))}})
 const base=loose('moka base',baseRoot,{material:'tin',mass:.32,hold:[.19,-.215,-.45],face:-.35,startPeg:onRing,shape:solid(can(.044,.0764))})
 const onPot=seats.on(base,'jug on the pot',{at:V(0,SEAT,0),turn:0,r:.085,takes:t=>t.id==='moka jug',settled(){J.twist=0;if(!base.held)begin('screw',null)}})
 const jugRoot=group('Moka jug',jug()),flap=child(jugRoot,cap(),HINGE.x,HINGE.y,HINGE.z)
 const top=loose('moka jug',jugRoot,{material:'tin',mass:.22,hold:[.19,-.2,-.45],face:-.35,startPeg:onPot,shape:solid(can(.037,.078),can(.041,.012,.085),block(.022,.062,.014,.069,.042,0),block(.02,.02,.02,-.054,.07,0))})
 const P={water:0,coffee:0,used:false,heat:0,over:0,spit:0,spilt:false},J={ml:0,warm:0,strong:1,open:0,lid:0,twist:1,stain:0,turned:0}
 // Two cups. The first one stands on the board.
 const cups=[1,2].map(i=>{
  const root=group('Enamel cup '+i,cup(20+i)),t=loose('coffee cup '+i,root,{sort:'cup',material:'tin',mass:.16,hold:[.165,-.17,-.4],face:-.45,startPeg:i===1?onBoard('coffee cup 1',-.040,-.008,3.75):onBoard('coffee cup 2',.040,.066,-.5),shape:solid(can(.0365,CUP.high),block(.024,.036,.011,.047,.036,0))})
  const f=face(CUP.inner,{floor:CUP.floor,brim:CUP.high-.0012}),line=band(36,4,true);root.add(f.mesh,line);line.visible=false
  const c={t,face:f,line,ml:0,warm:0,strong:1,mark:0,markAt:0,drunk:0,sips:0,sx:0,sz:0,vx:0,vz:0,slosh:V(),speed:V(),was:V(),i:i-1};t.cup=c;return c
 })
 // Coffee and what one gets it out with.
 const tinRoot=group('Coffee tin',tin()),tinCap=child(tinRoot,tinLid(),0,TIN.high,-TIN.r)
 const box=loose('coffee tin',tinRoot,{material:'tin',mass:.31,hold:[.19,-.2,-.45],startPeg:onBoard('coffee tin',.036,-.112,.35),shape:solid(can(.0405,TIN.high))})
 const spoonRoot=group('Coffee spoon',spoon())
 const scoop=loose('coffee spoon',spoonRoot,{material:'brass',mass:.03,hold:[.15,-.16,-.4],face:.25,startPeg:seats.on(box,'spoon on the tin',{at:V(.001,TIN.high+.0017,.002),turn:.55,r:.07,takes:t=>t.id==='coffee spoon'}),shape:solid(block(.132,.012,.024,-.003,.004,0))})
 const matchRoot=group('Matches',matches()),stick=group('Match',match()),spark=wick()
 const fires=loose('matches',matchRoot,{material:'paper',mass:.02,boxy:true,shape:solid(block(BOX.x+.011,BOX.y,BOX.z,.0055,BOX.y/2,0)),hold:[.14,-.16,-.38],face:.3,startPeg:onBoard('matches',-.046,.112,.32)})
 stick.visible=false;scene.add(spark.mesh)
 // Two litres of water, seen through the plastic.
 const canRoot=group('Canister',canister()),lidOf=child(canRoot,stopper(),CANISTER.lip.x,.1962,0),inside=band(40,4);canRoot.add(inside)
 const jerry=loose('canister',canRoot,{material:'wax',mass:.15,boxy:true,hold:[.21,-.3,-.5],face:.3,startPeg:inCrate('canister',-.138,-.088,0,.36),shape:solid(block(.126,.182,.084,0,.091,0),can(.0165,.03,.196,CANISTER.lip.x),block(.075,.03,.016,-.016,.2,0))})
 const K={ml:2000},O={left:BREW.tin,open:0,want:0},S={load:0,wet:false},M={left:34,burn:0},stove={place:null}
 // Crumbs of coffee, heaped: one shape for the sieve, the tin and the spoon.
 const heap=(seed,wet)=>{const r=[[0,1],[.18,.985],[.4,.86],[.62,.62],[.8,.33],[.93,.1],[1,0]].reverse();const m=part('Ground coffee',seed,b=>b.turn(['clay',{c:wet?0x1a0e07:0x2f1a0d,r:wet?.42:.97}],r.map(([x,y])=>[x*.02,y*.01]),{n:22,shade:p=>.72+.5*abs(sin(p.x*900+seed)*sin(p.z*1100+p.y*700))}));own.push(m);m.userData.trim=true;return m}
 const inSieve=heap(3),spent=heap(5,true),inTin=heap(7),onSpoon=heap(9);baseRoot.add(inSieve,spent);tinRoot.add(inTin);spoonRoot.add(onSpoon);onSpoon.position.copy(SPOON.bowl);onSpoon.position.y-=.0008
 const pool=face(potWall,{floor:.0045,brim:.0762,stuff:[0x2b3438,.05]}),inJug=face(jugWall,{floor:.0136,brim:.0778,foam:0xa9743f});baseRoot.add(pool.mesh);jugRoot.add(inJug.mesh)
 // The stain of coffee that has boiled over, down the sides of jug and pot.
 const ROWS=11,runs=[0,1].map(w=>band(7,ROWS,false,RUNS.filter(r=>r[0]===w).length));jugRoot.add(runs[0]);baseRoot.add(runs[1])
 // Air and light.
 const fog=steam(),stream=thread(),bits=specks();scene.add(fog.mesh,stream.mesh,bits.mesh)
 const glow=game.lamps?.claim('gas ring',.3);if(glow){glow.power=0;glow.hue.setRGB(.34,.50,1).multiplyScalar(.4/(.2126*.34+.7152*.50+.0722))}
 const named=new Set(),mine=()=>{const l=[];for(const r of [crate.root,board.root,ringRoot,baseRoot,jugRoot,...cups.map(c=>c.t.root),tinRoot,spoonRoot,matchRoot,stick,canRoot])r.traverse(o=>{if(o.isMesh)l.push(o)});return l}

 // ── Small helpers, all with their own vectors ────────────────────────
 const a1=V(),a2=V(),a3=V(),a4=V(),lipAt=V(),q1=Q(),q2=Q(),q3=Q(),carryP=V(),carryQ=Q(),poseP=V(),poseQ=Q(),right=V(),fwd=V(),aimAt=V()
 const world=(t,x,y,z,out)=>out.set(x,y,z).applyQuaternion(t.root.quaternion).add(t.root.position)
 // The same for what is in the hand, where this frame is going to have it.
 const posed=(x,y,z,out)=>out.set(x,y,z).applyQuaternion(poseQ).add(poseP)
 const onto=()=>onPot.on===top,packed=()=>ring.peg?.seat?.host?.thing===crate,hot=()=>onRing.on===base&&F.lit&&F.gas>.02,shut=()=>onto()&&J.twist>.9
 const here=p=>hands.near(p),aside=p=>hands.pan(p)
 const say=(type,v,p,o)=>sound(type,v*here(p),{pan:aside(p),...o})
 const save=(...l)=>{for(const t of l)hands.store(t)}
 const sideways=()=>{const y=walk.data.yaw;right.set(cos(y),0,-sin(y));fwd.set(-sin(y),0,-cos(y))}
 // The pose of a vessel whose lip is over a place, leaning by `lean`. The lip
 // looks to the left, for it is held from the right.
 function tilt(lip,over,lean,out=poseP,turn=poseQ){const s=sign(lip.x)||1;turn.setFromAxisAngle(UP,walk.data.yaw+(s>0?PI:0)).multiply(q3.setFromAxisAngle(ZED,-s*lean));out.copy(lip).applyQuaternion(turn).negate().add(over);return out}

 // ── What a hand does with a thing ────────────────────────────────────
 // One movement at a time. It takes the thing from where it is carried to where
 // it is used and gives it back. k is how far it is there.
 const act={kind:'',t:null,to:null,age:0,at:0,k:0,out:false,done:false,left:0,lean:0,outK:0,n:0,e:0}
 const stages={dig:.34,fill:.62,water:.45,pour:.5,scoop:.34,fetch:.34,strike:.26,sip:.34,empty:.4,screw:.01,unscrew:.01}
 function begin(kind,t,to=null,left=0){
  if(act.kind)finish()
  Object.assign(act,{kind,t,to,age:0,at:0,k:0,out:false,done:false,left,lean:0,outK:0,n:0});return true
 }
 function finish(){
  const {kind,t,to}=act;again=null;act.kind='';act.t=null;act.to=null;stream.u.wide.value=0;thinning=0
  if(kind==='fill'||kind==='water')save(jerry,to||base)
  if(kind==='pour')save(base,top,to)
  if(kind==='scoop'||kind==='fetch'||kind==='dig')save(box,base,scoop)
  if(kind==='screw'){J.twist=1;save(top)}
  if(t)t.lag?.copy(t.root.position)
 }
 // The press that is still on the target goes on pouring.
 const pressing=t=>{const g=hands.grip;return !!g&&g.mode==='hand'&&hands.held===act.t&&hands.hover?.thing===t}
 let thinning=0,again=null
 // The thread from a lip to a face, and the sound of it.
 const pours=recordedMotion('pourSmall')
 function flowing(from,to,wide,coffee,drop){
  const u=stream.u;u.from.value.copy(from);u.to.value.copy(to);u.wide.value=wide;u.body.value=coffee?.93:.24;u.tone.value.set(coffee?0x2a1208:0x8fa3aa);thinning=1
  if(Math.random()<.24)bits.throw(to.x,to.y+.001,to.z,rand(-.16,.16),rand(.12,.4),rand(-.16,.16),coffee?.09:.5,coffee?.035:.55,coffee?.015:.58,.0011,.22,to.y-.004)
  pours.move(.34*drop*here(to),aside(to),coffee?1.05:.92)
 }
 // An empty sieve lies on its rim beside the pot while the water runs, where
 // there is room for it. A full one stays in the other hand.
 const bed=V(),turnBy=V(0,0,1),TRY=[[-.1,-.02],[-.09,-.075],[-.09,.05],[-.02,-.115],[.06,-.105],[-.02,.1]],RIM=[[0,0],[.028,0],[-.028,0],[0,.028],[0,-.028]];let laid=false,away=0,touched=false,under='stone'
 function spot(){
  if(away>.02)return;laid=false;if(P.coffee>0||P.used)return
  sideways();const f=(onRing.on===base?ring:base).root.position
  for(const [side,front] of TRY){
   let low=9,high=-9,on=null
   for(const [x,z] of RIM){a1.copy(f).addScaledVector(right,side).addScaledVector(fwd,front);a1.x+=x;a1.z+=z;a1.y+=.3;const h=hands.cast(a1,DOWN,.4,{skip:hands.held});if(!h){low=-9;break}low=min(low,h.point.y);high=max(high,h.point.y);on=h}
   if(high-low>.004||abs(high-f.y)>.012)continue
   a1.copy(f).addScaledVector(right,side).addScaledVector(fwd,front).setY(high+.0013);bed.copy(a1).sub(baseRoot.position).applyQuaternion(q1.copy(baseRoot.quaternion).invert());turnBy.set(-bed.z,0,bed.x).normalize();under=on.thing?'wood':'stone';laid=true;touched=false;return
  }
 }
 const steps={
  // Water into the pot. The other hand has taken the sieve out before.
  fill(dt){
   world(base,0,.0815,0,aimAt);aimAt.addScaledVector(right,.012)
   const run=act.at>0,lean=lerp(.62,1.42,1-K.ml/2000)+.1*sin(act.age*1.7);tilt(CANISTER.lip,aimAt,lerp(.1,lean,act.lean||0));act.lean=near01(act.lean||0,act.out?0:act.k>.9?1:0,6,dt)
   if(act.k>.96&&!act.out&&act.lean>.86&&away>.75){
    act.at+=dt;const ml=min(46*dt,K.ml,BREW.pot-P.water);P.water+=ml;K.ml-=ml;act.left-=ml;P.heat*=1-ml/BREW.pot
    lipAt.copy(aimAt);world(base,0,levels.pot(P.water),0,a1);flowing(lipAt,a1,.0034,false,1)
    if(P.water>=BREW.pot-.01||K.ml<1||act.left<=0&&!pressing(base))act.out=true
   }
   return act.out&&act.lean<.25
  },
  // Water into a cup, to drink or to rinse it.
  water(dt){
   const c=act.to.cup;world(act.to,0,CUP.high+.05,0,aimAt);aimAt.addScaledVector(right,.012);const lean=lerp(.62,1.42,1-K.ml/2000);act.lean=near01(act.lean||0,act.out?0:act.k>.9?1:0,6,dt);tilt(CANISTER.lip,aimAt,lerp(.1,lean,act.lean))
   if(act.k>.96&&!act.out&&act.lean>.86){
    const ml=min(42*dt,K.ml,170-c.ml);mixIn(c,ml,.12,0);K.ml-=ml;act.left-=ml;lipAt.copy(aimAt);world(act.to,0,levels.cup(c.ml),0,a1);flowing(lipAt,a1,.0032,false,1)
    if(c.ml>=169||K.ml<1||act.left<=0&&!pressing(act.to))act.out=true
   }
   return act.out&&act.lean<.25
  },
  // The jug leans as far as what is left in it asks for.
  pour(dt){
   const c=act.to.cup;world(act.to,0,CUP.high+.034,0,aimAt);aimAt.addScaledVector(right,.013);const lean=lerp(1.32,.74,clamp(J.ml/BREW.pot,0,1));act.lean=near01(act.lean||0,act.out?0:act.k>.9?1:0,4.4,dt)
   a2.copy(MOKA.lip);if(act.t===base)a2.y+=SEAT;tilt(a2,aimAt,lean*act.lean)
   if(act.k>.96&&!act.out&&act.lean>.9){
    const wide=min(1,act.at*3)*(J.ml<6?.55:1);act.at+=dt;const ml=min(23*dt*max(.3,wide),J.ml,178-c.ml);mixIn(c,ml,J.warm,J.strong);J.ml-=ml;act.left-=ml
    lipAt.copy(aimAt);world(act.to,0,levels.cup(c.ml),0,a1);flowing(lipAt,a1,.0021*wide+.0004,true,.55+.45*clamp(c.ml/90,0,1))
    if(J.ml<.4){J.ml=0;act.out=true}else if(c.ml>=177||act.left<=0&&!pressing(act.to))act.out=true
    if(act.out)for(let i=0;i<2;i++)bits.throw(lipAt.x,lipAt.y,lipAt.z,rand(-.02,.02),-.05*i,rand(-.02,.02),.09,.035,.015,.0024,.5,a1.y)
   }
   return act.out&&act.lean<.3
  },
  // To the tin, down into it, up again, over the sieve, over.
  scoop(dt){
   const fetching=act.kind==='fetch',u=act.age,s=V0
   if(!act.n){
    // From above, and it comes up with a heap.
    O.want=1;const d=smoothstep(u,.42,.72)*(1-smoothstep(u,.86,1.15));world(box,.006,TIN.high+.062-d*(TIN.high+.062-tinLevel()-.006),0,s);poseQ.setFromAxisAngle(UP,walk.data.yaw).multiply(q3.setFromAxisAngle(ZED,lerp(.18,.95,d)));poseP.copy(SPOON.bowl).applyQuaternion(poseQ).negate().add(s)
    if(u>.74&&!S.load){S.load=1;O.left=max(0,O.left-BREW.tin/60);say('coffee',.7,s);knock('brass','tin',.1,.1,aside(s),here(s))}
    if(u>1.2){if(fetching)return true;act.n=1;act.age=0}
    return false
   }
   const over=smoothstep(u,.36,.62)*(1-smoothstep(u,.98,1.2));world(base,0,SIEVE.rim+.034,0,s);poseQ.setFromAxisAngle(UP,walk.data.yaw).multiply(q3.setFromAxisAngle(ZED,.1)).multiply(q2.setFromAxisAngle(EX,over*2.25+(u>.7&&u<.92?.16*sin(u*70):0)));poseP.copy(SPOON.bowl).applyQuaternion(poseQ).negate().add(s)
   if(u>.5&&S.load){
    const out=dt/.24;S.load=max(0,S.load-out);if(!P.used)P.coffee=min(1,P.coffee+min(out,1)/BREW.spoons)
    for(let i=0;i<4;i++)bits.throw(s.x+rand(-.007,.007),s.y-.004,s.z+rand(-.007,.007),rand(-.03,.03),-.1,rand(-.03,.03),.16,.08,.035,rand(.0007,.0016),.2,world(base,0,SIEVE.rim-.012,0,a3).y)
    if(!act.at){act.at=1;say('coffee',.62,s)}if(S.load<=0){S.load=0;knock('brass','tin',.16,.08,aside(s),here(s))}
   }
   return u>1.15
  },
  // What has been used is lifted out in one dark cake and let fall beside.
  dig(dt){
   const u=act.age,s=V0,down=smoothstep(u,.38,.6)*(1-smoothstep(u,.8,1.05)),off=smoothstep(u,.95,1.35)*(1-smoothstep(u,1.7,2)),over=smoothstep(u,1.3,1.5)*(1-smoothstep(u,1.65,1.9))
   world(base,0,SIEVE.rim+.03-down*.034,0,s);s.addScaledVector(right,.13*off).addScaledVector(fwd,-.05*off);s.y+=.05*off;poseQ.setFromAxisAngle(UP,walk.data.yaw).multiply(q3.setFromAxisAngle(ZED,.12+.35*down)).multiply(q2.setFromAxisAngle(EX,over*2.3+.25*sin(down*PI*3)*down));poseP.copy(SPOON.bowl).applyQuaternion(poseQ).negate().add(s)
   if(u>.72&&!act.at){act.at=1;P.used=false;P.coffee=0;S.load=1;S.wet=true;knock('brass','tin',.2,.08,aside(s),here(s));say('coffee',.4,s)}
   if(u>1.42&&act.at===1){act.at=2;S.load=0;S.wet=false;const low=ground0(s);crumbs(s,26,low+.002);save(base)}
   return u>2
  },
  // Out of the box, along its side, and a small sun stands in the hand.
  strike(dt){
   const u=act.age,s=V0;a1.set(.02,-.075,-.31).applyMatrix4(camera.matrixWorld);poseQ.setFromAxisAngle(UP,walk.data.yaw+.3).multiply(q3.setFromAxisAngle(EX,walk.data.pitch+.8));poseP.copy(a1);poseP.y+=.004*sin(max(0,u-.3)*30)*(u<.6?1:0)
   const y=BOX.y/2;stick.visible=true
   // The head lies on the brown side and goes from one end to the other.
   const go=smoothstep(u,.42,.6),off=smoothstep(u,.58,.8);posed(lerp(.022,-.02,go)-.03*off,y+.012*off+(1-smoothstep(u,.2,.4))*.02,BOX.z/2+.0025+.022*off+(1-smoothstep(u,.2,.4))*.015,s)
   if(u<.6||!act.to){aimMatch(s,.35,-.55,1);if(act.to&&u>=.6)act.age=.6}
   if(u>.44&&!act.at){act.at=1;scratch(s)}
   if(u>.56&&!M.burn){M.burn=9;M.left--;M.age=0;breath(1500,.24*here(s),.32,0,.8,aside(s));for(let i=0;i<16;i++)bits.throw(s.x,s.y,s.z,rand(-.5,.2),rand(-.1,.7),rand(-.4,.4),2.6,1.3,.35,rand(.001,.0022),rand(.12,.34),-99,1)}
   if(!act.to)return u>1
   // On to the ring: gas first, then the flame runs round.
   const w=u-.72;if(w>0){const k=smoothstep(w,0,.5);world(ring,.031,RING.fire+.004,.012,a2);a4.copy(s).lerp(a2,k);a4.y+=.05*sin(PI*k);aimMatch(a4,lerp(.35,.25,k),lerp(-.55,-.2,k),1);if(w>.3&&F.gas<.02){F.gas=.02;turnGas(.92)}if(w>.62&&!F.lit&&F.gas>.02)light(a4)}
   return w>.95
  },
  // The rim to the mouth, and as far over as there is little left.
  sip(dt){
   const c=act.t.cup,u=act.age,k=smoothstep(u,.1,.55)*(1-smoothstep(u,1.15,1.55)),need=atan2(CUP.high-levels.cup(max(0,c.ml-7)),.034)
   a1.set(.012,-.062,-.155).applyMatrix4(camera.matrixWorld);const lean=need*k*.92;poseQ.setFromAxisAngle(UP,walk.data.yaw-.15);q3.setFromAxisAngle(right,lean);poseQ.premultiply(q3);a2.set(0,CUP.high-.004,0).applyQuaternion(poseQ).addScaledVector(fwd,-.03);poseP.copy(a1).sub(a2)
   if(u>.6&&!act.at){
    act.at=1;const ml=min(c.ml,c.ml<BREW.sip*1.45?c.ml:BREW.sip),last=ml>=c.ml-.01;c.ml-=ml;if(last)c.ml=0;c.sips++;if(c.strong>.2)c.drunk+=ml;c.last=last;sound('sip',.62,{pan:.04,last});if(last||c.drunk>=50)cheer=true;save(act.t)
   }
   return u>1.5
  },
  // Turned over and knocked twice. The spent coffee falls out in one piece.
  empty(dt){
   const u=act.age,s=V0,k=smoothstep(u,.1,.5)*(1-smoothstep(u,1.25,1.7));a1.set(.03,-.17,-.5).applyMatrix4(camera.matrixWorld);const hit=u>.6&&u<1.15?abs(sin((u-.6)*PI/.27)):0;poseQ.setFromAxisAngle(UP,walk.data.yaw).multiply(q3.setFromAxisAngle(ZED,k*2.5));poseP.copy(a1);poseP.y-=hit*.03
   if(u>.72&&!act.at){act.at=1;knock('tin','wood',.4,.12,aside(a1),1);posed(0,SIEVE.rim,0,s);const low=ground0(s);if(P.used||P.coffee)crumbs(s,34,low+.002);P.used=false;P.coffee=0;if(P.water)for(let i=0;i<14;i++)bits.throw(s.x+rand(-.015,.015),s.y,s.z+rand(-.015,.015),rand(-.1,.1),rand(-.7,-.1),rand(-.1,.1),.5,.55,.58,rand(.0014,.003),.8,low);P.water=0;P.heat=0}
   if(u>1&&act.at===1){act.at=2;knock('tin','wood',.32,.12,aside(a1),1)}
   if(u>1.6)save(base);return u>1.7
  },
  // Two turns of the wrist. The thread squeaks when it gets tight.
  screw(dt){const u=act.age,w=min(1,u/1.25),e=w<.5?.5*ease2(w*2):.5+.5*ease2(w*2-1);J.twist=e;squeak(dt,abs(e-(act.e??0))/max(dt,.001),e);act.e=e;if(w>=1){act.e=0;const p=jugRoot.position;knock('tin','tin',.3,.14,aside(p),here(p));return true}return false},
  unscrew(dt){const u=act.age,w=min(1,u/.85),e=1-(w<.5?.5*ease2(w*2):.5+.5*ease2(w*2-1));J.twist=min(J.twist,e);squeak(dt,1,e);if(w<1)return false;J.twist=0;if(act.n===1)hands.take(top);return true}
 }
 steps.fetch=steps.scoop
 const V0=V(),ease2=x=>x*x*(3-2*x)
 let since=0,cheer=false
 function squeak(dt,speed,e){since-=dt;if(since>0||speed<.25)return;since=rand(.07,.13);const p=jugRoot.position,v=here(p)*(.35+.65*e);scrape('iron',.2*v,.14,aside(p),1);if(e>.72)tone(rand(1250,1700),.012*v,.07,0,rand(1500,1950),aside(p),.02)}
 function scratch(p){const v=here(p),s=aside(p);breath(3300,.34*v,.16,0,.7,s);breath(5200,.2*v,.1,.03,1.1,s);tone(210,.03*v,.05,0,150,s)}
 const ground0=p=>hands.cast(p,DOWN,2.5,{skip:hands.held})?.point.y??p.y-1.2,DOWN=V(0,-1,0)
 // The spent coffee, wet and in lumps.
 function crumbs(p,n,low){for(let i=0;i<n;i++){const c=rand(.6,1.2);bits.throw(p.x+rand(-.02,.02),p.y+rand(-.012,.004),p.z+rand(-.02,.02),rand(-.06,.06),rand(-.5,0),rand(-.06,.06),.085*c,.045*c,.022*c,rand(.0016,.005),rand(1,2.6),low)}}
 // Water and coffee mix, and so does their warmth.
 function mixIn(c,ml,warm,strong){if(ml<=0)return;const n=c.ml+ml;c.warm=(c.warm*c.ml+warm*ml)/n;c.strong=(c.strong*c.ml+strong*ml)/n;c.ml=n;c.mark=max(c.mark,strong>.3?n:0)}
 const tinLevel=()=>lerp(.012,TIN.full,O.left/BREW.tin)
 // An empty tin is filled from the shelf, and a new one comes up with the car.
 const stocked=()=>O.left>3||(game.daily?.count?.('coffee')||0)>0
 const stock=()=>{if(O.left<=3&&game.daily?.take?.('coffee')){O.left=BREW.tin;save(box)}}

 // ── Fire ─────────────────────────────────────────────────────────────
 // The wheel stands where the flame is. Without a match it only hisses.
 function turnGas(v,quiet){const was=F.gas;F.gas=clamp(v,0,1);if(F.gas<.02){if(F.lit||was>.02)puffOut();F.lit=false;F.gas=0}if(!quiet&&abs(F.gas-was)>.3)scrape('brass',.18,.1,aside(ringRoot.position),here(ringRoot.position))}
 function light(p){F.lit=true;F.size=.02;const v=here(p),s=aside(p);breath(240,.4*v,.24,0,.6,s);breath(900,.16*v,.34,.03,.6,s);tone(95,.12*v,.16,0,60,s,.01);save(ring)}
 function puffOut(){const p=ringRoot.position,v=here(p),s=aside(p);if(F.lit)tone(150,.07*v,.07,0,85,s,.004);breath(700,.1*v,.12,0,.8,s);save(ring)}
 // Where the head of the match is, how it leans and how far round it points.
 function aimMatch(p,lean,turn,out){stick.visible=true;stick.quaternion.setFromAxisAngle(UP,walk.data.yaw+PI+turn).multiply(q3.setFromAxisAngle(ZED,lean));a3.set(.0445,0,0).applyQuaternion(stick.quaternion);stick.position.copy(p).sub(a3);tip.copy(p)}
 const tip=V()

 // ── What a press means ───────────────────────────────────────────────
 const busy=()=>!!act.kind&&act.kind!=='screw'
 const room=c=>c.ml<150,pourable=t=>(t===base&&onto()||t===top)&&J.ml>.5
 for(const c of cups)Object.assign(c.t,{
  accepts:h=>busy()?null:pourable(h)&&room(c)?'pour':h===jerry&&K.ml>1&&room(c)?'pour':null,
  accept(h){return h===jerry?begin('water',h,c.t,85):begin('pour',h,c.t,J.ml<BREW.serve*1.45?J.ml+1:BREW.serve)},
  use(){if(busy())return;if(c.ml>.5)begin('sip',c.t)},prefers:hit=>c.ml>.5&&!!hit?.normal&&hit.normal.y<.6,
  keep:()=>({n:[c.ml,c.warm,c.strong,c.mark,c.drunk].map(x=>+x.toFixed(3))}),restore(k){const v=k?.n;[c.ml,c.warm,c.strong,c.mark,c.drunk]=v||[0,0,1,0,0];if(c.drunk>=50)cheer=true}
 })
 Object.assign(base,{
  accepts(h){if(busy())return null;if(h===fires)return onRing.on===base&&!F.lit&&!packed()?'light':null;if(onto())return null;if(h===jerry)return P.water<BREW.pot-2&&K.ml>1?'fill':null;if(h===scoop)return P.used?'scoop':P.coffee<.99&&(S.load||stocked()&&reach(box))?'scoop':null;return null},
  tap(){if(!packed()||onRing.on!==base)return false;hands.take(ring);return true},
  accept(h){if(h===fires)return begin('strike',h,ring);if(h===jerry){spot();return begin('fill',h,base,BREW.pot-P.water)}if(P.used)return begin('dig',h,base);if(!S.load)stock();begin('scoop',h);if(S.load)act.n=1;return true},
  keep:()=>({n:[P.water,P.coffee,P.used?1:0,P.heat,P.over,P.spit].map(x=>+x.toFixed(3))}),restore(k){const v=k?.n||[0,0,0,0,0,0];P.water=v[0];P.coffee=v[1];P.used=!!v[2];P.heat=v[3];P.over=v[4];P.spit=v[5]}
 })
 // In the hand the open pot is knocked out, when there is something in it that
 // has done its work.
 Object.defineProperty(base,'use',{get:()=>!onto()&&(P.used||P.water>1&&P.coffee<.01&&P.heat>0)?()=>{if(!busy())begin('empty',base)}:undefined})
 Object.assign(top,{
  accepts:h=>busy()?null:h===fires&&onto()&&onRing.on===base&&!F.lit&&!packed()?'light':null,accept:h=>begin('strike',h,ring),
  // Standing on the pot it is the whole moka that one takes, except when there is
  // nothing in it: then the hand undoes it. While it brews, the lid is lifted to
  // look in.
  tap(hit){
   if(!onto())return false;if(packed()&&onRing.on===base)return hands.take(ring),true
   jugRoot.worldToLocal(a1.copy(hit.point))
   if(hot()&&P.heat>.55&&P.water>6&&a1.y>.07){J.open=J.open?0:1;return true}
   const ready=P.water>20&&P.coffee>.2&&!P.used;if(J.ml>.5||ready||P.heat>.4&&P.water>6)return hands.take(base),true
   begin('unscrew',null);act.n=1;return true
  },
  grabbed(){if(onto()){top.fixed=true;J.turned=0}},
  dragged(dx,dy){if(!top.fixed)return;if(J.stain>.02)return wipe(hypot(dx,dy));const e=clamp(J.twist-dx*.0062,0,1);squeak(1/60,abs(e-J.twist)*60,e);J.twist=e;J.turned+=abs(dx)},
  keep:()=>({n:[J.ml,J.warm,J.strong,J.stain,J.twist].map(x=>+x.toFixed(3))}),restore(k){const v=k?.n||[0,0,1,0,0];[J.ml,J.warm,J.strong,J.stain,J.twist]=v;if(!k)J.twist=onto()?1:0}
 })
 function wipe(d){J.stain=max(0,J.stain-d*.003);if(Math.random()<.2)breath(rand(900,1500),.05,.09,0,.8,aside(jugRoot.position));if(J.stain<=.02){J.stain=0;save(top)}}
 // From the hand to a thing, along the arm.
 const reach=t=>t.shown&&!t.held&&t.root.position.distanceTo(camera.position)<2.4
 Object.assign(box,{
  accepts:h=>busy()||h!==scoop?null:!S.load&&stocked()&&!P.used&&P.coffee<.99?'scoop':null,accept:()=>{stock();return begin('fetch',scoop)},
  keep:()=>({n:[+O.left.toFixed(1),S.load]}),restore(k){O.left=k?.n?.[0]??BREW.tin;S.load=k?.n?.[1]??0}
 })
 scoop.taken=()=>{O.want=1};scoop.placed=()=>{if(scoop.peg||S.load&&!scoop.peg){if(scoop.peg&&S.load)O.left=min(BREW.tin,O.left+BREW.tin/60);else if(S.load){const p=spoonRoot.position;for(let i=0;i<10;i++)bits.throw(p.x+rand(-.01,.01),p.y+.006,p.z+rand(-.01,.01),rand(-.05,.05),.1,rand(-.05,.05),.16,.08,.035,rand(.0008,.0018),2,p.y+.001)}S.load=0}}
 // The wheel at the side turns by a tap or by a pull, all else is the ring.
 const onKnob=hit=>{ringRoot.worldToLocal(a1.copy(hit.point));return hypot(a1.x-RING.wheel.x,a1.y-RING.wheel.y,a1.z)<.03&&a1.x>.02}
 let onWheel=false
 Object.assign(ring,{
  accepts:h=>busy()?null:h===fires&&!F.lit&&!packed()?'light':null,accept:h=>begin('strike',h,ring),
  grabbed(hit){onWheel=onKnob(hit);if(onWheel)ring.fixed=true},
  dragged(dx,dy){if(!onWheel)return;const v=clamp(F.gas+(dx-dy)*.006,F.lit?.16:0,1);turnGas(F.lit&&F.gas<.18&&dx-dy<-6?0:v,true);if(Math.random()<.2)scrape('brass',.1,.06,aside(ringRoot.position),here(ringRoot.position))},
  tap(hit){if(!onKnob(hit))return false;turnGas(F.gas>.02?0:.92);return true},
  keep:()=>({n:[F.lit?+F.gas.toFixed(2):0]}),restore(k){F.gas=k?.n?.[0]||0;F.lit=F.gas>.02;F.size=F.lit?F.gas:0}
 })
 fires.use=()=>{if(!busy()&&M.left>0&&!M.burn)begin('strike',fires)}
 fires.keep=()=>({n:M.left});fires.restore=k=>{M.left=k?.n??34}
 jerry.keep=()=>({n:+K.ml.toFixed(1)});jerry.restore=k=>{K.ml=k?.n??2000}
 // The store was read when the things were made. Now they know what to do with
 // what it says, so they are told once more.
 for(const t of [ring,base,top,...cups.map(c=>c.t),box,fires,jerry])t.restore(game.store?.thing?.(t.id)?.keep)
 if(onto()&&J.twist<.9)J.twist=1

 function name(m){let n=m.name||'Coffee piece',k=n,i=1;while(named.has(k))k=n+' '+(++i);named.add(k);game.name?.(k,m)}
 // ── Every picture ────────────────────────────────────────────────────
 let hauls=false,time=0,frames=0,mutter=0,lookK=0,rest=0,gripWas=null,gripAt=0,gone=0
 const roar=gasVoice(),brew=recordedMotion('mokaGentle'),end=recordedMotion('mokaEnd'),blow=V(),airHue=new T.Color(),mesh=mine()
 for(const m of mesh)m.frustumCulled=false
 // Everything that is drawn has a name of its own and says that it is no wall.
 for(const m of new Set([...mesh,fire.mesh,spark.mesh,fog.mesh,stream.mesh,bits.mesh])){m.userData.solid=false;name(m)}
 const air=game.daylight,eyeNow=()=>air?.eye?.[0]||1
 // The light that a wisp of steam at a place has to shine with.
 function lit(p,out){const h=air?.hour?.();if(!h)return out.setRGB(.3,.3,.3);const k=air.find?air.find(p):-1,r=k>=0?air.rooms()[k]:null,share=r?.ready?air.find.share:0,sky=h.sky;return out.setRGB(...hueOf(h.skyHue,lerp(sky,r?.mean??sky,share)*.24))}
 const triple=[0,0,0],hueOf=(c,k)=>{triple[0]=c[0]*k;triple[1]=c[1]*k;triple[2]=c[2]*k;return triple}

 function brewing(dt){
  const size=hot()?F.gas:0,water=P.water
  if(size&&water>1)P.heat=min(1.02,P.heat+heating(size,water)*dt);else P.heat=max(0,P.heat-dt/BREW.cool*(water>1?1:2.5))
  const run=P.heat>=1&&water>5&&size>0
  if(run&&shut()){
   // It comes slowly at first, then the pot has found its breath.
   const ml=min(water,BREW.pot/BREW.flow*size*lerp(.25,1.12,smoothstep(BREW.pot-water,2,45))*dt),strong=P.used?.12:clamp(P.coffee,0,1);P.water-=ml
   const got=min(ml*.95,178-J.ml);J.strong=(J.strong*J.ml+strong*got)/max(.01,J.ml+got);J.warm=(J.warm*J.ml+got)/max(.01,J.ml+got);J.ml+=got;P.spit=BREW.spit;P.over=0;P.spilt=false
   if(P.water<=5){P.water=min(P.water,4);if(P.coffee>0)P.used=true;save(base,top)}
  }else if(run){P.water=max(0,P.water-dt*1.1)}
  if(P.spit>0&&!(run&&shut())&&P.water<=5)P.spit=size?max(0,P.spit-dt):0
  if(size&&J.ml>1&&P.water<=5&&P.spit<=0&&shut()){
   // Left on the flame it rises once more, runs over the beak and smells.
   P.over+=dt;if(P.over>BREW.patience&&!P.spilt){const ml=min(J.ml*.4,dt*7);{J.stain=min(1,J.stain+dt/7);P.spilt=J.stain>=1;J.ml=max(0,J.ml-ml*.8);if(Math.random()<dt*14){world(top,-.058,.07,rand(-.006,.006),a1);bits.throw(a1.x,a1.y,a1.z,rand(-.05,.05),rand(0,.2),rand(-.05,.05),.2,.09,.035,rand(.0016,.003),.5,ringRoot.position.y+.05)}}}
  }else if(!size)P.over=0
  J.warm=max(.1,J.warm-dt*(size?0:J.warm/240))
  // Voices. First it ticks and simmers, then it mutters, and at the end it spits.
  const p=baseRoot.position,v=here(p),s=aside(p),wake=smoothstep(P.heat,.6,.97)*(size?1:0);mutter-=dt
  const talk=run&&shut(),flowK=talk?smoothstep(BREW.pot-water,1,40):0
  if(talk)brew.move((.12+.34*flowK)*v,s,.92+.12*flowK);else brew.move(0,s,1)
  if(P.spit>0&&!talk&&size)end.move(.42*v*min(1,P.spit/2),s,1);else end.move(0,s,1)
  if(mutter<=0&&size&&water>1){mutter=talk?rand(.3,.62):rand(.05,.24)/max(.2,wake);if(talk){tone(rand(150,250),.048*v,.09,0,rand(270,400),s,.006);breath(rand(700,1400),.045*v,.12,0,.9,s)}else if(wake>.02){tone(rand(1900,3400),.007*v*wake,.03,0,rand(1700,2900),s,.002);breath(rand(1800,3000),.012*v*wake,.05,0,2,s)}}
  if(P.over>BREW.patience&&size&&J.stain<1&&Math.random()<dt*6)breath(rand(2400,4200),.09*v,.22,0,.7,s)
 }
 function flames(dt){
  if(!F.lit&&F.gas>.02&&act.kind!=='strike'){gone+=dt;if(gone>1.1)turnGas(0)}else gone=0
  // It burns on while the ring is carried, but not back in the crate.
  if(F.gas&&packed())turnGas(0)
  F.size=near01(F.size,F.lit?F.gas:0,F.lit?9:22,dt);F.show=F.size>.006?1:0
  const u=fire.u;u.clock.value=time;u.size.value=F.size;u.gap.value=onRing.on===base?RING.rest-RING.fire+.0015:1
  blow.set(0,0,0);if(ring.held||F.blown){a1.copy(ringRoot.position);if(F.was)a2.subVectors(F.was,a1).multiplyScalar(clamp(dt?1/dt:0,0,120)*.5).clampLength(0,.9);else a2.set(0,0,0);(F.was??=V()).copy(a1);F.wind=(F.wind||V()).lerp(a2,.2);blow.copy(F.wind).applyQuaternion(q1.copy(ringRoot.quaternion).invert());F.blown=F.wind.lengthSq()>1e-4||ring.held}
  u.blow.value.copy(blow);u.bright.value=F.show*lerp(1.5,1.15,smoothstep(eyeNow(),1.5,9))/eyeNow();fire.mesh.visible=frames<4||F.show>0
  roar.move(dt,F.lit||F.gas>.02?here(ringRoot.position)*(.3+.7*F.gas):0,aside(ringRoot.position),F.lit)
  // Two kilowatts of heat, and less light than a tea candle.
  if(glow){glow.power=F.show?.0085*F.size:0;world(ring,0,RING.fire+.012,0,glow.at)}
  knob.rotation.x=near01(knob.rotation.x,F.gas*3.6,16,dt)
  // The match burns down in its own time, wherever it is.
  const b=spark.u;if(M.burn>0){M.burn=max(0,M.burn-dt);M.age+=dt}
  const free=act.kind!=='strike';if(free&&M.burn>0){if(hands.held===fires){world(fires,-.012,BOX.y+.03,.022,a1);aimMatch(a1,.35,-.55,1)}else M.burn=0}
  if(M.burn<=0&&M.lit){M.lit=false;smoke.set(tip.x,tip.y,tip.z,1);breath(1300,.05*here(tip),.14,0,.8,aside(tip))}
  if(M.burn>0)M.lit=true;if(free&&M.burn<=0)stick.visible=false
  b.clock.value=time;b.size.value=M.burn>0?min(1,M.age*5)*(1+.7*exp(-M.age*7))*min(1,M.burn*3):0;b.bright.value=lerp(1.7,1.1,smoothstep(eyeNow(),1.5,9))/eyeNow();spark.mesh.position.copy(tip);spark.mesh.visible=frames<4||M.burn>0
 }
 const smoke=new T.Vector4()
 // How much a full and warm cup steams, in the cold of an October morning.
 const vapour=(warm,ml)=>smoothstep(warm,.22,.85)*min(1,ml/12)
 // Whether the sun comes to where the pot stands. Steam in the shade of a wall is grey.
 let shade=.12,sunlit=.12,misty=false
 function airs(dt){
  sunlit=near01(sunlit,shade,2,dt)
  fog.u.clock.value=time;const h=air?.hour?.();lit(camera.position,airHue);fog.u.hue.value.copy(airHue);if(h){fog.u.sun.value.setRGB(...hueOf(h.sunHue,h.sun*.22*sunlit));if(frames%60===1&&journey?.now){fog.u.sunny.value.fromArray(heaven(journey.now.month,journey.now.hour).dir);const f=ringRoot.position;if(misty)shade=air.find&&air.find(camera.position)>=0||hands.cast(a1.set(f.x,f.y+.35,f.z),fog.u.sunny.value,30)?.12:1}}
  stream.u.hue.value.copy(airHue).multiplyScalar(2.6);stream.u.clock.value=time;bits.u.air.value.copy(airHue).multiplyScalar(2.2);bits.u.high.value=globalThis.innerHeight*(game.renderer?.getPixelRatio?.()||1)*.5
  if(!thinning)stream.u.wide.value=0;thinning=0
  if(!stream.u.wide.value)pours.move(0,0,1);stream.mesh.visible=frames<4||stream.u.wide.value>0;bits.mesh.visible=frames<4||bits.busy>0;bits.tick(dt)
  let any=false
  // What is being poured is not hidden behind its own steam.
  for(const c of cups){const p=vapour(c.warm,c.ml)*(c.t.shown?1:0);world(c.t,0,levels.cup(c.ml)+.002,0,a1);fog.set(c.i,a1.x,a1.y,a1.z,p*(c.dim=near01(c.dim??1,act.kind==='pour'&&act.to===c.t?.25:1,2,dt))*.95,.021,.17,c.i*.37+.13);trail(c.i,a1,dt);any||=p>.01}
  // From the jug through the open lid, or in a thin thread out of the beak.
  const spit=P.spit>0&&P.water<=5&&hot(),j=vapour(J.warm,J.ml);if(J.lid>.3||!onto()){world(top,0,levels.jug(J.ml)+.004,0,a1);fog.set(2,a1.x,a1.y,a1.z,j*(onto()?J.lid:.6),.026,.2,.71)}else{world(top,-.052,.077,0,a1);fog.set(2,a1.x,a1.y,a1.z,max(j*.42,spit?1:0),spit?.013:.009,spit?.24:.13,.71,P.over>BREW.patience?.75:0)};trail(2,a1,dt);any||=j>.01||spit
  // Water that boils in the open pot, or what the match leaves behind.
  const open=!onto()?smoothstep(P.heat,.75,1)*(P.water>2?1:0):0;if(smoke.w>0)smoke.w=max(0,smoke.w-dt*.55)
  if(open>0){world(base,0,.078,0,a1);fog.set(3,a1.x,a1.y,a1.z,open,.021,.24,.5)}else fog.set(3,smoke.x,smoke.y+(1-smoke.w)*.05,smoke.z,smoke.w*.8,.005,.16,.93);any||=open>0||smoke.w>0
  const smell=J.stain>0&&P.over>BREW.patience?min(1,(P.over-BREW.patience)*.3):0;if(smell){world(top,-.03,.06,0,a1);fog.set(4,a1.x,a1.y,a1.z,smell*.8,.03,.3,.31,1)}else fog.set(4,0,-9,0,0,.01,.01,0)
  any||=smell>0;misty=any;fog.mesh.visible=frames<4||any
 }
 // Black, brown, and hardly more than water.
 const brewed=[new T.Color(0x3d3a34),new T.Color(0x3b2312),new T.Color(0x1a0b04)],tea=new T.Color(),hueOfBrew=s=>s<.5?tea.copy(brewed[0]).lerp(brewed[1],s*2):tea.copy(brewed[1]).lerp(brewed[2],min(1,s*2-1))
 const past=[V(),V(),V()],drift=[V(),V(),V()]
 function trail(i,p,dt){if(!dt)return;a2.subVectors(past[i],p).multiplyScalar(1/dt);if(a2.lengthSq()>25)a2.set(0,0,0);past[i].copy(p);drift[i].lerp(a2.multiplyScalar(.9).clampLength(0,1.6),1-exp(-dt*5));fog.lean.setXYZ(i,drift[i].x+.06*sin(time*.4+i),min(0,-.25*drift[i].length()),drift[i].z+.05*cos(time*.33+i));fog.lean.needsUpdate=true}

 function inCup(c,dt){
  // What is in a cup hangs behind when the cup moves, and swings.
   const r=c.t.root;if(!r.visible)return
   a1.copy(r.position);const h=dt>0?1/dt:0;a2.subVectors(a1,c.was).multiplyScalar(h).clampLength(0,3);if(c.was.lengthSq()<1e-9)a2.set(0,0,0);c.was.copy(a1);a3.subVectors(a2,c.speed).multiplyScalar(h*.05).clampLength(0,.7);c.speed.copy(a2)
   const w=310;c.vx+=(-w*c.sx-7*c.vx-a3.x*w*.55)*min(dt,.02);c.vz+=(-w*c.sz-7*c.vz-a3.z*w*.55)*min(dt,.02);c.sx=clamp(c.sx+c.vx*min(dt,.02),-.3,.3);c.sz=clamp(c.sz+c.vz*min(dt,.02),-.3,.3)
   if(c.ml>.3){
    a1.set(c.sx,1,c.sz).normalize().applyQuaternion(q1.copy(r.quaternion).invert())
    c.face.dark.copy(hueOfBrew(c.strong))
    c.face.set(levels.cup(c.ml),a1.x,a1.z,c.strong>.3?.75*smoothstep(c.warm,.1,.7)+.2:.02)
   }else if(c.face.mesh.visible)c.face.set(0,0,0)
   if(abs((c.markAt||0)-c.mark)>.5||c.strong<.3&&c.markAt){c.markAt=c.mark;tide(c)}
   c.warm=max(0,c.warm-dt*c.warm/(150+c.ml*.9))
 }
 function inPot(dt){
  // The sieve comes out when water goes in.
  const aim=act.kind==='fill'&&!act.done&&!act.out?1:0;away=clamp(away+(aim?dt:-dt)/.72,0,1)
  if(laid){
   const u=away,up=smoothstep(u,0,.35),over=smoothstep(u,.22,.8),down=smoothstep(u,.55,1),p=pan.position
   p.set(bed.x*over,lerp(SIEVE.rim+.1*up,bed.y,down),bed.z*over);pan.quaternion.setFromAxisAngle(turnBy,PI*smoothstep(u,.3,.9))
   if(aim&&u>.985&&!touched){touched=true;world(base,bed.x,0,bed.z,a3);knock('tin',under,.16,.06,aside(a3),here(a3))}
  }else{pan.position.set(-.075*away,SIEVE.rim+.085*sin(min(1,away*1.2)*PI/2),.01*away);pan.rotation.set(0,0,.32*away)}
  if(P.lifted&&away<.02){P.lifted=false;touched=false;const p=baseRoot.position;knock('tin','tin',.22,.07,aside(p),here(p))}if(away>.5)P.lifted=true
   pan.visible=!onto();const full=!onto()&&(P.coffee>0||P.used);inSieve.visible=frames<4||full&&!P.used;spent.visible=frames<4||full&&P.used
   const high=P.coffee*1.12;inSieve.position.copy(pan.position);inSieve.position.y+=-SIEVE.deep+.0012+P.coffee*.0125;inSieve.scale.set(1.16,.25+high*.42,1.16);inSieve.quaternion.copy(pan.quaternion);spent.position.copy(pan.position);spent.position.y-=.0042;spent.scale.set(1.18,.06,1.18)
   a1.copy(UP).applyQuaternion(q1.copy(baseRoot.quaternion).invert());pool.set(P.water>1&&!onto()?levels.pot(P.water):0,a1.x,a1.z);if(frames<4)pool.mesh.visible=true
 }
 function onThread(dt){
   if(top.held||base.held||act.kind==='pour'||J.ml>1&&P.spit<=0&&!hot())J.open=0
   J.lid=near01(J.lid,J.open,7,dt);flap.rotation.z=-1.85*J.lid-.03*(P.spit>0&&hot()&&P.water<=5?abs(sin(time*31))*.6:0)
   a1.copy(UP).applyQuaternion(q1.copy(jugRoot.quaternion).invert());inJug.dark.copy(hueOfBrew(J.strong));inJug.set(J.ml>.5?levels.jug(J.ml):0,a1.x,a1.z,.9);inJug.mesh.visible&&=J.lid>.02||!onto();if(frames<4)inJug.mesh.visible=true
   if(abs((J.drawn??-1)-J.stain)>.015){J.drawn=J.stain;stains()}
   // The jug turns on its thread, two times round for the last few millimetres.
   const seat=onPot.seat;seat.ry=(1-J.twist)*-3.6;seat.lift=(1-J.twist)*.0042
 }
 function faces(dt){
  for(let i=0;i<cups.length;i++)inCup(cups[i],dt)
  if(baseRoot.visible)inPot(dt)
  if(jugRoot.visible)onThread(dt)
  if(tinRoot.visible){if(hands.held!==scoop&&act.kind!=='scoop'&&act.kind!=='fetch')O.want=0;O.open=near01(O.open,O.want,O.want?8:14,dt);if(O.want===0&&O.open>.02&&O.open<.06&&!O.said){O.said=true;const p=tinRoot.position;knock('tin','tin',.2,.09,aside(p),here(p))}if(O.want)O.said=false;tinCap.rotation.x=-2.0*O.open;inTin.visible=frames<4||O.open>.02;inTin.position.y=tinLevel()-.004;inTin.scale.set(1.84,.55,1.84)}
  if(spoonRoot.visible){onSpoon.visible=frames<4||S.load>0;onSpoon.scale.set(.74,.55*S.load+.05,.5)}
  if(canRoot.visible){const off=act.kind==='fill'||act.kind==='water'?smoothstep(act.k,.05,.5):0;lidOf.position.set(CANISTER.lip.x-.006*off,.1962+.034*sin(off*PI)-.013*off,.0275*off);lidOf.rotation.set(1.95*off,0,0);seen()}
  jerry.mass=.15+K.ml/1000;base.mass=.32+P.water/1000
 }
 // Behind the white plastic the water stands level, whichever way it is held.
 const ringOf=outline(40,.0004);let sawL=NaN,sawX=NaN,sawZ=NaN
 function seen(){
  a1.copy(UP).applyQuaternion(q1.copy(canRoot.quaternion).invert());const ny=max(.12,a1.y),kx=a1.x/ny,kz=a1.z/ny,l=lerp(.006,CANISTER.body-.012,K.ml/2000);if(abs(l-sawL)<.0002&&abs(kx-sawX)<.004&&abs(kz-sawZ)<.004)return;sawL=l;sawX=kx;sawZ=kz
  const {position:p,normal:n,color:c}=inside.geometry.attributes,w=41
  for(let i=0;i<=40;i++){const [x,z]=ringOf[i%40],y=clamp(l-x*kx-z*kz,.006,.168),len=hypot(x,z);for(let j=0;j<4;j++){const o=j*w+i,h=j===0?.0065:j===1?max(.0065,y-.0022):j===2?max(.0065,y-.0007):y;p.setXYZ(o,x,h,z);n.setXYZ(o,x/len,0,z/len);c.setXYZW(o,.20,.29,.33,K.ml<4?0:j===0?.34:j===1?.27:j===2?.5:0)}}
  p.needsUpdate=n.needsUpdate=c.needsUpdate=true
 }
 // The brown line that coffee leaves on enamel.
 function tide(c){
  const {position:p,normal:n,color:k}=c.line.geometry.attributes,w=37,on=c.mark>4&&c.strong>=.3;c.line.visible=on;if(!on)return;const y0=levels.cup(c.mark)
  for(let i=0;i<w;i++){const a=i/36*TAU,wob=.0006*sin(a*3+c.i)+.0004*sin(a*8);for(let j=0;j<4;j++){const y=max(CUP.floor+.0006,y0+wob+[-.011,-.003,-.0004,.0006][j]),r=CUP.inner(y)-.0002,o=j*w+i;p.setXYZ(o,cos(a)*r,y,sin(a)*r);n.setXYZ(o,-cos(a),.1,-sin(a));k.setXYZW(o,.16,.065,.022,[0,.16+.06*sin(a*5),.55+.15*sin(a*7+1),0][j])}}
  p.needsUpdate=n.needsUpdate=k.needsUpdate=true
 }
 // Runs below the beak and the lid and on over the shoulder of the pot, each
 // with a dark hem and a drop at its end. What is wiped grows pale where it is.
 let ran=0
 function stains(){
  const s=J.stain;ran=s>.01?max(ran,s):0;runs[0].visible=runs[1].visible=s>.01;if(!ran)return
  const pale=(s/ran)**1.3,at=[0,0];for(let m=0;m<RUNS.length;m++){
   const [which,side,from,to,wide,start]=RUNS[m],{position:p,normal:n,color:k}=runs[which].geometry.attributes,len=clamp((ran-start)/.38,0,1),a=side*PI/4,c=cos(a),e=sin(a)
   for(let j=0;j<ROWS;j++){const t=1-(1-j/(ROWS-1))**1.4,far=t*len,y=lerp(from,to,far),end=max(0,t-.86)/.14,w=wide*(1+.28*sin(far*9+m*2.1))*(1-.42*smoothstep(t,.2,.7)+.3*smoothstep(t,.72,.88))*sqrt(max(0,1-end*end)),mid=wide*.3*sin(far*6.5+m*1.7)*far
    for(let i=0;i<8;i++){const u=i/7*2-1,o=at[which]++,q=onSide(which,side,y,mid-u*w,a4),hem=abs(u)>.9?0:abs(u)>.7?1:.80+.12*sin(far*23+u*4+m);p.setXYZ(o,q.x,q.y,q.z);n.setXYZ(o,c,.1,e);k.setXYZW(o,.028,.0095,.0035,len>0?.93*pale*hem*(j?1:.4):0)}}
  }
  for(const g of runs){const {position:p,normal:n,color:k}=g.geometry.attributes;p.needsUpdate=n.needsUpdate=k.needsUpdate=true}
 }

 function hand(dt){
  sideways()
  // Only the one that is held may go on with it.
  if(act.kind&&act.t&&hands.held!==act.t)finish()
  if(act.kind&&act.to&&(act.to.held||!act.to.shown))finish()
  if(act.kind){
   const t=act.t;act.age+=dt
   if(t){carryP.copy(t.root.position);carryQ.copy(t.root.quaternion);act.k=act.done?max(0,act.k-dt/.34):min(1,act.k+dt/stages[act.kind])}
   if(act.done){act.outK=min(1,(act.outK||0)+dt/.34);if(!t||act.k<=0){const to=again;act.done=false;act.outK=0;finish();if(to&&hands.held===t&&to.accepts?.(t))to.accept(t);return}}
   else if(steps[act.kind](dt)){if(t)act.done=true;else return finish()}
   if(t){const k=ease2(act.k);if(act.done){poseP.copy(lastP);poseQ.copy(lastQ)}else{lastP.copy(poseP);lastQ.copy(poseQ)}
    t.root.position.lerpVectors(carryP,poseP,k);t.root.position.y+=.03*sin(PI*k);t.root.quaternion.slerpQuaternions(carryQ,poseQ,k);t.root.updateMatrixWorld(true)}
  }else{act.lean=0;act.done=false;act.outK=0}
  // Let go of the knob or the jug, and they are things again.
  const g=hands.grip;if(ring.fixed&&g?.thing!==ring)ring.fixed=false;if(top.fixed&&g?.thing!==top){top.fixed=false;if(onto()&&J.twist<.9&&J.twist>0&&act.kind!=='screw'&&act.kind!=='unscrew')J.twist=J.twist>.5?1:0}
  // A press into the open, with a cup in the hand, is a sip.
  if(g?.mode==='hand'&&hands.held?.cup){gripWas=g;gripAt=hands.hover&&hands.hover.distance<=2.75?1:0}
  else if(gripWas){const w=gripWas;gripWas=null;if(!g&&!gripAt&&hands.held?.cup&&!act.kind&&w.moved<14&&!w.out)hands.held.use()}
 }
 const lastP=V(),lastQ=Q()
 // Whoever is busy with small things bends over them, and whoever stands still
 // and looks at them does so too, slowly. The head goes along the line to the
 // thing, so that stays where it is in the picture, and one step takes it back.
 // On a telephone the view grows narrow besides.
 const over=V(),toward=V(),NEAR={act:.60,look:.80,crate:.98}
 function focus(){
  if(act.kind){if(act.kind==='sip'||act.kind==='empty'||act.kind==='strike'&&!act.to)return 0;const g=act.to||base;over.copy(g.root.position);over.y+=g===ring?.13:.055;if(act.kind==='strike')return .72
   // Between the tin and the pot one keeps both in sight.
   if(act.kind!=='scoop'&&act.kind!=='fetch')return NEAR.act;a1.copy(box.root.position);a1.y+=.09;const d=a1.distanceTo(over);over.lerp(a1,.5);return min(1.15,.62+.55*d)}
  if(walk.moving||crate.held||board.held||hands.grip?.mode==='hand')return lookK>0&&!walk.moving&&hands.grip?-1:0
  let best=.25,far=0;camera.getWorldDirection(a2)
  for(let i=0;i<looked.length;i++){const t=looked[i],inside=packed0(t);if(!t.shown||t.held||t.travel||inside&&t!==crate)continue
   a1.copy(t.root.position);a1.y+=t===crate?.24:t===ring&&onRing.on?.2:.06;a3.copy(a1).sub(camera.position);const d=a3.length();if(d>2.1)continue
   const c=smoothstep(a3.dot(a2)/d,.93,.985)*(1-smoothstep(d,1.75,2.1))*(t===crate?.8:1);if(c>best){best=c;far=t===crate?NEAR.crate:NEAR.look;over.copy(a1)}}
  return far
 }
 const looked=[crate,ring,base,...cups.map(c=>c.t)],packed0=t=>{for(let h=t.peg?.seat?.host;h;h=h.thing.peg?.seat?.host)if(h.thing===crate)return true;return false}
 // It starts softly, and it comes to rest, or fine grass and stone would swim
 // long after the head seems to stand still.
 const pull=new Float64Array(4)
 function neck(i,x,to,w,dt){const d=x-to,m=(pull[i]+w*d)*dt,e=exp(-w*dt);pull[i]=(pull[i]-w*m)*e;return to+(d+m)*e}
 function bend(dt){
  let near=still||hands.active===false||walk.seat?0:focus();if(near===-1)return
  if(near&&!act.kind){rest+=dt;if(rest<.6)near=0}else if(!near)rest=0
  const l=walk.lean,want=near?1:0,k=want?(act.kind?5.5:4):walk.moving?6.5:4.5;lookK=neck(3,lookK,want,k,dt);if(lookK<.002&&!want)lookK=0
  if(l){
   // What the eye rests on stays in its place in the picture while the head moves.
   const hold=near?over:hands.hover?.distance<2.6?hands.hover.point:null,x0=l.x,y0=l.y,z0=l.z
   if(near){toward.set(over.x-walk.data.x,over.y-walk.eye,over.z-walk.data.z);const d=toward.length();toward.multiplyScalar(d>near?min(.85,d-near)/d:0)}else toward.set(0,0,0)
   l.x=neck(0,l.x,toward.x,k,dt);l.y=neck(1,l.y,toward.y,k,dt);l.z=neck(2,l.z,toward.z,k,dt);if(!want&&abs(l.x)+abs(l.y)+abs(l.z)<.0005){l.x=l.y=l.z=0;pull.fill(0)}
   if(hold){const bx=hold.x-walk.data.x,by=hold.y-walk.eye,bz=hold.z-walk.data.z,p0=Math.atan2(by-y0,hypot(bx-x0,bz-z0)),p1=Math.atan2(by-l.y,hypot(bx-l.x,bz-l.z)),w0=atan2(-(bx-x0),-(bz-z0)),w1=atan2(-(bx-l.x),-(bz-l.z)),w=atan2(sin(w1-w0),cos(w1-w0));if(abs(w)<.3)walk.aim(-w,-(p1-p0))}
  }
  // The view closes round the thing in the same way.
  const from=camera.zoom,tall=Math.tan(camera.fov*PI/360),z=lerp(1,max(1,tall/Math.tan(.40)),lookK);if(abs(z-from)<1e-4)return
  if(near){a1.copy(over).project(camera);pin.x=clamp(a1.x,-.9,.9)/1;pin.y=clamp(a1.y,-.9,.9)}
  walk.aim(turnOf(pin.x*tall*camera.aspect,z,from),turnOf(pin.y*tall,from,z));camera.zoom=z;camera.updateProjectionMatrix();camera.rotation.set(walk.data.pitch,walk.data.yaw,0);camera.updateMatrixWorld()
 }
 // How far to turn so that what is at t beside the middle stays there.
 const pin={x:0,y:0},turnOf=(t,a,b)=>Math.atan(t/b)-Math.atan(t/a)
 // For the tests, and for whoever wants to know how the coffee is.
 crate.report=()=>({ring:{...F},pot:{...P},jug:{...J},cups:cups.map(({ml,warm,strong,drunk,mark})=>({ml,warm,strong,drunk,mark})),canister:K.ml,tin:O.left,spoon:S.load,matches:M.left,burning:M.burn,act:act.kind,look:lookK,drunk:cheer})
 // What stands on the thing in the hand is in the hand too, and no finger that
 // points past it at the bench shall meet it. On a telephone it often would.
 // riders.js knows this for the pot on the ring, but not for the jug on the pot.
 const GONE=groups(['held'],[]),kit=[ring,base,top,...cups.map(c=>c.t),box,scoop,fires,jerry,board],inHand=t=>{for(let h=t.peg?.seat?.host;h;h=h.thing.peg?.seat?.host)if(h.thing.held)return true;return false}
 // Whoever presses on the pot once more while the spoon is still over it wants
 // another spoon, and not to lay it away. It comes when this one is done.
 for(const t of kit)if(t!==board){const own=t.prefers;t.prefers=hit=>{const to=hit?.thing;if(act.kind&&act.t===t&&to&&to!==t&&to!==board&&kit.includes(to)){again=to;return true}return own?own(hit):false}}
 function ghosts(){for(const t of kit){const g=inHand(t);if(g===!!t.ghost)continue;t.ghost=t.riding=g;if(g)for(const c of t.colliders||[])c.setCollisionGroups(GONE);else if(t.peg?.seat)t.muted=null}}
 const unasked=journey?.wait?.('gold.cup',()=>cheer);if(typeof unasked==='function')undo.push(unasked)
 const brought=game.daily?.on?.('returned',()=>{O.left=BREW.tin;save(box)});if(typeof brought==='function')undo.push(brought)
 return {
  tick(dt){
   time+=dt;frames++;if(frames===5)for(const m of mesh)m.frustumCulled=true
   for(const f of rules)f()
   // Nine kilograms before the belly make for a slow walk down.
   if(hauls!==!!crate.held){hauls=!!crate.held;game.haul=hauls?.56:1}
   // The jug rides on the pot, also in the air, and the steam comes from where it is.
   ghosts();hand(dt);ride.ride(onRing.seat,false);ride.ride(onPot.seat,false);brewing(dt);flames(dt);faces(dt);airs(dt);bend(dt)
  },
  refresh(){},
  dispose(){
   for(const f of undo)f();roar.stop();brew.stop();end.stop();pours.stop();glow?.free();camera.zoom=1;camera.updateProjectionMatrix();if(walk.lean)walk.lean.x=walk.lean.y=walk.lean.z=0
   for(const t of [scoop,fires,box,...cups.map(c=>c.t),top,base,ring,jerry,board,crate])if(hands.get(t.id)===t)hands.remove(t.id,true)
   for(const id of ['crate gas ring','crate moka base','crate moka jug','board coffee cup 1','crate coffee cup 2','board coffee tin','spoon on the tin','board matches','crate canister','pot on the ring','jug on the pot','crate board']){const i=hands.pegs.findIndex(p=>p.id==='seat '+id);if(i>=0)hands.pegs.splice(i,1)}
   for(const k of named)game.name?.(k,null);stick.removeFromParent();for(const m of [fog.mesh,stream.mesh,bits.mesh,spark.mesh,fire.mesh]){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
   for(const m of [...own,...runs,inside,...cups.flatMap(c=>[c.line,c.face.mesh]),pool.mesh,inJug.mesh])m.geometry?.dispose();closeCrate();freeFilm()
  }
 }
}
