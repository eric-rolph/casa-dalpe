import * as T from 'three'
import {ground,pastureAt,path,snowAt} from './landscape.js'
import {V,dice,merge,mesh,stuff,paint,woodlouse} from './wildModels.js'
import {tone,breath} from './sound.js'

// Who notices. Every knock and splash is heard somewhere on the hill, and
// anyone who keeps still for a while is given a little more trust.
const {sin,cos,min,max,abs,PI,hypot,random,floor,atan2,exp}=Math,TAU=PI*2,{clamp,lerp,smoothstep}=T.MathUtils,UP=V(0,1,0)
const rand=(a,b)=>a+random()*(b-a)

export function neighbours(wild){
 const {game,hands,world,scene,sound,water}=wild,near=p=>hands.near(p),pan=p=>hands.pan(p)
 // ── What was heard ──
 const heard=[],lures=game.lures={ground:[],fruit:[],bloom:null,light:null};let scold=20,tsip=0
 game.still=0
 game.startled=(x,z)=>{let k=0;for(const o of heard){const age=hands.time-o.t;if(age>1.7)continue;const d=hypot(o.x-x,o.z-z);k=max(k,o.power*(1.15-d/(2.6+8.5*o.power))*(1-age/1.7*.4))}return k}
 wild.startle=(p,power=.5)=>{
  if(power<.08)return
  const last=heard[0];if(last&&hands.time-last.t<.12&&last.power>=power)return
  heard.unshift({x:p.x,z:p.z,power:min(1,power),t:hands.time});heard.length=min(6,heard.length)
  if(power>.14)game.heardAt={x:p.x,z:p.z}
  const w=world.sky(),t=hands.time
  if(power>.4&&!w.night&&!w.rain&&t>tsip&&game.birds.report().birds.some(b=>b.state==='flight')){tsip=t+6;const q=rand(-.6,.6);for(let i=0;i<3+random()*3;i++)tone(rand(6100,7300),.012,.035,.12+i*.085,rand(5600,6400),q)}
  // A jay tells the whole wood about it.
  if(power>.75&&!w.night&&p.z>13&&t>scold&&random()<.6){scold=t+rand(35,70);const q=rand(-.8,.8);for(let k=0;k<2+random()*2;k++)for(let i=0;i<11;i++)breath(rand(1900,2600),.06*(1-abs(i-5)/9),.026,.7+k*.42+i*.021,2.4,q)}
 }
 wild.noise=k=>wild.startle(hands.camera.position,k)
 hands.on('knock',({thing,speed,at})=>{const k=min(1,speed*.13*min(1.6,.35+(thing.mass||.2)*.5));if(k>.12)wild.startle(at,k)})

 // ── Under stones and bark ──
 const N=12,lice=new T.InstancedMesh(woodlouse(),stuff.dry,N);lice.name='Woodlice insect';lice.count=0;lice.visible=false;lice.frustumCulled=false;lice.userData.soft=true;scene.add(lice)
 const run=[],m4=new T.Matrix4(),qa=new T.Quaternion(),qb=new T.Quaternion(),at=V(),one=V(1,1,1),nrm=V()
 wild.scuttle=(p,n,r=.09)=>{if(world.sky().snow>.38)return;for(let i=0;i<n;i++){if(run.length>=N)run.shift();const a=rand(0,TAU),d=Math.sqrt(random())*r;run.push({x:p.x+cos(a)*d,z:p.z+sin(a)*d,a:a+rand(-1,1),wait:rand(.25,1.5),age:0,life:rand(2.6,5),v:rand(.035,.07),s:rand(.8,1.15)})}}
 function creep(dt,t){
  if(!run.length){if(lice.visible){lice.visible=false;lice.count=0}return}
  for(let i=run.length;i--;){const o=run[i];o.age+=dt;if(o.age>o.life){run.splice(i,1);continue}
   if(o.age>o.wait){const stop=sin(o.age*3.1+o.s*30)>.72?0:1;o.a+=sin(t*3+o.s*40)*dt*2.2;o.x+=cos(o.a)*o.v*dt*stop;o.z-=sin(o.a)*o.v*dt*stop}}
  lice.count=run.length;lice.visible=true
  run.forEach((o,i)=>{const e=.02;nrm.set(pastureAt(o.x-e,o.z)-pastureAt(o.x+e,o.z),2*e,pastureAt(o.x,o.z-e)-pastureAt(o.x,o.z+e)).normalize();qa.setFromUnitVectors(UP,nrm).multiply(qb.setFromAxisAngle(UP,o.a));const k=o.s*(1-smoothstep(o.age,o.life-.4,o.life));at.set(o.x,pastureAt(o.x,o.z)+.004-.004*(1-k),o.z);lice.setMatrixAt(i,m4.compose(at,qa,one.setScalar(max(.01,k))))});lice.instanceMatrix.needsUpdate=true
 }
 // The salamander sleeps under one of the stones and comes out for rain.
 const sal=salamander();sal.visible=false;scene.add(sal);let crawl=null
 wild.salamander=(k,p)=>{const w=world.sky();if(k!==2||w.index===1||w.snow>.3||!(w.rain||w.fog||w.index!==3)||crawl)return;crawl={x:p.x,z:p.z,a:rand(0,6),age:0};sal.visible=true}
 function lizard(dt,t){
  if(!crawl)return
  const o=crawl;o.age+=dt;const go=o.age>2.2&&sin(o.age*.9)>-.45?1:0;o.walk=lerp(o.walk||0,go,1-exp(-dt*4))
  const w=hands.walk.data,away=atan2(-(o.z-w.z),o.x-w.x);o.a+=clamp(atan2(sin(away-o.a),cos(away-o.a)),-1,1)*dt*.5*o.walk
  o.x+=cos(o.a)*.03*dt*o.walk;o.z-=sin(o.a)*.03*dt*o.walk
  sal.position.set(o.x,pastureAt(o.x,o.z)+.003,o.z);sal.userData.pose(o.age*(1.2+5*o.walk),o.walk)
  const e=.05,X=(pastureAt(o.x+e*cos(o.a),o.z-e*sin(o.a))-pastureAt(o.x-e*cos(o.a),o.z+e*sin(o.a)))/(2*e);sal.rotation.set(0,o.a,Math.atan(X),'YZX')
  if(o.age>16&&hypot(o.x-w.x,o.z-w.z)>1.3||o.age>40||hypot(o.x-w.x,o.z-w.z)>9){const f=o.sink=(o.sink||0)+dt;sal.position.y-=f*.03;if(f>1){crawl=null;sal.visible=false}}
 }

 // ── The frog at the pool ──
 const toad=frog();toad.visible=false;scene.add(toad)
 const banks=[];for(let i=0;i<14;i++){const a=i/14*TAU,x=water.pool.x+cos(a)*(water.pool.a+.13),z=water.pool.z+sin(a)*(water.pool.b+.13);if(!water.at(x,z)&&!wild.crowds(x,z,.1))banks.push({x,z,a})}
 let hop=null,sits=null,back=0
 function amphibian(dt,t){
  const sky=world.sky(),w=hands.walk.data,far=hypot(w.x-water.pool.x,w.z-water.pool.z),out=sky.index!==1&&sky.snow<.2&&!!banks.length
  if(!out||far>13){toad.visible=false;sits=null;hop=null;return}
  if(!sits&&!hop){if((back-=dt)>0)return;const free=banks.filter(b=>hypot(b.x-w.x,b.z-w.z)>1.9);if(!free.length)return;sits=free[floor(random()*free.length)];toad.visible=true;toad.position.set(sits.x,pastureAt(sits.x,sits.z)+.004,sits.z);toad.rotation.set(0,atan2(-(water.pool.z-sits.z),water.pool.x-sits.x)+rand(-.5,.5),0);toad.userData.pose(0)}
  if(sits){
   toad.userData.breathe(t);const d=hypot(sits.x-w.x,sits.z-w.z),v=hypot(w.vx,w.vz)
   if(d<.75+v*.42||game.startled(sits.x,sits.z)>.3){const a=atan2(water.pool.z-sits.z,water.pool.x-sits.x)+rand(-.3,.3),l=rand(.55,.8);hop={x:sits.x,z:sits.z,y:toad.position.y,X:sits.x+cos(a)*l,Z:sits.z+sin(a)*l,t:0};toad.rotation.y=-a;sits=null}
  }
  if(hop){
   hop.t+=dt/.42;const u=min(1,hop.t);toad.userData.pose(sin(min(1,u*1.25)*PI)**.5);toad.position.set(lerp(hop.x,hop.X,u),lerp(hop.y,water.level-.02,u)+.24*4*u*(1-u),lerp(hop.z,hop.Z,u));toad.rotation.z=.6-1.5*u
   if(u>=1){wild.splash?.(toad.position,water.level,1.7,.12);toad.visible=false;toad.rotation.z=0;hop=null;back=rand(16,34)}
  }
 }

 // ── Grasshoppers ──
 const r=dice(140),fields=[];for(let i=0;i<900&&fields.length<13;i++){const x=r(-20,9),z=r(4.5,15),d=path(x,z);if(d<1||d>3.8||game.blocked(x,z,.3)||fields.some(o=>hypot(o.x-x,o.z-z)<2.6))continue;fields.push({x,z,rate:r(.042,.066),hz:r(6200,8800),n:r(9,20)|0,next:r(1,6),hush:0})}
 const jumper=grasshopper();jumper.visible=false;scene.add(jumper);let leap=null,sing=0,rest=0
 const singing=()=>{const w=world.sky();return !w.rain&&!w.fog&&w.snow<.1&&(w.index===3||w.index===0&&!w.night&&w.day%8<5)}
 function chirp(dt,t){
  if(!singing())return
  const w=hands.walk.data,moving=hypot(w.vx,w.vz)>.3,dark=world.sky().night
  for(const o of fields){
   const d=hypot(o.x-w.x,o.z-w.z);if(d>13)continue
   if(d<2.4&&moving||game.startled(o.x,o.z)>.12)o.hush=t+rand(3,7)
   if(o.hush>t||(o.next-=dt)>0||t<sing)continue
   o.next=dark?rand(1.6,3):rand(2.6,8);sing=t+.5;const p=at.set(o.x,ground(o.x,o.z)+.1,o.z),k=1/(1+d*d*.05),q=pan(p)
   if(dark)for(let i=0;i<3;i++)tone(o.hz*.62,.007*k,.055,i*.085,o.hz*.61,q,.012)
   else for(let i=0;i<o.n;i++)breath(o.hz,.016*k*smoothstep(i,-1,5),.03,i*o.rate,3.2,q)
  }
  if((rest-=dt)<0&&!leap&&!dark&&moving&&hypot(w.vx,w.vz)>.7&&path(w.x,w.z)>.75&&ground(w.x,w.z)<4){rest=rand(4,10);if(!w.location)spring(V(w.x+w.vx*.35+rand(-.3,.3),0,w.z+w.vz*.35+rand(-.3,.3)),atan2(-w.vz,w.vx)+rand(-.9,.9))}
 }
 function spring(p,a){const l=rand(.7,1.5);leap={x:p.x,z:p.z,X:p.x+cos(a)*l,Z:p.z-sin(a)*l,t:0,a};jumper.visible=true;breath(5200,.02,.05,0,1.4,pan(p))}
 wild.flush=p=>{if(!leap&&singing()&&!world.sky().night&&random()<.5)spring(p,rand(0,TAU))}
 function bound(dt){if(!leap)return;const o=leap;o.t+=dt/.5;const u=min(1,o.t),y=lerp(pastureAt(o.x,o.z),pastureAt(o.X,o.Z),u);jumper.position.set(lerp(o.x,o.X,u),y+.012+.55*4*u*(1-u),lerp(o.z,o.Z,u));jumper.rotation.set(0,o.a,.9-1.8*u,'YZX');if(u>=1){jumper.rotation.z=0;jumper.position.y=y+.02;if(o.t>4.5){leap=null;jumper.visible=false}}}

 // ── What is on offer ──
 const eaters=t=>t.material==='bread'||/^(Kernel|Berry)$/.test(t.root.name)
 const birdsLike=(name,mat)=>/Elder|Rowan|Hawthorn|hips|Juniper|Sloe|currant|Blackberr/i.test(name||'')?['blackbird','robin']:mat==='fruit'?['blackbird']:['robin','greatTit','blackbird']
 wild.lure=(kind,p,k=1)=>{const o={name:'lure',lure:true,soil:true,kind,pos:V(p.x,pastureAt(p.x,p.z)+snowAt(p.x,p.z)+.012,p.z),takes:kind==='soil'?['robin','blackbird']:['robin','greatTit'],by:null,left:4+4*k,until:hands.time+110,brief:true,active(){return this.left>0&&hands.time<this.until&&!world.sky().night},eat(){this.left--;world.emit(kind==='soil'?'soil':'crumb',{at:this.pos,n:2,dir:UP,speed:.4,spread:.8,size:.5})}};lures.ground=lures.ground.filter(q=>!q.brief||q.active()).slice(-3);lures.ground.push(o);return o}
 const known=new Map(),bites=new Map();let scan=0
 function offer(){
  const fruit=[];let bloom=null
  for(const t of hands.things){
   if(t.kind!=='loose'||!t.shown)continue
   if(typeof t.bites==='number'){const b=bites.get(t.id)||0;if(t.bites>b&&t.held&&!hands.walk.data.location){const f=hands.walk.data,q=V(f.x-sin(f.yaw)*.4,0,f.z-cos(f.yaw)*.4);if(!lures.ground.some(o=>o.brief&&o.pos.distanceTo(q)<1))wild.lure('crumb',q,.4)}bites.set(t.id,t.bites)}
   const p=t.root.position,lies=!t.held&&!t.travel&&!t.peg&&p.y-ground(p.x,p.z)-snowAt(p.x,p.z)<.09&&!world.inside(p)&&!(t.body&&t.body.isEnabled()&&!t.body.isSleeping()&&hypot(t.body.linvel().x,t.body.linvel().z)>.2)
   if(t.fruit&&lies&&(t.mass>.02||t.wild||t.chest)&&p.z>10.5&&p.z<18.5&&p.x<-4){let o=known.get('d'+t.id);if(!o)known.set('d'+t.id,o={t,eat(){t.nibbled=(t.nibbled||0)+1;t.root.children[0].scale.multiplyScalar(.82);breath(rand(700,1100),.09*near(p),.12,0,.7,pan(p));if(t.nibbled>3){this.by=null;known.delete('d'+t.id);setTimeout(()=>{t.root.children[0]?.scale.setScalar(1);t.nibbled=0;hands.vanish(t)},0)}}});o.x=p.x;o.z=p.z;fruit.push(o)}
   if(eaters(t)&&lies||(t.fruit&&t.palm!==true&&lies&&t.mass<.02)){let o=known.get('b'+t.id);if(!o)known.set('b'+t.id,o={name:'lure',lure:true,soil:true,takes:birdsLike(t.wild,t.material),by:null,pos:V(),active:()=>t.shown&&!t.held&&!!hands.get(t.id)&&!world.sky().night,eat(){t.pecked=(t.pecked||0)+1;world.emit('crumb',{at:p,n:2,dir:UP,speed:.4,spread:.8,size:.6});t.root.children[0].scale.multiplyScalar(.95);if(t.pecked>(t.mass<.01?3:12)){known.delete('b'+t.id);setTimeout(()=>{t.root.children[0]?.scale.setScalar(1);t.pecked=0;hands.vanish(t)},0)}}});o.pos.set(p.x+.05,pastureAt(p.x+.05,p.z)+snowAt(p.x+.05,p.z)+.012,p.z);if(!lures.ground.includes(o))lures.ground.push(o)}
  }
  lures.fruit=fruit;lures.ground=lures.ground.filter(o=>o.active()&&(o.brief||hypot(o.pos.x-(known.get(0)?.x??o.pos.x),0)<1))
  // The nearest burning lantern under the sky.
  let light=null,d=15;if(world.sky().night)for(const f of world.flames){if(!f.lit||!f.glass||!f.last)continue;const q=f.world.distanceTo(hands.camera.position);if(q<d&&!world.inside(f.world)){d=q;light=f.world}}
  lures.light=light
 }
 const nose=V()
 world.rules.push((dt,t,on)=>{
  const w=hands.walk.data;game.still=hypot(w.vx,w.vz)<.18?game.still+dt:0
  if((scan-=dt)<0){scan=.4;offer()}
  const h=hands.held;lures.bloom=on&&h?.posy&&game.still>1.4&&h.posy.some(([k])=>k!=='grass'&&k!=='fern')?h.root.localToWorld(nose.set(.012,.128,.012)):null
  creep(dt,t);lizard(dt,t);if(on||toad.visible)amphibian(dt,t);if(on)chirp(dt,t);bound(dt)
 })
 Object.assign(wild,{lures,fields,frog:toad,salamanderAt:()=>crawl})
}

const ball=(x,y,z,a,b,c,color,vary,n=14)=>{const g=new T.SphereGeometry(1,n,Math.ceil(n*.7));g.scale(a,b,c);g.translate(x,y,z);return paint(g,color,vary)}
const limb=(pts,r0,r1,color,vary)=>{const list=[];for(let i=1;i<pts.length;i++){const A=V(...pts[i-1]),B=V(...pts[i]),d=B.clone().sub(A),a=lerp(r0,r1,(i-1)/(pts.length-1)),b=lerp(r0,r1,i/(pts.length-1)),g=new T.CylinderGeometry(b,a,d.length(),9,2);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.clone().normalize()));g.translate(...A.clone().lerp(B,.5).toArray());list.push(paint(g,color,vary));const s=new T.SphereGeometry(b*1.02,9,7);s.translate(B.x,B.y,B.z);list.push(paint(s,color,vary))}return list}
// Rana temporaria: blunt nose, dark mask behind the eye, two ridges down the back.
function frog(){
 const coat=(c,x,y,z)=>{const f=sin(x*330+z*210)*sin(z*390-x*120)+.5*sin(x*900)*sin(z*830);if(f>.62)c.multiplyScalar(.48);else c.multiplyScalar(.92+.12*sin(x*1500+y*900+z*1300));if(y<.012)c.lerp(new T.Color(0xc9bd93),.7);if(abs(abs(z)-.0098)<.0016&&y>.024)c.lerp(new T.Color(0xb98f58),.7)}
 const body=()=>{
  // One loft from rump to snout, wide at the jaw.
  const S=[[-.031,.012,.002,.002],[-.029,.013,.009,.008],[-.022,.0155,.0145,.0115],[-.012,.0185,.0168,.0138],[0,.0212,.0165,.0142],[.011,.0232,.0158,.013],[.02,.0238,.0148,.0112],[.028,.0232,.0118,.0086],[.034,.0222,.0072,.0056],[.037,.0215,.0022,.002]],xyz=[],idx=[],n=22
  S.forEach(([x,y,w,h],i)=>{for(let j=0;j<n;j++){const a=j/n*TAU;xyz.push(x,y+cos(a)*h*(cos(a)<0?.86:1),sin(a)*w);if(i){const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;idx.push(p,q,p+n,q,q+n,p+n)}}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return paint(g,0x8a6d3f,(c,x,y,z)=>{coat(c,x,y,z);if(x>.014&&x<.03&&abs(z)>.0105&&y>.0195&&y<.0265)c.set(0x3a2416)})
 }
 const list=[body()]
 for(const k of [-1,1])list.push(ball(.0225,.0305,k*.0093,.0052,.0052,.0044,0x8a6d3f,coat),ball(.0235,.0312,k*.0112,.0041,.0042,.0036,0xb9862e),ball(.0245,.0314,k*.0132,.0024,.0019,.0018,0x0d0b09),ball(.0252,.0323,k*.0145,.0006,.0006,.0006,0xffffff,null,6),...limb([[.014,.018,k*.0135],[.017,.0085,k*.021],[.0225,.0018,k*.0185]],.0044,.0021,0x8a6d3f,coat),...[-.5,0,.5].flatMap(a=>limb([[.0225,.0014,k*.0185],[.0225+.0085*cos(a),.0007,k*.0185+.0085*sin(a)]],.0011,.0006,0x977848)))
 const front=mesh(merge(list),stuff.skin,'Common frog insect'),legs=[]
 const banded=(c,x,y,z)=>{coat(c,x,y,z);if(sin(x*560+z*300)>.55)c.multiplyScalar(.55)}
 for(const long of [0,1]){const l=[];for(const k of [-1,1]){
   if(long)l.push(...limb([[-.024,.012,k*.008],[-.044,.012,k*.0125],[-.064,.012,k*.0085]],.0068,.0034,0x84683c,banded),...limb([[-.064,.012,k*.0085],[-.082,.011,k*.0095]],.0026,.002,0x84683c,banded),...[-.3,0,.3].flatMap(a=>limb([[-.082,.011,k*.0095],[-.098,.0105,k*.0095+.016*sin(a)]],.0014,.0007,0x977848)))
   else l.push(...limb([[-.024,.011,k*.009],[-.004,.0105,k*.0205]],.0072,.0056,0x84683c,banded),...limb([[-.004,.0105,k*.0205],[-.025,.0062,k*.0225]],.0046,.003,0x84683c,banded),...limb([[-.025,.0052,k*.0225],[-.009,.0026,k*.0262]],.0026,.002,0x84683c,banded),...[-.35,0,.35].flatMap(a=>limb([[-.009,.0016,k*.0262],[.0085*cos(a)+.002,.0009,k*.0262+.013*sin(a)]],.0014,.0007,0x977848)))}
  legs.push(mesh(merge(l),stuff.skin,'Frog legs insect'))}
 const o=new T.Group();o.name='Common frog insect';o.scale.setScalar(1.16);o.add(front,...legs);o.userData.soft=true
 o.userData.pose=u=>{legs[0].visible=u<.35;legs[1].visible=u>=.35};o.userData.breathe=t=>{front.scale.y=1+.012*sin(t*7)*(.6+.4*sin(t*.7))};o.userData.pose(0);return o
}
// Fire salamander: glossy black with yellow blotches, walks in a slow S.
function salamander(){
 const S=[[-.082,.0009,.0009],[-.07,.002,.0022],[-.055,.0033,.0036],[-.04,.0046,.0048],[-.026,.006,.0058],[-.016,.0074,.0066],[-.002,.0092,.0074],[.014,.0095,.0074],[.028,.0084,.0068],[.036,.0072,.0058],[.044,.0092,.006],[.053,.0094,.0056],[.061,.0074,.0044],[.066,.0044,.003],[.068,.0008,.001]],n=18,xyz=[],rgb=[],idx=[],c=new T.Color()
 S.forEach(([x,w,h],i)=>{for(let j=0;j<n;j++){const a=j/n*TAU,y=cos(a)*h,z=sin(a)*w;xyz.push(x,y,z);c.set(0x14130f);idx.length;if(i){const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;idx.push(p,q,p+n,q,q+n,p+n)}rgb.push(0,0,0)}})
 // Finer rings, so that the blotches have an edge.
 const fine=[],cols=[],index=[],M=92;for(let i=0;i<=M;i++){const x=lerp(-.082,.068,i/M);let k=1;while(k<S.length-1&&S[k][0]<x)k++;const [x0,w0,h0]=S[k-1],[x1,w1,h1]=S[k],u=smoothstep(x,x0,x1),w=lerp(w0,w1,u),h=lerp(h0,h1,u);for(let j=0;j<n;j++){const a=j/n*TAU,z=sin(a)*w,y=cos(a)*h;fine.push(x,y,z);const b=cos(a)>.05&&sin(x*150+sign(z)*1.4+.6*sin(x*47))+.45*sin(x*330+z*500)>.52;c.set(b?0xe9b51c:0x15130f);if(x>.05&&abs(z)>.0045&&abs(z)<.0088&&y>.001)c.set(0xe9b51c);cols.push(c.r,c.g,c.b);if(i){const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;index.push(p,q,p+n,q,q+n,p+n)}}}
 const parts=[];{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(fine,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(index);g.computeVertexNormals();parts.push(g)}
 for(const k of [-1,1]){parts.push(ball(.0565,.0045,k*.0062,.0022,.0022,.0018,0x070605));}
 const g=merge(parts);g.translate(0,.0085,0);const rest=g.attributes.position.array.slice(),body=mesh(g,gloss,'Fire salamander insect'),feet=[]
 for(const [x,f] of [[.03,1],[-.018,-1]])for(const k of [-1,1]){const l=mesh(merge([...limb([[0,0,0],[f*.004,.001,k*.0095],[f*.009,-.0065,k*.0125]],.0024,.0016,0x15130f,(c,X,Y,Z)=>{if(abs(Z)<.005)c.set(0xe0aa1a)}),...[-.6,-.1,.4,.9].flatMap(a=>limb([[f*.009,-.0068,k*.0125],[f*.009+.005*cos(a),-.0075,k*(.0125+.0045*sin(a)+.001)]],.0009,.0006,0x15130f))]),gloss,'Foot insect',false);l.position.set(x,.0082,k*.0062);l.userData={k,f,x};feet.push(l)}
 const o=new T.Group();o.name='Fire salamander insect';o.add(body,...feet);o.userData.soft=true
 o.userData.pose=(t,w)=>{const p=g.attributes.position,s=x=>.0068*sin(x*46-t*1.6)*(.35+.65*w)*(x<-.02?1.5:1);for(let i=0;i<p.count;i++)p.setZ(i,rest[3*i+2]+s(rest[3*i]));p.needsUpdate=true;for(const l of feet){const q=l.userData,a=t*1.6+(q.k*q.f>0?0:PI);l.rotation.y=q.k*.55*sin(a)*w;l.position.z=q.k*.0062+s(q.x);l.position.y=.0082+.0016*max(0,cos(a))*w}}
 return o
}
const sign=x=>x<0?-1:1
const gloss=stuff.skin.clone();gloss.onBeforeCompile=stuff.skin.onBeforeCompile;gloss.customProgramCacheKey=stuff.skin.customProgramCacheKey;gloss.roughness=.24
function grasshopper(){
 const green=0x7f9140,brown=0x8a6f42,list=[ball(-.004,.0052,0,.0088,.0024,.0022,green,(c,x,y)=>{if(y>.0062)c.set(brown);c.multiplyScalar(.85+.2*sin(x*2600))}),ball(.0055,.0062,0,.0032,.0032,.0024,green),ball(.0088,.0058,0,.0022,.0032,.0021,green),ball(-.0065,.0068,0,.0096,.0013,.0018,brown)]
 for(const k of [-1,1])list.push(ball(.0095,.0072,k*.0016,.0009,.0012,.0008,0x33210f,null,8),...limb([[.001,.0048,k*.002],[-.0095,.0128,k*.0036]],.0015,.0007,green),...limb([[-.0095,.0128,k*.0036],[-.0068,.0006,k*.0044]],.0005,.0004,brown),...limb([[.005,.0045,k*.002],[.006,.0006,k*.005]],.0005,.0003,green),...limb([[.002,.0045,k*.002],[.0008,.0006,k*.0052]],.0005,.0003,green),...limb([[.0104,.0078,k*.0008],[.0175,.0118,k*.0032]],.0002,.00012,brown))
 const o=mesh(merge(list),stuff.dry,'Grasshopper insect');o.userData.soft=true;o.scale.setScalar(1.15);return o
}
