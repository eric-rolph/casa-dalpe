import * as T from 'three'
import {turned} from './clasp.js'
import {V,TAU,PLAIN,WOOD,CLOTH,KNIT,METAL,HIDE,PAPER,CLAY,Model,Sheet,model,at,curve,noise,clamp,lerp} from './roomKit.js'
import {between} from './roomStove.js'
import {breath} from './sound.js'

// Whatever hangs up to dry or waits on a peg: bunches of herbs, plaits of
// onions, snowshoes, the creels up on the loft boards.
const {sin,cos,PI,min,max,abs,random,hypot,exp,sqrt}=Math,UP=V(0,1,0)
const lie=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const twine={c:0xb99a66,kind:CLOTH,r:1}

// ── Leaves ──────────────────────────────────────────────────────────────────
// Two-sided, cupped along the midrib and curled as they dry. Tip toward +y.
function leaf(L,W,{curl=1,cup=.5,toothed=0,n=6}={}){
 const P=[],U=[],I=[],row=3
 for(const side of [0,1])for(let i=0;i<=n;i++)for(let j=0;j<row;j++){
  const t=i/n,s=j-1,w=W*sin(PI*min(1,t*.94+.03)**.78)*(1+(toothed&&i%2?-toothed:0)),a=curl*t
  const x=s*w,z=cup*abs(s)*w*(.6+.4*t)+L*(1-cos(a))/max(.2,curl)*(curl?1:0),y=curl?L*sin(a)/curl:L*t
  P.push(x,y,z);U.push(j/2,t)
 }
 const m=(n+1)*row
 for(let i=0;i<n;i++)for(let j=0;j<row-1;j++){const k=i*row+j;I.push(k,k+1,k+row+1,k,k+row+1,k+row);I.push(m+k,m+k+row+1,m+k+1,m+k,m+k+row,m+k+row+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g
}
// Hung by the stems: loop at the origin, flowers at the bottom.
const plants={
 lavender:{n:34,len:.36,spread:.075,stem:0x8b8a63,leaf:0x8b957c,crumb:0x8478a6,smoke:0xd4d0dc},
 sage:{n:15,len:.34,spread:.095,stem:0x857c5f,leaf:0x93a084,crumb:0x9aa68a,smoke:0xd8dcd0},
 thyme:{n:44,len:.26,spread:.105,stem:0x7a6142,leaf:0x74794b,crumb:0x7a7d4e,smoke:0xcfcdbd},
 yarrow:{n:19,len:.37,spread:.115,stem:0x8f8550,leaf:0x86894f,crumb:0xd6b04c,smoke:0xd9d3bb},
 mint:{n:16,len:.33,spread:.085,stem:0x6d5a45,leaf:0x5e6d43,crumb:0x66744a,smoke:0xc9d2c2}
}
function bunch(kind,seed,string=0xb99a66){
 const o=plants[kind],r=noise(seed+kind.length*7)
 return model(m=>{
  const TIE=-.085,put=(g,p,dir,twist,o)=>m.put(g,{at:p,turn:new T.Quaternion().setFromUnitVectors(UP,dir).multiply(new T.Quaternion().setFromAxisAngle(UP,twist)),...o})
  for(let i=0;i<o.n;i++){
   const a=i*2.39996+seed,q=sqrt((i+.6)/o.n),d=V(cos(a),0,sin(a)),len=o.len*r(.84,1.08),fan=o.spread*q*r(.85,1.15)
   const p=[[-d.x*.013*q+r(-.002,.002),TIE+r(.028,.05),-d.z*.013*q],[d.x*.007*q,TIE,d.z*.007*q],[d.x*(.007+fan*.42),TIE-len*.45,d.z*(.007+fan*.42)],[d.x*fan*1.02+r(-.006,.006),TIE-len,d.z*fan*1.02+r(-.006,.006)]]
   const line=new T.CatmullRomCurve3(p.map(p=>V(...p)),false,'centripetal'),tint=r(.82,1.15)
   m.tube(p,t=>(kind==='thyme'?.0009:.0014)*(1.15-.5*t),{c:o.stem,r:1,sides:5,n:8,caps:false,shade:()=>tint})
   const spot=(t,out,reach=0)=>{const c=line.getPointAt(t),g=line.getTangentAt(t);return [c,g.clone().multiplyScalar(1-out).addScaledVector(V(cos(reach),.0,sin(reach)),out).normalize()]}
   const tone=()=>{const k=r(.76,1.2);return p=>k}
   if(kind==='lavender'){
    for(let j=0;j<3;j++){const w=r(0,6),[c,g]=spot(r(.24,.5),r(.2,.45),w);put(leaf(r(.022,.038),.0021,{curl:r(.3,1),n:4}),c.toArray(),g,w,{c:o.leaf,r:1,shade:tone()})}
    const [c,g]=spot(.985,0),K=r(.7,1.1);m.lathe(Array.from({length:17},(_,k)=>{const t=k/16;return [k%16?(.0032+.0022*abs(sin(t*PI*5.5)))*(1-.45*t)*K:0,t*.052*K]}),{c:0x6c6388,kind:CLAY,r:1,steps:9,at:c.toArray(),turn:new T.Quaternion().setFromUnitVectors(UP,g),shade:p=>r(.7,1.3)})
   }else if(kind==='sage'||kind==='mint'){
    const S=kind==='sage';for(let j=0;j<5;j++)for(const s of [0,PI]){const t=.26+j*.155+r(-.02,.02),w=a+s+j*PI/2+r(-.3,.3),[c,g]=spot(min(.98,t),r(.42,.72),w),k=(1.05-.09*j)*r(.8,1.1);put(leaf((S?.056:.04)*k,(S?.0125:.0125)*k,{curl:r(.5,S?1.9:1.6),cup:r(.35,.9),toothed:S?0:.14,n:7}),c.toArray(),g,PI/2-w,{c:o.leaf,r:1,shade:((q)=>p=>q)(r(.72,1.18))})}
    if(!S&&i%3===0){const [c,g]=spot(.98,0);m.lathe([[0,0],[.005,.004],[.0035,.012],[.005,.018],[.003,.028],[0,.033]],{c:0x9a8896,kind:CLAY,r:1,steps:8,at:c.toArray(),turn:new T.Quaternion().setFromUnitVectors(UP,g)})}
   }else if(kind==='thyme'){
    for(let j=0;j<11;j++){const w=j*2.4+a,t=.2+j*.073,[c,g]=spot(t,r(.4,.75),w);put(leaf(r(.006,.0095),.0024,{curl:.7,n:2}),c.toArray(),g,PI/2-w,{c:o.leaf,r:1,shade:tone()})}
    if(i%2)m.ball(.0035,{c:0x9c7b86,kind:CLAY,r:1,steps:7,rows:5,at:p[3],size:[1,1.6,1]})
   }else{
    for(let j=0;j<4;j++){const w=j*2.4+a,[c,g]=spot(.22+j*.13,r(.35,.6),w);for(const s of [-1,0,1])put(leaf(r(.022,.034),.0024,{curl:.9,n:3}),c.toArray(),g.clone().applyAxisAngle(V(cos(w+1.57),0,sin(w+1.57)),s*.3).normalize(),PI/2-w,{c:o.leaf,r:1,shade:tone()})}
    const [c,g]=spot(1,0),fl=r(.9,1.25);for(let k=0;k<13;k++){const b=k*2.4,e=.0185*sqrt(k/13)*fl,t=c.clone().add(V(cos(b)*e,-.012+e*e*22,sin(b)*e).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,-1,0),g)));if(k%2)m.rod(c.clone().addScaledVector(g,-.012).toArray(),t.toArray(),.0006,{c:o.stem,steps:4});m.ball(r(.0034,.005),{c:0xd2a63c,kind:CLAY,r:1,steps:7,rows:5,at:t.toArray(),size:[1,.62,1],shade:p=>r(.78,1.16)})}
   }
  }
  for(let j=0;j<5;j++)m.ring(.0125+.0008*sin(j*2),.0014,{...twine,c:string,steps:22,sides:6,turn:[PI/2+.08*sin(j*3),0,0],at:[0,TIE+.006-j*.0026,0]})
  m.tube([[.011,TIE,.004],[.009,-.045,.003],[.004,-.006,0],[0,.0,0],[-.004,-.006,0],[-.009,-.045,-.003],[-.011,TIE,-.004]],.0011,{...twine,c:string,sides:6,n:24});m.tube([[.012,TIE,.004],[.022,TIE-.012,.012],[.02,TIE-.035,.016]],.001,{...twine,c:string,sides:5,n:8})
 }).mesh('Bunch of '+kind)
}
function herb(kit,h,id,kind,where,yaw,when,seed,string){
 const {hands,world}=kit,o=plants[kind],L=o.len+.09,peg=hands.peg(id+' peg',h.p(...where),{yaw,r:.17,material:'wood',when,takes:t=>t.hangs||t.drapes})
 const t=kit.loose(id,h,kit.stand(h,where,0,bunch(kind,seed,string)),{material:'paper',mass:.11,when,hang:V(0,0,0),startPeg:peg,hangLength:L*.7,sail:.05,shape:'box',box:new T.Box3(V(-.05,-L,-.05),V(.05,0,.05)),upright:lie(PI/2,0,0),hold:[.16,.02,-.42],hand:[.205,-.165,-.47],grip:'shaft',gripAt:[0,-.066,0],gripAxis:[0,-1,0],gripTurn:turned([0,-1,0],[-.42,.86,-.28],[0,0,1],[-.3,.2,.9]),shade:.45})
 t.herb=kind;t.stem=true;t.hangs=true;t.burns={flare:.45,smoke:o.smoke,sound:'fire'}
 // Each touch lets a little go. The smell is all in the crumbs.
 t.shed=(n=5)=>{const p=t.root.localToWorld(V(0,-L*.7,0)),f=hands.cast(p,V(0,-1,0),3,{skip:t});breath(3600,.07*hands.near(p),.16,0,.7,hands.pan(p));kit.tell('leaves',.35,p);world.emit('leaf',{at:p,n,dir:V(0,-.3,0),speed:.22,spread:.6,color:o.crumb,size:.3,floor:f?f.point.y+.003:undefined});return f?.thing}
 t.sign='shake'
 t.act=()=>{t.svx=(t.svx||0)+between(-1,1);t.svz=(t.svz||0)+between(-1,1);t.shed()}
 t.use=()=>{t.shook=1;const on=t.shed(9);on?.season?.(kind)}
 t.tick=dt=>{if(t.shook>0){t.shook=max(0,t.shook-dt*3);if(t.held)t.root.rotateZ(.35*sin(t.shook*20)*t.shook)}}
 t.knocked=v=>{if(v>.8)t.shed(4)}
 return t
}

// ── Plaits of onions, garlic and peppers ────────────────────────────────────
const bulbs={
 onion:{n:9,flesh:0xf3e6cf,food:'crust',make:(m,r)=>{const R=r(.033,.042),H=R*r(1.65,1.85);m.lathe(curve([[0,0],[R*.3,.001],[R*.82,H*.2],[R,H*.48],[R*.72,H*.78],[R*.26,H*.94],[R*.13,H*1.12],[R*.1,H*1.5]],22),{c:0xb0662a,r:.33,steps:34,shade:p=>{const a=Math.atan2(p.x,p.z),y=p.y/H,l=.5+.5*sin(a*17+sin(y*5)*.6);return [(.82+.34*l)*(y>.98?1.25:1),(.78+.4*l)*(y>.98?1.3:1),(.7+.4*l)*(y>.98?1.4:1)]}});for(let i=0;i<9;i++)m.tube([[0,.002,0],[cos(i*.7)*.006,-.006,sin(i*.7)*.006],[cos(i*.7)*r(.008,.013),-.012,sin(i*.7)*.01]],.0005,{c:0xc9b48c,kind:CLOTH,r:1,sides:4,n:4});return H*1.4}},
 garlic:{n:10,flesh:0xf5efdf,food:'crust',make:(m,r)=>{const R=r(.024,.03),H=R*1.6,g=new T.LatheGeometry(curve([[0,0],[R*.45,.0005],[R*.92,H*.24],[R,H*.45],[R*.66,H*.76],[R*.24,H*.98],[R*.17,H*1.3],[R*.14,H*1.7]],20).map(([x,y])=>new T.Vector2(max(0,x),y)),40),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),k=1+.09*(abs(cos(a*3.5))-.55)*clamp(1-y/H,0,1)*clamp(y/H*5,0,1);p.setX(i,x*k);p.setZ(i,z*k)}g.computeVertexNormals();m.put(g,{c:0xe6dac4,r:.55,shade:p=>{const a=Math.atan2(p.x,p.z),l=.5+.5*sin(a*23+p.y*60),q=clamp(p.y/H*1.2,0,1);return [1-.2*l*q,1-.36*l*q,1-.22*l*q]}});return H*1.6}},
 pepper:{n:27,flesh:0xd9481f,food:'crust',make:(m,r)=>{const L=r(.075,.105),b=r(-.014,.014);m.tube([[0,L,0],[b*.3,L*.72,.003],[b,L*.35,.004],[b*.2,0,-.004]],t=>.0118*(t<.12?.72+.28*t/.12:1-.86*((t-.12)/.88)**1.7),{c:0x9c1f16,r:.2,sides:12,n:20,shade:p=>1+.14*sin(p.y*260+p.x*300)});m.lathe([[0,-.004],[.0106,-.003],[.0074,.002],[.0018,.006],[.0014,.02],[0,.021]],{c:0x6d7038,r:.8,steps:12,at:[0,L,0]});return L+.018}}
}
function braid(kit,h,kind,z){
 const {hands,world}=kit,o=bulbs[kind],id='B '+kind+' braid',LEN=.6,r=noise(kind.length*5+3),when=()=>h.built(),peg=hands.peg(id+' peg',h.p(-3.35,2.026,z),{yaw:h.yaw+PI/2,r:.17,material:'iron',when,takes:t=>t.hangs||t.drapes})
 const straw=kind==='pepper'?0xb59b67:0xc2a873,rope=model(m=>{
  for(let j=0;j<3;j++){const p=[];for(let i=0;i<=44;i++){const t=i/44,a=t*TAU*4.5+j*TAU/3;p.push([sin(a)*.0092,-.05-t*(LEN-.05),sin(a*2)*.0046+cos(a)*.002])}m.tube(p,t=>.0068*(1-.55*t),{c:straw,kind:CLOTH,r:1,sides:7,n:88,shade:p=>1+.16*sin(p.y*900+j)})}
  m.tube([[.004,-.055,0],[.016,-.03,0],[.012,-.004,0],[0,.004,0],[-.012,-.004,0],[-.016,-.03,0],[-.004,-.055,0]],.0042,{c:straw,kind:CLOTH,r:1,sides:7,n:26});for(let j=0;j<4;j++)m.ring(.0125,.0017,{...twine,turn:[PI/2,0,0],at:[0,-.056-j*.0032,0],steps:20,sides:6})
  for(let i=0;i<9;i++)m.tube([[0,-LEN+.01,0],[r(-.012,.012),-LEN-.025,r(-.01,.01)],[r(-.02,.02),-LEN-r(.045,.075),r(-.016,.016)]],.0011,{c:straw,kind:CLOTH,r:1,sides:5,n:6})
 }).mesh('Plait'),parts=[rope]
 for(let k=0;k<o.n;k++){
  let H=0;const mesh=model(m=>{H=o.make(m,r)}).mesh('An '+kind),a=k*2.39996+.7,y=-.1-(k/(o.n-1))*(LEN-.14),lean=kind==='pepper'?r(.3,.8):r(.5,.78),d=V(sin(a),0,cos(a)*.75)
  // Necks run up into the plait, bodies hang outward and down.
  const q=new T.Quaternion().setFromUnitVectors(UP,V(-d.x*sin(lean),cos(lean),-d.z*sin(lean)).normalize());mesh.quaternion.copy(q);mesh.position.set(d.x*.006,y,d.z*.006).sub(V(0,H,0).applyQuaternion(q));parts.push(mesh)
 }
 const g=kit.stand(h,[-3.35,2.026,z],PI/2,...parts),t=kit.loose(id,h,g,{material:kind==='pepper'?'paper':'fruit',mass:kind==='onion'?1.1:.5,when,hang:V(0,.004,0),startPeg:peg,hangLength:.42,sail:.05,shape:'box',box:new T.Box3(V(-.075,-LEN-.03,-.06),V(.075,0,.06)),upright:lie(PI/2,0,0),hold:[.17,.03,-.46],hand:[.20,-.005,-.50],grip:'shaft',gripAt:[0,-.082,0],gripAxis:[0,1,0],shade:.5})
 t.hangs=true;t.left=o.n;const show=()=>parts.forEach((p,i)=>{if(i){const on=i<=t.left;p.userData.seen=on;p.visible=on&&t.drawn!==false}});t.burns={flare:.2,smoke:0xb7ab92}
 t.sign=()=>t.left?'eat':null
 // Twist one off. The rest of the plait rustles and swings.
 t.act=t.use=()=>{if(!t.left)return
  const p=parts[t.left],mesh=new T.Mesh(p.geometry,p.material);mesh.castShadow=true;const root=new T.Group();root.add(mesh);t.left--;show();hands.store(t);kit.tell('snip',.35,g.position);hands.knock('paper','cloth',.6,.15);breath(2600,.1,.12,0,.9);t.svx=(t.svx||0)+between(-1.4,1.4);t.svz=(t.svz||0)+between(-1.2,1.2)
  world.emit('leaf',{at:p.getWorldPosition(V()),n:3,dir:V(0,-1,0),speed:.2,spread:.6,color:kind==='garlic'?0xe8ddc8:straw,size:.35});if(!t.held)give(kind,root,p.getWorldPosition(V()))
  else give(kind,root,p.getWorldPosition(V()),true)}
 const give=(kind,root,p,drop)=>{const n=hands.spawn(root,{material:'fruit',mass:kind==='onion'?.13:.05,shape:kind==='pepper'?'box':'ball',small:true,hold:[.1,-.15,-.31]});world.food(n,{bites:kind==='pepper'?2:3,flesh:o.flesh,sound:o.food});n.herb=kind;n.burns={flare:.15,smoke:0xb7ab92};n.root.position.copy(p);n.body?.setTranslation(p,true);if(!drop)hands.take(n)
  // Hot enough to breathe steam.
  if(kind==='pepper'){const eat=n.use;n.use=(...a)=>{eat(...a);setTimeout(()=>{breath(900,.18,.35,0,.5);world.emit('steam',{at:kit.camera.localToWorld(V(0,-.12,-.3)),n:7,dir:V(0,0,-1).applyQuaternion(kit.camera.quaternion),speed:.9,spread:.2,size:.8})},420)}}}
 t.keep=()=>t.left;t.restore=k=>{t.left=k??o.n;show()};t.dawn=()=>{if(t.left<o.n){t.left=min(o.n,t.left+2);show();hands.store(t)}}
 return t
}

// ── Snowshoes ───────────────────────────────────────────────────────────────
function snowshoe(kit,h,j){
 const {hands,world}=kit,L=1.18,wide=t=>.192*max(0,sin(PI*clamp(t,0,1)))**.61*(1.16-.514*t),ash={c:0xb98a55,kind:WOOD,r:.55},hide={c:0xd9bb86,kind:HIDE,r:.62},z=t=>-.59+L*t,toe=t=>.062*exp(-((t/.13)**2))
 const root=kit.stand(h,[3.4,1.75,1.409+(j?1:-1)*.248],0,model(m=>{
  const r=noise(j+50),side=[];for(let i=0;i<=26;i++){const t=.93*(1-i/26)**1.15;side.push([wide(t)*.98,toe(t),z(t)])}
  const loop=[[.013,0,z(1.045)],[.012,0,z(.99)],...side.slice(0,-1),[0,toe(0)+.004,z(0)-.004],...side.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z]),[-.012,0,z(.99)],[-.013,0,z(1.045)]]
  m.tube(loop,.0098,{...ash,flat:.82,sides:12,n:120,shade:p=>1+.13*sin(p.z*60)+(abs(p.x)<.03&&p.z<-.55?-.3:0)})
  for(const t of [.322,.596])m.box(wide(t)*2-.004,.011,.024,{...ash,c:0x9b6b3d,bevel:.003,at:[0,toe(t),z(t)]})
  m.box(.034,.024,.03,{...hide,c:0x6b4327,bevel:.004,at:[0,0,z(.955)]})
  // Rawhide, laced over and under in two directions. The middle panel leaves a hole for the toe.
  const lace=(lo,hi,step,slope,w,hole)=>{for(const s of [-1,1])for(let c=-1.4;c<1.4;c+=step){const run=[];let inside=false
   for(let i=0;i<=40;i++){const x=-.2+.4*i/40,zz=z((lo+hi)/2)+c*.5+s*slope*x,t=(zz+.59)/L,ok=t>lo&&t<hi&&abs(x)<wide(t)-.004&&!(hole&&hypot(x/.052,(t-hole)/.045)<1);if(ok)run.push([x,toe(t)+.0021*sin(i*1.9+(s>0?0:PI)),zz]);else if(run.length)break}
   if(run.length>2)m.tube([run[0],...run.filter((_,i)=>i%3===1),run.at(-1)],w,{...hide,sides:5,n:max(4,run.length>>1),shade:()=>r(.85,1.1)})}}
  lace(.03,.316,.052,.42,.0016);lace(.602,.94,.052,.5,.0016);lace(.33,.588,.074,.55,.0026,.385)
  for(const t of [.33,.43,.5,.585])m.tube([[-wide(t),toe(t),z(t)],[0,.002,z(t)],[wide(t),toe(t),z(t)]],.0024,{...hide,sides:6,n:14})
  // The toe hole is bound round, so the laces end on something.
  m.tube(Array.from({length:20},(_,i)=>{const a=i/20*TAU;return [cos(a)*.0525,.0022,z(.385)+sin(a)*.0535]}),.0033,{...hide,sides:6,n:44,closed:true,shade:p=>1+.12*sin(Math.atan2(p.z-z(.385),p.x)*22)})
  // Binding: toe strap, heel strap, a brass buckle.
  const strap={c:0x6e3522,kind:HIDE,r:.6};m.sheet(3,20,(u,v)=>{const a=PI*v;return [cos(a)*.058,.006+sin(a)*.05,z(.44)+(u-.5)*.032]},{...strap,thick:.003});m.sheet(3,26,(u,v)=>{const a=PI*(v*2-1)*.52;return [sin(a)*.052,.034+(u-.5)*.018,z(.47)+.02+cos(a)*.19]},{...strap,thick:.0028})
  m.box(.03,.004,.075,{...strap,bevel:.0014,at:[0,.005,z(.545)]});m.ring(.0095,.0016,{c:0xb98a45,kind:METAL,m:.4,r:.35,sides:7,steps:4,turn:[0,PI/2,PI/4],at:[.0565,.026,z(.44)]})
 }).mesh('Snowshoe')),id='B snowshoe '+(j+1),peg=hands.peg(id+' peg',h.p(3.392,2.316,1.409+(j?1:-1)*.248),{yaw:h.yaw-PI/2,r:.2,material:'wood',when:()=>h.built(),takes:t=>t.shoe})
 const t=kit.loose(id,h,root,{material:'wood',mass:.95,hang:V(0,.02,-.585),hangTurn:lie(PI/2,0,0),startPeg:peg,hangLength:.75,sail:.02,shape:'box',box:new T.Box3(V(-.2,-.01,-.6),V(.2,.02,.645)),hold:[.2,-.1,-.62],hand:[.235,-.155,-.54],grip:'shaft',gripAt:[.170,.001,0],gripAxis:[0,0,-1],gripOut:[1,.2,0],gripTurn:turned([0,0,-1],[-.12,.95,-.28],[1,0,0],[1,.1,.15]),shade:.4})
 t.shoe=true;t.caked=0;t.sign='shake';t.rattle=false
 // Pressed into snow it leaves its lattice and comes up caked. Clapped, it sheds.
 t.use=hit=>{
  if(hit&&hit.distance<2.2&&(hit.surface==='snow'||!hit.thing&&hit.normal.y>.6&&world.sky().snow>.25&&world.exposed(hit.point.clone().addScaledVector(UP,.06)))){t.caked=1;t.jab=1;kit.tell('snow',1,hit.point);world.emit('snow',{at:hit.point,n:16,dir:UP,speed:.5,spread:.9});for(let i=-2;i<=2;i++)world.mark('earth',hit.point.clone().add(V(-sin(kit.walk.data.yaw),0,-cos(kit.walk.data.yaw)).multiplyScalar(i*.19)),hit.normal,.15-.03*abs(i),0x9fb0c0);return}
  t.jab=1;hands.knock('wood','wood',.7,.5);breath(1900,.08,.1,.02,1)
  if(t.caked>.05){world.emit('snow',{at:t.root.position,n:Math.round(20*t.caked),dir:V(0,-1,0),speed:.4,spread:.8});const f=hands.cast(t.root.position,V(0,-1,0),2.5,{skip:t});if(f&&kit.world.inside(f.point))world.mark('wet',f.point,f.normal,.16*t.caked+.05);t.caked*=.45}else world.emit('dust',{at:t.root.position,n:3,dir:UP,speed:.2,spread:.8})}
 t.tick=dt=>{if(t.jab>0){t.jab=max(0,t.jab-dt*3.4);if(t.held)t.root.position.y-=.09*sin(t.jab*PI)}}
 t.keep=()=>Math.round(t.caked*10)/10;t.restore=k=>{t.caked=k||0}
 return t
}

// ── Creels ──────────────────────────────────────────────────────────────────
function creel(kit,h,id,where,R,H,when,seed){
 const {hands,world}=kit,body=v=>R*(.7+.3*v**.8+.05*sin(v*PI)),deep=.77,osier=[0xb27a40,0xc99355,0x8f5d2e]
 const root=kit.stand(h,where,seed*.3,model(m=>{
  const r=noise(seed),S=22,rows=Math.round(H/.0185)
  for(let j=0;j<rows;j++){const v=(j+.5)/rows,p=[],w=j%2?1:-1;for(let k=0;k<=S;k++){const a=k/S*TAU,d=body(v)+.0062*w*(k%2?1:-1);if(k<S)p.push([cos(a)*d,.012+H*v+.0016*sin(a*3+j),sin(a)*d*deep])}
   m.tube(p,.0058*r(.92,1.08),{c:osier[j%7===3?2:j%2],kind:WOOD,r:.62,sides:6,n:S*3,closed:true,shade:q=>1+.18*sin(Math.atan2(q.z,q.x)*S+j*PI)})}
  for(let k=0;k<S;k++){const a=k/S*TAU,p=[];for(let i=0;i<=5;i++){const v=i/5;p.push([cos(a)*body(v),.004+H*v*1.02,sin(a)*body(v)*deep])}m.tube(p,.0046,{c:osier[2],kind:WOOD,r:.7,sides:6,n:9})}
  // Rolled border, two canes chasing each other, and a wrapped hoop.
  for(const q of [0,PI]){const p=[];for(let k=0;k<66;k++){const a=k/66*TAU,b=a*11+q;p.push([cos(a)*(body(1)+cos(b)*.0075),H+.014+sin(b)*.0075,sin(a)*(body(1)+cos(b)*.0075)*deep])}m.tube(p,.0068,{c:osier[1],kind:WOOD,r:.6,sides:7,n:198,closed:true})}
  m.lathe([[0,.002],[body(0)*1.0,.002],[body(0)*1.03,.008],[body(0),.013],[0,.013]],{c:osier[2],kind:WOOD,r:.8,size:[1,1,deep],steps:40,shade:p=>.8+.24*abs(sin(hypot(p.x,p.z/deep)*330))})
  const hoop=[];for(let k=0;k<=18;k++){const a=k/18*PI;hoop.push([cos(a)*body(1)*1.0,H-.03+sin(a)*(R*.78+.03),0])}m.tube(hoop,.0095,{c:osier[1],kind:WOOD,r:.55,sides:10,n:46,shade:p=>.84+.24*abs(sin(p.x*150+p.y*150))})
 }).mesh('Creel'))
 const Rm=body(1),t=kit.loose(id,h,root,{material:'wicker',mass:.7+R*3,when,reach:3.5,shape:'tub',wall:.022,box:new T.Box3(V(-Rm,0,-Rm*deep),V(Rm,H+.02,Rm*deep)),hold:[.04,-.5,-.72],shade:.75})
 const contents=()=>kit.inside(t)
 t.holds=o=>o!==t&&o.size<R*2.3&&!o.vessel;t.sign=()=>t.held&&contents().length?'pour':'shake'
 t.accepts=o=>t.holds(o)?'fold':null
 // Dropped in, things find a place on the heap.
 t.accept=o=>{const n=contents().length,a=n*2.4,s=o.box.getSize(V()),long=max(s.x,s.y,s.z)>R*1.2,q=long?lie(s.z>=s.x&&s.z>=s.y?PI/2:0,0,s.x>s.y&&s.x>s.z?PI/2:0):lie(s.y>s.x&&s.y>s.z?PI/2:0,random()*6,.2*sin(n))
  // Logs and tools stand on end and lean out against the rim.
  if(long)q.premultiply(new T.Quaternion().setFromAxisAngle(UP,random()*6)).premultiply(new T.Quaternion().setFromAxisAngle(V(sin(a),0,-cos(a)),.2))
  const b=new T.Box3().copy(o.box).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)),low=b.min.y,d=long?R*.5:n%5?R*.36:0,m=long?b.getCenter(V()):V()
  kit.fit(o,t,V(cos(a)*d-m.x,.02+(long?0:.035*n**.8)-low,sin(a)*d*deep-m.z),q,'wicker');hands.knock(o.material,'wicker',.4,o.size);return true}
 t.use=()=>{const all=contents();t.tipped=1;hands.knock('wicker','wicker',.8,.4);if(!all.length){world.emit('dust',{at:root.position,n:5,dir:UP,speed:.2,spread:.8});return}
  setTimeout(()=>{for(const {o} of t.cargo||[]){o.aboard=null;o.was=null;if(o.body){o.body.setEnabled(true);o.body.setTranslation(o.root.position,true);o.body.setRotation(o.root.quaternion,true);hands.physics.awake.add(o)}}t.cargo=null
   for(const o of all){kit.unnest(o);if(o.body){o.body.setLinvel({x:-sin(kit.walk.data.yaw)*.8+between(-.3,.3),y:.2,z:-cos(kit.walk.data.yaw)*.8+between(-.3,.3)},true);hands.physics.awake.add(o)}hands.store(o)}},260)}
 t.act=()=>{hands.knock('wicker','wood',.4,.4,hands.pan(root.position),hands.near(root.position))}
 t.tick=dt=>{if(t.tipped>0){t.tipped=max(0,t.tipped-dt*1.2);if(t.held)t.root.quaternion.multiply(lie(-1.9*sin(PI*t.tipped),0,0))}}
 t.knocked=v=>{if(v>.6)breath(1700,.06*min(1,v*.3)*hands.near(root.position),.14,.02,.9)}
 return t
}

export function hangs(kit){
 const {homes,world,hands}=kit,{A,B}=homes,herbs=()=>A.built()&&(!kit.s.farm||kit.s.farm.herbs>=2),soft=/^B\/(plain|botany)$/
 // Faggio's drying rail.
 const xs=[1.057,1.436,1.864,2.33,2.667]
 kit.clear(A,...xs.map(x=>[x-.17,2.15,-2.33,x+.17,2.632,-2,/pickedHerbs/]))
 ;['lavender','thyme','sage','yarrow','mint'].forEach((kind,j)=>herb(kit,A,'A '+kind,kind,[xs[j],2.592,-2.118],A.yaw+.5*sin(j*3),herbs,j*3+2,[0xb99a66,0x8a3b2c,0xb99a66,0x55706e,0xb99a66][j]))
 // Sole's iron rail.
 kit.clear(B,[-3.52,1.2,-.74,-3.18,2.075,.54,soft],[-3.52,1.2,.66,-3.18,2.06,1.6,soft])
 braid(kit,B,'onion',-.544);braid(kit,B,'garlic',-.071);braid(kit,B,'pepper',.402)
 herb(kit,B,'B sage','sage',[-3.35,2.026,.883],B.yaw+PI/2,()=>B.built(),31);herb(kit,B,'B yarrow','yarrow',[-3.35,2.026,1.349],B.yaw+PI/2,()=>B.built(),37)
 kit.fix(B,model(m=>{for(const z of [-.544,-.071,.402,.883,1.349])m.tube([[-3.375,2.047,z],[-3.355,2.044,z],[-3.346,2.024,z],[-3.352,2.006,z],[-3.366,2.004,z]],.0042,{c:0x3f3a37,kind:METAL,r:.55,m:.3,n:18})}).mesh('Rail hooks'),B.batch('/iron'))
 kit.clear(B,[3.27,.98,.93,3.5,2.35,1.9,/^B\/(larch|plain)$/]);snowshoe(kit,B,0);snowshoe(kit,B,1)
 kit.fix(B,model(m=>{for(const s of [-1,1]){const z=1.409+s*.248;m.rod([3.47,2.296,z],[3.352,2.318,z],.0135,{c:0x8a5b32,kind:WOOD,r:.6}).ball(.0165,{c:0x8a5b32,kind:WOOD,r:.55,size:[.6,1,1],at:[3.352,2.318,z]})}}).mesh('Shoe pegs'),B.batch('/larch'))
 const loft=()=>B.built()&&kit.s.build.Bbeam>=8
 kit.clear(B,[1.39,2.645,-2.05,2.66,3.3,-1.4,/creels\/(botany|plain|larch)/])
 creel(kit,B,'B creel 1',[1.75,2.655,-1.74],.29,.31,loft,3);creel(kit,B,'B creel 2',[2.371,2.655,-1.72],.215,.23,loft,8)
 // Walking close under the bunches stirs them.
 let brushed=0
 const all=kit.things.filter(t=>t.hangs)
 world.rules.push(dt=>{if((brushed-=dt)>0)return;brushed=.12;const d=kit.walk.data,v=hypot(d.vx,d.vz);if(v<.4)return
  for(const t of all)if(t.peg&&t.shown){const x=t.root.position.x-d.x,z=t.root.position.z-d.z;if(x*x+z*z<.42&&abs((t.svx||0)+(t.svz||0))<.6){t.svx=(t.svx||0)+d.vz*.5;t.svz=(t.svz||0)+d.vx*.5;t.sx||=.01;if(random()<.25)t.shed?.(2)}}})
}
