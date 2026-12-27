// Drive registered press, rub and tandem callbacks. Three groups here
// contain CPU buffers only. No canvas, renderer, gameplay loop or files.
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {daily} from '../src/day/daily.js'
import {make} from '../src/day/dwelling.js'
import {joints,position} from '../src/day/dwellingPlan.js'
import {endPoints,rackId} from '../src/day/dwellingWork.js'
import {propSeats} from '../src/day/highRoofCover.js'
import {surfaces,PERSON} from '../src/surfaces.js'
import {follow} from '../src/site.js'
import {found,hash,kept} from '../src/plans.js'

const seen=new Set()
function house(box={getItem(){return this.data},setItem(k,t){this.data=t}}){
 const store=openStore({box})
 if(box.data)assert(store.load())
 follow(store.plan)
 const items=new Map(),v=()=>new Vector3(),scene=new Group()
 function register(id,root,o){
  assert(!items.has(id)&&root.children.length)
  const t={id,root,...o}
  if(typeof t.shape==='function')t.shape({ColliderDesc:{cuboid(...q){
   assert(q.every(a=>a>0&&Number.isFinite(a)))
   return {setTranslation(){return this}}
  }}})
  items.set(id,t);return t
 }
 const hands={ready:true,seats:[],held:null,get:id=>items.get(id),loose:register,press:register,hinge:register,
  take(t){assert(!this.held);this.held=t;t.taken?.();return true},
  refile(root){assert(root.isObject3D)},
  remove(id){const t=items.get(id);if(t===this.held)this.held=null;t.root.removeFromParent();items.delete(id)}}
 const game={hands,scene,store,solids:[],obstacles:[],journey:startJourney(),daily:daily(store),
  camera:{position:v()},dress:m=>m,shadow:{ask(){}},sound(id,g){assert(id&&g>0&&g<=1)}}
 const ways=surfaces(game,store.plan)
 game.walk={ways,data:{x:0,y:0,z:0}}
 const part=make(game,store.plan),tick=()=>part.tick(1/60)
 const unlisten=store.hear((d,p)=>{ways.follow(p);part.refresh(d,p)})
 const state=()=>game.dwelling.report()
 const where=key=>joints(store.plan).find(p=>p.key===key)
 function approach(key){
  const p=where(key),c=store.plan[p.home],Y=c.floors[p.kind==='smoke'?0:1]
  assert(!kept(c,...p.at))
  const steps=[.74,1.05,.45,1.42,2.30]
  if(p.overhead||p.foot)steps.push(-.68,-.92,-1.24)
  for(const d of steps)for(const dx of [0,-.43,.43,.94,1.48,-1.48]){
   const [x,,z]=position(p,dx,0,d),foot=ways.stand(x,Y,z)
   if(x<c.box[0]+c.wall||x>c.box[2]-c.wall||z<c.box[1]+c.wall||z>c.box[3]-c.wall)continue
   if(Math.abs(foot.y-Y)>.1||foot.surface==='wall'||ways.press(x,foot.y,z,PERSON)>0)continue
   const eye=Math.min(Y+1.635,ways.brow(x,Y,z,0,1,.3))
   if(Math.hypot(x-p.at[0],eye-p.at[1],z-p.at[2])>2.5)continue
   game.camera.position.set(x,eye,z);tick();return
  }
  assert.fail('No reach '+key)
 }
 const point=(id,side)=>{
  const t=items.get(id);assert(t,id)
  const place=t.dwellingJoint&&where(t.dwellingJoint)
  const y=(place?.foot||place?.overhead) ? .014 : -.044
  const q=t.root.localToWorld(new Vector3(side*.061,y,.027))
  return {thing:t,point:q,distance:game.camera.position.distanceTo(q)}
 }
 function press(id,side=1){
  const hit=point(id,side),t=hit.thing
  if(t.dwellingJoint){
   seen.add(t.dwellingJoint)
   assert(hit.distance<=t.reach)
   t.root.traverse(o=>{
    if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite))
   })
  }
  if(hands.held){
   assert(t.accepts(hands.held,hit),id)
   assert.notEqual(t.accept(hands.held,hit),false)
  }else assert.notEqual(t.tap(hit),false)
  tick()
 }
 function start(key,m,side=1){
  if(hands.held?.dwellingPiece!==m)press(rackId(m))
  approach(key)
  press('dw.'+key,side)
  assert.equal(state().work[key].side,side)
 }
 function finish(key){
  for(let i=0;i<40;i++){
   const j=state().work[key]
   if(!j)return
   const end=j.ends?.some(n=>n<2)?(j.ends[0]>j.ends[1]?1:0)+'.':''
   press('dw.'+end+key)
  }
  assert.fail(key)
 }
 const fit=(key,m,side)=>{start(key,m,side);finish(key)}
 function second(key){
  const t=items.get('dw.1.'+key),q=state().work[key]
  const position=t.root.localToWorld(v().set(0,0,1)),point=t.root.localToWorld(v())
  game.tandem={camera:{position,getWorldDirection(out){return out.subVectors(point,position).normalize()}}}
  const hit={day:game.journey.now.day,player:2,distance:1,point,thing:t,
   intent:{id:t.id,end:1,mark:q.mark,notch:q.ends[1]}}
  assert(!game.dwelling.cooperate({...hit,day:hit.day+1}))
  assert(!game.dwelling.cooperate({...hit,distance:4}))
  assert(game.dwelling.cooperate(hit));tick()
  assert(!game.dwelling.cooperate(hit))
 }
 function dispose(){
  unlisten();part.dispose();game.daily.dispose()
  assert.equal(items.size+scene.children.length+hands.seats.length+game.obstacles.length,0)
 }
 function reload(){
  const prev=state(),plan=hash(store.plan)
  assert(store.write());dispose()
  const h=house(box)
  assert.equal(hash(h.store.plan),plan)
  assert.deepEqual(h.state().work,prev.work)
  assert.deepEqual(h.state().fitted,prev.fitted)
  return h
 }
 function pull(key,x,y){
  const hit=point('dw.'+key,1)
  hit.thing.rub(x,y,{hit});tick()
 }
 tick()
 return {store,hands,approach,tick,press,fit,start,second,finish,state,pull,dispose,reload}
}

for(const home of ['sole','faggio']){
 let f=house()
 const r='roof.'+home,t='cleat.'+home,p='prop.'+home,c=()=>f.store.plan[home]
 f.fit(p,'beam')
 f.start(t,'beam',-1)
 for(let i=0;i<2;i++){f.press('dw.0.'+t);f.second(t)}
 assert.equal(c().roof.beams,undefined)
 f.press('dw.'+t);assert.deepEqual(c().roof.beams,[[0,'half']])
 assert.equal(f.state().last.helper,2)
 f.fit(t,'beam',1)
 f.start(r,'iron');f.pull(r,0,55)
 assert(c().roof.off)
 const first=c().roof.off
 f.tick();f.tick();assert.equal(c().roof.off,first)
 f.pull(r,-90,0);assert(!f.state().work[r])
 f=f.reload()
 f.fit(r,'iron')
 f.fit(r,'beam')
 assert.equal(c().roof.state,'gone')
 const slots=Object.keys(c().open).filter(k=>Array.isArray(c().open[k].at))
 for(const [i,slot] of slots.entries()){
  f.fit('sky.'+slot,'glass',i?1:-1)
  assert.deepEqual(c().open[slot].size,i?c().open[slot].max:[.6,.9])
 }
 for(const [i,face] of c().firm.faces.entries())f.fit('upper.'+face,i%2?'larch':'slate')
 f.start(r,'slate')
 f.press('dw.'+r);assert(c().roof.on)
 f=f.reload();f.approach(r);f.finish(r)
 assert(!c().roof.on)
 f.fit(t,'iron',-1);f.fit(t,'iron')
 f.fit(r,'larch');f.fit(p,'iron')
 assert.deepEqual([c().roof.under,c().roof.edge,c().roof.moss,c().roof.rain],['poles','thin','brushed','larch'])
 assert(!c().roof.props.length)
 f.dispose()
}
// When the companion loft tool is installed, exercise it through its
// own controls. The earlier build is covered by legal floor/fire deeds
// in highRoof.mjs. Both builds use the same roof module.
if(joints(found).some(p=>p.key==='loft.F.up')){
 let f=house()
 const c=()=>f.store.plan.faggio
 f.fit('loft.F.up','iron')
 const gap=c().rooms.up.gap
 assert(gap)
 for(const p of joints(f.store.plan).filter(p=>p.home==='faggio'&&['prop','roof','cleat'].includes(p.kind))){
  assert(p.at[0]>gap[2])
  for(const [i,a] of endPoints(p).entries()){
   const inward=(i?-1:1)*.088*Math.cos(p.yaw)
   assert(a[0]+inward-.03>gap[2],'trestle inside loft cut')
  }
 }
 f.fit('smoke.F.down','slate')
 f.fit('prop.faggio','beam')
 assert.equal(propSeats(c()).length,1)
 f.fit('cleat.faggio','beam',-1)
 f.fit('roof.faggio','iron');f.fit('roof.faggio','beam')
 for(const face of c().firm.faces)f.fit('upper.'+face,'slate')
 f=f.reload()
 assert.deepEqual(c().rooms.up.gap,gap)
 assert.equal(c().flue.state,'none')
 assert.equal(c().fires[0].kind,'hearth')
 f.fit('roof.faggio','slate')
 f.fit('prop.faggio','iron')
 assert.equal(propSeats(c()).length,0)
 assert.equal(c().roof.under,'poles')
 assert.deepEqual(c().rooms.up.gap,gap)
 f.dispose()
 console.log('Companion loft and hearth controls passed')
}
console.log('High roof hands passed',seen.size,'joints, both tandem lifts, drag cancellation and return')
