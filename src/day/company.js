import {figure} from './figures.js'
import {makeLife,nameOf,people,ids} from './companyLife.js'
import {layout,makeYard} from './companyYard.js'
import {makeFeet} from './companyFoot.js'
import {supperRoom} from './companyHome.js'

// Player numbers never occupy a neighbour slot. A second pointer can only
// relay a real, in-reach hand hit on these shared objects. The host keeps
// the seat, departures, personal effects, both nails and the moving crate.
export function shareable(key){
 if(typeof key!=='string')return false
 if(key==='co.row'||key==='co.meal'||key==='co.sheet')return true
 const [prefix,verb,n,...tail]=key.split('.')
 return prefix==='co'&&!tail.length&&['hello','gift','cup'].includes(verb)&&ids.includes(n)
}

// One visitor is speaking with you at a time. A second person can be
// working or eating, with their own end of the bench and their own parcel.
// Tests use an empty figure factory. In play every body comes from craft.
export function make(game,plan,load=figure){
 const {journey,daily,walk,hands}=game,off=[]
 const l=layout(plan,()=>plan)
 let dirty=true,gone=false,seated=false,selected=null,choice=null,owner=null,previous=null
 const changed=sound=>{
  dirty=true
  if(sound)game.sound(sound,.61)
 }
 const life=makeLife(daily,journey,()=>plan,changed),{s}=life
 const yard=makeYard(game,life,l,press,()=>plan)
 let room=null,primary=null,secondary=null,other=null
 const feet=makeFeet(game,life,l,load,hello,changed,()=>plan,()=>room,yard.pocket)
 const otherHouse=()=>s.pair?.way==='two'&&!life.residence().pending?life.joinedHome():null
 function destinations(){
  const t=s.today
  room=secondary&&t?.setting?.home===secondary.home?secondary:primary
  if(t?.setting&&(t.setting.key!==room?.key||!life.current(t.setting.id))){
   life.fold();room=primary
  }
 }
 function survey(){
  primary=supperRoom(game,plan)
  other=otherHouse()
  secondary=other&&other!==primary?.home?supperRoom(game,plan,other):null
  destinations()
 }
 function clear(){choice=null;owner=null;dirty=true}
 function dawn(){
  if(life.wake()||previous!==s.today){
   previous=s.today;clear();seated=false;selected=null;dirty=true;survey()
  }
 }
 function choose(){
  const t=s.today
  if(life.ready(t.focus))return t.focus
  for(const id of t.active)if(life.ready(id))return id
  return null
 }
 function sitting(){
  if(walk.seat?.id!==l.seat.id)return false
  const {x,z}=walk.data
  return Math.hypot(x-l.seat.x,z-l.seat.z)<.16
 }
 function sync(){
  if(!dirty||gone)return
  dirty=false
  if(otherHouse()!==other)survey()
  else destinations()
  feet.sync()
  selected=choose()
  if(owner&&(owner!==selected||!life.ready(owner)||choice==='hand'&&(!sitting()||!life.willing(owner))))clear()
  yard.paint(selected,seated,choice,room,secondary)
 }
 function hello(id,by=1){
  if(gone||by!==1&&by!==2)return false
  dawn()
  const v=life.visit(id)
  if(!v?.here||!life.current(id))return false
  if(by===2)return !v.hello&&life.welcome(id,by)
  clear()
  if(!v.hello)return life.welcome(id,by)
  if(v.goal!=='bench')return life.sit(id)
  return life.focus(id)
 }
 function press(key,by=1){
  if(gone||by!==1&&(by!==2||!shareable('co.'+key)))return false
  const today=s.today
  dawn()
  if(today!==s.today)return false
  const id=choose()
  // Contact with the second object has to be deliberate. A change of
  // partner, standing up, another touch or a reload cancels the first.
  const armed=id===owner?choice:null
  if(by===1)clear()
  if(key==='sheet'){feet.retry();return life.sheet(by)}
  if(key.startsWith('decline.'))return life.decline(key.slice(8))
  if(key.startsWith('cup.'))return life.cup(key.slice(4),by)
  if(key.startsWith('gift.'))return life.offer(key.slice(5),by)
  if(key==='cover'||key==='place'||key==='cottage'){
   const host=key==='cottage',site=host?secondary:room,who=host?life.resident():id
   if(!site||yard.crate?.thing.held)return false
   if(host&&(today.setting||!life.ready(who)||!life.visit(who).here))return false
   const menu=!today.setting&&Object.hasOwn(game,'table')?game.table?.report?.()?.plate:null
   return life.invite(site,who,menu?.key)
  }
  if(key==='satchel')return !!life.diner()&&life.goodbye(life.diner().id)
  if(key==='nuts'||key==='twine'||key==='finish')return life.afterDish(key)
  if(key==='meal'){
   const guest=life.diner()
   return life.share(by,!!guest&&!guest.served)
  }
  if(key==='row')return life.field(by)
  if(key==='lift'){
   if(s.parked){delete s.parked;daily.save()}
   game.sound('crate',.42);return true
  }
  if(key==='placed'){
   const crate=yard.crate
   if(!crate||s.pair?.id!==crate.owner)return false
   const way=l.where(crate.mesh.position,plan.site?.home)
   if(way==='one'&&people[crate.owner].home.apart)return false
   return life.move(way)
  }
  if(key.startsWith('tools.'))return life.tools(key.slice(6))
  if(key==='bench'){
   if(!walk.seat){
    if(hands.sitOn)hands.sitOn(l.seat)
    else walk.sit(l.seat)
   }
   if(id&&life.visit(id).goal!=='bench')life.sit(id)
   return true
  }
  if(key==='unpin'){
   const n=s.pair?.id
   if(!n||!life.ready(n)||yard.crate?.thing.held)return false
   life.focus(n)
   if(armed!=='part'){choice='part';owner=n}
   return true
  }
  if(!id||!feet.loaded(id))return false
  switch(key){
  case 'return':return armed==='part'&&!yard.crate?.thing.held&&life.part(id)
  case 'bag':return life.goodbye(id)
  case 'mark':return life.remember(id)
  case 'hang':return life.hang(id)
  case 'loop':
   if(!sitting()||!life.willing(id))return false
   if(armed!=='hand'){owner=id;choice='hand';game.sound('cloth',.36)}
   return true
  case 'palm':return armed==='hand'&&sitting()&&life.hand(id)
  case 'coat':return life.stay(id)
  case 'hammer':return life.nail(id)
  case 'key':return life.settle(id)
  default:return false
  }
 }
 function tick(dt){
  if(gone)return
  if(previous!==s.today||previous.day!==journey.now.day)dawn()
  sync()
  feet.tick(Math.min(.18,Math.max(0,dt)),choice,selected,yard.crate)
  const sit=sitting()
  if(seated!==sit){
   seated=sit;dirty=true
   if(!sit&&choice==='hand')clear()
  }
  if(sit&&selected&&life.beside(selected)){
   const v=life.visit(selected),a=s.people[selected]
   if(!v.sat||a.close&&!a.sat)life.sit(selected)
  }
  sync()
 }
 // A single optional notebook entry. It never proposes a relationship.
 // A personal choice is named only after the player touched its own object.
 function guide(){
  if(gone)return null
  const t=s.today,id=choose()
  const hint=(k,label)=>{
   const at=hands.get('co.'+k)?.root.position
   return at?{at:at.toArray(),label}:null
  }
  const over=hands.hover?.thing?.id
  if(over==='co.cover'||over==='co.place')return t.setting?
   hint(over.slice(3),'Fold the cloth away'):hint(over.slice(3),'Set two places in '+(room?.home==='sole'?'Sole':'Faggio'))
  if(over==='co.cottage'&&secondary)return hint('cottage','Have supper at '+nameOf(life.resident())+'’s')
  if(over==='co.satchel')return hint('satchel',life.resident()===t.setting?.id?'Walk back together':'See them off')
  if(over==='co.nuts')return hint('nuts','Shell the hazelnuts together')
  if(over==='co.twine')return hint('twine','Make a bundle for the fire')
  if(over==='co.finish')return hint('finish',life.diner()?.piece==='nuts'?'Lift off the shells':'Pull the other end')
  if(s.pair?.way&&over==='co.tools.'+s.pair.id){
   return hint('tools.'+s.pair.id,s.pair.atHome?'Fold up for work by the beech':'Spread the cloth for work at home')
  }
  if(over?.startsWith('co.cup.')){
   const n=over.slice(7)
   if(ids.includes(n))return hint('cup.'+n,(s.calls.includes(n)?'Turn down ':'Call for ')+nameOf(n)+(s.calls.includes(n)?'’s cup':''))
  }
  if(choice==='part')return hint('return','Give back the nail and part as friends')
  if(choice==='hand')return hint('palm',owner==='jaco'?'Take the place beside Jaco':'Take '+nameOf(owner)+'’s hand')
  if(yard.crate&&!s.pair.way){
   const who=yard.crate.owner
   return hint('crate.'+who,people[who].home.apart?'Carry Nadia’s crate to the other house':'Carry the crate to either house')
  }
  for(const n of t.active)if(life.current(n)&&!life.ready(n))return hint('hello.'+n,'Greet '+nameOf(n))
  if(t.row&&!t.row.done)return hint('row','Take the other end')
  if(id&&s.pair?.id===id){
   if(hands.get('co.hammer'))return hint('hammer','Fit a nail beside your coat')
   if(hands.get('co.coat'))return hint('coat','Make room for '+nameOf(id)+'’s coat')
   if(hands.get('co.key')&&(life.visit(id).ate||life.visit(id).work||life.visit(id).remember))return hint('key','Look at the key together')
  }
  if(id){
   const v=life.visit(id)
   if(v.brings&&!v.carried)return hint('gift.'+id,'Unwrap '+nameOf(id)+'’s parcel')
   if(life.beside(id)&&s.people[id].days>=2&&!v.remember)return hint('mark','Look at what '+nameOf(id)+' brought')
   if(!v.served&&life.nextMeal())return hint('meal','Pass the dish')
   if(!t.row)return hint('row','Lend a hand by the beech')
   if(!seated)return hint('bench','Sit together')
  }
  if(!t.active.length&&t.day>1)return hint('sheet','Hang out the white sheet')
  return null
 }
 const report=()=>({...life.snapshot(),focus:selected,seated,gesture:choice,
  supper:room&&{home:room.home,room:room.room,at:room.at.slice(),stand:room.stand.slice(),reuse:room.reuse},
  walkers:feet.report(),at:yard.targets(),crate:yard.crate?.mesh.position.toArray()||null})
 function cooperate(hit){
  const t=hit?.thing,d=hit?.distance
  if(gone||(hit?.player??hit?.by)!==2||!Number.isFinite(d)||d<0||d>(t?.reach??2.75))return false
  if(hit.day!=null&&hit.day!==journey.now.day)return false
  dawn();sync()
  if(!t||!shareable(t.id)||hands.get(t.id)!==t||t.shown===false)return false
  return t.act(hit)===true
 }
 const api=game.company=Object.freeze({report,cooperate,offering:()=>[l.table-.22,l.T+.003,l.z+.04],present:id=>life.current(id)&&!life.visit(id).declined&&!life.visit(id).sling})
 for(const event of ['built','heated','watered','picked','cooked','served','stirred','invited']){
  off.push(daily.on(event,e=>{if(!gone){dawn();life.notice(event,e)}}))
 }
 off.push(daily.guide('company',guide))
 off.push(journey.hear?.((event,now)=>{
  if(gone)return
  if(event==='night')dawn()
  if(event==='light'&&now==='night'&&!walk.seat&&!choice)life.evening()
 }))
 dawn();sync()
 return {
  tick,
  refresh(deed,next){
   if(gone)return
   const before=plan
   plan=next||game.store.plan;life.rehome(before);dirty=true;survey();feet.refresh()
  },
  dispose(){
   if(gone)return
   gone=true
   for(const f of off)f?.()
   feet.dispose();yard.dispose()
   if(game.company===api)delete game.company
  }
 }
}
