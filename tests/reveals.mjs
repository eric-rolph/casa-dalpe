// Small CPU fixtures. No application, asset loader or renderer is booted.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire,registerHooks} from 'node:module'
import * as T from 'three'
import {slopes} from '../src/slabs.js'
import {follow,wallHead} from '../src/site.js'
import {faults,found,GLASS,kept} from '../src/plans.js'
import {openStore} from '../src/store.js'
import {surfaces,PERSON,CAT} from '../src/surfaces.js'
import {faceAt,position,steps} from '../src/day/dwellingPlan.js'
import {fittings} from '../src/day/dwellingFinish.js'
import {shop} from '../src/day/dwellingCraft.js'
import {gestures} from '../src/day/tandemHands.js'

const R=createRequire(import.meta.url)('@dimforge/rapier3d-compat')
await R.init()
// The cell builder imports two snow constants from the landscape.
// Stand in only for that import, without loading the outdoor scene.
const falling=new URL('../src/day/falling.js',import.meta.url).href
const hook=registerHooks({resolve(spec,from,next){
 if(from.parentURL===falling&&spec==='./landscape.js')
  return {url:'data:text/javascript,export const lying={value:0},BEARS=.95',shortCircuit:true}
 return next(spec,from)
}})
const {bodies}=await import(falling).finally(()=>hook.deregister())
const {abs,min,max}=Math,near=(a,b,e=.00002)=>assert(abs(a-b)<e,a+' != '+b)
const stats={deeds:0,loads:0,rays:0,casts:0,refiles:0,steps:0,cellCasts:0}
const samples={
 sole:{face:'S.valley',room:'S.view',slot:'S.valley.hay',light:'S.sky.pass',box:[.65,-8.35,3.85,-5.65],range:'0-245'},
 faggio:{face:'F.wood',room:'F.up',slot:'F.wood.light',light:'F.sky.hill',box:[-7.15,-6.55,-4.35,-2.85],range:'0-314'}
}
const end=(p,d)=>new T.Vector3(...position(p,0,0,d))
function shot(roots,p,l=-1.06,h=.26){
 const a=end(p,l),b=end(p,h),ray=new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b))
 stats.rays++
 return ray.intersectObjects(roots,true)
}

function fixture(){
 let raw,store,fit,ways
 const box={setItem(k,v){raw=v},getItem(){return raw}}
 const root=new T.Group(),filed=new Set(),seats=[],obstacles=[],doors=new Map(),solids=[]
 const hands={seats,ready:true,
  refile(group){
   group.updateWorldMatrix(true,true);stats.refiles++
   for(const mesh of group.children){
    if(!mesh.userData.solid)continue
    if(!group.parent){assert(filed.delete(mesh));continue}
    assert(!filed.has(mesh));filed.add(mesh)
    for(const a of Object.values(mesh.geometry.attributes))assert(a.array.every(Number.isFinite))
   }
  },
  hinge(id,part,opts){
   const o={part,value:0,shape:opts.shape(R)}
   assert(!doors.has(id)&&o.shape.length);doors.set(id,o);return o
  },
  remove(id){assert(doors.delete(id))}
 }
 const game={hands,scene:root,solids,obstacles,dress(){},journey:{now:{day:2}}}
 const materials=shop(game)
 const clean=()=>{
  fit.dispose()
  for(const a of [root.children,obstacles,seats,ways.fixtures])assert.equal(a.length,0,'orphan child')
  assert.equal(filed.size+doors.size,0)
 }
 const start=()=>{
  game.store=store=openStore({box})
  if(raw){assert(store.load());stats.loads++}
  follow(store.plan)
  ways=surfaces(game,store.plan);game.walk={data:{x:0,y:0,z:0},ways}
  fit=fittings(game,materials);fit.refresh(store.plan)
  store.hear((_,p)=>{ways.follow(p);fit.refresh(p)})
 }
 start()
 return {game,root,filed,doors,
  get plan(){return store.plan},get ways(){return ways},
  obj:id=>root.getObjectByName('dw.'+id),
  deed(d){assert.equal(store.deed({by:1,...d}),true,JSON.stringify(d));stats.deeds++},
  refresh(p){follow(p);ways.follow(p);fit.refresh(p)},
  load(){const p=store.plan;assert(store.write());clean();start();assert.deepEqual(store.plan,p)},
  dispose(){clean();materials.dispose()}
 }
}

// The same unindexed triangles that the hand survey sees. A separate
// small Rapier query for each fitted light keeps the CPU fixture bounded.
function collider(f,id){
 const group=f.obj(id);assert(group,id)
 const world=new R.World({x:0,y:0,z:0})
 const list=group.children.map(m=>{
  assert(f.filed.has(m)&&m.userData.solid)
  const a=m.geometry.attributes.position
  const data=R.ColliderDesc.trimesh(a.array.slice(),Uint32Array.from({length:a.count},(_,i)=>i))
  return world.createCollider(data)
 })
 return {hit(p,l=-1,h=.25){
  const a=end(p,l),b=end(p,h),d=a.distanceTo(b),ray=new R.Ray(a,b.sub(a).normalize())
  stats.casts++
  const near=min(...list.map(q=>{const t=q.castRay(ray,d,true);return t<0?Infinity:t}))
  return l+Math.sign(h-l)*near
 },free(){world.free()}}
}

// Exercise tandem's own fallback reach query with a meal on the far
// side of the opening. The fallback has no Rapier cells to consult.
function meal(f,p,far,want){
 const camera=new T.PerspectiveCamera(60,1,.01,4),target=new T.Group()
 camera.position.copy(end(p,-.98));target.position.copy(end(p,far))
 f.root.add(target);camera.lookAt(target.position);camera.updateMatrixWorld(true)
 const thing={id:'co.meal',root:target}
 const game={...f.game,company:{cooperate(){return true},report:()=>({today:{active:[],visits:{}}})},
  daily:{bag:{bread:1}},hands:{state:{},get:()=>thing,
  cast:origin=>({thing,point:target.position,distance:origin.distanceTo(target.position)})}}
 const h=gestures(game,camera,{blocks:()=>false})
 h.start('give','test')
 assert.equal(h.report().target,want?'co.meal':null,'meal ray '+far)
 h.cancel();target.removeFromParent()
}

function frame(f,home,kind){
 const {room,box}=samples[home]
 f.deed(kind==='none'?{do:'frame',room,kind}:{do:'frame',room,box,kind,height:home==='sole'?2.1:2,state:'stands'})
}
function start(f,home){
 f.deed({do:'strip',home})
 f.deed({do:'frame',home,kind:'ring'})
}
function lite(f,slot){
 const home=slot[0]==='F'?'faggio':'sole'
 f.deed({do:'open',slot,size:found[home].open[slot].size,posts:true})
}
function inspect(f,home,dense=false){
 const c=f.plan[home],{face,slot}=samples[home],S=home==='sole'
 const g=GLASS[face],[u,v]=g.at,[y,t]=g.y,m=(u+v)/2
 const frame=f.obj('upper.'+face);assert(frame)
 const at=(x,Y)=>faceAt(c,face,x,Y)
 const hit=(x,Y)=>shot(f.root.children,at(x,Y))
 f.root.updateMatrixWorld(true)
 for(const a of f.root.children)for(const child of a.children)for(const attr of Object.values(child.geometry.attributes))
  assert(attr.array.every(Number.isFinite),a.name)
 const n=dense?23:5
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const x=u+.061+(v-u-.122)*(i+.5)/n,Y=y+.061+(t-y-.122)*(j+.5)/n
  const list=hit(x,Y)
  assert(list.length,'lost glass')
  for(const h of list){
   assert(h.object.userData.surface==='glass'&&h.object.parent===frame,'blocked '+face+' '+[x,Y]+' '+h.object.parent.name)
   near(h.distance,1.118)
  }
 }
 const p=at(m,(y+t)/2),center=at(m,y)
 const a=position(center,0,0,-.28),b=position(center,0,0,.058)
 const w=f.ways
 const sill=w.stand(...a,.001)
 near(sill.y,y);assert.equal(sill.surface,'stone')
 assert(w.press(...a,PERSON)<=0,'reveal depth '+face)
 assert(w.press(...b,PERSON)>0&&w.hit.glass,'glass in walking model')
 assert(w.press(...b,CAT)>0)
 assert(w.blocked(...b,.004))
 near(w.lid(...a),t)
 const qi=position(center,0,0,-.06),qo=position(center,0,0,.16)
 assert(Number.isNaN(w.pass(...qi,qo[0],qo[2],{...CAT,radius:.012,up:2,down:4})))
 assert(Number.isNaN(w.pass(...qo,qi[0],qi[2],{...CAT,radius:.012,up:2,down:4})))
 if(S){
  const eye=c.open['S.valley.eye']
  if(eye.leaf==='hole')for(const x of [2.13,2.22,2.3,2.34])for(const Y of [1.53,1.68,1.816]){
   const hits=hit(x,Y);assert(!hits.length,'eye '+[x,Y]+' '+hits[0]?.object.parent.name)
  }
  if(c.open[slot].leaf==='hole')for(const x of [1.96,2.25,2.32])for(const Y of [.19,.61,.96]){
   const hits=hit(x,Y);assert(!hits.length,'hay '+[x,Y]+' '+hits[0]?.object.parent.name)
  }
 }
 if(!dense)return
 const repaired=c.roof.beams?.some(([i])=>i===1)
 const [X,,Z]=at(g.post,0).at
 const bearing=wallHead(c,X,Z)-(repaired?.3065:.235)
 for(const Y of [t+.1,(t+.173+bearing-.074)/2,bearing-.035]){
  assert(shot([frame],at(g.post,Y),-.22,.2).length,'missing ridge seat '+[home,Y])
 }
 for(const U of [S&&c.open[slot].leaf!=='filled'?1.85-.076:S&&c.open['S.valley.eye'].leaf!=='filled'?2.25-c.open['S.valley.eye'].size[0]/2-.076:g.post,v+.076])
  assert(shot([frame],at(U,(t+c.firm.y)/2),-.22,.2).length,'unseated post '+[home,U])
 for(const U of [u+.005,u+.025,u+.14,m,v-.015,v-.004])for(const Y of [y+.012,y+.18,(y+t)/2,t-.009]){
  const inside=shot(f.root.children,at(U,Y),-.95,-.02)
  assert(!inside.length,'blocked reveal '+[U,Y]+' '+inside[0]?.object.parent.name+' '+JSON.stringify(inside[0]?.point))
 }
 const q=collider(f,'upper.'+face)
 try{
  near(q.hit(p),.058)
  near(q.hit(p,.24,-1),.058)
  for(const X of [u+.001,u+.036,m,v-.036,v-.001])for(const Y of [y+.001,y+.026,(y+t)/2,t-.026,t-.001])
   assert(Number.isFinite(q.hit(at(X,Y))),'unsealed edge '+[X,Y])
 }finally{q.free()}
 meal(f,p,-.095,true);meal(f,p,.22,false)
 if(S&&c.open['S.valley.eye'].leaf==='hole')meal(f,at(2.23,1.65),.21,true)
}

function gables(home){
 const f=fixture(),{face,room,slot,light,range}=samples[home],S=home==='sole'
 const upper=kind=>f.deed({do:'upper',face,kind})
 const clear=()=>{
  assert(!f.obj('upper.'+face));assert(!f.ways.walls.some(q=>q.glass))
 }
 start(f,home);upper('glass')
 inspect(f,home,true)
 for(const [i,inside] of ['white','boards','recessed','half','band'].entries()){
  f.deed({do:'lime',room,inside})
  f.deed({do:'lime',face,depth:['recessed','full','flush','dry','full'][i]})
  inspect(f,home)
 }
 lite(f,slot);inspect(f,home)
 f.load();inspect(f,home,true)
 f.deed({do:'leaf',slot,leaf:'sash',frame:'painted',outer:'two'})
 inspect(f,home)
 f.deed({do:'close',slot});inspect(f,home)
 if(S){
  f.deed({do:'close',slot:'S.valley.eye'});inspect(f,home)
  f.deed({do:'open',slot:'S.valley.eye',size:[.45,.45],posts:true,lintel:'long'})
  inspect(f,home,true)
  lite(f,'S.valley.eye');inspect(f,home)
  f.deed({do:'leaf',slot:'S.valley.eye',leaf:'sash',frame:'white',outer:'two'})
  inspect(f,home)
  const q=collider(f,'light.S.valley.eye')
  try{
   const eye=x=>faceAt(f.plan.sole,face,x,1.63)
   near(q.hit(eye(2.18)),-.32)
   assert(!Number.isFinite(q.hit(eye(2.375))),'duplicate glass at overlap')
   meal(f,eye(2.18),-.13,false)
   meal(f,eye(2.375),-.13,true)
  }finally{q.free()}
  f.deed({do:'leaf',slot:'S.valley.eye',leaf:'hole',frame:'none',outer:'none'})
 }
 f.deed({do:'beam',at:1,home,kind:'new'})
 f.deed({do:'skin',home,under:'boards'})
 for(const id of found[home].firm.faces)if(id!==face)f.deed({do:'upper',face:id,kind:'boards'})
 lite(f,light)
 const cloth=S?[1.64,-7.78,3.64,-5.78]:[-7.12,-5.40,-5.12,-3.30]
 f.deed({do:'frame',room,kind:'cloth',box:cloth,height:2,state:'stands'})
 inspect(f,home,true)
 frame(f,home,'boards');inspect(f,home,true)
 f.deed({do:'skin',home,under:'boards',slabs:'0-28'})
 inspect(f,home)
 f.deed({do:'skin',home,under:'boards',slabs:range})
 f.load();inspect(f,home,true)
 frame(f,home,'none')
 upper('boards');clear()
 upper('stone');clear()
 lite(f,slot)
 f.deed({do:'leaf',slot,leaf:'sash',frame:'white',outer:'slats'})
 upper('glass');inspect(f,home)
 f.load();inspect(f,home)
 upper('stone');assert(f.obj('light.'+slot))
 f.dispose()
 console.log(home,'upper and neighbors passed')
}

function windows(){
 const f=fixture(),w=f.ways
 // Four wall directions and a real through slot for the cat. 'glass' on
 // an ordinary window is a fixed leaf. A glass door is a moving body.
 for(const [slot,kind] of [['S.hill.hay','sash'],['F.wood.light','deep'],['S.field.eye','glass'],['S.valley.eye','pane'],['F.pass.gable','glass'],['S.pass.slit','pane']]){
  const h=slot[0]==='S'?'sole':'faggio',base=found[h].open[slot]
  if(base.leaf==='filled')lite(f,slot)
  const c=f.plan[h],p=faceAt(c,slot,base.at,base.sill+base.size[1]*.38)
  const d=kind==='deep'?-.49:-.32
  const nearPoint=position(p,0,-.05,d-.04),centre=position(p,0,-.05,d),outside=position(p,0,-.05,d+.04)
  const tiny={radius:.003,low:.02,up:0,down:0}
  const probe=()=>w.press(...centre,tiny)
  assert(probe()<=0)
  meal(f,p,.2,true)
  f.deed({do:'leaf',slot,leaf:kind})
  assert(probe()>0&&w.hit.glass)
  assert(w.press(...nearPoint,tiny)<=0&&w.press(...outside,tiny)<=0,'false full-depth barrier')
  meal(f,p,d-.08,true);meal(f,p,d+.11,false)
  const q=collider(f,'light.'+slot)
  try{
   const shift=kind==='sash'||kind==='deep'?.036:.009
   const A=faceAt(c,slot,base.at+shift,base.sill+base.size[1]*.38)
   near(q.hit(A),d);near(q.hit(A,.2,-1),d)
   const [W,H]=base.size
   for(let i=0;i<13;i++)for(let j=0;j<9;j++){
    const p=faceAt(c,slot,base.at+W*((i+.19)/13-.5),base.sill+H*(j+.32)/9)
    assert(Number.isFinite(q.hit(p)),'leaking '+slot+' at '+[i,j])
   }
  }finally{q.free()}
  if(slot==='S.field.eye'){
   const u=faceAt(c,slot,base.at,base.sill)
   const p=position(u,0,0,d-.14),b=position(u,0,0,d)
   assert(w.press(...p,CAT)<=0);assert(w.press(...b,CAT)>0)
   assert(Number.isNaN(w.pass(...p,b[0],b[2],CAT)))
  }
  f.deed({do:'leaf',slot,leaf:'hole'})
  assert(probe()<=0&&!f.obj('light.'+slot))
 }
 const slot='S.pass.door'
 const at=[.565,.02,-1.55],clear=()=>!w.blocked(...at,PERSON.radius)
 assert(clear())
 f.deed({do:'leaf',slot,leaf:'glass'})
 assert.equal(f.doors.size,1)
 assert(!clear()&&typeof w.hit==='function')
 const key='dw.hinge.'+slot
 const door=f.doors.get(key)
 door.value=1.55;assert(clear())
 assert(w.blocked(.96,.02,-1.97,.1))
 f.deed({do:'lime',room:'S.hill',inside:'white'})
 assert.equal(f.doors.get(key),door);assert(clear())
 f.deed({do:'leaf',slot,leaf:'hole'})
 assert(clear()&&!f.doors.size&&!f.game.obstacles.length)
 const c=f.plan.sole
 const walkDoor=()=>{
  let y=.02
  for(let i=0;i<21;i++){
   const x=.87-i*.055
   y=w.pass(x+.055,y,-1.55,x,-1.55)
   assert(Number.isFinite(y),'door blocked at '+x)
  }
  assert(w.lid(.23,.02,-1.55)<=1.781)
 }
 walkDoor()
 // A moving obstacle and a meal surface in the same square retain their
 // heights and their independent removal behavior across re-filing.
 const post=(x,z,r,y)=>Math.hypot(x-2.5,z+2.3)<.19+r&&y>-.01
 const owner={visible:true,name:'table',userData:{surface:'wood'}}
 f.game.obstacles.push(post)
 f.game.solids.push([2.8,-2.7,3.35,-2.1,0,owner,.05,.76]);w.look()
 const remove=w.add({id:'meal bench',box:[1.7,-2.8,2.3,-2.5],y:.39,low:0,surface:'wood'})
 const check=()=>{
  assert(w.blocked(2.5,0,-2.3,.04)&&w.hit===post)
  assert(w.blocked(3,0,-2.45,.08)&&w.hit===owner)
  near(w.stand(3,.7,-2.45).y,.76);near(w.stand(2,0,-2.63).y,.39)
  assert(!w.blocked(3,-2.35,-2.45,.1))
 }
 check()
 f.deed({do:'leaf',slot:'S.field.eye',leaf:'glass'})
 check();walkDoor()
 owner.visible=false;w.look();assert(!w.blocked(3,0,-2.45,.08))
 f.game.obstacles.pop();f.game.solids.pop();remove()
 assert(!w.blocked(2.5,0,-2.3,.04));near(w.stand(2,0,-2.63).y,0)
 assert(w.lid(2,0,-3)<wallHead(c,2,-3))
 f.dispose()
 console.log('six fixed windows, both sides of glass, door swing and obstacles passed')
}

function routes(home){
 const f=fixture(),{room,stair,ladder}=steps[home]
 const [a,b,x,z]=stair,[u,v]=ladder,[low,high]=found[home].floors
 const floor=gap=>f.deed({do:'floor',room,kind:'planks',gap})
 function march(){
  const w=f.ways,X=(a+x)/2
  assert.equal(w.fixtures.filter(s=>s.id==='dw.stair.'+home).length,Math.round((high-low)/.2))
  for(const up of [true,false]){
   let last=up?b-.31:z+.31,y=up?low:high
   for(let i=1;i<=88;i++){
    const next=(up?b-.31:z+.31)+(up?1:-1)*(z-b+.62)*i/88
    y=w.pass(X,y,last,X,next)
    assert(Number.isFinite(y),'step '+home+' '+next+' '+up)
    assert(w.lid(X,y,next)>=y+PERSON.low,'headroom '+home+' '+next)
    last=next;stats.steps++
   }
   near(y,up?high:low)
  }
 }
 for(const kind of ['stair','steel']){
  floor(stair)
  f.deed({do:'levels',home,kind,at:stair})
  march();f.load();march()
 }
 floor([u-.37,v-.08,u+.37,v+.8])
 f.deed({do:'levels',home,kind:'ladder',at:ladder})
 function check(){
  const w=f.ways
  assert(!w.fixtures.some(e=>e.id==='dw.stair.'+home))
  for(const [y,z] of [[low,v+1.15],[high,v-.39]]){
   near(w.stand(u,y,z).y,y)
   assert(w.press(u,y,z,PERSON)<=0&&w.lid(u,y,z)>=y+PERSON.low,'landing '+home)
  }
  assert(Number.isNaN(w.pass(u,high,v-.12,u,v+.01)))
  near(w.stand(u,low,v+.3).y,low)
  assert(w.lid(u,low,v+.3)>high)
  assert(w.blocked(u,low,v+.52,PERSON.radius),'walking through lower rungs '+home)
 }
 check();f.load();check()
 floor();f.deed({do:'levels',home,kind:'slope'})
 near(f.ways.stand(u,high,v+.25).y,high)
 near(f.ways.lid(u,low,v+.25),high-found[home].deck)
 assert(!f.ways.blocked(u,low,v+.52,PERSON.radius))
 f.dispose()
 console.log(home,'stairs and ladder passed')
}

function niche(home){
 const f=fixture(),c=found[home],n=c.niche,S=home==='sole'
 const at=(d,u=n.at,y=n.y)=>S?[u,y,c.cross.z[1]-d]:[c.box[2]-c.wall+d,y,u]
 function check(){
  const w=f.ways
  const wall=d=>{
   const [x,y,z]=at(d)
   return w.walls.some(({box:[a,b,X,Z],low,high})=>a<x&&x<X&&b<z&&z<Z&&low<y&&y<high)
  }
  assert(wall(-.002)&&!wall(.11)&&wall(.24),'niche depth '+home)
  const p=at(-.52,n.at,c.floors[1])
  assert(w.press(...p,PERSON)<=0)
  f.root.updateMatrixWorld(true)
  const dir=new T.Vector3(...(S?[0,0,-1]:[1,0,0]))
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const u=n.at+i*.108,y=n.y+j*.108
   if(!kept(c,...at(0,u,y)))continue
   const ray=new T.Raycaster(new T.Vector3(...at(-.52,u,y)),dir,0,.54)
   stats.rays++
   const hit=ray.intersectObjects(f.root.children,true)[0]
   assert(!hit,'covered niche '+home+' '+[u,y]+' '+hit?.object.parent.name)
  }
 }
 check()
 for(const inside of ['white','half','band','boards']){
  f.deed({do:'lime',room:steps[home].room,inside});check()
 }
 if(S)f.deed({do:'frame',room:'S.hill',kind:'boards',box:[.65,-4.6,2.7,-2.6],height:2.1,state:'stands'})
 else frame(f,home,'boards')
 check();f.load();check()
 f.dispose()
 console.log(home,'niche passed')
}

// The plan has one large sheet between the two houses. Take it out,
// move it across the pass and make sure no stale collision survey remains.
function reuse(){
 const f=fixture()
 for(const h of Object.keys(samples))start(f,h)
 const set=(h,kind)=>f.deed({do:'upper',face:samples[h].face,kind})
 for(const home of ['sole','faggio','sole']){
  const other=home==='sole'?'faggio':'sole'
  set(home,'glass')
  inspect(f,home,true)
  f.load()
  assert(!f.obj('upper.'+samples[other].face))
  assert.equal(f.ways.walls.filter(q=>q.glass).length,1)
  inspect(f,home)
  set(home,'stone')
  assert(!f.ways.walls.some(q=>q.glass))
 }
 f.dispose()
 console.log('single sheet transferred and returned')
}

function references(path){
 const {homes,also}=JSON.parse(readFileSync(path,'utf8'))
 const f=fixture()
 for(const [name,goal] of Object.entries({...homes,...also})){
  const {plan,bad}=faults(goal,{strict:true})
  for(const [reason,d] of bad){
   assert(name==='box'&&reason==='pier'&&d.do==='fire'&&d.room==='S.hill')
   console.log('reference rejected deed',name,reason,d.room,d.do)
  }
  f.refresh(plan)
  for(const w of f.ways.walls){
   assert(w.high>w.low&&w.box.every(Number.isFinite)&&w.box[2]>w.box[0]&&w.box[3]>w.box[1],name+' wall bounds')
  }
  for(const home of Object.keys(samples)){
   const c=plan[home],g=c.upper.pane
   if(!g)continue
   const p=faceAt(c,g.face,(g.at[0]+g.at[1])/2,(g.y[0]+g.y[1])/2)
   const q=collider(f,'upper.'+g.face)
   try{near(q.hit(p),.058)}finally{q.free()}
   assert(f.ways.press(...position(p,0,0,.058),CAT)>0)
  }
  console.log('reference',name,'wall volumes',f.ways.walls.length)
 }
 f.dispose()
}

function provisional(home){
 const f=fixture(),S=home==='sole',sky=S?['S.sky.pass','S.sky.field']:['F.sky.valley','F.sky.hill']
 start(f,home)
 const check=()=>{
  const c=f.plan[home],bent=f.obj('rafters.'+home)
  assert(bent)
  f.root.updateMatrixWorld(true)
  for(const [id,o] of Object.entries(c.open)){
   if(!['plank','hole'].includes(o.leaf))continue
   for(const u of [-.48,0,.48])for(const v of [.045,.54,.99]){
    const p=faceAt(c,id,o.at+u*o.size[0],o.sill+v*o.size[1])
    assert(!shot([bent],p,-.78,.12).length,id+' obstructed by a temporary timber')
   }
  }
 }
 check()
 for(const face of found[home].firm.faces)f.deed({do:'upper',face,kind:'boards'})
 for(const slot of sky)lite(f,slot)
 f.deed({do:'skin',home,under:'boards'})
 frame(f,home,'boards')
 function through(){
  check()
  const c=f.plan[home]
  for(const id of sky){
   const o=c.open[id],s=slopes(c).find(q=>q.uv(...o.at)[1]<=q.V)
   const [u,v]=s.uv(...o.at)
   for(const dx of [-.23,.12,.24])for(const dy of [-.36,-.16,.21,.37]){
    const A=new T.Vector3(...s.at(u+dx,v+dy,-.36)),B=new T.Vector3(...s.at(u+dx,v+dy,.28))
    const ray=new T.Raycaster(A,B.sub(A).normalize(),0,.64)
    stats.rays++
    const hits=ray.intersectObjects(f.root.children,true)
    assert(hits.length&&hits.every(i=>i.object.userData.surface==='glass'),'sky '+[id,dx,dy]+' '+hits.map(i=>i.object.parent.name))
   }
  }
  const [a,b,x,z]=c.box,X=(a+x)/2,Z=(b+z)/2
  assert(f.ways.lid(X,c.floors[1],Z)<=wallHead(c,X,Z),'missing sarking')
 }
 through();f.load();through()
 for(const slot of sky)f.deed({do:'close',slot})
 check()
 for(const slot of sky)assert(!f.obj('light.'+slot))
 f.dispose()
 console.log(home,'ring, studs and both slopes passed')
}

// Use the same transparent meshes and cell rebuild path as reach.refile.
// Only the cell under each sample is needed. There are no loose bodies.
function survey(home){
 const f=fixture(),{face,slot}=samples[home],g=GLASS[face]
 const p=faceAt(f.plan[home],face,(g.at[0]+g.at[1])/2,(g.y[0]+g.y[1])/2)
 const h=f.game.hands,phys=bodies(R,f.game,{x:[-10,6],z:[-11,1]})
 const refile=h.refile
 h.refile=group=>{refile(group);phys.refile(group)}
 function check(want){
  const [x,,z]=position(p,0,0,.058)
  phys.build(phys.key(x,z));phys.world.step()
  assert(phys.ready(x,z))
  for(const [a,b] of [[-.92,.21],[.21,-.92]]){
   stats.cellCasts++
   const A=end(p,a),B=end(p,b),d=A.distanceTo(B)
   const hit=phys.cast(A,B.sub(A).normalize(),d)
   if(!want){assert.equal(hit,null);continue}
   assert.equal(hit?.surface,'glass',face)
   near(hit.distance,abs(a-.058))
   assert.equal(hit.mesh.parent.name,'dw.upper.'+face)
  }
 }
 try{
  start(f,home)
  f.deed({do:'upper',face,kind:'glass'})
  phys.survey();check(true)
  lite(f,slot);check(true)
  f.deed({do:'upper',face,kind:'stone'});check(false)
  f.deed({do:'upper',face,kind:'glass'});check(true)
  f.dispose();check(false)
  assert.equal(phys.sources.length,0)
 }finally{phys.close()}
 console.log(home,'transparent cells filed and cleared')
}

for(const home of Object.keys(samples)){
 gables(home);niche(home);routes(home);provisional(home);survey(home)
}
windows()
reuse()
if(process.argv[2])references(process.argv[2])
console.log('Reveals passed',stats,'peak KiB',process.resourceUsage().maxRSS)
