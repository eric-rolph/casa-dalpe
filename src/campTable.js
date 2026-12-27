import * as T from 'three'
import {ware,glassware,skin} from './ware.js'
import {knock,scrape,chime} from './knock.js'
import {turned} from './clasp.js'
import {breath,heard,tone} from './sound.js'
import {climate} from './life.js'

// Everything that stands about on the picnic table, and the benches beside it.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,abs,hypot,exp}=Math,UP=V(0,1,0)
const rnd=(a,b)=>a+Math.random()*(b-a)
export function campTable({game,state:s,hands,world,lift,sound,seats,visitor}){
 const {props,scene}=game,kit=props.campKit,cups=world.drinks,out=()=>!s.farm||s.farm.cargo>=3
 const empty=(box,o)=>{const r=lift(box,o);r.clear();return r}
 const stand=(name,at,...kids)=>{const g=new T.Group();g.name=name;g.position.set(...at);if(kids.length)g.add(...kids);scene.add(g);return g}
 const TOP=.883

 // ── Barometer ────────────────────────────────────────────────────────
 // An aneroid in a brass case, leaning on a larch block. Its hand sticks, as
 // they all do, until somebody taps the glass.
 empty([3.89,.8842,5.58,4.24,1.125,5.89],{name:'Old barometer'}).removeFromParent()
 const b=ware(31),LEAN=1.02
 b.box('walnut',[.286,.026,.176],{at:[0,.013,0],r:.006});b.box('walnut',[.262,.012,.152],{at:[0,.031,0],r:.005})
 for(const x of [-.112,.112]){b.sheet('walnut',(u,v)=>[x,.036+.098*v*(1-.42*u*u),-.062+.112*u+.006*sin(PI*v)],8,6,{thick:.015,wear:.3})}
 b.within({at:[0,.112,-.012],rot:[LEAN,0,0]},()=>{
  b.turn('brass',[[0,-.034],[.062,-.034,.2],[.082,-.0315,.5],[.0905,-.022,.3],[.0925,-.006,.1],[.0925,.012,.2],[.0975,.0145,.7],[.0995,.019,1],[.0975,.024,.9],[.0935,.0265,.8],[.0895,.0255,.5],[.0878,.018],[.0878,.0145]],{n:64})
  for(let i=0;i<72;i++){const a=i*PI/36;b.rod('brass',[.0999*sin(a),.0165,.0999*cos(a)],[.0999*sin(a),.0215,.0999*cos(a)],.0013,.0013,{n:5,wear:.9})}
  for(let i=0;i<3;i++){const a=i*PI*2/3+.4;b.ball('brass',.0036,{at:[.094*sin(a),.0266,.094*cos(a)],flatten:.5,wear:.9})}
  b.ring('brass',.0145,.0034,{at:[0,.002,-.1065],rot:[0,0,0],n:9,steps:26,wear:.8});b.ball('brass',.0078,{at:[0,.002,-.0935],wear:.6})
 })
 const face=new T.Group();face.position.set(0,.112,-.012);face.rotation.x=LEAN
 const dial=new T.Mesh(new T.CircleGeometry(.088,48).rotateX(-PI/2),new T.MeshStandardMaterial({map:dialArt(),color:0xcfc6b2,roughness:.62}));dial.position.y=.0145;dial.receiveShadow=true
 const n=ware(32);n.tube('graphite',[[0,.0178,.024],[0,.0178,-.066]],t=>.0021-.0012*t,{n:6,steps:5,flat:.4});n.ball('graphite',.0052,{at:[0,.0178,.026],flatten:.35});n.ball('brass',.0062,{at:[0,.0182,0],flatten:.6,wear:.8})
 const hand=n.mesh('Barometer hand')
 const m=ware(33);m.tube('brass',[[0,.0208,.018],[0,.0208,-.056]],.0009,{n:6,steps:3,wear:.8});m.ball('brass',.0034,{at:[0,.0208,-.05],flatten:.5,wear:.9});m.rod('brass',[0,.02,0],[0,.031,0],.0028,.0028,{wear:.8});m.turn('brass',[[.0028,.0275],[.0068,.0285,.7],[.0074,.0315,1],[.0055,.034,.8],[0,.0345]],{n:20})
 const marker=m.mesh('Barometer marker')
 const paneG=new T.CircleGeometry(.0885,40).rotateX(-PI/2);paneG.attributes.uv.array.fill(0);const pane=new T.Mesh(paneG,glassware());pane.position.y=.0245;pane.name='dial glass';pane.renderOrder=9;pane.userData.trim=true
 face.add(dial,hand,marker,pane)
 const glassBox=stand('Brass barometer',[4.064,TOP,5.72],b.mesh('Barometer case'),face)
 const reading=()=>{
  const mood=q=>q.rain?-.8:q.flakes?-.62:q.fog?-.18:q.index===3?.72:.5
  return clamp(.35*mood(climate(s))+.65*mood(climate(s,1))-(glassBox.position.y-.9)*.05,-1,1)
 }
 let shown=reading(),speed=0,free=0,mark=reading()
 const aneroid=hands.loose('barometer',glassBox,{material:'brass',mass:1.3,shape:'box',grip:'two',face:0,when:out,hold:[.18,-.24,-.46]})
 aneroid.keep=()=>[Math.round(shown*1e3)/1e3,Math.round(mark*1e3)/1e3];aneroid.restore=k=>{if(Array.isArray(k))[shown,mark]=k;pose()}
 const pose=()=>{hand.rotation.y=-shown*2.05;marker.rotation.y=-mark*2.05}
 aneroid.restore(s.things?.barometer?.[7])
 const onGlass=h=>h&&glassBox.worldToLocal(V().copy(h.point)).sub(face.position).applyAxisAngle(V(1,0,0),-LEAN).y>.008
 aneroid.tapGlass=()=>{const at=glassBox.position;knock('glass','brass',.34,.1,hands.pan(at),hands.near(at));heard('tap glass');free=2.6;speed+=rnd(2.4,3.6)*(Math.random()<.5?-1:1)
  // Tapped, then marked, so tomorrow shows which way it went.
  clearTimeout(aneroid.later);aneroid.later=setTimeout(()=>{mark=reading();knock('brass','glass',.12,.05,hands.pan(at),hands.near(at));pose();hands.store(aneroid)},2300)}
 aneroid.tap=h=>{if(!hands.held&&onGlass(h)){aneroid.tapGlass();return true}return false}
 aneroid.sign=()=>'strike';aneroid.act=aneroid.use=()=>aneroid.tapGlass()
 Object.defineProperty(aneroid,'cursor',{get:()=>onGlass(hands.hover)?'tap':'open'})
 aneroid.tick=dt=>{
  if(aneroid.far>14)return
  const goal=reading()
  if(free>0){free-=dt;speed+=((goal-shown)*150-speed*4.2)*dt;shown+=speed*dt;if(free<=0){speed=0;shown=goal;hands.store(aneroid)}pose()}
  // Being carried shakes it loose as well.
  else if(aneroid.held&&abs(goal-shown)>.01){shown+=(goal-shown)*dt*.8;pose()}
 }
 aneroid.dawn=()=>{shown=lerp(shown,reading(),.3);pose()}

 // ── Reading lamp ─────────────────────────────────────────────────────
 const lamp=readingLamp()

 // ── Bread, board and knife ───────────────────────────────────────────
 props.breadBoard=true
 const clear=()=>!props.tableInUse&&props.sharing==null,free2=t=>clear()&&!['cook','coffee','share','together','melt','bread'].includes(t?.kind)
 const bd=ware(34)
 {const o=new T.Shape(),w=.2,h=.132,r=.03;o.moveTo(-w+r,-h);o.lineTo(w-r,-h);o.quadraticCurveTo(w,-h,w,-h+r);o.lineTo(w,-.045);o.quadraticCurveTo(w+.008,-.026,w+.03,-.024);o.lineTo(w+.075,-.022);o.quadraticCurveTo(w+.1,0,w+.075,.022);o.lineTo(w+.03,.024);o.quadraticCurveTo(w+.008,.026,w,.045);o.lineTo(w,h-r);o.quadraticCurveTo(w,h,w-r,h);o.lineTo(-w+r,h);o.quadraticCurveTo(-w,h,-w,h-r);o.lineTo(-w,-h+r);o.quadraticCurveTo(-w,-h,-w+r,-h)
  const eye=new T.Path();eye.absarc(w+.073,0,.0085,0,PI*2,true);o.holes.push(eye)
  bd.put('beech',new T.ExtrudeGeometry(o,{depth:.013,bevelEnabled:true,bevelSize:.0035,bevelThickness:.0035,bevelSegments:3,curveSegments:8}).rotateX(-PI/2).translate(0,.0035,0),{wear:p=>p.y>.016?.45*exp(-(((p.x+.02)/.13)**2)):.2,shade:p=>1-.12*exp(-((hypot(p.x+.05,p.z)/.08)**2))})
  // Years of knife strokes across the middle.
  for(let i=0;i<26;i++){const x=bd.rnd(-.15,.13),z=bd.rnd(-.03,.03),l=bd.rnd(.03,.09);bd.box(['walnut',{c:0x5d3a20}],[.0009,.0006,l],{at:[x,.0202,z],rot:[0,bd.rnd(-.16,.16),0],r:.0002})}
  for(let i=0;i<46;i++)bd.ball(i%3?'crust':'crumb',bd.rnd(.0011,.0032),{at:[bd.rnd(-.17,.17),.0215,bd.rnd(-.11,.11)],scale:[1,.7,bd.rnd(.7,1.4)]})}
 const boardAt=[5.90,TOP,6.08]
 const board=hands.loose('bread board',(()=>{const g=stand('Bread board',boardAt,bd.mesh('Beech board'));g.rotation.y=.12;return g})(),{material:'wood',mass:.75,shape:'box',when:out,work:free2,hold:[.16,-.26,-.5]})
 const loafSeat=seats.seat('loaf',{takes:t=>t.id==='loaf',host:board,at:V(-.03,.0205,0),turn:.18,r:.15,spill:.6,material:'wood'})
 const L=.25,round=loafGeometry(1),crust=new T.Mesh(round,skin(round));crust.castShadow=crust.receiveShadow=true;crust.name='Rye loaf'
 let whole=1
 const loaf=hands.loose('loaf',stand('Rye loaf',[5.87,TOP+.0205,6.08],crust),{material:'bread',mass:.7,shape:'box',box:new T.Box3(V(-.125,0,-.068),V(.125,.098,.068)),hang:V(),startPeg:loafSeat,sail:0,when:out,work:free2,hold:[.2,-.22,-.44],dusty:true,edible:true,returns:1})
 const cutX=()=>-L/2+L*whole
 const show=()=>{crust.geometry.dispose();crust.geometry=loafGeometry(whole)}
 loaf.keep=()=>Math.round(whole*1e3)/1e3;loaf.restore=k=>{whole=typeof k==='number'&&k>0?k:1;show()};loaf.fresh=()=>{whole=1;show()};loaf.dawn=()=>{if(whole<1){whole=1;show();hands.store(loaf)}}
 loaf.restore(s.things?.loaf?.[7])
 const crumbs=(p,k=8)=>world.emit('crumb',{at:p,n:k,dir:V(0,.4,0),speed:.35,spread:.9,color:0xd6b070,size:.8})
 const breads=[]
 function piece(g,at,q,mass=.05,o={}){
  const own=skin(g),mesh=new T.Mesh(g,own.clone());mesh.material.onBeforeCompile=own.onBeforeCompile;mesh.material.customProgramCacheKey=own.customProgramCacheKey;mesh.castShadow=mesh.receiveShadow=true
  const r=new T.Group();r.name='Bread slice';r.add(mesh);r.position.copy(at);r.quaternion.copy(q);scene.add(r)
  const t=hands.spawn(r,{material:'bread',mass,edible:true,hold:[.18,-.17,-.4],upright:new T.Quaternion(),...o})
  world.food(t,{bites:4,flesh:0xeed9a6,radius:.02});t.toast=0;t.skins=[];r.traverse(q=>{if(q.isMesh)t.skins.push(q.material)})
  const eat=t.use;t.use=()=>{eat();if(t.toast>.5)breath(3100,.14,.06,.01,1.4)}
  breads.push(t);return t
 }
 function shorten(by){whole-=by;if(whole<.13){crumbs(loaf.root.position);hands.vanish(loaf);return}show();hands.store(loaf)}
 loaf.accepts=o=>o.id==='bread knife'?'cut':null
 loaf.accept=o=>{
  const width=.0145,x=cutX(),g=loafGeometry(Math.min(whole,.93),width),p=V(Math.min(x,.108)+.012,.003,0).applyMatrix4(loaf.root.matrixWorld)
  o.saw=1;for(let i=0;i<5;i++)setTimeout(()=>breath(rnd(900,2400),.13,.09,0,.8,hands.pan(p)),i*105);heard('slice')
  setTimeout(()=>{if(loaf.gone!=null)return;crumbs(p,10);shorten(width/L+(whole>.99?.05:0));const t=piece(g,p,loaf.root.quaternion.clone());hands.release(t,V(.34,.05,0).applyQuaternion(loaf.root.quaternion),V(0,0,-2.4).applyQuaternion(loaf.root.quaternion))},560)
  return true
 }
 // Without the knife, a handful comes off the end.
 loaf.sign=()=>'eat';loaf.reachless=true
 const tear=()=>{const p=V(cutX()-.02,.045,0).applyMatrix4(loaf.root.matrixWorld);breath(1300,.2,.13,0,.8,hands.pan(p));breath(2600,.12,.09,.06,1,hands.pan(p));heard('tear');crumbs(p,12);const g=hunk();shorten(.11);const t=piece(g,p,new T.Quaternion(),.04);return t}
 loaf.act=()=>{if(loaf.gone==null){const t=tear();hands.take(t)}}
 loaf.use=()=>{crumbs(loaf.root.position,7);breath(1900,.12,.09,0,.9);sound('crust',.5);heard('bite');shorten(.07)}
 // The point of the knife rides on the crust while it saws.
 const kn=ware(35)
 kn.sheet('steel',(u,v)=>{const x=-.118+.236*u,tip=clamp((u-.8)/.2,0,1);return [x,.0,-.0135+.027*v*(1-.9*tip*tip)+(v>.9?.0012*sin(u*230):0)]},60,5,{thick:.0016,wear:(u,v)=>v>.7?.9:.1})
 kn.box('steel',[.02,.0075,.026],{at:[-.123,0,0],r:.002,wear:.5});kn.put('walnut',new T.CapsuleGeometry(.0125,.086,5,14).rotateZ(PI/2).scale(1,.72,1.04),{at:[-.186,0,0],wear:.4});for(const x of [-.16,-.21])kn.rod('brass',[x,-.0098,0],[x,.0098,0],.0036,.0036,{wear:.9})
 const knife=hands.loose('bread knife',(()=>{const g=stand('Bread knife',[5.93,TOP+.0315,6.165],kn.mesh('Knife'));g.rotation.y=.2;return g})(),{material:'iron',mass:.16,shape:'box',when:out,work:free2,hold:[.17,-.16,-.4],hand:[.195,-.16,-.41],grip:'shaft',gripAt:[-.188,0,0],gripAxis:[1,0,0],gripTurn:turned([1,0,0],[-.66,.42,-.62],[0,0,1],[-.4,-1,-.2]),box:new T.Box3(V(-.235,-.01,-.0145),V(.118,.01,.0145))})
 knife.tick=dt=>{if(!knife.saw)return;knife.saw=Math.max(0,knife.saw-dt*1.7);const k=sin(PI*knife.saw);knife.hold[0]=.17-.13*k;knife.hold[1]=-.16+.02*k;knife.hold[2]=-.4-.16*k+.045*k*sin(knife.saw*32)}

 // Toast on the hob: gold, then brown, then a thread of smoke.
 const brown=new T.Color(0x8d5324),plain=new T.Color(0xffffff),tint=new T.Color()
 let toastIn=0
 world.rules.push(dt=>{
  if(!breads.length||(toastIn-=dt)>0)return
  toastIn=.25
  for(let i=breads.length;i--;){const t=breads[i];if(!hands.get(t.id)){breads.splice(i,1);continue}
   if(t.held||cups.heatAt(t.root.position)<.74||t.toast>1.5)continue
   const was=t.toast;t.toast+=.25/17;tint.copy(plain).lerp(brown,Math.min(1,t.toast*.8));if(t.toast>1)tint.multiplyScalar(1-.62*(t.toast-1)*1.6);for(const q of t.skins)q.color.copy(tint)
   if(was===0||Math.random()<.16)breath(4200,.05*hands.near(t.root.position),.18,0,.7,hands.pan(t.root.position))
   if(Math.random()<.4)world.emit(t.toast>.95?'smoke':'steam',{at:t.root.position,n:1,dir:UP,speed:.14,spread:.4,size:t.toast>.95?1:.45})
  }
 })

 // ── The day's meal ───────────────────────────────────────────────────
 for(const q of [kit.serving,kit.tart,kit.tea])q.clear()
 const mealAt=[4.477,TOP,5.955],plateRoot=stand('Meal of the day',mealAt),courses=meals();plateRoot.add(...Object.values(courses).map(o=>o.root))
 const which=()=>s.served===s.day?kit.tea.visible?'tea':kit.tart.visible?'tart':'bowl':null
 // Two dishes may be cooked on one day.
 const meal=()=>s.day+'.'+(s.meals||0)
 let eaten=0,mealDay='',serving=null
 const plate=hands.loose('meal',plateRoot,{material:'ceramic',mass:.6,shape:'can',box:new T.Box3(V(-.125,0,-.125),V(.125,.07,.125)),when:()=>out()&&s.served===s.day,work:free2,hold:[.18,-.22,-.46],grip:'under'})
 plate.keep=()=>[mealDay,eaten];plate.restore=k=>{if(Array.isArray(k)&&k[0]===meal())[mealDay,eaten]=k}
 plate.restore(s.things?.meal?.[7])
 const most={bowl:6,tart:6,tea:5}
 const dish=()=>{for(const [k,o] of Object.entries(courses))o.root.visible=k===serving;courses[serving]?.show(eaten)}
 plate.sign=()=>serving&&eaten<most[serving]?serving==='tea'?'sip':'eat':null
 const mouthful=()=>{if(!serving||eaten>=most[serving])return;eaten++;dish();if(serving==='tea')sound('sip',.55);else{sound(serving==='tart'?'crust':'stir',.4);heard('bite');if(serving==='tart')crumbs(plateRoot.position,9)}hands.store(plate)}
 plate.act=mouthful;plate.use=mouthful
 plate.tick=(dt,t)=>{
  const now=which();if(now!==serving||mealDay!==meal()){if(mealDay!==meal()&&now){mealDay=meal();eaten=0;plate.warm=1;hands.sync()}serving=now;dish()}
  if(serving&&plate.shown&&(plate.warm=(plate.warm??.5)*exp(-dt/160))>.2&&eaten<most[serving]&&serving!=='tart'&&plate.far<7&&Math.random()<dt*2.4*plate.warm)world.emit('steam',{at:V(0,.07,0).add(plateRoot.position),n:1,dir:UP,speed:.14,spread:.5,size:.75,box:V(.05,0,.05)})
 }

 // ── Benches ──────────────────────────────────────────────────────────
 // Sitting down, the eyes come up from the plank to what is on the table.
 let nod=0
 world.rules.push(dt=>{if(nod<=0)return;nod-=dt*1.4;const w=hands.walk;if(!w.seat||nod<=0){nod=0;return}const d=-.34-w.data.pitch;if(abs(d)>.12)w.aim(0,-d*Math.min(1,dt*5))})
 for(const [i,z] of [5.073,6.927].entries()){
  const g=new T.Group();g.name='Bench seat';g.position.set(5,.47,z);scene.add(g)
  hands.press('picnic bench '+(i+1),g,{material:'wood',size:1.2,sign:'sit',when:out,reach:2.1,cursor:'open',shape:R=>[R.ColliderDesc.cuboid(1.23,.0115,.186)],
   act(h){let x=clamp(h?.point?.x??5,4.05,5.95);if(i&&visitor?.()&&x>4.68)x=4.68 // Beside a guest, not in his lap.
    ;sound('wood',.22);hands.sit({x,z:z+(i?.03:-.03),eye:1.2,yaw:i?0:PI,exit:[x,i?7.42:4.55]});nod=1}})
 }
 // Knock on the table and everything standing on it answers.
 hands.on('knock',({thing,speed,at})=>{if(speed<1.1||thing.mass<.6||abs(at.y-TOP)>.25||abs(at.x-5)>1.3||abs(at.z-6)>.6)return
  let n=0;for(const t of hands.things)if(t!==thing&&t.kind==='loose'&&t.shown&&t.size<.4&&n<4&&abs(t.root.position.y-TOP)<.05&&abs(t.root.position.x-5)<1.3&&abs(t.root.position.z-6)<.6){n++;if(t.vessel)t.vessel.wave=Math.min(1,t.vessel.wave+.4);const p=t.root.position.clone();setTimeout(()=>knock(t.material,'wood',.06*speed,t.size,hands.pan(p),hands.near(p)),30+n*22)}})

 // Wax, crumbs and pencil parings that belong to nobody.
 const c=ware(36)
 for(let i=0;i<9;i++){const a=c.rnd(0,6.28),r=c.rnd(.13,.2);c.ball('wax',c.rnd(.003,.0085),{at:[5.9+r*cos(a),TOP+.0006,5.73+r*sin(a)],flatten:.28,scale:[1,1,c.rnd(.8,1.5)]})}
 c.sheet('wax',(u,v)=>{const a=u*PI*2,r=v*(.021+.006*sin(3*a+1)+.004*sin(5*a));return [6.075+r*cos(a),TOP+.0012+.0024*(1-v*v),5.70+r*sin(a)*.8]},18,4,{flip:true})
 for(let i=0;i<8;i++){const x=c.rnd(5.36,5.52),z=c.rnd(5.98,6.06),t=c.rnd(0,6);c.sheet(i%3?'larch':'ruby',(u,v)=>{const a=t+u*2.4,r=.0052+.0028*v;return [x+r*cos(a),TOP+.0012+.0035*v,z+r*sin(a)]},7,1,{thick:.0004})}
 for(let i=0;i<30;i++)c.ball(i%4?'crust':'crumb',c.rnd(.0008,.0024),{at:[c.rnd(5.62,6.17),TOP+.001,c.rnd(5.93,6.3)],scale:[1,.6,1]})
 const litter=c.mesh('Table crumbs');litter.userData.soft=true;litter.castShadow=false;kit.tableTools.add(litter)

 // ── Lamp building ────────────────────────────────────────────────────
 function readingLamp(){
  if(props.clearTable)return null
  empty([5.16,.8842,5.45,5.67,1.5,6.03],{name:'Old lamp'}).removeFromParent();empty([5.5,.73,5.43,5.68,.9215,5.63],{name:'Old clamp'}).removeFromParent()
  const at=[5.59,TOP,5.534],coat=['green',{c:0x2f6d66}],lead='horn'
  const k=ware(37)
  // A cast foot clamped over the table edge.
  k.turn(coat,[[0,.0005],[.05,.0005],[.0545,.0025,1],[.0555,.0085,.8],[.052,.0165,.3],[.036,.0225],[.0235,.029],[.0205,.038,.3],[0,.038]],{n:40});k.ring('brass',.0215,.0022,{at:[0,.0385,0],wear:.7,n:8,steps:28})
  k.box('iron',[.05,.152,.011],{at:[0,-.052,-.0335],r:.003});k.box('iron',[.05,.012,.066],{at:[0,-.126,-.004],r:.003});k.box('iron',[.05,.009,.03],{at:[0,.0055,-.03],r:.003})
  k.rod('steel',[0,-.158,.008],[0,-.1,.008],.0058,.0058,{wear:.5});k.turn('brass',[[0,-.1],[.0155,-.1,.6],[.0165,-.0965,.9],[0,-.0962]],{at:[0,0,.008],n:22});k.rod('steel',[-.026,-.155,.008],[.026,-.155,.008],.0035,.0035,{wear:.7});for(const x of [-.027,.027])k.ball('steel',.0055,{at:[x,-.155,.008],wear:.9})
  const foot=stand('Reading lamp foot',at,k.mesh('Lamp foot iron'));foot.userData.soft=false
  // Turning post, lower arm with twin rods and a tension spring.
  const YAW=-.671,low=[0,.045,0],E=[0,.424,.022],H=[0,.078,.428]
  const arm=(k,a,b,spring)=>{
   const d=V(...b).sub(V(...a)),l=d.length();for(const x of [-.0105,.0105])k.rod('steel',[x,a[1],a[2]],[x,b[1],b[2]],.0042,.0042,{wear:.35});k.rod(coat,[0,a[1]+d.y*.1,a[2]+d.z*.1],[0,a[1]+d.y*.9,a[2]+d.z*.9],.0032)
   const e=V(0,-d.z,d.y).normalize().multiplyScalar(.017),coil=[];for(let i=0;i<=120;i++){const t=spring[0]+(spring[1]-spring[0])*i/120,q=i*.62;coil.push([.0048*cos(q),a[1]+d.y*t+e.y+.0048*sin(q)*d.z/l,a[2]+d.z*t+e.z-.0048*sin(q)*d.y/l])}
   k.tube('steel',coil,.0011,{n:5,steps:240,wear:.4});const q=t=>[0,a[1]+d.y*t+e.y,a[2]+d.z*t+e.z];k.rod('steel',q(.04),q(spring[0]),.0014);k.rod('steel',q(spring[1]),q(.96),.0014)}
  const joint=(k,p,r=.019)=>{for(const s of [-1,1]){k.turn(coat,[[r*.9,.013],[r,.0145,.6],[r,.0195,.9],[r*.8,.0215,.3],[0,.0215]],{at:p,rot:[0,0,s*PI/2],n:28});k.turn('brass',[[.0085,.0215,.5],[.0085,.0255,1],[.0065,.0275,.7],[0,.0275,.6]],{at:p,rot:[0,0,s*PI/2],n:6})}k.rod('steel',[-.014,p[1],p[2]],[.014,p[1],p[2]],r*.72,r*.72)}
  const a=ware(38);a.turn('brass',[[.0135,-.004],[.0165,-.002,.7],[.0165,.012,.6],[.012,.016],[.012,.02]],{n:24});joint(a,[0,.03,0]);arm(a,[0,.03,0],E,[.18,.5]);joint(a,E)
  const u=ware(39);arm(u,[0,0,0],H,[.12,.42]);joint(u,H,.017)
  // Shade: fluted enamel outside, cream within, a brass collar and a small tail.
  const h=ware(40),flute=(p,q=1)=>{const g=new T.LatheGeometry(p.map(z=>new T.Vector2(...z)),80),A=g.attributes.position;for(let i=0;i<A.count;i++){const x=A.getX(i),z=A.getZ(i),y=A.getY(i),e=y>-.075&&y<-.022?.045*(.5+.5*cos(10*Math.atan2(x,z)))**3*q:0;A.setX(i,x*(1+e));A.setZ(i,z*(1+e))}g.computeVertexNormals();return g}
  const skirt=[[.1075,-.1],[.1165,-.0985],[.1195,-.095],[.1185,-.09],[.1125,-.0835],[.105,-.0755],[.092,-.0645],[.075,-.0425],[.063,-.0275],[.049,-.0205],[.033,-.0185],[.0195,-.0175]]
  h.put(coat,flute(skirt),{wear:p=>p.y<-.088?.72:p.y<-.08?.4:.08,shade:p=>.78+1.4*Math.max(0,p.y+.1)})
  const under=skirt.map(([r,y])=>[Math.max(.002,r-.0022),y-.0018]).reverse(),ug=flute(under);h.put('cream',ug,{shade:p=>.94})
  h.ring('brass',.1185,.0024,{at:[0,-.0975,0],wear:.8,steps:64});h.turn('brass',[[.0205,-.0195],[.0225,-.017,.8],[.021,-.009,.5],[.0185,-.004,.9],[.0165,.004,.5],[0,.004]],{n:32})
  joint(h,[0,.0135,0],.0135);h.tube(coat,[[0,-.045,-.085],[0,-.028,-.105],[0,-.022,-.128]],.0042,{n:8,steps:9,wear:.5});h.ball('beech',.0088,{at:[0,-.0215,-.133],scale:[1,1,1.4],wear:.8})
  const post=new T.Group();post.position.set(...low);post.rotation.y=YAW;const elbow=new T.Group();elbow.position.set(...E);const head=new T.Group();head.position.set(...H)
  const am=a.mesh('Lamp lower arm'),um=u.mesh('Lamp upper arm'),hm=h.mesh('Lamp shade')
  const lens=new T.Mesh(new T.CircleGeometry(.098,40).rotateX(PI/2),kit.led);lens.position.y=-.0885;lens.name='Lamp lens';lens.userData.trim=true
  // Braided lead from the foot to the shade.
  const cord=ware(41);cord.tube(lead,[[.012,.03,-.004],[.02,.16,-.02],[.018,.34,-.008],[.012,.424,.012]],.0026,{n:6,steps:26,ply:0});am.add(cord.mesh('Lamp lead'))
  const cord2=ware(42);cord2.tube(lead,[[.012,-.002,-.012],[.02,-.045,.12],[.018,-.022,.29],[.008,.068,.42]],.0026,{n:6,steps:26});um.add(cord2.mesh('Lamp lead'))
  post.add(am,elbow);elbow.add(um,head);head.add(hm,lens);foot.add(post)
  const box=(w,h,d,x,y,z,q)=>R=>{const c=R.ColliderDesc.cuboid(w,h,d).setTranslation(x,y,z);return [q?c.setRotation(q):c]}
  const cap=(a,b,r)=>R=>{const p=V(...a),q=V(...b),d=q.clone().sub(p),t=new T.Quaternion().setFromUnitVectors(UP,d.clone().normalize()),c=p.add(q).multiplyScalar(.5);return [R.ColliderDesc.capsule(d.length()/2-r,r).setTranslation(c.x,c.y,c.z).setRotation(t)]}
  const list=[],follow=()=>{foot.updateMatrixWorld(true);for(const t of list)if(t.body){const p=t.root.getWorldPosition(V()),q=t.root.getWorldQuaternion(new T.Quaternion());t.body.setNextKinematicTranslation(p);t.body.setNextKinematicRotation(q)}hands.physics?.touch()}
  const common={material:'iron',when:out,creak:'iron',creakEvery:.14,size:.4,friction:9,drag2:4,changed:(v,quiet)=>{if(!quiet)follow()}}
  const swivel=hands.hinge('lamp arm',post,{...common,min:-2.4,max:2.4,mass:.5,glowRoot:am,shape:cap([0,.04,0],E,.02),stops:[-1.1,0,1.1],sounds:{start:null}})
  swivel.start=0
  const bend=hands.hinge('lamp elbow',elbow,{...common,axis:V(1,0,0),min:-.75,max:.62,mass:.45,glowRoot:um,shape:cap([0,0,.02],H,.019),stops:[-.4,0,.4],sounds:{start:null}})
  const nod=hands.hinge('lamp shade',head,{...common,axis:V(1,0,0),min:-.9,max:.75,mass:.35,glowRoot:hm,small:true,shape:R=>[R.ColliderDesc.cylinder(.042,.112).setTranslation(0,-.056,0)],stops:[-.45,0,.4],sounds:{start:null}})
  for(const t of [swivel,bend,nod]){t.value||=0;list.push(t)}
  // Rocker switch in the foot.
  const sw=ware(43);sw.turn('brass',[[.0125,0],[.0125,.0035,.8],[.0095,.0045,.6],[0,.0045]],{n:22});sw.tube('steel',[[0,.003,0],[0,.0125,.0028]],t=>.0022+.0012*t,{n:8,steps:4,wear:.9})
  const button=new T.Group();button.position.set(.006,.0178,.0375);button.rotation.x=.55;button.add(sw.mesh('Lamp switch'));foot.add(button)
  let on=null
  const key=hands.press('lamp switch',button,{material:'brass',size:.06,small:true,sign:'light',when:out,cursor:'tap',shape:R=>[R.ColliderDesc.cuboid(.017,.012,.017).setTranslation(0,.006,0)],
   act(){on=lit()?0:1;tone(2100,.05,.03,0,1700,hands.pan(foot.position));breath(4200,.1,.014,0,1.2,hands.pan(foot.position));sound('pin',.2);heard('switch');hands.store(key)}})
  key.sign=()=>lit()?'snuff':'light'
  key.keep=()=>on==null?undefined:[on,s.day];key.restore=k=>{on=Array.isArray(k)&&(k[1]===s.day)?k[0]:null};key.restore(s.things?.['lamp switch']?.[1]);key.dawn=()=>{on=null}
  // A full day on the panel gives a strong light. Without it there is a glimmer.
  const charge=()=>s.aligned===s.day?1:.34,lit=()=>on==null?s.aligned===s.day&&!!world.sky().night:!!on
  const moth=moths(),lightAt=V(),beam=props.reading;scene.add(moth)
  let glow=0
  world.rules.push((dt,t)=>{
   if(!foot.visible&&!out()){beam.intensity=0;return}
   foot.visible=out()
   if(foot.position.distanceToSquared(hands.camera.position)>900)return
   const night=world.sky().night?1:world.sky().daylight<.6?.55:.3,want=lit()&&out()?charge():0
   glow+=(want-glow)*Math.min(1,dt*(want>glow?22:14));beam.intensity=glow*.95*night;kit.led.emissiveIntensity=.06+glow*(1.1+2*night)
   head.localToWorld(lightAt.set(0,-.125,0));beam.position.copy(lightAt)
   moth.tick(t,dt,lightAt,glow>.2&&world.sky().night&&!world.sky().rain)
  })
  return {swivel,bend,nod,key,foot,lit,follow}
 }
 return {aneroid,reading,board,loaf,knife,breads,plate,lamp,get whole(){return whole},get shown(){return shown}}
}

// ── Shapes and pictures ───────────────────────────────────────────────────
function dialArt(){
 const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d'),R=256
 const g=q.createRadialGradient(230,220,20,256,256,262);g.addColorStop(0,'#f6eed6');g.addColorStop(.72,'#ecdfbd');g.addColorStop(1,'#c9ad78');q.fillStyle=g;q.fillRect(0,0,512,512)
 for(let i=0;i<900;i++){q.fillStyle=i%2?'#7b552210':'#fffbe820';q.fillRect((i*197.3)%512,(i*i*.531)%512,2.2,1.4)}
 q.translate(R,R);q.strokeStyle='#33251a';q.fillStyle='#33251a'
 for(const [r,w] of [[214,2.2],[190,1],[92,1.4]]){q.lineWidth=w;q.beginPath();q.arc(0,0,r,0,7);q.stroke()}
 for(let i=0;i<=80;i++){const a=(i/80-.5)*4.1,big=i%10===0,mid=i%5===0;q.save();q.rotate(a);q.lineWidth=big?3.4:mid?2.2:1.2;q.beginPath();q.moveTo(0,-190);q.lineTo(0,big?-160:mid?-172:-180);q.stroke();q.restore()}
 // The weather in little engravings, from storm on the left to dry on the right.
 const at=(a,fn)=>{q.save();q.rotate(a);q.translate(0,-126);q.rotate(-a*.82);fn();q.restore()}
 const cloud=(k=1)=>{q.beginPath();q.arc(-15*k,4,10*k,2.2,4.9);q.arc(-3*k,-6*k,13*k,3.6,5.8);q.arc(13*k,2,10*k,4.6,1.2);q.closePath();q.lineWidth=2.4;q.stroke()}
 const sun=(r,rays)=>{q.lineWidth=2.4;q.beginPath();q.arc(0,0,r,0,7);q.stroke();for(let i=0;i<rays;i++){const a=i*6.283/rays;q.beginPath();q.moveTo((r+5)*Math.cos(a),(r+5)*Math.sin(a));q.lineTo((r+(i%2?11:15))*Math.cos(a),(r+(i%2?11:15))*Math.sin(a));q.stroke()}}
 at(-1.72,()=>{cloud();q.lineWidth=2.6;q.beginPath();q.moveTo(3,13);q.lineTo(-5,25);q.lineTo(3,25);q.lineTo(-4,38);q.stroke()})
 at(-.9,()=>{cloud();q.lineWidth=2;for(const x of [-13,-3,7,16]){q.beginPath();q.moveTo(x,16);q.lineTo(x-5,29);q.stroke()}})
 at(0,()=>{q.save();q.translate(10,-6);sun(8,10);q.restore();q.globalCompositeOperation='source-over';cloud(.9)})
 at(.9,()=>sun(11,14));at(1.72,()=>{sun(14,18);q.lineWidth=1.4;q.beginPath();q.arc(0,0,8,0,7);q.stroke()})
 q.strokeStyle='#9a3b20';q.lineWidth=1.6;q.beginPath();for(let i=0;i<=160;i++){const a=i*Math.PI/80,r=50+7*Math.cos(8*a);q.lineTo(r*Math.sin(a),r*Math.cos(a))}q.stroke()
 q.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6;q.moveTo(10*Math.sin(a),10*Math.cos(a));q.lineTo(34*Math.sin(a),34*Math.cos(a))}q.stroke()
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
// A long rye loaf with three slashes. whole: how much of it is left. With a
// thickness it returns just the slice at the cut.
function loafGeometry(whole,slice=0){
 const L=.25,x1=-L/2+L*whole,x0=slice?x1-slice:-L/2,k=ware(51),A=60,N=slice?3:Math.max(8,Math.round(116*whole))
 const span=x=>Math.pow(Math.max(0,1-Math.pow(abs(2*x/L),2.9)),.52)
 const ring=(x,a)=>{const e=span(x),c=cos(a),q=sin(a),W=.0655*e*(1+.03*sin(x*61)),H=.0925*Math.pow(e,1.06)*(1+.025*sin(x*47+1))
  let z=W*Math.sign(c)*Math.pow(abs(c),.82),y=q>0?.0165+(H-.0165)*Math.pow(q,.88):.0165-.0165*Math.pow(abs(q),.45)*Math.min(1,e*1.4)
  // Slashes open into pale ears.
  const u=x+z*.52,g=Math.max(...[-.066,0,.066].map(c=>exp(-(((u-c)/.0098)**2))))*smoothstep(q,.35,.8);y-=.0115*g;const ear=Math.max(...[-.066,0,.066].map(c=>exp(-(((u-c-.0135)/.0048)**2))))*smoothstep(q,.35,.8);y+=.0068*ear
  return [x,y,z,g]}
 const toast=new T.Color(0x4a230d),cuts=(p,o,w)=>{const u=p.x+p.z*.52;return Math.max(...[-.066,0,.066].map(q=>exp(-(((u-q-o)/w)**2))))}
 const top=p=>smoothstep(p.y,.045,.08),shade=(p,n,c)=>{const t=top(p);c.lerp(toast,.3*(.5+.5*sin(p.x*71+3*sin(p.z*90)))*t);c.lerp(toast,.85*cuts(p,.0135,.0046)*t+(p.y<.012?.45:0));return .92+.2*t}
 // Flour from the basket still lies in rings between the cuts, and the cuts have
 // torn open. The shader draws both, grain by grain.
 const flour=p=>{const band=.5+.5*sin(p.x*470+2.8*sin(p.z*31)+1.7*sin(p.x*83));return .1+.52*smoothstep(band,.2,.95)*smoothstep(p.y,.026,.058)*(.62+.38*sin(p.x*173+p.z*131)**2)},torn=p=>cuts(p,0,.0105)*top(p)*.98
 const start=slice?x0:-L/2+.0008,stop=Math.max(x0+.002,Math.min(x1,L/2-.0008))
 // The rows run along the slashes, so the lip of each is one clean line. Where the
 // loaf has been cut they run on past the knife and are held back at its plane.
 const sawn=whole<.985,on=(u,v)=>{const a=u*PI*2,x=lerp(start,!slice&&sawn?stop+.037:stop,v);return ring(slice?x:Math.min(stop,x-.52*ring(Math.min(x,stop),a)[2]*smoothstep(x-start,0,.06)*(sawn?1:smoothstep(stop-x,0,.06))),a)},spot=(u,v)=>V(...on(u,v))
 k.sheet('crust',(u,v)=>{const r=on(u,v);return [slice?r[0]-x0:r[0],r[1],r[2]]},A,N,{flip:true,solid:true,shade:slice?(p,n,c)=>shade(V(p.x+x0,p.y,p.z),n,c):shade,wear:(u,v)=>flour(spot(u,v)),bare:(u,v)=>torn(spot(u,v))})
 const cap=(x,flip)=>k.sheet('crumb',(u,v)=>{const r=ring(x,u*PI*2),f=v;return [(slice?x-x0:x)+(flip?-1:1)*.0003*sin(v*40+u*PI*4)*(1-v),.036+(r[1]-.036)*f,r[2]*f]},A,7,{flip,solid:true,wear:(u,v)=>v,shade:(p,n,c)=>{const r=ring(x,Math.atan2(p.y-.036,p.z||1e-5));const d=hypot(p.y-.036,p.z)/Math.max(.004,hypot(r[1]-.036,r[2]));return .9+.18*(1-d)}})
 if(sawn||slice)cap(Math.min(x1,L/2-.001),false)
 if(slice)cap(x0,true)
 const g=k.geometry();if(slice)g.translate(-slice/2,-.001,0);return g
}
function hunk(){
 const k=ware(Math.random()*900|0),r=k.rnd(0,9)
 k.put('crumb',new T.IcosahedronGeometry(.031,4),{shade:(p,n,c)=>{if(p.y>.006&&p.x>-.012)c.setHex(0x7d431b);return .9}})
 const g=k.geometry(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=1+.17*sin(x*150+r)*sin(z*130+r)+.1*sin(y*260+x*190);p.setXYZ(i,x*q*1.15,y*q*.8+.02,z*q)}g.computeVertexNormals();return g
}
// Three possible plates. Each knows how it looks after so many mouthfuls.
function meals(){
 const root=(...k)=>{const g=new T.Group();g.add(...k);return g}
 const plate=ware(71);plate.turn('clay',[[0,.001],[.062,.001],[.066,.0025,.4],[.082,.0075],[.108,.0125],[.117,.0155,.6],[.118,.018,.8],[.115,.0185,.5],[.104,.0158],[.08,.0112],[.064,.0065],[0,.006]],{n:56,shade:(p,n,c)=>{const r=hypot(p.x,p.z);if(abs(r-.106)<.0045&&p.y>.012)c.setHex(0x2c6462);return 1}})
 const wedges=[];for(let i=0;i<6;i++){const k=ware(72+i),a0=i*PI/3,w=PI/3-.035
  const arc=(r0,r1,y0,y1,st,o)=>k.sheet(st,(u,v)=>{const a=a0+u*w,r=lerp(r0,r1,v);return [r*sin(a),lerp(y0,y1,v),r*cos(a)]},9,3,o)
  arc(.002,.0815,.0085,.0085,'crust',{flip:false});arc(.0815,.0915,.0085,.031,'crust',{flip:false,wear:.4});arc(.0915,.078,.031,.0265,'crust',{wear:.6});arc(.078,.002,.0265,.0275,['ruby',{c:0x7e1d1b,r:.16}],{})
  for(const s of [0,1])k.sheet('crumb',(u,v)=>{const a=a0+s*w,r=.002+.086*u,y=.0085+(u>.86?.019:.0185)*v;return [r*sin(a),y,r*cos(a)]},6,3,{flip:!s})
  for(let j=0;j<7;j++){const a=a0+k.rnd(.12,.92),r=k.rnd(.02,.07);k.ball(['ruby',{c:j%2?0x9c2320:0x5a1420,r:.14}],k.rnd(.0052,.008),{at:[r*sin(a),.029,r*cos(a)],flatten:.8})}
  for(const d of [.33,.68]){const a=a0+d*w;k.tube('crust',[[.012*sin(a),.031,.012*cos(a)],[.045*sin(a+.05),.0335,.045*cos(a+.05)],[.082*sin(a),.031,.082*cos(a)]],.0036,{flat:.5,n:7,steps:8,wear:.5})}
  wedges.push(k.mesh('Tart wedge'))}
 const bowl=ware(80);bowl.turn('clay',[[0,.002],[.042,.002],[.045,.0005,.6],[.048,.003,.4],[.052,.011],[.078,.031],[.0955,.055],[.0985,.063,.7],[.097,.0665,.9],[.0945,.0655,.5],[.0905,.055],[.073,.034],[.046,.0165],[0,.0135]],{n:56,shade:(p,n,c)=>{const r=hypot(p.x,p.z);if(p.y>.058)c.setHex(0x2c6462);return 1}})
 bowl.tube('beech',[[.03,.05,.02],[.09,.081,.055],[.135,.098,.082]],t=>.0042+.001*t,{n:9,steps:16,wear:.5});bowl.put('beech',new T.SphereGeometry(1,16,10).scale(.021,.0065,.015),{at:[.026,.046,.018],rot:[.2,-.5,.3],wear:.4})
 const st=ware(81);st.sheet(['crust',{c:0xb06a24}],(u,v)=>{const a=u*PI*2,r=.088*v;return [r*cos(a),.049+.014*(1-v*v)+.0035*sin(r*190+3*a),r*sin(a)]},36,8,{wear:.2});for(let i=0;i<22;i++){const a=i*2.4,r=.075*Math.sqrt((i+.5)/22);st.ball([i%3?'crumb':'crust',{c:[0xd8a23c,0x6d7b32,0xb5512a][i%3],r:.45}],st.rnd(.006,.0105),{at:[r*cos(a),.0605-.012*(r/.075)**2,r*sin(a)],flatten:.7,rot:[0,a,.3]})}
 const stew=st.mesh('Stew'),cup=ware(82);cup.turn('clay',[[0,.012],[.026,.012],[.028,.0085,.5],[.032,.011,.4],[.043,.026],[.0495,.05],[.052,.0705,.7],[.0508,.0725,.9],[.0492,.071,.5],[.0465,.05],[.04,.028],[.027,.0165],[0,.0155]],{n:48});cup.tube('clay',[[.0485,.061,0],[.066,.064,0],[.073,.05,0],[.062,.035,0],[.0445,.033,0]],.0042,{n:9,steps:22,flat:1.3})
 const brew=new T.CircleGeometry(.0455,40).rotateX(-PI/2),depth=new Float32Array(3*brew.attributes.position.count).fill(1);depth[0]=.34;depth[1]=.2;depth[2]=.1
 // Shallow at the wall, where the glaze shows through, and dark in the middle.
 brew.setAttribute('color',new T.BufferAttribute(depth,3));const tea=new T.Mesh(brew,new T.MeshStandardMaterial({color:0xc98a3c,vertexColors:true,roughness:.06}));tea.name='Tea liquid'
 return {
  tart:{root:root(plate.mesh('Plate'),...wedges),show(n){wedges.forEach((o,i)=>{o.visible=i>=n})}},
  bowl:{root:root(bowl.mesh('Bowl'),stew),show(n){const k=1-n/6;stew.visible=n<6;stew.scale.set(.62+.38*k,1,.62+.38*k);stew.position.y=-.031*(1-k)}},
  tea:{root:root((()=>{const p=ware(83);p.turn('clay',[[0,.001],[.04,.001],[.044,.003],[.07,.0095],[.0745,.0125,.8],[.0725,.0135,.6],[.045,.0075],[0,.0065]],{n:48,shade:(p,n,c)=>{const r=hypot(p.x,p.z);if(r>.066&&p.y>.009)c.setHex(0x2c6462);return 1}});return p.mesh('Tea saucer')})(),cup.mesh('Tea cup'),tea),show(n){tea.visible=n<5;const k=1-n/5;tea.position.y=lerp(.0185,.064,k);tea.scale.setScalar(lerp(.62,1.04,k))}}
 }
}
// Three pale moths that cannot leave the lamp alone.
function moths(){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.004,.0145,0,-.009,.0115,0,.0085,0,0,-.004,-.0145,0,-.009,-.0115,0,.0085],3));g.setAttribute('side',new T.Float32BufferAttribute([0,1,1,0,-1,-1],1));g.computeVertexNormals()
 const clock={value:0},m=new T.MeshStandardMaterial({color:0xd8c9a8,side:T.DoubleSide,roughness:.95});m.onBeforeCompile=q=>{q.uniforms.clock=clock;q.vertexShader='attribute float side;uniform float clock;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat beat=sin(clock*58.+instanceMatrix[3].x*90.)*1.05;transformed.y+=abs(position.x)*sin(beat);transformed.x*=cos(beat);')}
 const o=new T.InstancedMesh(g,m,3),d=new T.Object3D(),p=[0,1,2].map(()=>V());o.name='haze of moths';o.visible=false;o.frustumCulled=false
 o.tick=(t,dt,at,on)=>{if(!on){o.visible=false;return}clock.value=t
  for(let i=0;i<3;i++){const w=1.9+.5*i,a=t*w+i*2.1+.6*sin(t*1.3+i),r=.13+.07*sin(t*.9+i*2)+.05*sin(t*3.1+i),q=p[i];if(!o.visible)q.copy(at);q.lerp(d.position.set(at.x+r*cos(a),at.y+.02+.07*sin(t*2.3+i*1.7),at.z+r*sin(a)),Math.min(1,dt*7));d.position.copy(q);d.rotation.set(.3*sin(t*5+i),-a-Math.PI/2,.3);d.updateMatrix();o.setMatrixAt(i,d.matrix)}
  o.instanceMatrix.needsUpdate=true;o.visible=true}
 return o
}
