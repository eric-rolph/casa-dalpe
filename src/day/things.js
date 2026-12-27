import * as T from 'three'
import {ware,skin} from '../ware.js'
import {lanternBody} from '../lantern.js'
import {chime,knock} from '../knock.js'
import {breath,heard,tone} from '../sound.js'
import {ground,lean,standing} from '../site.js'
import {first,NEAR,toHouses} from '../places.js'
import {dice,hue,leaves,litter} from './litter.js'
import {DARK,halo,nail,none,plank,shapes,slab,wick} from './oldWare.js'

// What somebody finds here on the first day and can take in the hand: a lantern
// on its nail, a broom, slabs, two boards, a bucket under a tap that is dry, a
// stool, a bed of leaves with a sack on it, and what is left in a stable. Each
// has its weight and its voice, and lies tomorrow where it was put today.
const {abs,atan2,cos,exp,hypot,max,min,PI,random,sin,sqrt}=Math,TAU=2*PI,V=(...a)=>new T.Vector3(...a),clamp=(v,a,b)=>max(a,min(b,v)),near=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),step=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrap=a=>atan2(sin(a),cos(a))
const UP=V(0,1,0)

export function make(game,plan){
 const {scene,store,walk,journey}=game,{hands}=game,able=!!hands?.loose,group=new T.Group(),undo=[],mine=[],ticks=[],dress=game.dress||(m=>m)
 scene.add(group);dress(skin())
 let clock=0
 const names=[],enter=(id,o)=>{names.push(id);game.name?.(id,o);return o},pan=p=>hands.pan?.(p)||0,close=p=>hands.near?.(p)??1

 // ── Laying out ─────────────────────────────────────────────────────
 // Drawn where it lies before anybody can touch it, and laid down as a hand
 // would do it as soon as the ground is filed. Nothing is written down by that.
 function thing(id,mesh,{x,z,y,yaw=0,wall=null,pose=null},o={}){
  const root=new T.Group();root.name=id;root.add(...[mesh].flat())
  // No foot stands on it, and whoever looks for a mesh finds it.
  root.children.forEach((m,i)=>{m.userData.solid??=false;enter(i?id+' '+m.name.toLowerCase():id,m)})
  const floor=standing(x,y??ground(x,z),z,.05),n=[0,1,0];if(floor.id==='ground')lean(x,z,n)
  root.position.set(x,floor.y,z);root.quaternion.setFromUnitVectors(UP,V(...n)).multiply(new T.Quaternion().setFromAxisAngle(UP,yaw))
  if(pose){root.position.fromArray(pose);root.quaternion.fromArray(pose,3).normalize()}
  scene.add(root)
  if(!able){undo.push(()=>root.removeFromParent());return {id,root}}
  const t=hands.loose(id,root,o);mine.push(t)
  if(!store.thing(id)&&!o.startPeg)hands.put(t,{x,y:floor.y+.02,z},yaw,{quiet:true,wall})
  return t
 }
 const made=(seed,f,name)=>{const k=ware(seed);f(k);return k.mesh(name)}

 // Nails first, for what hangs on them asks for its own.
 {
  const k=ware(3),pegs=first.nails
  for(const [id,at,out] of pegs){nail(k,at,out);if(able)hands.peg(id,V(at[0]+out[0]*.012,at[1],at[2]+out[1]*.012),{yaw:atan2(out[0],out[1]),r:.26,material:'iron'})}
  const m=enter('Nails',k.mesh('Nails'));m.userData.solid=false;m.castShadow=false;group.add(m)
 }
 const peg=id=>hands.pegs?.find(p=>p.id===id)

 // ── The lantern ────────────────────────────────────────────────────
 const lamp=(()=>{
  const m=lanternBody(5),flame=wick(),glow=halo(),[x,y,z]=first.nails[0][1]
  flame.position.set(.001,.113,0);glow.position.set(.001,.13,0)
  // A pair of discs close to the wick projected a hard silhouette all the way
  // down to the paving. The glass spreads the light. daylight shades the iron
  // locally, leaving its real shape in the sun and in another lamp's shadow.
  const off=none(),axis=V(),inverse=new T.Matrix4(),iron=dress(skin(undefined,true));m.body.material=m.bail.material=iron
  undo.push(()=>off.dispose())
  // Nobody has rubbed its brass for years.
  for(const p of [m.body,m.bail]){const c=p.geometry.attributes.color;if(c)for(let i=0;i<c.count;i++){const r=c.getX(i),g=c.getY(i),b=c.getZ(i);if(r>.22&&b<r*.35)c.setXYZ(i,r*.50,g*.46,b*.62)}}
  for(const p of m.parts)if(p.material.transparent){p.castShadow=false;p.material.depthWrite=false}
  m.candle.castShadow=m.bail.castShadow=false;m.candle.material.color.set(0xcdc3ab)
  const t=thing('lantern',[...m.parts,flame,glow],{x,y:y-.6,z},{material:'iron',mass:1.1,shape:'can',sort:'lantern',hang:V(0,.3855,0),hangLength:.30,sail:.3,hold:[.31,-.45,-.74],box:new T.Box3(V(-.1,0,-.1),V(.1,.342,.1)),startPeg:peg(first.nails[0][0])})
  const asked=game.lamps?.claim('lantern',1),claim=asked?.at?asked:null;if(claim){claim.power=0;undo.push(()=>claim.free())}
  if(!able){t.root.position.set(x,y-.3855,z)}
  // Carried close to a wall it would burn a white hole into it, for the eye is
  // set to the whole view. So it is asked round about how near something is, a
  // little at a time, and the light held back by what a hand would shield.
  const NEAR=.95,round=[...Array(8)].map((_,i)=>V(sin(i*TAU/8),0,cos(i*TAU/8))),ways=round.map(()=>NEAR),but={skip:null};let turn=0,shy=1
  let heat=0,wind=0,gust=0,up=-1,strike=0,flare=0;const at=V(),was=V()
  t.lit=false
  const set=(on,quiet)=>{if(on===t.lit)return;t.lit=on;if(quiet){heat=on?1:0;return}
   const q=pan(t.root.position),v=close(t.root.position)
   if(on){strike=.34;heard('match');breath(4300,.16*v,.30,0,.7,q);breath(6900,.09*v,.11,.03,.8,q);breath(1500,.12*v,.42,.26,.5,q);tone(520,.035*v,.03,.62,520,q,.001)}
   else{breath(900,.17*v,.20,0,.6,q);breath(2600,.05*v,.12,.02,.8,q)}
   hands.store?.(t);on&&journey?.worked(.1)}
  t.setLit=set;t.keep=()=>({lit:t.lit});t.restore=k=>set(!!k?.lit,true)
  t.sign=()=>t.lit?'snuff':'light';t.use=t.act=()=>set(!t.lit)
  // One wick lights another, whichever is in the hand.
  t.ember=()=>t.lit
  t.knocked=speed=>{knock('glass','iron',min(.5,speed*.12),.12,pan(t.root.position),close(t.root.position));if(speed>2.6&&t.lit)set(false)}
  if(able&&store.thing('lantern'))t.restore(store.thing('lantern').keep)
  ticks.push(dt=>{
   strike=max(0,strike-dt);const want=t.lit&&!strike?1:0;heat=near(heat,want,want?4.5:9,dt);flare=near(flare,t.lit&&!strike&&heat<.8?1:0,6,dt);if(!t.lit&&heat<.004)heat=0
   // The bail lies over the shoulder when it stands somewhere.
   const lift=t.held||t.peg||t.travel||!able?0:1.17;m.bail.rotation.x+=(lift-m.bail.rotation.x)*min(1,dt*7.5);if(up!==lift){if(up>=0&&lift)t.clink=true;up=lift}
   if(t.clink&&abs(m.bail.rotation.x-lift)<.09){t.clink=false;knock('iron','brass',.16,.12,pan(t.root.position),close(t.root.position))}
   const r=t.root
   // Swung about, the flame ducks and the light with it.
   const v=dt>0?min(3,was.distanceTo(r.position)/dt):0;was.copy(r.position);wind=near(wind,v,5,dt)
   gust=1+.030*sin(clock*13)*sin(clock*7.3)-.05*min(1,wind)*(.6+.4*sin(clock*21))
   const p=heat*gust*(1+.22*flare)
   // The base follows the swinging glass. In oldWare.wick the flame itself
   // stands upright in world space and grows to 52 mm at full strength.
   r.updateWorldMatrix(true,false)
   at.copy(flame.position).applyMatrix4(r.matrixWorld);at.y+=.024*(.35+.65*p)
   if(p>.004)glow.position.copy(at).applyMatrix4(inverse.copy(r.matrixWorld).invert())
   if(t.held&&heat>.01&&dt>0){turn=(turn+1)%24;if(turn%3===0){const i=turn/3;but.skip=t;ways[i]=hands.cast(at,round[i],NEAR,but)?.distance??NEAR}}
   let d=NEAR;if(t.held)for(let i=0;i<8;i++)d=min(d,ways[i]);shy=near(shy,t.held?max(.14,(d/NEAR)**1.6):1,t.held?4:1.5,dt)
   if(claim){
    claim.power=p<.004?0:p*shy;claim.at.copy(at)
    axis.setFromMatrixColumn(r.matrixWorld,1).normalize()
    game.daylight?.wick?.(claim,axis)
    m.body.customDistanceMaterial=claim.light?.castShadow&&claim.power>.004?off:undefined
   }
   flame.userData.u.power.value=p;flame.userData.u.clock.value=clock+wind;glow.userData.u.power.value=p;m.candle.material.emissiveIntensity=.10*p
  })
  return t
 })()

 // ── Slabs, boards, bucket, stool, stable ───────────────────────────
 const hull=pts=>R=>[R.ColliderDesc.convexHull(new Float32Array(pts.flatMap(p=>p.toArray())))]
 first.slabs.forEach(([at,[w,d,h],tone],i)=>{
  const k=ware(20+i),pts=slab(k,w,d,h,31+i*7),m=k.mesh('Slab');m.material=skin()
  thing('loose slab '+(i+1),m,at,{material:'slate',mass:Math.round(w*d*h*.72*27000)/10,sort:'slab',shape:hull(pts),hold:[.15,-.33,-.60]})
 })
 first.boards.forEach(([at,[l,w,h]],i)=>thing('loose board '+(i+1),made(40+i,k=>k.within({at:[0,h/2,0]},()=>plank(k,l,w,h,11+i)),'Board'),at,{material:'wood',mass:Math.round(l*w*h*5400)/10,sort:'board',shape:'box',face:PI/2-.22,hold:[.30,-.40,-.16]}))
 {
  const k=ware(50);shapes.bucket(k);const body=k.mesh('Bucket'),b=ware(51),arc=[];for(let i=0;i<=12;i++){const a=PI*i/12;arc.push([-.150*cos(a),.150*sin(a)**.8,0])}
  b.tube('iron',arc,.0031,{n:8,steps:30,wear:.5});b.tube(['grey',{c:DARK}],[[-.05,.1475,0],[0,.1500,0],[.05,.1475,0]],.0105,{n:9,steps:6,wear:.6});const bail=b.mesh('Bail');bail.position.y=.232;bail.userData.trim=true;bail.castShadow=false
  const t=thing('bucket',[body,bail],first.bucket,{material:'tin',mass:1.7,shape:'tub',wall:.012,sort:'bucket',hang:V(0,.381,0),hangLength:.28,hold:[.29,-.45,-.66],box:new T.Box3(V(-.144,0,-.144),V(.144,.256,.144))})
  let up=-1;ticks.push(dt=>{const lift=t.held||t.peg||t.travel?0:1.28;bail.rotation.x+=(lift-bail.rotation.x)*min(1,dt*8);if(up!==lift){if(up>=0&&lift)t.clink=true;up=lift}if(t.clink&&abs(bail.rotation.x-lift)<.08){t.clink=false;knock('iron','tin',.26,.2,pan(t.root.position),close(t.root.position))}})
 }
 {
  const legs=R=>[R.ColliderDesc.cylinder(.020,.143).setTranslation(0,.372,0),...[0,1,2].map(i=>{const a=i*TAU/3+.3,s=sin(a),c=cos(a),p=V(s*.119,.18,c*.119),d=V(s*.082,-.356,c*.082).normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,-1,0),d);return R.ColliderDesc.cylinder(.178,.014).setTranslation(p.x,p.y,p.z).setRotation(q)})]
  const t=thing('stool',made(60,shapes.stool,'Stool'),first.stool,{material:'wood',mass:2.6,sort:'stool',shape:legs,foot:.8,hold:[.27,-.46,-.55]})
  // Its seat is to sit on, and its legs and its rim are to take hold of.
  const local=V(),out=V();t.seat=hit=>{
   if(t.held||t.travel||hit.normal.y<.8||out.copy(UP).applyQuaternion(t.root.quaternion).y<.93)return null
   t.root.worldToLocal(local.copy(hit.point));if(local.y<.36||hypot(local.x,local.z)>.118)return null
   const p=t.root.position,w=walk.data;return {x:p.x,z:p.z,y:p.y,head:p.y+.39+.77,yaw:atan2(p.x-w.x,p.z-w.z),exit:[w.x,w.z,w.y],on:t}
  }
 }
 thing('pail',made(65,shapes.pail,'Pail'),first.pail,{material:'wood',mass:2.1,sort:'pail',shape:'tub',wall:.014,brim:.7,hold:[.27,-.42,-.62]})
 thing('hay fork',made(66,shapes.fork,'Hay fork'),first.fork,{material:'wood',mass:1.2,sort:'fork',shape:R=>[R.ColliderDesc.cylinder(.60,.0165).setTranslation(0,.60,0),R.ColliderDesc.cuboid(.105,.19,.02).setTranslation(0,1.40,-.022)],hold:[.27,-.62,.10],face:PI})
 {
  const ring=v=>{chime(612,min(.5,v),'bell',pan(t.root.position),close(t.root.position));knock('iron','iron',min(.3,v*.6),.16,pan(t.root.position),close(t.root.position))}
  const t=thing('cow bell',made(67,shapes.bell,'Cow bell'),{x:first.nails[1][1][0],z:first.nails[1][1][2],y:-9},{material:'iron',mass:1.4,shape:'can',sort:'bell',hang:V(0,.322,0),hangLength:.24,sail:.1,hold:[.22,-.33,-.60],box:new T.Box3(V(-.052,0,-.044),V(.052,.33,.044)),startPeg:peg(first.nails[1][0])})
  t.knocked=v=>ring(min(.5,v*.2));t.taken=()=>ring(.34)
  // Its tongue swings a little behind whoever carries it.
  const was=V(),v0=V(),v=V();let w=0,x=0,last=0,wait=0
  ticks.push(dt=>{if(!(dt>0))return;const p=t.root.position;v.subVectors(p,was).divideScalar(dt);was.copy(p);const a=clamp(v.distanceTo(v0)/dt,0,30);v0.copy(v);if(!t.held&&!t.peg)return
   w+=((t.held?a*.05*sin(clock*5):0)-60*x-1.6*w)*dt;x+=w*dt;wait-=dt;if(abs(x)>.045&&x*last<=0&&wait<0){wait=.24;last=x;ring(min(.3,.06+abs(w)*.16))}else if(x*last<0)last=0})
 }

 // ── The bed of leaves ──────────────────────────────────────────────
 // Somebody has slept here: the leaves lie high along the edges and low where a
 // body was. Two walls hold them, and the sack is under the head.
 const matt=(o,name)=>{const m=dress(new T.MeshStandardMaterial({color:0xffffff,roughness:.93,metalness:0,...o}));m.name=name;undo.push(()=>m.dispose());return m}
 const dry=matt({side:T.DoubleSide},'dry leaves'),bed=first.bed,[bx0,bz0,bx1,bz1]=bed.box,by=bed.y
 // A heap has no edge like a block: its rim wanders and runs out over the boards.
 const rim=(x,z)=>{const a=bx1-.05-.10*(.5+.5*sin(z*4.3+1))-.04*sin(z*11.7)-x,b=z-bz0-.05-.09*(.5+.5*sin(x*5.1+.6))-.04*sin(x*13.1+2);return a+b-hypot(a,b,.10)},swell=(x,z)=>{
  const u=(x-bx0)/(bx1-bx0),w=(z-bz0)/(bz1-bz0),d=rim(x,z),e=d<0?0:sin(min(1,d/.36)*PI/2)**1.3,hollow=exp(-(((u-.46)/.24)**2)-((w-.54)/.42)**4)
  return d<0?max(-.05,d*.5):e*(.212-.092*hollow+.022*sin(x*9+z*4)*cos(z*11)+.013*sin(x*23-z*17)+.008*sin(x*41+z*29))
 }
 {
  const n=26,m=44,g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position,col=new Float32Array(p.count*3),r=dice(5),c=new T.Color()
  for(let i=0;i<p.count;i++){const x=bx0+(p.getX(i)+.5)*(bx1-bx0),z=bz0+(.5-p.getY(i))*(bz1-bz0);p.setXYZ(i,x,by+swell(x,z)-.014,z);c.setRGB(.112,.066,.040).multiplyScalar(.45+.5*r());c.toArray(col,i*3)}
  g.setIndex([...g.index.array].reduce((l,v,i,a)=>{if(i%3===0)l.push(a[i],a[i+1],a[i+2]);return l},[]));g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();if(g.attributes.normal.getY(p.count>>1)<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const a=ix[i];ix[i]=ix[i+1];ix[i+1]=a}g.computeVertexNormals()}
  const mound=new T.Mesh(g,matt({vertexColors:true,side:T.DoubleSide},'leaf bed'));enter('Bed of leaves',mound);mound.castShadow=mound.receiveShadow=true;Object.assign(mound.userData,{solid:true,surface:'leaves'});group.add(mound);undo.push(()=>g.dispose())
  const N=1300,top=enter('Upper leaves',leaves(N,dry,'Upper leaves')),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),M=new T.Matrix4(),S=V(),a=V(),d=V()
  for(let i=0;i<N;i++){
   const x=bx0+(bx1-bx0)*(.01+.985*r()),z=bz0+(bz1-bz0)*(.01+.98*r()),h=.02;d.set(swell(x-h,z)-swell(x+h,z),2*h,swell(x,z-h)-swell(x,z+h)).normalize()
   e.set(.5*(r()-.5),r()*TAU,.6*(r()-.5));q.setFromUnitVectors(UP,d).multiply(new T.Quaternion().setFromEuler(e));const s=.050+.038*r();a.set(x,by+max(0,swell(x,z))+.004+(swell(x,z)>0?.012:.002)*r(),z);S.set(s,s*(.4+1.1*r()),s);top.setMatrixAt(i,M.compose(a,q,S));top.setColorAt(i,hue(r,c))
  }
  top.instanceMatrix.needsUpdate=top.instanceColor.needsUpdate=true;top.userData.solid=false;group.add(top);undo.push(()=>{top.geometry.dispose();top.dispose()})
  if(walk?.ways?.add)undo.push(walk.ways.add({box:[bx0,bz0,bx1-.1,bz1],y:(x,z)=>by+max(.02,swell(x,z)*.62),low:by-.03,id:'leaf bed',surface:'leaves'}))
 }
 thing('sack',made(70,shapes.sack,'Sack'),first.sack,{material:'cloth',mass:.7,sort:'sack',friction:1,shape:R=>[R.ColliderDesc.roundCuboid(.255,.024,.165,.016).setTranslation(0,.042,0)],hold:[.22,-.34,-.50],settled(){}})

 // ── The floors, and the broom ──────────────────────────────────────
 const floors=able?first.floors.map((f,i)=>{const l=litter({room:f,count:f.leaves,seed:17+i*8,material:dry,mesh:f.id});l.id=f.id;l.hinge=f.hinge&&'hinge '+f.hinge;l.arc=f.hinge&&{x:0,z:0,dx:0,dz:0,ix:0,iz:0,long:0,at:0,...f.arc};group.add(l.group);l.group.children.forEach(m=>{m.userData.solid=false;enter(m.name,m)});undo.push(l.dispose);return l}):[]
 const floorAt=(x,z,y)=>{for(let i=0;i<floors.length;i++)if(floors[i].has(x,z,y))return floors[i];return null},calm=()=>{for(let i=0;i<floors.length;i++)if(!floors[i].still)return false;return true}
 const head={x:0,y:.1,z:0,vx:0,vz:0,fx:0,fz:-1,down:false,pan:0,turn:0,swept:0}
 const broom=thing('old broom',made(75,shapes.broom,'Broom'),first.broom,{material:'wood',mass:.8,sort:'broom',foot:.3,round:true,shape:R=>[R.ColliderDesc.cylinder(.57,.0135).setTranslation(0,.93,0),R.ColliderDesc.cylinder(.165,.062).setTranslation(0,.18,0)]})
 if(able){
  let sn=0,cs=1;const at=(right,ahead,y,out)=>{const w=walk.data;return out.set(w.x+cs*right-sn*ahead,y,w.z-sn*right-cs*ahead)}
  const way=V(),spot=V(),hand=V(),plane=new T.Plane(V(0,1,0),0),ray=new T.Ray(),turnTo=new T.Quaternion();let on=null,since=0,known=false
  broom.strokes=hit=>!!hit&&hit.normal.y>.8&&!!floorAt(hit.point.x,hit.point.z,hit.point.y)&&!hit.thing
  broom.keep=()=>Object.fromEntries(floors.map(f=>[f.id,f.keep()]))
  const kept=store.thing('old broom')?.keep;if(kept)for(const f of floors)f.restore(kept[f.id])
  broom.taken=()=>{known=false}
  broom.wield=(dt,strokes,eye,dir)=>{
   if(!(dt>0))return known
   const w=walk.data;sn=sin(w.yaw);cs=cos(w.yaw)
   // A telephone held upright is narrow, and there it is carried closer.
   const slim=min(1,.12+game.camera.aspect/1.25)
   let floorY=w.y,tx,tz,ty,go=false
   if(strokes){
    // To the place on the boards that the pointer is on, as far as arms reach.
    on=floorAt(w.x,w.z,w.y)||on;plane.constant=-(on?on.room.y:w.y);ray.origin.copy(eye);ray.direction.copy(dir)
    const p=dir.y<-.02&&ray.intersectPlane(plane,spot)||at(0,1.6,0,spot);let X=p.x-w.x,Z=p.z-w.z;const d=hypot(X,Z)||1,k=clamp(d,.42,1.72)/d;tx=w.x+X*k;tz=w.z+Z*k
    if(on){const q=on.room.box,a=q[0],b=q[1],e=q[2],f=q[3],D=on.room.door,m=.11,through=on.inDoor(tz)&&(tx-on.wall)*D.side>-.2;tz=clamp(tz,b+m,f-m);tx=through?D.side>0?min(tx,D.out-.05):max(tx,D.out+.05):clamp(tx,a+m,e-m);if(!through)tz=clamp(tz,b+m,f-m);floorY=(tx-on.wall)*D.side>0?D.sill:on.room.y}
    ty=floorY;go=true;at(.17*slim,.40,eye.y-.62,hand)
   }else{at(.47*slim,1.06,0,spot);tx=spot.x;tz=spot.z;ty=w.y+.13+.012*sin((walk.stride||0)*4.2);at(.33*slim,.62,eye.y-.42,hand)}
   if(!known){known=true;Object.assign(head,{x:tx,z:tz,y:ty+.2,vx:0,vz:0,fx:-sn,fz:-cs})}
   // It hangs behind the hand, and in the air it is quick.
   const o=(head.down?15:24),z=1.55,n=dt>.02?2:1,h=dt/n,wx=head.x,wz=head.z
   for(let i=0;i<n;i++){head.vx+=((tx-head.x)*o*o-z*o*head.vx)*h;head.vz+=((tz-head.z)*o*o-z*o*head.vz)*h;const v=hypot(head.vx,head.vz),most=go?head.down?3:5.5:9;if(v>most){head.vx*=most/v;head.vz*=most/v}head.x+=head.vx*h;head.z+=head.vz*h}
   const v=hypot(head.vx,head.vz),far=hypot(tx-head.x,tz-head.z)
   head.turn=max(0,head.turn-dt)
   if(head.down&&v>.18){
    const X=head.vx/v,Z=head.vz/v,d=X*head.fx+Z*head.fz
    // Back again it is lifted a little, or it would take the leaves along.
    if(d<-.25){head.fx=X;head.fz=Z;head.turn=.10}else{const k=1-exp(-11*dt);head.fx+=(X-head.fx)*k;head.fz+=(Z-head.fz)*k;const l=hypot(head.fx,head.fz)||1;head.fx/=l;head.fz/=l}
   }
   const lift=!go?ty:head.turn>0||far>.55&&!head.down?floorY+.05:floorY;head.y=near(head.y,lift,go?22:12,dt)
   const down=go&&head.y<floorY+.012;if(down&&!head.down){const k=close(way.set(head.x,floorY,head.z));breath(1250,.13*k,.09,0,.6,pan(way));tone(150,.035*k,.04,0,95,pan(way),.002)}
   head.down=down;head.pan=pan(way.set(head.x,floorY,head.z))
   way.set(hand.x-head.x,hand.y-head.y,hand.z-head.z).normalize();turnTo.setFromUnitVectors(UP,way)
   // The twigs bend on the boards behind the way they go.
   const slant=sqrt(max(0,1-way.y*way.y)),r=broom.root;r.position.set(head.x,head.y+.045*slant-(down?.012:0),head.z);r.quaternion.copy(turnTo);head.moved=hypot(head.x-wx,head.z-wz)
   return true
  }
  const feet={x:0,y:0,z:0,vx:0,vz:0};let wrote=0,begun=!!kept,gust=0,next=9,blow=0,open=false
  ticks.push(dt=>{
   if(!(dt>0))return
   const w=walk.data;feet.x=w.x;feet.y=w.y;feet.z=w.z;const still=!!walk.seat;feet.vx=still?0:w.vx;feet.vz=still?0:w.vz;if(!broom.held)head.down=false
   // Now and then the air moves through an open door.
   next-=dt;if(next<0){next=7+9*random();blow=1.6;gust=.7+.7*random()}blow=max(0,blow-dt);const wind=blow>0?gust*sin(PI*blow/1.6)**2:0
   for(let i=0;i<floors.length;i++){const f=floors[i]
    if(hypot(w.x-(f.room.box[0]+f.room.box[2])/2,w.z-(f.room.box[1]+f.room.box[3])/2)>7)continue
    const leaf=f.arc,mine=f.has(w.x,w.z,w.y)||hypot(w.x-f.wall,w.z-(f.room.door.z0+f.room.door.z1)/2)<2.4;if(leaf){const d=hands.get(f.hinge);leaf.at=d?abs(d.value):0}
    f.tick(dt,broom.held&&head.down?head:null,mine?feet:null,leaf,wind)
    // A square metre is a minute's work of the day.
    if((since+=f.taken())>.5){journey?.worked(.1*since/.5);since=0;begun=true;wrote=max(wrote,.01)}
   }
   // The wind goes on with it once a hand has begun.
   if(!wrote&&begun&&!calm())wrote=.01
   if(wrote>0&&(wrote+=dt)>2){wrote=0;hands.store(broom)}
  })
  // Whoever leaves the page while a leaf is still in the air finds it lying.
  const last=()=>{if(begun)hands.store(broom)},away=()=>{if(document.visibilityState==='hidden')last()};document.addEventListener('visibilitychange',away);addEventListener('pagehide',last);undo.push(()=>{document.removeEventListener('visibilitychange',away);removeEventListener('pagehide',last)})
  enter('first day',group);Object.assign(group.userData,{floors,head})
 }

 // ── Sitting down ───────────────────────────────────────────────────
 const seats=able&&hands.seats?hands.seats:[],own=[]
 const seat=f=>{own.push(f);seats.push(f)}
 {
  const under={y:0,id:'',surface:''},open=id=>{const d=hands.get?.('hinge '+id);return !d||abs(d.value)>1.1}
  const back=()=>{const w=walk.data;return [w.x,w.z,w.y]}
  // The bed: the head lies uphill on the sack, and the feet point to the valley.
  seat(({point:p,normal:n})=>p.x>bx0-.05&&p.x<bx1-.06&&p.z>bz0+.05&&p.z<bz1+.05&&p.y>by-.1&&p.y<by+.4&&n.y>.3?{...bed.lie,lying:true,exit:bed.up,bed:true}:null)
  seat(({point:p,normal:n})=>{
   if(n.y<.7)return null;standing(p.x,p.y+.03,p.z,.05,under);if(abs(under.y-p.y)>.07)return null
   const b=plan.sole?.bench
   if(under.id==='bench'&&b)return {x:clamp(p.x,b.box[0]+.3,b.box[2]-.3),z:(b.box[1]+b.box[3])/2-.02,y:b.top,yaw:PI,head:b.top+.77,exit:back(),id:'bench'}
   // The edge of the terrace, with the legs over the passage or the valley.
   const t=plan.faggio?.terrace?.box;if(t&&under.id==='terrace'){
    if(p.z<t[1]+.42)return {x:clamp(p.x,t[0]+.35,t[2]-.3),z:t[1]+.17,y:p.y,yaw:0,head:p.y+.78,exit:back(),id:'edge'}
    if(p.x>t[2]-.34)return {x:t[2]-.15,z:clamp(p.z,t[1]+.3,t[3]-.3),y:p.y,yaw:-PI/2,head:p.y+.78,exit:back(),id:'edge'}
   }
   // A door sill, one looks out. It has to be a door, and open.
   const m=/^([FS])\.\w+\.(door|stable)/.exec(under.id);if(!m||/step/.test(under.id)||!open(under.id))return null
   const h=m[1]==='F'?plan.faggio:plan.sole,o=h?.open[under.id];if(!o)return null
   const pass=under.id.includes('.pass.'),out=(m[1]==='F')===pass?1:-1,[a,,q]=h.box,edge=out>0?q:a
   return {x:edge-out*.20,z:clamp(p.z,o.at-o.size[0]/2+.24,o.at+o.size[0]/2-.24),y:under.y,yaw:out>0?-PI/2:PI/2,head:under.y+.77,exit:back(),id:under.id}
  })
 }
 // The head comes up while the body goes down: one looked at the seat, and what
 // one wants to see is before it.
 let nod=null
 hands?.on?.('sit',to=>{
  nod={t:to.lying?2.6:1.5,to:to.pitch??(to.lying?.46:-.05),k:0};const at=walk.data
  if(to.bed){rustle(1);nod.rustle=.5}else if(to.on||/bench|edge|door/.test(to.id||''))knock('cloth',to.on||/door/.test(to.id)?'wood':'stone',.3,.4,0,1)
 })
 const rustle=v=>{for(let i=0;i<9;i++)breath(1900+3600*random(),(.03+.05*random())*v,.03+.07*random(),i*.11+.08*random(),.8,(random()-.5)*.6)}
 let lain=null
 ticks.push(dt=>{
  if(nod&&dt>0){
   if(!walk.seat)nod=null
   else{const k=1-exp(-2.6*dt),a=(nod.to-walk.data.pitch)*k;walk.aim(0,-a);if(nod.rustle&&(nod.rustle-=dt)<=0){nod.rustle=0;rustle(.7)}if((nod.t-=dt)<0)nod=null}
  }
  if(walk?.seat?.bed)lain=1;else if(lain){lain=null;rustle(.8)}
 })
 // Whoever looks round meanwhile looks where he wants.
 const look=e=>{if(nod&&e.buttons)nod=null};globalThis.addEventListener?.('pointermove',look);undo.push(()=>globalThis.removeEventListener?.('pointermove',look))

 // ── What the light waits for ───────────────────────────────────────
 // The gold light of the first day, until somebody has had the lantern in the
 // hand. The evening, until it burns or one is in the dry. The blue hour, until
 // it burns. Somebody who drinks coffee says so in another part.
 if(able&&journey?.wait){
  const p=lamp.root.position,w=walk.data
  undo.push(journey.wait('gold.lantern',()=>(lamp.held||!!store.thing('lantern'))&&toHouses(p.x,p.z)<NEAR),journey.wait('evening.lamp',()=>lamp.lit),journey.wait('evening.in',()=>journey.now.at>=2&&!!w.room),journey.wait('blue.light',()=>lamp.lit))
 }
 return {
  tick(dt){clock+=dt;for(let i=0;i<ticks.length;i++)ticks[i](dt)},
  refresh(deed,next){if(next)plan=next},
  dispose(){for(const f of own){const i=seats.indexOf(f);if(i>=0)seats.splice(i,1)}for(const t of mine){hands.remove(t.id,true);t.root.traverse(o=>o.geometry?.dispose())}for(const f of undo)if(typeof f==='function')f();for(const id of names)game.name?.(id,null);group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.geometry.dispose()});group.removeFromParent()}
 }
}
