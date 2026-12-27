import * as T from 'three'
import {ware,group,skin} from './ware.js'
import {knock,scrape} from './knock.js'
import {breath,heard,tone} from './sound.js'
import {tag} from './pinch.js'
import {turned} from './clasp.js'
import {ground} from './landscape.js'

// Wood in all its stages: rounds in the stack, splits by the range, the log on
// the carpenter's bench with its bark, and the shavings that come off it.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,abs,hypot,exp,sqrt}=Math,UP=V(0,1,0)
const rnd=(a,b)=>a+Math.random()*(b-a)
// Bark on one side, clean grain on the other, the way it is carried to a stove.
const CARRIED=new T.Quaternion().setFromEuler(new T.Euler(1.6,.7,0,'YXZ'))
export function campWork({game,state:s,hands,world,sound,walk,carve,seats}){
 const {props,scene}=game,kit=props.campKit,cargo=n=>()=>!s.farm||s.farm.cargo>=n,out=cargo(2)
 const ears=p=>[hands.pan(p),hands.near(p)]
 const place=(name,m,p,q)=>{const r=group(name,[p.x,p.y,p.z],m);if(q)r.quaternion.copy(q);scene.add(r);return r}
 const mallet=tools(),rick=splits(),stack=rounds(),bench=work(),ladder=climbing()
 return {mallet,rick,stack,bench,ladder}

 // ── Splits by the range ─────────────────────────────────────────────
 // Each lies on the two below. Pull one from underneath and the rest come down.
 function splits(){
  const X=1.60,Z=2.92,gy=ground(X,Z),F=ware(201),seatsAt=[],rows=[5,4,3],kinds=[0,1,2].map(i=>splitShape(210+i,i))
  for(const z of [-.125,.125])F.tube('bark',[[X-.47,gy+.022,Z+z],[X,gy+.026,Z+z*1.04],[X+.47,gy+.022,Z+z]],.027,{n:10,steps:10})
  for(const [x,l] of [[-.455,-.09],[.455,.05]])F.tube('larch',[[X+x,gy-.1,Z-.02],[X+x+l*.4,gy+.2,Z-.02],[X+x+l,gy+.44,Z-.015]],t=>.0165-.004*t,{n:9,steps:8,wear:t=>t>.93?.8:.1})
  const stand=F.mesh('Split wood bearers');stand.userData.present=()=>out();scene.add(stand)
  world.rules.push(()=>{stand.visible=out()})
  const all=[],at=(r,i)=>all[rows.slice(0,r).reduce((a,b)=>a+b,0)+i]
  rows.forEach((n,r)=>{for(let i=0;i<n;i++){
   const k=all.length,o={r,i};all.push(o)
   const id='split '+(k+1),m=new T.Mesh(kinds[k%3].g,skin(kinds[k%3].g));m.name='Larch split';m.castShadow=m.receiveShadow=true
   const p=V(X+(i-(n-1)/2)*.157,gy+.05+r*.107,Z+.016*sin(k*2.7))
   o.peg=seats.seat(id,{at:p,turn:(k%2?PI:0)+PI/2+.07*sin(k*5.1),r:.13,material:'wood',when:out,takes:t=>t.split&&(!r||[at(r-1,i),at(r-1,i+1)].every(b=>b.peg.on))})
   o.t=hands.loose(id,place('Larch split',m,p),{material:'wood',mass:.85,shape:kinds[k%3].hull,split:true,burns:true,hang:V(),startPeg:o.peg,sail:0,when:out,returns:1,hold:[.18,-.24,-.5],gripTurn:CARRIED})
  }})
  const over=o=>o.r+1<rows.length?[at(o.r+1,o.i-1),at(o.r+1,o.i)].filter((q,j)=>q&&q.r===o.r+1&&(j?o.i<rows[o.r+1]:o.i>0)):[]
  let was=all.map(()=>false),busy=0
  world.rules.push((dt,t)=>{
   if(hypot(hands.camera.position.x-X,hands.camera.position.z-Z)>9)return
   for(let k=0;k<all.length;k++){const o=all[k],on=!!o.peg.on
    if(was[k]&&!on&&hands.active)for(const q of over(o))if(q.peg.on){const f=q.peg.on;setTimeout(()=>{if(q.peg.on===f&&f.shown){seats.release(f);f.body?.applyImpulse({x:rnd(-.12,.12),y:0,z:rnd(.05,.2)},true);if(t>busy){busy=t+.5;heard('stack slips')}}},60)}
    // Back again in the morning, but what it lay on has been burnt.
    if(on&&!was[k]&&o.r&&![at(o.r-1,o.i),at(o.r-1,o.i+1)].every(b=>b.peg.on)){const f=o.peg.on;f.nudge=true;seats.release(f)}
    was[k]=on}
  })
  return {all,X,Z,count:()=>all.filter(o=>o.peg.on).length}
 }

 // ── Rounds from the top of the small stack ──────────────────────────
 function rounds(){
  const X=2.91,Z=-.18,L=.98,n=6,list=[]
  for(const [row,i] of [[4,0],[4,1],[5,0]]){
   const x=X+(i-(n-row-1)/2)*.205,y=.107+row*.178,zone=new T.Box3(V(x-.119,y-.119,Z-L/2-.02),V(x+.119,y+.119,Z+L/2+.2))
   let root;try{root=carve(kit.timberPile.children.filter(o=>o.isMesh),b=>zone.containsBox(b),{name:'Larch round',pivot:V(x,y,Z)})}catch{continue}
   const id='larch round '+(list.length+1),home=root.position.clone()
   const o={row,i};o.peg=seats.seat(id,{at:home,turn:0,r:.17,material:'bark',when:out,takes:t=>/^larch round/.test(t.id)&&(row<5||list.slice(0,2).every(q=>q.peg.on))})
   o.t=hands.loose(id,root,{material:'bark',mass:5.2,when:out,hang:V(),startPeg:o.peg,sail:0,friction:.8,returns:2,hold:[.12,-.34,-.72],shape:R=>[R.ColliderDesc.cylinder(L/2+.03,.101).setRotation({x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}).setTranslation(0,0,.03)]})
   list.push(o)
  }
  // The one on top cannot stay up by itself.
  let was=list.map(o=>!!o.peg.on)
  world.rules.push(()=>{for(let k=0;k<2&&list[2];k++){const on=!!list[k].peg.on;if(was[k]&&!on&&list[2].peg.on&&hands.active){const f=list[2].peg.on;setTimeout(()=>{if(f.peg===list[2].peg)seats.release(f)},80)}was[k]=on}})
  return list
 }

 // ── Mallet ──────────────────────────────────────────────────────────
 // One tool that knocks on everything. Whatever takes a blow says so itself.
 function tools(){
  const h=kit.horses;h.updateWorldMatrix(true,true)
  const zone=(a,b,c,d,e,f)=>{const q=new T.Box3(V(a,b,c),V(d,e,f));return b=>q.containsBox(b)}
  const parts=h.children.filter(o=>o.isMesh)
  carve(parts,zone(.28,.80,.05,1,1.02,.46),{name:'Old mallet'}).removeFromParent()
  const k=ware(221)
  // Beech head with an oiled face, its handle wedged through.
  k.put('beech',(()=>{const o=new T.Shape(),w=.079,a=.045;o.moveTo(-w,-a);o.lineTo(w,-a*1.06);o.lineTo(w*1.03,a*1.1);o.quadraticCurveTo(0,a*1.32,-w*1.03,a*1.1);o.closePath();return new T.ExtrudeGeometry(o,{depth:.084,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:3,curveSegments:10}).translate(0,0,-.042)})(),{along:'x',at:[0,0,0],wear:p=>.1+.75*smoothstep(abs(p.x),.07,.083),shade:p=>1-.12*smoothstep(abs(p.x),.074,.084)*(1+sin(p.y*300)*sin(p.z*260))})
  k.tube('ash',[[0,.064,0],[0,-.05,0],[.001,-.14,0],[0,-.25,.001],[0,-.292,0]],t=>.0135+.0035*sin(t*PI*.9)+.0035*smoothstep(t,.88,1),{n:16,steps:26,flat:.8,wear:t=>.25+.5*exp(-(((t-.75)/.14)**2))});k.box('walnut',[.0045,.004,.026],{at:[0,.0632,0],r:.001})
  for(let i=0;i<9;i++)k.ball('cutDark',.0022,{at:[(i%2?1:-1)*.0862,.02*sin(i*2.1),.026*cos(i*1.7)],scale:[.2,1,1]})
  const lie=new T.Quaternion().setFromEuler(new T.Euler(PI/2,.0,1.35)),p=h.localToWorld(V(.44,.873,.27)),q=h.quaternion.clone().multiply(lie)
  const t=hands.loose('mallet',place('Carpenter mallet',k.mesh('Beech mallet'),p,q),{material:'wood',mass:.75,when:out,hold:[.2,-.17,-.44],hand:[.205,-.175,-.44],grip:'shaft',gripAt:[.0005,-.205,0],gripAxis:[0,1,0],gripTurn:turned([0,1,0],[-.48,.86,-.16],[1,0,0],[-.45,-.1,-.88]),hang:V(0,-.285,0),
   shape:R=>[R.ColliderDesc.cuboid(.084,.05,.047),R.ColliderDesc.capsule(.11,.0145).setTranslation(0,-.17,0)],sign:null})
  t.box=new T.Box3(V(-.085,-.294,-.048),V(.085,.066,.048));t.blows=0
  let swing=0
  t.swing=()=>{swing=1};t.tick=dt=>{if(swing<=0)return;swing=Math.max(0,swing-dt*3.4);const a=sin(PI*Math.min(1,swing*1.15))
   t.hold[0]=.2-.12*a;t.hold[1]=-.17+.12*a*(swing>.62?1:-.5);t.hold[2]=-.44-.24*a}
  t.use=hit=>{
   t.swing();breath(520,.12,.1,0,.5)
   if(!hit)return
   setTimeout(()=>{
    const m=hit.thing?.material||hit.surface||'wood',at=hit.point,soft=['turf','snow','cloth','wool'].includes(m);t.blows++
    knock(m,'wood',soft?.55:.85,hit.thing?.size||.9,...ears(at));if(!soft&&m!=='wood')tone(180,.1,.05,0,90)
    if(hit.thing?.kind==='loose'&&hit.thing.body&&!hit.thing.peg){const d=V(0,0,-1).transformDirection(hands.camera.matrixWorld);hit.thing.body.wakeUp?.();hands.physics.awake.add(hit.thing);hit.thing.body.applyImpulse({x:d.x*1.1,y:.35,z:d.z*1.1},true)}
    else if(hit.thing?.kind==='swing'){const d=hands.camera.getWorldDirection(V()).setY(0).normalize();hit.thing.vx+=d.x*1.7;hit.thing.vz+=d.z*1.7}
    else if(hit.thing?.kind==='axis'){hit.thing.v+=(hit.thing.value>(hit.thing.min+hit.thing.max)/2?-1:1)*.8;hands.physics.movers.add(hit.thing);hit.thing.moving=true}
    if(m==='turf'){world.emit('soil',{at,n:4,dir:UP,speed:.7,spread:.7,size:.8});world.mark('earth',at,hit.normal||UP,.07)}
    else if(m==='snow')world.emit('snow',{at,n:6,dir:UP,speed:.8,spread:.8,size:1})
    else world.emit('dust',{at,n:2,dir:hit.normal||UP,speed:.3,spread:.6,size:.6})
   },105)
  }
  return t
 }

 // ── The bench ───────────────────────────────────────────────────────
 function work(){
  const h=kit.horses,parts=h.children.filter(o=>o.isMesh);for(const o of parts)o.userData.surface??='wood'
  const W=(x,y,z)=>h.localToWorld(V(x,y,z)),TOP=.82
  for(const o of parts)o.userData.surface='wood'
  const inside=(q,b)=>q.containsBox(b),logZone=new T.Box3(V(-1.42,.79,-.36),V(1.44,1.26,.14)),irons=new T.Box3(V(-.46,.80,.0),V(.16,.92,.42))
  carve(parts,b=>inside(logZone,b)&&b.max.x-b.min.x>.23||inside(irons,b),{name:'Old log and chisels'}).removeFromParent()
  // Chisels: a square tang, a brass ferrule, ash handles gone dark with use.
  const chisels=[[.044,'chisel wide','ash',0x9a6233],[.016,'chisel narrow','beech',0x8a5226],[.028,'chisel middle','walnut',0x6d4227]].map(([w,id,st,c],i)=>{
   const k=ware(231+i),len=.15-.012*i
   k.sheet('steel',(u,v)=>{const x=-.165+len*u,b=smoothstep(u,0,.13);return [x,.0065+.0032*(b-.9)*(v>.15&&v<.85?1:.35)+.0,-w/2+w*v]},26,6,{thick:.0042,flip:true,wear:(u,v)=>u<.12?1:v<.1||v>.9?.7:.12})
   k.tube('steel',[[-.165+len,.0075,0],[.0,.0095,0]],t=>lerp(w*.36,.0062,smoothstep(t,0,.6)),{n:12,steps:8,flat:.6,wear:.25});k.turn('steel',[[.0,0],[.0125,0,.6],[.0135,.003,.8],[.0125,.006,.6],[0,.006]],{at:[-.004,.0095,0],rot:[0,0,-PI/2],n:18})
   k.turn('brass',[[.0112,0],[.0128,.001,.6],[.0128,.017,.3],[.0112,.018,.6]],{at:[.002,.0095,0],rot:[0,0,-PI/2],n:22})
   k.turn([st,{c}],[[.0108,0],[.0135,.012],[.0165,.036,.35],[.0168,.062,.5],[.0142,.084,.3],[.0152,.1,.4],[.0162,.109,.7],[.0148,.1165,.9],[0,.1185,.8]],{at:[.019,.0095,0],rot:[0,0,-PI/2],n:22,wob:.012})
   k.ring('iron',.0156,.0021,{at:[.123,.0095,0],rot:[0,0,PI/2],steps:24,n:6,wear:.5})
   // Each has its own place on the bench, where a hand would leave it.
   const p=W(-.35+.215*i,TOP+.0008,.235+.012*i),turn=h.rotation.y-PI/2-.12*i+.1,q=new T.Quaternion().setFromAxisAngle(UP,turn),rest=seats.seat(id,{at:V(-.1585,.0078,0).applyQuaternion(q).add(p),turn,r:.1,material:'wood',when:out,takes:o=>o.id===id})
   const t=hands.loose(id,place('Chisel',k.mesh('Chisel'),p,q),{material:'iron',mass:.24,shape:'box',when:out,hold:[.16,-.15,-.4],hand:[.19,-.16,-.41],grip:'shaft',gripAt:[.078,.0095,0],gripAxis:[-1,0,0],gripTurn:turned([-1,0,0],[-.62,.52,-.58],[0,1,0],[.3,.8,.4]),hang:V(-.1585,.0078,0),hangTurn:new T.Quaternion().setFromAxisAngle(V(0,0,1),PI/2-.16+.1*i),startPeg:rest,sail:0,lever:true,edge:w})
   t.box=new T.Box3(V(-.166,0,-Math.max(w/2,.0165)),V(.139,.026,Math.max(w/2,.0165)));t.depth=0;let push=0
   t.shove=()=>{push=1};t.tick=dt=>{if(push<=0)return;push=Math.max(0,push-dt*2.6);const a=sin(PI*push);t.hold[0]=.16-.09*a;t.hold[2]=-.4-.2*a;t.hold[1]=-.15+.03*a}
   // In the hand it scrapes whatever it meets.
   t.use=hit=>{t.shove();if(!hit){tone(4300,.05,.05,0,3900);return}
    const m=hit.thing?.material||hit.surface||'wood',at=hit.point;scrape(m==='wood'||m==='bark'?'wood':m==='turf'?'cloth':m,.4,.3,...ears(at));if(m==='wood'||m==='bark'){world.emit('chip',{at,n:3,dir:hit.normal||UP,speed:.6,spread:.7,size:.6});breath(1800,.2,.18,0,.7,hands.pan(at))}else if(m==='stone'||m==='slate'||m==='iron')tone(3100+rnd(-400,400),.05,.12,0,2500)}
   // Standing in the log, a blow drives it home. The third lifts a splinter.
   t.accepts=o=>o.id==='mallet'&&t.peg?.notch?'strike':null
   t.accept=o=>{o.swing();setTimeout(()=>{t.depth++;knock('iron','wood',.8,.3,...ears(t.root.position));tone(260+70*t.depth,.12,.07,0,200);t.hang.x=-.1585+.013*t.depth;const g=t.peg;if(g){hands.unhang(t);hands.hang(t,g)}
    if(t.depth>=3){t.depth=0;t.hang.x=-.1585;chip(g.at,o);if(g){hands.unhang(t);hands.hang(t,g)}}},100);return true}
   return t
  })

  // The log. Bark still on the underside, the top half cleaned.
  const pivot=group('Bench log',[0,1.0,-.114]);h.add(pivot)
  const R=x=>lerp(.156,.187,(x+1.35)/2.73)*(1+.012*sin(x*7.1)+.008*sin(x*17+1)),wob=(x,a)=>1+.014*sin(3*a+x*2)+.01*sin(5*a-x*3.1)
  const on=(x,a,d=0)=>{const r=R(x)*wob(x,a)+d;return [x,r*cos(a),r*sin(a)]},k=ware(241)
  // Long pulls of the drawknife, each a shallow flat with a crisp edge.
  const stroke=(x,a)=>{const w=a*3.34+.09*sin(x*2.3),f=w-Math.floor(w);return (2*f-1)**4*.9+.1*sin(x*9+Math.floor(w)*2.1)**2}
  // Dark and a little damp along the foot of the bark that is still on.
  const ragged=(e,x)=>.13*sin(x*5.3+e*2)+.07*sin(x*13+e)+.035*sin(x*31+e*4),barks=[[-.98,-.4,-1.12,.12],[.78,1.32,-.22,1.14],[1.42,1.9,-1.2,-.12]]
  const lee=(x,a)=>{let k=1;for(const [a0,a1,x0,x1,f] of [...barks.map(b=>[...b,.35]),[1.98,4.95,-9,9,.6],[1.98-2*PI,4.95-2*PI,-9,9,.6]]){const d=hypot(Math.max(0,a0+ragged(0,x)*f-a,a-a1-ragged(1,x)*f)*.17,Math.max(0,x0-x,x-x1));k=Math.min(k,1-.5*exp(-d/.012))}return k}
  k.sheet(['larch',{c:0xa46c36}],(u,v)=>{const x=-1.35+2.73*v,a=u*PI*2;return on(x,a,-.0036*stroke(x,a))},100,64,{shade:(p,n,c)=>{const a=Math.atan2(p.z,p.y),flat=lee(p.x,a)*(1.02-.2*stroke(p.x,a))*(.9+.1*sin(11*Math.floor(a*3.34)+4*Math.floor(p.x*2.1+.37*Math.floor(a*3.34))));return flat*(1-.16*smoothstep(abs(sin(p.x*4.1+a*2)),.985,1))},wear:.12,turned:true})
  for(const e of [-1,1]){const x=e<0?-1.35:1.38;k.sheet('cut',(u,v)=>{const q=on(x,u*PI*2,-.0005);return [x+e*(.004*(1-v)+.0025*sin(u*11+v*5)*(1-v)),q[1]*v,q[2]*v]},46,9,{flip:e>0,shade:(p,n,c)=>{const r=hypot(p.y,p.z);return .8+.13*sin(r*560+sin(Math.atan2(p.y,p.z)*3)*1.2)+(r>.145?-.14:0)}});for(let i=0;i<4;i++){const a=i*1.7+e,r=R(x)*(.5+.4*abs(sin(i*2.2)));k.tube('cutDark',[[x+e*.0055,.012*cos(a),.012*sin(a)],[x+e*.0055,r*.6*cos(a+.05),r*.6*sin(a+.05)],[x+e*.004,r*cos(a),r*sin(a)]],t=>.0026*(1-.7*t),{n:5,steps:8,flat:.6})}}
  // Knots.
  for(const [x,a] of [[-.72,.22],[.38,-.5],[.95,.9],[-.15,1.15]]){const q=on(x,a,.001);k.ball(['cutDark',{c:0x7e4c22}],.017,{at:q,scale:[1.5,.3,1],rot:[a,0,0]})}
  // Slits where a chisel has stood before.
  const SLITS=[[-.52,.12],[.18,.2],[.74,.08]]
  for(const [x,a] of SLITS){k.within({at:on(x,a,-.0005),rot:[a,0,0]},()=>{k.box('cutDark',[.0065,.004,.046],{r:.0015,shade:()=>.35});for(const e of [-1,1])k.box(['larch',{c:0xe0b27a}],[.012,.0025,.05],{at:[e*.0085,.0012,0],rot:[0,0,e*.22],r:.001})})}
  // Broken off, never cut: both ends and both sides run in and out.
  const torn=(q,i)=>.03+.017*sin(q*9.3+i*2.1)+.011*sin(q*21+i*4.7)+.007*sin(q*47+i)
  const barkAt=(st,a0,a1,x0,x1,nu,nv,o={})=>k.sheet(st,(u,v)=>{const q=lerp(a0,a1,u),x=lerp(x0+torn(q*1.4,1),x1-torn(q*1.4,2),v),a=lerp(a0+ragged(0,x)*.6+.8*torn(x*3,3),a1+ragged(1,x)*.6-.8*torn(x*3,4),u),d=.0052+.0034*sin(a*23+3*sin(x*9))*abs(sin(x*14+a*3));return on(x,a,d*Math.min(1,9*Math.min(u,1-u)+.8))},nu,nv,{thick:.0095,wear:(u,v)=>Math.min(u,1-u)<.03||Math.min(v,1-v)<.008?.85:0,turned:true,...o})
  barkAt('bark',1.98,4.95,-1.35,1.38,34,140)
  const logMesh=k.mesh('Larch log');pivot.add(logMesh)
  const follow=()=>{pivot.updateMatrixWorld(true);for(const o of strips)if(o.t?.body){const p=o.t.root.getWorldPosition(V()),q=o.t.root.getWorldQuaternion(new T.Quaternion());o.t.body.setNextKinematicTranslation(p);o.t.body.setNextKinematicRotation(q)}hands.physics?.touch()}
  const strips=[]
  const shred=paring(),cuts=new T.InstancedMesh(shred,skin(shred),28);cuts.name='Pared larch';cuts.count=0;cuts.receiveShadow=true;pivot.add(cuts);const scars=[],D=new T.Object3D()
  const scar=(x,a,l)=>{const q=on(x,a,.0012);D.position.set(...q);D.rotation.set(a,0,0);D.scale.set(l,1,.8+.4*abs(sin(x*31)));D.updateMatrix();cuts.setMatrixAt(cuts.count%28,D.matrix);cuts.count=Math.min(28,cuts.count+1);cuts.instanceMatrix.needsUpdate=true;cuts.computeBoundingSphere()}
  const log=hands.hinge('bench log',pivot,{axis:V(1,0,0),min:-.2,max:.2,mass:5,friction:.5,spring:22,rest:0,drag2:3.4,bounce:.2,material:'wood',size:1.8,creak:'wood',creakEvery:.3,glowRoot:logMesh,when:out,reach:2.1,
   shape:q=>[q.ColliderDesc.cylinder(1.36,.172).setRotation({x:0,y:0,z:Math.SQRT1_2,w:Math.SQRT1_2})],sounds:{start:null,stop:v=>knock('wood','wood',v*.8,1.6,...ears(pivot.getWorldPosition(V())))},changed:(v,quiet)=>{if(quiet)return;follow();for(const g of notch){pivot.localToWorld(g.at.copy(g.local));if(g.on)hands.hang(g.on,g)}},
   tap(){log.v+=(Math.random()<.5?-1:1)*1.1;hands.physics.movers.add(log);log.moving=true;knock('wood','wood',.5,1.8,...ears(pivot.getWorldPosition(V())));return true},
   keep:()=>scars.length?scars.flat():undefined})
  if(Array.isArray(s.things?.['bench log']?.[1])){const f=s.things['bench log'][1];for(let i=0;i<f.length;i+=2){scars.push([f[i],f[i+1]]);scar(f[i]/100,f[i+1]/100,1)}}
  log.restore=()=>{}
  // Pushed along the log, an edge takes off one long curl.
  log.accepts=o=>o.edge?'cut':null
  log.accept=(o,hit)=>{
   // Over an open slit it is stood there instead.
   if(hit?.point&&notch.some(g=>!g.on&&g.at.distanceTo(hit.point)<.085))return false
   const p=hit?.point?pivot.worldToLocal(V().copy(hit.point)):V(rnd(-.6,.6),.17,.05);let a=clamp(Math.atan2(p.z,p.y),-.7,1.35),x=clamp(p.x,-1.1,1.1);o.shove()
   if(scars.some(q=>abs(q[0]/100-x)<.05&&abs(q[1]/100-a)<.12)){a+=rnd(-.16,.16);x+=rnd(-.09,.09)}
   const w=pivot.localToWorld(V(...on(x,a,.02)));for(let i=0;i<4;i++)breath(rnd(1500,2600),.17,.13,i*.07,.9,hands.pan(w));scrape('wood',.3,.4,...ears(w));heard('pare')
   setTimeout(()=>{scars.push([Math.round(x*100),Math.round(a*100)]);if(scars.length>28)scars.shift();scar(x,a,.8+1.6*o.edge*10*.5);shavings.fall(w,2+(o.edge>.03?2:1));hands.store(log);hands.shadow()},300);return true}
  const notch=SLITS.map(([x,a],i)=>{const local=V(...on(x,a,-.012)),g=hands.peg('log notch '+(i+1),pivot.localToWorld(local.clone()),{r:.12,material:'wood',takes:t=>!!t.edge&&!t.brief,when:out,yaw:.3});g.local=local;g.notch=true;return g})

  // Bark that comes away in one long pull.
  barks.forEach(([a0,a1,x0,x1],i)=>{
   // The outermost row all round turns down to the wood, so the sheet has a thickness.
   const L=x1-x0,NU=14,NV=74,q=ware(251+i),shape=(u,v,p)=>{
    const U=clamp((u*NU-1)/(NU-2),0,1),W=clamp((v*NV-1)/(NV-2),0,1),low=u<.001||u>.999||v<.001||v>.999,y=lerp(a0,a1,U)
    const s0=lerp(torn(y*1.7,i),L-torn(y*1.7,i+5),W),cut=p*L,x=x0+s0,a=lerp(a0+ragged(0,x)*.35+.7*torn(x*3,i),a1+ragged(1,x)*.35-.7*torn(x*3,i+3),U)
    let X=x,h=.0086+.0036*sin(a*23+3*sin(x*9))*abs(sin(x*14+a*3));if(low)h=.0004
    const d=cut-s0;if(d>0){const r=.052+.02*d,f=d/r;if(f<PI*1.15){X=x0+cut-sin(f)*r;h+=(1-cos(f))*r}else{X=x0+cut-sin(PI*1.15)*r+(d-PI*1.15*r)*.92;h+=(1-cos(PI*1.15))*r+.014*sin(d*14)}}
    const m=(a0+a1)/2,b=lerp(a,m,.0),g=on(clamp(X,-1.34,1.37),b,h);return [X,g[1],g[2]]}
   const rim=(u,v)=>{const e=Math.min(u*NU,(1-u)*NU,v*NV,(1-v)*NV);return e<.5?1:e<1.5?.62:0}
   q.sheet('bark',(u,v)=>shape(u,v,0),NU,NV,{turned:true,wear:rim});q.sheet(['larch',{c:0xb5763f}],(u,v)=>shape(u,v,0),NU,NV,{flip:true,turned:true})
   const m=q.mesh('Bark strip');m.frustumCulled=false;pivot.add(m);const P=m.geometry.attributes.position,N=(NU+1)*(NV+1)
   const form=p=>{for(let side=0;side<2;side++)for(let j=0;j<=NV;j++)for(let u=0;u<=NU;u++){const c=shape(u/NU,j/NV,p);P.setXYZ(side*N+j*(NU+1)+u,c[0],c[1]-(side?.0016*cos(a0):0),c[2]-(side?.0016*sin(a0):0))}P.needsUpdate=true;m.geometry.computeVertexNormals()}
   const mid=(a0+a1)/2,r=new T.Group(),c=on(x0,mid,.02);r.name='Bark edge';r.position.set(x0+.05,c[1],c[2]);r.rotation.x=mid;pivot.add(r)
   const o={i,gone:!!s.things?.['bark strip '+(i+1)]?.[1],m,off:0};strips.push(o)
   const t=o.t=hands.slide('bark strip '+(i+1),r,{along:V(1,0,0),min:0,max:L*.97,mass:.8,friction:1.6,drag2:6,bounce:0,material:'bark',size:.6,creak:'bark',creakEvery:.045,glowRoot:m,cursor:'open',reach:2,when:()=>out()&&!o.gone,
    shape:w=>[w.ColliderDesc.cuboid(.07,.035,.055).setTranslation(0,.012,0)],sounds:{start:null,stop:null},
    changed(v,quiet,sp){form(v/L);if(!quiet&&abs(sp)>.05&&Math.random()<.3)breath(rnd(1100,2300),.16,.05,0,.9,hands.pan(r.getWorldPosition(V())));if(!quiet&&v>L*.93&&!o.gone)strip(o,L)},
    keep:()=>o.gone?1:undefined});t.restore=()=>{}
   t.knob=p=>tag(m,p,[2,3,4,5,6],u=>[u<4?u+2:u-2,u+3*(NU+1)],{r:.006,turns:.3})
   // An edge pushed under the bark lifts it a hand's breadth at a time.
   t.accepts=q=>q.edge?'cut':null;t.accept=q=>{q.shove();const w=r.getWorldPosition(V());breath(1200,.26,.16,.05,.7,hands.pan(w));scrape('bark',.35,.5,...ears(w));t.goal=Math.min(L*.97,t.value+L*.3);hands.physics.movers.add(t);t.moving=true;return true};m.visible=!o.gone
  })
  function strip(o,L){
   o.gone=true;const p=o.t.root.getWorldPosition(V()).add(V(0,.05,0));o.m.visible=false;hands.store(o.t);hands.sync()
   // Nothing is left there to hold on to.
   o.t.grip='none';hands.limbs?.let(o.t)
   const t=curl(p,L);breath(900,.34,.16,0,.6,hands.pan(p));heard('bark')
   // It is in the hand as soon as the fingers let go of the log.
   const wait=setInterval(()=>{if(hands.grip?.thing===o.t&&hands.grip.dragging)return;clearInterval(wait);if(hands.get(t.id)&&!hands.held)hands.take(t)},50)
  }
  function curl(p,L){
   const q=ware(261),f=(u,v)=>{const a=(u-.5)*1.5*(1-.3*v),x=(v-.5)*Math.min(.62,L*.55),b=.06*sin(v*PI);return [x,.055*cos(a)-.034+b,.055*sin(a)]};q.sheet('bark',f,9,20,{thick:.005,flip:true,turned:true})
   return hands.spawn(place('Strip of bark',q.mesh('Bark strip',true),p,h.quaternion),{material:'bark',mass:.09,burns:true,hold:[.14,-.18,-.46],sail:.3})
  }
  function chip(at){
   const q=ware(262+Math.floor(Math.random()*9));q.tube('larch',[[-.09,.011,0],[0,.013,.003],[.09,.009,0]],t=>.012*sin(PI*(.12+.8*t))+.002,{n:6,steps:9,flat:1.7,wear:.3})
   const t=hands.spawn(place('Splinter',q.mesh('Splinter'),V(at.x,at.y+.05,at.z)),{material:'wood',mass:.05,burns:true,hold:[.14,-.14,-.38]});hands.release(t,V(rnd(-.6,.6),1.6,1.1),V(4,rnd(-5,5),3))
   world.emit('chip',{at,n:7,dir:UP,speed:1.1,spread:.8,size:.8});heard('split')
  }
  const shavings=curls(h,W,TOP)
  return {log,chisels,strips,notch,shavings,scars}
 }
 function paring(){const k=ware(263);k.sheet(['larch',{c:0xe8bf85}],(u,v)=>{const x=(u-.5)*.17,w=.021*sqrt(Math.max(0,1-(2*u-1)**4));return [x,.0008*(1-(2*v-1)**2),(v-.5)*2*w]},16,5,{flip:true,wear:.1});return k.geometry()}

 // ── Shavings ────────────────────────────────────────────────────────
 // They drift from a hand, a gust or a passing boot, and settle again.
 function curls(h,W,TOP){
  const N=96,k=ware(271);k.sheet(['larch',{c:0xe3b87c}],(u,v)=>{const a=u*9.4,r=.0105+.0011*a;return [r*cos(a),r*sin(a)+.02,(v-.5)*(.02+.006*sin(u*7))+u*.006]},26,1,{thick:.0007,wear:.2})
  const curl=k.geometry(),mesh=new T.InstancedMesh(curl,skin(curl,true),N);mesh.name='Shavings haze';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.soft=true;scene.add(mesh)
  const g=ware(272).rnd,p=[],D=new T.Object3D(),front=W(0,0,.62),face=h.quaternion
  const flat=new T.Box3(V(-1.42,-9,-.4),V(1.42,9,.4)),q=V(),inv=h.matrixWorld.clone().invert()
  const floor=(x,z,y)=>{q.set(x,0,z).applyMatrix4(inv);return y>TOP-.06&&q.x>-1.4&&q.x<1.4&&abs(q.z)<.39?TOP+h.position.y:ground(x,z)}
  for(let i=0;i<N;i++){const heap=i<34,o={v:V(),w:0,sleep:1,s:g(.62,1.25)}
   const a=g(0,6.28),r=sqrt(g(0,1));o.p=heap?W(1.06+.16*r*cos(a),TOP+.0+.028*(1-r)*(i%3),.25+.1*r*sin(a)):i<52?W(g(-1.2,1.2),TOP,g(.14,.37)):W(g(-1.35,1.35),0,.35+.7*abs(g(-1,1))*r);if(!heap&&i>=52)o.p.y=ground(o.p.x,o.p.z);o.floor=o.p.y;o.q=new T.Quaternion().setFromEuler(new T.Euler(g(-.5,.5)+(i%4?0:1.57),g(0,6.28),g(-.4,.4)));o.home=o.p.clone();p.push(o)}
  const write=i=>{const o=p[i];D.position.copy(o.p);D.quaternion.copy(o.q);D.scale.setScalar(o.taken?0:o.s);D.updateMatrix();mesh.setMatrixAt(i,D.matrix);mesh.instanceMatrix.needsUpdate=true}
  p.forEach((_,i)=>write(i));let next=60,live=0,taken=0,seen=0
  const kick=(o,x,y,z)=>{o.v.set(x,y,z);o.sleep=0;o.spin=rnd(-9,9);live=1}
  const sweep=(at,dir,r=.24)=>{let n=0;for(const o of p)if(!o.taken&&o.p.distanceToSquared(at)<r*r){n++;kick(o,dir.x*rnd(.6,1.5),rnd(.25,.75),dir.z*rnd(.6,1.5))}if(n)breath(3300,Math.min(.24,.05*n),.22,0,.6,hands.pan(at));return n}
  // A hand on the heap gathers some up. They are the best tinder there is.
  const heap=new T.Group();heap.name='Shavings';heap.position.copy(W(1.06,TOP,.25));heap.quaternion.copy(face);scene.add(heap)
  const press=hands.press('shavings',heap,{material:'paper',size:.3,small:true,cursor:'open',when:()=>out()&&taken<3,reach:2,shape:R=>[R.ColliderDesc.cuboid(.15,.022,.095).setTranslation(0,.02,0)],
   act(){let n=0;for(let i=0;i<34&&n<11;i++)if(!p[i].taken&&p[i].p.distanceTo(p[i].home)<.05){p[i].taken=true;write(i);n++}taken++;const c=ware(273);for(let i=0;i<9;i++)c.within({at:[c.rnd(-.035,.035),c.rnd(-.005,.022),c.rnd(-.03,.03)],rot:[c.rnd(-1,1),c.rnd(0,6),c.rnd(-1,1)]},()=>c.sheet(['larch',{c:0xe3b87c}],(u,v)=>{const a=u*9.4,r=.0105+.0011*a;return [r*cos(a),r*sin(a)+.02,(v-.5)*.022+u*.006]},26,1,{thick:.0007,wear:.2}))
    const t=hands.spawn(place('Handful of shavings',c.mesh('Shavings',true),heap.position.clone().add(V(0,.05,0))),{material:'paper',mass:.03,burns:true,tinder:true,hold:[.13,-.16,-.4],sail:.7});breath(3000,.25,.2,0,.6,hands.pan(heap.position));hands.take(t);hands.sync()},
   rub(hit){if(hit?.point)sweep(hit.point,V(rnd(-.6,.6),0,.8))}})
  press.dawn=()=>{taken=0;p.forEach((o,i)=>{o.taken=false;o.p.copy(o.home);o.floor=o.home.y;o.v.set(0,0,0);o.sleep=1;write(i)});hands.sync()}
  world.rules.push((dt,t)=>{
   const c=hands.camera.position,d=hypot(c.x-front.x,c.z-front.z);mesh.visible=out()&&d<16&&world.sky().snow<.5
   if(!mesh.visible||d>9)return
   if(t-seen>.12){seen=t;const b=world.wind(front),me=walk.data,sp=hypot(me.vx||0,me.vz||0)
    if(b.power>.78&&Math.random()<.35)for(let i=0;i<4;i++){const o=p[Math.random()*N|0];if(o.sleep)kick(o,b.x*rnd(.5,1.3),rnd(.1,.6),b.z*rnd(.5,1.3))}
    if(sp>.6)for(const o of p)if(o.sleep&&o.p.y<c.y-1.2&&hypot(o.p.x-me.x,o.p.z-me.z)<.3)kick(o,me.vx*rnd(.2,.6)+rnd(-.2,.2),rnd(.2,.6),me.vz*rnd(.2,.6)+rnd(-.2,.2))}
   if(!live)return
   live=0
   for(let i=0;i<N;i++){const o=p[i];if(o.sleep||o.taken)continue
    live=1;o.v.y-=5.5*dt;o.v.multiplyScalar(exp(-dt*2.6));o.p.addScaledVector(o.v,dt);const f=floor(o.p.x,o.p.z,o.p.y);D.quaternion.setFromAxisAngle(UP,o.spin*dt);o.q.premultiply(D.quaternion)
    if(o.p.y<=f){o.p.y=f;o.v.y*=-.18;o.v.x*=.75;o.v.z*=.75;o.spin*=.8;if(o.v.lengthSq()<.012)o.sleep=1}write(i)}
  })
  return {sweep,p,mesh,press,get taken(){return taken},fall(at,n){for(let i=0;i<n;i++){const o=p[next];next=next>=N-1?52:next+1;o.taken=false;o.p.copy(at).add(V(rnd(-.03,.03),0,rnd(-.02,.05)));const d=V(rnd(-.3,.3),.5,rnd(.4,.9)).applyQuaternion(face);kick(o,d.x,d.y,d.z)}}}
 }

 // ── Ladder ──────────────────────────────────────────────────────────
 // Up to the planks, one rung at a time, for the view over the roof.
 function climbing(){
  const f=kit.scaffold,r=new T.Group();r.name='Scaffold ladder';r.position.set(-2.63,1.2,4.477);r.rotation.x=Math.atan(-.851/2.632);f.add(r);f.updateWorldMatrix(true,true)
  const A=f.localToWorld(V(-2.63,0,5.2)),B=f.localToWorld(V(-2.63,0,4.42)),C=f.localToWorld(V(-2.63,0,3.6)),up=f.localToWorld(V(-2.63,2.12,3.6)).y
  const yaw=Math.atan2(-(C.x-A.x),-(C.z-A.z)),state={k:0,go:0,rung:0};let shown=f.visible
  const t=hands.press('scaffold ladder',r,{material:'wood',size:2,sign:'climb',cursor:'open',reach:2.3,when:()=>f.visible,shape:R=>[R.ColliderDesc.cuboid(.27,1.24,.05)],
   act(){if(state.go)return;state.go=1;state.k=0;state.rung=0;knock('wood','wood',.3,1.6)}})
  world.rules.push((dt,time,on)=>{
   if(f.visible!==shown){shown=f.visible;hands.sync()}
   if(!state.go)return
   const seat=walk.seat;if(state.k>.05&&!seat){state.go=0;knock('wood','turf',.5,1.2);breath(240,.4,.12,.05,.6);return}
   if(state.k>=1){if(!seat)state.go=0;return}
   state.k=Math.min(1,state.k+dt/3.1);const n=state.k*8,i=Math.floor(n),e=i+smoothstep(n-i,.1,.8)
   if(i!==state.rung){state.rung=i;scrape('creak',.24,1.2,rnd(-.2,.2),1);knock('wood','wood',.2,.6)}
   const h=Math.min(1,e/7),x=h<.82?lerp(A.x,B.x,h/.82):lerp(B.x,C.x,(h-.82)/.18),z=h<.82?lerp(A.z,B.z,h/.82):lerp(B.z,C.z,(h-.82)/.18)
   walk.sit({x,z,eye:1.62+(up-ground(C.x,C.z))*Math.min(1,h/.9)+.0,exit:[A.x,A.z],...(state.k<.06?{yaw}:{})})
  })
  return {t,state,A,C,up}
 }
}

// One split of a round: two torn faces that meet at the heart, bark outside,
// sawn ends. Everything is drawn from the heart so that the rings run true.
function splitShape(seed,kind){
 const k=ware(seed),L=.37,N=22,quarter=[[0,0],[.147,.002],[.139,.046],[.112,.081],[.073,.104],[.026,.115],[0,.112]]
 const prof=[quarter,[[-.077,-.1],[-.032,-.114],[.03,-.115],[.079,-.099],[.009,0],[-.008,.001]],quarter.map(([z,y])=>[-z,y]).reverse()][kind],n=prof.length,off=[[-.073,0],[0,.115],[.073,0]][kind]
 const barked=[[1,2,3,4,5],[0,1,2],[0,1,2,3,4]][kind],j=(i,x)=>1+.035*sin(x*13+i*2.1+seed)+.02*sin(x*37+i*5)
 const pt=(i,x)=>{const [z,y]=prof[(i+n)%n];return [x,y*j(i,x),z*j(i+3,x)]}
 const mid=prof.reduce((a,b)=>[a[0]+b[0]/n,a[1]+b[1]/n],[0,0])
 const face=(i,bark)=>k.sheet(bark?'bark':['larch',{c:i%2?0xc98f55:0xb87c44}],(u,v)=>{const x=(v-.5)*L,a=pt(i,x),b=pt(i+1,x),m=[(a[2]+b[2])/2-mid[0],(a[1]+b[1])/2-mid[1]],l=hypot(...m)||1
  // A torn face is stepped and fluted along the grain, never flat.
  const e=sin(PI*u)**.6,bow=bark?.0035*sin(PI*u)+.0016*sin(u*9+x*41+i*2)*sin(x*67+u*5):e*(.0036*sin(u*11+seed+1.3*sin(x*7))+.0016*sin(u*31+x*5)+.0022*sin(x*21+u*4))
  return [x,lerp(a[1],b[1],u)+bow*m[1]/l,lerp(a[2],b[2],u)+bow*m[0]/l]},bark?6:16,N,{wear:bark?u=>u<.1&&!barked.includes((i+n-1)%n)||u>.9&&!barked.includes((i+1)%n)?.95:.05:.28,turned:true,flip:true,shade:(p,nn)=>bark?1:.9+.1*sin(p.z*410+p.y*370+2*sin(p.x*9))})
 for(let i=0;i<n;i++)face(i,barked.includes(i))
 for(const e of [-1,1])k.sheet('cut',(u,v)=>{const q=u*n,i=Math.floor(q)%n,f=q-Math.floor(q),x=e*L/2,a=pt(i,x),b=pt(i+1,x);return [x+e*.0016*sin(v*7+u*23)*(1-v),lerp(mid[1],lerp(a[1],b[1],f),v),lerp(mid[0],lerp(a[2],b[2],f),v)]},n*6,6,{flip:e<0,wear:(u,v)=>barked.includes(Math.floor(u*n)%n)?-v:0,shade:p=>1.04-.1*smoothstep(hypot(p.y,p.z),.05,.1)})
 const g=k.geometry().translate(0,off[1],off[0]),pts=[];for(const x of [-L/2,L/2])for(const [z,y] of prof)pts.push(x,y+off[1],z+off[0])
 return {g,hull:R=>[R.ColliderDesc.convexHull(new Float32Array(pts))]}
}
