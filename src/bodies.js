import * as T from 'three'
import {lying,BEARS} from './landscape.js'

// The loose objects rest on the same stones, shelves and turf the player
// sees. Triangles are filed into three-metre squares once, and a square
// becomes a collider when someone walks near it.
const CELL=3,STEP=1/60
// A square full of masonry is cut into pieces this big, one or two a frame.
const PIECE=1000,EDGE=[-13,5,-6,14]
// Leaves, animals, petals and drawn light never hold anything up.
const airy=/Canopy|leaflet|flowers|Songbird|botany|^Meadow|Prato|windrow|Valle Maira|Larice|Wildflower|glow|glass|Rosa|Storm cover|tabby|Micio|plumed|contact|haze|roe|Capriolo|insect|Pollinator|butterfl|Neighbor|liquid|cloud|shade/i
const GROUP={ground:1,loose:2,moving:4,foot:8,held:16}
export const groups=(is,meets)=>(is.reduce((n,k)=>n|GROUP[k],0)<<16)|meets.reduce((n,k)=>n|GROUP[k],0)

export function loadPhysics(){
 if(window.CASA_PHYSICS)return window.CASA_PHYSICS
 return new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src=window.CASA_ART?.['./physics.js']||'./physics.js';tag.async=true
  tag.onload=()=>resolve(window.CASA_PHYSICS);tag.onerror=()=>reject(new Error('physics.js'))
  document.head.append(tag)
 })
}
// Ground is what is there, not what is drawn. A task that lays out its own
// double lends the real thing for a while. The range did not leave from under
// the coffee pot because somebody drew another one in front of it.
const shown=o=>{for(;o;o=o.parent)if(!o.visible&&!o.userData.offstage)return false;return true}
// What a surface sounds and feels like. Batches are named after their stuff.
const stuff=[[/larch|deck|platform|bench|table|board|wood|stave|ladder|scaffold|beech|rail|trunk|bark/i,'wood'],[/iron|hoop|stove|range|hearth\//i,'iron'],[/pasture|turf|loam|kitchen garden|ground|slope/i,'turf'],[/schist|gneiss|stone|lime|slate|ring|rock|causeway|plaster/i,'stone'],[/canvas|linen|cloth|quilt|rug|ticking|wool/i,'cloth'],[/gravel|aggregate/i,'gravel']]
const surfaceOf=mesh=>mesh.userData.surface||stuff.find(([re])=>re.test(mesh.name))?.[1]||(mesh.material?.metalness>.3?'iron':mesh.material?.side===T.DoubleSide?'cloth':'wood')

export function bodies(R,game){
 const world=new R.World({x:0,y:-9.81,z:0}),queue=new R.EventQueue(true)
 world.timestep=STEP
 // The usual contacts are soft: a book sank seven millimetres under six more.
 // Cups and slates need stiffer ones to stack true. Leave the prediction
 // distance alone: with a shorter one, things fell through a new table.
 const fine=world.integrationParameters
 fine.normalizedAllowedLinearError=.0006;fine.numSolverIterations=8;fine.contact_natural_frequency=80
 const sources=[],cells=new Map(),owners=new Map(),awake=new Set(),movers=new Set(),loose=new Set()
 const m=new T.Matrix4(),inst=new T.Matrix4(),box=new T.Box3()
 const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL)

 function solid(o){
  if(!o.isMesh||!o.geometry?.attributes.position||o.isSkinnedMesh)return false
  const mat=Array.isArray(o.material)?o.material[0]:o.material
  if(mat?.transparent||mat?.isShaderMaterial||mat?.isMeshBasicMaterial)return false
  for(let q=o;q;q=q.parent){
   if(q.userData.touch||q.userData.soft)return false
   if(q.userData.hard)return true
   if(q.name==='Supper on the meadow')return true
   if(airy.test(q.name))return false
  }
  return true
 }
 function survey(){
  const known=new Set(sources.map(q=>q.mesh))
  game.scene.updateMatrixWorld(true)
  game.scene.traverse(o=>{
   if(known.has(o)||!solid(o))return
   const g=o.geometry
   g.boundingBox||g.computeBoundingBox()
   if(o.isInstancedMesh)o.computeBoundingBox(),box.copy(o.boundingBox)
   else box.copy(g.boundingBox)
   box.applyMatrix4(o.matrixWorld)
   if(box.isEmpty()||box.max.x<-34||box.min.x>14||box.max.z<-14||box.min.z>38)return
   sources.push({mesh:o,box:box.clone(),kind:surfaceOf(o),filed:false})
  })
 }
 const pts=[0,1,2].map(()=>new T.Vector3()),bulk=new T.Vector3(),DOWN=new T.Vector3(0,-1,0)
 function corners(src,id){
  const g=src.mesh.geometry,{position:p,bank}=g.attributes,n=(g.index?g.index.count:p.count)/3
  const i=Math.floor(id/n),t=id%n
  if(src.mesh.isInstancedMesh){src.mesh.getMatrixAt(i,inst);m.multiplyMatrices(src.mesh.matrixWorld,inst)}
  else m.copy(src.mesh.matrixWorld)
  for(let k=0;k<3;k++){
   const o=g.index?g.index.getX(3*t+k):3*t+k
   pts[k].fromBufferAttribute(p,o).applyMatrix4(m)
   // The turf bears where the snow on it is drawn.
   if(bank)pts[k].y+=bank.getY(o)*lying.value*BEARS
  }
  return pts
 }
 // File a few thousand triangles per frame, so walking up to a house for the
 // first time never costs a visible hitch.
 function file(src,until=Infinity){
  const g=src.mesh.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3
  const total=n*(src.mesh.isInstancedMesh?src.mesh.count:1)
  let id=src.next||0,li=NaN,lj=NaN,ids=null,work=0
  for(;id<total;id++){
   if(++work>700){work=0;if(performance.now()>until)break}
   const [a,b,c]=corners(src,id)
   const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z)
   const high=Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)
   // Splinters and folded triangles never hold anything up.
   if(x1-x0<.006&&z1-z0<.006&&high<.006)continue
   // One triangle of a far meadow can cover hundreds of squares. Nothing is
   // ever carried beyond the farm, so only its own squares count.
   const i1=Math.min(EDGE[1],Math.floor(x1/CELL)),j1=Math.min(EDGE[3],Math.floor(z1/CELL))
   for(let i=Math.max(EDGE[0],Math.floor(x0/CELL));i<=i1;i++)for(let j=Math.max(EDGE[2],Math.floor(z0/CELL));j<=j1;j++){
    work++
    if(i!==li||j!==lj){
     const parts=square(i,j).parts
     if(!(ids=parts.get(src)))parts.set(src,ids=[])
     li=i;lj=j
    }
    ids.push(id)
   }
  }
  src.next=id;src.filed=id>=total
 }
 function square(i,j){
  const k=i+','+j;let cell=cells.get(k)
  if(!cell)cells.set(k,cell={key:k,i,j,parts:new Map(),colliders:[],old:[],sign:'',job:null,ready:false,redo:false,whole:false})
  return cell
 }
 const sign=cell=>[...cell.parts.keys()].map(({mesh})=>{
  const {start,count}=mesh.geometry.drawRange
  return shown(mesh)?start+':'+count:'-'
 }).join()
 const room=new Float32Array(PIECE*9),order=new Uint32Array(PIECE*3).map((_,n)=>n)
 // Building picks up where it left off when the time for this frame is used.
 function build(k,until=Infinity){
  const [i,j]=k.split(',').map(Number),cell=square(i,j)
  if(!cell.job){
   for(const src of sources)if(!src.filed&&src.box.max.x>=i*CELL&&src.box.min.x<=(i+1)*CELL&&src.box.max.z>=j*CELL&&src.box.min.z<=(j+1)*CELL){
    file(src,until)
    if(!src.filed)return null
   }
   // The old ground stays until the new is whole, so nothing falls through.
   // Work broken off halfway is thrown away, never mistaken for old ground.
   if(cell.whole){clear(cell.old);cell.old=cell.colliders}else clear(cell.colliders)
   cell.colliders=[];cell.redo=cell.whole=false
   const now=sign(cell);cell.stale=!!cell.sign&&cell.sign!==now;cell.sign=now;cell.job={list:[...cell.parts].filter(([src])=>shown(src.mesh)).sort(([a],[b])=>a.kind<b.kind?-1:a.kind>b.kind?1:0),s:0,n:0}
  }
  const job=cell.job
  let n=0,kind='',from=[]
  const flush=()=>{
   if(!n)return
   const xyz=room.slice(0,n*9),collider=world.createCollider(R.ColliderDesc.trimesh(xyz,order.slice(0,n*3),0).setFriction(.82).setRestitution(.08).setCollisionGroups(groups(['ground'],['loose','held'])))
   owners.set(collider.handle,{parts:cell.parts,kind,cell,xyz,from});from=[];cell.colliders.push(collider);fresh=true
   n=0
  }
  for(;job.s<job.list.length;job.s++,job.n=0){
   const [src,ids]=job.list[job.s],{start,count}=src.mesh.geometry.drawRange,whole=src.mesh.isInstancedMesh||start===0&&count===Infinity
   // A ray cannot tell which triangle it met, so stone and turf never share one.
   if(src.kind!==kind){flush();kind=src.kind}
   for(;job.n<ids.length;job.n++){
    if(n===PIECE){flush();if(performance.now()>until)return null}
    const id=ids[job.n]
    if(!whole&&(id*3<start||id*3>=start+count))continue
    const [a,b,c]=corners(src,id),o=n*9
    if(from.at(-1)?.src!==src)from.push({src,n})
    room[o]=a.x;room[o+1]=a.y;room[o+2]=a.z;room[o+3]=b.x;room[o+4]=b.y;room[o+5]=b.z;room[o+6]=c.x;room[o+7]=c.y;room[o+8]=c.z
    n++
   }
  }
  flush()
  const changed=cell.stale
  hush();clear(cell.old);cell.old=[];cell.job=null;cell.ready=cell.whole=true;cell.stale=false;fresh=true
  // What stood on the old ground finds its feet on the new.
  if(changed)for(const t of loose)if(!t.rest&&!t.held&&!t.peg&&!t.bed&&on(t,cell)){if(lies(t))seat(t,true);else t.nudge=true}
  return cell
 }
 const clear=list=>{for(const c of list){owners.delete(c.handle);world.removeCollider(c,false)}}
 function drop(cell){
  hush()
  // Nothing may fall while the ground under it is away.
  for(const t of loose)if(lies(t)&&on(t,cell)){unseat(t);t.body.setEnabled(false);if(awake.delete(t)){t.nudge=true;t.settled?.()}}
  clear(cell.colliders);clear(cell.old);cell.colliders=[];cell.old=[];cell.ready=cell.redo=cell.whole=false;cell.job=null
 }
 // The snow is deeper or gone: every square is filed anew before anything
 // may stand on it again.
 function flood(){calm=false;for(const cell of cells.values())if(cell.ready||cell.whole||cell.job)drop(cell)}
 // ── Standing on it ───────────────────────────────────────────────────
 // A long board can lie across two squares. With only one of them built it
 // tips through the missing half.
 function squares(t,pad,fn){
  const p=t.root.position,b=t.box,r=pad+(t.span??=b?Math.min(1.3,Math.hypot(Math.max(-b.min.x,b.max.x),Math.max(-b.min.y,b.max.y),Math.max(-b.min.z,b.max.z))):.2)
  for(let i=Math.floor((p.x-r)/CELL);i<=Math.floor((p.x+r)/CELL);i++)for(let j=Math.floor((p.z-r)/CELL);j<=Math.floor((p.z+r)/CELL);j++)if(fn(i,j)===false)return false
  return true
 }
 const lies=t=>t.body?.isEnabled()&&!t.held&&!t.carried&&!t.travel&&!t.peg&&!t.bed
 const on=(t,cell)=>!squares(t,0,(i,j)=>i!==cell.i||j!==cell.j)
 const holds=t=>squares(t,0,(i,j)=>!!cells.get(i+','+j)?.ready)
 // A body put to sleep in the step that switches it on never learns what it
 // rests on, and falls through when something wakes it. So it is locked where
 // it lies and kept awake for two steps, then sleeps exactly as it was left.
 // Stones on stones are let go together: half a sleeping cairn throws the
 // other half off. fall leaves it awake, to settle on changed ground.
 function seat(t,fall=false){
  if(!t.body?.isEnabled()||t.peg||t.held)return
  t.settling={n:2,fall:fall||!!t.settling?.fall};t.was=null
  t.body.lockTranslations(true,true);t.body.lockRotations(true,true)
  awake.add(t);fresh=true
 }
 // For something that is meant to move: awake, and free to fall or roll.
 function rest(t){if(!t.body?.isEnabled()||t.peg||t.held)return;t.body.wakeUp();awake.add(t);t.was=null;fresh=true}
 function unseat(t){if(!t.settling&&!t.tucked)return;t.settling=null;t.tucked=false;t.body.lockTranslations(false,false);t.body.lockRotations(false,false)}
 const STILL={x:0,y:0,z:0};let leaning=false
 const leans=c=>{if(!owners.get(c.handle)?.parts)leaning=true}
 // What has once come to rest, or was raised by the snow, lies as it lay. Let
 // go, a cairn would lean a little further at every visit. So its stones go
 // to sleep together, unless the ground under one of them was taken away.
 const laid=t=>t.laid&&t.laid.distanceToSquared(t.root.position)<1e-8
 const seen=new T.Vector3(),turned=new T.Matrix4(),pile=new Set()
 function footed(t,room=t.snowed?.05:.025){
  t.box.getCenter(seen).applyMatrix4(t.root.matrixWorld);t.box.getSize(bulk);const e=turned.makeRotationFromQuaternion(t.root.quaternion).elements
  const half=.5*(Math.abs(e[1])*bulk.x+Math.abs(e[5])*bulk.y+Math.abs(e[9])*bulk.z),h=cast(seen,DOWN,half+room,{skip:t})
  return !!h
 }
 // Kept in the middle of a fall, or out of a hand that never got to open.
 // What leans on a wall or a slope has the ground much closer than this.
 const floats=t=>!!t.box&&!footed(t,.3)
 const joins=c=>{const o=owners.get(c.handle);if(o?.body&&!o.parts&&o.colliders&&o.body.isDynamic()&&o.body.isEnabled())pile.add(o)}
 // 0 let it go, 1 wait for the others, 2 all may sleep.
 function together(t){
  pile.clear();pile.add(t);for(const o of pile)for(const c of o.colliders)world.contactPairsWith(c,joins)
  let r=2
  for(const o of pile)if(!o.settling){if(!o.body.isSleeping())return 0}
   else if(!laid(o)||(o.settling.fall?!o.snowed||!footed(o):!o.snowed&&!footed(o)))return 0
   else if(o.settling.n>0)r=1
  return r
 }
 // Returns true while the body waits.
 function waits(t){
  if(t.held||t.travel||t.peg){unseat(t);return false}
  if(t.settling.n-->0)return true
  if(laid(t)){
   const r=together(t);if(r===1)return true
   // They stay locked until something wakes them. Freed asleep they would
   // drop out of the pile unseen.
   if(r){for(const o of pile)if(o.settling){o.settling=null;o.tucked=true;o.body.setLinvel(STILL,false);o.body.setAngvel(STILL,false);o.body.sleep();awake.delete(o)}return true}
  }
  const {fall}=t.settling;unseat(t)
  t.body.setLinvel(STILL,false);t.body.setAngvel(STILL,false)
  leaning=fall;if(!fall)for(const c of t.colliders)world.contactPairsWith(c,leans)
  if(leaning){t.kept={p:t.root.position.clone(),q:t.root.quaternion.clone()};return false}
  // Leaving the list here keeps an untouched thing out of the saved state.
  t.body.sleep();awake.delete(t);return true
 }
 // Untouched stones that only leaned on each other were never moved by anyone.
 function kept(t){
  const k=t.kept;t.kept=null
  if(!k||k.p.distanceToSquared(t.root.position)>=1e-5||Math.abs(k.q.dot(t.root.quaternion))<=.9999)return false
  t.root.position.copy(k.p);t.root.quaternion.copy(k.q);t.root.updateMatrixWorld(true);t.body.setTranslation(k.p,false);t.body.setRotation(k.q,false);return true
 }
 // Letting go of ground wakes all that stands beside it, and a pile of bowls
 // then trembles for seconds. Whatever slept goes straight back to sleep.
 const slept=[]
 function hush(){if(slept.length)return;for(const t of loose)if(t.body.isEnabled()&&t.body.isSleeping())slept.push(t);fresh=true}
 // One stone of a pile told to sleep while its neighbour is still awake goes
 // on falling, right through the others. They all go together or not at all.
 const dozed=new Set()
 function doze(list){
  const set=new Set(list)
  for(let again=true;again;){
   again=false
   for(const t of set){
    let up=false
    for(const c of t.colliders)world.contactPairsWith(c,o=>{const n=owners.get(o.handle);if(n?.body&&n!==t&&!set.has(n)&&n.body.isDynamic()&&n.body.isEnabled()&&!n.body.isSleeping())up=true})
    if(up){set.delete(t);again=true}
   }
  }
  for(const t of set){t.body.setLinvel(STILL,false);t.body.setAngvel(STILL,false);t.body.sleep();const p=t.body.translation();t.dozed={n:8,x:p.x,y:p.y,z:p.z};dozed.add(t)}
  return set.size
 }
 function watch(t){
  const d=t.dozed
  if(!t.body||!d||!t.body.isSleeping()||d.n--<0){dozed.delete(t);t.dozed=null;return}
  if(Math.abs(t.body.linvel().y)<.05)return
  dozed.delete(t);t.dozed=null;t.body.setTranslation(d,false);t.body.setLinvel(STILL,false);t.body.setAngvel(STILL,false);t.body.wakeUp()
 }
 const wanted=[]
 let ni=NaN,nj=NaN,calm=false,turn=0
 // Spend a few milliseconds a frame. Squares underfoot come first, then the
 // rest of the hillside is filed quietly while there is nothing else to do.
 function near(x,z,ms=3){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL),until=performance.now()+ms
  if(i!==ni||j!==nj||awake.size&&turn++%6===0)calm=false
  if(!calm){
   ni=i;nj=j;wanted.length=0
   for(const d of ring)wanted.push((i+d[0])+','+(j+d[1]))
   for(const t of awake)squares(t,.15,(a,b)=>{const k=a+','+b;if(!wanted.includes(k))wanted.splice(1,0,k)})
   // The far end of long things that lie within reach.
   for(const t of loose){
    if(!t.shown||t.peg||awake.has(t))continue
    const p=t.root.position;if((t.span??1)>.3&&Math.abs(Math.floor(p.x/CELL)-i)<2&&Math.abs(Math.floor(p.z/CELL)-j)<2)squares(t,0,(a,b)=>{const k=a+','+b;if(!wanted.includes(k))wanted.push(k)})
   }
   for(const k of wanted){const cell=cells.get(k);if(!cell?.ready||cell.redo&&!still||cell.job){build(k,until);return true}}
   // One square leaves per frame. Taking them all at once was a hitch.
   for(const cell of cells.values())if((cell.ready||cell.job)&&Math.max(Math.abs(cell.i-i),Math.abs(cell.j-j))>2&&!wanted.includes(cell.key)){drop(cell);return true}
   calm=true
  }
  if(filing<sources.length){
   const src=sources[filing]
   if(src.filed)filing++;else file(src,until-ms*.4)
  }
  return false
 }
 const ring=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)ring.push([a,b]);ring.sort((p,q)=>p[0]*p[0]+p[1]*p[1]-q[0]*q[0]-q[1]*q[1])
 let filing=0
 // A finished course of slates or a stage of the foundations changes what
 // can be stood upon. Rebuild only the squares that really changed.
 function stale(){
  let any=false
  if(still)return any
  calm=false;filing=0
  for(const cell of cells.values())if((cell.ready||cell.job)&&cell.sign!==sign(cell)){cell.redo=true;cell.job=null;any=true}
  return any
 }
 // Tasks also move and hide things by hand. The hillside keeps the ground it
 // had until the tools are packed up, and is compared once then.
 let still=false
 function hold(on){if(still===on)return;still=on;if(!on)stale()}
 const ready=(x,z)=>!!cells.get(key(x,z))?.ready
 const ray=new R.Ray({x:0,y:0,z:0},{x:0,y:0,z:0})
 // Which mesh lies under a point is looked up only when somebody asks.
 function under({xyz:v,from},x,y,z){
  const e=.004;let best=-1,near=.012
  for(let i=0,k=0;k<v.length;i++,k+=9){
   const ax=v[k],ay=v[k+1],az=v[k+2],bx=v[k+3],by=v[k+4],bz=v[k+5],cx=v[k+6],cy=v[k+7],cz=v[k+8]
   if(x<Math.min(ax,bx,cx)-e||x>Math.max(ax,bx,cx)+e||z<Math.min(az,bz,cz)-e||z>Math.max(az,bz,cz)+e||y<Math.min(ay,by,cy)-e||y>Math.max(ay,by,cy)+e)continue
   const ux=bx-ax,uy=by-ay,uz=bz-az,wx=cx-ax,wy=cy-ay,wz=cz-az,nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,n=nx*nx+ny*ny+nz*nz
   if(n<1e-14)continue
   const px=x-ax,py=y-ay,pz=z-az,d=Math.abs(px*nx+py*ny+pz*nz)/Math.sqrt(n);if(d>=near)continue
   const s=((py*wz-pz*wy)*nx+(pz*wx-px*wz)*ny+(px*wy-py*wx)*nz)/n,q=((uy*pz-uz*py)*nx+(uz*px-ux*pz)*ny+(ux*py-uy*px)*nz)/n
   if(s<-.02||q<-.02||s+q>1.02)continue
   near=d;best=i
  }
  return best<0?null:from.findLast(o=>o.n<=best).src
 }
 function cast(origin,dir,far,{mask=groups(['loose','held','foot'],['ground','loose','moving']),skip=null}={}){
  ray.origin.x=origin.x;ray.origin.y=origin.y;ray.origin.z=origin.z
  ray.dir.x=dir.x;ray.dir.y=dir.y;ray.dir.z=dir.z
  const hit=world.castRayAndGetNormal(ray,far,false,undefined,mask,undefined,skip?.body||undefined)
  if(!hit)return null
  const owner=owners.get(hit.collider.handle),d=hit.timeOfImpact
  const x=origin.x+dir.x*d,y=origin.y+dir.y*d,z=origin.z+dir.z*d
  let src;const find=()=>src===undefined?src=owner?.xyz?under(owner,x,y,z):null:src
  return {distance:d,normal:new T.Vector3(hit.normal.x,hit.normal.y,hit.normal.z),point:new T.Vector3(x,y,z),
   thing:owner&&!owner.parts?owner:null,surface:(owner?.parts?owner.kind:owner?.material)||'turf',get mesh(){return find()?.mesh}}
 }
 // How far a small ball gets before it touches something solid.
 const balls=new Map(),turnless={x:0,y:0,z:0,w:1},SOLID=groups(['held'],['ground','moving'])
 function sweep(from,dir,far,radius,skip=null){
  const key=Math.round(radius*200);let ball=balls.get(key);if(!ball)balls.set(key,ball=new R.Ball(key/200))
  const hit=world.castShape(from,turnless,dir,ball,0,far,true,undefined,SOLID,undefined,skip?.body||undefined)
  return hit?hit.time_of_impact:null
 }
 function attach(thing,body,descs){
  thing.body=body;fresh=true
  thing.colliders=descs.map(d=>{const c=world.createCollider(d,body);owners.set(c.handle,thing);return c})
 }
 function detach(thing){
  for(const c of thing.colliders||[])owners.delete(c.handle)
  if(thing.body)world.removeRigidBody(thing.body);fresh=true;thing.settling=null
  thing.body=null;thing.colliders=[];awake.delete(thing);movers.delete(thing);loose.delete(thing);dozed.delete(thing)
 }
 let left=0
 // Rays only see what the last step has filed, so a new square, a moved door
 // or a carried cup asks for one step even when nothing is falling.
 let fresh=true
 // onStep runs before every fixed step. onHit reports knocks worth hearing.
 function tick(dt,{onStep,onHit}){
  const live=awake.size||movers.size
  if(!live&&!fresh){left=0;return 0}
  if(!live)left=STEP
  fresh=false
  left=Math.min(left+dt,STEP*4)
  let n=0
  while(left>=STEP){
   left-=STEP;n++
   for(const t of awake){const p=t.body.translation(),q=t.body.rotation();(t.was??={p:new T.Vector3(),q:new T.Quaternion()}).p.copy(p);t.was.q.copy(q)}
   for(const t of awake)if(t.settling)waits(t);else if(t.tucked)unseat(t)
   onStep?.(STEP)
   world.step(queue)
   if(slept.length){doze(slept.filter(t=>lies(t)&&!t.settling&&!awake.has(t)));slept.length=0}
   if(dozed.size)for(const t of dozed)watch(t)
   queue.drainContactForceEvents(e=>{
    const a=owners.get(e.collider1()),b=owners.get(e.collider2())
    onHit?.(a?.parts?null:a,b?.parts?null:b,e.maxForceMagnitude()*STEP)
   })
   // A knock can wake a neighbour that nobody touched.
   for(const t of loose){
    // Thrown past the ground filed so far, it hangs in the air and waits.
    if(!t.body.isEnabled()){if(!t.mid)awake.delete(t);continue}
    const still=(t.body.isSleeping()||t.peg||t.bed||t.body.isFixed())&&!t.held&&!t.settling
    if(still&&awake.delete(t)){if(!kept(t))t.settled?.();(t.laid??=new T.Vector3()).copy(t.root.position);t.snowed=false}
    else if(!still&&!awake.has(t)){unseat(t);awake.add(t);t.was=null}
   }
  }
  return left/STEP
 }
 return {R,world,sources,touch(){fresh=true},flood,survey,near,stale,hold,ready,holds,seat,rest,doze,cast,sweep,attach,detach,tick,floats,awake,loose,movers,cells,owners,key,build}
}
