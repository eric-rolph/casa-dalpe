import * as T from 'three'
import {may} from '../plans.js'
import {sites,feed} from './waterLineSite.js'
import {cable} from './waterLineFlex.js'
import {waterWare} from './waterLineWare.js'

const coil='wl.coil',old='old-tap',quarter=Math.PI/2
const {min,max,abs,hypot}=Math
const V=(...p)=>new T.Vector3(...p)
const level=n=>Number.isFinite(n)?max(0,min(n,1)):0
const signature=t=>JSON.stringify([t.style,t.installed,t.base,t.outside,t.raised])

// A rolled branch carried by the hands, a check valve at each take-off
// and a single supply. Winter owns the spring and every vessel fill.
// The only saved water outside that ledger is rain still in the tubs.
export function waterLine(game,plan){
 const {store,daily,hands,journey}=game,art=waterWare(game)
 const rain=daily.book('water.line',{barrel:{},tub:{}})
 const book=daily.book('winter'),pressed=new WeakMap(),used=new WeakSet()
 const installed=new Map(),world=V(),opening=V()
 let closed=false,busy=false,epoch=0,layout,rack,drain,shoe,line,lineKey
 let loose=null,flex=null,aligned=null,unlocked=null
 let depth=0,wet=0,live=new Set()
 const ends=()=>plan.site.water.ends
 const end=k=>ends().find(e=>e.kind===k)
 const spring=()=>game.winter?.source?.()===true
 const current=k=>spring()&&!!end(k)?.runs
 const another=()=>spring()&&ends().some(e=>e.kind!==old&&e.runs)
 const day=()=>journey.now.day
 const remaining=()=>5-ends().filter(e=>e.kind!==old).length
 const caught=t=>{
  const r=rain[t.kind]
  return t.installed&&r?.full===true&&r.x===t.at[0]&&r.z===t.at[1]&&Number.isSafeInteger(r.day)&&r.day<=day()
 }
 const free=()=>hands.ready!==false&&!hands.held&&!loose&&!hands.get(coil)
 const place=root=>root.getWorldPosition(world).toArray()
 const names=(id,root)=>game.name?.(id,root)
 function sound(at,clip,gain=.53){
  world.fromArray(at)
  game.sound?.(clip,gain*(hands.near?.(world)??1),{pan:hands.pan?.(world)??0})
 }
 function stroke(t){
  const g=hands.grip
  return g?.thing===t&&!g.waterDone?level((g.waterPull||0)/g.waterTravel):0
 }
 function version(){
  return [epoch,day(),Number(spring()),book.line,book.bucket,daily.count('water')].join('/')
 }

 // Use the original contact as the ticket. Two fingers cannot both act
 // on the same open latch. A controller can also hold this hit from grab
 // to contact, after its own reach and line-of-sight check.
 function press(owner,root,material,centre,size,act,options={}){
  const id=root.name,half=V(...size).multiplyScalar(.5),mid=V(...centre)
  const box=new T.Box3(mid.clone().sub(half),mid.clone().add(half))
  const pair=!!options.pair
  function valid(hit){
   if(!hit)return true
   const seen=pressed.get(hit)
   return (!hit.thing||hit.thing===thing)&&!used.has(hit)&&
    (seen===undefined||seen===version())&&
    (hit.player==null||hit.player===1||pair&&hit.player===2&&hit.thing===thing&&seen!==undefined&&hit.day===day())
  }
  function run(hit,held){
   if(closed||busy||hands.get(id)!==thing||!valid(hit))return false
   const by=hit?.player===2?2:1
   if(held?by!==1||hands.held!==held||!options.accepts?.(held):by===1&&!!hands.held)return false
   if(hit)used.add(hit)
   busy=true
   try{
    const result=act(held,place(root),by)
    if(result)epoch++
    return !!result
   }finally{busy=false}
  }
  names(id,root)
  const thing=hands.press(id,root,{material,box,shape:'box',size:max(...size),mass:0,small:true,
   waterPair:pair,sign:options.sign,
   grabbed(hit){if(hit&&!pressed.has(hit))pressed.set(hit,version())},
   act:hit=>run(hit,null),
   rub(dx,dy,g){
    if(g.waterDone||g.thing!==thing||!Number.isFinite(dx+dy))return
    g.waterTravel=options.travel||36
    g.waterX=(g.waterX||0)+dx;g.waterY=(g.waterY||0)+dy
    g.waterPull=options.lift?abs(g.waterY)+.24*abs(g.waterX):hypot(g.waterX,g.waterY)
    if(g.waterPull>=g.waterTravel){g.waterDone=true;run(g.hit,null)}
   },
   accepts:other=>!closed&&other&&hands.get(id)===thing?options.accepts?.(other)||null:null,
   accept:(other,hit)=>!!other&&run(hit,other)})
  owner.controls??=[]
  owner.controls.push(thing)
  return thing
 }
 function remove(o){
  if(!o)return
  // remove() on the hand side detaches its root, so release the entire
  // tree of geometries before detaching individual controls.
  art.retire(o.root)
  for(const t of o.controls||[]){hands.remove(t.id,true);names(t.id,null)}
  o.unstand?.()
 }
 function stand(o,foot,surface){
  if(!foot)return
  const [x,z,w,d,h]=foot
  const p=o.root.localToWorld(V(x,0,z)),side=abs(Math.sin(o.root.rotation.y))>.5
  const dx=(side?d:w)/2,dz=(side?w:d)/2
  o.unstand=game.walk?.ways?.add({id:o.root.name+' foot',surface,low:p.y-.035,y:p.y+h,
   box:[p.x-dx,p.z-dz,p.x+dx,p.z+dz]})
 }

 // The spool in transit has the standard loose-body save record. A
 // successful union consumes that record in the same deed as the fitting.
 function wind(keep=false){
  if(!loose)return
  const root=loose.root
  hands.remove(coil,keep);art.retire(root);names(coil,null)
  flex?.dispose();flex=null;loose=null;aligned=null
 }
 function carry(at,restore=false){
  if(loose||hands.get(coil)||!restore&&(!free()||remaining()<1))return false
  const g=art.carry(at)
  names(coil,g)
  loose=hands.loose(coil,g,{sort:coil,material:'brass',mass:1.48,shape:'box',
   box:new T.Box3(V(-.16,0,-.093),V(.16,.318,.096)),grip:'bail',gripAt:[0,.292,0],
   gripAxis:[1,0,0],hand:[.212,-.13,-.541],hold:[.212,-.13,-.541],
   gripTurn:new T.Quaternion().setFromEuler(new T.Euler(.16,-.41,-.07))})
  if(restore||hands.take(loose)){flex=cable(game,layout);return true}
  wind();return false
 }
 function reel(held,at){
  if(held&&held!==loose)return false
  if(loose)wind()
  else if(!carry(place(rack.spool)))return false
  sound(at,'tie');game.shadow?.ask(at,.65)
  return true
 }
 function set(d,at,by,action,minutes){
  // No optimistic geometry or inventory edits. store.deed broadcasts
  // synchronously and may re-enter refresh before this call returns.
  const month=journey.now.month
  d={do:'water',by,...d}
  if(store.plan!==plan||may(plan,d,month)!==true)return false
  if(store.deed(d,{month})!==true)return false
  if(store.plan!==plan)refresh(d,store.plan)
  if(d.from===coil)wind(true)
  unlocked=aligned=null
  if(minutes)journey.worked(minutes)
  sound(at,action==='drained'?'stone':'metal',.61)
  game.shadow?.ask(at,1.15)
  daily.emit('plumbed',{kind:d.end||'drain',action,by})
  return true
 }
 function sluice(_,at,by){
  const drain=!plan.site.water.drain
  return set({drain},at,by,drain?'drained':'stopped',drain?2.1:.25)
 }
 function pin(_,at,by){
  if(!end(old)){
   // A dry old connection is folded away by plans whenever there is
   // another take-off. Prime the spring there first, or refit dry alone.
   if(!spring()&&ends().length)return false
   return set({end:old,at:[...layout.old],runs:spring()},at,by,'joined',.74)
  }
  // Leave the winter hose under its own reel. Even a repaired tap can
  // only be lifted after a second outlet actually has running water.
  if(!another()||book.line)return false
  if(unlocked!==old){unlocked=old;sound(at,'metal',.36);return true}
  return set({end:old,gone:true},at,by,'lifted',.65)
 }
 function turn(t,at,by){
  const e=end(t.kind)
  if(!e)return false
  return set({end:t.kind,at:[...e.at],runs:!e.runs},at,by,e.runs?'closed':'opened',.14)
 }
 function join(t,held,at,by){
  const e=end(t.kind)
  if(!e){
   // An empty hand can also turn the brass ears before fetching a roll.
   if(!held){
    aligned=aligned===t.key?null:t.key
    sound(at,'metal',.31);return true
   }
   if(held!==loose||remaining()<1)return false
   // A repaired but isolated old assembly is still useful. The plan
   // would discard it as dry on the very first branch. Keep its hose
   // and tap intact until there is pressure at that assembly.
   if(end(old)&&!end(old).runs&&(book.line||book.tap))return false
   // Ease the opposed dogs past one another, then push the ferrule
   // home. A second touch works with a mouse, a key or a single thumb.
   if(aligned!==t.key){
    aligned=t.key;held.yaw=(held.yaw||0)+quarter
    sound(at,'metal',.4);return true
   }
   return set({end:t.kind,at:[...t.at],runs:t.kind==='trunk',from:coil},at,by,'joined',1.45)
  }
  if(held)return false
  // A service pull under pressure first shuts the local stop. Pull the
  // ears of a shut union round, then draw out the freed roll.
  if(e.runs)return turn(t,at,by)
  if(unlocked!==t.key){unlocked=t.key;sound(at,'metal',.33);return true}
  if(!set({end:t.kind,gone:true},at,by,'lifted',.52))return false
  if(by===1&&free())carry(at)
  return true
 }

 function parked(o){
  if(o.t.kind!=='tap')return null
  const bucket=hands.get('bucket')
  if(!bucket||bucket.held||hands.held===bucket||bucket.travel||bucket.peg)return null
  const {position:p,quaternion:q}=bucket.root
  if(q.x*q.x+q.z*q.z>.08||abs(p.y-o.t.base[1]-.044)>.1)return null
  opening.set(0,.25,0).applyQuaternion(q).add(p)
  o.mouth.getWorldPosition(world)
  return (opening.x-world.x)**2+(opening.z-world.z)**2<.132**2?bucket:null
 }
 function acceptsVessel(o,h){
  if(!h||!current(o.t.kind)||!game.winter?.fillAt)return null
  if(h.id==='bucket'||h.id==='canister'||game.winter?.waterCart?.(h)===true)return 'fill'
  return null
 }
 function draw(o,held,at,by){
  const t=o.t
  if(!current(t.kind)){
   if(held||!caught(t))return false
   // One dip from the last rain. It is still outside the pantry until
   // the hand dips here. Reopening the household cannot collect it again.
   if(daily.count('water')>=Number.MAX_SAFE_INTEGER)return false
   rain[t.kind].full=false
   daily.give('water');daily.save();journey.worked(.16)
   sound(at,'water',.52)
  }else{
   // Exactly one owner of the transfer. Never also pour into the bag
   // when a bucket stands here or a can has taken the stream.
   const recipient=held||parked(o)
   if(!game.winter?.fillAt||recipient&&!acceptsVessel(o,recipient))return false
   const prior=recipient?.id==='canister'?recipient.keep?.()?.n:daily.count('water')
   if(game.winter.fillAt(recipient,{at,by,kind:t.kind})!==true)return false
   // Winter can acknowledge a full vessel so it stays in the hand.
   // This is not a second draw for listeners.
   if(recipient?.id==='canister'&&recipient.keep?.()?.n===prior||
      recipient?.id==='bucket'&&daily.count('water')===prior)return true
  }
  daily.emit('drew',{kind:t.kind,by})
  return true
 }

 function mount(t){
  const o=art.fitting(t)
  o.t=t;o.stamp=signature(t)
  const paired={pair:true}
  o.join=press(o,o.joint,'brass',[0,0,.029],[.217,.136,.102],
   (h,p,n)=>join(t,h,p,n),{travel:49,accepts:h=>!t.installed&&h===loose?(aligned===t.key?'place':'turn'):null})
  if(t.installed){
   stand(o,t.foot,t.style==='inside'?'tin':'wood')
   o.valve=press(o,o.handle,'brass',[0,.005,.04],[.124,.099,.263],(_,p,n)=>turn(t,p,n),paired)
   const dip=(h,p,n)=>draw(o,h,p,n),fill={pair:true,sign:'fill',accepts:h=>acceptsVessel(o,h)}
   press(o,o.mouth,'brass',[0,-.029,0],[.129,.17,.123],dip,fill)
   if(o.bung)o.cock=press(o,o.bung,'brass',[0,-.021,.03],[.135,.135,.129],dip,fill)
  }
  return o
 }
 function rebuild(){
  layout=sites(plan)
  const key=JSON.stringify(layout.rack)
  if(rack?.stamp!==key){
   remove(rack);rack=art.stock(layout.rack);rack.stamp=key
   stand(rack,[0,-.061,.554,.15,.765],'wood')
   press(rack,rack.root,'wood',[0,.534,.016],[.532,.419,.28],reel,
    {sign:'take',accepts:h=>h===loose?'place':null})
  }
  const cut=JSON.stringify([layout.ditch,layout.toe])
  if(drain?.stamp!==cut){
   remove(drain);drain=art.drain(layout);drain.stamp=cut
   drain.control=press(drain,drain.gate,'wood',[0,.301,0],[.268,.184,.149],sluice,{pair:true,lift:true,travel:50})
  }
  const original=JSON.stringify([layout.old,!!end(old)])
  if(shoe?.stamp!==original){
   remove(shoe);shoe=art.original(layout.old,!!end(old));shoe.stamp=original
   shoe.control=press(shoe,shoe.pin,'brass',[0,.053,.049],[.153,.17,.13],pin,{lift:true,travel:47})
  }
  for(const [key,o] of installed){
   const next=layout.sockets.find(t=>t.key===key)
   if(!next||signature(next)!==o.stamp){
    remove(o);installed.delete(key)
    if(unlocked===key)unlocked=null
    if(aligned===key)aligned=null
   }
  }
  for(const t of layout.sockets)if(!installed.has(t.key))installed.set(t.key,mount(t))
  const route=JSON.stringify([layout.spring,...layout.sockets.filter(t=>t.installed).map(t=>[t.key,t.at,t.style])])
  if(route!==lineKey){
   if(line)art.retire(line)
   lineKey=route;line=art.line(feed(plan,layout))
  }
 }
 function collect(o){
  const t=o.t,k=t.kind
  if(k!=='barrel'&&k!=='tub')return
  if(!rain[k]||typeof rain[k]!=='object'||Array.isArray(rain[k]))rain[k]={}
  const r=rain[k]
  if(r.full===true&&!caught(t)){r.full=false;daily.save()}
  if(!t.outside||!wet||depth||r.day===day()||r.full===true||current(k))return
  Object.assign(r,{day:day(),x:t.at[0],z:t.at[1],full:true});daily.save()
 }
 function motion(k){
  const open=plan.site.water.drain,gate=stroke(drain.control)
  art.pose(drain.control,'lift',.117+.201*(open?1-gate:gate),k)
  drain.water(wet,open)
  if(!another()||book.line){if(unlocked===old)unlocked=null}
  const pulled=unlocked===old||!end(old)
  art.pose(shoe.control,'z',-(pulled?1.31:0)-.67*stroke(shoe.control),k)
  if(hands.held!==loose)aligned=null
  flex?.pose(hands.held===loose?loose:null,installed.get(aligned),!line)
  rack.spool.visible=remaining()>0&&!loose
  for(const o of installed.values()){
   const {t,join,valve}=o,latched=t.installed?unlocked!==t.key:aligned===t.key
   art.pose(join,'z',quarter*(latched?stroke(join):1-stroke(join)),k)
   if(!valve)continue
   const on=!!end(t.kind)?.runs,running=on&&spring()
   art.pose(valve,'y',quarter*(on?stroke(valve):1-stroke(valve)),k)
   if(o.cock)art.pose(o.cock,'y',quarter*max(stroke(o.cock),o.cock.down||0),k)
   collect(o)
   const bucket=running&&parked(o)
   o.flow(hands.time||0,running,caught(t),depth,bucket?opening.y-t.base[1]-.031:null)
  }
 }
 function tick(dt){
  if(closed)return
  const sky=game.weather?.()
  wet=level(sky?.rain);depth=level(sky?.snow??sky?.flakes)
  art.rain.value=wet
  motion(1-Math.exp(-max(0,dt)*16))
  // A main valve can change without a water deed. Mirror only rising
  // edges of new branches. Winter announces the original tap itself.
  for(const o of installed.values()){
   const t=o.t
   if(!t.installed)continue
   if(current(t.kind)){
    if(!live.has(t.kind)){live.add(t.kind);daily.emit('watered',{id:t.kind})}
   }else live.delete(t.kind)
  }
 }
 function refresh(deed,nextPlan){
  if(closed)return
  const before=plan
  plan=nextPlan||store.plan
  if(before===plan&&deed)return
  // The ledger rebuilds all records on every deed. Keep stable press
  // roots and the buried main across unrelated repairs and valve turns.
  epoch++
  rebuild()
  for(const kind of live)if(!current(kind))live.delete(kind)
  if(!deed){aligned=unlocked=null;motion(1)}
 }
 function report(){
  return {drain:plan.site.water.drain,source:spring(),running:another(),original:!!end(old),
   available:remaining()-(loose?1:0),carried:!!loose&&hands.held===loose,loose:!!loose,
   outlets:[...installed.values()].filter(o=>o.t.installed).map(({t})=>({
    kind:t.kind,open:!!end(t.kind)?.runs,running:current(t.kind),rain:caught(t),outside:t.outside
   }))}
 }
 function dispose(){
  if(closed)return
  closed=true
  wind(true)
  for(const o of installed.values())remove(o)
  installed.clear();remove(shoe);remove(rack);remove(drain)
  if(line)art.retire(line)
  art.dispose()
 }

 rebuild()
 if(store.thing(coil)?.kind===coil&&remaining()>0)carry(place(rack.spool),true)
 for(const e of ends())if(e.kind!==old&&current(e.kind))live.add(e.kind)
 tick(0);motion(1)
 return {tick,refresh,dispose,report}
}
