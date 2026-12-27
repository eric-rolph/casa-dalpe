// An unmoving person can reuse the last survey only as long as the same
// ground is there. Compare to a second walker who checks every substep.
import assert from 'node:assert/strict'
import {T,world} from './stub/day.mjs'

let poses=0,again=0
for(const fps of [30,60,120]){
 const a=world(null,{box:null}),b=world(null,{box:null}),both=[a,b]
 const reference=b.walk.ways
 reference.stable=()=>NaN
 const active=a.walk.ways
 const old=active.brow,other=reference.brow
 let count=0,all=0
 active.brow=(...q)=>{count++;return old(...q)}
 reference.brow=(...q)=>{all++;return other(...q)}
 const view=w=>{const {x,y,z,pitch,yaw,room,vx,vz}=w.walk.data
  return [x,y,z,pitch,yaw,room,vx,vz,w.walk.eye,...w.camera.position.toArray(),...w.camera.quaternion.toArray()]}
 const see=(n=1)=>{for(let i=0;i<n;i++){
  for(const w of both)w.tick(1/fps)
  poses++;assert.deepEqual(view(a),view(b),'pose '+poses+' at '+fps)
 }}
 const x=9.5,z=7
 const y=active.stand(x,99,z).y
 for(const w of both)w.walk.place(x,z,Math.PI,0,99)
 see(fps)
 const rest=count
 see(fps);assert.equal(count,rest,'rest did not last')
 const beams=both.map(w=>{
  const beam=new T.Object3D()
  w.block(x-.45,z-.2,x+.45,z+.6,null,beam,y+1.42,y+1.7)
  return beam
 })
 see(fps)
 assert.ok(count>rest,'the beam did not change the view')
 assert.ok(a.walk.eye<y+1.46,'the eye stayed above the beam')
 for(const o of beams)o.visible=false
 see(fps)
 for(const o of beams)o.visible=true
 see(fps)
 for(const w of both){const block=w.solids.at(-1);block[6]+=.26;block[7]+=.26}
 see(fps)
 for(const w of both)w.solids.pop()
 see(fps)
 // A heap may change under the same object without being re-registered.
 let height=0
 const remove=both.map(w=>w.walk.ways.add({box:[x-.55,z-.02,x+.55,z+.7],id:'heap',surface:'leaves',y:()=>y+height}))
 for(let i=0;i<fps;i++){height=.12*Math.sin(i/fps*Math.PI);see()}
 for(const f of remove)f()
 for(const keys of [['KeyW'],[],['KeyC','KeyD'],[],['KeyS','ShiftLeft'],[],['ArrowRight'],[]]){
  for(const w of both){w.walk.keys.clear();for(const k of keys)w.walk.keys.add(k)}
  see(fps)
 }
 assert.ok(count<all)
 again+=all-count
 for(const w of both)w.dispose?.()
}
console.log(poses,'matching eye, foot and camera samples.',again,'repeated surveys spared.')
