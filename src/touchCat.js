import * as T from 'three'
import {knock,chime} from './knock.js'
import {purr} from './purr.js'
import {ground as turf} from './world.js'
import {snowAt} from './landscape.js'
import {groups} from './bodies.js'
import {V,TAU,UP,clamp,lerp,smoothstep,damp,dice,maker,twin,seen} from './yardKit.js'

const ground=(x,z)=>turf(x,z)+snowAt(x,z)

// Micio goes where his rug goes. Carry it off and he trots along, put it down
// and he settles on it again. On cold evenings a lit fire is better still.
export function micioAbout({game,state:s,hands,world,save,sound,walk,bed,K,press,fire}){
 const {scene}=game,M=game.micio,home=M.root,cat=M.cat,head=M.hand,act=M.act,pan=p=>hands.pan(p),near=p=>hands.near(p)
 const tmp=V(),tmp2=V(),tmp3=V(),q=new T.Quaternion(),e=new T.Euler(),here=()=>seen(home),PAD=.398,TOP=.332
 const part=n=>home.children.find(o=>o.name==='Micio · '+n),old={stool:part('chestnut rounds'),rug:part('folded wool')},base=home.position.clone()

 // ── Stool and rug ────────────────────────────────────────────────────
 const own=(mesh,name,y)=>{const g=new T.Group(),c=new T.Mesh(mesh.geometry,mesh.material);g.name=c.name=name;c.position.y=-y;c.castShadow=c.receiveShadow=true;g.add(c);g.position.copy(base);g.position.y+=y;scene.add(g);mesh.visible=false;return g}
 const lent=task=>task.kind!=='cat'
 const stool=hands.loose('cat stool',own(old.stool,'Chestnut stool',0),{material:'wood',mass:3.6,size:.6,hold:[.02,-.56,-.74],when:here,work:lent,sign:'sit',box:new T.Box3(V(-.31,-.0,-.28),V(.31,TOP,.28)),shape:R=>[R.ColliderDesc.cylinder(TOP/2,.285).setTranslation(0,TOP/2,0)],seat:{dark:.72},
  act(){if(on()||rugOn())return hands.tap({thing:stool});const p=stool.root.position;hands.sit({x:p.x,z:p.z,yaw:walk.data.yaw+Math.PI,eye:1.0});sound('cloth',.35)}})
 const rug=hands.loose('tartan rug',own(old.rug,'Tartan rug',.31),{material:'wool',mass:.9,size:.6,hold:[.05,-.4,-.62],when:here,work:lent,box:new T.Box3(V(-.37,-.0,-.28),V(.37,.088,.28)),shape:R=>[R.ColliderDesc.cuboid(.33,.036,.25).setTranslation(0,.046,0).setFriction(1.4)],seat:{dark:.5}})
 bed.add(stool);bed.add(rug)
 // On open ground it is spread out, and follows every rise under it.
 const wool=rug.root.children[0],P0=old.rug.geometry.attributes.position.array.slice(),N0=old.rug.geometry.attributes.normal.array.slice();wool.geometry=old.rug.geometry.clone()
 let spread=false,mid=0
 const net=new Float32Array(15*11)
 function drape(on){
  if(!on&&!spread)return
  const g=wool.geometry,p=g.attributes.position,r=rug.root;spread=on
  if(!on){p.array.set(P0);g.attributes.normal.array.set(N0);press(0,0,0,0);wool.position.y=-.31;p.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();return}
  e.setFromQuaternion(r.quaternion,'YXZ');r.quaternion.setFromEuler(e.set(0,e.y,0));r.position.y=ground(r.position.x,r.position.z);wool.position.y=0;r.updateMatrixWorld(true)
  const c=Math.cos(e.y),n=Math.sin(e.y)
  // Flagstones and gravel under it count as well as the turf.
  for(let j=0;j<11;j++)for(let i=0;i<15;i++){const x=(i/14-.5)*.98,z=(j/10-.5)*.76,wx=r.position.x+x*c+z*n,wz=r.position.z-x*n+z*c,g=ground(wx,wz),h=hands.cast(tmp3.set(wx,g+.2,wz),V(0,-1,0),.25,{skip:rug});net[15*j+i]=Math.max(g,h&&!h.thing?h.point.y:g)-r.position.y}
  const rise=(x,z)=>{const u=clamp((x/.98+.5)*14,0,13.999),v=clamp((z/.76+.5)*10,0,9.999),i=u|0,j=v|0,a=u-i,b=v-j,k=15*j+i;return lerp(lerp(net[k],net[k+1],a),lerp(net[k+15],net[k+16],a),b)}
  mid=Math.max(rise(-.12,.06),rise(.1,-.04),rise(0,0))
  for(let i=0;i<p.count;i++){
   let x=P0[3*i],y=P0[3*i+1],z=P0[3*i+2];const fall=Math.max(0,.372-y)*(Math.abs(P0[3*i])>.352&&Math.abs(P0[3*i+2])>.255?.35:1);if(Math.abs(x)>.352)x+=Math.sign(x)*fall*.95;if(Math.abs(z)>.255)z+=Math.sign(z)*fall*.8
   const edge=smoothstep(fall,0,.05);p.setXYZ(i,x,rise(x,z)+lerp(.036+.4*(y-.39)+.004*Math.sin(17*x)*Math.sin(21*z),.009,edge),z)
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
  if(rug.body){rug.bed=true;rug.body.setBodyType(hands.physics.R.RigidBodyType.Fixed,true);rug.body.setTranslation(r.position,true);rug.body.setRotation(r.quaternion,true);hands.physics.awake.delete(rug)}press(0,r.position.x,r.position.z,.44);hands.shadow()
 }
 const low=()=>{const p=rug.root.position;return p.y-ground(p.x,p.z)<.13&&!C.rider&&!game.blocked(p.x,p.z,.05)}
 // A rug that has just been spread for him comes before the fire.
 rug.placed=()=>{C.fond=80;if(low()){drape(true);hands.store(rug)}}
 rug.settled=()=>{if(!rug.held&&!spread&&low()){drape(true);hands.store(rug)}}
 {const was=rug.taken;rug.taken=()=>{drape(false);was?.()}}
 const rect=game.solids.find(r=>Math.abs((r[0]+r[2])/2-base.x)<.02&&Math.abs((r[1]+r[3])/2-base.z)<.02)
 if(rect){const was=rect[5];rect[5]={get visible(){return (!was||was.visible!==false)&&here()&&!stool.held&&stool.root.position.distanceToSquared(stool.home.p)<.02}}}
 const rugOn=()=>!rug.held&&Math.hypot(rug.root.position.x-stool.root.position.x,rug.root.position.z-stool.root.position.z)<.2&&Math.abs(rug.root.position.y-stool.root.position.y-.31)<.1
 // Lifting the stool takes the rug along, once the cat has stepped off.
 const lift=t=>()=>{if(on()&&C.mode==='loaf'){hop('off');later=t;return true}return false}
 let later=null
 stool.tap=lift(stool);rug.tap=lift(rug)
 {const was=stool.taken,free=stool.freed;stool.taken=()=>{C.rider=rugOn();if(C.rider){rug.bed=false;rug.carried=true;rug.body.setBodyType(hands.physics.R.RigidBodyType.KinematicPositionBased,true)}was?.()}
  const give=()=>{if(!C.rider)return;C.rider=false;rug.carried=false;rug.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);rug.body.setLinvel({x:0,y:0,z:0},true);hands.physics.awake.add(rug)}
  stool.freed=()=>{carryRug();give();free?.()}
  stool.tick=()=>carryRug()}
 function carryRug(){if(!C.rider)return;const r=stool.root;rug.root.position.set(0,.312,0).applyQuaternion(r.quaternion).add(r.position);rug.root.quaternion.copy(r.quaternion);rug.root.updateMatrixWorld(true);rug.body.setTranslation(rug.root.position,true);rug.body.setRotation(rug.root.quaternion,true)}

 // ── A cat that can stand up ──────────────────────────────────────────
 const loaf=cat.children.filter(o=>o!==head),coat=loaf[0].children.find(o=>o.name.includes('plumed back')).material
 const paws=loaf.filter(o=>o.children[0]?.name.includes('mittens'))
 const legs=[],W=new T.Group();W.name='Micio on his feet';cat.add(W);W.visible=false
 const C={mode:'loaf',p:base.clone().setY(base.y+PAD),yaw:0,k:0,path:null,to:null,speed:0,gait:0,wait:0,look:null,ly:0,lp:0,scare:0,bat:[0,0],batAt:[V(),V()],next:0,jump:null,follow:0,rider:false,lick:0}
 const hue=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),clamp(t,0,1)),rnd=dice(7741)
 function skin(parent,rows,color,{n=26,fuzz=0,name}){
  // Rings along a curve. Short hairs stand off the same surface.
  const xyz=[],tint=[],uv=[],idx=[],curve=new T.CatmullRomCurve3(rows.map(r=>V(...r.p))),m=rows.length*3
  const val=(k,t)=>{const f=t*(rows.length-1),i=Math.min(rows.length-2,f|0),u=smoothstep(f-i,0,1);return lerp(rows[i][k],rows[i+1][k],u)}
  const pt=(t,a,out=0)=>{const c=curve.getPoint(t),d=curve.getTangent(t),x=V(1,0,0),y=V().crossVectors(d,x).normalize().negate();if(y.y<0&&Math.abs(d.y)<.8)y.negate();return c.addScaledVector(x,Math.sin(a)*(val('x',t)+out)).addScaledVector(y,Math.cos(a)*(val('y',t)+out))}
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const t=j/m,a=i/n*TAU,p=pt(t,a),c=color(t,a,p);xyz.push(p.x,p.y,p.z);tint.push(c.r,c.g,c.b);uv.push(i/n,t);if(j&&i){const k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k-1,k-n-1,k,k-1)}}
  for(let i=0;i<fuzz;i++){const t=.03+.94*rnd(),a=rnd()*TAU,p=pt(t,a),r=pt(Math.max(0,t-.02-.03*rnd()),a+.05*(rnd()-.5),.002+.003*rnd()),s=pt(t,a+.016),c=color(t,a,p),k=xyz.length/3;for(const [v,f] of [[p,1],[s,1],[r,1.28]]){xyz.push(v.x,v.y,v.z);tint.push(c.r*f,c.g*f,c.b*f);uv.push(0,0)}idx.push(k,k+1,k+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const o=new T.Mesh(g,coat);o.name='Micio · '+name;o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const tabby=(t,a,p)=>{
  const up=Math.cos(a),c=hue(0xd66d2c,0xffbb68,.5-.4*up+.06*Math.cos(9*a)),band=Math.abs(Math.sin(p.z*41+.5*Math.sin(p.y*30)+.35*Math.sin(a*2)))
  c.lerp(new T.Color(0x873920),.74*(1-smoothstep(band,.16,.6))*smoothstep(up,-.45,.35));c.lerp(new T.Color(0x9c4721),.45*smoothstep(up,.93,.99))
  // Cream runs under the chin and along the belly.
  return c.lerp(new T.Color(0xf6dfc4),Math.max(smoothstep(-up,.42,.8),smoothstep(p.z,.1,.17)*smoothstep(-up,-.35,.2))).multiplyScalar(.86+.14*up+.1*rnd())
 }
 const trunk=skin(W,[{p:[0,.212,-.2],x:.012,y:.012},{p:[0,.21,-.185],x:.044,y:.046},{p:[0,.205,-.14],x:.068,y:.073},{p:[0,.2,-.08],x:.069,y:.076},{p:[0,.198,-.01],x:.07,y:.077},{p:[0,.203,.06],x:.066,y:.076},{p:[0,.215,.12],x:.058,y:.07},{p:[0,.24,.165],x:.05,y:.056},{p:[0,.268,.19],x:.044,y:.044},{p:[0,.28,.2],x:.01,y:.01}],tabby,{fuzz:2600,name:'walking coat'})
 {const g=new T.TorusGeometry(.05,.0055,8,40);const c=new T.Mesh(g,new T.MeshStandardMaterial({color:0x214947,roughness:.8}));c.name='Micio · walking collar';c.position.set(0,.253,.176);c.rotation.x=.72;trunk.add(c)
  const b=new T.Mesh(new T.SphereGeometry(.0125,18,12),new T.MeshStandardMaterial({color:0xd39a45,roughness:.32,metalness:.6}));b.name='Micio · walking bell';b.position.set(0,.205,.218);trunk.add(b)}
 const sock=(cut,stripe)=>(t,a,p)=>{const c=hue(0xe1853c,0xffb768,.45+.2*Math.sin(a*3));c.lerp(new T.Color(0x9c4721),stripe*(1-smoothstep(Math.abs(Math.sin(p.y*88+.4*a)),.2,.6)));return c.lerp(new T.Color(0xf9e6cf),smoothstep(-p.y,cut-.015,cut+.012)).multiplyScalar(.9+.12*rnd())}
 for(const [x,z,hind] of [[-.036,.115,0],[.036,.115,0],[-.04,-.13,1],[.04,-.13,1]]){
  const hip=new T.Group(),knee=new T.Group();hip.position.set(x,hind?.2:.19,z);W.add(hip);hip.add(knee)
  const L1=hind?.108:.1;knee.position.set(0,-L1,hind?-.012:0)
  skin(hip,hind?[{p:[0,.035,-.004],x:.012,y:.03},{p:[0,.01,.0],x:.031,y:.05},{p:[0,-.045,.012],x:.027,y:.04},{p:[0,-.09,-.004],x:.017,y:.021},{p:[0,-.115,-.014],x:.012,y:.013}]:[{p:[0,.04,.0],x:.014,y:.02},{p:[0,.0,0],x:.026,y:.034},{p:[0,-.05,0],x:.02,y:.024},{p:[0,-.105,0],x:.014,y:.015}],sock(1,.5),{n:16,fuzz:260,name:'upper leg'})
  const l2=(hind?.2:.19)-L1-.012
  skin(knee,[{p:[0,.012,0],x:.014,y:.015},{p:[0,-l2*.5,hind?-.004:0],x:.0125,y:.0135},{p:[0,-l2*.92,0],x:.0135,y:.014},{p:[0,-l2-.002,.012],x:.0175,y:.013},{p:[0,-l2-.003,.03],x:.016,y:.0105},{p:[0,-l2-.004,.039],x:.006,y:.005}],sock(l2*.55,.35),{n:16,fuzz:240,name:'lower leg'})
  legs.push({hip,knee,hind,phase:[.25,.75,0,.5][legs.length]*TAU})
 }
 // The tail is redrawn from a curve, with a crook at the tip when he is pleased.
 const NT=18,RT=9,tail=(()=>{const g=new T.BufferGeometry(),pos=new Float32Array((NT+1)*(RT+1)*3),col=[],idx=[],uv=[];for(let j=0;j<=NT;j++)for(let i=0;i<=RT;i++){const c=hue(0xe48237,0x7e311e,(1-smoothstep(Math.abs(Math.sin(j*.82)),.15,.65))*.8);col.push(c.r,c.g,c.b);uv.push(i/RT,j/NT);if(j&&i){const k=j*(RT+1)+i;idx.push(k-RT-2,k-1,k-RT-1,k-RT-1,k-1,k)}}
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(pos.slice(),3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);const o=new T.Mesh(g,coat);o.name='Micio · walking tail';o.castShadow=true;o.frustumCulled=false;W.add(o);return o})()
 function wag(t,up,sway){
  const p=tail.geometry.attributes.position,n=tail.geometry.attributes.normal;let x=0,y=.213,z=-.19,a=-.35+.5*up
  for(let j=0;j<=NT;j++){
   const u=j/NT,r=.0165*(1-.35*u)*(u>.93?Math.sqrt(Math.max(.02,1-((u-.93)/.07)**2)):1),b=a+u*(1.35*up+.35)-Math.max(0,u-.72)*4.2*up,side=sway*Math.sin(t*2.1-u*2.6)*u
   for(let i=0;i<=RT;i++){const w=i/RT*TAU,k=(RT+1)*j+i,cx=Math.cos(w),sy=Math.sin(w),ny=sy*Math.cos(b),nz=sy*Math.sin(b);p.setXYZ(k,x+r*cx,y+r*ny,z+r*nz);n.setXYZ(k,cx,ny,nz)}
   const d=.0175;x+=side*d*1.4;y+=Math.sin(b)*d;z-=Math.cos(b)*d
  }p.needsUpdate=n.needsUpdate=true
 }
 const blob=new T.Mesh(new T.PlaneGeometry(.5,.62).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{k:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float k;void main(){float a=k*pow(max(0.,1.-length(q)),1.5);if(a<.004)discard;gl_FragColor=vec4(.02,.017,.013,a);}'}))
 blob.name='contact under the cat';blob.userData.soft=true;blob.renderOrder=1;scene.add(blob)

 // ── A toy on a hazel wand ────────────────────────────────────────────
 // Catmint and a feather on a string. It sways on its own, and he cannot leave it.
 const wand=(()=>{
  const m=maker(game,3321),g=new T.Group(),L=.82
  m.pipe([[0,-.05,0],[.006,.2,.004],[-.004,.5,.012],[.008,L,.05]],u=>.0062-.0032*u,{c:0x8b6a45,kind:'bark',edges:9,n:18});m.hoop(.0042,.0016,{c:0xd8c49a,kind:'straw',at:[.008,L-.012,.05],n:14,edges:5});m.hoop(.0045,.0016,{c:0xd8c49a,kind:'straw',at:[.008,L-.018,.05],n:14,edges:5})
  m.done(g,'Hazel wand')
  const b=new T.Group();for(let i=0;i<11;i++){const a=i*2.4,r=.02+.016*m.rnd(),h=.1+.05*m.rnd(),x=Math.sin(a)*r,z=Math.cos(a)*r;m.pipe([[x*.1,0,z*.1],[x*.5,-h*.5,z*.5],[x*1.5,-h,z*1.5]],.0011,{c:0x71835a,kind:'leaf',edges:5,n:6})
   for(let k=0;k<5;k++)m.leaf(.026,.015,{c:0x86a06b,at:[x*(.3+.2*k),-h*(.2+.13*k),z*(.3+.2*k)],turn:[1.9+.3*m.rnd(),a+k*2.1,.2]});for(let k=0;k<7;k++)m.ball(.0045-.0003*k,{c:k%3?0x8f83c6:0xb3a7de,kind:'plain',at:[x*(1.35+.05*k),-h-.004-.006*k,z*(1.35+.05*k)],detail:1})}
  for(let k=0;k<5;k++)m.hoop(.008,.0014,{c:0xd8c49a,kind:'straw',at:[0,-.012-.0024*k,0],n:16,edges:5});m.leaf(.12,.026,{c:0x5c4a3a,at:[.006,-.07,.01],turn:[2.8,.6,.2]});m.leaf(.1,.02,{c:0xd9d2c2,at:[-.008,-.06,-.006],turn:[2.9,3.4,.1]})
  m.done(b,'Bunch of catmint');scene.add(b)
  const cord=new T.Mesh(new T.CylinderGeometry(.0011,.0011,1,6),new T.MeshStandardMaterial({color:0xd8c49a,roughness:.95}));cord.name='String';cord.castShadow=true;scene.add(cord);b.visible=cord.visible=false
  const hx=base.x+.62,hz=base.z+.3;g.position.set(hx,ground(hx,hz),hz);g.rotation.set(.05,-1.1,.3);scene.add(g)
  const S={b,cord,at:V(),v:V(),L:.34,tip:V(),was:V(),hot:0,speed:0}
  const t=hands.loose('catmint wand',g,{material:'bark',mass:.12,size:.5,hold:[.13,-.24,-.42],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(-1.05,0,-.1)),when:here,box:new T.Box3(V(-.02,-.05,-.02),V(.02,L,.06)),shape:R=>[R.ColliderDesc.capsule(.38,.008).setTranslation(0,.4,.015)],seat:{wide:.4,dark:.4},
   sign:'shake',use(){S.v.addScaledVector(tmp.setFromMatrixColumn(game.camera.matrixWorld,0),(Math.random()<.5?-1:1)*2.4).add(tmp.set(0,1.1,0));sound('leaves',.22)},
   placed(o,surface){
    // Pushed into soft ground it stands up by itself.
    if(!/turf|grass|soil|earth|gravel|path/.test(surface||'turf')||o)return
    const p=t.root.position,gy=ground(p.x,p.z);p.y=gy;t.root.quaternion.setFromEuler(e.set(.05,walk.data.yaw+Math.PI,.26,'YXZ'));t.root.updateMatrixWorld(true);t.bed=true;t.body.setBodyType(hands.physics.R.RigidBodyType.Fixed,true);t.body.setTranslation(p,true);t.body.setRotation(t.root.quaternion,true);sound('soil',.35,{pan:pan(p)})}})
  bed.add(t);t.tease=S
  S.at.copy(S.was.copy(t.root.localToWorld(V(.008,L,.05)))).y-=S.L
  S.tick=dt=>{
   const vis=t.shown&&t.root.visible;b.visible=cord.visible=vis;if(!vis)return
   if(!t.held&&t.root.position.distanceToSquared(game.camera.position)>200)return
   const tip=t.root.localToWorld(S.tip.set(.008,L,.05)),w=world.wind(S.at)
   // Snow or a new day set the wand down elsewhere. That is no game for a cat.
   if(!t.held&&!hands.physics?.awake.has(t)&&S.was.distanceToSquared(tip)>1e-6)S.at.add(tmp.copy(tip).sub(S.was));S.was.copy(tip)
   const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n
   for(let i=0;i<n;i++){S.v.x+=w.x*1.5*h;S.v.z+=w.z*1.5*h;S.v.y-=9.8*h;S.v.multiplyScalar(Math.exp(-1.3*h));tmp.copy(S.at);S.at.addScaledVector(S.v,h);tmp2.copy(S.at).sub(tip);if(tmp2.length()>S.L)S.at.copy(tip).add(tmp2.setLength(S.L));const floor=ground(S.at.x,S.at.z)+.09;if(S.at.y<floor)S.at.y=floor;S.v.copy(S.at).sub(tmp).divideScalar(h)}
   S.speed=S.v.length();S.hot=Math.max(0,S.hot-dt,S.speed>.35||t.held?1.5:0)
   tmp.copy(tip).sub(S.at);const len=Math.max(.02,tmp.length());cord.position.copy(S.at).addScaledVector(tmp,.5);q.setFromUnitVectors(UP,tmp.normalize());cord.quaternion.copy(q);cord.scale.y=len;b.position.copy(S.at);b.quaternion.copy(q)
  }
  return t
 })()

 // ── Touch ────────────────────────────────────────────────────────────
 // A ball at x, y, z, or a capsule from one point to another, by its radius.
 const flesh=R=>([a,b,c,...o])=>{if(o.length===1)return R.ColliderDesc.ball(o[0]).setTranslation(a,b,c);if(o.length===2)return R.ColliderDesc.capsule(o[0],o[1]).setTranslation(a,b,c).setRotation(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2));const [x,y,z,r]=o,d=tmp.set(x-a,y-b,z-c),l=d.length();return R.ColliderDesc.capsule(l/2,r).setTranslation((a+x)/2,(b+y)/2,(c+z)/2).setRotation(new T.Quaternion().setFromUnitVectors(UP,d.divideScalar(l)))},LOAF=11,SOLID=new Set([0,1,LOAF,LOAF+1])
 const body=hands.press('Micio',cat,{material:'wool',size:.4,reach:2.1,cursor:'open',alive:true,when:here,box:new T.Box3(V(-.2,0,-.2),V(.28,.3,.2)),shape:R=>[
   ...[[.04,.11,-.03,.09,.1],[-.126,.21,.06,.092]].map(flesh(R)),
   // What the pointer meets besides: the full back, chest, paws and the tail round them.
   ...[[-.02,.115,-.03,.15,.115,-.02,.118],[.17,.09,.0,.105],[-.1,.1,.06,.09],[-.135,.225,.06,.108],[-.16,.034,.08,-.16,.034,.185,.037],[-.066,.034,.08,-.066,.034,.185,.037],[.23,.075,-.11,.285,.07,.03,.038],[.285,.07,.03,.2,.05,.15,.038],[.2,.05,.15,.05,.045,.165,.037]].map(flesh(R)),
   // On his feet he is as long as he is, and head first. Then the legs and the tail in the air.
   ...[[0,.205,-.115,0,.205,.095,.072],[0,.3,.21,.074],[0,.05,-.13,0,.15,-.13,.055],[0,.05,.115,0,.15,.115,.055],[0,.21,-.19,0,.225,-.31,.026],[0,.225,-.31,0,.35,-.43,.026]].map(flesh(R)).map(c=>c.setEnabled(false))],
  sign:'pet',tap(){stroke(26,3);return true},act(){C.keys=1.6},rub(dx,dy,g){const p=cat.worldToLocal(tmp.copy(g.point));stroke(dx,dy,p)}})
 const bus={v:0,o:null}
 let pets=0
 function stroke(dx,dy,p){
  const n=Math.hypot(dx,dy);if(!n)return
  act.hover=1;act.contact=1;act.left=damp(act.left,clamp(dx*.09,-1,1),9,.05);act.scratch=clamp(act.scratch+n*.012,0,1);act.affection=Math.min(1,act.affection+n*.0011)
  act.back=+!!(p&&p.x>-.02);act.chin=+!!(p&&p.x<=-.02&&p.y<.19);act.tail=+!!(p&&p.x>.16);C.scare=0;C.touch=world.now
  if((pets+=n)>120){pets=0;sound('cloth',.16)}
 }
 const at=()=>C.p,on=()=>C.perch==='rug'
 hands.on('knock',({thing,other,speed,point})=>{
  const p=point||thing?.root?.position;if(!p||!here())return
  const d=p.distanceTo(C.p),v=(speed||0)*Math.min(2,thing?.mass??1)
  // Never hurt. A thump beside him sends him off a few steps, then he forgets.
  if(other===body||d<.5&&v>1.6||d<1.3&&v>7){if(C.scare<=0){C.scare=4+3*Math.random();C.from=p.clone();sound('cloth',.3,{pan:pan(C.p)});hop('off')}}
  else if(d<3&&v>2){C.look=p.clone();C.lookFor=1.4;C.ears=1}
 })

 // ── Where to be ──────────────────────────────────────────────────────
 const rugTop=o=>spread?o.copy(rug.root.position).setY(rug.root.position.y+mid+.03):o.set(0,.088,0).applyQuaternion(rug.root.quaternion).add(rug.root.position)
 const flat=t=>tmp3.set(0,1,0).applyQuaternion(t.root.quaternion).y>.9
 function wish(){
  const w=game.weather(),fx=fire.F,v=walk.data
  if(C.scare>0&&C.from){tmp.set(C.p.x-C.from.x,0,C.p.z-C.from.z);if(tmp.lengthSq()<.01)tmp.set(1,0,0);tmp.normalize();return C.flee??={kind:'ground',x:C.from.x+tmp.x*2.1,z:C.from.z+tmp.z*2.1,yaw:null,fast:1}}
  C.flee=null
  if(rug.held||C.rider||later&&later.held){const d=Math.hypot(v.x-C.p.x,v.z-C.p.z);return d>1.7?{kind:'ground',x:v.x-(v.x-C.p.x)/d*1.05,z:v.z-(v.z-C.p.z)/d*1.05,yaw:null,heel:1}:{kind:'stay'}}
  const S=wand.tease
  if(S.hot>0&&wand.shown&&S.at.distanceTo(C.p)<(wand.held?3.4:1.3)&&(wand.held||C.perch!=='rug')){const d=Math.hypot(S.at.x-C.p.x,S.at.z-C.p.z);if(d>.46&&!(on()&&d<.8))return {kind:'ground',x:S.at.x-(S.at.x-C.p.x)/d*.3,z:S.at.z-(S.at.z-C.p.z)/d*.3,yaw:null,fast:1};return {kind:'stay',play:1}}
  const milk=saucer();if(milk){const p=milk.root.position,d=Math.hypot(p.x-C.p.x,p.z-C.p.z)||1;return d>.3?{kind:'ground',x:p.x-(p.x-C.p.x)/d*.23,z:p.z-(p.z-C.p.z)/d*.23,yaw:null,milk}:{kind:'stay',milk}}
  if(!(C.fond>0)){const o=outing(w);if(o)return o}
  const hx=fire.stones?.length?3.84:3.84,cold=fx.lit&&(w.night>.4||w.snow>.2||w.rain>.2||s.hour>=2)
  if(cold&&!(C.fond>0)&&Math.hypot(rug.root.position.x-hx,rug.root.position.z-8.89)>2)return {kind:'ground',x:hx-.98,z:8.89+.62,yaw:Math.atan2(.98,-.62),rest:1}
  if(rug.shown&&!rug.carried&&flat(rug)&&!(rug.body&&rug.body.isEnabled()&&!rug.body.isSleeping()&&!rug.bed)){rugTop(tmp);const h=tmp.y-ground(tmp.x,tmp.z);e.setFromQuaternion(rug.root.quaternion,'YXZ');return {kind:h<1.35?'rug':'ground',x:tmp.x+(h<1.35?0:.6),y:tmp.y,z:tmp.z,yaw:e.y,rest:1}}
  return {kind:'stay'}
 }
 // Company on the bench behind the house, or some dry noons just the wool there.
 let sunny=-1
 function outing(w){
  const P=world.perch,key=s.day*4+s.hour;if(!P?.ok()||w.night>.4||w.rain>.2||w.snow>.2||s.hour>2)return null
  if(P.sat)sunny=key;else if(sunny!==key&&!(s.hour===1&&s.day%5===2))return null
  const at=P.spot(C.perch==='bench'?C.p:null);return at&&{kind:'bench',x:at.x,y:at.y,z:at.z,yaw:at.yaw,on:at.on,rest:1,heel:P.sat&&C.perch!=='bench'?1:0}
 }
 function saucer(){
  for(const v of world.vessels||[]){const t=v.t||v;if(!t?.vessel||t.vessel.liquid!=='milk'||t.vessel.level<.04||t.held||!t.shown)continue;const p=t.root.position;if(p.distanceTo(C.p)<4&&p.y-ground(p.x,p.z)<.3&&t.vessel.rim>.04)return t}
  return null
 }
 // Shortest way round walls and furniture, on a coarse net.
 function route(x1,z1){
  const x0=C.p.x,z0=C.p.z,h=.22,m=8,ax=Math.min(x0,x1)-m*h,az=Math.min(z0,z1)-m*h,nx=Math.min(90,Math.ceil((Math.abs(x1-x0))/h)+2*m+1),nz=Math.min(90,Math.ceil(Math.abs(z1-z0)/h)+2*m+1)
  const id=(i,j)=>i+j*nx,si=Math.round((x0-ax)/h),sj=Math.round((z0-az)/h),gi=Math.min(nx-1,Math.round((x1-ax)/h)),gj=Math.min(nz-1,Math.round((z1-az)/h)),from=new Int32Array(nx*nz).fill(-1),cost=new Float32Array(nx*nz).fill(1e9),seenAt=new Int8Array(nx*nz),open=[[0,si,sj]];cost[id(si,sj)]=0
  const shut=(i,j)=>{const k=id(i,j);if(!seenAt[k]){const x=ax+i*h,z=az+j*h;seenAt[k]=(Math.hypot(x-x0,z-z0)>.5&&Math.hypot(x-x1,z-z1)>.42&&game.blocked(x,z,.1))?2:1}return seenAt[k]===2}
  let steps=0,done=false
  while(open.length&&steps++<3200){
   let b=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[b][0])b=k
   const [,i,j]=open.splice(b,1)[0];if(i===gi&&j===gj){done=true;break}
   for(const [di,dj,c] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.42],[1,-1,1.42],[-1,1,1.42],[-1,-1,1.42]]){const a=i+di,d=j+dj;if(a<0||d<0||a>=nx||d>=nz||shut(a,d))continue;const g=cost[id(i,j)]+c;if(g<cost[id(a,d)]-1e-4){cost[id(a,d)]=g;from[id(a,d)]=id(i,j);open.push([g+Math.hypot(a-gi,d-gj),a,d])}}
  }
  if(!done)return null
  const out=[[x1,z1]];for(let k=from[id(gi,gj)];k>=0&&k!==id(si,sj);k=from[k])out.push([ax+k%nx*h,az+(k/nx|0)*h])
  // Pull the string tight.
  const pts=out.reverse(),clear=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.14);for(let i=1;i<n;i++){const x=lerp(a[0],b[0],i/n),z=lerp(a[1],b[1],i/n);if(Math.hypot(x-x0,z-z0)>.5&&Math.hypot(x-x1,z-z1)>.42&&game.blocked(x,z,.1))return false}return true}
  const tight=[];let a=[x0,z0],i=0;while(i<pts.length){let k=pts.length-1;while(k>i&&!clear(a,pts[k]))k--;tight.push(pts[k]);a=pts[k];i=k+1}return tight
 }
 const underfoot=(x,z)=>{const g=ground(x,z),h=hands.cast?.(tmp.set(x,Math.max(g,C.p.y)+.22,z),V(0,-1,0),.7,{skip:body});return h&&h.normal.y>.7&&!(h.thing&&h.thing.kind==='loose')?Math.max(g,h.point.y):g}
 function hop(to){
  const a=C.p.clone();let b
  if(to==='off'){
   // Down on whichever side is open.
   let best=null;for(let i=0;i<12;i++){const w=C.yaw+(i%2?-1:1)*Math.ceil(i/2)*.5,x=a.x+Math.sin(w)*.56,z=a.z+Math.cos(w)*.56;if(!game.blocked(x,z,.1)){best=[x,z,w];break}}
   best??=[a.x+.5,a.z+.5,C.yaw];b=V(best[0],ground(best[0],best[1]),best[1]);C.face=best[2]
  }else{b=V(to.x,to.y,to.z);C.face=Math.atan2(b.x-a.x,b.z-a.z)}
  const h=Math.abs(b.y-a.y);C.mode='rise';C.jump={a,b,t:0,time:.3+.16*h+.12*Math.hypot(b.x-a.x,b.z-a.z),up:Math.max(.05,(b.y>a.y?b.y-a.y:0)+.1),on:to==='off'?null:to.kind};C.perch=null;C.path=null
 }
 const spot=game.spots.find(o=>o.id==='cat'),spotAt=spot?.pos.clone().sub(base)
 function settle(){press(1,C.p.x+.04*Math.cos(C.yaw),C.p.z-.04*Math.sin(C.yaw),C.perch?0:.25);spot?.pos.copy(C.p).add(tmp.copy(spotAt).setY(spotAt.y-PAD));hands.shadow()}
 function jumpTo(w){C.p.set(w.x,w.y??ground(w.x,w.z),w.z);if(w.yaw!=null)C.yaw=w.yaw;C.mode='loaf';C.k=0;C.perch=w.kind==='ground'?null:w.kind;C.path=null;settle()}

 let book=null,lastDay=-1,slow=0,bell=0,idle=0,stepped=0
 function tick(dt,t){
  const vis=here(),task=hands.task?.kind==='cat'
  old.stool.visible=old.rug.visible=task;wand.tease.tick(dt)
  if(!vis){blob.visible=false;return}
  if(task){cat.position.set(0,PAD,0);cat.rotation.set(0,0,0);show(0);blob.visible=false;C.was=true;return}
  if(C.was){C.was=false;C.p.copy(cat.position).add(base)}
  if(book!==s.things||lastDay!==s.day){book=s.things;lastDay=s.day;C.scare=0;drape(false);if(rug.shown&&low())drape(true);const w=wish();if(w.x!=null)jumpTo(w)}
  C.fond=Math.max(0,(C.fond||0)-dt);C.scare=Math.max(0,C.scare-dt);C.lookFor=Math.max(0,(C.lookFor||0)-dt);C.ears=damp(C.ears||0,0,1.6,dt)
  if(C.keys>0){C.keys-=dt;stroke(Math.sin(t*5)*420*dt,60*dt,{x:Math.sin(t*2)*.12,y:.2})}
  act.contact=C.touch&&t-C.touch<.12?1:0;if(!act.contact)act.hover=damp(act.hover,0,4,dt);act.affection=Math.max(0,act.affection-dt*.02)
  if((slow-=dt)<0){slow=.16;think()}
  step(dt,t);hum(dt);C.dt=dt
 }
 // The seated cat keeps his own small movements. Ours are laid over them.
 const idling=M.tick;M.tick=t=>{idling(t);if(C.dt){pose(C.dt,t);C.dt=0}}
 let W0={kind:'stay'}
 function think(){
  const w=W0=wish();if(C.mode==='jump'||C.mode==='rise'&&C.jump)return
  if(w.kind==='stay'){if(C.mode==='walk'){C.path=null;C.mode='stand';C.wait=0}return}
  const d=Math.hypot(w.x-C.p.x,w.z-C.p.z),up=w.kind!=='ground',there=up?C.perch===w.kind&&d<.12&&Math.abs(w.y-C.p.y)<.1:!C.perch&&d<(w.heel?.35:.16)
  if(there){if(C.mode==='walk'){C.path=null;C.mode='stand';C.wait=0}if(up&&C.mode==='loaf')C.yaw+=Math.atan2(Math.sin(w.yaw-C.yaw),Math.cos(w.yaw-C.yaw))*.2;return}
  // Round the house is a long way. Unseen, he is already on the last bend of the track.
  if(w.kind==='bench'&&d>7&&!inView()){const [x,z]=world.perch.from;if(!C.perch||C.mode==='loaf'){C.p.set(x,ground(x,z),z);C.yaw=1.7;C.perch=null;C.path=null;C.k=1;C.mode='stand';C.wait=0;return}}
  if(C.perch){hop('off');return}
  if(C.mode==='loaf'){C.mode='rise';C.jump=null;return}
  if(C.mode!=='walk'&&C.mode!=='stand')return
  const y=up?w.y:0
  // Close enough to spring up, with a look at the landing first.
  if(up&&d<.75&&Math.abs(y-C.p.y)<1.4){C.path=null;if(d<.75&&(C.mode==='stand'||d<.62)){hop(w);return}}
  if(!C.path||!C.goal||Math.hypot(C.goal.x-w.x,C.goal.z-w.z)>.25){C.goal={x:w.x,z:w.z};C.path=route(w.x,w.z);C.mode=C.path?'walk':'stand';if(!C.path&&(C.lost=(C.lost||0)+1)>30&&!inView()){C.lost=0;jumpTo(w)}}
  C.fast=w.fast?1:w.heel?.7:0
 }
 const inView=()=>{game.camera.getWorldDirection(tmp);return tmp2.copy(C.p).sub(game.camera.position).normalize().dot(tmp)>.5}
 const turnTo=(a,r,dt)=>{const d=Math.atan2(Math.sin(a-C.yaw),Math.cos(a-C.yaw));C.yaw+=clamp(d,-r*dt,r*dt);return Math.abs(d)}
 function step(dt,t){
  if(C.mode==='rise'){press(1,0,0,0);C.k=Math.min(1,C.k+dt*3.4);if(C.jump)turnTo(C.face,7,dt);if(C.k>=1){if(C.jump){C.mode='jump';if(C.p.distanceTo(game.camera.position)<6)knock('wool','wood',.16,1,pan(C.p),near(C.p))}else{C.mode='stand';C.wait=0}}return}
  if(C.mode==='jump'){
   const j=C.jump;j.t+=dt/j.time;const u=Math.min(1,j.t);C.p.lerpVectors(j.a,j.b,u);C.p.y=lerp(j.a.y,j.b.y,u)+Math.sin(Math.PI*u)*j.up*(1-.35*u);C.pitch=(j.b.y>j.a.y?1:.55)*Math.cos(Math.PI*u)*-.6;turnTo(C.face,8,dt)
   if(u>=1){C.p.copy(j.b);C.pitch=0;C.jump=null;C.perch=j.on;C.mode='stand';C.wait=0;C.land=1;knock('wool',j.on?'wool':'turf',.22,1.1,pan(C.p),near(C.p));if(later&&!j.on){const o=later;later=null;if(!hands.held&&o.root.position.distanceTo(game.camera.position)<2.6)hands.take(o);C.wait=-.8}}return
  }
  if(C.mode==='walk'){
   const p=C.path?.[0];if(!p){C.path=null;C.mode='stand';C.wait=0;return}
   const dx=p[0]-C.p.x,dz=p[1]-C.p.z,d=Math.hypot(dx,dz),off=turnTo(Math.atan2(dx,dz),4.6,dt),top=C.fast===1?2.1:C.fast?1.35:.62
   C.speed=damp(C.speed,off>1.2?.12:Math.min(top,C.path.length>1?9:.25+d*2.4),5,dt);const n=Math.min(d,C.speed*dt);C.p.x+=Math.sin(C.yaw)*n;C.p.z+=Math.cos(C.yaw)*n
   const g=underfoot(C.p.x,C.p.z);C.p.y=damp(C.p.y,g,14,dt);C.pitch=damp(C.pitch||0,clamp((ground(C.p.x-Math.sin(C.yaw)*.13,C.p.z-Math.cos(C.yaw)*.13)-ground(C.p.x+Math.sin(C.yaw)*.13,C.p.z+Math.cos(C.yaw)*.13))/.26,-.5,.5),8,dt)
   C.gait+=n/.33*TAU;if((bell+=n)>.36){bell=0;chime(2600+300*Math.random(),.016+.012*C.speed,'bell',pan(C.p),near(C.p))}
   if(d<.07||d<.2&&off>1.6)C.path.shift();return
  }
  C.speed=damp(C.speed,0,8,dt)
  if(C.mode==='stand'){
   C.wait+=dt;C.k=1;const w=W0,a=w.play||w.milk?Math.atan2((w.milk?w.milk.root.position.x:wand.tease.at.x)-C.p.x,(w.milk?w.milk.root.position.z:wand.tease.at.z)-C.p.z):w.heel||w.kind==='stay'&&C.wait<3?Math.atan2(walk.data.x-C.p.x,walk.data.z-C.p.z):w.yaw
   if(a!=null)turnTo(a,3,dt)
   if(w.milk){C.lick=damp(C.lick,1,4,dt);if(C.lick>.9&&(idle-=dt)<0){idle=.34;world.add?.(w.milk,-.006,'milk');sound('sip',.07,{pan:pan(C.p)})}return}
   C.lick=damp(C.lick,0,5,dt)
   // Round and down, as cats do.
   if(!w.play&&C.scare<=0&&C.wait>(C.perch?.7:w.rest?1:2.4)&&!(later||rug.held||C.rider)){C.mode='sink'}
   return
  }
  if(C.mode==='sink'){if(W0.yaw!=null)turnTo(W0.yaw,2.6,dt);C.k=Math.max(0,C.k-dt*2.2);if(C.k===0){C.mode='loaf';settle()}}
 }
 function show(k){const up=k>.45;W.visible=up;for(const o of loaf)o.visible=!up;if(body.colliders?.length&&(up!==C.up||C.of!==body.body)){
   // Paws and tail only stop the pointer. They push nothing off the bench.
   if(C.of!==body.body){C.of=body.body;body.colliders.forEach((c,i)=>{if(!SOLID.has(i))c.setCollisionGroups(groups(['moving'],['held']))})}
   C.up=up;body.colliders.forEach((c,i)=>c.setEnabled(i>=LOAF===up));hands.physics.touch()}return up}
 function pose(dt,t){
  if((stepped=(stepped+1)%3)===0&&C.mode!=='loaf')hands.shadow()
  const k=C.k,up=show(k);cat.position.copy(C.p).sub(base);cat.rotation.set(0,C.yaw,0)
  const low=up?(1-k)/.55:0,S=wand.tease
  cat.scale.y=up?1:1+.24*k/.45;C.land=damp(C.land||0,0,7,dt)
  const m=C.mode==='walk'?clamp(C.speed/.6,0,1):0,run=smoothstep(C.speed,.9,1.9),air=C.mode==='jump'?1:0,sink=low*.105+C.land*.035+(C.mode==='rise'&&C.jump?.03*k:0)+C.lick*.03
  if(up){
   W.rotation.x=(C.pitch||0)+(C.lick*.2);W.position.y=-sink+.005*m*Math.sin(2*C.gait)
   for(const l of legs){const f=C.gait+l.phase*(1-run)+run*(l.hind?0:Math.PI)*1,A=lerp(.42,.72,run)*m,sw=Math.sin(f),bend=Math.max(0,Math.cos(f))*m*lerp(.75,1.1,run),c=Math.min(1.1,sink*9.5)
    l.hip.rotation.x=(air?(l.hind?.75:-1.05):-sw*A)+(l.hind?.09:0)-c*(l.hind?.85:.75)*1;l.knee.rotation.x=(air?.35:bend)+c*(l.hind?1.7:1.5)*1-(l.hind?.09:0)}
   wag(t,air?.1:lerp(.85,.45,run)*k,.6+.4*m)
  }
  // Head on top of whichever body is showing, turned to what matters.
  const target=S.hot>0&&S.at.distanceTo(C.p)<2.2&&wand.shown?S.at:W0.milk?null:C.lookFor>0?C.look:hands.held&&game.camera.position.distanceTo(C.p)<2.4?hands.held.root.position:game.camera.position.distanceTo(C.p)<2.6||rug.held?game.camera.position:null
  const hy=up?.298-sink*1.05+.006*m*Math.sin(2*C.gait+.6):head.position.y,hz=up?.212:head.position.z
  let wy=0,wp=up?C.lick*.95:0
  if(target&&act.contact<.5){tmp.copy(target).sub(C.p);const c=Math.cos(C.yaw),n=Math.sin(C.yaw),x=tmp.x*c-tmp.z*n-(up?0:-.126),z=tmp.x*n+tmp.z*c-hz;wy=clamp(Math.atan2(x,z),-1.05,1.05);wp+=clamp(-Math.atan2(tmp.y-hy,Math.hypot(x,z)),-.62,.5);if(Math.abs(Math.atan2(x,z))>2.2)wy=wp=0}
  C.ly=damp(C.ly,wy,target===S.at?13:4,dt);C.lp=damp(C.lp,wp,target===S.at?13:4,dt)
  if(up){head.position.set(0,hy-C.lick*.13,hz+C.lick*.05);head.rotation.x=.04+head.rotation.x*.3}
  head.rotation.y+=C.ly;head.rotation.x+=C.lp;head.scale.setScalar(damp(head.scale.x,up?.93:1,9,dt))
  if(C.ears>.02)for(const o of head.children)if(o.children[0]?.name?.includes('ear tuft'))o.rotation.x-=.5*C.ears
  play(dt,t,up)
  blob.visible=C.mode!=='loaf'||!C.perch;if(blob.visible){const g=C.mode==='jump'?ground(C.p.x,C.p.z):C.p.y;blob.position.set(C.p.x,g+.006,C.p.z);blob.rotation.y=C.yaw;blob.material.uniforms.k.value=.6*clamp(1-(C.p.y-g)*2,0,1)*(C.perch?0:1)}
  if(body.body&&(C.mode!=='loaf'||C.still!==1)){C.still=C.mode==='loaf'?1:0;cat.updateWorldMatrix(true,false);cat.getWorldPosition(tmp);cat.getWorldQuaternion(q);body.body.setNextKinematicTranslation(tmp);body.body.setNextKinematicRotation(q);hands.physics.movers.add(body);C.sync=.3}
  else if(C.sync>0&&(C.sync-=dt)<=0)hands.physics.movers.delete(body)
 }
 function play(dt,t,up){
  const S=wand.tease,d=tmp.copy(S.at).sub(cat.getWorldPosition(tmp2)),far=d.length(),keen=S.hot>0&&wand.shown&&far<.72&&act.contact<.5
  if(keen&&(C.next-=dt)<0){C.next=.35+.55*Math.random();const j=Math.random()<.5?0:1;C.bat[j]=1;C.batAt[j].copy(S.at);C.hit=j}
  const c=Math.cos(C.yaw),n=Math.sin(C.yaw)
  for(let j=0;j<2;j++){
   if(C.bat[j]<=0)continue
   const was=C.bat[j];C.bat[j]=Math.max(0,was-dt*3.1);const u=1-C.bat[j],r=Math.sin(Math.PI*Math.min(1,u*1.05))**.7
   tmp.copy(S.at).sub(C.p);const x=clamp(tmp.x*c-tmp.z*n,-.24,.24),y=clamp(tmp.y,.05,.36),z=clamp(tmp.x*n+tmp.z*c,.08,.32)
   if(up){const l=legs[j];l.hip.rotation.x=lerp(l.hip.rotation.x,-1.15-y*1.4,r);l.hip.rotation.z=lerp(0,clamp(x*2,-.5,.5),r);l.knee.rotation.x=lerp(l.knee.rotation.x,.2,r)}
   else{const p=paws[j];p.position.x=lerp(p.position.x,-.113+(j*2-1)*.03+x*.55,r);p.position.y=lerp(p.position.y,y*.9,r);p.position.z=lerp(p.position.z,Math.min(.2,z*.8),r);p.rotation.x=lerp(p.rotation.x,-1.25,r)}
   if(was>.52&&C.bat[j]<=.52&&far<.62){S.v.add(tmp.set(-n*0+(Math.random()-.5)*1.4+Math.sin(C.yaw)*1.5,.7,(Math.random()-.5)*1.4+Math.cos(C.yaw)*1.5));S.hot=1.5;sound('leaves',.16,{pan:pan(C.p)});chime(2700,.012,'bell',pan(C.p),near(C.p));if(Math.random()<.4)world.emit('leaf',{at:S.at,n:1,dir:UP,speed:.3,spread:1,size:.5})}
  }
  if(!up)for(let j=0;j<2;j++)if(C.bat[j]<=0&&paws[j].position.x!==paws[j].userData.x){paws[j].userData.x??=-.113+(j*2-1)*.047;paws[j].position.x=paws[j].userData.x}
 }
 function hum(dt){
  const d=near(C.p),v=act.purr*clamp(1.15-game.camera.position.distanceTo(C.p)/2.6,0,1)*(s.muted?0:1);void d
  bus.v=damp(bus.v,v,3,dt);if(bus.v>.02){bus.o??=purr();bus.o.set(bus.v)}else if(bus.o){bus.o.stop();bus.o=null}
 }
 // Whoever takes the thing he lies on waits until he has stepped down.
 const rise=t=>{if(C.perch!=='bench'||C.mode!=='loaf'||W0.on!==t)return false;hop('off');later=t;return true}
 const api={C,cat:body,stool,rug,wand,route,tick,rise,wish:()=>W0};game.scene.userData.micio=api
 return api
}
