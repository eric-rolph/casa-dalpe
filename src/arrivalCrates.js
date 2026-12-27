import * as T from 'three'
import {dice} from './craft.js'
import {breath,heard} from './sound.js'
import {ground} from './world.js'

// Three planked boxes from the valley. The lids are nailed. A pull starts the
// nails, a second pull or the bar brings them out, and under the lid is
// straw. What the packers put in the straw stays yours.
const {clamp,lerp}=T.MathUtils,V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0)
const rand=(a,b)=>a+Math.random()*(b-a)
const larch=[0xb38658,0xa97b4f,0xc69865,0x9a6a43,0xd3a56c]
export function crates({game,hands,world,sound,shop,field}){
 const {kit,mats,painted,standard}=shop,{scene}=game,{tinder,appear}=field
 // The stencil and the dispatch slip, in the packers' own hand.
 const slip=name=>standard(0xffedd5,{map:painted(256,q=>{
  q.fillStyle='#e7cf99';q.fillRect(0,0,256,256);const r=dice(name.length*31)
  for(let i=0;i<60;i++){q.fillStyle='#a3834a14';q.beginPath();q.arc(r()*256,r()*256,6+r()*34,0,7);q.fill()}
  q.strokeStyle='#795539';q.lineWidth=3;q.strokeRect(8,10,240,236)
  q.font='bold 27px Georgia';q.textAlign='center';q.fillStyle='#3d483f';q.fillText('VALLE MAIRA',128,49);q.fillRect(24,64,208,2)
  q.font='italic 26px Georgia';q.fillText('Alpe del Sole',128,107);q.font='bold 35px Georgia';q.fillText(name,128,182)
  q.strokeStyle='#a33921';q.lineWidth=5;q.beginPath();q.arc(202,192,35,0,2*PI);q.stroke();q.fillStyle='#a33921'
  q.beginPath();q.moveTo(174,203);q.lineTo(192,180);q.lineTo(201,192);q.lineTo(216,172);q.lineTo(231,203);q.fill()
 })})

 // ── Straw ────────────────────────────────────────────────────────────
 // The last wisps give way: what lies in them stands on the boards.
 const SOLID=(4<<16)|(2|16),HAND=(4<<16)|8
 const gold=[0xd8b968,0xc9a552,0xe4cb85,0xb8923f,0xceb273]
 function wisps(k,n,r,place,len=[.09,.2]){
  for(let i=0;i<n;i++){
   const [x,y,z]=place(r),a=r()*2*PI,b=(r()-.35)*.7,l=lerp(len[0],len[1],r()),c=(r()-.5)*.9,w=.0011+r()*.0009,pts=[]
   for(let j=0;j<=4;j++){const u=(j/4-.5)*l,e=a+c*u*7;pts.push([x+Math.cos(e)*u,y+Math.sin(b)*u+.02*Math.sin(j*.8)*r(),z+Math.sin(e)*u])}
   // Three-sided stalks are enough at this size and still catch the light.
   const line=new T.CatmullRomCurve3(pts.map(p=>V(...p)));k.add('straw',gold[i%5],new T.TubeGeometry(line,5,w,3))
  }
 }
 const tufts=[1,2,3].map(n=>{const k=kit(),r=dice(n*913);wisps(k,46,r,r=>{const a=r()*6.28,b=r()*3.14,d=r()**.5*.045;return [Math.cos(a)*Math.sin(b)*d,.045+Math.cos(b)*d*.7,Math.sin(a)*Math.sin(b)*d]},[.07,.15]);return k.done('Straw')})
 function tuft(at){
  const m=tufts[Math.random()*3|0].clone();m.position.copy(at);m.rotation.y=rand(0,6);scene.add(m)
  const t=hands.spawn(m,{material:'paper',mass:.03,shape:'ball',box:new T.Box3(V(-.05,0,-.05),V(.05,.09,.05)),hold:[.15,-.17,-.4]})
  // A gust takes it tumbling over the grass.
  t.force=(h,b)=>{if(t.held||t.indoors)return;const w=t.breeze;if(!w||w.power<.16)return;const v=b.linvel();b.applyImpulse({x:(w.x*3.2-v.x)*.03*h*1.6,y:.03*h*w.power*2.4*Math.random(),z:(w.z*3.2-v.z)*.03*h*1.6},true)}
  t.tick=(dt)=>{if((t.feel=(t.feel||0)-dt)<0){t.feel=.4;t.breeze=world.wind(t.root.position);t.indoors=!!world.inside(t.root.position);if(!t.held&&!t.indoors&&t.breeze.power>.34&&t.body?.isSleeping()&&t.far<14&&Math.random()<.3)t.body.wakeUp()}}
  return tinder(t,{time:2.6,size:.2})
 }

 // ── A crate ──────────────────────────────────────────────────────────
 function crate(id,{x,z,w,h,d,tag,seed,group,when,busy,full=3,find}){
  const y0=ground(x,z),base=.083,th=.021,top=base+h,r=dice(seed*191),k=kit(),pine=i=>larch[(i+seed)%5],grime=c=>{const b=new T.Color(c);return p=>b.clone().multiplyScalar(p.y<.13?.62+.3*(p.y/.13):.92+.08*Math.sin(p.y*30+p.x*4))}
  const root=new T.Group();root.name='Crate '+tag;root.position.set(x,y0,z)
  for(const e of [-1,1])k.box('wood',grime(0x6e4a30),.09,base,d+.02,[e*w*.31,base/2,0],null,.006)
  const n=Math.round(h/.115),bh=h/n
  for(let i=0;i<5;i++)k.box('wood',grime(pine(i)),w-.01,.018,d/5-.003,[0,base+.009,(i-2)*d/5],null,.003)
  for(let i=0;i<n;i++){
   const y=base+bh*(i+.5),gap=.0035
   for(const e of [-1,1]){
    k.box('wood',grime(pine(i*2+(e>0?1:3))),w,bh-gap,th,[(r()-.5)*.004,y,e*(d/2-th/2)],[0,0,(r()-.5)*.004],.003)
    k.box('wood',grime(pine(i+(e>0?2:0))),th,bh-gap,d-2*th-.002,[e*(w/2-th/2),y,0],[(r()-.5)*.004,0,0],.003)
   }
  }
  // Corner posts inside, battens outside, clenched nails and strap iron.
  for(const e of [-1,1])for(const f of [-1,1]){
   k.box('wood',0x8a5f3c,.036,h-.012,.036,[e*(w/2-th-.018),base+h/2-.006,f*(d/2-th-.018)],null,.004)
   k.box('wood',grime(pine(1)),.074,h+.004,.019,[e*(w/2-.052),base+h/2,f*(d/2+.0095)],null,.004)
   for(let i=0;i<n;i++)for(const q of [-.018,.018])k.add('metal',0x5d5a55,new T.CylinderGeometry(.0042,.0046,.003,8),[e*(w/2-.052)+q,base+bh*(i+.5)+q*.5,f*(d/2+.0195)],[f*PI/2,0,0])
   k.band('metal',0x53504b,[[e*(w/2+.0012),base+.05,f*(d/2-.12)],[e*(w/2+.0012),base+.05,f*(d/2-.001)]],.024,.0015,[0,1,0],3)
  }
  // Rope handles knotted through both ends.
  for(const e of [-1,1]){const X=e*(w/2+.002),Y=top-.13;k.cord(0xcbb188,[[X-e*.01,Y,-.1],[X+e*.012,Y,-.1],[X+e*.034,Y-.05,-.082],[X+e*.03,Y-.083,0],[X+e*.034,Y-.05,.082],[X+e*.012,Y,.1],[X-e*.01,Y,.1]],.0105,34);for(const f of [-1,1])k.add('cord',0xbfa479,new T.SphereGeometry(.0165,12,9),[X-e*.026,Y,f*.1])}
  const body=k.done('box',root)
  const paper=new T.Mesh(new T.PlaneGeometry(.215,.135,6,2),slip(tag));{const p=paper.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.0016*Math.sin(p.getX(i)*40)*Math.cos(p.getY(i)*30)+(p.getX(i)>.1&&p.getY(i)<-.05?.012:0));paper.geometry.computeVertexNormals()}
  paper.position.set(0,top-h*.42,d/2+.003);paper.rotation.z=-.034;paper.receiveShadow=true;root.add(paper)
  root.userData.hard=true;(group||scene).add(root)
  const shade=field.trace('shade').lay(x,z,w*1.4,d*1.45);const wornPatch=field.trace('earth').lay(x+.02,z,w*1.12,d*1.12)
  // The lid hangs from two leather tongues at the back.
  const lk=kit(),pivot=new T.Group();pivot.name='Lid '+tag;pivot.position.set(x,y0+top,z-d/2);scene.add(pivot)
  const m=Math.max(4,Math.round(d/.13)),bw=(d+.022)/m
  for(let i=0;i<m;i++)lk.box('wood',p=>new T.Color(pine(i*3+1)).multiplyScalar(p.y>.02?1.02:.86),w+.026+(r()-.5)*.01,.0205,bw-.004,[(r()-.5)*.006,.0135,bw*(i+.5)-.011],[0,(r()-.5)*.004,0],.0035)
  for(const e of [-1,1]){
   lk.box('wood',0x90643f,.062,.02,d-2*th-.05,[e*(w/2-.1),-.0095,d/2],null,.004)
   for(let i=0;i<m;i++)lk.add('metal',0x64605a,new T.CylinderGeometry(.0044,.0047,.0026,8),[e*(w/2-.1)+(r()-.5)*.02,.0248,bw*(i+.5)-.011])
   lk.box('hide',0x6d4226,.05,.004,.09,[e*w*.28,.0258,.03],null,.0015);lk.box('hide',0x6d4226,.05,.055,.004,[e*w*.28,.0,-.0095],null,.0015)
   // Nails that came out with the lid, some of them bent.
   for(let i=0;i<3;i++){const nx=e*(w/2-.012),nz=.06+i*(d-.12)/2,b=(r()-.5)*.012;lk.cord(0x77736c,[[nx,.004,nz],[nx+b*.3,-.014,nz],[nx+b,-.03,nz+b*.5]],.0017,6,false,'metal')}
  }
  for(let i=0;i<4;i++){const nx=(i-1.5)*w*.27,b=(r()-.5)*.012;lk.cord(0x77736c,[[nx,.004,d-.012],[nx+b*.3,-.014,d-.012],[nx+b,-.03,d-.012+b]],.0017,6,false,'metal')}
  lk.done('lid',pivot)
  const at=()=>pivot.getWorldPosition(V()),squeal=v=>{const p=at(),n=hands.near(p),q=hands.pan(p);for(let i=0;i<5;i++)setTimeout(()=>hands.scrape('iron',1.5*v*rand(.6,1),.2,q,n),i*rand(28,46));hands.scrape('creak',.8*v,.7,q,n)}
  const lid=hands.hinge('lid '+id,pivot,{axis:V(-1,0,0),min:0,max:1.98,start:0,mass:1.6,friction:.7,bounce:.1,material:'wood',size:w,latchAt:null,latched:true,latchPull:.07,creak:'creak',creakEvery:.13,when,big:true,
   sounds:{unlatch:()=>free(1),stop:v=>{const p=at(),n=hands.near(p);hands.knock('wood','wood',Math.min(1,v*1.5),w,hands.pan(p),n);if(lid.value<.1&&v>.25)world.emit('dust',{at:V(x,y0+top,z+d/2),n:5,dir:UP,speed:.25,spread:.9})},start:null},
   // Its own weight closes it, or lays it over backwards past upright.
   gust:()=>-5.4*Math.cos(lid.value-.06)})
  lid.nails=2
  const free=v=>{lid.nails=0;lid.latched=false;squeal(v);const p=at();sound('wood',.6*hands.near(p),{pan:hands.pan(p)});world.emit('chip',{at:V(x,y0+top,z+d/2),n:6,dir:V(0,.7,1),speed:.8,spread:.5,size:.7});world.emit('dust',{at:V(x,y0+top,z+d/2),n:6,dir:UP,speed:.3,spread:.9});hands.store(lid)}
  lid.tap=()=>{
   if(lid.nails===2){lid.nails=1;lid.latched=false;lid.v=2.1;hands.physics.movers.add(lid);lid.moving=true;squeal(.7);hands.store(lid);return true}
   if(lid.nails===1)free(1);return false
  }
  lid.accepts=o=>o.lever&&lid.nails?'open':null
  lid.accept=()=>{free(1.2);hands.knock('iron','wood',.6,.4,...[at()].flatMap(p=>[hands.pan(p),hands.near(p)]));lid.goal=lid.max;hands.physics.movers.add(lid);lid.moving=true}
  lid.keep=()=>lid.nails;lid.restore=v=>{lid.nails=v??2;lid.latched=lid.nails>0&&lid.value<.02}
  const lt=lid.tick;lid.tick=(dt)=>{lt?.(dt);if(!lid.latched)field.weigh(lid);if(lid.nails&&lid.value<.004&&!lid.moving)lid.latched=true}
  if(busy)lid.work=o=>!busy(o)

  // Straw to the brim, then a nest with the goods in it.
  const sw=w-2*th-.012,sd=d-2*th-.012,deep=[.044,.044,h*.56,h*.84],sr=new T.Group();sr.name='Packing straw '+tag;sr.position.set(x,y0+base+.018,z);scene.add(sr)
  const layer=(lv,n)=>{
   const s=kit(),q=dice(seed*37+lv),H=deep[lv]
   const g=new T.PlaneGeometry(sw,sd,14,11).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i);p.setY(i,(lv>1?H-.034:.003)+(lv>1?.022*Math.cos(X/sw*2.6)*Math.cos(Z/sd*2.6):.018*((2*X/sw)**2+(2*Z/sd)**2))+(lv>1?.008:.003)*Math.sin(X*47+lv)*Math.sin(Z*53))}
   g.computeVertexNormals();s.add('cloth',p=>new T.Color(0x9a7730).multiplyScalar(.7+.3*Math.sin(p.x*120)*Math.sin(p.z*133)),g)
   wisps(s,n,q,r=>{const X=(r()-.5)*(sw-.1),Z=(r()-.5)*(sd-.1);return [X,H-(lv>1?.02:.034)+(lv>1?.03*Math.cos(X/sw*2.6)*Math.cos(Z/sd*2.6):.022*((2*X/sw)**2+(2*Z/sd)**2))+r()*.014,Z]},[.08,.19])
   const m=s.done('straw '+lv,sr);m.visible=false;return m
  }
  const layers=[null,layer(1,150),layer(2,200),layer(3,240)]
  const straw=hands.press('straw '+id,sr,{material:'paper',when:st=>when(st)&&lid.value>.3,cursor:'open',sign:'open',reach:2.6,shape:R=>[R.ColliderDesc.cuboid(sw/2,.03,sd/2).setTranslation(0,.03,0)]})
  straw.level=full;const goods=[]
  const show=()=>{layers.forEach((l,i)=>{if(l)l.visible=i===Math.max(1,straw.level)});const H=straw.level<=1?.005:deep[straw.level]-.03,c=straw.colliders?.[0];if(c){c.setHalfExtents({x:sw/2,y:H/2,z:sd/2});c.setTranslationWrtParent({x:0,y:H/2,z:0});c.setCollisionGroups(straw.level<=1?HAND:SOLID);c.setEnabled?.(straw.shown);hands.physics.touch()}
   if(straw.level<=1)for(const g of goods)if(g.packed){g.packed=false;if(g.when(hands.state))appear(g)}}
  straw.keep=()=>straw.level;straw.restore=v=>{straw.level=v??full;show()}
  straw.act=hit=>{
   const p=hit?.point||V(x,y0+top-.1,z),n=hands.near(p),q=hands.pan(p)
   breath(rand(2600,4200),.13*n,.16,0,.8,q);breath(rand(1500,2300),.08*n,.2,.05,.8,q);heard('straw')
   world.emit('chip',{at:p,n:5,dir:UP,speed:.7,spread:.7,color:0xdcc077,size:.6})
   const t=tuft(V(p.x,p.y+.06,p.z));if(!hands.held&&t.body)hands.take(t)
   if(straw.level>1){straw.level--;show();hands.store(straw);hands.shadow()}
  }
  straw.accepts=o=>o.brief&&o.root.name==='Straw'&&straw.level<full?'dip':null
  straw.accept=o=>{hands.remove(o.id);straw.level++;show();hands.store(straw)}
  if(busy)straw.work=o=>!busy(o)
  // The lid keeps the straw out of reach and out of sight until it lifts.
  let was=false,sized=false;straw.ticks=()=>{if(!sized&&straw.colliders?.length){sized=true;show()}const v=lid.value>.24&&lid.shown&&!lid.aside;if(v!==was){was=v;straw.shown=v;sr.visible=v;straw.body?.setEnabled(v);const c=straw.colliders?.[0];if(c){c.setEnabled(v);hands.physics.touch()}}
   const on=lid.shown;shade.show(on?.9:0);wornPatch.show(on?0:when.after?.(hands.state)?.85:0)}
  world.rules.push(()=>straw.ticks())
  const nest=[x,y0+base+.018+.05,z]
  return {root,lid,straw,nest,top:y0+top,
   // Things in the straw come to light with the last handful.
   pack(t,fits=()=>true){const w0=t.when;t.packed=true;goods.push(t);t.when=st=>(!when(st)||!fits(st)||straw.level<=1||field.far(t))&&w0(st);return t}}
 }

 // ── Slates on a rope ─────────────────────────────────────────────────
 // Untie the hitch and each slate can be carried by itself.
 function slates(id,{x,z,yaw=0,when,busy,n=6}){
  const list=[],y0=ground(x,z)
  const make=i=>{const k=kit(),r=dice(i*71+5),w=.41+r()*.02,d=.285+r()*.015,h=.0125,g=new T.BoxGeometry(w,h,d,16,1,12),p=g.attributes.position
   for(let j=0;j<p.count;j++){const X=p.getX(j),Z=p.getZ(j),ex=Math.abs(X)>w/2-.001,ez=Math.abs(Z)>d/2-.001,b=.004*Math.sin(X*61+i)+.003*Math.sin(X*151+i*3),c=.004*Math.sin(Z*71+i*2)+.003*Math.sin(Z*163);if(ez)p.setZ(j,Z-Math.sign(Z)*(.004+Math.abs(b)));if(ex)p.setX(j,X-Math.sign(X)*(.004+Math.abs(c)));p.setY(j,p.getY(j)+h/2+(p.getY(j)>0?.0012*Math.sin(X*23+i)*Math.sin(Z*19):0))}
   g.computeVertexNormals();const tint=new T.Color([0xdfe3e6,0xd0d6da,0xe4ded2,0xc5cdd4][i%4]);k.add('stone',(p,n)=>tint.clone().multiplyScalar(Math.abs(n.y)<.5?1.25:.92+.1*Math.sin(p.x*31+p.z*17)),g)
   // Two nail holes, already punched.
   for(const e of [-1,1])k.add('metal',0x15171a,new T.CylinderGeometry(.0034,.0034,.0008,9),[e*.09,h+.0008,-d/2+.05]);return k.done('Roofing slate')}
  const homes=i=>[[when,[x+.004*Math.sin(i*5),y0+.031+i*.0142,z+.004*Math.cos(i*3)],yaw+.03*Math.sin(i*4)]]
  const rope=new T.Group(),k=kit(),H=.031+n*.0142;rope.position.set(x,y0,z);rope.rotation.y=yaw;scene.add(rope);rope.name='Slate rope'
  for(const e of [-1,1])k.box('wood',0x6e4a30,.05,.03,.31,[e*.13,.015,0],null,.005)
  k.done('bearers',rope)
  for(const e of [-1,1])k.cord(0xd2b98c,[[e*.11,.004,-.16],[e*.11,H*.5,-.158],[e*.11,H+.008,-.146],[e*.11,H+.009,0],[e*.11,H+.008,.146],[e*.11,H*.5,.158],[e*.11,.004,.16]],.0062,40)
  k.cord(0xd2b98c,[[-.11,H+.012,.02],[-.05,H+.014,.012],[0,H+.017,0],[.05,H+.014,.01],[.11,H+.012,.02]],.0058,20)
  for(const e of [-1,1])k.cord(0xd2b98c,[[0,H+.018,0],[e*.03,H+.03,.024],[e*.052,H+.024,.044],[e*.034,H+.015,.036],[0,H+.02,.004]],.0052,22)
  k.cord(0xd2b98c,[[0,H+.018,.002],[.02,H+.013,.05],[.012,H+.012,.09]],.0052,12)
  const tied=k.done('hitch',rope)
  for(const e of [-1,1])k.cord(0xc9b084,[[e*.11,.005,-.2],[e*.12,.006,-.1],[e*.1,.006,.05],[e*.13,.006,.2],[e*.2,.007,.29],[e*.3,.007,.27]],.006,30)
  const slack=k.done('slack rope',rope);slack.visible=false
  const knot=hands.press(id+' rope',rope,{material:'cloth',when,cursor:'tap',shape:R=>[R.ColliderDesc.cuboid(.13,.014,.03).setTranslation(0,H+.012,.01),R.ColliderDesc.cuboid(.13,H/2,.008).setTranslation(0,H/2,.164)]})
  const set=(v,quiet)=>{knot.off=v;tied.visible=!v;slack.visible=!!v;knot.sign=v?null:'open';for(const t of list)t.fixed=!v;for(const c of knot.colliders||[])c.setEnabled(!v);if(!quiet){const p=rope.position;hands.scrape('rope',1,.3,hands.pan(p),hands.near(p));sound('linen',.4*hands.near(p),{pan:hands.pan(p)});hands.physics?.touch();hands.store(knot);hands.shadow()}}
  for(let i=0;i<n;i++){const t=field.goods(id+' slate '+i,make(i),{material:'slate',mass:1.9,shape:'box',hold:[.12,-.3,-.62],lean:true},homes(i),{busy,seat:i?.3:.55});list.push(t)}
  knot.act=()=>{if(!knot.off)set(1)};knot.keep=()=>knot.off?1:0;knot.restore=v=>set(v?1:0,true);const kt=knot.tick;knot.tick=()=>{kt?.();const c=knot.colliders?.[0];if(c&&c.isEnabled()===!!knot.off){for(const o of knot.colliders)o.setEnabled(!knot.off);hands.physics.touch()}}
  knot.restore(hands.state.things?.[knot.id]?.[1]);if(busy)knot.work=o=>!busy(o)
  return list
 }
 // A larch board, sawn, carried on the shoulder.
 function plank(id,len,{w=.148,h=.03,i=0,...o},homes,opt){
  const k=kit(),r=dice(i*53+7),b=new T.Color(larch[i%5]);k.box('wood',p=>b.clone().multiplyScalar(Math.abs(p.y-len/2)>len/2-.004?1.2:.95+.07*Math.sin(p.x*40+i)),w,len,h,[0,len/2,0],[0,0,0],.004)
  // Pencilled cross on the crown, a knot that dropped out, bark on one edge.
  if(i%2)k.box('bark',0x9a7350,.004,len*.6,h*.7,[w/2+.001,len*.55,0],null,0)
  const g=k.done('Larch board')
  return field.goods(id,g,{material:'wood',mass:Math.max(1,len*2.7),shape:'box',hold:[.34,-.62,-.5],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(-1.16,.12,0)),upright:new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,PI/2,'XYZ')),lean:true,...o},homes,opt)
 }
 return {crate,slates,plank,tuft,wisps}
}
