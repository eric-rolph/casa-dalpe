// node tests/dayWalk.mjs      the walker of the new entry, by its owner
// node tests/dayWalk.mjs all  the same with ten thousand walks at random and all sixty places at three frame rates
// Nothing is drawn. The walker is moved as a hand moves it, by the stick, by
// keys and by a thumb, and looked at after every picture.
import {T,site,found,world,check,done,go,openDoors} from './stub/day.mjs'
import * as places from '../src/places.js'
import {PERSON,CAT,surfaces,rub} from '../src/surfaces.js'
import {climb,PACE} from '../src/day/walk.js'
const all=process.argv[2]==='all',{abs,atan2,cos,hypot,max,min,round,sin,PI}=Math,F=found.faggio,S=found.sole
const w=world(null,{box:null}),{walk,camera}=w,d=walk.data,{ways}=walk,at=(x,y,z,up)=>({x,y:ways.stand(x,y,z,up).y,z}),spot=n=>places.place(n)
openDoors(w)
const n2=v=>(+v).toFixed(2),here=()=>`${n2(d.x)} ${n2(d.y)} ${n2(d.z)}`
let dice=20261223;const chance=()=>{dice=Math.imul(dice^dice>>>15,2246822519)+1013904223|0;return ((dice^dice>>>13)>>>0)/4294967296}

// ── The eye, looked at after every picture ───────────────────────────
// It moves evenly when two pictures in a row show the same way up or down. What
// is left over between them is a jump.
const eye={jump:0,at:'',step:0,close:Infinity,under:'',low:9,least:9,most:0,seen:0,out:0,far:0,wrong:[],last:NaN,v:NaN}
const fresh=()=>{eye.last=eye.v=NaN},clear=()=>{Object.assign(eye,{jump:0,at:'',step:0,close:Infinity,under:'',low:9,least:9,most:0,seen:0,out:0,far:0,wrong:[]});fresh()}
const say=what=>{if(eye.wrong.length<5)eye.wrong.push(what+' at '+here())}
let walls=ways.walls,now=0,bent=-9,rim=[0,-9],wild=false;const tick=w.tick;w.tick=dt=>{now+=dt;tick(dt)}
// In the open the eye is between 1.45 and 1.85 m over the feet, at any pace. Two
// things excuse it. One is a low beam near by or bent knees, and the second it
// takes to get up again. The other is an edge so high that the feet, which take
// it at once, leave a quarter of a metre between before and after: 60 cm at the
// terrace and 44 at the bench. There the eye may be off by half of the edge, also
// for half a second after one has come along it. Walks at random (`wild`) turn on
// the spot upon such edges, so there it is counted how often and by how much the
// eye is farther off than that.
const round8=(r,f)=>{for(let a=0;a<8;a++)f(d.x+r*sin(a*PI/4),d.z+r*cos(a*PI/4),a)}
const beam=()=>{let low=ways.lid(d.x,d.y,d.z)<d.y+1.95;for(const r of [.45,.9])round8(r,(x,z)=>low||=ways.lid(x,d.y,z)<d.y+1.95);return low}
const ledge=()=>{let h=0;const y=Array(8).fill(d.y);for(let r=.1;r<1.1;r+=.1)round8(r,(x,z,a)=>{const e=ways.stand(x,y[a],z,.8).y,j=abs(e-y[a]);if(j>.3&&j<.8)h=max(h,min(j,.61));y[a]=e});return h}
function height(){
 const e=walk.eye-d.y;if(walk.keys.has('KeyC'))bent=now+.6;if(d.room||walk.seat)return
 if(e<1.45&&(beam()||now-bent<1.2)){if(bent<now&&beam())bent=now;return}
 eye.seen++;if(e<1.45||e>1.85){let h=ledge();if(h)rim=[h,now];else if(now-rim[1]<.6)h=rim[0];const off=max(e-1.85,1.45-e,0),more=h?max(0,min(off,abs(e-1.635)-h/2-.04)):off;if(!more)return;eye.out++;eye.far=max(eye.far,more);if(!wild||more>.05)say(`the eye is ${n2(e)} over the feet`)}
 eye.least=min(eye.least,e);eye.most=max(eye.most,e)
}
function watch(){
 height()
 const {x,y,z}=camera.position
 if(!(y===y&&x===x&&z===z)){say('no number');return}
 if(eye.last===eye.last){const v=y-eye.last;eye.step=max(eye.step,abs(v));if(eye.v===eye.v&&abs(v-eye.v)>eye.jump){eye.jump=abs(v-eye.v);eye.at=here()}eye.v=v}eye.last=y
 // The picture begins 5 cm before the eye, in its corners 8 cm. Nothing may come
 // nearer than that.
 for(const b of walls)if(y>b.low-.05&&y<b.high+.05&&x>b.box[0]-.08&&x<b.box[2]+.08&&z>b.box[1]-.08&&z<b.box[3]+.08)say('the eye is in a wall')
 const over=ways.lid(d.x,d.y,d.z)-y;if(over<eye.close){eye.close=over;eye.under=here()}
 const high=y-ways.stand(x,d.y,z).y;eye.low=min(eye.low,high);if(high<.5)say('the eye is at the ground')
 if(abs(ways.stand(d.x,d.y,d.z,.001).y-d.y)>1e-6)say('the feet are not on anything')
}
const fault=(fps)=>[...eye.wrong,...eye.jump>PULLED(fps)?[`at ${fps} pictures the eye jumps ${(1000*eye.jump).toFixed(1)} mm at ${eye.at}`]:[],...eye.close<.06?[`the eye comes within ${n2(eye.close)} of a beam at ${eye.under}`]:[]]
// What an even pull may change between two pictures: 3.8 mm at 30, .95 at 60,
// .17 at 144.
const PULLED=fps=>3.4/fps/fps
const told=fps=>`${fps}: ${(1000*eye.jump).toFixed(1)} of ${(1000*eye.step).toFixed(0)} mm`
const pressed=(...k)=>{walk.keys.clear();for(const c of k)walk.keys.add(c)}

// ── A hand on the stick that follows a way ───────────────────────────
const way=(a,b,near=.3)=>{const s=ways.seek({...a},b,PERSON,near);while(!s.work(50));return s.path}
function follow(line,fps){
 const dt=1/fps;let i=1,t=0
 while(i<line.length){
  const p=line[i],dx=p.x-d.x,dz=p.z-d.z,far=hypot(dx,dz),last=i===line.length-1
  if(far<(last?.12:.2)&&abs(p.y-d.y)<.45){i++;continue}
  d.yaw=atan2(-dx,-dz);walk.joy.y=-min(1,last?max(.25,far/.6):max(.4,far/.5));w.tick(dt);watch();t+=dt
  if(t>150)return `stuck at ${here()} on the way to ${n2(p.x)} ${n2(p.y)} ${n2(p.z)}`
 }
 walk.joy.y=0;for(let k=0;k<fps*.7;k++){w.tick(dt);watch();t+=dt}
 follow.time=t;return ''
}
{
 const wrong=[],look=()=>camera.getWorldDirection(new T.Vector3());w.resize(390,844);w.tick(0)
 if(abs(camera.position.y-site.standing(d.x,d.y,d.z).y-1.635)>1e-9)wrong.push('the eye is not 1.635 m above the ground')
 for(const home of ['faggio','sole']){const [a,b,p,q]=found[home].box,v=new T.Vector3((a+p)/2,.5,(b+q)/2).project(camera);if(abs(v.x)>.95||abs(v.y)>.95||v.z>1)wrong.push(home+' is not in the first picture of a phone')}
 const v=look(),yaw=d.yaw,feet=here();walk.aim(.5,.2);go(w,.1);const u=look()
 if(abs(d.yaw-(yaw-.5))>1e-9||v.angleTo(u)<.3)wrong.push('the view does not turn');if(here()!==feet)wrong.push('the feet move')
 walk.aim(0,9);if(d.pitch<-1.35)wrong.push('one looks through between the legs')
 const was=d.yaw;walk.keys.add('ArrowLeft');go(w,.5);walk.stop();if(!(d.yaw>was+.5))wrong.push('the arrow keys do not turn the view')
 const now=d.yaw;go(w,.5);if(d.yaw!==now)wrong.push('the head turns on after the key')
 check('a head that looks round',wrong)
}

// ── Sixty places ─────────────────────────────────────────────────────
// All named ones, the corners of the path and the brook, the seven thresholds,
// two corners of each of the six rooms, and round the houses.
const doors={'F.pass.door':[-2.98,-3.75],'F.pass.stable':[-2.98,-5.95],'S.pass.door':[.27,-1.55],'S.pass.stable-1':[.27,-4.45],'S.pass.stable-2':[.27,-7.15],'S.field.door':[4.23,-3.65],'S.in.door':[1.15,-5.42]}
const sixty=[...Object.keys(places.spots).map(n=>[n,spot(n)]),...[[-18,11.6],[-18,-33.6]].map((p,i)=>['brook '+i,at(p[0],99,p[1])]),...places.path.filter((p,i)=>[2,4,5,7,8,9,12].includes(i)).map((p,i)=>['path '+i,at(p[0],99,p[1])]),
 ...Object.entries(doors).map(([id,[x,z]])=>[id,at(x,({...F.open,...S.open,...S.cross.open})[id].sill,z,.01)]),
 ...[['F',F],['S',S]].flatMap(([k,c])=>Object.entries(c.rooms).flatMap(([n,{box:[a,b,p,q],level}])=>[[a+.4,b+.4],[p-.4,q-.4]].map(([x,z],i)=>[k+'.'+n+' '+'ab'[i],at(x,c.floors[level],z,.01)]))),
 ...[[-5,-1.4],[-8.6,-5],[2,-10],[5.4,-6]].map(([x,z],i)=>['round '+i,at(x,99,z)])]
// Beside these one stands, and not in the middle of them.
const THERE={bench:.8,tub:.8,deadTap:.55}
const car=spot('car'),slices=[]
{
 const wrong=[],say=[],rates=all?[60,30,144]:[60];if(sixty.length!==60)wrong.push(sixty.length+' places')
 for(const fps of rates){
  clear();let times=[],feet=0
  for(const [name,to] of sixty){
   walk.place(car.x,car.z,0,0,car.y);fresh();const near=THERE[name]||.3
   const s=ways.seek(car,to,PERSON,near);for(;;){const t=performance.now(),r=s.work(1);slices.push(performance.now()-t);if(r)break}
   let bad=s.path?follow(s.path,fps):'no way';if(!bad&&hypot(d.x-to.x,d.z-to.z)>near+.13||!bad&&abs(d.y-to.y)>.46)bad='ends at '+here()
   if(bad){wrong.push(name+': '+bad);continue}
   times.push([follow.time,name]);const back=way(d,car);bad=back?follow(back,fps):'no way';if(!bad&&hypot(d.x-car.x,d.z-car.z)>.5)bad='ends at '+here()
   if(bad)wrong.push(name+' and back: '+bad)
  }
  wrong.push(...fault(fps));say.push(told(fps));times.sort((a,b)=>b[0]-a[0]);if(fps===60)say.unshift(`the farthest is ${times[0][1]}, ${times[0][0].toFixed(0)} s. Unevenness of the eye and the most it moves in one picture, at a rate of`)
 }
 check('sixty places on both levels, from the car and back on foot',wrong,say.join(', '))
}
{
 // All doors in one round at three rates, and once as fast as one can.
 const wrong=[],say=[],head=at(-.8,99,1.2)
 for(const [fps,run] of [[30,0],[60,0],[144,0],[30,1],[60,1]]){
  clear();walk.place(head.x,head.z,0,0,head.y);if(run)walk.keys.add('ShiftLeft')
  for(const n of ['faggioUp','F.pass.stable','faggioDown','soleLow','soleDeep','terrace','soleView','soleHill','S.field.door','cornerFaggio']){
   const to=sixty.find(e=>e[0]===n)[1],line=way(d,to),bad=line?follow(line,fps):'no way';if(bad){wrong.push(n+': '+bad);break}
  }
  walk.stop();wrong.push(...fault(fps));say.push(told(fps)+(run?' running':''))
 }
 check('the eye goes evenly through every door',wrong,say.join(', '))
}

// ── The eye over the feet, however fast ──────────────────────────────
{
 // Ten seconds straight down the steep meadow and up again, and past the houses.
 const wrong=[],say=[],least=[9,9],most=[0,0]
 for(const fps of [30,60,144])for(const run of [0,1]){
  clear();const go=(keys,s)=>{pressed(...keys,...run?['ShiftLeft']:[]);for(let i=0;i<s*fps;i++){w.tick(1/fps);watch()}}
  for(const [x,z,yaw] of [[18,-14,0],[10,12,0],[10,30,0],[18,-33,PI],[-14,-14,0],[-19,8,0],[-24,0,-PI/2]]){walk.place(x,z,yaw,0,99);fresh();go(['KeyW'],10);go([],1)}
  // From the round tub to the second stone, and there one stops.
  const a=spot('tub'),b=spot('secondStone');walk.place(a.x,a.z,atan2(a.x-b.x,a.z-b.z),0,a.y);fresh();for(let i=0;i<30&&hypot(d.x-b.x,d.z-b.z)>.5;i++)go(['KeyW'],.1);go([],1)
  // The path the whole way down.
  const line=places.path;walk.place(line[0][0],line[0][1],0,0,99);fresh();let t=0
  for(const [x,z] of line.slice(1))while(hypot(x-d.x,z-d.z)>.4&&t<90){d.yaw=atan2(d.x-x,d.z-z);go(['KeyW'],1/fps);t+=1/fps}
  walk.stop();if(t>=90)wrong.push('nobody gets down the path');wrong.push(...fault(fps));least[run]=min(least[run],eye.least);most[run]=max(most[run],eye.most)
 }
 check('the eye stays over the feet, also running downhill',wrong,`walking ${n2(least[0])} to ${n2(most[0])} m, running ${n2(least[1])} to ${n2(most[1])}`)
}

// ── Low doors, walls and their height ────────────────────────────────
{
 const wrong=[],say=[]
 for(const [id,[x,z]] of Object.entries(doors)){
  const o=({...F.open,...S.open,...S.cross.open})[id],along=id==='S.in.door',feet=o.sill
  const from=along?at(x,feet,z+1.6):at(x+(id[0]==='F'||id==='S.field.door'?1.9:-1.05),along?0:feet+.4,z);if(id==='F.pass.door')from.x=-1.5,from.y=-.78
  const to=along?at(x,feet,z-1.6):at(x+(id[0]==='F'||id==='S.field.door'?-1.6:1.6),feet,z);clear();walk.place(from.x,from.z,0,0,from.y)
  let least=9,start=0;const line=way(from,to)||[from];const dt=1/60;let i=1,t=0
  while(i<line.length&&t<9){const p=line[i],dx=p.x-d.x,dz=p.z-d.z;if(hypot(dx,dz)<.15){i++;continue}d.yaw=atan2(-dx,-dz);walk.joy.y=-1;w.tick(dt);watch();t+=dt;const a=along?abs(d.z-z):abs(d.x-x)
   if(a<.15)least=min(least,walk.eye-feet);if(!start&&walk.eye-d.y<1.6)start=a}
  walk.stop();if(i<line.length)wrong.push(id+': nobody gets through');const h=o.size[1]
  if(least>h-.1)wrong.push(`${id}: the eye is ${n2(least)} over a sill with ${n2(h)}`);if(h<1.75&&least>h-.16)wrong.push(`${id}: no stooping`);if(h<=1.5&&!(start>.3&&start<1.2))wrong.push(`${id}: one stoops ${n2(start)} m before it`)
  say.push(`${n2(h)}: ${n2(least)}`);wrong.push(...fault(60))
 }
 walk.place(2,-3,0,0,0);go(w,.5);if(abs(walk.eye-d.y-1.635)>1e-6)wrong.push('nobody stands up again')
 check('low doors are taken with bent knees',wrong,'height and eye over the sill '+say.join(', '))
}
{
 // Every place in a doorway where a body fits lets one in and out again, on a
 // straight line, also where the grass before it lies higher than the sill. An
 // open leaf stands at its post and takes three centimetres.
 const wrong=[];let n=0
 const line=(x,z,u,v,y)=>{for(let i=1;i<=80;i++){const p=x+(u-x)*i/80,q=z+(v-z)*i/80,h=ways.pass(x+(u-x)*(i-1)/80,y,z+(v-z)*(i-1)/80,p,q);if(h!==h)return [NaN,p,q];y=h}return [y]}
 for(const [id,[x,z]] of Object.entries(doors)){
  const o=({...F.open,...S.open,...S.cross.open})[id],half=o.size[0]/2-(w.find('Door '+id)?.285:.251)
  for(let k=-half;k<=half+1e-9;k+=.02){
   const [a,b]=id==='S.in.door'?[[x+k,z+.8],[x+k,z-.8]]:[[x-.8,z+k],[x+.8,z+k]]
   for(const [p,q] of [[a,b],[b,a]]){const y=ways.stand(p[0],o.sill+.45,p[1]).y,[h,u,v]=line(...p,...q,y);n++;if(h!==h)wrong.push(`${id}, ${n2(k)} from the middle: shut at ${n2(u)} ${n2(v)}`)}
  }
 }
 // And whoever holds the key down comes in, a little to the left or to the right.
 for(let k=-.3;k<=.301;k+=.1){walk.place(-1.2,-5.95+k,PI/2,0,99);pressed('KeyW');go(w,4);walk.stop();if(d.x>-3.5)wrong.push(`into the low stable, ${n2(k)} from the middle: one stands at ${here()}`)}
 if(wrong.length>6)wrong.splice(6,99,'and more');check('each door is open over its whole width',wrong,n+' lines')
}
{
 const wrong=[],y=site.ground(8,8)
 if(w.blocked(8,y,8,.245)||w.blocked(8,8))wrong.push('the grass is blocked')
 for(const [x,y,z,want,what] of [[.27,0,-3,true,'a wall'],[.27,.02,-1.55,false,'the open door'],[2,0,-3,false,'the room'],[2,-2.35,-3,false,'the stable under it'],[.27,-2.35,-1.55,true,'the wall of the stable under the door'],[2.25,.02,-.27,true,'a filled opening'],[4.23,0,-7.45,true,'a small window'],[59.5,0,0,true,'the end of the site'],[-2.2,-2.3,-4.5,true,'the terrace from below'],[-2.2,-.78,-4.5,false,'the terrace']])if(w.blocked(x,y,z,.245)!==want)wrong.push(what+(want?' is open':' is shut'))
 if(!w.blocked(.2,-3,.245)||w.blocked(2,-3,.245))wrong.push('two numbers do not mean the upper floor')
 // Both rooms, one above the other, know who is in them.
 for(const [x,z,y,room,level] of [[2.25,-2.9,0,'S.hill',1],[2.25,-2.9,-2.35,'S.deep',0],[.7,-4.45,-2.05,'S.deep',0],[8,8,9,'',1],[-5,-5,-.75,'F.up',1],[-5,-5,-2.8,'F.down',0]]){walk.place(x,z,0,0,y);if(d.room!==room||d.location!==room||d.level!==level||abs(d.y-site.standing(x,y,z).y)>1e-9)wrong.push(`at ${x} ${y} ${z}: ${d.room||'outside'} ${d.level} ${d.y}`)}
 // Edges: down from the terrace where it is low, never where it is high.
 for(const [x,z,yaw,off] of [[-1.9,-3.4,PI,true],[-1.9,-4.9,-PI/2,false],[-1.9,-4.9,0,false]]){walk.place(x,z,yaw,0,-.78);walk.keys.add('KeyW');go(w,1.6);walk.stop();if((d.y!==-.78)!==off)wrong.push(`from the terrace ${off?'nobody comes down':'one falls'} at ${here()}`)}
 // A crate is a step, a table is not, and under a shelf one stoops.
 const box=(low,high)=>{const o=new T.Object3D();o.userData.surface='wood';w.block(9,8,10,9,null,o,y+low,y+high);return o},drop=()=>w.solids.pop()
 for(const [low,high,want] of [[-1,.3,'up'],[-1,.75,'stop'],[1.35,1.4,'stoop'],[.9,1.4,'stop']]){
  box(low,high);walk.place(9.5,7,PI,0,99);walk.keys.add('KeyW');let top=-9,small=9;for(let i=0;i<150;i++){w.tick(1/60);if(d.z>8.2&&d.z<8.8){top=max(top,d.y);small=min(small,walk.eye)}}walk.stop()
  const got=d.z<7.8?'stop':small-site.ground(9.5,8.5)<1.25?'stoop':abs(top-y-.3)<.01?'up':'nothing';if(got!==want)wrong.push(`a block from ${low} to ${high}: ${got}, not ${want}`);drop()
 }
 // Something was put over the feet. One gets out, and not through.
 walk.place(9.5,8.1,0,0,99);const o=box(-1,1.5);walk.keys.add('KeyS');go(w,1.5);if(d.z>8.6)wrong.push('one walks through a block');walk.stop();d.yaw=0;walk.keys.add('KeyW');go(w,1);if(d.z>7.6)wrong.push('one is held by a block');walk.stop();o.visible=false;if(w.blocked(9.5,y,8.5,.245))wrong.push('a hidden block is in the way');drop()
 walk.place(1.2,-3,0,0,0);if(walk.shove(-1,0)||!walk.shove(.2,0)||abs(d.x-1.4)>1e-9)wrong.push('a door cannot push one back')
 // From the slope behind the small cabin one does not walk into its roof.
 walk.place(-5,-.8,0,0,99);walk.keys.add('KeyW');go(w,3);walk.stop();if(d.z<-1.8)wrong.push('one stands in the eave at '+here())
 check('walls, floors, edges and blocks each at their own height',wrong)
}

{
 // What moves about, a person, a barrow, a cow, may come up to one. One gets out
 // of it, but never through it. And one that is a wall across everything holds.
 const wrong=[],c={x:10,z:20,r:.3},y=site.ground(10,20),round=(x,z,r)=>hypot(x-c.x,z-c.z)<c.r+r,long=(x,z,r)=>abs(x-c.x)<.9+r&&abs(z-c.z)<.25+r
 for(const [name,f,half] of [['a round one',round,.3],['a long one',long,.25]])for(const deep of [.04,.15])for(const run of [0,1]){
  c.x=10;c.z=20;walk.place(10,18.6,PI,0,99);w.obstacles.push(f);c.z=18.6+half+PERSON.radius-deep;pressed('KeyW',...run?['ShiftLeft']:[]);let near=9
  for(let i=0;i<150;i++){w.tick(1/60);near=min(near,name==='a round one'?hypot(d.x-c.x,d.z-c.z)-half:max(abs(d.x-c.x)-.9,abs(d.z-c.z)-half))}
  if(near<PERSON.radius-deep-.02)wrong.push(`${name} that came ${100*deep} cm into one is walked through, ${n2(near)} from its rim`)
  // One step back and it lets go.
  pressed();walk.place(10,18.6,PI,0,99);pressed('KeyS');go(w,1.2);if(abs(d.z-c.z)<half+PERSON.radius)wrong.push(name+' holds one');walk.stop();w.obstacles.pop()
 }
 check('what comes up to one is not walked through',wrong)
}
{
 // A doorway is closed while one stands in it, by the real store. One is beside
 // the wall then, and walks away. So is one whose save lies on that wall.
 const wrong=[],say=[]
 // The six doors that can be closed, and three openings somebody has made into
 // one.
 const more={'S.valley.hay':[2.25,-8.73,[.8,1.3],.02],'S.valley.low':[1.35,-8.73,[.9,1.55]],'S.hill.hay':[2.25,-.27,[1.1,1.62]]}
 for(const [slot,[x,z]] of Object.entries({...doors,...more})){
  if(slot==='S.in.door')continue
  const g=world(null,{box:null}),v=g.walk,e=v.data,[,,size,sill]=more[slot]||[];if(size&&g.store.deed({by:1,do:'open',slot,size,...sill&&{sill},posts:true})!==true)wrong.push(slot+' cannot be opened')
  const o=({...g.store.plan.faggio.open,...g.store.plan.sole.open})[slot]
  v.place(x,z,PI/2,0,o.sill+.05);const on=[e.x,e.y,e.z];say.push(slot);if(abs(e.y-o.sill)>.02)wrong.push(`${slot}: one does not stand on its sill but at ${n2(e.y)}`)
  if(g.store.deed({by:1,do:'close',slot})!==true)wrong.push(slot+' cannot be closed')
  for(const [how,f] of [['closed over one',()=>go(g,1.5)],['a save in the wall',()=>v.place(on[0],on[2],1,0,on[1])],['a save on the wall',()=>v.place(on[0],on[2],1,0,v.ways.stand(on[0],99,on[2]).y)]]){
   f();const s={x:e.x,y:e.y,z:e.z,yaw:e.yaw};let best=0,why=''
   if(v.ways.stand(s.x,s.y,s.z).surface==='wall'||g.blocked(s.x,s.y,s.z,.245))why='one stands in the wall'
   if(hypot(s.x-on[0],s.z-on[2])>1.5||how!=='a save on the wall'&&abs(s.y-on[1])>.65)why=`one is at ${[s.x,s.y,s.z].map(n2)} all at once`
   for(let k=0;k<8&&best<1;k++){v.place(s.x,s.z,k*PI/4,0,s.y);v.keys.add('KeyW');go(g,1.6);best=max(best,hypot(e.x-s.x,e.z-s.z));v.stop()}
   if(best<1)why+=` one gets ${n2(best)} m away`;if(why)wrong.push(`${slot}, ${how}: ${why}`)
   v.place(s.x,s.z,s.yaw,0,s.y)
  }
  g.dispose();site.follow(found)
 }
 check('a doorway is closed while one stands in it',wrong,say.join(', '))
}
{
 // A flight of twelve steps, a ramp of 38 degrees and one of 47, put on the meadow
 // for as long as this takes.
 const N=12,HIGH=N*.19,END=20+N*.27,wrong=[],say=[],lo=[9,9],hi=[0,0],y=site.ground(10,20),stair=[...Array(N)].map((_,i)=>ways.add({box:[9.5,20+i*.27,10.5,20+(i+1)*.27+(i===N-1?1.2:0)],y:y+(i+1)*.19,id:'step '+i,surface:'wood'}))
 for(const fps of [30,60,144])for(const run of [0,1]){
  clear();walk.place(10,18.6,PI,0,99);walk.keys.add('KeyW');if(run)walk.keys.add('ShiftLeft');let t=0;while(d.z<END+.5&&t<9){w.tick(1/fps);watch();t+=1/fps}walk.keys.clear();for(let i=0;i<fps;i++){w.tick(1/fps);watch()}
  const top=y+HIGH;if(abs(d.y-top)>1e-6)wrong.push(`up the stair one gets to ${n2(d.y-y)}`);if(abs(walk.eye-top-1.635)>.01)wrong.push('the eye stays behind on the stair')
  const up=t;lo[run]=min(lo[run],eye.least);hi[run]=max(hi[run],eye.most);d.yaw=0;walk.keys.add('KeyW');if(run)walk.keys.add('ShiftLeft');t=0;while(d.z>19&&t<9){w.tick(1/fps);watch();t+=1/fps}walk.stop();if(d.z>19)wrong.push('nobody comes down the stair');lo[run]=min(lo[run],eye.least);hi[run]=max(hi[run],eye.most);wrong.push(...fault(fps));say.push(told(fps));if(fps===60&&!run)say.unshift(`up in ${n2(up)} s, down in ${n2(t)}`)
 }
 // From the side it is a wall, as high as it is, and nobody walks through it.
 for(const z of [21.4,22.2,END+.5]){let inside=0;walk.place(7.5,z,-PI/2,0,99);pressed('KeyW');for(let i=0;i<240;i++){w.tick(1/60);watch();if(d.x>9.5&&d.x<10.5&&d.y<ways.stand(d.x,99,d.z).y-.01)inside++}walk.stop();if(inside||d.x>9.5)wrong.push(`through the side of the stair at ${n2(z)}, ${inside} pictures inside it`)}
 if(!ways.blocked(10,site.ground(10,END+.5),END+.5,.245))wrong.push('the inside of the stair is free')
 stair.forEach(f=>f());if(abs(ways.stand(10,99,21).y-site.ground(10,21))>1e-9)wrong.push('the stair is still there')
 // A deck one gets under: with bent knees at 1.5 m, not at all where it cuts the
 // body, and it bears whoever is on it.
 {const g=site.ground(10,21),deck=(low)=>ways.add({box:[9,20.4,11,21.6],y:g+low+.1,low:g+low,id:'deck',surface:'wood'})
  for(const [low,want] of [[2.4,'under'],[1.62,'stoop'],[.8,'stop']]){const off=deck(low);clear();walk.place(10,18.6,PI,0,99);pressed('KeyW');let small=9;for(let i=0;i<240;i++){w.tick(1/60);watch();if(d.z>20.7&&d.z<21.3)small=min(small,g+low-walk.eye)}walk.stop();const got=d.z<20.4?'stop':small<.05?'cut':walk.eye&&low<2?'stoop':'under';if(got!==want)wrong.push(`a deck ${low} m over the grass: ${got}, not ${want}`);wrong.push(...fault(60));if(want!=='stop'&&!(ways.lid(10,g,21)-g<low+.01))wrong.push('nothing hangs over one under the deck');if(want==='stoop'&&abs(ways.stand(10,99,21).y-g-low-.1)>1e-9)wrong.push('the deck bears nobody');off()}}
 // How steep a ramp may be, and that one is slower on it, as on a steep meadow.
 for(const deg of [20,38]){const k=Math.tan(deg*PI/180),off=ways.add({box:[9,20,11,28],y:(x,z)=>y+.05+(z-20)*k,id:'ramp',surface:'wood'});clear();walk.place(10,20.3,PI,0,y+.1);pressed('KeyW');for(let i=0;i<100;i++){w.tick(1/60);watch()}const v=hypot(d.vx,d.vz),want=PACE*climb(k);if(on(d)!=='ramp'||abs(v-want)>.1)wrong.push(`up a ramp of ${deg} degrees with ${n2(v)} m/s, not ${n2(want)}`);walk.stop();wrong.push(...fault(60));off()}
 function on(p){return ways.stand(p.x,p.y,p.z).id}
 for(const [deg,want] of [[38,true],[47,false]]){const k=Math.tan(deg*PI/180),off=ways.add({box:[9.5,20,10.5,24],y:(x,z)=>y+(z-20)*k,id:'ramp',surface:'wood'});let h=y,z=20;while(z<21&&h===h){h=ways.pass(10,h,z,10,z+.01);z+=.01}if((h===h)!==want)wrong.push(`a ramp of ${deg} degrees is ${want?'too steep':'walked up'}`);off()}
 say.unshift(`eye over the feet ${n2(lo[0])} to ${n2(hi[0])} m walking, ${n2(lo[1])} to ${n2(hi[1])} running`)
 check('stairs, decks and ramps',wrong,say.join(', '))
}

// ── Pace ─────────────────────────────────────────────────────────────
{
 const wrong=[],along=(x,z,yaw,s=2.5,keys=['KeyW'],y=99)=>{walk.place(x,z,yaw,0,y);keys.forEach(k=>walk.keys.add(k));go(w,s);const v=hypot(d.vx,d.vz);walk.stop();return v}
 const level=along(2.2,-1,PI/2,.9,['KeyD'],0),flat=along(1.5,-3,-PI/2,.75,['KeyW'],0),up=along(10,2,PI),down=along(10,12,0),run=along(10,12,0,2.5,['KeyW','ShiftLeft'])
 if(!(flat>1.95&&flat<PACE+.001))wrong.push('on a floor '+flat);if(!(up<1.7&&up>1.2))wrong.push('uphill '+up);if(!(down>up+.25))wrong.push('downhill '+down);if(!(run>2.7))wrong.push('running '+run)
 if(climb(0)!==1||climb(-.1)!==1||!(climb(.36)>.6&&climb(.36)<.68)||!(climb(-.7)<.7))wrong.push('climb')
 w.haul=1.2/2.16;const load=along(1.5,-3,-PI/2,1.4,['KeyW'],0);delete w.haul;if(!(load>1.05&&load<1.21))wrong.push('loaded '+load)
 // The same keys lead to the same place, however many pictures there are.
 const ends=[30,60,144].map(fps=>{walk.place(10,20,.3,0,99);for(const [k,s] of [['KeyW',2],['KeyD',1],['KeyS',1],['KeyA',1.5]]){walk.keys.clear();walk.keys.add(k);if(k==='KeyA')walk.keys.add('KeyW');go(w,s,1/fps)}walk.stop();return [d.x,d.z]});for(const e of ends)if(hypot(e[0]-ends[1][0],e[1]-ends[1][1])>.06)wrong.push('another place at another rate: '+ends.map(e=>e.map(n2)).join(' | '))
 // Under way after a step, still after half of one, and wide in a turn.
 walk.place(1,-3,-PI/2,0,0);walk.keys.add('KeyW');let t=0;while(hypot(d.vx,d.vz)<PACE*.8&&t<2){w.tick(1/120);t+=1/120}go(w,.3,1/120);const x=d.x;walk.keys.clear();go(w,.8,1/120);const stop=d.x-x;if(!(t>.12&&t<.4))wrong.push('the start takes '+t);if(!(stop>.08&&stop<.35))wrong.push('it takes '+stop+' m to stop')
 walk.place(10,20,-PI/2,0,99);walk.keys.add('KeyW');go(w,1.5);let slow=9;d.yaw=0;for(let i=0;i<60;i++){w.tick(1/60);slow=min(slow,hypot(d.vx,d.vz))}walk.stop();if(!(slow>.9&&slow<1.75))wrong.push('in a sharp turn the pace falls to '+slow)
 check('pace on the meadow',wrong,`level ${n2(flat)}, up 18 degrees ${n2(up)}, down ${n2(down)}, loaded ${n2(load)} m/s; stops within ${n2(stop)} m`)
}

// ── Sitting and lying ────────────────────────────────────────────────
{
 const wrong=[],b=spot('bench');clear()
 walk.place(2.25,1.1,0,0,99);const y=d.y;walk.keys.add('KeyW');walk.sit({...b,yaw:PI});if(!walk.seat)wrong.push('no seat');for(let i=0;i<120;i++){w.tick(1/60);walk.keys.add('KeyW');watch0()}
 function watch0(){const v=camera.position.y;if(eye.last===eye.last){const s=v-eye.last;eye.step=max(eye.step,abs(s));if(eye.v===eye.v)eye.jump=max(eye.jump,abs(s-eye.v));eye.v=s}eye.last=v}
 if(!walk.seat)wrong.push('the key that led to the seat gets one up again');if(abs(camera.position.y-b.y-.76)>.01||abs(camera.position.y-site.ground(2.25,.7)-1.2)>.06)wrong.push('sitting on the bench the eye is at '+n2(camera.position.y));if(abs(Math.cos(d.yaw)+1)>1e-6)wrong.push('one looks at the wall')
 walk.keys.clear();go(w,.2);fresh();walk.keys.add('KeyW');for(let i=0;i<40;i++){w.tick(1/60);watch0()}walk.keys.clear();for(let i=0;i<90;i++){w.tick(1/60);watch0()}if(walk.seat||abs(walk.eye-d.y-1.635)>.002||hypot(d.x-2.25,d.z-1.1)>1.2)wrong.push('getting up ends at '+here())
 for(const [how,e] of [['sit',1.2],['lie',.45]]){walk.place(1.5,-2.5,0,0,0);fresh();walk[how]({x:2.6,y:0,z:-2.5});for(let i=0;i<150;i++){w.tick(1/60);watch0()}if(!walk.seat||abs(walk.eye-e)>1e-6)wrong.push(how+': the eye is at '+walk.eye);walk.stand();for(let i=0;i<150;i++){w.tick(1/60);watch0()}if(walk.seat||abs(d.x-1.5)>.01||abs(walk.eye-1.635)>1e-3)wrong.push('getting up from '+how+' ends at '+here())}
 if(eye.jump>PULLED(60))wrong.push(`the eye jumps ${(1000*eye.jump).toFixed(1)} mm`)
 check('sitting down, lying down and getting up',wrong,told(60))
}

// ── One thumb ────────────────────────────────────────────────────────
{
 const wrong=[],was=[innerWidth,innerHeight],f=(id,x,y,pointerType='touch')=>({pointerId:id,clientX:x,clientY:y,pointerType});innerWidth=390;innerHeight=844
 walk.place(10,20,0,-1,99);if(walk.down(f(1,200,300))||walk.down(f(1,200,700,'mouse')))wrong.push('the wrong finger walks')
 if(!walk.down(f(1,200,700))||walk.down(f(2,300,700)))wrong.push('the thumb is not taken, or two are');const from=[d.x,d.z],yaw=d.yaw
 walk.move(f(1,206,640));go(w,2);const far=hypot(d.x-from[0],d.z-from[1]);if(far<2.4)wrong.push('two seconds with the thumb: '+n2(far)+' m');if(abs(d.yaw-yaw)>.02)wrong.push('a push that is a little crooked turns the head');if(!(d.pitch>-.6))wrong.push('one goes on looking at the ground')
 walk.move(f(1,280,700));const a=d.yaw;go(w,1);if(!(d.yaw<a-.7))wrong.push('pushed aside the thumb turns nothing: '+n2(d.yaw-a));if(walk.move(f(2,0,0))||walk.up(f(2,0,0)))wrong.push('another finger is taken for the thumb')
 if(!walk.up(f(1,280,700)))wrong.push('the thumb is not let go');go(w,.6);const p=[d.x,d.z,d.yaw];go(w,.5);if(hypot(d.x-p[0],d.z-p[1])>.002||d.yaw!==p[2])wrong.push('it goes on without a thumb')
 // Half a turn takes two seconds, wherever the thumb came down and to either side.
 const turns=[];for(const x0 of [12,30,60,195,330,360,378])for(const side of [-1,1])for(const up of [0,52]){walk.place(10,20,0,0,99);walk.down(f(1,x0,700));walk.move(f(1,max(1,min(389,x0+side*52)),700-up));let t=0;const a=d.yaw;while(abs(d.yaw-a)<PI&&t<12){w.tick(1/60);t+=1/60}walk.up(f(1,0,0));walk.stop();turns.push(t);if(t>2.4)wrong.push(`half a turn from x ${x0} ${side>0?'to the right':'to the left'}${up?' while walking':''} takes ${n2(t)} s`)}
 // The other way round, a slow look with half the ring is slow.
 walk.place(10,20,0,0,99);walk.down(f(1,195,700));walk.move(f(1,221,700));{const a=d.yaw;go(w,1);const v=abs(d.yaw-a);if(!(v>.1&&v<.7))wrong.push('half the ring turns one by '+n2(v))}walk.up(f(1,0,0));walk.stop()
 // The whole way down with the thumb alone, turning and pushing at once.
 walk.place(26,50,.6,0,99);walk.down(f(1,200,700));const line=way(d,spot('passageHead'));let i=1,t=0
 while(i<line.length&&t<90){const q=line[i],dx=q.x-d.x,dz=q.z-d.z;if(hypot(dx,dz)<.6){i++;continue}const e=atan2(sin(atan2(-dx,-dz)-d.yaw),cos(atan2(-dx,-dz)-d.yaw));walk.move(f(1,200-max(-90,min(90,e*150)),700-(abs(e)>1?0:52)));w.tick(1/30);t+=1/30}
 if(i<line.length)wrong.push('with one thumb one does not get down, but to '+here());walk.up(f(1,0,0));[innerWidth,innerHeight]=was
 check('one thumb on a narrow screen',wrong,`half a turn in ${n2(min(...turns))} to ${n2(max(...turns))} s, from the car to the passage in ${t.toFixed(0)} s`)
}

// ── Steps ────────────────────────────────────────────────────────────
{
 const wrong=[],heard=[],own=w.sound;w.sound=(kind,v,o)=>heard.push([kind,o.surface,o.foot,o.speed]);const say=[]
 const line=(a,b,want,least=3)=>{walk.place(a.x,a.z,0,0,a.y);heard.length=0;follow([a,b],60);const n=heard.filter(h=>h[1]===want).length;if(n<least||heard.length-n>1)wrong.push(`${want}: ${heard.map(h=>h[1]).join(' ')}`);if(heard.some((h,i)=>i&&h[2]!==heard[i-1][2]+1))wrong.push('a foot steps twice');say.push(want+' '+heard.length)}
 line(at(8,99,20),at(12,99,24),'grass');{const [a,b]=places.path.slice(5,7);line(at(a[0],99,a[1]),at(b[0],99,b[1]),'trail')};line(at(-22,99,6),at(-26,99,6),'leaves');line(at(-18,99,-5),at(-18,99,-9),'water');line(at(1,0,-4),at(3.6,0,-1),'wood');line(at(1.2,-2.35,-1.2),at(3.6,-2.35,-4),'trail');line(at(-7,-2.8,-6),at(-4,-2.8,-3.2),'stone');line(at(-1.6,-.78,-5),at(-2.4,-.78,-3.1),'stone',2)
 // Four metres on the level are four or five steps, and a threshold is one.
 walk.place(1,-4.6,0,0,0);heard.length=0;follow([at(1,0,-4.6),at(3.6,0,-1.2)],60);if(heard.length<4||heard.length>6)wrong.push(heard.length+' steps on four metres');if(heard[0][0]!=='floor')wrong.push('boards do not sound as boards')
 walk.place(-1.3,-1.6,0,0,-.5);heard.length=0;follow([at(-1.3,-.5,-1.6),at(1.8,0,-1.6)],60);if(!heard.some(h=>h[1]==='stone')||heard.at(-1)[1]!=='wood')wrong.push('over the threshold: '+heard.map(h=>h[1]))
 const m=ways.sole({surface:'turf'},-26,6,7.2);if(m!=='grass'||ways.sole({surface:'turf'},8,20,1,.1)!=='snow')wrong.push('summer and snow')
 w.sound=own;check('each step is heard on what it touches',wrong,say.join(', '))
}

// ── No place holds anybody ───────────────────────────────────────────
// Every step that can be done on a net round the houses, forwards from the
// path and then backwards. Where one gets in and not out again is a trap.
const free=(()=>{
 const X0=-10.4,Z0=-12.4,STEP=.125,NX=146,NZ=130,y=[],cell=new Map(),from=[],key=(i,j)=>j*NX+i,find=(i,j,h)=>(cell.get(key(i,j))||[]).find(n=>abs(y[n]-h)<.03)
 const open=[],add=(i,j,h)=>{let n=find(i,j,h);if(n!==undefined)return n;n=y.length;y.push(h);from.push([]);open.push([i,j,n]);const k=key(i,j);cell.has(k)?cell.get(k).push(n):cell.set(k,[n]);return n}
 const s=spot('passageHead'),start=add(round((s.x-X0)/STEP),round((s.z-Z0)/STEP),0);y[start]=ways.stand(X0+STEP*round((s.x-X0)/STEP),0,Z0+STEP*round((s.z-Z0)/STEP)).y
 for(let k=0;k<open.length;k++){const [i,j,n]=open[k],x=X0+i*STEP,z=Z0+j*STEP;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b||i+a<0||j+b<0||i+a>=NX||j+b>=NZ)continue;const h=ways.pass(x,y[n],z,x+a*STEP,z+b*STEP);if(h===h)from[add(i+a,j+b,h)].push(n)}}
 const out=new Uint8Array(y.length),line=[start];out[start]=1;for(const n of line)for(const m of from[n])if(!out[m]){out[m]=1;line.push(m)}
 const name=new Map();for(const [i,j,n] of open){const r=ways.room(X0+i*STEP,y[n],Z0+j*STEP)||'outside';name.set(r,(name.get(r)||0)+1)}
 return {count:y.length,traps:open.filter(([,,n])=>!out[n]).map(([i,j,n])=>[X0+i*STEP,y[n],Z0+j*STEP]),name,
  // Whether the walker's own place belongs to the net of all that is free.
  near(x,h,z){if(x<X0+.2||x>X0+NX*STEP-.3||z<Z0+.2||z>Z0+NZ*STEP-.3)return true;const i=round((x-X0)/STEP),j=round((z-Z0)/STEP);for(let r=0;r<4;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(const n of cell.get(key(i+a,j+b))||[])if(out[n]&&abs(y[n]-h)<.5)return true;return false}}
})()
{
 // A manger or a chest takes its own place, and that of half a person round it.
 // Count the union once, including the stove, block and wood rack. A
 // floor occupied by iron is as unavailable as one occupied by a manger.
 const fixtures=ways.fixtures.filter(v=>/^winter (stove|block|rack)$/.test(v.id))
 function stand(a,b,p,q,y){
  const boxes=w.solids.filter(s=>/^(Manger|Chest|Shelf|Rail|Old stall)/.test(s[5]?.name)&&(s[6]??-99)<y+1&&(s[7]??99)>y+.2)
  for(const f of fixtures)if(f.low<y+1&&f.y>y+PERSON.up)boxes.push(f.box)
  let n=0
  for(let x=a+.01;x<p;x+=.02)for(let z=b+.01;z<q;z+=.02)if(boxes.some(s=>hypot(max(0,s[0]-x,x-s[2]),max(0,s[1]-z,z-s[3]))<PERSON.radius))n++
  return n*.02**2
 }
 const wrong=free.traps.slice(0,4).map(p=>'no way out of '+p.map(n2).join(' '));if(free.traps.length>4)wrong.push(free.traps.length+' such places')
 for(const [k,c] of [['F',F],['S',S]])for(const [n,{box:[a,b,p,q]}] of Object.entries(c.rooms)){const got=(free.name.get(k+'.'+n)||0)*.125**2,y=c.floors[c.rooms[n].level],want=(p-a-.49)*(q-b-.49)-stand(a+.245,b+.245,p-.245,q-.245,y);if(k==='S'&&n==='low'&&(fixtures.length!==3||got<5))wrong.push('lost stove access or clear floor beside the hearth')
  if(got<want*.93)wrong.push(`${k}.${n}: of ${n2(want)} m2 one reaches ${n2(got)}`)}
 check('one gets out wherever one gets in',wrong,`${free.count} places round the houses, all six rooms to the corners`)
}
{
 const N=all?10000:900,wrong=[],began=performance.now();clear();wild=true;let seconds=0,metres=0,rooms=new Set(),worst=0;const held=[]
 // Every other time it begins at a door, where the most can go wrong.
 const list=['KeyW','KeyA','KeyS','KeyD'],start=sixty.filter(e=>e[0]!=='bench'),gate=start.filter(e=>doors[e[0]])
 for(let k=0;k<N;k++){
  if(k%3===0){const from=k%6?gate:start,[,p]=from[chance()*from.length|0];walk.place(p.x,p.z,chance()*7,0,p.y);fresh()}
  // Six seconds of somebody who does not know what the keys do.
  const fps=[30,60,60,144][k%4],long=6;let t=0,next=0,spin=0,s0=walk.stride
  while(t<long){
   if(t>=next){next=t+.2+chance()*1.4;walk.keys.clear();for(const c of list)if(chance()<(c==='KeyW'?.75:.22))walk.keys.add(c);if(chance()<.2)walk.keys.add('ShiftLeft');if(chance()<.06)walk.keys.add('KeyC');spin=chance()<.5?0:(chance()-.5)*5}
   d.yaw+=spin/fps;w.tick(1/fps);watch();t+=1/fps;worst=max(worst,eye.jump*fps*fps);eye.jump=0
  }
  fresh();seconds+=t;metres+=walk.stride-s0;rooms.add(d.room);walk.stop()
  if(!free.near(d.x,d.y,d.z)){held.push(here());continue}
  // Whoever stands there gets away: in one of eight directions half a metre in a second.
  const p=[d.x,d.y,d.z,d.yaw];let best=0
  for(let a=0;a<8&&best<.5;a++){walk.place(p[0],p[2],p[3]+a*PI/4,0,p[1]);walk.keys.add('KeyW');for(let i=0;i<30;i++)w.tick(1/30);best=max(best,hypot(d.x-p[0],d.z-p[2]));walk.stop()}
  if(best<.5)held.push(here()+' '+n2(best));walk.place(p[0],p[2],p[3],0,p[1])
 }
 if(held.length)wrong.push(held.length+' walks end where one is stuck: '+held.slice(0,5).join(' | '));wrong.push(...eye.wrong);if(eye.out>eye.seen*2e-5)wrong.push(`in ${eye.out} of ${eye.seen} pictures the eye is not at its height`);if(eye.close<.06)wrong.push(`the eye comes within ${n2(eye.close)} of a beam at ${eye.under}`);if(worst>3.4)wrong.push(`the eye is pulled with ${worst.toFixed(1)} m/s2`);if(rooms.size!==7)wrong.push('only in '+[...rooms])
 check(N+' walks at random',wrong,`${(metres/1000).toFixed(1)} km in ${(seconds/3600).toFixed(1)} h, all six rooms, eye never pulled with more than ${worst.toFixed(1)} m/s2 and never lower than ${n2(eye.low)} m, in ${eye.out} of ${eye.seen} pictures outside ${(100*eye.far).toFixed(1)} cm off its height, ${((performance.now()-began)/1000).toFixed(0)} s`)
}

// ── Finding a way ────────────────────────────────────────────────────
{
 const wrong=[],s=slices.sort((a,b)=>a-b),q=k=>s[Math.floor(k*(s.length-1))]
 // Other programs may hold one up now and then. The middle one tells.
 if(q(.5)>1.3)wrong.push(`a slice of one millisecond takes ${q(.5).toFixed(2)}`)
 const cat=(a,b,near=.25)=>{const s=ways.seek(a,b,CAT,near);while(!s.work(50));return s.path},leaps=p=>p?p.filter(q=>q.leap).length:-1
 // Through the small window, over 1.05 m of wall, where no person gets in.
 const grass=at(5.4,99,-7.45),view=at(2.2,0,-7.4,.01),in1=cat(grass,view);if(!(leaps(in1)>=2&&in1.length<9&&in1.some(p=>p.x>4&&p.x<4.6&&p.y>.5)))wrong.push('the cat does not take the window: '+JSON.stringify(in1))
 const out=cat(view,grass);if(!(leaps(out)>=2))wrong.push('and does not come back');const man=way(grass,view);if(!man||man.some(p=>p.leap)||places.length(man.map(p=>[p.x,p.z]))<8)wrong.push('a person takes the window too')
 const bench=cat(at(2.2,99,2),spot('bench'),.1);if(leaps(bench)!==1||abs(bench.at(-1).y-.36)>1e-6)wrong.push('the bench: '+JSON.stringify(bench))
 for(const [h,want] of [[1.1,true],[1.8,false]]){const o=new T.Object3D(),y=site.ground(9.5,8.5);w.block(9.2,8.2,9.8,8.8,null,o,-9,y+h);const p=cat(at(9.5,99,7),{x:9.5,y:y+h,z:8.5},.1);if(!!p!==want)wrong.push(`a stack ${h} m high: ${p?'taken':'left'}`);w.solids.pop()}
 // Nobody finds a way to where there is none, and says so.
 const none=ways.seek(car,{x:2,y:30,z:-3});let n=0;while(!none.work(1)&&n<4000)n++;if(!none.done||none.path)wrong.push('a way to nowhere')
 const two=[ways.seek(car,spot('soleLow')),ways.seek(spot('tub'),spot('faggioUp'))];while(!two.every(s=>s.done))for(const s of two)s.work(.5);if(!two.every(s=>s.path))wrong.push('two searches at once disturb each other');const o=new T.Object3D(),late=ways.seek(at(9.5,99,6),at(9.5,99,11));late.work(.01);w.block(8,8,11,9,null,o,-9,9);while(!late.work(50));if(!late.path||late.path.length<3)wrong.push('a block that was put down meanwhile is walked through');w.solids.pop();const stop=ways.seek(car,spot('tub'));stop.work(.2);stop.drop();if(!stop.done||stop.path)wrong.push('a search cannot be given up')
 check('ways for people and the cat, a millisecond at a time',wrong,`half of ${s.length} slices under ${q(.5).toFixed(2)} ms, nine of ten under ${q(.9).toFixed(2)}, the longest ${q(1).toFixed(1)}; to nowhere ${none.count} places`)
}
{
 // A leaf is shut while somebody looks for a way through that door, sooner or
 // later. The way he gets does not lead through it. Open again, it does.
 const wrong=[],o=new T.Object3D(),leaf=[4,-4.1,4.5,-3.2,null,o,-1,3],from=at(20,99,5),to={x:3,y:0,z:-3.65};w.solids.push(leaf);o.visible=false
 const through=l=>l.some((p,i)=>i&&[...Array(101)].some((_,k)=>{const q=l[i-1],x=q.x+(p.x-q.x)*k/100,z=q.z+(p.z-q.z)*k/100;return x>4&&x<4.5&&z>-4.1&&z<-3.2}))
 if(!through(way(from,to)))wrong.push('the open door is not taken');let tried=0,shut=0
 for(let k=1;k<200;k+=k<20?1:7){o.visible=false;const s=ways.seek(from,to);for(let i=0;i<k&&!s.done;i++)s.work(.05);if(s.done)break;tried++;o.visible=true;while(!s.work(50));if(s.path&&through(s.path))shut++}
 if(shut||tried<10)wrong.push(`${shut} of ${tried} ways lead through the shut door`)
 // The other way round: shut, and opened while he looks.
 o.visible=true;const s=ways.seek(from,to);s.work(.3);o.visible=false;while(!s.work(50));if(!s.path)wrong.push('no way when the door opens');w.solids.splice(w.solids.indexOf(leaf),1)
 check('a door that is shut meanwhile',wrong,tried+' searches')
}
{
 // Three hundred posts on the meadow make a search hardly longer, in work that
 // is counted by the clock against the same search on the empty site.
 const wrong=[],pairs=[['car','soleLow',PERSON],['bench','faggioDown',PERSON],['roundTent','faggioDown',CAT]],post=new T.Object3D(),many=[]
 const best=([a,b,who])=>{let m=1e9;for(let i=0;i<4;i++){const s=ways.seek(spot(a),spot(b),who),t=performance.now();while(!s.work(1e4));if(!s.path)wrong.push(`no way from ${a} to ${b}`);m=min(m,performance.now()-t)}return m}
 const empty=pairs.map(best);let seed=7;const die=()=>(seed=seed*16807%2147483647)/2147483647
 while(many.length<300){const x=die()*90-33,z=die()*94-33;if(x>-10&&x<7&&z>-12&&z<4||[...pairs.flat().filter(n=>n.at),'car'].some(n=>hypot(spot(n).x-x,spot(n).z-z)<1.2))continue;const y=site.ground(x,z);w.block(x-.12,z-.12,x+.12,z+.12,null,post,y-1,y+3);many.push(1)}
 const full=pairs.map(best);w.solids.splice(-300);pairs.forEach((p,i)=>{if(full[i]>empty[i]*2.2+4)wrong.push(`${p[0]} to ${p[1]}: ${empty[i].toFixed(0)} ms, with the posts ${full[i].toFixed(0)}`)})
 if(full[0]>300)wrong.push(`a search takes ${full[0].toFixed(0)} ms in all`)
 check('ways among three hundred posts',wrong,`${empty.map(v=>v.toFixed(0)).join(', ')} ms without and ${full.map(v=>v.toFixed(0)).join(', ')} with them`)
}
{
 // Another house: a door walled up, the roof off, a room filled with earth.
 const {apply}=await import('../src/plans.js'),wrong=[],W=deeds=>{const p=apply(found,deeds);site.follow(p);return [surfaces({},p),p]}
 const [a]=W([{n:1,day:1,by:1,do:'close',slot:'S.field.door'}]);if(!a.blocked(4.23,.02,-3.65,.245)||a.blocked(.27,.02,-1.55,.245))wrong.push('a door that is walled up')
 const s=a.seek({x:6.5,y:site.ground(6.5,-3.65),z:-3.65},{x:3,y:0,z:-3.65});while(!s.work(50));if(!s.path||places.length(s.path.map(p=>[p.x,p.z]))<9)wrong.push('nobody goes round')
 // Round and through houses that are half taken down or changed.
 const by=(day,d)=>({n:day,day,by:1,...d}),say=[],kinds={
  'a hole in the floor':[by(1,{do:'floor',room:'F.up',kind:'planks',gap:[-7.25,-6.65,-5.2,-2.75]})],
  'no roof':[by(1,{do:'strip',home:'sole'})],'no upper walls':[by(1,{do:'strip',home:'sole',slabs:'0-245'}),by(2,{do:'frame',home:'sole',kind:'ring'}),by(3,{do:'upper',face:'S.valley',kind:'boards'})],
  'smaller and wider openings':[by(1,{do:'close',slot:'S.pass.slit'}),by(2,{do:'open',slot:'S.field.door',size:[1.2,1.9],posts:true}),by(3,{do:'leaf',slot:'S.hill.hay',leaf:'pane'})]}
 for(const [name,deeds] of Object.entries(kinds)){
  const p=apply(found,deeds);site.follow(p);ways.follow(p);walls=ways.walls;clear();let least=9,fell=0
  for(let k=0;k<60;k++){
   const q=[spot('faggioUp'),spot('soleHill'),spot('soleDeep'),spot('faggioDown'),spot('terrace'),spot('passageHead')][k%6];walk.place(q.x,q.z,chance()*7,0,q.y+.1);fresh();let y=d.y
   for(let i=0,turn=0;i<300;i++){if(i%40===0){walk.keys.clear();walk.keys.add(chance()<.8?'KeyW':'KeyS');if(chance()<.4)walk.keys.add(chance()<.5?'KeyA':'KeyD');turn=(chance()-.5)*.08}d.yaw+=turn;w.tick(1/60);watch();if(y-d.y>.601)fell++;y=d.y}
   walk.stop();const e=[d.x,d.y,d.z];let best=0;for(let a=0;a<8&&best<.5;a++){walk.place(e[0],e[2],a*PI/4,0,e[1]);walk.keys.add('KeyW');for(let i=0;i<30;i++)w.tick(1/30);best=max(best,hypot(d.x-e[0],d.z-e[2]));walk.stop()}least=min(least,best)
  }
  if(fell)wrong.push(name+': one falls');if(least<.5)wrong.push(name+': one is stuck');wrong.push(...fault(60).map(v=>name+': '+v));say.push(name)
 }
 site.follow(found);ways.follow(found);walls=ways.walls;check('another house, other ways',wrong,say.join(', '))
}

// ── Things on the slope ──────────────────────────────────────────────
{
 const wrong=[],say=[];await import('../src/physicsEntry.js');const R=await globalThis.CASA_PHYSICS,{at:v,index}=site.tile(6,4,30,24,.5)
 const steep=site.lean(12,9);if(!(steep>17&&steep<23))wrong.push('that is no slope of 20 degrees: '+steep)
 const fall=(shape,mass,k,spin)=>{
  const world=new R.World({x:0,y:-9.81,z:0}),ground=world.createCollider(R.ColliderDesc.trimesh(v,index).setFriction(.82).setRestitution(.08)),y=site.ground(12,9)
  const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(12,y+.45,9).setLinearDamping(.12).setAngularDamping(k).setCcdEnabled(true).setRotation(spin)),c=world.createCollider(shape.setFriction(.6).setRestitution(.1).setMass(mass),b)
  const run=held=>{let t=0,still=0;while(t<12&&still<.5){world.step();t+=world.timestep;let on=false;world.contactPairsWith(c,o=>{if(o.handle===ground.handle)on=true});if(held&&on)rub(b,'turf',world.timestep);const l=b.linvel();still=hypot(l.x,l.y,l.z)<.02?still+world.timestep:0}const p=b.translation();return [t,hypot(p.x-12,p.z-9),still>=.5]}
  const r=run(true);world.free();return r}
 const q=(x,y,z,a)=>({x:x*sin(a/2),y:y*sin(a/2),z:z*sin(a/2),w:cos(a/2)}),on=q(0,0,1,PI/2)
 for(const [name,shape,mass,k,turn] of [['an apple',R.ColliderDesc.ball(.036),.15,.9,on],['a mug',R.ColliderDesc.cylinder(.045,.04),.3,2.6,on],['a round of wood',R.ColliderDesc.cylinder(.17,.14),9,1.3,on],['a pot lid on edge',R.ColliderDesc.cylinder(.006,.12),.4,1.3,on],['a crate',R.ColliderDesc.cuboid(.225,.14,.16),9,1.3,q(0,1,0,.4)]]){const [t,far,still]=fall(shape,mass,k,turn);if(!still||far>1.5)wrong.push(`${name}: ${still?'':'rolls on, '}${n2(far)} m in ${n2(t)} s`);say.push(`${name} ${n2(far)} m`)}
 check(`what is dropped on ${steep.toFixed(0)} degrees of grass stays there`,wrong,say.join(', '))
}
{
 // The place is kept, also one of two rooms, and the floor may change under it.
 const wrong=[];walk.place(2.25,-7,1,-.2,-2.35);const p=here();w.store.walk=d;if(w.store.walk.y!==-2.35)wrong.push('the store has another height');walk.shove(.5,0)
 if(p===here())wrong.push('no shove');w.dispose();if(w.scene.children.length!==1)wrong.push('something is left')
 check('the place is kept',wrong)
}
done('The walker holds')
