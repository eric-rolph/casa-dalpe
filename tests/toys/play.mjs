// A person without a screen, and a painter without a graphics card.
import {picture,png,sheet} from './draw.mjs'
import * as T from 'three'
import {looseWorld} from './loose.js'
import {room} from './room.js'
import {person} from './person.js'
export {picture,png,sheet,T}
export async function player({aspect=16/9,settle=2.5,touch=false,seed=3}={}){
 const loose=await looseWorld(),R=room({loose,aspect,seed}),P=person(R,{touch,seed})
 // The same eye, looking closer.
 P.close=(v,deg=22,W=400,H=300,o={})=>{const c=new T.PerspectiveCamera(deg,W/H,.04,40);c.position.copy(o.from||R.camera.position);c.up.set(0,1,0);c.lookAt(v);c.updateMatrixWorld();return picture(R.scene,c,W,H,{at:v,span:.9,...o})}
 P.shot=(W=480,H=Math.round(W/aspect),o={})=>picture(R.scene,R.camera,W,H,{at:new T.Vector3(R.me.x,.3,R.me.z-.9),...o})
 P.wait(settle);return P
}
// Looks at every frame for what an eye would stumble over: something that
// jumps, a hand that is inside a stone (how far to its nearest side), a wrist
// that breaks.
export function watchful(P){
 const {R}=P,B=R.toys.stones,seen={jumps:[],deep:[],wrist:[],frames:0},last=new Map(),v=new T.Vector3(),m=new T.Matrix4(),w=new T.Matrix4()
 const probe=R.hands.right.hand.meshes[0].geometry,pick=[]
 const jump=(k,p,most)=>{const o=last.get(k);if(o){const v0=o.v,d=p.clone().sub(o.p),j=d.clone().sub(v0).length();if(j>most)seen.jumps.push([k,+R.now.toFixed(2),+(j*1000).toFixed(0),B.phase]);o.v=d;o.p=p.clone()}else last.set(k,{p:p.clone(),v:new T.Vector3()})}
 return {seen,look(){
  seen.frames++;jump('head',R.camera.position,.007)
  for(const L of [R.hands.right,R.hands.left]){const k=L.side>0?'right':'left';if(!L.on){last.delete(k);continue}
   L.world(w);v.setFromMatrixPosition(w);jump(k,v,.045);if(L.bend>1.35)seen.wrist.push([k,+R.now.toFixed(2),+(L.bend*57.3).toFixed(0),B.phase])
   if(seen.frames%3)continue
   const g=L.hand.meshes[0].geometry.attributes.position;let deep=0,who=null
   for(let i=0;i<g.count;i+=23){v.fromBufferAttribute(g,i).applyMatrix4(w)
    for(const o of B.stones){if(o.mesh.position.distanceToSquared(v)>.09)continue;const q=v.clone().applyMatrix4(m.copy(o.mesh.matrixWorld).invert());if(!o.s.inside(q.x,q.z,.004))continue;let d=Math.min(o.s.over(q.x,q.z)-q.y,q.y-o.s.under(q.x,q.z));while(d>deep&&!o.s.inside(q.x,q.z,d))d-=.002;if(d>deep){deep=d;who=o}}}
   if(deep>.02)seen.deep.push([k,+R.now.toFixed(2),+(deep*1000).toFixed(0),B.phase||'-',who===B.held?'held':who.where+who.id,'u'+L.u.toFixed(2)])
  }
  for(const o of B.stones)jump('stone'+o.id,o.mesh.position,o===B.held||o.where==='heap'?.035:.012)
 }}
}
