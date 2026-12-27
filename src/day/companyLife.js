import {requested,lodging} from './companyStay.js'

// Who comes over the beech path. Colours belong to the enamel, not to a
// replacement wardrobe. A mark is the little object each person leaves behind.
const neighbour=(age,trade,mark,colour,brings,helps,withWhom,home=null)=>Object.freeze({
 age,trade,mark,colour,brings,helps,withWhom,home,
 court:!!home && age>=19 && age<=35
})
// The reason for a second visit differs from what they do once they live here.
// Their two jobs alternate with household work. Nadia keeps her own roof.
const own=(piece,a,b,key,apart=false)=>Object.freeze({piece,a,b,key,apart})
export const people=Object.freeze({
 teresa:neighbour(66,'chestnuts','key',0xca9b49,'hazelnut','apple','mireille'),
 aldo:neighbour(58,'joinery','double-v',0x78546a,'wood','wood','noemi'),
 viola:neighbour(30,'botany','orchid',0xb6573b,'thyme','berry','marta',own('press','press leaves','turn pots','thyme')),
 jaco:neighbour(24,'roads','gloves',0xca7234,'wood','wood','aldo',own('seat','fit a joint','sand the step','wood')),
 noemi:neighbour(24,'soundboards','fork',0x933f2b,'bread','rye','aldo',own('fork','turn spruce','plane a board','bread')),
 delfina:neighbour(25,'anchovies','spoke',0x5586a4,'soup','water','ornella',own('barrel','wipe the rim','lay an extra place','soup')),
 boubacar:neighbour(27,'herd','king',0x365890,'cream','cream','costanzo',own('bell','mend a strap','wrap curds','cream')),
 nadia:neighbour(33,'frescoes','lamp',0x723e61,'bread','water','arben',own('pigments','grind colour','wash brushes','water',true)),
 arben:neighbour(35,'dry wall','pebble',0x496b8d,'hazelnut','wood','lihua',own('walnut','dress a stone','wind the line','hazelnut')),
 zaira:neighbour(22,'bees','comb',0x488c78,'apple','water','viola',own('hive','wire a frame','fill a saucer','apple')),
 marta:neighbour(29,'wolf tracks','map',0x595650,'porcini','porcini','viola'),
 costanzo:neighbour(64,'cattle','bell',0x834b36,'cream','cream','boubacar'),
 lihua:neighbour(41,'slate','slabs',0x536473,'rye','wood','arben'),
 irma:neighbour(69,'nursing','bandage',0xa5655c,'soup','bean','mireille'),
 mireille:neighbour(72,'sewing','seam',0xb68832,'bean','rye','irma'),
 ada:neighbour(19,'forestry','ties',0xa7392c,'berry','squash','tobia'),
 tobia:neighbour(22,'engineering','peg',0x2f6754,'rye','wood','ada'),
 ornella:neighbour(52,'shop','parcel',0x863c3b,'coffee','bean','teresa'),
 beppe:neighbour(47,'channels','gate',0x5d773e,'water','water','arben')
})
export const ids=Object.freeze(Object.keys(people))
export const seasons=['autumn','winter','spring','summer']
export const seasonOf=now=>4*(Math.max(1,now.year||1)-1)+Math.max(0,seasons.indexOf(now.season))
const dishes=['skillet','pancake','risotto','tea','jam','gnocchi','tart','cake','salad','polenta','pasta']
const foods=[...dishes,'bread','soup','coffee','apple','berry','hazelnut','cream','squash','bean','rye','thyme','porcini']
const parcelFor=['boubacar','noemi','costanzo','mireille','nadia']
const trips=[
 // The neighbours need no permission from the player's progress. Leave blank
 // mornings too. All first meetings fit in the shortest six-night seasons.
 [[],['teresa'],[],['aldo'],['viola'],['jaco'],[],['teresa','aldo']],
 [['jaco'],['marta'],[],['aldo','noemi'],['ornella'],['noemi'],[],['boubacar'],['teresa']],
 [['arben','beppe'],['delfina'],[],['viola'],['beppe'],['nadia'],[],['arben']],
 [['zaira'],['boubacar','costanzo'],['ada','tobia'],['nadia'],['lihua','aldo'],[],['arben','lihua'],['marta'],[],['beppe']],
 [[],['boubacar','costanzo'],['irma'],['teresa','mireille'],['delfina','lihua'],['zaira'],[],['viola','marta']]
]
const canVisit=(id,t)=>!(id==='ada'&&t.season!=='summer'||
 (id==='zaira'||id==='lihua')&&t.season==='winter'||id==='arben'&&Math.round(t.month)===8)
function away(id,t){
 const m=Math.round(t.month)
 switch(id){
 case 'zaira':return m===4
 case 'jaco':return t.season==='winter'&&t.night%4===3
 case 'noemi':return t.season==='spring'&&t.night%4===1
 case 'delfina':return t.index%4<2&&t.day%4>=2
 case 'boubacar':return t.season==='summer'&&t.night%3!==2
 case 'viola':return t.index%4<2&&t.night%5===3
 case 'nadia':return t.season==='summer'&&t.night%2===1
 case 'arben':return m===8
 default:return false
 }
}
const empty=()=>({met:0,visits:0,days:0,ends:0,last:0,inSeason:-1,credit:0,close:0,sat:0,hung:0})
const serial=n=>Number.isSafeInteger(n)&&n>=0?n:0
const portion=k=>foods.includes(k)?k:null
const nameOf=id=>id[0].toUpperCase()+id.slice(1)

// The only clock is the journey. No arrival, gesture or gift depends on the
// frame rate. A walk can finish after a reload, with the same named recipient.
export function makeLife(daily,journey,plan,changed){
 const s=daily.book('company',{v:1,people:{},today:null,calls:[],pair:null,parcel:null,
  deliveries:0,kept:[],field:{},heard:{},lastMeal:null,homeDays:0})
 const p=id=>s.people[id]||(s.people[id]=empty())
 const visit=id=>s.today.visits[id]
 const current=id=>s.today.active.includes(id)&&visit(id)?.goal!=='leave'
 const pair=id=>s.pair?.id===id?s.pair:null
 const resident=()=>s.pair?.way?s.pair.id:null
 const save=()=>{daily.save();changed()}
 function update(sound='',work=0,event='',payload={}){
  if(work)journey.worked(work)
  save()
  if(sound)changed(sound)
  if(event)daily.emit(event,payload)
  return true
 }
 function goal(v,to){
  if(v.goal===to)return
  if(to!=='supper'&&s.today.setting?.id===v.id)delete s.today.setting
  if(to==='supper')v.sling=true
  v.goal=to;v.here=false
  if(to==='bench'){
   const other=s.today.active.some(n=>n!==v.id&&visit(n).goal==='bench'&&!visit(n).chair)
   v.chair=other?1:0
  }else delete v.chair
 }
 // The nearer end of the bench is the only place a hand can be offered.
 // When two friends sit down, asking the farther one to come over makes
 // them exchange seats along separate aisles, on foot.
 function nearer(id){
  const v=visit(id)
  if(v.goal!=='bench'||!v.chair)return
  for(const n of s.today.active){
   const o=visit(n)
   if(n!==id&&o.goal==='bench'){o.chair=1;o.here=false}
  }
  v.chair=0;v.here=false
 }
 function ready(id){return current(id)&&!!visit(id).hello}
 // 'home' and joinedHome remain the chosen address in existing saves
 // and reports. Only the surveyed visit point is a walking destination.
 function joinedHome(){return requested(plan(),s.pair?.way)}
 let checked,wayAt,address
 function residence(){
  const site=plan(),way=s.pair?.way
  if(checked!==site||wayAt!==way){
   checked=site;wayAt=way;address=lodging(site,way)
  }
  return address
 }
 const destination=()=>residence().visit
 function countDay(id,kind){
  const t=s.today,a=p(id)
  if(a.last===t.day)return
  a.last=t.day;a.shared=kind
  if(a.inSeason!==t.index){a.inSeason=t.index;a.credit=0}
  if(a.credit<3){a.credit++;a.days++}
 }
 function creditWork(id,kind){
  const v=visit(id),a=p(id)
  if(!v.work){v.work=kind;a.ends++;countDay(id,'work')}
  a.lastWork=kind
 }
 function helpers(){
  const t=s.today
  const known=ids.filter(id=>s.people[id]?.met&&canVisit(id,t)&&id!==resident())
  known.sort((a,b)=>p(b).days-p(a).days||p(b).ends-p(a).ends)
  return known.length?known:['teresa']
 }
 function book(id,why,first=false){
  const t=s.today
  if(!ids.includes(id)||visit(id)||id===resident()&&why!=='home'||!canVisit(id,t)&&why!=='home')return false
  const a=p(id),b=people[id]
  // The gift remembers a meal. A cook who served soup sees a loaf to go
  // with it next time, never an automatic withdrawal from the pot.
  // Friends sometimes walk up for the company. They take their place on
  // the bench empty-handed, and can still eat or help just as on other days.
  const quiet=a.hung&&a.visits%4===3&&!pair(id)?.nail&&s.parcel!==id&&why!=='supper'
  const comesWith=why==='home'||quiet?null:a.meal==='soup'?'bread':a.meal==='bread'?'soup':
    id==='teresa'&&a.visits%3===1?'apple':id==='viola'&&a.visits%2?'berry':b.brings
  const v=t.visits[id]={id,why,goal:why==='home'?(s.pair.atHome?'craft':'field'):'turn',here:false,hello:why==='home',
   brings:comesWith,slot:-1,carried:false}
  if(why==='home')v.job=housework(id)
  else if(quiet)v.quiet=true
  if(first)t.waiting.unshift(id);else t.waiting.push(id)
  return true
 }
 function fill(){
  const t=s.today
  while(t.waiting.length&&t.active.length<2){
   const id=t.waiting.shift(),v=visit(id)
   v.slot=t.active.some(n=>visit(n).slot===0)?1:0
   t.active.push(id)
   const i=s.calls.indexOf(id);if(i>=0)s.calls.splice(i,1)
  }
 }
 function housework(id){
  const t=s.today,o=people[id].home,n=s.homeDays
  if(s.pair.atHome)return {kind:n%2?o.a:o.b,key:o.key}
  if(n>=8&&n%3===2)return {kind:'morning pot',key:'coffee'}
  if(t.season==='winter'&&n%3===0)return {kind:'split beech',key:'wood'}
  if(s.heard.watered&&n%3===0)return {kind:'fill pail',key:'water'}
  return {kind:n%2?o.a:o.b,key:o.key}
 }
 function wake(){
  const now=journey.now
  if(s.today?.day===now.day)return false
  const opening=!s.today&&now.day===1
  const index=seasonOf(now),day=now.day,night=now.nights??(s.today?.index===index?s.today.night+1:0)
  const t=s.today={day,night,season:now.season,index,month:now.month,visits:{},active:[],waiting:[],sheet:false}
  const h=resident(),r=s.pair
  // A thread on the new stud is their answer. They finish their own work
  // first. Asking twice is never required.
  if(r?.nail&&!r.crate&&day>r.nail&&r.settled){r.crate=day}
  if(h){
   t.away=away(h,t)||r.way==='valley'&&day%2===0
   if(!t.away){s.homeDays++;book(h,'home')}
  }
  if(!h&&r?.nail&&day>r.nail&&(!r.crate||r.crate===day))book(r.id,'crate')
  for(const id of s.calls)book(id,'cup')
  if(s.sheet){callSheet();s.sheet=false}
  const row=trips[index===0?0:1+(index-1)%4]
  let who=row[night]||[]
  if(!who.length&&night>=row.length&&night%3===1)who=[helpers()[(day+index)%helpers().length]]
  // Beyond the first circuit there are still new reasons to walk up.
  if(index>=5&&night===2&&!who.length)who=[['irma','mireille'],['viola','marta'],['beppe','mireille'],['ada','tobia']][index%4]
  if(t.season==='summer'&&night===5)who=['ada','tobia']
  for(const id of who)book(id,'path')
  if(index>=4&&night===0&&r&&!r.way)book(r.id,'bench')
  if(r&&!r.way&&night===4)book(r.id,'bench',true)
  if(s.parcel&&night===5)book(s.parcel,'parcel',true)
  // A blank first morning is part of the initial scene. Keep the first
  // write for an actual action or a complete place and time checkpoint.
  fill()
  if(opening&&!t.active.length)changed()
  else save()
  return true
 }
 function evening(){
  // Nobody is called away from the bench. A visitor who has finished two
  // pieces can rinse a cup and walk back with the last of the daylight.
  for(const id of s.today.active){
   const v=visit(id)
   if(v.here&&v.work&&v.ate&&v.goal!=='leave'&&v.goal!=='supper'&&!pair(id))goodbye(id)
  }
 }
 function callSheet(){
  const t=s.today,known=helpers();t.sheet=true
  const best=known.find(id=>!visit(id))||known[0]
  // On the first morning a single small load comes down. After that someone
  // comes with a friend, including people never yet met at the table.
  book(best,'sheet',true)
  if(p(best).met){
   const other=people[best].withWhom
   if(!book(other,'sheet',true))for(const n of known)if(book(n,'sheet',true))break
  }
  // The same sheet becomes a work party as the valley gets to know the
  // house. Two at a time on the path. Each farewell makes room at the table.
  if(s.kept.length>=2){
   const offset=t.index%known.length
   const around=[...known.slice(offset),...known.slice(0,offset)]
   for(const n of around){
    if(t.waiting.length+t.active.filter(current).length>=4)break
    if(!book(n,'sheet'))continue
    if(t.waiting.length+t.active.filter(current).length<4)book(people[n].withWhom,'sheet')
   }
  }
  fill()
 }
 function decline(id){
  if(!current(id)||visit(id).hello)return false
  const v=visit(id)
  v.declined=true;goal(v,'leave')
  return update('cloth',0,'declined',{id})
 }
 function sheet(by=1){
  const t=s.today
  if(t.sheet&&by!==1)return false
  if(t.sheet){
   t.sheet=false;s.sheet=false
   for(const id of t.active)if(visit(id).why==='sheet'&&!visit(id).hello)decline(id)
   t.waiting=t.waiting.filter(id=>{
    if(visit(id).why!=='sheet')return true
    delete t.visits[id];return false
   })
  }
  else if(t.active.length===2){s.sheet=true;t.sheet=true}
  else callSheet()
  return update('cloth')
 }
 function cup(id,by=1){
  const t=s.today
  if(!ids.includes(id)||!s.people[id]?.met||id===resident())return false
  const i=s.calls.indexOf(id)
  if(i>=0&&by!==1)return false
  if(i>=0){
   s.calls.splice(i,1)
   if(visit(id)?.why==='cup'&&t.waiting.includes(id)){
    t.waiting.splice(t.waiting.indexOf(id),1);delete t.visits[id]
   }
  }else{
   s.calls.push(id)
   // An upside-down cup may also be turned while the owner is still
   // here. The same person never walks in twice on the same day.
   if(!visit(id)&&t.active.length<2){book(id,'cup',true);fill()}
  }
  return update('ceramic')
 }
 function welcome(id,by=1){
  const t=s.today,v=visit(id)
  if(!current(id)||!v.here)return false
  if(v.hello)return by===1&&focus(id)
  const a=p(id)
  v.hello=true;v.welcomedBy=by;a.visits++
  if(!a.met){a.met=t.day;a.sign=id==='zaira'||id==='boubacar'?Math.min(3,t.index):0}
  if(id==='viola'&&plan().site?.begin==='basket'&&!a.last)countDay(id,'basket')
  if(id==='jaco'&&plan().site?.begin==='tools')a.drawknife=true
  if(!t.focus||!ready(t.focus))t.focus=id
  if(id==='ornella'&&!s.parcel&&s.deliveries<parcelFor.length)s.parcel=parcelFor[s.deliveries]
  if(s.parcel===id){v.parcel=true;s.deliveries++;s.parcel=null}
  if(s.heard.built)a.saw=s.heard.built.kind
  // Room for a quiet "hello" even when the guest has nothing to give.
  if(t.setting?.id===id){goal(v,'supper');t.focus=id}
  else if(v.quiet&&v.goal==='turn')toBench(id)
  if(v.plate){v.served=true;v.ate=v.plate;a.meal=v.plate;countDay(id,'meal');hem()}
  return update('cloth',0,'welcomed',{id,player:by})
 }
 function focus(id){
  if(!ready(id))return false
  const t=s.today;t.focus=id;nearer(id)
  return update('cloth')
 }
 const beside=id=>ready(id)&&visit(id).goal==='bench'&&visit(id).here
 function toBench(id){
  const v=visit(id)
  if((v.goal!=='field'&&v.goal!=='craft')||v.here)goal(v,'bench')
 }
 function offer(id,by=1){
  if(!ready(id))return false
  const t=s.today,v=visit(id),a=p(id)
  if(!v.brings||v.carried)return false
  v.carried=true;v.receivedBy=by
  if(by===1||!ready(t.focus))t.focus=id
  daily.give(v.brings)
  if(id==='teresa'&&s.pair?.hand&&t.day>s.pair.hand&&s.pair.hand>=(a.previous||0)&&s.loaves!==s.pair.hand){
   s.loaves=s.pair.hand;daily.give('bread',2)
  }
  a.previous=t.day;a.lastGift=v.brings
  if(v.parcel)daily.give(people[id].helps)
  if(foods.includes(v.brings)){v.ate??=v.brings;countDay(id,'picnic')}
  if(v.goal!=='supper')toBench(id)
  return update(v.brings==='wood'?'lath':'basketIn',.18,'shared',{id,key:v.brings,from:'guest',player:by})
 }
 function nextMeal(inside=false){
  return [inside&&s.today.setting?.dish,s.lastMeal,...dishes,'bread','soup','coffee','apple','berry','hazelnut','cream'].find(k=>k&&portion(k)&&daily.count(k)>0)||null
 }
 // After a long supper the colours of the people who ate together stay
 // in the hem. One strip per season, including at the summer kitchen.
 function hem(){
  const t=s.today
  const diners=Object.values(t.visits).filter(v=>v.served&&v.hello)
  if(diners.length<3)return
  const bands=s.bands??={}
  const cloth=bands[t.season]
  if(!cloth||cloth.day!==t.day)s.suppers=serial(s.suppers)+1
  bands[t.season]={day:t.day,ids:diners.map(v=>v.id)}
 }
 function eat(id,key){
  const v=visit(id)
  v.ate=key;v.served=true;p(id).meal=key;countDay(id,'meal')
  if(v.goal!=='supper')toBench(id)
 }
 // The second cup reserves one place, never a second visit. Someone with
 // an invitation from the kitchen finishes it there before coming inside.
 function invite(site,selected,plate){
  const t=s.today
  if(t.setting)return fold()
  if(!site)return false
  const free=n=>current(n)&&!visit(n).trip&&(visit(n).goal!=='table'||visit(n).here&&visit(n).hello)&&
   (!['craft','field'].includes(visit(n).goal)||visit(n).here)
  let id=free(selected)?selected:t.active.find(free)
  if(!id){
   if(t.active.length>=2||t.active.some(current))return false
   id=helpers().find(n=>!visit(n))
   if(!id||!book(id,'supper',true))return false
   fill()
  }
  const v=visit(id)
  t.setting={id,home:site.home,room:site.room,key:site.key}
  // Remember the cook's current plate. Nothing in the pantry is held
  // aside. The count is checked again at the instant of sharing.
  if(!v.served&&portion(plate))t.setting.dish=plate
  if(v.hello){goal(v,'supper');t.focus=id}
  return update('ceramic')
 }
 function fold(){
  const t=s.today,id=t.setting?.id
  if(!id)return false
  delete t.setting
  const v=visit(id)
  if(current(id)&&v.goal==='supper')toBench(id)
  else if(current(id)&&!v.hello&&v.why==='supper'&&!v.table)return decline(id)
  return update('cloth')
 }
 function diner(){
  const id=s.today.setting?.id,v=id&&visit(id)
  return v?.here&&v.goal==='supper'&&ready(id)?v:null
 }
 function share(by=1,inside=false){
  const t=s.today,at=diner(),key=nextMeal(inside)
  const list=inside?(at&&!at.served?[at.id]:[]):
   t.active.filter(id=>ready(id)&&!visit(id).sling&&id!==t.setting?.id&&!visit(id).served)
  if(!list.length||!key||!daily.take(key))return false
  for(const id of list)eat(id,key)
  hem()
  const e={key,by:'company',player:by,guests:list}
  if(inside){e.home=t.setting.home;e.room=t.setting.room}
  return update(key==='coffee'?'sip':'crust',.28,'served',e)
 }
 // The guest takes one end, the player finishes the other. Do not mint a
 // second bundle for a visitor who has already worked a row or at home.
 function afterDish(piece){
  const t=s.today,v=diner()
  if(!v?.served||v.tied)return false
  if(piece==='nuts'||piece==='twine'){
   v.piece=piece
   return update(piece==='nuts'?'basketIn':'cloth')
  }
  if(piece!=='finish'||!v.piece)return false
  const {id}=v,a=p(id),nuts=v.piece==='nuts'
  const kind=nuts?'shell nuts':'tie kindling',key=nuts?'hazelnut':'wood',paid=!!v.yield
  v.tied=true
  a.afterSupper=v.piece
  s.stitch={id,piece:v.piece,day:t.day,home:t.setting.home}
  if(!paid)aid(id,kind,key)
  return update(nuts?'crust':'tie',.12,paid?'':'helped',{id,kind,key,home:true,room:t.setting.room})
 }
 function sit(id){
  if(!ready(id))return false
  const t=s.today;t.focus=id
  toBench(id);nearer(id)
  if(beside(id)){
   const a=p(id)
   if(a.close&&!a.sat){a.sat=t.day;a.satSeason=t.index}
   visit(id).sat=true
  }
  return update('cloth')
 }

 // A short row. The first and last grips belong to the player. Between
 // them a visitor can finish their end, or both grips work on one's own.
 function nextField(){
  const t=s.today
  if(t.row)return t.row
  const {season}=t
  if(current('beppe')||s.heard.watered?.day===t.day||s.channel&&season==='summer'&&t.night%3===1)return {kind:'sluice',key:'water'}
  if(s.heard.built?.day===t.day||season==='winter'||s.heard.heated?.day===t.day)return {kind:'cordwood',key:'wood'}
  if(season==='summer')return {kind:'sheaves',key:'rye'}
  if(season==='spring')return {kind:'herbs',key:'thyme'}
  return {kind:'windfalls',key:'apple'}
 }
 function aid(id,kind,key){
  const v=visit(id)
  if(!ready(id)||v.yield)return
  v.yield=key;creditWork(id,kind);daily.give(key)
 }
 function field(by=1){
  const t=s.today
  if(t.row?.done)return false
  if(!t.row){
   const row=t.row={...nextField(),hands:[],begunBy:by}
   for(const id of t.active)if(ready(id)){
    if(visit(id).sling)continue
    row.hands.push(id);goal(visit(id),'field')
   }
   return update(row.kind==='sluice'?'water':'lath',.15)
  }
  const r=t.row
  r.done=true;r.finishedBy=by;s.field[r.kind]=1+serial(s.field[r.kind])
  daily.give(r.key)
  for(const id of r.hands)if(current(id)&&visit(id).here&&visit(id).goal==='field')toBench(id)
  return update(r.kind==='cordwood'?'chop':r.kind==='sluice'?'water':'basketIn',.5,
   'gathered',{kind:r.kind,key:r.key,player:by,with:r.hands.filter(id=>!!visit(id).yield)})
 }
 function reached(id){
  const v=visit(id),t=s.today
  if(!v||v.here||!t.active.includes(id))return false
  v.here=true
  if(v.goal!=='supper')delete v.sling
  if(v.goal==='leave'){
   t.active.splice(t.active.indexOf(id),1)
   if(t.focus===id)t.focus=null
   if(!v.hello)delete t.visits[id]
   fill()
   if(!t.active.length&&!s.sheet)t.sheet=false
   return update('',0,'departed',{id,declined:!!v.declined})
  }
  if(v.goal==='field'||v.goal==='craft'){
   const home=!!v.job&&!v.yield,kind=home?v.job.kind:t.row?.kind||'load'
   const key=home?v.job.key:v.fetch||people[id].helps
   if(!v.yield){
    aid(id,kind,key)
    if(home){
     const b=s.pair
     if(b){b.lastJob=kind;b.contributions=serial(b.contributions)+1}
     t.focus??=id
    }
    if(t.row?.done&&v.goal==='field')toBench(id)
    return update(key==='water'?'water':key==='wood'?'wood':'basketIn',0,'helped',{id,kind,key,home})
   }
   if(t.row?.done&&v.goal==='field')toBench(id)
  }
  return update()
 }
 function goodbye(id){
  if(!current(id)||!visit(id).here)return false
  const v=visit(id)
  if(id===resident()){
   goal(v,v.goal==='home'?'bench':'home')
  }else{
   goal(v,'leave')
   if(s.today.focus===id)s.today.focus=null
  }
  return update('cloth')
 }
 function remember(id){
  const t=s.today,a=p(id),v=visit(id)
  if(!beside(id)||a.days<2||v.remember)return false
  v.remember=true;t.focus=id
  // Arben reseats the stone. Viola's peg leaves a little island in every
  // later harvest. A third thread on a collar belongs to another summer.
  if(!a.close){
   a.close=t.day
   if(!s.kept.includes(id))s.kept.push(id)
  }
  a.times=serial(a.times)+1
  if(id==='beppe')s.channel=!(s.channel??false)
  if(id==='boubacar')a.king=!a.king
  if(id==='zaira')s.saucer=true
  if(id==='nadia')s.border=true
  if(id==='arben')s.river=true
  if(id==='delfina')s.stool=true
  if(id==='tobia')s.book=true
  if(id==='marta')s.tracks=t.index
  if(id==='jaco'||id==='aldo')s.joint=true
  if(id==='mireille'||id==='irma')s.mended=true
  if(id==='viola')s.island=true
  if(id==='teresa')s.key=true
  if(id==='ornella'&&s.parcel&&!s.calls.includes(s.parcel))s.calls.push(s.parcel)
  if(id==='noemi'&&t.index>a.sign)a.turned=true
  return update(['arben','lihua'].includes(id)?'schist':id==='beppe'?'water':id==='marta'?'paper':'pin',.12)
 }
 function hang(id){
  const t=s.today,a=p(id)
  if(!beside(id)||!a.sat||t.day<=a.sat||a.hung)return false
  a.hung=t.day
  return update('tie')
 }
 function willing(id){
  if(!people[id]?.court||s.pair||!beside(id)||visit(id).chair)return false
  const t=s.today,a=p(id)
  return !!(a.hung&&a.days>=4&&t.index>a.satSeason&&t.index>=(a.until||0)&&
   t.index>=(s.pause||0)&&!visit(id).declined&&t.day>a.hung)
 }
 // The offer and its acceptance are different touches, on different
 // objects. The first leaves no trace after standing up. Neither can be
 // reached by a greeting, a meal, a gift or an event from another part.
 function hand(id){
  if(!willing(id))return false
  s.pair={id,hand:s.today.day}
  return update('tie')
 }
 function stay(id){
  const b=pair(id)
  if(!b||b.stayed||!beside(id)||s.today.day<=b.hand)return false
  b.stayed=s.today.day
  return update('cloth',.2)
 }
 function nailReady(id){
  const b=pair(id),a=s.people[id],t=s.today
  return !!(b?.stayed&&!b.nail&&t.day>b.stayed&&a.days>=7&&t.index>=a.sign+4&&ready(id))
 }
 function nail(id){
  if(!nailReady(id))return false
  const b=pair(id);b.nail=s.today.day
  return update('hammer',.22)
 }
 function settle(id){
  const t=s.today,b=pair(id),v=visit(id)
  if(!b?.nail||b.settled||!beside(id)||t.day<=b.nail)return false
  // They bring the key in their own time. A hive stays on this side of
  // the pass. Nadia keeps the school, even if the other cabin is empty.
  if(!v.work&&!v.ate&&!v.remember)return false
  b.settled=t.day;b.answer=people[id].home.piece
  return update('pin')
 }
 // Until there is a bed of one's own, the ways are counted from the small
 // cabin. With the first bed in the other one they are counted anew, and the
 // crate stays at the house where somebody put it down.
 function rehome(before){
  const own=plan().site?.home
  if(!own||!before||before.site?.home)return
  let changed=false
  for(const b of [s.pair,s.parked]){
   if(!['one','two'].includes(b?.way)||people[b.id].home.apart)continue
   const way=requested(before,b.way)===own?'one':'two'
   if(way!==b.way){b.way=way;changed=true}
  }
  if(changed)daily.save()
 }
 function move(way){
  const b=s.pair
  if(!b?.crate||!['one','two','valley'].includes(way)||b.way===way)return false
  if(way==='one'&&people[b.id].home.apart)return false
  const first=!b.way
  b.way=way
  if(first){b.since=s.today.day;s.homeDays=0}
  s.calls=s.calls.filter(id=>id!==b.id)
  if(current(b.id)){
   const v=visit(b.id)
   goal(v,'home');v.here=false
  }
  const {stay,home,pending}=residence()
  return update('crate',.3,first?'joined':'moved',{id:b.id,way,home:stay,chosen:home,pending})
 }
 // The cloth on the small work table can be turned over at any time.
 // With it spread, leave the tools there. Fold it away for a morning
 // at the shared row. Their current contribution can only be given once.
 function tools(id){
  const b=pair(id)
  if(!b?.way)return false
  b.atHome=!b.atHome
  if(ready(id)){
   const v=visit(id)
   if(v.job&&!v.yield)v.job=housework(id)
   if(v.job&&['home','field','craft'].includes(v.goal))goal(v,b.atHome?'craft':'field')
  }
  return update('cloth')
 }
 function part(id){
  const b=pair(id)
  if(!b||!ready(id))return false
  const t=s.today,a=p(id)
  a.until=t.index+(b.way?2:1);a.hung=0;a.sat=0;a.apart=t.day
  if(b.way)s.pause=t.index+1
  s.pair=null;s.homeDays=0;delete s.parked
  const v=visit(id)
  v.declined=true;delete v.job
  if(!v.brings)v.brings=people[id].brings
  goal(v,'bench')
  return update('cloth',0,'parted',{id})
 }
 function notice(kind,e={}){
  wake()
  if(!e||e.by==='company')return
  const t=s.today,k=portion(e.key)
  if(kind==='served'&&(e.human||e.kind==='human'||e.id&&!ids.includes(e.id)))return
  if(kind==='invited'){
   if(e.human||e.kind==='human'||e.id&&!ids.includes(e.id))return
   const at=e.at
   if(!Array.isArray(at)||at.length<2||!at.every(Number.isFinite))return
   const [x,z]=at
   if(x<5||x>14||z<-.5||z>4)return
   // Respect the named diner, even when a second person is already on
   // the path. An invitation cannot recall somebody who just said goodbye.
   const who=e.id||t.active.find(ready)||t.active.find(current)||helpers()[0]
   if(!visit(who)&&!book(who,'supper',true))return
   fill()
   const v=visit(who)
   if(v.goal==='leave')return
   if(t.setting?.id===who)delete t.setting
   v.table=[x,z];goal(v,'table')
   if(ready(who)&&!ready(t.focus))t.focus=who
   save();return
  }
  if(kind==='cooked'&&k)s.lastMeal=k
  if(kind==='served'&&typeof e.key==='string'&&e.key){
   // A meal already paid for at the summer kitchen is shared as it is.
   for(const id of [...t.active,...t.waiting]){
    if(e.id&&id!==e.id)continue
    const v=visit(id)
    if(!e.id&&(t.setting?.id===id||v.sling))continue
    if(v.table&&!v.hello&&!v.declined&&!v.plate)v.plate=e.key.slice(0,40)
    if(ready(id)&&!v.served){
     const table=v.goal==='table'
     if(table){v.ate=e.key.slice(0,40);v.served=true;p(id).meal=v.ate;countDay(id,'meal')}
     else eat(id,e.key.slice(0,40))
    }
   }
  }
  if(kind==='served')hem()
  if(kind==='built'||kind==='heated'||kind==='watered'||kind==='picked'||kind==='cooked'||kind==='served'||kind==='stirred'){
   s.heard[kind]={day:t.day,kind:String(e.kind||k||e.home||kind).slice(0,40)}
   for(const id of t.active)if(ready(id)){
    const a=p(id)
    a.noticed=kind
    if(kind==='built')a.saw=s.heard.built.kind
    if(kind==='picked')a.find=k
   }
   if((kind==='built'||kind==='heated'||kind==='watered')&&!t.row){
    // An extra pair of hands brings actual material for the next piece.
    // No house deed is ever authored by a neighbour.
    for(const id of t.active)if(ready(id)&&!visit(id).yield&&!visit(id).sling&&!['bench','supper','table'].includes(visit(id).goal)){
     const v=visit(id);v.fetch=kind==='watered'?'water':'wood';goal(v,'field')
    }
   }
   if(kind==='built'&&/roof|slab|ridge/i.test(s.heard.built.kind)&&!t.roof){
    t.roof=true
    for(const id of ['aldo','lihua'])book(id,'roof')
    fill()
   }
   save()
  }
 }
 function snapshot(){
  const r=s.pair
  return JSON.parse(JSON.stringify({...s,house:r?.way?{with:r.id,way:r.way,...residence(),
   since:r.since,away:!!s.today.away}:null}))
 }
 return {s,visit,current,ready,beside,pair,resident,joinedHome,residence,destination,wake,reached,notice,
  invite,fold,diner,afterDish,welcome,focus,offer,share,nextMeal,sit,sheet,cup,field,nextField,goodbye,decline,evening,
  remember,hang,willing,hand,stay,nailReady,nail,settle,rehome,move,tools,part,snapshot}
}
export {nameOf}
