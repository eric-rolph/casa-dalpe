import assert from 'node:assert/strict'
import * as T from 'three'
import {world,controls,replace} from './tandemFixture.mjs'
import {ground} from '../src/site.js'

// A known, perfectly centred grip. Synthetic edges let the fixture try
// impossible distances and exchange identities between the two rays.
// tandemHands and tandemLift test the actual Rapier queries separately.
const env=controls()
try{
 const f=world(),{game,step,join,tap}=f
 f.host(18,30)
 const x=10,z=0,y=ground(x,z)+1.635,scene=game.scene
 const parent=new T.Group(),root=new T.Group(),point=new T.Vector3(x,y,z-1.05)
 scene.add(parent);parent.add(root);root.position.copy(point)
 let issued=0,commands=0,old=0,throwHost=0,override=null,revision=0,first=null
 const thing={id:'ta.spoon',root,shown:true,reach:2.24,
  act(){throwHost++},tap(){throwHost++},grabbed(){throwHost++}}
 const normal=new T.Vector3(0,0,1)
 let winner=thing
 const phys={ready:()=>false,sources:[]}
 const hands=game.hands={physics:phys,get:k=>k===thing.id?winner:null,
  use(){throwHost++},take(){throwHost++},tap(){throwHost++},aim(){throwHost++},
  cast(o,d,far){
   assert(far<=2.75)
   const live={thing,distance:o.distanceTo(point),normal,point}
   if(!first)first={eye:o.clone(),way:d.clone()}
   return override?override(live):live
  }}
 let token=null
 game.table={
  report:()=>({targets:[{id:'ta.spoon',at:point.toArray(),axis:'x',size:[.12,.16,.12],slots:1}]}),
  intent:(id,slot,stroke)=>(issued++,token={id,slot,stroke,view:revision}),
  cooperate(h){
   assert.equal(h.player,2);assert.equal(h.day,game.journey.now.day)
   assert.equal(h.thing,thing);assert.equal(h.intent,token)
   if(h.intent.view!==revision){old++;return false}
   commands++
   // A listener re-entering the very same press gets nothing extra.
   tap('Slash')
   return true
  }}
 f.installTandem()
 const on=()=>join(x,z,point.toArray())
 on()
 function quiet(change){
  const start=issued
  override=change;tap('Enter');step(37);override=null
  assert.equal(start,issued);assert.equal(commands,0)
 }
 for(const h of [{thing:null},{distance:NaN},{distance:Infinity},{distance:-1},{distance:.03},
  {distance:3.4},{distance:1.55},{point:{x,y:NaN,z}},{point:{x:x+.05,y,z:z-1.05}},
  {thing:{...thing}},{thing:{...thing,id:'ta.unknown'}}])quiet(a=>({...a,...h}))
 assert(first.eye.distanceTo(game.tandem.camera.position)<.001)
 assert(first.eye.distanceTo(game.camera.position)>3)
 assert(first.way.z<-.999)
 const invalid=[['shown',false],['held',true],['gone',1],['reach',.9],['reach',NaN],['when',()=>false]]
 for(const [k,v] of invalid){
  const undo=replace(thing,k,v);quiet();undo()
 }
 for(const id of ['co.bag','co.unpin','co.loop','co.crate.teresa','co.bench','co.hello.teresa.extra',
  'dw.0.prop.sole','dw.prop.sole','dw.carry.beam','hinge S.pass.door','anything']){
  const undo=replace(thing,'id',id);quiet();undo()
 }
 parent.visible=false;quiet();parent.visible=true
 root.visible=false;quiet();root.visible=true
 root.removeFromParent();quiet();parent.add(root)
 root.userData.present=()=>false;quiet();delete root.userData.present
 const taken=replace(thing,'body',{isEnabled:()=>true,translation:()=>point.clone().addScalar(.5)})
 quiet();taken()
 // Occlusion in the empty remote cell and in a host-held object that
 // the physics mask deliberately ignores. Both are real triangle hits.
 const solid=new T.Mesh(new T.BoxGeometry(.8,1,.09),new T.MeshStandardMaterial())
 solid.position.set(x,y,z-.67);scene.add(solid);solid.updateMatrixWorld()
 phys.sources.push({box:new T.Box3().setFromObject(solid),mesh:solid})
 quiet()
 phys.sources.length=0;hands.held={root:solid};quiet()
 hands.held={root:new T.Group(),cargo:[{o:{root:solid}}]};quiet();hands.held=null
 solid.visible=false
 // The other human occupies this ray. The body never becomes a
 // physics obstacle; it simply hides the handle from the other view.
 f.host(x,z-.68);step(3);quiet()
 f.host(18,30);step(2)
 // In clear sight, in range of the ray and of the handle's own
 // limit, but beyond an arm and a full forward lean.
 point.z=z-1.99;root.position.copy(point)
 tap('Enter');step(16)
 assert(!game.tandem.report().hand.last.accepted)
 assert.equal(commands,0);assert.equal(old,0)
 point.z=z-1.05;root.position.copy(point);step(20)
 const later=(start,restore)=>{
  tap('Enter');assert.equal(game.tandem.report().hand.target,'ta.spoon')
  step(3);start();step(34);restore()
  assert.equal(commands,0)
 }
 later(()=>{winner={...thing}},()=>{winner=thing})
 later(()=>{thing.id='ta.other'},()=>{thing.id='ta.spoon'})
 later(()=>{root.visible=false},()=>{root.visible=true})
 later(()=>{override=()=>null},()=>{override=null})
 later(()=>{root.position.x+=.12},()=>{root.position.x-=.12})
 later(()=>{revision++},()=>{});assert.equal(old,1)
 later(()=>{solid.visible=true;hands.held={root:solid}},()=>{hands.held=null})
 later(()=>{game.journey.night()},()=>{});assert.equal(game.tandem.report().day,2)
 later(()=>{env.fire('blur')},()=>env.fire('focus'))
 // A switch to a different household and removal both revoke a grip.
 f.save();tap('Enter');step(4);assert(game.store.load());step(26)
 assert(!game.tandem.camera);assert.equal(commands,0)
 on()
 tap('Enter');step(34);assert.equal(commands,1)
 assert.equal(throwHost,0)
 assert.equal(game.tandem.report().hand.action,null)
 assert.equal(game.tandem.report().hand.last.accepted,true)
 tap('Slash');game.tandem.toggle(false);step(44);assert.equal(commands,1)
 solid.geometry.dispose();solid.material.dispose();solid.removeFromParent();parent.removeFromParent()
 f.close()
 console.log('tandemSights: bad rays, ownership, hidden and blocked targets, current pose, revision, reentry, night and load OK')
}finally{env.restore()}
