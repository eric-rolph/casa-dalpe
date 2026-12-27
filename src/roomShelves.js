import * as T from 'three'
import {V,TAU,PLAIN,WOOD,CLOTH,PAPER,CLAY,METAL,PAGE,GLAZE,Model,Sheet,model,at,curve,noise,strip,clamp,lerp} from './roomKit.js'
import {addBook,bookRow} from './roomBooks.js'
import {tag,tagTall} from './roomInk.js'
import {between} from './roomStove.js'
import {breath,tone,heard} from './sound.js'
import {scrape,chime} from './knock.js'

// What the shelves hold: crocks with something in them, books, cheese,
// candles, the row of jugs and the painted cupboard.
const {sin,cos,PI,min,max,abs,random,hypot}=Math,UP=V(0,1,0)
const lie=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),spin=a=>new T.Quaternion().setFromAxisAngle(UP,a)
const brass={c:0xb98a45,kind:METAL,r:.32,m:.42},iron={c:0x3f3a37,kind:METAL,r:.55,m:.3}

// ── Crocks ──────────────────────────────────────────────────────────────────
// grain pours and takes a pinch; pieces come out one at a time.
const stock={
 nuts:{c:0x9b6237,piece:m=>m.lathe([[0,0],[.0055,.0008],[.0074,.005],[.0072,.0095],[.0048,.0135],[0,.0158]],{c:0xa0633a,r:.5,steps:18,shade:p=>p.y<.004?[1.5,1.6,1.6]:1+.16*sin(Math.atan2(p.x,p.z)*11)}),flesh:0xe9d7ae,crack:true},
 apple:{c:0xd2ab74,piece:m=>m.put(new T.TorusGeometry(.0145,.0062,8,26).scale(1,1,.42),{c:0xd9b680,r:.9,turn:[PI/2,0,.1],at:[0,.003,0],shade:p=>hypot(p.x,p.z)>.0188?[.72,.32,.22]:1+.08*sin(Math.atan2(p.x,p.z)*9)}),flesh:0xead2a0},
 chestnut:{c:0x5a2d1b,piece:m=>m.ball(1,{c:0x5e2c18,r:.28,size:[.0135,.0115,.0125],at:[0,.011,0],steps:22,rows:16,shade:p=>p.y<.0045?[2.4,2.7,2.6]:p.y>.0205?[2.2,2.4,2.2]:1+.12*sin(p.x*900)}),flesh:0xe8cf95,roast:true},
 mushroom:{c:0x9a7a55,piece:m=>{m.sheet(14,8,(u,v)=>{const a=(u-.5)*PI*1.1,r=.006+.014*v;return [sin(a)*r,.003+.0035*sin(a*3+v*4)*v,cos(a)*r-.01]},{c:0x9c7b54,kind:PAPER,r:.95,thick:.0022,shade:(p,n,u,v)=>.7+.45*(1-v)})},flesh:0xcdb58a},
 lentils:{c:0x7a5a35,grain:.0022,tone:3400},beans:{c:0xc9a37a,grain:.0052,tone:2100},polenta:{c:0xe0a437,grain:.0011,tone:5200},barley:{c:0xc59a58,grain:.003,tone:3000},
 salt:{c:0xf0ece2,grain:.0009,tone:6200},flour:{c:0xefe5cf,grain:.0006,tone:900,dusty:true},buckwheat:{c:0x4f3d31,grain:.0026,tone:3100},coffee:{c:0x3a2116,grain:.0036,tone:2600}
}
function jar(kit,h,id,where,{R,H,c,kind,when,seed=1,lidKind='wood',level=.74}){
 const {hands,world}=kit,o=stock[kind],mouth=R*.72,neck=H*.9
 const root=kit.stand(h,where,.34*sin(seed*2.7),model(m=>{
  m.lathe([[0,.0025],...curve([[R*.7,0],[R*.76,.004],[R*.9,H*.14],[R,H*.42],[R*.95,H*.68],[R*.78,H*.85],[mouth,neck],[mouth*1.02,H*.95],[mouth*1.1,H*.975],[mouth*1.08,H*.995],[mouth,H]],46)],{c,r:.23,kind:GLAZE,steps:60,glaze:[seed%4+(seed%4?0:4),seed,H]})
  m.lathe(curve([[mouth,H],[mouth*.92,H*.985],[mouth*.9,neck],[R*.72,H*.8],[R*.88,H*.55],[R*.82,H*.16],[0,H*.075]],26),{c,r:.32,steps:44,shade:()=>.62})
  // A pasted label with a drawing, corner lifting.
  const w=.052/R,tall=.05/H,[tu,tv]=tag(labels.indexOf(kind))
  m.sheet(12,6,(u,v)=>{const a=(u-.5)*w,y=.36+tall*(.5-v),r=R*(1-.42*max(0,abs(y-.42)-.02)**1.4)+.0013+.006*max(0,u+v-1.72)*3;return [sin(a)*r,H*y,cos(a)*r]},{kind:PAGE,r:.92,thick:.0005,uvBox:[tu+.003,tv+.003,.119,tagTall]})
 }).mesh('Crock · '+kind)),heap=model(m=>{const r=noise(seed+9),q=mouth*.97,dome=new T.SphereGeometry(1,34,10,0,TAU,0,PI/2);m.put(dome,{c:o.c,r:.95,kind:PLAIN,size:[q,.007,q],shade:p=>.86+.22*sin(p.x*2300)*sin(p.z*2100)})
  if(o.grain>.0019||o.piece)for(let i=0;i<(o.piece?16:70);i++){const a=r(0,6.3),d=Math.sqrt(r(0,1))*q*.86,y=.007*(1-(d/q)**2)
   if(o.piece)m.in(at([cos(a)*d*.8,y-.002,sin(a)*d*.8],[r(-.7,.7),r(0,6),r(-.7,.7)],.92),()=>o.piece(m));else m.ball(1,{c:o.c,r:.6,size:[o.grain,o.grain*.55,o.grain*.8],steps:8,rows:5,at:[cos(a)*d,y,sin(a)*d],turn:[r(-.5,.5),r(0,6),0],shade:p=>r(.8,1.25)})}
 }).mesh('contents')
 heap.userData.trim=true;root.add(heap)
 const box=new T.Box3(V(-R,0,-R),V(R,H,R))
 const t=kit.loose(id,h,root,{material:'ceramic',mass:.5+R*7,shape:'tub',wall:R*.24,box,when,hold:[.17,-.25,-.46],rattle:true,small:true,shade:.78})
 t.level=level;t.kindOf=kind
 const show=()=>{const on=t.level>.03;heap.userData.seen=on;heap.visible=on&&t.drawn!==false;const y=lerp(H*.08,neck*.97,t.level),k=y<H*.8?1.12:1;heap.position.y=y-.006;heap.scale.set(k,1,k)};show()
 // The lid is a thing of its own.
 const lr=mouth*(lidKind==='wood'?1.24:1.16),lid=kit.loose(id+' lid',h,kit.stand(h,[where[0],where[1]+H,where[2]],0,model(m=>{
  if(lidKind==='wood'){
   m.lathe([[0,0],[lr-.004,0],[lr,.003],[lr,.0125],[lr-.004,.0155],[lr*.3,.0165],[0,.0165]],{c:0xb47c48,kind:WOOD,r:.72,steps:44,shade:p=>p.y>.012?1-.12*Math.exp(-((hypot(p.x,p.z)-lr*.7)**2)/.00004):.86}).lathe([[0,-.013],[mouth*.86,-.013],[mouth*.885,-.0105],[mouth*.89,0],[0,0]],{c:0xb98d5e,kind:BARKY,r:1,steps:36,shade:p=>.86+.2*sin(p.y*900+Math.atan2(p.x,p.z)*13)})
   m.lathe([[.0075,.0155],[.0095,.019],[.0082,.026],[.0135,.032],[.0155,.039],[.011,.045],[0,.0465]],{c:0x7b4c29,kind:WOOD,r:.5,steps:26})
  }else m.lathe([[mouth*.86,-.01],[mouth*.89,0],[lr,.0015],[lr+.001,.006],[lr*.86,.013],[lr*.4,.019],[.011,.0205],[.0095,.026],[.0145,.032],[.0125,.039],[0,.041]],{c,r:.24,steps:48,shade:p=>1+.07*sin(p.y*600)}).lathe([[0,-.004],[mouth*.86,-.0095]],{c:0xb08a62,kind:CLAY,r:.95,steps:36})
 }).mesh('Lid')),{material:lidKind==='wood'?'wood':'ceramic',mass:.12,shape:'can',when,hold:[.17,-.19,-.4],grip:'knob',gripAt:[0,lidKind==='wood'?.038:.033,0],gripAxis:[0,1,0],box:new T.Box3(V(-lr,0,-lr),V(lr,.046,lr)),small:true,shade:.6})
 lid.lid=true;lid.fits=mouth;lid.startNest=[id,0,H*.9985,0,0,0,0,1]
 const lidded=()=>kit.things.some(o=>o.lid&&o.nest?.on===t)
 t.holds=o=>o.lid?!lidded()&&abs(o.fits-mouth)<.012:false
 t.accepts=o=>o.lid&&t.holds(o)?'fold':o.kindOf&&stock[o.kindOf]&&o.level>.03&&!lidded()&&(o.kindOf===t.kindOf||t.level<.03)?'pour':null
 t.accept=o=>{if(o.lid){kit.fit(o,t,V(0,H*.9985,0),spin(random()*6),lidKind==='wood'?'wood':'ceramic');return true}
  if(o.kindOf){tip(o,t);return true}}
 t.sign=()=>t.held?t.level>.03&&!lidded()?'pour':'shake':lidded()?'ring':t.level>.03?o.piece?'open':'dip':'ring'
 // Closed it rings by its size and by how full it is. Open, it gives.
 const f0=lerp(980,520,clamp((R-.06)/.06,0,1))
 t.ring=(v=1)=>chime(f0*(1-.22*t.level)*(lidded()?.93:1),.42*v,'glass',hands.pan(root.position),hands.near(root.position))
 t.act=()=>{
  if(lidded()||t.level<.03)return t.ring()
  if(o.piece){t.level=max(0,t.level-.045);show();hands.store(t);kit.tell('sprinkle',.35,root.position);const n=piece(kit,h,kind);n.root.position.copy(root.position).y+=H+.05;n.body?.setTranslation(n.root.position,true);hands.take(n)}
  else{breath(o.tone,.1*hands.near(root.position),.2,0,.8,hands.pan(root.position));kit.tell('sprinkle',.5,root.position);world.emit(o.dusty?'dust':'crumb',{at:root.position.clone().addScaledVector(UP,H+.02),n:o.dusty?6:9,dir:UP,speed:.5,spread:.35,color:o.c,size:o.dusty?1:.35+o.grain*70,floor:root.position.y+H*.8});t.pinch=1}
 }
 function tip(from,into){from.tipping=1;from.into=into;scrape('ceramic',.2,.3)}
 t.use=hit=>{if(lidded()||t.level<.03){hands.knock('ceramic',o.piece?'wood':'paper',.25,.15);t.shook=1;return}tip(t,null)}
 t.tick=dt=>{
  if(t.shook>0){t.shook=max(0,t.shook-dt*3);if(t.held)root.position.y+=.012*sin(t.shook*22)}
  if(!(t.tipping>0))return
  t.tipping=max(0,t.tipping-dt*.85);if(!t.held)return t.tipping=0
  const k=sin(min(1,(1-t.tipping)*1.6)*PI);root.quaternion.multiply(lie(-1.75*max(0,k),0,0));root.updateMatrixWorld(true)
  if(k<.55||t.level<=.03)return
  const lip=root.localToWorld(V(0,H,-mouth)),into=t.into,floor=into?into.root.position.y+.1:hands.cast(lip,V(0,-1,0),3,{skip:t});const n=dt*.22
  t.level=max(0,t.level-n);show();hands.store(t)
  if((t.beat=(t.beat||0)-dt)<0){t.beat=.045
   world.emit(o.dusty?'dust':'crumb',{at:lip,n:o.dusty?2:4,dir:V(0,-1,0),speed:.35,spread:.12,color:o.c,size:o.piece?1.3:.35+o.grain*70,floor:into?floor:floor?.point.y})
   breath(o.tone*between(.9,1.1),.06*hands.near(lip),.06,0,.9,hands.pan(lip));if(random()<.25)heard('sprinkle')
   if(into)into.level=min(1,into.level+n*3),into.kindOf=kind,into.reheap?.()
   else if(floor&&random()<.4)world.mark('flour',floor.point,floor.normal,between(.03,.07),o.c)
   if(floor?.thing?.vessel?.level>.03)floor.thing.vessel.wave=.5
  }
 }
 t.reheap=show
 t.keep=()=>Math.round(t.level*100)/100;t.restore=k=>{t.level=k??level;show()}
 t.dawn=()=>{if(t.level<level){t.level=min(level,t.level+.2);show();hands.store(t)}}
 t.knocked=v=>{if(v>1)t.ring(min(1,v*.2))}
 return t
}
const BARKY=CLAY
const labels=['nuts','apple','chestnut','mushroom','lentils','beans','polenta','barley','salt','flour','buckwheat','coffee']
function piece(kit,h,kind){
 const {hands,world}=kit,o=stock[kind],root=new T.Group();root.add(model(o.piece).mesh('A '+kind))
 const n=hands.spawn(root,{material:o.crack?'wood':'fruit',mass:.012,shape:'ball',small:true,hold:[.06,-.09,-.25]})
 world.food(n,{bites:1,flesh:o.flesh,sound:'crust'});const eat=n.use
 n.use=()=>{if(o.crack)hands.knock('wood','wood',.7,.03),setTimeout(eat,140);else eat()}
 n.burns={flare:.25,smoke:0xb9a88c,sound:'fire'};n.herb=kind
 // Chestnuts left on the hot plate open with a snap.
 if(o.roast)n.tick=dt=>{if(n.held||n.split)return;const on=kit.fireAt(root.position);if(!on)return;n.hot=(n.hot||0)+dt*on.v;if(n.hot>9){n.split=true;hands.knock('wood','bone',.9,.05,hands.pan(root.position),hands.near(root.position));world.emit('steam',{at:root.position,n:4,dir:UP,speed:.4});root.children[0].scale.set(1.12,1,1.12);n.body?.applyImpulse({x:between(-.006,.006),y:.018,z:between(-.006,.006)},true)}}
 return n
}

export function shelves(kit){
 const {homes,hands,world,s}=kit
 for(const h of [homes.A,homes.B]){
  const A=h.id==='A',four=()=>h.home(4)
  kit.clear(h,[1.06,1.6,-2.36,2.76,1.905,-2.03,/home/])
  const kinds=A?['nuts','lentils','apple','salt','barley']:['beans','chestnut','buckwheat','mushroom','coffee'],glaze=A?[0x557871,0xa9603d,0x46587a,0xb08a4a,0x5f7f66]:[0xa85940,0x3b7270,0xb4803f,0x4b678c,0x96543a]
  kinds.forEach((kind,i)=>{const R=A?[.098,.106,.108,.114,.1][i]:[.108,.106,.09,.112,.082][i];jar(kit,h,h.id+' crock '+(i+1),[1.209+i*.348,1.6025,-2.189],{R,H:R*2.05,c:glaze[i],kind,when:four,seed:i*2+h.n*3+1,lidKind:i%2?'glazed':'wood'})})
  if(A){
   kit.clear(h,[1.14,2.135,-2.31,1.62,2.52,-2.05,/home/],[1.94,2.135,-2.27,2.16,2.45,-2.05,/home/])
   const row=bookRow(kit,h,'A shelf slot',1.16,2.1425,-2.075,.074,3,four)
   ;[[0x7d3527,.29],[0x4b443a,.255],[0x6d6748,.31],[0x2f4a55,.27],[0x7a4a2a,.24]].forEach(([c,H],j)=>addBook(kit,h,'A shelf book '+(j+1),{at:j<3?[1.2+j*.07,2.15,-2.15]:[1.655,2.1425+(j-3)*.0765,-2.172],turn:j<3?0:PI/2+[.08,-.13][j-3],w:.19+.012*(j%3),tall:H,d:.055+.007*((j*3)%4),cover:c,label:j%2===1,peg:j<3?row[j]:undefined,when:four}))
   candle(kit,h,'A shelf candle',[2.053,2.1425,-2.161],four)
  }
  jugs(kit,h)
 }
 pantry(kit,homes.A);cupboard(kit,homes.A)
}

// The old pantry boards of the established camp.
function pantry(kit,h){
 const {s}=kit,here=()=>h.built()&&!s.farm
 kit.clear(h,[-2.26,1.3105,-2.33,-.9,1.7,-1.98,/oldPantry/],[-2.23,1.9385,-2.34,-1.52,2.3,-2.06,/oldPantry/],[-1.4,1.9385,-2.35,-.88,2.26,-2,/oldPantry/])
 ;[['flour',0xa5673f,.118],['polenta',0x6d5e48,.125],['chestnut',0x50623f,.108],['beans',0x9a5a49,.116]].forEach(([kind,c,R],i)=>jar(kit,h,'A pantry crock '+(i+1),[-2.095+i*.341,1.3145,-2.164],{R,H:R*2.1,c,kind,when:here,seed:i*3+20,lidKind:i%2?'wood':'glazed'}))
 const row=bookRow(kit,h,'A pantry slot',-2.177,1.9435,-2.088,.0855,9,here)
 ;[0x7d3e2a,0x443a31,0x555a3b,0x334742,0x7d3e2a,0x6a5433,0x334742,0x4d3340].forEach((c,j)=>addBook(kit,h,'A pantry book '+(j+1),{at:[-2.1+j*.08,1.96,-2.12],w:.18+.014*(j%2),tall:.21+.012*((j*5)%8),d:.05+.006*((j*2)%5),cover:c,label:j%3===0,cloth:j%3===1,peg:row[j],when:here}))
 toma(kit,h,[-1.232,1.9435,-2.172],here)
 candle(kit,h,'A pantry candle',[-.979,1.9435,-2.179],here)
}

// ── Toma ────────────────────────────────────────────────────────────────────
// A mountain wheel, pale inside, grey and rust outside. Slices come away.
function toma(kit,h,where,when){
 const {hands,world}=kit,R=.146,H=.092,N=9,root=new T.Group(),parts=[]
 const rind=p=>p.y>.01&&p.y<H-.004?[.78,.7,.6]:[1.05,1,.92]
 const wedge=(m,a0,a1)=>{
  const out=curve([[R-.012,0],[R-.002,.008],[R+.002,H*.5],[R-.003,H-.009],[R-.013,H]],10)
  m.lathe([[0,0],...out,[0,H]],{c:0xa88a62,r:.92,kind:CLAY,steps:12,from:a0,arc:a1-a0,shade:rind})
  for(const [a,s] of [[a0,-1],[a1,1]]){
   const S=new T.Shape();S.moveTo(0,.0012);S.lineTo(R-.0135,.0012);S.quadraticCurveTo(R-.002,H*.5,R-.0135,H-.0012);S.lineTo(0,H-.0012);S.closePath()
   m.put(new T.ShapeGeometry(S,10),{c:0xe9cd88,r:.6,turn:[0,a-PI/2,0],shade:p=>{const d=hypot(p.x,p.z),e=min(p.y,H-p.y,R-d);return hole(d,p.y,a)?.68:e<.007?[.86,.74,.58]:1+.05*sin(d*300+p.y*200)}})
   m.put(new T.ShapeGeometry(S,10).scale(1,1,-1),{c:0xe9cd88,r:.6,turn:[0,a-PI/2,0],at:[0,0,0]})
   // Small uneven eyes, and a yellower band under the rind.
   const e=noise(a*100+7);m.in(at([0,0,0],[0,a-PI/2,0]),()=>{for(let i=0;i<13;i++){const w=e(.0008,.0032);m.ball(1,{c:0xb8964e,r:.8,size:[w*e(1,1.7),w,.0004],steps:10,rows:6,at:[e(.02,R-.03),e(.014,H-.014),0],turn:[0,0,e(-.5,.5)]})}m.box(.0055,H*.8,.0005,{c:0xd3a95c,r:.7,bevel:.0002,steps:1,at:[R-.0125,H/2,0]})})
  }
 }
 const hole=(d,y,a)=>sin(d*230+a*9)*sin(y*260+a*5)>.86
 const board=model(m=>{m.lathe([[0,0],[.158,0],[.163,.004],[.163,.013],[.158,.017],[0,.017]],{c:0xa87647,kind:WOOD,r:.8,steps:52})
  for(let i=0;i<26;i++){const r=noise(i+80);m.box(r(.002,.006),.0016,r(.002,.005),{c:0xe2c98c,r:.9,bevel:.0004,steps:1,at:[sin(1+r(-1.2,1.2))*r(.03,.155),.0176,cos(1+r(-1.2,1.2))*r(.03,.155)],turn:[0,r(0,6),0]})}}).mesh('Cheese board')
 root.add(board)
 for(let i=0;i<N;i++){const o=model(m=>wedge(m,i*TAU/N+.001,(i+1)*TAU/N-.001)).mesh('Toma');o.position.y=.017;root.add(o);parts.push(o)}
 const g=kit.stand(h,where,.4,...root.children.slice()),t=kit.loose('A toma',h,g,{material:'wood',mass:3.2,shape:'can',when,hold:[.04,-.34,-.58],box:new T.Box3(V(-.163,0,-.163),V(.163,.109,.163))})
 t.left=N-1;const show=()=>parts.forEach((o,i)=>{o.userData.seen=i<t.left;o.visible=o.userData.seen&&t.drawn!==false});show()
 t.sign=()=>t.left?'eat':null;t.accepts=o=>o.blade&&t.left?'eat':null;t.accept=()=>cut()
 const cut=()=>{if(!t.left)return false
  t.left--;show();hands.store(t);kit.tell('dough',.5,g.position);breath(900,.07,.18,0,.8)
  const r=new T.Group(),slice=model(m=>m.in(at([0,0,0],[0,-PI/N,0]),()=>m.in(at([0,0,0]),()=>wedge(m,0,TAU/N)))).mesh('Slice of toma');slice.rotation.y=-PI/2;slice.position.set(R*.62,0,0);r.add(slice)
  const n=hands.spawn(r,{material:'bread',mass:.2,shape:'box',hold:[.12,-.17,-.38],gripTurn:lie(.5,3.6,0)});world.food(n,{bites:4,flesh:0xecd294,radius:.044});n.cheese=true
  // Held to the fire it blisters and starts to run.
  n.tick=dt=>{const k=world.heat(n.root.position);if(k>.45){n.melt=min(1,(n.melt||0)+dt*.12*k);slice.scale.set(1+.1*n.melt,1-.22*n.melt,1+.12*n.melt);if(random()<dt*2.5*n.melt){world.emit('drop',{at:n.root.position,n:1,color:0xe9b758,speed:.02,spread:.1});if(random()<.3)breath(4800,.05*hands.near(n.root.position),.12)}}}
  n.root.position.copy(g.position).y+=.14;n.body?.setTranslation(n.root.position,true);hands.take(n);return true}
 t.act=cut;t.keep=()=>t.left;t.restore=k=>{t.left=k??N-1;show()};t.dawn=d=>{if(t.left<N-1){t.left=N-1;show();hands.store(t)}}
 return t
}

// ── Candles ─────────────────────────────────────────────────────────────────
export function candle(kit,h,id,where,when,{lit=false}={}){
 const {hands,world}=kit,H=.17,wax=model(m=>{
  const r=noise(id.length+7);m.lathe([[.0165,0],[.0172,.004],[.0163,H*.5],[.0158,H-.004],[.0146,H],[.0118,H-.0015],[.006,H-.0045],[0,H-.005]],{c:0xe6d6ae,r:.42,steps:30,glow:.015,shade:p=>1+.05*sin(p.y*90+p.x*200)})
  for(let i=0;i<5;i++){const a=r(0,6.3),y=r(.35,.95),L=r(.03,.09);m.tube([[sin(a)*.0158,H-.002,cos(a)*.0158],[sin(a)*.0168,H-L*.5,cos(a)*.0168],[sin(a)*.0172,H-L,cos(a)*.0172]],t=>.0018+.0016*t,{c:0xeadcb8,r:.4,glow:.015,sides:8,n:12})}
  m.tube([[0,H-.006,0],[.0004,H+.004,0],[.0015,H+.0095,.001]],.0011,{c:0x241a14,kind:CLOTH,r:1,sides:6,n:8})
 }).mesh('Wax')
 const g=kit.stand(h,where,1.1,model(m=>{
  m.lathe([[0,0],[.064,0],[.071,.003],[.077,.0125],[.0785,.0145],[.0755,.0145],[.068,.0055],[.022,.004],[.0205,.007],[.0205,.027],[.0235,.029],[.022,.031],[.0178,.029],[.0176,.008],[0,.007]],{...brass,steps:52,shade:p=>1-.18*clamp((.006-p.y)*160,0,1)})
  m.tube([[.0735,.0135,0],[.092,.026,0],[.103,.018,0],[.098,.004,0],[.078,.009,0]],.0034,{...brass,sides:10,n:30,flat:.6});m.lathe([[0,0],[.011,.0004],[.0115,.0016],[0,.0024]],{...brass,at:[.088,.0268,0],steps:20})
  m.ball(1,{c:0xe6d6ae,r:.5,size:[.02,.0025,.013],at:[-.03,.0062,.02],steps:14,rows:8})
 }).mesh('Chamberstick'),wax)
 wax.position.y=.0085
 const t=kit.loose(id,h,g,{material:'brass',mass:.38,shape:'can',when,hold:[.15,-.2,-.42],grip:'edge',gripAxis:[0,1,0],face:-.64,box:new T.Box3(V(-.078,0,-.078),V(.104,.19,.078)),small:true})
 const f=t.flame=world.flame(g,{at:V(0,.0085+H+.014,0),size:.042,light:1.35,range:3.1,lit,onChange:()=>hands.store(t)})
 t.sign=()=>f.lit?'snuff':'light';t.act=t.use=()=>{if(f.lit)breath(700,.14,.16,0,.6);else kit.tell('pencil',.4,g.position);f.set(!f.lit)}
 t.accepts=o=>o.flame&&o.flame.lit!==f.lit?'light':null;t.accept=o=>{f.lit?o.flame.set(true):f.set(true);return true}
 t.left=1;const size=()=>{wax.scale.y=lerp(.16,1,t.left);f.at.y=.0085+H*wax.scale.y+.014};size()
 t.tick=dt=>{if(!f.lit)return;t.left=max(0,t.left-dt/2400);if((t.beat=(t.beat||0)-dt)<0){t.beat=.6;size();if(t.held&&random()<.12)world.emit('drop',{at:g.localToWorld(V(.02,.02,0)),n:1,color:0xeadcb8,speed:.02,spread:.05})}if(!t.left)f.set(false)}
 t.keep=()=>[f.lit?1:0,Math.round(t.left*100)/100];t.restore=k=>{f.set(k?!!k[0]:lit,true);t.left=k?.[1]??1;size()};t.dawn=()=>{if(t.left<.25){t.left=1;size();hands.store(t)}}
 t.freed=()=>{}
 return t
}

// ── Jugs in a row ───────────────────────────────────────────────────────────
function jugs(kit,h){
 const {hands,world}=kit,A=h.id==='A',six=()=>h.home(6)
 kit.clear(h,[-3.5,.6345,-.1,-2.95,1.02,1.5,/home/])
 const set=A?[[.112,.272,0x3f5f58,'water',.8],[.092,.235,0xa86a3e,'milk',.62],[.1,.25,0xd6c59d,'water',0],[.076,.196,0x44557a,'wine',.5]]:[[.13,.29,0x9b523a,'water',.75],[.108,.262,0x3b6d6b,'milk',.55],[.082,.24,0xcdbb92,'water',0],[.118,.21,0x4b678c,'water',.4]]
 set.forEach(([R,H,c,kind,level],j)=>{
  const z=(A?[.149,.518,.887,1.256]:[.149,.518,.887,1.256])[j],seed=j*5+h.n*3+2
  const g=kit.stand(h,[-3.21,.6362,z],PI/2+[.3,-.5,.9,-.2][j],model(m=>{
   // Pinch the rim into a pouring lip toward -z.
   const body=(profile,o)=>{const G=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64),p=G.attributes.position
    for(let i=0;i<p.count;i++){const y=p.getY(i),k=T.MathUtils.smoothstep(y,H*.8,H);if(!k)continue;const x=p.getX(i),zz=p.getZ(i),a=Math.atan2(x,-zz),lip=Math.exp(-((a/.42)**2)),s=1+k*(.42*lip-.1*Math.exp(-(((abs(a)-.85)/.35)**2)));p.setXYZ(i,x*s*(1-.12*lip*k),y+k*lip*.014,zz*s)}
    G.computeVertexNormals();m.put(G,o)}
   body(curve([[R*.68,0],[R*.74,.004],[R*.94,H*.2],[R,H*.4],[R*.84,H*.66],[R*.56,H*.84],[R*.54,H*.9],[R*.62,H*.985],[R*.63,H]],48),{c,r:.22,kind:GLAZE,glaze:[[2,1,3,4][(j+h.n)%4],seed,H]})
   body(curve([[R*.63,H],[R*.6,H*1.004],[R*.57,H*.985],[R*.5,H*.88],[R*.8,H*.62],[R*.93,H*.38],[R*.85,H*.12],[0,H*.055]],30),{c,r:.3,shade:q=>q.y>H*.97?.8:.62});m.lathe([[0,.003],[R*.68,0]],{c:0xa9805a,kind:CLAY,r:.95})
   m.tube([[0,H*.86,R*.52],[0,H*.95,R*.98],[0,H*.82,R*1.32],[0,H*.58,R*1.3],[0,H*.44,R*.99]],u=>.0125-.0035*u,{c,r:.24,flat:.62,sides:16,n:40,shade:q=>1+.12*sin(q.x*700)}).ball(1,{c,r:.24,size:[.013,.0085,.0055],at:[0,H*.432,R*1.0],steps:14,rows:10})
  }).mesh('Jug'))
  const t=kit.loose(h.id+' jug '+(j+1),h,g,{material:'ceramic',mass:.7+R*6,shape:'tub',wall:R*.3,when:six,hold:[.2,-.32,-.5],box:new T.Box3(V(-R,0,-R),V(R,H,R)),rattle:true,pourTilt:1.2,shade:.8})
  world.vessel(t,{radius:R*.58,floor:H*.12,rim:H*.9,level,liquid:kind,spout:R*.85});t.vessel.taper=1.35;t.vessel.tip=[0,H*1.012,-R*.9]
  const f0=lerp(760,360,clamp((R-.07)/.06,0,1)),hz=()=>f0*(1-.36*t.vessel.level)
  t.ring=(v=1)=>{const p=g.position;chime(hz(),.5*v,'glass',hands.pan(p),hands.near(p));if(t.vessel.level>.03)t.vessel.wave=max(t.vessel.wave,.35)}
  t.sign=()=>t.held?t.vessel.level>.03?'pour':'blow':'ring'
  t.act=()=>t.ring()
  // Empty ones hoot when blown across.
  t.use=()=>{if(t.vessel.level>.03){t.pouring=true;return}const f=f0*.42;tone(f,.12,.7,0,f*.985,0,.08);tone(f*2.02,.02,.6,0,f*2,0,.1);breath(f*3.2,.05,.7,0,2.2)}
  t.accepts=o=>o.stick||o.flower||o.herb&&o.stem?'dip':o.tool?'ring':null
  t.accept=o=>{if(o.tool&&!o.stick){t.ring(1.2);return true}
   const a=random()*6.3,d=V(cos(a)*.24,1,sin(a)*.24).normalize(),L=o.box.max.y-o.box.min.y,q=new T.Quaternion().setFromUnitVectors(UP,d).multiply(o.upright&&!o.stem?lie(PI,0,0):new T.Quaternion());kit.fit(o,t,d.clone().multiplyScalar(o.stem?H*.95:max(H*1.05,L*.98)).add(V(0,o.stem?0:.02,0)),q,t.vessel.level>.05?'water':'ceramic');return true}
  t.holds=()=>false
  t.knocked=v=>{if(v>.9)t.ring(min(1,v*.22))}
 })
}

// ── The painted cupboard of the first year ──────────────────────────────────
function cupboard(kit,h){
 const {hands,world,s}=kit,open=()=>h.built()&&s.farm?.herbs>=3
 for(const side of [-1,1]){
  const W=.545,H=.64,g=kit.stand(h,[-1.66+side*.548,1.457,-2.285+.205],0,model(m=>m.in(at([side*-W/2,H/2,0]),()=>{
   const blue={c:0x4d6f6a,kind:WOOD,r:.68},worn=p=>{const e=max(abs(p.x)/(W/2),abs(p.y)/(H/2)),k=sin(p.x*90)*sin(p.y*70+p.x*30);return e>.95&&k>-.1?[1.7,1.35,.95]:1+.06*k}
   for(const x of [-1,1])m.box(.062,H,.021,{...blue,at:[x*(W/2-.031),0,0],shade:worn});for(const y of [-1,1])m.box(W-.124,.062,.021,{...blue,at:[0,y*(H/2-.031),0],shade:worn});m.box(W-.124,.04,.021,{...blue,at:[0,-.06,0]})
   m.box(W-.11,H*.36,.009,{c:0xc8b68a,kind:WOOD,r:.75,at:[0,-H/2+.062+H*.15,0]})
   // An open lattice above, a painted edelweiss below.
   for(let i=-3;i<=3;i++)m.rod([i*.06-.09,-.045,0],[i*.06+.09,H/2-.055,0],.0032,{...blue,steps:8}).rod([i*.06+.09,-.045,.004],[i*.06-.09,H/2-.055,.004],.0032,{...blue,steps:8})
   for(let i=0;i<9;i++){const a=i*TAU/9;m.ball(1,{c:0xf0e8d2,r:.8,size:[.0085,.026,.0018],turn:[0,0,-a],at:[sin(a)*.026,-H/2+.15+cos(a)*.026,.0052],steps:12,rows:8})}
   m.ball(.0085,{c:0xc99432,r:.8,size:[1,1,.4],at:[0,-H/2+.15,.0065],steps:14,rows:8});for(const x of [-1,1])m.tube([[x*.02,-H/2+.085,.0052],[x*.075,-H/2+.1,.0052],[x*.13,-H/2+.075,.0052]],t=>.0035*sin(t*PI)+.0006,{c:0x54704a,r:.8,flat:.35,n:14})
   m.lathe([[0,0],[.007,0],[.0055,.01],[.0115,.017],[.0105,.024],[0,.027]],{...brass,turn:[PI/2,0,0],at:[side*-(W/2-.03),-.03,.0105],steps:22})
   for(const y of [-1,1])m.rod([side*W/2,y*(H/2-.1)-.022,-.002],[side*W/2,y*(H/2-.1)+.022,-.002],.0062,brass)
  })).mesh('Cupboard door'))
  kit.hinge('A cupboard door '+(side<0?'left':'right'),h,g,{min:side<0?-2.3:0,max:side<0?0:2.3,start:side*(side<0?1.95:1.2),mass:1.1,friction:1.4,material:'wood',size:.5,latchAt:0,latchPull:.05,creak:'wood',when:open,sounds:{latch:'wood'},wind:false,knob:{at:[side*-(W-.03),H/2-.03,.03],out:[0,0,1],r:.011,as:'pinch'}})
 }
 // Jars are built with the cupboard on the day it is hung, so they are taken
 // over then. The lettered band of each stays as it was fired.
 let done=false
 const names=['lavender','sage','thyme','juniper','oregano','mint'],hues=[0x6f456b,0x33675c,0xaf6534,0x32476d,0x8e482d,0x417768],dry=[0x7d6a92,0x8c9774,0x7b7f4a,0x3a3a55,0x6f7440,0x5f7c4a]
 const jars=names.map((name,j)=>{
  const x=(j-2.5)*.168,H=.175+.014*cos(j*2.4),g=kit.stand(h,[-1.66+x,1.4195,-2.285+.067],0,model(m=>{
   m.lathe([[0,0],[.056,0],[.0665,.013],[.068,.02],[.068,H-.033],[.0655,H-.024],[.059,H-.017],[.046,H-.009],[.0475,H-.002],[.046,H],[.041,H-.001],[.04,H-.012],[.062,H-.036],[.06,.016],[0,.012]],{c:hues[j],r:.24,steps:52,shade:p=>1+.05*sin(p.y*260+j)}).ring(.0615,.0018,{...brass,sides:8,steps:48,turn:[PI/2,0,0],at:[0,.0095,0]})
   m.lathe([[0,H-.05],[.055,H-.052]],{c:dry[j],kind:CLAY,r:1,steps:30})
  }).mesh('Spice jar')),t=kit.loose('A '+name+' jar',h,g,{material:'ceramic',mass:.42,shape:'tub',wall:.006,when:()=>open()&&done,hold:[.15,-.21,-.4],box:new T.Box3(V(-.068,0,-.068),V(.068,H,.068)),small:true,rattle:true,shade:.7})
  const cork=kit.loose('A '+name+' cork',h,kit.stand(h,[-1.66+x,1.4195+H,-2.2],0,model(m=>m.lathe([[0,-.014],[.036,-.014],[.0395,0],[.044,.0015],[.0465,.004],[.0465,.024],[.0435,.028],[0,.0285]],{c:0xb98a56,kind:WOOD,r:.9,steps:34,shade:p=>.9+.16*sin(p.y*700+p.x*500)}).ball(.0145,{...brass,at:[0,.0345,0],steps:18,rows:12})).mesh('Cork')),{material:'wood',mass:.04,shape:'can',when:()=>open()&&done,hold:[.14,-.16,-.35],box:new T.Box3(V(-.0465,0,-.0465),V(.0465,.048,.0465)),small:true})
  cork.lid=true;cork.fits=.0395;cork.startNest=[t.id,0,H,0,0,0,0,1]
  const shut=()=>kit.things.some(o=>o.lid&&o.nest?.on===t)
  t.holds=o=>o.lid&&!shut()&&abs(o.fits-.0395)<.002;t.accepts=o=>o.lid&&t.holds(o)?'fold':null;t.accept=o=>{kit.fit(o,t,V(0,H,0),spin(random()*6),'wood');return true}
  t.herb=null;t.sign=()=>shut()?'shake':'throw'
  // Open, it seasons whatever stands on the hob. Everything else gets a sneeze.
  t.use=t.act=()=>{if(shut()){hands.knock('ceramic','paper',.3,.1,hands.pan(g.position));return}
   const p=g.localToWorld(V(0,H,-.03)),f=hands.cast(p,V(0,-1,0),2.4,{skip:t});world.emit('leaf',{at:p,n:9,dir:V(0,-.6,0),speed:.35,spread:.5,color:dry[j],size:.35,floor:f?.point.y});kit.tell('sprinkle',.6,p)
   const pot=f?.thing||hands.hover?.thing;if(pot?.accepts&&pot.season)pot.season(name)}
  return {t,x,H,j}
 })
 world.rules.push(()=>{
  if(done||!open())return
  const group=h.root.getObjectByName('Painted spice cupboard');if(!group?.children.length)return
  done=true
  const band=group.children.find(o=>o.material?.map&&o.material.map.image?.width===1536)
  group.updateMatrixWorld(true)
  if(band)for(const {t,x} of jars){const g=band.geometry,p=g.attributes.position,uv=g.attributes.uv,P=[],N=[],U=[],nor=g.attributes.normal
   for(let i=0;i<p.count;i+=3)if([0,1,2].every(k=>abs(p.getX(i+k)-x)<.072))for(let k=0;k<3;k++){P.push((p.getX(i+k)-x)*1.004,p.getY(i+k)-1.42,(p.getZ(i+k)-.067)*1.004);N.push(nor.getX(i+k),nor.getY(i+k),nor.getZ(i+k));U.push(uv.getX(i+k),uv.getY(i+k))}
   const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('normal',new T.Float32BufferAttribute(N,3));b.setAttribute('uv',new T.Float32BufferAttribute(U,2));b.setAttribute('color',new T.Float32BufferAttribute(P.map(()=>1),3))
   const o=new T.Mesh(b,band.material);o.name='label';o.userData.trim=true;o.receiveShadow=true;t.root.add(o);t.skin=null}
  const boxes=jars.map(({x,H})=>[x-.0735,1.4195,-.01,x+.0735,1.42+H+.05,.141])
  for(const o of group.children)if(o.isMesh&&!o.geometry.index)fold(o,boxes)
  hands.sync()
 })
}
function fold(mesh,boxes){
 const g=mesh.geometry,a=g.attributes.position.array;let any=false
 for(let t=0;t<a.length;t+=9)if(boxes.some(b=>[0,3,6].every(i=>a[t+i]>=b[0]&&a[t+i]<=b[3]&&a[t+i+1]>=b[1]&&a[t+i+1]<=b[4]&&a[t+i+2]>=b[2]&&a[t+i+2]<=b[5]))){any=true;for(let i=3;i<9;i++)a[t+i]=a[t+i%3]}
 if(any)g.attributes.position.needsUpdate=true
}
