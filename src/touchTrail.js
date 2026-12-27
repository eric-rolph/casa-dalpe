import * as T from 'three'
import {turned} from './clasp.js'
import {ground,pastureAt,path,trail} from './landscape.js'
import {landmarks} from './waymarks.js'
import {fungus} from './fungi.js'
import {organ,radial} from './flora.js'
import {V,dice,rock,merge,mesh,stuff,matter,paint,stick,icicle,woodlouse} from './wildModels.js'
import {tone,breath} from './sound.js'
import {knock} from './knock.js'

// Everything of wood and stone beside the path: signs on one good nail,
// cairns, stones with a life beneath them, rails that lift out of their pegs,
// a rotten beech, bark, webs, ice and the boughs that hang in the way.
const {sin,cos,min,max,abs,pow,PI,hypot,floor,random}=Math,TAU=PI*2,{clamp,lerp,smoothstep}=T.MathUtils,UP=V(0,1,0)
const rand=(a,b)=>a+random()*(b-a)
export const slope=(x,z,e=.16)=>V(pastureAt(x-e,z)-pastureAt(x+e,z),2*e,pastureAt(x,z-e)-pastureAt(x,z+e)).normalize()
// A hull with faces that are nearly flat rocks for ever on its neighbour. A
// plain slab inside the stone stacks true, and four or nine stay up in a wind.
export const slab=g=>R=>{const {min:a,max:b}=g.boundingBox,h=(b.y-a.y)*.965;return [R.ColliderDesc.cuboid((b.x-a.x)*.385,h/2,(b.z-a.z)*.385).setTranslation((a.x+b.x)/2,a.y+h/2,(a.z+b.z)/2)]}

export function trailside(wild){
 const {game,s,hands,world,sound,water,scene,carve,lift}=wild,wet=()=>world.sky().rain,snowy=()=>world.sky().snow>.38
 const near=p=>hands.near(p),pan=p=>hands.pan(p)
 const signs=scene.getObjectByName('Sentiero dei Faggi'),[posts,feet,panels]=signs.children
 posts.userData.surface='wood';feet.userData.surface='stone';panels.userData.surface='wood'
 const stir=t=>{hands.physics?.movers.add(t);t.moving=true}

 // ── Signs ──
 // Both boards hang on one nail through the post. They tip when they are
 // knocked, tick against the wood and come to rest a little off level.
 landmarks.forEach(([j,name],k)=>{
  const [xx,zz]=trail[j],prev=trail[j-1],next=trail[j+1],a=Math.atan2(next[0]-prev[0],next[1]-prev[1]),side=[1,1,1,-1,1,-1,1][k]*(j===1?1.56:1.04)
  const x=xx+cos(a)*side,z=zz-sin(a)*side,y=ground(x,z),p=V(x+.0286,y+1.158,z-.0132)
  const root=carve(panels,new T.Box3(V(p.x-.5,p.y-.24,p.z-.5),V(p.x+.5,p.y+.12,p.z+.5)),{name:'Trail sign',pivot:p,scene,world:true})
  const n=V(sin(a),0,cos(a)),along=V(cos(a),0,-sin(a))
  // Snow keeps a narrow ridge on both boards until somebody knocks.
  const r=dice(k+3),cap=[]
  for(const q of [-1,1]){const g=new T.SphereGeometry(1,22,7,0,TAU,0,PI/2),v=g.attributes.position;for(let i=0;i<v.count;i++){const u=v.getX(i);v.setXYZ(i,Math.sign(u)*Math.pow(abs(u),.62)*.292,v.getY(i)*(.024+.007*sin(u*7+k)+.006*sin(u*19)),v.getZ(i)*(.021+.003*sin(u*11+k*2)))}g.rotateY(a);g.translate(n.x*.07*q,.013,n.z*.07*q);g.computeVertexNormals();cap.push(paint(g,0xe6eef5))}
  const ridge=mesh(merge(cap),stuff.snow,'Snow on the sign',false);ridge.userData.trim=true;root.add(ridge)
  const t=hands.hinge('sign '+name,root,{axis:n,min:-.34,max:.34,rest:(r()-.5)*.05,spring:9.2,friction:.07,drag2:.85,mass:.9,bounce:.22,material:'wood',size:.8,cursor:'tap',creak:'wood',creakEvery:.21,soft:.0035,
   sounds:{stop:v=>{knock('wood','iron',.35*v,.3,pan(p),near(p))}},
   tap(hit){const u=clamp(along.dot(hit.point.clone().sub(p))/.28,-1,1);t.v+=(abs(u)<.2?.7*Math.sign(u||1):u*2.1);knock('wood','bone',.5,.7,pan(p),near(p));shed(1);wild.startle?.(p,.7);stir(t);return true},
   grabbed(){wild.startle?.(p,.7)},
   stopped(e,v){shed(min(1,v*.4))}})
  t.pose(t.rest)
  let dry=0,due=rand(2,12)
  const shed=k=>{
   if(ridge.visible){ridge.visible=false;t.clear=s.day;for(let i=-3;i<4;i++)world.emit('snow',{at:p.clone().addScaledVector(along,i*.085).add(V(0,.03,0)),n:5,dir:UP,speed:.4,spread:.7,size:1.3});sound('snow',.35*near(p),{pan:pan(p)})}
   else if(wet()&&dry<=0){dry=.5;for(let i=-3;i<4;i++)world.emit('drop',{at:p.clone().addScaledVector(along,i*.085).add(V(0,-.133,0)),n:max(1,floor(3*k)),dir:V(0,-1,0),speed:.4,spread:.4})}
  }
  t.tick=(dt,now)=>{
   dry-=dt;ridge.visible=snowy()&&t.clear!==s.day
   // Drops gather at the low corner. A gust sets the board ticking.
   if((due-=dt)<0){
    due=rand(2.5,9);const d=game.camera.position.distanceTo(p);if(d>15)return
    if(wet())world.emit('drop',{at:p.clone().addScaledVector(along,(t.value<0?-1:1)*.285).add(V(0,-.133,0)),n:1,speed:0,spread:0})
    const w=world.wind(p);if(w.power>.82&&!t.moving){t.v+=(w.x*along.x+w.z*along.z)*rand(.22,.5);stir(t)}
   }
  }
 })

 // ── Stones about the posts ──
 const seats=landmarks.map(([j],k)=>{const [xx,zz]=trail[j],a=Math.atan2(trail[j+1][0]-trail[j-1][0],trail[j+1][1]-trail[j-1][1]),d=[1,1,1,-1,1,-1,1][k]*(j===1?1.56:1.04);return V(xx+cos(a)*d,0,zz-sin(a)*d)}),given=seats.map(()=>0)
 const roots=[]
 const pickFeet=(box,o,m)=>{const c=box.getCenter(V()),sz=box.getSize(V());if(sz.x>.4)return false;const k=seats.findIndex(q=>hypot(q.x-c.x,q.z-c.z)<.3);if(k<0||given[k]>=2||sz.y<.08)return false;roots.push([k,given[k]++,box.clone().expandByScalar(.002)]);return false}
 try{carve(feet,pickFeet,{scene})}catch{}
 for(const [k,i,b] of roots){
  const c=b.getCenter(V()),root=carve(feet,b,{name:'Foot stone',scene,world:true}),id='foot stone '+(k+1)+'.'+(i+1)
  // Bedded by the post until a hand lifts it. The socket keeps its shape.
  const seat=hands.peg('socket '+(k+1)+'.'+(i+1),root.position.clone(),{r:.1,material:'turf',takes:t=>t.id===id,hung:t=>{t.sx=t.sz=t.svx=t.svz=0}}),t=hands.loose(id,root,{material:'stone',hang:V(0,0,0),sail:0,startPeg:seat,mass:rand(1.6,3),friction:.86,hold:[.2,-.2,-.48],returns:1})
  t.taken=()=>{if(!t.moved){t.moved=true;world.mark('earth',V(c.x,pastureAt(c.x,c.z)+.006,c.z),slope(c.x,c.z,.1),.12,0x211911);world.emit('soil',{at:V(c.x,b.min.y+.06,c.z),n:5,dir:UP,speed:.5,spread:.8});sound('soil',.35);wild.scuttle?.(c,2)}}
 }

 // ── Cairns ──
 const heaps=[[-1.62,23.6,9],[-24.9,21.1,7]],tops=[]
 heaps.forEach(([x0,z0,n],k)=>{
  let x=x0,z=z0,best=-1;for(let a=0;a<TAU;a+=.4)for(const d of [0,.3,.6,.9]){const u=x0+cos(a)*d,v=z0+sin(a)*d,q=path(u,v);if(q<1.05||q>1.7||game.blocked(u,v,.4))continue;const f=slope(u,v,.3).y;if(f>best){best=f;x=u;z=v}}
  const r=dice(k*9+5),base=[],y0=pastureAt(x,z)
  for(let i=0;i<9;i++){const a=i/8*TAU+r(-.2,.2),d=i<8?.25:0,g=rock(i+k*10+20,i<8?[r(.12,.17),r(.06,.09),r(.1,.14)]:[.2,.1,.18],{detail:4,flat:i<8?.72:.92,color:[0x6d6e69,0x7a756a,0x64686a][i%3]});g.rotateY(r(0,6));const X=x+cos(a)*d,Z=z+sin(a)*d;g.translate(X,pastureAt(X,Z)-(i<8?.04:.03),Z);base.push(g)}
  const foot=mesh(merge(base),stuff.ledge,'Cairn stone base');foot.userData.soft=true;scene.add(foot);foot.updateMatrixWorld()
  foot.geometry.computeBoundingBox();let y=y0+.075
  // Measure the top of the footing where the first stone will sit.
  {const p=foot.geometry.attributes.position;y=-99;for(let i=0;i<p.count;i++)if(hypot(p.getX(i)-x,p.getZ(i)-z)<.07)y=max(y,p.getY(i))}
  // A level bed for the first course. The heap below carries it unseen.
  const bed=new T.Group();bed.position.set(x,y,z);bed.name='Cairn bed';scene.add(bed);const down=y
  hands.add({kind:'ground',id:'cairn bed '+(k+1),root:bed,material:'stone',size:.5,shape:R=>[R.ColliderDesc.cylinder(.05,.19).setTranslation(0,-.05,0),R.ColliderDesc.cylinder(.05,.31).setTranslation(0,-.1,0)],tap(hit){knock('stone','bone',.4,.6,pan(hit.point),near(hit.point));return true},dragged:(dx,dy)=>hands.walk.aim(dx*.0044,dy*.0044)})
  for(let i=0;i<n;i++){
   const w=lerp(.17,.062,Math.pow(i/(n-1),.85)),h=lerp(.05,.028,i/(n-1))*r(.8,1.25),g=rock(i*3+k*31+2,[w*r(.92,1.08),h,w*r(.72,.9)],{flat:.66,detail:4,color:[0x74756f,0x7f7a6e,0x666a6b,0x857d6d][(i+k)%4]})
   const root=new T.Group();root.name='Cairn stone';root.add(mesh(g,stuff.stone));root.position.set(x+r(-.012,.012),y,z+r(-.012,.012));root.rotation.y=r(0,6);scene.add(root)
   const t=hands.loose('cairn '+(k+1)+'.'+(i+1),root,{material:'stone',mass:w*w*h*4*2300,friction:1,shape:slab(g),hold:[.19,-.19,-.46],skims:w<.09,returns:1});wild.rime(t,root.children[0],stuff.stone,stuff.stoneSnow)
   y+=g.boundingBox.max.y*.967
  }
  tops.push({x,z,k,n,y0})
 })
 // The highest thing standing on the old footing makes a fine perch.
 const cairnTop=k=>{const o=tops[k];let y=o.y0+.07,on=null;for(let i=1;i<=o.n;i++){const t=hands.get('cairn '+(k+1)+'.'+i);if(!t||t.held)continue;const p=t.root.position;if(hypot(p.x-o.x,p.z-o.z)<.16&&p.y+t.box.max.y>y){y=p.y+t.box.max.y;on=t}}return {x:on?on.root.position.x:o.x,y,z:on?on.root.position.z:o.z,tall:y-o.y0}}

 // ── Boulders with a life beneath ──
 const gneiss=wild.pasture.children.find(o=>o.name==='Lichened gneiss'),m4=new T.Matrix4(),pos=V(),q=new T.Quaternion(),sz=V(),chosen=[]
 for(let i=0;i<gneiss.count;i++){
  gneiss.getMatrixAt(i,m4);m4.decompose(pos,q,sz);const r=max(sz.x,sz.z),d=path(pos.x,pos.z)
  if(r<.2||r>.36||sz.y<.08||d<.95||d>2.3||pos.x<-29||pos.x>9||pos.z<4||water.wetland(pos.x,pos.z)<.5||chosen.some(o=>hypot(o.x-pos.x,o.z-pos.z)<4.6)||chosen.length>6)continue
  chosen.push({i,x:pos.x,z:pos.z,sx:sz.x,sy:sz.y,sz:sz.z,d})
 }
 chosen.forEach((o,k)=>{
  gneiss.setMatrixAt(o.i,m4.makeScale(1e-4,1e-4,1e-4).setPosition(o.x,-40,o.z));gneiss.instanceMatrix.needsUpdate=true
  const r=dice(k+41),R=max(o.sx,o.sz),g=rock(k+60,[R,max(o.sy,R*.5),R*.86],{detail:6,flat:.8,color:[0x6c6e68,0x74706a,0x636863][k%3],planes:11})
  const h=g.boundingBox.max.y,y=pastureAt(o.x,o.z)
  // Moss from the turf up, on the side the sun does not reach.
  {const p=g.attributes.position,c=g.attributes.color,n=g.attributes.normal,green=new T.Color(0x55662a);for(let i=0;i<p.count;i++){const u=smoothstep(.5*n.getY(i)-.6*n.getZ(i)/(1)+.35*sin(p.getX(i)*17+k)+.25*sin(p.getZ(i)*29),.25,.95)*.8;c.setXYZ(i,lerp(c.getX(i),green.r,u),lerp(c.getY(i),green.g,u),lerp(c.getZ(i),green.b,u))}}
  // Hinge on the far edge, so the near side comes up toward the walker.
  let bx=0,bz=0,bd=99;for(let a=0;a<TAU;a+=.2){const d=path(o.x+cos(a)*.5,o.z+sin(a)*.5);if(d<bd){bd=d;bx=cos(a);bz=sin(a)}}
  const lie=new T.Quaternion().setFromUnitVectors(UP,slope(o.x,o.z,.22));g.applyQuaternion(lie);const back=pastureAt(o.x-bx*R*.74,o.z-bz*R*.74),pivot=V(o.x-bx*R*.74,back-.02,o.z-bz*R*.74);g.translate(bx*R*.74,y-back-h*.3+.02,bz*R*.74)
  const root=new T.Group();root.name='Tilting stone';root.add(mesh(g,stuff.ledge));root.position.copy(pivot);scene.add(root)
  // The bed it leaves: black soil, blanched grass, white roots, ant runs.
  const bed=new T.Group();bed.position.set(o.x,y,o.z);bed.visible=false;scene.add(bed);bed.userData.soft=true
  const xyz=[],rgb=[],idx=[],n=26,rings=7,dark=new T.Color()
  for(let i=0;i<=rings;i++)for(let j=0;j<n;j++){const a=j/n*TAU,f=i/rings,e=R*(.94+.09*sin(3*a+k)+.06*sin(7*a))*f*1.06,X=cos(a)*e,Z=sin(a)*e,runs=sin(X*61+3*sin(Z*37+k))*sin(Z*53+2*sin(X*41))>.62?.5:1;xyz.push(X,pastureAt(o.x+X,o.z+Z)-y+.007+(f<.9?r(0,.006):0),Z);dark.set(f>.62?0x3d2c1b:0x4a3521).multiplyScalar(r(.72,1.22)*runs*lerp(1,.62,smoothstep(f,.45,.85)));rgb.push(dark.r,dark.g,dark.b,1-smoothstep(f,.74,1));if(i){const p0=(i-1)*n+j,q0=(i-1)*n+(j+1)%n;idx.push(p0,q0,p0+n,q0,q0+n,p0+n)}}
  const dirt=new T.BufferGeometry();dirt.setAttribute('position',new T.Float32BufferAttribute(xyz,3));dirt.setAttribute('color',new T.Float32BufferAttribute(rgb,4));dirt.setIndex(idx);dirt.computeVertexNormals()
  const soil=mesh(dirt,damp,'Damp earth contact',false);soil.renderOrder=1;bed.add(soil)
  const pale=organ(r);for(let i=0;i<30;i++){const a=r(0,TAU),e=R*Math.sqrt(r())*.86,X=cos(a)*e,Z=sin(a)*e,b=[X,pastureAt(o.x+X,o.z+Z)-y+.011,Z];if(i<21)pale.leaf(b,r(0,TAU),r(.05,.11),.0024,.006,[0xd9d38f,0xcfc77e,0xe3dfb0][i%3],'needle',.12);else{const d=r(0,TAU);let w=b;for(let j=0;j<4;j++){const v=[w[0]+cos(d+sin(j+i))*.022,b[1]+.002,w[2]+sin(d+sin(j+i))*.022];pale.rod(w,v,.0007,0xe9e2d0,.0006,3);w=v}}}
  bed.add(mesh(pale.geometry(),stuff.leaf,'Blanched grass',false))
  // An earthworm, gone into its hole a moment later.
  const worm=worms(k);bed.add(worm);{const X=r(-.4,.4)*R,Z=r(-.4,.4)*R;worm.position.set(X,pastureAt(o.x+X,o.z+Z)-y+.012,Z)}
  let opened=false,away=0
  let t=null;t=hands.hinge('boulder '+(k+1),root,{axis:V(bz,0,-bx).negate(),min:0,max:1.12,start:0,rest:0,spring:7,friction:.5,drag2:.35,bounce:.06,mass:3.2,material:'stone',against:'turf',size:.9,cursor:'push',creak:'stone',creakEvery:.13,big:false,
   sounds:{start:()=>sound('soil',.4*near(pivot),{pan:pan(pivot)}),stop:v=>{if(t.value>.5)return knock('stone','turf',.3,.8,pan(pivot),near(pivot));sound('stone',.62*min(1,v+.25)*near(pivot),{pan:pan(pivot),weight:.8});sound('soil',.4*v*near(pivot));world.emit(snowy()?'snow':'soil',{at:V(o.x+bx*R*.7,y+.02,o.z+bz*R*.7),n:12,dir:UP,speed:.8,spread:1.1});wild.startle?.(pivot,.8)}},
   changed(v,quiet){
    bed.visible=v>.015;if(!t)return
    t.spring=v>1.06&&!hands.grip?.dragging?0:7;t.rest=v>.72?1.12:0 // past its balance it leans the other way
    if(quiet)return
    if(v>.3&&!opened){opened=true;away=0;wild.scuttle?.(V(o.x,0,o.z),6,R*.7);wild.lure?.('soil',V(o.x+bx*R*1.42,y,o.z+bz*R*1.42),1);wild.salamander?.(k,V(o.x,y,o.z))}
    if(v<.05)opened=false
   },
   tap(){t.goal=t.value>.56?t.min:t.max;t.sounds.start();stir(t);return true}})
  t.tick=dt=>{if(!bed.visible)return;if(opened)away+=dt;worm.scale.setScalar(1);worm.userData.set(clamp(1-(away-.9)/2.6,0,1),away);worm.visible=away<3.5}
  o.t=t;o.R=R;o.y=y;wild.clear(o.x,o.z,R*1.02)
 })

 // ── Fence rails ──
 // Split larch lies in pairs of pegs along the north and east of the yard.
 const bays=[]
 const split=/Split rails/i
 const bay=(name,box,along)=>{try{const root=lift(box,{name,only:split,most:9e5});bays.push([name,root,along])}catch(e){}}
 for(const k of [0,1])for(const [h,a,b] of [['upper',.79,1.01],['lower',.34,.56]])bay('rail '+(k+1)+' '+h,[.1+2.143*k,a,-9.7,2.62+2.143*k,b,-9.44],'x')
 for(const [name,root,along] of bays){
  const b=new T.Box3().setFromObject(root),len=max(b.max.x-b.min.x,b.max.z-b.min.z);if(len<1.4){continue}
  const slot=hands.peg('notch '+name,root.position.clone(),{r:.55,material:'wood',takes:t=>t.railing})
  slot.hung=t=>{t.sx=t.sz=t.svx=t.svz=0;for(const e of [-.9,.9])setTimeout(()=>knock('wood','wood',.42,1,pan(slot.at),near(slot.at)),e>0?70:0);if(snowy())world.emit('snow',{at:slot.at,n:14,dir:UP,speed:.5,spread:.8,box:V(1,.05,.05)})}
  const t=hands.loose(name,root,{material:'wood',mass:5.5,hang:V(0,0,0),sail:0,startPeg:slot,railing:true,hold:[.0,-.42,-.74],returns:1})
  t.tick=()=>{if(t.peg){t.sx=t.sz=t.svx=t.svz=0}}
  t.taken=()=>{knock('wood','wood',.4,1,pan(slot.at),near(slot.at));wild.startle?.(root.position,.8);if(snowy())world.emit('snow',{at:root.position,n:20,dir:UP,speed:.5,spread:.7,box:V(1,.05,.05)});else if(wet())world.emit('drop',{at:root.position,n:14,box:V(1,.02,.02),speed:.2})}
 }

 // ── Trunks ──
 const boles=wild.trees.filter(t=>path(t.x,t.z)<6.7),knocks=[]
 // Three of them have a loose plate. It sits proud of the skin, so leave it room.
 const scaly=boles.filter(t=>t.conifer&&t.r>.1).slice(0,3);scaly.forEach((t,k)=>t.plate=[1.12,.95,1.24][k])
 boles.forEach(({x,z,r,y,kind,plate,skin},k)=>{
  const beech=kind==='beech',root=new T.Group();root.name='Trunk to knock';root.position.set(x,y,z);scene.add(root)
  // The drawn trunk leans and flares. Feel for its real skin on the first knock.
  const t=hands.press('trunk '+(k+1),root,{material:beech?'wood':'bark',size:.5,reach:2.2,cursor:'tap',sign:'strike',shape:R=>(plate?[[.3,plate-.23],[plate+.23,2.05]]:[[.6,2]]).map(([a,b])=>R.ColliderDesc.cylinder((b-a)/2,max(r*1.06,skin||0)).setTranslation(0,(a+b)/2,0)),
   act(hit){
    const p=hit.point,v=beech?.62:.5;knock('wood','bone',v,1.1,pan(p),near(p));tone(beech?172:131,.07*near(p),.16,.004,beech?166:124,pan(p));t.down=0
    wild.shake?.(p,.75);wild.startle?.(p,1);crown(x,y,z,r,beech)
    knocks.push(hands.time);while(knocks.length>3)knocks.shift()
    // A great spotted woodpecker will answer three clean raps, late winter to early summer.
    const now=world.sky();if(knocks.length===3&&hands.time-knocks[0]<2.6&&!now.night&&!now.rain&&now.season>.7*1&&now.season<2.9){knocks.length=0;const side=rand(-.7,.7),d=rand(1100,2100);for(let i=0;i<15;i++)setTimeout(()=>knock('wood','bone',.13*(1-i/19),1.3,side,.8),d+i*(46-i*.9))}
   }})
 })
 function crown(x,y,z,r,beech){
  const sky=world.sky(),n=5
  for(let i=0;i<n;i++){const a=rand(0,TAU),d=rand(.35,1.5),p=V(x+cos(a)*d,y+rand(2.6,3.6),z+sin(a)*d)
   if(sky.snow>.38)world.emit('snow',{at:p,n:9,dir:V(0,-1,0),speed:.3,spread:.6,size:1.7,box:V(.18,.1,.18)})
   else if(sky.rain)world.emit('drop',{at:p,n:8,box:V(.3,.2,.3),speed:.1})
   else if(beech&&sky.index===0)wild.fling?.(p,3,V(0,.1,0),.4)
   else if(!beech)world.emit('leaf',{at:p,n:4,color:0x6d5a35,size:.32,speed:.1,box:V(.3,.2,.3)})}
  if(sky.snow>.38)sound('snow',.4)
 }

 // ── Loose bark ──
 // The beetles have been here. Plates come away and show their galleries.
 const print=galleries()
 const forest=scene.getObjectByName('Larches · Beech · Split rails'),rind=(x,z,y)=>{const p=forest.geometry.attributes.position.array,c=forest.geometry.attributes.color.array,o=[0,0,0];let n=0;for(let i=0;i<p.length;i+=3)if(abs(p[i]-x)<.45&&abs(p[i+2]-z)<.45&&abs(p[i+1]-y)<3){o[0]+=c[i];o[1]+=c[i+1];o[2]+=c[i+2];n++}return n?o.map(v=>v/n):[1,1,1]}
 scaly.forEach((o,k)=>{
  const h0=o.plate,{y}=o,lean=(h0-1.3)/o.h,x=o.x+(o.x-o.x0)*lean,z=o.z+(o.z-o.z0)*lean,r=o.r*1.03;let best=9,a0=0;for(let a=0;a<TAU;a+=.3){const d=path(x+cos(a)*1,z+sin(a)*1);if(d<best){best=d;a0=a}}a0+=k?-.6:.6
  // A torn flake, not a tile: ragged ends, one side already lifting.
  const skin=(grow,off,curl)=>{const g=new T.PlaneGeometry(2,2,16,18),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),W=.098*(.86+.1*sin(v*5+k*2)+.07*sin(v*13+k)+.035*sin(v*31))*pow(1.0001-pow(abs(v),4)*.72,.5)*grow,Y=v*.21*(.84+.12*sin(u*5+k*3)+.07*sin(u*14+k)+.04*sin(u*33))*grow+.012*(grow-1),a=u*W/r,R=r+off+curl*(pow4(max(0,u+.12))+.55*pow4(max(0,-v)));p.setXYZ(i,cos(a)*R,Y,sin(a)*R);uv.setXY(i,(a+a0)/TAU+.5,(Y+h0)/(.7+r*3))}g.computeVertexNormals();return g}
  const wound=mesh(skin(1.13,.004,0),new T.MeshStandardMaterial({map:print,transparent:true,roughness:.9,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}),'Galleries under the bark contact',false);wound.position.set(x,y+h0,z);wound.rotation.y=-a0;wound.userData.soft=true;scene.add(wound)
  {const p=wound.geometry.attributes.uv,g=new T.PlaneGeometry(2,2,16,18);p.array.set(g.attributes.uv.array)}
  const outer=skin(1,.017,.02),inner=skin(1,.009,.018),ip=outer.index.array;for(let i=0;i<ip.length;i+=3){const v=ip[i];ip[i]=ip[i+1];ip[i+1]=v}outer.computeVertexNormals()
  // Close the rim between the outer scales and the pale inside.
  const rim=[],n1=17,rows=19,push=(a,b)=>{const P=outer.attributes.position,Q=inner.attributes.position,f=(q,i)=>[q.getX(i),q.getY(i),q.getZ(i)];rim.push(...f(P,a),...f(P,b),...f(Q,a),...f(Q,a),...f(P,b),...f(Q,b))}
  for(let i=0;i<16;i++){push(i+1,i);push((rows-1)*n1+i,(rows-1)*n1+i+1)}for(let j=0;j<18;j++){push(j*n1,(j+1)*n1);push((j+1)*n1+16,j*n1+16)}
  const edge=new T.BufferGeometry();edge.setAttribute('position',new T.Float32BufferAttribute(rim,3));edge.computeVertexNormals()
  // Its outside wears the bark of the very tree it grew on.
  const [hr,hg,hb]=rind(x,z,y+h0);paint(outer,0xffffff,(c,X,Y,Z)=>c.setRGB(hr,hg,hb).multiplyScalar(.98+.1*sin(Y*47+k)))
  {const q=outer.attributes.position,s=1/(TAU*o.r),g=new Float32Array(q.count*3);for(let i=0;i<q.count;i++)g.set([-q.getZ(i)*s+.3*k,q.getY(i)*s+.4,o.kind==='larch'?0:1],3*i);outer.setAttribute('grain',new T.BufferAttribute(g,3))}
  paint(inner,0xa67d50,(c,X,Y,Z)=>c.multiplyScalar(.8+.25*sin(Y*160+sin(Z*90))));paint(edge,0x6a4a30)
  const g=merge([inner,edge]);g.translate(-r-.012,0,0);outer.translate(-r-.012,0,0)
  const root=new T.Group();root.name='Loose bark';root.add(mesh(g,bark2),mesh(outer,forest.material));root.position.set(x+cos(a0)*(r+.012),y+h0,z+sin(a0)*(r+.012));root.rotation.y=-a0;scene.add(root)
  const seat=hands.peg('bark '+(k+1),root.position.clone(),{yaw:-a0,r:.3,material:'bark',takes:t=>t.id==='bark plate '+(k+1),hung:t=>{t.sx=t.sz=t.svx=t.svz=0}})
  const t=hands.loose('bark plate '+(k+1),root,{material:'bark',mass:.22,shape:'box',hang:V(0,0,0),sail:0,startPeg:seat,hold:[.16,-.2,-.44],upright:new T.Quaternion().setFromEuler(new T.Euler(0,0,PI/2)),returns:3})
  t.taken=()=>{if(t.root.position.distanceTo(t.home.p)<.14){sound('strain',.3*near(root.position),{pan:pan(root.position)});breath(1700,.14,.2,0,.8,pan(root.position));world.emit('chip',{at:root.position,n:9,color:0x6b4c30,speed:.5,spread:1});wild.scuttle?.(V(x+cos(a0)*(r+.1),0,z+sin(a0)*(r+.1)),2)}}
 })

 // ── A rotten beech ──
 const LX=-9.3,LZ=28.35,log={x:LX,z:LZ}
 {let b=9;for(let u=-1.4;u<1.4;u+=.2)for(let v=-1.4;v<1.4;v+=.2){const q=path(LX+u,LZ+v),d=abs(q-1.75);if(d<b&&!game.blocked(LX+u,LZ+v,.9)&&!wild.crowds(LX+u,LZ+v,.75)){b=d;log.x=LX+u;log.z=LZ+v}}}
 let ang=0;{let b=9;for(let a=0;a<PI;a+=.1){const d=abs(path(log.x+cos(a),log.z+sin(a))-path(log.x-cos(a),log.z-sin(a)))+abs(ground(log.x+cos(a),log.z+sin(a))-ground(log.x-cos(a),log.z-sin(a)))*2;if(d<b){b=d;ang=a}}}
 const L=.98,rad=.185,yA=pastureAt(log.x-cos(ang)*L,log.z-sin(ang)*L),yB=pastureAt(log.x+cos(ang)*L,log.z+sin(ang)*L),mid=(yA+yB)/2,tilt=Math.atan2(yB-yA,2*L)
 const trunk=new T.Group();trunk.name='Fallen beech trunk';trunk.position.set(log.x,mid+rad*.4,log.z);trunk.rotation.set(0,-ang,tilt,'YZX');scene.add(trunk)
 {
  const r=dice(91),A=30,N=36,xyz=[],rgb=[],idx=[],c=new T.Color(),moss=new T.Color(0x5f7029),punk=new T.Color(0x6e3b1f)
  const R0=(a,u)=>rad*(1+.05*sin(3*a+u*2)+.035*sin(7*a+u*5)+.02*sin(13*a-u*9)+.09*smoothstep(u,.6,1)*cos(a-1))*(1-.12*u)
  const bite=(a,u)=>{let d=0;for(const [ba,bu,w] of rot)d=max(d,1-hypot((a-ba)*rad,(u-bu)*L)/w);return max(0,d)}
  for(let i=0;i<=N;i++)for(let j=0;j<=A;j++){
   const u=i/N*2-1,a=j/A*TAU,b=bite(a,u),k=R0(a,u)-min(.075,b*.16)*(.75+.25*sin(a*31+u*47)),end=.06*sin(a*5+i)+.05*sin(a*11),X=u*L+(i===0?-end:i===N?end:0)*.7
   xyz.push(X,cos(a)*k,sin(a)*k)
   const top=smoothstep(cos(a)+.3*sin(u*9+a*2)+.2*sin(a*17+u*31),.35,.95)*(b>.05?0:1);c.set(0x5c5145).multiplyScalar(r(.78,1.16));c.lerp(moss,top*.92);if(b>0)c.lerp(punk,smoothstep(b,.02,.16)).multiplyScalar(r(.8,1.2));rgb.push(c.r,c.g,c.b)
   if(i&&j){const p=(i-1)*(A+1)+j-1;idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1)}
  }
  // Hollow ends, soft and dark inside.
  for(const e of [-1,1]){const row=e<0?0:N*(A+1),q0=xyz.length/3;for(let d=0;d<4;d++)for(let j=0;j<=A;j++){const f=[.86,.66,.6,.4][d],p=(row+j)*3,X=xyz[p]-e*[0.004,.02,.12,.3][d];xyz.push(X+(d===1?.01*sin(j*3):0),xyz[p+1]*f,xyz[p+2]*f);c.set([0x9b7a50,0x7d552f,0x38220f,0x120b06][d]).multiplyScalar(r(.8,1.15));rgb.push(c.r,c.g,c.b);if(j){const a0=d?q0+(d-1)*(A+1)+j-1:row+j-1,b0=q0+d*(A+1)+j-1;e<0?idx.push(a0,b0,a0+1,a0+1,b0,b0+1):idx.push(a0,a0+1,b0,a0+1,b0+1,b0)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals()
  const body=mesh(g,stuff.trunk,'Fallen beech trunk');body.userData.surface='wood';trunk.add(body)
  // Oyster shelves, a cushion of moss sporophytes and one small spruce that means to stay.
  for(const [u,a,k] of [[-.42,1.28,0],[-.33,1.05,1],[-.5,1.0,2],[.46,-1.1,3]]){const f=fungus('Oyster mushrooms',k).children[0];f.position.set(u*L,cos(a)*rad*.95,sin(a)*rad*.95);f.rotation.y=a>0?0:PI;f.scale.setScalar(.8);f.userData.soft=true;trunk.add(f)}
  const o=organ(r);for(let i=0;i<60;i++){const u=r(-.9,.9),a=r(-.6,.6),b=[u*L,cos(a)*R0(a,u),sin(a)*R0(a,u)],t=[b[0]+r(-.006,.006),b[1]+r(.012,.024),b[2]+r(-.006,.006)];o.rod(b,t,.00035,0x9a7a3b,.0003,3);o.bulb(t,.0011,.0019,0x8a5a2a,5,3)}
  const s0=[.2*L,R0(.1,.2)*.98,.02];o.rod(s0,[s0[0]+.006,s0[1]+.115,s0[2]],.0022,0x6d5232,.0009,6);for(let i=0;i<46;i++){const t=.12+.88*i/46,a=i*2.4;o.leaf([s0[0]+.006*t,s0[1]+.115*t,s0[2]],a,.03*(1.25-t),.0009,.006+.012*t,0x47682f,'needle',.1)}
  trunk.add(mesh(o.geometry(),stuff.leaf,'Seedling and moss leaflet',false))
 }
 trunk.updateMatrixWorld(true);game.block(log.x-.5*abs(cos(ang))-.15,log.z-.5*abs(sin(ang))-.15,log.x+.5*abs(cos(ang))+.15,log.z+.5*abs(sin(ang))+.15)
 // Red-brown cubes lie loose in the bites. They go to dust between the fingers.
 rot.forEach(([a,u,w],k)=>{
  const g=rock(k+130,[.05,.032,.036],{detail:3,planes:7,lichen:false,color:0x7a4324});g.computeBoundingBox()
  const root=new T.Group();root.name='Rotten wood';root.add(mesh(g,punky));root.position.copy(trunk.localToWorld(V(u*L,cos(a)*(rad-.045),sin(a)*(rad-.045))));root.quaternion.setFromEuler(new T.Euler(a,ang,k));scene.add(root)
  const seat=hands.peg('rot '+(k+1),root.position.clone(),{r:.06,takes:t=>t.id==='rotten wood '+(k+1),hung:t=>{t.sx=t.sz=t.svx=t.svz=0}})
  const t=hands.loose('rotten wood '+(k+1),root,{material:'bark',hang:V(0,0,0),hangTurn:root.quaternion.clone(),sail:0,startPeg:seat,mass:.06,returns:2,sign:'fold',hold:[.15,-.15,-.36]})
  t.taken=()=>{if(t.root.position.distanceTo(t.home.p)<.08){world.emit('chip',{at:root.position,n:10,color:0x7a4324,speed:.4,spread:1});breath(900,.16,.16,0,.8,pan(root.position));wild.scuttle?.(root.position,2)}}
  t.crumbs=0;t.use=()=>{t.crumbs++;root.children[0].scale.setScalar(1-.22*t.crumbs);world.emit('chip',{at:root.position,n:12,color:[0x7a4324,0x5c301a,0x96582f][t.crumbs%3],dir:V(0,-1,0),speed:.2,spread:.6,size:.8});breath(rand(700,1500),.13,.18,0,.7);world.emit('dust',{at:root.position,n:2,color:0x8a5a3a,speed:.1});if(t.crumbs>3)hands.vanish(t)}
  t.fresh=()=>{t.crumbs=0;root.children[0].scale.setScalar(1)}
 })
 // Dry enough to sit on, facing the path.
 {const p=[0,1].map(i=>{const e=i?1:-1;return {x:log.x-sin(ang)*e*.6,z:log.z+cos(ang)*e*.6}}).sort((a,b)=>path(a.x,a.z)-path(b.x,b.z))[0],yaw=Math.atan2(log.x-p.x,log.z-p.z)
  const seat=new T.Group();seat.name='Seat on the beech';seat.position.copy(trunk.localToWorld(V(-.62*L*0,rad,0)));scene.add(seat)
  const t=hands.press('fallen beech',seat,{material:'wood',size:.6,cursor:'open',sign:()=>wet()?null:'sit',shape:R=>[R.ColliderDesc.cylinder(L*.8,rad*1.0).setRotation(new T.Quaternion().setFromUnitVectors(UP,V(cos(ang)*cos(tilt),sin(tilt),sin(ang)*cos(tilt)))).setTranslation(0,-rad*.98,0)],
   tap(hit){if(!wet()&&!hands.held)return false;const q=hit.point;knock('wood','cloth',.5,1.3,pan(q),near(q));tone(98,.09*near(q),.2,0,92,pan(q));if(random()<.4)wild.scuttle?.(q,1);wild.startle?.(q,.6);return true},
   act(){if(wet())return t.tap({point:seat.position});hands.sit({x:log.x,z:log.z,eye:mid+rad*1.6-ground(log.x,log.z)+.74,yaw,exit:[p.x,p.z]})}})}

 // ── Webs ──
 // Strung where flies go through: the cleft of the split rock, a rail corner,
 // the crook of the beech. Dew in the morning, rime in the frost.
 const webs=[]
 const cleft=signs.children[1]&&V(-17.18,ground(-17.19,33.15)+.855,33.455)
 const spots=[[cleft,.06,.165,0],[V(2.225,.775,-9.572),0,.15,1],[trunk.localToWorld(V(L*.98,.02,.0)),ang+PI/2,.13,2]]
 spots.forEach(([p,yaw,size,k])=>{if(p)webs.push(web(p,yaw,size,k))})
 function web(p,yaw,size,k){
  const r=dice(k+7),spokes=19,turns=15,xyz=[],idx=[],beads=[],ends=Array.from({length:spokes},(_,i)=>{const a=(i+r(-.25,.25))/spokes*TAU;return [a,size*(1+.22*sin(a*2+k)+r(-.05,.08))]}),run=[]
  const pt=(i,t)=>{const [a,e]=ends[i%spokes];return V(cos(a)*e*t,sin(a)*e*t-.012*t*(1-t)*2,.004*sin(i*2.1+t*3))}
  const strand=(A,B,w)=>{const d=B.clone().sub(A).normalize(),q=xyz.length/3;for(const v of [A,B])for(const e of [-1,1]){xyz.push(v.x,v.y,v.z);run.push(d.x,d.y,d.z,e*w)}idx.push(q,q+1,q+2,q+1,q+3,q+2)}
  for(let i=0;i<spokes;i++)strand(V(0,0,0),pt(i,1.12),.00042)
  for(let j=2;j<turns;j++)for(let i=0;i<spokes;i++){const t=.1+.86*(j+i/spokes)/turns,A=pt(i,t),B=pt(i+1,t+.86/spokes/turns),M=A.clone().lerp(B,.5);M.y-=.004*t;strand(A,M,.0003);strand(M,B,.0003);for(const f of [.12,.38,.62,.88])if(r()<.62)beads.push(...(f<.5?A.clone().lerp(M,f*2):M.clone().lerp(B,f*2-1)).toArray())}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('run',new T.Float32BufferAttribute(run,4));g.setIndex(idx)
  const u={tall:{value:720},poke:{value:new T.Vector4(0,0,0,0)},clock:{value:0},light:{value:1}}
  const shaky='uniform vec4 poke;uniform float clock;vec3 shiver(vec3 p){float e=1.-min(1.,length(p.xy)*'+(1/size/1.2).toFixed(2)+');float d=distance(p.xy,poke.xy);p.z+=e*(poke.z*.02*sin(clock*34.-d*30.)*exp(-d*5.)+.0035*sin(clock*1.7+p.x*9.));return p;}\n'
  const thread=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,// A thread is thinner than a pixel. It is drawn a pixel wide and so much
   // fainter instead, or it would break into dots.
   vertexShader:shaky+`attribute vec4 run;uniform float tall;varying float far,side,thin;void main(){vec4 p=modelViewMatrix*vec4(shiver(position),1.);far=-p.z;
    vec3 across=cross(mat3(modelViewMatrix)*run.xyz,p.xyz);float own=abs(run.w),wide=max(own*1.6,1.25*far/(projectionMatrix[1][1]*tall));
    side=sign(run.w);thin=own*1.6/wide;p.xyz+=normalize(across)*side*wide;gl_Position=projectionMatrix*p;}`,
   fragmentShader:'uniform float light;varying float far,side,thin;void main(){float a=.62*sqrt(thin)*(1.-smoothstep(.25,1.,abs(side)))*(1.-smoothstep(1.4,6.,far));if(a<.006)discard;gl_FragColor=vec4(vec3(.86,.89,.92)*light,a);}'}))
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(beads,3))
  const dew=new T.Points(bg,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:shaky+'varying float far,thin;void main(){vec4 p=modelViewMatrix*vec4(shiver(position),1.);far=-p.z;gl_Position=projectionMatrix*p;float s=(2.6+2.2*fract(position.x*917.+position.y*371.))/far;thin=min(1.,s/1.6);gl_PointSize=clamp(s,1.6,8.);}',fragmentShader:'uniform float light;varying float far,thin;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float lit=smoothstep(.5,.1,length(q-vec2(-.13,-.16)))+.8*smoothstep(.22,.0,length(q-vec2(.12,.15)));gl_FragColor=vec4(vec3(.5,.56,.6)*light*(.3+lit*.85),(1.-smoothstep(3.,8.,far))*.86*thin*thin);}'}))
  const root=new T.Group();root.name='Spider web glow';root.add(thread,dew);root.position.copy(p);root.rotation.y=yaw;thread.userData.trim=dew.userData.trim=true;scene.add(root)
  const body=mesh(gardenSpider(),stuff.dry,'Garden spider',false);body.userData.trim=true;root.add(body)
  let torn=false,power=0,hits=0,at=V(),goal=V(),drops=false
  const tear=()=>{torn=true;w.torn=s.day;thread.visible=dew.visible=false;breath(5200,.02,.07,0,1.2,pan(p));for(let i=0;i<8;i++)world.emit('drop',{at:p.clone().add(V(rand(-1,1)*size*.5,rand(-1,1)*size*.5,0)),n:1,speed:.05})}
  const t=hands.press('web '+(k+1),root,{material:'cloth',size:.2,cursor:'tap',reach:2,sign:()=>torn?null:'blow',shape:R=>[R.ColliderDesc.cuboid(size*.8,size*.8,.006)],
   act(hit){if(torn)return;const q=root.worldToLocal(hit.point.clone());u.poke.value.set(q.x,q.y,0,0);power=1;hits++;tone(2300,.006,.05,0,2100,pan(p));goal.set(q.x*.8,q.y*.8,0)
    if(dew.visible&&!drops){drops=true;for(let i=0;i<14;i++)world.emit('drop',{at:p.clone().add(V(rand(-1,1)*size*.7*cos(yaw),rand(-.8,.8)*size*.7,-rand(-1,1)*size*.7*sin(yaw))),n:1,speed:.02,size:.7});t.shaken=s.day}
    if(hits>4)tear()},tick:(dt,now)=>{
    const sky=world.sky(),d=game.camera.position.distanceTo(p),open=sky.index!==2&&(k!==0||sky.index!==1||true)&&w.torn!==s.day
    root.visible=t.shown&&open&&d<9;if(!root.visible)return
    torn=false;thread.visible=true;u.clock.value=now;u.tall.value=game.renderer.domElement.height;power*=Math.exp(-dt*2.6);u.poke.value.z=power+min(.35,world.wind(p).power*.12);u.light.value=sky.night?.16:sky.rain||sky.fog?.72:1
    dew.visible=t.shaken!==s.day&&(sky.fog||sky.rain||sky.index===1||s.hour===0)
    // She feels the thread, runs to it, thinks better of it and goes home.
    body.visible=sky.index!==1&&!sky.night;at.lerp(power>.3?goal:V(0,.004,0),1-Math.exp(-dt*(power>.3?7:1.1)));body.position.copy(at).setZ(.004);body.rotation.z=lerp(body.rotation.z,power>.3?Math.atan2(goal.y-at.y,goal.x-at.x)-PI/2:PI,min(1,dt*6))
    for(const o of hands.physics?.awake||[])if(!o.carried&&o.size>.03&&o.root.position.distanceTo(p)<size*.8){tear();break}
   }})
  const w=t;return t
 }

 // ── Ice ──
 // It hangs from a rail of the fence and under the sill where the brook falls.
 const eaves=[];{const r=dice(17);// Under one of the top rails, where the snow on it has thawed and frozen.
  const wood=scene.getObjectByName('Larches · Beech · Split rails').geometry.attributes.position.array,ends=[-1.976,.403].map(x=>{let y=0,n=0;for(let i=0;i<wood.length;i+=3)if(abs(wood[i]-x)<.012&&abs(wood[i+2]+9.569)<.08&&wood[i+1]>.68&&wood[i+1]<1.12){y+=wood[i+1];n++}return n?y/n:null})
  if(ends.every(y=>y!=null))for(const t of [.2,.27,.31,.55,.74]){const u=t+r(-.02,.02);eaves.push([V(lerp(-1.976,.403,u),lerp(ends[0],ends[1],u)-.05,-9.569+r(-.012,.012)),r(.07,.2)])}
  while(eaves.length<5)eaves.push(null);for(let i=0;i<4;i++)eaves.push([V(-29.62+r(-.03,.03),0,11.36+i*.075),r(.07,.17)])}
 eaves.forEach((e,i)=>{
  if(!e)return
  const [p,len]=e
  const g=icicle(i+1,len,.006+len*.036),root=new T.Group();root.name='Icicle';root.add(mesh(g,stuff.ice));root.position.copy(p);if(i>4)root.position.y=ground(p.x,p.z)+.17;scene.add(root)
  const seat=hands.peg('ice '+(i+1),root.position.clone(),{r:.02,takes:()=>false})
  const t=hands.loose('icicle '+(i+1),root,{material:'glass',hang:V(0,0,0),sail:0,startPeg:seat,mass:.03+len*.25,shape:'box',friction:.12,when:()=>world.sky().index===1&&world.sky().snow>.3,hold:[.15,-.17,-.38],hand:[.19,-.14,-.42],grip:'shaft',gripAt:[0,-.03,0],gripAxis:[0,-1,0],gripTurn:turned([0,-1,0],[-.55,.76,-.35],[0,0,1],[-.4,-.1,.9]),returns:1,sign:'eat'})
  t.sup=0;t.hung=true;t.gripTurn=new T.Quaternion().setFromEuler(new T.Euler(2.5,0,-.5))
  t.taken=()=>{t.safe=hands.time+.7;if(t.root.position.distanceTo(t.home.p)<.05){knock('glass','glass',.34,.1,pan(p),near(root.position));tone(rand(2100,3300),.05,.2,0,rand(1900,2600),pan(p));world.emit('crumb',{at:root.position,n:5,color:0xd6e6ee,size:.7,speed:.3})}}
  t.use=()=>{sound('sip',.2);t.sup++;root.children[0].scale.set(1-.12*t.sup,1-.17*t.sup,1-.12*t.sup);if(t.sup>4)hands.vanish(t)}
  t.fresh=()=>{t.sup=0;root.children[0].scale.setScalar(1)}
  t.knocked=v=>{if(v<2.1||t.gone!=null||t.held||t.safe>hands.time)return;const q=root.position.clone();for(let j=0;j<4;j++)setTimeout(()=>tone(rand(2600,5200),.03*near(q),.12,0,rand(2400,4600),pan(q)),j*rand(12,40));world.emit('crumb',{at:q,n:16,color:0xdcebf3,size:1.5,speed:1.3,spread:1,dir:UP});setTimeout(()=>hands.vanish(t),0)}
  let drip=0;t.tick=dt=>{const h=max(world.heat(root.position),world.inside(root.position)?.25:0);if(h>.1&&(drip-=dt)<0){drip=.7/h;world.emit('drop',{at:root.position.clone().add(V(0,-.05,0)),n:1,speed:0});t.sup+=.12;root.children[0].scale.setScalar(max(.1,1-.16*t.sup));if(t.sup>5)hands.vanish(t)}}
 })

 Object.assign(wild,{chosen,log,trunk,cairnTop,tops,webs,seats})
}
const pow4=x=>x*x*x*x
const rot=[[.9,.12,.13],[-1.25,-.35,.12],[1.15,.62,.14],[-.95,.4,.1]]
const damp=matter({scale:95,grain:.5,bump:.005,rough:.62,wet:.3,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})
const bark2=matter({kind:'scale',scale:75,grain:.42,bump:.004,rough:.94,side:T.DoubleSide})
const punky=matter({kind:'fibre',scale:120,grain:.5,bump:.004,rough:.97})

// Bark beetle work: a mother gallery with her young eating outward from it.
function galleries(){
 const c=document.createElement('canvas');c.width=256;c.height=384;const q=c.getContext('2d'),r=dice(23)
 const grd=q.createLinearGradient(0,0,256,0);grd.addColorStop(0,'#9c7043');grd.addColorStop(.5,'#c79a63');grd.addColorStop(1,'#94683d');q.fillStyle=grd;q.fillRect(0,0,256,384)
 for(let i=0;i<900;i++){q.fillStyle=r()<.5?'#6b43201c':'#f2d7a224';q.fillRect(r(0,256),r(-40,384),r(.6,2.2),r(20,120))}
 q.lineCap='round'
 for(const [x,y0,y1] of [[78,40,196],[176,150,330],[118,240,360]]){
  for(let y=y0;y<y1;y+=7)for(const k of [-1,1]){q.strokeStyle='#4c2c15d0';q.lineWidth=1.4;q.beginPath();let a=x,b=y;q.moveTo(a,b);const n=9+r(0,9)|0;for(let j=0;j<n;j++){a+=k*r(2.4,4.6);b+=(y-(y0+y1)/2)*.018+r(-1.6,1.6);q.lineWidth=1.3+j*.17;q.lineTo(a,b);q.stroke();q.beginPath();q.moveTo(a,b)}q.fillStyle='#3a200e';q.beginPath();q.arc(a,b,2.6,0,7);q.fill()}
  q.strokeStyle='#3b210f';q.lineWidth=6;q.beginPath();q.moveTo(x,y0);q.lineTo(x+r(-4,4),(y0+y1)/2);q.lineTo(x,y1);q.stroke();q.strokeStyle='#e9c78f55';q.lineWidth=1;q.beginPath();q.moveTo(x+4,y0);q.lineTo(x+4,y1);q.stroke()
 }
 // Ragged edge, where sound bark still holds.
 const d=q.getImageData(0,0,256,384);for(let y=0;y<384;y++)for(let x=0;x<256;x++){const e=Math.min(x,255-x,y*.9,(383-y)*.9)+5*Math.sin(y*.11)+4*Math.sin(x*.17+y*.05)+3*Math.sin(y*.41+x*.3);d.data[4*(y*256+x)+3]=Math.max(0,Math.min(255,(e-9)*46))}
 q.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function worms(k){
 const n=26,m=7,g=new T.BufferGeometry(),xyz=new Float32Array((n+1)*m*3),rgb=[],idx=[],c=new T.Color()
 for(let i=0;i<=n;i++)for(let j=0;j<m;j++){const u=i/n,clit=u>.26&&u<.38?1:0;c.set(clit?0xb06f5c:0x9a5a4c).multiplyScalar(.86+.16*(i%2)+.1*cos(j/m*TAU));rgb.push(c.r,c.g,c.b);if(i){const a=(i-1)*m+j,b=(i-1)*m+(j+1)%m;idx.push(a,b,a+m,b,b+m,a+m)}}
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx)
 const o=mesh(g,stuff.skin,'Earthworm',false)
 // out: how much of it is still above ground.
 o.userData.set=(out,t)=>{for(let i=0;i<=n;i++){const u=i/n,s=Math.max(0,u-(1-out)),w=.0026*Math.pow(sin(PI*Math.min(1,.06+u*.9)),.35)*(1+.12*sin(u*24-t*5)),x=s*.11*(1+.08*sin(u*14-t*5)),z=.018*sin(s*9+k+t*.7)*s*4,y=s>0?w:-.01;for(let j=0;j<m;j++){const a=j/m*TAU,q=(i*m+j)*3;xyz[q]=x;xyz[q+1]=y+cos(a)*w;xyz[q+2]=z+sin(a)*w}}g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null}
 o.userData.set(1,0);return o
}
function gardenSpider(){
 const list=[],ball=(x,y,z,a,b,c,col,f)=>{const g=new T.SphereGeometry(1,12,9);g.scale(a,b,c);g.translate(x,y,z);return paint(g,col,f)}
 list.push(ball(0,-.0034,.0012,.0031,.0042,.0028,0x8a5a2c,(c,x,y,z)=>{if(z>.0018&&(abs(x)<.00035||abs(y+.0042)<.00035||abs(y+.0026)<.0003&&abs(x)<.0014))c.set(0xf1e7cf);c.multiplyScalar(.85+.2*sin(x*2600+y*3100))}),ball(0,.0018,.0005,.0015,.0019,.0012,0x5b3a1d))
 for(let i=0;i<4;i++)for(const k of [-1,1]){const a=.95-i*.62,x0=k*.001,y0=.0018,x1=k*(.0042+.0006*(i%2)),y1=y0+Math.sin(a)*.006,x2=k*(.0078-.0012*(i===2?1.4:0)),y2=y0+Math.sin(a)*.0115;for(const [A,B,w] of [[V(x0,y0,.0004),V(x1,y1,.0022),.00034],[V(x1,y1,.0022),V(x2,y2,0),.00022]]){const d=B.clone().sub(A),g=new T.CylinderGeometry(w*.8,w,d.length(),4);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.clone().normalize()));g.translate(...A.clone().lerp(B,.5).toArray());list.push(paint(g,0x7b4f28))}}
 return merge(list)
}
