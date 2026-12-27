import {food,seeds,crocks,dishes,seasons,grow,resolve,steps,signature,returns} from './tableRecipes.js'

const {min,max}=Math
const trayKeys=Object.keys(food).filter(k=>!crocks.includes(k))
const forms=Object.keys(steps)
const copy=x=>JSON.parse(JSON.stringify(x))
const plant=(seed,day,season,wet=false)=>({seed,day,season,wet,ripe:false,prev:'',tied:false})
const bare=()=>plant('',0,'')
function beginning(){
 // The last of a borlotti vine on the old hurdles and a shock of grain.
 // The other four places offer a line of seeds and loose, empty earth.
 return {hands:{},rows:[{...plant('bean',0,'summer',true),ripe:true},bare(),plant('squash',1,'autumn'),
   {...plant('rye',0,'summer',true),ripe:true},bare(),bare()],
  hoops:[false,false],seed:'bean',can:0,rain:1,wetDay:0,planted:0,summerBed:0,picked:{},mulch:0,
  recent:[],board:[],cuts:0,heat:0,smoke:false,loaves:0,cooked:0,forms:{},pages:{},mixes:[],
  spoon:[],stock:[],last:null,eaten:0,shared:0,supper:0,summer:0,
  invited:false,called:0,offered:null,guest:'',joined:'',guests:{},familiar:{},cloth:false,parcel:[],route:-1}
}

// All debits have a place: on the board, in the can, or in the hands
// of the diner. Work can stop, even between cutting two pieces of apple.
export function tableLife(game,changed){
 const {journey,daily}=game,s=daily.book('table',beginning()),off=[]
 const day=()=>journey.now.day,season=()=>journey.now.season
 const count=k=>daily.count(k)||0
 let player=1
 const send=(event,data)=>daily.emit(event,{...data,player})
 function withHand(by,zone,commit){
  const before=player
  // Synchronous listeners may capture the household from inside a
  // served event. Its revision must already describe the plate they see.
  const ledger=s.hands,n=ledger[zone]
  player=by;ledger[zone]=(n||0)+1
  try{
   const ok=commit()
   if(!ok){if(n===undefined)delete ledger[zone];else ledger[zone]=n}
   return ok
  }finally{player=before}
 }
 const has=(key,n=1)=>crocks.includes(key)||count(key)>=n
 const row=i=>s.rows[i],under=i=>s.hoops[Math.floor(i/3)]
 const current=()=>resolve(s.board)
 function finish(part,sound,amount=0,event=null,data={}){
  if(amount)journey.worked(amount)
  daily.save()
  changed(part,sound)
  if(event)send(event,data)
  return true
 }
 // One saved seed head keeps the variety in view. A root after a bean,
 // summer fruit beside thyme and a crop in its own season all bear more.
 function stage(i){
  const p=row(i),k=p.seed
  if(!k)return {phase:'earth',size:0,n:0}
  const age=max(0,day()-p.day),crop=grow(k,p.season)
  const nights=max(1,crop.nights+Number(!p.wet)-Number(under(i))-Number(p.mulched||0))
  const mature=p.ripe||age>=nights
  const company=s.rows.some((q,j)=>q.seed==='thyme'&&i!==j&&Math.floor(i/3)===Math.floor(j/3))
  const n=2+Number(crop.best===p.season)+Number(p.prev==='bean'&&k!=='bean'||company&&k!=='thyme')
  const size=mature?1:age?.43+.46*age/nights:p.wet?.36:.12
  return {phase:mature?'ripe':age?'bloom':p.wet?'sprout':'seed',size,n}
 }
 function ripe(){
  for(let i=0;i<s.rows.length;i++)if(row(i).seed&&stage(i).phase==='ripe')row(i).ripe=true
 }
 function dawn(){
  if(s.wetDay===day())return
  s.wetDay=day();s.rain=1
  // A short visit is over. A place set for somebody stays set.
  s.guest=''
  ripe()
  finish('day')
 }
 // An open row drinks without a hand on the can. One catch of rain
 // belongs to the household, no matter how often the page is reopened.
 function shower(w,points){
  if(!w||!(w.rain>=.12))return
  let changed=false
  if(s.caught!==day()){
   s.caught=day();s.rain=1;changed=true
  }
  for(let i=0;i<s.rows.length;i++){
   const p=row(i)
   if(!p.seed||p.wet||under(i)||p.ripe)continue
   const at=points?.['row.'+i]
   if(at&&game.daylight?.rainTop?.(at[0],at[2])>at[1])continue
   p.wet=true;changed=true
  }
  if(changed){ripe();finish('wet')}
 }
 function notice(k){
  if(!trayKeys.includes(k))return
  s.recent=[k,...s.recent.filter(q=>q!==k)].slice(0,trayKeys.length)
 }
 function give(k,n){notice(k);daily.give(k,n)}
 function harvest(i){
  const p=row(i),key=p.seed,n=stage(i).n
  s.rows[i]={...bare(),prev:key}
  s.picked[key]=(s.picked[key]||0)+n
  if(season()==='autumn')s.autumn=journey.now.year
  give(key,n)
  return finish('pick','root',.33,'picked',{key,n})
 }
 function fill(){
  if(s.can)return true
  if(daily.take('water'))s.can=3
  else if(s.rain){s.rain=0;s.can=1}
  return !!s.can
 }
 function bed(i,fromSpout=false){
  const p=row(i)
  if(!p)return false
  const {phase}=stage(i)
  if(phase==='ripe')return !fromSpout&&harvest(i)
  if(!p.seed){
   if(fromSpout)return false
   s.rows[i]={...plant(s.seed,day(),season()),prev:p.prev}
   s.planted=day()
   if(season()==='summer')s.summerBed=journey.now.year
   return finish('field','soil',.28,'sown',{id:'ta.row.'+i,key:s.seed})
  }
  if(!p.wet&&(fromSpout||fill())){
   if(!fromSpout)s.can--
   p.wet=true;ripe()
   return finish('wet','sprinkle',.16,'watered',{id:'ta.row.'+i})
  }
  if(fromSpout)return false
  if(!p.mulched&&s.mulch){
   s.mulch--;p.mulched=true;ripe()
   return finish('field','soil',.09)
  }
  // With no water or compost, tuck the vine into its string. No crop
  // needs this favour, and dry seed wakes in the morning dew by itself.
  p.tied=!p.tied
  return finish('field','tie')
 }
 function cover(i){
  if(typeof s.hoops[i]!=='boolean')return false
  ripe();s.hoops[i]=!s.hoops[i];ripe()
  return finish('field','cloth',.09)
 }
 function seed(key){
  if(!seeds.includes(key))return false
  s.seed=key
  return finish('seeds','basketIn')
 }
 function can(){
  if(!s.can&&fill())return finish('can','water',.05)
  const i=s.rows.findIndex((p,j)=>p.seed&&!p.wet&&stage(j).phase!=='ripe')
  return i>=0&&s.can?bed(i):false
 }
 // The basket can be turned with the handle. Its order never depends on
 // the order of properties in another part's bag, or on round-trip JSON.
 function tray(){
  const keys=[...s.recent,...trayKeys.filter(k=>!s.recent.includes(k))]
  return keys.filter(k=>count(k)>0)
 }
 function turn(by=1){
  const list=tray()
  if(list.length<2)return false
  const n=min(5,list.length-1),i=by>0?n:list.length-n
  s.recent=[...list.slice(i),...list.slice(0,i)]
  return finish('basket','basketIn')
 }
 function add(k){
  if(s.heat||s.board.length>=5||!Object.hasOwn(food,k))return false
  if(!crocks.includes(k)&&!daily.take(k))return false
  s.board.push(k)
  return finish('prep','basketIn',.035)
 }
 function putBack(all=false){
  if(!s.board.length)return false
  do{
   const k=s.board.pop()
   if(!crocks.includes(k))give(k,1)
  }while(all&&s.board.length)
  s.cuts=min(s.cuts,s.board.length);s.heat=0
  return finish('prep','cloth')
 }
 const payable=items=>items.every((k,i)=>has(k,1+items.slice(0,i).filter(q=>q===k).length))
 function remembered(){
  const favourite=s.familiar[s.guest||s.joined]
  return s.spoon.length?s.spoon:favourite?.length?favourite:s.last?.items||[]
 }
 // A suggestion only when the notebook is opened. Offer a dish that
 // can actually be made with what is here, before the first cut.
 function suggestion(){
  if(!s.board.length||s.cuts||current().page>=0)return null
  let best=null,rank=Infinity
  for(const p of dishes){
   if(p.items.length<=s.board.length)continue
   const left=p.items.slice()
   for(const key of s.board){
    const i=left.indexOf(key)
    if(i<0){left.length=0;break}
    left.splice(i,1)
   }
   if(!left.length||!payable(left))continue
   const order=left.length+(s.pages[p.i]?6:0)
   if(order<rank){best=left[0];rank=order}
  }
  return best
 }
 function spoon(previous=false){
  if(previous&&!s.board.length&&s.mixes.length){
   const i=s.mixes.findIndex(m=>m.id===signature(s.spoon))
   const id=s.mixes[(i+1)%s.mixes.length].id
   s.spoon=id.split('.')
   return finish('spoon','tie')
  }
  if(s.board.length){
   // The spoon over the board remembers one household recipe. Knocking
   // it a second time on the same batch unties the coloured threads.
   s.spoon=signature(s.spoon)===signature(s.board)?[]:[...s.board]
   return finish('spoon','tie')
  }
  const list=remembered()
  if(!list?.length||!payable(list))return false
  if(daily.spend){
   const cost={}
   for(const k of list)if(!crocks.includes(k))cost[k]=(cost[k]||0)+1
   if(!daily.spend(cost))return false
  }else{
   const paid=[]
   for(const k of list)if(!crocks.includes(k)){
    if(!daily.take(k)){for(const q of paid)daily.give(q);return false}
    paid.push(k)
   }
  }
  s.board=[...list]
  return finish('prep','basketIn',.1)
 }

 function fuel(){
  if(s.heat)return false
  if(s.smoke){daily.give('wood');s.smoke=false}
  else if(daily.take('wood'))s.smoke=true
  else return false
  return finish('fuel',s.smoke?'wood':'metal')
 }
 function next(){
  const dish=current()
  if(!dish)return ''
  if(s.cuts<s.board.length)return 'chop'
  return steps[dish.key][s.heat]
 }
 function gesture(){
  const kind=next()
  if(kind!=='chop')return kind
  const key=s.board[s.cuts]
  return key==='rye'?'mill':['flour','rice','milk','cream','coffee','honey'].includes(key)?'measure':'chop'
 }
 function chop(){
  if(!s.board.length||s.cuts>=s.board.length)return false
  const k=s.board[s.cuts++],sound=['milk','cream','coffee','honey'].includes(k)?'water':
   ['rye','egg','rice','flour'].includes(k)?'dough':k==='bread'?'crust':'chop'
  return finish('cut',sound,.055)
 }
 // Consume from the newest available batch. A neighbour can also take
 // soup or bread directly from daily.bag. A missing portion must never
 // be re-created by a trace left on a plate.
 function portions(){
  const left=Object.fromEntries(forms.map(k=>[k,count(k)])),out=[]
  for(const q of s.stock){
   const n=min(left[q.key],q.n)
   if(n>0){out.push({...q,n});left[q.key]-=n}
  }
  for(const key of forms)if(left[key]>0)out.push({key,n:left[key],items:[],color:key==='bread'?0x955522:0xcb7838})
  return out
 }
 const plate=()=>portions()[0]
 function cook(dish,kind){
  const {id,key,items,page,color,pair}=dish,n=s.smoke&&key!=='salad'?3:2
  // A counted edition for every tradition, the last two dozen actual
  // variations, and no unbounded event log in a years-long save.
  s.forms[key]=(s.forms[key]||0)+1
  if(page>=0)s.pages[page]??=day()
  const old=s.mixes.find(x=>x.id===id)
  s.mixes=[{id,n:(old?.n||0)+1,day:day()},...s.mixes.filter(x=>x.id!==id)].slice(0,24)
  s.stock=portions().slice(0,23)
  s.stock.unshift({key,n,items,color,smoked:s.smoke&&key!=='salad'})
  s.last={...dish,day:day()};s.cooked++;if(key==='bread')s.loaves++
  s.cuts=s.heat=0;s.board=[]
  if(key!=='salad')s.smoke=false
  give(key,n)
  finish('cooked',key==='bread'?'crust':'bowl',.32,'cooked',{key,n,items:[...items],page,pair})
  send('stirred',{kind})
  return true
 }
 function pan(){
  if(!s.board.length)return false
  if(s.cuts<s.board.length)return chop()
  const dish=current(),kind=next()
  if(++s.heat===steps[dish.key].length)return cook(dish,kind)
  const sound=({sizzle:'simmer',toast:'simmer',pour:'water',roll:'dough',cut:'chop',score:'snip',
   fold:'dough',knead:'dough',tear:'snip',toss:'bowl',fan:'basketIn',press:'root'})[kind]||'stir'
  return finish('heat',sound,.15,'stirred',{kind})
 }
 function invite(){
  s.invited=!s.invited||s.called!==day()
  if(s.invited){s.cloth=true;s.called=day()}
  return finish('linen','cloth',0,s.invited?'invited':null,{id:s.guest||s.joined||'',at:[8.99,1.96]})
 }
 function parcel(){
  if(!s.parcel.length)return false
  const contents=s.parcel.splice(0)
  for(const key of contents)give(key,1)
  return finish('parcel','basketIn',.05)
 }
 function dine(other,human=false){
  if(other&&s.offered?.human)return false
  const meal=plate()
  if(!meal)return false
  const {key}=meal,stock=portions(),id=s.guest||s.joined
  if(!daily.take(key))return false
  stock[0].n--;s.stock=stock.filter(q=>q.n>0).slice(0,24)
  s.supper=day()
  s.mulch=min(6,s.mulch+1)
  if(other){
   if(season()==='summer')s.summer=journey.now.year
   s.shared++
   // Slide the dish across the cloth for another pair of hands. The
   // serving is already paid for. Even after a reload it can be lifted
   // exactly once, by either person if the other has gone walking.
   if(human){
    s.offered={...meal,n:1,human:true,from:player}
    return finish('table','ceramic',.15,'served',{key,by:'table',kind:'human',human:true,from:player,to:3-player,items:[...meal.items]})
   }
   if(id){s.guests[id]=key;if(meal.items.length)s.familiar[id]=[...meal.items]}
   if(!s.parcel.length){
    if(s.route<0)s.route=max(0,seasons.indexOf(season()))
    s.parcel=[...returns[s.route]]
    s.route=(s.route+1)%returns.length
   }
   s.offered={...meal,n:1,for:id,day:day()}
   if(!s.invited||s.called!==day()){s.invited=true;s.cloth=true;s.called=day();send('invited',{id,at:[8.99,1.96]})}
  }else s.eaten++
  return finish('table',other?'ceramic':'kitchenTaste',.48,other?'served':'tasted',{key,by:'table',id:other?id:'',items:[...meal.items]})
 }
 function clear(){
  if(!s.offered)return false
  const meal=s.offered
  s.offered=null
  if(meal.human){
   s.eaten++;s.supper=day()
   return finish('table','kitchenTaste',.33,'tasted',{key:meal.key,by:'table',human:true,from:meal.from,items:[...meal.items]})
  }
  return finish('table','ceramic')
 }
 function linen(){
  s.cloth=!s.cloth
  return finish('linen','cloth')
 }
 function visitor(id,together=false){
  if(typeof id!=='string'||!/^\w[\w.-]{0,39}$/.test(id)||Object.hasOwn(Object.prototype,id))return
  // Supper may have been set out before the knock on the door.
  const meal=s.offered
  if(meal&&!meal.human&&!meal.for&&meal.day===day()&&s.invited){
   meal.for=id;s.guests[id]=meal.key
   if(meal.items.length)s.familiar[id]=[...meal.items]
  }
  if(together)s.joined=id
  s.guest=id
  finish('visitor')
 }
 off.push(daily.on('welcomed',({id})=>visitor(id)),daily.on('joined',({id})=>visitor(id,true)),
  daily.on('departed',({id})=>{if(s.guest===id){s.guest='';finish('visitor')}}),
  daily.on('parted',({id})=>{
   if(s.guest===id)s.guest=''
   if(s.joined===id)s.joined=''
   finish('visitor')
  }),
  daily.on('served',({key,by,guests=[]})=>{
   // A shared portion was paid for at the other table already.
   if(by!=='company')return
   s.supper=day();s.shared++;s.stock=portions().slice(0,24)
   if(season()==='summer')s.summer=journey.now.year
   for(const id of guests)if(typeof id==='string'&&/^[a-z]{1,30}$/.test(id))s.guests[id]=key
   finish('table')
  }),
  daily.on('picked',({key})=>{
   if(trayKeys.includes(key)&&s.recent[0]!==key&&count(key)){notice(key);finish('basket')}
  }),
  journey.wait('evening.supper',()=>s.supper===day()),
  journey.wait('summer.supper',()=>s.summer===journey.now.year),
  journey.wait('summer.bed',()=>s.summerBed===journey.now.year),
  journey.wait('autumn.harvest',()=>s.autumn===journey.now.year),
  journey.hear?.(event=>{if(event==='night')dawn()}))
 return {s,withHand,stage,bed,cover,can,seed,turn,add,putBack,spoon,pan,chop,invite,clear,linen,parcel,dine,fuel,
  tray,count,plate,next,gesture,current,dawn,shower,suggestion,remembered,
  report:()=>copy({...s,rows:s.rows.map((p,i)=>({...p,...stage(i)})),tray:tray(),plate:plate()||null,
   next:next(),dish:current(),repeat:remembered(),repeatable:!!remembered().length&&payable(remembered())}),
  dispose(){for(const f of off)f?.()}}
}
