import * as T from 'three'
import {maker,V,UP,clamp,lerp} from './yardKit.js'
import {rod} from './pinch.js'
import {knock,chime} from './knock.js'
import {tilt} from './solarGlass.js'

// The brass pointer sits above the crank, where it can be read from the path.
// One division either side of the centre is the play in the locking pin.
const travel=.1
const reading=error=>clamp(error*2.6,-1.08,1.08)
function panelGauge(game,panel){
 const m=maker(game,271),brass={kind:'brass',c:0xd2a453,wear:.7},ink=0x302924
 m.board(.17,.114,.042,{at:[0,0,0],kind:'iron',c:0x37433f,edge:.013})
 m.board(.159,.104,.008,{at:[0,0,.019],...brass,edge:.004})
 m.board(.147,.092,.005,{at:[0,0,.022],c:0xefe5be})
 for(const x of [-.078,.078])for(const y of [-.043,.043]){
  m.put(new T.CylinderGeometry(.003,.003,.002,10),{at:[x,y,.024],turn:[Math.PI/2,0,0],c:0x908a7a,kind:'iron'})
  m.put(new T.BoxGeometry(.004,.0009,.001),{at:[x,y,.025],turn:[0,0,x*13+y*4],c:ink})
 }
 const axis=-.031,arc=(r,a,z)=>[r*Math.sin(a),axis+r*Math.cos(a),z]
 const green=reading(travel)
 m.put(new T.RingGeometry(.054,.068,24,1,Math.PI/2-green,green*2),{at:[0,axis,.025],c:0x1a7551})
 for(let i=-8;i<=8;i++){
  const a=i*green/2
  m.rod(arc(i%2?.06:.055,a,.0257),arc(.068,a,.0257),.00092,{c:Math.abs(i)<2?0xffffdc:ink,edges:5})
 }
 // A wire comes off the back of the case into the channel in the frame.
 m.pipe([[.026,-.012,-.02],[.024,-.034,-.051],[-.01,-.062,-.052],[-.086,-.074,-.033]],.004,{c:0x242521,edges:6})
 const dial=m.done(panel,'Panel inclinometer')
 dial.position.set(1.114,.453,.093)
 m.rod([0,0,0],[0,.064,0],.0024,{c:0xb32914,edges:6})
 m.put(new T.CylinderGeometry(.007,.007,.004,16),{at:[0,0,.002],turn:[Math.PI/2,0,0],...brass})
 const needle=m.one(dial,'Pointer',{shadow:false})
 needle.position.set(0,axis,.029)
 return error=>{needle.rotation.z=reading(error)}
}

export function panelDrive({game,state:s,hands,world,save,sound}){
 const {panel,stand,crank,pin}=game.props,pan=p=>hands.pan(p),near=p=>hands.near(p)
 const tmp=V(),tmp2=V(),q=new T.Quaternion()
 const glass=game.solar,out=()=>!s.farm||s.farm.cargo>=3
 const G={x:0,y:0,idle:0,pinned:null,by:null,smear:0}
 const indicate=panelGauge(game,panel),error=()=>panel.rotation.x-tilt(s.day)
 const pane=hands.press('solar glass',panel,{material:'glass',size:1.2,cursor:'open',when:out,box:new T.Box3(V(-1.06,-.69,-.04),V(1.06,.69,.07)),shape:R=>[R.ColliderDesc.cuboid(1.06,.69,.05).setTranslation(0,0,.01),R.ColliderDesc.cuboid(.085,.057,.026).setTranslation(1.114,.453,.093)],
  sign:()=>glass.dirtyGlass()?'sweep':null,grabbed(h){reachFor(h.point)},tap(h){if(h)wipe(h.point,.24);return true},act(h){wipe(h.point,.3)},
  rub(dx,dy,g){
   // The flat of a hand, wherever it is dragged across the glass.
   const h=hands.look?.()||hands.hover;if(h?.thing===pane)wipe(h.point,.15);else{G.x+=dx*.0024;G.y-=dy*.0024;wipe(null,.15)}}})
 function reachFor(p){tmp.copy(p);panel.worldToLocal(tmp);G.x=tmp.x;G.y=tmp.y}
 function wipe(p,r){if(p)reachFor(p);const n=glass.brush(G.x,G.y,r);G.idle=.8;if((G.smear+=1)%5===0)sound('cloth',.12,{pan:G.x*.4});if(n)world.emit('leaf',{at:panel.localToWorld(tmp2.set(G.x,G.y,.08)),n:Math.min(3,n),dir:V(0,.4,1),speed:.7,spread:.7,size:.7})}
 const ends=[-.3,-1.12],angle=v=>clamp(-.78-v*.052,ends[1],ends[0]),turns=a=>(-.78-a)/.052
 // A geared crank has two hard stops. A circle around its axle must still
 // turn it the same way when the handle passes behind the frame.
 const wind=hands.spin('panel crank',crank,{axis:V(1,0,0),material:'brass',size:.3,when:out,
  wheel:.33,facing:()=>game.camera.position.x>stand.position.x+crank.position.x?-1:1,
  min:turns(ends[0]),max:turns(ends[1]),mass:.36,bounce:0,friction:16,drag2:9,
  sign:'turn',cursor:'turn',act(){wind.tap()},
  dropped(){wind.v=0;hands.store(lock)},
  rested(){glass.refresh();hands.store(lock)},
  tap(){
   if(wind.value<=wind.min+.1)G.way=1
   if(wind.value>=wind.max-.1)G.way=-1
   wind.goal=clamp(wind.value+(G.way||-1)*1.4,wind.min,wind.max)
   return true
  },
  knob:{at:[0,0,0],axis:[1,0,0],out:[0,1,0],r:.0145,as:'bar',cloud:rod(.0145,.1),now(p,q){crank.localToWorld(p.set(.09,.237,0));crank.parent.getWorldQuaternion(q)}},
  box:new T.Box3(V(-.03,-.026,-.035),V(.19,.272,.035)),shape:R=>[R.ColliderDesc.cylinder(.13,.025).setTranslation(0,.12,0),R.ColliderDesc.cuboid(.1,.035,.035).setTranslation(.09,.237,0)]})
 {const draw=wind.pose;let tooth=0
  wind.pose=a=>{
   // The pin holds the whole thing still.
   if(G.pinned&&G.live){
    if(Math.abs(a-G.held)>.01&&world.now-(G.clack||0)>.25){G.clack=world.now;knock('iron','iron',.25,.7,pan(stand.position),near(stand.position))}
    wind.goal=null;wind.v=0;wind.value=a=G.held
   }
   draw(a);if(!G.live)return
   const nearSun=Math.abs(error())<travel
   panel.rotation.x=angle(a);indicate(error())
   if(!nearSun&&Math.abs(error())<travel)chime(968,.08,'glass',pan(stand.position),near(stand.position))
   if(pane.body){pane.body.setNextKinematicRotation(panel.getWorldQuaternion(q));hands.physics.movers.add(pane);G.still=.3}
   const k=Math.floor(a*1.6);if(k!==tooth){tooth=k;knock('iron','brass',.12+.05*Math.random(),.6,pan(stand.position),near(stand.position));glass.refresh?.()}
  }}
 const lock=hands.press('panel pin',pin,{material:'brass',size:.1,when:out,cursor:'push',shape:R=>[R.ColliderDesc.cuboid(.05,.05,.17).setTranslation(0,0,-.17)],sign:()=>G.pinned?'unlock':'lock',
  keep:()=>[+G.pinned,Math.round(panel.rotation.x*1000)/1000,s.day],
  tap(){setPin(!G.pinned);return true},act(){setPin(!G.pinned)}})
 function setPin(on){
  G.pinned=on;G.held=wind.value;G.slide=1;sound('pin',.6,{pan:pan(stand.position)});knock('brass','iron',.4,.7,pan(stand.position),near(stand.position))
  if(on&&Math.abs(error())<travel&&s.aligned!==s.day){
   // Square to the sun. The lamp on the table takes the charge.
   s.aligned=s.day;chime(1320,.1,'glass',pan(stand.position));world.emit('spark',{at:panel.localToWorld(tmp.set(.9,.5,.08)),n:3,dir:UP,speed:.3,spread:.6,size:.5});G.by=1;hands.store(lock);save();game.apply?.(s);return
  }
  hands.store(lock);save()
 }
 const synced=glass.sync
 function movePin(){
  if(!lock.body)return
  lock.body.setNextKinematicTranslation(pin.getWorldPosition(tmp))
  hands.physics.touch()
 }
 function mine(){
  const k=s.things?.['panel pin']?.[1],now=k&&k[2]===s.day;G.live=false
  G.pinned=now?!!k[0]:s.aligned===s.day
  panel.rotation.x=now?k[1]:G.pinned?tilt(s.day):-.78
  wind.v=0;wind.goal=null;wind.value=turns(panel.rotation.x);G.held=wind.value;wind.pose(wind.value);pin.position.z=G.pinned?.073:.298;G.live=true
  indicate(error());glass.refresh()
  if(pane.body){
   pane.body.setNextKinematicRotation(panel.getWorldQuaternion(q))
   wind.body.setNextKinematicRotation(crank.getWorldQuaternion(q))
   movePin()
  }
 }
 glass.sync=()=>{synced();mine()}
 // A spinning handle saves its angle modulo a turn. The pin remembers the
 // actual pitch, including any whole turns, so restore it last.
 lock.restore=mine
 mine()
 let lent=false
 function solar(dt){
  // The older activity moves the same crank and pin. What it leaves is what stands.
  if(hands.task?.kind==='solar'){lent=true;return}
  if(lent){lent=false;if(s.aligned===s.day&&s.things)delete s.things['panel pin'];mine()}
  if(G.slide>0){
   G.slide=Math.max(0,G.slide-dt*5)
   pin.position.z=lerp(G.pinned?.073:.298,pin.position.z,G.slide)
   movePin()
  }
  if(G.idle>0&&(G.idle-=dt)<=0)glass.commit()
  if(G.still>0&&(G.still-=dt)<=0){hands.physics.movers.delete(pane);hands.store(lock);hands.shadow()}
 }
 return {G,wind,setPin,solar}
}
