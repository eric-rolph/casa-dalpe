import * as T from 'three'
import {ground,pastureAt,snowAt} from './landscape.js'
import {V} from './wildModels.js'
import {slope} from './touchTrail.js'
import {tone,breath,recordedBrook} from './sound.js'

// What the brook, its pool and the rain puddles do with anything that meets them.
const {sin,cos,min,max,abs,PI,hypot,random}=Math,{clamp,lerp}=T.MathUtils,UP=V(0,1,0)
const rand=(a,b)=>a+random()*(b-a)
const light=new Set(['wood','bark','paper','bread','fruit','wicker','cloth','wool','wax'])

export function waterside(wild){
 const {game,hands,world,sound,water}=wild,near=p=>hands.near(p),pan=p=>hands.pan(p)
 const frozen=()=>world.sky().index===1&&world.sky().snow>.38
 // Any mug or pail can be dipped along its whole length.
 for(let i=2;i<water.line.length;i+=9){const o=water.line[i];world.pools.push({at:V(o.x,o.y,o.z),r:o.half+.06,y:()=>o.y+.012,dipped:()=>water.ring(o.x,o.z,.4)})}
 world.pools.push({at:V(water.pool.x,water.level,water.pool.z),r:.8,y:()=>frozen()?null:water.level,dipped:()=>water.ring(water.pool.x,water.pool.z,.6)})

 // Large stones go in with a plunge, pebbles with a plip.
 function splash(p,y,power,size){
  const at=V(p.x,y+.004,p.z),k=near(at),q=pan(at),big=clamp(size/.22,.12,1)
  water.ring(p.x,p.z,min(1.4,.25+power*big*.5))
  world.emit('drop',{at,n:min(34,3+power*big*11|0),dir:UP,speed:.5+min(2.6,power*.62)*(.5+big*.6),spread:.42,floor:y-.03,size:.7+big*.7})
  const hz=lerp(1150,210,Math.sqrt(big))*rand(.9,1.1)
  tone(hz,.11*k*min(1,power*.5),.09+.1*big,.012,hz*1.9,q,.004);tone(hz*.62,.06*k*big,.15,.03,hz*1.15,q,.01);breath(lerp(3400,900,big),.16*k*min(1,power*.45),.09+.16*big,0,.6,q)
  if(power*big>.8)sound('water',.34*k*min(1,power*big*.6),{pan:q})
  wild.startle?.(at,min(1,power*big*.45))
 }
 wild.splash=splash
 const flat=V()
 function meets(t,dt){
  const b=t.body;if(!b||t.carried||t.travel||t.peg)return
  const p=t.root.position,w=water.at(p.x,p.z),low=p.y+(t.box?min(t.box.min.y,0):0),half=t.box?(t.box.max.y-t.box.min.y)*.5:.03
  if(!w||low>w.y+.02){if(t.inWater&&!w)t.inWater=false;if(low>(w?.y??-99)+.05)t.inWater=false;const v=b.linvel();if(!t.flown){t.flown=V();t.flew=V()}t.flown.copy(v);t.flew.copy(p);return}
  let v=b.linvel()
  // The water is shallow and a throw is quick: go by how it came down, not by the bounce off the bed.
  if(!t.inWater&&t.flown&&t.flown.lengthSq()>v.x*v.x+v.y*v.y+v.z*v.z&&t.flew.distanceToSquared(p)<1.2)v=t.flown
  const run=hypot(v.x,v.z)
  if(w.pool&&frozen()&&hypot(p.x-water.pool.x,p.z-water.pool.z)<.8){ // the ice bears a pebble, and it sings
   if(!t.inWater&&v.y<-.3){t.inWater=true;const f=rand(620,900);tone(f,.09*near(p),.5,0,f*.42,pan(p),.002);tone(f*2.4,.05*near(p),.35,.02,f*.8,pan(p));b.setLinvel({x:v.x*.9,y:abs(v.y)*.3,z:v.z*.9},true)}
   else if(v.y<0&&low<w.y+.01){const k=Math.exp(-dt*1.6);b.setLinvel({x:v.x*k,y:0,z:v.z*k},true)}
   if(low<w.y)b.setTranslation({x:p.x,y:w.y+.004-(low-p.y),z:p.z},true)
   t.borne=hands.time;t.lull=run<.03&&low<w.y+.01?(t.lull||0)+dt:0;if(t.lull>.9){t.lull=0;hands.physics.doze([t])}return
  }
  if(!t.inWater){
   t.inWater=true;const speed=hypot(v.x,v.y,v.z)
   if(speed>.25)splash(p,w.y,speed*(t.held?.6:1),t.size)
   // Thrown low and flat, a thin stone leaves the water again.
   if(t.skims&&!t.held&&run>2.3&&-v.y<run*1.45&&(t.hops||0)<9){t.hops=(t.hops||0)+1;t.inWater=false;b.setTranslation({x:lerp(t.flew?.x??p.x,p.x,.6),y:w.y+.03-(low-p.y),z:lerp(t.flew?.z??p.z,p.z,.6)},true);const keep=-v.y>run*.6?.55:.8;b.setLinvel({x:v.x*keep,y:min(1.25,max(.7,-v.y*.34)),z:v.z*keep},true);t.last?.set(0,0,0);setTimeout(()=>{t.hops=0},4000);return}
   if(!w.pool){const X=p.x+rand(-.2,.2),Z=p.z+.3;world.mark('wet',V(X,pastureAt(X,Z)+snowAt(X,Z)+.01,Z),slope(X,Z,.08),.09)}
  }
  if(!t.held&&(t.floats||light.has(t.material)&&!t.vessel&&t.mass<2.5)){
   const sink=half*(t.material==='fruit'?1.35:t.material==='paper'?.25:.9),goal=w.y-(low-p.y)-sink+.006*sin(hands.time*2.3+p.x*9),k=Math.exp(-dt*5)
   if(goal>p.y-.03||w.depth>sink){const swirl=w.pool&&w.depth>.03?{x:-(p.z-water.pool.z)*.09,z:(p.x-water.pool.x)*.09}:{x:0,z:0},air=world.wind(p)
    b.setLinvel({x:v.x*k+(w.fx+swirl.x+air.x*.02)*(1-k),y:clamp((goal-p.y)*7,-.8,.8),z:v.z*k+(w.fz+swirl.z+air.z*.02)*(1-k)},true)
    const a=b.angvel();b.setAngvel({x:a.x*k,y:a.y*k+(w.pool?.12:.5*sin(p.x*7))*(1-k),z:a.z*k},true)
    t.afloat=t.borne=hands.time;if(random()<dt*.5)water.ring(p.x,p.z,.12)}
  }else{const k=Math.exp(-dt*(t.held?1:4.2));b.setLinvel({x:v.x*k+w.fx*(1-k)*.12,y:max(v.y*Math.exp(-dt*6),-.6),z:v.z*k+w.fz*(1-k)*.12},false)}
 }

 // ── Hands and boots ──
 wild.scoop=()=>{const p=wild.found.p,w=water.at(p.x,p.z);if(!w)return
  if(frozen()&&w.pool)return ice(p)
  sound('water',.2,{pan:pan(p)});water.ring(p.x,p.z,.5);setTimeout(()=>{sound('sip',.42);const e=hands.camera.position,d=hands.camera.getWorldDirection(V());world.emit('drop',{at:e.clone().addScaledVector(d,.34).add(V(0,-.2,0)),n:9,speed:.3,spread:.8,size:.8,floor:w.y})},260)}
 wild.dabble=p=>{const w=water.at(p.x,p.z);if(!w)return;if(frozen()&&w.pool)return ice(p);splash(p,w.y,1.1,.07);sound('water',.16,{pan:pan(p)})}
 let taps=0
 const ice=p=>{const f=rand(260,340);tone(f*2,.1,.3,0,f,pan(p));tone(f*5.1,.05,.12,0,f*3,pan(p));if(++taps%4===0){for(let i=0;i<5;i++)tone(rand(1200,3200),.03,rand(.05,.2),i*rand(.02,.08),rand(500,900),pan(p));world.mark('chalk',V(p.x,water.level+.012,p.z),UP,.05,0xe8f2f7).life=60}}
 let stride=0,voice=null,poll=0,gurgle=0
 world.rules.push((dt,t,on)=>{
  const {x,z,vx,vz}=hands.walk.data,pace=hypot(vx,vz),far=hypot(x+23,z-10)
  if(far<16)for(const o of hands.physics?.awake||[])meets(o,dt)
  // A thing left to float keeps moving while somebody is there to see it.
  if(far<11&&(poll+=dt)>.3){poll=0;for(const o of hands.things)if(o.kind==='loose'&&o.shown&&o.afloat&&!o.held&&t-o.afloat>.2&&t-o.afloat<60&&o.body){const w=water.at(o.root.position.x,o.root.position.z);if(w&&o.root.position.y<w.y+.1){o.body.wakeUp();hands.physics.awake.add(o)}else o.afloat=0}}
  const w=!hands.walk.data.location&&water.at(x,z)
  if(on&&w&&pace>.35&&w.depth>.006&&!(frozen()&&w.pool)){if((stride-=dt*pace)<0){stride=.55;const side=random()<.5?-.09:.09,f=hands.walk.data.yaw,p=V(x+cos(f)*side,0,z-sin(f)*side);splash(p,w.y,.8+pace*.35,.1);wild.wetBoots=t}}
  else if(pace>.4&&wild.wetBoots&&t-wild.wetBoots<9&&(stride-=dt*pace)<0){stride=.62;const side=(wild.foot=-(wild.foot||1))*.08,f=hands.walk.data.yaw,X=x+cos(f)*side,Z=z-sin(f)*side;if(!hands.walk.data.location)world.mark('wet',V(X,pastureAt(X,Z)+snowAt(X,Z)+.008,Z),slope(X,Z,.06),.055)}
  // ── Its voice ──
  if(far>18||!on){return}
  let d=99,bx=0,bz=0;for(let i=0;i<water.line.length;i+=6){const o=water.line[i],q=hypot(o.x-x,o.z-z)-o.fall*.6;if(q<d){d=q;bx=o.x;bz=o.z}}
  voice??=recordedBrook()||null
  const at=flat.set(bx,ground(bx,bz),bz),still=frozen(),level=.1/(1+max(0,d-.6)**1.7*.22)*(still?.38:1)*clamp((18-far)/3,0,1)*(world.sky().rain?1.25:1)
  voice?.set(level,pan(at)*.8,still?.86:.98+.05*sin(t*.31),still?2600:max(2200,9500-d*640),.24)
  if((gurgle-=dt)<0&&d<6){gurgle=rand(.12,.5);const f=rand(340,920);tone(f,.012/(1+d*d*.2)*(still?.5:1),rand(.03,.08),0,f*rand(1.2,1.7),pan(at))}
 })
}
