import * as T from 'three'
import {V,TAU,PLAIN,WOOD,CLOTH,METAL,PAPER,HIDE,PAGE,Model,Sheet,model,at,curve,noise,foldRun,clamp,lerp} from './roomKit.js'
import {between,billet} from './roomStove.js'
import {tag,tagTall} from './roomInk.js'
import {breath} from './sound.js'
import {scrape,chime} from './knock.js'
import {turned} from './clasp.js'

// Sole's workshop: the frame saw, gouges and mallet on their board, a plane
// and a small iron vise on the desk, six drawers of odds and ends. In the first
// year the same tools stand at the old bench under the chimney.
const {sin,cos,PI,min,max,abs,random,hypot,exp,sqrt}=Math,UP=V(0,1,0),TOP=.9482
const lie=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const brass={c:0xb98a45,kind:METAL,r:.32,m:.42},steel={c:0x8d9094,kind:METAL,r:.34,m:.55},iron={c:0x3f3a37,kind:METAL,r:.55,m:.3}
const beech={c:0xc59058,kind:WOOD,r:.55},oak={c:0x8c5a31,kind:WOOD,r:.6},dark={c:0x4d3020,kind:WOOD,r:.5}
const woody=hit=>hit&&(['wood','bark'].includes(hit.surface)||['wood','bark'].includes(hit.thing?.material))

export function bench(kit){
 const h=kit.homes.B,built=()=>h.built(),shop=()=>h.built()&&!!kit.s.farm
 wall(kit,h,built);drawers(kit,h,built);vise(kit,h,built)
 plane(kit,h,'B plane',[.8,TOP,-1.8],PI/2+.06,built)
 for(let j=0;j<3;j++)shaving(kit,h,'B shaving '+(j+1),[.62+.09*j,TOP+.012,-1.67-.05*sin(j*2)],j,built)
 early(kit,h,shop);sketch(kit,h)
}

// ── Cutting ─────────────────────────────────────────────────────────────────
const strokes=(kit,t,hit)=>V(-sin(kit.walk.data.yaw),0,-cos(kit.walk.data.yaw))
function curl(seed){
 const r=noise(seed+3),w=r(.022,.032),turns=r(1.6,2.6),n=46
 return model(m=>m.sheet(3,n,(u,v)=>{const a=v*turns*TAU,R=.0075+.0065*v+.002*sin(v*9);return [(u-.5)*w+.012*v*sin(seed),cos(a)*R,sin(a)*R]},{c:0xe8c48a,kind:WOOD,r:.85,thick:.0007,wide:.2,long:.4,shade:(p,nn,u,v)=>.86+.2*sin(v*31)})).mesh('Shaving')
}
function shaving(kit,h,id,where,seed,when){
 const mesh=curl(seed),o={material:'paper',mass:.006,shape:'ball',small:true,hold:[.08,-.12,-.3],shade:.35}
 const t=id?kit.loose(id,h,kit.stand(h,where,seed*2.1,mesh),{when,box:new T.Box3(V(-.016,-.012,-.014),V(.016,.014,.014)),returns:1,...o}):kit.hands.spawn((()=>{const g=new T.Group();g.add(mesh);return g})(),o)
 t.burns={flare:.6,sound:'fire'};t.sign='blow'
 // Light as breath.
 t.use=()=>{const d=V(0,0,-1).applyQuaternion(kit.camera.quaternion);breath(700,.18,.2,0,.5);kit.hands.release(t,{x:d.x*2.4,y:d.y*2+1,z:d.z*2.4},{x:9*random(),y:4,z:6})}
 return t
}
// A cut through a log leaves two short ones.
function halves(kit,log){
 const {hands,world}=kit,p=log.root.position.clone(),q=log.root.quaternion.clone(),axis=V(0,0,1).applyQuaternion(q)
 hands.vanish(log)
 for(const s of [-1,1]){const g=new T.Group();g.add(billet(Math.round(p.x*97+p.z*31)%40+3,.235).mesh('Short log'));const n=hands.spawn(g,{material:'bark',mass:.48,hold:[.23,-.27,-.5]});n.burns={log:true};n.fuel=true
  g.position.copy(p).addScaledVector(axis,s*.13);g.quaternion.copy(q);n.body?.setTranslation(g.position,true);n.body?.setRotation(q,true);n.body?.setLinvel({x:axis.x*s*.35,y:.25,z:axis.z*s*.35},true)}
 hands.knock('bark','wood',.8,.4,hands.pan(p));world.emit('crumb',{at:p,n:14,dir:UP,speed:.4,spread:.8,color:0xe2ba7e,size:.7})
}

// ── On the board ────────────────────────────────────────────────────────────
function saw(kit,h,when){
 const {hands,world}=kit,W=.565,root=kit.stand(h,[-1.499,1.913,-2.138],0,model(m=>{
  // Two waisted cheeks, a stretcher tenoned between them.
  for(const s of [-1,1]){
   const S=new T.Shape(),e=[[-.031,-.235],[.031,-.235],[.034,-.15],[.025,-.05],[.033,0],[.025,.08],[.021,.17],[.027,.215],[.006,.236],[-.018,.226],[-.027,.19],[-.021,.08],[-.033,0],[-.025,-.05],[-.034,-.15]];S.moveTo(...e[0]);S.splineThru(e.slice(1).map(p=>new T.Vector2(...p)));S.closePath()
   m.slab(S,.03,{...oak,bevel:.0055,at:[s*W,0,0],curve:4,turn:[0,s<0?PI:0,0],shade:p=>1-.16*exp(-((p.y/.05)**2))})
   m.lathe([[0,0],[.008,.0],[.0085,.03],[.011,.034],[.0165,.05],[.0185,.075],[.0155,.1],[.009,.108],[0,.109]],{...beech,turn:[0,0,-s*PI/2],at:[s*(W+.012),-.184,0],steps:26})
   m.rod([s*(W-.028),-.184,0],[s*(W-.07),-.184,0],.0055,{...steel})
   for(const y of [-.006,.006])m.rod([s*(W-.012),y*2,.0155],[s*(W-.012),y*2,.0175],.0036,{...dark,steps:12})
  }
  m.box((W-.02)*2,.034,.02,{...beech,bevel:.006,shade:p=>1+.18*exp(-((p.x/.16)**2))})
  // The blade, set teeth and all.
  const B=new T.Shape(),x0=-.505,x1=.505,n=74;B.moveTo(x0,-.167);B.lineTo(x1,-.167);B.lineTo(x1,-.199);for(let k=n;k>0;k--){const x=lerp(x0,x1,(k-1)/n);B.lineTo(x+.0024,-.2075);B.lineTo(x,-.199)}B.closePath()
  m.slab(B,.0016,{...steel,bevel:0,shade:p=>p.y<-.2?1.35:.88+.16*sin(p.x*31)*sin(p.y*200)})
  // Twisted cord and the paddle that tightens it.
  for(const q of [0,PI]){const p=[];for(let i=0;i<=30;i++){const t=i/30,a=t*TAU*8+q,k=min(1,min(t,1-t)*9),near=.0042+.011*(1-k);p.push([lerp(-W,W,t),.194+cos(a*k+(1-k)*q)*near,sin(a*k+(1-k)*q)*near])}m.tube(p,.0033,{c:0xd8bd86,kind:CLOTH,r:1,sides:7,n:210,shade:p=>1+.14*sin(p.x*900)})}
  for(const s of [-1,1])m.ring(.0205,.0033,{c:0xd8bd86,kind:CLOTH,r:1,at:[s*W,.194,0],turn:[PI/2,0,0],size:[1,.9,1],steps:22,sides:7})
  m.sheet(3,10,(u,v)=>[(u-.5)*(.017+.006*v)+.03*v-.01,.21-.222*v,.0135-.003*v],{...dark,thick:.0065})
 }).mesh('Frame saw')),peg=hands.peg('B saw pegs',h.p(-1.499,1.913,-2.138),{yaw:h.yaw,r:.24,material:'wood',when,takes:t=>t.saw})
 kit.fix(h,model(m=>{for(const s of [-1,1])m.rod([-1.499+s*.3,1.8775-s*.0273,-2.27],[-1.499+s*.3,1.8865-s*.0273,-2.085],.0085,{...beech}).ball(.0115,{...beech,at:[-1.499+s*.3,1.8868-s*.0273,-2.085]})}).mesh('Saw pegs'),h.batch('/larch'))
 const t=kit.loose('B frame saw',h,root,{material:'wood',mass:1.5,when,shape:'box',box:new T.Box3(V(-.69,-.236,-.022),V(.69,.236,.022)),hang:V(0,0,0),hangTurn:lie(0,0,-.091),startPeg:peg,hangLength:3,sail:0,hold:[.3,-.27,-.86],hand:[.225,-.205,-.44],shade:.35,
  // One hand on the near handle, the other under the stretcher.
  grip:'shaft',gripAt:[W+.079,-.184,0],gripAxis:[-1,0,0],gripTurn:turned([-1,0,0],[-.74,.04,-.67],[0,1,0],[-.42,.84,.2]),second:{at:[.14,0,0],axis:[-1,0,0],out:[0,-.3,1]}})
 t.saw=true;t.tool='saw'
 const ping=()=>{const p=root.position;chime(between(196,202),.5,'string',hands.pan(p),hands.near(p));chime(between(588,600),.16,'string',hands.pan(p),hands.near(p));kit.tell('pluck',.2,p)}
 t.sign=(_,hit)=>t.held?woody(hit)&&hit.distance<1.9?'sweep':'ring':'ring';t.act=ping
 t.use=hit=>{if(!woody(hit)||hit.distance>1.9)return ping()
  if(t.go>0)return;t.go=1;kit.tell('saw',1,hit.point);scrape('wood',.8,.7,hands.pan(hit.point))
  const log=hit.thing?.fuel?hit.thing:null
  for(let i=0;i<3;i++)setTimeout(()=>{world.emit('crumb',{at:hit.point,n:5,dir:UP.clone().addScaledVector(strokes(kit),-.6),speed:.5,spread:.4,color:0xe6c088,size:.5});kit.tell('saw',.8,hit.point)},i*230)
  world.mark('chalk',hit.point,hit.normal,.035,0xe2bc82)
  if(log){log.cut=(log.cut||0)+1;if(log.cut>=4)setTimeout(()=>halves(kit,log),620)}}
 t.tick=dt=>{if(t.go>0){t.go=max(0,t.go-dt*1.25);if(t.held){const d=strokes(kit),k=sin(t.go*TAU*2.5)*.13;t.root.position.addScaledVector(d,k);t.root.position.y-=.05*sin(t.go*PI)}}}
 return t
}
function gouge(kit,h,j,id,where,peg,when,flat){
 const {hands,world}=kit,wood=[beech,oak,{c:0xa4552f,kind:WOOD,r:.45},{c:0xd4ae74,kind:WOOD,r:.5},dark,oak][j%6],L=.4+.03*sin(7.1*j),w=flat?.0125-.0008*j:.0075+.0014*j
 const root=kit.stand(h,where,0,model(m=>{
  // Six different cutting edges: straight, skewed, sweeping, deep, veined, spoon.
  const sweep=flat?0:[0,.35,.9,1.5,1.1,.7][j%6],bow=!flat&&j%6===5?.02:0
  m.sheet(8,14,(u,v)=>{const x=(u-.5)*2,ww=lerp(w,.0052,ease(clamp((v-.12)/.3,0,1))),a=sweep*(1-v*.75),skew=(j%6===1?.012:0)*x*(1-v)*(v<.2?1:0);return [(a>.02?sin(x*a*.8)/(a*.8):x)*ww,.001+skew+v*.21,(1-cos(x*a))*ww*.75+bow*sin(min(1,v*2.2)*PI)*(v<.46?1:0)]},{...steel,thick:.0032,shade:p=>p.y<.013?1.5:.78+.24*clamp(p.y*6,0,1)})
  m.rod([0,.19,0],[0,.236,0],.0055,{...steel,r2:.0068}).lathe([[.0068,.229],[.0135,.2292],[.0142,.234],[.0146,.262],[.0138,.27],[.012,.271]],{...brass,steps:26})
  const H=L-.268;m.lathe(curve([[.0132,.268],[.0125,.275],[.0162,.268+H*.3],[.0186,.268+H*.6],[.0168,.268+H*.86],[.0175,.268+H*.93],[.0125,L]],20).concat([[0,L]]),{...wood,steps:j%2?8:30,shade:p=>1+.22*exp(-(((p.y-.268-H*.55)/(H*.3))**2))-.2*clamp((p.y-L+.006)*160,0,1)})
  for(const y of [.268+H*.1,.268+H*.9])m.ring(.0146,.0009,{c:0x2c1a10,r:.7,at:[0,y,0],turn:[PI/2,0,0],steps:26,sides:5})
 }).mesh(flat?'Chisel':'Gouge'))
 const t=kit.loose(id,h,root,{material:'iron',mass:.17,when,small:true,shape:'box',box:new T.Box3(V(-.018,0,-.018),V(.018,L,.018)),hang:V(0,.2295,0),startPeg:peg,hangLength:.3,sail:0,upright:lie(PI/2,0,0),hold:[.13,-.25,-.62],hand:[.195,-.165,-.42],grip:'shaft',gripAt:[0,.268+(L-.268)*.52,0],gripAxis:[0,-1,0],gripTurn:turned([0,-1,0],[-.62,.52,-.58],[0,0,1],[.3,.8,.4])})
 t.gouge=true;t.tool='gouge'
 t.sign=(_,hit)=>woody(hit)&&hit.distance<1.7?'strike':null
 t.use=hit=>{if(!woody(hit)||hit.distance>1.7){if(hit&&hit.distance<1.7)hands.knock('iron',hit.surface||'stone',.35,.1);return}
  t.jab=1;kit.tell('chisel',.9,hit.point);world.emit('chip',{at:hit.point,n:4,dir:hit.normal.clone().addScaledVector(strokes(kit),-.7),speed:.9,spread:.4,color:0xe3bb80,size:.6});world.mark('chalk',hit.point,hit.normal,.011+.006*random(),0xdcb27a)
  if(random()<.3){const c=shaving(kit,h,null,null,Math.floor(random()*40));c.root.position.copy(hit.point).addScaledVector(hit.normal,.03);c.root.scale.setScalar(.6);c.body?.setTranslation(c.root.position,true)}}
 t.tick=dt=>{if(t.jab>0){t.jab=max(0,t.jab-dt*4);if(t.held)t.root.position.addScaledVector(strokes(kit),.06*sin(t.jab*PI))}}
 return t
}
const ease=t=>t*t*(3-2*t)
function wall(kit,h,when){
 const {hands,world}=kit,own=/^B\/(larch|plain|iron)$/
 kit.clear(h,[-2.19,1.6,-2.2455,-.84,2.21,-2.05,own],...[0,1,2,3,4,5].map(j=>[-2.107+.126*j,1.1,-2.2,-2.021+.126*j,1.6,-2.1,own]),[-1.3,1.09,-2.21,-.94,1.55,-2.045,/^B\/larch$/])
 saw(kit,h,when)
 for(let j=0;j<6;j++){const x=-2.064+.126*j,peg=hands.peg('B gouge slot '+(j+1),h.p(x,1.3325,-2.149),{yaw:h.yaw,r:.055,material:'wood',when,takes:t=>t.gouge});gouge(kit,h,j,'B gouge '+(j+1),[x,1.103,-2.149],peg,when)}
 const peg=hands.peg('B mallet pegs',h.p(-1.14,1.363,-2.126),{yaw:h.yaw,r:.16,material:'iron',when,takes:t=>t.mallet})
 mallet(kit,h,'B mallet',[-1.14,1.05,-2.126],peg,when)
 // Every scrape of the rasp ends up on the ledge below.
 kit.fix(h,model(m=>{const r=noise(77);for(let i=0;i<120;i++){const q=r()*r();m.box(r(.001,.009),r(.0006,.002),r(.001,.005),{c:[0xd9b27a,0xb98a54,0xe8cb98][i%3],kind:PLAIN,r:1,bevel:.0003,steps:1,at:[-2.14+q*1.25*r(.6,1.05),1.0315,-2.27+r(.02,.17)],turn:[r(-.2,.2),r(0,6),0]})}}).mesh('Shavings on the ledge'),h.batch('/larch'))
}
function mallet(kit,h,id,where,peg,when,turn=0){
 const {hands,world}=kit,root=kit.stand(h,where,turn,model(m=>{
  const S=new T.Shape();S.moveTo(-.143,.268);S.quadraticCurveTo(0,.256,.143,.268);S.lineTo(.131,.382);S.quadraticCurveTo(0,.394,-.131,.382);S.closePath()
  m.slab(S,.112,{...oak,bevel:.007,curve:10,shade:p=>{const e=clamp((abs(p.x)-.118)*70,0,1);return e?[1.25-.2*random(),1.2-.2*random(),1.1]:1-.08*sin(p.x*70)}})
  for(const s of [-1,1])for(let i=0;i<9;i++){const r=noise(i+(s>0?20:0));m.ball(1,{c:0x5e3b20,kind:WOOD,r:1,size:[.0012,r(.006,.018),r(.005,.014)],steps:8,rows:6,at:[s*(.1405-.0005*i),r(.29,.36),r(-.04,.04)],turn:[0,0,s*-.1]})}
  m.tube([[0,.002,0],[0,.09,0],[0,.2,0],[0,.4,0]],t=>.0155+.0035*exp(-(((t-.16)/.14)**2))-.001*t,{...beech,flat:.78,sides:18,n:30,shade:p=>1+.2*exp(-(((p.y-.1)/.07)**2))-(p.y>.388?.25:0)})
  m.box(.034,.012,.004,{...dark,bevel:.001,at:[0,.4005,0]});m.tube([[0,.028,-.012],[0,.024,-.028],[.004,.0,-.034],[0,-.03,-.024],[-.004,-.02,.02],[0,.022,.028],[0,.028,.012]],.0021,{c:0x6e3522,kind:HIDE,r:.7,n:40,sides:7})
 }).mesh('Mallet'))
 const t=kit.loose(id,h,root,{material:'wood',mass:.95,when,shape:R=>[R.ColliderDesc.cuboid(.137,.06,.056).setTranslation(0,.325,0),R.ColliderDesc.cuboid(.015,.13,.013).setTranslation(0,.13,0)],box:new T.Box3(V(-.143,0,-.056),V(.143,.402,.056)),hang:V(0,.259,0),hangTurn:lie(0,0,-.256),startPeg:peg,hangLength:.8,sail:0,upright:lie(PI/2,0,0),hold:[.22,-.42,-.52],hand:[.205,-.185,-.45],grip:'shaft',gripAt:[0,.095,0],gripAxis:[0,1,0],gripTurn:turned([0,1,0],[-.48,.86,-.16],[1,0,0],[-.45,-.1,-.88]),shade:.5})
 t.mallet=true;t.tool='mallet';t.sign=(_,hit)=>hit&&hit.distance<1.9?'strike':null
 t.use=hit=>{t.jab=1;if(!hit||hit.distance>1.9)return
  setTimeout(()=>{const s=hit.thing?.material||hit.surface||'wood',p=hit.point;hands.knock('wood',s,1,.62,hands.pan(p));hands.knock(s,'wood',.45,hit.thing?.size||.5,hands.pan(p));kit.jolt(p,9,t,hit.thing);world.emit('dust',{at:p,n:4,dir:hit.normal,speed:.35,spread:.9})
   const o=hit.thing;if(o?.fuel){o.whack=(o.whack||0)+1;world.emit('chip',{at:p,n:5,dir:UP,speed:.6,spread:.9,color:0x6d4d33})}
   if(o?.kind==='loose'&&o.body&&!o.peg&&!o.nest){const d=strokes(kit);o.taken&&o.frozen&&kit.free(o);o.body.applyImpulse({x:d.x*min(.9,o.mass*.8),y:.25*min(1,o.mass),z:d.z*min(.9,o.mass*.8)},true)}
   o?.knocked?.(3,'wood',t);if(o?.ring)o.ring(1);else if(o?.kind==='axis'&&o.latched===false&&!o.spins)o.v+=.4*(o.max-o.min)},90)}
 t.tick=dt=>{if(t.jab>0){t.jab=max(0,t.jab-dt*3.2);if(t.held){const k=sin(min(1,t.jab*1.25)*PI);t.root.position.addScaledVector(strokes(kit),.16*(1-abs(t.jab*2-1.1)));t.root.quaternion.multiply(lie(0,0,-1.1*k))}}}
 return t
}

// ── The jointer ─────────────────────────────────────────────────────────────
function plane(kit,h,id,where,yaw,when){
 const {hands,world}=kit,root=kit.stand(h,where,yaw,model(m=>{
  // Toe toward -z.
  const S=new T.Shape(),e=.165;S.moveTo(-e,0);S.lineTo(e,0);S.lineTo(e,.05);S.quadraticCurveTo(e-.004,.062,e-.02,.062);S.lineTo(-e+.02,.062);S.quadraticCurveTo(-e+.004,.062,-e,.05);S.closePath()
  m.slab(S,.062,{...beech,c:0xb57f48,bevel:.004,turn:[0,PI/2,0],shade:p=>(p.y<.004?.7:1)*(1+.14*exp(-(((p.z+.09)/.05)**2)))})
  m.box(.046,.0012,.004,{c:0x15100c,bevel:.0002,steps:1,at:[0,.0626,-.018]});m.box(.047,.0014,.052,{c:0x1b130e,r:1,bevel:.0002,steps:1,at:[0,.0626,.006]})
  // Iron and wedge bedded at fifty degrees, throat dark behind them.
  m.in(at([0,.062,.012],[.7,0,0]),()=>{m.box(.044,.1,.0042,{...steel,c:0x7b7470,at:[0,.026,0],shade:p=>p.y>.07?.82:1});m.box(.04,.085,.011,{...oak,at:[0,.02,.0-.008],shade:1&&(()=>1)});m.ball(.0205,{...oak,size:[1,.5,.28],at:[0,.063,-.008]})})
  m.tube([[0,.055,.085],[0,.098,.082],[0,.128,.098],[0,.142,.124]],u=>.0145+.004*sin(u*PI),{...oak,flat:.8,sides:16,n:26}).tube([[0,.14,.12],[0,.134,.142],[0,.118,.15]],u=>.0135*(1-u*.65),{...oak,flat:.8,sides:14,n:12});m.box(.03,.008,.07,{...oak,bevel:.003,at:[0,.064,.1]})
  m.lathe([[.012,0],[.0095,.012],[.0125,.02],[.0185,.032],[.0165,.043],[.008,.047],[0,.0475]],{...oak,steps:30,at:[0,.061,-.112]});m.lathe([[0,0],[.0065,.0004],[.0065,.0025],[0,.003]],{...brass,at:[0,.0615,-.06],steps:18})
 }).mesh('Plane')),ribbon=curl(5);ribbon.position.set(.004,.079,-.026);ribbon.rotation.set(0,.1,.15);root.add(ribbon)
 const t=kit.loose(id,h,root,{material:'wood',mass:1.7,when,shape:R=>[R.ColliderDesc.cuboid(.031,.031,.165).setTranslation(0,.031,0),R.ColliderDesc.cuboid(.013,.04,.035).setTranslation(0,.1,.11)],box:new T.Box3(V(-.031,0,-.165),V(.031,.145,.165)),hold:[.15,-.31,-.52],hand:[.135,-.175,-.42],grip:'shaft',gripAt:[0,.114,.086],gripAxis:[0,1,.1],gripOut:[.45,.1,.89],gripTurn:turned([0,0,-1],[-.22,-.10,-.97],[0,1,0],[-.1,1,.1]),second:{at:[0,.094,-.112],axis:[0,1,0],kind:'knob'},shade:.85})
 t.tool='plane';t.full=1
 t.sign=(_,hit)=>!t.held?t.full?'blow':null:woody(hit)&&hit.normal.y>.7&&hit.distance<1.9?'sweep':null
 const blow=()=>{t.full=0;ribbon.visible=false;hands.store(t)}
 t.act=()=>{if(!t.full)return;breath(700,.18,.2,0,.5);const p=ribbon.getWorldPosition(V());blow();const c=shaving(kit,h,null,null,5);c.root.position.copy(p).addScaledVector(UP,.01);c.body?.setTranslation(c.root.position,true);const d=strokes(kit);c.body?.setLinvel({x:d.x*1.2,y:1.1,z:d.z*1.2},true);world.emit('crumb',{at:p,n:5,dir:UP,speed:.5,spread:.7,color:0xe8c48a,size:.4})}
 // One long pass. A curl rolls out of the throat and stays there until the next.
 t.use=hit=>{if(t.go>0||!woody(hit)||hit.normal.y<.7||hit.distance>1.9)return
  t.go=1;t.at=hit.point.clone();if(t.full)t.act();scrape('wood',.9,.6,hands.pan(hit.point));breath(2100,.2,.55,.05,.7,hands.pan(hit.point));breath(3800,.1,.5,.1,.9);kit.tell('lath',.35,hit.point);setTimeout(()=>{t.full=1;ribbon.visible=true;ribbon.scale.setScalar(.2);hands.store(t);world.mark('chalk',hit.point,hit.normal,.06,0xe2bf88)},420)}
 t.tick=dt=>{if(ribbon.visible&&ribbon.scale.x<1)ribbon.scale.setScalar(min(1,ribbon.scale.x+dt*3))
  if(t.go>0){t.go=max(0,t.go-dt*1.35);if(t.held&&t.at){const d=strokes(kit),k=1-t.go,w=sin(min(1,k*1.15)*PI);t.root.position.lerp(t.at.clone().addScaledVector(d,(k-.5)*.42),w);t.root.updateMatrixWorld(true)}}}
 t.keep=()=>t.full;t.restore=k=>{t.full=k??1;ribbon.visible=!!t.full}
 return t
}

// ── A small iron vise ───────────────────────────────────────────────────────
function vise(kit,h,when){
 const {hands,world}=kit,larch=h.batch('/larch'),ironwork=h.batch('/iron')
 // The old block, its plane and its paper curl make room.
 foldRun(larch,36816,372);foldRun(ironwork,38139,84);kit.clear(h,[.6,.935,-1.9,1.0,1.24,-1.7,/^B\/(larch|iron|plain)$/])
 const blue={c:0x35524f,kind:METAL,r:.5,m:.12},worn=p=>{const k=sin(p.x*190)*sin(p.y*170+p.z*120);return k>.55?[1.5,1.35,1.25]:1},P=.0034
 const base=kit.stand(h,[.715,TOP,-1.62],0,model(m=>{
  m.lathe([[0,0],[.052,0],[.055,.003],[.055,.01],[.05,.014],[.03,.018],[.026,.03],[0,.03]],{...blue,steps:44,shade:worn});for(let i=0;i<3;i++){const a=i*TAU/3+.5;m.ball(.0062,{...iron,size:[1,.55,1],at:[sin(a)*.043,.0145,cos(a)*.043],steps:12,rows:8}).box(.0095,.0009,.0016,{c:0x14100e,bevel:.0002,steps:1,at:[sin(a)*.043,.0178,cos(a)*.043],turn:[0,a*3,0]})}
  m.box(.05,.034,.095,{...blue,bevel:.009,at:[0,.046,-.022],shade:worn});m.box(.074,.034,.026,{...blue,bevel:.005,at:[0,.078,0],shade:worn}).box(.078,.017,.008,{...steel,bevel:.0012,at:[0,.0865,.0145],shade:p=>1+.18*sin(p.x*900)*sin(p.y*900)})
  m.box(.046,.016,.05,{...blue,bevel:.004,at:[0,.07,-.045],shade:worn}).box(.04,.004,.04,{...steel,bevel:.001,at:[0,.0795,-.045]})
 }).mesh('Vise')),jaw=new T.Group()
 jaw.add(model(m=>{
  m.box(.032,.022,.13,{...blue,bevel:.004,at:[0,.046,-.0],shade:worn});m.box(.05,.052,.028,{...blue,bevel:.009,at:[0,.052,.042],shade:worn}).box(.074,.032,.02,{...blue,bevel:.005,at:[0,.079,.037],shade:worn}).box(.078,.017,.008,{...steel,bevel:.0012,at:[0,.0865,.0235],shade:p=>1+.18*sin(p.x*900)*sin(p.y*900)})
 }).mesh('Vise jaw'));base.add(jaw)
 const hub=new T.Group();hub.position.set(0,.046,.058);hub.name='Vise screw'
 hub.add(model(m=>{m.lathe([[0,0],[.0105,0],[.0125,.003],[.0125,.022],[.009,.027],[0,.0275]],{...iron,turn:[PI/2,0,0],steps:28})}).mesh('Screw head'));const bar=new T.Group();bar.position.z=.0145
 bar.add(model(m=>{m.rod([-.062,0,0],[.062,0,0],.0038,{...steel,steps:14});for(const s of [-1,1])m.ball(.0072,{...steel,at:[s*.062,0,0],steps:16,rows:12})}).mesh('Vise bar'));hub.add(bar);jaw.add(hub)
 kit.fix(h,base,h.batch('/larch').parent);base.position.set(.715,TOP,-1.62);base.quaternion.identity();base.updateMatrixWorld(true)
 base.traverse(o=>{if(o.isMesh)o.userData.surface='iron'})
 let slip=0,vs=0,was=0,t
 const clamped=()=>{const o=t&&kit.inside(t)[0];return o?{t:o,gap:o.gap||0}:null}
 const floor=()=>{const o=clamped();t.min=o?o.gap/P:0}
 t=kit.hinge('B vise',h,hub,{axis:V(0,0,1),min:0,max:20.4,start:5,mass:1.1,friction:7,wheel:.075,material:'iron',size:.2,creak:'iron',creakEvery:.021,when,small:true,knob:[-.05,.05].map(x=>({part:bar,at:[x,0,0],out:[0,0,1],face:[0,1,0],r:.004,as:'sheet'})),reach:2.4,sounds:{stop:'metal'},shape:R=>[R.ColliderDesc.cuboid(.066,.03,.02).setTranslation(0,0,.012)],
  changed:(v,quiet)=>{jaw.position.z=v*P;jaw.updateMatrixWorld(true);const o=clamped(),out=v>was+1e-5;was=v;if(o&&out&&!quiet&&v*P>o.gap+.007){const n=o.t;kit.unnest(n);n.body&&hands.physics.awake.add(n);hands.store(n);floor()}},
  stopped:()=>{}})
 // The bar slides through its hub whenever one end hangs lower.
 world.rules.push(dt=>{if(!h.near)return;const a=t.value,down=-sin(a);if(abs(down)<.2&&abs(vs)<.001)return;vs+=down*9.8*dt*(abs(down)>.16?1:0);vs*=.985;slip+=vs*dt;if(abs(slip)>.05){slip=Math.sign(slip)*.05;if(abs(vs)>.12)hands.knock('iron','iron',min(.4,abs(vs)*.5),.05,hands.pan(base.getWorldPosition(V())),hands.near(base.getWorldPosition(V())));vs=0}bar.position.x=slip;bar.updateMatrixWorld(true)})
 t.holder=base
 const thin=o=>{const s=o.box.getSize(V()),k=[s.x,s.y,s.z];return min(...k)}
 t.accepts=o=>!clamped()&&!o.vessel&&!o.lit&&thin(o)<.062&&o.size<1.5&&thin(o)<t.value*P+.0005?'fold':!clamped()&&thin(o)<.062&&o.size<1.5&&!o.vessel?'turn':null
 // Longest side along the jaws, thinnest between them, and it is wound up snug.
 t.accept=o=>{const g=thin(o);if(g>t.value*P){t.goal=min(t.max,(g+.012)/P);t.latched=false;t.moving=true;hands.physics.movers.add(t);return true}
  const s=o.box.getSize(V()),k=[s.x,s.y,s.z],b=[0,1,2].sort((a,c)=>k[a]-k[c]),ax=[V(1,0,0),V(0,1,0),V(0,0,1)],X=ax[b[2]],Z=ax[b[0]],Y=Z.clone().cross(X),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)).invert(),c=o.box.getCenter(V()).applyQuaternion(q),tall=k[b[1]]
  o.gap=g;hands.release(o);kit.nest(o,t,V(0,.092-min(tall*.45,.012)+tall/2-.008,.0185+g/2).sub(c),q);const freed=o.taken;hands.knock(o.material,'iron',.5,.2,hands.pan(base.getWorldPosition(V())));floor();t.goal=g/P;t.moving=true;hands.physics.movers.add(t);return true}
 t.holds=()=>false;t.emptied2=()=>floor();t.filled2=()=>floor()
}

// ── Drawers of small parts ──────────────────────────────────────────────────
const parts=[
 {name:'nail',tag:12,mat:'iron',n:46,size:.052,make:(m,r)=>{const L=r(.042,.056);m.rod([0,0,0],[L,0,0],.0021,{...iron,c:0x55504c,r2:.0006,steps:6,bevel:.0003}).box(.0016,.0062,.0062,{...iron,c:0x55504c,bevel:.0005,steps:1,at:[0,0,0]})}},
 {name:'screw',tag:13,mat:'brass',n:38,size:.036,make:(m,r)=>{const L=r(.028,.036);m.tube([[0,0,0],[L*.35,0,0],[L,0,0]],t=>(.0023-.0014*max(0,t-.35))*(1+.18*sin(t*70)*(t>.36?1:0)),{...brass,sides:9,n:34}).lathe([[0,0],[.0047,.0],[.0042,.0012],[.0022,.0034]],{...brass,turn:[0,0,-PI/2],steps:16}).box(.0006,.0008,.0088,{c:0x2b1c10,bevel:.0001,steps:1,at:[-.0001,0,0]})}},
 {name:'hinge',tag:14,mat:'brass',n:7,size:.06,make:m=>{for(const s of [-1,1]){m.box(.024,.0022,.052,{...brass,bevel:.0006,at:[s*.0142,0,0]});for(const z of [-.017,0,.017])m.lathe([[.0014,.0012],[.0033,.0012]],{c:0x2b1c10,at:[s*(.0155+(z?0:-.004)),.0001,z],steps:12})}m.rod([0,.0006,-.026],[0,.0006,.026],.0034,{...brass,steps:14});for(const s of [-1,1])m.ball(.004,{...brass,at:[0,.0006,s*.027],steps:12,rows:8})}},
 {name:'button',tag:15,mat:'bone',n:34,size:.02,make:(m,r)=>{const c=[0x8a3b2c,0xe6dcc4,0x31606b,0x2b2623,0xb88a45,0x6a7a4e][Math.floor(r(0,6))],R=r(.0065,.0105);m.lathe([[.0014,.0008],[R*.8,.0003],[R,.0012],[R*.96,.0029],[R*.8,.0032],[R*.68,.0023],[.0014,.0022]],{c,r:.35,steps:22});for(let i=0;i<2;i++)m.lathe([[0,.0024],[.0011,.0024]],{c:0x14100e,at:[(i-.5)*.005,.0001,0],steps:8})}},
 {name:'twine',tag:16,mat:'cloth',n:5,size:.05,make:(m,r)=>{const R=r(.02,.026),c=[0xb99a66,0xd8c9a2,0x8a3b2c][Math.floor(r(0,3))];m.ball(R*.93,{c,kind:CLOTH,r:1,at:[0,R,0]});for(let k=0;k<8;k++){const q=lie(r(0,3),r(0,3),r(0,3)),p=[];for(let i=0;i<20;i++){const a=i/20*TAU;p.push(V(cos(a)*R,r(-.05,.05)*R,sin(a)*R).applyQuaternion(q).add(V(0,R,0)))}m.tube(p,.0016,{c,kind:CLOTH,r:1,sides:5,n:48,closed:true,shade:p=>1+.12*sin(p.x*1500+p.y*900)})}}},
 {name:'dowel',tag:17,mat:'wood',n:30,size:.05,make:(m,r)=>{const L=r(.036,.052),R=r(.0042,.0055);m.lathe([[0,0],[R-.0012,0],[R,.0015],[R,L-.0015],[R-.0012,L],[0,L]],{...beech,turn:[0,0,-PI/2],steps:12,shade:p=>1+.12*sin(Math.atan2(p.y,p.z)*6)})}}
]
function drawers(kit,h,when){
 const {hands,world}=kit,W=.738,H=.159,teal=0x3c6a64
 kit.clear(h,[.76,.236,-1.562,2.262,.748,-1.385,/^B\/(larch|plain|iron)$/])
 const milk=p=>{const e=max(abs(p.x)/(W/2),abs(p.y)/(H/2)),k=sin(p.x*61)*sin(p.y*83+p.x*19)+.4*sin(p.x*210+p.y*170);return e>.965&&k>-.35?[2.2,1.35,.8]:k>1.05?[1.5,1.2,.95]:1+.05*k}
 kit.fix(h,model(m=>{for(const s of [-1,1])for(let j=0;j<3;j++)m.box(W-.02,H-.022,.004,{c:0x120d0a,r:1,bevel:.0005,steps:1,at:[1.512+s*.375,.322+.169*j,-1.5575]})}).mesh('Drawer openings'),h.batch('/larch'))
 for(let k=0;k<6;k++){
  const s=k<3?-1:1,j=k%3,o=parts[k],[tu,tv]=tag(o.tag),r=noise(k*7+5),x=1.512+s*.375,y=.322+.169*j
  const g=kit.stand(h,[x,y,-1.514],0,model(m=>{
   m.box(W,H,.022,{c:teal,kind:WOOD,r:.72,bevel:.0045,shade:milk});m.box(W-.09,H-.056,.007,{c:0x48796f,kind:WOOD,r:.68,bevel:.0032,at:[0,0,.0125],shade:p=>milk({x:p.x*1.13,y:p.y*1.5})})
   m.lathe([[.0075,0],[.0065,.009],[.009,.014],[.0165,.021],[.0175,.028],[.0125,.034],[0,.0355]],{...brass,turn:[PI/2,0,0],at:[-.075,0,.0155],steps:32,shade:p=>1.1})
   m.box(.078,.05,.0024,{...brass,bevel:.0008,at:[.2,0,.0168]}).sheet(1,1,(u,v)=>[.2+(u-.5)*.066,(.5-v)*.04,.0192],{kind:PAGE,r:.9,thick:.0006,uvBox:[tu+.004,tv+.004,.117,tagTall-.004]});for(const q of [-1,1])m.ball(.0024,{...brass,size:[1,1,.5],at:[.2+q*.0355,0,.0182],steps:10,rows:6})
   // Box of thin boards behind, dovetailed at the front.
   const wood={c:0xb98855,kind:WOOD,r:.9};m.box(W-.05,.007,.3,{...wood,bevel:.001,at:[0,-H/2+.017,-.158]});for(const q of [-1,1]){m.box(.01,H-.036,.3,{...wood,bevel:.0015,at:[q*(W/2-.03),-.006,-.158]});for(let i=0;i<3;i++)m.box(.0106,.018,.013,{...wood,c:0x8a5a33,bevel:.0006,steps:1,at:[q*(W/2-.03),-.042+i*.036,-.0155]})}m.box(W-.06,H-.05,.01,{...wood,bevel:.0015,at:[0,-.011,-.303]});m.box(.007,H-.07,.28,{...wood,bevel:.001,at:[.05,-.02,-.158]})
   // The heap itself, tipped into the left half, strays on the right.
   for(let i=0;i<o.n;i++){const stray=i%7===6,a=r(0,6.3),d=sqrt(r(0,1)),px=stray?r(.09,.3):-.14+cos(a)*d*.155,pz=stray?r(-.27,-.05):-.155+sin(a)*d*.1,up=stray?0:(1-d*d)*min(.03,o.n*.0009)*r(.2,1);m.in(at([px,-H/2+.0235+(o.name==='twine'?-.002:.002)+up,pz],[r(-.35,.35)*(up?1:.1),r(0,6.3),r(-.3,.3)*(up?1:.1)]),()=>o.make(m,r))}
  }).mesh('Parts drawer'))
  let heard=0,was=0
  const t=kit.slide('B parts drawer '+(k+1),h,g,{along:V(0,0,1),max:.262,mass:1.1,friction:1.6,material:'wood',size:.4,creak:'wood',creakEvery:.12,when,sounds:{stop:'lath'},knob:{at:[-.075,0,.0425],out:[0,0,1],r:.017,as:'pinch'},
   changed:(v,quiet,vel)=>{if(quiet)return;heard+=abs(v-was);was=v;if(heard>.02&&abs(vel)>.1){heard=0;hands.knock(o.mat,o.mat==='cloth'?'wood':o.mat,min(.4,.1+abs(vel)*.14),.035,hands.pan(g.position),hands.near(g.position))}}})
  t.pushes=.42;t.open=()=>t.value>.09;t.sign=()=>t.open()?'look':null
  // One comes away between finger and thumb.
  t.act=()=>{if(!t.open()){t.goal=t.max;t.moving=true;hands.physics.movers.add(t);return}
   const root=new T.Group(),rr=noise(Math.floor(random()*900));root.add(model(m=>o.make(m,rr)).mesh('A '+o.name));const n=hands.spawn(root,{material:o.mat,mass:.01,small:true,shape:'box',hold:[.07,-.11,-.33],gripTurn:lie(.55,.5,0)});n.part=o.name
   n.root.position.copy(g.localToWorld(V(-.14,.02,-.12)));n.body?.setTranslation(n.root.position,true);hands.knock(o.mat,o.mat,.35,.03);hands.take(n)
   n.sign='throw';n.use=()=>{n.flip=1;hands.knock(o.mat,'cloth',.25,.03)};n.tick=dt=>{if(n.flip>0){n.flip=max(0,n.flip-dt*2.1);if(n.held){n.root.position.y+=.75*n.flip*(1-n.flip);n.root.rotateX(n.flip*19)}}}}
  t.accepts=q=>q.part===o.name&&t.open()?'throw':null;t.accept=q=>{hands.vanish(q);hands.knock(o.mat,o.mat,.4,.03,hands.pan(g.position));return true}
 }
}

// ── The first year's bench ──────────────────────────────────────────────────
function early(kit,h,when){
 const {hands,world}=kit,X=-2.88,all=/^Bshop\/(larch|iron|plain)$/
 kit.clear(h,...Array.from({length:8},(_,j)=>[X-.525+.143*j-.036,1.115,-2.156,X-.525+.143*j+.036,1.86,-2.076,all]),[X-.02,.982,-1.83,X+.35,1.19,-1.68,all],[X-.48,.62,-1.105,X-.12,.96,-1.02,all])
 for(let j=0;j<8;j++){const x=X-.525+.143*j,peg=hands.peg('B chisel slot '+(j+1),h.p(x,1.516,-2.105),{yaw:h.yaw,r:.06,material:'wood',when,takes:t=>t.gouge});gouge(kit,h,j,'B chisel '+(j+1),[x,1.29,-2.105],peg,when,j<5)}
 plane(kit,h,'B old plane',[X+.17,.987,-1.75],PI/2-.1,when);for(let j=0;j<4;j++)shaving(kit,h,'B bench curl '+(j+1),[X-.35+.17*j,.999,-1.62+.08*sin(j*3)],j+9,when)
 // It rests on the edge of its head and the end of its handle.
 mallet(kit,h,'B bench mallet',[X-.3,1.0005,-1.76],undefined,when,lie(0,PI+.5).multiply(lie(PI/2-.157)))
 // The long wooden bar of the leg vise.
 const g=new T.Group();g.name='Leg vise bar';g.position.set(X-.298,.7935,-1.062);h.root.add(g)
 const rod=new T.Group();g.add(rod);rod.add(model(m=>{m.rod([-.19,0,0],[.19,0,0],.0135,{...oak,steps:20});for(const s of [-1,1])m.lathe([[.0135,0],[.019,.004],[.021,.014],[.017,.024],[0,.027]],{...oak,turn:[0,0,-s*PI/2],at:[s*.185,0,0],steps:24})}).mesh('Bar'))
 let slip=0,vs=0
 const t=kit.hinge('B leg vise',h,g,{axis:V(0,0,1),min:-6,max:6,start:.74,mass:1.6,friction:5,wheel:.2,material:'wood',size:.4,creak:'creak',creakEvery:.03,when,knob:[-.125,.125].map(x=>({part:rod,at:[x,0,0],axis:[1,0,0],out:[0,0,1],r:.0135,as:'bar'})),shape:R=>[R.ColliderDesc.cuboid(.2,.03,.03)]})
 world.rules.push(dt=>{if(!h.near||!t.shown||hands.grip?.thing===t)return;const down=-sin(t.value);if(abs(down)<.24&&abs(vs)<.001)return;vs=(vs+down*9.8*dt*(abs(down)>.2?1:0))*.98;slip+=vs*dt;if(abs(slip)>.15){slip=Math.sign(slip)*.15;const p=g.getWorldPosition(V());if(abs(vs)>.2)hands.knock('wood','iron',min(.6,abs(vs)*.4),.25,hands.pan(p),hands.near(p));vs=0}rod.position.x=slip;rod.updateMatrixWorld(true)})
}

// ── A drawing on the wall ───────────────────────────────────────────────────
// Pinned at the top. Every knock and draught leaves it a hair out of true.
function sketch(kit,h){
 const {hands,world}=kit,sheet=h.root.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry'&&abs(o.position.x+1.36)<.01&&abs(o.position.y-2.68)<.01);if(!sheet)return
 const pin=new T.Group();pin.name='Pinned drawing';pin.position.set(-1.36,2.68+.22,-2.326);h.root.add(pin)
 const pins=model(m=>{for(const s of [-1,1])m.lathe([[0,0],[.0075,.0005],[.008,.003],[.004,.006],[0,.0068]],{...brass,turn:[PI/2,0,0],at:[s*.415,-.006,.002],steps:18});m.box(.93,.018,.012,{...oak,bevel:.003,at:[0,.014,-.002]});m.box(.93,.018,.012,{...oak,bevel:.003,at:[0,-.452,-.002]});m.tube([[-.3,.02,0],[0,.075,-.002],[.3,.02,0]],.0014,{c:0xb99a66,kind:CLOTH,r:1,sides:5,n:20})}).mesh('Drawing rails');pin.add(pins)
 sheet.position.set(0,-.22,.001);pin.add(sheet)
 const on=()=>h.built()&&sheet.visible
 const t=kit.hinge('B pinned drawing',h,pin,{axis:V(0,0,1),min:-.085,max:.085,start:.036,mass:.5,friction:.5,material:'paper',size:.5,creak:null,when:on,shape:R=>[R.ColliderDesc.cuboid(.45,.24,.01).setTranslation(0,-.22,0)],bounce:.2})
 // A fingertip under one corner puts it straight, or near enough.
 const right=()=>{t.goal=between(-.0035,.0035);t.latched=false;t.moving=true;hands.physics?.movers.add(t);kit.tell('recipePage',.4,pin.getWorldPosition(V()));hands.knock('wood','stone',.2,.2)}
 t.sign='open';t.act=right;t.tap=()=>{right();return true}
 const seen=pins;world.rules.push(()=>{if(seen.visible!==sheet.visible){seen.visible=sheet.visible;hands.sync()}})
 hands.on('knock',({at:p,speed,thing:o})=>{if(on()&&speed*(o.mass||1)>3&&p.distanceTo(pin.getWorldPosition(V()))<3){t.v+=between(-.12,.12);t.moving=true;hands.physics?.movers.add(t)}})
}
