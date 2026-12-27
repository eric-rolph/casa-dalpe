import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground,pastureAt,path,snowAt,gatheringSites} from './landscape.js'
import {V,dice,merge,finer,seat,mesh,stuff,matter,cone,burr,chestnut,pineCone,pineNut,kernel,apple,stick,plant,clock,snail} from './wildModels.js'
import {tone,breath} from './sound.js'
import {knock} from './knock.js'
import {slope} from './touchTrail.js'

// What the hill gives. Fruit leaves its stalk one at a time, nuts have to be
// opened, cones feel the weather, a stick carries a flame and flowers want water.
const {sin,cos,min,max,abs,PI,hypot,floor,random}=Math,TAU=PI*2,{clamp,lerp,smoothstep}=T.MathUtils,UP=V(0,1,0)
const rand=(a,b)=>a+random()*(b-a)

export function forage(wild){
 const {game,s,hands,world,sound,scene,mem,save}=wild,near=p=>hands.near(p),pan=p=>hands.pan(p)
 const patches=game.props.patches

 // ── Growing on the plant ──
 // Every berry in a cluster is its own small shell. Find them when somebody
 // first comes close, so each can be taken off its stalk.
 const raw=/Blackberr|Lingon|strawberry|Bilberr|Raspberr|currant|Cherr|Gooseberr|Crowberr/i,forBirds=/Elder|Rowan|Sloe|Hawthorn|hips|Juniper|Barberr|buckthorn/i
 const sweet=/apple|plum/i
 function berries(part){
  const g=part.picked.geometry,data=part.picked.userData
  if(data.berries&&data.from===g)return data.berries
  const n=g.attributes.position.count,index=g.index?.array,up=new Uint32Array(n).map((_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  const cell=new Map(),p=g.attributes.position
  for(let i=0;i<n;i++){const k=Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);if(cell.has(k))up[find(i)]=find(cell.get(k));else cell.set(k,i)}
  const count=index?index.length:n;for(let i=0;i<count;i+=3){const [a,b,c]=index?[index[i],index[i+1],index[i+2]]:[i,i+1,i+2];up[find(a)]=find(b);up[find(b)]=find(c)}
  const shells=new Map();for(let i=0;i<n;i++){const r=find(i);shells.has(r)?shells.get(r).push(i):shells.set(r,[i])}
  let list=[...shells.values()].filter(v=>v.length>18).map(v=>{const b=new T.Box3();for(const i of v)b.expandByPoint(tmp.fromBufferAttribute(p,i));const size=b.getSize(V()),slim=size.length()>.11;return {v,b,slim}}).filter(o=>!o.slim)
  // Drupelets of one bramble belong together, so do the seeds on a strawberry.
  for(let changed=true;changed;){changed=false;outer:for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i].b,b=list[j].b,q=a.clone().intersect(b);if(q.isEmpty())continue;const v=q.getSize(tmp),w=b.getSize(tmp2);if(v.x*v.y*v.z<.12*min(w.x*w.y*w.z,a.getSize(tmp3).x*tmp3.y*tmp3.z))continue;list[i].v.push(...list[j].v);a.union(b);list.splice(j,1);changed=true;break outer}}
  data.from=g;data.whole=p.array.slice()
  return data.berries=list.map(o=>({v:o.v,at:o.b.getCenter(V()),r:o.b.getSize(V()).length()*.32,gone:false}))
 }
 const tmp=V(),tmp2=V(),tmp3=V(),ray=new T.Raycaster(),ndc=new T.Vector2()
 function whole(patch){
  for(const part of patch.parts){const d=part.picked.userData;part.picked.visible=true;if(d.berries&&d.berries.some(b=>b.gone)){part.picked.geometry.attributes.position.array.set(d.whole);part.picked.geometry.attributes.position.needsUpdate=true;for(const b of d.berries)b.gone=false}}
 }
 for(const p of patches)p.whole=()=>whole(p)
 // The nearest fruit to the line of sight, if nothing solid is before it.
 wild.fruitAt=(hit,held)=>{
  const e=hands.camera.position;let best=null,score=held?.palm?.12:.05
  for(let i=0;i<14;i++){
   const [x,z]=gatheringSites[i],patch=patches[i];if(hypot(x-e.x,z-e.z)>3.4||!patch.yielding.visible)continue
   // Its own leaves do not stand in the way of a hand.
   const limit=!hit||hypot(hit.point.x-x,hit.point.z-z)<.95&&!hit.mesh?.name?9:hit.distance+.2
   if(!ray.ready){const c=hands.pointer.centre;ndc.set(c?0:hands.pointer.x/innerWidth*2-1,c?0:1-hands.pointer.y/innerHeight*2);ray.setFromCamera(ndc,hands.camera);ray.ready=true}
   const {origin:o,direction:d}=ray.ray
   for(const part of patch.parts){
    if(!part.picked.visible)continue
    const list=patch.kind===3?berries(part):[part.unit??={at:part.grip,r:.05}]
    for(const b of list){if(b.gone)continue;const along=tmp.copy(b.at).sub(o).dot(d);if(along<.2||along>2.35||along>limit)continue;const off=tmp2.copy(o).addScaledVector(d,along).distanceTo(b.at)-b.r;if(off<score){score=off;best={patch,part,unit:b,at:b.at,index:i,name:patch.name,kind:patch.kind,far:along}}}
   }
  }
  ray.ready=false
  if(best&&held&&!(held.palm&&held.name===best.name&&held.pile.length<14))return null
  return best
 }
 const plain=g=>{const o=new T.BufferGeometry();for(const k of ['position','normal','color','uv'])if(g.attributes[k])o.setAttribute(k,g.attributes[k].clone());if(g.index)o.setIndex(g.index.clone());return o.index?o.toNonIndexed():o}
 function shell(part,unit){ // cut one berry out of the cluster
  const g=part.picked.geometry,p=g.attributes.position,mine=new Set(unit.v),out={},names=['position','normal','color','uv'].filter(k=>g.attributes[k]);for(const k of names)out[k]=[]
  const index=g.index?.array,count=index?index.length:p.count
  for(let i=0;i<count;i+=3){const t=index?[index[i],index[i+1],index[i+2]]:[i,i+1,i+2];if(!mine.has(t[0]))continue;for(const v of t)for(const k of names){const a=g.attributes[k];for(let j=0;j<a.itemSize;j++)out[k].push(a.array[v*a.itemSize+j]-(k==='position'?unit.at.getComponent(j):0))}}
  const o=new T.BufferGeometry();for(const k of names)o.setAttribute(k,new T.Float32BufferAttribute(out[k],g.attributes[k].itemSize))
  for(const v of unit.v)p.setXYZ(v,unit.at.x,unit.at.y,unit.at.z)
  p.needsUpdate=true;unit.gone=true;return o
 }
 // Up to fourteen lie in the hollow of the hand.
 const nest=Array.from({length:14},(_,i)=>i<3?[.62,i*TAU/3,0]:i<10?[1.62,(i-3)*TAU/7+.3,.12]:[.75,(i-10)*TAU/4,1.35])
 function heap(t){
  const m=t.root.children[0],r=t.r;m.geometry.dispose()
  m.geometry=mergeGeometries(t.pile.map((g,i)=>{const [d,a,h]=nest[i],o=g.clone();o.rotateY(i*1.7);o.rotateX(.4*sin(i*2.3));return o.translate(cos(a)*d*r*1.15,r+h*r*1.5,sin(a)*d*r*1.15)}))
  m.geometry.computeBoundingSphere()
 }
 wild.pickFruit=f=>{
  const {patch,part,unit,name,kind}=f,p=unit.at.clone(),held=hands.held,mat=part.picked.material
  sound('pluck',kind===0?.18:.26,{pan:pan(p)});wild.startle?.(p,.3)
  if(kind===3){
   const g=shell(part,unit);tone(rand(900,1300),.018*near(p),.05,0,620,pan(p))
   if(wet())world.emit('drop',{at:p,n:3,speed:.3,spread:.6,size:.6})
   if(held?.palm){held.pile.push(g);heap(held);return}
   const root=new T.Group();root.name='Berries in the hand';root.add(mesh(g,mat));root.position.copy(p);scene.add(root)
   const t=hands.spawn(root,{material:'fruit',mass:.02,shape:'box',friction:1.3,hold:[.13,-.17,-.36],small:true,sign:()=>raw.test(name)&&t.pile.length?'eat':null})
   Object.assign(t,{palm:true,name,pile:[g],r:max(.0055,unit.r*.92),fruit:true,wild:name})
   t.box.set(V(-.02,0,-.02),V(.02,.03,.02))
   t.gathers=q=>q.kind==='fruit'?'fold':null
   if(raw.test(name))t.use=()=>{t.pile.pop();breath(rand(1300,2100),.045,.07,0,.9);tone(rand(420,560),.02,.05,.03,300);t.ate=(t.ate||0)+1;if(!t.pile.length)return setTimeout(()=>hands.remove(t.id),0);heap(t)}
   const spill=()=>{const at=t.root.position.clone(),v=t.body.linvel(),list=t.pile.splice(0);for(const [i,b] of list.slice(0,7).entries()){const o=new T.Group();o.name='Berry';o.add(mesh(b.translate(0,t.r,0),mat));o.position.copy(at).add(V(rand(-.02,.02),i*.004,rand(-.02,.02)));scene.add(o);const q=hands.spawn(o,{material:'fruit',shape:'ball',mass:.006,friction:.9,wild:name,fruit:true});q.body.setLinvel({x:v.x+rand(-.5,.5),y:v.y+rand(0,.5),z:v.z+rand(-.5,.5)},true)}setTimeout(()=>hands.remove(t.id),0)}
   t.thrown=spill;t.knocked=v=>{if(v>1.6&&t.pile.length>1)spill()}
   heap(t);hands.take(t);return
  }
  part.picked.visible=false
  let g=plain(part.picked.geometry);if(kind<2)g=finer(g,g.attributes.position.count<1500?2:g.attributes.position.count<7000?1:0);g.translate(-part.grip.x,0,-part.grip.z);g.computeBoundingBox();const low=g.boundingBox.min.y;g.translate(0,-low,0)
  const root=new T.Group();root.name=name;root.add(mesh(g,kind===0?mat.clone():mat));root.position.set(part.grip.x,low,part.grip.z);scene.add(root)
  const t=hands.spawn(root,{material:kind===0?'bread':kind===2?'paper':kind===4?'wood':'fruit',mass:kind===1?.03:.05,shape:kind===1?'ball':undefined,hold:[.17,-.18,-.4],wild:name})
  if(kind===0){
   t.gripTurn=new T.Quaternion().setFromEuler(new T.Euler(-.75,0,.3))
   const q=V(p.x,pastureAt(p.x,p.z)+.006,p.z);world.mark('earth',q,slope(q.x,q.z,.05),.04,0x241a12);world.emit('soil',{at:q,n:4,dir:UP,speed:.4,spread:.7});if(random()<.35)wild.scuttle?.(q,1)
   // Tap the cap for a breath of spores. Held to the fire it turns brown.
   t.sign=()=>t.brown>1?'eat':'blow';t.brown=0
   t.use=()=>{if(t.brown>1){breath(rand(900,1500),.1,.09,0,.8);t.bites=(t.bites||0)+1;root.children[0].scale.multiplyScalar(.78);world.emit('crumb',{at:root.position,n:4,color:0xc79a62,size:.7});if(t.bites>2)setTimeout(()=>hands.remove(t.id),0)}else{world.emit('dust',{at:root.position,n:9,color:0xb79b72,dir:hands.camera.getWorldDirection(V()),speed:.35,spread:.5,size:.8});breath(1200,.05,.3,0,.5)}}
   t.tick=dt=>roast(t,dt,.11,root.children[0])
  }else if(kind===1){t.fruit=true;if(sweet.test(name))world.food(t,{bites:2,flesh:/plum/.test(name)?0xe9b84a:0xf0e6bd,radius:.0095})}
  else if(kind===2){t.sign='fold';t.crushed=0;t.use=(hit)=>{
    const v=hit?.thing?.vessel
    // A sprig in hot or cold water, for the smell of it.
    if(v&&v.level>.1&&v.radius<.12){sound('water',.18);world.emit('steam',{at:hit.thing.root.position.clone().add(V(0,v.rim,0)),n:3,speed:.2});world.add(hit.thing,.001);hands.remove(t.id);steep(hit.thing,g,mat);return}
    if(++t.crushed>3)return void setTimeout(()=>hands.remove(t.id),0);world.emit('leaf',{at:root.position,n:3,color:0x6c8a42,size:.35,speed:.2,spread:.7});breath(rand(2600,3600),.05,.16,0,.9);root.children[0].scale.multiplyScalar(.9)}}
  else nut(t,name)
  hands.take(t)
 }
 function steep(t,g,mat){
  const v=t.vessel;g=g.clone();g.computeBoundingBox();const c=g.boundingBox.getCenter(V()),k=v.radius*1.5/max(.02,g.boundingBox.getSize(V()).length());g.translate(-c.x,-c.y,-c.z);g.scale(k,k,k);g.rotateX(PI/2)
  const m=mesh(g,mat,'Sprig in the cup',false);m.userData.trim=true;t.root.add(m)
  const f=()=>{if(v.level<.08||!m.parent){m.removeFromParent();g.dispose();world.rules.splice(world.rules.indexOf(f),1);return}m.position.set(v.centre[0],lerp(v.floor,v.rim,.06+v.level*.86)-.002,v.centre[1]);m.rotation.y+=v.wave*.01};world.rules.push(f)
 }
 const wet=()=>world.sky().rain
 const warmed=new T.Color()
 function roast(t,dt,rate,m,done){
  const h=world.heat(t.root.position);if(h<.22)return
  if(!t.brown){t.pale=m.material.color.clone()}
  const was=t.brown||0;t.brown=min(1.6,was+dt*rate*h)
  m.material.color.copy(t.pale).lerp(warmed.set(0x8a5a30),smoothstep(t.brown,.15,1.5)*.75)
  if((t.fume=(t.fume||0)-dt)<0){t.fume=rand(.3,.8);world.emit(t.brown>.5?'steam':'dust',{at:t.root.position,n:1,dir:UP,speed:.3,size:.8});breath(rand(3800,6200),.03*near(t.root.position),rand(.05,.16),0,1,pan(t.root.position))}
  if(was<=1&&t.brown>1){knock('wood','bone',.4,.05,pan(t.root.position),near(t.root.position));done?.()}
 }

 // ── Nuts ──
 // A shell gives to a stone, or to a good knock on something hard.
 const firm=hit=>['stone','slate','iron'].includes(hit?.surface)||hit?.mesh?.name==='Brook gravel'
 function nut(t,name){
  t.hard=0;t.sign=(_,hit)=>firm(hit)&&hit.distance<2.2?'strike':null
  t.use=hit=>{if(!firm(hit))return;const p=hit.point;knock('wood','stone',.6,.06,pan(p),near(p));world.emit('chip',{at:p,n:4,color:0x8a5c33,size:.6,speed:.6,spread:1});t.lag?.copy(p);if(++t.hard>1+(t.tough||0))crack(t,p,name)}
  t.knocked=(v,under,other)=>{if((under==='stone'||under==='slate'||under==='gravel')&&v>4.2||other?.mass>.4&&v>1.5&&['stone','iron'].includes(other.material))crack(t,t.root.position.clone(),name)}
 }
 function crack(t,p,name){
  if(t.cracked)return;t.cracked=true
  tone(rand(1500,2100),.09*near(p),.03,0,700,pan(p));knock('wood','bone',.7,.05,pan(p),near(p));world.emit('chip',{at:p,n:10,color:0x8f6238,speed:.8,spread:1,size:.8})
  const chest=/Chestnut/i.test(name),pine=/pine/i.test(name)
  setTimeout(()=>{
   const at=p.clone().add(V(0,.012,0));hands.vanish(t);t.cracked=false;t.hard=0
   if(pine){for(let i=0;i<3;i++){const a=i*2.1+rand(0,1),o=piece(pineNut(i,0xf0dfb4),at.clone().add(V(.018*cos(a),.012+.01*i,.018*sin(a))),'Kernel','bread',{fruit:true});world.food(o,{bites:1,flesh:0xf0dfb4,radius:.003})}return}
   const k=piece(chest?chestnut(4).scale(.85,.85,.85):kernel(2).scale(.62,.62,.62),at.clone().add(V(0,.03,0)),'Kernel','bread',{fruit:true})
   world.food(k,{bites:chest?2:1,flesh:0xf0dfb4,radius:.006})
  },0)
 }
 function piece(g,p,name,material,o={}){
  const root=new T.Group();root.name=name;root.add(mesh(g,name==='Kernel'?stuff.skin:stuff.dry));root.position.copy(p);root.rotation.y=rand(0,6);scene.add(root)
  const t=hands.spawn(root,{material,mass:.008,hold:[.13,-.15,-.34],...o});t.body.setEnabled(true);t.body.setLinvel({x:rand(-.4,.4),y:rand(.4,.9),z:rand(-.4,.4)},true);hands.physics.awake.add(t);return t
 }

 // Places to lie: beside the tread, clear of water, posts and patches.
 function places(seed,n,test,{from=.55,to=1.7,gap=.5,flat=.9}={}){
  const r=dice(seed),out=[];let tries=0
  while(out.length<n&&tries++<4000){
   const x=r(-29,8),z=r(4,33.5),d=path(x,z);if(d<from||d>to||game.blocked(x,z,.14)||wild.water.at(x,z)||wild.water.wetland(x,z)<.2||wild.crowds(x,z,.34)||abs(ground(x,z)-pastureAt(x,z))>.12||!test(x,z))continue
   const e=.12,ny=1/hypot((pastureAt(x+e,z)-pastureAt(x-e,z))/(2*e),1,(pastureAt(x,z+e)-pastureAt(x,z-e))/(2*e));if(ny<flat||out.some(o=>hypot(o[0]-x,o[1]-z)<gap))continue
   out.push([x,z])
  }
  return out
 }
 const treeNear=(k,reach)=>(x,z)=>wild.trees.some(t=>t.conifer===k&&hypot(t.x-x,t.z-z)<reach),above=(x,z)=>wild.trees.filter(t=>t.conifer).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0]
 const lay=(name,g,mat,x,z,{turn=[0,rand(0,6),0],round=false,sink}={})=>{const root=new T.Group();root.name=name;root.add(mesh(g,mat));root.position.set(x,pastureAt(x,z)-(sink||0),z);root.rotation.set(...turn);scene.add(root);return sink===undefined?seat(root,pastureAt,round):root}

 // ── Cones ──
 // The scales close in the wet and open again by the fire.
 places(12,11,treeNear(true,4.3),{from:.35,to:2.6,gap:.55}).forEach(([x,z],i)=>{
  const spruce=above(x,z).kind==='spruce',o=spruce?{length:.115,radius:.021,rows:80,color:0x855a36,tip:0x9a7046}:{length:.032+.004*(i%3),radius:.0122},open=cone(i+5,{...o,open:spruce?.42:.8}),shut=cone(i+5,{...o,open:spruce?.05:.12})
  if(open.attributes.position.count===shut.attributes.position.count){open.morphAttributes.position=[shut.attributes.position];open.morphAttributes.normal=[shut.attributes.normal]}
  open.computeBoundingBox();const b=open.boundingBox,mid=(b.max.x-b.min.x)/2
  open.rotateZ(PI/2);if(open.morphAttributes.position){const q=new T.Matrix4().makeRotationZ(PI/2);open.morphAttributes.position[0].applyMatrix4(q);open.morphAttributes.normal[0].applyMatrix4(q)}
  open.translate(0,mid,0);open.morphAttributes.position?.[0].applyMatrix4(new T.Matrix4().makeTranslation(0,mid,0))
  const root=lay('Fallen cone',open,stuff.dry,x,z),m=root.children[0]
  const t=hands.loose('cone '+(i+1),root,{material:'bark',mass:spruce?.05:.012,friction:.9,hold:[.15,-.16,-.36],returns:1})
  t.wet=world.sky().rain?1:.25;m.morphTargetInfluences&&(m.morphTargetInfluences[0]=t.wet)
  t.tick=dt=>{
   if((t.sense=(t.sense||0)-dt)>0)return;t.sense=.2
   const p=root.position,h=world.heat(p),out=world.sky().rain&&world.exposed(p),want=h>.1?0:out?1:world.inside(p)?.1:.3
   t.wet+=(want-t.wet)*(h>.1?.09*h:.012);if(m.morphTargetInfluences)m.morphTargetInfluences[0]=clamp(t.wet,0,1)
   if(h>.35&&random()<.12){tone(rand(1700,3400),.016*near(p),.02,0,900,pan(p));if(h>.75){t.burn=(t.burn||0)+1;world.emit('spark',{at:p,n:2,dir:UP,speed:.6});if(t.burn>18){world.emit('smoke',{at:p,n:4,dir:UP,speed:.4});hands.vanish(t)}}}
  }
  t.fresh=()=>{t.burn=0;t.wet=.25};wild.rime(t,m,stuff.dry,stuff.drySnow)
 })

 // ── Chestnuts ──
 const fall=()=>world.sky().index===0,[chx,chz]=gatheringSites[9]
 places(31,4,(x,z)=>hypot(x-chx,z-chz)<2.6,{from:.3,gap:.32}).forEach(([x,z],i)=>{
  const g=burr(i+2),root=lay('Chestnut burr',g,stuff.dry,x,z,{round:true})
  const t=hands.loose('burr '+(i+1),root,{material:'wicker',mass:.03,shape:'ball',when:fall,hold:[.15,-.17,-.38],returns:2,sign:'open'})
  const opens=()=>{if(t.split)return;t.split=true;const p=root.position.clone();sound('strain',.12);breath(2100,.12,.12,0,.8);tone(320,.05,.05,0,190)
   setTimeout(()=>{hands.vanish(t);t.split=false
    for(const k of [0,1]){const o=piece(burr(i+2,{half:true}),p.clone().add(V(k?.03:-.03,.01,0)),'Burr half','wicker',{shell:true});o.root.rotation.y=k*PI}
    for(let j=0;j<2+i%2;j++){const c=piece(chestnut(i*3+j),p.clone().add(V(rand(-.02,.02),.04,rand(-.02,.02))),'Chestnut','wood',{chest:true});c.root.children[0].material=stuff.skin.clone();c.sign=()=>c.brown>1?'eat':null
     c.tick=dt=>roast(c,dt,.075,c.root.children[0],()=>{world.emit('steam',{at:c.root.position,n:4,dir:UP,speed:.4});c.body.wakeUp();if(!c.held)c.body.setLinvel({x:rand(-.3,.3),y:.7,z:rand(-.3,.3)},true)})
     c.use=()=>{if(!(c.brown>1))return;breath(1400,.11,.09,0,.8);c.bit=(c.bit||0)+1;c.root.children[0].scale.multiplyScalar(.7);if(c.bit>1)setTimeout(()=>hands.remove(c.id),0)}}
   },0)}
  t.use=opens
  // A boot rolls it open, as everybody does.
  let shy=0;t.tick=dt=>{const w=hands.walk.data;if(!t.held&&(shy-=dt)<0&&hypot(w.x-root.position.x,w.z-root.position.z)<.2&&hypot(w.vx,w.vz)>.4&&abs(root.position.y-ground(w.x,w.z)-snowAt(w.x,w.z))<.12)opens()}
 })

 // ── Stone pine cones ──
 // A nutcracker carried them down from the pines under the ridge. Some it has
 // opened already. The others have to be broken for the seeds.
 places(47,5,(x,z)=>x>-14.5&&x<-10&&z<8.4,{from:.35,to:2.2,gap:.24}).forEach(([x,z],i)=>{
  const shut=i%2===1,whole=()=>pineCone(i+1).rotateZ(PI/2).translate(.032,.0235,0),open=()=>pineCone(i+1,{robbed:true}).rotateZ(PI/2).rotateX(1.9).translate(.032,.0235,0)
  const root=lay('Stone pine cone',shut?whole():open(),stuff.dry,x,z,{round:true}),t=hands.loose('walnut '+(i+1),root,{material:'wood',mass:.03,shape:'ball',when:()=>world.sky().index<2,hold:[.14,-.16,-.35],returns:3})
  nut(t,'Stone pine nuts');t.tough=1
  if(shut){const was=t.use,sign=t.sign;t.peeled=false;t.sign=(a,b)=>t.peeled?sign(a,b):'open';t.use=h=>{if(t.peeled)return was(h);t.peeled=true;root.children[0].geometry=open();sound('strain',.12);breath(1500,.1,.12,0,.7);world.emit('chip',{at:root.position,n:9,color:0x5d4040,speed:.4,spread:1});hands.store(t)};t.keep=()=>t.peeled?1:0;const back=k=>{t.peeled=!!k;root.children[0].geometry=t.peeled?open():whole()};t.restore=back;t.fresh=()=>back(0);if(s.things?.[t.id]?.[7])back(1)}
 })

 // ── Windfalls ──
 // Under the wild apple. The last ones lie there brown until the snow goes.
 const [apx,apz]=gatheringSites[7]
 ;[0,1].forEach(k=>places(61+k,k?2:4,(x,z)=>hypot(x-apx,z-apz)<2.2+.6*k,{from:.3,gap:.3}).forEach(([x,z],i)=>{
  const g=apple(k*9+i+1,k?{radius:.0165,color:0xa3763a,blush:0x7a4526}:{radius:.019,color:0xbdb04a,blush:0xb3502c}),root=lay('Windfall apple',g,stuff.skin,x,z,{round:true,turn:[.2*sin(i*3),i*2,.35]})
  const t=hands.loose((k?'crab apple ':'apple ')+(i+1),root,{material:'fruit',mass:.03,shape:'ball',when:k?()=>world.sky().index<2:fall,hold:[.17,-.18,-.42],returns:1})
  t.fruit=true;world.food(t,{bites:3,flesh:0xf1e8c4,radius:.0085})
  // One of them has already had a visitor.
  if(!k&&i===1){const w=mesh(new T.CircleGeometry(.0026,12),new T.MeshStandardMaterial({color:0x2b1a0e,roughness:1}),'Wormhole contact',false);w.position.set(.0138,.0208,.0064);w.lookAt(w.position.clone().add(V(.8,.12,.42)));w.position.addScaledVector(V(.8,.12,.42).normalize(),.0012);w.userData.trim=true;root.add(w)}
 }))

 // ── Sticks ──
 // Dry ones snap. Held in a fire the end catches, and then it lights a lamp.
 places(77,9,(x,z)=>wild.trees.some(t=>hypot(t.x-x,t.z-z)<4.4),{from:.4,to:1.5,gap:1.2}).forEach(([x,z],i)=>{
  const L=.42+.09*(i%5),R=.0062+.0016*(i%4),g=stick(i+3,{length:L,radius:R,forks:i%3}),root=lay('Fallen stick',g,stuff.bark,x,z,{sink:0})
  {const e=.16,a=root.rotation.y,h=(d)=>pastureAt(x+cos(a)*d,z-sin(a)*d);g.computeBoundingBox();const c=(g.boundingBox.max.x+g.boundingBox.min.x)/2;g.translate(-c,0,0);root.rotation.set(0,a,Math.atan2(h(e)-h(-e),2*e),'YXZ');seat(root,pastureAt)}
  const t=hands.loose('stick '+(i+1),root,{material:'wood',mass:.05+L*R*22,shape:'box',friction:1,hold:[.16,-.17,-.42],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(.25,PI/2-.12,.42)),returns:2,floats:true})
  tinder(t,L)
  t.sign=()=>t.flame?.lit?'blow':t.char>.3?null:'fold'
  t.use=()=>{
   if(t.flame?.lit){t.flame.set(false);breath(700,.16,.2,0,.5);world.emit('smoke',{at:t.ember,n:3,dir:UP,speed:.35,size:.4});return}
   if(t.char>.3)return
   const p=root.position.clone(),q=root.quaternion.clone();knock('wood','bone',.75,.12,0,1);tone(rand(900,1250),.12,.025,0,520);breath(3100,.12,.05);world.emit('chip',{at:p,n:9,color:0xc69e6a,speed:.7,spread:1});wild.startle?.(p,.9);if(wild.noise)wild.noise(.5)
   hands.vanish(t)
   for(const k of [-1,1]){const h=stick(i+3+k*9,{length:L*.48,radius:R*.95,forks:0});h.computeBoundingBox();h.translate(-(h.boundingBox.max.x+h.boundingBox.min.x)/2,0,0);const o=new T.Group();o.name='Broken stick';o.add(mesh(h,stuff.bark));o.position.copy(p).add(V(k*L*.24,0,0).applyQuaternion(q));o.quaternion.copy(q);scene.add(o)
    const u=hands.spawn(o,{material:'wood',mass:.05,shape:'box',floats:true,hold:[.16,-.17,-.4],gripTurn:t.gripTurn});tinder(u,L*.48);u.sign=()=>u.flame?.lit?'blow':null;u.use=()=>{if(u.flame?.lit){u.flame.set(false);world.emit('smoke',{at:u.ember,n:3,dir:UP,speed:.35,size:.4})}};if(k<0){hands.physics.awake.add(u);u.body.setEnabled(true)}else hands.take(u)}
  }
 })
 function tinder(t,L){
  const tips=[V(L*.47,.004,0),V(-L*.47,.004,0)],p=[V(),V()];t.ember=V();t.char=0
  // Turned to a fire, the arm holds it out until the end is in the flames.
  const rest=t.hold.slice(),far=[.03,-.1,-.62],sight=V();t.hold=rest.slice()
  t.tick=dt=>{
   const f=t.flame
   if(t.held){
    const c=hands.camera;let k=0;c.getWorldDirection(sight)
    if(!f?.lit&&!(t.char>.98))for(const o of world.fires){const d=o.at.distanceTo(c.position);if(d<1.7&&o.lit()&&tmp.copy(o.at).sub(c.position).dot(sight)>d*.86)k=clamp((d-.3-L*.4)/.62,.35,1.25)}
    for(let i=0;i<3;i++)t.hold[i]+=(lerp(rest[i],far[i],k)-t.hold[i])*min(1,dt*3.4)
   }
   if(f?.lit){
    t.ember.copy(t.end).applyMatrix4(t.root.matrixWorld);t.char+=dt/55
    if(random()<dt*1.4){world.emit('spark',{at:t.ember,n:1,dir:UP,speed:.5});breath(rand(2600,5000),.02*near(t.ember),.03,0,1,pan(t.ember))}
    if(t.char>1||world.sky().rain&&world.exposed(t.ember)&&random()<dt*.25||wild.water.at(t.ember.x,t.ember.z)&&t.ember.y<wild.water.at(t.ember.x,t.ember.z).y){f.set(false);world.emit('smoke',{at:t.ember,n:4,dir:UP,speed:.35,size:.45});breath(4600,.06*near(t.ember),.2,0,.8,pan(t.ember));if(t.char>1)hands.vanish(t)}
    return
   }
   if(t.char>1||(t.probe=(t.probe||0)-dt)>0)return;t.probe=.1
   if(!t.held&&world.heat(t.root.position)<.05)return
   let hot=-1;tips.forEach((v,i)=>{p[i].copy(v).applyMatrix4(t.root.matrixWorld);const l=world.flameAt(p[i]);if(l&&l!==f)hot=i})
   if(hot<0){t.kindle=0;return}
   world.emit('smoke',{at:p[hot],n:1,dir:UP,speed:.3,size:.35});if((t.kindle=(t.kindle||0)+.1)<1.1)return
   t.end=tips[hot];if(!t.flame){t.flame=world.flame(t.root,{at:t.end,size:.05,light:1.1,range:2.4});burnt(t,t.end,L)}else t.flame.at?.copy?.(t.end)
   t.flame.set(true);t.kindle=0;breath(900,.09*near(p[hot]),.24,0,.5,pan(p[hot]))
  }
  t.fresh=()=>{t.char=0;t.flame?.set(false)};if(!t.brief)wild.rime(t,t.root.children[0],stuff.bark,stuff.barkSnow)
 }
 const burnt=(t,e,L)=>{const m=t.root.children[0],c=m.geometry.attributes.color,p=m.geometry.attributes.position;if(!c)return;for(let i=0;i<p.count;i++){const k=smoothstep(abs(p.getX(i)-e.x),.018,.07);c.setXYZ(i,lerp(.012,c.getX(i),k),lerp(.01,c.getY(i),k),lerp(.009,c.getZ(i),k))}c.needsUpdate=true}

 // ── A posy ──
 // Stalks go into the same fist, then into whatever holds water.
 const faded=stuff.leaf.clone();faded.onBeforeCompile=stuff.leaf.onBeforeCompile;faded.customProgramCacheKey=stuff.leaf.customProgramCacheKey;faded.color.set(0xb08a55)
 const gather=(stems,lean)=>{const list=stems.map(([k,seed,i],n)=>{const g=plant(k,seed,i),q=lean(n);g.applyQuaternion(q.r);g.translate(q.p.x,q.p.y,q.p.z);return g});return merge(list)}
 const inFist=stems=>gather(stems,n=>{const a=n*2.4,t=.05+.042*Math.sqrt(n);return {r:new T.Quaternion().setFromAxisAngle(V(sin(a),0,-cos(a)),n?-t*1.6:-.05),p:V(cos(a)*.0025*Math.sqrt(n),-.1+.02*sin(n*3),sin(a)*.0025*Math.sqrt(n))}})
 wild.stem=(kind,p,seed=floor(random()*900))=>{
  const stem=[kind,seed,world.sky().index],held=hands.held
  if(held?.posy){held.posy.push(stem);const m=held.root.children[0];m.geometry.dispose();m.geometry=inFist(held.posy);return held}
  return posy([stem],p)
 }
 function posy(stems,p){
  const root=new T.Group();root.name='Picked flowers';root.add(mesh(inFist(stems),stuff.leaf));root.position.copy(p).add(V(0,.1,0));scene.add(root)
  const t=hands.spawn(root,{material:'paper',mass:.02,shape:'box',friction:1.4,hold:[.17,-.14,-.44],posy:stems,small:true,box:new T.Box3(V(-.03,-.1,-.03),V(.03,.18,.03)),upright:new T.Quaternion().setFromEuler(new T.Euler(0,0,1.45))})
  t.gathers=q=>stems.length<11&&(q.kind==='flower'||q.near<.05)&&['flower','grass','fern'].includes(q.kind)?'fold':null
  // A single blade between two thumbs is a reed.
  const reed=()=>stems.length===1&&stems[0][0]==='grass'
  t.sign=()=>reed()?'blow':null
  t.use=()=>{if(!reed())return;const f=rand(620,760);for(let i=0;i<4;i++)tone(f*(1+i*1.003),.05/(1+i),.42,rand(0,.012),f*(1+i)*rand(.9,1.12),0,.03);breath(2400,.05,.4,0,.8);wild.startle?.(hands.camera.position,.7);wild.noise?.(.55)}
  hands.take(t);return t
 }
 const vases=mem().vases??={}
 function arrange(t){
  const o=vases[t.id],v=t.vessel;t.bunch?.removeFromParent();t.bunch=null;if(!o)return
  const age=s.day-o.day+(o.dry||0),limp=clamp((age-3)/4,0,1),tall=v.rim-v.floor
  const g=gather(o.stems,n=>{const a=n*2.4+.6,k=(.35+.65*((n*.618)%1))*(n?1:.4),t0=Math.atan(v.radius*1.55*k/tall)+limp*(.25+.3*((n*.37)%1));return {r:new T.Quaternion().setFromAxisAngle(V(sin(a),0,-cos(a)),-t0),p:V(v.centre[0]-cos(a)*v.radius*.62*k,v.floor+.004,v.centre[1]-sin(a)*v.radius*.62*k)}})
  const m=mesh(g,limp>.35?faded:stuff.leaf,'Flowers in water');m.userData.trim=true;const b=t.bunch=new T.Group();b.add(m);t.root.add(b)
  const head=new T.Group();head.position.set(v.centre[0],v.rim+.085,v.centre[1]);b.add(head);t.bunchHead=head
 }
 function vase(t){
  t.vased=true;const v=t.vessel,fits=v.radius<.12&&v.rim-v.floor>.06&&v.rim-v.floor<.3;if(!fits)return
  const was=[t.accepts,t.accept]
  t.accepts=(held,hit)=>held.posy&&!vases[t.id]?'fold':was[0]?.(held,hit)
  t.accept=(held,hit)=>{if(!held.posy||vases[t.id])return was[1]?.(held,hit);vases[t.id]={day:s.day,stems:held.posy.slice()};hands.remove(held.id);arrange(t);save();sound(v.level>.1?'water':'pluck',.16,{pan:pan(t.root.position)})}
  const seat=new T.Group();seat.name='Flowers to take';scene.add(seat);t.posySeat=seat;seat.position.y=-99
  hands.add({kind:'ground',id:'flowers in '+t.id,root:seat,small:true,size:.2,shape:()=>[],cursor:'open',material:'paper',dragged:(dx,dy)=>hands.walk.aim(dx*.0044,dy*.0044),
   tap(){const o=vases[t.id];if(!o)return false;delete vases[t.id];arrange(t);save();sound('pluck',.2);posy(o.stems,seat.position);return true}})
  if(vases[t.id])arrange(t)
 }
 let look=0
 world.rules.push(dt=>{
  if((look-=dt)>0)return;look=.25
  for(const t of world.vessels){if(!t.vased)vase(t);if(t.posySeat){if(t.bunchHead&&t.shown&&vases[t.id]&&!t.held)t.bunchHead.getWorldPosition(t.posySeat.position);else t.posySeat.position.y=-99;t.posySeat.updateMatrixWorld()}}
 })
 function newDay(){
  for(const t of world.vessels){const o=vases[t.id];if(!o)continue;if(t.vessel.level<.05)o.dry=(o.dry||0)+1;if(s.day-o.day+(o.dry||0)>8)delete vases[t.id];arrange(t)}
  for(const p of patches)whole(p)
 }

 // ── Dandelion clocks ──
 const seedTime=()=>{const i=world.sky().index;return i===2||i===3}
 places(93,7,(x,z)=>pastureAt(x,z)<6.4,{from:.55,to:1.5,gap:1.6,flat:.8}).forEach(([x,z],i)=>{
  const c=clock(i+1),r=dice(i+50),order=Array.from({length:c.n},(_,k)=>k);for(let k=order.length-1;k>0;k--){const j=floor(r(0,k+1));[order[k],order[j]]=[order[j],order[k]]}
  const src=c.seeds.index.array.slice(),dst=c.seeds.index.array;order.forEach((k,n)=>{for(let j=0;j<c.each;j++)dst[n*c.each+j]=src[k*c.each+j]})
  const puff=mesh(c.seeds,fluff,'Dandelion clock',false),root=lay('Dandelion',c.stem,stuff.leaf,x,z,{sink:.004,turn:[r(-.1,.1),r(0,6),r(-.1,.1)]});root.add(puff)
  const t=hands.loose('dandelion '+(i+1),root,{material:'paper',mass:.004,shape:'box',when:seedTime,hold:[.12,-.16,-.33],grip:'pinch',gripAt:[.001,.075,.003],gripAxis:[.02,1,.03],hand:[.135,-.175,-.40],returns:2,small:true,box:new T.Box3(V(-.012,0,-.012),V(.012,.19,.012))});t.left=c.n;t.sail=0
  const head=V(),show=()=>{c.seeds.setDrawRange(0,t.left*c.each);puff.visible=t.left>0}
  const lose=(n,push)=>{n=min(n,t.left);if(!n)return;t.left-=n;show();head.copy(c.head).applyMatrix4(root.matrixWorld);const w=world.wind(head);world.emit('fluff',{at:head,n,dir:V(push.x+w.x*.8,push.y+.3,push.z+w.z*.8),speed:.8,spread:.35,size:.34,box:V(.014,.014,.014)})}
  t.sign=()=>t.left?'blow':null
  t.use=()=>{breath(820,.13,.42,0,.4);breath(3200,.03,.3,.05,.5);const d=hands.camera.getWorldDirection(V()).multiplyScalar(1.3);lose(floor(rand(24,44)),d);setTimeout(()=>lose(floor(rand(6,14)),d.multiplyScalar(.6)),130);hands.store(t)}
  t.taken=()=>{lose(5,V(0,.1,0));sound('pluck',.2)};t.knocked=()=>lose(18,V(0,.5,0));t.thrown=()=>lose(40,V(0,.2,0))
  t.keep=()=>c.n-t.left;t.restore=k=>{t.left=c.n-(k||0);show()};t.fresh=()=>{t.left=c.n;show()};t.restore(s.things?.[t.id]?.[7])
  t.tick=dt=>{if((t.gust=(t.gust||rand(0,4))-dt)<0){t.gust=rand(2,7);if(world.sky().rain)return;const w=world.wind(root.position);if(w.power>.75&&t.left>30&&hands.camera.position.distanceTo(root.position)<12)lose(1+floor(random()*2),V(0,.1,0))}}
 })

 // ── A Roman snail ──
 // Out in the wet, slow, and shy of a finger.
 places(118,3,(x,z)=>x>-28&&x<4,{from:.2,to:.75,gap:7}).forEach(([x,z],i)=>{
  const root=snail();root.name='Roman snail';root.position.set(x,pastureAt(x,z),z);root.rotation.y=i*2.1;scene.add(root)
  const {front,horns}=root.userData
  const t=hands.loose('snail '+(i+1),root,{material:'bone',mass:.02,shape:'box',friction:2,returns:1,hold:[.095,-.085,-.27],grip:'pinch',gripTurn:new T.Quaternion().setFromEuler(new T.Euler(-.7,.35,.12)),when:()=>{const w=world.sky();return w.index!==1&&(w.rain||w.fog||w.night&&w.index!==0)}})
  let out=1,fear=0,trail=0,head=rand(0,6)
  t.taken=()=>{fear=6};t.knocked=()=>{fear=9}
  t.tick=(dt,now)=>{
   fear-=dt;const w=hands.walk.data,p=root.position;if(!t.held&&hypot(w.x-p.x,w.z-p.z)<.6&&hypot(w.vx,w.vz)>1.2)fear=max(fear,3)
   out+=((fear>0?0:1)-out)*min(1,dt*(fear>0?5:.7));front.scale.set(.18+.82*out,.4+.6*out,.55+.45*out);front.position.x=-.01*(1-out)
   horns.forEach((h,k)=>{h.scale.y=smoothstep(out,.55,1)*(1+.12*sin(now*1.7+k*2));h.rotation.x=(k%2?-1:1)*(.26+.16*sin(now*.8+k*1.9))})
   front.scale.x*=1+.05*sin(now*2.2)
   if(out>.9&&!t.held&&!t.travel&&t.body){
    head+=.4*sin(now*.13+i)*dt;const v=.0021*dt,c=cos(root.rotation.y),q=sin(root.rotation.y),X=p.x+c*v,Z=p.z-q*v
    if(!world.inside(p)&&abs(p.y-pastureAt(p.x,p.z))<.03&&path(X,Z)<1.1){p.set(X,pastureAt(X,Z),Z);root.rotation.set(0,root.rotation.y+.02*sin(now*.2+i)*dt,0);t.body.setTranslation(p,false);t.body.setRotation(root.quaternion,false);if((trail+=v)>.03){trail=0;world.mark('wet',V(X-c*.02,p.y+.002,Z+q*.02),slope(X,Z,.05),.009,0x8e9a96)}}
   }
  }
 })
 // From a dozen steps a cone or a snail is a speck in the grass. Leave it out until somebody comes near.
 let specks=null,peer=0
 world.rules.push(dt=>{
  if((peer+=dt)<.35)return;peer=0
  specks??=hands.things.filter(t=>t.kind==='loose'&&/^(cone|snail|burr|walnut|crab)/.test(t.id))
  for(const t of specks){const near=t.held||!(t.far>(t.size<.06?6:13));if(near!==t.speck){t.speck=near;for(const c of t.root.children)c.visible=near}}
 })
 Object.assign(wild,{places,newDay,posy,vases,piece})
}
const fluff=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:0xdfe2dc})
