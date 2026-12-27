import * as T from 'three'
import {ground} from '../site.js'
import {footing,onBoard,passages} from './companyHome.js'
import {walkHome} from './companyRoute.js'

// Keep the beech path short and open. A later obstacle (a new stair, for
// example) can ask the walker's own pathfinder for a detour. No wall tests
// against rendered triangles, and no search at all on an ordinary visit.
const {hypot,atan2,sin,cos,abs,exp,min,max,PI}=Math
const point=a=>({x:a[0],y:a[1],z:a[2]})
const wrap=a=>atan2(sin(a),cos(a))
const stand=(x,z)=>[x,ground(x,z),z]
export function makeFeet(game,life,l,load,hello,change,plan,room,pocket){
 const {scene,hands,walk,camera}=game,ways=walk.ways
 const actors=new Map(),home=walkHome(game,plan)
 const otherEye=()=>Object.hasOwn(game,'tandem')?game.tandem?.camera?.position:null
 function viewer(p){
  const other=otherEye()
  return other&&p.distanceToSquared(other)<p.distanceToSquared(camera.position)?other:camera.position
 }
 let gone=false
 function place(a){
  const v=a.visit,i=v.slot
  switch(v.goal){
  case 'supper':return room()?passages(plan(),room())[0].at:l.wait(i)
  case 'turn':return l.wait(i)
  case 'field':return l.work(i)
  case 'table':return stand(v.table[0]+(i?.29:-.29),v.table[1]+.771)
  case 'bench':return l.sit(v.chair??0)
  case 'craft':case 'home':return l.place(life.destination())
  default:return l.start(i)
  }
 }
 function setRoute(a){
  const v=a.visit,i=v.slot,end=place(a),p=a.figure.root.position
  a.path?.drop();a.path=null;a.stopped=false;a.index=0;a.route=[]
  a.goal=v.goal;a.chair=v.chair;a.address=v.goal==='home'||v.goal==='craft'?life.destination():null
  home.reset(a)
  if(v.trip)return
  if(v.goal==='supper'||a.address)v.foot=p.toArray()
  if(a.address){
   a.desk=l.desk(a.address)
   // A deed can change the destination between a save and the next
   // step. The foothold is authoritative, the old arrival flag is not.
   if(v.here&&hypot(p.x-end[0],p.z-end[2])>.08){
    v.here=false;game.daily.save();change()
   }
  }
  if(v.goal!=='supper')a.work=null
  a.end=end;a.detour=false
  const sx=l.x-4.654,sz=l.z+1.65+i*.51
  // Keep clear of the two raised trestles. A guest rises off the bench
  // before crossing the path, and approaches the last few steps straight on.
  if(p.x<l.x-5.93&&end[0]>l.x-5.93)a.route.push(stand(p.x,l.z+1.78))
  if(p.z<l.z+.96&&abs(p.x-end[0])>.26)a.route.push(stand(p.x,sz))
  if(end[0]<l.x-5.93&&p.x>l.x-5.93){
   if(p.x>sx)a.route.push(stand(sx,l.z+1.78))
   a.route.push(stand(end[0],l.z+1.78))
  }else if(p.x<sx&&end[0]>sx||p.x>sx&&end[0]<sx)a.route.push(stand(sx,sz))
  if(abs(p.x-end[0])>.35&&end[2]<sz-.26)a.route.push(stand(end[0],sz))
  a.route.push(end)
 }
 function create(v){
  const a={id:v.id,visit:v,figure:null,pose:{action:'idle',look:[0,0,0],hand:null,speed:0},
   target:[0,0,0],shadow:[0,0,0],proxy:null,walked:0,stride:0,trouble:false}
  actors.set(a.id,a)
  Promise.resolve().then(()=>gone||actors.get(a.id)!==a?null:load(game,a.id)).then(figure=>{
   if(gone||actors.get(a.id)!==a){figure?.dispose();return}
   a.figure=figure
   const root=figure.root
   const saved=Array.isArray(v.foot)&&v.foot.length===3&&v.foot.every(Number.isFinite)
   const start=saved?[...v.foot]:v.here?place(a):v.why==='home'?l.place(life.destination()):l.start(v.slot)
   if(ways?.stand){
    const s=footing(ways,...start)
    if(Number.isFinite(s.y)&&s.surface!=='wall'&&abs(s.y-start[1])<=.42)start[1]=s.y
   }
   root.position.fromArray(start);root.rotation.order='YXZ'
   root.rotation.y=v.here?(v.goal==='supper'&&room()?PI+room().turn*PI/2:0):1.82
   root.name='co.walker.'+a.id;root.userData.solid=false;scene.add(root)
   a.shadow.splice(0,3,...start)
   setRoute(a)
   const model=new T.Group()
   model.name='co.body.'+a.id;model.position.copy(root.position);model.position.y+=.91
   model.userData.solid=false;scene.add(model)
   a.proxy=hands.press('co.hello.'+a.id,model,{material:'cloth',alive:true,grip:'none',
    shape:R=>[R.ColliderDesc.capsule(.47,.218).setSensor(true)],
    act:hit=>actors.get(a.id)===a&&a.visit.here&&hello(a.id,hit?.player??hit?.by??1)})
   change()
  }).catch(err=>{
   if(gone||actors.get(a.id)!==a)return
   a.trouble=String(err?.message||err).slice(0,160);change()
  })
 }
 function remove(a){
  a.path?.drop()
  if(a.proxy){hands.remove(a.proxy.id,true);a.proxy.root.removeFromParent()}
  if(a.bag){a.bag.removeFromParent();a.bag.geometry.dispose()}
  if(a.figure){
   a.figure.root.removeFromParent();a.figure.dispose()
   game.shadow.ask(a.shadow,1.7)
  }
  actors.delete(a.id)
 }
 function sync(){
  const t=life.s.today
  for(const a of actors.values())if(t.visits[a.id]!==a.visit||!t.active.includes(a.id))remove(a)
  for(const id of t.active)if(!actors.has(id))create(t.visits[id])
 }
 function path(a,p){
  if(!a.path.work(.45))return
  const steps=a.path.path
  a.path=null
  if(!steps?.length){a.stopped=true;return}
  a.index=0;a.route=steps.map(q=>[q.x,q.y,q.z])
  const last=a.route.at(-1)
  if(hypot(last[0]-a.end[0],last[2]-a.end[2])>.32){a.stopped=true;return}
  if(hypot(p.x-a.end[0],p.z-a.end[2])>.3)a.detour=true
 }
 function approach(a,p,dt){
  if(a.visit.trip){
   const d=home.advance(a,p,dt,life.reached,setRoute)
   steps(a,p,d)
   return d
  }
  if(a.path){path(a,p);return 0}
  if(a.stopped)return 0
  const v=a.visit
  let distance=0,dtLeft=dt
  while(a.index<a.route.length&&dtLeft>0){
   const q=a.route[a.index],dx=q[0]-p.x,dz=q[2]-p.z,d=hypot(dx,dz)
   if(d<.003){a.index++;continue}
   const uphill=(q[1]-p.y)/d,speed=(v.slot?1.18:1.31)/max(1,1+uphill*.75)
   const step=min(.095,d,dtLeft*speed),x=p.x+dx/d*step,z=p.z+dz/d*step
   const y=ways?.pass?ways.pass(p.x,p.y,p.z,x,z):ground(x,z)
   if(!Number.isFinite(y)){
    // The walker's net is 25 cm. Leave room for the last clear node
    // beside a high board, then let the walker line up the final step.
    if(ways?.seek&&!a.detour)a.path=ways.seek(p,point(a.end),undefined,.3)
    else a.stopped=true
    break
   }
   p.set(x,y,z);if(v.foot)p.toArray(v.foot)
   a.bearing=atan2(dx,dz)
   dtLeft-=step/speed;distance+=step
   if(step===d)a.index++
  }
  if(a.index>=a.route.length&&!a.stopped){
   if(v.goal==='supper'&&room()){
    if(hypot(p.x-a.end[0],p.z-a.end[2])>.08)a.stopped=true
    else home.begin(a,room())
   }else{life.reached(a.id);a.final=true;a.rejoin=false}
  }
  steps(a,p,distance)
  return distance
 }
 function steps(a,p,distance){
  if(distance){
   a.walked+=distance
   if(a.walked>=a.stride+.712){
    a.stride=a.walked
    if(a.visit.foot)game.daily.save()
    const d=viewer(p).distanceTo(p)
    if(d<10){
     const indoors=a.visit.trip&&ways.room?.(p.x,p.y,p.z)
     game.sound(!indoors&&life.s.today.season==='winter'?'snow':'step',.24/(1+.13*d*d))
    }
   }
  }
 }
 // Only the human owns the physics body. Keep the free handle in reach
 // while walking together. Don't drag the actor through a wall if the player
 // takes a short cut. Returning the load to the ground ends the gesture.
 const handle=new T.Vector3()
 function carry(a,p,crate,dt){
  if(!a.hauling){
   a.hauling=true;a.path?.drop();a.path=null
   a.side=p.x<crate.mesh.position.x?-1:1
  }
  const box=crate.mesh
  handle.set(.313*a.side,.194,0).applyQuaternion(box.quaternion).add(box.position)
  const dx=handle.x-p.x,dz=handle.z-p.z,d=hypot(dx,dz)
  a.bearing=atan2(dx,dz)
  const amount=min(d-.395,2.05*dt)
  let moved=0
  while(moved<amount){
   const step=min(amount-moved,.085),x=p.x+dx*step/d,z=p.z+dz*step/d
   if(l.inside(x,z))break
   const y=ways?.pass?ways.pass(p.x,p.y,p.z,x,z):ground(x,z)
   if(!Number.isFinite(y))break
   p.set(x,y,z);moved+=step
  }
  a.walked+=moved
  return moved
 }
 function pose(a,p,drift,dt,choice,selected){
  const v=a.visit,i=v.slot,o=a.pose,to=o.look,h=a.target,eye=viewer(p)
  const range=p.distanceToSquared(eye),near=range<22
  const carrying=v.sling&&!v.here&&!a.hauling
  const under=carrying&&v.trip&&(a.low||ways.lid?.(p.x,p.y,p.z)<p.y+1.84)
  let yaw=a.bearing??0
  o.speed=dt>0?drift/dt:0;o.hand=null
  if(a.hauling){
   o.action=drift?'walk':'work'
   handle.toArray(to)
   if(p.distanceToSquared(handle)<1.94){handle.toArray(h);o.hand=h}
  }else if(!v.here||a.rejoin){
   o.action=drift?'walk':'idle'
   to[0]=p.x+sin(yaw)*2;to[1]=p.y+1.41;to[2]=p.z+cos(yaw)*2
   if(carrying){
    // Lower the loop before the lintel, looking down at the next tread.
    // At a shut door the parcel stays in hand, with both feet at rest.
    const reach=under?.33:.36
    o.action=under||drift?'walk':'offer'
    h[0]=p.x+reach*sin(yaw)+.12*cos(yaw);h[1]=p.y+(under?.76:1.226)
    h[2]=p.z+reach*cos(yaw)-.12*sin(yaw);o.hand=h
    if(under){
     to[0]=p.x+.68*sin(yaw);to[1]=p.y+.12;to[2]=p.z+.68*cos(yaw)
    }else if(a.waiting&&near)eye.toArray(to)
   }
  }else{
   eye.toArray(to)
   yaw=near?atan2(to[0]-p.x,to[2]-p.z):.12
   const mine=selected===a.id
   if(v.goal==='field'){
    yaw=PI;o.action='work'
    h[0]=p.x+(i?.088:-.088);h[1]=l.F+.113;h[2]=l.z+.644
    o.hand=h;to[0]=h[0];to[1]=h[1];to[2]=h[2]
   }else if(v.goal==='bench'){
    yaw=.28
    o.action=mine&&choice==='hand'?(a.id==='jaco'?'rest':'offer'):v.remember?'rest':v.ate?'eat':'sit'
    if(o.action==='offer'){
     h[0]=l.x-.095;h[1]=l.B+.09;h[2]=l.z+.18;o.hand=h
    }else if(!near){to[0]=p.x+2;to[1]=p.y+1.24;to[2]=p.z+6}
   }else if(v.goal==='supper'&&room()){
    const site=room()
    yaw=PI+site.turn*PI/2
    o.action=v.tied?'rest':v.piece?'work':v.served?'eat':v.carried||!v.brings?'idle':'offer'
    const target=o.action==='work'?a.work:o.action==='offer'?a.offer:a.bowl
    if(target&&o.action!=='rest'&&o.action!=='idle'){
     for(let j=0;j<3;j++)h[j]=to[j]=target[j]
     if(o.action!=='eat')o.hand=h
    }else if(!near){
     to[0]=site.at[0];to[1]=site.at[1]+.06;to[2]=site.at[2]
    }else yaw+=.56*wrap(atan2(to[0]-p.x,to[2]-p.z)-yaw)
   }else if(v.goal==='table'){
    yaw=PI;o.action=v.ate?'eat':v.hello?'offer':'greet'
    to[0]=v.table[0];to[1]=p.y+.78;to[2]=v.table[1]
   }else if(v.goal==='craft'){
    const d=a.desk
    yaw=atan2(d[0]-p.x,d[2]-p.z);o.action='work'
    h[0]=to[0]=d[0];h[1]=to[1]=d[1]+.115;h[2]=to[2]=d[2]
    o.hand=h
   }else if(v.goal==='home'){
    o.action='rest'
   }else if(v.hello){
    o.action=v.brings&&!v.carried?'offer':'idle'
    if(o.action==='offer'){
     h[0]=p.x+.315;h[1]=p.y+.97;h[2]=p.z-.228;o.hand=h
     to[0]=l.table;to[1]=l.T;to[2]=l.z+.204
    }
   }else o.action=near?'greet':'idle'
  }
  const root=a.figure.root
  const turn=1-exp(-9*dt)
  root.rotation.y+=wrap(yaw-root.rotation.y)*turn
  // A small forward lean at the ankles keeps even the tallest crown
  // under the inner lintel. The walking skeleton owns the deeper bend.
  root.rotation.x+=((under?.068:0)-root.rotation.x)*turn
  // Either human may come back to find the guest finishing their walk.
  // Keep feet, appointments and the hand proxy live outside posing range.
  root.visible=range<48*48
  if(root.visible)a.figure.tick(dt,o)
  if(a.bag&&!carrying){a.bag.removeFromParent();a.bag.geometry.dispose();a.bag=null}
  if(carrying&&root.visible){
   if(!a.bag){a.bag=pocket(a.id);root.add(a.bag)}
   const grip=a.bag.position.fromArray(h)
   const palms=a.figure.report?.()?.palms
   if(palms?.length===2){
    const d=q=>(q[0]-h[0])**2+(q[1]-h[1])**2+(q[2]-h[2])**2
    grip.fromArray(d(palms[0])<d(palms[1])?palms[0]:palms[1])
   }
   root.worldToLocal(grip);a.bag.visible=true
   a.bag.rotation.x=-root.rotation.x
  }
  const body=a.proxy.body,anchor=a.proxy.root.position
  const y=p.y+(v.goal==='bench'&&v.here&&!a.hauling&&!a.rejoin?.667:.91)
  if(anchor.x!==p.x||anchor.y!==y||anchor.z!==p.z){
   anchor.set(p.x,y,p.z)
   if(body){body.setTranslation(anchor,false);hands.physics?.touch()}
  }
  if(root.visible&&(a.final||hypot(p.x-a.shadow[0],p.z-a.shadow[2])>.435)){
   p.toArray(a.shadow);game.shadow.ask(a.shadow,1.82);a.final=false
  }
 }
 function tick(dt,choice,selected,crate){
  for(const a of actors.values()){
   if(!a.figure||!a.proxy)continue
   const p=a.figure.root.position
   const v=a.visit
   const withBox=crate?.owner===a.id&&crate.thing.held&&v.goal!=='leave'&&!v.trip&&v.goal!=='supper'
   if(!withBox&&a.hauling){a.hauling=false;a.rejoin=true;setRoute(a)}
   const moved=a.address&&a.address!==life.destination()
   if(a.goal!==a.visit.goal||a.chair!==a.visit.chair||moved)setRoute(a)
   const distance=withBox?carry(a,p,crate,dt):a.visit.here&&!a.rejoin?0:approach(a,p,dt)
   if(v.goal==='supper'&&v.here&&room()&&(!a.work||a.piece!==v.piece)){
    a.piece=v.piece
    a.work=onBoard(room(),v.piece==='nuts'?-.09:.115,.052,.085)
    a.offer=onBoard(room(),.255,.112,.053)
    a.bowl=onBoard(room(),.17,.064,.04)
   }
   pose(a,p,distance,dt,choice,selected)
  }
 }
 function report(){
  return [...actors.values()].map(a=>({id:a.id,at:a.figure?.root.position.toArray()||null,
   action:a.pose.action,goal:a.visit.goal,here:a.visit.here&&!a.hauling&&!a.rejoin,metres:a.walked,blocked:!!a.stopped,
   waiting:a.waiting||null,error:a.trouble||null}))
 }
 return {tick,sync,report,loaded:id=>!!actors.get(id)?.proxy,
  retry(){for(const a of actors.values())if(a.trouble)remove(a);else if(a.stopped||a.waiting)setRoute(a);sync()},
  refresh(){for(const a of actors.values())if(a.figure&&!a.visit.here)setRoute(a)},
  dispose(){gone=true;for(const a of actors.values())remove(a)}}
}
