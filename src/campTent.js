import * as T from 'three'
import {ware,group,skin} from './ware.js'
import {knock,scrape,chime} from './knock.js'
import {breath,heard,tone} from './sound.js'
import {doorFold} from './doorway.js'
import {tag,pressed,rod as spar} from './pinch.js'

// The bell tent: its door, ropes, pole and pegs, and what is inside.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,abs,hypot,exp,sqrt}=Math,UP=V(0,1,0)
const rnd=(a,b)=>a+Math.random()*(b-a),AX=6,AZ=1
export function campTent({game,state:s,save,hands,world,sound,walk,lift,carve,seats}){
 const {props,scene}=game,kit=props.campKit,{canvas,tieDowns}=props.bellTent,pitched=n=>()=>!s.farm||s.farm.camp>=n
 const heardAt=p=>[hands.pan(p),hands.near(p)],box=(x,y,z,...at)=>R=>[R.ColliderDesc.cuboid(x,y,z).setTranslation(...at)]
 const wake=t=>{hands.physics?.movers.add(t);t.moving=true}

 // ── A shiver runs through the cloth and the ropes ───────────────────
 const shake={tentTime:{value:0},tentKick:{value:0},tentFrom:{value:V(AX,1.4,AZ)}}
 const patch=(m,name,head,body,uniforms)=>{
  const old=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m)
  m.onBeforeCompile=(q,r)=>{old?.call(m,q,r);if(!q.vertexShader.includes('#include <begin_vertex>'))return;Object.assign(q.uniforms,uniforms);q.vertexShader=head+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+body)}
  m.customProgramCacheKey=()=>(key?key():'')+name;m.needsUpdate=true
 }
 for(const m of new Set(canvas.children.map(o=>o.material)))if(m.side===T.DoubleSide||m===kit.valance)patch(m,'tent','uniform float tentTime,tentKick;uniform vec3 tentFrom;\n',
  `if(tentKick>.0005){vec3 q=(modelMatrix*vec4(transformed,1.)).xyz;float far=length(q.xz-vec2(6.,1.));
   if(far<2.6&&q.y>.25){float d=length(q-tentFrom),e=smoothstep(0.,.35,far)*smoothstep(3.75,3.2,q.y);
   transformed+=objectNormal*e*tentKick*(.03*sin(d*7.5-tentTime*24.)+.012*sin(d*17.-tentTime*41.+q.y*5.));}}`,shake)
 let kick=0
 const shiver=(from,k)=>{shake.tentFrom.value.copy(from);kick=Math.min(1.4,kick+k)}

 // ── Door ────────────────────────────────────────────────────────────
 // Each leaf hangs from the peak of the opening. Its lace falls when pulled.
 lift([4.6,.04,3.297,7.4,2.42,3.9],{name:'Old door',within:canvas}).removeFromParent()
 for(const x of [5.455,6.545])try{lift([x-.2,.98,3.18,x+.2,1.4,3.58],{name:'Old tie',within:canvas}).removeFromParent()}catch{}
 // The deepest pleats reach back past the side panels, so what is left of
 // them is found by its shape and folded away.
 for(const o of canvas.children){
  if(!o.isMesh||o.material!==kit.linen)continue
  const p=o.geometry.attributes.position,ix=o.geometry.index,n=(ix?ix.count:p.count)/3,m=V(),q=V(),id=k=>ix?ix.getX(k):k
  for(let i=0;i<n;i++){
   const y=(p.getY(id(3*i))+p.getY(id(3*i+1))+p.getY(id(3*i+2)))/3
   m.set((p.getX(id(3*i))+p.getX(id(3*i+1))+p.getX(id(3*i+2)))/3,y,(p.getZ(id(3*i))+p.getZ(id(3*i+1))+p.getZ(id(3*i+2)))/3);o.localToWorld(m)
   if(m.z<3.12||m.z>3.6||abs(m.x-6)>1.35||m.y>2.4)continue
   const e=Math.sign(m.x-6)||1,at=(2.352-m.y)/2.21;let far=9
   for(let u=0;u<=80;u++)for(let d=-.045;d<.03;d+=.011){const a=doorFold(e,u/80,clamp(at+d,0,1));far=Math.min(far,(a[0]-m.x)**2+(a[1]-m.y)**2+(a[2]-m.z)**2)}
   if(far>.0004)continue
   if(ix){ix.setX(3*i+1,ix.getX(3*i));ix.setX(3*i+2,ix.getX(3*i))}else for(const k of [1,2])p.setXYZ(3*i+k,p.getX(3*i),p.getY(3*i),p.getZ(3*i))
  }
  if(ix)ix.needsUpdate=true;p.needsUpdate=true
 }
 const NU=22,NV=22,leaves=[]
 const seamStuff=['leather',{c:0x8d5c38}]
 // Thin cloth lies in its own shadow. Setting the caster back a few
 // centimetres along the light keeps ripples off it.
 const behind=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});behind.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z+=.0021*gl_Position.w;')}
 for(const e of [-1,1]){
  const g=new T.PlaneGeometry(1,1,NU,NV),p=g.attributes.position,uv=g.attributes.uv
  for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++)uv.setXY(j*(NU+1)+i,.57*i/NU,2.39*j/NV)
  const cloth=new T.Mesh(g,kit.linen);cloth.name='Tent door cloth';cloth.castShadow=cloth.receiveShadow=true;cloth.frustumCulled=false
  // A rolled hem on the free edge and the foot.
  const RN=NU+NV,hg=new T.CylinderGeometry(1,1,1,6,RN,true),hem=new T.Mesh(hg);hem.name='Tent door hem';hem.castShadow=true;hem.frustumCulled=false;cloth.customDepthMaterial=hem.customDepthMaterial=behind
  {const k=ware(1).tube(seamStuff,[[0,0,0],[0,1,0]],.01,{n:6,steps:RN,caps:false}).geometry();hem.geometry=k;hem.material=skin(k)}
  const lace=ware(90+e),c=[6+e*.544,1.227,3.378]
  lace.within({at:c,rot:[0,0,e*.38]},()=>{
   for(let j=0;j<2;j++)lace.tube(seamStuff,Array.from({length:14},(_,i)=>{const a=i*PI*2/14;return [.121*sin(a),j*.03-.012+.004*sin(a*2+j),.108*cos(a)]}),.0085,{closed:true,flat:1.7,n:8,steps:44,wear:.35})
   // A bow with one long loop, and two knotted tails.
   lace.ball(seamStuff,.017,{at:[-e*.03,.004,.113],flatten:.8,wear:.4})
   for(const q of [-1,1])lace.tube(seamStuff,[[-e*.03,.004,.116],[-e*.03+q*.03,.026,.128],[-e*.03+q*.066,.018,.127],[-e*.03+q*.058,-.012,.124],[-e*.03+q*.02,-.005,.12],[-e*.03,.002,.117]],.0044,{flat:1.7,n:7,steps:24,wear:.4})
   for(const q of [-1,1])lace.tube(seamStuff,[[-e*.03,0,.117],[-e*.03+q*.012,-.05,.125],[-e*.03+q*.03,-.115-.02*q,.112],[-e*.03+q*.026,-.165-.026*q,.114]],.004,{flat:1.6,n:7,steps:14,wear:.4})
   for(const q of [-1,1])lace.ball(seamStuff,.0095,{at:[-e*.03+q*.026,-.168-.026*q,.114],wear:.5})
  })
  const tied=lace.mesh('Tent door lace')
  const lo=ware(92+e);lo.tube(seamStuff,[[6+e*1.0,1.262,3.285],[6+e*.985,1.24,3.315],[6+e*.975,1.08,3.325],[6+e*.982,.93,3.33],[6+e*.968,.79,3.335]],.0062,{flat:1.7,n:8,steps:24,wear:.35});lo.ball(seamStuff,.011,{at:[6+e*.968,.784,3.335],wear:.5})
  const hung=lo.mesh('Loose lace');hung.visible=false
  const root=new T.Group();root.name='Tent door '+(e<0?'left':'right');root.position.set(6,2.36,3.36);canvas.add(root)
  canvas.add(cloth,hem,tied,hung)
  // Where the cloth hangs: gathered at o=0, fallen shut at o=1.
  const base=new Float32Array((NU+1)*(NV+1)*6)
  for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){
   const u=i/NU,t=j/NV,a=doorFold(e,u,t),n=6*(j*(NU+1)+i)
   base[n]=a[0];base[n+1]=a[1];base[n+2]=a[2]
   base[n+3]=6+e*lerp(-.05*t,.03+.955*t,u);base[n+4]=2.356-2.176*t-.012*sin(u*PI*3+1)*t;base[n+5]=3.362+.045*smoothstep(u,.62,.95)*t+(.03*sin(u*PI*7+e+t*2)+.014*sin(u*PI*13+t*5))*t*(1-.35*t)*(1-.8*smoothstep(u,.7,.95))
  }
  const hemAt=n=>n<=NV?n*(NU+1):NV*(NU+1)+(n-NV),P=hem.geometry.attributes.position,ring=P.count/(RN+1)
  const leaf={e,cloth,hem,tied,hung,part:0,side:1,swell:0,sag:0,beat:0,out:0}
  leaf.form=(t)=>{
   const o=leaf.t.value,b=leaf.wind||{power:0,z:0,x:0},loose=smoothstep(o,.1,.7),bel=loose*(.05+.26*leaf.swell),me=walk.data
   for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){
    const u=i/NU,v=j/NV,n=j*(NU+1)+i,q=6*n,k=smoothstep(clamp(o*1.5-.5*u*(.6+.4*v)-.0*v,0,1),0,1)
    let x=lerp(base[q],base[q+3],k),y=lerp(base[q+1],base[q+4],k),z=lerp(base[q+2],base[q+5],k)
    y-=.08*sin(PI*k)*v*(1-u)
    if(loose>.01){
     // Held along the outer seam and at the peak, it bellies in between.
     const free=sin(PI*Math.min(1,v*1.02))*.75+v*v*.9,w=(1-u*u*.92)*free
     z+=bel*w*leaf.out+loose*b.power*.045*w*sin(t*5.2+v*4.4-u*3+e)+leaf.sag*w*.22
     x+=e*loose*b.power*.018*w*sin(t*4.1+v*3)
     if(leaf.part>.01){const dx=x-me.x,f=exp(-((dx/.42)**2))*leaf.part*smoothstep(v,.12,.45);x+=e*f*(.34+.22*(1-u));z+=leaf.side*f*.2*(leaf.side<0?1-smoothstep(abs(x-6),.22,.42):1)}
    }
    p.setXYZ(n,x,y,z)
   }
   p.needsUpdate=true;g.computeVertexNormals()
   for(let n=0;n<=RN;n++){const a=hemAt(n),d=n<=NV?0:1;for(let r=0;r<ring;r++){const w=r*PI*2/(ring-1);const cx=cos(w)*.0088,cy=sin(w)*.0088;P.setXYZ(n*ring+r,p.getX(a)+(d?0:cx),p.getY(a)+(d?cx:0),p.getZ(a)+cy)}}
   P.needsUpdate=true;hem.geometry.computeVertexNormals()
   const up=o<.09;tied.visible=up;hung.visible=!up
  }
  const angle=o=>e*lerp(.402,.2,o)
  const t=leaf.t=hands.axis('tent door '+(e<0?'left':'right'),{root,min:0,max:1,mass:.55,friction:.3,drag2:2.6,bounce:.05,material:'cloth',size:.7,creak:'cloth',creakEvery:.2,glowRoot:cloth,when:pitched(2),latchAt:0,latched:true,reach:2.4,
   pose:o=>{root.rotation.z=angle(o);root.updateMatrixWorld(true)},
   drag:(_,q)=>V(0,0,e*-.202).cross(V().copy(q).sub(root.getWorldPosition(V()))),
   // Gathered it is a narrow hank, fallen shut the whole leaf can be taken.
   shape:R=>{const p=[],a=-e*.2;for(const [x,y] of [[0,0],[0,-2.17],[e*.985,-2.17]])for(const z of [-.035,.06])p.push(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z);return [R.ColliderDesc.cuboid(.17,1.04,.05).setTranslation(0,-1.09,.02),R.ColliderDesc.convexHull(new Float32Array(p))]},
   sounds:{start(v,pan,o){breath(620,.3,.34,0,.6,pan);breath(1900,.14,.2,.05,.7,pan);if(o.value<.1){breath(3000,.2,.08,0,1.2,pan);heard('untie')}},stop(v,pan){breath(420,.26*v,.22,0,.6,pan)},latch(v,pan){for(let i=0;i<3;i++)breath(2600+i*300,.13,.06,i*.09,1.2,pan);heard('tie')}},
   changed(){leaf.dirty=true}})
  t.sign=()=>null
  // The free edge, at the height that was touched.
  {const rows=Array.from({length:NV-7},(_,j)=>(j+4)*(NU+1));t.knob=p=>tag(cloth,p,rows,i=>[i-3*(NU+1),i+3],{r:.009,wide:0})}
  // Letting go near the post ties it back again.
  t.rested=v=>{if(v<.12){t.latched=true;if(v>0){t.value=0;t.pose(0)}leaf.dirty=true}}
  leaves.push(leaf)
 }
 // What the ropes answer with.
 const ropes=ropeWork()

 // ── Pole ────────────────────────────────────────────────────────────
 const post=new T.Group();post.name='Tent pole';post.position.set(AX,1.35,AZ);scene.add(post)
 let thumps=0
 const snowOn=()=>kit.snowCap.visible&&s.cleared!==s.day
 const shed=()=>{
  s.cleared=s.day;save();thumps=0;kit.snowCap.visible=false;hands.shadow();sound('snow',.7)
  for(let i=0;i<16;i++){const a=i*PI/8+rnd(0,.3),at=V(AX+2.35*sin(a),1.35,AZ+2.35*cos(a));setTimeout(()=>{world.emit('snow',{at,n:9,dir:V(sin(a),-.2,cos(a)),speed:1.2,spread:.6,color:0xf4f8ff,size:2.4,box:V(.3,.1,.3)});breath(rnd(300,560),.3*hands.near(at),.4,0,.5,hands.pan(at));knock('snow','turf',.5,.4,hands.pan(at),hands.near(at));world.mark('flour',V(at.x+.3*sin(a),game.ground?.(at.x,at.z)??0,at.z+.3*cos(a)),UP,.2)},i*46*rnd(.6,1.3))}
  heard('snow slides')
 }
 const pole=hands.press('tent pole',post,{material:'wood',size:1.6,cursor:'tap',when:pitched(2),reach:1.9,shape:R=>[R.ColliderDesc.capsule(.86,.072)],
  act(h){strike(.5,h?.point||post.position)}})
 function strike(v,at){
  knock('wood','cloth',v,1.6,...heardAt(at));knock('wood','wood',v*.6,2.4,...heardAt(at));shiver(at,.35+v*.7);ropes.answer(v*.4);breath(260,.3*v,.6,.05,.5)
  if(snowOn()){thumps+=v;world.emit('snow',{at:V(6+rnd(-1,1),1.25,3.35),n:6,dir:V(0,-1,.3),speed:.5,spread:.4,color:0xf4f8ff,size:1.4,box:V(.8,.05,.05)});if(thumps>=1)setTimeout(shed,260)}
 }
 pole.accepts=o=>o.id==='mallet'?'strike':null;pole.accept=()=>{strike(1,post.position);return true}

 // ── Ropes, toggles and pegs ─────────────────────────────────────────
 function ropeWork(){
  const at=(a,r,y)=>V(AX+r*sin(a),y,AZ+r*cos(a)),lines=[],pluck={value:new Float32Array(8)},sag={value:new Float32Array(8)},time=shake.tentTime
  const holder=j=>j===1?tieDowns[0]:j===15?tieDowns[2]:tieDowns[1]
  for(let i=0;i<8;i++){const j=2*i+1,a=j*PI/8,A=at(a,2.452,1.151),B=at(a,3.06,.16);lines.push({i,j,a,A,B,dir:B.clone().sub(A).normalize(),len:A.distanceTo(B),amp:0,up:0})}
  // Old pegs and wooden blocks go. The twisted rope stays and learns to swing.
  for(const l of lines){const c=at(l.a,3.06,.1),spot=new T.Box3(V(c.x-.22,-.35,c.z-.22),V(c.x+.22,.36,c.z+.22));carve(holder(l.j).children.filter(o=>o.isMesh),b=>spot.containsBox(b),{name:'Old peg'}).removeFromParent()}
  for(const g of tieDowns)for(const o of g.children){
   if(!o.isMesh)continue
   const p=o.geometry.attributes.position,k=new Float32Array(p.count*4),q=V();let any=0
   for(let n=0;n<p.count;n++){
    q.fromBufferAttribute(p,n);const a=Math.atan2(q.x-AX,q.z-AZ),i=((Math.round((a*8/PI-1)/2)%8)+8)%8,l=lines[i],t=clamp((hypot(q.x-AX,q.z-AZ)-2.452)/(3.06-2.452),0,1),v=sin(PI*t)
    const side=V(cos(l.a),0,-sin(l.a)),up=side.cross(l.dir).multiplyScalar(-1);if(up.y<0)up.multiplyScalar(-1)
    k[4*n]=up.x*v;k[4*n+1]=up.y*v;k[4*n+2]=up.z*v;k[4*n+3]=i;any+=v
   }
   if(!any)continue
   o.geometry.setAttribute('strum',new T.BufferAttribute(k,4));o.material=o.material.clone();o.frustumCulled=false
   patch(o.material,'strum','attribute vec4 strum;uniform float tentTime,pluck[8],slack[8];\n','{int n=int(strum.w+.5);transformed+=strum.xyz*(pluck[n]*sin(tentTime*97.+strum.w)-slack[n]);}',{tentTime:time,pluck,slack:sag})
  }
  const pegG=(()=>{const k=ware(101)
   k.tube('ash',[[0,-.16,0],[0,.262,0]],t=>.0245+.0065*t-.017*Math.max(0,.3-t)*2.6,{n:14,steps:14,wear:t=>t>.93?.8:.15});k.box('ash',[.034,.02,.06],{at:[0,.206,.024],r:.006,wear:.5});k.turn('iron',[[.0325,.236],[.0338,.238,.6],[.0338,.257,.7],[.032,.259,.5]],{n:22});for(let i=0;i<9;i++)k.box('cutDark',[.0035,.003,.014],{at:[.016*sin(i*2.3),.265,.016*cos(i*1.7)],rot:[0,i,0],r:.001})
   for(let i=0;i<3;i++)k.ring('rope',.0345,.0062,{at:[0,.16+.0118*i,0],rot:[.13,0,.05*i],n:8,steps:28,ply:0});return k.geometry()})()
  const toggleG=(()=>{const k=ware(102),o=new T.Shape(),w=.082,h=.021;o.moveTo(-w,-h*.55);o.quadraticCurveTo(-w-.012,0,-w,h*.55);o.quadraticCurveTo(0,h*1.75,w,h*.55);o.quadraticCurveTo(w+.012,0,w,-h*.55);o.quadraticCurveTo(0,-h*1.2,-w,-h*.55)
   for(const x of [-.055,.055]){const e=new T.Path();e.absarc(x,.001,.0095,0,PI*2,true);o.holes.push(e)}
   k.put('beech',new T.ExtrudeGeometry(o,{depth:.016,bevelEnabled:true,bevelSize:.0045,bevelThickness:.0045,bevelSegments:3,curveSegments:10}).translate(0,0,-.008),{along:'x',wear:p=>.25+.6*smoothstep(abs(p.z),.008,.0125)*(1-abs(p.x)/.1)})
   for(const x of [-.055,.055])k.ring('rope',.0165,.0052,{at:[x,.001,0],rot:[0,0,PI/2],n:8,steps:22});return k.geometry()})()
  const tight=l=>clamp(1-(l.slid||0)/.2,0,1),hz=l=>(58+94*sqrt(.12+tight(l)))*(1+.07*(world.sky().rain?1:0))*(1-.13*l.up)
  const strum=(l,v)=>{l.amp=Math.min(1,l.amp+v);const p=l.A.clone().lerp(l.B,.4);chime(hz(l),v*1.1,'string',...heardAt(p));breath(180,.2*v*hands.near(p),.05,0,.7,hands.pan(p));if(v>.3)shiver(l.A,.12*v)}
  const settle=l=>{sag.value[l.i]=.062*(1-tight(l))**1.3+.02*l.up}
  for(const l of lines){
   const host=holder(l.j),peg=new T.Mesh(pegG,skin(pegG));peg.name='Tent peg';peg.castShadow=peg.receiveShadow=true;const foot=at(l.a,3.06,.02),lean=new T.Quaternion().setFromUnitVectors(UP,at(l.a,3.1,.26).sub(at(l.a,3,0)).normalize())
   const pr=new T.Group();pr.name='Tent peg';pr.position.copy(foot);pr.quaternion.copy(lean).multiply(new T.Quaternion().setFromAxisAngle(UP,l.a));pr.add(peg);host.add(pr);l.foot=foot.clone();l.peg=pr
   const place=()=>{pr.position.copy(l.foot).addScaledVector(UP.clone().applyQuaternion(lean),.028*l.up);settle(l)}
   const stake=l.stake=hands.press('tent peg '+l.i,pr,{material:'wood',size:.3,small:true,cursor:'tap',when:pitched(2),reach:2.1,shape:R=>[R.ColliderDesc.capsule(.1,.045).setTranslation(0,.15,0)],
    act(){knock('wood','wood',.24,.24,...heardAt(l.foot));if(l.up>.3){l.up=Math.min(1,l.up+.08);place()}}})
   stake.accepts=o=>o.id==='mallet'?'strike':null
   stake.accept=o=>{const full=l.up<.04;l.up=Math.max(0,l.up-.36);place();o.swing?.();setTimeout(()=>{knock('wood','wood',full?.75:.6,full?.2:.36,...heardAt(l.foot));tone(full?210:120+80*(1-l.up),.16,.07,0,90);world.emit('soil',{at:l.foot,n:full?2:7,dir:UP,speed:.5,spread:.8,size:.8});l.amp=Math.min(1,l.amp+.25)},90);hands.store(stake);return true}
   stake.keep=()=>l.up?Math.round(l.up*100)/100:undefined;stake.restore=k=>{l.up=typeof k==='number'?k:0;place()}
   // A wet night eases a peg or two out of the ground.
   stake.dawn=()=>{if((world.sky().rain||world.sky().index===3)&&(l.i*7+s.day*3)%5<2){l.up=Math.min(1,l.up+.45);place();hands.store(stake)}}
   const tg=new T.Mesh(toggleG,skin(toggleG));tg.name='Rope toggle';tg.castShadow=true
   const tr=new T.Group();tr.name='Rope toggle';tr.add(tg);tr.position.copy(l.A).addScaledVector(l.dir,l.len*.60);tr.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(l.dir.clone(),l.dir.clone().cross(V(cos(l.a),0,-sin(l.a))).normalize(),V(cos(l.a),0,-sin(l.a)).multiplyScalar(-1)))
   if(tr.matrixWorld.determinant()<0)tr.scale.z=-1;host.add(tr)
   l.t=hands.slide('rope toggle '+l.i,tr,{along:l.dir,min:0,max:.2,mass:.2,friction:.5,drag2:9,material:'wood',size:.18,small:true,creak:'rope',creakEvery:.12,when:pitched(2),reach:2.1,shape:box(.1,.03,.024,0,0,0),
    sounds:{start:null,stop:null},changed:v=>{l.slid=v;settle(l)},rested:()=>strum(l,.26)})
   const mid=new T.Group();mid.name='Guy rope';mid.position.copy(l.A).addScaledVector(l.dir,l.len*.31);mid.quaternion.setFromUnitVectors(UP,l.dir);host.add(mid)
   l.press=hands.press('guy rope '+l.i,mid,{material:'cloth',size:.6,cursor:'tap',when:pitched(2),reach:2.1,shape:R=>[R.ColliderDesc.capsule(l.len*.25,.026)],act(h){const v=.5+Math.random()*.2;strum(l,v);if(snowOn()&&(thumps+=.35)>=1)shed()}})
   stake.restore(s.things?.['tent peg '+l.i]?.[1]);if(l.up)place()
  }
  return {lines,strum,hz,tight,sag:sag.value,answer(v){for(const l of lines){l.amp=Math.min(1,l.amp+v*.6);setTimeout(()=>chime(hz(l),v*.22,'string',...heardAt(l.A)),l.i*24)}},
   tick(dt,t){let live=0;for(const l of lines){if(l.amp>.002){l.amp*=exp(-dt*2.7);live=1}else l.amp=0;pluck.value[l.i]=.02*l.amp}return live}}
 }

 // ── Inside ──────────────────────────────────────────────────────────
 const inside=furnish()

 // ── Every frame ─────────────────────────────────────────────────────
 const mouth=V(6,1.2,3.5);let flap=0,plank=null,wasDay=s.day
 world.rules.push((dt,t,on)=>{
  const c=hands.camera.position,d=hypot(c.x-AX,c.z-AZ)
  if(d>24||!canvas.visible){if(kick){kick=0;shake.tentKick.value=0}return}
  shake.tentTime.value=t%600;if(kick>0){kick*=exp(-dt*3.1);if(kick<.002)kick=0;shake.tentKick.value=kick}
  ropes.tick(dt,t)
  if(d>14)return
  const b=world.wind(mouth),me=walk.data,nz=me.z-3.36
  for(const l of leaves){
   const o=l.t.value;l.wind=b
   const near=o>.5&&abs(nz)<.62&&abs(me.x-6)<.95?1-abs(nz)/.62:0
   if(near>.2&&l.part<.2&&on){breath(700,.24,.35,0,.6,hands.pan(mouth));breath(2100,.1,.25,.06,.7)}
   l.part+=(Math.min(1,near*1.6)-l.part)*Math.min(1,dt*7);if(abs(nz)>.1)l.side=nz>0?-1:1
   const pushed=clamp((b.z*.8+b.x*.25),-1,1);l.swell+=(clamp(b.power,0,1.2)-l.swell)*Math.min(1,dt*2.2);l.out+=((pushed>=0?-1:1)*(.75+.25*sin(t*.7+l.e))-l.out)*Math.min(1,dt*1.8)
   l.sag=l.sag*exp(-dt*2.4)+(l.t.v||0)*dt*sin(t*3)*.8
   if(l.t.colliders?.[1]&&l.t.colliders[1].isEnabled()!==o>.5){l.t.colliders.forEach((c,i)=>c.setEnabled(!!i===o>.5));hands.physics.touch()}
   const moving=l.dirty||l.t.moving||l.part>.01||o>.1&&(b.power>.1);if(moving){l.dirty=false;l.form(t)}
   if(o>.55&&b.power>.72&&t>l.beat){l.beat=t+rnd(.5,1.9);const v=b.power-.5;breath(330,.5*v*hands.near(mouth),.09,0,.8,hands.pan(mouth));breath(1300,.24*v*hands.near(mouth),.06,.015,.7,hands.pan(mouth));l.sag+=(Math.random()<.5?-1:1)*.3*v}
  }
  // The odd board gives underfoot.
  const n=d<2.45?Math.round((me.z-AZ)/.252)+99:null
  if(n!==plank){if(n!=null&&plank!=null&&on&&[97,100,103,106].includes(n)&&Math.random()<.7)scrape('creak',rnd(.1,.2),1.1,rnd(-.2,.2),1);plank=n}
  inside.tick(dt,t,on)
 })
 for(const l of leaves){l.form(0);l.t.restored=true}
 return {leaves,ropes,pole,strike,shed,shiver,inside,get kick(){return kick}}

 function furnish(){
  const live=pitched(3),bed=kit.bedding
  // ── Rug ──
  lift([5.33,.1795,.9,6.67,.215,3.1],{name:'Old rug',within:bed,most:2e5}).removeFromParent()
  const RX=1.29,Z0=.925,LEN=2.15,NX=44
  // Two rows of points lie in the same place wherever the colour changes, so that
  // a stripe ends at a thread and not in a blur.
  const rowsZ=[0];for(let k=0;k<12;k++)for(const f of [.026,.052,.06,.112,.151,.19]){const z=.09+.19*(k-1)+f;if(z>.012&&z<LEN-.012)rowsZ.push(...f===.112||f===.151?[z]:[z,z])}rowsZ.push(LEN)
  const NR=rowsZ.length-1,rowAt=j=>rowsZ[Math.round(j)],twin=j=>j<NR&&rowsZ[j]===rowsZ[j+1];let row=0,rug=(()=>{
   const k=ware(111),red=new T.Color(0x9c4527),cream=new T.Color(0xcfb48c),deep=new T.Color(0x5e2216)
   k.sheet(['kilim',{c:0x9c4527}],(u,v)=>[(u-.5)*RX,0,rowAt(v*NR)],NX,NR,{flip:true,shade:(p,n,c)=>{const j=Math.floor(row++/(NX+1))%(NR+1),z=p.z+(twin(j)?-.002:j&&twin(j-1)?.002:0),f=((z-.09)%.19+.19)%.19,edge=abs(p.x)>RX/2-.045;c.copy(edge?deep:f<.026||f>.052&&f<.06?cream:red);return .97+.05*sin(p.x*13+z*9)}})
   const m=k.mesh('Tent rug',true);m.position.set(6,.1885,Z0);const gr=m.geometry.attributes.grain;for(let j=0;j<=NR;j++)for(let i=0;i<=NX;i++)gr.setXYZ(j*(NX+1)+i,(i/NX-.5)*RX,rowAt(j),0);m.userData.soft=true;m.userData.touch=true;m.frustumCulled=false;bed.add(m);return m
  })()
  const rp=rug.geometry.attributes.position,N1=NX+1
  const roll=new T.Group();roll.name='Rug edge';roll.position.set(6,.2,Z0+LEN);bed.add(roll)
  let dusted=0
  const on=pressed()
  const unroll=v0=>{
   // A hand on the edge turns it up a little before the roll begins.
   const v=Math.max(v0,.055*on.k)
   // Laid flat up to the fold, then wound on itself.
   const zf=LEN-v,th=.013,r0=.028
   for(let j=0;j<=NR;j++){
    const z=rowAt(j);let y=.0075,zz=z,wind=0
    if(z>zf&&v>.004){const a=z-zf,R=sqrt(r0*r0+Math.max(0,v)*th/PI),r=Math.max(r0*.8,R-a*th/(2*PI*R)),q=a/Math.max(.02,(R+r)/2);zz=zf+sin(q)*r;y=.0075+R-cos(q)*r;wind=1}
    for(let i=0;i<=NX;i++){const u=i/NX,n=j*N1+i,fr=j===0||j===NR?(i%2?.022:0)*(j?1:-1):0,rip=wind?.002*sin(u*30+z*9):.0016*sin(u*17+z*11)+.0022*Math.max(0,sin(z*3.1+u*5))+(abs(u-.5)>.485&&v<.02?.004*sin(z*8):0);rp.setXYZ(n,(u-.5)*RX+.004*sin(z*15)*(abs(u-.5)*2)**6,y+rip,zz+fr)}
   }
   rp.needsUpdate=true;rug.geometry.computeVertexNormals()
   const q=rug.geometry.attributes.normal;for(let j=0;j<NR;j++)if(twin(j))for(let i=0,a=j*N1,b=a+N1;i<=NX;i++,a++,b++){const x=q.getX(a)+q.getX(b),y=q.getY(a)+q.getY(b),z=q.getZ(a)+q.getZ(b),l=Math.hypot(x,y,z)||1;q.setXYZ(a,x/l,y/l,z/l);q.setXYZ(b,x/l,y/l,z/l)}
  }
  const edge=hands.slide('tent rug',roll,{along:V(0,0,-1),min:0,max:1.72,mass:1.1,friction:1.4,drag2:5,bounce:0,material:'cloth',size:1,creak:'cloth',creakEvery:.07,glowRoot:rug,when:live,reach:2.3,stops:[0,1.72],
   shape:box(.62,.05,.075,0,.03,-.03),sounds:{start:null,stop:v=>knock('cloth','wood',v*.6,.9,...heardAt(roll.position))},
   changed(v,quiet,sp){unroll(v);if(!quiet&&abs(sp)>.6&&dusted<=0){dusted=.3;world.emit('dust',{at:roll.getWorldPosition(V()),n:4,dir:UP,speed:.25,spread:.8,size:1,box:V(.5,.02,.05)})}},
   rested:v=>{if(v>0&&v<.06){edge.goal=0;wake(edge)}}})
  unroll(edge.value||0)
  edge.tick=dt=>{if(on.step(dt)&&edge.value<.06)unroll(edge.value)}
  // The hand lies on the roll, however thick that has become.
  edge.knob=p=>{const x=clamp(p.x-6,-.5,.5);return {at:[0,0,0],axis:[1,0,0],out:[0,.75,.66],r:.031,as:'bar',cloud:spar(.031,.24),now(a,q){on.touch();const v=Math.max(edge.value,.055*on.k),R=sqrt(.028*.028+v*.013/PI)-.031;a.set(x,-.004+.031+R*1.75,edge.value-v+R*.66).add(roll.position);bed.localToWorld(a);bed.getWorldQuaternion(q)}}}

  // ── Bed ──
  const f=ware(112),W0=6.735,W1=7.745
  for(const [x,z,h] of [[W0,-.105,.93],[W1,-.105,.93],[W0,2.105,.60],[W1,2.105,.60]]){f.tube('larch',[[x,.182,z],[x,.182+(h-.182)*.5,z],[x,h,z]],t=>.034-.004*abs(t-.4),{n:14,steps:8,wear:t=>t>.9?.8:.15});f.ball('larch',.033,{at:[x,h+.004,z],flatten:.7,wear:.7})}
  for(const [y,h] of [[.86,.07],[.70,.055]])f.box('larch',[.95,h,.026],{at:[7.24,y,-.105],r:.008});for(let i=0;i<6;i++)f.box('larch',[.058,.2,.014],{at:[6.86+i*.152,.76,-.105],r:.006});f.box('larch',[.95,.06,.026],{at:[7.24,.535,2.105],r:.008})
  for(const x of [W0,W1])f.box('larch',[.032,.135,2.16],{at:[x,.335,1],r:.009});for(let i=0;i<5;i++)for(const x of [W0,W1])f.ball('iron',.006,{at:[x+(x<7?-.017:.017),.335,.1+i*.45],scale:[.5,1,1],wear:.4})
  bed.add(f.mesh('Bed frame'))
  const springs=new T.Group();springs.name='Bed';springs.position.set(7.0,.5,1.35);bed.add(springs)
  hands.press('tent bed',springs,{material:'cloth',size:1.6,sign:'sit',when:live,reach:2,shape:box(.24,.12,.62,0,-.02,0),act(){knock('cloth','wood',.4,1.3);scrape('creak',.22,1.4);breath(700,.3,.4,0,.5);hands.sit({x:6.98,z:1.3,eye:1.13,yaw:PI/2+.5,exit:[6.22,1.3]})}})
  // ── Pillow ──
  const cot=new T.Box3(V(6.7,.5,-.2),V(7.8,.85,.62)),pr=carve(bed.children.filter(o=>o.isMesh&&o!==props.sleepKit.blanket&&o.name!=='Bed frame'),b=>cot.containsBox(b)&&b.max.x-b.min.x>.5&&b.max.y>.65,{name:'Tent pillow',pivot:V(7.24,.545,.22)}),pm=pr.children
  const parts=pm.map(o=>({p:o.geometry.attributes.position,b:o.geometry.attributes.position.array.slice(),o}))
  let dent=0,push=0,dx=0,dz=0
  const press2=()=>{for(const {p,b,o} of parts){for(let i=0;i<p.count;i++){const x=b[3*i],y=b[3*i+1],z=b[3*i+2],q=dent*exp(-(((x-dx)**2)+(z-dz)**2)/.03),r=1+dent*.05;p.setXYZ(i,x*r,(y-.02)*(1-.72*q-.1*dent)+.02,z*r)}p.needsUpdate=true}}
  const pillow=hands.loose('pillow',pr,{material:'cloth',mass:.7,shape:'box',when:live,hold:[.05,-.3,-.52],gripOut:[0,1,0],sail:.2})
  const punch=h=>{const q=h?pr.worldToLocal(V().copy(h.point)):V();dx=clamp(q.x,-.22,.22);dz=clamp(q.z,-.12,.12);push=1;const at=pr.position;knock('cloth','cloth',.7,.6,...heardAt(at));breath(300,.36,.16,0,.6,hands.pan(at));if(Math.random()<.45){world.emit('fluff',{at,n:1,dir:UP,speed:.6,spread:.5,color:0xfaf6ea,size:1.1});heard('feather')}}
  pillow.sign=()=>'strike';pillow.act=punch;pillow.use=()=>{push=1;dx=dz=0;punch()}
  // ── Coverlet ──
  const quilt=props.sleepKit.blanket,qp=quilt.geometry.attributes.position,qn=quilt.geometry.attributes.normal,QW=66,QH=82,Q1=QW+1,grid=new Float32Array(Q1*(QH+1)*3),bent=new Float32Array(grid.length),nor=new Float32Array(grid.length),flat=[]
  for(let j=0;j<QH;j++)for(let i=0;i<QW;i++){const a=i+Q1*j,b=i+Q1*(j+1);flat.push(a,b,a+1,b,b+1,a+1)}
  const fits=qp.count===flat.length&&!quilt.geometry.index
  if(fits)flat.forEach((g,n)=>{grid[3*g]=qp.getX(n);grid[3*g+1]=qp.getY(n);grid[3*g+2]=qp.getZ(n)})
  const hemRoot=new T.Group();hemRoot.name='Coverlet hem';hemRoot.position.set(7.24,.665,.69);bed.add(hemRoot)
  const fold=v=>{
   if(!fits)return
   const zf=.60+v*.5
   for(let g=0;g<grid.length;g+=3){let x=grid[g],y=grid[g+1],z=grid[g+2];const over=zf-z+.02*sin(x*9)
    if(v>.01&&over>0){const r=.021,a=over/r;if(a<PI){z=zf-sin(a)*r;y+=r-cos(a)*r}else{z=zf+(over-PI*r);y=y+2*r+.006*sin(z*21+x*13)-.012*smoothstep(over,.1,.5)}}
    bent[g]=x;bent[g+1]=y;bent[g+2]=z}
   nor.fill(0);const e1=V(),e2=V(),A=V(),B=V(),C=V()
   for(let n=0;n<flat.length;n+=3){const a=3*flat[n],b=3*flat[n+1],c=3*flat[n+2];A.fromArray(bent,a);B.fromArray(bent,b);C.fromArray(bent,c);e1.subVectors(B,A);e2.subVectors(C,A);e1.cross(e2);for(const q of [a,b,c]){nor[q]+=e1.x;nor[q+1]+=e1.y;nor[q+2]+=e1.z}}
   for(let g=0;g<nor.length;g+=3){const l=hypot(nor[g],nor[g+1],nor[g+2])||1;nor[g]/=l;nor[g+1]/=l;nor[g+2]/=l}
   flat.forEach((g,n)=>{qp.setXYZ(n,bent[3*g],bent[3*g+1],bent[3*g+2]);qn.setXYZ(n,nor[3*g],nor[3*g+1],nor[3*g+2])});qp.needsUpdate=qn.needsUpdate=true
  }
  let folded=0
  const cover=hands.slide('coverlet',hemRoot,{along:V(0,0,1),min:0,max:.62,mass:.9,friction:1.1,drag2:7,bounce:0,material:'cloth',size:1,creak:'cloth',creakEvery:.08,when:live,reach:2.2,stops:[0,.62],glowRoot:hemRoot,shape:box(.47,.075,.11,0,.035,0),sounds:{start:null,stop:v=>knock('cloth','cloth',.4*v,.9,...heardAt(hemRoot.position))},
   changed(v,quiet){if(quiet||abs(v-folded)>.006){folded=v;fold(v)}},rested(v){folded=v;fold(v)}})
  // The turned-down end of it.
  if(fits){const at=[];flat.forEach((g,n)=>{at[g]??=n});const row=[];for(let i=6;i<=QW-6;i++)row.push(at[i]);const which=n=>flat[n]
   cover.knob=p=>tag(quilt,p,row,n=>[at[which(n)+4],at[which(n)+4*Q1]],{r:.009})}
  if(cover.value)fold(cover.value)

  const chest=drawers(live,bed),boots=pair(live)
  return {edge,pillow,cover,chest,boots,punch,get dent(){return dent},tick(dt,t){if(dusted>0)dusted-=dt;const goal=push,v=(goal-dent)*(push?26:2.1);if(push>0)push=Math.max(0,push-dt*7);if(dent>.004||push){dent=clamp(dent+v*dt,0,1);press2()}else if(dent){dent=0;press2()}}}
 }
 // Three shallow crates on runners under one top board, which carries a lantern.
 function drawers(live,bed){
  lift([4.2,.1795,.88,5.18,.6605,1.65],{name:'Old crates',within:bed,most:2e5}).removeFromParent()
  const C=[4.69,1.26],k=ware(121),X=.45,Z=.345
  for(const x of [-X,X])for(const z of [-Z,Z])k.box('oak',[.036,.462,.036],{at:[C[0]+x,.414,C[1]+z],r:.005})
  for(let i=0;i<4;i++)k.box('larch',[.965,.0165,.182+.004*(i%2)],{at:[C[0],.6525,C[1]-.279+.186*i],r:.004,tone:1});for(let j=0;j<3;j++)for(const z of [-Z+.003,Z-.003])k.box('oak',[.88,.016,.02],{at:[C[0],.196+.151*j,C[1]+z],r:.003})
  for(const x of [-X,X])k.box('oak',[.024,.036,.66],{at:[C[0]+x,.626,C[1]],r:.004});for(let i=0;i<4;i++)for(const x of [-X,X])for(const q of [-.055,.055])k.ball('iron',.0046,{at:[C[0]+x,.6612,C[1]-.279+.186*i+q],flatten:.4,wear:.5})
  for(let j=0;j<3;j++)k.box('larch',[.012,.128,.655],{at:[C[0]-X-.004,.268+.151*j,C[1]],r:.003})
  const frame=k.mesh('Crate rack oak');bed.add(frame)
  const g=(()=>{const b=ware(122),w=.862,d=.622,h=.118
   for(let i=0;i<5;i++)b.box('larch',[w-.01,.009,.119],{at:[0,.0065,-.248+.124*i],r:.002});for(const z of [-d/2,d/2])for(const y of [.036,.094])b.box('larch',[w,.047,.0135],{at:[0,y,z],r:.003})
   for(const y of [.036,.094])b.box('larch',[.0135,.047,d-.013],{at:[-w/2,y,0],r:.003});b.box('larch',[.018,.113,d+.028],{at:[w/2+.004,.063,0],r:.0045,wear:p=>p.x>.44?.12+.5*exp(-(((p.z)/.09)**2)):.1})
   for(const x of [-w/2+.02,w/2-.02])for(const z of [-d/2+.018,d/2-.018])b.box('oak',[.026,.105,.022],{at:[x,.062,z],r:.003})
   b.tube('rope',[[w/2+.012,.084,-.062],[w/2+.038,.066,-.05],[w/2+.046,.05,0],[w/2+.038,.066,.05],[w/2+.012,.084,.062]],.0068,{n:9,steps:26,ply:3});for(const z of [-.062,.062]){b.turn('iron',[[.013,0,.6],[.0125,.0022,.5],[0,.0025]],{at:[w/2+.0125,.084,z],rot:[0,0,-PI/2],n:16})}
   for(const y of [.036,.094])for(const z of [-.27,.27])b.ball('iron',.0043,{at:[w/2+.0135,y,z],scale:[.5,1,1],wear:.4});return b.geometry()})()
  const things=[load0,load1,load2],list=[]
  for(let j=0;j<3;j++){
   const r=new T.Group();r.name='Crate';r.position.set(C[0]+.004,.2055+.151*j,C[1]);const m=new T.Mesh(g,skin(g));m.name='Crate boards';m.castShadow=m.receiveShadow=true;r.add(m,things[j]());bed.add(r)
   const t=hands.slide('camp crate '+(j+1),r,{along:V(1,0,0),min:0,max:.52,mass:1.5,friction:2,drag2:4.6,bounce:.06,material:'wood',size:.8,creak:'wood',creakEvery:.1,glowRoot:m,when:live,reach:2.2,stops:[0,.46],
    shape:R=>[[.43,.006,.31,0,.006,0],[.43,.055,.008,0,.062,.31],[.43,.055,.008,0,.062,-.31],[.012,.056,.32,.436,.063,0],[.008,.055,.31,-.43,.062,0]].map(([x,y,z,a,b,c])=>R.ColliderDesc.cuboid(x,y,z).setTranslation(a,b,c)),
    sounds:{start:null,stop:v=>knock('wood','wood',v*.7,.7,...heardAt(r.position))}})
   t.shown??=true;list.push(t)
  }
  // Small things to find in them.
  const ks=ware(131);ks.turn('wax',[[0,0],[.0115,0,.2],[.0118,.002],[.0112,.078],[.0095,.083],[.004,.0815],[0,.0805]],{n:22,wob:.05});ks.tube('horn',[[0,.08,0],[.001,.09,0],[.004,.0965,.001]],.0011,{n:6});ks.tube('wax',[[.0108,.076,.002],[.0125,.056,.002],[.0122,.045,.003]],t=>.0019+.0012*t,{n:7,steps:8})
  const candle=hands.loose('candle stub',place(ks.mesh('Candle'),[4.93,.5278,1.12],[PI/2,0,.4]),{material:'wax',mass:.09,shape:'can',grip:'pinch',when:live,hang:V(0,.04,0),startPeg:seat('candle',list[2],[.24,.024,-.14],.4),sail:0})
  // It takes its flame from a lantern or the range, leans as it is carried, and
  // the wind has it unless a hand or a back is in the way.
  const stub=candle.root.children[0],wick=candle.flame=world.flame(candle.root,{at:V(.004,.101,.001),size:.04,light:.95,range:2.7,lit:false,onChange:()=>hands.store(candle)});let tall=1
  const burnt=()=>{stub.scale.y=tall;wick.at.y=.101*tall}
  candle.setLit=on=>wick.set(on);candle.keep=()=>[wick.lit?1:0,Math.round(tall*100)/100];candle.restore=k=>{if(!Array.isArray(k))return;wick.set(!!k[0],true);tall=k[1];burnt()}
  candle.sign=()=>wick.lit?'snuff':null;candle.use=()=>{if(wick.lit)wick.set(false)}
  candle.accepts=o=>o.flame?.lit&&!wick.lit?'light':null;candle.accept=()=>{wick.set(true);return true}
  candle.watered=()=>{wick.set(false);return false};candle.knocked=v=>{if(v>1.6)wick.set(false)}
  // Put away in a drawer, or fallen on its side, it goes out.
  candle.tick=dt=>{if(!wick.lit)return;tall=Math.max(.35,tall-dt/1500);burnt();if(candle.peg||!candle.held&&V(0,1,0).applyQuaternion(candle.root.quaternion).y<.6)wick.set(false)}
  candle.dawn=()=>{if(tall<.5){tall=1;burnt()}};candle.restore(s.things?.['candle stub']?.[7])
  const tw=ware(132);for(let q=0;q<5;q++){const R=.031;tw.tube('flax',Array.from({length:90},(_,i)=>{const a=i*.52,e=q*1.25+i*.045,p=V(R*cos(a),R*sin(a)*cos(e),R*sin(a)*sin(e)).applyAxisAngle(V(0,1,0),q*.9);return p.toArray()}),.0024,{n:5,steps:210})}tw.ball(['flax',{c:0x7b6644}],.0295,{});tw.tube('flax',[[.02,-.024,.01],[.045,-.031,.018],[.07,-.0315,.0],[.085,-.0315,-.022]],.0021,{n:6,steps:14})
  const twine=hands.loose('ball of twine',place(tw.mesh('Twine'),[4.93,.37,1.35]),{material:'wool',mass:.12,shape:'ball',grip:'palm',gripAt:[0,0,0],when:live,hang:V(),startPeg:seat('twine',list[1],[.22,.047,.14],1),sail:0,friction:.5})
  twine.box=new T.Box3(V(-.033,-.033,-.033),V(.033,.033,.033))
  const ap=ware(133);ap.ring(['crumb',{c:0xd9b073}],.0265,.0108,{flat:.52,n:10,steps:30,wear:.3});ap.ring(['ruby',{c:0x8d3a22,r:.7}],.0372,.0024,{n:6,steps:34,flat:1.8})
  const apple=hands.loose('dried apple',place(ap.mesh('Dried apple'),[4.94,.225,1.18]),{material:'fruit',mass:.03,shape:'can',when:live,hang:V(),startPeg:seat('apple',list[0],[.25,.03,-.1],.3),sail:0,returns:2,edible:true});world.food?.(apple,{bites:3,flesh:0xe8cf98,radius:.014})
  // An unlit stub still has an evening in it. A lantern takes it.
  return {crates:list,candle,twine,apple}
  function place(m,at,rot){const r=new T.Group();r.name=m.name;r.add(m);r.position.set(...at);if(rot)r.rotation.set(...rot);scene.add(r);return r}
  function seat(id,host,at,turn){return seats.seat(id,{host,at:V(...at),turn,r:.12,takes:t=>t.id===({candle:'candle stub',twine:'ball of twine',apple:'dried apple'})[id],when:live,material:'wood',spill:9})}
 }
 function load2(){ // Candles, a folded shirt, a tin.
  const k=ware(141);folds(k,['wool',{c:0x3f5a57}],[-.17,.012,-.08],[.36,.3],4);folds(k,['linen',{c:0xd8cdb3}],[-.16,.062,-.09],[.31,.26],2)
  for(let i=0;i<4;i++)k.turn('wax',[[0,0],[.0112,0],[.0112,.17],[.006,.176],[0,.177]],{at:[.02+.026*i,.0235,.10],rot:[PI/2,0,.03*i],n:16});k.ring('flax',.0,.0021,{n:5});k.tube('flax',[[.008,.0125,.19],[.05,.037,.19],[.112,.0125,.19],[.11,.0105,.19]],.0017,{n:5,steps:18})
  k.turn(['red',{c:0x8c2f24}],[[0,0],[.047,0,.5],[.0475,.004,.3],[.0475,.041],[.0495,.042,.8],[.0495,.055,.4],[.046,.0575,.8],[0,.0575]],{at:[.28,.012,.18],n:40});return k.mesh('Folded shirts')
 }
 function load1(){ // Socks, a book, rope.
  const k=ware(142);folds(k,['wool',{c:0x8a4a2a}],[-.2,.012,.1],[.3,.26],3)
  for(const [x,z,c,r] of [[.0,-.16,0xb9ab8d,.2],[-.13,-.17,0xb9ab8d,1.2],[-.27,-.16,0x57616a,.5]]){k.ball(['wool',{c}],.048,{at:[x,.052,z],scale:[1.12,.84,.9],rot:[0,r,0]});k.tube(['wool',{c}],[[x-.03,.075,z-.03],[x,.093,z],[x+.035,.078,z+.028]],.014,{n:9,steps:10,flat:1.3})}
  k.within({at:[.12,.014,-.03],rot:[0,.22,0]},()=>{k.box(['leather',{c:0x355048}],[.128,.004,.19],{at:[0,.002,0],r:.0015,rub:.02});k.box('paper',[.122,.021,.182],{at:[-.002,.0145,0],r:.001,shade:p=>.86+.14*sin(p.y*2600)});k.box(['leather',{c:0x355048}],[.128,.004,.19],{at:[0,.027,0],r:.0015,rub:.02});k.box(['leather',{c:0x2b423b}],[.005,.029,.19],{at:[-.064,.0145,0],r:.002});for(const z of [-.06,.06])k.box('brass',[.1285,.0006,.003],{at:[0,.0292,z],r:.0002})})
  return k.mesh('Socks and a book')
 }
 function load0(){ // Apple rings on a string, hazelnuts, a cloth.
  const k=ware(143);folds(k,['linen',{c:0xc9bb9a}],[-.1,.012,0],[.58,.5],1)
  for(let i=0;i<15;i++){const a=i*.42,x=.16-.2*i/15+.03*sin(i*2),z=-.1+.26*i/15;if(i>1)k.ring(['crumb',{c:i%3?0xd6ab6c:0xc99655}],.0255,.0102,{at:[x,.036+.008*sin(i),z],rot:[1.15+.3*sin(i*3),a,0],flat:.55,n:9,steps:26,wear:.3})}
  for(let i=0;i<34;i++){const r=.085*sqrt((i+.5)/34),a=i*2.4,h=.026+.03*(1-r/.085)*(i%2);k.ball(['horn',{c:i%4?0x9a5b2a:0x7d4420}],.0095,{at:[-.24+r*cos(a),h,-.12+r*sin(a)],scale:[1,1.12,1],rot:[a,0,i]})}
  for(let i=0;i<9;i++){const a=i*2.1;k.ball(['ruby',{c:0x7d2a20,r:.45}],.034,{at:[-.28+.075*(i%3),.046,.1+.074*Math.floor(i/3)],flatten:.86,shade:(p,n,c)=>{if(n.x+n.z*.4>.35)c.setHex(0xb68a35);return 1}});k.rod('horn',[-.28+.075*(i%3),.072,.1+.074*Math.floor(i/3)],[-.276+.075*(i%3),.087,.103+.074*Math.floor(i/3)],.0014)}
  return k.mesh('Apples and nuts')
 }
 function folds(k,st,[x,y,z],[w,d],n){for(let i=0;i<n;i++){const h=.0125,q=i*.0133,o=.004*sin(i*2.3);k.sheet(st,(u,v)=>{const e=1-Math.pow(abs(2*u-1),7),f=1-Math.pow(abs(2*v-1),7);return [x+(u-.5)*w+o,y+q+h*Math.min(1,e*f*1.6)+.0028*sin(u*9+i)*sin(v*8+i*2),z+(v-.5)*d+o]},14,12,{flip:true})}}
 // Boots left by the door. They get about.
 function pair(live){
  const make=(e,seed)=>{const k=ware(seed),hide=['leather',{c:0x5b3921,r:.62}],dark=['leather',{c:0x2a1c14}]
   const ring=(t,a)=>{ // t 0 heel to 1 toe
    const w=lerp(.034,.047,sin(PI*clamp(t*.9+.12,0,1)))*(t>.86?sqrt(1-((t-.86)/.145)**2):1)*(t<.08?.72+3.5*t:1),h=t<.42?.105:lerp(.105,.05,smoothstep(t,.42,.88))*(t>.9?sqrt(Math.max(.02,1-((t-.9)/.105)**2)):1),z=-.095+.285*t,x=e*.012*sin(PI*t)
    return [x+w*cos(a),.022+Math.max(0,sin(a))*h*(1-.0*a),z]}
   k.sheet(hide,(u,v)=>ring(v,u*PI),22,30,{wear:(u,v)=>v>.86?.55:.1,shade:p=>p.y<.04?.72:1})
   const shaft=[[.0,0],[.03,0],[.075,.004],[.12,.006],[.165,.004]];k.sheet(hide,(u,v)=>{const a=u*PI*2,y=.095+.15*v,r=1+.1*v+.03*sin(v*17)*(1-v);return [.0405*r*cos(a)+.002*sin(v*9),y,-.043+.05*r*sin(a)*(1+.06*sin(a))-.008*v]},28,12,{thick:.004,wear:(u,v)=>v>.94?.8:.15})
   k.tube(dark,Array.from({length:12},(_,i)=>{const a=i*PI/6;return [.0452*cos(a)+.002,.246,-.051+.056*sin(a)]}),.0042,{closed:true,n:8,steps:36,wear:.4})
   const sole=new T.Shape();for(let i=0;i<=40;i++){const a=i*PI/20,y=.05+.15*sin(a),w=sin(a)>0?.049:.041,x=e*.01*sin(a)+w*cos(a)*(1-.16*exp(-(((y-.0)/.05)**2)));i?sole.lineTo(x,-y):sole.moveTo(x,-y)}
   k.put(dark,new T.ExtrudeGeometry(sole,{depth:.009,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2}).rotateX(-PI/2).translate(0,.0115,0),{wear:.3});k.box(dark,[.076,.014,.072],{at:[0,.0075,-.064],r:.004})
   // The welt, stitched on with waxed thread, and the seam of the toe cap.
   const rim=Array.from({length:40},(_,i)=>{const a=i*PI/20,y=.05+.15*sin(a),w=sin(a)>0?.049:.041;return [e*.01*sin(a)+(w+.0012)*cos(a)*(1-.16*exp(-(((y-.0)/.05)**2))),.0238,y+.0012*sin(a)]})
   k.tube(['leather',{c:0x8f6238}],rim,.0034,{closed:true,flat:.5,n:7,steps:80,wear:.5})
   for(let i=0;i<40;i++){const [x,,z]=rim[i],[X,,Z]=rim[(i+1)%40];for(const f of [.16,.66])k.rod(['flax',{c:0xd9c48f}],[lerp(x,X,f),.0263,lerp(z,Z,f)],[lerp(x,X,f+.28),.0263,lerp(z,Z,f+.28)],.0008)}
   k.tube(hide,Array.from({length:13},(_,i)=>{const [x,y,z]=ring(.7+.05*sin(PI*i/12),PI*i/12);return [x*1.02,y+.0006,z]}),.0021,{flat:.6,n:6,steps:26,wear:.35})
   for(let i=0;i<7;i++)k.box(dark,[.072-.003*i,.007,.011],{at:[e*.006,.0095,.01+.024*i],r:.002})
   k.sheet(['leather',{c:0x6d4629}],(u,v)=>[(u-.5)*.032,.13+.13*v-.055*(1-v)**2,.014+.045*(1-v)**1.6-.012*v+.003*cos(u*PI)],4,10,{thick:.003,wear:.2})
   for(let i=0;i<6;i++){const y=.112+.024*i,z=.022+.034*Math.max(0,1-i/3.2)**1.4-.004*i,w=.019;k.tube('flax',[[-w,y,z-.006],[0,y+.013,z+.006],[w,y+.022,z-.006]],.0021,{n:6,steps:8});k.tube('flax',[[w,y,z-.006],[0,y+.012,z+.007],[-w,y+.022,z-.006]],.0021,{n:6,steps:8});for(const q of [-1,1])k.ring('brass',.0034,.0012,{at:[q*(w+.003),y,z-.009],rot:[PI/2,0,0],n:5,steps:12,wear:.6})}
   for(const q of [-1,1])k.tube('flax',[[0,.236,.012],[q*.03,.249,.024],[q*.047,.225,.028],[q*.032,.178,.03],[q*.041,.146,.036]],.0021,{n:6,steps:18});k.tube(hide,[[-.012,.243,-.108],[-.01,.27,-.113],[.01,.27,-.113],[.012,.243,-.108]],.003,{flat:1.8,n:6,steps:12})
   return k.mesh('Boot')}
  const list=[]
  for(const [i,e] of [-1,1].entries()){
   const r=group(i?'Right boot':'Left boot',[5.12+.125*i,.1845,2.62+.02*i],make(e,151+i));r.rotation.y=2.5+.12*i;scene.add(r)
   const t=hands.loose(i?'right boot':'left boot',r,{material:'wool',mass:.55,shape:'box',when:live,hold:[.17,-.24,-.44],hand:[.19,-.10,-.48],face:PI,grip:'knob',gripAt:[0,.258,-.105],gripAxis:[0,1,0],hang:V(0,.262,-.112)});let soil=1
   t.sign=()=>'shake';t.use=()=>{t.stir=1;knock('wool','wood',.5,.4);setTimeout(()=>knock('wool','wood',.4,.4),130);if(soil>0){soil-=.34;world.emit('soil',{at:r.position,n:7,dir:V(0,-1,0),speed:.4,spread:.5,size:.9})}};t.dawn=()=>{soil=1}
   list.push(t)
  }
  return list
 }
}
