// Feed real pointer coordinates through the hand and the panel mechanism.
import assert from 'node:assert/strict'
import {T,stand,press} from './stand.js'
const {panelDrive}=await import('../src/panelDrive.js')
const near=(a,b,e=.001)=>assert.ok(Math.abs(a-b)<e,`${a} should be within ${e} of ${b}`)
async function fixture(day,things={}){
 const {game,hands,s,scene,step,ready,camera,px}=stand({day,things})
 const panel=new T.Group(),post=new T.Group(),crank=new T.Group(),pin=new T.Group()
 scene.add(post,panel);post.add(crank,pin)
 post.position.set(-9.8,4.9,9);panel.position.copy(post.position)
 crank.position.set(1.085,0,0);pin.position.set(1.11,-.133,.298)
 camera.lookAt(crank.getWorldPosition(new T.Vector3()))
 scene.updateMatrixWorld(true)
 game.props={panel,stand:post,crank,pin,spring:{uniforms:{}}}
 game.solar={sync(){},refresh(){},dirtyGlass:()=>false}
 const world={now:0,emit(){}}
 const {wind,solar}=panelDrive({game,state:s,hands,world,sound(){},save(){}})
 hands.sync();await ready()
 const tick=(n=1)=>{while(n-->0){world.now+=1/60;step();solar(1/60)}}
 const pitch=()=>panel.rotation.x
 const project=(o,x=0,y=0,z=0)=>px(o.localToWorld(new T.Vector3(x,y,z)).toArray())
 function drag(radians,frames=2){
  const [u,v]=project(crank),[x,y]=project(crank,.14,.237)
  let t=1000
  assert.ok(hands.down(press(x,y,t)))
  assert.equal(hands.grip?.thing.id,'panel crank')
  const radius=Math.hypot(x-u,y-v),a=Math.atan2(y-v,x-u),n=Math.ceil(Math.abs(radians)/.2)
  for(let i=1;i<=n;i++){
   const b=a+radians*i/n
   hands.move(press(u+Math.cos(b)*radius,v+Math.sin(b)*radius,t+=frames*17))
   tick(frames)
  }
  const at=pitch()
  hands.up(press(x,y,t));tick(60);near(pitch(),at)
 }
 function lock(){
  const [x,y]=project(pin)
  assert.ok(hands.down(press(x,y,1000)))
  assert.equal(hands.grip?.thing.id,'panel pin')
  hands.up(press(x,y,1060));tick(30)
  near(pin.getWorldPosition(new T.Vector3()).distanceTo(hands.get('panel pin').body.translation()),0)
 }
 return {s,wind,pitch,lock,drag,tick,needle:()=>panel.getObjectByName('Pointer').rotation.z,
  morning(day){s.day=day;game.solar.sync();hands.sync();tick(30)}}
}
const a=await fixture(9)
a.drag(12,1);near(a.pitch(),-.3)
assert.ok(a.needle()>0)
a.drag(-18,3);near(a.pitch(),-1.12)
assert.ok(a.needle()<0)
a.drag(13.4);assert.ok(Math.abs(a.needle())<.26)
a.lock();assert.equal(a.s.aligned,9)
const pinned=a.pitch();a.wind.tap();a.tick(90);near(a.pitch(),pinned)
const b=await fixture(9,structuredClone(a.s.things))
near(b.pitch(),pinned)
b.lock();b.wind.act();b.tick(90);near(b.pitch()-pinned,.052*1.4)
const c=await fixture(10,structuredClone(a.s.things))
near(c.pitch(),-.78)
// A visitor using only taps must be able to find the sun in every season.
for(let day=0;day<32;day++){
 c.morning(day);near(c.pitch(),-.78)
 for(let n=0;n<24&&Math.abs(c.needle())>=.26;n++){c.wind.act();c.tick(90)}
 assert.ok(Math.abs(c.needle())<.26,'unreachable sun on day '+day)
 c.lock();assert.equal(c.s.aligned,day)
 const locked=c.pitch();c.wind.act();c.tick(90);near(c.pitch(),locked)
}
console.log('The handle holds whole turns and reaches all 32 positions by tap')
