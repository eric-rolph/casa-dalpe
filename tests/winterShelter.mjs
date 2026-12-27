// node tests/winterShelter.mjs. Sample the actual Sole slabs and walking
// surfaces. No weather renderer, audio device or scenes from the game.
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground,wallHead} from '../src/site.js'
import {shared} from '../src/ware.js'
import {lay,plate,there} from '../src/slabs.js'
import {fixture} from './winterFixture.mjs'

const g=fixture(),{game,steps,camera,read,frame,named,weather,press,journey}=g
const {heatAt}=game.winter
const round=n=>Number(n.toFixed(4)),near=(a,b,t=1e-5)=>assert(Math.abs(a-b)<t,a+' versus '+b)
function point(key){return g.scene.getObjectByName('winter '+key).getWorldPosition(new T.Vector3()).toArray()}
const out=(x,z)=>[x,ground(x,z),z]
function listen([x,y,z],room=''){
 const actual=steps.room(x,y,z)
 assert.equal(actual,room)
 assert(steps.stuck(x,y,z)<=0,'blocked '+[x,y,z])
 game.walk.data.room=actual
 camera.position.set(x,y+1.635,z);frame(2)
 const {heat,fireGain,waterGain,waterAt}=read()
 near(heat,heatAt(x,y+1.635,z))
 console.log('feet',...[x,y,z].map(round),room||'yard','heat',round(heat),'fire',round(fireGain),'water',round(waterGain),waterAt)
 return {heat,fireGain,waterGain,waterAt}
}

// A vertical ray through the slates, including uneven ends and lap. This
// distinguishes an outdoor location under the eaves from one open to rain.
function cover(plan){
 const {sides}=lay('sole'),slates=there(plan,'sole')
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),hit=new T.Vector3()
 const roof=[],put={skin(){},tri(a,b,c){roof.push([a,b,c].map(p=>new T.Vector3(...p)))}}
 for(const s of slates)plate(put,sides[s.side],s,1)
 return (x,z)=>{
  let top=-Infinity
  ray.origin.set(x,20,z)
  for(const [a,b,c] of roof)if(ray.intersectTriangle(a,b,c,false,hit))top=Math.max(top,hit.y)
  return top
 }
}
const roof=cover(g.store.plan),low=[2.34,-2.35,-7.13],above=[2.34,0,-7.13]
assert(roof(4.41,.78)>1.9) // the old proposed bowl site is under an eave
assert(roof(low[0],low[2])>2.45)
for(const key of ['stove','rack','block','lamp']){
 const {x,z}=named(key).position
 assert(roof(x,z)>2,key)
}
for(const key of ['basin','tap','spring','panel','battery']){
 const {x,y,z}=named(key).position
 console.log(key,...[x,y,z].map(round))
 assert.equal(roof(x,z),-Infinity,key)
 if(key==='basin'){
  for(let i=0;i<16;i++)assert.equal(roof(x+.24*Math.cos(i*Math.PI/8),z+.24*Math.sin(i*Math.PI/8)),-Infinity)
 }
}
assert.equal(listen(low,'S.low').heat,0)
assert(!named('cap').visible)
assert(press('rack'))
for(let i=0;i<4;i++)assert(press('stove'))
assert(press('spring'));assert(press('tap'));assert(press('tap'))
assert(press('coil'));g.offer('tap')
assert(press('battery'));journey.drive()
assert.equal(read().fire,1);assert(press('stove'))
Object.assign(weather,{rain:0,snow:0})
frame(60)
assert.equal(read().snow,false)
assert(!read().covered&&read().warm&&read().basinFed)
const dry=read().light
assert(dry>0)
const cap=point('cap'),smoke=point('smoke'),shaft=roof(cap[0],cap[2])
near(cap[0],3.05);near(cap[1],3.5);near(cap[2],-4.95)
near(smoke[0],cap[0]);near(smoke[1],cap[1]+.126);near(smoke[2],cap[2])
assert(Number.isFinite(shaft)&&cap[1]-shaft>.55)
assert(cap[1]-wallHead(g.store.plan.sole,2.25,-4.5)>.6)
assert(named('cap').visible&&g.scene.getObjectByName('winter smoke').visible)
console.log('flue',...cap.map(round),'slate top',round(shaft),'clearance',round(cap[1]-shaft),'smoke',...smoke.map(round))
const inRoom=listen(low,'S.low')
assert(inRoom.heat>.4&&inRoom.fireGain>0)
assert.equal(inRoom.waterGain,0)
const up=listen(above,'S.view'),back=listen([2.32,-2.35,-3.9],'S.deep')
for(const adjacent of [up,back]){
 assert.equal(adjacent.heat,0);assert(adjacent.fireGain>0&&adjacent.fireGain<.12*inRoom.fireGain)
}
assert.equal(heatAt(3.05,-.22,-6.1),0)
assert.equal(heatAt(3.05,-2.37,-6.1),0)
assert(heatAt(3.05,-1.93,-6.4)>.95)
// The unfilled field window is upstairs. Low Sole's valley opening is
// blocked in the found plan, so the stable door is its direct sound path.
const house=g.store.plan.sole,eye=house.open['S.field.eye']
assert.equal(eye.leaf,'hole');assert.equal(eye.room,'view')
assert.deepEqual(eye.size,[.45,.45])
assert.equal(house.open['S.valley.low'].leaf,'filled')
const centre=[house.box[2]-house.wall/2,eye.sill+eye.size[1]/2,eye.at]
near(centre[0],4.225);near(centre[1],.775);near(centre[2],-7.45)
assert.equal(heatAt(...centre),0)
assert.equal(listen([3.5,0,eye.at],'S.view').heat,0)
assert.equal(listen(out(5.14,eye.at)).heat,0)
const sill=listen([.27,-2.2,-7.15]),pass=listen(out(-.63,-7.15)),wall=listen(out(-.63,-8.55))
assert.equal(sill.heat,0);assert.equal(pass.heat,0);assert.equal(wall.heat,0)
assert(pass.fireGain>wall.fireGain&&pass.fireGain<inRoom.fireGain)
const atTap=listen(out(6.01,1.45)),atSink=listen(out(4.86,2.37)),inside=listen([3.35,0,-1.40],'S.hill')
assert.equal(atTap.waterAt,'tap')
assert.equal(inside.heat,0);assert(inside.waterGain<.1*atTap.waterGain)
assert.equal(atSink.heat,0)
const meadow=listen(out(6.21,-5.19)),source=listen(out(-16.14,11.81)),far=listen(out(26,50))
assert.equal(meadow.heat,0);assert.equal(source.waterAt,'spring')
assert.equal(far.fireGain+far.waterGain+far.heat,0)
assert.equal(press('tap'),true);assert(!read().flow)
assert.equal(listen(out(4.86,2.37)).waterAt,'basin')
assert(press('spring'));assert(!read().basinFed)
assert.equal(read().waterGain,0)
assert(press('spring'));assert(read().basinFed)
assert.deepEqual(g.events,[['heated',{home:'sole'}],['watered',{id:'old-tap'}],['heated',{home:'sole'}],['watered',{id:'old-tap'}]])

// Keep the listener inside while the weather changes outside the house.
// Turn off the branch to leave the bowl ready for rain.
assert(press('coil'));assert(press('basin'));assert.equal(read().bowl,'')
listen(low,'S.low')
const uniforms=name=>{
 const m=g.scene.getObjectByName('winter '+name).material
 const sh={vertexShader:'',fragmentShader:'',uniforms:{}}
 m.onBeforeCompile(sh)
 return sh.uniforms
}
const masks=shared.shelter.value.map(v=>v.toArray()),rain=shared.rain.value
const iron=uniforms('putage'),tin=uniforms('enamel basin')
weather.rain=.72;frame()
assert.equal(iron.rain.value,0);near(tin.rain.value,.72)
assert.equal(g.scene.getObjectByName('winter raindrops').count,28)
assert(tin.shelter.value.every(v=>v.z===0))
assert.equal(shared.rain.value,rain);assert.deepEqual(shared.shelter.value.map(v=>v.toArray()),masks)
assert(read().rain&&!read().snow&&read().bowl==='rain')
assert.equal(g.scene.getObjectByName('winter raindrops').visible,true)
assert(press('basin'));frame(6);assert.equal(read().bowl,'')
assert(read().light<dry&&read().light>0)
Object.assign(weather,{rain:0,snow:.4});frame()
assert.equal(tin.rain.value,0)
assert(read().covered&&read().light>0&&read().warm)
assert(g.scene.getObjectByName('winter drift on glass').visible)
assert(!g.scene.getObjectByName('winter raindrops').visible)
assert(read().running&&read().wood===2)
const partial=read().charge,bank=g.scene.getObjectByName('winter drift on glass')
assert(bank.scale.y>0&&bank.scale.y<.7)
weather.snow=1;frame()
assert(read().charge<partial&&read().charge>0);assert.equal(bank.scale.y,1)
const high=read().heat
journey.night();frame()
assert(read().heat>0&&read().heat<high)
weather.snow=0;frame()
assert(!read().covered);assert(!g.scene.getObjectByName('winter drift on glass').visible)
for(const claim of g.lights.claims){
 const {x,y,z}=claim.at
 assert.equal(steps.room(x,y,z),'S.low')
}
g.close()
console.log('winter shelter: roof clearances, rooms, local heat, sound inputs, sky changes and events passed')
