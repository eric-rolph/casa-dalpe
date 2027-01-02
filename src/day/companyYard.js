import * as T from 'three'
import {ground} from '../site.js'
import {people,ids} from './companyLife.js'
import {laySupper,satchel,two} from './companyCloth.js'
import {shelter,requested} from './companyStay.js'
import {wares,wood,oak,worn,slate,iron,brass,linen,paper,green,red,blue,
 enamel,provisions,token,chest,hookCoat,corner} from './companyWare.js'

const {sin,cos,PI,hypot,abs}=Math
const on=(x,z)=>[x,ground(x,z),z]
// All the furniture faces uphill. Nothing is fixed to a wall, a doorway,
// the coffee bench or a first-day nail. Two thin boards on pairs of stones.
export function layout(plan,current=()=>plan){
 const [west,,east,south]=plan.faggio.box,x=(west+east)*.5,z=south+2.5
 const B=ground(x,z+.28)+.414,T=ground(x+1.7,z+.43)+.768
 const H=ground(x-1.97,z)+1.57,F=ground(x-3.29,z+.76)+.638
 const rack=x-1.97,table=x+1.7,field=x-3.29
 const seat={id:'co.bench',x:x+.62,z,y:B,head:B+.77,yaw:2.03,
  exit:[x+.76,z+1.02,ground(x+.76,z+1.02)]}
 const start=i=>on(x-6.32-i*.83,z+2.76+i*.34)
 const wait=i=>on(x-.02-i*.93,z+1.22+i*.035)
 const sit=i=>on(x-.291-i*.694,z+.304)
 const work=i=>on(field+.342-i*.702,z+1.036)
 const place=home=>home==='beech'||shelter(current(),home)?on(x-4.51,z+1.15):
  home==='sole'?on(plan.sole.box[0]+.14,plan.sole.box[3]+1.59):
  home==='valley'?start(0):on(x-1.49,z+1.04)
 const desk=home=>{
  const [u,,k]=place(home)
  const a=home==='valley'?u-.426:u-.1,v=home==='valley'?k:k-.408
  return [a,ground(a,v)+.69,v]
 }
 const bundle=i=>[table-.37+i*.74,T,z+.29]
 const cup=i=>[table-.567+(i%10)*.123,T+.26+Math.floor(i/10)*.179,z-.095]
 const crate=on(x-1.9,z+2.05),peg=[rack+.226,H,z+.087]
 const box=([u,v],home)=>{const [a,b,c,d]=plan[home].box
  return hypot(Math.max(a-u,u-c,0),Math.max(b-v,v-d,0))}
 function where(pos,home){
  const {x:u,z:v}=pos
  if(hypot(u-(x-5.3),v-(z+2.78))<1.95)return 'valley'
  const a=box([u,v],'faggio'),b=box([u,v],'sole')
  // The crate starts in neutral ground. Putting it down in the grove or
  // back at the trestle never changes a household.
  if(Math.min(a,b)>2.04)return null
  return (a<b?'faggio':'sole')===(home||'faggio')?'one':'two'
 }
 const inside=(u,v)=>box([u,v],'sole')<.32||box([u,v],'faggio')<.32
 return {x,z,B,T,H,F,table,rack,field,inside,seat,start,wait,sit,work,place,desk,bundle,cup,peg,crate,where}
}

function furniture(b,l){
 const {x,z,B,T,H,F,table:q,rack:r,field:f}=l
 const {board,stick,stone,hoop,cloth}=b
 function post(u,v,h,w=.046,c=oak){
  const y=ground(u,v)-.12
  board(u,(y+h)*.5,v,w,h-y,w,c)
 }
 function trestle(u,v,h,w,d){
  for(const sign of [-1,1]){
   const a=u+sign*(w*.5-.122)
   for(const side of [-1,1]){
    const t=v+side*(d*.5-.066)
    post(a,t,h-.045,.069)
    stick([a,ground(a,t)+.083,t],[u+sign*w*.22,h-.063,t],.018,wood,6)
   }
   board(a,h-.083,v,.104,.074,d,wood)
  }
  for(let i=-1;i<=1;i++){
   const t=v+i*(d/3)
   board(u,h-.026,t,w,.052,d/3-.003,i===0?0xa98056:wood)
   for(const s of [-1,1])stick([u+s*(w/2-.118),h-.002,t],[u+s*(w/2-.118),h+.001,t],.0064,iron)
  }
 }
 trestle(x-.153,z,B,2.249,.439)
 trestle(q,z+.124,T,1.29,.718)
 for(const side of [-1,1]){
  post(q+side*.622,z-.147,T+.62,.044)
  board(q,T+.241+(side+1)*.0895,z-.097,1.257,.038,.16,oak)
 }
 board(q,T+.61,z-.122,1.369,.046,.234,worn)
 // A cord for the white sheet. Its hook is free of the passage.
 const end=q+.788
 post(end,z+.034,T+1.126,.044)
 stick([end-.045,T+1.062,z+.034],[end+.31,T+1.062,z+.034],.014,wood)
 hoop(end,T+.63,z+.052,.031,.026,.006,iron)
 // The owner's coat and a second stud, a hand's breadth from the first.
 for(const sign of [-1,1])post(r+sign*.439,z-.12,H+.148,.062)
 board(r,H,z-.071,1.003,.137,.078,worn)
 board(r,H-.61,z-.12,.848,.072,.071,oak)
 stick([r-.23,H,z-.059],[r-.23,H+.016,z+.063],.012,iron)
 hookCoat(b,r-.23,H,z+.064,0x555e55)
 board(r,H-1.082,z,.964,.059,.36,wood)
 // An old hay rake, a splitting stump and the small shared row.
 trestle(f,z+.512,F,1.433,.512)
 // Keep the finished work visible behind a moving rake or an open sluice.
 for(const d of [-1,1])post(f+d*.647,z+.189,F+.192,.036)
 board(f,F+.18,z+.18,1.41,.032,.214,worn)
 const a=f-.891,h=ground(a,z+.469)
 stick([a,h-.064,z+.469],[a,F+.02,z+.469],.163,oak,11,.141)
 stick([a,F+.02,z+.469],[a,F+.028,z+.469],.121,worn,11)
 stick([a-.067,F+.028,z+.471],[a+.122,F+.965,z+.402],.016,worn)
 board(a+.12,F+.955,z+.402,.42,.036,.044,wood,-.19)
 for(let i=0;i<9;i++)stick([a-.06+i*.046,F+.996-i*.009,z+.405],[a-.06+i*.046,F+.998-i*.009,z+.493],.006,oak,5)
 // The break at the back of the bench is intentional, for the way out.
 for(let i=0;i<12;i++){
  // Let in up to the grass on the downhill side, so that no foot sinks into them.
  const u=x-4.15+i*.34,v=z-.54+.062*sin(i*2)
  let y=ground(u,v);for(const a of [-.24,.24])for(const b of [-.15,.15])y=Math.min(y,ground(u+a,v+b)+.02)
  stone(u,y-.087,v,.486,.183,.312,i%2?slate:0x81776d,i+7)
 }
 const u=x-5.32,v=z+2.85,hill=ground(u,v)
 // A handcart at the bend. Its open side receives a crate across the valley.
 const axis=i=>[u+i*.402,ground(u+i*.402,v)+.255,v]
 stick(axis(-1),axis(1),.03,iron)
 for(const i of [-1,1]){
  const [a,y]=axis(i)
  hoop(a,y,v,.24,.24,.024,oak,'side',18)
  hoop(a,y,v,.264,.264,.006,iron,'side',18)
  stick([a-.051,y,v],[a+.051,y,v],.047,wood,8)
  for(let j=0;j<8;j++)stick([a,y,v],[a,y+.23*sin(j*PI/4),v+.23*cos(j*PI/4)],.011,worn,5)
  board(u+i*.242,hill+.28,v,.066,.077,1.55,wood)
 }
 board(u,hill+.341,v,.728,.067,.81,wood)
 cloth(u,hill+.385,v+.408,.33,.19,linen)
}

function harvest(b,l,kind,step,helpers,s){
 const {field:x,F:y,z}=l,k=z+.52
 const {board,stick,fruit,stone,crock,hoop}=b
 const dry=kind==='sheaves',a=step===2?-.36:0
 if(kind==='cordwood'){
  for(let i=0;i<6;i++){
   const v=k+(i%3-1)*.095,h=y+.049+Math.floor(i/3)*.083,u=x+a+(i%2)*.024
   stick([u-.257,h,v],[u+.253,h+.009,v],.049,oak,8,.04)
   stick([u+.253,h+.009,v],[u+.256,h+.009,v],.034,worn,8)
  }
  if(step!==0)for(const d of [-1,1])hoop(x+a+d*.164,y+.093,k,.173,.11,.006,linen,'side')
 }else if(kind==='sluice'){
  board(x,y+.024,k,1.26,.048,.307,oak)
  for(const d of [-1,1])board(x,y+.085,k+d*.127,1.26,.118,.043,worn)
  board(x,y+.065,k,1.24,.027,.204,blue)
  for(let i=0;i<6;i++)board(x-.491+i*.18,y+.079,k+.084*sin(7*i),.1,.002,.008,0xadc8c6,0,.044)
  for(let i=0;i<3;i++)board(x+.1*(i-1),y+.19,k,.026,.045,.346,oak,0,step?.41:0)
  crock(x-.53,y+.076,k,[[.067,0],[.086,.12],[.073,.123],[.063,.1],[.004,.1]],iron,12)
 }else if(dry||kind==='herbs'){
  for(let i=0;i<32;i++){
   const v=k+.127*sin(17*i),h=y+.024+.123*(i%13)/13
   const u=x+a*.45+.073*cos(17*i)
   stick([u-.398,h,v],[u+.307,h+.03*cos(i),v+.043*sin(i)],.0062,dry?worn:green,4)
   fruit(u+.32,h+.03*cos(i),v+.043*sin(i),.015,dry?0xd5ab64:0x799666,2.2,.8,.75)
  }
 }else{
  crock(x+a,y,k,[[.006,0],[.18,.002],[.241,.121],[.228,.131],[.182,.058],[.01,.054]],worn,12,1.42,.8)
  for(let i=0;i<10;i++)fruit(x+a+.225*sin(i*7),y+.112+.04*cos(i*5),k+.091*cos(i*7),.048,i%3?red:0xb4a241)
 }
 // A cord runs between the ends being worked. The other hand has brought
 // its own material and left a little of it beside the row.
 const u=x+(step?.521:-.518)
 stick([u-.063,y+.033,k+.172],[u+.063,y+.033,k+.172],.018,wood)
 hoop(u,y+.065,k+.173,.073,.062,.009,step?red:linen)
 if(step===1)stick([x-.511,y+.188,k],[x+.491,y+.17,k+.176],.005,linen)
 for(const v of helpers)if(v.yield){
  provisions(b,x+(v.slot?.486:-.478),y+.197,z+.18,v.yield,people[v.id].colour,v.id==='noemi')
 }
 if(s.island){
  const X=x-1.52,Z=k+.343,Y=ground(X,Z)
  stick([X,Y-.06,Z],[X,Y+.295,Z],.015,worn)
  for(let i=0;i<14;i++){
   const j=X+.113*cos(i),n=Z+.087*sin(i)
   stick([j,ground(j,n)-.024,n],[j+.016,Y+.232+.06*sin(i),n],.004,green,4,.0007)
  }
  for(let j=0;j<5;j++)fruit(X+.022*cos(j),Y+.308+.026*sin(j),Z,.014,0xaa5486)
 }
}

export function makeYard(game,life,l,press,read=()=>game.store.plan){
 const {hands,walk,scene}=game,{s}=life
 const {x,z,B,T:top,H,F,table:q,rack:r,field:f}=l
 const bag=[q-.738,top-.173,z+.403]
 const art=wares(game),pads=new Map(),layers=new Map(),release=[],drawn=new WeakSet()
 const root=new T.Group();root.name='co.turn';root.userData.solid=false;scene.add(root)
 const fixed=art.batch('co.trestles',b=>furniture(b,l))
 fixed.userData.solid=true;fixed.userData.surface='wood';root.add(fixed)
 const shelf=(id,u,v,w,d,high)=>{
  const free=walk.ways?.add?.({id:'co.'+id,box:[u-w/2,v-d/2,u+w/2,v+d/2],y:high,surface:'wood'})
  if(free)release.push(free)
 }
 shelf('seat',x-.153,z,2.25,.44,B)
 shelf('table',q,z+.124,1.29,.718,top)
 shelf('rack',r,z-.04,.966,.22,H)
 shelf('work',f,z+.512,1.433,.512,F)
 shelf('cart',x-5.32,z+2.85,.758,.81,ground(x-5.32,z+2.85)+.375)
 let crate=null,serial=0
 // A press has a small, explicit Rapier shape in world metres. It never
 // asks the physics layer to fit a hull to a whole batch of dishes.
 function pad(id,at,w,h,d,material='wood',small=true){
  if(!hands.press)return
  const key='co.'+id
  const mealFor=()=>{
   const v=life.diner()
   return v&&!v.served?v.id:'yard'
  }
  const diner=id==='meal'?mealFor():null
  let a=pads.get(key)
  if(a&&a.diner===diner&&a.w===w&&a.h===h&&a.d===d&&a.node.position.distanceToSquared(vec.fromArray(at))<1e-8){
   a.serial=serial;return
  }
  if(a)drop(a)
  const node=new T.Group();node.name=key;node.position.fromArray(at);root.add(node)
  // A second hit in the same frame must not pass a different person's
  // dish across the valley before the indoor collider has been retired.
  const act=hit=>pads.get(key)===a&&(!diner||diner===mealFor())&&press(id,hit?.player??hit?.by??1)
  // A finger can draw the cord, turn a cup or pull a row to its end.
  // Measure travel only. A single pull cannot turn it straight back.
  const rub=id==='row'||id==='sheet'||id.startsWith('cup.')?(dx,dy,grip)=>{
   if(!grip||drawn.has(grip)||grip.moved<19)return
   drawn.add(grip);act(grip.hit)
  }:undefined
  const o=hands.press(key,node,{material,small,grip:'tap',size:Math.min(.18,w),act,rub,
   shape:R=>[R.ColliderDesc.cuboid(w/2,h/2,d/2)]})
  if(id==='gift.teresa'){
   o.accepts=t=>t.id==='field key'&&game.store.plan.site.begin==='key'&&life.ready('teresa')?'turn':null
   o.accept=()=>act()
  }
  a={key,node,w,h,d,o,serial,diner};pads.set(key,a)
 }
 const vec=new T.Vector3()
 function drop(a){
  hands.remove(a.key,true);a.node.removeFromParent();pads.delete(a.key)
 }
 function layer(key,sign,draw,site){
  const old=layers.get(key)
  if(old?.sign===sign)return
  if(old){old.mesh.removeFromParent();old.mesh.geometry.dispose();layers.delete(key)}
  if(sign===null)return
  const mesh=art.batch('co.'+key,draw)
  if(site){mesh.position.fromArray(site.at);mesh.rotation.y=site.turn*Math.PI/2}
  root.add(mesh);layers.set(key,{mesh,sign})
 }
 function pack(){
  const id=s.pair?.crate?s.pair.id:null
  if(crate&&id!==crate.owner){
   hands.remove(crate.thing.id);crate.mesh.removeFromParent();crate.mesh.geometry.dispose();crate=null
  }
  if(!id||crate)return
  const key='co.crate.'+id,mesh=art.batch('co.chest.'+id,b=>chest(b,people[id].colour))
  mesh.position.fromArray(l.crate);scene.add(mesh)
  const thing=hands.loose(key,mesh,{
   mass:14,material:'wood',sort:'co.chest',grip:'two',two:true,
   shape:R=>[R.ColliderDesc.cuboid(.296,.166,.19).setTranslation(0,.166,0)],
   placed(){if(crate?.thing===thing)press('placed')},taken(){if(crate?.thing===thing)press('lift')}
  })
  crate={mesh,thing,owner:id}
  if(!game.store.thing(key)){
   const {x,y,z}=mesh.position;hands.put(thing,{x,y:y+.035,z},0,{quiet:true})
  }
 }
 // Only a released crate is ours to put down. A disused garden is no
 // landing for it. A roll by the travelling tools shows a temporary stay.
 // Leave a player's subsequent move alone, even if it was only a few paces.
 function land(points,way){
  const w=walk.ways
  for(const [x,z] of points){
   const at={x,y:ground(x,z),z}
   if(l.inside(x,z)||l.where(at,read().site?.home)!==way)continue
   if(w?.stand){
    const probe={},p=w.stand(x,at.y,z,.42,probe)||probe
    if(!Number.isFinite(p.y)||p.surface==='wall'||w.blocked?.(x,p.y,z,.37))continue
    at.y=p.y
   }
   hands.put(crate.thing,at,0)
   return [x,z]
  }
  return null
 }
 function protect(){
  if(!crate||crate.thing.held||crate.thing.carried||crate.thing.travel)return
  const p=crate.mesh.position,plan=read(),b=s.pair,day=s.today.day
  const way=l.where(p,plan.site?.home),home=requested(plan,way)
  const against=way==='one'&&people[b.id].home.apart
  if(way&&way!=='valley'&&(against||shelter(plan,home))){
   const at=land([[l.crate[0],l.crate[2]],[-7.78,2.55],[-8.49,2.66]],null)
   if(at){
    if(!against&&way===b.way)s.parked={id:b.id,way,at,day}
    else delete s.parked
    game.daily.save()
   }
   return
  }
  const kept=s.parked
  if(!kept)return
  if(kept.id!==b.id||kept.way!==b.way||hypot(p.x-kept.at[0],p.z-kept.at[1])>.45){
   delete s.parked;game.daily.save();return
  }
  // Following repairs they can resume work straight away. The untouched
  // crate makes the journey between days, only to an open outside apron.
  const r=life.residence()
  if(day<=kept.day)return
  // Do not deliver in the middle of a later day's repairs, or when a
  // temporary obstruction clears in full view.
  kept.day=day;game.daily.save()
  if(r.pending||r.home==='valley')return
  const points=r.home==='sole'?[[-.57,.79],[-.81,.48],[-.56,-.54]]:
   [[-5.55,-1.31],[-4.71,-1.14],[-6.35,-1.26]]
  if(land(points,b.way)){delete s.parked;game.daily.save()}
 }
 function paint(id,seated,choice,site,secondary){
  serial++;pack();protect()
  const t=s.today,owner=s.pair,record=id&&s.people[id],vis=id&&life.visit(id)
  const v=t.active.filter(n=>life.ready(n)).map(life.visit)
  const on=t.sheet,at=q+.788,z0=z+.034
  const held=owner&&owner.id===id,colour=id?people[id].colour:linen
  const any=v.length>0,here=id&&life.beside(id)
  pad('sheet',[at+.144,top+(on?.831:.57),z0],.336,on?.45:.21,.132,'cloth')
  const waiting=on?t.waiting.filter(n=>life.visit(n).why==='sheet'):[]
  layer('linen',[on,...waiting].join('|'),b=>{
   if(on){
    b.cloth(at+.135,top+1.066,z0,.312,.464,linen)
    for(let i=0;i<waiting.length;i++){
     const u=at+.029+.065*i,h=top+1.068,c=people[waiting[i]].colour
     b.hoop(u,h,z0,.022,.023,.004,c,false)
     b.cloth(u,h,z0+.034,.043,.108,c,true,i)
    }
   }
   else{
    b.cloth(at+.139,top+.681,z0,.267,.205,linen)
    b.stick([at,top+.638,z0],[at+.269,top+.638,z0],.019,paper)
    b.hoop(at+.112,top+.634,z0+.015,.026,.076,.005,red)
   }
  })
  // Cups are enamel side up while an invitation stands. All nineteen fit
  // on the two shelves. One mesh, one fingertip shape per known cup.
  const cups=ids.filter(n=>s.people[n]?.met)
  for(const n of cups){
   const [u,h,k]=l.cup(ids.indexOf(n))
   if(n!==life.resident())pad('cup.'+n,[u,h+.045,k],.104,.099,.108,'ceramic')
  }
  layer('enamel',cups.length?[cups,s.calls,s.kept,life.resident()].join('|'):null,b=>{
   for(const n of cups){
    const i=ids.indexOf(n),[u,h,k]=l.cup(i),c=people[n].colour
    enamel(b,u,h,k,c,s.calls.includes(n)||life.resident()===n,i)
    if(s.people[n].close)b.stick([u-.036,h-.015,k+.084],[u+.036,h-.015,k+.084],.003,c,5)
   }
  })
  const next=life.nextMeal(),diner=life.diner()
  const plate=next&&(!diner||diner.served)&&v.some(a=>!a.served&&!a.sling&&a.id!==t.setting?.id)
  laySupper(site,life,l,pad,layer,diner?life.nextMeal(true):next,diner)
  const coming=t.active.filter(n=>life.current(n)&&!life.ready(n))
  for(const n of coming){
   const [u,h,k]=l.bundle(life.visit(n).slot)
   pad('decline.'+n,[u,h+.059,k],.197,.118,.144,'cloth')
  }
  layer('wrapped',coming.length?coming.map(n=>n+life.visit(n).slot).join():null,b=>{
   for(const n of coming){
    const [u,h,k]=l.bundle(life.visit(n).slot)
    b.board(u,h+.033,k,.179,.066,.126,people[n].colour)
    b.hoop(u,h+.076,k,.039,.018,.005,paper,false)
    b.stick([u-.096,h+.064,k],[u+.096,h+.064,k],.005,linen)
   }
  })
  const waitingGift=a=>a!==diner&&(!a.sling||a.here)&&a.brings&&!a.carried
  for(const a of v)if(waitingGift(a)){
   const [u,h,k]=l.bundle(a.slot)
   pad('gift.'+a.id,[u,h+.067,k],.284,.15,.218,'wicker')
  }
  if(plate)pad('meal',[q,top+.065,z+.32],.283,.14,.23,'ceramic')
  layer('dishes',JSON.stringify([next,plate,diner?.id,v.map(a=>[a.id,a.slot,a.carried,a.brings,a.ate,a.parcel,!!a.sling&&!a.here]),t.day]),b=>{
   for(const a of v){
    const [u,h,k]=l.bundle(a.slot),n=a.id,c=people[n].colour
    if(waitingGift(a)){
     provisions(b,u,h,k,a.brings,c,n==='noemi')
     if(n==='teresa'){
      // The very same madder wool as the knot on the field key.
      const wool=0x9a3727
      for(let j=0;j<5;j++)b.hoop(u,h+.011+j*.008,k,.096+j*.005,.077+j*.004,.0044,j%2?0xb9804d:0x946337,false,19)
      for(let i=0;i<16;i++){
       const a=i*PI/8
       b.stick([u+.092*cos(a),h+.007,k+.074*sin(a)],[u+.12*cos(a),h+.051,k+.096*sin(a)],.0026,oak,5)
      }
      for(let i=0;i<12;i++){
       const a=i*PI/12,e=a+PI/12
       b.stick([u+.112*cos(a),h+.044+.108*sin(a),k],[u+.112*cos(e),h+.044+.108*sin(e),k],.0049,wood,6)
      }
      b.hoop(u-.111,h+.068,k+.008,.013,.016,.0037,wool,true)
      for(let j=0;j<7;j++)b.stick([u-.111+j*.001,h+.069,k+.013],[u-.091+j*.003,h+.016,k+.062+j*.001],.0018,j%2?wool:0xb05041,5)
     }
     if(a.parcel)token(b,u,h,z+.006,'ornella',c)
    }else enamel(b,u,h,k,c,true)
   }
   if(plate)provisions(b,q,top,z+.32,next,blue)
   else{
    b.crock(q,top,z+.305,[[.002,0],[.12,.005],[.136,.033],[.133,.04],[.116,.02],[.007,.016]],linen,16,1,.71)
    if(v.some(a=>a.ate))for(let i=0;i<7;i++)b.fruit(q+.083*sin(i),top+.022,z+.301+.061*cos(i*6),.004,worn)
   }
  })
  const row=life.nextField(),step=row.done?2:t.row?1:0,working=v.filter(a=>a.yield)
  if(!row.done)pad('row',[f+(step?.521:-.518),F+.076,z+.693],.32,.198,.219,'wood')
  layer('swath',JSON.stringify([step,row.kind,working.map(a=>[a.id,a.yield,a.slot]),s.island]),b=>harvest(b,l,row.kind,step,working,s))
  pad('bench',[l.seat.x,B+.016,z],.52,.069,.405,'wood',false)
  if(any&&id)pad('bag',bag,.211,.184,.183,'cloth')
  const show=here&&record.days>=2,keeps=show&&record.sat&&t.day>record.sat&&!record.hung
  const open=seated&&here&&life.willing(id),offer=open&&choice==='hand'
  const stayed=held&&!owner.stayed&&t.day>owner.hand&&here
  const terms=held&&owner.nail&&!owner.settled&&t.day>owner.nail&&here
  if(show&&!vis.remember)pad('mark',[x+.165,B+.046,z-.056],.23,.096,.171,'wood')
  if(keeps||stayed)pad(stayed?'coat':'hang',[x+.175,B+.064,z+.135],.227,.118,.143,'wool')
  if(open)pad('loop',[x+.39,B+.039,z+.142],.129,.088,.128,'wool')
  if(offer)pad('palm',[x-.095,B+.071,z+.18],.146,.143,.137,'wool')
  if(terms)pad('key',[x+.206,B+.061,z+.146],.232,.12,.156,'brass')
  layer('benchthings',JSON.stringify([id,any,here,vis?.remember,show,keeps,open,offer,stayed,terms,t.index,owner?.hand]),b=>{
   if(any&&id){
    const [u,y,k]=bag,h=y-.104
    b.stick([q-.612,top-.029,k],[u-.013,top-.029,k],.01,worn)
    b.stick([u,h+.178,k],[u,top-.029,k],.008,oak)
    b.crock(u,h,k,[[.006,0],[.089,.003],[.097,.071],[.056,.138],[.039,.161]],colour,9,1.17,.87)
    b.hoop(u,h+.139,k,.063,.052,.006,linen,false)
    b.hoop(u,h+.173,k,.042,.044,.008,oak)
   }
   if(show)token(b,x+.165,B,z-.056,id,colour,vis.remember||offer&&(id==='boubacar'||id==='nadia'),1+Math.floor(t.index/4))
   if(keeps||stayed){
    b.board(x+.175,B+.029,z+.137,.19,.052,.123,colour)
    b.board(x+.16,B+.043,z+.14,.036,.052,.124,linen)
    b.cloth(x+.157,B+.06,z+.214,.186,stayed?.276:.169,colour)
   }
   if(terms)token(b,x+.194,B,z+.143,'key',colour)
   if(open){
    b.hoop(x+.39,B+.013,z+.144,.043,.045,.008,linen,false)
    if(offer){
     b.stick([x+.341,B+.014,z+.144],[x-.036,B+.017,z+.19],.005,linen)
     // The second touch is always in the same place, but what each
     // neighbour sets aside there is different.
     const u=x-.095,k=z+.18
     b.hoop(u,B+.022,k,.063,.041,.008,colour,false)
     if(id==='jaco')token(b,x+.113,B,z+.11,'jaco',colour)
     if(id==='boubacar')for(let j=0;j<3;j++){
      const U=x+.062+j*.052
      b.board(U,B+.007,z+.081,.051,.012,.085,paper,0,.13*(j-1))
      b.fruit(U,B+.016,z+.083,.012,j===1?iron:red,.8,.35,1)
     }
     if(id==='zaira'){
      b.fruit(u,B+.058,k,.012,brass,1.5,.76,.8)
      for(const i of [-1,1])b.fruit(u,B+.067,k+i*.011,.009,linen,.98,.38,1.5)
     }
     if(id==='arben')for(const i of [-1,1])b.stone(u+i*.036,B+.004,k,.051,.024,.047,i===1?slate:linen,i)
     if(id==='delfina')b.stick([x+.07,B+.01,z+.096],[x+.234,B+.012,z+.151],.006,brass)
     if(id==='noemi')for(const i of [-1,1])b.stick([u-.04,B+.02,k+i*.018],[u+.053,B+.02,k+i*.018],.004,brass)
     if(id==='nadia')for(let j=0;j<9;j++)b.board(u-.039+j*.01,B+.009,k,.005,.007,.035,[blue,red,brass][j%3])
    }
   }
  })
  // At the end of a visit the row of pegs empties. A returning friend
  // knows which place is theirs, even if neither person seeks a partner.
  const hung=v.filter(a=>s.people[a.id].hung&&(!owner?.stayed||a.id!==owner.id))
  layer('scarves',hung.length?hung.map(a=>a.id+a.slot).join():null,b=>{
   for(const a of hung){
    const u=r+(a.slot?.435:-.435),k=z+.158,y=H-.39,c=people[a.id].colour
    b.stick([u,y,z-.113],[u,y+.022,k],.007,iron)
    b.hoop(u,y+.024,k,.025,.027,.005,c)
    b.cloth(u,y+.014,k,.118,.396,c,true,a.slot)
    b.cloth(u+.014,y+.006,k+.018,.084,.238,c,true,a.slot+4)
   }
  })
  const nailed=owner?.nail,can=held&&life.nailReady(id),pull=choice==='part'
  if(can)pad('hammer',[r+.286,H-.46,z+.11],.234,.33,.137,'iron')
  if(owner){
   pad('unpin',[r+.226,H,z+.119],.162,.166,.142,'iron')
   if(pull)pad('return',[q,top+.08,z+.018],.234,.161,.15,'wool')
  }
  layer('nails',JSON.stringify([owner?.id,nailed,owner?.stayed,owner?.way,t.away,can,pull,s.mended,s.joint]),b=>{
   if(s.joint)token(b,r-.27,H-1.052,z+.059,'aldo',oak,true)
   if(s.mended)token(b,r+.258,H-1.052,z+.042,'mireille',red)
   const u=r+.226,c=owner?people[owner.id].colour:iron
   if(can){
    b.stick([r+.287,H-.623,z+.12],[r+.287,H-.329,z+.12],.019,wood)
    b.board(r+.287,H-.329,z+.12,.18,.057,.047,iron)
   }
   if(owner){
    b.stick([u,H,z-.046],[u,H+.011,z+(nailed?.115:.06)],.012,iron)
    b.hoop(u,H+.007,z+.078,.049,.037,.007,c)
    if(!pull&&owner.stayed&&(!owner.way||!t.away)&&!can)hookCoat(b,u,H,z+.085,c)
    if(pull){
     b.board(q,top+.033,z+.026,.186,.064,.124,c)
     b.stick([q-.056,top+.081,z+.013],[q+.065,top+.081,z+.013],.008,iron)
     b.hoop(q-.049,top+.08,z+.019,.017,.024,.006,brass,false)
    }
   }
  })
  layer('hem',s.bands?JSON.stringify(s.bands):null,b=>{
   for(const [i,season] of ['autumn','winter','spring','summer'].entries()){
    const diners=s.bands[season]?.ids
    if(!diners)continue
    const u=r-.345+.23*i,y=H-1.047,k=z+.176
    b.board(u,y,k-.145,.214,.009,.295,linen)
    b.cloth(u,y,k+.011,.214,.248,linen,false,i)
    for(let j=0;j<diners.length;j++){
     const w=.196/diners.length,n=u-.098+w*(j+.5),c=people[diners[j]].colour
     if(diners.length<6)b.cloth(n,y-.032,k+.049,w*.94,.181,c,false,i+j)
     else b.board(n,y-.119,k+.049,w*.94,.181,.006,c)
     b.stick([n-w*.33,y-.048,k+.058],[n+w*.33,y-.049,k+.058],.0025,paper,5)
    }
   }
  })
  // A low wall takes a stone for every neighbour who has come back to
  // show something. It remains through a move, a new roof or a parting.
  layer('marks',JSON.stringify([s.kept,s.key,s.channel,s.deliveries,t.index,owner?.way,owner?.id,s.tracks,life.joinedHome()]),b=>{
   for(let i=0;i<s.kept.length;i++){
    const u=x-4.15+i%10*.34,v=z-.54+.062*sin((i%10)*2),h=ground(u,v)+.079+Math.floor(i/10)*.085
    b.stone(u,h,v,.412,.098,.312,0x716d60,i*4)
    b.stone(u,h+.093,v+.036,.131,.026,.103,people[s.kept[i]].colour,i)
   }
   if(s.key)token(b,x-4.15,ground(x-4.15,z-.54)+(s.kept.length>10?.297:.211),z-.58,'teresa',brass)
   if(s.border){
    // The repairs read as a band at a distance and separate brush marks
    // at the bench. A new leaf appears after Nadia brings her own things.
    for(let i=0;i<39;i++){
     const u=q-.56+i*.0295
     b.board(u,top+.61,z-.004,.018,.025,.004,[red,blue,brass][Math.floor(i/3)%3],.22*sin(i))
    }
    if(owner?.way&&owner.id==='nadia')b.fruit(q+.579,top+.61,z,.011,green,1.67,.62,.43)
   }
   if(s.river)for(let i=0;i<6;i++){
    const u=x-4.235+i*.33,k=z-.396,h=ground(u,k)
    b.stone(u,h-.024,k,.121,.071,.111,i===1?paper:slate,i+23)
   }
   if(s.book){
    const u=q+.523,k=z+.417,y=ground(u,k)
    b.board(u,y+.013,k,.216,.031,.152,0x435544,.03)
    b.board(u,y+.035,k,.206,.023,.139,paper,.03)
    b.board(u,y+.049,k,.218,.004,.157,0x435544,.03)
    if(t.index>=8)for(let j=0;j<4;j++)b.stick([u-.09,y+.051,k-.051+j*.021],[u-.055,y+.054,k-.047+j*.021],.0015,iron,4)
   }
   if(s.stool){
    const u=q+1.16,k=z-.334,y=ground(u,k)
    b.crock(u,y-.018,k,[[.169,0],[.189,.19],[.166,.391],[.002,.391]],wood)
    for(const dy of [.063,.312])b.hoop(u,y+dy,k,.18,.18,.01,iron,false)
    for(let i=-1;i<=1;i++)b.board(u,y+.385,k+i*.102,i?.237:.339,.024,.102,i?worn:wood)
   }
   if(s.tracks!=null){
    const pairs=Math.min(3,1+Math.floor((t.index-s.tracks)/4))
    for(let n=0;n<pairs;n++)for(let j=0;j<6;j++){
     const u=x-5.082+.139*j,k=z-.461+n*.135+.038*(j%2)
     b.stone(u,ground(u,k)-.009,k,.079,.015,.053,oak,j)
    }
   }
   if(s.saucer||s.channel){
    const u=f-.91,k=z-.203,h=ground(u,k)
    b.crock(u,h,k,[[.11,0],[.142,.056],[.122,.059],[.112,.037],[.003,.036]],blue)
    for(let i=0;i<5;i++)b.stone(u+.088*sin(i),h+.035,k+.056*cos(i),.048,.019,.042,slate,i)
    if(s.channel)b.board(u-.18,h+.029,k,.17,.034,.042,worn,-.11)
    if(s.saucer&&t.season!=='winter'){
     b.fruit(u+.05,h+.062,k+.033,.012,brass,1.36,.76,.74)
     for(const i of [-1,1])b.fruit(u+.054,h+.072,k+.034+i*.009,.008,linen,1,.46,1.5)
    }
   }
  })
  const table=owner?.way?l.desk(life.destination()):null
  const host=secondary&&life.visit(owner.id)
  const supper=!!(host?.here&&!t.setting&&life.ready(owner.id)&&['home','craft'].includes(host.goal))
  if(table){
   const [u,y,k]=table
   pad('tools.'+owner.id,[u,y+.113,k],.38,.269,.303,'cloth')
   if(supper)pad('cottage',[u-.354,y+.061,k+.052],.257,.128,.148,'ceramic')
  }
  layer('workroom',table?[table,owner.id,owner.atHome,supper,Math.floor(t.index/4)].join('|'):null,b=>{
   const [u,y,k]=table,c=people[owner.id].colour
   for(const i of [-1,1]){
    for(const j of [-1,1]){
     const U=u+i*.17,V=k+j*.113
     b.stick([U,ground(U,V)-.029,V],[U,y-.021,V],.024,wood,7)
    }
    b.board(u+i*.17,y-.096,k,.038,.09,.317,oak)
   }
   b.stick([u-.17,y-.53,k-.092],[u+.17,y-.076,k-.092],.017,oak)
   b.board(u,y-.022,k,.462,.043,.36,worn)
   if(owner.atHome){
    b.board(u,y+.004,k,.39,.008,.361,c)
    b.cloth(u,y+.007,k+.183,.391,.208,c)
   }else{
    b.board(u+.146,y+.012,k+.126,.128,.022,.093,c)
    b.hoop(u+.144,y+.023,k+.126,.046,.012,.003,linen,false)
   }
   corner(b,u,y+(owner.atHome?.008:0),k,owner.id,c,1+Math.floor(t.index/4))
   if(supper){
    b.board(u-.354,y-.018,k+.052,.265,.036,.181,worn)
    b.stick([u-.17,y-.23,k+.054],[u-.442,y-.036,k+.054],.017,oak)
    two(b,u-.354,y,k+.052,c,false)
   }
   if(life.residence().pending){
    b.stick([u-.19,y-.24,k],[u+.19,y-.24,k],.079,linen,10)
    for(const d of [-1,1]){
     b.hoop(u+.11*d,y-.24,k,.081,.081,.009,c,'side')
     b.stick([u+.11*d,y-.24,k+.082],[u+.11*d,y-.062,k+.08],.008,oak)
    }
    b.hoop(u+.191,y-.24,k,.057,.057,.004,worn,'side')
    b.hoop(u+.191,y-.24,k,.031,.031,.004,worn,'side')
   }
  })
  for(const a of pads.values())if(a.serial!==serial)drop(a)
  game.shadow.ask([x,B,z],5.9)
 }
 const targets=()=>Object.fromEntries([...pads].map(([key,a])=>[key,a.node.position.toArray()]))
 function dispose(){
  if(crate){hands.remove(crate.thing.id,true);crate.mesh.removeFromParent();crate.mesh.geometry.dispose();crate=null}
  for(const a of pads.values())drop(a)
  for(const f of release)f()
  root.removeFromParent();hands.refile?.(fixed);fixed.geometry.dispose()
  for(const {mesh} of layers.values())mesh.geometry.dispose()
  layers.clear();art.dispose()
 }
 const pocket=id=>art.batch('co.satchel.'+id,b=>satchel(b,people[id].colour))
 return {paint,dispose,targets,pocket,get crate(){return crate}}
}
