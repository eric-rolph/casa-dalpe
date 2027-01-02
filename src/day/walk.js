import * as T from 'three'
import {asked,BODY} from '../contract.js'
import {roomOf} from '../plans.js'
import {pictures,place as spot} from '../places.js'
import {ground,standing} from '../site.js'
import {surfaces,PERSON} from '../surfaces.js'
import {kitStep} from '../knock.js'
import {snowAt} from './landscape.js'

// The one who walks here: feet on the highest surface they reach, a round body
// between the walls, and an eye that is carried and never thrown. The feet
// take an edge at once. The eye is lifted and let down with no more than a
// gentle pull, so a threshold is felt and does not jump. The feet in turn go
// no faster than the eye can follow, so it stays at its height above them, also
// for one who runs down a bank or up a stair.
const {clamp}=T.MathUtils,{abs,atan2,ceil,cos,exp,hypot,max,min,pow,sign,sin,sqrt,PI}=Math,TOP=99
const EYE={stand:1.635,sit:1.2,lie:.45},CROUCH=.53
// Metres a second on level ground; how hard the eye may be moved, in m/s², and
// how fast at most it makes up for what it is behind.
export const PACE=2.16,HURRY=4.15,PULL=3.3,RISE=1.25
// How far the eye may be from its height, up or down, and how much of the pull
// is counted on for that. The rest is for doors and turns.
const FREE=.17,SURE=2.6
// The way underfoot is looked at every STEP metres, so far before and behind.
const STEP=.09,FORE=10,BACK=4,WAVE=5
const wrap=a=>atan2(sin(a),cos(a)),ease=(k,h)=>1-exp(-k*h),glided=t=>t*t*t*(t*(t*6-15)+10)
const letter=/^[FS]\.\w+$/
// The room above or below a place, for kept files that ask with two numbers.
export const indoors=(x,z)=>{const {id}=standing(x,TOP,z);return letter.test(id)?id:''}
// A steep meadow, uphill and down, as a share of the pace on the level. `g` is
// how much one rises on a metre.
export const climb=g=>g>0?1/(1+1.3*g+.6*g*g):1/(1+1.1*max(0,-g-.18))

export function make(game,plan){
 const {camera,store,solids,obstacles}=game,keys=new Set(),joy={x:0,y:0}
 const ways=surfaces({solids,obstacles},plan)
 let still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const data={x:0,y:0,z:0,yaw:0,pitch:0,level:1,room:'',vx:0,vz:0,route:null,get location(){return this.room}}
 // on: what the feet stand on. way: where the body is heading. eye: its height
 // over the site and how fast it rises.
 const on={y:0,id:'',surface:''},near={y:0,id:'',surface:''},eye={y:0,v:0,want:0,pull:0},wish={x:0,z:0}
 let seat=null,glide=null,rested=false,way=0,pace=0,goes=0,tall=EYE.stand,lean=0,held=false,edge=0,duck=0,low=0,turn=0,nod=0,side=1,against=null
 let foot=0,phase=.4,sway=0,since=1,fell=0,stride=0

 // ── Where one is ─────────────────────────────────────────────────────
 function where(){
  data.room=ways.room(data.x,data.y,data.z,data.room);const r=data.room&&roomOf(plan,data.room);data.level=r?r.level:1
 }
 // y says from which height to look for a floor. Two rooms lie one above the other.
 function put(x,z,y){
  ways.stand(x,y,z,PERSON.up,on);data.x=x;data.z=z;data.y=on.y;data.room='';where()
 }
 // Somebody may have closed the wall one stands in. Then the place beside it, on
 // the side from which one gets out into the open, and null when all is well.
 function aside(x,y,z){
  ways.stand(x,y,z,PERSON.up,near);const wall=near.surface==='wall';if(!wall&&ways.stuck(x,near.y,z)<.01)return null
  // The height one stood at counts, not the sill or the grass that is there now.
  const local=wall?1.5:4
  const p=ways.free(x,wall||y<TOP&&abs(y-near.y)>PERSON.down?y:near.y,z,false,PERSON,local);if(!p||!ways.room(p.x,p.y,p.z))return p
  const out=ways.free(x,y,z,true,PERSON,local);if(!out)return p
  const s=ways.seek(p,out);while(!s.work(20));return s.path?p:out
 }
 const look=(yaw,pitch)=>{data.yaw=yaw??data.yaw;data.pitch=clamp(pitch??data.pitch,-1.34,1.24)}
 // Where a standing eye is at rest, also under a beam.
 const upright=(x,y,z)=>min(y+EYE.stand,ways.brow(x,y,z,sin(way),cos(way),.3))
 const settle=h=>{eye.y=eye.want=h;eye.v=eye.pull=sway=lean=0;tall=EYE.stand;data.vx=data.vz=pace=goes=edge=duck=bank=0;held=false;since=1}
 // Asked without a height, it means the upper floor or the grass.
 game.blocked=(...a)=>{
  const {x,y,z,r}=asked(a);if(y!==null)return ways.blocked(x,y,z,r)
  standing(x,TOP,z,undefined,near);return near.surface==='wall'||ways.blocked(x,near.y,z,r)
 }

 // ── Going ────────────────────────────────────────────────────────────
 // A lintel is not run against: whoever is still too tall, or just rising, waits
 // for the knees.
 const fits=(x,y,z)=>{const l=ways.lid(x,y,z);return eye.y+max(0,eye.v)*eye.v/(2*PULL)<l-.07||l>=ways.lid(data.x,data.y,data.z)}
 function go(h){
  const mx=data.vx*h,mz=data.vz*h,m=hypot(mx,mz);against=null;held=false;if(m<1e-7)return
  const {x,y,z}=data;let nx=x+mx,nz=z+mz,ny=ways.pass(x,y,z,nx,nz)
  if(ny!==ny){
   // Something is there. One slides along it: along a wall first, then round
   // whatever is round, by the way that keeps most of the direction.
   against=ways.hit;let best=1e-4,u=0,v=0
   const attempt=(a,b)=>{const s=(a*mx+b*mz)/(m*m);if(s<=best)return;const t=ways.pass(x,y,z,x+a,z+b);if(t===t){best=s;ny=t;u=a;v=b}}
   attempt(mx,0);attempt(0,mz)
   for(let k=1;k<7;k++)for(let s=0;s<2;s++){const a=(s?-side:side)*k*.26,c=cos(a);attempt((mx*c-mz*sin(a))*c,(mx*sin(a)+mz*c)*c);if(u&&v)side=sign(u*-mz+v*mx)||side}
   if(ny!==ny){
    if(ways.stuck(x,y,z)>.004){
     const free=ways.free(x,y,z,false,PERSON,.35)
     if(free){const fx=free.x-x,fz=free.z-z,fd=hypot(fx,fz);if(fd>1e-4){const step=min(.015,fd);data.x+=fx/fd*step;data.z+=fz/fd*step}}
    }
    data.vx*=.5;data.vz*=.5;held=true;return
   }
   nx=x+u;nz=z+v;data.vx=u/h;data.vz=v/h
  }
  // An edge to the side of the way comes as a surprise. It is taken when the eye
  // is half way to it, and until then one waits before it for a moment. An eye
  // that is still on its way to the other side has farther to go.
  const d1=ny-y,off=abs(eye.y-ny-tall)+(eye.v*d1<0?eye.v*eye.v/(2*PULL):0);if(abs(d1)>.1&&off>max(FREE,abs(d1)/2+.03)&&off>abs(eye.y-y-tall))lean=d1
  if(lean||!fits(nx,ny,nz)){const k=exp(-h*16);data.vx*=k;data.vz*=k;return}
  const was=on.id;data.x=nx;data.z=nz;ways.stand(nx,y,nz,PERSON.up,on);data.y=on.y
  const d=hypot(nx-x,nz-z);stride+=d;since+=d
  if(on.id!==was&&abs(data.y-y)>.09){fell=max(0,y-data.y);if(since>.24)tread()}
 }
 // The way underfoot, looked at in points that stay where they are on the ground
 // while one walks over them, so nothing trembles. Four lie behind the feet and
 // ten before them. level: how high it is at a point. start: how far off that
 // height begins. jump: the edge before it.
 // hips: the middle height, which the eye follows. bank: how much that rises on
 // a metre. climbs: the same for the pace, which one edge alone does not slow.
 // ahead: the highest edge that is near.
 const level=new Float64Array(BACK+FORE+1),start=new Float64Array(BACK+FORE+1),jump=new Float64Array(BACK+FORE+1),part1=new Float64Array(BACK+FORE+1)
 let hips=0,bank=0,climbs=0,ahead=0
 function feel(ux,uz,quick){
  const o=stride%STEP;ahead=0;part1.fill(0);jump.fill(0)
  for(let s=1;s>-2;s-=2){
   // Behind one there may be a ledge one came down from.
   const up=s>0?PERSON.up:PERSON.down;let y=data.y,id=on.id,last=0,shut=false
   for(let i=s>0?1:0;s>0?i<=FORE:i>=-BACK;i+=s){
    const c=i+BACK,u=i*STEP-o;start[c]=u
    if(!shut){
     ways.stand(data.x+ux*u,y,data.z+uz*u,up,near);const d=near.y-y,name=near.id
     // One gets no farther than this. Whoever runs has to know of walls too.
     if(near.surface==='wall'||d>up+1e-6||-d>PERSON.down+1e-6||s>0&&quick&&ways.press(data.x+ux*u,near.y,data.z+uz*u,PERSON,y)>0)shut=true
     else{
      if(name!==id&&abs(d)>.05){
       // The edge lies between two points. Where, that counts for the middle.
       let p=last,q=u;for(let n=0;n<4;n++){const m=(p+q)/2;ways.stand(data.x+ux*m,y,data.z+uz*m,up,near);if(abs(near.y-y)<abs(d)/2)p=m;else q=m}
       const t=s*((i-s/2)*STEP-o-(p+q)/2)/STEP;part1[t>0?c-s:c]+=d*t;jump[c]=d;start[c]=(p+q)/2;if(s>0&&u<.6)ahead=max(ahead,abs(d))
      }
      y+=d;id=name;last=u
     }
    }
    level[c]=y
   }
  }
  hips=bank=0;let far=0
  for(let i=-BACK;i<=WAVE;i++){const c=i+BACK,a=PI*(i*STEP-o)/(WAVE*STEP),y=level[c]+part1[c];hips+=(1+cos(a))*y;bank+=sin(a)*y}
  hips/=2*WAVE;bank*=PI/(2*WAVE*WAVE*STEP)
  for(let i=1;i<=FORE;i++)far+=level[i+BACK]
  far=(far/FORE-hips)/((FORE+1)/2*STEP-o);climbs=far*bank>0?sign(bank)*min(abs(bank),abs(far)):0
 }
 // How fast one may go so that the eye comes along. It has to be near its
 // height over each point when the feet get there, and where the way stops
 // falling or rising it has to stop too. An edge higher than the eye has room
 // for is shared between before and after.
 function limit(){
  const off=eye.y-data.y-tall,to=sign(eye.v);let cap=9,free=max(FREE,abs(off)+.015)
  for(let c=BACK+1;c<level.length;c++){
   free=max(free,abs(jump[c])/2+.02);const d=level[c]+tall-eye.y,need=abs(d)-free;if(need<=0)continue
   const v=eye.v*sign(d);cap=min(cap,max(0,start[c])*SURE/(sqrt(v*v+2*SURE*need)-v))
  }
  // How steep it was so far, without the edges. Before a wall the bank ahead ends.
  let was=data.y-level[0];for(let c=0;c<=BACK;c++)was+=jump[c]
  const steep=max(bank*to,was*to/(BACK*STEP));if(steep>.05)cap=min(cap,sqrt(2*SURE*(FREE-min(.12,max(0,off*to))+max(0,(level.at(-1)-data.y)*to)))/steep)
  return max(.1,cap)
 }
 // The feet may not leave the eye behind when they start, nor run into it when
 // they stop: on a bank one is slower to start and runs out a few steps more.
 // Answers how much of a change of speed is taken.
 function hold(off,ux,uz,ax,az){
  const {x,z,vx,vz}=data,side=on.id==='ground'?(ground(x-uz*.25,z+ux*.25)-ground(x+uz*.25,z-ux*.25))*2:0
  const w=bank*(vx*ux+vz*uz)+side*(vz*ux-vx*uz),d=bank*(ax*ux+az*uz)+side*(az*ux-ax*uz);if(abs(d)<1e-7)return 1
  let rough=0;for(let c=BACK-2;c<BACK+4;c++)rough=max(rough,abs(jump[c])/2)
  const free=max(.05,FREE-rough),low=eye.v-sqrt(2*SURE*max(0,free-off)),high=eye.v+sqrt(2*SURE*max(0,free+off))
  return w+d<low?clamp((low-w)/d,0,1):w+d>high?clamp((high-w)/d,0,1):1
 }
 // While we stop for coffee the same two feet see the same path. Keep
 // the survey only for unchanged ground, direction, supports and stride.
 let stood=NaN,hereX,hereY,hereZ,along,mark,sole,headroom=Infinity,overhead=Infinity
 function step(h,dx,dy){
  // Where to, and how fast. Backwards and sideways nobody is as quick.
  const m=max(1,hypot(dx,dy)),a=dx/m*.88,b=dy/m*(dy<0?.75:1),c=cos(data.yaw),s=sin(data.yaw),tx=c*a-s*b,tz=-s*a-c*b,k=hypot(tx,tz)
  if(k>.02)way+=wrap(atan2(tx,tz)-way)*ease(14,h)
  const wx=sin(way),wz=cos(way),speed=hypot(data.vx,data.vz),load=min(1,game.haul??1),ux=speed>.15?data.vx/speed:wx,uz=speed>.15?data.vz/speed:wz
  const levelGaze=k===0&&speed===0&&abs(eye.v)<=.6
  const at=levelGaze?ways.stable(data.x,data.z):NaN
  const again=at===stood&&hereX===data.x&&hereY===data.y&&hereZ===data.z&&along===way&&mark===stride&&sole===on.id
  if(!again){
   feel(ux,uz,abs(eye.v)>.6)
   stood=at;hereX=data.x;hereY=data.y;hereZ=data.z;along=way;mark=stride;sole=on.id
  }
  // At rest the eye is over the feet themselves.
  goes+=((k>.02&&!held||speed>.5?1:0)-goes)*ease(9,h);const mid=lean?data.y+lean/2:data.y+(hips-data.y)*goes;lean=0
  // A low lintel is seen coming, and nearer when one stands still.
  if(!again){headroom=ways.brow(data.x,data.y,data.z,wx,wz,.3+.65*min(1,max(speed,k*PACE)/1.2));overhead=ways.roof}
  const brow=headroom,want=min(mid+EYE.stand-low,brow)
  edge+=(clamp((ahead-.08)/.34,0,1)-edge)*ease(12,h);duck+=(clamp((mid+EYE.stand-low-brow)/.4,0,1)-duck)*ease(12,h)
  tall=want-mid;const cap=limit(),top=min(cap,(keys.has('ShiftLeft')||keys.has('ShiftRight')?HURRY:PACE)*(game.haul??1)*min(climb(climbs),1-.45*edge)*(1-.5*duck)*(1-.45*low/CROUCH))
  pace+=(top-pace)*ease(pace?8:1e3,h)
  wish.x=tx*pace;wish.z=tz*pace
  // A body has weight. It is under way after a step, stops within half of one,
  // and in a turn it runs on a little before it follows. A load makes all of
  // that longer.
  const slow=sqrt(load),ex=speed>.05?data.vx/speed:wx,ez=speed>.05?data.vz/speed:wz,fx=wish.x-data.vx,fz=wish.z-data.vz,on1=fx*ex+fz*ez
  const f=on1*ease((on1>0?6.5:10)*slow,h),g=ease(7.5*slow,h);let ax=ex*f+(fx-ex*on1)*g,az=ez*f+(fz-ez*on1)*g
  const v=hypot(data.vx+ax,data.vz+az),less=v>cap?cap/v:1;ax=(data.vx+ax)*less-data.vx;az=(data.vz+az)*less-data.vz
  const part=want<brow&&(ax||az)?hold(eye.y-want,ux,uz,ax,az):1;data.vx+=ax*part;data.vz+=az*part
  if(k<.02&&speed<.02)data.vx=data.vz=0
  go(h)
  low+=((keys.has('KeyC')?CROUCH:0)-low)*ease(6,h)
  // The head comes up a few millimetres between two steps, which is less than one
  // sees and enough to feel that somebody walks. It never sways.
  carry(h,want+(still?0:.0045*sway*(1-cos(2*PI*phase))))
  gait(h,hypot(data.vx,data.vz),climbs)
 }
 // To a height, and there without a jolt: never faster than it can be stopped
 // again. On a slope or a stair it goes along without lagging behind, however
 // steep that is, and only what it is behind is made up for gently.
 function carry(h,want){
  const drift=clamp((want-eye.want)/h,-3,3);eye.want=want;eye.pull+=(drift-eye.pull)*ease(30,h)
  // Where the way ends, at a wall or on a floor, the eye has to end too. Under a
  // lintel after two steps it ends before the stone.
  const off=eye.y-data.y-tall,end=lean?sign(lean)*max(0,abs(lean)/2+.03-FREE):level.at(-1)-data.y,most=room=>sqrt(1.8*PULL*max(.001,room))
  const e=want-eye.y,to=clamp(eye.pull+sign(e)*min(RISE,sqrt(1.3*PULL*abs(e)),7*abs(e)),-most(FREE+off+max(0,-end)),most(min(FREE-off+max(0,end),overhead+.06-eye.y)))
  eye.v+=clamp(to-eye.v,-PULL*h,PULL*h);eye.y+=eye.v*h
 }
 // ── Steps ────────────────────────────────────────────────────────────
 function gait(h,speed,rise){
  sway+=(min(1,speed*speed/2.6)-sway)*ease(5,h)
  if(speed<.06){if(sway<.02)phase=.4;return}
  const long=(.42+.24*speed)*(1-.22*min(1,abs(rise)))*(1+.035*sin(foot*1.92))
  phase+=speed*h/long
  if(phase>=1){phase-=1;if(since>.3*long)tread()}
 }
 // The sole that comes down is beside the body and a little ahead of it.
 function tread(){
  foot++;since=0
  const o=foot%2?.09:-.09,x=data.x+cos(data.yaw)*o+sin(way)*.14,z=data.z-sin(data.yaw)*o+cos(way)*.14
  ways.stand(x,data.y,z,PERSON.up,near);const at=near.surface==='wall'||abs(near.y-data.y)>.3?on:near
  const deep=at.surface==='turf'?snowAt(x,z):0,surface=ways.sole(at,x,z,game.journey?.now.month,deep),hard=min(.3,fell*.6);fell=0
  const speed=hypot(data.vx,data.vz)
  kitStep(game.hands,foot,speed,hard)
  game.sound(surface==='wood'?'floor':surface==='snow'||surface==='leaves'?surface:'step',(foot%2?.64:.56)+.031*sin(foot*1.4)+hard,{surface,foot,wet:!!game.weather?.()?.rain,speed,depth:min(1,deep*11)})
 }

 // ── Sitting, lying, getting up ───────────────────────────────────────
 // The body goes over in one long movement, and the head may turn meanwhile.
 function shift(to,feet,yaw){
  const d=hypot(to.x-data.x,to.z-data.z),fall=abs(to.eye-eye.y)
  glide={y0:data.y,t:0,long:max(.45,d/1.1,sqrt(5.8*fall/PULL)),k:0,x:data.x,z:data.z,eye:eye.y,to,feet,yaw:yaw==null?0:wrap(yaw-data.yaw)}
 }
 function rest(to,h){
  const {x,z}=to,from=[data.x,data.z,data.y];walk.stop();data.vx=data.vz=0;ways.stand(x,to.y??TOP,z,.05,near);let floor=near.y,y=floor+(to.eye??h)
  // A raised place is the seat itself. The feet are on the floor before it.
  if(to.climbing)floor=to.y
  else if(h===EYE.sit){let under=floor;for(let a=0;a<8;a++){ways.stand(x+.6*cos(a*PI/4),floor-.2,z+.6*sin(a*PI/4),0,near);if(near.surface!=='wall'&&near.y<floor-.2&&near.y>floor-.75)under=min(under,near.y)}if(under<floor){y=floor+(to.eye?to.eye+under-floor:.76);floor=under}}
  // Who offers the seat may know better where the head is: to.head.
  y=min(to.head??y,ways.lid(x,floor,z)-.12)
  seat={...to,back:from};rested=false;shift({x,z,eye:y},floor,to.yaw)
 }
 // To the feet, at this place or beside it.
 function rise(x,y,z){const p=aside(x,y,z)||{x,y:ways.stand(x,y,z,PERSON.up,near).y,z};shift({x:p.x,z:p.z,eye:upright(p.x,p.y,p.z)},p.y)}
 function up(){
  if(!seat)return;const [x,z,y]=seat.exit||seat.back;seat=null;rise(x,y??data.y,z)
 }
 const free=()=>{if(aside(data.x,data.y,data.z))rise(data.x,data.y,data.z)}
 function over(dt){
  const g=glide,t=g.t=min(1,g.t+dt/g.long),k=glided(t);data.x=g.x+(g.to.x-g.x)*k;data.z=g.z+(g.to.z-g.z)*k;eye.y=g.eye+(g.to.eye-g.eye)*k;look(data.yaw+g.yaw*(k-g.k));g.k=k
  if(seat?.climbing)data.y=g.y0+(g.feet-g.y0)*k
  if(t<1)return
  glide=null;data.y=g.feet;settle(g.to.eye);if(seat)where();else{put(g.to.x,g.to.z,g.feet);free()}
 }

 const walk=game.walk={
  // lean: how far the head bends over something, from where it is on the neck.
  data,keys,joy,ways,wish,get steady(){return still},set steady(value){still=!!value},lean:{x:0,y:0,z:0},get stride(){return stride},get seat(){return seat},get moving(){return hypot(data.vx,data.vz)>.12},
  // Whatever stopped the body in this moment: a door may feel who leans on it.
  get against(){return against},get eye(){return eye.y},
  // How far to turn, not where to.
  aim(dx,dy){look(data.yaw-dx,data.pitch-dy)},
  place(x,z,yaw,pitch,y=TOP){walk.stop();seat=glide=null;low=0;const p=aside(x,y,z);if(p)put(p.x,p.z,p.y);else put(x,z,y);look(yaw,pitch);way=data.yaw+PI;settle(upright(data.x,data.y,data.z))},
  sit(to){rest(to,EYE.sit)},lie(to){rest(to,EYE.lie)},stand:up,
  // A door that swings in makes one step back. False when there is no room.
  shove(dx,dz){
   if(seat||glide)return false
   for(const [a,b] of [[dx,dz],[dx,0],[0,dz]]){if(!a&&!b)continue;const y=ways.pass(data.x,data.y,data.z,data.x+a,data.z+b);if(y===y&&fits(data.x+a,y,data.z+b)){const f=data.y;data.x+=a;data.z+=b;ways.stand(data.x,f,data.z,PERSON.up,on);data.y=on.y;return true}}
   return false
  },
  // Lets go of everything. The body still ends its step.
  stop(){keys.clear();joy.x=joy.y=0;wish.x=wish.z=turn=nod=0;lift()},

  // ── One thumb ───────────────────────────────────────────────────────
  // The lower part of a touch screen is for walking: wherever the thumb comes
  // down there, pushing it forward goes and pushing it aside turns. The rest
  // of the picture is drawn along to look round. The page asks these three
  // after the hands. True means that the finger is taken.
  down(e){
   if(e.pointerType!=='touch'||thumb||e.clientY<innerHeight*.62)return false
   thumb={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};show();return true
  },
  move(e){if(thumb?.id!==e.pointerId)return false;thumb.dx=e.clientX-thumb.x;thumb.dy=e.clientY-thumb.y;show();return true},
  up(e){if(thumb?.id!==e.pointerId)return false;lift();return true}
 }
 let thumb=null,ring=null;const RING=52
 function show(){
  if(!ring){
   ring=document.createElement('div');const dot=document.createElement('div');ring.append(dot)
   Object.assign(ring.style,{position:'fixed',width:'104px',height:'104px',margin:'-52px 0 0 -52px',borderRadius:'50%',border:'1px solid rgba(255,255,255,.34)',boxShadow:'0 0 0 1px rgba(0,0,0,.10)',pointerEvents:'none',transition:'opacity .18s',opacity:0})
   Object.assign(dot.style,{position:'absolute',left:'50%',top:'50%',width:'38px',height:'38px',margin:'-19px 0 0 -19px',borderRadius:'50%',background:'rgba(255,255,255,.26)'})
   document.body.append(ring)
  }
  const k=min(1,RING/(hypot(thumb.dx,thumb.dy)||1));ring.style.left=thumb.x+'px';ring.style.top=thumb.y+'px';ring.style.opacity=1;ring.children[0].style.transform=`translate(${thumb.dx*k}px,${thumb.dy*k}px)`
 }
 function lift(){thumb=null;if(ring)ring.style.opacity=0}
 const share=(d,dead,full,bow)=>sign(d)*pow(clamp((abs(d)-dead)/(full-dead),0,1),bow)

 const was=store.walk
 if(was)walk.place(was.x,was.z,was.yaw,was.pitch,was.y)
 // The flat stone above the houses, where both can be seen.
 else{const p=spot('flatStone'),[x,y,z]=pictures.flatStone.to;walk.place(p.x,p.z,atan2(p.x-x,p.z-z),atan2(y-p.y-EYE.stand,hypot(p.x-x,p.z-z)))}

 const key=k=>keys.has(k)?1:0
 function tick(dt){
  ways.look()
  let dx=key('KeyD')-key('KeyA')+joy.x,dy=key('KeyW')-key('KeyS')-joy.y
  let tx=key('ArrowRight')-key('ArrowLeft')+key('KeyX')-key('KeyZ'),ty=key('ArrowDown')-key('ArrowUp')
  if(thumb){
   // A push that is meant to go straight on may be a little crooked. At the
   // edge of the ring the head turns as fast as it can, and sooner where the
   // screen ends before the ring does.
   const room=clamp((thumb.dx>0?innerWidth-thumb.x:thumb.x)/(RING+6),.12,1)
   dy+=share(-thumb.dy,8,RING,1.2);tx+=share(thumb.dx,(11+.14*abs(thumb.dy))*room,RING*room,1.6)
   // Whoever goes on with the same thumb that looked at the ground gets the
   // way back into view, slowly.
   if(dy>.4&&!seat)data.pitch+=(clamp(data.pitch,-.4,.26)-data.pitch)*ease(1.1,dt)
  }
  // The head turns by keys as heads do, with a beginning and an end.
  turn+=(tx*1.59-turn)*ease(16,dt);nod+=(ty*1.32-nod)*ease(16,dt)
  if(abs(turn)>1e-3||abs(nod)>1e-3)walk.aim(turn*dt,nod*dt)
  // Any step gets one up again, but not the one that led to the seat.
  const off=hypot(dx,dy)>.15
  if(seat&&!glide){if(!off)rested=true;else if(rested)up()}
  if(glide||seat)stood=NaN
  if(glide)over(dt)
  else if(!seat&&dt>0){const n=ceil(dt*120-1e-6);for(let i=0;i<n&&!glide;i++)step(dt/n,dx,dy);where()}
  draw()
 }
 function draw(){
  // A narrow screen sees a little more above and below.
  const fov=clamp(60*pow(1.78/camera.aspect,.34),43,81)
  if(abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  const l=walk.lean;camera.position.set(data.x+l.x,eye.y+l.y,data.z+l.z);camera.rotation.set(data.pitch,data.yaw,0);camera.updateMatrixWorld()
 }
 draw()
 return {
  tick,
  // The floor may be another one now, or gone. The eye follows in its own time.
  refresh(deed,next){plan=next;ways.follow(next);if(seat||glide)return;if(aside(data.x,data.y,data.z))rise(data.x,data.y,data.z);else put(data.x,data.z,data.y)},
  dispose(){walk.stop();ring?.remove();ring=null}
 }
}
