import * as T from 'three'
import {knock,scrape} from './knock.js'
import {turned} from './clasp.js'
import {kit as gardenKit} from './orto.js'
import {rowState,readBed,byId} from './terraces.js'
import {available,variety,rowOf,rootCrop,crops,families,patch} from './seedling.js'
import {ground} from './world.js'
import {rod} from './pinch.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,maker,cargo,twin,seen,threads} from './yardKit.js'
import {within,flight,lipOf} from './pour.js'

// The kitchen garden by hand: water soaks in, seedlings go from pot to bed,
// roots come up with a tug, and what falls on the ground can be swept.
export function garden({game,state:s,hands,world,save,sound,lift,walk,seat,wetten,K,water,light}){
 const {scene}=game,make=seed=>maker(game,seed),tmp=V(),at=V(),pan=p=>hands.pan(p),near=p=>hands.near(p)
 const open=()=>K.stocked(),autumn=()=>game.weather().index===0

 // ── Watering can ─────────────────────────────────────────────────────
 // Green enamel over tin, chipped where it is always set down.
 const can=(()=>{
  const m=make(311),g=new T.Group(),G=0x3f6a43,D=0x2c4d33
  const low=(x,y)=>.35*(1-smoothstep(y,0,.05))+.2
  m.turned([[.001,.004],[.094,.004,1],[.101,.008],[.104,.02],[.103,.1],[.1,.182,1],[.106,.186],[.106,.192],[.1,.197],[.094,.193],[.094,.18],[.098,.02],[.001,.014]],{c:G,kind:'enamel',n:40,oval:.86,wear:low})
  m.hoop(.104,.0026,{c:D,kind:'enamel',at:[0,.048,0],oval:.86,wear:.35});m.hoop(.102,.0026,{c:D,kind:'enamel',at:[0,.15,0],oval:.86,wear:.3})
  // The front half is roofed over so nothing slops.
  m.put(new T.SphereGeometry(1,24,8,Math.PI*.5,Math.PI,0,Math.PI/2).scale(.0985,.036,.085).rotateY(-Math.PI/2).rotateY(Math.PI/2),{c:G,kind:'enamel',at:[0,.19,0],turn:[0,0,0],wear:.25,way:'x',sheet:true})
  m.pipe([[-.085,.042,0],[-.15,.075,0],[-.215,.165,0],[-.262,.262,0]],u=>.021-.009*u,{c:G,kind:'enamel',edges:14,n:18,wear:.25})
  m.rod([-.112,.092,0],[-.186,.128,0],.0045,{c:D,kind:'iron'})
  m.turned([[.011,0],[.013,.012],[.034,.038],[.036,.043],[.034,.046],[.002,.052]],{c:0xb98a45,kind:'brass',n:24,at:[-.258,.255,0],turn:[0,0,.42]})
  for(let i=0;i<19;i++){const a=i*2.4,r=.029*Math.sqrt(i/19);m.ball(.0016,{c:0x2b1d10,at:[-.258-.42*.05+r*Math.sin(a)*.9,.255+.048+r*Math.sin(a)*.4,r*Math.cos(a)],detail:0})}
  m.pipe([[-.05,.2,0],[-.045,.262,0],[.01,.29,0],[.062,.262,0],[.075,.195,0]],.0062,{c:D,kind:'iron',edges:8,n:22,wear:.6})
  m.rod([-.018,.289,0],[.036,.287,0],.0105,{c:0x8a5a30,kind:'wood',edges:10,wear:.8})
  m.pipe([[.1,.165,0],[.142,.172,0],[.158,.12,0],[.142,.062,0],[.102,.045,0]],.0058,{c:D,kind:'iron',edges:8,n:22,wear:.6})
  m.done(g,'Green watering can');g.position.set(-10.04,ground(-10.04,8.62)+.004,8.62);g.rotation.y=2.2;scene.add(g)
  const t=hands.loose('watering can',g,{material:'tin',mass:1.1,face:-Math.PI/2,hold:[.23,-.4,-.62],hand:[.215,-.125,-.52],grip:'shaft',gripAt:[.009,.288,0],gripAxis:[-1,0,0],gripOut:[0,1,0],pourTilt:.95,when:open,
   box:new T.Box3(V(-.29,0,-.1),V(.16,.3,.1)),
   shape:R=>[R.ColliderDesc.cylinder(.098,.1).setTranslation(0,.098,0),R.ColliderDesc.cuboid(.075,.012,.012).setTranslation(-.18,.15,0).setRotation(new T.Quaternion().setFromAxisAngle(V(0,0,1),-.95)),R.ColliderDesc.ball(.034).setTranslation(-.27,.28,0),R.ColliderDesc.cuboid(.02,.06,.01).setTranslation(.145,.115,0),R.ColliderDesc.cuboid(.05,.03,.01).setTranslation(.01,.26,0)]})
  world.vessel(t,{radius:.09,floor:.016,rim:.186,level:.35,tip:[-.285,.3,0]})
  t.vessel.rate=.24;t.vessel.rose=true
  // Tipped with both hands: the left one takes the handle at the back.
  t.brace={kind:'handle',at:[.157,.118,0],axis:[0,1,0],out:[1,0,0],r:.0058}
  let rain=0,run=0
  const fine=threads(game,light)
  const was=t.tick,rose=V(.045,.008,.045),way=V()
  t.tick=(dt,time,st)=>{
   was?.(dt,time,st)
   const on=t.pouring&&t.held&&t.tip>.35&&t.vessel.level>.02;run=damp(run,on?1:0,on?6:14,dt)
   if(run<.02){fine.mesh.visible=false;return}
   t.root.updateMatrixWorld(true);lipOf(t.vessel,t.root.quaternion,at,way).add(t.root.position)
   // The rain falls on what is pointed at, or on the ground below.
   const p=hands.hover?.point,floor=p&&within(game.camera.position,hands.hover,t.vessel)&&p.y<at.y-.05?p.y:ground(at.x,at.z);fine.set(at,way,floor,run)
   if(!on||(rain-=dt)>0)return;rain=.035
   at.addScaledVector(way,flight(t.vessel)*Math.max(0,at.y-floor)).setY(floor+.008);world.emit('drop',{at,n:1,dir:UP,speed:.5,spread:.8,size:.42,floor,box:rose})
   if(Math.random()<.22)sound('sprinkle',.3,{pan:pan(at)})
  }
  return t
 })()

 // ── The bed ──────────────────────────────────────────────────────────
 const {plot,bed}=game.places,[bx]=byId.garden.at,bz=byId.garden.at[1],rowX=[-.43,0,.43]
 const row=()=>readBed(s,'garden'),fresh=()=>({count:0,fruit:-1,prepared:false,picked:0,sown:null})
 const redraw=()=>{plot.update(row(),game.weather());hands.sync()}
 const beds=()=>open()&&seen(bed),busy=()=>hands.task?.kind==='garden'
 const damp0=[0,0,0];let shownWet=[-1,-1,-1]
 const perk=[0,0,0]
 const earth=new T.Group();earth.name='Loam of the kitchen garden';earth.position.set(bx,0,bz);scene.add(earth)
 const soil=hands.press('garden soil',earth,{material:'turf',size:1.2,when:beds,box:new T.Box3(V(-.77,.36,-.37),V(.77,.4,.37)),
  shape:R=>[R.ColliderDesc.cuboid(.76,.014,.355).setTranslation(0,.386,0)],
  watered(n,kind,p){
   const x=p.x-bx;for(let i=0;i<3;i++)damp0[i]=clamp(damp0[i]+n*2.6*Math.exp(-((x-rowX[i])**2)/.05),0,1)
   if(Math.random()<.3)world.emit('soil',{at:p,n:1,dir:UP,speed:.5,spread:.6,floor:.392,size:.5})
   if(Math.random()<.12)sound('soil',.16,{pan:pan(p)})
   soak();return true
  },
  // A seedling out of its pot goes where the finger points.
  accepts:o=>o.pot!=null&&!o.bare&&patch(s).count<3&&patch(s).sown==null&&game.weather().snow<.44?'dip':null,
  accept(o){plant(o)},
  act(hit){const p=hit?.point||earth.position;crumble(p,7);sound('soil',.4,{pan:pan(p)});hand(p)}})
 function hand(p){// Loosen it with the fingertips. Worked soil is ready soil.
  const w=rowState(s,'garden'),q=w.patch
  if(q?.sown!=null||game.weather().snow>.44)return
  soil.worked=(soil.worked||0)+1
  if(soil.worked>2&&!q?.prepared&&!w.lastBasket?.length){(w.patch??=fresh()).prepared=true;redraw();save()}
 }
 function crumble(p,n){world.emit('soil',{at:p,n,dir:UP,speed:.7,spread:.8,floor:.392})}
 function soak(){
  const q=s.patch,step=damp0.some((v,i)=>Math.abs(v-shownWet[i])>.16)||damp0.some((v,i)=>v>=1&&shownWet[i]<1)
  if(!step)return
  shownWet=[...damp0]
  if(q&&q.sown==null&&q.count){q.moist=[...damp0];if(q.count===3&&damp0.every(v=>v>.86)){q.moist=[1,1,1];q.sown=s.day;q.picked??=0;redraw();save();return}}
  plot.soil.wet(q?.sown!=null?[1,1,1]:damp0);soil.day=s.day;hands.store(soil);save()
 }
 soil.keep=()=>[soil.day??-1,...damp0.map(v=>Math.round(v*100)/100)]
 soil.restore=k=>{damp0.fill(0);if(k&&k[0]===s.day)for(let i=0;i<3;i++)damp0[i]=k[i+1];soil.day=k?.[0];shownWet=[-1,-1,-1]}
 soil.restore(s.things?.['garden soil']?.[1])
 soil.dawn=()=>{damp0.fill(0);shownWet=[-1,-1,-1];soil.worked=0}
 function plant(o){
  const w=rowState(s,'garden'),q=w.patch??=fresh(),id=families[s.tray??0][o.pot]
  q.prepared=true;q.row??=rowOf(q);const i=q.count;q.row.push(id);q.count++;q.fruit=q.row[0]
  o.bare=true;redraw();hands.store(o)
  at.set(bx+rowX[i],.4,bz-.084);crumble(at,12);sound('soil',.65,{pan:pan(at)});sound('leaves',.3,{pan:pan(at)});perk[i]=-.6;save()
 }

 // ── Pots ─────────────────────────────────────────────────────────────
 plot.pots.forEach((q,i)=>{
  const m=make(500+i),dirt=m.rnd
  // Crumbs on the rim, a tide line, and the thumb marks of the last filling.
  for(let j=0;j<16;j++){const a=dirt()*TAU,r=.101+.018*dirt();m.ball(.0024+.004*dirt()**2,{c:[0x4a3220,0x38251a,0x6b4c33][j%3],kind:'soil',at:[r*Math.sin(a),.163+.002*dirt(),r*Math.cos(a)],detail:0,lump:.3,salt:j})}
  m.turned([[.001,.1525],[.05,.154],[.099,.1515]],{c:0x5a3d28,kind:'soil',n:20,shade:()=>1})
  const skin=m.done(q.tray,'Potting soil').children[0]
  const tone=skin.material.clone();tone.onBeforeCompile=skin.material.onBeforeCompile;tone.customProgramCacheKey=skin.material.customProgramCacheKey;tone.userData={soak:{value:0}};skin.material=tone
  const t=hands.loose('seedling pot '+(i+1),q.tray,{material:'ceramic',mass:1.3,shape:'can',hold:[.2,-.32,-.52],hand:[.12,-.20,-.52],grip:'two',gripAt:[.118,.125,0],second:{at:[-.118,.125,0],axis:[0,1,0],kind:'two'},box:new T.Box3(V(-.12,0,-.12),V(.12,.166,.12)),
   when:()=>beds()&&!plot.basket.visible,
   keep:()=>[t.bare?s.day+1:0,Math.round(t.damp*100)/100,s.day],restore(k){this.bare=!!(k?.[0]&&s.patch?.count);this.damp=k&&s.day-(k[2]||0)<2?k[1]:0},
   watered(n){const was=t.damp;t.damp=clamp(t.damp+n*3.2,0,1);if(was<1&&t.damp>=1)t.spring=1;if(t.damp>=1&&Math.random()<.2)world.emit('drop',{at:tmp.copy(t.root.position).add(V(.09*(Math.random()-.5),.012,.09*(Math.random()-.5))),n:1,speed:.05});return t.damp<1||Math.random()<.7}})
  t.pot=i;t.damp??=0
  t.dawn=()=>{t.damp*=.35;hands.store(t)}
  let shown=-1
  t.tick=dt=>{
   if(t.root.position.distanceToSquared(game.camera.position)>160)return
   if(game.weather().rain&&!t.held&&world.exposed(t.root.position,t))t.damp=Math.min(1,t.damp+dt*.03)
   if(Math.abs(t.damp-shown)>.02){shown=t.damp;tone.color.setScalar(1.25-.72*t.damp);tone.userData.soak.value=.45*t.damp}
   if(t.bare&&!s.patch?.count){t.bare=false;hands.store(t)}
   const sprout=q.shoot;if(!sprout)return
   sprout.visible=!t.bare&&s.patch?.sown==null
   // Thirsty leaves hang. They lift over a few seconds after a drink.
   t.lift=damp(t.lift??t.damp,t.damp>.35?1:0,.7,dt);t.spring=damp(t.spring||0,0,1.8,dt)
   const lag=t.held&&t.lag?clamp(t.lag.distanceTo(t.before||t.lag)*3,0,.3):0;(t.before??=V()).copy(t.lag||t.root.position)
   t.sway=damp(t.sway||0,lag,6,dt);const w=world.wind(t.root.position)
   sprout.rotation.set(.2*(1-t.lift)+.03*w.x*Math.sin(world.now*3+i)+t.sway,0,.12*(1-t.lift)*(i%2?1:-1)+.03*w.z*Math.sin(world.now*2.6+i*2))
   sprout.scale.y=.48*(.84+.16*t.lift+.07*t.spring)
  }
  K.lend(t,'garden')
 })

 // ── Pulling up ───────────────────────────────────────────────────────
 const larder=new T.Group();larder.visible=false;scene.add(larder);const dig=gardenKit(larder)
 function vegetable(id,muddy=0,p,quiet=false){
  const o=dig.crop(id,larder),g=new T.Group();g.name='Fresh '+crops[id].toLowerCase()
  o.geometry.computeBoundingBox();const c=o.geometry.boundingBox.getCenter(V()),z=o.geometry.boundingBox.getSize(V()),k=Math.min(1,.27/Math.max(z.x,z.y,z.z))
  o.position.copy(c).multiplyScalar(-k);o.scale.setScalar(k);o.removeFromParent();g.add(o)
  o.material=o.material.clone();o.material.onBeforeCompile=dig0.onBeforeCompile;o.material.customProgramCacheKey=dig0.customProgramCacheKey
  g.position.copy(p);if(!quiet)scene.add(g)
  return {g,mesh:o,base:o.material}
 }
 const dig0=dig.batch(larder,({oval})=>oval(0x3a2a1c,[0,0,0],[.01,.01,.01])).material
 // Earth clings until it is rinsed.
 function muddy(t,mesh,k=1){
  const m=mesh.material,was=m.onBeforeCompile,cake={value:k},key=m.customProgramCacheKey()
  m.onBeforeCompile=function(sh,r){
   was.call(this,sh,r);sh.uniforms.cake=cake
   sh.vertexShader='varying vec3 vCake;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCake=position;')
   sh.fragmentShader='uniform float cake;varying vec3 vCake;float ck(vec3 p){return .5+.25*sin(p.x*61.+sin(p.y*47.))+.25*sin(p.z*73.+p.y*39.+2.*sin(p.x*29.));}\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float ce=ck(vCake)*.62+ck(vCake*3.1)*.38,cm=smoothstep(1.02-cake*.86,1.1-cake*.72,ce);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.066,.036)*(.7+.7*ck(vCake*7.)),cm);roughnessFactor=mix(roughnessFactor,.97,cm);`)
  }
  m.customProgramCacheKey=()=>key+'-caked';m.needsUpdate=true
  t.mud=k
  t.scrub=n=>{if(t.mud<=0)return false;t.mud=Math.max(0,t.mud-n);cake.value=t.mud;return true}
  t.keep=()=>[t.bites||0,Math.round(t.mud*100)/100];t.setMud=v=>{t.mud=v;cake.value=v}
 }
 function edible(t,flesh){
  const keep=t.keep;world.food(t,{bites:4,flesh,radius:.03,crumbs:false});const again=t.restore
  t.keep=()=>[t.bites||0,Math.round((t.mud||0)*100)/100];t.restore=k=>{again(Array.isArray(k)?k[0]:k||0);if(Array.isArray(k))t.setMud?.(k[1])}
  const eat=t.use;t.sign=()=>t.mud>.35?'shake':'eat'
  // Nobody eats the earth. Knock it off against the hand first.
  t.use=(hit,q)=>{if(t.mud>.35){t.scrub(.24);world.emit('soil',{at:t.root.position,n:7,dir:V(0,-1,0),speed:.5,spread:.8});sound('soil',.3);return}eat(hit,q)}
  void keep;t.restore(s.things?.[t.id]?.[7])
 }
 const flesh=[0xe8674a,0xf0963c,0xe9e2d2,0xf0dfae,0xc22f5a,0xf4efe2,0xf7efe9,0xe8e2c4,0xf2c33a,0xdfe6b4,0xf2a33c,0xeff2df,0xe3ebcd]
 const tugs=rowX.map((x,i)=>{
  const g=new T.Group();g.name='Bed plant';g.position.set(bx+x,.385,bz-.084);scene.add(g)
  const ready=()=>beds()&&!busy()&&s.patch?.sown!=null&&!s.patch.covered&&!cloth.out()&&available(patch(s),s.day).includes(i)
  let pull=0,auto=0,creaked=0
  const t=hands.press('bed plant '+(i+1),g,{material:'cloth',size:.34,reach:2.75,when:ready,box:new T.Box3(V(-.13,0,-.13),V(.13,.3,.13)),shape:R=>[R.ColliderDesc.cylinder(.15,.125).setTranslation(0,.15,0)],
   cursor:'fist',sign:'throw',rub(dx,dy){pull=clamp(pull+Math.max(0,-dy)*.0055+Math.abs(dx)*.0012,0,1.05)},act(){auto=1}})
  t.tick=dt=>{
   const p=plot.plants[i].plant
   const wetNow=damp0[i]>.3||game.weather().rain||s.patch?.moist
   perk[i]=damp(perk[i],wetNow?1:0,.6,dt)
   const w=world.wind(g.position),far=g.position.distanceToSquared(game.camera.position)>140
   if(far)return
   if(auto)pull+=dt*1.7;else if(hands.grip?.thing!==t)pull=damp(pull,0,5,dt)
   const lean=.15*(1-Math.max(0,perk[i])),strain=pull*(.02+.03*Math.sin(world.now*31))
   p.rotation.set(.018*w.z*Math.sin(world.now*2.1+i)+strain,strain*2,lean*(i%2?1:-.8)+.022*w.x*Math.sin(world.now*2.7+i*1.7))
   p.position.y=.385+.028*pull*pull
   if(pull>creaked+.22){creaked=pull;sound('root',.25+.3*pull,{pan:pan(g.position)});crumble(at.copy(g.position).setY(.4),3)}
   if(pull<.05)creaked=0
   if(pull>=1){pull=auto=creaked=0;p.position.y=.385;come(i,g.position)}
  }
  return t
 })
 function come(i,p){
  const q=s.patch,id=variety(q,i),root=rootCrop(id)
  const o=vegetable(id,1,at.set(p.x,.45,p.z)),t=hands.spawn(o.g,{material:'fruit',mass:.28,shape:'hull',hold:[.17,-.17,-.46],gripTurn:root?new T.Quaternion().setFromAxisAngle(V(0,0,1),.5):undefined})
  if(root)muddy(t,o.mesh,.95);edible(t,flesh[id]);t.crop=id
  q.pickedIds??=Array.from({length:q.picked},(_,j)=>j);q.pickedIds.push(i);q.picked++;q.credited??=[];s.recentRow='garden';s.grown??={}
  if(!q.credited.includes(id)){q.credited.push(id);s.pantry[crops[id]]=(s.pantry[crops[id]]||0)+1;s.grown[id]=(s.grown[id]||0)+1}
  // It is in the hand now, not in the crate on the shelf.
  (q.spent??=[]).push(id)
  if(q.picked>=3&&q.spent.length>=3){delete s.lastBasket;delete s.usedBasket;delete s.patch}else if(q.picked>=3){s.lastBasket=rowOf(q);s.usedBasket=q.spent;delete s.patch}
  crumble(tmp.set(p.x,.4,p.z),18);sound(root?'root':'snip',.8,{pan:pan(p)});sound('leaves',.4,{pan:pan(p)})
  redraw();save();if(!hands.held&&t.body)hands.take(t)
 }

 // ── Frost cloth ──────────────────────────────────────────────────────
 const edge=new T.Group();edge.name='Frost cloth roller';edge.position.set(bx,.84,bz-.291);scene.add(edge)
 const cloth=hands.slide('frost cloth',edge,{along:V(0,0,1),max:.59,start:s.patch?.covered?.59:0,mass:1.1,friction:2.4,material:'cloth',size:1.4,cursor:'fist',creak:null,box:new T.Box3(V(-.76,-.035,-.035),V(.76,.035,.035)),
  shape:R=>[R.ColliderDesc.cuboid(.76,.034,.034)],when:()=>beds()&&!busy()&&(patch(s).sown!=null||patch(s).count>0),sounds:{stop:null,start:'cloth'}})
 const slidePose=cloth.pose
 cloth.pose=v=>{slidePose(v);if(!busy())plot.cover.spread(v/.59)}
 cloth.out=()=>cloth.value>.2
 // Two hands on the roller, either side of where it was touched. Seen from
 // behind the bed left and right change places.
 cloth.knob=p=>{const x=clamp(p.x-bx,-.5,.5),w=game.camera.position.z<edge.position.z?-1:1,one=d=>({at:[0,0,0],axis:[1,0,0],out:[0,.8,.6*w],r:.034,as:'bar',cloud:rod(.034,.22),now(a,q){a.copy(edge.position);a.x+=clamp(x+d,-.7,.7);q.identity()}});return {...one(.17*w),side:1,also:{...one(-.17*w),side:-1}}}
 cloth.changed=(v,quiet,speed)=>{if(!quiet&&Math.abs(speed||0)>.05&&Math.random()<.06)sound('linen',.2,{pan:pan(edge.position)})}
 cloth.rested=v=>{const q=s.patch;if(!q)return;const on=v>.4;if(on!==!!q.covered){if(q.covered&&s.day>q.sown)q.sheltered=true;q.covered=on;save()}}

 // ── Sweet peas ───────────────────────────────────────────────────────
 function sprig(){
  const m=make(700+(sprig.n=(sprig.n||0)+1)),g=new T.Group(),hue=[0xd2b5e7,0xe59ab8,0xf4ecef,0x9e6fb8][sprig.n%4]
  m.pipe([[0,0,0],[.006,.08,.004],[.0,.16,.0],[.012,.225,.006]],u=>.0021-.0009*u,{c:0x6b8f45,kind:'leaf',edges:6,n:14,seam:true})
  for(let i=0;i<4;i++){
   const y=.12+.032*i,a=i*2.2+.4,x=.03*Math.sin(a),z=.03*Math.cos(a)
   m.rod([.002,y-.012,0],[x*.8,y+.004,z*.8],.0011,{c:0x7a9a50})
   // Standard, wings and keel.
   m.leaf(.034,.044,{c:hue,kind:'leaf',at:[x*.8,y,z*.8],turn:[-1.25,a,0],fold:.12,curl:-.35,rows:4,form:u=>Math.sqrt(Math.sin(Math.PI*Math.min(.96,.12+u*.84)))})
   for(const d of [-1,1])m.leaf(.021,.017,{c:hue,kind:'leaf',at:[x,y+.001,z],turn:[-.35,a+d*.35,d*.5],fold:.5,curl:.3,rows:3,shade:()=>1.12})
   m.ball(.0046,{c:0xe7ddb0,at:[x*1.12,y+.003,z*1.12],squash:[.8,.8,1.2],detail:1})
  }
  for(const d of [-1,1])m.leaf(.05,.019,{c:0x6f9148,at:[0,.055,0],turn:[-.5,d*1.4,0],rows:4})
  m.pipe([[0,.09,0],[-.02,.12,.012],[-.034,.114,.02],[-.03,.1,.012],[-.022,.106,.004]],.0007,{c:0x86a35a,edges:4,n:16})
  m.done(g,'Sprig of sweet peas');return g
 }
 const vine=new T.Group();vine.name='Sweet pea trellis';vine.position.set(bx,0,bz-.38);scene.add(vine)
 hands.press('sweet peas',vine,{material:'cloth',size:1.2,when:()=>beds()&&!busy()&&game.weather().index!==1&&game.weather().snow<.44,cursor:'tap',sign:'throw',box:new T.Box3(V(-.85,.42,-.05),V(.85,1.12,.05)),shape:R=>[R.ColliderDesc.cuboid(.84,.3,.02).setTranslation(0,.8,0)],
  act(hit){
   const p=(hit?.point||at.set(bx,.9,bz-.38)).clone(),g=sprig();g.position.copy(p).setY(p.y-.1);scene.add(g)
   const t=hands.spawn(g,{material:'cloth',mass:.02,shape:'box',hold:[.15,-.2,-.36],gripTurn:new T.Quaternion().setFromAxisAngle(V(0,0,1),-.22),sign:'look',airy:true,use(){t.sniff=1;world.emit('fluff',{at:t.root.position,n:2,dir:UP,speed:.1,spread:.6,color:0xe6cfe4,size:.6})}})
   t.sprig=true;sound('snip',.45,{pan:pan(p)});sound('leaves',.3,{pan:pan(p)});world.emit('leaf',{at:p,n:3,speed:.25,spread:.8,color:0xcda6d8,size:.5});if(t.body)hands.take(t)
  }})

 // ── Bees ─────────────────────────────────────────────────────────────
 // They drift off when a hand comes close, and one follows a cut flower.
 const swarm=plot.bees,shy=[V(),V()]
 function bees(dt,t){
  if(!swarm?.visible||bed.position.distanceToSquared(game.camera.position)>120)return
  const h=hands.hover,p=h?.point,flower=hands.held?.sprig?hands.held:null
  swarm.children.forEach((b,i)=>{
   const away=shy[i],home=b.userData.home;if(!home)return
   tmp.copy(home);tmp.x+=bx;tmp.z+=bz;at.set(0,0,0)
   if(flower&&i===0&&flower.root.position.distanceTo(tmp)<2.2){at.copy(flower.root.position).sub(tmp);at.y+=.19+.012*Math.sin(t*3);at.x+=.03*Math.sin(t*1.3);b.userData.near=1}
   else for(const q of [p,hands.held?.root.position,game.camera.position])if(q){const d=q.distanceTo(tmp);if(d<.42){at.add(V(tmp.x-q.x,.1,tmp.z-q.z).normalize().multiplyScalar(.5*(1-d/.42)+.12));at.y+=.12}}
   const k=1-Math.exp(-dt*(at.lengthSq()>.001?3.4:1.1));away.lerp(at,k);b.userData.away=away
  })
 }

 // ── Crate, fork, twine ───────────────────────────────────────────────
 const crate=(()=>{
  const m=make(880),g=new T.Group(),W=.46,D=.31,H=.2
  for(const z of [-1,1])for(let j=0;j<3;j++)m.board(W,.052,.011,{c:[0xb08752,0xa27a48,0xbd955f][(j+z+1)%3],kind:'wood',at:[0,.034+.064*j,z*D/2],turn:[0,0,.004*(j-1)*z],wear:.35})
  for(const x of [-1,1])for(let j=0;j<3;j++)m.board(.011,.052,D-.012,{c:[0xa87f4c,0xb8905a,0x9c7343][j],kind:'wood',at:[x*(W/2-.006),.034+.064*j,0],wear:.35})
  for(let j=0;j<5;j++)m.board(W-.02,.009,.054,{c:0x9a7344,kind:'wood',at:[0,.008,-.122+.061*j],wear:.2})
  for(const x of [-1,1])for(const z of [-1,1]){m.board(.026,H,.026,{c:0x8d6638,kind:'wood',at:[x*(W/2-.024),H/2,z*(D/2-.018)],wear:.3});for(let j=0;j<3;j++)m.ball(.0036,{c:0x4d4640,kind:'iron',at:[x*(W/2-.024),.034+.064*j,z*(D/2+.0062)],detail:1,squash:[1,1,.4]})}
  for(let i=0;i<40;i++){const a=m.rnd()*TAU,r=m.rnd();m.pipe([[.19*r*Math.sin(a),.017,.12*r*Math.cos(a)],[.19*r*Math.sin(a)+.02,.022+.012*m.rnd(),.12*r*Math.cos(a)+.012],[.19*r*Math.sin(a)+.035*Math.sin(i),.017,.12*r*Math.cos(a)+.03*Math.cos(i)]],.0011,{c:0xd9bf7e,kind:'straw',edges:4,n:4})}
  m.done(g,'Harvest crate');g.position.set(-8.62,ground(-8.62,10.24)+.002,10.24);g.rotation.y=.34;scene.add(g)
  const t=hands.loose('harvest crate',g,{material:'wood',mass:2.4,hold:[.0,-.6,-.86],when:beds,box:new T.Box3(V(-.235,0,-.165),V(.235,.2,.165)),
   shape:R=>[R.ColliderDesc.cuboid(.225,.007,.15).setTranslation(0,.008,0),...[-1,1].map(k=>R.ColliderDesc.cuboid(.23,.09,.007).setTranslation(0,.1,k*.155)),...[-1,1].map(k=>R.ColliderDesc.cuboid(.007,.09,.15).setTranslation(k*.224,.1,0))]})
  cargo(hands,t,p=>Math.abs(p.x)<.24&&Math.abs(p.z)<.17&&p.y>-.02&&p.y<.3)
  return t
 })()
 const fork=(()=>{
  const m=make(902),g=new T.Group()
  m.turned([[.002,.0],[.012,.003],[.0145,.02],[.0125,.055],[.0135,.092],[.011,.108],[.009,.112]],{c:0xa1713c,kind:'wood',n:16,wear:.7,at:[.17,.018,0],turn:[0,0,Math.PI/2]})
  m.turned([[.01,0],[.0115,.004],[.0112,.02],[.008,.023]],{c:0xb58a44,kind:'brass',n:14,at:[.062,.018,0],turn:[0,0,Math.PI/2]})
  m.pipe([[.045,.018,0],[.01,.02,0],[-.012,.026,0]],.0052,{c:0x5f5e5a,kind:'iron',edges:8})
  for(const z of [-1,0,1])m.pipe([[-.01,.026,0],[-.024,.026,z*.02],[-.06,.021,z*.025],[-.104,.008,z*.025]],u=>.0044-.0026*u*u,{c:0x6b6a64,kind:'iron',edges:7,n:12,wear:u=>.2})
  m.done(g,'Hand fork');g.position.set(-6.72,.412,10.1);g.rotation.y=.9;scene.add(g)
  g.position.set(-6.55,.335,10.0);g.position.set(-8.0,ground(-8.0,10.5)+.004,10.5)
  return hands.loose('hand fork',g,{material:'iron',mass:.3,shape:'box',hold:[.2,-.2,-.44],hand:[.2,-.165,-.42],grip:'shaft',gripAt:[.118,.018,0],gripAxis:[-1,0,0],gripTurn:turned([-1,0,0],[-.62,.46,-.63],[0,1,0],[.2,.8,.4]),when:beds,sign:o=>hands.hover?.thing===soil?'dip':null,
   use(hit){if(hit?.thing!==soil&&hit?.surface!=='turf')return;const p=hit.point;fork.dig=1;(hit.thing===soil?crumble(p,14):world.emit('soil',{at:p,n:8,dir:UP,speed:.8,spread:.7}));sound('soil',.6,{pan:pan(p)});if(hit.thing===soil){soil.worked=(soil.worked||0)+1;hand(p)}else world.mark('earth',p,hit.normal,.08,0x35241a)},
   tick(dt){if(!fork.held)return;fork.dig=damp(fork.dig||0,0,5,dt);if(fork.dig>.02){fork.root.rotateZ(.9*fork.dig);fork.root.position.addScaledVector(game.camera.getWorldDirection(tmp),.12*fork.dig);fork.root.updateMatrixWorld(true)}}})
 })()

 // ── What was dug this morning lies in the trug ───────────────────────
 const early=[[1,-.055,.03,.25],[1,.02,-.035,-.15],[4,.1,.025,.6]].map(([id,x,z,a],i)=>{
  const p=water.trug.home.p,o=vegetable(id,1,at.set(p.x+x,p.y+.055+.012*i,p.z+z).clone())
  o.mesh.rotation.z=id===1?1.51:1.28;o.g.rotation.y=a;o.mesh.position.set(0,0,0);o.g.updateMatrixWorld(true)
  const b=new T.Box3().setFromObject(o.mesh),c=b.getCenter(V());o.mesh.position.sub(c.sub(o.g.position).applyQuaternion(o.g.quaternion.clone().invert()))
  const t=hands.loose(['carrot from the bed','crooked carrot','striped beet'][i],o.g,{material:'fruit',mass:.2,shape:'hull',hold:[.17,-.17,-.44],...i<2?{hand:[.20,-.15,-.44],grip:'shaft',gripAt:[-.048,-.011,.008],gripAxis:[1,0,0],gripTurn:turned([1,0,0],[-.62,.58,-.53],[0,1,0],[.3,.8,.4])}:{},when:q=>open()&&!q.farm,returns:2,work:task=>task.kind!=='basin'})
  muddy(t,o.mesh,.9-.1*i);edible(t,flesh[id]);t.crop=id;t.fresh=()=>{t.bites=0;t.setMud(.9)}
  return t
 })
 // Rinse under a tap, in the basin or in the trough.
 function rinse(dt,t){
  const o=hands.held
  for(const v of [o,...early])if(v&&v.mud>0&&(v===o||v.swim||v.body&&!v.body.isSleeping())){
   const p=v.root.position,b=water.tub.vessel,tp=water.tub.root.position
   const inTub=b.level>.1&&Math.hypot(p.x-tp.x,p.z-tp.z)<.24&&p.y<tp.y+.05&&p.y>tp.y-.2
   if(!(v.swim||inTub||v.rinse>0))continue
   v.rinse=Math.max(0,(v.rinse||0)-dt);if(v.scrub(dt*.42)){wetten(v,1);if(inTub){water.shallow.uniforms.cloud.value=Math.min(.75,water.shallow.uniforms.cloud.value+dt*.07);b.wave=Math.max(b.wave,.4)}if(Math.random()<dt*7)world.emit('drop',{at:p,n:2,speed:.3,spread:.9,color:0x6b5136});if(Math.random()<dt*3)sound('sprinkle',.3,{pan:pan(p)})}
  }
 }
 // Under the running tap with something in the hand: a drag is not needed.
 function dipped(o){if(o.mud>0)o.rinse=1.1;wetten(o,1)}
 water.tub.accepts=o=>water.tub.vessel.level>.1&&!o.vessel&&o.size<.5?'dip':null
 water.tub.accept=o=>{o.dip=1;sound('stir',.4,{pan:pan(water.tub.root.position)});water.tub.vessel.wave=.8;dipped(o);if(o.lather!=null&&!o.used)o.used=1;return true}

 // ── Towel ────────────────────────────────────────────────────────────
 const towel=(()=>{
  const old=lift([-12.27,.35,9.575,-11.78,.93,9.76],{name:'Old towel'});old.removeFromParent()
  const rail=make(66),rx=-12.035,rz=9.655,ry=.79
  rail.rod([rx-.235,ry,rz],[rx+.235,ry,rz],.0095,{c:0xa7763f,kind:'wood',edges:12,wear:.8})
  for(const d of [-1,1]){rail.board(.016,.034,.075,{c:0x7b5229,kind:'wood',at:[rx+d*.205,ry+.004,rz-.033],wear:.3});rail.ball(.013,{c:0xa7763f,kind:'wood',at:[rx+d*.238,ry,rz],detail:2,wear:.7})}
  K.fixed.push([rail.done(scene,'Towel rail of the washstand'),open])
  const nx=36,ny=64,red=new T.Color(0x9c3027),pink=new T.Color(0xc98570),cream=new T.Color(0xf3e6c8),c=new T.Color()
  const check=(u,v)=>{const a=Math.floor(u*nx+.01)%9,b=Math.floor(v*ny+.01)%9,r=(a===1||a===3||a===4?1:0)+(b===1||b===3||b===4?1:0);const edge=v<.035||v>.965;return c.copy(edge?red:r===2?red:r?pink:cream)}
  function sheet(place,name){
   const pos=[],col=[],made=[],index=[]
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny;pos.push(...place(u,v));const k=check(Math.min(u,.999),Math.min(v,.999));col.push(k.r,k.g,k.b);made.push(u*.34,v*.62,6,0)}
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;index.push(a,b,a+1,a+1,b,b+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('made',new T.Float32BufferAttribute(made,4));g.setIndex(index);g.computeVertexNormals()
   const m=make(1);m.ball(.001,{kind:'wool'});const o=new T.Mesh(g,m.done(null,'x').children[0].material);o.name=name;o.castShadow=o.receiveShadow=true;return o
  }
  // Hung over the rail: short side at the back, folds deepening downward.
  const hung=sheet((u,v)=>{
   const x=(u-.5)*.33,s0=(v-.42)*.62,r=.012,fold=k=>.012*Math.sin(u*17+1)*k+.007*Math.sin(u*31+2.2)*k+.004*Math.sin(u*9)*k
   if(Math.abs(s0)<r*Math.PI/2){const a=s0/r;return [x,r*Math.cos(a),r*Math.sin(a)]}
   const d=Math.abs(s0)-r*Math.PI/2,k=smoothstep(d,0,.3);return [x*(1-.08*k)+.006*Math.sin(d*22)*k,-d*(1-.01*Math.sin(u*17)),Math.sign(s0)*(r+.006*k)+fold(k)*(s0>0?1:-.7)]
  },'Check linen towel, hung')
  const flat=sheet((u,v)=>{
   const w=.155,d=.13,L=v*4,n=Math.min(3,Math.floor(L)),f=L-n,x=(u-.5)*w,back=n%2;let z=lerp(-d/2,d/2,back?1-f:f),y=.006+n*.0105+.0016*Math.sin(u*14+n)+.0015*Math.sin(z*70)
   const e=Math.min(f,1-f)*d;if(e<.01&&!(n===0&&f<.5)&&!(n===3&&f>.5))y+=(f>.5?1:-1)*.0052*(1-e/.01)
   return [x+(n-1.5)*.0015,y,z]
  },'Check linen towel, folded')
  const g=new T.Group();g.name='Check linen towel';g.add(hung,flat);g.position.set(rx,ry,rz);scene.add(g)
  const peg=hands.peg('washstand rail',V(rx,ry+.0085,rz),{r:.2,yaw:0,material:'wood'})
  const t=hands.loose('linen towel',g,{material:'cloth',mass:.22,hang:V(0,.0,0),hangLength:.34,sail:.1,hold:[.22,-.06,-.52],hand:[.135,-.05,-.54],face:0,grip:'knob',gripAt:[.135,.003,0],gripAxis:[0,1,0],second:{at:[-.135,.003,0],axis:[0,1,0],kind:'knob'},startPeg:peg,when:open,dries:.012,box:new T.Box3(V(-.08,0,-.068),V(.08,.045,.068)),shape:'box',
   sign(o,hit){const h=hit?.thing;return h?.vessel?.level>.1||hit&&t.nearPool(hit.point)?'dip':t.wet>.3?'shake':h?.wet>.1?'sweep':null},
   use(hit){
    const h=hit?.thing
    if(h?.vessel?.level>.1||hit&&t.nearPool(hit.point)){wetten(t,1);t.dip=1;sound('stir',.4);if(h?.vessel)h.vessel.wave=.8;return}
    if(h?.wet>.05&&t.wet<.7){world.emit('dust',{at:hit.point,n:1,speed:.05});K.wipe(h,.45);wetten(t,Math.min(1,(t.wet||0)+.12));t.rub=1;sound('cloth',.4);return}
    if(t.wet>.3){K.wipe(t,.4);t.flap=1;sound('linen',.6);world.emit('drop',{at:t.root.position,n:14,dir:game.camera.getWorldDirection(V()),speed:1.2,spread:.7,size:.8});return}
    t.flap=1;sound('linen',.4)
   },
   tick(dt){
    const drape=!!(t.held||t.peg||t.travel);if(hung.visible!==drape){hung.visible=drape;flat.visible=!drape}
    if(t.held){t.flap=damp(t.flap||0,0,4,dt);t.rub=damp(t.rub||0,0,3,dt);const k=Math.sin(world.now*24)*.3*t.flap+Math.sin(world.now*13)*.25*t.rub;if(Math.abs(k)>.002){t.root.rotateX(k);t.root.position.addScaledVector(game.camera.getWorldDirection(tmp),.12*(t.rub||0));t.root.updateMatrixWorld(true)}}
   }})
  t.nearPool=p=>world.pools.some(o=>{const y=typeof o.y==='function'?o.y():o.y;return y!=null&&Math.hypot(p.x-o.at.x,p.z-o.at.z)<o.r+.2&&Math.abs(p.y-y)<.3})
  hung.visible=!!t.peg;flat.visible=!t.peg;hands.sync
  return t
 })()

 // ── Soap ─────────────────────────────────────────────────────────────
 const soap=(()=>{
  const m=make(120),g=new T.Group()
  m.ball(.05,{c:0xb9ad74,kind:'skin',squash:[1,.42,.66],detail:4,shape:p=>{p.set(Math.sign(p.x)*Math.abs(p.x)**.62*.05**.38,Math.sign(p.y)*Math.abs(p.y)**.7*.05**.3,Math.sign(p.z)*Math.abs(p.z)**.62*.05**.38);p.multiplyScalar(.98-.0*p.x)},at:[0,.0205,0]})
  m.done(g,'Olive soap');g.position.set(-10.95,.866,8.965);g.rotation.y=.4;scene.add(g)
  let suds=0
  const t=hands.loose('olive soap',g,{material:'wax',mass:.12,shape:'box',friction:.12,hold:[.16,-.19,-.42],grip:'open',when:open,lather:0,sign:()=>t.wet>.3?'shake':null,
   use(){if(t.wet>.3){suds=1;sound('stir',.35)}},
   tick(dt){if(suds>0){suds-=dt;t.root.rotateX(Math.sin(world.now*16)*.5);if(Math.random()<dt*24)world.emit('fluff',{at:t.root.position,n:1,dir:UP,speed:.16,spread:.7,color:0xf4f7f6,size:.7})}}})
  return t
 })()
 // A quick bob toward the water for whatever is dipped.
 function dips(dt){const o=hands.held;if(!o?.dip)return;o.dip=damp(o.dip,0,3,dt);if(o.dip<.02){o.dip=0;return}const k=Math.sin(Math.PI*o.dip);o.root.position.y-=.16*k;o.root.position.addScaledVector(game.camera.getWorldDirection(tmp).setY(0),.16*k);o.root.updateMatrixWorld(true)}

 const litter=leaves()
 // ── Broom and fallen leaves ──────────────────────────────────────────
 function leaves(){
  const N=170,CH=52,pos=[],col=[],idx=[]
  // A leaf is a cupped diamond with a stalk, a shaving is a loose curl.
  const leafy=new T.BufferGeometry(),side=[[.03,.01,-.42],[.17,.05,-.33],[.29,.09,-.13],[.3,.1,.08],[.21,.07,.28],[.09,.03,.42]],rib=[[0,0,-.42],[0,-.01,-.3],[0,-.02,-.1],[0,-.02,.1],[0,0,.29],[0,.02,.42]]
  // Midrib, two cupped sides with a wavy edge, and a stalk.
  for(let j=0;j<6;j++){const w=1+.06*(j%2);pos.push(...rib[j],-side[j][0]*w,side[j][1]+.02*(j%2),side[j][2],side[j][0]*w,side[j][1]-.015*(j%2),side[j][2])}
  pos.push(0,.05,.52,-.012,.03,-.62,.014,.03,-.62)
  for(let j=0;j<5;j++){const a=3*j,b=a+3;idx.push(a,b+1,a+1,a,b,b+1,a,a+2,b+2,a,b+2,b)}
  idx.push(15,18,16,15,17,18,0,19,20)
  leafy.setAttribute('position',new T.Float32BufferAttribute(pos,3));leafy.setIndex(idx);leafy.computeVertexNormals()
  const curl=new T.BufferGeometry(),cp=[],ci=[];for(let j=0;j<=9;j++){const a=j/9*5.4,r=.2+.03*j;for(const d of [-1,1])cp.push(d*.24+.05*j,.22-r*Math.cos(a)*.9,r*Math.sin(a))}for(let j=0;j<9;j++){const a=2*j;ci.push(a,a+2,a+1,a+1,a+2,a+3)}
  curl.setAttribute('position',new T.Float32BufferAttribute(cp,3));curl.setIndex(ci);curl.computeVertexNormals()
  const mk=(g,n,name,rough)=>{const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:rough});const o=new T.InstancedMesh(g,m,n);o.name=name;o.receiveShadow=true;o.castShadow=false;o.frustumCulled=false;o.userData.soft=true;scene.add(o);return o}
  const A=mk(leafy,N-CH,'leaflet litter',.8),B=mk(curl,CH,'leaflet shavings',.85),rnd=(()=>{let q=99173;return()=>((q=Math.imul(1664525,q)+1013904223>>>0)/4294967296)})()
  const tone=[0xb5752c,0x9a5a26,0xc58f36,0x7d4a26,0xa8842f,0xb04a22],pale=[0xe0bd86,0xd2a868,0xeacf9f],c=new T.Color()
  const beds0=[[-9.4,7.3,1.3],[-6.5,8.4,1.2],[1.3,8.3,1.1],[5.4,7.9,.9],[-3.4,7,1.3],[-11.2,7.4,1.1],[-6.4,10.9,.9],[3.2,10.6,1]]
  const list=[]
  for(let i=0;i<N;i++){
   const chip=i>=N-CH,q=beds0[i%beds0.length],a=rnd()*TAU,r=Math.sqrt(rnd())
   const x=chip?1.72+(.45+.75*r)*Math.sin(a):q[0]+q[2]*r*Math.sin(a),z=chip?23.45+(.45+.75*r)*Math.cos(a):q[1]+q[2]*r*Math.cos(a)
   const o={x,z,h:0,vx:0,vy:0,vz:0,turn:rnd()*TAU,tip:(rnd()-.5)*.5,size:chip?.028+.03*rnd():.034+.03*rnd(),chip,home:[x,z],live:true,mesh:chip?B:A,i:chip?i-(N-CH):i}
   c.set(chip?pale[i%3]:tone[i%6]).multiplyScalar(.8+.3*rnd());o.mesh.setColorAt(o.i,c);list.push(o)
  }
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V()
  function write(o){
   E.set(o.tip+o.h*3,o.turn,o.tip*.6+o.h*2,'YXZ');Q.setFromEuler(E);S.setScalar(o.gone?0:o.size)
   o.mesh.setMatrixAt(o.i,M.compose(tmp.set(o.x,ground(o.x,o.z)+.008+o.h,o.z),Q,S));o.mesh.instanceMatrix.needsUpdate=true
  }
  const book=()=>s.things?.litter
  function recall(){const k=book();list.forEach((o,i)=>{o.x=k?k[2*i]/100:o.home[0];o.z=k?k[2*i+1]/100:o.home[1];o.h=o.vx=o.vy=o.vz=0;o.gone=!o.chip&&i%4!==0&&!autumn()||game.weather().snow>.3;write(o)})}
  function keep(){(s.things??={}).litter=list.flatMap(o=>[Math.round(o.x*100),Math.round(o.z*100)]);save()}
  recall();let stir=0,gust=0,dirty=false,day=s.day,past=book(),season=autumn()
  let turn=0
  return {list,
   // Fresh chips under the axe. The oldest ones have rotted into the soil.
   sprinkle(p,n=5){for(let k=0;k<n;k++){const o=list[N-CH+turn++%CH],a=Math.random()*TAU,v=.5+Math.random()*1.1;o.x=p.x+.1*Math.sin(a);o.z=p.z+.1*Math.cos(a);o.h=Math.max(.02,p.y-ground(o.x,o.z));o.vx=v*Math.sin(a);o.vz=v*Math.cos(a);o.vy=.8+.7*Math.random();o.go=true}},
   push(p,dir,power,r=.45){let n=0;for(const o of list){if(o.gone)continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d>r)continue;const k=power*(1-d/r)*(.6+.8*Math.random())/(o.chip?1.2:1);o.vx+=dir.x*k+(Math.random()-.5)*.3*power;o.vz+=dir.z*k+(Math.random()-.5)*.3*power;o.vy=Math.max(o.vy,.35*k+.25*Math.random());o.go=true;n++}if(n)stir=1;return n},
   tick(dt,t){
    if(day!==s.day||past!==book()&&!dirty||season!==autumn()){day=s.day;season=autumn();past=book();recall()}
    const v=walk.data,sp=Math.hypot(v.vx,v.vz)
    // Feet shuffle through them, and a stronger gust turns a few over.
    if(sp>.8)for(const o of list){const d=Math.hypot(o.x-v.x,o.z-v.z);if(d<.3&&!o.go){o.vx+=v.vx*.3+(Math.random()-.5)*.5;o.vz+=v.vz*.3+(Math.random()-.5)*.5;o.vy=.3+.4*Math.random();o.go=true;if(Math.random()<.2)sound('leaves',.12)}}
    if((gust-=dt)<0){gust=.35;for(let k=0;k<5;k++){const o=list[Math.random()*list.length|0];if(o.gone||o.go)continue;const w=world.wind(tmp.set(o.x,.1,o.z));if(w.power>.62){o.vx+=w.x*1.1;o.vz+=w.z*1.1;o.vy=.4*w.power;o.go=true}}}
    let live=false
    for(const o of list){
     if(!o.go)continue;live=true
     o.vy-=(o.h>0?2.6:0)*dt;o.h+=o.vy*dt;const air=o.h>.004,f=Math.exp(-dt*(air?1.4:6.5));o.vx*=f;o.vz*=f
     const nx=o.x+o.vx*dt,nz=o.z+o.vz*dt;if(game.blocked(nx,nz)&&!game.blocked(o.x,o.z)){o.vx*=-.2;o.vz*=-.2}else{o.x=nx;o.z=nz}
     o.turn+=(o.vx+o.vz)*dt*4;if(o.h<=0){o.h=0;o.vy=0;if(Math.hypot(o.vx,o.vz)<.03){o.go=false;o.vx=o.vz=0;dirty=true}}
     write(o)
    }
    if(dirty&&!live){dirty=false;keep();past=book()}
   }}
 }
 const broom=(()=>{
  const m=make(233),g=new T.Group()
  // Birch twigs bound with willow to an ash handle.
  m.pipe([[0,.32,0],[.004,.7,.003],[-.003,1.1,-.002],[.002,1.36,0]],u=>.0135-.0022*u,{c:0xa88251,kind:'wood',edges:12,n:16,wear:u=>.55});m.ball(.0125,{c:0xb18a58,kind:'wood',at:[.002,1.36,0],detail:2,wear:.8})
  for(let i=0;i<96;i++){const a=i*2.4,r=Math.sqrt((i+.5)/96),sx=Math.sin(a)*r,sz=Math.cos(a)*r,q=m.rnd();m.pipe([[sx*.017,.44,sz*.017],[sx*.03,.3,sz*.026],[sx*.062+.01*(q-.5),.12,sz*.04],[sx*(.1+.02*q),.0+.035*m.rnd(),sz*(.055+.02*q)]],u=>.0024-.0013*u,{c:[0x5a3d25,0x6d4a2b,0x4a3120,0x7c5836][i%4],kind:'straw',edges:4,n:5})}
  for(const [y,r] of [[.4,.026],[.345,.029],[.3,.032]])for(let k=0;k<3;k++)m.hoop(r+.001*k,.0032,{c:0xb3854a,kind:'wicker',at:[0,y+.006*k,0],n:22,edges:5,turn:[.05*k,0,.03]})
  m.done(g,'Birch broom');g.position.set(-9.18,ground(-9.18,10.01)+.004,10.01);g.quaternion.setFromUnitVectors(UP,V(-.1235,.957,-.264).normalize());scene.add(g)
  // Leaning on the rim of the butt.
  let phase=0,beat=0
  const dir=V(),side=V(),lean=new T.Quaternion()
  const t=hands.loose('birch broom',g,{material:'bark',mass:.9,size:1.4,lean:true,hold:[.16,-.62,-.62],hand:[.215,-.17,-.48],grip:'shaft',gripAt:[-.0028,1,0],gripAxis:[0,1,0],when:open,
   // The left hand joins for the stroke.
   second:{at:[.0008,1.27,0],axis:[0,1,0],when:()=>beat>.25},seat:{wide:.5},box:new T.Box3(V(-.1,0,-.06),V(.1,1.37,.06)),
   shape:R=>[R.ColliderDesc.cylinder(.5,.014).setTranslation(0,.86,0),R.ColliderDesc.cuboid(.07,.17,.045).setTranslation(0,.18,0)],
   sign:'sweep',use(){t.sweep=.62;t.stay=true},unuse(){t.stay=false},
   tick(dt){
    if(!t.held){t.sweep=0;t.stay=false;return}
    const on=t.sweep>0||t.stay;t.sweep=Math.max(0,(t.sweep||0)-dt);beat=damp(beat,on?1:0,9,dt)
    // Stand it before the feet, twigs on the ground, and stroke sideways.
    // It leans to the left, under the upper hand, so the arms do not cross.
    game.camera.getWorldDirection(dir);const down=smoothstep(-dir.y,.22,.5)*(1-beat);dir.setY(0).normalize();side.set(-dir.z,0,dir.x)
    if(down>.01){// Between strokes it stands at the right hand, where it is seen on looking down.
     const x=walk.data.x+dir.x*.86+side.x*.34,z=walk.data.z+dir.z*.86+side.z*.34
     at.set(x,ground(x,z)+.03,z);tmp.copy(dir).multiplyScalar(-.24).addScaledVector(side,-.05).setY(1).normalize();t.root.position.lerp(at,down);t.root.quaternion.slerp(lean.setFromUnitVectors(UP,tmp),down);t.root.updateMatrixWorld(true)
    }
    const h=hands.hover,hit=h?.distance<2.6&&h.normal.y>.5&&h.point.y-ground(h.point.x,h.point.z)<.3?h:null,far=hit?clamp(Math.hypot(hit.point.x-walk.data.x,hit.point.z-walk.data.z),.55,1.6):.95
    if(on)phase+=dt*8.4
    const swing=Math.sin(phase)*.36*beat,x=walk.data.x+dir.x*far+side.x*swing,z=walk.data.z+dir.z*far+side.z*swing,y=hit?hit.point.y:ground(x,z)
    if(beat>.02){
     at.set(x,y+.012+.05*Math.max(0,Math.cos(phase*2))*beat*.4,z)
     tmp.copy(dir).multiplyScalar(-.5).addScaledVector(side,-.2-.3*Math.sin(phase)).setY(1).normalize()
     lean.setFromUnitVectors(UP,tmp);t.root.position.lerp(at,beat);t.root.quaternion.slerp(lean,beat);t.root.updateMatrixWorld(true)
     const speed=Math.cos(phase)
     if(on&&Math.abs(speed)>.35){
      const n=litter.push(at,tmp.copy(side).multiplyScalar(speed*.75).addScaledVector(dir,.72),2.6*dt*9,.3)
      K.sweepAt?.(at,side,speed,dt)
      // Light loose things skid along too.
      for(const o of hands.physics.loose)if(o!==t&&!o.held&&!o.carried&&o.mass<.35&&o.root.position.distanceToSquared(at)<.06){o.body.wakeUp();const v=o.body.linvel();o.body.setLinvel({x:v.x+side.x*speed*.5+dir.x*.3,y:v.y,z:v.z+side.z*speed*.5+dir.z*.3},true)}
      if(n&&Math.random()<dt*5)sound('leaves',.3,{pan:.2*speed})
     }
     if(on&&(t.stroke||0)*speed<=0){t.stroke=speed;sound('brush',.45,{pan:.25*Math.sign(speed)});if(Math.random()<.6)world.emit('dust',{at,n:2,dir:side,speed:.4*speed,spread:.5,size:.8})}
    }
   }})
  return t
 })()

 // The bed is mulched with what falls, and the path before it is trodden.
 K.marks([{x:bx,z:bz+1.18,w:.95,d:.4,color:0x46331f,k:.55,soft:1},{x:bx,z:bz+.82,w:.9,d:.14,color:0x33241a,k:.55,soft:1},{x:-8.62,z:10.24,w:.34,d:.27,a:.34,color:0x3c3320,k:.6,soft:.5},{x:-9.18,z:10.02,w:.2,d:.18,color:0x35291c,k:.5,soft:.8}],open)

 return {can,soil,towel,broom,crate,litter,early,vegetable,muddy,edible,flesh,
  tick(dt,t,on){
   if(!busy()&&beds()){const show=patch(s).sown!=null||patch(s).count>0;plot.cover.frame.visible=show||!!s.patch?.covered;if(show&&cloth.last!==undefined&&!cloth.moving&&hands.grip?.thing!==cloth&&!!s.patch?.covered!==cloth.value>.4){cloth.value=s.patch.covered?.59:0;cloth.pose(cloth.value);hands.store(cloth)}}
   bees(dt,t);rinse(dt,t);dips(dt);litter.tick(dt,t)
  }}
}
