import * as T from 'three'
import {V,TAU,PLAIN,WOOD,CLOTH,PAPER,CLAY,METAL,BEATEN,KNIT,HIDE,CHECK,PAGE,GLAZE,Model,Sheet,model,at,curve,noise,hearts,clamp,lerp} from './roomKit.js'
import {leaf} from './roomInk.js'
import {addBook,addMap} from './roomBooks.js'
import {between} from './roomStove.js'
import {breath,tone,heard} from './sound.js'
import {scrape,chime} from './knock.js'

// The writing table: what is on it, what is in it and what is drawn up to it.
const {sin,cos,PI,min,max,abs,random,hypot}=Math,UP=V(0,1,0),TOP=.9482
const iron={c:0x3f3a37,kind:METAL,r:.55,m:.3},brass={c:0xb98a45,kind:METAL,r:.32,m:.42},oak=0xa9713f,larch=0xb27a45
const lie=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))

export function desks(kit){
 const {homes,hands,world,sound}=kit
 for(const h of [homes.A,homes.B]){
  const A=h.id==='A',id=h.id
  kit.clear(h,[.6,.9435,-2.26,2.42,1.45,-1.47],[.55,.755,-1.566,2.48,.912,-1.38])
  frame(kit,h);drawers(kit,h);lantern(kit,h);cup(kit,h);pens(kit,h)
  addBook(kit,h,id+' notebook',{at:[1.77,TOP,-1.82],turn:-.1,w:.225,tall:.32,d:.034,cover:A?0x5e3b28:0x34453a,label:true})
  addMap(kit,h,id+' survey map',[1.455,TOP,-1.915],.07,A?.5:.46,.42)
  ruler(kit,h)
 }
 const A=homes.A,flower=gentian(kit,A)
 ;[[.826,TOP,-1.7,.06,.3,.216,.056,0x6b3327],[.8,TOP+.0565,-1.722,-.09,.3,.212,.052,0x2f4a45],[.806,TOP+.109,-1.708,.2,.28,.2,.05,0x4e3a55]].forEach(([x,y,z,a,w,d,k,c],j)=>
  addBook(kit,A,'A journal '+(j+1),{at:[x,y,z],turn:a+PI/2,w:d,tall:w,d:k,cover:c,label:true,gift:j===2?flower:null}))
 seats(kit)
}

// Tucked into the last journal, still faintly blue.
function gentian(kit,h){
 const {hands}=kit,g=kit.stand(h,[.9,TOP,-1.6],0,model(m=>{
  const thin=.0007,green={c:0x7d8455,kind:PAPER,r:.95,thick:thin},blue={c:0x4a5793,kind:PAPER,r:.95,thick:thin}
  m.tube([[0,.001,.062],[.002,.001,.03],[-.001,.001,0],[.001,.001,-.02]],.0011,{c:0x7a7a4a,flat:.4,n:16})
  for(const [z,s,l] of [[.034,-1,.03],[.03,1,.027],[.012,-1,.023],[.008,1,.024]])m.sheet(8,4,(u,v)=>[s*u*l,.001+.0004*sin(u*9),z-u*.014+(v-.5)*.0105*sin(PI*min(1,u*1.05+.04))],green)
  m.sheet(8,6,(u,v)=>[(v-.5)*(.009+.012*u),.0012,-.012-u*.03],blue);for(let k=-2;k<=2;k++)m.sheet(6,4,(u,v)=>[k*.0055+k*u*.0045+(v-.5)*.0085*(1-u**2),.0014+.0002*k,-.04-u*.013],{...blue,c:k%2?0x55629f:0x434f8a})
 }).mesh('Pressed gentian'))
 const t=kit.loose('A pressed gentian',h,g,{material:'paper',mass:.004,shape:'box',box:new T.Box3(V(-.03,0,-.055),V(.03,.004,.062)),small:true,hold:[.05,-.06,-.26],gripTurn:lie(1.05),flat:true,herb:'gentian',burns:{flare:.4,sound:'fire'},when:()=>h.built()&&!!t?.found})
 t.keep=()=>t.found?1:0;t.restore=k=>{t.found=!!k}
 return p=>{t.found=true;t.nudge=true;hands.sync();g.position.copy(p);g.quaternion.setFromAxisAngle(UP,random()*6);if(t.body){t.body.setTranslation(p,true);t.body.setRotation(g.quaternion,true)}hands.store(t)}
}

function frame(kit,h){
 // Two openings with a shadowed box behind each, runners and a worn lower edge.
 kit.fix(h,model(m=>{
  const wood={c:0x9a6537,kind:WOOD,r:.82}
  m.box(1.74,.022,.036,{...wood,at:[1.512,.768,-1.533],shade:p=>.86}).box(1.74,.014,.034,{...wood,at:[1.512,.9,-1.534]})
  for(const x of [.655,1.512,2.369])m.box(.05,.13,.036,{...wood,at:[x,.835,-1.534]})
  for(const x of [1.083,1.941]){
   m.box(.79,.006,.66,{c:0x3b2617,kind:WOOD,r:1,at:[x,.763,-1.86]}).box(.79,.13,.006,{c:0x22150d,kind:WOOD,r:1,at:[x,.83,-2.19]})
   for(const s of [-1,1])m.box(.018,.016,.64,{...wood,at:[x+s*.37,.774,-1.86]}).box(.006,.13,.65,{c:0x2a1a10,kind:WOOD,r:1,at:[x+s*.391,.83,-1.86]})
  }
 }).mesh('Desk rails'))
}

function drawers(kit,h){
 const {hands,world}=kit,A=h.id==='A'
 ;[1.083,1.941].forEach((x,j)=>{
  const g=kit.stand(h,[x,.838,-1.508],0,model(m=>{
   const front={c:larch,kind:WOOD,r:.7}
   m.box(.795,.114,.021,{...front,at:[0,0,0],shade:p=>1-.25*Math.exp(-((p.x**2+(p.y+.01)**2)/.0035))}).box(.73,.074,.006,{...front,c:0xa66e3c,at:[0,0,.0115],bevel:.0025})
   for(const s of [-1,1]){m.box(.012,.09,.6,{c:0xc79660,kind:WOOD,r:.9,at:[s*.355,-.008,-.305]});for(let k=0;k<3;k++)m.box(.0014,.017,.013,{c:0x7c4f2a,kind:WOOD,r:.8,bevel:.0004,steps:1,at:[s*.3985,-.034+k*.032,-.002]})}
   m.box(.71,.09,.012,{c:0xc79660,kind:WOOD,r:.9,at:[0,-.008,-.6]}).box(.71,.008,.6,{c:0xcfa06b,kind:WOOD,r:.95,at:[0,-.05,-.305]})
   // Lining paper with a corner that has lifted, and a turned knob.
   m.sheet(12,8,(u,v)=>[(u-.5)*.66,-.0452+.02*max(0,u+v-1.72)**2*6,-.04-v*.53],{c:A?0x8fa08e:0xb09a78,kind:PAPER,r:.95,thick:.0006,shade:(p,n,u,v)=>.94+.1*(sin(p.x*92)*sin(p.z*92)>.35?1:0)})
   m.lathe([[0,0],[.013,0],[.0105,.007],[.0085,.014],[.0125,.022],[.0185,.03],[.0195,.037],[.016,.043],[0,.046]],{...(A?brass:{c:0x6d4425,kind:WOOD,r:.42}),turn:[PI/2,0,0],at:[0,-.002,.0135],steps:30})
   m.ring(.0155,.0014,{...brass,sides:6,steps:26,at:[0,-.002,.0148]})
  }).mesh('Desk drawer'))
  const t=kit.slide(h.id+' desk drawer '+(j+1),h,g,{along:V(0,0,1),max:.4,mass:1.5,friction:1.5,material:'wood',size:.5,creak:'wood',creakEvery:.1,
   shape:R=>[R.ColliderDesc.cuboid(.397,.057,.0115),R.ColliderDesc.cuboid(.355,.006,.3).setTranslation(0,-.05,-.305),R.ColliderDesc.cuboid(.006,.045,.3).setTranslation(-.355,-.008,-.305),R.ColliderDesc.cuboid(.006,.045,.3).setTranslation(.355,-.008,-.305),R.ColliderDesc.cuboid(.0195,.0195,.024).setTranslation(0,-.002,.0355)],knob:{at:[0,-.002,.0495],out:[0,0,1],r:.019,as:'pinch'},
   changed:(v,quiet,vel)=>{if(!quiet&&abs(vel||0)>.5)for(const o of kit.things)if(o.nest?.on===t&&random()<.05)hands.knock(o.material,'wood',.16,.1,hands.pan(o.root.position),hands.near(o.root.position))}})
  t.holds=()=>t.value>.1;t.tray=true
 })
 const put=(t,j,x,z,yaw=0,y=-.0445,q)=>{const r=q||lie(0,yaw);t.startNest=[h.id+' desk drawer '+j,x,y-(t.nestLow||0),z,r.x,r.y,r.z,r.w];return t}
 const spot=[1.083,.86,-1.8]
 if(A){
  put(compass(kit,h,spot),1,-.17,-.17,.5);put(harmonica(kit,h,spot),1,.13,-.2,-.3);put(lens(kit,h,spot),1,.02,-.4,1.9)
  const tin=put(drops(kit,h,spot),2,-.1,-.18,.25);put(letter(kit,h,spot),2,.17,-.26,-.18)
 }else{
  put(topp(kit,h,spot),1,-.12,-.2,.2,-.0265,lie(1.32,.4,0));[0,1,2].forEach(j=>put(marble(kit,h,spot,j),1,.06+.035*j,-.16-.05*(j%2),0,-.0335));put(harmonica(kit,h,spot),1,.2,-.38,.4)
  put(rule(kit,h,spot),2,-.12,-.2,.1);put(compass(kit,h,spot),2,.17,-.2,-.4)
 }
}

// ── Small things ────────────────────────────────────────────────────────────
function compass(kit,h,where){
 const {hands,world}=kit,g=kit.stand(h,where,0,model(m=>{
  m.lathe([[0,0],[.024,0],[.0275,.002],[.0285,.006],[.0275,.0115],[.026,.013],[.0242,.0125],[.024,.007],[0,.0066]],{...brass,steps:44}).lathe([[0,0],[.0238,0]],{c:0xe9ddbd,kind:PAPER,r:.9,at:[0,.0071,0],steps:40,shade:p=>1})
  for(let i=0;i<32;i++){const a=i*TAU/32,L=i%8?i%4?.0022:.0036:.0062;m.box(.0006,.0003,L,{c:i?0x2c2521:0x9c3022,bevel:.0001,steps:1,at:[sin(a)*(.0222-L/2),.0074,-cos(a)*(.0222-L/2)],turn:[0,-a,0]})}
  m.ring(.006,.0012,{...brass,sides:8,steps:22,turn:[PI/2,0,0],at:[0,.006,-.0335]}).lathe([[0,0],[.003,0],[.003,.004],[0,.004]],{...brass,at:[0,.004,-.0295],steps:12})
 }).mesh('Compass')),lid=new T.Group(),needle=new T.Group()
 lid.position.set(0,.0128,-.0265);lid.add(model(m=>m.lathe([[0,.0045],[.02,.004],[.0265,.002],[.0283,-.0002],[.0272,-.0004],[.019,.0026],[0,.0032]],{...brass,at:[0,0,.0265],steps:44}).lathe([[.009,.0044],[.0105,.0049],[.012,.0043]],{...brass,at:[0,0,.0265],steps:32})).mesh('Compass lid'))
 needle.position.y=.0092;needle.add(model(m=>{for(const s of [-1,1])m.slab([[-.0021,0],[0,.0188],[.0021,0]],.0008,{c:s>0?0xa8321f:0x2a3038,kind:METAL,r:.35,m:.3,bevel:.0002,turn:[-PI/2,0,s>0?0:PI]});m.ball(.0018,{...brass,steps:12,rows:8})}).mesh('Compass needle'))
 for(const o of [lid,needle]){o.children[0].userData.trim=true;g.add(o)}
 const t=kit.loose(h.id+' compass',h,g,{material:'brass',mass:.09,shape:'can',box:new T.Box3(V(-.0285,0,-.0285),V(.0285,.0175,.0285)),hold:[.1,-.11,-.3],gripTurn:lie(.75),small:true,sign:'open'})
 let open=0,want=0,swing=0,a=random()*6,last=0
 t.use=t.act=()=>{want=want?0:1;hands.knock('brass','brass',.24,.06,hands.pan(g.position));if(want)swing=between(-4,4);hands.store(t)}
 t.keep=()=>want;t.restore=k=>{want=open=k||0;lid.rotation.x=-1.9*open}
 // The needle is slow, swings past and settles on north whatever the hand does.
 t.tick=dt=>{
  if(open!==want){open=clamp(open+(want?5:-7)*dt,0,1);lid.rotation.x=-1.9*(1-(1-open)**3)}
  if(!open)return
  const yaw=new T.Euler().setFromQuaternion(g.quaternion,'YXZ').y,turned=Math.atan2(sin(yaw-last),cos(yaw-last));last=yaw
  swing-=turned*2.4;a-=turned;swing+=(-sin(a)*26-swing*1.15)*dt;a+=swing*dt
  needle.rotation.set(.05*sin(a*2),a,0)
 }
 return t
}
// Ten holes, two reeds each. Look up for the high notes.
function harmonica(kit,h,where){
 const {hands,world}=kit,red=h.id==='A'
 const g=kit.stand(h,where,0,model(m=>{
  m.box(.104,.0085,.024,{c:red?0x8c2f22:0x7a5130,kind:WOOD,r:.55,bevel:.0015,at:[0,.0105,0]})
  for(const s of [-1,1])m.sheet(26,8,(u,v)=>{const x=(u-.5)*.1,z=(v-.5)*.0225,e=Math.min(1,(.5-abs(u-.5))*14)*min(1,(.5-abs(v-.5))*7);return [s>0?x:-x,.0105+s*(.0046+.0058*Math.sqrt(max(0,e))),z]},{c:0xb7b2a6,kind:METAL,r:.24,m:.5,thick:.0008,shade:(p,n)=>1-.12*(abs(sin(p.x*260))*(abs(p.z)<.004?1:0))})
  for(let i=0;i<10;i++)m.box(.0062,.0052,.0012,{c:0x120d0a,r:1,bevel:.0004,steps:1,at:[-.0405+i*.009,.0105,.0121]})
  for(const s of [-1,1])m.ball(.0018,{...brass,size:[1,.5,1],steps:12,rows:6,at:[s*.0475,.0193,0]})
 }).mesh('Mouth organ'))
 const t=kit.loose(h.id+' mouth organ',h,g,{material:'tin',mass:.11,shape:'box',hold:[.03,-.1,-.27],grip:'edge',gripTurn:lie(.25,PI),small:true})
 const scale=[262,294,330,392,440,524,588,660,784],tune=[4,5,4,2,1,2,4,2,0,1,2,4,5,7,5,4];let k=0,blow=0
 t.sign='blow';t.use=()=>{
  const up=clamp(kit.walk.data.pitch*4,-2,2),i=clamp(tune[k++%tune.length]+Math.round(up*1.4),0,8),pan=0
  for(const [n,v] of [[i,1],[clamp(i-2,0,8),.5],[clamp(i-4,0,8),.26]]){const hz=scale[n];for(const [q,w] of [[1,.03],[2,.017],[3,.012],[4,.006],[5,.0045]])tone(hz*q*between(.998,1.003),w*v,.42,0,hz*q*1.002,pan,.035)}
  breath(1900,.02,.36,0,.6);blow=1;hands.emit?.('music',t)
  // Whoever is about pricks up its ears.
  if(k%4===0)setTimeout(()=>kit.game.birds?.answer?.(),900)
 }
 t.tick=dt=>{if(blow>0){blow=max(0,blow-dt*2.2);if(t.held)g.position.addScaledVector(UP,.035*sin(blow*PI))}}
 return t
}
function lens(kit,h,where){
 const g=kit.stand(h,where,0,model(m=>{
  m.ring(.03,.0026,{...brass,turn:[PI/2,0,0],at:[0,.004,-.03],steps:48}).rod([0,.004,.0025],[0,.004,.014],.0032,brass)
  m.lathe([[0,0],[.0038,.001],[.0052,.012],[.0046,.034],[.0058,.056],[.0046,.066],[0,.068]],{c:0x3a2418,kind:WOOD,r:.3,turn:[PI/2,0,0],at:[0,.004,.013],steps:20})
 }).mesh('Reading glass'))
 const glass=new T.Mesh(new T.SphereGeometry(1,28,10).scale(.0288,.0042,.0288),new T.MeshPhysicalMaterial({color:0xf1f6f2,transparent:true,opacity:.16,roughness:.03,metalness:0,depthWrite:false}));glass.position.set(0,.004,-.03);glass.name='lens glass';glass.userData.trim=true;g.add(glass)
 const t=kit.loose(h.id+' reading glass',h,g,{material:'brass',mass:.07,shape:'box',box:new T.Box3(V(-.033,0,-.063),V(.033,.0085,.082)),hold:[.02,-.035,-.3],gripTurn:lie(1.35),small:true})
 // The survey and the tasks bring their own lens.
 let on=0,live=true;kit.world.rules.push((dt,now,run)=>{live=run})
 t.sign='look';t.use=()=>{on=on?0:1;kit.tell('metal',.12,g.position)}
 t.tick=dt=>{if(!t.held)return on=0
  if(!live){if(t.zoom){on=0;t.zoom=0;kit.baseFov=null}return}
  const c=kit.camera;t.zoom=lerp(t.zoom||0,on,min(1,dt*7))
  if(t.zoom>.01){const f=kit.baseFov??=c.fov;c.fov=lerp(f,f*.56,t.zoom);c.updateProjectionMatrix()}else if(kit.baseFov){kit.camera.fov=kit.baseFov;kit.camera.updateProjectionMatrix();kit.baseFov=null}}
 t.freed=()=>{on=0;t.zoom=0;if(kit.baseFov){kit.camera.fov=kit.baseFov;kit.camera.updateProjectionMatrix();kit.baseFov=null}}
 return t
}
function drops(kit,h,where){
 const {hands,world}=kit,g=kit.stand(h,where,0,model(m=>{
  const c={c:0x9c3b2a,kind:METAL,r:.32,m:.12,shade:p=>abs(sin(p.x*150)*sin(p.z*150))>.86?[1.5,2.6,2]:1}
  m.lathe([[0,0],[.043,0],[.0445,.002],[.0445,.026],[.0435,.0265],[.043,.003],[0,.002]],{...c,steps:48}).ring(.0446,.0009,{...brass,sides:6,steps:46,turn:[PI/2,0,0],at:[0,.0245,0]})
  m.sheet(10,10,(u,v)=>{const a=u*TAU,r=v*.042;return [cos(a)*r,.0026+.0016*sin(a*5)*v,sin(a)*r]},{c:0xeee6d2,kind:PAPER,r:.9,thick:.0005})
 }).mesh('Sweet tin')),lid=new T.Group();lid.position.set(0,.0262,-.0445);g.add(lid)
 lid.add(model(m=>m.lathe([[0,.0072],[.036,.0068],[.0445,.005],[.0462,.002],[.0462,-.006],[.0454,-.006],[.045,.002],[.04,.0044],[0,.005]],{c:0x9c3b2a,kind:METAL,r:.3,m:.12,at:[0,0,.0445],steps:48,shade:p=>{const d=hypot(p.x,p.z-.0445);return d>.027&&d<.031?[2.2,3.4,1.6]:d<.012?[2.6,4,2]:1}})).mesh('Sweet tin lid'));lid.children[0].userData.trim=true
 const t=kit.loose(h.id+' honey drops',h,g,{material:'tin',mass:.16,shape:'can',box:new T.Box3(V(-.0462,0,-.0462),V(.0462,.034,.0462)),hold:[.12,-.17,-.34],gripTurn:lie(.4),small:true,sign:'open'})
 let open=0,want=0;t.holds=()=>open>.5;t.tray=false
 t.act=t.use=()=>{want=want?0:1;hands.knock('tin','tin',.3,.08,hands.pan(g.position),hands.near(g.position));if(want)breath(1100,.06,.05);hands.store(t)}
 t.keep=()=>want;t.restore=k=>{want=open=k||0;lid.rotation.x=-2*open}
 t.tick=dt=>{if(open!==want){const was=open>.05;open=clamp(open+(want?4.5:-6)*dt,0,1);if(was!==open>.05)hands.sync();lid.rotation.x=-2*(1-(1-open)**2)}}
 for(let i=0;i<6;i++){const a=i*1.257,r=i?.024:0,o=kit.loose(h.id+' honey drop '+(i+1),h,kit.stand(h,where,0,model(m=>m.ball(.0095,{c:[0xd98a1f,0xc9701c,0xe0a037][i%3],r:.14,glow:.06,size:[1,.72,1],steps:22,rows:16,at:[0,.0068,0],shade:p=>1+.12*sin(p.x*900+i)})).mesh('Honey drop')),{material:'glass',mass:.012,shape:'ball',small:true,hold:[.06,-.09,-.24],returns:2})
  world.food(o,{bites:1,flesh:0xd98a1f,crumbs:false});const eat=o.use;o.use=()=>{breath(2400,.05,.03,0,2);tone(1900,.02,.03);eat()}
  o.startNest=[t.id,cos(a)*r,.0036,sin(a)*r,0,sin(a),0,cos(a)];o.when=()=>h.built()&&(!o.nest||o.nest.on!==t||open>.05)}
 return t
}
function letter(kit,h,where){
 const fold=new Sheet(10,18,{thick:.0006}).dress({c:0xffffff,kind:PAGE,r:.94}),uv=fold.geometry.attributes.uv
 for(let k=0,n=11*19;k<n*2;k++){const j=k%n;uv.setXY(k,...(k>=n?leaf(j%11/10,Math.floor(j/11)/18):leaf(.04+.03*(j%11/10),.02+.9*Math.floor(j/11)/18)))}
 let open=0,want=0
 const shape=(u,v,o)=>{const k=v*3,i=min(2,Math.floor(k)),f=k-i,b=(1-open)*PI*.985,L=.066;let y=0,z=0,a=0
  // Three panels hinged at the creases, the outer two over the middle one.
  if(i===1){z=(f-.5)*L}else if(i===0){a=b;const d=(1-f)*L;z=-.5*L-d*cos(a);y=d*sin(a)*1+.0008}else{a=b*.97;const d=f*L;z=.5*L+d*cos(a);y=d*sin(a)+.0018}
  return o.set((u-.5)*.142,.0008+max(0,y)+.0016*open*sin(v*PI*3)**2,z)}
 fold.shape(shape);const g=kit.stand(h,where,0,fold.mesh('Folded letter'));g.children[0].userData.live=true
 const t=kit.loose(h.id+' old letter',h,g,{material:'paper',mass:.01,shape:'box',box:new T.Box3(V(-.071,0,-.034),V(.071,.004,.034)),hold:[.02,-.07,-.31],gripTurn:lie(1.05),small:true,sign:'fold',burns:{flare:.8,smoke:0x8b8580,sound:'fire'}})
 t.use=t.act=()=>{want=want?0:1;kit.tell('recipePage',.6,g.position)}
 t.tick=dt=>{if(open===want)return;open=clamp(open+(want?2.4:-3)*dt,0,1);fold.shape(shape)}
 return t
}
const glassy=[0x3f7fae,0xa84a2c,0x4c8a56]
function marble(kit,h,where,j){
 const r=.011+.001*j,t=kit.loose('B marble '+(j+1),h,kit.stand(h,where,0,model(m=>m.ball(r,{c:0xbcd0cb,r:.07,steps:26,rows:18,shade:p=>{const s=sin(Math.atan2(p.x,p.y)*2+p.z*420);return s>.45?new T.Color(glassy[j]).toArray().map(v=>v*1.6):[.72,.86,.84]}})).mesh('Glass marble')),{material:'glass',mass:.03,shape:'ball',small:true,hold:[.07,-.1,-.25],returns:3})
 t.nestLow=0
 // Bowled along the floor. It knocks against whatever it finds.
 t.sign='throw';t.use=()=>{const d=V(0,0,-1).applyQuaternion(kit.camera.quaternion);kit.tell('metal',.05,t.root.position);kit.hands.release(t,{x:d.x*2.1,y:d.y*1.4,z:d.z*2.1},{x:d.z*60,y:0,z:-d.x*60})}
 return t
}
// Set it going and it hums, leans, wanders and drops.
function topp(kit,h,where){
 const {hands}=kit,g=kit.stand(h,where,0,model(m=>{
  m.lathe([[0,0],[.0016,.002],[.0024,.006],[.011,.0125],[.0225,.0235],[.0255,.03],[.0238,.0345],[.012,.0395],[.0042,.042],[.0034,.052],[.0046,.0585],[.003,.0615],[0,.062]],{c:0xc79457,kind:WOOD,r:.36,steps:44,shade:p=>{const d=hypot(p.x,p.z);return p.y>.024&&p.y<.029?[.75,.22,.16]:p.y>.0325&&p.y<.036&&d>.016?[.3,.55,.62]:p.y<.005?[.5,.5,.55]:1}})
 }).mesh('Spinning top'))
 const t=kit.loose(h.id+' spinning top',h,g,{material:'wood',mass:.05,small:true,shape:'can',hold:[.08,-.12,-.28],box:new T.Box3(V(-.0255,0,-.0255),V(.0255,.062,.0255))})
 let spin=0,flick=0,a=0,p0=V(),turn=0,lean=.3,wander=0
 t.sign='turn';t.act=()=>start()
 t.use=hit=>{if(!hit||hit.normal.y<.9||hit.distance>2.2){flick=1;breath(1500,.09,.1);return}hands.setDown(hit);setTimeout(start,520)}
 function start(){if(t.held)return;kit.unnest(t);const f=hands.cast(g.position.clone().addScaledVector(UP,.03),V(0,-1,0),.2,{skip:t});if(!f||f.normal.y<.9)return
  p0.copy(f.point);spin=1;t.carried=true;t.body?.setBodyType(hands.physics.R.RigidBodyType.KinematicPositionBased,true);breath(1500,.1,.12);lean=between(.1,.3);t.hum=0}
 t.tick=dt=>{
  // With nothing flat below it is twirled by the stem.
  if(flick>0){flick=max(0,flick-dt*.8);if(t.held)g.rotateY(flick*flick*40)}
  if(!spin||t.held){spin=0;return}
  spin=max(0,spin-dt/between(13,15));const w=spin**.7;turn+=dt*(10+62*w);a+=dt*(1.6+9*(1-w)**2)
  const L=.035+lean*max(0,spin-.82)*2.5+1.15*(1-min(1,spin/.2))**2;wander+=dt*.5
  p0.x+=.012*dt*cos(wander*2.3)*w;p0.z+=.012*dt*sin(wander*1.7)*w
  g.quaternion.setFromAxisAngle(V(cos(a),0,sin(a)),L).multiply(new T.Quaternion().setFromAxisAngle(UP,turn));g.position.copy(p0).y+=.0245*sin(min(L,1.2))*.5
  if((t.hum-=dt)<0){t.hum=.16;const k=hands.near(g.position);tone(lerp(120,330,w),.022*w*k,.24,0,lerp(118,326,w),hands.pan(g.position),.05);if(spin<.25)hands.knock('wood','wood',.12,.05,hands.pan(g.position),k)}
  if(spin<=0){t.carried=false;if(t.body){t.body.setTranslation(g.position,true);t.body.setRotation(g.quaternion,true);t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);t.body.setAngvel({x:sin(a)*3,y:4,z:cos(a)*3},true)}hands.store(t)}
 }
 const taken=t.taken;t.taken=()=>{if(spin){spin=0;t.carried=hands.held===t;t.body?.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true)}taken?.()}
 return t
}
function rule(kit,h,where){
 const {hands}=kit,L=.115,n=6,g=kit.stand(h,where),joint=[];let to=g
 for(let i=0;i<n;i++){const s=new T.Group();const half=L/2-.005,c=i?i%2?-half:half:0;s.position.set(i?i===1?half:i%2?2*half:-2*half:0,i?.0031:0,0)
  s.add(model(m=>{m.box(L,.0028,.0145,{c:0xd9b45e,kind:WOOD,r:.6,bevel:.0009,at:[c,.0014,0]})
   for(let k=0;k<22;k++)m.box(.0004,.0003,k%5?.003:.0062,{c:0x2b211a,bevel:.0001,steps:1,at:[c-L/2+.005+k*.005,.0028,k%5?-.0055:-.004]})
   m.lathe([[0,0],[.0042,0],[.0038,.0006],[0,.0008]],{...brass,at:[i?0:half,.0028,0],steps:18})}).mesh('Rule leaf'));if(i)s.children[0].userData.trim=true
  to.add(s);joint.push(s);to=s}
 const t=kit.loose(h.id+' folding rule',h,g,{material:'wood',mass:.09,shape:'box',box:new T.Box3(V(-L/2,0,-.008),V(L/2,.0186,.008)),hold:[.02,-.13,-.4],small:true,sign:'open'})
 let open=0,want=0;const pose=()=>joint.forEach((s,i)=>{if(i)s.rotation.y=(i%2?1:-1)*open*(PI-.02)})
 t.act=t.use=()=>{want=want?0:1;for(let i=0;i<5;i++)setTimeout(()=>hands.knock('wood','brass',.2,.06,hands.pan(g.position),hands.near(g.position)),i*95)}
 t.keep=()=>want;t.restore=k=>{want=open=k||0;pose()}
 t.tick=dt=>{if(open!==want){open=clamp(open+(want?2:-2)*dt,0,1);pose()}}
 return t
}

// ── On the table ────────────────────────────────────────────────────────────
function lantern(kit,h){
 const {hands,world}=kit,A=h.id==='A',light=h.lights[1],spot=[2.193,TOP,-1.871]
 const g=kit.stand(h,spot,.3,model(m=>{
  const tin={c:A?0x3a3733:0x4a3f2e,kind:METAL,r:.44,m:.36},glint={...brass}
  m.lathe([[0,0],[.074,0],[.078,.004],[.0775,.017],[.07,.022],[.062,.0235],[.06,.05],[.063,.053],[.0585,.058],[.043,.06],[0,.06]],{...tin,steps:48,shade:p=>1-.3*clamp((.006-p.y)*200,0,1)})
  m.lathe([[.02,.06],[.022,.066],[.019,.077],[.0135,.08],[.0125,.09],[0,.09]],{...glint,steps:30}).box(.0045,.018,.012,{c:0xd9cdb0,kind:CLOTH,r:1,at:[0,.095,0],shade:p=>p.y>.098?.12:1})
  m.rod([.018,.072,0],[.046,.072,0],.0018,glint).lathe([[0,0],[.0085,0],[.0095,.002],[.0085,.004],[0,.004]],{...glint,turn:[0,0,-PI/2],at:[.045,.072,0],steps:20})
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2;m.tube([[cos(a)*.061,.052,sin(a)*.061],[cos(a)*.0665,.12,sin(a)*.0665],[cos(a)*.064,.19,sin(a)*.064],[cos(a)*.05,.228,sin(a)*.05]],.0022,{...tin,sides:8,n:18})}
  for(const y of [.105,.168])m.ring(.0672,.0014,{...tin,sides:6,steps:46,turn:[PI/2,0,0],at:[0,y,0]})
  // Vented crown, brown from years of heat.
  m.lathe([[.062,.222],[.066,.226],[.058,.24],[.036,.262],[.034,.264],[.034,.283],[.039,.286],[.036,.296],[.018,.306],[0,.308]],{...tin,steps:48,shade:p=>1-.35*clamp((p.y-.25)*22,0,1)}).lathe([[.06,.222],[.05,.236],[.03,.256],[0,.262]],{c:0x8d8272,kind:METAL,r:.4,m:.4,steps:36})
  for(let i=0;i<8;i++){const a=i*TAU/8;m.box(.009,.013,.0016,{c:0x0f0c0a,r:1,bevel:.0004,steps:1,at:[sin(a)*.0338,.2735,cos(a)*.0338],turn:[0,a,0]})}
  for(const s of [-1,1])m.ring(.0055,.0012,{...tin,sides:6,steps:18,turn:[0,PI/2,0],at:[s*.0655,.236,0]})
  m.tube([[-.066,.238,0],[-.077,.3,0],[-.052,.375,0],[0,.4,0],[.052,.375,0],[.077,.3,0],[.066,.238,0]],.0021,{...tin,sides:8,n:44})
 }).mesh('Desk lantern'))
 const globe=new T.Mesh(new T.LatheGeometry(curve([[.041,.058],[.052,.09],[.0565,.13],[.05,.18],[.036,.224]],22).map(([x,y])=>new T.Vector2(x,y)),40),new T.MeshPhysicalMaterial({color:0xfff3df,transparent:true,opacity:.13,roughness:.06,metalness:0,side:T.DoubleSide,depthWrite:false,emissive:0xff9a42,emissiveIntensity:.0}))
 globe.name='lantern glass';globe.userData.trim=true;g.add(globe)
 const t=kit.loose(h.id+' desk lantern',h,g,{material:'tin',mass:.8,shape:'can',box:new T.Box3(V(-.078,0,-.078),V(.078,.308,.078)),hang:V(0,.4,0),hangLength:.4,hold:[.23,-.33,-.5],hand:[.215,-.02,-.60],grip:'bail',gripAt:[0,.4,0],gripAxis:[1,0,0],rattle:true,small:true})
 const f=t.flame=world.flame(g,{at:V(0,.1,0),size:.05,light:0,glass:true,lit:true,onChange:()=>hands.store(t)})
 t.lit=true
 t.sign=()=>f.lit?'snuff':'light';t.act=t.use=()=>{f.set(!f.lit);kit.tell('metal',.25,g.position);if(f.lit){breath(3400,.12,.12,0,1.4)}}
 t.accepts=o=>o.flame&&!o.flame.lit&&f.lit?'light':o.flame?.lit&&!f.lit?'light':null
 t.accept=o=>{if(f.lit)o.flame.set(true);else f.set(true);hands.store(t);return true}
 t.watered=n=>{if(f.lit&&random()<.2){f.set(false);world.emit('steam',{at:g.position.clone().addScaledVector(UP,.3),n:4,dir:UP,speed:.4})}}
 t.keep=()=>f.lit?1:0;t.restore=k=>f.set(k!==0,true)
 t.knocked=v=>{if(v>3.4&&f.lit)f.set(false)}
 // The room's second light and the pool painted on the walls go wherever it goes.
 const lp=V(),home=t.home.p.clone().addScaledVector(UP,.33)
 world.rules.push((dt,time)=>{
  if(h.far>40)return
  const on=h.built()&&f.lit?f.heat*(1+.035*sin(time*8.7+h.n)+.02*sin(time*21)):0
  lp.copy(g.position).addScaledVector(UP,.33*max(.2,V(0,1,0).applyQuaternion(g.quaternion).y));const far=lp.distanceTo(home)>.1
  hearts.lamp.value[h.n].set(lp.x,lp.y-.06,lp.z,on)
  const l=h.local(lp),r=h.root.userData.reading;r?.value.set(l.x,l.y,l.z,on)
  light.position.set(l.x,l.y,l.z+(far?0:.42));light.distance=far?2.9:1.31
  light.intensity=(light.userData.full??0)*on*(far?.62:1)
  globe.material.emissiveIntensity=.55*on
 })
 return t
}
export const glaze={blue:[0x2f4c63,0xd9cdb2],green:[0x5d7048,0xd8caa6],cream:[0xd8c8a4,0x7c4a2c]}
export function mugModel(m,R,H,[c,d],seed=1){
 m.lathe(curve([[R*.72,0],[R*.8,.0025],[R*.96,H*.16],[R,H*.45],[R*.955,H*.84],[R*.975,H*.97],[R*.965,H]],30),{c,r:.22,steps:52,kind:GLAZE,glaze:[seed%5,seed,H]})
 m.lathe(curve([[R*.965,H],[R*.93,H*1.012],[R*.895,H*.97],[R*.88,H*.5],[R*.8,H*.12],[0,H*.085]],24),{c:d,r:.26,steps:46}).lathe([[0,.0015],[R*.72,0]],{c:0x8a6a4d,kind:CLAY,r:.95,steps:32})
}
function cup(kit,h){
 const R=.044,H=.092,g=kit.stand(h,[1.075,TOP,-1.69],h.id==='A'?2.2:.9,model(m=>{
  mugModel(m,R,H,h.id==='A'?glaze.blue:glaze.green,h.n*3+1)
  m.tube([[0,H*.82,R*.92],[0,H*.92,R*1.32],[0,H*.74,R*1.74],[0,H*.42,R*1.66],[0,H*.2,R*1.08],[0,H*.21,R*.92]],s=>.0066-.0013*sin(s*PI),{c:h.id==='A'?glaze.blue[0]:glaze.green[0],r:.25,flat:.7,sides:14,n:32})
 }).mesh('Desk mug')),t=kit.loose(h.id+' desk mug',h,g,{material:'ceramic',mass:.32,shape:'tub',wall:.004,hang:V(0,H*.6,R*1.6),hold:[.17,-.2,-.4],box:new T.Box3(V(-R,0,-R),V(R,H,R*1.7)),small:true,rattle:true})
 kit.world.vessel(t,{radius:R*.88,floor:.011,rim:H*.95,level:.72,liquid:h.id==='A'?'coffee':'tea'});t.startTemp=.6;t.mug=true;kit.drink(t);return t
}
// Pencils draw on whatever they are pointed at, books and boards alike.
export function pencil(kit,h,id,where,c,{L=.15,q=lie(PI/2,0,0),nest,brush}={}){
 const {hands,world}=kit,R=.0036,g=kit.stand(h,where,q,model(m=>{
  // Built upright, point at the foot.
  if(brush){m.lathe([[0,0],[.0012,.006],[.0042,.018],[.0036,.03]],{c:0x3a2a1e,kind:CLOTH,r:1,steps:16}).lathe([[.0037,.029],[.0039,.031],[.0033,.05],[.003,.052]],{...brass,steps:16}).lathe([[.003,.051],[.0042,.075],[.0026,L-.01],[0,L]],{c,kind:WOOD,r:.35,steps:14});return}
  m.lathe([[0,0],[.0011,.0045]],{c:0x26211f,r:.5,steps:10,shade:()=>c===0x2c2a28?1:[4,4,4]}).lathe([[.0011,.0045],[R*.98,.019]],{c:0xd9b07a,kind:WOOD,r:.9,steps:6}).lathe([[R,.0186],[R,L-.0025],[R*.8,L],[0,L]],{c,kind:PLAIN,r:.4,steps:6,shade:p=>p.y>L-.012?[.5,.42,.34]:1+.06*sin(p.y*300)})
 }).mesh(brush?'Brush':'Pencil'))
 const t=kit.loose(id,h,g,{material:'wood',mass:.012,small:true,shape:'box',box:new T.Box3(V(-.004,0,-.004),V(.004,L,.004)),grip:'write',gripAt:[0,brush?.042:.032,0],gripAxis:[0,1,0],lean:0,upright:lie(PI/2,0,0)})
 t.pencil=true;t.stick=true;if(nest)t.startNest=nest
 t.sign=(_,hit)=>hit&&hit.distance<1.5?brush?'sweep':'write':null
 let k=0
 t.use=hit=>{if(!hit||hit.distance>1.6)return
  if(brush){world.emit('dust',{at:hit.point,n:4,dir:hit.normal,speed:.2,spread:.8});sound('brush',.4);t.jot=.5;return}
  world.mark('chalk',hit.point,hit.normal,.028+.012*random(),c);kit.sound('pencil',.55);t.jot=.8;k++}
 t.tick=dt=>{if(t.jot>0){t.jot=max(0,t.jot-dt);g.position.addScaledVector(V(cos(kit.walk.data.yaw),0,-sin(kit.walk.data.yaw)),.008*sin(t.jot*38));g.position.y-=.02*min(1,t.jot*4)}}
 const sound=kit.sound;return t
}
function pens(kit,h){
 const {hands}=kit,A=h.id==='A'
 // A sliding-lid pencil tray and a crock for brushes and tall things.
 const box=kit.loose(h.id+' pencil box',h,kit.stand(h,[.84,TOP,-2.06],.04,model(m=>{
  const w={c:A?0x8a5530:0x9f7144,kind:WOOD,r:.55}
  m.box(.25,.006,.1,{...w,at:[0,.003,0]});for(const s of [-1,1]){m.box(.25,.036,.007,{...w,at:[0,.018,s*.0465]});m.box(.007,.036,.1,{...w,at:[s*.1215,.018,0]});for(let k=0;k<2;k++)m.box(.0075,.008,.0074,{c:0x5f3a1f,kind:WOOD,r:.7,bevel:.0006,steps:1,at:[s*.1215,.009+k*.016,.0466]},)}
  m.box(.006,.022,.086,{...w,at:[.066,.015,0]})
  for(let i=0;i<24;i++){const r=noise(i+40);m.box(r(.002,.007),.0006,r(.001,.004),{c:[0xd9b07a,0x4a443e,0xa33a2a][i%3],kind:PAPER,bevel:.0002,steps:1,at:[r(-.1,.05),.0064,r(-.038,.038)],turn:[0,r(0,6),0]})}
 }).mesh('Pencil tray')),{material:'wood',mass:.22,shape:'tub',wall:.007,hold:[.16,-.24,-.42],box:new T.Box3(V(-.125,0,-.05),V(.125,.036,.05)),small:true,shade:.75})
 box.holds=o=>o.size<.2;box.tray=false
 const flat=(j,a=0)=>{const q=lie(0,a).multiply(lie(0,0,PI/2));return [h.id+' pencil box',.056,.0102+.0004*j,-.032+.0125*j,q.x,q.y,q.z,q.w]}
 const inks=A?[0x2c2a28,0x3d5f86,0x5f7a3c,0xb9762a]:[0x2c2a28,0x7c3a2c,0x35675f,0xc9a23c]
 inks.forEach((c,j)=>pencil(kit,h,h.id+' pencil '+(j+1),[.84,TOP+.05,-2.06],c,{L:.152-.017*(j*2%3),nest:flat(j*1.5,.04*sin(j*3))}))
 pencil(kit,h,h.id+' red pencil',[1.4,TOP+.0108,-1.545],0xa8301f,{L:.17,q:lie(0,0,PI/2)}).root.name='Red pencil'
 const crock=kit.loose(h.id+' brush crock',h,kit.stand(h,[1.075,TOP,-2.09],.6,model(m=>{mugModel(m,.047,.112,A?glaze.cream:glaze.blue,5)}).mesh('Brush crock')),{material:'ceramic',mass:.42,shape:'tub',wall:.005,hold:[.18,-.25,-.42],box:new T.Box3(V(-.047,0,-.047),V(.047,.112,.047)),small:true,rattle:true,shade:.75})
 crock.holds=o=>o.stick;crock.tray=false
 ;[[.2,.3],[-.24,.12],[.05,-.26]].forEach(([x,z],j)=>{const L=[.235,.21,.25][j],q=new T.Quaternion().setFromUnitVectors(UP,V(x,1,z).normalize()).multiply(lie(PI,0,0)),top=V(x,1,z).normalize().multiplyScalar(L)
  pencil(kit,h,h.id+' brush '+(j+1),[1.075,TOP+.1,-2.09],[0x7a4a28,0x2f4b43,0x8c2f22][j],{L,brush:true,nest:[h.id+' brush crock',-x*.03+top.x,.014+top.y,-z*.03+top.z,q.x,q.y,q.z,q.w]})})
}
function ruler(kit,h){
 const {hands}=kit,L=.38,g=kit.stand(h,[1.401,TOP+.0012,-1.6],.03,model(m=>{
  m.box(L,.0036,.034,{c:0xe6c985,kind:WOOD,r:.42,bevel:.0012,at:[0,.0018,0]}).box(L-.004,.0008,.0022,{...brass,bevel:.0002,steps:1,at:[0,.0037,-.0156]})
  for(let i=0;i<=36;i++)m.box(.0005,.0003,i%10?i%5?.0035:.0062:.0095,{c:0x2b1d12,bevel:.0001,steps:1,at:[-.18+i*.01,.0037,-.0142+(i%10?i%5?.0018:.0031:.0048)]})
  m.lathe([[.0028,0],[.0045,.0003],[.0045,.0006],[.0028,.0008]],{...brass,at:[.178,.0034,.006],steps:18})
 }).mesh('Ruler'))
 const t=kit.loose(h.id+' ruler',h,g,{material:'wood',mass:.05,shape:'box',hold:[.1,-.14,-.42],grip:'edge',gripTurn:lie(.3,.35),small:true,stick:true,hang:V(.178,.002,.006)})
 // Pinned over the edge and let go it sings, higher as less of it hangs out.
 t.sign='ring';t.act=t.use=()=>{
  const p=g.position,hz=t.held?92:between(74,140);t.wob=1
  for(let i=0;i<15;i++){const d=.035*i*(1-.022*i);chime(hz*(1+.045*i),.2*(.86**i)*hands.near(p),'string',hands.pan(p));setTimeout(()=>hands.knock('wood','wood',.22*.84**i,.1,hands.pan(p),hands.near(p)),d*1000)}}
 t.tick=dt=>{if(t.wob>0){t.wob=max(0,t.wob-dt*1.6);const k=t.wob**2*.11*sin(t.wob*95);if(t.held)g.rotateZ(k);else{t.still??=g.quaternion.clone();g.quaternion.copy(t.still).multiply(lie(0,0,k*.16))}}else if(t.still){g.quaternion.copy(t.still);t.still=null}}
 return t
}

// ── Drawn up to the table ───────────────────────────────────────────────────
function seats(kit){
 const {homes,hands,world}=kit
 for(const h of [homes.A,homes.B]){
  const A=h.id==='A'
  kit.clear(h,A?[.86,.08,-1.462,1.78,1.75,-.8]:[.9,.09,-1.47,1.74,.62,-.82])
  const S=A?.47:.5,g=kit.stand(h,[1.314,.1075,A?-1.19:-1.0],A?.06:.3,model(m=>{
   const leg={c:A?0x85502b:0x9c6a3a,kind:WOOD,r:.6},worn=p=>1+.22*Math.exp(-((p.x**2+p.z**2)/.02))
   if(A){
    // A ladder of spindles under a steamed crest. Local -z faces the table.
    const seat=new T.Shape();seat.moveTo(-.19,-.2);seat.quadraticCurveTo(0,-.225,.19,-.2);seat.quadraticCurveTo(.228,-.02,.2,.17);seat.quadraticCurveTo(0,.205,-.2,.17);seat.quadraticCurveTo(-.228,-.02,-.19,-.2)
    m.slab(seat,.036,{...leg,bevel:.009,curve:20,turn:[PI/2,0,0],at:[0,S-.018,0],shade:worn})
    for(const x of [-1,1])for(const z of [-1,1])m.lathe([[.011,0],[.0135,.02],[.0165,.13],[.0125,.16],[.017,.18],[.0195,.3],[.0135,S-.045],[.0125,S-.024]],{...leg,steps:22,at:[x*.196,0,z*.182],turn:[z*-.075,0,x*.085]})
    for(const x of [-1,1])m.rod([x*.18,.155,-.172],[x*.18,.155,.172],.0088,{...leg,r2:.0088});m.rod([-.18,.155,0],[.18,.155,0],.0088,leg)
    for(let i=0;i<6;i++){const x=-.15+i*.06;m.tube([[x,S-.01,.158],[x*1.1,S+.2,.187],[x*1.2,S+.405,.235]],u=>.0062+.0028*sin(u*PI),{...leg,n:16})}
    for(const s of [-1,1])m.tube([[s*.186,S-.015,.15],[s*.21,S+.2,.185],[s*.224,S+.44,.24]],u=>.0125-.002*u,{...leg,n:18})
    m.sheet(30,8,(u,v)=>{const x=(u-.5)*.49,b=1-(2*u-1)**2;return [x,S+.38+v*(.075+.022*b),.232+.012*b*-1.3+v*.012]},{...leg,thick:.017,shade:p=>1+.14*Math.exp(-(p.x**2)/.012)})
    // Pressed heart, half worn away.
    for(const s of [-1,1])m.ball(1,{c:0x5f3517,kind:WOOD,r:.8,size:[.0105,.0115,.0022],at:[s*.0075,S+.436,.2205],steps:14,rows:10});m.ball(1,{c:0x5f3517,kind:WOOD,r:.8,size:[.0095,.0125,.0022],at:[0,S+.4235,.2215],steps:14,rows:10})
   }else{
    m.lathe([[0,S-.034],[.165,S-.034],[.176,S-.027],[.178,S-.012],[.168,S-.002],[.12,S-.0055],[0,S-.009]],{...leg,steps:52,shade:worn})
    for(let i=0;i<4;i++){const a=PI/4+i*PI/2;m.lathe([[.012,0],[.0165,.05],[.0145,.17],[.019,.21],[.0205,.33],[.014,S-.03]],{...leg,steps:22,at:[cos(a)*.172,0,sin(a)*.172],turn:[-sin(a)*.17,0,cos(a)*.17]})}
    m.ring(.143,.0085,{...leg,turn:[PI/2,0,0],at:[0,.175,0],steps:52})
   }
   for(let i=0;i<7;i++){const r=noise(i+7+h.n);m.box(r(.01,.04),.0004,.0012,{c:0x4c2c16,bevel:.0001,steps:1,at:[r(-.12,.12),A?S+.0003:S-.004,r(-.1,.1)],turn:[0,r(0,3),0]})}
  }).mesh(A?'Spindle chair':'Joined stool'))
  const t=kit.loose(h.id+(A?' chair':' stool'),h,g,{material:'wood',mass:A?3.4:2.6,hold:[.02,-.62,-.95],shape:A?(R=>[R.ColliderDesc.cuboid(.2,.02,.19).setTranslation(0,S-.02,0),R.ColliderDesc.cuboid(.215,.24,.02).setTranslation(0,S+.24,.2),...[-1,1].flatMap(x=>[-1,1].map(z=>R.ColliderDesc.cuboid(.017,(S-.04)/2,.017).setTranslation(x*.205,(S-.04)/2,z*.19)))]):'can',
   box:new T.Box3(V(-.215,0,-.2),V(.215,A?S+.47:S,.2)),small:false,shade:.8})
  t.sign=()=>upright(t)?'sit':null
  t.act=()=>{if(!upright(t))return;const p=g.position,y=new T.Euler().setFromQuaternion(g.quaternion,'YXZ').y,out=V(cos(y),0,-sin(y)).multiplyScalar(.62)
   let e=p.clone().add(out);if(kit.game.blocked(e.x,e.z))e=p.clone().sub(out);if(kit.game.blocked(e.x,e.z))e=p.clone().add(V(sin(y),0,cos(y)).multiplyScalar(.7))
   const yaw=A?y:Math.atan2(kit.camera.position.x-p.x,kit.camera.position.z-p.z)+PI
   kit.sit({x:p.x,z:p.z,eye:S+.72,yaw,pitch:-.5,exit:kit.game.blocked(e.x,e.z)?undefined:[e.x,e.z]});kit.tell('strain',.3,p);setTimeout(()=>scrape('wood',.3,.4,0),200)}
  t.scrapes=true;kit.bulk(h,t,.44,.42,[.927,-1.425,1.724,-.925])
  // A cushion that keeps the last sitter's dent.
  {
   const c=A?0x9a3528:0x4e6a5a
   const body=model(m=>{const N=26,G=new T.SphereGeometry(1,40,24),p=G.attributes.position,uv=G.attributes.uv
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=v=>Math.sign(v)*abs(v)**.42,e=max(abs(f(x)),abs(f(z)));x=f(x)*.178;z=f(z)*.168;const d=hypot(x,z)/.17;p.setXYZ(i,x*(1-.05*(1-d)),.019+y*.0195*(1-.35*Math.exp(-d*d*4))+(y>0?-.007*Math.exp(-d*d*2.5)+.0022*sin(Math.atan2(x,z)*8)*min(1,d):0),z);uv.setXY(i,x,z)}
    G.computeVertexNormals();m.put(G,{c,kind:CHECK,r:.96})
    m.ball(.0055,{c:0x2a1c16,kind:CLOTH,r:.8,size:[1,.55,1],at:[0,.0245,0],steps:14,rows:8})
    for(const s of [-1,1])m.tube([[s*.16,.018,.15],[s*.182,.012,.172],[s*.19,-.02,.176],[s*.186,-.055,.17]],.0022,{c,kind:CLOTH,r:1})}).mesh('Seat cushion')
   const u=kit.loose(h.id+' cushion',h,kit.stand(h,[1.314,.1075+S,A?-1.19:-1.0],A?.06:0,body),{material:'cloth',mass:.3,shape:'box',box:new T.Box3(V(-.18,0,-.17),V(.18,.04,.17)),hold:[.08,-.3,-.55],shade:.7})
   u.startNest=[t.id,0,S+(A?.0:-.004),A?-.012:0,0,0,0,1]
   u.sign='shake';u.use=()=>{hands.knock('cloth','cloth',.9,.4);world.emit('dust',{at:g.position.clone().lerp(u.root.position,1),n:16,dir:UP,speed:.5,spread:1,color:0xcfc4b0});u.puff=1}
   u.act=t.act;const sg=u.sign;u.sign=()=>u.held?'shake':u.nest?.on===t?'sit':null
   u.tick=dt=>{if(u.puff>0){u.puff=max(0,u.puff-dt*3);if(u.held)u.root.position.z+=0,u.root.rotateX(.3*sin(u.puff*9))}}
  }
  t.holds=o=>o.size<.6;t.tray=true
 }
}
const upright=t=>V(0,1,0).applyQuaternion(t.root.quaternion).y>.93
