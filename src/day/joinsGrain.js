import {blank,pack,read,months,note,night,marks,drop,imprint} from './joinsWear.js'
const {abs,max,min}=Math
const list=['built','heated','watered','picked','cooked','served','tasted','welcomed','joined','stirred']
const dry=c=>!!c?.roof&&!c.roof.on&&!c.roof.off&&['new','mended'].includes(c.roof.state)
const group=new WeakMap()

// Hands.on keeps its function for the life of the hands.
function take(hands,call){
 if(!hands?.on)return ()=>{}
 let box=group.get(hands)
 if(!box){
  box={};group.set(hands,box)
  hands.on('place',t=>box.fn?.(t,0))
  hands.on('knock',e=>{if(e.speed>1.6)box.fn?.(e.thing,e.speed)})
 }
 box.fn=call
 return ()=>{if(box.fn===call)box.fn=null}
}
export function record(game,plan,change){
 const {daily,journey,hands,store,walk}=game,b=daily.book('joins',{wear:null})
 const off=[]
 let w=null,ref=null,epoch=0,closed=false
 const now=()=>journey.now
 const season=()=>max(0,months.indexOf(now().season))
 function sample(){
  const s=plan.sole,f=plan.faggio,q=game.winter?.report?.(),room=walk.data.room||''
  let shut=0
  for(const key of ['S.pass.door','S.field.door']){
   const t=hands?.get?.('hinge '+key)
   shut+=Number(t?abs(t.value)<.25:!['hole','none'].includes(s?.open?.[key]?.leaf))
  }
  return {season:season(),cover:!!s?.roof&&(s.roof.state!=='gone'||!!s.roof.cloth),dry:dry(s),
   fitted:dry(f),flow:!!q?.running,fire:q?.warm?q.fire||1:0,rain:!!(q?.rain||game.weather?.()?.rain),
   shut:shut===2,lit:!!hands?.get?.('lantern')?.lit,floor:room[0]==='S'?1:room[0]==='F'?2:0}
 }
 function save(){
  if(!w||closed||b.wear!==ref)return
  b.wear=ref=pack(w);daily.save()
 }
 function seed(){
  w=blank(now().day,season())
  if(w.day===1&&!store.deeds?.length)return
  const x=sample()
  for(const e of store.deeds||[])note(w,'built',{...e,kind:e.do})
  // Read an older card once. Do not register defaults in another book.
  const old=store.text?JSON.parse(store.text()).books:null,q=old?.winter,t=old?.table
  if(q){
   w.heat=min(w.day-1,max(0,q.soot|0))
   w.bank=x.fire
   if(w.heat){drop(w,27,1,w.heat);drop(w,34,1)}
   if(q.source&&q.tap)note(w,'watered')
  }
  if(t){
   w.meals=min(262143,max(0,t.cooked|0));w.share=min(4095,max(0,t.shared|0))
   for(const [k,n] of Object.entries(t.picked||{}))drop(w,k,3,n)
   if(w.meals)drop(w,36,4,w.meals)
  }
  if(store.thing?.('old broom')?.keep&&w.works)note(w,'swept')
  marks(w,x)
 }
 function sync(){
  if(closed)return false
  if(ref!==b.wear||!epoch){
   epoch++;ref=b.wear;w=null
   if(ref!==-1){
    w=read(ref)
    if(!w){
     // A blank page joins the next normal save. Opening a new world alone
     // must not schedule a partial write without a position or a clock.
     seed()
     if(ref==null)b.wear=ref=pack(w)
     else save()
    }
   }
   change?.(2)
  }
  return !!w
 }
 function on(k,p){
  if(!sync())return
  if(note(w,k,p)){
   if((k==='welcomed'||k==='joined')&&w.flare&&w.flare<w.day&&!w.after&&p.id==='teresa')w.after=w.day
   save();change?.(0)
  }
 }
 function add(key,at,n){
  if(sync()&&drop(w,key,at,n)){save();return true}
  return false
 }
 function advance(){
  if(!sync()||now().day<=w.day)return
  const x=sample()
  for(let j=0;j<8&&now().day>w.day;j++)night(w,x)
  save();change?.(1)
 }
 for(const k of list)off.push(daily.on(k,p=>on(k,p||{})))
 off.push(journey.hear(k=>{if(k==='night')advance()}))
 off.push(take(hands,(t,v)=>{
  if(!t||t.brief||!sync())return
  if(v){
   if(w.noise>=8)return
   const k=t.material
   if(!['wood','stone','slate','iron','ceramic'].includes(k))return
   if(k==='wood')imprint(w,8,360*v,true)
   on('laid',{key:k==='stone'?'chip':k})
  }else if(t.id==='winter billet')add(11,1)
  else if(t.id==='crate board')add(8,3)
  else if(t.id==='old broom')add(18,1)
 }))
 sync();advance()
 let lastGrip=null
 function observe(){
  if(!sync())return
  if(!w.sweep&&hands?.held?.id==='old broom'&&game.find?.('first day')?.userData?.head?.down)on('swept',{})
  const g=hands?.grip
  if(!g){lastGrip=null;return}
  if(g===lastGrip||!g.dragging||!g.thing?.id)return
  const id=g.thing.id,dx=abs(g.lx-g.x),dy=abs(g.ly-g.y)
  if(dx+dy<(id==='winter block'?34:20))return
  lastGrip=g
  if(id==='winter block'){note(w,'split');imprint(w,8,(dx+dy)*14,true);save()}
  if(id.startsWith('dw.')){
   const n=w.form.findIndex((v,i)=>i<5&&!v)
   const fixed=n>=0&&imprint(w,n,2047+35*(g.lx-g.x)+6*(g.ly-g.y))
   const k=/lime|lining|render/.test(id)?7:/roof|beam|prop|way/.test(id)?5:/floor|front|ring/.test(id)?9:6
   if(imprint(w,k,12*(dx+dy),k===9||k===5)||fixed)save()
  }
 }
 return {
  sync,save,observe,advance,add,get w(){return w},get epoch(){return epoch},get book(){return b},
  refresh(deed,next){
   plan=next||store.plan
   if(!sync()||!deed)return
   if(!game.dwelling&&/^(frame|prop|beam|skin|lime|floor|levels|join|upper|front|leaf|open|close)$/.test(deed.do))on('built',{...deed,kind:deed.do})
   if(deed.do==='water')add(10,3)
   if(deed.do==='bed')add(16,1)
   if(deed.do==='fire')add(34,1)
  },
  dispose(){closed=true;for(const fn of off)fn?.();off.length=0}
 }
}
