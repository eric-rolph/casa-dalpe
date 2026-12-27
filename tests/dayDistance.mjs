// No page, renderer, physics, audio, game loop or subprocesses.
// node --expose-gc tests/dayDistance.mjs [phone]
import assert from 'node:assert/strict'
import * as T from 'three'
import {distanceViews} from './distanceViews.mjs'

const phone=process.argv.includes('phone')
if(phone)globalThis.casaPhone=true
const {make:daylight,light,phone:rough}=await import('../src/daylight.js')
const {make:weather,air,tear,mist,THICK,CLEAR}=await import('../src/day/air.js')
const {make:valley,WINDOW}=await import('../src/day/valley.js')
const {skins}=await import('../src/day/skins.js')
const {shade}=await import('../src/day/sky.js')
const {found}=await import('../src/foundState.js')
const {sun,ground}=await import('../src/site.js')
const {yard,spots}=await import('../src/places.js')
const {startJourney}=await import('../src/journey.js')
const {roof,filling,leaf}=await import('./dark/slabs.js')
const {abs,hypot,max,min,exp}=Math,{smoothstep}=T.MathUtils
const close=(a,b,eps=1e-6)=>assert.ok(abs(a-b)<eps,a+' differs from '+b)
assert.equal(phone,rough)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.05,400)
const now={month:10,day:5,hour:12,at:.45,whiteout:0},names=new Map()
const game={scene,camera,renderer:{shadowMap:{}},journey:{get now(){return now}},
 name(id,o){if(o){assert.ok(!names.has(id));o.name=id;names.set(id,o)}else names.delete(id);return o},
 find(id){return names.get(id)}}
function look(x,y,z){camera.position.set(x,y,z);camera.lookAt(-7,0,-6);camera.updateMatrixWorld(true)}
look(-4,.86,-4)
const day=daylight(game,found),read=game.daylight,eye=read.eye
const step=()=>day.tick(1/60)
for(let i=0;i<6;i++)step()
// The same shut room and lamp as the original allocation regression. Only
// one lighting fixture here, with no world, building meshes or shadow maps.
for(const home of ['faggio','sole'])for(const side of [0,1]){
 const r=roof(home,found[home],side);read.roof(home,side,r.slabs,r.strips)
}
for(const o of read.rooms().flatMap(r=>r.openings)){
 if(o.filled)read.fill(o.id,filling(o,o.at*100|0,10))
 else if(o.leaf&&!o.next)read.fill(o.id,leaf(o,o.at*70|0))
}
for(let i=0;i<180;i++)step()
const lamp=game.lamps.claim('hand')
lamp.power=0
const used=()=>process.memoryUsage().heapUsed
function measure(each){
 for(let i=0;i<600;i++)each()
 global.gc();let sum=0,last=used()
 for(let i=0;i<2000;i++){
  each()
  const h=used();if(h>last)sum+=h-last;last=h
 }
 return sum/2000/1024
}
if(global.gc){
 const base=measure(()=>{})
 for(const [name,at] of [['meadow',[12,2.2,2]],['shut room',[-4,.86,-4]]]){
  look(...at)
  const size=max(0,measure(step)-base)
  console.log(name,size.toFixed(3),'KiB/tick')
  assert.ok(size<=2.5,name+' above 2.5 KiB/tick')
 }
}else console.log('Allocation probes omitted. Use --expose-gc for those.')
assert.ok(eye[0]>10&&eye[1]>.99&&eye[3]>=0)

// Shadow requests have the same footprint whether or not a height was
// supplied. The two sun maps take turns. Count their redraws independently.
const lights=scene.children.filter(o=>o.isPointLight)
assert.equal(lights.length,4)
lamp.power=1;lamp.at.set(-4,.6,-4)
for(let i=0;i<30;i++)step()
function shadows(point,r=0){
 const a=read.seen()
 game.renderer.shadowMap.needsUpdate=false
 game.shadow.ask(point,r)
 assert.equal(game.renderer.shadowMap.needsUpdate,true)
 step();step()
 const b=read.seen()
 return [b.near-a.near,b.far-a.far,b.lamp-a.lamp]
}
const near=phone?[1,0,0]:[1,0,1],far=phone?[1,0,0]:[0,1,0],both=phone?[1,0,0]:[1,1,0]
for(const a of [[-4,-4],[-4,80,-4],new Float32Array([-4,-120,-4])])assert.deepEqual(shadows(a),near)
for(const a of [[-4,41],[-4,-4,41],new Float64Array([-4,41])])assert.deepEqual(shadows(a),far)
assert.deepEqual(shadows([-4,100,16]),both)
assert.deepEqual(shadows([-4,21],2),both)
assert.deepEqual(shadows([-4,21,21],2),both)
assert.deepEqual(shadows([-4,10,6],2),near)
assert.deepEqual(shadows(),phone?[1,0,0]:[1,1,1])
assert.ok(lights[0].color.r>lights[0].color.g&&lights[0].color.g>lights[0].color.b)
assert.equal(lights[0].castShadow,!phone)
if(global.gc){
 const pair=[-4,41],triple=[-4,80,-4]
 function ask(n){for(let i=0;i<n;i++)game.shadow.ask(i%2?pair:triple,1)}
 ask(30000)
 let least=Infinity
 for(let i=0;i<3;i++){global.gc();const before=used();ask(20000);least=min(least,(used()-before)/20000)}
 console.log('Shadow requests',least.toFixed(2),'bytes/call')
 assert.ok(least<=1)
}
lamp.free();step()
console.log('Pair, triple, typed, radius and camera shadow requests agree.')

const before=new T.Fog(0x121314,3,50);scene.fog=before
const weatherPart=weather(game,new Float32Array(4)),skin=skins(),range=valley(game,skin,weatherPart.state)
const frame=(dt=1/60)=>{day.tick(dt);weatherPart.tick(dt);range.tick(dt)}
const fog=scene.fog,sky=game.find('the sky'),sheets=game.find('Fog sheet 0')
const skyU=sky.material.uniforms
assert.equal(game.find('Fog behind everything'),undefined)
assert.equal(skyU.landMist.value,mist)
assert.equal(T.UniformsUtils.clone(T.ShaderLib.standard.uniforms).landMist.value,mist)
assert.equal(sheets.material.uniforms.landMist.value,mist)
assert.equal(sheets.material.depthTest,true)
assert.equal(sheets.material.depthWrite,false)
assert.equal(sky.material.depthTest,true)
assert.equal(sky.material.depthWrite,false)
assert.equal(sheets.userData.solid,false)
assert.ok(sky.material.fragmentShader.includes(shade.head))
assert.ok(sky.material.fragmentShader.includes(shade.call))
assert.equal(sky.material.fragmentShader.includes('puff(q*17.'),!phone)
assert.match(T.ShaderChunk.fog_fragment,/dayOutside\(\)/)
assert.ok(T.ShaderChunk.fog_fragment.includes('if(dayAir>0.){'))
assert.ok(sheets.renderOrder>game.find('Stars').renderOrder&&sheets.renderOrder<0)
assert.match(T.ShaderChunk.fog_fragment,/dayAir \* dayAir \* landThick/)
assert.match(T.ShaderChunk.fog_fragment,/fogColor \* landVeil/)
assert.match(T.ShaderChunk.fog_pars_fragment,/return haze\+extra\*mix\(depth,r2,storm\)/)
assert.ok(!T.ShaderChunk.fog_pars_fragment.includes('smoothstep(.10,-.55'))
// Wind and cloud state can change with the sun held.
Object.assign(now,{day:1,hour:10.5,at:0})
look(22,ground(22,41)+1.635,41)
for(let i=0;i<192;i++)frame(1/60)
assert.ok(fog.density>=.015&&fog.density<.018)
assert.ok(mist[2]>.94)
assert.equal(read.hour().sun,0)
assert.ok(read.hour().sky>2.5)
assert.equal(eye[1],0)
assert.deepEqual(fog.color.toArray(),scene.background.toArray())
assert.ok(fog.color.b>fog.color.r)
const time=mist[0],edge=mist[7]
frame(.2)
assert.ok(mist[0]>time&&mist[7]!==edge)
const gap=mist[2]
for(let i=0;i<12;i++)weatherPart.tick(1)
assert.ok(mist[2]<gap&&mist[2]<.001)
close(fog.density,THICK)

// An independent numerical check of the optical-depth law in fog_pars_fragment.
// Follow one ray through the four ranges. None may regain contrast behind a
// nearer opaque bank. This checks coefficients and geometry, not drawn pixels.
function transmission(r,up,density,n=0,gap=0,whiteout=0){
 const dry=min(CLEAR,density),haze=(dry*r)**2*(1+1.65*smoothstep(r,75,270))+dry*r*.43*smoothstep(r,10,90)
 const slope=smoothstep(-up+.022*n,.098,.245)
 const high=(14.2+4.5*n)*(1-gap)+7.2*gap,reach=high*(1-slope)+70*slope
 const local=1/(1/r**2+1/reach**2)
 return exp(-haze-max(0,density**2-dry**2)*(local*(1-whiteout)+r*r*whiteout))
}
const atRidges=[122,170,229,303,328].map(r=>transmission(r,0,THICK))
assert.ok(atRidges[0]>.41&&atRidges[3]>.12&&atRidges[4]<.18)
assert.ok(atRidges.every((t,i)=>!i||t<atRidges[i-1]-.02))
for(const n of [-1,0,1])for(const up of [-.27,-.12,0,.15]){
 let previous=1
 for(let r=1;r<=360;r+=2){
  const next=transmission(r,up,THICK,n)
  assert.ok(next>=0&&next<=previous);previous=next
 }
 assert.ok(transmission(122,up,THICK,n,0,1)<1e-10)
}
const height=ground(22,41)+1.635-1.2,distance=hypot(23.6,height,45.7)
const roofAt=s=>transmission(distance,-height/distance,THICK*tear(s))
assert.ok(roofAt(0)<.02&&roofAt(4)>.25&&roofAt(4)<.75&&roofAt(14)<.02)
assert.ok(transmission(1.5,0,THICK)>.99)
assert.ok(transmission(303,0,THICK*tear(4),0,1)>atRidges[3]+.09)
console.log('Nominal level-ray transmission at 122/170/229/303/328 m',atRidges.map(n=>n.toFixed(3)).join('/'))

const sheet=sheets.geometry
assert.equal(sheet.index.count,3*48*6)
assert.equal(scene.children.filter(o=>o.name.startsWith('Fog sheet')).length,1)
for(const id of ['Valley','Crest leaves','Fog sheet 0']){
 const mesh=game.find(id),g=mesh.geometry
 assert.ok(!mesh.castShadow&&!mesh.receiveShadow&&!mesh.userData.solid)
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
}
assert.equal(game.find('Valley').geometry.index.count/3,18732)
const pos=sheet.attributes.position,ia=sheet.index.array
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3()
for(let i=0;i<ia.length;i+=3){
 a.fromBufferAttribute(pos,ia[i]);b.fromBufferAttribute(pos,ia[i+1]);c.fromBufferAttribute(pos,ia[i+2])
 T.Triangle.getNormal(a,b,c,normal)
 assert.ok(normal.dot(new T.Vector3(...yard).sub(a))>0,'bank faces away from the yard')
 assert.ok(hypot(a.x-yard[0],a.z-yard[2])>125)
}
const lone=game.find('Window across the valley'),stars=game.find('Stars')
assert.deepEqual(lone.position.toArray(),WINDOW)
assert.equal(lone.material.fog,true)
assert.equal(lone.visible,false)
assert.equal(stars.visible,false)

// Cast a few rays through the authored range geometry. Test the mesh with
// Three's triangle query separately from its deliberately empty pick handler.
scene.updateMatrixWorld(true)
const origin=new T.Vector3(22,ground(22,41)+1.635,41),hills=game.find('Valley')
const ray=new T.Raycaster(),direction=(i,j)=>new T.Vector3(i/15,j/50,-1).normalize()
for(const [i,j,range] of [[-12,-9,170],[3,-9,303],[5,-9,229],[6,-9,122],[5,-5,328]]){
 ray.set(origin,direction(i,j))
 const hit=ray.intersectObject(hills)[0]
 assert.equal(hills.geometry.attributes.skin.getW(hit.face.a),range)
}
for(const [i,j,layer] of [[-11,-9,2],[6,-7,1],[-4,-3,0]]){
 ray.set(origin,direction(i,j))
 assert.equal(ray.intersectObject(sheets).length,0)
 const hits=[]
 T.Mesh.prototype.raycast.call(sheets,ray,hits)
 const first=ray.intersectObject(hills)[0]
 assert.ok(hits.some(h=>Math.floor(h.faceIndex/96)===layer&&h.distance<(first?.distance??400)))
}
for(const [x,z] of [spots.flatStone,spots.tub,spots.secondStone,spots.passageFoot,[7,3]]){
 const eye=new T.Vector3(x,ground(x,z)+1.635,z),to=new T.Vector3(...WINDOW).sub(eye)
 ray.far=to.length()-.01;ray.set(eye,to.normalize())
 assert.equal(ray.intersectObjects([hills,game.find('Crest leaves')]).length,0)
}
console.log('Five terrain depths, three cloud bands and five window sightlines sampled.')

let previous=Infinity
for(let i=0;i<=360;i++){
 const state=air({day:1,hour:10.5+i/100})
 assert.ok(state.density<=previous+1e-12&&state.density>=CLEAR-1e-12)
 previous=state.density
}
for(const h of [10.5,11.4,12.2,12.4,13,13.6,14]){
 now.hour=h;frame()
 const s=weatherPart.state
 close(sheets.position.y,s.sea)
 close(s.sun,smoothstep(h,11.4,13.1))
 assert.ok(Number.isFinite(skyU.clock.value))
 if(h===12.2){assert.ok(mist[2]>.98&&sheets.visible);assert.ok(read.hour().sun>0)}
}
close(fog.density,CLEAR)
assert.ok(!sheets.visible&&read.hour().sun>9)
for(const [at,on,star] of [[2.6,false,false],[2.8,true,false],[3.1,true,true],[4,true,true]]){
 now.at=at;now.hour=at<3?17:at<4?17.86:19.04;frame()
 assert.equal(lone.visible,on);assert.equal(stars.visible,star)
 if(at===2.8)assert.ok(sheets.visible)
}
assert.ok(lone.material.color.r>lone.material.color.g&&lone.material.color.g>lone.material.color.b)
// A moving, warm lamp under the roof still illuminates the same room. The
// exposure of the tiny pane outside stays separate from the adapting eye.
look(-4,.86,-4)
const flame=game.lamps.claim('study')
flame.power=1
for(let i=0;i<90;i++){
 flame.at.set(-5+.4*Math.sin(i*.1),.4,-4.6+.4*Math.cos(i*.1))
 frame()
}
assert.equal(flame.room,read.find(camera.position))
assert.ok(lights[0].intensity>0)
close(lights[0].position.distanceTo(flame.at),0)
assert.ok(lone.material.color.r*eye[0]<=1.301)
flame.free();frame()
assert.equal(lights[0].intensity,0)
look(22,ground(22,41)+1.635,41)
// Restore the journey in winter. Same hour in a new month needs another sun.
// Real snow on the ground alone must not force limited visibility.
const kept=startJourney({kept:{day:15,season:1,nights:4,light:0}}).keep()
const winter=startJourney({kept})
assert.equal(winter.now.season,'winter')
Object.assign(now,winter.now)
frame()
assert.ok(sheets.visible&&eye[1]===0)
assert.equal(weatherPart.state.whiteout,0)
assert.ok(air(winter.now).sun===1)
const last=mist[5]
now.month=10;frame()
assert.ok(abs(last-mist[5])>.04)
for(let j=0;j<3;j++)close(mist[4+j],sun(now.month,now.hour).dir[j])
Object.assign(now,winter.now,{whiteout:1})
frame()
assert.equal(read.hour().sun,0)
assert.equal(mist[2],0)
assert.equal(mist[3],1)
assert.ok(!stars.visible&&!sheets.visible)
close(fog.density,THICK)
assert.deepEqual(skyU.low.value.toArray(),skyU.top.value.toArray())
assert.deepEqual(winter.keep(),kept)
console.log('The morning, coffee clearing, evening window, winter and whiteout agree.')

// Check the view rays used by the sky without drawing anything. An offset
// projection through the slit, including the parent rotation, is deliberate.
Object.assign(now,{day:1,month:10,hour:10.5,at:0,whiteout:0})
const rig=new T.Group()
rig.rotation.y=.18;rig.position.set(.35,0,-.4);rig.add(camera);rig.updateMatrixWorld()
camera.position.copy(rig.worldToLocal(new T.Vector3(2.25,1.635,-7.65)))
camera.lookAt(2.25,1.675,-9)
camera.setViewOffset(1280,720,260,90,660,520)
for(let i=0;i<250;i++)frame()
assert.equal(read.rooms()[read.find(camera.getWorldPosition(a))].name,'view')
const slit=found.sole.open['S.valley.eye'],front=found.sole.box[1]
const through=camera.getWorldDirection(b)
for(const z of [front,front+found.sole.wall]){
 c.copy(a).addScaledVector(through,(z-a.z)/through.z)
 assert.ok(abs(c.x-slit.at)<slit.size[0]/2&&c.y>slit.sill&&c.y<slit.sill+slit.size[1])
}
assert.ok(eye[1]>.98&&eye[0]>3&&eye[2]<eye[0])
assert.ok(max(...fog.color.toArray())<=1.3501)
sky.onBeforeRender(null,scene,camera)
assert.deepEqual(skyU.fog.value.toArray(),fog.color.toArray())
for(const [u,v] of [[0,0],[1,1],[-1,-1],[.17,-.25]]){
 const w=skyU.wide.value
 const ray=new T.Vector3(u*w.x+w.z,v*w.y+w.w,-1).transformDirection(skyU.back.value)
 const expected=new T.Vector3(u,v,.7).unproject(camera).sub(camera.getWorldPosition(a)).normalize()
 close(ray.dot(expected),1)
}
rig.remove(camera);camera.clearViewOffset()
console.log('Indoor exposure and four off-centre sky rays match the camera.')

// The harness owns and restores every override, even with a held picture.
game.tick=frame
let placement
game.walk={place(...at){placement=at}}
const views=distanceViews(game),usual=Object.getOwnPropertyDescriptor(game.journey,'now')
const phase=views.phase()+.05
try{
 views.set('whiteout','window',phase)
 for(let i=0;i<6;i++)game.tick(.02)
 close(views.phase(),phase)
 assert.equal(mist[3],1)
 assert.deepEqual(placement,[2.25,-7.65,0,.035,0])
 views.set('coffee','brow');game.tick(.02)
 assert.ok(views.phase()>phase&&read.hour().sun>0&&mist[3]===0)
}finally{views.release()}
assert.equal(game.tick,frame)
assert.deepEqual(Object.getOwnPropertyDescriptor(game.journey,'now'),usual)
assert.equal(game.journey.now,now)

if(global.gc){
 Object.assign(now,{day:1,month:10,hour:12.4,at:.38})
 function advance(n){for(let i=0;i<n;i++){weatherPart.tick(.016);range.tick(.016)}}
 advance(30000)
 let least=Infinity
 for(let i=0;i<3;i++){global.gc();const before=used();advance(20000);least=min(least,(used()-before)/20000)}
 console.log('Air and valley only',least.toFixed(2),'bytes/tick')
 assert.ok(least<=8)
 console.log('Process peak RSS',Math.ceil(process.resourceUsage().maxRSS/1024),'MiB')
}
range.dispose();skin.dispose();weatherPart.dispose();day.dispose()
assert.equal(scene.fog,before)
assert.equal(scene.background,null)
assert.equal(scene.children.length,0)
assert.equal(names.size,0)
console.log('Distance checks passed for '+(phone?'phone':'desktop')+' settings')
