import RAPIER from '@dimforge/rapier3d-compat'
// What nobody holds: falls, slides, comes to rest. The same settings as the
// game's own physics, with half its step.
export async function looseWorld(){
 await RAPIER.init()
 const world=new RAPIER.World({x:0,y:-9.81,z:0}),bodies=new Map(),STEP=1/120
 world.timestep=STEP;world.integrationParameters.normalizedAllowedLinearError=.0006;world.integrationParameters.numSolverIterations=8;world.integrationParameters.contact_natural_frequency=80
 const events=new RAPIER.EventQueue(true),hulls=new WeakMap(),of=new Map()
 const hull=verts=>{let f=hulls.get(verts);if(!f){f=new Float32Array(verts.length*3);verts.forEach((p,i)=>p.toArray(f,3*i));hulls.set(verts,f)}return RAPIER.ColliderDesc.convexHull(f)}
 const set=(d,p,q)=>d.setTranslation(p.x,p.y,p.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w})
 // A hull wedged between others can tremble for ever. What has not come away
 // from its place for a second lies still: the dust between them holds it, until
 // something is taken from beside it.
 let beat=0;const calm=()=>{for(const [o,k] of bodies){if(k!=='free'||o.body.isSleeping())continue;const p=o.body.translation(),r=o.body.rotation(),c=o.calm,far=c?Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z):9,turn=c?Math.abs(r.x*c.q.x+r.y*c.q.y+r.z*c.q.z+r.w*c.q.w):0;if(far>.022||turn<.994)o.calm={x:p.x,y:p.y,z:p.z,q:r,n:0,most:10};else{if(far>.006||turn<.9992)c.most=30;if(++c.n>=c.most){o.body.setBodyType(RAPIER.RigidBodyType.Fixed,false);bodies.set(o,'still');settled(o)}}}}
 const settled=o=>{o.mesh.position.copy(o.body.translation());o.mesh.quaternion.copy(o.body.rotation());o.mesh.updateMatrixWorld()}
 const stir=o=>{const p=o.body.translation();for(const [e,k] of bodies)if(k==='still'&&e!==o){const q=e.body.translation();if(Math.hypot(p.x-q.x,p.z-q.z)<.9){e.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);bodies.set(e,'free');e.calm=null}}}
 const W={world,time:0,hits:[],
  box(x,y,z,hx,hy,hz,friction=.85){world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(friction).setRestitution(.04))},
  leave(o){if(!o.body)return;stir(o);of.delete(o.body.handle);world.removeRigidBody(o.body);bodies.delete(o);o.body=null},
  fix(o,verts,p,q){W.leave(o);o.body=world.createRigidBody(set(RAPIER.RigidBodyDesc.fixed(),p,q));world.createCollider(hull(verts).setFriction(.8).setRestitution(.05),o.body);bodies.set(o,'fixed')},
  free(o,verts,mass,p,q,{v,w}={}){
   W.leave(o);o.body=world.createRigidBody(set(RAPIER.RigidBodyDesc.dynamic(),p,q).setLinearDamping(.12).setAngularDamping(.5).setCcdEnabled(true))
   world.createCollider(hull(verts).setMass(mass).setFriction(.82).setRestitution(.06).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(mass*30),o.body)
   if(v)o.body.setLinvel(v,true);if(w)o.body.setAngvel(w,true);bodies.set(o,'free');of.set(o.body.handle,o);o.vy=0;o.calm=null
  },
  // Until everything lies, and at most so many steps.
  settle(most){for(let i=0;i<most;i++){W.step(1/60);let up=0;for(const [o,k] of bodies)if(k==='free'&&!o.body.isSleeping())up++;if(!up)return i}return most},
  carry(o){if(!o.body)return;o.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);bodies.set(o,'held')},
  moved(o){if(o.body&&bodies.get(o)==='held'){o.body.setNextKinematicTranslation(o.mesh.position);o.body.setNextKinematicRotation(o.mesh.quaternion)}},
  // Whole steps only. The hits of this frame are kept for the ear.
  step(dt){
   W.time+=Math.min(dt,.05);W.hits.length=0
   while(W.time>=STEP){
    W.time-=STEP;for(const [o,k] of bodies)if(k==='free')o.before=o.body.linvel()
    world.step(events)
    if(++beat%12===0)calm()
    events.drainContactForceEvents(e=>{for(const h of [e.collider1(),e.collider2()]){const b=world.getCollider(h)?.parent(),o=b&&of.get(b.handle);if(o){const a=o.before,v=o.body.linvel(),d=Math.hypot(v.x-a.x,v.y-a.y,v.z-a.z);if(d>.12&&W.now-(o.rang||-9)>.05){o.rang=W.now;W.hits.push({o,speed:d,two:of.size})}}}})
   }
   for(const [o,k] of bodies)if(k==='free'){o.mesh.position.copy(o.body.translation());o.mesh.quaternion.copy(o.body.rotation());o.mesh.updateMatrixWorld()}
  },now:0
 }
 return W
}
