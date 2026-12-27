// What a pointer that stays down must not break, and what a closed page keeps.
import assert from 'node:assert/strict'
import {T,stand,box,press} from './stand.js'
import {rolls} from '../src/arrivalRolls.js'
import {roomKit} from '../src/roomKit.js'
import {byHand} from '../src/byHand.js'

// A bed roll pulled the wrong way first and pushed out in the same drag.
{
 const w=stand(),{hands,step}=w,mat=new T.MeshStandardMaterial()
 const kit=()=>({lathe(){},buckle(){},band(){},box(){},add(){},done(n,p){const g=new T.Group();g.name=n;p?.add(g);return g}})
 const field={trace:()=>({lay(){}}),goods(id,root,o){root.position.set(-8,4.002,8.9);w.scene.add(root);return hands.loose(id,root,o)}}
 const t=rolls({hands,world:{emit(){}},sound(){},shop:{mats:new Proxy({},{get:()=>mat}),kit,dark:mat},field}).roll('bedroll',{width:.76,length:1.9,radius:.137,core:.022,far:1.5,thick:.03,color:0x9c4326,mass:3.4,sitting:true},[[0,0,0]])
 await w.ready();t.free=[1,1];step(60)
 const [x,y]=w.px(t.root.localToWorld(new T.Vector3(.02,.2,0)).toArray()),from=t.root.position.clone();let k=1000
 hands.down(press(x,y,k))
 for(let i=1;i<=10;i++){hands.move(press(x,y-i*3,k+=16));step()}
 step(40);hands.wheel({deltaY:100})
 for(let i=1;i<=30;i++){hands.move(press(x,y-30+i*12,k+=16));step()}
 step(200)
 assert(t.report().out>1,'the bed is out')
 for(let i=1;i<=60;i++){hands.move(press(x,y+330-i*12,k+=16));step()}
 step(200);hands.up(press(x,y,k+=400));step(60)
 assert(t.root.position.distanceTo(from)<.02,'the roll stays where it lay')
}
// An axe that comes free under the finger is in the hand, and stays there.
for(const far of [0,9]){
 const w=stand(),{hands,step}=w,root=box(.12,.5,.12,[-8,4,8.8],'axe');w.scene.add(root);let stuck=true
 const axe=hands.loose('axe',root,{material:'wood',mass:1.6});Object.defineProperty(axe,'fixed',{get:()=>stuck});axe.tap=()=>stuck
 await w.ready()
 const [x,y]=w.px([-8,4.3,8.86]);hands.down(press(x,y,1000));for(let i=1;i<=far;i++)hands.move(press(x+i,y,1000+i))
 step(55);stuck=false;hands.take(axe);step(40);hands.up(press(x+far,y,2600));step(90)
 assert.equal(hands.held,axe)
}
// A log fed by a click counts for the night like one fed with the key.
for(const key of [false,true]){
 const w=stand({harvest:{},activity:{},wood:3,log:[]}),{hands,step,s,game}=w,far=new T.Vector3(50,0,50),lines=[]
 const root=box(.1,.1,.3,[-8.4,4,8.8],'log'),door=box(.5,.6,.05,[-8,4,8.6],'door'),knob=box(.05,.05,.05,[-7,4,8],'damper');w.scene.add(root,door,knob)
 const log=hands.loose('log',root,{material:'bark',mass:1.2});log.billet=true
 hands.press('range mouth',door,{material:'iron',accepts:o=>o.billet?'light':null,accept(o){hands.vanish(o)},shape:R=>[R.ColliderDesc.cuboid(.25,.3,.03).setTranslation(0,.3,0)]})
 hands.hinge('range damper',knob,{}).keep=()=>[1,.5]
 game.props={patches:Array.from({length:14},()=>({parts:[]}))};game.solar={dirtyGlass:()=>false};game.micio={act:{affection:0}}
 game.spots=['kindling','weather','fire',...Array.from({length:14},(_,i)=>'pick'+i)].map(id=>({id,label:id,pos:far}))
 const by=byHand({game,state:s,hands,log:t=>lines.push(t),save(){},basket(){}})
 await w.ready();hands.take(log);step(30)
 const [x,y]=w.px([-8,4.35,8.62])
 if(key){Object.assign(hands.pointer,{x,y,inside:true,fresh:1e9});step(2);hands.use()}else{hands.down(press(x,y,1000));step(2);hands.up(press(x,y,1080))}
 for(let i=0;i<120;i++){step();by.tick(1/60)}
 assert(log.gone!=null,'the log is in the fire');assert.equal(s.longFire,s.day+1);assert.equal(lines.length,1)
}
// Closed while a cup is in the air: it is found on the floor.
{
 const make=things=>{const w=stand({things}),root=box(.12,.12,.12,[-8,4,8.8],'cup');w.scene.add(root);w.cup=w.hands.loose('cup',root,{material:'ceramic',mass:.4});return w}
 for(const how of ['thrown','dropped','dragged']){
  const a=make({}),{hands,step}=a;await a.ready()
  if(how==='dragged'){const [x,y]=a.px([-8,4.06,8.86]);hands.down(press(x,y,1000));for(let i=1;i<20;i++){hands.move(press(x,y-i*9,1000+16*i));step(2)}}
  else{hands.take(a.cup);step(40);how==='thrown'?hands.toss(.3):hands.setDown();step(how==='thrown'?12:4)}
  assert(a.cup.root.position.y>4.1,how+' and still up');hands.settle()
  const b=make(structuredClone(a.s.things));await b.ready();b.step(300)
  assert(Math.abs(b.cup.root.position.y-4)<.02,how+': the cup hangs at '+(b.cup.root.position.y-4).toFixed(2))
 }
}
// Closed while a cone bobs on the water: it is found on the water, not under it.
{
 const w=stand({things:{}}),{hands,step,s}=w,root=box(.05,.05,.05,[-8,4.4,8.8],'cone');w.scene.add(root)
 const cone=hands.loose('cone',root,{material:'bark',mass:.05});await w.ready();hands.take(cone);step(40);hands.release(cone)
 cone.body.setTranslation({x:-8,y:4.4,z:8.8},true);let up=1
 for(let i=0;i<30;i++){cone.body.setLinvel({x:0,y:.2*(up=-up)+9.81/60,z:0},true);cone.borne=hands.time;step()}
 assert(hands.physics.awake.has(cone)&&Math.abs(cone.body.linvel().y)>.05,'it bobs');hands.settle()
 assert(Math.abs(s.things.cone[1]-cone.root.position.y)<.03&&s.things.cone[1]>4.2,'the cone sank to '+(s.things.cone[1]-4).toFixed(2))
}
// The box burns, its pencil falls. Next day the box is back and empty.
{
 const w=stand({build:{Ahome:9,Bhome:9}}),{hands,step,s,game}=w,rules=[]
 for(const [n,x] of [['A',0],['B',-20]]){const g=new T.Group();g.name='Baita '+n;g.position.set(x,4,0);w.scene.add(g)}
 game.solids=[];game.block=()=>{}
 const kit=roomKit({game,state:s,hands,world:{rules,sky:()=>({night:0,rain:0,fog:0}),emit(){}},sound(){},walk:w.walk,save(){}}),h=kit.homes.A
 hands.elements={tick(dt,t,on){for(const f of rules)f(dt,t,on)},wind:()=>({x:0,z:0,power:0})}
 const tray=kit.loose('A pencil box',h,box(.25,.036,.1,[-8,4,8.8],'Pencil tray'),{material:'wood',mass:.22,shape:'tub',wall:.007,small:true})
 const pen=kit.loose('A pencil 1',h,box(.15,.007,.007,[-8,4.02,8.8],'Pencil'),{material:'wood',mass:.005,small:true});pen.startNest=['A pencil box',0,.01,0,0,0,0,1]
 kit.settle();await w.ready();assert.equal(pen.nest?.on,tray)
 hands.take(tray);step(60);hands.vanish(tray);step(300)
 assert(!pen.nest&&pen.root.position.y<4.05,'the pencil hangs at '+(pen.root.position.y-4).toFixed(2))
 s.day++;hands.sync();step(300);assert(tray.gone==null&&!pen.nest)
}
// A pot of a garden that is not there yet, put out all the same by the garden.
{
 const w=stand(),{hands,s}=w,pot=box(.2,.2,.2,[-8,4.002,8.9],'Pot');w.scene.add(pot);const t=hands.loose('pot',pot,{material:'ceramic',when:()=>s.day>4})
 hands.sync();assert(!t.shown&&!pot.visible);pot.visible=true;hands.sync();assert(!pot.visible,'a pot stands where no garden is')
 s.day=5;hands.sync();assert(t.shown&&pot.visible)
}
console.log('PASS dragging, feeding the fire, closing the page, burning a full box')
process.exit(0)
