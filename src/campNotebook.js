import * as T from 'three'
import {ware} from './ware.js'
import {breath,heard} from './sound.js'
import {scrape} from './knock.js'
import {tag,pressed} from './pinch.js'
import {key as slot} from './life.js'

// The notebook on the table. Leaves lift by the corner, bend, and fall the
// other way. Wind takes a loose leaf too, unless something is lying on it.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,abs,hypot,exp}=Math
const W=.273,H=.392,NU=18,NV=8,PW=384,PH=544
export function campNotebook({game,state:s,hands,world,sound,seats}){
 const {props,scene}=game,book=props.campKit.notebook,out=()=>!s.farm||s.farm.cargo>=3
 const maps=book.children.filter(o=>o.material.map&&o.material.map.image?.height>o.material.map.image?.width).map(o=>o.material.map)
 const [firstL,firstR]=maps
 for(const o of [...book.children])if(!(o.material.transparent&&o.geometry.attributes.position.count<12))o.removeFromParent()
 const at=V(5,.883,6.13),root=new T.Group();root.position.copy(at);book.add(root)

 // Leather boards, a hump of a spine, and two halves of sewn paper.
 const k=ware(61),hide=['leather',{c:0x8a451f}]
 for(const e of [-1,1]){
  k.sheet(hide,(u,v)=>[e*(.007+.293*u),.0044+.002*sin(PI*u)+.0012*(u>.9?1:0),(v-.5)*.424],14,3,{thick:.0062,flip:e<0,wear:(u,v)=>Math.max(smoothstep(u,.9,1),abs(v-.5)>.48?.8:0)*.8})
  // Corners of thinner calf, with a crease along the joint.
  for(const f of [-1,1])k.sheet(['leather',{c:0x4d2412}],(u,v)=>[e*(.3015-.055*u*(1-v)),.0082,f*(.2135-.055*v*(1-u))],4,4,{thick:.0012,flip:e*f>0,wear:.35})
  k.tube(['leather',{c:0x4d2412}],[[e*.018,.0078,-.21],[e*.018,.0078,.21]],.0012,{n:6,wear:.2})
 }
 k.sheet(hide,(u,v)=>[(u-.5)*.03,.0026-.0028*cos((u-.5)*PI),(v-.5)*.424],8,2,{thick:.005,wear:.25})
 const rise=u=>.0135+.0285*Math.pow(sin(PI*Math.pow(clamp(u,0,1),.46)),.8)*(1-.46*u)+.0062*u
 // The fore-edge shows the leaves, slightly out of true.
 for(const e of [-1,1]){
  const lines=(p,n,c)=>.86+.11*sin(p.y*2300+p.z*7)+.05*sin(p.y*5100)
  k.sheet('paper',(u,v)=>[e*(W+.0015-.0045*(1-v)+.0008*sin(u*31+v*9)),lerp(.0085,rise(1)-.0006,v),(u-.5)*(H+.002)],10,9,{flip:e>0,shade:lines})
  for(const f of [-1,1])k.sheet('paper',(u,v)=>[e*u*W,lerp(.0085,rise(u)-.0006,v),f*(H/2+.0005*sin(v*30+u*4))],16,8,{flip:e*f<0,shade:lines})
 }
 const boards=k.mesh('Notebook boards');root.add(boards)

 // ── Pages ───────────────────────────────────────────────────────────
 let wet=0,ruffle=0
 const paper=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.FrontSide})
 function page(side){
  const g=new T.PlaneGeometry(1,1,NU,NV),c=new Float32Array(g.attributes.position.count*3);g.setAttribute('color',new T.BufferAttribute(c,3))
  if(side<0){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const a=ix[i];ix[i]=ix[i+1];ix[i+1]=a}}
  const m=new T.Mesh(g,paper());m.receiveShadow=true;m.frustumCulled=false;m.name='Notebook page';return m
 }
 // Column u of a leaf standing at angle a, 0 on the right and PI on the left.
 const line=new Float32Array((NU+1)*4)
 function profile(a,lift=0,lead=0){
  let x=0,y=rise(0)+.0006;const flat=abs(cos(a))**1.5,sgn=cos(a)>=0?1:-1
  for(let i=0;i<=NU;i++){
   const u=i/NU,base=a-.42*sin(2*a)*(1-u)**1.2+lead*sin(a)*u*u,c=cos(base),q=sin(base)
   if(i){x+=c*W/NU;y+=q*W/NU}
   const r=(rise(u)-rise(0))*flat
   line[4*i]=x;line[4*i+1]=y+r;line[4*i+2]=c;line[4*i+3]=q
  }
 }
 function form(m,a,{lead=0,twist=0}={}){
  const p=m.geometry.attributes.position,c=m.geometry.attributes.color
  for(let j=0;j<=NV;j++){
   const v=j/NV;if(!j||twist)profile(clamp(a+twist*sin(a)*(v-.35),0,PI),0,lead)
   for(let i=0;i<=NU;i++){
    const u=i/NU,n=j*(NU+1)+i,buckle=wet*.0055*sin(u*19+v*7)*sin(v*15+u*4)*u
    p.setXYZ(n,line[4*i],line[4*i+1]+buckle+ruffle*.0016*sin(u*9+v*3),(v-.5)*H)
    const l=(.985-.36*exp(-u*13)+.012*sin(51*u+14*v))*(1-.24*wet)
    c.setXYZ(n,l,l*(1-.022*u-.02*wet),l*(1-.06*u-.07*wet))
   }
  }
  p.needsUpdate=c.needsUpdate=true;m.geometry.computeVertexNormals()
 }
 const right=page(1),left=page(-1),front=page(1),back=page(1)
 // The turning leaf shares one bent surface between its two printed sides.
 back.geometry=front.geometry.clone();back.geometry.setAttribute('position',front.geometry.attributes.position);back.geometry.setAttribute('normal',front.geometry.attributes.normal);back.geometry.setAttribute('color',front.geometry.attributes.color)
 {const uv=back.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}
 back.material.side=T.BackSide;front.castShadow=true
 const leafGroup=new T.Group();leafGroup.add(front,back);leafGroup.visible=false;root.add(right,left,leafGroup)
 const lay=()=>{form(right,0);form(left,PI)};lay()

 // What is on them. The first two are the owner's own. After those come
 // studies, some finished and some left for the pencil, then saved sketches.
 const studies=[larch,porcino,moka,roofTruss,beechLeaf,campFromPath],done=[1,1,1,.4,0,0],ink=[...done]
 const saved=()=>{const a=[];for(let i=0;i<12;i++){try{const u=localStorage.getItem(slot+'.page'+i);if(u)a.push(u)}catch{}}return a}
 let drawn=saved(),sheets=new Map()
 const count=()=>2+studies.length+drawn.length+(drawn.length%2),spreads=()=>Math.ceil(count()/2)
 function sheet(n){
  if(sheets.has(n))return sheets.get(n)
  const c=document.createElement('canvas');c.width=PW;c.height=PH;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;sheets.set(n,t);paint(n,t);return t
 }
 function paint(n,t=sheets.get(n)){
  if(!t)return
  const c=t.image,q=c.getContext('2d'),base=n%2?firstR:firstL
  if(n<2&&base){q.drawImage(base.image,0,0,PW,PH);t.needsUpdate=true;return}
  q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.fillStyle='#f3e8ce';q.fillRect(0,0,PW,PH)
  for(let i=0;i<900;i++){q.fillStyle=i%3?'#7a57270f':'#fffdf02e';q.fillRect((i*73.9+n*31)%PW,(i*i*.733+n*17)%PH,1.4,1)}
  // Foxing, and a ring where a cup once stood.
  for(let i=0;i<7;i++){const x=(i*139+n*83)%PW,y=(i*211+n*57)%PH,g=q.createRadialGradient(x,y,1,x,y,9+i);g.addColorStop(0,'#a8713a26');g.addColorStop(1,'#a8713a00');q.fillStyle=g;q.fillRect(x-20,y-20,40,40)}
  if(n===4){q.strokeStyle='#8a4a1c38';q.lineWidth=5;q.beginPath();q.arc(284,452,48,.4,6.1);q.stroke();q.strokeStyle='#8a4a1c55';q.lineWidth=1.3;q.beginPath();q.arc(284,452,50.5,0,5.6);q.stroke()}
  if(n<2+studies.length){const i=n-2,w=studies[i]();trace(q,w,Math.round(w.length*ink[i]))}
  else{const u=drawn[n-2-studies.length];if(u){const im=new Image();im.onload=()=>{const r=Math.min((PW-50)/im.width,(PH-90)/im.height),w=im.width*r,h=im.height*r;q.globalCompositeOperation='multiply';q.save();q.translate(PW/2,PH/2-14);q.rotate(.012);q.drawImage(im,-w/2,-h/2,w,h);q.restore();q.globalCompositeOperation='source-over';t.needsUpdate=true};im.src=u}}
  t.needsUpdate=true
 }
 let spread=0,mark=0
 const put=(m,n)=>{const has=n>=0&&n<count(),t=has?sheet(n):sheet(999);if(m.material.map!==t){const first=!m.material.map;m.material.map=t;if(first)m.material.needsUpdate=true}}
 const show=(way=0)=>{put(right,2*(spread+(way>0?1:0))+1);put(left,2*(spread-(way<0?1:0)));if(way){put(front,way>0?2*spread+1:2*spread-1);put(back,way>0?2*spread+2:2*spread)}leafGroup.visible=!!way}

 // ── The leaf in the hand ────────────────────────────────────────────
 let queue=0,last=0
 const hinge=side=>{
  const p=new T.Group();p.position.set(0,.03,0);p.name=side>0?'Notebook leaf':'Notebook leaf back';root.add(p);const show1=new T.Group();p.add(show1)
  const t=hands.hinge('notebook leaf'+(side>0?'':' back'),p,{axis:V(0,0,1),min:0,max:PI,mass:.16,friction:.4,drag2:3.2,bounce:0,material:'paper',size:.3,creak:null,when:out,reach:2.1,cursor:'open',
   glowRoot:side>0?right:left,sounds:{start:()=>rustle(.5),stop:()=>rustle(.24)},
   shape:R=>[R.ColliderDesc.cuboid(W/2,.008,H/2).setTranslation(side*W/2,.002,0)],
   changed(v,quiet,speed){if(quiet)return;turning(side,v,speed||0)},
   rested(v){if(v>PI/2)commit(side);else if(leafGroup.visible){leafGroup.visible=false;show()}}})
  t.tap=()=>{if(!can(side)){rustle(.2);return true}t.goal=t.value>PI/2?0:PI;hands.physics.movers.add(t);t.moving=true;rustle(.5);return true}
  const pose=t.pose;t.pose=v=>pose(side*v)
  const drag=t.drag;t.drag=(...a)=>drag(...a).multiplyScalar(side)
  // A pencil in the hand adds to the drawing under it.
  t.accepts=o=>o.id==='pencil'&&room(side)!=null?'write':null
  t.accept=o=>{const n=room(side);if(n==null)return false;scribe(n,o);return true}
  // Thumb and finger take the outer edge, and it lifts as they do.
  const on=pressed(),edge=Array.from({length:NV-1},(_,j)=>(j+1)*(NU+1)+NU)
  t.knob=p=>{turning(side,Math.max(t.value,.02),0);
   // Past the middle it falls by itself, and nobody holds it down to the table.
   return {...tag(front,p,edge,i=>[i-NU-1,i-3],{r:.002,on}),free:()=>t.value>2.35}}
  t.tick=dt=>{if(!on.step(dt)||t.value>.09)return;if(on.k)turning(side,Math.max(t.value,.09*on.k),0);else if(!t.value&&!t.moving&&leafGroup.visible){leafGroup.visible=false;show()}}
  t.keep=()=>side>0?[spread,mark,...ink.slice(3).map(v=>Math.round(v*100))]:undefined
  return t
 }
 const can=side=>side>0?spread<spreads()-1:spread>0
 const rustle=v=>{const n=hands.near(at),p=hands.pan(at);breath(2700,.34*v*n,.16,0,.7,p);breath(5200,.2*v*n,.1,.05,1,p);if(v>.3)heard('page')}
 function turning(side,v,speed){
  const now=side>0?1:-1
  if(!can(side)&&v>.32)v=.32
  if(!leafGroup.visible&&v>.004)show(now)
  form(front,side>0?v:PI-v,{lead:clamp(-side*speed*.05,-.5,.5)+(side>0?.34:-.34)*(v<PI/2?1:-.4),twist:.3*(v<PI/2?side:-side)});back.geometry.attributes.position.needsUpdate=true
  if(abs(v-last)>.42){last=v;rustle(.2)}
 }
 const still=t=>{t.value=0;t.v=0;t.goal=null;t.pose(0);if(t.body){const p=t.root.getWorldPosition(V()),q=t.root.getWorldQuaternion(new T.Quaternion());t.body.setTranslation(p,true);t.body.setRotation(q,true);hands.physics.touch()}}
 function commit(side){
  const t=side>0?fore:aft;if(can(side))spread+=side;still(t);t.last=0;leafGroup.visible=false;show();hands.store(t);hands.store(fore);last=0
  if(queue&&--queue>0)setTimeout(()=>(flick>0?fore:aft).tap(),20)
 }
 let flick=1
 const go=n=>{if(n===spread)return rustle(.3);flick=n>spread?1:-1;queue=abs(n-spread);(flick>0?fore:aft).tap()}
 const fore=hinge(1),aft=hinge(-1)
 const load=e=>{if(Array.isArray(e)){spread=clamp(e[0]|0,0,spreads()-1);mark=e[1]|0;e.slice(2).forEach((v,i)=>{if(i<3)ink[i+3]=clamp(v/100,done[i+3],1)})}}
 fore.restore=load;fore.fresh=()=>{};aft.restore=()=>still(aft);still(aft);load(s.things?.['notebook leaf']?.[1]);show()

 // ── Pencil ──────────────────────────────────────────────────────────
 const e=ware(62),hex=(r,x0,x1)=>{const g=new T.CylinderGeometry(r,r,x1-x0,6,1,true).rotateZ(-PI/2).translate((x0+x1)/2,0,0).toNonIndexed();g.computeVertexNormals();return g}
 e.put(['red',{c:0xa53620,r:.42}],hex(.0039,-.0648,.0672),{along:'x',wear:p=>p.x<-.056?.7:.12+.5*exp(-(((p.x+.03)/.02)**2))})
 e.put('larch',new T.CylinderGeometry(.0038,.0011,.0175,18,1).rotateZ(PI/2).translate(-.0733,0,0),{along:'x',shade:p=>.96+.1*sin(Math.atan2(p.y,p.z)*9)});e.put('graphite',new T.ConeGeometry(.0011,.0056,10).rotateZ(PI/2).translate(-.0848,0,0),{along:'x'})
 for(let i=0;i<3;i++)e.ring('brass',.0039,.00045,{at:[.0692+.0028*i,0,0],rot:[0,0,PI/2],steps:20,n:6,wear:.6});e.rod('brass',[.0668,0,0],[.0778,0,0],.0039,.0039,{wear:.4});e.put(['ruby',{c:0xb8685c,r:.8}],new T.CapsuleGeometry(.0034,.0052,4,12).rotateZ(PI/2).translate(.0806,0,0),{wear:.3})
 // Teeth marks near the end.
 for(let i=0;i<5;i++)e.ball('larch',.0010,{at:[.050+.0036*i,.0033*cos(i*1.9),.0033*sin(i*1.9)],flatten:.5})
 const stick=new T.Group();stick.name='Red pencil';stick.add(e.mesh('Pencil'));stick.position.set(5.424,.8864,6.161);stick.rotation.y=-1.257;scene.add(stick)
 const prism=R=>{const p=[];for(const x of [-.08,.084])for(let i=0;i<6;i++)p.push(x,.0039*cos(i*PI/3),.0039*sin(i*PI/3));return [R.ColliderDesc.convexHull(new Float32Array(p))]}
 const pencil=hands.loose('pencil',stick,{material:'wood',mass:.012,shape:prism,friction:.4,sail:0,when:out,hold:[.13,-.12,-.36],grip:'write',gripAt:[-.0555,0,0],gripAxis:[1,0,0],small:true,hang:V(),
  work:t=>!(t.pos&&hypot(t.pos.x-5,t.pos.z-6)<1.4)})
 pencil.box=new T.Box3(V(-.0876,-.0036,-.0039),V(.0866,.0036,.0039))
 seats.seat('gutter',{at:V(5,.883+rise(0)+.0037,6.12),turn:PI/2+.02,r:.075,takes:t=>t===pencil,when:out,material:'paper'})
 const room=side=>{const n=2*spread+(side>0?1:0)-2;return n>=0&&n<studies.length&&ink[n]<1&&!leafGroup.visible?n:null}
 let writing=0
 function scribe(n,o){
  ink[n]=Math.min(1,ink[n]+.13);writing=1;paint(n+2)
  const p=o.root.position;for(let i=0;i<6;i++)breath(2900+Math.random()*1500,.16,.05+Math.random()*.05,i*.085,1.3,hands.pan(p));heard('pencil');hands.store(fore)
 }
 pencil.tick=dt=>{if(writing<=0)return;writing=Math.max(0,writing-dt*1.7);const q=sin(PI*writing);pencil.hold[0]=.13-.09*q+.02*q*sin(writing*44);pencil.hold[1]=-.12-.03*q+.008*q*sin(writing*61);pencil.hold[2]=-.36-.2*q}

 // ── Ribbon ──────────────────────────────────────────────────────────
 // It lies over the marked opening and hangs out at the foot.
 const RN=18,rg=new T.PlaneGeometry(1,1,2,RN),silk=new T.Mesh(rg,new T.MeshStandardMaterial({color:0x9f3521,roughness:.5,side:T.DoubleSide}));silk.name='Ribbon';silk.castShadow=true;silk.frustumCulled=false
 const tail=new T.Group();tail.position.set(.004,0,0);tail.add(silk);root.add(tail)
 let pull=0,lastPose=-1
 const ribbonPose=t=>{
  const p=rg.attributes.position,b=world.wind(at),f=b.power>.45?b.power-.35:0
  for(let j=0;j<=RN;j++){
   const v=j/RN,z=-.2+.46*v+.03*pull,out1=smoothstep(z,H/2-.004,H/2+.055),e2=smoothstep(z,.2,.26)
   const y=lerp(rise(0)+.0022,.0022,out1)+e2*f*.02*(1+sin(t*9+v*5)),x=.004*sin(v*8+mark)+e2*(.016+.012*f*sin(t*6.1))
   for(let i=0;i<=2;i++){const n=(RN-j)*3+i,notch=j===RN&&i===1?-.008:0;p.setXYZ(n,x+(i-1)*.0068,y+.0006*sin(v*40+i),z+notch)}
  }
  p.needsUpdate=true;rg.computeVertexNormals()
 }
 ribbonPose(0)
 const bookmark=hands.press('notebook ribbon',tail,{material:'cloth',size:.05,small:true,cursor:'tap',when:out,shape:R=>[R.ColliderDesc.cuboid(.017,.008,.034).setTranslation(.014,.006,.235)],
  act(){pull=1;scrape('cloth',.16,.1,hands.pan(at),hands.near(at));if(mark!==spread)go(mark);else rustle(.2)}})
 // With the pencil or a leaf in hand it is laid at the open page instead.
 bookmark.use=undefined;bookmark.sign=()=>mark===spread?null:'fold'
 bookmark.accepts=()=>null
 const press0=bookmark.act;bookmark.tap=()=>{press0();return true};bookmark.act=()=>{mark=spread;pull=1;scrape('cloth',.2,.1,hands.pan(at),hands.near(at));hands.store(fore)}

 // ── Weather on the paper ────────────────────────────────────────────
 let seen=0,weight=0,shownWet=0
 const p0=V(at.x,at.y+.06,at.z)
 world.rules.push((dt,t)=>{
  if(!book.visible||!out()){return}
  if(hands.camera.position.distanceToSquared(at)>120)return
  if(pull>0)pull=Math.max(0,pull-dt*3)
  const b=world.wind(p0)
  if(b.power>.45||pull>0||t-lastPose>1){if(t-lastPose>.03){lastPose=t;ribbonPose(t)}}
  // Let go halfway and the leaf falls whichever way it leans.
  for(const q of [fore,aft]){
   if(q.value>.001&&q.goal==null&&!(hands.grip?.dragging&&hands.grip.thing===q)){q.goal=q.value+q.v*.13>PI/2&&can(q===fore?1:-1)?PI:0;hands.physics?.movers.add(q);q.moving=true}
  }
  if(t-seen>.5){
   seen=t;weight=0
   for(const o of hands.things)if(o.kind==='loose'&&o.shown&&!o.held&&abs(o.root.position.x-5)<.29&&abs(o.root.position.z-6.13)<.21&&o.root.position.y>.88&&o.root.position.y<1.1)weight++
   const rain=world.sky().rain&&world.exposed(p0,root)
   wet=clamp(wet+(rain?.5/40:-.5/(props.campKit&&world.heat?.(p0)>.2?25:90)),0,1)
   if(abs(wet-shownWet)>.06||wet===0&&shownWet>0){shownWet=wet;lay()}
   if(!weight&&!leafGroup.visible&&b.power>.82&&wet<.4&&Math.random()<.3&&hands.held!==pencil){const q=Math.random()<.7&&can(1)?fore:can(-1)?aft:fore;q.v+=b.power*(2.2+Math.random()*3);q.moving=true;hands.physics?.movers.add(q);show(q===fore?1:-1);rustle(.35)}
  }
 })
 // New drawings from the sketching table appear at the back.
 hands.on('use',()=>{})
 const refresh=()=>{const now=saved();if(now.length!==drawn.length||now.some((u,i)=>u!==drawn[i])){drawn=now;for(const [n,t] of sheets)if(n>=2+studies.length&&n!==999)paint(n,t);show()}}
 let kept=-1;world.rules.push((dt,t,on)=>{if(on&&kept===0)refresh();kept=on?1:0})
 return {fore,aft,pencil,bookmark,go,get spread(){return spread},get mark(){return mark},get ink(){return [...ink]},get wet(){return wet},get weight(){return weight}}
}

// ── Drawings ──────────────────────────────────────────────────────────────
// Each is a list of strokes, in the order a hand would make them.
function trace(q,list,n){
 q.lineCap=q.lineJoin='round'
 for(let i=0;i<n;i++){const [pts,w=1.5,a=.72,col='#3d3026']=list[i];q.strokeStyle=col;for(let r=0;r<2;r++){q.globalAlpha=a*(r?.5:.8);q.lineWidth=w*(r?.7:1);q.beginPath();pts.forEach(([x,y],j)=>{const d=r?.9:.4,X=x+d*sin(j*1.7+i*3+r),Y=y+d*cos(j*2.3+i+r*2);j?q.lineTo(X,Y):q.moveTo(X,Y)});q.stroke()}}
 q.globalAlpha=1
}
const curve=(f,n=16)=>Array.from({length:n+1},(_,i)=>f(i/n))
const hatch=(list,x,y,w,h,n,a=.35,tilt=.5)=>{for(let i=0;i<n;i++){const t=(i+.5)/n;list.push([[[x+w*t+h*tilt*.5,y],[x+w*t-h*tilt*.5,y+h*(.75+.25*sin(i*2.1))]],1,a])}}
function larch(){
 const o=[],stem=t=>[60+250*t,410-250*t-46*sin(PI*t)];o.push([curve(stem,24),3.4,.8],[curve(t=>{const p=stem(t);return [p[0]+3,p[1]+5]},24),1.4,.6])
 for(let i=0;i<9;i++){const t=.08+.1*i,[x,y]=stem(t),e=i%2?-1:1,cx=x-11*e*.6,cy=y-11*e;o.push([[[x,y],[cx,cy]],3,.7]);for(let j=0;j<13;j++){const a=-PI/2*e+(j-6)*.24-.5*(e>0?1:-1)*.4,l=33+7*sin(j*2+i);o.push([[[cx,cy],[cx+l*.6*cos(a),cy+l*.6*sin(a)],[cx+l*cos(a+.09),cy+l*sin(a+.09)]],1.1,.62,'#5b5a2c'])}}
 for(const [x,y] of [[128,236],[232,142]]){for(let r=0;r<6;r++)for(let c=0;c<4;c++){const w=30*sin(PI*(r+1.1)/7.4),X=x+(c-1.5)*w*.52,Y=y+r*11;o.push([curve(t=>[X+w*.3*cos(PI*t),Y+9*sin(PI*t)],8),1.4,.72,'#5a3a22'])}o.push([[[x,y-4],[x+3,y-20]],2.4,.7])}
 return o
}
function porcino(){
 const o=[];o.push([curve(t=>[62+250*t,262-124*sin(PI*t)**.72],30),2.4,.82],[curve(t=>[62+250*t,262+20*sin(PI*t)],20),1.8,.75],[curve(t=>[150-18*sin(PI*t),276+140*t],16),2.2,.8],[curve(t=>[228+26*sin(PI*t*.9),276+144*t],16),2.2,.8],[curve(t=>[150+104*t,416+12*sin(PI*t)],12),1.8,.7])
 for(let i=0;i<20;i++){const t=i/19;o.push([curve(u=>[232+66*t-14*u,(262-124*sin(PI*(.68+.27*t))**.72)+14+u*(20+30*(1-t))],5),1,.4,'#6b3f1f'])}
 for(let i=0;i<9;i++)for(let j=0;j<5;j++){const x=158+j*18+(i%2)*8,y=292+i*12;o.push([[[x,y],[x+7,y+7],[x,y+14]],.9,.32])}
 hatch(o,218,300,34,104,9,.42,.2);for(let i=0;i<24;i++){const x=70+i*10.5,h=18+17*Math.abs(sin(i*2.7));o.push([curve(t=>[x+8*sin(i)*t*t,432-h*t],5),1.3,.55,'#50602f'])}
 o.push([curve(t=>[264+44*t,424-6*sin(PI*t)],8),2,.6,'#5a3a22'],[curve(t=>[270+22*cos(6.3*t),410+13*sin(6.3*t)],14),1.5,.6,'#5a3a22'])
 return o
}
function moka(){
 const o=[],P=(...p)=>o.push([p,2,.8]);P([118,428],[134,304],[246,304],[262,428],[118,428]);P([134,304],[128,288],[252,288],[246,304]);P([128,288],[112,170],[268,170],[252,288]);P([112,170],[92,142],[80,156],[116,204]);P([112,170],[128,152],[252,152],[268,170]);P([128,152],[186,128],[252,152]);P([182,130],[180,112],[198,112],[196,130])
 P([266,180],[318,176],[322,196],[312,276],[298,274],[302,202],[264,206]);for(const [a,b,c,d] of [[158,304,150,428],[222,304,230,428],[158,170,164,288],[222,170,216,288]])o.push([[[a,b],[c,d]],1.3,.6])
 hatch(o,232,312,22,110,8,.45,.15);hatch(o,224,176,34,106,10,.42,-.15);hatch(o,118,430,150,12,26,.36);for(let i=0;i<4;i++)o.push([curve(t=>[96-16*t+10*sin(t*7+i),132-(70+i*13)*t],14),1.3,.35]);o.push([curve(t=>[148+12*cos(6.3*t),356+12*sin(6.3*t)],14),1.5,.7])
 return o
}
function roofTruss(){
 const o=[],L=(a,b,w=2)=>o.push([[a,b],w,.78]);const q=[[50,330],[190,150],[330,330]];for(const d of [0,14]){L([50-d*.4,330+d],[190,150+d*1.3]);L([190,150+d*1.3],[330+d*.4,330+d])}
 L([40,344],[340,344]);L([40,360],[340,360]);L([182,170],[182,344]);L([198,170],[198,344]);L([118,254],[182,320],1.6);L([126,246],[182,304],1.6);L([262,254],[198,320],1.6);L([254,246],[198,304],1.6)
 for(let i=0;i<12;i++){const t=i/12;L([190+150*t+4,142+193*t],[212+150*t,136+193*t],1.2);L([212+150*t,136+193*t],[204+150*(t+.08),142+193*(t+.08)],1.2)}
 hatch(o,184,176,12,160,16,.4,1);L([40,398],[340,398],1);L([40,390],[40,406],1);L([340,390],[340,406],1);for(let i=0;i<9;i++)o.push([curve(t=>[60+32*i+18*t,352+3*sin(t*6+i)],6),.9,.4])
 L([60,440],[150,440],1.8);L([60,470],[150,470],1.8);L([150,440],[150,448],1.6);L([150,470],[150,462],1.6);L([150,448],[178,448],1.6);L([150,462],[178,462],1.6);L([178,448],[178,462],1.6);L([200,440],[290,440],1.8);L([200,470],[290,470],1.8);L([200,440],[200,448],1.6);L([200,448],[228,448],1.6);L([228,448],[228,462],1.6);L([228,462],[200,462],1.6);L([200,462],[200,470],1.6)
 return o
}
function beechLeaf(){
 const o=[],m=t=>[90+206*t,430-300*t+20*sin(PI*t)],n=[.82,.57];o.push([curve(t=>m(-.16+1.13*t),24),2.4,.8])
 const w=t=>84*Math.pow(sin(PI*clamp(t,0,1)),.72)*(1-.25*t);for(const e of [-1,1]){o.push([curve(t=>{const [x,y]=m(t),d=(w(t)+2.4*sin(t*62))*e;return [x+n[0]*d,y+n[1]*d]},60),2,.8]);for(let i=1;i<8;i++){const t=i/8.6;o.push([curve(u=>{const [x,y]=m(t+.13*u),d=w(t+.13*u)*u*.98*e;return [x+n[0]*d,y+n[1]*d]},10),1.4,.68])}}
 for(let i=0;i<34;i++){const t=.08+.026*i,[x,y]=m(t),d=w(t);o.push([[[x+n[0]*d*.3,y+n[1]*d*.3],[x+n[0]*d*.86-4,y+n[1]*d*.86-8]],1,.3,'#8a4a1f'])}
 return o
}
function campFromPath(){
 const o=[];o.push([curve(t=>[24+336*t,204-70*sin(t*3.1)-22*sin(t*11)-6*sin(t*37)],60),1.5,.6]);for(let i=0;i<26;i++){const x=60+i*11;o.push([[[x,186-60*sin((x-24)/336*3.1)],[x-9,214-50*sin((x-24)/336*3.1)]],.9,.3])}
 for(const [x,h] of [[52,120],[86,92],[318,132]]){o.push([[[x,330],[x,330-h]],1.8,.7]);for(let i=0;i<9;i++){const y=330-h+i*h/9.5,w=5+i*3.4;o.push([[[x-w,y+9],[x,y],[x+w,y+9]],1.3,.6,'#3f4b2d'])}}
 const L=(...p)=>o.push([p,2,.8]);L([200,176],[116,292],[112,350],[288,350],[284,292],[200,176]);L([200,176],[158,300],[156,350]);L([200,176],[244,300],[246,350]);L([200,196],[178,350]);L([200,196],[222,350]);o.push([curve(t=>[116+168*t,292+6*sin(PI*t*6)],30),1.4,.65]);L([116,292],[78,358]);L([284,292],[322,358]);hatch(o,246,240,34,104,12,.4,-.3);hatch(o,182,240,36,108,14,.5,.1)
 L([98,404],[240,404],[252,420],[88,420],[98,404]);L([106,420],[98,460]);L([236,420],[246,460]);L([150,404],[150,392],[166,392],[166,404]);o.push([curve(t=>[60+270*t,470+8*sin(t*9)],30),1.2,.45]);for(let i=0;i<20;i++)o.push([[[40+i*16,476],[44+i*16,466-6*abs(sin(i*3))]],1.1,.5,'#50602f'])
 return o
}
