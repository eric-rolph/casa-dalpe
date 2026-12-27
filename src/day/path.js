import * as T from 'three'
import {ground} from '../site.js'
import {patches,stage,grow,skins} from './pathPlants.js'
import {roe} from './pathRoe.js'
import {birds} from './pathBirds.js'
import {pollinators} from './pathInsects.js'

const {exp,hypot,min,max,sin,PI}=Math
const isCap=p=>p.kind==='cep'||p.kind==='gold'
const validMap=o=>o&&typeof o==='object'&&!Array.isArray(o)
const picked=(book,p)=>Number.isSafeInteger(book.picked[p.id])?book.picked[p.id]:0
const cropId=p=>'path.pick.'+p.id
const ready=(book,p,day)=>{
 const last=picked(book,p)
 return last<1||last>day||day-last>=p.rest
}
const labels={
 porcini:'Twist out the porcini',chanterelle:'Lift the chanterelles',hazelnut:'Gather hazelnuts',
 thyme:'Pinch off thyme',rosehip:'Pick rose hips',mint:'Pinch off mint',garlic:'Gather ramsons',
 apple:'Pick a wild apple',quince:'Pick a quince',berry:'Pick blackberries',bilberry:'Pick bilberries'
}

// A bed keeps growing after its cutting moves into the household pantry.
// The book holds just the last harvest of each bed and a few animal sites.
// No poses, elapsed times, spawned items or copies of the pantry.
export function make(game,plan){
 const {scene,camera,hands,daily,journey,walk}=game
 const book=daily.book('path',{picked:{},coverDay:0,cover:-1,birdsDay:0,birds:{},called:0})
 const root=new T.Group(),skin=skins(game),woods=[],inHand=[]
 root.name='path.woodland';root.userData.solid=false;root.userData.surface='turf'
 game.name?.(root.name,root);scene.add(root)
 const beds=patches.map(p=>{
  const group=new T.Group(),y=ground(p.x,p.z)
  group.name='path.bed.'+p.id;group.userData.solid=false;group.userData.surface=p.tree?'bark':'turf'
  root.add(group)
  if(p.tree&&walk.ways?.add){
   const {x,z}=p
   woods.push(walk.ways.add({id:'path.wood.'+p.id,box:[x-.12,z-.12,x+.12,z+.12],low:y-.08,y:y+1.76,surface:'bark'}))
  }
  return {p,group,y,ready:false,handle:null,body:null,fruit:null,stage:null,at:null,bend:0,
   range:p.tree?Infinity:p.kind==='hazel'||p.kind==='hip'||p.kind==='bramble'?27:14}
 })
 const byId=new Map(beds.map(b=>[b.p.id,b]))
 const deer=roe(game,root,book),flock=birds(game,root,book),insects=pollinators(game,root,beds)
 let day=-1,month=0,season='',ledger=null,closed=false,phase=0

 function detach(b){
  if(b.preview){b.preview.removeFromParent();b.preview=null;b.ready=false}
  if(!b.handle)return
  const t=b.handle
  b.handle=null;b.ready=false;b.bend=0
  if(hands.get(t.id)===t)hands.remove(t.id,true)
  t.root.removeFromParent()
 }
 function clear(b){
  detach(b)
  b.group.clear()
  b.body?.dispose();b.distant?.dispose();b.fruit?.dispose()
  b.growth=b.distant=b.body=b.fruit=null
 }
 function gather(b,t){
  const p=b.p,now=journey.now
  if(closed||b.handle!==t||!b.ready||hands.held||!ready(book,p,now.day)||
    day!==now.day||ledger!==book.picked||b.stage!==stage(p,now)||hands.get(t.id)!==t)return false
  if(camera.position.distanceToSquared(t.root.position)>2.96**2)return false

  // The pick commits before effects or listeners. A second finger, a stale
  // hover or a reload mid-gesture cannot take another copy of this fruit.
  book.picked[p.id]=day
  const n=p.kind==='apple'?2:1
  daily.give(p.key,n);daily.save()
  detach(b)
  const piece=t.root
  piece.userData.touch=undefined;piece.userData.solid=false
  root.add(piece)
  inHand.push({piece,at:piece.position.clone(),lift:0,twist:isCap(p)?.8:p.tree?-.46:.25})
  journey.worked(isCap(p)?.24:p.tree?.18:.12)
  game.sound(isCap(p)?'root':p.kind==='hazel'?'leaves':'pluck',isCap(p)?.48:.57)
  insects.picked(b);flock.rustle(p);deer.rustle(p.x,p.z)
  daily.emit('picked',{key:p.key,n})
  return true
 }

 function attach(b){
  const {p,at,fruit}=b
  const cut=new T.Mesh(fruit,skin.skin)
  cut.name=cropId(p);cut.userData.solid=false;cut.userData.surface='fruit'
  cut.receiveShadow=true;cut.position.fromArray(at)
  b.group.add(cut)
  if(!hands.press){b.preview=cut;b.ready=true;return}
  let t
  // A ray sensor for the whole little cluster. No physical wall for a
  // rolling bucket or the barrow. A near miss can also use hands.small.
  const r=isCap(p)?.207:p.kind==='mint'||p.kind==='garlic'?.17:p.kind==='thyme'?.12:.1
  const options={brief:true,small:true,size:2*r,reach:2.75,material:'fruit',grip:'tap',
   shape:R=>[R.ColliderDesc.ball(r).setSensor(true)],
   when:()=>!closed&&b.handle===t&&b.ready,
   act:()=>gather(b,t),
   rub(dx,dy,grip){
    if(closed||b.handle!==t||!grip)return
    const pull=grip.pluck??={x:0,y:0}
    pull.x+=dx;pull.y+=dy
    const span=isCap(p)?24:p.tree?21:16
    b.bend=min(1,hypot(pull.x,pull.y)/span)
    if(b.bend>=1)gather(b,t)
   }
  }
  t=hands.press(cut.name,cut,options)
  b.handle=t;b.ready=true
 }
 function setBed(b,now,winter,reset){
  const p=b.p,s=stage(p,now),changed=b.stage!==s||b.winter!==winter
  if(changed){
   clear(b)
   Object.assign(b,grow(p,s,winter),{stage:s,winter})
   if(b.body){
    const m=new T.Mesh(b.body,skin.leaf)
    m.name='path.growth.'+p.id;m.receiveShadow=true;m.castShadow=p.tree||p.kind==='hazel'
    m.userData.solid=false;m.userData.surface=p.tree?'bark':'turf'
    b.group.add(m);b.growth=m
    if(m.castShadow&&day!==-1)game.shadow?.ask([p.x,b.y,p.z],p.tree?2.5:1.45)
   }
  }
  const on=!!b.fruit&&ready(book,p,now.day)
  if(b.ready&&(!on||reset))detach(b)
  if(on&&!b.ready)attach(b)
 }
 function lower(){
  for(const h of inHand)h.piece.removeFromParent()
  inHand.length=0
 }
 function seasonAt(now,all=false){
  if(!validMap(book.picked))book.picked={}
  if(!validMap(book.birds))book.birds={}
  const reset=ledger!==book.picked||day!==now.day||season!==now.season||month!==now.month
  if(!reset&&!all)return
  lower()
  for(const b of beds)setBed(b,now,now.season==='winter',reset)
  ledger=book.picked;day=now.day;month=now.month;season=now.season
  if(reset){
   deer.dawn(now,plan?.site);flock.dawn(now,id=>byId.get(id));insects.dawn()
  }
 }

 // An interrupted pull springs back. A picked cluster comes up close
 // enough to see the underside and follows the hand below the picture.
 const thumb=new T.Vector3()
 function handsAt(dt){
  for(let i=inHand.length-1;i>=0;i--){
   const h=inHand[i],m=h.piece
   const k=h.lift=min(1,h.lift+dt*1.85)
   if(k===1||camera.position.distanceToSquared(h.at)>4.1**2){
    m.removeFromParent();inHand.splice(i,1);continue
   }
   thumb.set(.119,-.097-.54*max(0,(k-.68)/.32)**2,-.55)
   thumb.applyQuaternion(camera.quaternion).add(camera.position)
   m.position.lerpVectors(h.at,thumb,T.MathUtils.smoothstep(k,0,.77))
   m.position.y+=.083*sin(k*PI)
   m.rotation.set(k*.28,h.twist*sin(k*PI),-.42*k)
  }
  for(const b of beds){
   if(!b.bend||!b.handle)continue
   if(hands.grip?.thing!==b.handle)b.bend*=exp(-dt*17)
   if(b.bend<.002)b.bend=0
   const m=b.handle.root
   m.rotation.set(0,b.bend*(isCap(b.p)?.47:.15),b.bend*.16)
  }
 }
 function hint(){
  const p=walk.data
  if(closed||p.room)return null
  let best=null,d=Infinity
  for(const b of beds){
   if(!b.ready||daily.count(b.p.key)>0)continue
   const partner=b.p.key==='thyme'&&(daily.count('porcini')||daily.count('rosehip'))||
    b.p.key==='porcini'&&daily.count('thyme')
   const w=hypot(p.x-b.at[0],p.z-b.at[2])-(partner?4:0)
   if(w<d){best=b;d=w}
  }
  return best?{at:[...best.at],label:labels[best.p.key]}:null
 }
 const unguide=daily.guide('path',hint)
 function tick(dt=0){
  if(closed)return
  dt=min(.1,max(0,dt))
  const now=journey.now,p=walk.data
  if(day!==now.day||month!==now.month||season!==now.season||ledger!==book.picked)seasonAt(now)
  phase+=dt
  const t=game.world?.now??phase
  for(const b of beds){
   const dx=b.p.x-p.x,dz=b.p.z-p.z
   const d2=dx*dx+dz*dz
   b.group.visible=d2<=b.range*b.range
   if(b.distant&&b.group.visible){
    if(d2>81)b.growth.geometry=b.distant
    else if(d2<64)b.growth.geometry=b.body
   }
  }
  handsAt(dt);deer.tick(dt,t,p,now);flock.tick(dt,t,p,now);insects.tick(dt,t,p,now)
 }
 function report(){
  return {day,month,season,carrying:inHand.length,
   patches:beds.map(b=>({id:b.p.id,kind:b.p.name,key:b.p.key,base:[b.p.x,b.y,b.p.z],stage:b.stage,
    at:b.at?[...b.at]:null,handle:b.handle?.id||null,ready:b.ready,last:picked(book,b.p),
    flowers:b.nectar.length+(b.ready?b.tips.length:0)})),
   ...deer.report(),...flock.report(),insects:insects.report()}
 }
 const api=Object.freeze({report,fieldCall:flock.fieldCall})
 game.path=api
 seasonAt(journey.now);tick(0)
 return {tick,refresh(deed,next){
  if(closed)return
  plan=next||game.store.plan||plan
  seasonAt(journey.now,true)
 },dispose(){
  if(closed)return
  closed=true;unguide();lower()
  insects.dispose();flock.dispose();deer.dispose()
  for(const b of beds)clear(b)
  for(const remove of woods)remove()
  skin.dispose()
  if(game.find?.(root.name)===root)game.name(root.name,null)
  root.removeFromParent();root.clear()
  if(game.path===api)delete game.path
 }}
}
