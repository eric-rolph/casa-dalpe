import * as T from 'three'
import {layout,stairRun} from './dwellingFlights.js'
import {climber} from './dwellingFlightsWalk.js'
import {brace,cleat,gripRope,pendant,score} from './dwellingFlightsCraft.js'
import {lifting} from './tandemLift.js'
import {bench,DOORS,HOMES,MATERIALS,position,surface} from './dwellingPlan.js'
import {endPoints,jointId,rackId,toolId,workshop} from './dwellingWork.js'
import {batch,bundle,button,clear,dims,hingeRope,lifted,rackAt,shop,supply,top,trestle} from './dwellingCraft.js'
import {fittings} from './dwellingFinish.js'
import {fitting} from './dwellingFit.js'

const {min,max,abs,sin,cos,hypot,PI}=Math
const near=(a,b)=>hypot(a.x-b[0],a.y-b[1],a.z-b[2])
const cube=(w,h,d,y=0)=>R=>[R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(0,y,0)]
const material=t=>t?.dwellingPiece||null
const workSide=(p,hit)=>{
 const q=hit?.point
 if(!q)return 1
 return (q.x-p.at[0])*cos(p.yaw)-(q.z-p.at[2])*sin(p.yaw)<-.018?-1:1
}
const target=p=>{
 if(p.kind==='join')return {...p,at:position(p,0,-.28,.12)}
 if(p.kind==='slot'||p.kind==='inside'||p.kind==='upper'||p.kind==='winter')return {...p,at:position(p,0,0,.076)}
 if(p.kind==='outer')return {...p,at:position(p,0,0,.036)}
 return p
}
const handWord={beam:'wood',larch:'wood',slate:'schistLift',glass:'pin',iron:'metal',cloth:'cloth',lime:'mortar'}
// The painted one leans in the far corner, clear of the chimney, the bed and the
// table that may come into that room.
const doorHome=m=>m==='paintedDoor'?{at:[-6.72,-.748,-6.36],yaw:0}:{at:[1.08,.004,-.825],yaw:PI}

export function make(game,plan=game.store.plan){
 const {hands,scene,walk,store,daily,journey}=game
 const w=workshop(game),{s}=w,mats=shop(game),finish=fittings(game,mats)
 const climb=climber(game,s)
 const handles=new Map(),stock=new Map(),parts=new Map(),unsub=[]
 let dirty=true,last=null,grip=null,carried=null,oldMonth=0,folding=false
 const shadow=(p,r=.9)=>game.shadow.ask(p.at||p,r)
 const say=m=>game.sound(handWord[m]||'wood',.44)
 const group=(id,at,yaw=0)=>{
  const r=new T.Group();r.name=id;r.position.fromArray(at);r.rotation.y=yaw;scene.add(r)
  r.userData.solid=false;r.updateMatrixWorld(true);return r
 }
 const discard=(id,keep=true)=>{
  const t=handles.get(id);if(!t)return
  if(hands.get(id)===t)hands.remove(id,keep)
  clear(t.root);t.root.removeFromParent()
  handles.delete(id)
 }
 function press(id,at,yaw,make,o){
  const root=group(id,at,yaw),k=batch(149)
  if(id.startsWith('dw.rest.'))root.rotateX(-.153)
  make(k);k.show(root,mats)
  const t=hands.press(id,root,{reach:2.71,...o})
  handles.set(id,t);return t
 }
 function change(t,make){
  const k=batch(149)
  clear(t.root);make(k);k.show(t.root,mats)
 }
 const valid=m=>MATERIALS.includes(m)||DOORS.includes(m)
 function carry(m,reload=false){
  const id=toolId(m),door=DOORS.includes(m)
  if(!reload&&hands.held)return false
  if(!door&&!w.issue(m))return false
  if(handles.has(id))discard(id,false)
  if(door)discard('dw.rest.'+m)
  const root=group(id,door?doorHome(m).at:rackAt(m),door?doorHome(m).yaw:0)
  const k=batch(410+MATERIALS.indexOf(m)),[width,h,d,mass]=dims[m]
  const {n=1,used=0}=s.out[m]||{}
  bundle(k,m,n,used);k.show(root,mats)
  const t=hands.loose(id,root,{sort:'dw.'+m,material:surface[m],dwellingPiece:m,
   mass,shape:'box',box:new T.Box3(new T.Vector3(-width/2,0,-d/2),new T.Vector3(width/2,h,d/2)),
   grip:door||m==='beam'?'two':m==='iron'||m==='lime'?'shaft':m==='glass'?'edge':undefined,
   ...(m==='iron'||m==='lime'?{gripAt:[0,m==='iron'?.024:.12,m==='iron'?-.1:0],gripAxis:[0,0,1]}:{}),
   hold:door?[.39,-.28,-.72]:m==='beam'?[0,-.34,-.66]:[.21,-.29,-.54],
   // The normal press, touch and E paths go through accepts/accept. In a
   // pull the hands keep the first hit, even if a stroke runs past the wood.
   strokes:hit=>!!(hit?.thing?.dwellingJoint&&hit.thing.accepts?.(t,hit)),
   taken(){dirty=true}})
  t.n=n;handles.set(id,t)
  if(!reload){hands.take(t);say(m)}
  dirty=true;return true
 }
 function showStock(m){
  const id=rackId(m),out=!!s.out[m],heap=max(0,(s.heap[m]||0)-(s.clean[m]||0)),key=[out,heap].join()
  const from=stock.get(m)
  if(from?.key===key)return
  const draw=k=>supply(k,m,out,heap)
  if(from){change(from.t,draw);from.key=key;return}
  const [W,H,D]=dims[m]
  const take=()=>{if(!hands.held)carry(m);return true}
  const t=press(id,rackAt(m),0,draw,{material:surface[m],small:true,shape:cube(max(W,.17),H,D,H/2),
   tap:take,act:take,
   accepts:q=>MATERIALS.includes(material(q))?'turn':null,
   accept:q=>{
    const a=material(q);if(!MATERIALS.includes(a))return false
    discard(toolId(a),false);w.returnBundle(a);dirty=true;say(a)
    if(a!==m)carry(m)
    return true
   }})
  stock.set(m,{t,key})
 }
 function doors(){
  for(const m of DOORS){
   const id='dw.rest.'+m
   const out=handles.has(toolId(m))||Object.values(s.work).some(j=>j.m===m)
   if(out||!store.plan.site.things.some(t=>t.thing===m&&t.rule===3)){discard(id);continue}
   if(handles.has(id))continue
   const {at,yaw}=doorHome(m),[W,H,D]=dims[m],pick=()=>carry(m)
   press(id,at,yaw,k=>bundle(k,m),{material:'wood',shape:cube(W,H,D,H/2),tap:pick,act:pick})
  }
 }
 function after(p){
  dirty=true;shadow(p,1.5)
  const q=hands.held,m=material(q)
  if(!valid(m))return
  const b=s.out[m]
  if(!b){
   if(DOORS.includes(m)&&!Object.values(s.work).some(j=>j.m===m))return
   discard(q.id,false)
  }else if(b.n!==q.n){
   change(q,k=>bundle(k,m,b.n,b.used));q.n=b.n
   q.footing=q.clasp=q.shaped=null
   for(const o of q.root.children){o.userData.cast=o.castShadow;o.castShadow=false}
  }
 }
 function hand(p,hit,m,which){
  if(climb.busy)return false
  const j=s.work[p.key]
  if(p.kind==='way'&&s.work[(p.hatch?'way.':'hatch.')+p.home])return false
  let done=false
  if(j){
   if(m==='iron'&&j.m!=='iron')done=w.cancel(p)
   // A press between the slings takes the one that hangs lower.
   else done=w.stroke(p,which??(j.ends&&j.ends[0]>j.ends[1]?1:0))
  }else if(which==null)done=w.tryOn(p,m||'hand',workSide(p,hit))
  if(done||j&&!s.work[p.key])after(p)
  return done
 }
 // Distance, not time. A stopped hand never moves the course. A new
 // grip is needed after the last piece, even on a long swipe.
 function rub(p,g,dx,dy,end=null){
  if(g.dwDone)return
  const d=hypot(dx,dy),span=max(30,min(85,(globalThis.innerHeight||720)*.073))
  if(!g.dwMark){
   g.dwMark={run:0,dx:0,dy:0}
   if(!s.work[p.key]){
    if(!hand(p,g.hit,material(hands.held),end))return
    g.dwMark.new=true
   }
  }
  const a=g.dwMark;a.dx+=dx;a.dy+=dy;a.run+=min(d,span*2)
  const j=s.work[p.key]
  if(!j)return
  if(!a.new&&!a.pressed&&end===null&&a.dx<-.85*span&&abs(a.dx)>abs(a.dy)*1.6){
   if(w.cancel(p))after(p)
   g.dwDone=true;return
  }
  while(a.run>=span&&!g.dwDone){
   a.run-=span;a.pressed=true
   const i=end??(j.ends&&j.ends[0]>j.ends[1]?1:0)
   hand(p,g.hit,material(hands.held),i)
   if(!s.work[p.key])g.dwDone=true
  }
 }
 function touch(p,end=null){
  const draw=end==null?target(p):{...p,at:endPoints(p)[end]}
  const act=hit=>hand(p,hit,null,end)
  const accepts=(q,hit)=>{
   const m=material(q),j=s.work[p.key]
   if(!m)return null
   if(j)return m===j.m||m==='iron'?'turn':null
   return end==null&&w.fits(p,m,workSide(p,hit))?'turn':null
  }
  return {draw,o:{dwellingJoint:p.key,dwellingEnd:end,material:p.closed?'stone':p.rope?'wood':surface[s.work[p.key]?.m]||'wood',
   small:true,shape:(p.foot||p.overhead)&&end===null?cube(.316,.069,.206,.014):
    end!==null?cube(.235,.203,.092):p.rope?cube(.241,.466,.117,-.044):cube(.184,.248,.117),
   tap:act,act,accepts,accept:(q,hit)=>hand(p,hit,material(q),end),rub:(dx,dy,g)=>rub(p,g,dx,dy,end)}}
 }
 function stage(p,job,used){
  const key='dw.haul.'+p.key,sig=[p.at,job.m,job.k,job.mark,job.ends].join()
  used.add(key)
  const prior=parts.get(key)
  if(prior?.sig===sig)return
  if(prior){clear(prior.root);prior.root.removeFromParent()}
  const [a,b]=endPoints(p),root=group(key,[0,0,0]),k=batch(82)
  const c=store.plan[p.home],op=w.check(p,job)
  if(op&&p.kind==='way')score(k,c,job,op)
  else if(op)fitting(k,c,p,job,op)
  if(job.ends)lifted(k,a,b,job.ends,p,c)
  k.show(root,mats);parts.set(key,{sig,root})
  if(!job.ends)return
  for(let i=0;i<2;i++){
   const id='dw.'+i+'.'+p.key,{draw,o}=touch(p,i),paint=k=>hingeRope(k,job.ends[i])
   if(handles.has(id))change(handles.get(id),paint)
   else press(id,draw.at,draw.yaw,paint,o)
  }
 }
 function sync(){
  dirty=false;carried=material(hands.held)
  const eye=game.camera.position,used=new Set(),date=journey.now.month
  last=eye.clone();oldMonth=date
  for(const m of MATERIALS){
   showStock(m)
   const q=handles.get(toolId(m)),b=s.out[m]
   if(q&&b&&q.n!==b.n){change(q,k=>bundle(k,m,b.n,b.used));q.n=b.n}
  }
  doors()
  for(const p of w.locations()){
   const j=s.work[p.key],id=jointId(p)
   if(!j&&p.kind==='way'&&(p.hatch&&carried||s.work[(p.hatch?'way.':'hatch.')+p.home]))continue
   const offer=!j&&carried&&near(eye,p.at)<3.65&&(w.fits(p,carried)||w.fits(p,carried,-1))
   if(!j&&!offer&&!p.hatch&&!(p.closed&&w.fits(p,'hand')))continue
   used.add(id)
   const sig=[p.at,p.closed,j?.m||carried,j?.k,!!j].join()
   const last=parts.get(id)
   if(!last||last.sig!==sig){
    const {draw,o}=touch(p),paint=k=>p.hatch?cleat(k,j?.k):button(k,p,carried,j)
    if(last&&last.p===p)change(handles.get(id),paint)
    else{discard(id);press(id,draw.at,draw.yaw,paint,o)}
    parts.set(id,{p,sig})
   }
   if(j&&!j.rows)stage(p,j,used)
  }
  for(const [key,value] of parts)if(!used.has(key)){
   if(value.root){
    clear(value.root);value.root.removeFromParent()
    for(const i of [0,1])discard('dw.'+i+'.'+key.slice(8))
   }else discard(key)
   parts.delete(key)
  }
 }
 // Reuse both grips while the stiles stay put. A moved ladder has
 // different grip roots, even when the type and receipt are unchanged.
 const flights=new Map()
 function takeDown(home){
  const f=flights.get(home)
  if(!f)return
  for(const id of f.ids)discard(id)
  if(f.root){clear(f.root);f.root.removeFromParent()}
  f.off?.();flights.delete(home)
 }
 function flight(home,c,r){
  const l=c.levels[0],hatch=w.find('hatch.'+home)
  const sig=JSON.stringify([l,r?.gap,hatch?.at])
  if(flights.get(home)?.sig===sig)return
  takeDown(home)
  if(!l?.at)return
  const f={sig,ids:[]}
  flights.set(home,f)
  if(r?.kind==='ladder'){
   const [x,z]=l.at
   for(const i of [0,1]){
    const id='dw.ladder.'+home+i,y=c.floors[i]+(i?.46:1.26)
    const grab=hit=>hands.get(id)===t&&climb.grab(home,i,hit)
    const t=press(id,[x,y,z+(r.high+.9-y)*r.lean+.039],0,k=>gripRope(k,r.lean),
     {shape:cube(.3,.24,.12),material:'wood',act:grab,tap:grab,
      rub:(dx,dy,g)=>{
       g.haul=(g.haul||0)+hypot(dx,dy)
       if(g.haul>36&&!g.dwDone){g.dwDone=true;grab(g.hit)}
      },small:true})
    f.ids.push(id)
   }
   return
  }
  if(!r&&l.kind!=='ladder'){
   const k=batch(233),id='dw.brace.'+home
   f.root=group(id,[0,0,0])
   brace(k,c);k.show(f.root,mats)
   f.off=walk.ways?.add?.({id,box:stairRun(l.at).box,y:c.floors[1]-.12,low:c.floors[0],surface:'wood'})
  }
  if(!hatch)return
  const [x,,z]=hatch.at,y=c.floors[0]+1.33,id='dw.pull.'+home
  const {o}=touch(hatch)
  press(id,[x,y,z],0,k=>pendant(k,c.floors[1]-c.deck-y-.019,c.deck),
   {...o,shape:cube(.248,.23,.13)})
  f.ids.push(id)
 }
 function refresh(deed,next=store.plan){
  climb.refresh(next)
  let shown=next
  for(const home of HOMES){
   const c=next[home],r=layout(c,home)
   const key='hatch.'+home
   if(s.work[key]&&!w.find(key))w.cancel({key,home})
   // Keep the timber visible. Until the hatch is open there cannot
   // be walkable treads running into a solid ceiling.
   if(!r&&c.levels[0]?.at&&c.levels[0].kind!=='ladder')
    shown={...shown,[home]:{...c,levels:[]}}
   flight(home,c,r)
  }
  finish.refresh(shown);dirty=true
 }
 function tick(){
  climb.tick()
  finish.tick()
  const g=hands.grip
  if(g?.stroking&&g.hit?.thing?.dwellingJoint){
   const hit=g.hit,t=hit.thing,p=w.find(t.dwellingJoint)
   if(p&&hands.held){
    if(grip?.g!==g)grip={g,x:g.x,y:g.y}
    const dx=g.lx-grip.x,dy=g.ly-grip.y
    if(dx||dy)rub(p,g,dx,dy,t.dwellingEnd)
    grip.x=g.lx;grip.y=g.ly
   }
  }else grip=null
  const m=material(hands.held)
  if(dirty||m!==carried||m&&(last.distanceToSquared(game.camera.position)>.36||oldMonth!==journey.now.month))sync()
 }
 const yard=group('dw.trestle',[bench[0],top,bench[1]]),k=batch(313)
 trestle(k);k.show(yard,mats,true)
 if(hands.ready)hands.refile(yard)
 if(walk.ways?.add)unsub.push(walk.ways.add({box:[bench[0]-1.27,bench[1]-.62,bench[0]+1.27,bench[1]+.41],y:top,id:'dw.trestle',surface:'wood'}))
 for(const m of [...MATERIALS,...DOORS])if(s.out[m]||DOORS.includes(m)&&store.thing(toolId(m)))carry(m,true)
 refresh(null,plan);climb.recover();sync()
 const guide=()=>hint(game,w)
 unsub.push(daily.guide('dwelling',guide))
 const api=game.dwelling={cooperate:lifting(game,w,handles,p=>{dirty=true;shadow(p,1.5)}),report:()=>({...w.report(),near:[...parts.keys()],held:material(hands.held),guide:guide()})}
 return {tick,refresh,dispose(){
  if(folding)return
  folding=true;w.dispose();finish.dispose()
  for(const home of HOMES)takeDown(home)
  for(const stop of unsub)stop?.()
  for(const id of [...handles.keys()])discard(id)
  for(const o of parts.values())if(o.root){clear(o.root);o.root.removeFromParent()}
  parts.clear();stock.clear()
  yard.removeFromParent();if(hands.ready)hands.refile(yard);clear(yard);mats.dispose()
  if(game.dwelling===api)delete game.dwelling
 }}
}

// One quiet notebook suggestion, requested by the parent. The work also
// stands on its own with the notebook shut.
function hint(game,w){
 const plan=game.store.plan,h=w.active(),c=plan[h],S=h==='sole',L=S?'S':'F'
 const {s}=w,tool=material(game.hands.held),eye=game.camera.position
 const at=(p,label)=>({at:[...p],label})
 const point=(key,m,label)=>{
  const joint=w.find(key)
  if(!joint||!w.fits(joint,m))return null
  if(tool===m||m==='hand')return at(target(joint).at,label)
  const pack=game.hands.get(toolId(m))
  const pos=pack&&near(eye,pack.root.position.toArray())<4?pack.root.position.toArray():rackAt(m)
  return at(pos,{larch:'Take larch boards',slate:'Take split stone',beam:'Lift a timber',iron:'Take the pry bar',glass:'Take a frame',cloth:'Take the wool',lime:'Take the lime float'}[m])
 }
 const pending=Object.keys(s.work).map(w.find).filter(Boolean).sort((a,b)=>near(eye,a.at)-near(eye,b.at))[0]
 if(pending){
  const j=s.work[pending.key]
  if(j.ends&&j.ends.some(n=>n<2))return at(endPoints(pending)[j.ends[0]>j.ends[1]?1:0],w.help()?'Lift together':'Pull the low sling')
  const labels={open:'Ease the stone out',strip:'Pass the slabs down',skin:'Bed the next course',render:'Spread the lime',insulate:'Press the lining home',hang:'Seat the hinge pins'}
  return at(target(pending).at,labels[j.kind]||'Draw the peg home')
 }
 const roof='roof.'+h,prop='prop.'+h,r=c.roof,room=S?'S.view':'F.up'
 const want=(key,m,label)=>[key,m,label]
 const tasks=[]
 if(c.open[L+'.pass.door'].leaf==='hole')tasks.push(want('slot.'+L+'.pass.door','larch','Hang the door'))
 if(!c.winter)tasks.push(want('winter.'+room,'cloth','Hang the wool inside'))
 if(!r.props.length&&r.state==='found')tasks.push(want(prop,'beam','Shore the floor beam'))
 if(r.state==='found'&&r.props.length&&!r.beams)tasks.push(want(roof,'beam','Splice the old beam'))
 if(r.state==='gone'||r.off||r.on){
  tasks.push(want(roof,'beam','Raise the ridge'),want(roof,'larch','Board over the rafters'))
  for(const f of c.firm.faces)if(c.upper.kind==='none'||!c.upper.faces.includes(f))tasks.push(want('upper.'+f,'larch','Close the frame'))
 }
 if(!['new','mended'].includes(r.state)||r.off||r.on)tasks.push(want(roof,'slate','Bed the roof stones'))
 const id=S?'S.field.eye':'F.valley.eye'
 if(!['pane','sash','deep'].includes(c.open[id].leaf))tasks.push(want('slot.'+id,'glass','Glaze the window'))
 if(c.rooms[room.slice(2)].floor==='planks')tasks.push(want('floor.'+room,'larch','Lay fresh boards'))
 if(!c.beds.length)tasks.push(want('room.'+room,'cloth','Make up a bed'))
 if(tool){
  const job=tasks.find(([key,m])=>m===tool&&w.fits(w.find(key),m))
  if(job)return point(...job)
  const choice=w.locations().filter(p=>w.fits(p,tool)).sort((a,b)=>near(eye,a.at)-near(eye,b.at))[0]
  if(choice)return at(target(choice).at,tool==='iron'?'Lift the old work':'Try the fit here')
 }
 for(const q of tasks){const next=point(...q);if(next)return next}
 const other=S?'faggio':'sole'
 if(!plan[other].roof.props.length&&plan[other].roof.state==='found')return point('prop.'+other,'beam','Shore the other house')
 return null
}
