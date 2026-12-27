// The new page with the real Rapier and its own hands, and a finger that acts
// on it. Time here runs by frames, so every run gives the same numbers.
import {T,world,drawer,say,site} from './day.mjs'
let clock=performance.now();const real=performance.now.bind(performance);performance.now=()=>clock
export const V=(...a)=>new T.Vector3(...a),wall=real
await import('../../src/physicsEntry.js');await window.CASA_PHYSICS
const MS=1000/60
export async function page(box=drawer()){
 const w=world(null,{box}),{hands,walk,camera}=w,W=innerWidth,H=innerHeight
 const frame=()=>{clock+=MS;w.tick(1/60)}
 const run=(s,each)=>{for(let i=0,n=Math.round(s*60);i<n;i++){frame();each?.(i)}}
 while(!hands.physics){frame();await new Promise(setImmediate)}
 // A body for the eye and a face towards a point.
 const go=(x,z,y,to)=>{walk.place(x,z,0,0,y);frame();if(to)face(to)}
 const face=to=>{const d=V().copy(to).sub(camera.position);walk.place(walk.data.x,walk.data.z,Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),walk.data.y);frame()}
 const on=p=>{const q=V().copy(p).project(camera);return [(q.x+1)*W/2,(1-q.y)*H/2]}
 const event=(x,y,id=1)=>({pointerId:id,button:0,clientX:x,clientY:y,pointerType:'mouse',timeStamp:clock})
 let last=[W/2,H/2]
 const down=p=>{last=Array.isArray(p)?p:on(p);return hands.down(event(...last))},up=()=>hands.up(event(...last))
 // Goes there in so many seconds, one event for each frame.
 const move=(p,s=.2)=>{const a=last,b=Array.isArray(p)?p:on(p),n=Math.max(1,Math.round(s*60));let r;for(let i=1;i<=n;i++){last=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];r=hands.move(event(...last));frame();if(r==='look')break}return r}
 const tap=p=>{const r=down(p);run(.05);up();return r}
 const middle=t=>t.box.getCenter(V()).applyMatrix4(t.root.matrixWorld)
 // Takes a thing the way a hand does, and says whether it has it.
 const take=t=>{face(middle(t));run(.1);tap(middle(t));run(.5);return hands.held===t}
 const mesh=(g,surface,name='')=>{const o=new T.Mesh(g,new T.MeshStandardMaterial());o.name=name;Object.assign(o.userData,{solid:true,surface});w.scene.add(o);return o}
 const thing=(id,g,o,p,q)=>{const root=new T.Group(),m=new T.Mesh(g,new T.MeshStandardMaterial());m.castShadow=true;root.add(m);if(p)root.position.copy(p);if(q)root.quaternion.copy(q);w.scene.add(root);return hands.loose(id,root,o)}
 const cup=(id,p,q)=>thing(id,new T.CylinderGeometry(.04,.035,.09,20).translate(0,.045,0),{material:'ceramic',mass:.28,shape:'can',sort:'cup'},p,q)
 return {w,hands,walk,camera,box,W,H,frame,run,go,face,on,down,move,up,tap,take,middle,mesh,thing,cup,event,site,
  leave(){say('pagehide');const kept=box.getItem('casa-dalpe.journey.1');w.dispose();return kept}}
}
export const far=(a,b)=>V().copy(a).distanceTo(b)
