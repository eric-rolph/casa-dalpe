import * as T from 'three'
import {bed,clack,palm,say} from '../../src/works/bed.js'
import {sweep} from '../../src/works/sweep.js'
import {hang} from '../../src/works/hang.js'
import {arms} from './arms.js'

// One room for the three toys: a floor, a low wall, somebody who stands in it.
// Runs in the page and, without a page, in the tests.
const V=(...a)=>new T.Vector3(...a),{clamp,smoothstep}=T.MathUtils,{min,max,hypot,exp,sin,cos,PI,abs}=Math
export const EYE=1.635
const turned=a=>Math.atan2(Math.sin(a),Math.cos(a))
// In a narrow picture one stands a little further back, and nearer to the
// side where it goes on.
// The wall runs from here to the right, as far as one likes. The other two
// have their own places on the other side.
export const AT={broom:-40,door:-60}
export const TALL={stones:{z:1.10,pitch:-.94,eye:1.37},broom:{z:1.35},door:{x:AT.door+.76,z:1.88}}
export const PLACES={stones:{x:0,z:.97,yaw:0,pitch:-.955,eye:1.33},broom:{x:AT.broom,z:1.25,yaw:0,pitch:-.74,eye:EYE},door:{x:AT.door+.70,z:1.05,yaw:0,pitch:-.26,eye:EYE}}
// What lies before a hole, in a wide picture and in a narrow one.
const SPOTS={wide:{z:.575,w:.68,d:.15,caps:{x:-.97,z:.56},tray:{x:.94,z:.52}},tall:{z:.59,w:.36,d:.18,caps:{x:-.29,z:1.00},tray:{x:.31,z:.98}}}
const BOUNDS={stones:[-1.3,590,.75,2.4],broom:[AT.broom-.7,AT.broom+.7,.02,2.3],door:[AT.door-.2,AT.door+1.8,-.12,2.15]}
export function room({loose,renderer=null,aspect=16/9,seed=3}){
 const scene=new T.Scene();scene.background=new T.Color(.62,.62,.62);scene.fog=new T.Fog(scene.background,3.4,7.2)
 const camera=new T.PerspectiveCamera(60,aspect,.04,40);camera.rotation.order='YXZ'
 const grey=(v,o={})=>new T.MeshStandardMaterial({color:new T.Color(v,v,v),roughness:.95,...o})
 const block=(x,y,z,w,h,d,v,solid=true)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),grey(v));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);if(solid)loose.box(x,y,z,w/2,h/2,d/2);return m}
 block(297,-.1,1,606,.2,14,.26);block(AT.door+.5,-.1,.6,12,.2,6,.26)
 const sun=new T.DirectionalLight(0xffffff,2.6);sun.position.set(-2.6,4.2,2.2);sun.castShadow=true;scene.add(sun,sun.target,new T.HemisphereLight(0xffffff,0x8a8a8a,1.25))
 sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-2.4,right:2.4,top:2.4,bottom:-2.4,near:.5,far:12});sun.shadow.normalBias=.006;sun.shadow.bias=-.0004
 // ── Who stands here ──────────────────────────────────────────────────
 const me={x:0,z:.97,yaw:0,pitch:-.92,eye:1.33,vx:0,vz:0,to:null,lean:V(),leanv:V(),aim:V(),walk:{x:0,z:0},step:0,stoop:0,zoom:1,off:{x:0,z:0,for:0},turn:{yaw:0,pitch:0,vy:0,vp:0},home:null}
 const game={scene,camera,loose,eye:V(0,EYE,1.22),yaw:0,puff(x,y,z,v){puffs.push({x,y,z,v,t:0});if(puffs.length>60)puffs.shift()}},puffs=[]
 // ── Stones ───────────────────────────────────────────────────────────
 block(-1.46,.37,0,.40,.74,.40,.34)
 const wall={z:0,deep:.33},narrow=()=>camera.aspect<.8,stones=bed(game,{wall,seed,spot:()=>narrow()?SPOTS.tall:SPOTS.wide})
 // Include the neighbouring heaps. Interlocking blocks in the narrower pile
 // can wake one another past 900 steps. settle exits on sleep, usually much sooner.
 loose.settle(1800)
 // ── Broom ────────────────────────────────────────────────────────────
 const bx=AT.broom,floor={x0:bx-.9,x1:bx+.9,z0:-1.1,z1:1.5},way={x:bx,z:-1.1,half:.46}
 block(bx,-.1,1.25,2.6,.196,4.7,.20);block(bx,-.26,-2.0,2.6,.20,1.8,.24,false)
 block(bx,.0125-.05,-1.15,.92,.125,.10,.30,false);for(const s of [-1,1]){block(bx+s*(.46+.37),.48,-1.24,.74,.96,.28,.34);block(bx+s*1.05,.20,.35,.30,.40,2.9,.32)}
 const broom=sweep(game,{room:floor,door:way,count:300})
 // ── Door ─────────────────────────────────────────────────────────────
 // The opening is as wide as the door, its posts stand behind the pins.
 const pin={x:AT.door,z:-.60};for(const x of [-.075,1.025])block(pin.x+x,.95,pin.z-.12,.15,1.90,.18,.25);block(pin.x+.475,1.86,pin.z-.12,1.25,.16,.18,.23)
 block(pin.x-.55,.55,pin.z-.13,.80,1.10,.26,.34);block(pin.x+1.90,.55,pin.z-.13,1.60,1.10,.26,.34);block(pin.x+.475,.004,pin.z-.12,.95,.020,.2,.2,false)
 const door=hang(game,{pin,face:-.03})
 const toys={stones,broom,door};let toy=stones
 const gaze={yaw:0,pitch:0},hands=arms({scene,camera,renderer,turned:()=>me.turn.yaw+gaze.yaw});game.there=hands.there
 const fov=()=>{camera.fov=clamp(60*(1.78/camera.aspect)**.34,43,81);camera.updateProjectionMatrix()};fov()
 const spring=(o,v,to,k,d,dt)=>{for(const c of ['x','y','z']){v[c]+=((to[c]-o[c])*k-d*v[c])*dt;o[c]+=v[c]*dt}}
 const want=V(),head=V(),ray=new T.Raycaster(),ndc=new T.Vector2()
 let now=0,stir=0,shape='',hold=null,mouse=false,far=0,since=0,sent=false;const mark=[.5,.5],mid=V()
 // ── A press on nothing ───────────────────────────────────────────────
 // It is answered all the same: a free hand goes there and pats what it finds,
 // or stretches out for it and comes back when it is too far. With both hands
 // full, what is in them moves.
 const touch=new T.Raycaster(),reach=V(),ahead=V(),patM={m:new T.Matrix4(),a:null,key:'',time:.24,off:.07,hurry:1},both={right:null,left:null},rnd=(a,b)=>a+Math.random()*(b-a);let pat=null,pats=0;touch.camera=camera
 const thing=o=>{for(let p=o;p;p=p.parent)if(!p.visible||p===hands.right.group||p===hands.left.group)return false;return o.isMesh&&!o.isInstancedMesh}
 function miss(r){
  if(toy.want.right&&toy.want.left||toy.held){toy.nod?.(r);return}
  touch.set(r.origin,r.direction);touch.far=7;const h=touch.intersectObjects(scene.children,true).find(h=>thing(h.object)),p=h?h.point.clone():r.origin.clone().addScaledVector(r.direction,2.4),n=h?h.face.normal.clone().transformDirection(h.object.matrixWorld):r.direction.clone().negate()
  // Beyond the length of an arm and a bent back the hand stops in the air, before
  // the place that was pressed.
  const side=toy.want.right?-1:toy.want.left?1:cos(me.yaw)*(p.x-me.x)-sin(me.yaw)*(p.z-me.z)>-.12?1:-1;reach.set(camera.position.x+cos(me.yaw)*.17*side,camera.position.y-.215,camera.position.z-sin(me.yaw)*.17*side);const d=p.distanceTo(reach),far=d>.86;if(far){const w=r.origin.clone().sub(reach),b=w.dot(r.direction);p.copy(r.origin).addScaledVector(r.direction,Math.sqrt(max(0,b*b-w.lengthSq()+.36))-b);n.lerp(V(0,1,0),.6).normalize()}
  pat={p,n,side,far,iron:!!h?.object.userData.iron,t:0,met:0,key:'pat'+pats++};if(far)say.breath(rnd(300,420),.05,.20,0,.7,0)
 }
 function patting(dt){
  both.right=toy.want.right;both.left=toy.want.left;if(!pat)return toy.want
  const w=pat,k=w.side>0?'right':'left',L=hands[k];w.t+=dt;if(both[k]||w.t>1.6||w.met&&w.t-w.met>.22){pat=null;return toy.want}
  ahead.set(-sin(me.yaw)-cos(me.yaw)*w.side*.25,.12,-cos(me.yaw)+sin(me.yaw)*w.side*.25);if(abs(w.n.y)<.5)ahead.y=1.2
  palm(w.p,w.n,ahead,w.side,patM);patM.key=w.key;both[k]=patM
  if(!w.met&&L.key===w.key&&L.u>=1){w.met=w.t;if(!w.far){const x=clamp((w.p.x-me.x)*.5,-.5,.5);if(w.iron){say.tone(rnd(1780,1900),.035,.09,0,1770,x,.001);say.tone(rnd(2800,2950),.02,.06,0,2790,x,.001)}say.breath(rnd(420,560),.16,.045,0,.9,x);say.tone(rnd(120,150),.06,.05,0,100,x,.003);say.breath(rnd(1500,2200),.05,.018,0,1,x)}}
  return both
 }
 me.home={yaw:0,pitch:me.pitch,vy:0,vp:0,for:9}
 const R={
  scene,camera,sun,me,game,toys,loose,hands,puffs,get toy(){return toy},get now(){return now},get shape(){return shape},
  resize(a){camera.aspect=a;fov()},
  go(name){const p=PLACES[name];if(!p)return;if(toy!==toys[name])toy.leave?.();pat=null;toy=toys[name];Object.assign(me,p,camera.aspect<.8?TALL[name]:null,{to:null,own:false});me.home={yaw:me.yaw,pitch:me.pitch,vy:0,vp:0,for:9};if(toy===stones){me.x=stones.bow.post.x;me.off={x:0,z:0,for:me.x}}},
  // A ray through a point of the picture, 0..1 from the upper left corner.
  ray(u,v){camera.updateMatrixWorld();ndc.set(u*2-1,1-v*2);ray.setFromCamera(ndc,camera);return ray.ray.clone()},
  look(dx,dy){me.yaw-=dx;me.pitch=clamp(me.pitch-dy,-1.35,.9)},
  // One pointer: a mouse, a thumb, or the hand of a test. On something it
  // works, on the stone in the hands it turns, beside everything it looks.
  mark,get hold(){return hold},
  press(u,v,touchy=false){
   mark[0]=u;mark[1]=v;mouse=!touchy;far=0;since=now;sent=false;const r=R.ray(u,v),h=toy.pick(r)
   hold=h&&toy.down(r,h,touchy)?h.inHand?'turn':'toy':'look';if(hold!=='look')me.own=false;return hold==='look'?null:h
  },
  point(u,v,touchy=false){
   if(!hold)mouse=!touchy
   const du=u-mark[0],dv=v-mark[1];stir+=hypot(du*camera.aspect,dv);far+=hypot(du*camera.aspect,dv);const vf=camera.fov*PI/180
   if(hold==='look')R.look(-du*2*Math.atan(Math.tan(vf/2)*camera.aspect),-dv*vf)
   else if(hold==='turn'&&toy.held){
    // The thumb takes the edge of the stone round, as one turns a plate.
    mid.copy(toy.held.mesh.position).project(camera);const x=(mark[0]-(mid.x+1)/2)*camera.aspect,y=mark[1]-(1-mid.y)/2,d=x*x+y*y;stir+=.01
    toy.turn(-(x*dv-y*du*camera.aspect)/max(d,.0012)*1.1)
   }else if(hold==='toy'){toy.move(R.ray(...mark),true);toy.move(R.ray(u,v),false)}
   mark[0]=u;mark[1]=v
  },
  release(){
   const was=hold;hold=null;if(was==='toy'||was==='turn')toy.up(R.ray(...mark))
   // A tap on the bare floor: go there. On anything else: a hand goes there.
   else if(was==='look'&&far<.014&&!sent){
    const r=R.ray(...mark),b=BOUNDS[toy.name],t=r.direction.y<-.05?-r.origin.y/r.direction.y:99,x=r.origin.x+r.direction.x*t,z=r.origin.z+r.direction.z*t
    touch.set(r.origin,r.direction);touch.far=min(t-.02,9);const before=t<6&&touch.intersectObjects(scene.children,true).some(h=>thing(h.object))
    const X=clamp(x,b[0],b[1]),Z=clamp(z,b[2],b[3])
    // Behind the wall is nowhere to go.
    if(t<6&&!before&&!toy.held&&hypot(x-me.x,z-me.z)>(toy===stones?1.1:.5)&&hypot(x-X,z-Z)<.9)me.to={x:X,z:Z};else miss(r)
   }
  },
  turn(a){toy.turn(a)},quarter(n){toy.quarter?toy.quarter(n):toy.turn(n*.3)},flip(){toy.flip?.()},
  // A second finger has come down: what the first one began is only a hold.
  rest(){hold='turn';toy.rest?.()},
  tick(dt){
   // The first picture may be older than the clock that was read before it.
   dt=clamp(dt,0,.05);now+=dt;loose.now=now
   if(hold==='toy')toy.move(R.ray(...mark),true);else toy.hover?.(mouse&&!hold?R.ray(...mark):null)
   // Held longer than a tap, and nothing there: the hand goes there as well.
   if(hold==='look'&&!sent&&far<.014&&now-since>=.35){sent=true;miss(R.ray(...mark))}
   shape=mouse&&!hold?toy.hot?.(R.ray(...mark))??'':hold==='toy'||hold==='turn'?'hold':''
   // What is pointed at now, before the body moves.
   const meant=(hold==='toy'||mouse&&!hold)&&!me.walk.x&&!me.walk.z?toy.meant?.(R.ray(...mark)):null
   // Feet: keys, or a place on the floor, or a side step along the work.
   let wx=me.walk.x,wz=me.walk.z,sp=1.5,going=false;const bow=toy.bow
   if(me.to){const dx=me.to.x-me.x,dz=me.to.z-me.z,d=hypot(dx,dz);if(d<.03||wx||wz)me.to=null;else{const c=cos(me.yaw),s=sin(me.yaw),k=min(1,d*3)/d;wx=(dx*c-dz*s)*k;wz=(dx*s+dz*c)*k}}
   // Whoever goes somewhere by himself stays there until he takes hold again.
   if(wx||wz)me.own=true
   const c=cos(me.yaw),s=sin(me.yaw);let gx=(wx*c+wz*s)*sp,gz=(-wx*s+wz*c)*sp
   // What lies at one's feet is taken from half a step behind it.
   // At the wall one stands before the hole and stays there. Only the next
   // hole, or one's own feet, change the place.
   if(bow.post){
    const p=bow.post,o=me.off,z=(narrow()?TALL:PLACES).stones.z;if(o.for!==p.x){o.for=p.x;o.x=o.z=0;if(!me.walk.x&&!me.walk.z)me.to=null}
    if(wx||wz){o.x=me.x-p.x;o.z=me.z-z}else{gx=clamp((p.x+o.x-me.x)*3.4,-1.5,1.5);gz=clamp((z+o.z+p.back-me.z)*3.4,-.8,.8);going=me.going=abs(p.x+o.x-me.x)>(me.going?.012:.10)}
   }
   if(!me.own&&bow.stand&&bow.k>.3){const dx=bow.stand.x-me.x,dz=bow.stand.z-me.z,d=hypot(dx,dz)||1,v=min(bow.fast??1.5,d*5);gx=dx/d*v;gz=dz/d*v}
   const e=1-exp(-9*dt);if(!wx&&!wz&&bow.reach&&!bow.stand&&bow.k>.3){const dx=bow.at.x-me.x,dz=bow.at.z-me.z,d=hypot(dx,dz)||1,o=d>bow.reach?d-bow.reach:d<bow.near?d-bow.near:0,v=clamp(o*4,-1.1,bow.fast??1.35);gx=dx/d*v;gz=dz/d*v}
   me.vx+=(gx-me.vx)*e;me.vz+=(gz-me.vz)*e;me.x+=me.vx*dt;me.z+=me.vz*dt;{const b=BOUNDS[toy.name];if(b&&!me.free){me.x=clamp(me.x,b[0],b[1]);me.z=clamp(me.z,b[2],b[3])}}
   // Bent over what the hands do. Arms are short: whoever lays something on the
   // wall leans over to it, and is upright again before the next one.
   want.set(0,0,0);if(bow.post){if(bow.k){const far=clamp((me.z-bow.at.z-.42)/.42,0,1.3);want.set(clamp((bow.at.x-me.x)*.045,-.03,.03),-(.022+.03*far)*bow.k,-(.03*clamp(me.z-bow.at.z,0,1)+(narrow()?.28:.15)*far)*bow.k)}}
   else if(bow.k){want.set(bow.at.x-me.x,0,bow.at.z-me.z);const d=want.length();const l=clamp(d-.36,0,bow.deep??.5);want.multiplyScalar(l/max(d,.01)*bow.k);want.y=-(.13+.5*max(0,l-.5))*bow.k*clamp((1.1-bow.at.y)/.8,0,1)}
   // Whoever works low stays low between two stones.
   me.busy=bow.k?now:me.busy??-9;const low=now-me.busy<3.5&&bow.low?bow.low:0;me.stoop+=(low-me.stoop)*(1-exp(-dt*(low?3.2:1.4)))
   {const up=bow.post&&!bow.k;me.aim.lerp(want,1-exp(-(up?16:9)*dt));spring(me.lean,me.leanv,me.aim,up?90:40,up?19:12.6,dt)}
   const z=1;me.zoom+=(z-me.zoom)*(1-exp(-dt*5));if(abs(camera.zoom-me.zoom)>1e-4){camera.zoom=me.zoom;camera.updateProjectionMatrix()}
   const pace=hypot(me.vx,me.vz);me.step+=pace*dt*PI/.68;const bob=min(1,pace)*.011*sin(me.step*2)
   head.set(me.x+me.lean.x,me.eye+me.lean.y-me.stoop+bob+toy.dip,me.z+me.lean.z);camera.position.copy(head)
   // Whoever has looked round comes back by himself, a moment after he has let
   // go. Whoever walks that way goes on looking that way.
   {const o=me.home;o.for=hold||me.walk.x||me.walk.z?0:o.for+dt;const w=o.for>.45?3.2:0,y=turned(o.yaw-me.yaw),p=o.pitch-me.pitch;o.vy+=((w?y*w*w:0)-2*(w||6)*o.vy)*dt;o.vp+=((w?p*w*w:0)-2*(w||6)*o.vp)*dt;if(hold==='look')o.vy=o.vp=0;me.yaw+=o.vy*dt;me.pitch+=o.vp*dt}
   // Something to look at for its own sake: slowly there, sooner back.
   {const o=me.turn,l=bow.look;let y=0,p=0;if(l){want.copy(l).sub(head).normalize();y=Math.atan2(-want.x,-want.z)-me.home.yaw;p=Math.asin(want.y)-me.home.pitch}if(hold==='look'){y=o.yaw;p=o.pitch;o.vy=o.vp=0}const w=l?bow.quick??2.1:3.4;o.vy+=((y-o.yaw)*w*w-2*w*o.vy)*dt;o.yaw+=o.vy*dt;o.vp+=((p-o.pitch)*w*w-2*w*o.vp)*dt;o.pitch+=o.vp*dt}
   // Who leans over the wall looks down on it: it stays where it was.
   const bent=bow.post?me.lean.z*.34:0
   camera.rotation.set(me.pitch+me.turn.pitch+gaze.pitch+bent+toy.dip*.35,me.yaw+me.turn.yaw+gaze.yaw,0);camera.updateMatrixWorld()
   // The eyes stay on what is pointed at while the body goes after it. Else the
   // place under a mouse that rests would walk away along the wall.
   // While the pointer moves, or while one walks, the look goes back to straight
   // ahead: nobody can tell the two movements apart then.
   // Who sweeps has his eye on the boards: they stay where they are under the
   // hand while the feet go after it.
   if(meant&&!going&&(stir<2e-4||bow.steady))for(let i=0;i<3;i++){
    const d=R.ray(...mark).direction;want.copy(meant).sub(camera.position).normalize();let a=Math.atan2(-want.x,-want.z)-Math.atan2(-d.x,-d.z);a-=2*PI*Math.round(a/(2*PI))
    gaze.yaw=clamp(gaze.yaw+a,-.7,.7);gaze.pitch=clamp(gaze.pitch+Math.asin(want.y)-Math.asin(d.y),-.45,.45);camera.rotation.set(clamp(me.pitch+me.turn.pitch+gaze.pitch+bent,-1.45,.9)+toy.dip*.35,me.yaw+me.turn.yaw+gaze.yaw,0);camera.updateMatrixWorld()
   }else{
    // Keep the gaze anchored while a hand is comparing or feeling a stone.
    // Once both hands are free, let the look return along with the shoulders.
    const aiming=bow.post&&mouse&&!going&&(hold||toy.held||toy.chip||bow.k)
    const k=exp(-dt*3.2*(aiming?min(1,stir/max(dt,.004)*1.6):1));gaze.yaw*=k;gaze.pitch*=k
   }
   stir=0
   game.eye.set(me.x+me.lean.x*.6,me.eye+me.lean.y*.6-me.stoop,me.z+me.lean.z*.6);game.yaw=me.yaw
   loose.step(dt);for(const h of loose.hits)if(h.o.s&&now>.3&&abs(h.o.mesh.position.x-me.x)<1.3)clack(h.o.s,h.speed*.42,.55,clamp((h.o.mesh.position.x-me.x)*.55,-.6,.6))
   for(const k in toys)toys[k].tick(dt,toys[k]===toy)
   hands.step(dt,patting(dt))
   sun.position.set(me.x-2.6,4.2,me.z+1.0);sun.target.position.set(me.x,0,me.z-1.0)
   for(const p of puffs)p.t+=dt;while(puffs.length&&puffs[0].t>1.6)puffs.shift()
  }
 }
 R.go('stones');return R
}
