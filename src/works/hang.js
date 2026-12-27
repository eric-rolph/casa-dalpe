import * as T from 'three'
import {beads,digitFrame,poses,BEADS} from '../hand.js'
import {tone,breath,sound,friction,heard} from '../sound.js'
import {edgeGrip} from './bed.js'

// A plank door of 46 kg. It is too heavy to carry and just light enough to be
// walked on its two lower corners, lifted a hand's breadth, and let down over
// two pins, the lower of which is a little longer so that they need not be
// found both at once. After that one finger moves it.
const V=(...a)=>new T.Vector3(...a),{abs,min,max,hypot,cos,sin,PI,sqrt,exp,floor,sign}=Math,{clamp,lerp,smoothstep}=T.MathUtils
export const say={tone,breath,sound,friction,heard}
const rnd=(a,b)=>a+Math.random()*(b-a),near=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),RAD=PI/180
export const DOOR={wide:.95,high:1.76,thick:.045,mass:46}
// Moments about the pins, in newton metres and kilogram square metres.
export const SWING={inertia:DOOR.mass*DOOR.wide**2/3,dry:.42,wet:.35,hang:1.2,rest:22*RAD,most:112*RAD,ramp:2.4*RAD,home:.6*RAD,catch:.40,
 // From wide on it comes off its pins. That wide it also stays by itself.
 wide:64*RAD,stay:66*RAD,open:90*RAD}
const PIN={low:.35,up:1.42,long:.066,short:.048,seat:.014}
const FINGER=22,ARM=60
// A ledge is a batten 26 mm deep on the planks, its lower edge is LEDGE high.
const LEDGE=1.355,DEEP=.026
// ── A hand under a batten ────────────────────────────────────────────────
// Four fingertips below it, close to the planks, the palm turned up, the thumb
// beside them. Found once: every finger is bent until its tip is there and no
// part of it is in the wood. X runs along the batten, Y up, Z out of the door.
let hooked=null
function hook(){
 if(hooked)return hooked
 const x=V(.10,.28,-1).normalize(),y=V(0,-1,0).addScaledVector(x,x.y).normalize(),z=V().crossVectors(x,y),R=new T.Matrix4().makeBasis(x,y,z),q=new T.Quaternion(),b=new Float32Array(BEADS*4),p=V(),a=new Float32Array(16),t=new Float32Array(16)
 const pos=V(0,-.052,.049).sub(V(.0885,0,-.004).applyMatrix4(R)),bead=i=>{p.set(b[4*i],b[4*i+1],b[4*i+2]).applyMatrix4(R).add(pos);return b[4*i+3]}
 const inside=()=>{let d=0;for(let i=2;i<BEADS;i++){const r=bead(i);d+=max(0,r-(p.y>0?max(0,p.z):hypot(max(0,p.z),p.y)))+max(0,r-DEEP-p.z)}return d}
 for(let n=0;n<4;n++){let best=9;digitFrame(n,t,q);for(let i=0;i<=34;i++)for(let j=0;j<=30;j++){const u=-.25+i*.05,v=.05+j*.05;beads(n,u,v,v*.62,q,b);const r=bead(BEADS-1),e=hypot(p.y+r,(p.z+DEEP-r-.002)*.8)+inside()*3+.004*abs(u-.35)+.003*abs(v-.5);if(e<best){best=e;a.set([u,v,v*.62],3*n)}}}
 a.set([.25,.18,.34,1.1],12);hooked={m:new T.Matrix4().compose(pos,new T.Quaternion().setFromRotationMatrix(R),V(1,1,1)),a};return hooked
}

// ── Sound ────────────────────────────────────────────────────────────────
const wood=(v,pan,k=1)=>{if(v<.03)return;v=min(1,v);say.heard('door');say.tone(rnd(66,78)*k,.30*v,.16,0,48*k,pan,.004);say.tone(rnd(148,176)*k,.13*v,.075,0,122*k,pan,.002);say.breath(rnd(380,520),.30*v,.06,0,.9,pan);say.tone(rnd(395,450)*k,.075*v,.038,0,330*k,pan,.002);say.breath(rnd(1500,2300),.07*v*v,.018,0,1.1,pan)}
// near: how close the ear is to it. An eye that drops over its pin is the best
// moment of the whole door, and the wood must not cover it.
const iron=(v,pan,hz=1870,ring=1,near=1)=>{if(v<.02)return;v=min(1,v)*near;say.heard('iron');hz*=rnd(.985,1.015);say.tone(hz,.060*v,.07*ring,0,hz*.995,pan,.001);say.tone(hz*1.567,.040*v,.05*ring,0,hz*1.56,pan,.001);say.tone(hz*2.31,.022*v,.03*ring,0,hz*2.3,pan,.001);say.breath(rnd(4300,6000),.055*v,.010,0,1,pan)}
const CLOSE=2.9
// Planks on stone, also on a small loudspeaker: a hollow knock in the middle.
const knock=(v,pan)=>{const hz=rnd(560,640);say.tone(hz,.13*v,.055,0,hz*.80,pan,.002);say.tone(hz*1.38,.06*v,.035,0,hz*1.15,pan,.002);say.breath(rnd(620,780),.34*v,.05,0,1.2,pan)}
// Where the eyes sit dry on the pins. The same places every time: one knows
// a door by them.
const DRY=[[33,2.4,.9,410],[27,1.2,.6,520],[15.5,3.2,1,365],[8,1.6,.75,455],[58,4,.7,390],[81,3,.5,350]]
export const creak=a=>{let k=0,hz=400,most=0;for(const [at,w,h,f] of DRY){const g=h*exp(-(((a/RAD-at)/w)**2));k+=g;if(g>most){most=g;hz=f*(1+.012*(a/RAD-at))}}return [min(1,k),hz]}

export function hang(game,{pin,face,start=.74}){
 // pin: the line of the pins. face: how far the wall stands behind it.
 const {scene,camera}=game,{wide:W,high:H,thick:D,mass:M}=DOOR,group=new T.Group(),leaf=new T.Group();group.name='Door';leaf.matrixAutoUpdate=false;group.add(leaf);scene.add(group)
 const grey=(v,o={})=>new T.MeshStandardMaterial({color:new T.Color(v,v,v),roughness:.93,...o}),put=(to,g,v,x,y,z)=>{const m=new T.Mesh(g,typeof v==='number'?grey(v):v);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;to.add(m);return m}
 // Five planks, two ledges, a brace, two straps with eyes, a latch.
 const cuts=[0,.205,.38,.60,.775,W];for(let i=0;i<5;i++)put(leaf,new T.BoxGeometry(cuts[i+1]-cuts[i]-.004,H,.028),[.17,.21,.16,.19,.22][i],(cuts[i]+cuts[i+1])/2,H/2,-.008)
 for(const y of [PIN.low,PIN.up])put(leaf,new T.BoxGeometry(W-.07,.13,.026),.15,W/2,y,.019)
 const brace=put(leaf,new T.BoxGeometry(hypot(W-.16,PIN.up-PIN.low-.13),.11,.024),.155,W/2,(PIN.low+PIN.up)/2,.018);brace.rotation.z=Math.atan2(PIN.up-PIN.low-.13,W-.16)
 for(const y of [PIN.low,PIN.up]){put(leaf,new T.BoxGeometry(.56,.042,.006),.07,.27,y,.035).userData.iron=true;const e=put(leaf,new T.TorusGeometry(.0165,.0055,8,16).rotateX(PI/2),.07,0,y,.0);e.scale.set(1,2.6,1);e.userData.iron=true}
 const bar=new T.Group();bar.position.set(W-.24,1.04,.040);leaf.add(bar);for(const o of [put(bar,new T.BoxGeometry(.27,.026,.010),.06,.125,0,0),put(leaf,new T.BoxGeometry(.012,.07,.02),.07,W-.05,1.045,.042)])o.userData.iron=true
 // On the wall: the pins and the hook the latch falls into.
 for(const [y,l] of [[PIN.low,PIN.long],[PIN.up,PIN.short]]){put(group,new T.CylinderGeometry(.0095,.0105,l,10),.09,pin.x,y+PIN.seat-.014+l/2,pin.z).userData.iron=true;put(group,new T.BoxGeometry(.030,.026,.075),.08,pin.x,y+PIN.seat-.026,pin.z-.030).userData.iron=true}
 put(group,new T.BoxGeometry(.05,.075,.016),.08,pin.x+W+.045,1.045,pin.z+.030).userData.iron=true
 // Where it is. e: hinge edge from the pins along the wall. y: how high it
 // is held. a: its angle to the wall. back: how far it leans against the wall.
 const s={state:'lean',e:start,y:0,a:0,back:7*RAD,roll:0,twist:0,w:0,vy:0,ve:0,step:0,side:0,held:0,latch:0,lv:0,shut:false,end:0,hop:0,rang:-9,seat:-9,shake:0,halt:0,up:false,
  // off: the angle it had when it was lifted off its pins. put: the arms set it
  // down beside them after the finger is gone.
  off:null,put:0}
 const want={right:null,left:null},Rw={m:new T.Matrix4(),key:'',time:.2},Lw={m:new T.Matrix4(),key:'',time:.2},bow={at:V(),k:0,low:0,stand:{x:0,z:0},look:null,quick:3.8,fast:1.9},eyes=V()
 let press=null,now=0,dip=0,dipv=0,creaked=0
 // In a narrow picture the pins matter more than the free edge.
 const wide=()=>smoothstep(camera.aspect,.5,1.2)
 const tell=(...a)=>api.log?.push([+now.toFixed(3),...a]),pan=x=>clamp((x-camera.position.x)*.5,-.6,.6)
 // ── The door as a body in the room ───────────────────────────────────
 const m=new T.Matrix4(),m1=new T.Matrix4(),v=V(),n=V(),u=V(),q=new T.Quaternion(),e0=new T.Euler()
 const most=(a,b)=>(a+b+Math.sqrt((a-b)**2+4e-5))/2
 function set(){
  // Under way there is room for four fingers between it and the wall.
  const off=smoothstep(abs(s.e),.02,.30)*(face+.135)*(s.state==='hung'?0:1)
  // Leaning, its foot stands off from the wall and its head touches it.
  // It is the back of its planks that touches, and on its way there it stays
  // before the iron of the latch.
  const k=smoothstep(s.back,0,.8*RAD),foot=s.state==='hung'?0:lerp(off,most(most(off,face+.026+sin(s.back)*H),(.070+sin(s.back)*1.09)*smoothstep(abs(s.e),.02,.30)),k)
  leaf.matrix.makeTranslation(pin.x+s.e,s.y+(s.roll<0?-sin(s.roll)*W:0),pin.z+foot).multiply(m1.makeRotationFromEuler(e0.set(0,-(s.a+s.twist),0))).multiply(m1.makeRotationX(-s.back)).multiply(m1.makeRotationZ(s.roll));leaf.matrixWorldNeedsUpdate=true;leaf.updateMatrixWorld(true)
  bar.rotation.z=s.latch
 }
 // ── Hands ────────────────────────────────────────────────────────────
 // On an edge of the door: fingers behind it, thumb in front.
 function edge(w,side,free,y,key){
  const G=edgeGrip(D);u.set(free?1:-1,0,0);n.set(0,0,1);v.crossVectors(u,n).multiplyScalar(side);w.m.makeBasis(u,n,v).setPosition(free?W:0,y,0).multiply(G.m).premultiply(leaf.matrixWorld)
  w.a=(w.fingers??=new Float32Array(16));w.a.set(G.a);w.key=key;w.time=.16;w.off=.09;w.keep=false;(w.out??=V()).copy(u).transformDirection(leaf.matrixWorld);w.via=null;return w
 }
 const tip=V(),POINT=Float32Array.from([...poses.point,.62]);{const o=new Float32Array(BEADS*4);beads(0,POINT[0],POINT[1],POINT[2],digitFrame(0,POINT,q),o);tip.set(o[4*BEADS-4]+o[4*BEADS-1],o[4*BEADS-3],o[4*BEADS-2])}
 // Under the upper ledge: that is where 46 kg are lifted and walked.
 function under(w,side,x,key){
  const G=hook();u.set(side,0,0);n.set(0,1,0);v.set(0,0,1);w.m.makeBasis(u,n,v).setPosition(x,LEDGE,DEEP+.006).multiply(G.m).premultiply(leaf.matrixWorld);w.a=G.a;w.key=key;w.time=.18;w.off=.07;w.keep=false;(w.out??=V()).set(0,-.75,.66).transformDirection(leaf.matrixWorld);w.via=null;return w
 }
 // One finger on the planks.
 function finger(w,side,x,y,give,key,back){
  n.set(0,0,back).transformDirection(leaf.matrixWorld);u.copy(n).multiplyScalar(.92);u.y+=.12;u.x-=side*.16;u.normalize();v.set(0,1,0).addScaledVector(u,-u.y);v.x+=side*.25;v.addScaledVector(u,-v.dot(u)).normalize()
  const z=n.crossVectors(u,v).multiplyScalar(side);w.m.makeBasis(u,v,z);const t=tip.clone().applyMatrix4(w.m);v.set(x,y,back<0?.006-give:-.022+give).applyMatrix4(leaf.matrixWorld);w.m.setPosition(v.x-t.x,v.y-t.y,v.z-t.z)
  w.a=POINT;w.key=key;w.time=.17;w.off=.05;w.keep=false;(w.out??=V()).set(0,0,-back).transformDirection(leaf.matrixWorld);w.via=null;return w
 }
 // ── On its corners ───────────────────────────────────────────────────
 const top=PIN.seat+PIN.long,ENDS={t:1}
 function carried(dt){
  // Whoever has lifted it nearly high enough and lets go has not given up: the
  // arms bring it over the pins and only then let it down.
  if(s.end&&(s.in||(s.end+=dt)>2.2||abs(s.e)<.004&&s.y>top-.001)){s.end=0;if(!s.in)s.vy=min(s.vy,-.02)}
  // Taken off, it is not dropped either: they walk it a hand's breadth on, turn
  // it to the wall and lean it there.
  if(s.put&&((s.put+=dt)>6||s.y<=.001&&s.a<5*RAD&&s.e>.26)){s.put=0;s.off=null;s.laid=true}
  const p=press||(s.end||s.put?ENDS:null);let te=s.e,ty=0;const by=1-smoothstep(abs(s.e),.08,.20)
  if(s.put){te=max(s.e,.32);ty=s.e<.05?.088:0}
  else if(s.end){te=0;ty=.088}
  else if(p?.on){
   // As long as the hand is ahead of the place it took, the door walks after
   // it. Only what the hand moves counts, not what the feet move under it: a
   // hand that rests lets the door come to rest.
   let lead=p.x-s.e
   // What the hand wants beyond the pin or the post does not add up.
   if(s.e<.036&&lead<-.045){p.x=s.e-.045;lead=-.045}
   te=max(s.e+sign(lead)*clamp(abs(lead)-.012,0,.30),-.09)
   // Close to the pins the hands find them, unless one draws it away again.
   if(s.e<.17&&p.x<s.e+.035)te=min(te,s.y>top-.004?0:.024)
   // And what is nearly high enough there is high enough: the last bit comes
   // by itself.
   ty=clamp(p.up-.030,0,.086);ty=lerp(ty,.088,by*smoothstep(p.up,.034,.066))}
  // Let go beside its pins without hanging on them it does not stay there: it
  // springs back a hand's breadth and leans. The pins are seen, and empty.
  const tilt=s.e<.5?10.5*RAD:7*RAD;if(!p&&s.y<=0&&!s.in&&s.e<.09&&!s.hop){s.hop=.001;s.halt=0;wood(.30,pan(pin.x+s.e),1.15);tell('springs back')}
  if(s.hop){if(p||s.hop>1.1||s.e>.125)s.hop=0;else{s.hop+=dt;te=.15}}
  // It stands up from the wall first.
  const up=p&&p.t>.02||s.y>.004||s.in||s.hop;s.back=near(s.back,up?0:tilt,up?9:5,dt);if(!up&&s.back>tilt-.4*RAD&&!s.leant&&!p){s.leant=true;wood(.16,pan(pin.x+s.e+W/2),1.3);say.breath(700,.05,.05,0,1,0)}if(up)s.leant=false
  const ready=s.back<.02
  // Arms: they lift 46 kg slowly, and after a while they tremble. They sink only
  // so far that who takes his time still comes over the pins.
  s.held=s.y>.004?s.held+dt:max(0,s.held-dt*2);const tired=smoothstep(s.held,3,7),lift=ready&&p?ty*(1-.04*tired):0,k=lift>s.y?s.end?44:30:46
  // Whoever lets go lets it fall.
  if(p)s.vy+=((lift-s.y)*k-9.6*s.vy)*dt;else if(s.y>0)s.vy=max(s.vy-9.8*dt,-1.2);const y0=s.y;s.y+=s.vy*dt
  if(s.y>.003&&!s.up){s.up=true;say.breath(rnd(560,720),.11,.11,0,1.1,pan(pin.x+s.e+W/2));say.breath(rnd(330,410),.045,.42,.05,.6,0);tell('off the floor')}
  s.shake=s.y>.004?(.0006+.0022*tired)*(sin(now*31)+.6*sin(now*47+1)):0
  const over=abs(s.e)<.0085,close=abs(s.e)<.036
  // On the pins or beside them.
  if(close&&s.y<top&&y0>=top-1e-4&&s.vy<0){
   if(over){if(!s.in){s.in=1;iron(.30,pan(pin.x),1510,1.3,CLOSE);tell('lower pin',+(s.e*1000).toFixed(1))}}
   else{s.y=top;if(!s.on){iron(.55,pan(pin.x),2140,1.4);wood(.10,pan(pin.x));tell('beside the pin',+(s.e*1000).toFixed(1))}s.vy=0;s.on=true}
  }else if(s.y>top+.004||!close)s.on=false
  if(s.y>top)s.in=0
  if(s.in){
   // Iron runs down on iron. The second eye finds its pin, then the weight.
   const up2=PIN.seat+PIN.short;if(y0>up2&&s.y<=up2){iron(.5,pan(pin.x),1830,1.3,CLOSE);tell('upper pin')}
   if(s.vy<-.01&&Math.random()<dt*40)say.breath(rnd(2600,3700),.028,.03,0,2.2,pan(pin.x))
   if(s.y<=PIN.seat){const f=min(1,-s.vy/.22);s.y=PIN.seat;s.state='hung';s.end=0;s.w=0;s.a=max(s.a,.02);s.e=0;s.roll=s.twist=0;iron(.45+.4*f,pan(pin.x),1290,1.6,CLOSE);wood((.45+.4*f)*.70,pan(pin.x+.3),.9);dipv+=.10;s.seat=now;press=null;s.off=null;s.put=0;tell('hangs');return}
  }
  if(s.y<=0){if(s.vy<-.05&&y0>0){const f=min(1,-s.vy/.95);wood(.22+.78*f,pan(pin.x+s.e+W/2),.80);knock(f,pan(pin.x+s.e+W/2));if(f>.5)say.tone(52,.20*f,.24,.004,40,pan(pin.x+s.e+W/2),.006);dipv-=.10*f;game.puff?.(pin.x+s.e+.1,.01,pin.z+.2,.35*f);tell('floor',+f.toFixed(2))}s.y=0;s.vy=0;s.up=false}
  // Sideways: on the floor from corner to corner, in the air as a whole.
  const air=s.y>.006;let de=clamp((te-s.e)*(air?5.5:7),-(air?.24:.32),air?.24:.32)*(ready&&(p||s.hop)?1:0);if(s.in)de=0
  // On every corner it stands for a moment before the next one goes.
  s.halt=max(0,s.halt-dt);if(!air&&s.halt)de*=.08
  // Near enough: the hands feel the pin and find it. That reaches a little past
  // the edge it was stopped at, so that straight up from there is enough.
  if(!s.in&&s.y>top-.004&&abs(s.e)<.046&&p&&(s.end||p.x<s.e+.12))de=clamp(-s.e*(s.on?9:5),-.17,.17)
  s.ve=near(s.ve,de,air?7:18,dt);const e1=s.e;s.e=clamp(s.e+s.ve*dt,-.018,1.55);
  // As long as it stands low its eyes run against the pins. One feels that
  // one has arrived, and that it only wants to go up now.
  if(!s.in&&s.y<top-.001&&e1>=.0335&&s.e<.034){if(s.ve<-.05&&!s.met){s.met=true;iron(min(.7,.2-s.ve),pan(pin.x),1960,.8);dipv-=.02;tell('against the pin',+s.ve.toFixed(2))}s.e=.034;s.ve=0}else if(s.e>.05||s.y>top)s.met=false
  if(s.e<=-.018&&s.ve<0){if(s.ve<-.12){wood(.35,pan(pin.x),1.5);tell('post')}s.ve=0}
  if(!air&&abs(s.ve)>.02){
   // One corner stands, the other swings round it. Then it changes over.
   const was=floor(s.step/.14);s.step+=abs(s.e-e1);const f=(s.step/.14)%1,odd=floor(s.step/.14)%2?1:-1;s.roll=near(s.roll,odd*1.5*RAD*sin(PI*f),30,dt);s.twist=near(s.twist,odd*sign(s.ve)*2.8*RAD*cos(PI*f),16,dt)
   if(floor(s.step/.14)!==was){const f2=clamp(abs(s.ve)/.45,.3,1);wood(.30*f2+.12,pan(pin.x+s.e+(odd>0?0:W)),rnd(1.05,1.25));dipv-=.022*f2;s.halt=.10;tell('step')}
  }else{s.roll=near(s.roll,air?clamp(-s.ve*.05,-.02,.02)+s.shake*.6:0,9,dt);s.twist=near(s.twist,0,6,dt)}
  // Beside the pins it already stands open the way it will hang. Lifted off, it
  // keeps the angle at which it was lifted, and is turned to the wall while it
  // is walked away from them: by the hands, so not while they change their hold.
  {const base=lerp(38*RAD,3*RAD,smoothstep(abs(s.e),.06,.75));
   if(s.off==null)s.a=near(s.a,p||s.y>0||abs(s.e)<.4&&!s.laid?base*(s.back<.05&&!s.hop?1:0):0,s.hop?7:4,dt)
   else if(p&&(game.there?.()??true)){const to=lerp(s.off,base,smoothstep(abs(s.e),.015,.24))*(s.put?1-smoothstep(s.e,.16,.28):1),v=clamp((to-s.a)*5,-58*RAD,58*RAD);s.turn=near(s.turn||0,v,12,dt);s.a+=s.turn*dt}else s.turn=0
   if(s.off!=null&&!p&&(s.y<=0||s.on))s.put=.001}
  dip=near(dip,s.y>.004?-.022:0,8,dt)
 }
 // ── On its pins ──────────────────────────────────────────────────────
 const P=V(),o=V(),dir=V(),onto=(v,a,x,y)=>v.set(pin.x+cos(a)*x,y,pin.z+sin(a)*x).project(camera),c0=V(),c1=V(),c2=V(),c3=V()
 // How much further round it a pointer means that has gone from one place of the
 // picture to another: along the way the taken point goes in the picture. Not
 // where the pointer is counts but how it moves, for the feet move as well.
 const along=(r0,r1,x,y)=>{
  const a=clamp(press.goal,.05,SWING.most-.05),k=camera.aspect;c2.copy(r0.origin).add(r0.direction).project(camera);c3.copy(r1.origin).add(r1.direction).project(camera).sub(c2);onto(c0,a,x,y);let best=0
  // Open, or shut: whichever of the two the pointer goes along.
  for(const q of [.28,-.28]){const e=clamp(a+q,-.05,SWING.most+.05)-a;onto(c1,a+e,x,y);const jx=(c1.x-c0.x)/e*k,jy=(c1.y-c0.y)/e,g=(c3.x*k*jx+c3.y*jy)/(jx*jx+jy*jy+.03);if(g*q>0&&abs(g)>abs(best))best=g}return best
 }
 function swing(dt){
  const p=press;let f=0
  if(p?.ray){
   // Only what the hand moves counts, not what the feet move under it.
   if(p.heave&&now-p.heave<.7&&s.a<SWING.stay+5*RAD)p.goal=s.a+.09;p.rise*=exp(-dt*1.1);p.side*=exp(-dt*3)
   p.goal=clamp(p.goal,s.a-.55,s.a+.55);if(p.kind==='finger')p.goal=p.back>0?max(p.goal,s.a):min(p.goal,s.a);const d=(p.goal-s.a)*p.u
   if(p.kind==='finger'){
    // It can only push. Resting there it leans a little, drawn along it pushes.
    const lean=15*smoothstep(p.t,0,.20);f=p.back*clamp(max(p.back*(d*300-s.w*p.u*6),lean),0,FINGER)*(p.t>0?1:0)
   }else{
    const pull=p.drag?0:14*smoothstep(p.t,.08,.46)*(s.shut||p.was||p.tap?1:0);f=clamp(d*420-s.w*p.u*46+pull,-ARM,ARM)*(p.t>0?1:0)
    // The thumb lifts the latch before the arm pulls.
    if(s.shut){s.lift=near(s.lift||0,p.t>0?1:0,22,dt);if(s.lift>.8){s.shut=false;p.was=true;s.free=now;iron(.42,pan(pin.x+W),2050,.8);tell('latch up')}f=0}
   }
  }
  // A short touch is one small push.
  if(p?.tap&&p.t>(p.kind==='finger'?.30:.55))press=null
  // It rises on its pins as far as the wall lets it, and drops back.
  {const up=p?.heave&&now-p.heave<.7&&s.a<SWING.wide?1:0,y=PIN.seat+.013*up,was=s.y;s.y=up?near(s.y,y,9,dt):max(PIN.seat,s.y-.35*dt);if(up&&!s.heft){s.heft=true;say.breath(rnd(330,410),.045,.30,0,.6,0);say.tone(rnd(300,340),.02,.09,0,280,pan(pin.x),.01)}if(!up&&s.heft&&s.y<=PIN.seat&&was>PIN.seat){s.heft=false;iron(.34,pan(pin.x),1290,1.2);wood(.16,pan(pin.x+.3),.9);dipv+=.02}}
  s.force=f;const I=SWING.inertia
  for(let i=0;i<4;i++){
   const h=dt/4;let t=f*(p?.u||0)-SWING.wet*s.w+(s.a>SWING.stay?SWING.hang*.8*sin((SWING.open-s.a)*2.4):-SWING.hang*sin(s.a-SWING.rest)),c=0
   if(s.shut)break
   // The latch rides up its hook before it can fall behind it.
   const ride=s.a<SWING.ramp&&s.a>SWING.home&&!p?.was&&!(now-(s.free||-9)<.5);if(ride)t+=SWING.catch/(SWING.ramp-SWING.home)*(s.w>0?.4:1)
   const free=s.w+t/I*h,dry=(SWING.dry+.26*creak(s.a)[0])/I*h;s.w=abs(free)<=dry?0:free-sign(free)*dry;s.a+=s.w*h
   if(ride&&!s.riding){s.riding=true;iron(.10+.2*min(1,-s.w),pan(pin.x+W),1640,.6);tell('latch rides',+s.w.toFixed(2))}if(!ride&&s.a>SWING.ramp)s.riding=false
   if(s.a<=SWING.home&&s.w<-.004&&!(now-(s.free||-9)<.5)){
    const k=-s.w;s.a=0;s.riding=false
    if(k>1.9&&!s.slam){s.slam=true;s.w=k*.22;s.a=SWING.home;wood(1,pan(pin.x+W*.6),.8);dipv-=.12;tell('slam',+k.toFixed(2));break}
    s.slam=false;s.shut=true;s.w=0;s.lift=0;s.lv=0;s.latch=.20;s.fell=0;const v0=clamp(.22+k*.75,.2,1);wood(v0,pan(pin.x+W*.6),.86);say.tone(54,.18*v0,.22,.004,41,pan(pin.x+W/2),.006);dipv-=.05*v0;game.puff?.(pin.x+W,.02,pin.z+.05,.2*v0);tell('shut',+k.toFixed(2))
   }
   if(s.a<0){s.a=0;s.w=max(0,s.w)}
   if(s.a>=SWING.most){s.a=SWING.most;if(s.w>.1)wood(min(.8,s.w*.5),pan(pin.x),1.1);s.w*=-.12}
  }
  // The latch: a bar on a pin. Up on the ramp, then down behind the hook.
  const ride=s.a<SWING.ramp&&!s.shut?smoothstep(SWING.ramp-s.a,0,(SWING.ramp-SWING.home)*.8)*.22:0
  if(s.shut&&!(s.lift>.02)){s.fell+=dt;if(s.fell>.035){s.lv-=34*dt;s.latch+=s.lv*dt;if(s.latch<=0){s.latch=0;const k=-s.lv;if(k>.35){iron(min(.9,k*.34),pan(pin.x+W),1720,1.1);if(k>1.5){wood(.10,pan(pin.x+W),1.9);tell('latch falls',+(now).toFixed(2))}}s.lv=k>.35?k*.30:0}}}
  else s.latch=near(s.latch,max(ride,(s.lift||0)*.24),30,dt)
  if(!s.shut&&!press)s.lift=near(s.lift||0,0,12,dt)
  // Iron on iron, stick and slip: one small cry for every step of it.
  const [k,hz]=creak(s.a),w=abs(s.w);creaked+=w*dt/RAD*(k>.12?1:.25);if(creaked>.42){creaked=0;const g=k*clamp(w*2.2,.12,1);if(g>.04){const f2=hz*(1+.25*min(1,w))*rnd(.97,1.03);say.tone(f2,.030*g,rnd(.035,.07),0,f2*rnd(.94,1.08),pan(pin.x),.004);say.tone(f2*2.02,.013*g,.03,0,f2*2.1,pan(pin.x),.003)}else if(w>.05)say.breath(rnd(260,420),.020*min(1,w),.08,0,.7,pan(pin.x))}
  dip=near(dip,0,8,dt)
 }
 function takeOff(r){
  // What is drawn from here on is drawn along the wall, and not in the air
  // before it: the body comes closer than that.
  const p=press;Object.assign(s,{state:'lift',in:1,e:0,y:PIN.seat+.004,vy:.05,ve:0,w:0,roll:0,twist:0,up:true,off:s.a,put:0,turn:0,hv:p.v});p.kind='grab';p.z=pin.z+.05;p.on=null;p.ray=r;p.off=true
  iron(.22,pan(pin.x),1500);say.breath(rnd(330,410),.05,.45,0,.6,0);tell('off its pins')
 }
 const ray=new T.Raycaster(),inv=new T.Matrix4(),plane=new T.Plane(),hit=V()
 // ── What a pointer means ─────────────────────────────────────────────
 // As far as this beside a thing is still the thing: 24 pixels for a mouse, 44
 // for a thumb. In parts of half the height of the picture.
 const MARGIN=()=>2*lerp(44/844,24/720,wide()),tipd=V()
 // How far the pointer is from this place of the door, in the picture.
 const apart=(r,x,y)=>{P.set(x,y,.0).applyMatrix4(leaf.matrixWorld);if(o.copy(P).sub(r.origin).dot(r.direction)<.1)return 9;P.project(camera);tipd.copy(r.origin).add(r.direction).project(camera);return hypot((P.x-tipd.x)*camera.aspect,P.y-tipd.y)}
 function outline(r){
  let d=MARGIN(),at=null;const see=(x,y)=>{const e=apart(r,x,y);if(e<d){d=e;at=[x,y]}}
  for(let i=0;i<=36;i++){see(W,H*i/36);see(0,H*i/36);if(i%2){see(W*i/36,H);see(W*i/36,0)}}
  if(!at)return null;const point=V(...at,.006).applyMatrix4(leaf.matrixWorld);return {point,distance:point.distanceTo(r.origin),u:clamp(at[0],.05,W),v:clamp(at[1],.1,H)}
 }
 // Its free edge is what one sees as an edge: a door that stands wide open is
 // nearly nothing but edge.
 const edgy=(r,h)=>{if(h.u>W-.20)return true;const m=MARGIN();for(let y=-.16;y<=.16;y+=.04)if(apart(r,W,clamp(h.v+y,0,H))<m)return true;return false}
 const api={
  name:'door',group,leaf,want,bow,s,log:null,get dip(){return dip},get phase(){return s.state==='hung'?(s.shut?'shut':'hung')+(press?' '+press.kind:''):s.state+(press?' held':'')},
  pick(r){ray.set(r.origin,r.direction);ray.far=3.6;const h=ray.intersectObject(leaf,true)[0];if(!h)return outline(r);const l=h.point.clone().applyMatrix4(inv.copy(leaf.matrixWorld).invert());return {point:h.point,distance:h.distance,u:clamp(l.x,.05,W),v:clamp(l.y,.1,H)}},
  down(r,h){
   s.put=0;s.laid=false;const hung=s.state==='hung',edgeish=hung&&edgy(r,h);press={u:h.u,v:h.v,t:0,age:0,rise:0,side:0,ray:r,goal:s.a,drag:false,back:n.setFromMatrixColumn(leaf.matrixWorld,2).dot(o.copy(r.origin).sub(h.point))<0?1:-1,kind:!hung?'grab':s.shut||edgeish?'edge':'finger'}
   if(press.kind==='edge'){press.v=clamp(h.v,.75,1.35);press.off=press.v-h.v;if(s.shut){press.v=1.04;press.u=W-.03}}
   if(!hung){press.on=null;press.z=h.point.z;tell('taken')}
   return true
  },
  move(r,still){
   const p=press;if(!p)return
   if(p.kind==='grab'){plane.set(V(0,0,1),-p.z);const c=r.intersectPlane(plane,hit);if(!c)return;
    // In a narrow picture there is little room for a thumb: the door goes further
    // than the thumb does. And from close by a small way up is a way up too.
    if(!p.on||!p.t)p.x=s.e;if(!p.on)p.up=s.y+(p.off?.095:0);else if(!still){const g=lerp(1.6,1,wide());p.x+=(c.x-p.on.x)*g;p.up+=(c.y-p.on.y)*max(1,.95/max(.4,r.origin.z-p.z));if(abs(c.x-p.on.x)+abs(c.y-p.on.y)>1e-4)p.drag=true}(p.on??=V()).copy(c)}
   if(p.kind!=='grab'&&!still){const go=along(p.ray,r,p.m??p.u,p.v);p.goal+=go;if(abs(go)>1e-4)p.drag=true
    // A finger can only push. Whoever draws the other way wants to pull: the hand
    // slides to the free edge and takes hold there.
    if(p.kind==='finger'){p.draw=clamp((p.draw||0)-go*p.u*p.back,0,.5);if(p.draw>.030){Object.assign(p,{kind:'edge',goal:s.a-p.back*p.draw/p.u,m:p.u,u:W-.03,v:clamp(p.v,.85,1.3),was:true,drag:true,t:0,asked:false});s.w*=.5;tell('takes the edge')}}
    // Drawn upwards by its edge it comes off its pins, when it stands wide open.
    // Before that it only rises a little on them, and opens under the pull until
    // it is wide enough. Whatever goes upwards never shuts it.
    if(p.kind==='edge'&&!s.shut&&s.a>.20&&p.t>0){
     const l=hypot(p.ray.origin.x-pin.x-cos(s.a)*p.u,p.ray.origin.z-pin.z-sin(s.a)*p.u),y=q=>q.origin.y+q.direction.y/hypot(q.direction.x,q.direction.z)*l,rise=y(r)-y(p.ray),turn=go*p.u
     if(rise>0&&rise>abs(turn)*.35)p.goal-=min(0,go);else p.side+=abs(turn);p.rise=max(0,p.rise+rise)
     if(p.rise>(s.a<SWING.wide?.05:.09)&&p.rise>p.side*1.2){if(s.a>=SWING.wide){if(!p.low){takeOff(r);return}}else{p.low=true;p.heave=now;p.rise=min(p.rise,.13)}}
     else if(p.low&&s.a>=SWING.stay){p.low=false;p.rise=p.side=0}
     if(p.low&&s.a>=SWING.stay){p.low=false;p.rise=p.side=0}
    }
   }
   p.ray=r
  },
  up(){const p=press;if(p&&p.kind!=='grab'&&!p.drag&&(p.age<.4||!p.t)&&s.state==='hung')p.tap=true;else{if(p?.kind==='grab'){if(s.off!=null&&s.e>.036)s.put=.001;else if(p.on&&!s.in&&s.e<.10&&p.up>.058)s.end=.001}if(p)s.eyes=now;press=null}},hover(){},turn(){},
  tick(dt){
   now+=dt
   // The feet first, then the hands.
   if(press){press.age+=dt;if(press.t>0||press.asked&&(game.there?.()??true)&&hypot(bow.stand.x-game.eye.x,bow.stand.z-game.eye.z)<.46)press.t+=dt}
   if(s.state!=='hung'){s.state=s.y>.004?'lift':press?'walk':s.back>.05?'lean':'walk';carried(dt)}else swing(dt)
   dipv+=(-14*dipv)*dt;dip+=dipv*dt
   set()
   want.right=want.left=null;bow.k=0;bow.look=null;bow.deep=.5;bow.fast=s.state==='hung'?2.3:1.9
   const p=press;bow.at.set(pin.x+s.e+cos(s.a)*W*.5,1.1,pin.z+sin(s.a)*W*.5+.08);bow.stand.x=pin.x+s.e+lerp(.36,.44,wide());bow.stand.z=pin.z+lerp(1.16,1.12,wide())
   // One holds it as near as arms are long, and looks where it has to go: at the
   // pins, and at the edge that comes towards them. Close to them one stands
   // with the head on the hinge side: its eyes and the pins below them are what
   // matters now.
   if((p||s.put)&&s.state!=='hung')s.eyes=now;const at=s.state==='hung'?0:1-smoothstep(abs(s.e),.05,.26),far=hypot(bow.stand.x-game.eye.x,bow.stand.z-game.eye.z)
   if(s.state!=='hung'){
    if(at){bow.stand.x=lerp(bow.stand.x,pin.x+.10,at);bow.stand.z=lerp(bow.stand.z,pin.z+lerp(.98,.80,wide()),at);bow.at.lerp(eyes.set(pin.x-.05,1.4,pin.z),at)}
    if(now-(s.eyes??-9)<1.4&&(s.e>.16||p||s.end||s.put))bow.look=eyes.set(pin.x+lerp(lerp(.46,.60,wide())*s.e+.05,.09,at),lerp(1.30,1.43,at),pin.z)
    // Wide open it is held by its free edge and one stands before that. Turned to
    // the wall it is held by its ledge.
    const g=smoothstep(s.a,45*RAD,70*RAD);if(g){const c=cos(s.a)*(W-.03),n=sin(s.a)*(W-.03);bow.stand.x=lerp(bow.stand.x,pin.x+s.e+lerp(c+.06,.78,wide()),g);bow.stand.z=lerp(bow.stand.z,pin.z+n+lerp(.90,.82,wide()),g)}
   }
   if(s.state!=='hung'&&(p||s.put||s.end||s.y>.004||s.back<.05)||s.state==='hung'&&now-s.seat<.35){
    const y=clamp(s.hv??1.2,.9,1.3);want.left=s.a>47*RAD?edge(Lw,-1,true,y-.30,'pull too'):under(Lw,-1,.20,'ledgeL');want.right=s.a>52*RAD?edge(Rw,1,true,y,'pull'):under(Rw,1,lerp(.50,.64,wide()),'ledgeR');bow.k=.45
   }
   else if(p){
    const reach=clamp(abs(s.force||0)/FINGER,0,1)
    if(p.kind==='finger')want.right=finger(Rw,1,p.u,clamp(p.v,.7,1.45),.004*reach,p.back<0?'push':'push back',p.back);else{want.right=edge(Rw,1,true,p.v,'pull');if(s.a>SWING.wide)want.left=edge(Lw,-1,true,clamp(p.v,.9,1.3)-.30,'pull too')}
    bow.at.set(pin.x+cos(s.a)*p.u,p.v,pin.z+sin(s.a)*p.u);
    // Out of the way of a door that comes towards you, after one that goes.
    // Where the hand is, there one looks: a narrow picture does not show both
    // the pins and the free edge.
    const side=cos(s.a)*p.u;bow.stand.x=pin.x+lerp(side-.10+.16*smoothstep(s.a,.5,1.3),.48+.30*smoothstep(s.a,.7,1.5),wide());bow.stand.z=pin.z+max(1.0,sin(s.a)*p.u+lerp(.90,.82,wide()));bow.k=.5
   }
   // With empty hands one steps back until the whole frame and the free edge are
   // in the picture, however far it stands open. Nobody loses a door.
   if(!p&&!bow.k&&now-max(s.eyes??-9,s.seat)>(s.state==='hung'?lerp(.30,1.1,wide()):1.4)){
    const w=wide();bow.k=.4;bow.deep=0;bow.fast=1.2
    if(s.state!=='hung'){bow.stand.x=pin.x+lerp(.76,.70,w);bow.stand.z=pin.z+lerp(2.48,1.65,w)}
    else{
     const x=lerp(.62+.30*smoothstep(s.a,.7,1.6),.72,w),z=lerp(lerp(1.70,2.68,smoothstep(s.a,.8,1.9)),lerp(1.50,1.66,smoothstep(s.a,.6,1.3)),w);bow.stand.x=pin.x+x;bow.stand.z=pin.z+z
     let lo=9,hi=-9;for(const [a,b] of [[-.04,0],[1.0,0],[cos(s.a)*W,sin(s.a)*W]]){const t=Math.atan2(pin.x+a-game.eye.x,game.eye.z-pin.z-b);lo=min(lo,t);hi=max(hi,t)}
     const t=clamp((lo+hi)/2,-.7,.3),d=2;bow.look=eyes.set(game.eye.x+sin(t)*d,game.eye.y-.266*d,game.eye.z-cos(t)*d)
    }
   }
   // The arms are out when the feet are there, not before.
   for(const w of [want.right,want.left])if(w)w.time=max(w.time,min(.95,.12+far*(s.state==='hung'?.50:.72)))
   if(p)p.asked=!!(want.right||want.left)
  },
  refresh(){Object.assign(s,{state:'lean',e:start,y:0,a:0,back:7*RAD,roll:0,twist:0,w:0,vy:0,ve:0,held:0,latch:0,shut:false,in:0,halt:0,up:false,end:0,hop:0,off:null,put:0,laid:false,turn:0,seat:-9});press=null},dispose(){scene.remove(group)}
 }
 set();return api
}
