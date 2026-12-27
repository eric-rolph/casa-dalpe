// node tests/dayJoined.mjs    what no part can do alone: light through the
// roof that the land has laid, a door that a hand opens for the feet, grass
// that holds what was thrown
import {T,site,check,done,drawer} from './stub/day.mjs'
import {V,page} from './stub/hand.mjs'
const {found}=await import('../src/foundState.js'),{lay}=await import('../src/slabs.js'),{abs,hypot,PI}=Math
// How much of the dark of a room there is at a place: the shader asks the same.
const dark=(x,y,z)=>{const k=w.daylight.find(V(x,y,z));return k<0?0:w.daylight.find.share},inward=(o,d,y=o.y)=>o.axis?[o.at,y,o.out+o.side*d]:[o.out+o.side*d,y,o.at]
const box=drawer(),g=await page(box),{w,hands,walk}=g,d=walk.data,rooms=()=>w.daylight.rooms(),room=id=>rooms().find(r=>r.home+'.'+r.name===id)
const opening=id=>rooms().flatMap(r=>r.openings).find(o=>o.id===id&&!o.next),open=r=>r.gaps.filter(q=>!q.o).flatMap(q=>q.list).reduce((n,h)=>n+h.A,0)*1e4
{
 // Every bare spot of a roof over a room, and every joint, is one for the light.
 const wrong=[],say=[]
 for(const [id,home,filled] of [['faggio.up','faggio','F.pass.gable'],['sole.hill','sole','S.hill.hay'],['sole.view','sole']]){
  const r=room(id),n=r.gaps.filter(q=>!q.o).flatMap(q=>q.list),[a,b,p,q]=r.box
  // The palm of a hand, and under the torn cloth three slabs.
  const large=n.filter(h=>h.A>.0065).length;if(!n.length)wrong.push(id+' has a roof without a gap');if(large>(id==='faggio.up'?3:0))wrong.push(`${id} has ${large} holes`)
  for(const h of n)if(h.at[0]<a||h.at[0]>p||h.at[2]<b||h.at[2]>q)wrong.push(id+': a gap outside the room')
  if(filled){const l=r.gaps.find(q=>q.o?.id===filled)?.list.length;if(l!==(filled==='S.hill.hay'?10:4))wrong.push(`${filled} lets light in at ${l} places`)}
  const {sides,spots}=lay(home),mine=spots.filter(s=>{const [x,,z]=sides[s.side].at(s.u,s.v,0);return x>a+.05&&x<p-.05&&z>b+.05&&z<q-.05&&s.area>3e-4})
  // The cloth and the poles cover some of them, and none may be missing without a reason.
  const lost=mine.filter(s=>{const [x,,z]=sides[s.side].at(s.u,s.v,0);return !n.some(h=>hypot(h.at[0]-x,h.at[2]-z)<.16)}).length
  if(lost>mine.length*.6)wrong.push(`${id}: ${lost} of ${mine.length} bare spots are unknown to the light`);say.push(`${id} ${n.length} gaps, ${open(r).toFixed(0)} cm2`)
 }
 for(const id of ['F.pass.door','S.field.door'])if(!opening(id).pic)wrong.push(id+' is shut and has no cracks')
 check('the light knows what is open',wrong,say.join('; '))
}
{
 // A shut leaf stands in the open air on one side and in the room on the other,
 // however deep in the wall it hangs.
 const wrong=[],say=[]
 for(const [id,home] of [['F.pass.door','faggio.up'],['S.field.door','sole.hill']]){
  // Both look along x, and out is where x grows.
  const o=opening(id),m=w.find('Door '+id);m.updateMatrixWorld(true);m.geometry.computeBoundingBox();const b=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
  const out=dark(b.max.x+.08,o.y,o.at),within=dark(b.min.x-.08,o.y,o.at);say.push(`${id} ${out.toFixed(2)} and ${within.toFixed(2)}`)
  if(out>.05)wrong.push(`${id}: from outside ${(out*100).toFixed(0)} of 100 are in the dark of the room`);if(within<.9)wrong.push(`${id}: from inside only ${(within*100).toFixed(0)} of 100 are in the room`)
  // And no strip of day lies on the floor, right behind the boards or anywhere
  // along the foot of the wall beside them.
  const y=o.y-o.hv+.1,[x0,z0,x1,z1]=room(home).box;for(let z=z0+.02;z<z1;z+=.05)for(const x of [x1-.01,x1-.05]){if(x>b.min.x-.03&&Math.abs(z-o.at)<o.hu+.05)continue;const v=dark(x,y,z);if(v<.9){wrong.push(`${id}: at ${(x1-x).toFixed(2)} ${z.toFixed(1)} the floor has ${((1-v)*100).toFixed(0)} of 100 of the day`);break}}
 }
 // Stones in an opening keep the sky out, a hole does not.
 if(dark(...inward(opening('S.hill.hay'),.35))<.99)wrong.push('the sky gets behind the stones of S.hill.hay');{const v=dark(...inward(opening('F.valley.eye'),.2));if(v>.8)wrong.push('the sky does not reach into F.valley.eye: '+v.toFixed(2))}
 check('a shut door has the day on one side only',wrong,say.join(', '))
}
{
 // Fog is out of doors. Its colour goes with the eye, and has an end above. It
 // tears open for some breaths now and then, but is never gone.
 const wrong=[],fog=w.scene.fog,e=w.daylight.eye;g.go(13,-6);g.run(3);if(e[1]!==0||fog.density<.015)wrong.push(`in the meadow the head is ${e[1]} inside, the fog ${fog.density}`)
 if(w.daylight.hour().sky<2.5)wrong.push('the sun that the fog swallows is lost')
 // The meadow and the sky over it have one hue, and a lantern ends where its shadow does.
 const [r,q,b]=w.daylight.hour().skyHue,c=w.scene.background;if(abs(c.b/c.g-b/q)>.02||abs(c.r/c.g-r/q)>.02)wrong.push('the sky has another colour than its light')
 let n=0;w.scene.traverse(l=>{if(!l.isPointLight||!l.castShadow)return;n++;if(!(l.distance>0&&l.distance<=l.shadow.camera.far))wrong.push('a lantern shines through walls from '+l.shadow.camera.far+' m on')});if(!n)wrong.push('no lantern has a shadow')
 g.go(-5,-4,-.75);g.run(5);if(e[1]<.99||e[0]<10)wrong.push(`in the room the head is ${e[1]} inside and the eye ${e[0].toFixed(1)} wide`);if(Math.max(fog.color.r,fog.color.g,fog.color.b)>1.3501)wrong.push('the fog is brighter than anything the eye shows: '+fog.color.r)
 if(!T.ShaderChunk.fog_fragment.includes('dayOutside()'))wrong.push('fog is drawn in the rooms')
 check('the fog stays outside',wrong)
}
{
 // A slab out of the roof. As long as it lies there the roof is as it was, and
 // when it is back, it is so again to the last gap.
 const wrong=[],r=room('faggio.up'),mesh=w.find('Slabs faggio'),{sides,slabs}=lay('faggio'),was=open(r)
 const inside=slabs.filter(s=>{const [x,,z]=sides[s.side].at((s.a+s.b)/2,(s.lo+s.hi)/2,0);return s.side===0&&x>r.box[0]+.6&&x<r.box[2]-.6&&z>r.box[1]+.6&&z<r.box[3]-.6&&s.kg<20})
 g.go(-5,-4,-.75);g.run(1);let t=null,wide=0
 for(const s of inside){t=hands.lend({...mesh.userData.pieces.find(p=>p.n===s.n),mesh});g.run(.1);if(abs(open(r)-was)>1e-6)wrong.push('the light comes in while the slab still lies there');t.loosen();t.body.setTranslation(V(-5,.2,-4),true);g.run(.2);wide=open(r)-was;if(wide>40)break;hands.giveBack(t);g.run(.1)}
 if(!(wide>40))wrong.push('a slab is away and no more light comes in: '+wide.toFixed(1)+' cm2')
 if(!hands.giveBack(t))wrong.push('it does not go back');g.run(.2);if(abs(open(r)-was)>1e-6)wrong.push(`back in its place, ${(open(r)-was).toFixed(2)} cm2 more are open`)
 check('a slab that is taken out lets the day in',wrong,`${wide.toFixed(0)} cm2 more`)
}
{
 // A hand on the board, pushed away from oneself, and then a few steps.
 const wrong=[],say=[]
 for(const [id,from,into,face,room] of [['F.pass.door',[-1.95,-3.75],[-4.4,-4],[-3.25,-3.5],'F.up'],['S.field.door',[6,-3.2],[3.2,-3.6],[4.52,-3.4],'S.hill']]){
  const o=found[id[0]==='F'?'faggio':'sole'].open[id],t=hands.get('hinge '+id);g.go(...from,o.sill);g.run(1.2)
  if(!t){wrong.push(id+' hangs on no hinge');continue}
  const r=rooms().find(q=>q.openings.some(o=>o.id===id)),o0=opening(id),leaf=abs(o0.pic.f.at[0]-o0.out),shut=dark(...inward(o0,leaf-.07))
  const p=V(face[0],o.sill+1.05,face[1]);g.face(p);g.run(.2);if(opening(id).share>.02)wrong.push(id+' was not shut')
  // Away from oneself is up on the screen, and towards oneself is down. The
  // leaf is heavy and comes after the hand.
  const board=t.root.worldToLocal(p.clone()),s=id[0]==='F'?-1:1;let pulls=0
  for(;pulls<5&&abs(t.value)<1.1;pulls++){const aim=t.root.localToWorld(board.clone());g.face(aim);g.run(.1);if(!g.down(aim)){wrong.push(`${id}: nothing to take hold of at ${(abs(t.value)*180/PI).toFixed(0)} degrees`);break}const [a,b]=g.on(aim);g.move([a+(s>0?230:0),b+s*230],.7);g.run(.8);g.up();g.run(.5)}
  const a=abs(t.value)*180/PI,share=opening(id).share;if(a<45)wrong.push(`${id} opens ${a.toFixed(0)} degrees`);if(!(share>.6))wrong.push(`${id}: the light has it ${share.toFixed(2)} open`);say.push(`${id} ${a.toFixed(0)} degrees, pulled ${pulls} times`)
  // Now the sky reaches into the doorway, and it ends where the wall does.
  const soft=dark(...inward(o0,.2));if(soft<.2||soft>.8||shut>.1||dark(...inward(o0,.6))<.99)wrong.push(`${id}: in the open doorway ${soft.toFixed(2)} of the room, shut it was ${shut.toFixed(2)}`)
  const [x,z]=into;walk.keys.add('KeyW');for(let n=0;n<600&&hypot(d.x-x,d.z-z)>.5;n++){const e=Math.atan2(d.x-x,d.z-z)-d.yaw;walk.aim(-Math.atan2(Math.sin(e),Math.cos(e)),d.pitch);g.frame()}walk.keys.clear();g.run(.5)
  if(d.room!==room)wrong.push(`${id}: nobody gets in, one stands in "${d.room}" at ${d.x.toFixed(2)} ${d.z.toFixed(2)}`)
 }
 check('a hand opens the doors, and the feet go in',wrong,say.join(', '))
}
{
 const wrong=[],say=[]
 for(const [x,z] of [[12,9],[13,-2],[24,40]])for(const [n,geo,o] of [['a cup',new T.CylinderGeometry(.04,.035,.09,20).translate(0,.045,0),{material:'ceramic',mass:.28,shape:'can'}],['an apple',new T.SphereGeometry(.036),{material:'fruit',mass:.15,shape:'ball'}]]){
  const t=g.thing(n+' '+x,geo,{...o,sort:'cup'},V(x,site.ground(x,z)+.5,z));g.go(x+1,z);g.run(.6);t.root.quaternion.setFromAxisAngle(V(0,0,1),1.5);t.body.setRotation(t.root.quaternion,true);t.body.setTranslation(V(x,site.ground(x,z)+.5,z),true);t.body.setLinvel({x:-2,y:0,z:-2},true);hands.physics.rest(t)
  let s=0;while(s<10&&!(t.body.isSleeping()&&s>.5)){g.run(.1);s+=.1}const p=t.root.position,far=hypot(p.x-x,p.z-z);say.push(far.toFixed(1));if(far>3||s>=10)wrong.push(`${n} thrown at ${x} ${z} rolls ${far.toFixed(1)} m in ${s.toFixed(1)} s`)
 }
 // A slab on its corner is not held by the grass. It goes over.
 const x=12,z=9,t=g.thing('a slab',new T.BoxGeometry(.5,.05,.4),{material:'slate',mass:25,shape:'box',sort:'slab'},V(x,site.ground(x,z)+.5,z),new T.Quaternion().setFromAxisAngle(V(0,0,1),.9));g.go(x+1,z);g.run(.6);hands.physics.rest(t);g.run(4)
 if(abs(V(0,1,0).applyQuaternion(t.root.quaternion).y)<.7)wrong.push('a slab stands on its corner in the grass')
 check('grass holds what rolls and not what falls over',wrong,'metres: '+say.join(' '))
}
{
 // Taken out, laid on the floor, and the page left. Whoever comes back finds the
 // slab where it was, the same hole over it, and the doors as they stood.
 const wrong=[],up=()=>room('faggio.up'),angle=p=>abs(p.hands.get('hinge F.pass.door').value),was=open(up()),mesh=w.find('Slabs faggio'),p=mesh.userData.pieces.find(p=>p.id==='F.slab.258')
 g.go(-5.2,-3.6,-.75);g.run(.5);const t=hands.lend({...p,mesh});if(!g.take(t))wrong.push('the slab is not taken from below')
 const floor=V(-5.9,-.75,-4.6);g.face(floor);g.run(.3);g.tap(floor);g.run(2);const at=t.root.position.clone(),less=open(up())-was,door=angle(g);if(hands.held||w.store.thing(p.id)?.state!=='lying')wrong.push('it does not lie on the floor')
 g.leave();const h=await page(box);h.go(-5.2,-3.6,-.75);h.run(1.5);const u=h.hands.get(p.id),r=h.w.daylight.rooms().find(r=>r.home+'.'+r.name==='faggio.up')
 if(!u||u.root.position.distanceTo(at)>.02)wrong.push(`after coming back it lies ${u?u.root.position.distanceTo(at).toFixed(2)+' m away':'nowhere'}`)
 if(abs(open(r)-was-less)>1)wrong.push(`the hole is ${(open(r)-was).toFixed(0)} cm2 and was ${less.toFixed(0)}`);if(abs(angle(h)-door)>.02)wrong.push(`the door stands at ${angle(h).toFixed(2)} and stood at ${door.toFixed(2)}`)
 if(u&&!h.hands.giveBack(u))wrong.push('it no longer goes back');h.run(.2);if(abs(open(r)-was)>1e-6)wrong.push('the roof is not whole again');h.w.dispose()
 check('what was taken out stays out after coming back',wrong,`${less.toFixed(0)} cm2`)
}
done('The parts fit')
