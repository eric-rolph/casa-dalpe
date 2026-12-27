// node tests/stub/lightQuick.mjs <folder> <list.json> [width] [part of a name]
// Quick looks at the joined page without a browser: the same list as for
// dayLight.py, followed ray by ray. No glow, no corners, no textures.
import fs from 'node:fs'
import {world,T,drawer,openDoors} from './day.mjs'
import {tracer} from '../dark/slow.mjs'
import {light} from '../../src/daylight.js'
import {CANDELA} from '../../src/lamps.js'
import {found} from '../../src/foundState.js'
const [folder,file,width=480,only='']=process.argv.slice(2),want=Object.values(JSON.parse(fs.readFileSync(file,'utf8')))[0];fs.mkdirSync(folder,{recursive:true})
const w=world(null,{box:drawer()});w.resize(1280,720);const {walk,journey}=w
const tour=(0,eval)(fs.readFileSync(new URL('./tour.js',import.meta.url),'utf8').trim())({game:w})
const run=(s,each)=>{for(let i=0;i<s*30;i++){each?.();w.tick(1/30)}}
const door=(id,deg)=>{const t=tour.hinge(id);if(!t)return;t.value=(t.max>-t.min?1:-1)*deg/57.29578;t.v=0;t.pose(t.value)}
let last=12
const hour=(h=last)=>{last=h;const n=journey.now;Object.defineProperty(journey,'now',{configurable:true,get:()=>Object.assign(n,{day:1,hour:h,at:h>19?4:h>17.7?3:h>17?2:0,light:h>19?'night':h>17.7?'blue':h>17?'evening':'morning'})})}
// The strongest of the four lamps, whoever carries it.
const burning=()=>{const l=[0,1,2,3].map(i=>w.scene.getObjectByName('lamp '+i)).sort((a,b)=>b.intensity-a.intensity)[0],power=l.intensity*w.daylight.hour().lux/CANDELA;return {at:l.position,hue:l.color,power}}
run(1)
for(const [name,how] of Object.entries(want)){
 if(only&&!name.includes(only))continue
 hour(how.hour);for(const k in how.doors||{})door(k,how.doors[k])
 if(how.js)(0,eval)('((game,tour)=>{'+how.js+'})')(w,tour)
 if(how.lamp===false&&tour.lamp.claim)tour.lamp.claim.power=0
 if(typeof how.go==='string')tour.go(how.go);else if(how.go)tour.stand(...how.go)
 if(how.lamp){tour.lamp.place();tour.lamp.claim.power=1}
 run(how.wait??3);w.camera.updateMatrixWorld(true);w.camera.updateProjectionMatrix()
 const look=(name,w_)=>{
  w.camera.updateMatrixWorld(true);w.camera.updateProjectionMatrix();const d={T,V:(...a)=>new T.Vector3(...a),game:w,scene:w.scene,camera:w.camera,claim:burning(),candela:CANDELA,light,dome:null,now:journey.now},t0=performance.now()
  const {part,...r}=tracer(d,()=>{}).trace(+w_,`${folder}/${name}.png`);console.log(name,JSON.stringify(r),((performance.now()-t0)/1000).toFixed(1)+' s')}
 if(how.strip)for(let i=0;i<how.strip.n;i++){run(how.strip.every,()=>{const d=walk.data,s=(how.strip.walk||0)/30;walk.place(d.x-Math.sin(d.yaw)*s,d.z-Math.cos(d.yaw)*s,d.yaw,d.pitch,d.y)});look(name+'-'+String(i).padStart(2,'0'),320)}
 else look(name,width)
}
process.exit(0)
