// Only the graded terrain buffers and nearby Rapier cells. No world,
// renderer, network, input loop or persistent storage.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {ground,standing,limits,cuts,follow} from '../src/site.js'
import {spots,brook} from '../src/places.js'
import {found} from '../src/foundState.js'
import {openStore} from '../src/store.js'
import {terrain,lying,pastureAt,snowAt,turfAt,BEARS} from '../src/day/landscape.js'
import {footing} from '../src/day/snowpack.js'
import {trees,alone} from '../src/day/trees.js'
import {GATE,step} from '../src/day/meadow.js'
import {bodies} from '../src/day/falling.js'
import {drifts} from '../src/day/drifts.js'
import {surfaces,PERSON} from '../src/surfaces.js'
import {reach} from '../src/day/reach.js'
import {placing} from '../src/day/placing.js'

const {abs,min,max,hypot}=Math,V=(...a)=>new T.Vector3(...a)
const sha=a=>createHash('sha256').update(a).digest('hex')
const same=(a,b,e=1e-8)=>{if(!(abs(a-b)<=e))assert.fail(a+' differs from '+b+' by more than '+e)}
const mm=x=>+(x*1000).toFixed(3)
const wet=(x,z)=>{const a=turfAt(x,z);return a[0]+a[1]*.95*lying.value}

// Use the actual seeded trunk positions and gate orientation. Only the
// small ground footprints from trees.make and meadow.make are required.
function blocks(){
 const list=[],{near,birch}=trees()
 function add(x,z,w,owner){list.push([x-w,z-w,x+w,z+w,0,owner,-Infinity,ground(x,z)+(owner.name==='Old gate'?w===.12?1.2:.85:5)])}
 for(const [name,items] of [['Beech posts',near],['Birch posts',[...birch,...alone]]]){
  const owner={name,userData:{surface:'bark'}}
  for(const [x,z,w] of items)add(x,z,.8*w,owner)
 }
 const [x,z,u,v]=step(GATE),gate={name:'Old gate',userData:{surface:'stone'}}
 for(const e of [1.28,-1.32])add(x-v*e,z+u*e,.12,gate)
 for(const [a,b] of [[1.55,4.3],[-1.6,-3.5]]){
  const p=a>0?.05:.02,q=a>0?.55:-.2
  for(let t=.1;t<.9;t+=.16){
   const e=a+(b-a)*t,g=p+(q-p)*t
   add(x-v*e+u*g,z+u*e+v*g,.24,gate)
  }
 }
 return list
}
const trunks=blocks()
function land(plan=found){
 const {near,far,pack}=terrain(),snow=pack(plan,trunks)
 return {near,far,snow,dispose(){snow.dispose();near.dispose();far.dispose()}}
}
function grid({near,far}){
 const {position:p,bank:b}=near.attributes,ds=drifts([])
 ds.settle(0)
 assert.equal(BEARS,.95)
 assert.equal(b.count,p.count);assert.equal(b.itemSize,2)
 for(const k of ['position','normal','color','bank'])assert.ok(near.attributes[k]===far.attributes[k])
 // Captured directly from the unmodified 99777fa slope on the found plan.
 assert.equal(sha(p.array),'e9c659e89a60ca99bd39ee26bf8f4073a64bbe7abb4fcd9a1c32aa54304338fc')
 assert.equal(sha(near.index.array),'2456fb769b3e93c8e2e35b091e754ede4a98faa0c5123b243df656f1dbfed772')
 assert.equal(sha(far.index.array),'5f9f0d29431045d933454656208891653aea0bb05ec5bd78860be30a892bdd94')
 const before=Object.values(near.attributes).map(a=>sha(a.array))
 let high=0,low=1,greatest=0,n=0,uphill=0,other=0
 for(let i=0;i<b.count;i++){
  const w=b.getX(i),h=b.getY(i)
  assert.ok(w>=0&&w<=1&&h>=0&&h<=.15)
  high=max(high,h);low=min(low,h)
  same(snowAt(p.getX(i),p.getZ(i)),0,0)
 }
 assert.ok(high>.12&&low===0)
 const values=[0,0]
 for(const cover of [0,.34,1]){
  ds.settle(cover)
  for(const g of [near,far]){
   const index=g.index.array
   for(let i=0;i<index.length;i+=3){
    const a=index[i],c=index[i+1],d=index[i+2]
    // Independent affine combination of this actual indexed triangle.
    const x=.21*p.getX(a)+.32*p.getX(c)+.47*p.getX(d)
    const z=.21*p.getZ(a)+.32*p.getZ(c)+.47*p.getZ(d)
    const y=.21*p.getY(a)+.32*p.getY(c)+.47*p.getY(d)
    const h=.21*b.getY(a)+.32*b.getY(c)+.47*b.getY(d)
    assert.ok(turfAt(x,z,values)===values)
    same(values[0],y);same(values[1],h)
    same(pastureAt(x,z),y);same(snowAt(x,z),h*.95*cover)
    const bare=ground(x,z)
    if(cover)same(footing(x,z,bare),y+h*.95*cover)
    else assert.equal(footing(x,z,bare),bare)
    if(cover!==1)continue
    n++
    if(p.getX(index[i-i%6])===p.getX(index[i-i%6+3]))uphill++
    else other++
    if(g===near){
     const dx=p.getX(c)-p.getX(a),dz=p.getZ(c)-p.getZ(a),ex=p.getX(d)-p.getX(a),ez=p.getZ(d)-p.getZ(a)
     const dh=b.getY(c)-b.getY(a),eh=b.getY(d)-b.getY(a)
     greatest=max(greatest,.95*hypot(dh*ez-eh*dz,dx*eh-ex*dh)/abs(dx*ez-dz*ex))
    }
   }
  }
 }
 assert.ok(uphill>100&&other>100&&greatest<.14)
 for(const {box:[a,c,d,e]} of cuts()){
  const x=(a+d)/2,z=(c+e)/2
  assert.deepEqual(turfAt(x,z),[ground(x,z),0])
  assert.equal(footing(x,z,-7),-7)
 }
 for(const [x,z] of [[-34,5],[58,4],[15,-34],[8,62]])for(const [a,c] of [[1e-6,0],[0,1e-6]]){
  same(wet(x-a,z-c),wet(x+a,z+c),.00001)
 }
 ds.settle(0)
 assert.deepEqual(Object.values(near.attributes).map(a=>sha(a.array)),before)
 console.log('grid',p.count,'vertices',n,'triangles at 3 covers, max mm',mm(high),'max added grade',+greatest.toFixed(4),'bank bytes',b.array.byteLength)
}

// Build just the cells under the samples. Use falling's real trimesh builder,
// flood and ray query without the village, a camera tick or a renderer.
let ready
async function physics(land,run){
 const R=await (ready??=import('@dimforge/rapier3d-compat').then(async ({default:R})=>{await R.init();return R}))
 const scene=new T.Scene(),mat=new T.MeshBasicMaterial()
 const [main]=[land.near,land.far].map(g=>{
  const m=new T.Mesh(g,mat);m.userData={solid:true,surface:'turf'};scene.add(m);return m
 })
 const phys=bodies(R,{scene},limits),down=V(0,-1,0)
 try{
  phys.survey()
  function build(points){
   for(const [x,z] of points)if(!phys.ready(x,z))phys.build(phys.key(x,z))
   phys.tick(0,{})
  }
  const cast=(x,z)=>phys.cast(V(x,ground(x,z)+1,z),down,3)
  const place=placing({cast:phys.cast,eye:V(),site:true})
  await run({phys,main,build,cast,place,R})
 }finally{phys.close();mat.dispose()}
}
const samplePoints=[[20.57,30.71],[22.2,41.91],[-8.44,-4.76],[2.18,1.84],[-.73,-3.6],
 [-18.19,-10.44],[-26.4,12.14],[27.74,51.32],[48.45,-17.31],[-33.92,-33.76],[57.8,61.74]]
const porch=()=>({...found,site:{...found.site,front:{kind:'porch',floor:[.2,0,4.4,2.2],beam:{z:2}}}})
async function collision(land){
 const loose=[],ds=drifts(loose);ds.settle(0)
 await physics(land,({phys,main,build,cast,R})=>{
  ds.phys=phys
  const holes=cuts().map(({box:b})=>[(b[0]+b[2])/2,(b[1]+b[3])/2])
  const both=[...samplePoints,...holes]
  let rays=0,error=0
  function check(amount,changed){
   assert.equal(ds.settle(amount),changed)
   if(changed)phys.flood()
   build(both)
   for(const [x,z] of samplePoints){
    const h=cast(x,z)
    assert.ok(h&&h.surface==='turf'&&h.mesh===main&&h.normal.y>.6,'ground ray at '+[x,z])
    error=max(error,abs(h.point.y-wet(x,z)));rays++
    if(amount)same(h.point.y,footing(x,z,ground(x,z)),.00002)
   }
   for(const [x,z] of holes)assert.equal(cast(x,z),null)
   assert.ok(error<.00002)
  }
  check(0,false)
  // A sleeping body and its drawing move together even while flood
  // disables the cell. There is no simulation step or impulse.
  const y0=pastureAt(2.18,1.84)+.002
  const board=pose(prop('board',.12,.08,.1),V(2.18,y0,1.84),new T.Quaternion())
  const raw=R.RigidBodyDesc.dynamic().setTranslation(2.18,y0,1.84).setSleeping(true)
  phys.attach(board,phys.world.createRigidBody(raw),[R.ColliderDesc.cuboid(.06,.04,.05).setTranslation(0,.04,0)])
  phys.loose.add(board);loose.push(board)
  function seated(){
   const body=board.body
   assert.ok(body.isSleeping())
   assert.ok(board.root.position.distanceTo(body.translation())<.000002)
   assert.ok(abs(board.root.quaternion.dot(new T.Quaternion().copy(body.rotation()))-1)<.000001)
  }
  check(.31,true);seated();check(.3105,true);check(1,true);seated()
  assert.ok(board.body.translation().y-y0>.02)
  assert.ok(snowAt(2.18,1.84)>.012)
  assert.ok(land.snow.refresh(porch()));check(1,true)
  assert.equal(snowAt(2.18,1.84),0);seated();same(board.body.translation().y,y0,.000002)
  assert.equal(land.snow.refresh(porch()),false);check(1,false)
  assert.ok(land.snow.refresh(found));check(1,true)
  check(.48,true);seated();check(0,true);seated();phys.detach(board)
  // A refile can change the bare positions while keeping the same diagonal.
  const p=main.geometry.attributes.position,old=p.array.slice(),[x,z]=samplePoints[0],y=wet(x,z)
  for(let i=0;i<p.count;i++)if(hypot(p.getX(i)-x,p.getZ(i)-z)<2)p.setY(i,p.getY(i)-.24)
  function refile(){
   p.needsUpdate=true;phys.refile(main);phys.build(phys.key(x,z));phys.tick(0,{})
   same(cast(x,z).point.y,pastureAt(x,z),.00002)
  }
  refile();same(pastureAt(x,z),y-.24,.000002)
  p.array.set(old);refile();same(pastureAt(x,z),y)
  console.log('Rapier',rays,'turf rays,',holes.length,'open cuts per state, max error mm',mm(error),'and refile, sleeping body')
 })
}

function prop(id,w,h,d){
 const root=new T.Object3D(),box=new T.Box3(V(-w/2,0,-d/2),V(w/2,h,d/2))
 return {kind:'loose',id,shown:true,material:'wood',shape:'box',size:max(w,h,d),root,box,foot:.8}
}
function pose(t,p,q){
 t.root.position.copy(p);t.root.quaternion.copy(q);t.root.updateMatrixWorld(true)
 t.home={p:p.clone(),q:q.clone()}
 return t
}
const where=t=>t.root.matrixWorld.clone()
function apart(a,b){
 let max=0
 for(let i=0;i<16;i++)max=Math.max(max,abs(a.elements[i]-b.elements[i]))
 return max
}
function drawer(){
 const rows=new Map()
 return {getItem:k=>rows.get(k),setItem:(k,v)=>rows.set(k,v)}
}
function write(s,ds,items){
 for(const t of items){
  const {p,q}=ds.bare(t)
  assert.ok(s.put(t.id,{kind:'board',at:p.toArray(),turn:q.toArray(),state:'lying'}))
 }
 assert.ok(s.write())
}
function reload(box,items,cover){
 const s=openStore({box})
 assert.ok(s.load())
 const list=items.map(t=>{
  const row=s.thing(t.id),size=t.box.getSize(V())
  return pose(prop(t.id,...size),V().fromArray(row.at),new T.Quaternion().fromArray(row.turn).normalize())
 })
 const ds=drifts(list)
 for(const t of list){const row=s.thing(t.id);ds.read(t,[...row.at,...row.turn])}
 ds.settle(cover)
 return {ds,list,s}
}
const frame=(a,b)=>where(a).invert().multiply(where(b))
function bottom(t){
 const p=V(),q=t.box.max
 let low=Infinity,high=-Infinity
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
  p.set(q.x*i*.48,0,q.z*j*.96).applyMatrix4(t.root.matrixWorld)
  const d=p.y-wet(p.x,p.z)
  low=min(low,d);high=max(high,d)
 }
 return [low,high]
}
function placeOn(t,x,z,cast,place){
 const h=cast(x,z),spot=place.spot(t,h,.32)
 assert.ok(spot&&spot.surface==='turf'&&!spot.crowd)
 return pose(t,spot.p,spot.r)
}

async function stacks(land){
 const empty=drifts([]);empty.settle(0)
 await physics(land,({phys,build,cast,place})=>{
  const sites=[[20.57,30.71],[27.74,51.32],[27.28,51.32],[2.18,1.84],
   [9.35,14.36],[12.45,13.3],[16.16,11.2],[22.46,40.75]]
  const cells=sites.flatMap(([x,z])=>[[x,z],[x-.65,z],[x+.65,z],[x,z-.65],[x,z+.65]])
  function pair(x,z){
   const b=placeOn(prop('board',.50,.073,.33),x,z,cast,place)
   const t=pose(prop('cup',.12,.13,.12),V(.063,.073,-.04).applyMatrix4(where(b)),b.root.quaternion)
   return [b,t]
  }
  let drift=0,rotation=0,penetration=0,returns=0
  function check(t,a){
   const p=a.root.position.distanceTo(t.root.position),q=a.root.quaternion.angleTo(t.root.quaternion)
   drift=max(drift,p);rotation=max(rotation,q)
   assert.ok(p<.0012&&q<.0006,'cold return '+t.id+' '+[p,q])
  }
  build(cells)
  for(const [x,z] of sites){
   const [b,t]=pair(x,z),dry=[where(b),where(t)],rel=frame(b,t)
   // Intentionally register the top first. The support graph must win.
   const ds=drifts([t,b]);ds.phys=phys
   for(const cover of [1,.35,.82,1,0]){
    assert.equal(ds.settle(cover),true)
    assert.equal(ds.settle(cover),false)
    assert.ok(apart(frame(b,t),rel)<1e-6)
    const [low]=bottom(b);penetration=max(penetration,-low)
    assert.ok(low>-.01)
    if(cover===1){
     const store=openStore({box:drawer()})
     write(store,ds,[b,t])
     for(const [i,o] of [b,t].entries()){
      const k=ds.bare(o),base=new T.Matrix4().compose(k.p,k.q,V(1,1,1))
      assert.ok(apart(base,dry[i])<1e-8)
     }
    }
   }
   assert.ok(apart(where(b),dry[0])<1e-8&&apart(where(t),dry[1])<1e-8)
  }
  // This time make the placement on already raised Rapier triangles,
  // save in bare coordinates and load new props from the actual store.
  empty.settle(1);phys.flood();build(cells)
  for(const [x,z] of sites){
   empty.settle(1)
   const list=pair(x,z),box=drawer(),s=openStore({box}),ds=drifts([])
   ds.phys=phys;ds.settle(1)
   write(s,ds,list)
   const records=structuredClone(s.things)
   for(let i=0;i<4;i++){
    const r=reload(box,list,1);returns++
    check(r.list[0],list[0]);check(r.list[1],list[1])
    assert.ok(apart(frame(...r.list),frame(...list))<.0014)
    const held=where(r.list[0])
    r.ds.settle(0)
    const [lo,hi]=bottom(r.list[0])
    assert.ok(lo>-.01&&hi<.022)
    r.ds.settle(1)
    assert.ok(apart(where(r.list[0]),held)<1e-8)
    write(r.s,r.ds,r.list)
    assert.deepEqual(r.s.things,records,'seasonal save drift')
   }
  }
  empty.settle(0)
  console.log('stacks',sites.length,'places,',returns,'cold returns, max mm',mm(drift),'rotation mrad',mm(rotation),'deepest pad mm',mm(penetration))
 })
}

// Use the real registration, recall and recording paths without waking
// a game or an input loop. Only the blur listener needs a stand-in.
function hands(){
 const {addEventListener,removeEventListener}=globalThis
 const box=drawer(),[x,z]=samplePoints[0],y=pastureAt(x,z)+.0025
 let cover=0
 const run=(load,check)=>{
  const store=openStore({box})
  if(load)assert.ok(store.load())
  const walk={data:{x,z,y,vx:0,vz:0,yaw:0},keys:new Set()}
  const game={scene:new T.Scene(),camera:new T.PerspectiveCamera(),store,weather:()=>({snow:cover}),walk,shadow:{ask(){}}}
  const h=reach({game,state:{day:1},save(){},sound(){},walk})
  try{
   const {root,box}=prop('board',.44,.074,.27)
   root.position.set(x,load?y+1:y,z)
   game.scene.add(root)
   const t=h.loose('board',root,{box,mass:1,material:'wood',sort:'board',shape:'box'})
   h.sync();check(h,t,store)
  }finally{h.dispose()}
 }
 try{
  globalThis.addEventListener=globalThis.removeEventListener=()=>{}
  let kept,winter
  run(false,(h,t,s)=>{
   assert.equal(lying.value,0)
   same(t.root.position.y,y)
   cover=1;h.sync();winter=where(t)
   same(lying.value,1)
   assert.ok(t.root.position.y-y>.09)
   h.store(t);assert.ok(s.write());kept=structuredClone(s.thing('board'))
   same(kept.at[1],y,.000501)
  })
  run(true,(h,t,s)=>{
   assert.ok(apart(winter,where(t))<.00051)
   for(const c of [1,.35,0,1,0]){
    cover=c;h.sync()
    assert.equal(lying.value,c)
    if(!c)same(t.root.position.y,kept.at[1])
    h.store(t);assert.deepEqual(s.thing('board'),kept)
   }
  })
 }finally{Object.assign(globalThis,{addEventListener,removeEventListener})}
 console.log('hands.sync and store, cold return and thaw')
}

function weather({near,far,snow}){
 const {position:p,bank:b}=near.attributes,digest=sha(b.array),version=b.version
 const water=(x,z)=>{
  for(let i=0;i<p.count;i++)if(p.getX(i)===x&&p.getZ(i)===z)return b.getX(i)
  assert.fail('missing vertex '+[x,z])
 }
 const at=(id,x,z)=>pose(prop(id,.12,.08,.09),V(x,pastureAt(x,z)+.002,z),new T.Quaternion())
 const fixed=['held','by','peg','aboard','carried','travel','bed','heap','riding'].map((k,i)=>{
  const t=at(k,20.57+.3*i,30.71)
  t[k]=true;return [t,where(t)]
 })
 const t=at('porch',2.18,1.84),dry=where(t),ds=drifts([t,...fixed.map(([s])=>s)])
 ds.settle(0);ds.settle(1)
 const winter=where(t)
 assert.ok(apart(winter,dry)>.018)
 const [x,z,u,v]=step(GATE),open=snowAt(20.57,30.71),path=snowAt(26,50)
 const beech=snowAt(-9.9,-.9),birch=snowAt(20.15,35.75),wall=snowAt(x-v*2.2+u*.17,z+u*2.2+v*.17)
 assert.ok(open>.10&&open<.15)
 for(const h of [beech,birch,wall,path,snowAt(3,2)])assert.ok(h>0&&h<.7*open)
 assert.ok(water(3,2)>water(8,8))
 assert.equal(water(2,1),0);assert.equal(snowAt(2,1),0)
 assert.equal(snowAt(2.25,.22),0);assert.equal(snowAt(4.8,-4.25),0)
 assert.ok(snowAt(5.5,-4.25)>.025&&snowAt(6,-4.25)>snowAt(5.5,-4.25))
 assert.equal(snowAt(...spots.spring),0)
 const [[bx,head],[,end]]=brook
 for(let i=0;i<=92;i++){
  const z=head+(end-head)*i/92
  const mid=bx+.22*Math.sin(z*.7)+.1*Math.sin(z*1.9),half=.27+.07*Math.sin(z*1.9)+.05*Math.sin(z*4.3)
  for(const x of [mid-half,mid,mid+half])assert.ok(snowAt(x,z)<.03,'brook lip '+[x,z])
 }
 assert.equal(water(-17.5,-10),1);assert.equal(snowAt(-17.5,-10),0)
 assert.ok(snowAt(-16,-10)>snowAt(-16.5,-10)&&snowAt(-16.5,-10)>snowAt(-17,-10))
 assert.ok(water(-16,-10)<water(-16.5,-10))
 const next=structuredClone(found)
 next.sole.roof.state='gone'
 assert.ok(snow.refresh(next));assert.ok(ds.settle(1))
 assert.ok(water(2,1)>.2&&snowAt(2,1)>.01)
 next.sole.roof.under='boards'
 assert.ok(snow.refresh(next));assert.ok(ds.settle(1));assert.equal(sha(b.array),digest)
 assert.ok(snowAt(-1,-5.5)>.004)
 next.site.passage={kind:'roof',edge:[-2.65,-5.9]}
 assert.ok(snow.refresh(next));assert.ok(ds.settle(1));assert.equal(snowAt(-1,-5.5),0)
 for(let i=0;i<3;i++){
  assert.ok(snow.refresh(porch()));assert.ok(ds.settle(1));assert.equal(snowAt(2.18,1.84),0)
  assert.ok(apart(where(t),dry)<1e-8&&snowAt(5.08,1.39)>0)
  assert.equal(snow.refresh(porch()),false);assert.equal(ds.settle(1),false)
  assert.ok(snow.refresh(found));assert.ok(ds.settle(1));assert.equal(sha(b.array),digest)
  assert.ok(apart(where(t),winter)<1e-8)
 }
 assert.equal(far.attributes.bank.version,version+9)
 ds.settle(0)
 for(const [s,m] of fixed)assert.equal(apart(where(s),m),0)
 assert.ok(apart(where(t),dry)<1e-8)
 console.log('shelter open, path, beech, birch, wall mm',[open,path,beech,birch,wall].map(mm),'9 changes and thaw')
}

// The shared stand() hook belongs to the integrator. Run "walk" or
// "integrated" after wiring it. A dry-only stand must fail this check.
function walk(){
 const ways=surfaces({solids:trunks},found),ds=drifts([])
 const fixtures=[[2.25,.42,.22],[-.2,-.23,-1.5],[-1.98,0,-4.1],[1,0,-1.5],[2,-2,-5],[-3,0,-4.1]]
 let strides=0
 for(const c of [0,1,.32,0]){
  ds.settle(c)
  let [x,z]=step(0),y=ways.stand(x,ground(x,z),z).y
  for(let i=1;i<=800;i++){
   const [u,v]=step(i/10),a=ways.pass(x,y,z,u,v,PERSON)
   assert.ok(Number.isFinite(a),'pass at '+[u,v,c])
   const s=standing(u,y,v)
   assert.equal(s.id,'ground')
   if(c)same(a,wet(u,v))
   else assert.equal(a,s.y)
   strides++;x=u;z=v;y=a
  }
  for(const [x,y,z] of fixtures){
   const s=standing(x,y,z)
   assert.notEqual(s.id,'ground')
   assert.deepEqual(ways.stand(x,y,z),s)
  }
  const [px,pz]=samplePoints[0],bare=ground(px,pz),s=ways.stand(px,bare,pz)
  assert.equal(ways.sole(s,px,pz,1,snowAt(px,pz))==='snow',!!c)
  const floor=bare+.21
  const remove=ways.add({box:[px-.5,pz-.5,px+.5,pz+.5],y:floor,id:'deck',surface:'wood'})
  assert.equal(ways.stand(px,bare,pz).y,floor)
  remove()
  same(ways.stand(px,bare,pz).y,c?wet(px,pz):bare)
 }
 console.log('walking',strides,'passes, six fixed supports, deck, sole and thaw')
}

// Rebuild the terrain before the previous instance is released. An old
// disposal must not invalidate new samples or double the lift at a seam.
function rebuild(a){
 const ds=drifts([]);ds.settle(1)
 const before=samplePoints.map(([x,z])=>wet(x,z)),b=land()
 try{
  assert.equal(ds.settle(1),true)
  assert.equal(ds.settle(1),false)
  assert.equal(sha(b.near.attributes.bank.array),sha(a.near.attributes.bank.array))
  a.snow.dispose()
  assert.deepEqual(samplePoints.map(([x,z])=>wet(x,z)),before)
  assert.ok(snowAt(...samplePoints[0])>.10)
 }finally{b.dispose();ds.settle(0)}
 console.log('repeat build matched, stale disposal left active field intact')
}

const checks={grid,weather,collision,stacks,hands,walk}
const requested=process.argv.slice(2)
const run=requested.length?requested[0]==='integrated'?Object.keys(checks):requested:['grid','weather','collision','stacks','hands']
follow(found)
const a=land()
try{
 for(const key of run){
  assert.ok(Object.hasOwn(checks,key),'unknown snow test '+key)
  await checks[key](a)
 }
 if(run.includes('weather'))rebuild(a)
}finally{a.dispose()}
for(const [x,z] of samplePoints){
 assert.deepEqual(turfAt(x,z),[ground(x,z),0])
 assert.equal(footing(x,z,-7),-7)
}
if(!run.includes('walk'))console.log('Use "walk" after connecting surfaces.stand to footing.')
