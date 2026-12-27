// Where one stands and where one takes hold for the pictures of the joined
// page. An expression like bench.js: the browser gets it as it is, and Node can
// walk through it first.
(({game})=>{
 const {walk,hands,camera,journey}=game,V=camera.position.constructor,Q=camera.quaternion.constructor
 const on=p=>{const q=p.clone().project(camera);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]}
 // The feet at a place, and the eye towards a point.
 const stand=([x,z,y],[a,b,c])=>{walk.place(x,z,0,0,y);const e=new V(walk.data.x,walk.data.y+1.62,walk.data.z),d=new V(a,b,c).sub(e);walk.place(x,z,Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),y);const w=walk.data;return [w.x,w.y,w.z,w.yaw,w.pitch,w.room].map(v=>typeof v==='number'?+v.toFixed(3):v)}
 const at={
  first:[[22,41],[-1.6,-1,-4.7]],stone:[[18,-22],[-1.4,-.4,-8.4]],passage:[[-1.2,2.4],[-1.2,-.7,-6]],
  // Before each door as one comes to it, and the point on the board one looks at.
  'F.pass.door':[[-1.95,-3.75,-.73],[-3.25,.3,-3.5]],'S.field.door':[[6,-3.2,.02],[4.5,1.05,-3.4]],
  faggio:[[-6.9,-4.9,-.75],[-3.2,.1,-3.3]],roof:[[-4.2,-3.4,-.75],[-6.4,.8,-4.9]],
  sole:[[3.9,-.75,0],[.6,.7,-4.4]],lit:[[8.4,-2.2],[4.4,.7,-3.7]],brow:[[24,44],[-1.6,-1,-4.7]],
  seat:[[2.3,1.75],[2.25,.36,.22]]}
 const lamp={claim:null,place(){const {x,y,z}=new V(.34,-.52+1.62,-.78).applyQuaternion(new Q().setFromAxisAngle(new V(0,1,0),walk.data.yaw)).add(walk.data);lamp.claim||=game.lamps.claim('look',1);lamp.claim.at.set(x,y,z);return [x,y,z]}}
 const hinge=id=>hands.get('hinge '+id)
 let board=null
 return {
  at,on,lamp,hinge,go:n=>stand(...at[n]),stand,
  // The screen point of the board, always the same one while the leaf turns.
  board(id){const t=hinge(id);if(!board||board.id!==id)board={id,p:t.root.worldToLocal(new V(...at[id][1]))};return on(t.root.localToWorld(board.p.clone()))},
  angle:id=>+(Math.abs(hinge(id).value)*57.2958).toFixed(0),
  // How far the light has it open, and whether the drawn leaf stands there too.
  // One angle out of three folds back past ninety degrees, the turn does not.
  share:id=>{const o=game.daylight.rooms().flatMap(r=>r.openings).find(o=>o.id===id&&!o.next),q=game.find('Door '+id).quaternion;return [+o.share.toFixed(2),+(Math.abs(2*Math.atan2(q.y,q.w))*57.2958).toFixed(0)]},
  // One slab over the upper room that leaves a gap of two hands, as a thing. It
  // is looked at from below.
  slab(id){
   const mesh=game.find('Slabs faggio'),t=hands.lend({...mesh.userData.pieces.find(p=>p.id===id),mesh}),p=t.box.getCenter(new V()).applyMatrix4(t.root.matrixWorld)
   stand([p.x+.35,-4.1,-.75],p.toArray());return {id,mass:+t.mass.toFixed(1),p:p.toArray()}
  },
  see:id=>{const t=hands.get(id);return on(t.box.getCenter(new V()).applyMatrix4(t.root.matrixWorld))},
  // The light goes on by a step. A hundred seconds of the first day are one.
  async later(s,want){for(const k of ['gold','evening','blue'])journey.wait(k,()=>true);journey.worked(30);for(let i=0;i<s*20;i++){game.tick(.05);if(i%200===199)await new Promise(r=>setTimeout(r))}return [journey.now.light,+journey.now.hour.toFixed(2)]},
  gaps:()=>game.daylight.rooms().filter(r=>r.gaps?.length).map(r=>[r.home+'.'+r.name,r.gaps.flatMap(q=>q.list).length,Math.round(r.gaps.flatMap(q=>q.list).reduce((n,h)=>n+h.A,0)*1e4)]),
  eye:()=>+game.daylight.eye[0].toFixed(2)
 }
})
