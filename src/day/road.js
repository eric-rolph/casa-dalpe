import * as T from 'three'
import {ground} from '../site.js'
import {place} from '../places.js'
import {parked,palette,estate,tokens,overnight} from './roadArt.js'
import {meetings} from './roadGifts.js'
import {knock} from '../knock.js'

const V=(...v)=>new T.Vector3(...v),{hypot,PI}=Math
export const names={key:'field key',basket:'mushroom basket',board:'tool board'}
const objects={
 key:{x:-.149,z:.373,yaw:-.14,material:'iron',mass:.16},
 basket:{x:.055,z:.268,yaw:.09,material:'wicker',mass:.42},
 board:{x:.27,z:.377,yaw:.066,material:'wood',mass:.72}
}
const at=(x,y,z)=>[parked.x+x,ground(parked.x,parked.z)+y,parked.z+z]
const where=(o)=>o.root.getWorldPosition(V()).toArray()
export function make(game){
 const {scene,hands,walk,store,daily,journey}=game
 const state=daily.book('arrival',{first:'',found:[],carried:false,firstDoor:'',morning:0,visits:0})
 // The plan supplies the household's memory of the arrival. Repair older
 // saves in either direction once, without replaying a first encounter.
 const origins={key:'key',basket:'basket',board:'tools'}
 function remember(kind){
  if(!Object.hasOwn(origins,kind)||store.plan.site.begin)return
  const ok=store.deed({by:1,do:'put',what:'begin',is:origins[kind]})
  if(ok!==true)throw Error('Arrival memory: '+ok)
 }
 const prior=Object.keys(origins).find(k=>origins[k]===store.plan.site.begin)
 if(prior&&prior!==state.first){
  state.first=prior
  if(!state.found.includes(prior))state.found.unshift(prior)
  daily.save()
 }else remember(state.first)
 const mat=palette(),{body,glass,door}=estate(mat),o=tokens(mat),{clock,roll}=overnight(mat)
 const group=new T.Group(),parts=[body,glass,door,roll,clock,...Object.values(o)],things=[],undo=[]
 group.position.set(...at(0,0,0));group.name='Under the birch';group.add(body,glass,door,roll,clock)
 scene.add(group)
 body.userData.surface='iron';body.userData.hard=true;glass.userData.soft=true
 door.position.set(.726,.902,.743)
 clock.position.set(.658,.907,.062)
 roll.position.set(-.82,.853,0)
 group.updateMatrixWorld(true)
 const [x,y,z]=at(0,0,0)
 // The ridge hides the car from the renderer, never from someone
 // finding the way back to it. The body keeps its own local visibility.
 game.block(x-1.86,z-.79,x+1.86,z+.79,1.49,body,y-.1,y+1.49)
 const take=t=>{things.push(t);return t}
 function found(kind){
  if(!state.first){
   remember(kind)
   state.first=kind
   daily.emit('origin',{kind});journey.worked(.15)
  }
  if(!state.found.includes(kind)){state.found.push(kind);daily.save()}
  daily.emit('handled',{kind,first:state.first})
 }
 function arrive(){
  if(store.walk||state.morning||state.first)return false
  const [a,,c]=at(.06,0,1.91)
  walk.place(a,c,.007,-.508)
  return true
 }
 const hinge=hands?.hinge&&take(hands.hinge('car door',door,{
  mass:12,min:0,max:1.48,start:1.37,material:'iron',friction:2.4,latchAt:0,
  shape:R=>[R.ColliderDesc.cuboid(.568,.234,.047).setTranslation(-.562,-.224,0),
   R.ColliderDesc.cuboid(.032,.247,.03).setTranslation(-1.08,.262,0),
   R.ColliderDesc.cuboid(.51,.029,.024).setTranslation(-.59,.505,0)]
 }))
 if(!hinge)door.rotation.y=1.37
 // The coat carries all three. Taking the first makes a memory. It neither
 // spends the other two nor locks any work behind a choice of profession.
 for(const [kind,mesh] of Object.entries(o)){
  const {x,z,yaw,material,mass}=objects[kind]
  mesh.position.set(...at(x,.764,z));mesh.rotation.y=yaw;scene.add(mesh)
  if(hands?.loose)take(hands.loose(names[kind],mesh,{material,mass,sort:'keepsake',shape:'box',
   hold:kind==='basket'?[.22,-.355,-.474]:[.175,-.279,-.386],
   hang:kind==='basket'?V(0,.255,-.01):kind==='key'?V(-.022,.026,-.042):V(0,.01,-.13),
   hangTurn:kind==='basket'?undefined:new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2),
   taken:()=>found(kind)
  }))
 }
 const gifts=meetings(game,mat,state)
 let travelling=0,sprung=true
 function drive(){
  if(travelling||walk.seat||hands.held)return
  travelling=.8;walk.stop();knock('tin','iron',.34,.15,0,1)
 }
 function back(){
  if(walk.seat){walk.stand();return}
  const [xx,yy,zz]=at(-.8,0,.12)
  walk.lie({id:'back seat',x:xx,y:yy,z:zz,yaw:-.48,head:yy+1.012,exit:[x-.8,z+1.22,y],lying:true,bed:true})
 }
 if(hands?.press){
  take(hands.press('back seat',roll,{material:'wool',act:back,sign:'sit'}))
  // One turn of the ignition to come back in a different season. A short
  // pull springs home. A full turn is a deliberate act.
  const ignition=take(hands.hinge('ignition',clock,{material:'iron',mass:.15,min:0,max:1.57,start:0,friction:3,spring:5,rest:0,sign:'turn',wheel:.069,
   // Held round, it is still the same turn. It has to spring back first.
   changed:(v,restoring)=>{
    if(v<.4)sprung=true
    if(!restoring&&sprung&&v>1.5&&!travelling){sprung=false;drive()}
   }
  }))
  ignition.act=()=>{ignition.goal=1.57}
 }
 const lead=()=>{
  const t=hands?.get?.('coffee crate')
  // The coat can wait for ever. With the crate in the arms the way goes down.
  if(!t?.held&&!state.first&&hypot(walk.data.x-x,walk.data.z-z)<6)return {label:'Take something from the coat',at:at(.05,.84,.38)}
  if(!t||state.carried)return null
  if(!t.held)return {label:'Lift the crate',at:where(t)}
  const p=place('bench');return {label:'Follow the track to the bench',at:[p.x,p.y+.18,p.z]}
 }
 undo.push(daily.guide('road',lead))
 if(journey.hear)undo.push(journey.hear((event,data)=>{
  if(event!=='night')return
  if(!state.morning)state.morning=data.day
  daily.save()
 }))
 const report=()=>({...state,meeting:gifts.report(),found:[...state.found],door:hinge?.value??1.37,travelling:travelling>0})
 game.road={arrive,report}
 return {
  tick(dt){
   gifts.tick(dt)
   if(travelling>0){
    const last=travelling;travelling=Math.max(0,travelling-dt)
    walk.stop()
    const canvas=game.renderer.domElement
    if(canvas?.style)canvas.style.filter=travelling?'brightness('+Math.abs(travelling*2.5-1)+')':''
    if(last>.4&&travelling<=.4){
     const result=journey.drive()
     state.visits++
     daily.emit('returned',{day:result.day});daily.save()
     // The calendar and the books are written in one go, as after a night.
     store.days=journey.keep();store.walk=walk.data;store.write()
    }
   }
   const away=hypot(walk.data.x-x,walk.data.z-z)>32
   // Clear the distant car when the near ridge hides the road.
   group.visible=!away
   if(!state.carried){
    const crate=hands?.get?.('coffee crate')
    if(crate&&crate.root.position.z<11){
     state.carried=true;daily.save();daily.emit('delivered',{id:crate.id})
    }
   }
   const room=walk.data.room
   if(!state.firstDoor&&room&&/^[FS]\./.test(room)){state.firstDoor=room;daily.save();daily.emit('entered',{id:room})}
  },
  refresh(){gifts.refresh()},
  dispose(){
   gifts.dispose()
   for(const f of undo)f()
   for(const t of things)hands.remove(t.id,true)
   for(const part of parts){part.removeFromParent();part.geometry.dispose()}
   for(let i=game.solids.length;i--;)if(game.solids[i][5]===body)game.solids.splice(i,1)
   mat.dispose();group.removeFromParent()
  }
 }
}
