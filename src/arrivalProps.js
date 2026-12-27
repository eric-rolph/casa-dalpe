import * as T from 'three'
import {dice,sculpt,capsule,melt,dent} from './craft.js'
import {ware} from './ware.js'
import {breath,tone,heard} from './sound.js'
import {ground} from './world.js'
import {turned} from './clasp.js'

// The few things that came up the track in a rucksack, and what the packers
// tucked into the kitchen crate. Each of them is one object with one history.
// It waits by the path, then in the crate, then in its place at camp.
const {clamp,lerp}=T.MathUtils,V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0)
const rand=(a,b)=>a+Math.random()*(b-a)
export function props({state:s,hands,world,sound,shop,field}){
 const {goods,tinder}=field,{kit}=shop,at=t=>[hands.near(t.root.position),hands.pan(t.root.position)]
 const say=(t,name,vol)=>{const [n,p]=at(t);sound(name,vol*n,{pan:p})}

 // ── Work gloves ──────────────────────────────────────────────────────
 // Dipped orange rubber over a grey knitted back. Fingers half curled, the
 // way they dry.
 let mould=null
 function glove(){
  if(mould)return mould
  const tips=[[-.034,.03,.062],[-.0115,.036,.074],[.0115,.034,.071],[.033,.026,.055]],root=[-.031,-.0105,.0105,.031]
  const f=(x,y,z)=>{
   const px=x/.043,py=(y-.017)/.0165,pz=(z+.012)/.05;let d=(Math.pow(Math.abs(px)**3+Math.abs(py)**2.4+Math.abs(pz)**3,1/3)-1)*.0165
   for(let i=0;i<4;i++){const a=[root[i],.02,.026],m=[root[i]*1.06,.027,.026+(tips[i][2]-.02)*.55],e=[root[i]*1.02,.012+i%2*.002,tips[i][2]+.013];d=melt(d,Math.min(capsule(x,y,z,a,m,.0118,.0108),capsule(x,y,z,m,e,.0108,.0092)),.007)}
   d=melt(d,Math.min(capsule(x,y,z,[-.036,.014,-.03],[-.058,.013,.002],.0128,.0115),capsule(x,y,z,[-.058,.013,.002],[-.054,.012,.027],.0115,.0098)),.012)
   // A cuff that stands open, ribbed all round.
   const a=Math.atan2(y-.018,x),r=Math.hypot(x/1.42,(y-.018)*1.12),wall=Math.abs(r-.0205-.0009*Math.sin(a*22))-.0026,c=Math.max(wall,Math.abs(z+.078)-.024)
   d=melt(d,c,.008);if(z<-.062)d=Math.max(d,-(r-.0172));return d+.0006*Math.sin(x*310)*Math.sin(z*290)
  }
  return mould=sculpt(f,[-.076,-.004,-.108,.052,.05,.092],.0036)
 }
 function gloves(homes){
  const g=new T.Group(),k=ware(19)
  g.name='Work gloves'
  // Where rubber ends and knit begins is drawn by the pixel, not by the mesh.
  for(const [x,z,y,tilt,flip] of [[-.045,0,.16,0,1],[.052,.018,-.32,.1,-1]]){
   const geo=glove().clone()
   if(flip<0){const i=geo.index.array;for(let j=0;j<i.length;j+=3){const a=i[j];i[j]=i[j+1];i[j+1]=a}}
   k.put('glove',geo,{at:[x,flip<0?.012:0,z],rot:[0,y,tilt],scale:[flip,1,1],drift:0})
  }
  const pair=k.mesh('Work gloves/knit',true);pair.userData.surface='cloth';g.add(pair)
  const away=new T.Quaternion().setFromEuler(new T.Euler(.25,PI,0))
  const t=goods('work gloves',g,{material:'cloth',mass:.16,shape:'box',hold:[.2,-.22,-.44],hang:V(0,.02,-.1),hangTurn:new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),hangLength:.16,sail:.1,sign:'shake',gripOut:[0,1,0],gripTurn:away.clone()},homes,{seat:.42})
  // Shake the straw and grit out of them. Now and then somebody is at home.
  let full=2,damp=0
  t.use=()=>{t.shook=.5;say(t,'cloth',.6);if(full>0){world.emit('soil',{at:t.root.position,n:6*full,dir:V(0,-1,0),speed:.5,spread:.6,size:.7});world.emit('chip',{at:t.root.position,n:3*full,dir:V(0,-1,0),speed:.4,spread:.6,color:0xd9bd73,size:.7});if(full===2&&!world.inside(t.root.position))setTimeout(()=>field.reveal('beetle',t.root.position),260);full--}}
  t.act=()=>t.use();t.dawn=()=>{full=Math.min(2,full+1)}
  const tick=t.tick
  t.tick=(dt,n)=>{
   tick?.(dt,n);if(t.shook>0){t.shook-=dt;t.gripTurn.setFromEuler(new T.Euler(0,0,Math.sin(n*42)*Math.max(0,t.shook))).multiply(away)}
   if((t.look=(t.look||0)-dt)>0)return;t.look=.5
   if(world.sky().rain&&world.exposed(t.root.position,t))damp=Math.min(1,damp+.05)
   else if(damp>0&&world.heat(t.root.position)>.15){damp-=.05;world.emit('steam',{at:t.root.position,n:1,dir:UP,speed:.2,spread:.3,size:.7})}
  }
  return t
 }

 // ── Steel flask and its cup ──────────────────────────────────────────
 function flask(homes,cupHomes){
  const steel=0xb9bdbc,k=kit()
  k.lathe('metal',0xb4b9ba,[[0,0],[.033,0],[.0375,.003],[.0385,.008],[.0385,.018],[.0378,.02],[.0385,.022],[.0385,.186],[.0372,.197],[.031,.211],[.0268,.219],[.0262,.226]],72)
  k.lathe('metal',0x8d918f,[[.0262,.226],[.0262,.24],[.0236,.241],[.0236,.224],[0,.223]],40)
  k.lathe('hide',p=>new T.Color(0x27504a).multiplyScalar(.85+.2*Math.sin(p.x*70+p.y*30)*Math.sin(p.z*90)),[[.0388,.05],[.0398,.052],[.0399,.066],[.0398,.148],[.0388,.15]],44)
  for(const y of [.23,.234,.238])k.ring('metal',0x7b7f7e,.0264,.0006,[0,y,0],[PI/2,0,0],32)
  // Two dents and a scratched ring where it has stood on stone.
  const body=k.done('Steel flask');dent(body,p=>{const d=Math.exp(-(((p.x-.03)**2+(p.y-.165)**2+(p.z-.024)**2)/.00022))*.0036+Math.exp(-(((p.x+.037)**2+(p.y-.03)**2+p.z**2)/.00013))*.003,r=Math.hypot(p.x,p.z)||1;p.x*=1-d/r;p.z*=1-d/r})
  k.lathe('glaze',0x2a2826,[[0,.224],[.0205,.224],[.0208,.246],[.0188,.249],[0,.249]],28);k.rod('glaze',0x3a3734,[-.012,.2515,0],[.012,.2515,0],.0026,.0026,8)
  const plug=k.done('Stopper',body)
  const ck=kit();ck.lathe('metal',0xb8bcbd,[[0,.0012],[.0262,.0012],[.0282,0],[.0296,.002],[.0332,.051],[.0341,.0565],[.0334,.0585],[.0322,.057],[.0282,.004],[0,.0034]],44)
  ck.ring('metal',0x8d918f,.0318,.0008,[0,.034,0],[PI/2,0,0],36)
  const cupRoot=ck.done('Flask cup'),lid=cupRoot.clone();lid.position.set(0,.268,0);lid.quaternion.setFromAxisAngle(V(1,0,0),PI);body.add(lid)
  const cup=goods('flask cup',cupRoot,{material:'tin',mass:.09,shape:'tub',wall:.004,hold:[.16,-.16,-.38],grip:'wrap',gripAt:[0,.022,0],gripAxis:[0,1,0]},cupHomes,{seat:.4})
  world.vessel(cup,{radius:.0325,floor:.004,rim:.055,taper:.875})
  const t=goods('steel flask',body,{material:'iron',mass:.7,shape:'can',hold:[.2,-.27,-.46],pourTilt:1.9},homes)
  world.vessel(t,{radius:.0215,floor:.02,rim:.236,level:.9,liquid:'tea',fills:false,taper:1.7})
  cup.vessel.rate=1.2
  // The cup screws down over the stopper and keeps the tea hot for a day.
  t.on=true;t.brew=.9
  const cap=()=>{const on=t.on;plug.visible=on;t.vessel.level=on?0:t.brew;t.vessel.top.visible=!on&&t.brew>.02
   lid.visible=on;cup.capped=on;t.sign=on?'open':null}
  const keep=t.keep,restore=t.restore,where=cup.when,there=t.when
  cup.when=st=>!cup.capped&&where(st)
  t.keep=()=>[t.on?1:0,Math.round((t.on?t.brew:t.vessel.level)*100)/100]
  t.restore=v=>{t.on=v?!!v[0]:true;t.brew=v?v[1]:.9;t.vessel.liquid='water';t.vessel.level=0;world.add(t,.0001,'tea');cap();ride()}
  const ride=()=>{if(t.on&&cup.body){cup.body.setEnabled(false);hands.physics.awake.delete(cup)}if(t.on){cup.shown=false;cupRoot.visible=false}}
  function unscrew(){
   if(!t.on)return
   t.on=false;const p=V(.085,.02,.03).applyQuaternion(t.root.quaternion);p.y=Math.max(p.y,.01);p.add(t.root.position)
   if(t.held){const f=V(-.17,-.1,-.3).applyMatrix4(hands.camera.matrixWorld);p.copy(f)}
   cap();cupRoot.position.copy(p);cupRoot.quaternion.identity();cupRoot.visible=true;cup.shown=true
   if(cup.body){cup.body.setTranslation(p,true);cup.body.setRotation({x:0,y:0,z:0,w:1},true);cup.body.setLinvel({x:0,y:0,z:0},true);cup.body.setAngvel({x:0,y:0,z:0},true);cup.body.setEnabled(true);cup.was=null;hands.physics.awake.add(cup)
    // The other hand puts it down in front, on a table if there is one.
    if(t.held){
     let h=null;const e=hands.camera.position,f=hands.camera.getWorldDirection(V()).setY(0).normalize()
     for(const d of [.6,.8,1])for(const a of [-.2,-.06]){const k=hands.cast(V(e.x+f.x*d+f.z*a,e.y-.1,e.z+f.z*d-f.x*a),V(0,-1,0),2.6,{skip:t});if(k&&k.normal.y>.8&&(!h||k.point.y>h.point.y+.04)&&k.thing?.kind!=='loose')h=k}
     if(h)cup.travel={from:p.clone(),q:cupRoot.quaternion.clone(),to:h.point.clone().addScaledVector(UP,.003),r:new T.Quaternion(),surface:h.surface,on:h.thing,age:0,time:.55}}
   }
   twist(1);hands.store(t);hands.store(cup);t.use=null;hands.shadow()
  }
  function screw(){t.brew=t.vessel.level;t.on=true;if(hands.held===cup)hands.release(cup);cup.vessel.level=0;cup.vessel.top.visible=false;cap();ride();twist(-1);t.use=unscrew;hands.store(t);hands.shadow()}
  const twist=d=>{const [n,p]=at(t);for(let i=0;i<4;i++){tone(1300+d*i*90,.018*n,.05,i*.085,1500+d*i*110,p,.01);breath(3000,.05*n,.05,i*.085,1.5,p)}heard('twist');if(d>0&&t.brew>.05)world.emit('steam',{at:V(0,.25,0).applyMatrix4(t.root.matrixWorld),n:5,dir:UP,speed:.2,spread:.3,size:.7})}
  t.act=()=>t.on?unscrew():null
  t.accepts=o=>o===cup&&!t.on?'turn':null;t.accept=()=>screw();cup.accepts=o=>o===t&&!t.on&&t.vessel.level<.02?'turn':null;cup.accept=()=>screw()
  t.dawn=()=>{if(t.on)t.brew=.9;else t.vessel.level=Math.max(0,t.vessel.level-.1);hands.store(t)}
  // Hot tea smokes in the cold. Drink it, or pour it where you like.
  cup.sign=(h,hit)=>cup.vessel.level<.03?null:hit?.thing?.vessel&&hit.thing!==cup?'pour':'eat'
  cup.use=hit=>{if(cup.vessel.level<.03)return;if(hit?.thing?.vessel&&hit.thing!==cup){cup.pouring=true;return}
   hands.taste(cup,{time:1.2,at:.45,tilt:.3+.5*(1-cup.vessel.level),done(){say(cup,'sip',.7);world.add(cup,-.34,cup.vessel.liquid);if(cup.vessel.level<.05){cup.vessel.level=0;cup.vessel.top.visible=false}hands.store(cup)}})}
  const ct=cup.tick;let puff=0
  cup.tick=(dt,n)=>{ct?.(dt,n)
   if(cup.shown&&cup.vessel.level>.05&&cup.vessel.liquid==='tea'&&(puff-=dt)<0&&cup.root.position.distanceToSquared(hands.camera.position)<30){puff=rand(.18,.34);world.emit('steam',{at:V(0,.05,0).applyMatrix4(cupRoot.matrixWorld),n:1,dir:UP,speed:.12,spread:.4,size:.55})}}
  const tt=t.tick;t.tick=(dt,n)=>{tt?.(dt,n);if(t.on&&(cup.shown||cup.body?.isEnabled()))ride()}
  t.use=unscrew;const rs=t.restore;t.restore=v=>{rs(v);t.use=t.on?unscrew:null};t.restore(s.things?.['steel flask']?.[7])
  // Out of sight when the flask is.
  t.vessel.rate=.15
  t.cup=cup;return t
 }

 // ── Orange bowl and spoon ────────────────────────────────────────────
 function bowl(homes,spoonHomes){
  const k=kit(),r=dice(88)
  const prof=[[0,.006],[.03,.006],[.0335,0],[.0375,.0005],[.0385,.007],[.052,.015],[.069,.032],[.0785,.052],[.0815,.066],[.0808,.0685],[.0785,.068],[.0755,.054],[.066,.034],[.049,.0175],[.03,.0115],[0,.0105]]
  k.lathe('glaze',(p,n)=>{const R=Math.hypot(p.x,p.z),inside=n.y>.12&&R<.0795&&p.y<.0675&&(n.x*p.x+n.z*p.z)<=.0005,a=Math.atan2(p.z,p.x),band=.5+.5*Math.sin(p.y*340+Math.sin(a*3)*.8)
   if(p.y<.0065&&R>.029)return new T.Color(0x9a6a4a)
   if(p.y>.0665)return new T.Color(0xb7541d)
   return inside?new T.Color(0xf0dfc0).lerp(new T.Color(0xe0b98a),.35*band*(1-R/.09)):new T.Color(0xe0701f).lerp(new T.Color(0xc4551a),.4*band)},prof,56)
  const g=k.done('Orange bowl');g.children[0].geometry.attributes.position
  const t=goods('orange bowl',g,{material:'ceramic',mass:.42,shape:'tub',wall:.008,hold:[.19,-.2,-.45]},homes,{seat:.55})
  world.vessel(t,{radius:.0765,floor:.012,rim:.064,taper:.56})
  // Struck with the spoon it rings. Fuller is lower.
  const ring=v=>{const [n,p]=at(t);hands.knock('ceramic','wood',.3*v,.12,p,n);for(const [q,g,l] of [[1,.05,.7],[2.31,.018,.4],[4.1,.008,.2]])tone((760-240*t.vessel.level)*q*rand(.996,1.004),g*v*n,l,0,undefined,p,.002);t.vessel.wave=Math.min(1,t.vessel.wave+.3)}
  const sk=kit()
  sk.add('wood',(p,n)=>new T.Color(0xb9874f).multiplyScalar(.86+.2*Math.sin(p.z*60+1)+(p.z>.06?-.2:0)),sculpt((x,y,z)=>{
   // Carved: an egg cut level, hollowed, with a soft lip and a neck that
   // runs into it.
   const lip=(a,b,k)=>-melt(-a,-b,k),egg=(Math.hypot(x,(y-.0165)/.72,(z-.093)/1.38)-.0215)*.8,hollow=(Math.hypot(x,(y-.0185)/.62,(z-.093)/1.42)-.0178)*.75
   return lip(melt(lip(egg,y-.0165,.003),capsule(x,y,z,[0,.0112,.066],[.0,.006,-.12],.0052,.0062),.012),-hollow,.0024)},[-.026,-.004,-.13,.026,.024,.128],.0017))
  const spoon=goods('carved spoon',sk.done('Wooden spoon'),{material:'wood',mass:.05,shape:'box',hold:[.16,-.17,-.4],hand:[.175,-.155,-.40],grip:'write',gripAt:[0,.0092,.012],gripAxis:[0,0,-1],gripSide:[0,1,0]},spoonHomes,{seat:.3})
  spoon.returns=1;tinder(spoon,{time:6,size:.12})
  t.accepts=o=>o===spoon?'ring':null;t.accept=o=>{o.dab=.3;ring(.7+.5*Math.random())}
  // Stand the spoon in the bowl by setting it there, or drum with it.
  spoon.use=hit=>{const o=hit?.thing,m=o?.material||hit?.surface;if(!m)return;spoon.dab=.3;const [n,p]=at(spoon);o===t?ring(1):hands.knock(m==='turf'?'turf':m,'wood',.5,o?.size||.4,p,n);o?.knocked?.(.6,'wood',spoon)}
  spoon.sign=(h,hit)=>hit&&hit.surface!=='turf'?'strike':null
  const st=spoon.tick;spoon.tick=(dt,n)=>{st?.(dt,n);if(spoon.dab>0){spoon.dab-=dt;const u=Math.sin(Math.max(0,spoon.dab)/.3*PI);spoon.hold=[.16-.07*u,-.17+.03*u,-.4-.14*u]}}
  t.spoon=spoon;return t
 }

 // ── String bag ───────────────────────────────────────────────────────
 function stringBag(homes,opts){
  const g=new T.Group(),k=kit(),prof=u=>.012+.088*Math.pow(Math.sin(PI*Math.min(1,u*.93+.04)),.72)
  const strands=14,H=.235
  for(let e of [-1,1])for(let i=0;i<strands;i++){const pts=[];for(let j=0;j<=13;j++){const u=j/13,a=i/strands*2*PI+e*u*2.1,r=prof(u)*(1+.05*Math.sin(3*a+u*9));pts.push([Math.cos(a)*r*1.06,.004+H*u,Math.sin(a)*r*.88])}k.cord(e>0?0xd9c9a2:0xcbb88f,pts,.00125,20,false,'plain')}
  // The knots of the net, a gathered mouth and two long handles.
  for(let i=0;i<strands;i++)for(let j=1;j<13;j+=1){const u=j/13,a=i/strands*2*PI+u*2.1;if((j&1)===(i&1))k.add('plain',0xb9a478,new T.OctahedronGeometry(.0024),[Math.cos(a)*prof(u)*1.06,.004+H*u,Math.sin(a)*prof(u)*.88])}
  k.ring('cord',0xc2ae84,.0265,.0032,[0,H+.003,0],[PI/2,0,0],26)
  for(const e of [-1,1])k.cord(0xc2ae84,[[-.022,H,e*.006],[-.05,H+.07,e*.012],[-.03,H+.15,e*.007],[0,H+.172,0],[.03,H+.15,e*.007],[.05,H+.07,e*.012],[.022,H,e*.006]],.003,26)
  const net=k.done('String bag',g)
  const inside=[[-.034,.045,.012],[.036,.05,-.012],[.004,.05,.045],[-.004,.108,-.016],[.02,.115,.03]].map((p,i)=>{const f=fruit(i);f.position.set(...p);f.rotation.set(i*1.3,i*2,i*.7);g.add(f);return f})
  const t=goods('string bag',g,{material:'cloth',mass:.7,shape:'can',box:new T.Box3(V(-.1,0,-.09),V(.1,.25,.09)),hang:V(0,H+.17,0),hangLength:.3,hold:[.24,-.42,-.55],sail:.5},homes,opts)
  t.count=4
  const show=()=>{inside.forEach((f,i)=>f.visible=i<t.count);net.scale.set(1-.05*(4-Math.min(4,t.count)),1,1-.07*(4-Math.min(4,t.count)));t.mass=.12+.15*t.count}
  t.keep=()=>t.count;t.restore=n=>{t.count=n??4;show()};t.restore(s.things?.['string bag']?.[7])
  // E takes one out. Anything round and small goes back in.
  t.sign=()=>t.count?'open':null
  t.act=()=>{if(!t.count)return;t.count--;show();const f=fruit(t.count),o=hands.spawn(f,{material:'fruit',mass:.15,shape:'ball',hold:[.17,-.17,-.4]});f.position.copy(t.root.position).add(V(0,.16,0));hands.scene.add(f);world.food(o,{bites:4,flesh:0xf3e6bf,radius:.024,sound:'apple'});o.round=true;say(t,'basketIn',.4);say(t,'cloth',.3);t.svx=(t.svx||0)+.8;hands.store(t);if(!hands.held&&o.body)hands.take(o);else o.body?.setTranslation(f.position,true)}
  t.accepts=o=>t.count<5&&(o.round||o.material==='fruit')&&o.size<.13&&!o.bites?'dip':null
  t.accept=o=>{t.count++;show();hands.vanish(o);say(t,'basketIn',.5);t.svz=(t.svz||0)+.8;hands.store(t)}
  t.dawn=()=>{if(t.count<4){t.count=4;show();hands.store(t)}}
  return t
 }
 // Small mountain apples, blushed on the sunny side.
 function fruit(i=0){
  const k=kit(),g=new T.SphereGeometry(1,26,20),p=g.attributes.position,a=V(),R=.0335+.002*Math.sin(i*5)
  for(let j=0;j<p.count;j++){a.fromBufferAttribute(p,j);const th=Math.atan2(a.z,a.x),y=a.y,q=1-.32*Math.exp(-((1-y)/.09))-.17*Math.exp(-((1+y)/.06)),lobe=1+.022*Math.cos(5*th)*(y<0?1:.4);p.setXYZ(j,a.x*lobe*R*(1+.04*y),y*q*R*.93,a.z*lobe*R*(1+.04*y))}
  g.computeVertexNormals()
  const base=new T.Color(0xc9b64a),red=new T.Color(0xa92a1c)
  k.add('glaze',(q,n)=>{const f=clamp(.55+.75*n.x+.12*Math.sin(Math.atan2(q.z,q.x)*26)+.1*Math.sin(q.y*200),0,1);return base.clone().lerp(red,f).multiplyScalar(q.y>R*.55?.72:1)},g)
  k.rod('plain',0x4a321c,[0,R*.5,0],[.004,R*1.08,.002],.0014,.0019,6);return k.done('Mountain apple')
 }

 // ── Coil of hemp ─────────────────────────────────────────────────────
 // Thrown, it shakes loose. E winds it again.
 function coil(id,homes,{color=0xd2b98c,turns=7,rad=.118,...o}={}){
  const g=new T.Group(),k=kit(),pts=[],r=dice(id.length*77)
  for(let i=0;i<=turns*18;i++){const a=i/18*2*PI,w=(i/18/turns-.5)*.056,q=rad+.008*Math.sin(a*2.3+i*.01)+.006*(r()-.5);pts.push([Math.cos(a)*q,.03+w+.004*Math.sin(a*3+i),Math.sin(a)*q*1.18])}
  k.cord(color,pts,.0066,turns*34)
  // Four hitches of its own end hold the coil together.
  const h=[];for(let i=0;i<=44;i++){const a=i/44*2*PI*4.4;h.push([rad+.0+Math.cos(a)*.024,.03+Math.sin(a)*.036,-.026+i*.0014])}
  h.push([rad+.04,.012,.05],[rad+.07,.008,.085],[rad+.06,.008,.13]);k.cord(color,h,.0062,120);k.rod('hide',0x8b3a22,[rad+.0605,.008,.127],[rad+.058,.008,.145],.0074,.0072,10)
  const neat=k.done(id,g)
  const lp=[];for(let i=0;i<=90;i++){const u=i/90,a=u*17+Math.sin(u*9)*.8,q=.05+.17*u+.05*Math.sin(u*31);lp.push([Math.cos(a)*q+.05*Math.sin(u*5),.0075+.007*(.5+.5*Math.sin(i*1.9))+(i%13===0?.012:0),Math.sin(a)*q*1.1])}
  k.cord(color,lp,.0066,260);const wild=k.done(id+' shaken loose',g);wild.visible=false
  const t=goods(id,g,{material:'cloth',mass:.8,box:new T.Box3(V(-.13,0,-.15),V(.17,.064,.15)),shape:'box',hang:V(0,.03,-rad*1.05),hangTurn:new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),hangLength:.24,hold:[.24,-.28,-.5],...o},homes)
  const set=(v,quiet)=>{t.wild=v;neat.visible=!v;wild.visible=!!v;if(!quiet){hands.scrape('rope',.9,.4,...at(t).reverse());say(t,'linen',.3);hands.store(t);hands.shadow()}}
  t.keep=()=>t.wild?1:0;t.restore=v=>set(v?1:0,true);t.restore(s.things?.[id]?.[7])
  t.thrown=k=>{t.flung=k>.35};t.knocked=()=>{if(t.flung){t.flung=false;set(1)}};t.taken=()=>{if(t.wild)set(0)}
  t.sign=()=>t.wild?'fold':'shake';t.act=()=>set(t.wild?0:1);t.use=()=>{set(t.wild?0:1)};return t
 }

 // ── Small finds ──────────────────────────────────────────────────────
 function find(id,build,o,homes,opts={}){const k=kit();build(k);const g=k.done(id)
  // Thin enough to vanish in the pale earth it lies on, so it is drawn after it.
  g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.renderOrder=2}})
  const t=goods(id,g,{hold:[.13,-.13,-.33],...o},homes,{seat:.35,...opts});return t}
 const rust=(p)=>new T.Color(0x6b3a22).lerp(new T.Color(0x9a5a2e),clamp(.5+.5*Math.sin(p.x*310+p.z*200)*Math.sin(p.z*270+p.y*90),0,1)).multiplyScalar(.75+.4*Math.abs(Math.sin(p.x*97+p.z*61)))
 const finds={
  hinge:(id,h)=>{const t=find(id,k=>{const leaf=new T.Shape();leaf.moveTo(0,-.022);leaf.lineTo(.17,-.011);leaf.quadraticCurveTo(.2,-.02,.214,0);leaf.quadraticCurveTo(.2,.02,.17,.011);leaf.lineTo(0,.022);for(const x of [.045,.105,.16]){const q=new T.Path();q.absarc(x,0,.0042,0,2*PI);leaf.holes.push(q)}
    const g=new T.ExtrudeGeometry(leaf,{depth:.0045,bevelSize:.001,bevelThickness:.001,bevelSegments:1,curveSegments:10}).rotateX(-PI/2);k.add('metal',rust,g,[-.09,.004,0]);k.rod('metal',rust,[-.092,.0075,-.027],[-.092,.0075,.027],.0072,.0072,14);k.rod('metal',rust,[-.092,.0075,.026],[-.092,.0075,.036],.0098,.0082,12);k.rod('metal',rust,[.015,.008,0],[.02,.021,.004],.0032,.0026,8)},{material:'iron',mass:.4,shape:'box',grip:'edge',face:.35},h);return t},
  shard:(id,h)=>find(id,k=>{const g=new T.LatheGeometry([[.05,0],[.056,.012],[.0592,.03],[.0585,.05],[.0558,.05],[.0562,.03],[.053,.013],[.047,.004]].map(p=>new T.Vector2(...p)),12,0,1.25),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i));p.setY(i,p.getY(i)*(1-.32*Math.abs(Math.sin(a*2.9+.7))))}g.computeVertexNormals();g.rotateZ(PI/2).rotateX(.35).translate(.03,.0,-.03);g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0)
    k.add('glaze',(p,n)=>{const v=Math.sin(p.x*260)*Math.sin(p.z*190);return n.y>0?(Math.abs(v)>.62?0x2f5a86:0xe9e2d0):0xc79a70},g)},{material:'ceramic',mass:.05,shape:'box'},h),
  coin:(id,h)=>{const t=find(id,k=>{k.lathe('metal',(p)=>new T.Color(Math.hypot(p.x,p.z)>.0168?0xf0eee6:0xa39f93),[[0,0],[.0132,0],[.0139,.0004],[.0139,.0016],[.0132,.002],[.0122,.0016],[0,.0016]].map(([a,b])=>[a*1.33,b*1.3]),48);
    // A worn crowned head in relief.
    const f=(x,y,z)=>{let d=Math.hypot(x*1.12,z+.0005,(y-.0012)*3)-.0046;d=melt(d,capsule(x,(y-.0012)*3+0,z,[-.0036,0,.0018],[-.0054,0,.001],.0008,.0006),.002);return melt(d,capsule(x,(y-.0012)*3,z,[0,0,.004],[.001,0,.0085],.0026,.0038),.003)}
    k.add('metal',0xf0eee6,sculpt(f,[-.008,.0002,-.008,.008,.0045,.012],.0008).scale(1.33,1.3,1.33))},{material:'brass',mass:.012,shape:'can'},h)
   // Flicked up, it turns over and over and rings on what it meets.
   t.sign='throw';t.use=()=>{hands.release(t,{x:0,y:2.7,z:0},{x:21,y:1.4,z:4});const [n,p]=at(t);tone(3900,.05*n,.5,0,3920,p,.002);tone(6100,.02*n,.3,0,6120,p,.002)};return t},
  shoe:(id,h)=>find(id,k=>{const pts=[];for(let i=0;i<=20;i++){const a=(i/20-.5)*4.5;pts.push([Math.sin(a)*.052,.005,Math.cos(a)*.058])}k.band('metal',rust,pts,.0185,.008,[0,0,1],30);for(const a of [-1.5,-1.1,-.7,.7,1.1,1.5])k.box('metal',rust,.005,.004,.004,[Math.sin(a)*.052,.0105,Math.cos(a)*.058],[0,a,0],.001)},{material:'iron',mass:.45,shape:'box',hang:V(0,.004,.05),hangTurn:new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,0))},h)
 }

 // ── A pry bar and a tin of nails ─────────────────────────────────────
 function bar(homes){
  const g=new T.Group(),k=kit(),c=p=>new T.Color(0x57534c).lerp(new T.Color(0x9a7a5c),clamp((Math.abs(p.z)-.12)*9+.2*Math.sin(p.z*90),0,1))
  k.add('metal',c,sculpt((x,y,z)=>{const hex=Math.max(Math.abs(x),Math.abs(x)*.5+Math.abs(y-.009)*.866)-.0085;let d=Math.max(hex,Math.abs(z)-.17);d=melt(d,capsule(x,y,z,[0,.009,-.165],[0,.026,-.196],.0088,.0085),.004);d=melt(d,Math.max(capsule(x*.45,y*1.8,z,[0,.05,-.196],[0,.028,-.226],.009,.0052),-(Math.hypot(x,(z+.236)*.55)-.0055)),.006);return melt(d,Math.max(Math.abs(y-.009+(z-.17)*.12)-.0032,Math.abs(x)-.0115,Math.abs(z-.186)-.022),.004)},[-.028,-.004,-.25,.028,.045,.215],.0031))
  k.done('Pry bar',g)
  const t=goods('pry bar',g,{material:'iron',mass:1.3,shape:'box',hold:[.2,-.22,-.5],hand:[.205,-.165,-.43],grip:'shaft',gripAt:[0,.009,.075],gripAxis:[0,0,-1],gripTurn:turned([0,0,-1],[-.34,.46,-.82],[0,1,0],[0,1,0]),lean:false},homes);t.lever=true
  t.sign=(h,hit)=>hit?.surface==='stone'||hit?.surface==='iron'||hit?.surface==='wood'?'strike':null
  t.use=hit=>{if(!hit)return;const [n,p]=at(t);hands.knock('iron',hit.thing?.material||hit.surface||'wood',.6,.35,p,n);hit.thing?.knocked?.(1.2,'iron',t);if(hit.surface==='stone')world.emit('spark',{at:hit.point,n:5,dir:hit.normal,speed:1.2,spread:.8})};return t
 }
 // A slater's hammer: a flat poll, a long point for the nail holes, and a
 // blade along the shank to trim an edge.
 // Flat poll towards the front.
 const SWUNG=turned([0,1,0],[-.48,.86,-.16],[0,0,1],[-.45,-.1,-.88])
 function hammer(homes){
  const g=new T.Group(),k=kit()
  k.add('metal',p=>new T.Color(0x4e4c48).lerp(new T.Color(0xa4a7a8),clamp(Math.max((p.z-.066)*60,(-.078-p.z)*14),0,1)),sculpt((x,y,z)=>{
   const Y=y-.262-.02*Math.max(0,-z)*Math.max(0,-z)*30
   let d=Math.max(Math.hypot(x,Y)-.0125,z-.074,.03-z);d=melt(d,Math.max(Math.abs(x)-.0085,Math.abs(Y)-.0125,Math.abs(z)-.036),.006)
   const u=clamp((-z-.03)/.115,0,1);return melt(d,Math.max(Math.hypot(x,Y*(1-.15*u))-lerp(.0105,.0012,u),-z-.146,z+.028),.006)
  },[-.022,.225,-.152,.022,.3,.08],.0028))
  k.add('metal',0x57544f,new T.BoxGeometry(.0055,.17,.019),[0,.17,0]);k.add('metal',0xa1a4a5,new T.BoxGeometry(.0024,.15,.004),[0,.172,.0112])
  // Leather washers threaded on the tang and worn round by one hand.
  for(let i=0;i<12;i++){const y=.006+i*.0082,w=.0125+.0022*Math.sin(i/11*PI*1.2+.3);k.add('hide',new T.Color(i%3?0x7a4a2a:0x5d3821).multiplyScalar(.9+.16*Math.sin(i*5)),new T.CylinderGeometry(w,w,.0074,18).scale(.86,1,1.24),[0,y,0])}
  k.add('metal',0x6e6b64,new T.CylinderGeometry(.0135,.0125,.006,18).scale(.86,1,1.24),[0,0,0])
  k.done('Slate hammer',g)
  const t=goods('slate hammer',g,{material:'iron',mass:.7,shape:'box',hold:[.2,-.34,-.5],hand:[.205,-.175,-.44],grip:'shaft',gripAt:[0,.052,0],gripAxis:[0,1,0],gripTurn:SWUNG.clone(),upright:new T.Quaternion().setFromEuler(new T.Euler(0,0,PI/2)),lean:true},homes);t.strikes=true
  t.sign=(h,hit)=>hit&&hit.distance<2.4?'strike':null
  t.use=hit=>{
   t.swung=.26;if(!hit||hit.distance>2.4)return
   const o=hit.thing,m=o?.material||hit.surface||'wood',n=hands.near(hit.point),p=hands.pan(hit.point)
   setTimeout(()=>{
    hands.knock('iron',m,rand(.6,.8),o?.size||.5,p,n);tone(rand(2950,3150),.02*n,.12,0,undefined,p,.001);o?.knocked?.(1.3,'iron',t)
    if(m==='slate'){world.emit('chip',{at:hit.point,n:6,dir:UP,speed:1,spread:.8,color:0x77808a,size:.7});world.emit('dust',{at:hit.point,n:4,dir:UP,speed:.3,spread:.8})}
    else if(m==='stone')world.emit('spark',{at:hit.point,n:6,dir:hit.normal,speed:1.3,spread:.8})
    else if(m==='wood'){world.mark('earth',hit.point,hit.normal,.013,0x3a2718)}
    else if(m==='turf'||m==='gravel')world.emit('soil',{at:hit.point,n:4,dir:UP,speed:.5,spread:.7})
   },90)
  }
  const tick=t.tick,e=new T.Euler();t.tick=(dt,n)=>{tick?.(dt,n);if(!t.held)return;t.swung=Math.max(0,(t.swung||0)-dt);const u=Math.sin(t.swung/.26*PI);t.gripTurn.setFromEuler(e.set(-1.25*u,0,.25*u)).multiply(SWUNG);t.hold[0]=.2-.1*u;t.hold[1]=-.34+.12*u;t.hold[2]=-.5-.16*u}
  return t
 }
 function nails(homes){
  const g=new T.Group(),k=kit(),r=dice(9)
  k.lathe('metal',(p,n)=>n.y<-.5?0x6d6a62:p.y>.012&&p.y<.074&&Math.hypot(p.x,p.z)>.043?new T.Color(0xb23a24).lerp(new T.Color(0xe3d2a0),Math.abs(p.y-.044)<.016?.9:0):0xa9a69c,[[0,.001],[.0425,.001],[.044,0],[.0447,.002],[.0447,.082],[.0455,.0835],[.0447,.085],[.0437,.0835],[.0437,.004],[0,.004]],40)
  k.done('Tin of nails',g)
  for(let i=0;i<34;i++){const a=r()*6.28,q=r()*.026,b=r()*6.28,l=.027,t=.35*(r()-.5),x=Math.cos(a)*q,z=Math.sin(a)*q,y=.045+r()*.018,dx=Math.cos(b)*l*Math.cos(t),dz=Math.sin(b)*l*Math.cos(t),dy=l*Math.sin(t);const c=0x7c8084+(i%4)*0x080604;k.rod('metal',c,[x-dx*.5,y-dy*.5,z-dz*.5],[x+dx*.5,y+dy*.5,z+dz*.5],.0014,.0012,5);k.rod('metal',c,[x-dx*.5,y-dy*.5,z-dz*.5],[x-dx*.53,y-dy*.53,z-dz*.53],.0033,.0031,7)}
  k.done('Wire nails',g)
  const t=goods('tin of nails',g,{material:'tin',mass:.6,shape:'can',hold:[.18,-.2,-.42],sign:'shake'},homes)
  const rattle=v=>{const [n,p]=at(t);for(let i=0;i<7;i++)tone(rand(2400,5200),.02*v*n,.03,i*.028+rand(0,.02),undefined,p,.001),breath(rand(4200,6800),.045*v*n,.02,i*.028,1.6,p);heard('nails')}
  t.use=()=>{t.shook=.4;rattle(1)};t.act=()=>rattle(.8);t.knocked=v=>rattle(Math.min(1,v*.5))
  t.tick=(dt,n)=>{if(t.shook>0){t.shook-=dt;t.hold=[.18+.02*Math.sin(n*60),-.2+.016*Math.sin(n*47),-.42]}};return t
 }

 // ── Basin on its iron stand ──────────────────────────────────────────
 function washing(standHomes,basinHomes,jugHomes){
  const g=new T.Group(),k=kit(),black=p=>new T.Color(0x23262a).lerp(new T.Color(0x6d432b),clamp(.9*Math.sin(p.y*47+p.x*31)*Math.sin(p.z*53)-.35,0,.6))
  const legs=[0,1,2].map(i=>i/3*2*PI+.5),R=.148,H=.72
  k.ring('metal',black,R,.0048,[0,H,0],[PI/2,0,0],44);k.ring('metal',black,.098,.0036,[0,.19,0],[PI/2,0,0],34)
  // The jug stands on a dished plate between the legs.
  k.lathe('metal',black,[[0,.186],[.092,.186],[.0985,.191],[.097,.1935],[.09,.1895],[0,.1895]],36)
  for(const a of legs){const c=Math.cos(a),q=Math.sin(a),P=(r,y)=>[c*r,y,q*r];k.cord(black,[P(R,H),P(R+.004,.58),P(.1,.42),P(.086,.28),P(.1,.16),P(.142,.04),P(.166,.008),P(.182,.012),P(.178,.026),P(.166,.024)],.0049,46,false,'metal')
   // Scrolls between the legs, bent cold round a former.
   for(const e of [-1,1]){const pts=[];for(let i=0;i<=22;i++){const b=i/22*7.4,r=.034*(1-i/27),u=a+e*.42;pts.push([Math.cos(u)*(R-.006)+Math.cos(b)*r*-Math.sin(u)*e,H-.052+Math.sin(b)*r,Math.sin(u)*(R-.006)+Math.cos(b)*r*Math.cos(u)*e])}k.cord(black,pts,.0032,34,false,'metal')}
   k.ring('metal',black,.0072,.0024,P(.1,.42),[0,-a,0],10)}
  // A towel rail on one side.
  k.cord(black,[[.13,H,.07],[.19,H+.02,.075],[.214,H+.012,.06],[.214,H+.012,-.06],[.19,H+.02,-.075],[.13,H,-.07]],.0038,30,false,'metal')
  k.done('Iron washstand',g)
  const stand=goods('wash stand',g,{material:'iron',mass:3.2,hold:[.2,-.86,-.85],box:new T.Box3(V(-.19,0,-.19),V(.22,H+.005,.19)),
   shape:(R3)=>{const l=legs.map(a=>R3.ColliderDesc.cylinder(.31,.012).setTranslation(Math.cos(a)*.135,.31,Math.sin(a)*.135));for(let i=0;i<18;i++){const a=i/18*2*PI;l.push(R3.ColliderDesc.cuboid(.027,.005,.005).setTranslation(Math.sin(a)*R,H,Math.cos(a)*R).setRotation(new T.Quaternion().setFromAxisAngle(UP,a)))}l.push(R3.ColliderDesc.cylinder(.014,.1).setTranslation(0,.1755,0),R3.ColliderDesc.cylinder(.004,R).setTranslation(0,H-.02,0));return l}},standHomes,{seat:.5})
  // Upright, its three feet sink in and hold it. A stone thrown at it, or a
  // hand, makes it an ordinary thing again.
  let loose=0,open=null
  const plant=on=>{const F=hands.physics.R.RigidBodyType;stand.body.setBodyType(on?F.Fixed:F.Dynamic,!on);on?hands.physics.touch():hands.physics.rest(stand);if(!on)for(const o of [...sunk])free(o)}
  // What stands in the ring and on the plate stands as firmly as they do. A
  // sleeping bowl on a fixed ring could wake without feeling it and drop
  // straight through.
  const sunk=new Set(),free=o=>{if(!sunk.delete(o)||!o.body)return;o.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);if(!o.held)hands.physics.rest(o)}
  const nest=()=>{for(const o of [basin,jug]){
   if(sunk.has(o)){if(o.held||o.travel)free(o);continue}
   if(!o.body||!o.shown||o.held||o.travel||!o.body.isEnabled()||o.root.position.distanceTo(tmp.copy(berth(o)).applyMatrix4(stand.root.matrixWorld))>.03||o.root.matrixWorld.elements[5]<.985)continue
   const v=o.body.linvel();if(Math.abs(v.x)+Math.abs(v.y)+Math.abs(v.z)>.05)continue
   sunk.add(o);o.body.setBodyType(hands.physics.R.RigidBodyType.Fixed,false);hands.physics.touch()
  }},tmp=V()
  stand.tick=dt=>{
   const b=stand.body;if(!b)return;loose-=dt
   // With the basin in hand the empty ring is something to aim at. Otherwise
   // a hand reaches through it.
   const o=hands.held===basin&&!taken(basin);if(o!==open){open=o;const c=stand.colliders.at(-1);c.setEnabled(o);if(o)c.setCollisionGroups((4<<16)|8);hands.physics.touch()}
   if(b.isFixed()){if(stand.held)plant(false);else nest();return}
   if(stand.held||stand.travel||loose>0||!b.isEnabled()||stand.root.matrixWorld.elements[5]<.985)return
   const v=b.linvel(),w=b.angvel();if(Math.abs(v.x)+Math.abs(v.y)+Math.abs(v.z)<.05&&Math.abs(w.x)+Math.abs(w.y)+Math.abs(w.z)<.1)plant(true)
  }
  stand.knocked=(v,on,by)=>{if(v>1.6&&stand.body?.isFixed()&&!stand.held){loose=.6;plant(false);const p=by?.root?.position;if(p){const d=stand.root.position.clone().sub(p).setY(0).normalize().multiplyScalar(Math.min(2.4,v*(by.mass||.5)*.5));stand.body.applyImpulseAtPoint({x:d.x,y:0,z:d.z},{x:stand.root.position.x,y:p.y,z:stand.root.position.z},true)}}}
  // Spun sheet has no corners between one ring and the next.
  const spun=(pts,n)=>new T.CatmullRomCurve3(pts.map(([r,y])=>V(r,y,0)),false,'centripetal').getPoints(n).map(p=>[Math.max(0,p.x),p.y])
  const bk=kit(),chip=()=>0xf1eee3
  bk.lathe('glaze',(p,n)=>Math.hypot(p.x,p.z)>.178&&p.y>.0935?0x1f3447:chip(p,n),spun([[0,.001],[.083,.001],[.09,.003],[.121,.03],[.15,.068],[.163,.088],[.183,.094],[.187,.0965],[.186,.099],[.181,.099],[.161,.0925],[.147,.07],[.118,.034],[.088,.0065],[0,.0045]],56),72)
  const basin=goods('enamel basin',bk.done('Enamel basin'),{material:'tin',grip:'two',mass:.9,shape:R3=>{const l=[R3.ColliderDesc.cylinder(.005,.088).setTranslation(0,.005,0)],lean=Math.atan2(1,.76);for(let i=0;i<20;i++){const a=i/20*2*PI;l.push(R3.ColliderDesc.cuboid(.026,.0515,.004).setTranslation(Math.sin(a)*.1383,.0604,Math.cos(a)*.1383).setRotation(new T.Quaternion().setFromEuler(new T.Euler(PI/2-lean,a,0,'YXZ'))))}return l},box:new T.Box3(V(-.187,0,-.187),V(.187,.099,.187)),hold:[.1,-.4,-.62]},basinHomes,{seat:.45})
  world.vessel(basin,{radius:.157,floor:.006,rim:.09,level:.45,taper:.6})
  // Wet your hands: rings on the water and a few drops.
  basin.sign=()=>basin.vessel.level>.1?'dip':null
  basin.act=()=>{if(basin.vessel.level<.1){hands.knock('tin','wood',.3,.36,...at(basin).reverse());return}basin.vessel.wave=1;say(basin,'water',.45);say(basin,'spill',.2);world.emit('drop',{at:V(0,.07,0).applyMatrix4(basin.root.matrixWorld),n:12,dir:UP,speed:1.1,spread:.6,floor:ground(basin.root.position.x,basin.root.position.z)});world.add(basin,-.012)}
  basin.dawn=()=>{if(basin.vessel.level<.2)world.add(basin,.25)}
  const jk=kit()
  jk.lathe('glaze',(p,n)=>p.y>.212?0x1f3447:chip(p,n),spun([[0,.002],[.052,.002],[.057,.005],[.071,.05],[.0725,.09],[.06,.145],[.049,.178],[.0515,.206],[.0555,.216],[.0538,.2175],[.0495,.207],[.047,.178],[.058,.145],[.069,.09],[.067,.05],[.052,.008],[0,.006]],64),72)
  jk.cord(0x1f3447,[[-.05,.2,0],[-.083,.207,0],[-.108,.17,0],[-.1,.11,0],[-.07,.078,0]],.0062,30,false,'glaze')
  const body=jk.done('Enamel jug');dent(body,p=>{if(p.x>.03&&p.y>.178){const u=(p.y-.178)/.04*clamp((p.x-.03)/.022,0,1)*Math.exp(-((p.z/.02)**2));p.x+=.024*u;p.y+=.007*u}})
  const jug=goods('enamel jug',body,{material:'tin',mass:.6,shape:'tub',wall:.008,box:new T.Box3(V(-.075,0,-.075),V(.075,.218,.075)),hold:[.24,-.33,-.52],face:PI/2},jugHomes,{seat:.45})
  world.vessel(jug,{radius:.049,floor:.01,rim:.21,level:.7,spout:.025,taper:1.27})
  jug.vessel.rate=.3
  jug.dawn=()=>{if(jug.vessel.level<.3)world.add(jug,.4)}
  for(const o of [basin,jug]){const was=o.taken;o.taken=(...a)=>{was?.(...a);free(o)};o.knocked=(v,on,by)=>{if(sunk.has(o)&&by!==stand)stand.knocked(v,on,by)}}
  basin.exact=jug.exact=true // they stand on the stand, not on the ground
  // Bring them back and the ring and the plate take them where they fit.
  const berth=o=>o===basin?V(0,.661,0):o===jug?V(0,.19,0):null
  function taken(o){const at=stand.root.localToWorld(berth(o));return [basin,jug].some(b=>b!==o&&b.shown&&b.root.position.distanceTo(at)<.1)}
  stand.accepts=o=>berth(o)&&stand.root.matrixWorld.elements[5]>.98&&!taken(o)?'set':null
  stand.accept=o=>{const from=o.root.position.clone(),q0=o.root.quaternion.clone(),still=o.colliders[0].collisionGroups();hands.release(o);o.root.position.copy(from)
   // Until it stands there it passes the basin without pushing it.
   for(const c of o.colliders)c.setCollisionGroups(still)
   o.travel={from,q:q0,to:stand.root.localToWorld(berth(o)),r:stand.root.quaternion.clone(),surface:'iron',on:stand,age:0,time:.3}}
  jug.accepts=o=>o===basin&&jug.root.position.distanceTo(stand.root.localToWorld(berth(jug)))<.1?stand.accepts(o):null;jug.accept=o=>stand.accept(o)
  return {stand,basin,jug}
 }

 // ── The old wash post ────────────────────────────────────────────────
 // It leans until the turf round its foot is trodden down again.
 function post(x,z,{yaw=.4,when,busy}={}){
  const g=new T.Group(),k=kit(),y=ground(x,z);g.position.set(x,y-.05,z);g.rotation.y=yaw;hands.scene.add(g)
  const grey=new T.Color(0x8f8573),warm=new T.Color(0x6a5139),wood=p=>grey.clone().lerp(warm,clamp(.35+.4*Math.sin(p.x*70+p.y*9)+(p.y<.18?.5:0),0,1)).multiplyScalar(p.y<.12?.55:.9+.12*Math.sin(p.y*23))
  k.box('wood',wood,.078,1.86,.074,[0,.93,0],[0,.05,0],.012);k.box('wood',wood,.92,.062,.05,[0,1.7,.055],[0,0,.012],.01)
  k.box('wood',wood,.36,.034,.03,[-.17,1.53,.045],[0,0,.82],.006);k.box('wood',wood,.36,.034,.03,[.17,1.53,.045],[0,0,-.82],.006)
  for(const e of [-1,1]){k.rod('metal',0x4b4038,[e*.03,1.7,.078],[e*.03,1.7,.087],.007,.006,8);k.cord(0x4d443c,[[e*.4,1.69,.08],[e*.4,1.682,.115],[e*.4,1.662,.128],[e*.4,1.652,.112],[e*.4,1.664,.1]],.0036,14,false,'metal')}
  // A short end of the old line still knotted to the arm.
  k.cord(0xb7aa8c,[[-.43,1.735,.055],[-.44,1.7,.09],[-.43,1.668,.055],[-.435,1.7,.02],[-.43,1.735,.055]],.0045,20,true);k.cord(0xb7aa8c,[[-.435,1.7,.09],[-.455,1.62,.1],[-.447,1.5,.094],[-.46,1.41,.1]],.0042,18)
  k.done('Old wash post',g)
  const hookL=V(-.4,1.66,.125),hookR=V(.4,1.66,.125),lean0=.15,axis=V(.55,0,1).normalize(),q0=g.quaternion.clone(),q=new T.Quaternion()
  const seat=field.trace('earth').lay(x,z,.62,.62,.5),turf=field.trace('shade').lay(x,z,.34,.34,0);turf.show(.8);seat.show(.75)
  const pegs=[['wash post left',hookL],['wash post right',hookR]].map(([id,p])=>{const w=hands.peg(id,V(),{yaw:yaw,when,material:'iron',r:.2});w.local=p;return w})
  const t=hands.axis('wash post',{root:g,min:-.2,max:.3,start:lean0,mass:2.2,friction:.5,spring:26,rest:lean0,bounce:.05,material:'wood',size:1.6,turning:true,creak:'creak',creakEvery:.12,when,cursor:'push',reach:2.4,
   pose:a=>{g.quaternion.copy(q0).multiply(q.setFromAxisAngle(axis,a));g.updateMatrixWorld(true);for(const w of pegs||[]){w.at.copy(w.local).applyMatrix4(g.matrixWorld);if(w.on){const o=w.on;o.svx+=.02}}},
   drag:()=>axis.clone().applyQuaternion(q0).cross(UP).normalize()})
  t.shape=R=>[R.ColliderDesc.cuboid(.045,.93,.045).setTranslation(0,.93,0),R.ColliderDesc.cuboid(.46,.035,.03).setTranslation(0,1.7,.055)]
  t.firm=0
  const settle=()=>{t.rest=lean0*(1-t.firm);t.spring=26+60*t.firm}
  t.keep=()=>Math.round(t.firm*100)/100;t.restore=v=>{t.firm=v||0;settle();t.value=t.rest;t.pose(t.value)};t.restore(s.things?.['wash post']?.[1])
  // Each tap treads the soil in on the hollow side.
  t.tap=()=>{t.v+=(t.firm<.99?-1:1)*(1.1-.7*t.firm);hands.physics?.movers.add(t);t.moving=true;const p=V(x,y+.02,z),n=hands.near(p),pan=hands.pan(p);sound('soil',.55*n,{pan});sound('step',.3*n,{pan});world.emit('soil',{at:p,n:5,dir:UP,speed:.5,spread:.9,size:.8});if(t.firm<1){t.firm=Math.min(1,t.firm+.25);settle();if(t.firm===1)setTimeout(()=>hands.knock('wood','turf',.5,1.4,pan,n),240)}hands.store(t);return true}
  if(busy)t.work=k=>!busy(k)
  t.pegs=pegs;return t
 }
 return {gloves,flask,bowl,stringBag,coil,finds,bar,hammer,nails,washing,post,fruit}
}
