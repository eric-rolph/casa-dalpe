import * as T from 'three'
import {ground} from './world.js'
import {snowAt} from './landscape.js'
import {dice,sculpt,capsule,melt} from './craft.js'
import {breath,tone,heard} from './sound.js'

// What the ground remembers: where a stone sat, who lived under it, and what
// became of the straw that was dropped on the fire.
const {clamp,lerp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),UP=V(0,1,0),PI=Math.PI
const rand=(a,b)=>a+Math.random()*(b-a)

export function groundwork({game,state:s,hands,world,sound}){
 const {scene}=game,shop=game.props.shop

 // ── Traces ───────────────────────────────────────────────────────────
 // One sheet of small patches that follow the turf. Four pictures: pale
 // earth with roots, flattened grass, a clean spot in the dust, and the soft
 // dark where a thing meets what it stands on.
 const art=document.createElement('canvas');art.width=art.height=512
 {
  const c=art.getContext('2d'),r=dice(4417),blob=(x,y,rad,col,a,b=.35)=>{const g=c.createRadialGradient(x,y,rad*b,x,y,rad);g.addColorStop(0,col+a);g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-rad,y-rad,2*rad,2*rad)}
  for(let i=0;i<46;i++){const a=r()*6.28,d=r()**.7*74;blob(128+Math.cos(a)*d,128+Math.sin(a)*d,26+r()*26,i%4?'#a08361':'#8a6c4c','70')}
  for(let i=0;i<420;i++){const a=r()*6.28,d=r()**.6*104,q=.6+r()**4*4;c.fillStyle=['#5b4530','#c4aa86','#7c6148','#b7a48c'][i%4]+(d>86?'70':'cc');c.beginPath();c.ellipse(128+Math.cos(a)*d,128+Math.sin(a)*d,q,q*(.5+r()*.5),r()*3,0,7);c.fill()}
  for(let i=0;i<17;i++){let x=128+(r()-.5)*120,y=128+(r()-.5)*120,a=r()*6.28;c.lineCap='round';for(let j=0;j<16;j++){a+=(r()-.5)*.8;const u=x+Math.cos(a)*7,v=y+Math.sin(a)*7;c.strokeStyle=i%3?'#e6d8b6d8':'#6d4a2ce0';c.lineWidth=(i%3?1.5:2.4)*(1-j/19);c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();x=u;y=v}}
  for(let i=0;i<900;i++){const a=r()*6.28,d=r()**.55*92,x=384+Math.cos(a)*d,y=128+Math.sin(a)*d,l=12+r()*24,b=.6+r()*.8+(i%7===0?1.6:0);c.strokeStyle=['#c9bb7a','#a9a05c','#dccf95','#8f8a4a','#b7a66a'][i%5]+'b0';c.lineWidth=.8+r()*1.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(b)*l*.5,y+Math.sin(b)*l*.5+3,x+Math.cos(b)*l,y+Math.sin(b)*l);c.stroke()}
  c.save();c.beginPath();c.rect(0,256,256,256);c.clip()
  for(let i=0;i<30;i++)blob(128,384,112,'#e9d9b8','0a',.7)
  for(let i=0;i<240;i++){const k=i%4,t=(r()-.5)*190,o=88+r()*14;c.fillStyle='#8a7458'+(i%3?'66':'99');const x=128+(k<2?t:(k===2?o:-o)),y=384+(k<2?(k?o:-o):t);c.beginPath();c.arc(x,y,.7+r()*1.6,0,7);c.fill()}
  c.restore()
  blob(384,384,124,'#1a1209','e8',.28)
 }
 const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const N=190,G=5,pos=new Float32Array(N*G*G*3),nor=new Float32Array(N*G*G*3).fill(0),uv=new Float32Array(N*G*G*2),col=new Float32Array(N*G*G*4).fill(1),index=[]
 for(let n=0;n<N;n++)for(let j=0;j<G-1;j++)for(let i=0;i<G-1;i++){const a=n*G*G+j*G+i;index.push(a,a+G,a+1,a+1,a+G,a+G+1)}
 for(let i=0;i<N*G*G;i++){col[4*i+3]=0;nor[3*i+1]=1}
 const sheet=new T.BufferGeometry(),attr=(a,n)=>new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage)
 sheet.setAttribute('position',attr(pos,3));sheet.setAttribute('normal',attr(nor,3));sheet.setAttribute('uv',attr(uv,2));sheet.setAttribute('color',attr(col,4));sheet.setIndex(index)
 const patches=new T.Mesh(sheet,new T.MeshStandardMaterial({map,vertexColors:true,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}))
 patches.name='haze of traces';patches.frustumCulled=false;patches.receiveShadow=true;patches.renderOrder=1;patches.userData.soft=patches.userData.trim=true;scene.add(patches)
 const cells={earth:[0,.5],grass:[.5,.5],clean:[0,0],shade:[.5,0]}
 let used=0
 function trace(kind){
  const n=used++;if(n>=N)throw new Error('Too many traces')
  const [cu,cv]=cells[kind],o={n,a:0,
   // y may be a number for a floor, or left out for turf.
   lay(x,z,w,d,yaw=0,y=null,up=UP){
    const c=Math.cos(yaw),q=Math.sin(yaw)
    for(let j=0;j<G;j++)for(let i=0;i<G;i++){
     const u=i/(G-1),v=j/(G-1),lx=(u-.5)*w,lz=(v-.5)*d,X=x+lx*c+lz*q,Z=z-lx*q+lz*c,k=n*G*G+j*G+i
     pos[3*k]=X;pos[3*k+2]=Z;pos[3*k+1]=(y==null?ground(X,Z):y-((X-x)*up.x+(Z-z)*up.z)/up.y)+.007
     uv[2*k]=cu+u*.5;uv[2*k+1]=cv+v*.5;nor[3*k]=up.x;nor[3*k+1]=up.y;nor[3*k+2]=up.z
    }
    for(const a of ['position','uv','normal'])sheet.attributes[a].needsUpdate=true
    return o
   },
   show(a){
    a=Math.round(a*50)/50;if(a===o.a)return;o.a=a
    for(let j=0;j<G;j++)for(let i=0;i<G;i++)col[4*(n*G*G+j*G+i)+3]=a
    sheet.attributes.color.needsUpdate=true
   }}
  return o
 }

 // ── Homes ────────────────────────────────────────────────────────────
 // Each thing waits where the packers left it. Once a stage has passed it
 // moves on with the camp, unless somebody has carried it off already.
 const tracked=[],far=t=>{const k=s.things?.[t.id];return !!k&&k.length>6&&Math.hypot(k[0]-t.home.p.x,k[2]-t.home.p.z)>.75}
 // Nudged a hand's breadth is still where somebody left it.
 const shifted=t=>{const k=s.things?.[t.id];return !!k&&k.length>6&&Math.hypot(k[0]-t.home.p.x,k[2]-t.home.p.z)>.03}
 const sites={clear:2.6,camp:[6,1,3.3],cargo:2.6,heat:1.7,path:2,Aentry:[-3,0,4.9],Bentry:[-15,-8,4.9]}
 const onSite=(k,t)=>{const r=sites[k.id];if(!r||!k.pos)return false;const [x,z,d]=Array.isArray(r)?r:[k.pos.x,k.pos.z,r],p=t.root.position;return Math.hypot(p.x-x,p.z-z)<d}
 const pick=homes=>homes.find(h=>h[0](s))||null
 const q=new T.Quaternion(),turn=y=>Array.isArray(y)?new T.Quaternion().fromArray(y):y?.isQuaternion?y:new T.Quaternion().setFromAxisAngle(UP,y||0)
 const height=([x,y,z])=>V(x,y==null?ground(x,z):y,z)
 function goods(id,root,o,homes,{roam=true,seat=.5,mark=null,busy=null,shade=true}={}){
  const first=pick(homes)||homes[0]
  root.position.copy(height(first[1]));root.quaternion.copy(turn(first[2]));scene.add(root)
  const own=o.when;let t=null
  const t0=hands.loose(id,root,{...o,when:st=>{
   if(own&&!own(st))return false
   if(!t)return true
   const h=pick(homes);if(h!==t.homeAt)rehome(t,h)
   return !!h||roam&&far(t)
  }})
  t=t0;t.homes=homes;t.homeAt=first;t.stood=null
  // Whatever was left lying on a building site is out of the picture while
  // the work goes on, and back in its spot after.
  t.work=k=>!busy?.(k)&&!(!t.peg&&onSite(k,t)&&gone(t)>=1)
  if(shade){t.seat=trace('shade');t.seatK=seat}
  if(mark){t.trace=trace(mark.kind||'earth');t.mark=mark;stamp(t)}
  tracked.push(t);return t
 }
 // Bedded in moss and earth: it lies still under any weight until a hand
 // takes it, and then whatever leaned on it is loose as well.
 const beds=new Set()
 function bed(t){
  beds.add(t);const was=t.taken
  t.taken=()=>{was?.();loosen(t);for(const o of beds)if(o.root.position.y>t.home.p.y-.02&&o.root.position.distanceToSquared(t.home.p)<((o.size+t.size)*.5)**2)loosen(o)}
  return t
 }
 function loosen(t){if(!beds.delete(t)||!t.body)return;t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);if(!t.held)hands.physics.rest(t)}
 function settleBeds(){const F=hands.physics.R.RigidBodyType.Fixed;for(const t of beds){if(!t.body||t.held)continue;if(shifted(t)||t.carried)loosen(t);else if(!t.body.isFixed()){t.body.setBodyType(F,false);hands.physics.touch()}}}
 function stamp(t){const {p}=t.home,z=t.box.getSize(V()),m=t.mark,y=Math.atan2(2*(t.home.q.w*t.home.q.y+t.home.q.x*t.home.q.z),1-2*(t.home.q.y**2+t.home.q.x**2));t.trace.lay(p.x,p.z,(m.w||z.x)*1.24,(m.d||z.z)*1.24,y,m.floor??null)}
 function rehome(t,h){
  const kept=far(t);t.homeAt=h;t.stood=null
  if(!h)return
  t.home.p.copy(height(h[1]));t.home.q.copy(turn(h[2]));hands.belongs(t)
  if(t.trace)stamp(t)
  if(kept||hands.held===t)return
  if(s.things)delete s.things[t.id]
  if(t.peg)hands.unhang(t)
  t.root.position.copy(t.home.p);t.root.quaternion.copy(t.home.q);t.root.updateMatrixWorld(true);t.was=null;t.stoodAt=null
  if(t.body){t.body.setTranslation(t.home.p,false);t.body.setRotation(t.home.q,false);t.body.setLinvel({x:0,y:0,z:0},false);t.body.setAngvel({x:0,y:0,z:0},false);hands.physics.rest(t)}
  hook(t);t.moved?.(h)
 }
 // Some of it has a peg of its own.
 function hook(t){const id=t.homeAt?.[3],g=id&&!s.things?.[t.id]&&!t.peg&&!t.held&&t.hang&&hands.pegs.find(g=>g.id===id);if(g&&!g.on)hands.hang(t,g)}
 // The turf drawn on screen and the sum it came from differ by a hair. Feel
 // for the surface once and stand each thing on it, so nothing starts buried.
 const c8=V(),foot=(t,e)=>{let y=9;const b=t.box;for(let i=0;i<8;i++)y=Math.min(y,c8.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyQuaternion(e).y);return y}
 function level(t){
  const h=t.homeAt,ph=hands.physics;if(!h||t.peg||t.held||far(t)||!t.shown||!ph?.ready(t.home.p.x,t.home.p.z))return
  const p=t.home.p
  // It may stand on boards that have not come in themselves yet.
  for(const o of ph.loose)if(o!==t&&o.shown&&!o.held&&!o.peg&&!o.body.isEnabled()&&!tracked.includes(o)&&o.root.position.distanceToSquared(p)<2.4){t.looks=0;return}
  // A ray only meets them a step or two after that.
  if((t.looks=(t.looks||0)+1)<6)return
  t.looks=0
  t.stood=h;if(t.exact||shifted(t))return
  under.copy(p).y+=.16;const hit=hands.cast(under,V(0,-1,0),.5,{skip:t});if(!hit||hit.thing)return
  // Boards and stones are not level: stand on the highest one underneath.
  let top=hit.point.y;const f=t.box;for(const [u,w] of [[.1,.1],[.9,.1],[.1,.9],[.9,.9],[.5,.1],[.5,.9],[.1,.5],[.9,.5]]){under.set(lerp(f.min.x,f.max.x,u),f.min.y,lerp(f.min.z,f.max.z,w)).applyQuaternion(t.home.q).add(p);under.y=p.y+.16;const h=hands.cast(under,V(0,-1,0),.5,{skip:t});if(h&&h.distance>0&&h.point.y<p.y+.12&&!h.thing)top=Math.max(top,h.point.y)}
  const yaw=t.home.q.clone();if(t.lie){const n=hit.normal.clone();if(n.y>.8)yaw.premultiply(new T.Quaternion().setFromUnitVectors(UP,n))}
  const y=foot(t,yaw)
  t.home.p.y=(t.lie?hit.point.y:top)-y+.0025-(t.sunk||0);t.home.q.copy(yaw)
  t.root.position.copy(t.home.p);t.root.quaternion.copy(yaw);t.root.updateMatrixWorld(true);t.was=null;t.stoodAt=null
  if(s.things)delete s.things[t.id]
  if(t.body){t.body.setTranslation(t.home.p,false);t.body.setRotation(yaw,false);ph.rest(t)}
 }
 // Weight on a hinge. It lets go of the hand and falls until something, or
 // its own balance, stops it.
 function weigh(t){
  const free=t.goal==null&&hands.grip?.thing!==t
  if(free&&!t.moving&&hands.physics){const g=t.gust({},t);if(Math.abs(g)>t.friction&&(g<0?t.value>t.min+.004:t.value<t.max-.004)){hands.physics.movers.add(t);t.moving=true}}
  t.wind=t.moving&&free?1:0
 }
 // How far a thing has gone from where it was found.
 const gone=t=>t.held||!t.shown?1:clamp((Math.hypot(t.root.position.x-t.home.p.x,t.root.position.z-t.home.p.z)-.05)/.16,0,1)
 const size=V(),under=V(),ax=V(),ay=V(),az=V()
 function seat(t){
  const p=t.root.position,moving=t.held||t.peg||t.flat||!t.shown||t.aside||!t.root.visible||t.body&&!t.body.isSleeping()&&hands.physics.awake.has(t)&&t.body.linvel().y<-.2
  if(moving){t.seat.show(0);t.stoodAt=null;return}
  if(t.stoodAt&&t.stoodAt.distanceToSquared(p)<1e-5&&t.seatTurn===t.root.quaternion.y)return
  // From just inside its own foot, so nothing piled on top is mistaken for
  // the floor.
  const base=p.y+foot(t,t.root.quaternion);t.box.getCenter(under).applyQuaternion(t.root.quaternion).add(p);under.y=base+.014
  const hit=hands.cast(under,V(0,-1,0),.6,{skip:t});if(!hit)return
  t.stoodAt=(t.stoodAt||V()).copy(p);t.seatTurn=t.root.quaternion.y
  if(hit.normal.y<.7||base-hit.point.y>.06){t.seat.show(0);return}
  t.box.getSize(size);const e=q.copy(t.root.quaternion)
  // The footprint: leave out whichever side points up, and turn the dark
  // along the longer of the other two.
  const sides=[[size.x,ax.set(1,0,0)],[size.y,ay.set(0,1,0)],[size.z,az.set(0,0,1)]];for(const o of sides)o[1].applyQuaternion(e)
  sides.sort((m,n)=>Math.abs(m[1].y)-Math.abs(n[1].y));sides.length=2;sides.sort((m,n)=>n[0]-m[0])
  const [[w,dir],[d]]=sides,yaw=Math.atan2(-dir.z,dir.x)
  const b=t.box.getCenter(V()).applyQuaternion(e).add(p)
  t.seat.lay(b.x,b.z,w*1.13+.035,d*1.2+.035,yaw,hit.point.y,hit.normal);t.seat.show(t.seatK)
 }

 // ── Who lives there ──────────────────────────────────────────────────
 // Beetles and woodlice look for the next dark place. A worm draws itself
 // down. The black salamander of these valleys only comes out in the wet.
 const {mats,kit}=shop,cast=[]
 const legs=(k,color,rows,w,y,l,r=.0007)=>{for(const z of rows)for(const e of [-1,1]){k.rod('plain',color,[e*w,y,z],[e*(w+l*.6),y+l*.3,z+.001],r,r*.8,4);k.rod('plain',color,[e*(w+l*.6),y+l*.3,z+.001],[e*(w+l),.0004,z+.003],r*.8,r*.4,4)}}
 const ball=(x,y,z)=>new T.SphereGeometry(1,16,10).scale(x,y,z)
 function beetle(){
  const k=kit(),shell=p=>new T.Color(0x2f5a34).lerp(new T.Color(0x9a6a2c),clamp(.5+.5*Math.sin(p.x*900),0,1)*.45+.2)
  k.add('glaze',shell,ball(.0062,.0048,.0098),[0,.0062,-.004]);k.add('glaze',0x7c5a2e,ball(.0048,.0036,.0042),[0,.006,.0072]);k.add('glaze',0x26201a,ball(.0029,.0025,.0034),[0,.0058,.0126])
  k.rod('plain',0x17120d,[0,.0106,-.013],[0,.0112,.003],.0003,.0003,4)
  legs(k,0x2a1c12,[-.006,.001,.0075],.005,.004,.011)
  for(const e of [-1,1])k.rod('plain',0x2a1c12,[e*.0015,.0066,.015],[e*.009,.008,.024],.0004,.0002,4)
  return k.done('insect beetle')
 }
 function louse(){
  const k=kit()
  for(let i=0;i<8;i++){const u=i/7,w=.0036*Math.sin(.5+u*2.3);k.add('plain',i%2?0x5d6166:0x74787b,ball(w,w*.62,.0016),[0,w*.35,-.006+i*.0017])}
  legs(k,0x55524c,[-.003,0,.003],.0024,.001,.003,.0003)
  return k.done('insect louse')
 }
 // Things with a spine: head first along a wavy line, sinking at the end.
 function ribbon(n,ring,profile,color,mat){
  const g=new T.BufferGeometry(),p=new Float32Array(n*ring*3),c=new Float32Array(n*ring*3),k=new T.Color(),idx=[],u=new Float32Array(n*ring*2)
  for(let i=0;i<n;i++)for(let j=0;j<ring;j++){k.set(color(i/(n-1),j/ring)).toArray(c,3*(i*ring+j));u[2*(i*ring+j)]=j/ring;u[2*(i*ring+j)+1]=i*.4;if(i)idx.push((i-1)*ring+j,i*ring+j,(i-1)*ring+(j+1)%ring,(i-1)*ring+(j+1)%ring,i*ring+j,i*ring+(j+1)%ring)}
  g.setAttribute('position',attr(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('normal',attr(new Float32Array(n*ring*3),3));g.setIndex(idx)
  const m=new T.Mesh(g,mat);m.castShadow=true;m.frustumCulled=false
  // at(u) returns the point and heading of the back at u from head to tail.
  m.userData.bend=(at)=>{
   for(let i=0;i<n;i++){const v=i/(n-1),[x,y,z,a]=at(v),[w,h]=profile(v);for(let j=0;j<ring;j++){const b=j/ring*2*PI,o=3*(i*ring+j);p[o]=x+Math.cos(a)*Math.cos(b)*w;p[o+1]=y+h+Math.sin(b)*h;p[o+2]=z-Math.sin(a)*Math.cos(b)*w}}
   g.attributes.position.needsUpdate=true;g.computeVertexNormals()
  }
  return m
 }
 const makers={
  beetle,louse,
  worm:()=>ribbon(26,7,u=>{const r=.0029*Math.min(1,Math.sin(PI*Math.min(1,u*1.02))*3)+.0002,k=Math.exp(-(((u-.27)/.05)**2));return [r*(1+.35*k),r*(1+.3*k)]},(u,b)=>Math.abs(u-.27)<.05?0xc98a72:new T.Color(0x9d5a50).lerp(new T.Color(0xc08a7c),b>.5?.7:.1),mats.glaze),
  slowworm:()=>ribbon(46,9,u=>{const r=.0088*Math.min(1,.5+u*5)*(u>.45?1-.93*((u-.45)/.55)**1.3:1);return [r,r*.86]},(u,b)=>{const top=b>.05&&b<.45;return Math.abs(b-.25)<.03?0x4a3520:top?0xb08d58:0x5a4632},mats.glaze),
  salamander(){
   // Salamandra lanzai: glossy black, broad flat head, ribs like a rope.
   const f=(x,y,z)=>{
    const a=.09*Math.sin(z*40);let d=capsule(x-a*.05,y*1.25,z,[0,.011,-.03],[0,.011,.028],.0096,.0088)+.0007*Math.sin(z*560)*(Math.abs(z)<.03?1:0)
    d=melt(d,capsule(x,y*1.5,z,[.001,.013,.036],[0,.013,.047],.0092,.0075),.008)
    d=melt(d,capsule(x,y,z,[.002,.009,-.034],[.014,.004,-.082],.0066,.0016),.008)
    for(const [e,zz,b] of [[1,.021,.013],[-1,.017,.013],[1,-.024,-.012],[-1,-.02,-.014]]){d=melt(d,capsule(x,y,z,[e*.006,.009,zz],[e*.018,.007,zz+b*.4],.0031,.0025),.004);d=melt(d,capsule(x,y,z,[e*.018,.007,zz+b*.4],[e*.024,.0016,zz+b],.0024,.0021),.002)}
    return d
   }
   const k=kit(),g=sculpt(f,[-.03,-.002,-.088,.03,.026,.06],.0021)
   k.add('glaze',(p,n)=>p.y<.005?0x2a2a2c:n.y>.8?0x1b1c20:0x101114,g);for(const e of [-1,1])k.add('glaze',0x050505,ball(.0019,.0019,.0019),[e*.0062,.0137,.0465]);return k.done('insect salamander')
  }
 }
 const pool={}
 const take=kind=>{const list=pool[kind]??=[];let o=list.find(o=>!o.on);if(!o&&list.length<(kind==='louse'?6:2)){const m=makers[kind]();m.traverse(k=>{k.userData.soft=k.userData.trim=true});m.visible=false;scene.add(m);o={kind,mesh:m,on:false};list.push(o);cast.push(o)}return o}
 function reveal(kind,at,floor=null){
  const cold=world.sky().index===3||world.sky().snow>.35
  if(cold&&kind!=='worm')return false
  if(kind==='salamander'&&!world.sky().rain)kind='beetle'
  let any=false
  for(let i=0;i<(kind==='louse'?5:1);i++){
   const o=take(kind);if(!o)continue
   any=true;const a=rand(0,6.28),r=kind==='louse'?rand(.02,.09):rand(0,.04)
   Object.assign(o,{on:true,x:at.x+Math.cos(a)*r,z:at.z+Math.sin(a)*r,floor,yaw:rand(0,6.28),age:-rand(.1,.5),go:0,phase:rand(0,6),life:{beetle:7,louse:rand(3.5,6),worm:5.5,slowworm:9,salamander:14}[kind],trail:[]})
   o.mesh.visible=true;place(o,0)
  }
  return any
 }
 const floorAt=(o,x,z)=>o.floor??ground(x,z)
 function place(o,dt){
  const {kind:k}=o,speed={beetle:.085,louse:.03,worm:.012,slowworm:.07,salamander:.022}[k]
  o.age+=dt
  // A moment of stillness in the sudden light, then away.
  const out=o.age<0?0:k==='beetle'&&Math.sin(o.age*2.1+o.phase)>.72?0:smoothstep(o.age,0,.4)
  o.go+=dt*speed*out
  o.yaw+=dt*out*(k==='slowworm'?1.1*Math.cos(o.go*42):Math.sin(o.age*1.7+o.phase)*1.3)
  const away=hands.camera.position,home=Math.atan2(o.x-away.x,o.z-away.z);let d=home-o.yaw;d-=2*PI*Math.round(d/2/PI);o.yaw+=d*dt*.35*out
  o.x+=Math.sin(o.yaw)*dt*speed*out;o.z+=Math.cos(o.yaw)*dt*speed*out
  const sink=smoothstep(o.age,o.life-1.1,o.life),y=floorAt(o,o.x,o.z)
  if(o.mesh.userData.bend){
   const len=k==='worm'?.105*(1+.12*Math.sin(o.age*5)):.34
   if(!o.trail.length||Math.hypot(o.x-o.trail[0][0],o.z-o.trail[0][1])>.006){o.trail.unshift([o.x,o.z,o.yaw]);if(o.trail.length>90)o.trail.pop()}
   while(o.trail.length<80){const [x,z,a]=o.trail.at(-1),b=a+(k==='worm'?.13:.09)*Math.sin(o.trail.length*.16+o.phase);o.trail.push([x-Math.sin(b)*.006,z-Math.cos(b)*.006,b])}
   o.mesh.userData.bend(u=>{const i=Math.min(o.trail.length-1,(u*len/.006)|0),[x,z,a]=o.trail[i];return [x,floorAt(o,x,z)-sink*.03*(k==='worm'?1.4-u:1.6-u)-(k==='worm'?.001:0),z,a]})
  }else{
   o.mesh.position.set(o.x,y-sink*.02,o.z);o.mesh.rotation.y=o.yaw+(out&&k!=='salamander'?.09*Math.sin(o.age*47):.05*Math.sin(o.age*3))
   if(k==='beetle'&&out>.5&&dt&&Math.random()<dt*7)breath(rand(3200,5200),.012*hands.near(o.mesh.position),.02,0,3,hands.pan(o.mesh.position))
  }
  if(o.age>o.life){o.on=false;o.mesh.visible=false}
 }

 // ── What burns ───────────────────────────────────────────────────────
 // Three flames are shared by straw, twigs and bark dropped on a fire.
 const wicks=Array.from({length:3},()=>{const g=new T.Group();g.visible=false;scene.add(g);return {g,t:null,f:world.flame(g,{size:.17,light:1.1,range:2.6})}})
 function tinder(t,{time=5,size=.17,smoke=true}={}){
  const was=t.tick;t.burnTime=time
  t.tick=(dt,now,st)=>{
   was?.(dt,now,st)
   if(t.alight){
    const w=wicks.find(w=>w.t===t);t.alight-=dt
    if(w){w.g.position.copy(t.root.position);w.f.size=size*Math.min(1,t.alight/time*2.4)}
    if(Math.random()<dt*5)world.emit('spark',{at:t.root.position,dir:UP,speed:.6,spread:.6})
    if(smoke&&Math.random()<dt*6)world.emit('smoke',{at:t.root.position,dir:UP,speed:.4,spread:.3})
    if(Math.random()<dt*7)breath(rand(1800,4200),rand(.03,.1)*hands.near(t.root.position),.02,0,1.4,hands.pan(t.root.position))
    if(t.alight<=0){t.alight=0;if(w){w.f.set(false);w.t=null;w.g.visible=false}world.mark('soot',under.copy(t.root.position).setY(ground(t.root.position.x,t.root.position.z)),UP,.11,0x15110e);hands.vanish(t)}
    return
   }
   if((t.warm=(t.warm||0)-dt)>0||t.peg)return
   t.warm=.3
   if(t.far>6||world.heat(t.root.position)<.78)return
   const w=wicks.find(w=>!w.t);if(!w||world.sky().rain&&world.exposed(t.root.position,t)&&Math.random()<.7)return
   t.alight=time;w.t=t;w.g.position.copy(t.root.position);w.g.visible=true;w.f.set(true);heard('kindle')
  }
  t.returns??=1;return t
 }
 // Eaten, snapped or put away while it burnt.
 world.rules.push(()=>{for(const w of wicks)if(w.t&&(!w.t.shown||hands.get(w.t.id)!==w.t)){w.f.set(false);w.g.visible=false;w.t.alight=0;w.t=null}})

 // ── The camp grows over what was left lying about ────────────────────
 let stage=''
 const tall={},grown={}
 const key=()=>{const f=s.farm;return f?f.clear+'|'+f.camp+'|'+f.cargo+'|'+f.base.A+'|'+f.base.B:'home'}
 const houses=[['A',-3,0,.79],['B',-15,-8,-.22]]
 function unbury(){
  const f=s.farm;if(!f)return
  for(const t of hands.things){
   if(t.kind!=='loose'||!t.shown||t.held||t.peg||t.gone!=null)continue
   const p=t.root.position,b=t.box.min.y;let y=null
   // The tent deck is laid over the grass. Whatever lay there comes up too.
   if(f.camp>=1&&Math.hypot(p.x-6,p.z-1)<2.36&&p.y+b<.17)y=.2-b
   for(const [id,x,z,a] of houses){
    // Only under a cabin that has just grown, and nothing that belongs there.
    if(!grown[id]||!(f.base[id]>=2)||p.distanceToSquared(t.home.p)<.0025)continue
    const c=Math.cos(a),q=Math.sin(a),u=(p.x-x)*c-(p.z-z)*q,w=(p.x-x)*q+(p.z-z)*c
    if(Math.abs(u)>4.25||Math.abs(w)>3.05||p.y+b>(f.base[id]>=8?.42:.9))continue
    // Out of the trench and set down beside the threshold.
    const U=(u<0?-1:1)*(1.7+Math.abs(u)*.35),W=3.9+(Math.abs(w)%1)*.5
    p.x=x+U*c+W*q;p.z=z+W*c-U*q;y=ground(p.x,p.z)+snowAt(p.x,p.z)+.02-b
   }
   if(y==null)continue
   p.y=y;t.was=null;t.stoodAt=null
   if(t.body){t.body.setTranslation(p,true);t.body.setLinvel({x:0,y:0,z:0},true);t.nudge=true}
   hands.store(t)
  }
 }
 let slow=0,late=0,again=0
 const watchers=[]
 world.rules.push((dt,now,on)=>{
  const k=key();if(k!==stage){const first=!stage;stage=k;for(const [id] of houses){const n=s.farm?.base[id];grown[id]=!first&&n!==tall[id];tall[id]=n}late=5;unbury();for(const f of watchers)f(first)}
  // The new floor takes a moment to become solid under them.
  if(late>0&&(late-=dt,(again-=dt)<0)){again=.2;unbury()}
  for(const o of cast)if(o.on)place(o,dt)
  if((slow-=dt)>0)return
  slow=.11;if(hands.physics)settleBeds()
  const eye=hands.camera.position
  for(const t of tracked){
   if(!t.hooked&&t.body){t.hooked=true;hook(t)}
   if(t.root.position.distanceToSquared(eye)>420&&t.stoodAt)continue
   if(t.stood!==t.homeAt)level(t)
   if(t.seat)seat(t)
   if(t.trace)t.trace.show((t.homeAt&&!t.mark.until?.(s)?gone(t):0)*(t.mark.a??.92))
  }
 })
 // Something kept under a stone comes to light when the stone moves.
 function under_(t,{kind=null,find=null,dust='soil',floor=null}){
  const was=t.taken
  t.taken=()=>{
   was?.()
   const p=t.home.p
   if(Math.hypot(t.root.position.x-p.x,t.root.position.z-p.z)>.09)return
   const at=V(p.x,(floor??ground(p.x,p.z))+.02,p.z)
   world.emit(dust,{at,n:7,dir:UP,speed:.5,spread:.8,size:.9});sound('soil',.35*hands.near(at),{pan:hands.pan(at)})
   if(find&&!find.found){find.found=true;t.opened=1;hands.store(find);appear(find)}
   if(kind)setTimeout(()=>reveal(Array.isArray(kind)?kind[Math.random()*kind.length|0]:kind,at,floor),160)
  }
 }
 const appear=t=>{if(t.shown)return;t.shown=true;t.root.visible=true;hands.physics?.touch();hands.shadow()}
 return {trace,goods,bed,loosen,weigh,far,gone,reveal,tinder,under:under_,appear,tracked,watch:f=>watchers.push(f),height,turn,stageKey:key}
}
