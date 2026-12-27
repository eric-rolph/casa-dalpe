import * as T from 'three'
import {input} from './tandemInput.js'
import {walker} from './tandemWalk.js'
import {gestures} from './tandemHands.js'
import {pair} from './tandemBody.js'
import {views} from './tandemView.js'

const fields=['x','y','z','yaw','pitch']
const quantize=(v,k)=>Math.round(v*k)/k
export function make(game,plan){
 let live=null,disposed=false
 const controls=input(()=>!!live,toggle,act,cancel)
 function keep(s){
  // A load changes the contents of an open book. Never write the old
  // player's last step back into the newly loaded household.
  if(s.book.feet!==s.feet)return
  let moved=false
  for(const key of fields){
   const v=quantize(s.walk.data[key],key==='yaw'||key==='pitch'?1e4:1e3)
   if(s.feet[key]!==v){moved=true;s.feet[key]=v}
  }
  if(moved)game.daily.save()
 }
 function cancel(source){
  if(!live)return
  live.hand.cancel(source);live.walk.halt();keep(live)
 }
 function leave(){
  const s=live
  if(!s)return
  live=null;keep(s);s.off?.()
  s.view.after();s.bodies.dispose()
  controls.reset()
 }
 function toggle(on){
  if(disposed)return false
  if(on===undefined)on=!live
  if(on===false){leave();return false}
  if(live||on!==true)return !!live
  const host=game.camera
  const camera=new T.PerspectiveCamera(host.fov,host.aspect,host.near,host.far)
  camera.name='td.eye';camera.rotation.order='YXZ'
  const book=game.daily.book('tandem',{feet:null})
  const walk=walker(game,camera,game.store.plan||plan,book.feet)
  if(!walk)return false
  const bodies=pair(game,camera),hand=gestures(game,camera,bodies)
  const view=views(game,camera,bodies)
  controls.reset()
  const s=live={camera,book,walk,bodies,hand,view,feet:book.feet={},day:game.journey.now.day}
  s.off=game.journey.hear?.(e=>{if(e==='night'&&s===live)controls.stop()})
  keep(s);bodies.tick(0,walk.data,hand.pose);view.tick(0)
  return true
 }
 function act(kind,source){
  const s=live
  if(!s||s.feet!==s.book.feet||s.day!==game.journey.now.day)return
  s.hand.start(kind,source)
 }
 function tick(dt){
  if(disposed)return
  if(live&&live.book.feet!==live.feet){
   // A household switch is a fresh consent boundary, even on the same day.
   leave();controls.stop()
  }
  const u=controls.poll(),s=live
  if(!s)return
  if(s.day!==game.journey.now.day){s.day=game.journey.now.day;controls.stop()}
  const h=Number.isFinite(dt)?T.MathUtils.clamp(dt,0,.05):0
  s.walk.tick(h,u)
  // Update the host first for occlusion, then the ray, then solve
  // the wrist to the new contact. Only then can an action land.
  s.bodies.tick(h,s.walk.data,s.hand.pose,s.hand.tick)
  s.hand.contact()
  if(s!==live)return
  s.view.tick(h);keep(s)
 }
 function refresh(deed,next=game.store.plan){
  plan=next
  if(!live)return
  if(live.book.feet!==live.feet){leave();return}
  live.hand.cancel()
  live.walk.refresh(next)
  keep(live)
 }
 function report(){
  const s=live
  if(!s)return {active:false,pad:null}
  const now=game.journey.now
  return {active:true,player:2,pad:controls.index,day:now.day,season:now.season,light:now.light,
   data:{...s.walk.data},eye:s.view.report(),bodies:s.bodies.report(),hand:s.hand.report()}
 }
 const api=game.tandem=Object.freeze({
  get camera(){return live?.camera??null},toggle,report,
  event:(e,down)=>!disposed&&controls.event(e,down),
  stop(){if(!disposed)controls.stop()},
  before(n){if(n===1||n===2)live?.view.before(n)},
  after(){live?.view.after()}
 })
 return {tick,refresh,dispose(){
  if(disposed)return
  disposed=true;leave();controls.dispose()
  if(game.tandem===api)delete game.tandem
 }}
}
