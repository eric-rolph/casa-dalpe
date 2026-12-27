import assert from 'node:assert/strict'
import * as T from 'three'
import {world,controls} from './tandemFixture.mjs'
const env=controls(),{pad,pads,fire,doc}=env
try{
 const h=world(),{game,key,tap,step}=h
 h.host(10.89,0)
 const eye=new Float32Array([1,0,1,-1]),find=()=>1
 find.share=.84
 game.daylight={eye,find,rooms:()=>[null,{mean:.08,last:1}],hour:()=>({sun:1,sky:1,skyHue:[1,1,1]})}
 const before=game.store.text(),members=game.scene.children.length
 const first=h.installTandem(),api=game.tandem,report=api.report
 assert.equal(api.camera,null)
 assert.deepEqual(report(),{active:false,pad:null})
 assert.equal(key('KeyI'),false);assert.equal(key('KeyW'),false)
 for(const source of [{repeat:true},{ctrlKey:true},{metaKey:true},{isComposing:true},{target:{tagName:'INPUT'}}]){
  key('Digit2',true,source);assert(!api.camera)
 }
 const a=pad(1)
 step(6);assert.equal(game.store.text(),before);assert.equal(game.scene.children.length,members)
 a.buttons[9].pressed=true;step(2)
 assert(api.camera?.isPerspectiveCamera);assert.notEqual(api.camera,game.camera)
 assert.equal(report().pad,1)
 const second=api.camera
 step(5);assert.equal(api.camera,second)
 a.buttons[9].pressed=false;step()
 a.axes=[.05,-.07,.1,0]
 const beforeMove=report().data
 step(10);assert.deepEqual(report().data,beforeMove)
 // One input changes the host, another moves and turns only its owner.
 game.walk.keys.add('KeyW')
 const x=game.walk.data.x,z=game.walk.data.z
 a.axes=[.1,-.87,-.76,.52]
 step(44);game.walk.keys.clear()
 const moved=report().data
 assert(game.walk.data.z<z-.1);assert.equal(game.walk.data.x,x);assert.equal(game.walk.data.yaw,0)
 assert(moved.z<beforeMove.z-.1);assert(moved.yaw>.28);assert(moved.pitch<-.06)
 assert(h.sounds.some(o=>o.opts?.surface&&o.gain<.4))
 const b=pad(2);b.buttons[9].pressed=true;b.axes=[0,1,0,0]
 step();assert.equal(report().pad,1)
 // Disconnect without a keyup. A held button or a live axis on the
 // replacement cannot move the guest or change their participation.
 a.connected=false;step()
 const freeze=report().data
 const stationary=p=>assert.deepEqual(report().data,{...p,eye:report().data.eye})
 step(20);assert.equal(report().pad,null);stationary(freeze)
 const c=pad(1,'replacement');c.axes=[1,0,0,0];c.buttons[9].pressed=true;c.buttons[0].pressed=true
 step(8);stationary(freeze);assert.equal(report().pad,null)
 c.buttons[9].pressed=c.buttons[0].pressed=false;c.axes=[0,0,0,0];step()
 c.axes=[0,0,.7,0];step(15);assert.equal(report().pad,1)
 assert(report().data.yaw<freeze.yaw-.1)
 fire('gamepaddisconnected',{gamepad:c});pads[1]=null
 step(4);assert.equal(report().pad,null)
 assert(key('KeyI'));assert(key('ArrowLeft'));step(20)
 assert(report().data.stride>freeze.stride+.05)
 fire('blur');const at=report().data;step(10);stationary(at)
 fire('focus');assert(!key('KeyI',false));step(5);stationary(at)
 b.buttons[9].pressed=false;b.axes=[0,0,0,0];step()
 b.axes=[NaN,Infinity,undefined,-Infinity];step(8)
 stationary(at);assert.equal(report().pad,null)
 b.axes=[0,0,0,0];b.buttons[3].pressed=true;step(6)
 assert.equal(report().hand.action,'wave');assert.equal(report().pad,2)
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));step()
 assert.equal(report().hand.action,null);assert(!key('Digit2'))
 doc.hidden=false;step(2);assert.equal(report().hand.action,null)
 b.buttons[3].pressed=false;step()
 b.buttons[9].pressed=true;step(5);assert(!api.camera);assert.equal(game.scene.children.length,members)
 b.buttons[9].pressed=false;step()
 assert(key('Digit2'));assert(key('Digit2'));assert(key('Digit2',true,{repeat:true}));assert(key('Digit2',false))
 assert(api.camera);assert.equal(api.toggle(true),true)
 // A simultaneous Start and 2 must only toggle once. Drain any guest
 // keys still held across leaving, including auto-repeat and release.
 b.buttons[9].pressed=true;step(3);assert(api.camera)
 b.buttons[9].pressed=false;step()
 assert(key('ArrowLeft'));tap('Digit2');assert(!api.camera)
 b.buttons[9].pressed=true;step(3);assert(!api.camera)
 assert(key('ArrowLeft',true,{repeat:true}));assert(key('ArrowLeft',false))
 assert(!key('ArrowLeft'))
 b.buttons[9].pressed=false;step()
 tap('Digit2');assert(api.camera)
 assert(!key('KeyE'));assert(!key('KeyG'));assert(!key('KeyC'));assert(!key('Space'))
 assert(!api.event(null,true));assert(!api.event({code:'Enter'},null))
 // A seated host stays seated through a gesture and two view switches.
 game.walk.sit({id:'bench',x,z,y:game.walk.data.y,eye:1.2,yaw:0})
 step(94);tap('Period');step(26)
 const hroot=game.find('td.host'),groot=game.find('td.friend')
 const rig=()=>report().bodies
 assert.equal(rig().host.seat,'seated');assert.equal(rig().second.action,'wave')
 assert.equal(game.walk.seat.id,'bench')
 assert(hroot&&groot);assert(!hroot.visible);assert(groot.visible)
 const old=Array.from(eye),arm=new T.Group(),held=new T.Group(),cup=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
 const near=()=>{},plain=()=>{}
 cup.userData.nearDraw=[plain,plain];cup.onBeforeRender=near;held.add(cup)
 game.hands.limbs={left:{group:arm,on:false},near:.5};game.hands.held={root:held,cargo:[{o:{root:cup}}]}
 api.before(2)
 assert(hroot.visible);assert(groot.visible);assert(!arm.visible)
 assert.equal(cup.onBeforeRender,plain);assert.equal(eye[3],7);assert(eye[0]>1)
 assert(!groot.getObjectByName('td.friend.coat').visible)
 assert(groot.getObjectByName('td.friend.hand').visible)
 api.after(2);assert(arm.visible);assert.equal(cup.onBeforeRender,near)
 assert.deepEqual(Array.from(eye),old);assert(!hroot.visible)
 api.before(2);api.before(1);api.after(1);assert(arm.visible)
 game.hands.held=null
 api.before(2);assert.equal(cup.onBeforeRender,plain);api.after(2)
 game.hands.limbs.near=1
 api.before(2);assert.equal(cup.onBeforeRender,near);api.after(2)
 cup.geometry.dispose();cup.material.dispose()
 for(const root of [hroot,groot]){
  let count=0
  root.traverse(o=>{
   if(o.isBone)for(const n of o.matrixWorld.elements)assert(Number.isFinite(n))
   if(!o.isMesh)return
   ++count
   assert(o.isSkinnedMesh&&o.userData.solid===false)
   assert(o.geometry.index.count/3<15000)
   for(const v of Object.values(o.geometry.attributes))assert(v.array.every(Number.isFinite))
   const p=new T.Vector3()
   for(let i=0;i<o.geometry.attributes.position.count;i+=7){
    o.getVertexPosition(i,p)
    assert(p.toArray().every(Number.isFinite)&&p.length()<2.42)
   }
  })
  assert.equal(count,2)
 }
 game.walk.lie({id:'cot',lying:true,x,z,y:game.walk.data.y,eye:.52,yaw:0})
 step(96);assert.equal(rig().host.seat,'lying')
 const wrap=groot.getObjectByName('td.friend.joint.wrap')
 assert(wrap.scale.y<.01)
 tap('Period');step(4);game.journey.drive();step(2)
 assert.equal(report().season,'winter');assert.equal(report().day,2);assert.equal(report().light,'night')
 assert.equal(report().hand.action,null);assert.equal(wrap.scale.y,1)
 assert.equal(rig().host.seat,'lying')
 const copy=report();copy.data.y=30;copy.bodies.host.tip[0]=900
 assert.notEqual(report().data.y,30);assert.notEqual(report().bodies.host.tip[0],900)
 // The store owns both people's persistent state. It never remembers
 // pad identities, edges or consent. Loads during a gesture end it.
 const saved=h.save(),feet=JSON.parse(saved).books.tandem.feet
 assert.deepEqual(Object.keys(JSON.parse(saved).books.tandem),['feet'])
 tap('Digit2');assert(!api.camera)
 const after=game.store.text();step(12);assert.equal(game.store.text(),after)
 tap('Digit2');assert.equal(report().data.x,feet.x)
 tap('Period');step(2);assert.equal(report().hand.action,'wave')
 assert(game.store.load());step();assert(!api.camera)
 api.toggle(true);api.before(2)
 first.dispose();assert(!game.tandem);assert(!api.camera);assert(arm.visible)
 assert.deepEqual(Array.from(eye),old);assert.equal(api.toggle(true),false)
 h.close()
 const restored=world(saved);restored.installTandem()
 assert(!restored.game.tandem.camera);restored.tap('Digit2')
 assert.equal(restored.game.tandem.report().data.x,feet.x)
 assert.equal(restored.game.tandem.report().hand.action,null)
 restored.close()
 // First exposure can be the Start press itself. Losing gamepad
 // access between frames is the same as an unplug, including rearm.
 const fresh=world();fresh.host(11,1);fresh.installTandem()
 const late=pad(0,'new');late.buttons[9].pressed=true
 fresh.step(2);assert.equal(fresh.game.tandem.report().pad,0)
 late.buttons[9].pressed=false;fresh.step()
 late.axes=[0,-1,0,0];fresh.step(12)
 const read=navigator.getGamepads
 navigator.getGamepads=()=>{throw new Error('unavailable')}
 fresh.step();assert.equal(fresh.game.tandem.report().pad,null)
 const stranded=fresh.game.tandem.report().data.stride
 navigator.getGamepads=read;fresh.step(15)
 assert.equal(fresh.game.tandem.report().data.stride,stranded)
 late.axes=[0,0,0,0];fresh.step()
 late.axes=[0,-1,0,0];fresh.step(10)
 assert(fresh.game.tandem.report().data.stride>stranded)
 fresh.close()
 console.log('tandem: solo bytes, simultaneous walking, disconnect, rearm, keyboard, blur, two views, meshes and return OK')
}finally{env.restore()}
