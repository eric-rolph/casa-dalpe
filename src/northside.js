import * as T from 'three'
import {knock,scrape} from './knock.js'
import {tone,breath} from './sound.js'
import {cabins,coords,ground} from './world.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,dice,maker,stuff,daylight,patches,seating,beds,tight,cargo} from './yardKit.js'

// The north side of the two cabins, on the way from one door to the other: a
// bench that looks over the fence, the stones and ferns where the roof drips,
// what came off the old roof, a wash line, salt for the deer and split larch.
const {sin,cos,abs,min,max,hypot,random}=Math,PI=Math.PI,[A,B]=cabins
const E=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a))
export function northside({game,state:s,hands,world,sound}){
 const {scene}=game,pan=p=>hands.pan(p),near=p=>hands.near(p),make=n=>maker(game,n)
 const tmp=V(),tmp2=V(),at=V(),way=V(),q=new T.Quaternion(),q2=new T.Quaternion(),M=new T.Matrix4(),tint=new T.Color(),air={x:0,z:0,power:0}
 // Nothing is here before somebody lives here. What needs a house waits for its roof.
 const roof=id=>()=>!s.farm||(s.farm.base?.[id]||0)>=8,home=roof('A'),barn=roof('B')
 const camped=()=>!s.farm||s.farm.cargo>=3,lived=()=>camped()&&(!s.farm||s.farm.heat>=1)
 // Docks and tall grass that like the foot of things keep clear of these.
 world.open=[[2.5,-7.1,.8],[3.5,-7.32,.8],[-2.66,-4.56,.6],[-2.2,-4.9,.6],[-11.36,-4.6,1.0],[-7.15,-10.22,.34]]
 const bed=beds(hands),seat=seating(game,hands),light=daylight(game),drawn=[],stay=[],marks=[]

 // Frames: X runs to the right for somebody facing the wall, Z comes out of it.
 const frame=(x,z,yaw)=>{const r=new T.Quaternion().setFromAxisAngle(UP,yaw);return {yaw,q:r,p:(u,y,w)=>V(u,y,w).applyQuaternion(r).add(tmp.set(x,0,z))}}
 const back=frame(...coords(A,0,-2.84),PI+A.angle),gable=frame(...coords(B,4.03,0),PI/2+B.angle)
 const stand=(g,f,[x,y,z],r)=>{g.position.copy(f.p(x,y,z));g.quaternion.copy(f.q);if(r)g.quaternion.multiply(r);g.updateMatrixWorld(true);return g}
 // Loose things lie where they were left until a hand or a knock moves them.
 const loose=(id,g,{shade={},pile=null,...o})=>{const t=hands.loose(id,g,o);t.seat={dark:0};seat.add(t,shade);drawn.push(t.root);if(pile!==false)bed.add(t,pile);return t}
 const fixture=(g,when,solid=false)=>{if(!g.parent)scene.add(g);g.updateMatrixWorld(true);if(!solid)g.traverse(o=>{o.userData.soft=true});stay.push([g,when]);drawn.push(g);return g}
 const mark=(when,list)=>{for(const p of list)marks.push({...p,when})}

 // ── Shapes ───────────────────────────────────────────────────────────
 // A skin over a grid of points. A list instead of a count says where the rows
 // stand, so that a woven stripe keeps its edge. weave: metres of thread each way.
 function grid(nu,nv,fn,flip=false,weave=null){
  const pos=[],uv=[],idx=[],made=[],us=Array.isArray(nu)?nu:null,vs=Array.isArray(nv)?nv:null;if(us)nu=us.length-1;if(vs)nv=vs.length-1
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=us?us[i]:i/nu,v=vs?vs[j]:j/nv;pos.push(...fn(us?place(us,i):u,vs?place(vs,j):v));uv.push(u,v);if(weave)made.push(u*weave[0]*3,v*weave[1]*3);if(i&&j){const k=j*(nu+1)+i,a=k-nu-2,b=k-nu-1,c=k-1;flip?idx.push(a,b,c,b,k,c):idx.push(a,c,b,b,c,k)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();if(weave)g.userData.made=made
  // The two rows on either side of a stripe's edge share one place and one normal.
  const N=g.attributes.normal,join=(a,b)=>{tmp.fromBufferAttribute(N,a).add(way.fromBufferAttribute(N,b)).normalize();N.setXYZ(a,tmp.x,tmp.y,tmp.z);N.setXYZ(b,tmp.x,tmp.y,tmp.z)}
  if(us)for(let i=1;i<=nu;i++)if(us[i]-us[i-1]<1e-4)for(let j=0;j<=nv;j++)join(j*(nu+1)+i-1,j*(nu+1)+i)
  if(vs)for(let j=1;j<=nv;j++)if(vs[j]-vs[j-1]<1e-4)for(let i=0;i<=nu;i++)join((j-1)*(nu+1)+i,j*(nu+1)+i)
  return g
 }
 const place=(list,i)=>list[i]-list[i-1]<1e-4?(list[i]+list[i-1])/2:list[i+1]-list[i]<1e-4?(list[i]+list[i+1])/2:list[i]
 // Rows close on both sides of every change of colour. bands: [from, to] of one
 // repeat. Nothing lies between them: a sliver there glitters black from afar.
 const rows=(n,bands,fill=0)=>{const out=new Set([0,1]);for(let i=0;i<n;i++)for(const e of bands.flat())for(const d of [-1e-5,1e-5]){const v=(i+e)/n+d;if(v>1e-3&&v<.999)out.add(v)}for(let i=1;i<fill;i++){const f=i/fill;if(![...out].some(v=>abs(v-f)<.004))out.add(f)}return [...out].sort((a,b)=>a-b)}
 // A stone with worn corners. n: the higher, the squarer.
 const rock=(m,w,h,d,o={})=>m.ball(w/2,{kind:'stone',c:0x8f8b80,wear:.6,way:'x',detail:4,squash:[1,h/w,d/w],shape:p=>{
  const n=o.n||4.5,k=o.salt||0,f=1/(abs(p.x)**n+abs(p.y)**n+abs(p.z)**n)**(1/n),x=p.x*f,y=p.y*f,z=p.z*f
  // Broken, not turned: every stone is wider on one side and chipped at its edges.
  p.multiplyScalar(f*w/2*(1+.045*sin(x*2.3+z*1.7+k*2.1)+.03*sin(x*5.1-z*4.3+k)+.018*sin(y*4+x*9+k*3)*cos(z*8-k)-.05*max(0,sin(x*3+k)*sin(z*3.4+k*1.3)-.55)))},...o})
 // A flat stone as it splits out of the slope: a few straight breaks for an
 // outline, thin beds that end at different depths, a worn top with some lichen.
 function flag(m,w,h,d,{c,k,at=[0,0,0],yaw=0,tilt=[0,0]}){
  const r=dice(k*173+11),N=6+r()*3|0,corner=Array.from({length:N},(_,i)=>{const a=(i+.6*(r()-.5))/N*TAU,x=sin(a),y=cos(a),f=(.93+.12*r())/(abs(x)**4+abs(y)**4)**.25;return [x*f*w/2,y*f*d/2]}),per=4,n=N*per
  const out=Array.from({length:n},(_,i)=>{const a=corner[i/per|0],b=corner[((i/per|0)+1)%N],t=i%per/per,e=i%per?1+.03*(r()-.6):1;return [lerp(a[0],b[0],t)*e,lerp(a[1],b[1],t)*e]})
  const L=max(2,Math.round(h/.019)),bed=Array.from({length:L},()=>.004+.013*r()),cut=Array.from({length:L+1},(_,i)=>i?i<L?(i+.5*(r()-.5))/L:1:0),nick=Array.from({length:n*L},()=>.004*r()+(r()<.12?.009:0))
  const ring=(i,inset)=>{const [x,z]=out[i%n],l=hypot(x,z);return [x*(1-inset/l),z*(1-inset/l)]}
  const flat=g=>{// The grain runs round the stone along its beds.
   g=g.toNonIndexed();g.computeVertexNormals();const p=g.attributes.position,t=g.attributes.uv;g.userData.made=Array.from({length:p.count*2},(_,i)=>i&1?p.getY(i>>1):t.getX(i>>1)*(w+d)*1.8);return g},o={c,kind:'stone',at,turn:[tilt[0],yaw,tilt[1]],wear:.5,vary:0}
  m.put(flat(grid(n,2*L-1,(u,v)=>{const i=Math.round(u*n),j=Math.round(v*(2*L-1)),l=j>>1,q=ring(i,bed[l]+nick[(i%n)+l*n]+(j===2*L-1?.004:0));return [q[0],cut[l+(j&1)]*h,q[1]]},true)),{...o,shade:(x,y,z)=>(.8+.2*smoothstep(y,0,h))*(.93+.1*abs(sin(y*410+k)))})
  const moss=(x,z)=>sin(x*31+k)*sin(z*27+k*2)+.5*sin(x*67-z*49+k),top=grid(n,4,(u,v)=>{const q=ring(Math.round(u*n),bed[L-1]+.004),f=1-v;return [q[0]*f,h+(v?.0035*sin(q[0]*f*19+k)*cos(q[1]*f*19-k)+.0015:0),q[1]*f]},true)
  m.put(top,{...o,way:'z',shade:(x,y,z)=>{const g=moss(x,z);return g>1.02?[0xa3a487,1]:g<-1.12?[0xb39b58,.95]:1}})
 }
 // Cloth folded into flat layers, drawn from one long strip with round bends.
 function folded(m,{w,d,n=4,t=.011,c,shade,at=[0,0,0],turn=[0,0,0],kind='wool',us=14}){
  const L=n*d,wave=(u,v)=>{const run=v*L,i=min(n-1,run/d|0),f=(run-i*d)/d,x=i%2?1-f:f,e=max(0,1-min(f,1-f)*d/(t*.9)),up=i*t+t*.5+(f>.5&&i<n-1?1:f<.5&&i>0?-1:0)*t*.5*e*e;return [(u-.5)*w*(1-.012*i),up+.0022*sin(u*9+i*2)*sin(x*7)+(i===n-1?.004*sin(u*PI)*sin(x*PI):0),(x-.5)*d]}
  m.put(grid(us,n*12,wave,false,[w,L]),{c,kind,shade:shade&&((x,y,z,u,v)=>shade(u,v)),at,turn,vary:.02,way:'x'})
 }

 // ── The bench ────────────────────────────────────────────────────────
 // Half a larch log, hewn flat, on two piles of the stones that were left over.
 const seatAt={x:3,z:-7.2,yaw:.21},H=.45,LONG=.82
 let gaze=-1
 const bench=(()=>{
  const m=make(4101),g=new T.Group(),half=x=>.17+.012*sin(x*3.1+.6)+.008*sin(x*9.7)-(x>.55?.03*(x-.55)/.27:0),edge=x=>H-.034-.008*sin(x*5.3)
  const top=(x,z)=>H-.006*Math.exp(-((x-.12)**2)/.09-(z*z)/.012)-.004*Math.exp(-((x+.42)**2)/.03-(z*z)/.01)-.010*max(0,abs(z)/half(x)-.86)/.14
  const X=u=>(u*2-1)*(LONG+.004*sin(u*40))
  // Sun has turned the top to silver. Below it is still red, with some bark on.
  m.put(grid(46,14,(u,v)=>{const x=X(u),z=(v*2-1)*half(x);return [x,top(x,z),z]}),{c:0xa3988a,kind:'wood',way:'x',wear:.75,vary:0,shade:(x,y,z)=>{const c=abs(z-.052-.012*sin(x*4))<.003&&x<.45||abs(z+.07-.01*sin(x*5+1))<.0025&&x>-.3?.34:1,k=hypot((x+.23)*1.1,(z+.02)*2.1);return c*(k<.034?.42:k<.05?.72:1)*(1-.16*smoothstep(abs(x),.7,.82))}})
  m.put(grid(46,12,(u,v)=>{const x=X(u),a=v*PI;return [x,edge(x)-(.072+.008*sin(x*6))*sin(a)**.7,-cos(a)*half(x)]},true),{c:0x7a5236,kind:'bark',way:'x',wear:.4,vary:0,shade:(x,y,z)=>sin(x*7+2)*sin(z*9)+.3*sin(x*19)>.1?[0xa47c56,.9]:1})
  for(const e of [-1,1])m.put(grid(46,2,(u,v)=>{const x=X(u);return [x,lerp(top(x,half(x)),edge(x),v),e*(half(x)+.004*sin(v*PI))]},e<0),{c:0x7d6a58,kind:'bark',way:'x',wear:.7,vary:0})
  for(const e of [-1,1])m.put(grid(12,4,(u,v)=>{const x=e*LONG,a=u*PI,y0=edge(x)-(.072+.008*sin(x*6))*sin(a)**.7,z=-cos(a)*half(x);return [x+e*.002*sin(v*9+u*5),lerp(y0,top(x,z),v),z]},e<0),{c:0xb08a62,kind:'wood',way:'z',wear:.5,shade:(x,y,z)=>.62+.38*abs(sin(hypot(z,(y-H-.02)*1.2)*210))})
  // Field stones, laid dry: a broad one in the turf, two side by side, a flat one on top.
  for(const [sx,seed] of [[-.52,1],[.5,5]]){
   const r=dice(seed*97),e=()=>r()-.5,k=seed>2?-1:1
   ;[[0,-.035,0,.47,.1,.4,0x7f7b72],[.01*k,.066,.004,.42,.052,.36,0x8d8370],[-.1*k,.119,.006,.23,.062,.345,0x74767a],[.115*k,.119,-.008,.19,.061,.33,0x968c7a],[0,.182,.002,.41,.043,.34,0x837f77],[-.02*k,.226,-.006,.37,.066,.33,0x6f7273],[.02*k,.293,.004,.385,.034,.325,0x8f8672],[-.01*k,.328,0,.33,.022,.3,0x7a7a77]].forEach(([x,y,z,w,h,d,c],i)=>
    flag(m,w,h,d,{c,k:seed*9+i,at:[sx+x+.014*e(),y,z+.012*e()],yaw:.34*e()+(i%2?PI:0),tilt:[.012*e(),.014*e()]}))
   // Splinters that keep the pile from rocking, and one that was left over.
   for(const [x,y,z] of [[-.17*k,.176,.13],[.16*k,.284,.125],[.03*k,.176,-.15]])flag(m,.09,.014,.075,{c:0x6d6e6c,k:seed*31+x*90,at:[sx+x,y,z],yaw:6*r()})
   flag(m,.2,.045,.15,{c:0x7c7a73,k:seed+40,at:[sx+.3*k,-.008,.12],yaw:1.1+seed,tilt:[.05,.09]})
  }
  m.done(g,'North bench');g.position.set(seatAt.x,ground(seatAt.x,seatAt.z),seatAt.z);g.rotation.y=seatAt.yaw;scene.add(g);g.updateMatrixWorld(true);drawn.push(g)
  game.block(-LONG+.04,-.15,LONG-.04,.15,{x:seatAt.x,z:seatAt.z,angle:seatAt.yaw},{get visible(){return camped()}})
  return hands.press('north bench',g,{material:'wood',size:1.6,sign:'sit',cursor:'open',reach:2.4,when:camped,
   shape:R=>[R.ColliderDesc.cuboid(LONG,.052,.168).setTranslation(0,H-.054,0),...[-.52,.5].map(x=>R.ColliderDesc.cuboid(.19,.172,.165).setTranslation(x,.172,0))],
   act(h){
    // On the cushion if it lies here, else where one points.
    const c=on(cushion)?g.worldToLocal(tmp.copy(cushion.root.position)).x:h?.point?g.worldToLocal(tmp.copy(h.point)).x:.1,x=clamp(c,-.5,.55),p=g.localToWorld(at.set(x,0,-.03)),e=g.localToWorld(way.set(x,0,-.72))
    sound('wood',.2);sound('cloth',.3);hands.sit({x:p.x,z:p.z,eye:1.24,exit:[e.x,e.z]});gaze=0}})
 })()
 // Whoever sits down looks up, over the fence and across the valley.
 function lookUp(dt){
  const w=hands.walk,d=w.data;if(!w.seat||(gaze+=dt)>1.3){gaze=-1;return}
  const k=1-Math.exp(-dt*4.2);w.aim(-Math.atan2(sin(seatAt.yaw-d.yaw),cos(seatAt.yaw-d.yaw))*k,-(.045-d.pitch)*k)
 }
 const onBench=(x,z,o=V())=>bench.root.localToWorld(o.set(x,H-.003,z)),on=t=>{if(!t.shown||t.held||t.peg)return false;const p=bench.root.worldToLocal(tmp.copy(t.root.position));return abs(p.x)<LONG&&abs(p.z)<.2&&p.y>H-.05&&p.y<H+.2}
 const rest=(g,x,z,yaw=0,r)=>{g.position.copy(onBench(x,z));g.quaternion.setFromAxisAngle(UP,seatAt.yaw+yaw);if(r)g.quaternion.multiply(r);scene.add(g);return g}
 const cushion=(()=>{
  // Red wool in a square check, flattened where one sits.
  const m=make(4110),g=new T.Group(),W=.196,D=.176,f=v=>Math.sign(v)*abs(v)**.42
  const N=7,ways=rows(N,[[.4,.6]],22),shape=e=>(u,v)=>{const a=u*2-1,b=v*2-1,h=max(0,(1-a**6)*(1-b**6))**.36,d=hypot(a,b);return [a*W*(1-.045*b*b),.03+e*.03*h*(e>0?1-.4*Math.exp(-d*d*2.6):1)+(e>0?.0018*sin(a*19)*sin(b*17):0),b*D*(1-.045*a*a)]}
  const line=v=>abs(v*N%1-.5)<.1
  for(const e of [1,-1])m.put(grid(ways,ways,shape(e),e<0,[W*2,D*2]),{c:0x93392b,kind:'wool',vary:0,shade:(x,y,z,u,v)=>{const a=line(u),b=line(v);return a&&b?[0xe4d2ac,1]:a||b?[0xb5795a,1]:1}})
  m.pipe(Array.from({length:40},(_,i)=>{const a=i/40*TAU;return [f(sin(a))*W*.955,.03,f(cos(a))*D*.955]}),.0036,{c:0x6e2a20,kind:'wool',closed:true,n:80,edges:6})
  for(const [x,z] of [[0,0],[-.08,.07],[.08,-.07],[.08,.07],[-.08,-.07]])m.ball(.006,{c:0xe4d2ac,kind:'wool',squash:[1,.5,1],at:[x,.0445+.11*hypot(x,z),z],detail:1})
  m.done(g,'Wool cushion');rest(g,-.02,0,.05)
  const t=loose('north cushion',g,{material:'wool',mass:.4,shape:'box',box:new T.Box3(V(-W,0,-D),V(W,.055,D)),hold:[.06,-.32,-.55],when:lived,shade:{dark:.6,wide:1}})
  t.sign=()=>t.held?'shake':on(t)?'sit':null;t.act=()=>{if(on(t))bench.act()}
  t.use=()=>{t.puff=1;hands.knock('cloth','cloth',.8,.4);world.emit(t.wet>.3?'drop':'dust',{at:g.position,n:12,dir:UP,speed:.5,spread:1})}
  t.tick=dt=>{if(t.puff>0){t.puff=max(0,t.puff-dt*3);if(t.held)g.rotateX(.3*sin(t.puff*9))}}
  return t
 })()
 const wrap=(()=>{// A grey blanket with two woven bands, folded over the far end.
  const m=make(4120),g=new T.Group()
  const woven=[[.03,.055],[.115,.175],[.2,.215],[.785,.8],[.825,.885],[.945,.97]]
  folded(m,{w:.36,d:.25,n:5,t:.0125,c:0x86897f,us:rows(1,woven,18),shade:u=>{const e=min(u,1-u);return e<.03?[0x5d6a5c,1]:e<.055||e>.115&&e<.175?[0xdccfab,1]:e>.2&&e<.215?[0x9c4a34,1]:1}})
  // The fringe hangs out at both ends of the topmost fold.
  for(let i=0;i<22;i++)for(const e of [-1,1]){const z=(i/21-.5)*.236,l=.026+.008*sin(i*5+e);m.pipe([[e*.176,.0545,z],[e*(.176+l*.6),.053,z+.002*sin(i*3)],[e*(.176+l),.047-.004*abs(sin(i*2)),z+.004*sin(i*7)]],.0014,{c:i%3?0xdccfab:0x86897f,kind:'wool',edges:5,n:5})}
  m.done(g,'Folded blanket');rest(g,-.57,.005,PI/2+.08)
  return loose('north blanket',g,{material:'wool',mass:1.1,shape:'box',box:new T.Box3(V(-.18,0,-.125),V(.18,.068,.125)),hold:[.06,-.34,-.56],when:lived,shade:{dark:.6,wide:1}})
 })()
 {// White enamel with a blue rim, chipped where it is always knocked.
  const m=make(4130),g=new T.Group(),w=0xece7da
  m.turned([[.001,.003],[.030,.003,1],[.034,.007],[.0385,.03],[.040,.076,1],[.0385,.0775],[.0372,.076],[.0358,.03],[.031,.009],[.001,.008]],{c:w,kind:'enamel',n:36,wear:(x,y)=>.05+.38*smoothstep(y,.012,0)+.3*smoothstep(y,.069,.0775)})
  m.hoop(.0395,.0019,{c:0x2b4f7d,kind:'enamel',at:[0,.0766,0],n:44,wear:.52})
  m.pipe([[.0385,.064,0],[.056,.066,0],[.064,.05,0],[.06,.031,0],[.037,.022,0]],.0036,{c:0x2b4f7d,kind:'enamel',flat:.6,edges:8,n:22,wear:.4})
  m.done(g,'Enamel cup');rest(g,.4,-.04,-.7)
  const t=loose('north cup',g,{material:'tin',mass:.14,hold:[.17,-.2,-.42],when:lived,shade:{dark:.62}})
  world.vessel(t,{radius:.0365,floor:.008,rim:.0755,level:.42,liquid:'tea',taper:.86});world.drinks?.heats(t,{slow:16,waft:.7,size:.7});world.drinks?.drink(t,{sips:4})
 }
 {// Somebody sits here and whittles. The next spoon still has its bark on.
  const m=make(4140),g=new T.Group(),c=0xd9b07a
  m.ball(1,{c,kind:'wood',way:'x',detail:2,squash:[.034,.0115,.0225],at:[-.088,.0115,0],shape:p=>{if(p.y>.2)p.y*=.55},lump:.05,wear:.1})
  m.rod([-.062,.0115,0],[.04,.0105,.001],u=>lerp(.0105,.0085,u),{c,kind:'wood',edges:6});m.rod([.038,.0105,.001],[.12,.0112,.002],.0112,{c:0x6d5038,kind:'bark',edges:9});m.rod([.12,.0112,.002],[.1206,.0112,.002],.0104,{c:0xe2c08c,kind:'wood',edges:9})
  m.done(g,'Half a spoon');rest(g,.62,.05,.5)
  loose('spoon blank',g,{material:'wood',mass:.05,hold:[.15,-.2,-.42],when:lived,shade:{dark:.5}})
  const k=make(4141),n=new T.Group()
  k.ball(1,{c:0xa8692f,kind:'wood',way:'x',detail:2,squash:[.054,.0105,.0085],at:[.05,.0105,0],shape:p=>{p.multiplyScalar(1/(abs(p.x)**4+abs(p.y)**4+abs(p.z)**4)**.25*.96)},wear:.6});k.rod([-.012,.0105,0],[.002,.0105,0],.0106,{c:0x9a9c98,kind:'iron',edges:14})
  k.put(grid(14,4,(u,v)=>{const x=-.012-u*.078,h=.0175*(1-u**3.2);return [x,.0165-v*h,(v<.5?.0011:.0011*(1-(v-.5)*1.7))]},true),{c:0xa7aaa8,kind:'iron',sheet:true,way:'x'});k.put(grid(14,4,(u,v)=>{const x=-.012-u*.078,h=.0175*(1-u**3.2);return [x,.0165-v*h,-(v<.5?.0011:.0011*(1-(v-.5)*1.7))]}),{c:0xa7aaa8,kind:'iron',sheet:true,way:'x'})
  k.done(n,'Whittling knife');rest(n,.7,-.075,2.5,E(PI/2,0,0));n.position.y+=.0085
  loose('whittling knife',n,{material:'wood',mass:.06,hold:[.15,-.2,-.42],when:lived,shade:{dark:.5}})
  // Curls of pale wood, in the grass and on the plank.
  const f=make(4142),h=new T.Group(),r=f.rnd
  for(let i=0;i<34;i++){const l=i<7,x=l?.5+.28*r():.35+.7*r(),z=l?-.12+.22*r():-.62+.5*r(),y=l?H-.002:.004,a=r()*6,R=.006+.007*r(),w=.006+.006*r(),n=1.2+1.6*r()
   f.put(grid(2,12,(u,v)=>{const b=v*n*TAU*.6,q=R*(1-.35*v);return [(u-.5)*w+v*.012,R+q*sin(b-PI/2)*.9,q*cos(b-PI/2)]}),{c:i%3?0xe6c793:0xcfa56c,kind:'wood',sheet:true,at:[x,y,z],turn:[0,a,0],way:'z'})}
  f.done(h,'Shavings');h.position.copy(bench.root.position);h.quaternion.copy(bench.root.quaternion);fixture(h,lived)
 }
 {// What pockets bring home: rock crystal, a larch cone, a nutcracker's feather.
  const m=make(4150),g=new T.Group()
  for(const [x,z,r,h,tx,tz] of [[0,0,.0125,.046,.12,-.5],[.017,.006,.008,.029,-.35,-.95],[-.012,.011,.0065,.022,.5,.25]]){const a=E(tx,x*40,tz),e=new T.Euler().setFromQuaternion(a),t=[e.x,e.y,e.z],top=V(0,h,0).applyQuaternion(a),mid=V(0,h/2,0).applyQuaternion(a)
   m.put(new T.CylinderGeometry(r,r*1.04,h,6,1).toNonIndexed(),{c:0xcfd3d3,kind:'skin',at:[x+mid.x,.007+mid.y,z+mid.z],turn:t,shade:(x,y)=>.62+.5*smoothstep(y,-h/2,h/2)});top.add(V(0,r*.62,0).applyQuaternion(a));m.put(new T.ConeGeometry(r,r*1.24,6,1).toNonIndexed(),{c:0xe4e8e8,kind:'skin',at:[x+top.x,.007+top.y,z+top.z],turn:t})}
  rock(m,.052,.017,.04,{c:0x8d8a80,detail:2,at:[.003,.006,.003]});m.done(g,'Rock crystal');rest(g,.2,.105,.4)
  loose('found crystal',g,{material:'glass',mass:.09,hold:[.15,-.17,-.4],when:lived,shade:{dark:.5}})
  const k=make(4151),n=new T.Group()
  k.ball(1,{c:0x5b3d26,kind:'bark',detail:2,squash:[.010,.016,.010],at:[0,.016,0]})
  for(let i=0;i<34;i++){const u=i/34,a=i*2.4,y=.004+.026*u,R=.0125*sin(.45+u*2.35);k.leaf(.0115,.0125,{c:i%4?0x8a6040:0xa57a52,kind:'plain',sheet:true,rows:3,curl:-.4,at:[sin(a)*R*.55,y,cos(a)*R*.55],turn:[-.95+.35*u,a,0]})}
  k.rod([0,-.012,0],[0,.004,0],.0022,{c:0x5b3d26,kind:'bark',edges:6});k.done(n,'Larch cone');rest(n,.265,.12,1,E(PI/2-.18,0,.5));n.position.y+=.0115
  loose('bench cone',n,{material:'wood',mass:.02,hold:[.14,-.17,-.38],when:lived,shade:{dark:.45}})
  const f=make(4152),h=new T.Group()
  f.leaf(.135,.03,{c:0x1b1a1c,kind:'plain',sheet:true,rows:16,fold:.16,curl:.16,at:[0,.004,-.05],form:u=>min(1,u*5)*(u>.86?Math.sqrt(max(0,1-((u-.86)/.14)**2)):1)*(.72+.28*u),shade:(x,y,z)=>z>.054?[0xefeae0,1]:abs(sin(z*330+abs(x)*260))*.25+.8});f.pipe([[0,.0045,-.092],[0,.0055,-.05],[0,.004,.02],[0,-.001,.074]],u=>.0013*(1-.7*u),{c:0xcfc4b0,edges:6,n:14})
  f.done(h,'Nutcracker feather');rest(h,.32,.098,1.9)
  loose('found feather',h,{material:'paper',mass:.01,hold:[.14,-.17,-.38],when:lived,box:new T.Box3(V(-.016,0,-.09),V(.016,.008,.08)),shape:'box',shade:{dark:.3}})
 }

 // ── Under the eaves ──────────────────────────────────────────────────
 // No gutter on this side. The roof lets go of its water at its own places,
 // onto a strip of brook stones that keeps the mud off the wall.
 const DRIP=.57,TOP=2.93,drips=[-4.12,-3.7,-3.18,-2.79,-2.21,-1.74,-1.3,-.86,-.29,.12,.71,1.16,1.62,2.07,2.6,3.02,3.55,4.04].map((x,i)=>({x,z:DRIP+.02*sin(i*7),p:null,t:random()*2,fall:0,y:0}))
 const greys=[0x8d8a82,0x7b7c7d,0xa09a8c,0x6b6d70,0x8a7d6d,0x9da09c,0x77705f]
 {
  const m=make(4200),g=new T.Group(),r=m.rnd,laid=[]
  for(let i=0;i<900&&laid.length<250;i++){
   const x=-4.3+8.6*r(),e=(r()+r()+r()-1.5)*.62,z=DRIP+e*.62,R=(.052-.03*abs(e)/.93)*(.55+.6*r());if(hypot(x-1.62,z-DRIP)<.1+R||laid.some(o=>hypot(o[0]-x,o[1]-z)<(o[2]+R)*.82))continue
   laid.push([x,z,R]);const k=r();m.ball(R,{kind:'stone',c:k<.07?0xd9d5c8:k<.11?0x8c705e:k<.15?0x687064:greys[r()*7|0],detail:R>.03?2:1,lump:.13,salt:i,squash:[1,.62,.8+.3*r()],at:[x,R*.2-.004,z],turn:[.2*r(),r()*6,.2*r()],wear:abs(z-DRIP)>.2?.8:.15,way:'x'})
  }
  m.done(g,'Drip stones');stand(g,back,[0,0,0]);fixture(g,home)
  mark(home,[...[-3.2,-1.1,1.1,3.2].map(x=>({x:back.p(x,0,DRIP).x,z:back.p(x,0,DRIP).z,w:1.35,d:.46,a:back.yaw,color:0x241d16,k:.62})),...[-3.5,3.1].map(x=>({x:back.p(x,0,.2).x,z:back.p(x,0,.2).z,w:.8,d:.26,a:back.yaw,color:0x4b5a26,k:.42}))])
 }
 const stones=Array.from({length:15},(_,i)=>{
  // The bigger ones along the outside were set by hand.
  const m=make(4220+i),r=m.rnd,g=new T.Group(),R=.078+.042*r(),x=-4.05+i*.575+.12*(r()-.5),c=greys[(i*3)%7]
  m.ball(R,{kind:'stone',c,detail:3,lump:.12,salt:i*1.7+2,squash:[1.12,.6,.86],at:[0,R*.6,0],way:'x',wear:.25+.5*r(),shade:(x,y,z)=>i%4===1&&abs(sin(y*58+x*9+i))>.93?1.7:1})
  m.done(g,'Brook stone');stand(g,back,[x,-R*.1,.985+.045*sin(i*2.3)],E(.06*sin(i),i*1.3,.06*cos(i*2)))
  const t=loose('eave stone '+(i+1),g,{material:'stone',mass:R**3*4600,hold:[.06,-.32,-.56],when:home,shape:tight(.97),shade:{dark:.72,wide:1.06},pile:{reach:.05}}),was=t.taken
  let lifted=0
  // It is dark and damp under there, and somebody lives in it.
  t.taken=()=>{was?.();const p=t.root.position;sound('root',.25,{pan:pan(p)});if(world.now<lifted)return;lifted=world.now+40;at.copy(p).setY(ground(p.x,p.z)+.012);world.mark('earth',at.clone(),UP,R*.95);setTimeout(()=>hands.reveal?.(world.sky().rain?'salamander':['louse','beetle','worm','louse'][i%4],V(p.x,ground(p.x,p.z)+.01,p.z)),160)}
  return t
 })
 const bowl=(()=>{
  // An old milk bowl under one of the drips. It rings, and it fills.
  const m=make(4240),g=new T.Group(),c=0xe9e4d6,low=(x,y)=>.08+.4*smoothstep(y,.016,0)+.1*smoothstep(y,.066,.0735)
  m.turned([[.001,.004],[.07,.004,1],[.079,.008],[.108,.034],[.128,.069,1],[.1295,.072],[.128,.0742],[.1255,.072],[.105,.036],[.077,.0125],[.001,.0115]],{c,kind:'enamel',n:48,wear:low});m.hoop(.1285,.0027,{c:0x2b4f7d,kind:'enamel',at:[0,.0725,0],n:56,wear:.3})
  const d=drips[12];m.done(g,'Enamel bowl');stand(g,back,[d.x,.02,d.z],E(.02,0,-.015))
  const t=loose('eave bowl',g,{material:'tin',mass:.5,hold:[.1,-.3,-.52],when:home,shade:{dark:.7}});world.vessel(t,{radius:.119,floor:.012,rim:.069,level:.3,taper:.66});return t
 })()

 // Ferns of the mountain wall, in the shade that the house makes. Male fern by
 // the corners, holly fern that stays green all winter, bladder fern in between.
 const lead=(L,rise)=>u=>{const n=Math.ceil(u*24),d=u/max(1,n);let y=0,z=0;for(let i=0;i<n;i++){const a=rise-(rise+.5)*((i+.5)*d)**1.6;y+=sin(a)*d;z+=cos(a)*d}return [0,y*L,z*L]}
 function frond(name,{seed,pairs,long,rise,shape,stalk=.14,lobes=0,wide=.3,fold=.12,hue=0xffffff}){
  const m=make(seed),r=m.rnd,at0=lead(1,rise),e=new T.Euler(),b=new T.Matrix4(),X=V(),Y=V(),Z=V(),dir=V()
  m.pipe(Array.from({length:14},(_,i)=>at0(i/13)),u=>.0075*(1-.82*u),{c:0xb9a070,kind:'plain',sheet:true,edges:5,n:22})
  for(let i=0;i<pairs;i++){
   const u=stalk+(1-stalk)*(i+.4)/pairs,p=at0(u),n=at0(min(1,u+.02));dir.set(0,n[1]-p[1],n[2]-p[2]).normalize();const l=long*shape((u-stalk)/(1-stalk))
   for(const k of [-1,1]){
    Z.set(k,0,0).addScaledVector(dir,.24+.5*u).normalize();Y.set(0,dir.z,-dir.y);Y.addScaledVector(Z,-Y.dot(Z)).normalize();X.crossVectors(Y,Z);e.setFromRotationMatrix(b.makeBasis(X,Y,Z))
    m.leaf(l,max(.012,l*wide),{c:hue,rows:lobes?lobes*2:4,fold,curl:.22+.16*r(),form:lobes?v=>(1-v*.94)**.62*(Math.round(v*lobes*2)%2?1:.52)*min(1,.5+v*6):v=>min(1,.55+v*5)*(1-v**2.2),at:p,turn:[e.x,e.y,e.z],shade:(x,y,z)=>.86+.22*r()})
   }
  }
  return m.one(null,name)
 }
 const blades={
  male:frond('Male fern',{seed:4301,pairs:19,long:.21,rise:1.22,lobes:6,shape:v=>max(.06,(.5+1.45*v)*(1-v)**.62*1.02)}),
  holly:frond('Holly fern',{seed:4302,pairs:25,long:.088,rise:1.0,shape:v=>max(.1,min(1,.45+2.2*v)*(1-v)**.4),wide:.5,fold:.3}),
  crook:(()=>{const m=make(4303);m.pipe(Array.from({length:26},(_,i)=>{const u=i/25,a=max(0,u-.45)/.55*3.1*PI,R=.021*(1-.72*max(0,u-.45)/.55);return u<.45?[0,u/.45*.1,.004*sin(u*7)]:[0,.1+R*sin(a),.021-R*cos(a)]}),u=>.0062*(1-.55*u),{c:0x9a8a4a,kind:'plain',sheet:true,edges:7,n:52,shade:(x,y,z)=>sin(y*900+z*700)>.3?[0x8a5c34,1]:1});return m.one(null,'Fern crook')})()
 }
 const ferns=[],leaves=[]
 {
  const kinds={male:[9,1.18,.62,.2],holly:[8,.86,.42,.17],bladder:[8,1.0,.3,.24]}
  ;[[3.62,.2,'male',1.05],[2.93,.22,'male',.8],[2.36,.15,'holly',.95],[.98,.17,'bladder',1],[.3,.14,'holly',.72],[-.5,.16,'bladder',1.1],[-1.18,.15,'male',.62],[-4.32,-.12,'male',.85]].forEach(([x,z,kind,k],i)=>{
   const r=dice(4330+i),[n,,L,vary]=kinds[kind],g=new T.Group(),f={i,kind,g,v:V(),lean:V(),at:back.p(x,0,z),touch:0,fronds:[],size:L*k}
   g.name='Fern of the wall';g.position.copy(f.at);scene.add(g);g.updateMatrixWorld(true)
   for(let j=0;j<n;j++){
    // Those that would grow into the wall turn along it.
    let a=j/n*TAU+.5*(r()-.5);const o=back.q,out=cos(a);if(out<-.2)a=Math.atan2(sin(a),-.2+.25*r())
    const l=L*k*(1-vary+vary*2*r()),b=new T.Quaternion().copy(o).multiply(q.setFromAxisAngle(UP,a)).multiply(q2.setFromAxisAngle(V(1,0,0),.3*(r()-.6)))
    const leaf={f,geo:kind==='holly'?blades.holly:blades.male,p:V(sin(a)*.03,-.01,cos(a)*.03).applyQuaternion(o).add(f.at),q:b,s:l,phase:r()*6,old:r(),n:-1};f.fronds.push(leaf);leaves.push(leaf)
   }
   for(let j=0;j<4&&kind!=='holly';j++){const a=j*1.7+i,leaf={f,crook:true,geo:blades.crook,p:V(sin(a)*.03,-.02,cos(a)*.03).applyQuaternion(back.q).add(f.at),q:new T.Quaternion().setFromAxisAngle(UP,a*2.1),s:(.75+.5*r())*k,phase:r()*6,old:r(),n:-1};f.fronds.push(leaf);leaves.push(leaf)}
   const brush=(dx,dz,n)=>{f.v.x+=dx;f.v.z+=dz;if((f.touch+=n)>1){f.touch=0;const p=f.at;sound('leaves',.12+.1*random(),{pan:pan(p)});breath(2600+1500*random(),.06*near(p),.09,0,.8,pan(p));if(world.sky().rain)world.emit('drop',{at:tmp.copy(p).setY(.25),n:4,dir:UP,speed:.7,spread:1})}}
   f.brush=brush
   f.t=hands.press('fern '+(i+1),g,{material:'cloth',size:.5,cursor:'open',when:home,shape:R=>[R.ColliderDesc.ball(L*k*.42).setTranslation(0,L*k*.3,0)],
    tap(){hands.camera.getWorldDirection(tmp).setY(0).normalize();brush(tmp.x*2.4,tmp.z*2.4,1.1);return true},act(){f.t.tap()},rub(dx,dy){way.setFromMatrixColumn(hands.camera.matrixWorld,0);brush(way.x*dx*.05,way.z*dx*.05,hypot(dx,dy)*.012)}})
   ferns.push(f)
  })
  // Maidenhair spleenwort sits in the joints, no bigger than a hand.
  const m=make(4320),g=new T.Group(),r=m.rnd
  for(const [x,y] of [[-3.05,1.42],[-2.35,1.72],[1.62,.62],[1.95,1.24],[3.3,1.02],[-.2,.72],[3.85,1.55]])for(let j=0;j<9;j++){
   const a=-1.9+3.8*j/8+.3*(r()-.5),l=.07+.05*r(),P=u=>[x+sin(a)*l*u,y+cos(a)*l*u*.55-.05*u*u,.03+.045*sin(u*2.4)*(1-.3*abs(a))]
   m.pipe([0,.35,.7,1].map(P),.0007,{c:0x2a1a12,edges:4,n:6});for(let k=1;k<9;k++)for(const e of [-1,1]){const p=P(k/9);m.leaf(.0105*(1-k*.04),.0085,{c:0x4c7233,rows:2,fold:.1,at:p,turn:[.5,a*.5+e*1.35,e*.3],form:u=>Math.sqrt(max(0,1-(u*2-1)**2))})}
  }
  m.done(g,'Spleenwort');stand(g,back,[0,0,0]);fixture(g,home)
 }

 // ── What came off the roof ───────────────────────────────────────────
 // Split schist with one good edge, and the grey boards that lay under it.
 function slab(m,w,h,t,k){
  const r=dice(k*131+7),n=26,off=Array.from({length:n},()=>r()),cut=.04+.07*r(),side=r()<.5?-1:1,c=[0x74777a,0x6a6c6c,0x80786c,0x6d7270][k%4]
  const rim=u=>{const i=(Math.round(u*n))%n,a=i/n*TAU,x=sin(a),y=cos(a),f=1/max(abs(x),abs(y));let X=x*f*w/2,Y=y*f*h/2;const b=.016*(off[i]-.5)+(y>.7?-.02*off[i]:0);X+=X>0?b:-b;Y+=Y>0?b:-b*.4;const e=X*side/(w/2)+Y/(h/2)-(2-cut/.1);if(e>0){X-=side*e*w*.2;Y-=e*h*.2}return [X,Y+h/2]}
  const face=(z,flip)=>m.put(grid(n,4,(u,v)=>{const [x,y]=rim(u);return [x*v,h/2+(y-h/2)*v,z+Math.sign(z)*(.0016*sin(x*v*21+k)*sin(y*v*17)-.004*smoothstep(v,.8,1))]},flip),{c,kind:'stone',wear:.45,way:'x',shade:(x,y)=>(y<h*.3?.78:1)*(.93+.1*sin(x*9+k)*sin(y*8))})
  face(t/2,false);face(-t/2,true)
  m.put(grid(n,3,(u,v)=>{const [x,y]=rim(u),e=1+(v>.1&&v<.9?.012*(sin(u*60+k+v*9)):0),z=lerp(-t/2+.002,t/2-.002,v);return [x*e,h/2+(y-h/2)*e,z]},true).toNonIndexed(),{c:0x8a8c8b,kind:'stone',way:'x',shade:(x,y,z)=>.72+.4*abs(sin(z*900+x*30))})
  // One nail hole, stained by the iron that went through it.
  for(const e of [-1,1])m.rod([w*.04*side,h-.055,e*(t/2-.004)],[w*.04*side,h-.055,e*(t/2+.0021)],.0052,{c:0x1f1712,kind:'plain',edges:12});m.board(.006,.05,.0008,{c:0x6b4a35,kind:'plain',at:[w*.04*side,h-.084,t/2+.0014]})
 }
 ;{
  const lean=(L,foot)=>Math.asin(clamp((foot-.045)/L,.05,.6))
  const groups=[[-3.5,.19,6],[-2.86,.21,4]];let n=0
  for(const [x,foot,count] of groups)for(let j=0,z=foot;j<count;j++,n++){
   const r=dice(n*17+3),w=.42+.14*r(),h=.5+.16*r(),t=.021+.011*r(),a=lean(.58,foot+.03),m=make(4400+n),g=new T.Group();slab(m,w,h,t,n+1);m.done(g,'Old roof slate')
   z+=t/2;stand(g,back,[x+.13*(r()-.5),.004,z/cos(a)],E(-a,.03*(r()-.5),.12*(r()-.5)));z+=t/2+.009
   const T0=loose('old slate '+(n+1),g,{material:'slate',mass:w*h*t*1500,hold:[.02,-.42,-.66],when:home,shape:tight(.97),shade:{dark:.55},pile:{reach:.24},lean:true})
   T0.placed=(o,surface)=>{sound('schist',.4,{pan:pan(T0.root.position)});if(/turf|soil/.test(surface||''))world.emit('dust',{at:T0.root.position,n:4,dir:UP,speed:.3,spread:1})}
  }
  ;[[-2.02,2.16,.185,.52,0],[-1.8,1.78,.16,.44,1],[-1.62,2.32,.17,.6,2]].forEach(([x,L,w,foot,i])=>{
   const m=make(4430+i),g=new T.Group(),t=.03,a=Math.asin((foot-.05)/L),c=[0x8e857a,0x7d7267,0x9a9083][i],paint=dice(40+i)()
   m.board(w,L,t,{c,kind:'wood',way:'y',at:[0,L/2,0],edge:.004,wear:(x,y,z)=>.55+.4*smoothstep(abs(x),w*.3,w*.5),shade:(x,y)=>(y<.12?.62:1)*(.95+.07*sin(y*5+i)),vary:0})
   // Splits run up from the foot. Old nails have wept down the grain.
   for(let k=0;k<3;k++){const X=(paint-.5+k*.31)%.5*w*.8,l=.25+.3*((k*.37+paint)%1);m.board(.0022,l,.0008,{c:0x2a231d,kind:'plain',at:[X,k%2?L-l/2:l/2,t/2+.0002]})}
   for(const y of [.16,L-.2])for(const X of [-.3,.27]){m.ball(.0052,{c:0x5a4335,kind:'iron',wear:1,squash:[1,1,.4],at:[X*w,y,t/2],detail:1});m.board(.005,.09,.0006,{c:0x57351f,kind:'plain',at:[X*w,y-.045,t/2+.0002]})}
   if(i===1){// This one was a shutter. Its hinge and some of its blue are still on it.
    m.board(.036,.3,.006,{c:0x3c3632,kind:'iron',wear:.9,at:[.03,L-.42,t/2+.003]});m.turned([[.0001,0],[.014,0],[.014,.05],[.0001,.05]],{c:0x3c3632,kind:'iron',wear:.9,n:14,at:[.03,L-.29,t/2+.012]});for(const y of [-.53,-.46,-.33])m.ball(.007,{c:0x2c2724,kind:'iron',at:[.03,L+y,t/2+.006],squash:[1,1,.5],detail:1})
    const r=m.rnd;for(let k=0;k<26;k++){const h=.03+.13*r();m.board(.006+.014*r(),h,.0007,{c:0x5f8c8a,kind:'plain',round:1,at:[(r()-.5)*w*.86,.2+r()*(L-.4),t/2+.0003]})}
   }
   m.done(g,'Old board');stand(g,back,[x,0,foot],E(-a,0,[.035,-.03,.022][i]))
   loose('old board '+(i+1),g,{material:'wood',mass:3+i*.5,hold:[.42,.2,.86],gripTurn:E(PI/2,PI/2+.05,.04),when:home,shape:'box',lean:true,shade:{dark:.4},pile:{reach:0}})
  })
 }

 // ── The wash line ────────────────────────────────────────────────────
 // It stands so that the bench, the track and the salt still see each other.
 // Larch poles with a fork at the top. The cloth is one mesh that the wind
 // bends in the shader; taken down, each piece is folded over the arm.
 const from=V(-4.9,0,-7.75),yaw=.36,span=3.27,line=frame(from.x,from.z,yaw),RISE=1.85,SAG=.15,high=x=>RISE-SAG*4*(x/span)*(1-x/span)
 {
  const pole=(x,seed,tilt)=>{
   const m=make(seed),g=new T.Group(),H=RISE+.02;m.pipe([[0,-.1,0],[.006,.6,.004],[-.004,1.3,-.003],[0,H-.03,0]],u=>.029-.007*u,{c:0x8a7259,kind:'wood',edges:12,n:26,wear:.7})
   for(const e of [-1,1])m.pipe([[0,H-.05,0],[0,H+.01,e*.022],[0,H+.085,e*.045]],u=>.0165-.004*u,{c:0x8a7259,kind:'wood',edges:9,n:10,wear:.6});m.pipe([[0,H*.62,.022],[.004,H*.66,.034],[.01,H*.7,.056]],.006,{c:0x6e553e,kind:'bark',edges:7,n:6})
   for(let i=0;i<4;i++)m.hoop(.0235,.0042,{c:0xcdbb95,kind:'straw',at:[0,H-.075-.0084*i,0],n:22,edges:6})
   for(let i=0;i<5;i++){const a=i*1.3+seed;rock(m,.13+.04*sin(a*3),.09,.11,{c:greys[i],detail:2,salt:i+seed,at:[sin(a)*.1,.018,cos(a)*.1],turn:[0,a,0]})}
   // A guy to a peg behind it takes the pull of the wet cloth.
   const o=tilt*.95;m.pipe([[0,H-.09,0],[o*.5,H*.5-.05,0],[o,.07,0]],.0036,{c:0xcdbb95,kind:'straw',edges:6,n:16});m.rod([o-tilt*.02,-.08,0],[o+tilt*.05,.13,0],.014,{c:0x9a7a55,kind:'wood',edges:8})
   m.done(g,'Wash pole');stand(g,line,[x,0,0],E(0,0,-tilt*.02));fixture(g,lived,true);const p=line.p(x,0,0);game.block(p.x-.03,p.z-.03,p.x+.03,p.z+.03,null,{get visible(){return lived()}})
  };pole(0,4501,-1);pole(span,4502,1)
  mark(lived,[{x:line.p(1.6,0,.15).x,z:line.p(1.6,0,.15).z,w:1.5,d:.5,a:yaw,color:0x54492c,k:.26}])
 }
 const cloths=[],wash=(()=>{
  // Every piece hangs from its own middle, so it can go to any free place.
  const m=make(4520),stripe=(v,a,b)=>v>a&&v<b,soft=(x,d,w,n=3)=>.011*sin(x/w*PI*n*2+1)*min(1,d*5)+.006*sin(x/w*PI*(n*4+1)+d*4)
  const dip=(x,w)=>.016*(1-(2*x/w)**2),pins=(w,list)=>{for(const x of list)for(const e of [-1,1])m.board(.0115,.074,.0085,{c:0xc9a271,kind:'wood',way:'y',sheet:true,at:[x,.012,e*.0062],turn:[e*.05,0,0],wear:.6,edge:.002})}
  const piece=[]
  const add=(id,draw,w,h,o)=>{m.done(null,'spare');draw(m);const g=m.done(null,id).children[0].geometry;piece.push(g);cloths.push({id,w,h,...o})}
  add('wash towel',m=>{const W=.46,L=.64;m.put(grid(26,rows(1,[[.8,.83],[.85,.9],[.92,.95]],30),(u,v)=>{const x=(u-.5)*W,d=v*L;return [x*(1-.05*min(1,d*3)),-d-dip(x,W)*(1-v),soft(x,d,W)]},true,[W,L]),{c:0xe9dfc6,kind:'wool',vary:0,shade:(x,y,z,u,v)=>stripe(v,.8,.83)||stripe(v,.85,.9)||stripe(v,.92,.95)?[0x9b3a2e,1]:1});for(let i=0;i<24;i++)m.board(.0026,.03,.0012,{c:0xe9dfc6,kind:'plain',sheet:true,at:[(i/23-.5)*W*.93,-L-.013,soft((i/23-.5)*W,L,W)],edge:.0005});pins(W,[-.2,.2])},.46,.64,{x:.47,mass:.3,name:'Linen towel'})
  add('wash sheet',m=>{const W=1.04,L=.98;m.put(grid(46,rows(1,[[.925,.94],[.494,.506]],32),(u,v)=>{const x=(u-.5)*W,d=v*L;return [x*(1-.035*min(1,d*2)),-d-dip(x,W)*1.6*(1-v)*(.6+.4*abs(sin(u*PI*2))),soft(x,d,W,5)*1.5]},true,[W,L]),{c:0xf0ece1,kind:'wool',vary:0,shade:(x,y,z,u,v)=>stripe(v,.925,.94)?.8:abs(u-.5)<.004||abs(v-.5)<.006?.93:1});pins(W,[-.49,-.01,.49])},1.04,.98,{x:1.3,mass:.7,name:'Bed linen'})
  add('wash shirt',m=>{// By its tail, as it dries without marks.
   const W=.5,bar=[[.36,.64]],check=(n,k)=>(x,y,z,u,v)=>{const a=abs(u*n%1-.5)<.14,b=abs(v*k%1-.5)<.14;return a&&b?[0x4a6a86,1]:a||b?[0x93a9b6,1]:1},wide=v=>v<.12?.94+.5*v:v<.8?1:1-.62*((v-.8)/.2)**2.2
   for(const e of [-1,1])m.put(grid(rows(9,bar),rows(12,bar),(u,v)=>{const x=(u-.5)*W*wide(v),d=v*.66+.03*cos((u-.5)*5)*(1-v);return [x,-d-dip(x,W)*(1-v),soft(x,d,W)+e*(.004+.02*sin(v*PI)*(1-(2*u-1)**4))]},true,[W,.66]),{c:0xe4e0d2,kind:'wool',vary:0,shade:check(9,12)})
   for(const e of [-1,1])m.put(grid(rows(6,bar),rows(8,bar,20),(u,v)=>{const a=u*TAU,r=.068-.024*v,l=v*.44;return [e*(.215+.05*v+.035*sin(v*3)+cos(a)*r*.9),-.5-l,sin(a)*r*.42+.012*sin(l*9)]},false,[.36,.44]),{c:0xe4e0d2,kind:'wool',vary:0,shade:(x,y,z,u,v)=>y<-.905?[0x6f8595,1]:check(6,8)(x,y,z,u,v)})
   m.put(grid(rows(8,bar),4,(u,v)=>{const a=u*TAU;return [cos(a)*(.082-.01*v),-.655-v*.04-.012*cos(a*2),sin(a)*.034]},false,[.4,.04]),{c:0xd9d4c4,kind:'wool',vary:0,shade:(x,y,z,u)=>abs(u*8%1-.5)<.14?[0x93a9b6,1]:1});m.board(.026,.6,.002,{c:0xd9d4c4,kind:'plain',sheet:true,at:[0,-.33,.026]});for(let i=0;i<5;i++)m.ball(.0052,{c:0xf3ead2,kind:'plain',sheet:true,squash:[1,1,.4],at:[0,-.09-.12*i,.0285],detail:1});pins(W,[-.21,.21])},.5,.94,{x:2.2,mass:.35,name:'Checked shirt'})
  add('wash socks',m=>{for(const e of [-1,1]){const P=v=>v<.62?[0,-v/.62*.27,0]:(a=>[0,-.27-.045*sin(a),.045-.045*cos(a)])((v-.62)/.38*PI*.5),C=new T.CatmullRomCurve3([V(0,0,0),V(0,-.1,0),V(0,-.21,-.004),V(0,-.262,.012),V(0,-.285,.062),V(0,-.288,.12),V(0,-.284,.152)])
   m.put(grid(18,30,(u,v)=>{const p=C.getPoint(v),d=C.getTangent(v),a=u*TAU,r=(v<.06?.036:.034+.006*Math.exp(-((v-.52)**2)*60))*(v>.9?Math.sqrt(max(.02,1-((v-.9)/.1)**2)):1);return [e*.052+cos(a)*r*.62,p.y+sin(a)*r*-d.z,p.z*e*.0+p.z+sin(a)*r*d.y*-1]},false),{c:0x8b8578,kind:'wool',vary:0,shade:(x,y,z,u,v)=>v<.12?.86+.2*(u*18%1<.5):v>.86||v>.46&&v<.6&&z<.02?[0x9a4030,1]:stripe(v,.15,.18)||stripe(v,.21,.24)?[0xe2d6b6,1]:1});pins(.1,[e*.052])}},.2,.3,{x:2.86,mass:.12,name:'Wool socks',thick:.09})
  // Put the pieces and the rope into one mesh. wash: which piece, how far below the line.
  m.pipe(Array.from({length:15},(_,i)=>{const x=i/14*span;return [x,high(x),0]}),.0042,{c:0xcdbb95,kind:'wool',edges:7,n:60});const rope=m.done(null,'rope').children[0].geometry,all=[...piece,rope]
  let nv=0,ni=0;for(const g of all){nv+=g.attributes.position.count;ni+=g.index.count}
  const out=new T.BufferGeometry(),idx=new Uint32Array(ni),who=new Float32Array(nv*2);for(const [k,n] of [['position',3],['normal',3],['color',3],['made',4]]){const a=new Float32Array(nv*n);let o=0;for(const g of all){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new T.BufferAttribute(a,n))}
  let v0=0,i0=0;all.forEach((g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){who[2*(v0+i)]=k;who[2*(v0+i)+1]=k<4?max(0,-p.getY(i)):0}for(let i=0;i<g.index.count;i++)idx[i0+i]=g.index.array[i]+v0;v0+=p.count;i0+=g.index.count})
  out.setAttribute('wash',new T.BufferAttribute(who,2));out.setIndex(new T.BufferAttribute(idx,1));out.boundingSphere=new T.Sphere(V(span/2,1.2,0),2.6);out.boundingBox=new T.Box3(V(-.3,.3,-.8),V(span+.3,2.1,.8))
  const u={spot:{value:Array.from({length:4},()=>new T.Vector3())},lean:{value:Array.from({length:4},()=>new T.Vector4())},clock:light.time,sunAt:light.sunAt,sunny:light.sunny}
  // Bend it along its length, and let small waves run down to the hem.
  const pars='attribute vec2 wash;uniform vec3 spot[4];uniform vec4 lean[4];uniform float clock;varying vec2 vWash;\n',bend=`int wK=int(wash.x+.5);vWash=vec2(0.);if(wK<4){vec4 wL=lean[wK];float d=wash.y,x=transformed.x+float(wK)*1.7,t=clock;
   float a=x*8.+t*2.9-d*5.5,b=x*15.-t*4.3+d*8.;transformed.z+=wL.x*d*(1.-.18*d)+wL.z*d*(.075*sin(a)+.034*sin(b));transformed.x+=wL.y*d+wL.z*d*.03*sin(t*2.1-d*6.+x*3.);transformed.y+=.5*d*(wL.x*wL.x+wL.y*wL.y);
   vWash=vec2(1.,wL.w);if(spot[wK].z<.5)transformed*=0.;transformed.xy+=spot[wK].xy;}`
  const base=stuff(game,true),mat=base.clone();mat.name='Wash in the wind';mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-wash'
  mat.onBeforeCompile=function(sh,r){
   base.onBeforeCompile.call(this,sh,r);Object.assign(sh.uniforms,u)
   sh.vertexShader=pars+sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    {int k=int(wash.x+.5);if(k<4){vec4 w=lean[k];float d=wash.y,x=position.x+float(k)*1.7,a=x*8.+clock*2.9-d*5.5,b=x*15.-clock*4.3+d*8.;
     float gx=w.z*d*(.6*cos(a)+.51*cos(b)),gd=w.x+w.z*(.075*sin(a)+.034*sin(b)+d*(-.41*cos(a)+.27*cos(b)));objectNormal=normalize(objectNormal+vec3(-gx,gd,0.)*objectNormal.z);}}`).replace('#include <begin_vertex>','#include <begin_vertex>\n'+bend)
   // Thin linen lets the sun through from behind, and wet linen is darker.
   sh.fragmentShader='varying vec2 vWash;uniform vec3 sunAt,sunny;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    diffuseColor.rgb*=1.-.36*vWash.y;{vec3 n=inverseTransformDirection(normal,viewMatrix);totalEmissiveRadiance+=diffuseColor.rgb*sunny*(.05+.5*max(0.,-dot(n,sunAt)))*vWash.x*(1.-.5*vWash.y);}`)}
  const o=new T.Mesh(out,mat);o.name='Wash in the wind';o.castShadow=o.receiveShadow=true;o.userData.soft=true
  o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});o.customDepthMaterial.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   // Shadows are drawn now and then, the cloth moves all the time. Set back a little it does not shade itself.
   sh.vertexShader=pars+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+bend).replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z-=projectionMatrix[2][2]*.35;')}
  o.position.copy(from);o.rotation.y=yaw;scene.add(o);o.updateMatrixWorld(true);stay.push([o,lived]);o.u=u;return o
 })()
 const lines=[.47,1.3,2.2,2.86].map((x,i)=>hands.peg('wash line '+(i+1),line.p(x,high(x),0),{yaw,r:.34,material:'cloth',when:lived,takes:t=>t.wash!=null}))
 cloths.forEach((c,i)=>{
  const m=make(4560+i),g=new T.Group(),W=[.23,.34,.27,.15][i],D=[.17,.25,.3,.09][i],N=[3,5,3,2][i]
  const look=[(u,v)=>v>.8&&v<.86||v>.9&&v<.95?[0x9b3a2e,1]:1,()=>1,(u,v)=>{const a=abs((u*9+.5)%1-.5)<.13,b=abs((v*20+.5)%1-.5)<.13;return a&&b?[0x4a6a86,1]:a||b?[0x93a9b6,1]:1},(u,v)=>u<.12||u>.9?[0x9a4030,1]:1][i]
  folded(m,{w:W,d:D,n:N,t:[.0095,.0105,.012,.026][i],c:[0xe9dfc6,0xf0ece1,0xe4e0d2,0x8b8578][i],shade:look});if(i===2){m.pipe([[-.05,.04,.13],[-.03,.049,.1],[0,.05,.088],[.03,.049,.1],[.05,.04,.13]],.0085,{c:0xd9d4c4,kind:'wool',edges:8,n:18,flat:.6});for(let k=0;k<3;k++)m.ball(.005,{c:0xf3ead2,kind:'plain',sheet:true,squash:[1,.4,1],at:[0,.0385,.06-.06*k],detail:1})}
  m.done(g,c.name);stand(g,line,[c.x,high(c.x),0]);scene.add(g);const y=N*[.0095,.0105,.012,.026][i]+.004
  const t=loose(c.id,g,{pile:false,material:i===3?'wool':'cloth',mass:c.mass,hold:[.1,-.3,-.5],when:lived,hang:V(0,0,0),startPeg:lines[i],hangLength:c.h*.62,sail:0,box:new T.Box3(V(-W/2,0,-D/2),V(W/2,y,D/2)),shade:{dark:.5},sign:'shake',
   shape:R=>[R.ColliderDesc.cuboid(W/2,y/2,D/2).setTranslation(0,y/2,0),R.ColliderDesc.cuboid(c.w/2,c.h/2,c.thick||.035).setTranslation(0,-c.h/2,0)]})
  t.wash=i;t.blown={x:0,z:0,vx:0,vz:0,rip:0,wet:0,up:null};c.t=t
  t.use=()=>{t.shook=1;hands.knock('cloth','cloth',.9,.4);sound('linen',.5);world.emit(t.wet>.3?'drop':world.sky().snow>.3?'snow':'dust',{at:g.position,n:9,dir:V(0,-.4,0),speed:.7,spread:.9})}
  t.placed=on=>{if(t.peg)sound('linen',.4,{pan:pan(g.position)});hands.shadow()}
 })
 // Wool and linen left out in the rain are soaked. Wind and warmth dry them again.
 const woollens=[cushion,wrap,...cloths.map(c=>c.t)];let damp0=-1
 function soak(){
  const w=world.sky(),now=s.day*4+s.hour,anew=now!==damp0;damp0=now
  for(const t of woollens){
   if(!t.shown)continue
   const p=t.root.position,out=w.rain&&!t.held&&world.exposed(p,t)
   t.wet=anew?+out:clamp((t.wet||0)+(out?.045:t.wet>0?-.004-.03*world.heat(p):0),0,1)
  }
 }
 function blow(dt,far){
  const w=world.sky(),stiff=w.snow>.18||w.index===1?.12:1,cam=hands.camera.position,cs=cos(yaw),sn=sin(yaw)
  for(const c of cloths){
   const t=c.t,o=t.blown,up=!!t.peg&&t.shown,g=t.root,S=wash.u.spot.value[t.wash],L=wash.u.lean.value[t.wash]
   if(o.up!==up||o.body!==t.body){// On the line the folded shape is put away.
    o.up=up;o.body=t.body;for(const k of g.children)k.visible=!up;t.colliders?.forEach((k,i)=>k.setEnabled(i?up:!up));hands.physics?.touch?.();hands.shadow()}
   S.z=+up;if(!up||far)continue
   const p=g.position;S.x=(p.x-from.x)*cs-(p.z-from.z)*sn;S.y=p.y
   world.wind(p,air);const across=air.x*sn+air.z*cs,along=air.x*cs-air.z*sn,heavy=1+1.1*(t.wet||0)
   // Somebody walking by pushes it aside.
   const dx=cam.x-p.x,dz=cam.z-p.z,X=dx*cs-dz*sn,Z=dx*sn+dz*cs,by=abs(X)<c.w/2+.2&&abs(Z)<.42?(.42-abs(Z))*2.4*-(Math.sign(Z)||1):0
   const pull=9.81/(c.h*.62)*heavy,goal=across*.42/heavy*(c.thick?.5:1);o.vz+=((goal-o.z)*pull*.55-o.vz*2.1+by*pull)*dt;o.vx+=((along*.12/heavy-o.x)*pull*.55-o.vx*2.3)*dt
   o.z=clamp(o.z+o.vz*dt,-.75,.75);o.x=clamp(o.x+o.vx*dt,-.4,.4);o.rip=damp(o.rip,(.35+air.power*1.15)*stiff/heavy*(c.thick?.35:1),1.5,dt);L.set(o.z,o.x,o.rip,damp(L.w,t.wet||0,2,dt))
   // Soaked, it drips from the hem.
   if(t.wet>.4&&p.distanceToSquared(cam)<70&&(c.drip=(c.drip||0)-dt)<0){c.drip=(.25+random())/t.wet;const u=(random()-.5)*c.w*.9;at.set(p.x+u*cs,p.y-c.h,p.z-u*sn);world.emit('drop',{at,n:1,speed:0,spread:0,floor:ground(at.x,at.z)+.005})}
   // A gust cracks the big sheet. A frozen one only knocks at its pins.
   if(c.w>.9&&air.power>1.05&&(c.snap=(c.snap||0)-dt)<0){c.snap=1.2+3*random();stiff<1?knock('wood','cloth',.1,.2,pan(p),near(p)):sound('linen',.16*near(p),{pan:pan(p)})}
   // What the finger meets follows the cloth, close by.
   if(t.body&&p.distanceToSquared(cam)<12){q.setFromAxisAngle(way.set(cs,0,-sn),-o.z*.9);q2.setFromAxisAngle(UP,yaw);q.multiply(q2);t.body.setRotation(q,false)}
  }
 }
 {// Pins in a small willow basket at the foot of the pole.
  const m=make(4580),g=new T.Group(),r=m.rnd
  for(let i=0;i<8;i++)m.hoop(.082+.0042*i,.0062,{c:i%3?0xa77f4c:0x8b6438,kind:'wicker',at:[0,.012+.0098*i,0],n:40,edges:6});m.turned([[.001,.004],[.083,.004],[.083,.0085],[.001,.0085]],{c:0x96703f,kind:'wicker',n:30})
  for(let i=0;i<18;i++){const a=i/18*TAU;m.rod([sin(a)*.079,.006,cos(a)*.079],[sin(a)*.114,.09,cos(a)*.114],.0036,{c:0x7e5a33,kind:'wicker',edges:6})}m.hoop(.116,.0082,{c:0xb48b56,kind:'wicker',at:[0,.09,0],n:44,edges:7})
  m.pipe([[-.115,.09,0],[-.105,.17,0],[0,.215,0],[.105,.17,0],[.115,.09,0]],.0062,{c:0x96703f,kind:'wicker',edges:8,n:30});m.done(g,'Pin basket');stand(g,line,[2.78,.002,.48],E(0,.5,0))
  const t=loose('pin basket',g,{material:'wicker',mass:.35,hold:[.16,-.34,-.52],when:lived,shade:{dark:.62},pile:{reach:.12}})
  cargo(hands,t,p=>hypot(p.x,p.z)<.115&&p.y>0&&p.y<.16,{most:.12})
  const place=[[-.045,.013,-.02,.2],[-.008,.0135,.01,-.12],[.032,.013,-.012,.25],[.012,.0265,.0,1.75],[-.03,.0265,.018,1.5],[.004,.040,-.006,.5]]
  place.forEach(([x,y,z,a],i)=>{
   const k=make(4590+i),h=new T.Group(),c=[0xc9a271,0xb98f5f,0xd3b182][i%3]
   k.board(.0115,.076,.0085,{c,kind:'wood',way:'y',at:[0,.038,-.0048],turn:[-.06,0,0],edge:.002,wear:.6});k.board(.0115,.076,.0085,{c,kind:'wood',way:'y',at:[0,.038,.0048],turn:[.06,0,0],edge:.002,wear:.6});k.hoop(.0062,.0013,{c:0x8b8d8a,kind:'iron',at:[0,.046,0],turn:[0,0,PI/2],n:16,edges:5})
   k.done(h,'Clothes pin');stand(h,line,[2.78,0,.48],E(0,.5,0));h.position.copy(g.localToWorld(V(x,y,z)));h.quaternion.copy(g.quaternion).multiply(E(0,a,0)).multiply(E(PI/2,0,0)).multiply(E(0,PI/2,0));h.translateY(-.038)
   loose('clothes pin '+(i+1),h,{material:'wood',mass:.012,hold:[.13,-.17,-.38],when:lived,shape:'box',shade:{dark:0},pile:t})
  })
 }

 // ── Salt ─────────────────────────────────────────────────────────────
 // A block on a stump just over the fence. Rain has washed the salt into the
 // wood, and at dusk the deer come up to it.
 const LICK=V(-7.15,0,-10.22);LICK.y=ground(LICK.x,LICK.z)
 const rust=new T.Color(0xd39b7c),clay=new T.Color(0x9d968c),salt=(()=>{
  const m=make(4600),g=new T.Group(),T0=.56,wob=a=>1+.05*sin(a*3+1)+.035*sin(a*7)
  m.put(grid(40,16,(u,v)=>{const a=u*TAU,y=-.12+v*(T0+.12),r=(.148+.075*Math.exp(-(y+.12)*9))*wob(a)*(1+.18*max(0,sin(a*4+.6))*Math.exp(-(y+.12)*7));return [sin(a)*r,y,cos(a)*r]}),{c:0x5e4835,kind:'bark',way:'y',wear:.3,shade:(x,y,z)=>{const a=Math.atan2(x,z),k=smoothstep(y,.12,T0)*smoothstep(sin(a*5+2)+.6*sin(a*11),-.2,1.2);return [tint.setHex(0x6e553f).lerp(clay,.75*k).getHex(),1]}})
  m.put(grid(40,10,(u,v)=>{const a=u*TAU,r=.148*wob(a)*(1-v)+.0001;return [sin(a)*r,T0-.028*(1-smoothstep(r,.07,.115))+.002*sin(a*9+r*60),cos(a)*r]}),{c:0xa28f78,kind:'wood',way:'x',wear:.6,shade:(x,y,z)=>{const r=hypot(x,z);return (r<.11?1.25:.72+.3*abs(sin(r*190)))}})
  m.done(g,'Salt stump');g.position.copy(LICK);g.rotation.y=.5;fixture(g,home,true)
  mark(home,[{x:LICK.x,z:LICK.z+.1,w:.75,d:.62,color:0x3b2e20,k:.68},{x:LICK.x-.1,z:LICK.z-.75,w:1.1,d:.6,color:0x42351f,k:.5}])
  const k=make(4610),h=new T.Group(),W=.108,H=.082,D=.078
  // Tongues have worn hollows into it and left the corners round.
  k.ball(W,{c:0xe9e3da,kind:'stone',way:'x',detail:14,squash:[1,H/W,D/W],at:[0,H*.96,0],vary:0,wear:0,shape:p=>{const n=5,f=1/(abs(p.x)**n+abs(p.y)**n+abs(p.z)**n)**(1/n);p.multiplyScalar(f);for(const [x,y,z,r,d] of [[.35,1.05,.2,.5,.3],[-.5,.95,.35,.42,.22],[-.1,.5,1.1,.5,.26],[.75,.3,.8,.4,.2],[-1.1,.35,-.1,.55,.22]])p.multiplyScalar(1-d*Math.exp(-((p.x-x)**2+(p.y-y)**2+(p.z-z)**2)/(r*r)));p.multiplyScalar(W*(1+.012*sin(p.x*23+p.y*17)*sin(p.z*19)+.008*sin(p.x*51+p.z*37)*sin(p.y*43)))},
   // It broke along its beds. Iron has coloured one of them, clay another.
   shade:(x,y,z)=>{const v=y*1.1+x*.22+.006*sin(x*41+z*30),k=Math.exp(-(((v+.012)/.013)**2)),g=Math.exp(-(((v-.034)/.006)**2));return [tint.setHex(0xefe9e1).lerp(rust,.42*k).lerp(clay,.4*g).getHex(),1.04+.05*sin(x*160)*sin(z*150)]}})
  k.done(h,'Salt block');h.position.copy(LICK);h.position.y+=T0-.028;h.quaternion.copy(E(0,.9,.03));scene.add(h)
  const t=loose('salt block',h,{material:'stone',mass:3.1,hold:[.06,-.3,-.54],when:home,shape:tight(.97),shade:{dark:.6,wide:1}})
  t.sign='shake';t.use=()=>{knock('stone','stone',.3,.12);world.emit('crumb',{at:h.position,n:8,dir:V(0,-1,0),speed:.4,spread:.8,color:0xf0e4dc})}
  return t
 })()

 // ── Split larch against the other house ──────────────────────────────
 // Off the ground on two poles, bark side up where it can be.
 {
  const m=make(4700),g=new T.Group(),X0=-2.5,R=.0735,Z=.25,r=dice(77);let n=0
  for(const z of [.14,.36])m.rod([X0-.12,.028,z],[X0+.98,.03,z],.032,{c:0x7b6148,kind:'bark',edges:10})
  for(const [x,h] of [[X0-.115,.72],[X0+.985,.66]])for(const z of [.14,.36])m.rod([x,-.1,z],[x+.012,h,z],.021,{c:0x8b6f51,kind:'bark',edges:9})
  m.done(g,'Wood rack');stand(g,gable,[0,0,0]);fixture(g,barn,true)
  mark(barn,[{x:gable.p(X0+.4,0,.5).x,z:gable.p(X0+.4,0,.5).z,w:.8,d:.42,a:gable.yaw,color:0x6b5133,k:.34}])
  const billet=k=>{
   // Halves, thirds and quarters, drawn round their own middle. The rings turn
   // about the heart, where the axe went through.
   const m=make(4710+k),e=dice(k*31+5),L=.34+.05*e(),open=[1.35,1.6,2.1,2.9][(k*7+3)%4]*(.94+.12*e()),R=open>PI*.66?.0725:.0725*2*cos(open/2),lift=open>PI*.66?R*.28:.0725
   const tw=.1*(e()-.5),out=(a,z)=>{const r=R*(1+.02*sin(a*7+k)+.014*sin(a*13+z*9)),x=sin(a)*r,y=cos(a)*r-lift,c=cos(tw*z/L),d=sin(tw*z/L);return [x*c-y*d,y*c+x*d,z]},heart=z=>[lift*sin(tw*z/L),-lift*cos(tw*z/L),z]
   m.put(grid(12,8,(u,v)=>out((u-.5)*open,(v-.5)*L)),{c:0x6b4a34,kind:'bark',way:'z',wear:.3})
   for(const s of [-1,1])m.put(grid(5,10,(u,v)=>{const z=(v-.5)*L,p=out(s*open/2,z),o=heart(z),w=.0022*sin(v*19+u*6+k*s)*sin(u*PI);return [lerp(o[0],p[0],u)+w*cos(open/2),lerp(o[1],p[1],u)+w,z]},s>0),{c:[0xd9ab70,0xcf9b62,0xdfb67d][k%3],kind:'wood',way:'z',wear:.25,vary:.12})
   for(const s of [-1,1])m.put(grid(12,5,(u,v)=>{const z=s*L/2,p=out((u-.5)*open,z),o=heart(z);return [lerp(o[0],p[0],v),lerp(o[1],p[1],v),z+s*.0016*sin(u*40+v*9)]},s>0),{c:0xc59a66,kind:'wood',way:'x',vary:.14,shade:(x,y,z,u,v)=>v>.97?.55:(.7+.32*abs(sin(v*R*330)))*(v<.12?.8:1),wear:.35})
   const h=new T.Group();m.done(h,'Split larch');return [h,L]
  }
  ;[6,5,6].forEach((count,row)=>{for(let i=0;i<count;i++,n++){
   const [h]=billet(n),up=.06+R+row*.1285,x=X0+.075+(row%2?R:0)+i*.1475;stand(h,gable,[x,up,Z+.03*(r()-.5)],E(0,.02*(r()-.5),r()*TAU))
   const t=loose('split larch '+(n+1),h,{material:'bark',mass:1.05,hold:[.2,-.3,-.5],when:barn,returns:2,shape:tight(.9),shade:{dark:row?0:.4},pile:{reach:.17}});t.billet=true
  }})
 }
 const worn=patches(game,marks,'haze of trodden ground')

 // ── Drawn together ───────────────────────────────────────────────────
 // All of this is made of two materials, so it takes two draws, still or moved.
 const flock=[],packs=[false,true].map(sheet=>{
  const base=stuff(game,sheet),list=[],known=new Map();let v=0,n=0
  for(const root of drawn)root.traverse(o=>{if(o.isMesh&&o.material===base&&!o.userData.flock)list.push(o)})
  const extra=sheet?leaves:[],tally=g=>{if(!known.has(g)){known.set(g,-1);v+=g.attributes.position.count;n+=g.index.count}}
  for(const o of list)tally(o.geometry);for(const l of extra)tally(l.geo.geometry)
  // The world position that rain, snow and the reflected valley need is that of the single piece.
  const mat=base.clone();mat.name=base.name+' of the north side';mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-flock'
  mat.onBeforeCompile=function(sh,r){base.onBeforeCompile.call(this,sh,r);sh.vertexShader=sh.vertexShader.replace('vYard=(modelMatrix*vec4(transformed,1.)).xyz;','vYard=(modelMatrix*batchingMatrix*vec4(transformed,1.)).xyz;').replace('vec4 site=vec4(transformed,1.);','vec4 site=batchingMatrix*vec4(transformed,1.);')}
  const all=new T.BatchedMesh(list.length+extra.length,v,n,mat),put=g=>{let k=known.get(g);if(k<0)known.set(g,k=all.addGeometry(g));return all.addInstance(k)};all.name='North side'+(sheet?' leaves':'');all.sortObjects=false;all.frustumCulled=false;all.castShadow=all.receiveShadow=true;Object.assign(all.userData,{soft:true,trim:true})
  for(const o of list){const k=put(o.geometry);all.setVisibleAt(k,false);o.layers.set(31);o.userData.flock=true;flock.push({all,o,n:k,on:false,m:new T.Matrix4().makeScale(0,0,0)})}
  for(const l of extra){l.n=put(l.geo.geometry);all.setVisibleAt(l.n,false)}
  // With colours it is drawn by another program, so it has them from the beginning.
  if(extra.length)all.setColorAt(extra[0].n,tint.set(0xffffff))
  const draw=all.onBeforeRender;let last=-1
  all.onBeforeRender=function(renderer,...a){
   if(last!==renderer.info.render.frame||!a[0]){last=renderer.info.render.frame
    for(const f of flock){
     if(f.all!==all)continue
     let on=!f.o.userData.alone;for(let o=f.o;o&&on;o=o.parent)on=o.visible
     if(on!==f.on)all.setVisibleAt(f.n,f.on=on)
     if(on&&!f.m.equals(f.o.matrixWorld)){f.m.copy(f.o.matrixWorld);all.setMatrixAt(f.n,f.m)}
    }
   }
   draw.call(this,renderer,...a)
  }
  scene.add(all);return all
 })

 // ── Ferns through the year ───────────────────────────────────────────
 const greens={male:[0x5f8a2c,0xb08a34,0x7b5a34],holly:[0x3d6b2f,0x3d6b2f,0x35592e],bladder:[0x7ba33c,0xc0a148,0x8a6a40]}
 let year=''
 function season(){
  const w=world.sky(),key=w.index+'|'+s.day+'|'+home();if(key===year)return;year=key;const leavesOf=packs[1],up=home()
  const into=(s.day%8)/8
  for(const l of leaves){
   const [a,b,c]=greens[l.f.kind],ever=l.f.kind==='holly',winter=w.index===1,spring=w.index===2
   // Autumn yellows them one frond at a time. In winter the soft ones lie flat and brown.
   l.on=up&&(l.crook?spring&&into<.7:ever||!winter||l.old>.45);l.flat=!l.crook&&!ever&&(winter?1:0);l.k=l.crook?1:spring&&!ever?.42+.58*smoothstep(into,.1,.85):1
   tint.set(a);if(w.index===0&&!ever)tint.lerp(new T.Color(b),smoothstep(l.old+into*1.1,.5,1.2)).lerp(new T.Color(c),smoothstep(l.old+into*.8,1.15,1.7));if(winter&&!ever)tint.set(c);if(spring)tint.lerp(new T.Color(0x9fc34a),ever?.08:.3)
   if(l.crook)tint.set(0xffffff);leavesOf.setVisibleAt(l.n,l.on);leavesOf.setColorAt(l.n,tint)
  }
  for(const f of ferns){f.still=0;sway(f,0)}
 }
 const turnBy=V(),Q=new T.Quaternion(),S=V()
 function sway(f,dt){
  world.wind(f.at,air);const gx=air.x*.07,gz=air.z*.07
  f.v.x+=((gx-f.lean.x)*46-f.v.x*5)*dt;f.v.z+=((gz-f.lean.z)*46-f.v.z*5)*dt;f.lean.x=clamp(f.lean.x+f.v.x*dt,-.7,.7);f.lean.z=clamp(f.lean.z+f.v.z*dt,-.7,.7)
  for(const l of f.fronds){
   if(!l.on)continue
   const w=.02*air.power*sin(world.now*2.6+l.phase),x=f.lean.x+w,z=f.lean.z-w*.6,a=hypot(x,z);turnBy.set(z,0,-x);if(a>1e-5)turnBy.multiplyScalar(1/a);else turnBy.set(1,0,0)
   q.setFromAxisAngle(turnBy,a);Q.copy(q).multiply(l.q);if(l.flat)Q.multiply(q2.setFromAxisAngle(way.set(1,0,0),.95+.2*l.old));packs[1].setMatrixAt(l.n,M.compose(l.p,Q,S.setScalar(l.s*l.k)))
  }
 }

 // ── The roof drips ───────────────────────────────────────────────────
 const middle=back.p(0,0,DRIP)
 function drip(dt){
  const w=world.sky(),thaw=w.snow>.12&&!w.night&&s.hour===1,rate=w.rain?1:thaw?.32:0,cam=hands.camera.position
  for(const d of drips){
   if(d.fall>0&&(d.fall-=dt)<=0)land(d)
   if(!rate||(d.t-=dt*rate)>0)continue
   d.p??=back.p(d.x,TOP,d.z);d.t=.32+1.1*random()*random()*2;const far=cam.distanceToSquared(d.p);if(far>150||d.fall>0)continue
   const h=hands.cast(tmp.copy(d.p).setY(2.2),way.set(0,-1,0),2.4);d.on=h?.thing||null;d.y=h?h.point.y:ground(d.p.x,d.p.z)
   if(d.on?.vessel){const v=d.on.vessel;at.set(0,lerp(v.floor,v.rim,.06+.86*v.level),0).applyMatrix4(d.on.root.matrixWorld);d.y=at.y}
   d.fall=Math.sqrt(2*(TOP-d.y)/9.81);world.emit('drop',{at:d.p,n:1,speed:0,spread:0,floor:d.y,size:1.35})
  }
 }
 function land(d){
  at.copy(d.p).setY(d.y+.006);const n=near(at),p=pan(at),o=d.on,v=o?.vessel
  if(v&&!o.held){
   const deep=v.level;world.add(o,.0045*(.014/(v.radius*v.radius)),'water');v.wave=min(1,v.wave+.3)
   if(deep<.05)tone(1900*(.94+.12*random()),.05*n,.16,0,1870,p,.001);else tone(lerp(760,1500,deep)*(.93+.14*random()),.045*n,.075,0,lerp(1100,2300,deep),p,.002)
  }else if(/tin|iron|brass|glass|ceramic/.test(o?.material||''))tone(2100*(.9+.2*random()),.03*n,.09,0,2050,p,.001)
  else breath(o&&/wood|cloth|wool/.test(o.material)?1100:2600+1400*random(),.05*n,.022,0,1.4,p)
  world.emit('drop',{at,n:2,dir:UP,speed:.75,spread:.65,floor:d.y,size:.55});if(o&&!v&&o.kind==='loose')o.watered?.(.004,'water',at)
 }

 // ── Every frame ──────────────────────────────────────────────────────
 let stage='',tock=0
 const show=()=>{
  const key=[camped(),lived(),home(),barn()].join();if(key===stage)return
  stage=key;for(const [g,when] of stay)g.visible=when();worn.sift();year='';hands.sync()
 }
 show()
 world.rules.push((dt,t)=>{
  const c=hands.camera.position,far=hypot(c.x+4,c.z+6)
  bed.tick();if((tock-=dt)<0){tock=.5;show();season();if(far<20&&lived())soak();const seen=far<32;for(const p of packs)p.visible=seen;wash.visible=seen&&lived();worn.visible=far<26&&worn.geometry.index?.count>0}
  if(far>20)return
  if(gaze>=0)lookUp(dt)
  light.tick(t);seat.tick();if(lived())blow(dt,far>17)
  if(!home())return
  drip(dt)
  for(const f of ferns){
   const d=c.distanceToSquared(f.at);if(d>90)continue
   // Skirts and trouser legs brush them too.
   const v=hands.walk.data,gap=hypot(v.x-f.at.x,v.z-f.at.z);if(gap<f.size*.9&&hypot(v.vx,v.vz)>.4)f.brush(v.vx*dt*7,v.vz*dt*7,dt*2.4)
   sway(f,min(dt,.03))
  }
 })
 // The cat and the deer ask for these.
 const seated=()=>{const o=hands.walk.seat;return o&&hypot(o.x-seatAt.x,o.z-seatAt.z)<.95?bench.root.worldToLocal(tmp.set(o.x,0,o.z)).x:null}
 const soft=[cushion,wrap],spare=[{},{},{}]
 world.perch={ok:lived,from:[-1.4,-7],get sat(){return seated()!=null},
  // The wool that nobody sits on, else a bare piece of the plank. was: where he lies now.
  spot(was){
   const me=seated();let best=null,cost=9
   const weigh=(o,x,y,z,on)=>{const c=(on?0:1.2)+(on===cushion?-.1:0)+(was?hypot(was.x-x,was.z-z):0);if(c<cost){cost=c;best=Object.assign(o,{x,y,z,on,yaw:seatAt.yaw+PI-.5})}}
   soft.forEach((t,i)=>{if(!on(t))return;const p=t.root.position,u=bench.root.worldToLocal(tmp2.copy(p)).x;if(me!=null&&abs(u-me)<.42)return;weigh(spare[i],p.x,p.y+(i?.064:.05),p.z,t)})
   if(!best){const u=me!=null&&me>0?-.5:.5;onBench(u,0,at);weigh(spare[2],at.x,at.y,at.z,null)}
   return best}}
 for(const t of soft)t.tap=()=>!!scene.userData.micio?.rise(t)
 game.lick={here:home,ok:()=>home()&&salt.shown&&!salt.held&&!salt.travel,get at(){return salt.root.position},home:LICK}
}
