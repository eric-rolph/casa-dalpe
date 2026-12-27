// node tests/dayInside.mjs [phone]
import * as T from 'three'
import assert from 'node:assert/strict'
const phone=process.argv.includes('phone')
globalThis.casaPhone=phone
const {make,light,FALL,phone:mode}=await import('../src/daylight.js')
const {startJourney}=await import('../src/journey.js')
const {first}=await import('../src/places.js')
const {found}=await import('../src/foundState.js')
const {roof,filling,leaf}=await import('./dark/slabs.js')
assert.equal(mode,phone)
const V=(...a)=>new T.Vector3(...a),c=new T.PerspectiveCamera(60,phone?390/844:1360/784,.05,400),scene=new T.Scene()
const names=new Map(),now={month:10,hour:phone?10.70726920464367:10.707722331343268,day:1,at:.04,season:'autumn',whiteout:0}
const game={scene,camera:c,renderer:{shadowMap:{}},journey:{now,worked(){}},name(id,o){if(o){o.name=id;names.set(id,o)}else names.delete(id);return o},find(id){return names.get(id)}}
const part=make(game,found),d=game.daylight,eye=d.eye,look=(x,y,z,yaw,pitch)=>{c.position.set(x,y,z);c.rotation.set(pitch,yaw,0,'YXZ')},room=()=>look(-4.54,-.75+1.635,-3.84,1.94,-.19),outside=()=>look(-.85,-1.6913622391363627+1.635,-4.6,1.72,-.18)
const step=(n=1)=>{for(let i=0;i<n;i++)part.tick(1/60)}
const r=d.rooms().find(r=>r.home==='faggio'&&r.name==='up'),door=r.openings.find(o=>o.leaf&&!o.next).id
const value=(p,n)=>{const e=r.at(V(...p),V(...n));return .3*e[0]+.6*e[1]+.1*e[2]}
const floor=()=>value([-5,-.7,-4.8],[0,1,0]),corner=()=>value([-7.1,-.6,-6.5],[1,0,0]),wall=()=>value([-7,.4,-3.8],[1,0,0])
const time=startJourney()
time.drive()
const night=()=>Object.assign(now,time.now)
const dress=()=>{
 for(const home of ['faggio','sole'])for(const side of [0,1]){const h=roof(home,found[home],side);d.roof(home,side,h.slabs,h.strips)}
 for(const o of d.rooms().flatMap(r=>r.openings)){if(o.filled)d.fill(o.id,filling(o,o.at*100|0,10));else if(o.leaf&&!o.next)d.fill(o.id,leaf(o,o.at*70|0))}
}
// The CPU grid uses the fixture roof and door polygons from dayLight.
// Camera anchors and the jump to the first winter night follow arrival01.
// No page, renderer, GPU, physics simulation, sound device or input playback.
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<=eps,a+' vs '+b)
const within=(n,a,b)=>assert.ok(a<=n&&n<=b,n+' outside ['+a+', '+b+']')
const report=(name,...values)=>console.log(name,values.map(v=>v.toFixed(4)).join(' / '))
const points=scene.children.filter(l=>l.isPointLight),suns=scene.children.filter(l=>l.isDirectionalLight)
assert.equal(points.length,4);assert.equal(points.filter(l=>l.castShadow).length,phone?0:1)
assert.deepEqual(suns.map(l=>l.shadow.mapSize.x),phone?[2048]:[3072,1024])
assert.equal(game.renderer.shadowMap.type,T.PCFSoftShadowMap)
if(!phone){
 assert.equal(points[0].shadow.mapSize.x,512)
 assert.equal(points[0].shadow.mapSize.y,512)
 close(points[0].shadow.camera.near,.05);close(points[0].distance,16)
}
const dt=1/60
look(-.9,-.5152422954+1.635,-1.65,2.51,-.11)
dress();step(180)
assert.equal(d.find(c.position),-1);assert.equal(r.openings.find(o=>o.id===door).share,0)
assert.ok(r.holes.has('roof0')&&r.holes.has('roof1'))
room();assert.equal(d.find(c.position),r.k)
let earlier=eye[0],rise=0,firstSight,settled
for(let i=1;i<=240;i++){
 step()
 assert.ok(eye[0]>=.995*earlier);earlier=eye[0]
 if(!rise&&eye[0]>14)rise=i*dt
 if(i===49)firstSight=eye[0]
 if(i===120)settled=eye[0]
}
within(firstSight,3,7);within(settled,16,27.9);within(eye[0],22,28)
within(rise,.5,2.6)
report('Day exposure at 49 frames, 2 s, 4 s, seconds to half-open',firstSight,settled,eye[0],rise)
now.hour=12;step(180)
const noon=d.hour().lux,shut=floor()*noon,shadow=corner()*noon
within(shut,8,45);within(shadow,2,25)
d.mix(door,1);step(180)
const open=value([-5,-.7,-4.2],[0,1,0])*noon
within(open,40,260);assert.ok(open>1.8*shut)
report('Noon lux on shut floor, in corner, open floor',shut,shadow,open)
d.mix(door,0);step(120)
outside();let closeTime=0
for(let i=1;i<=120;i++){step();if(!closeTime&&eye[0]<1.4/(1+.052*d.hour().sun))closeTime=i*dt}
within(closeTime,dt,.7)
room();night();step(260)
assert.equal(now.month,1);close(now.hour,18.098058623616794)
const cold=floor(),low=corner(),cool=wall(),shutEye=eye[0],panel=r.light.slice()
within(cold,.001,.0028);assert.ok(cold>low*1.12&&cool>low)
within(shutEye,22,28)
// Cover the actual slits. Diffuse direction must change with the roof.
const solid=[[[-1,-1],[14,-1],[14,14],[-1,14]]]
for(const side of [0,1])d.roof('faggio',side,solid)
step(240)
const sealed=floor()
assert.ok(sealed<cold*.97,'covering the slits must take away some sky')
dress();step(240)
close(floor(),cold,1e-6)
report('Winter floor, covered roof, wall and corner in grid units x1000',cold*1000,sealed*1000,cool*1000,low*1000)
const {make:things}=await import('../src/day/things.js')
const loose=new Map(),pegs=[]
const idle=()=>{}
globalThis.document={addEventListener:idle,removeEventListener:idle}
globalThis.addEventListener=globalThis.removeEventListener=idle
let hit=.95,aim
game.hands={pegs,peg(id,at,k){pegs.push({id,at,...k})},loose(id,root,k){
 const t={id,root,...k,peg:k.startPeg}
 if(t.peg){root.position.copy(t.peg.at).sub(k.hang);root.rotation.set(0,t.peg.yaw,0)}
 loose.set(id,t);return t
},put:idle,store:idle,get:id=>loose.get(id),remove(id){loose.get(id).root.removeFromParent();loose.delete(id)},cast(p){aim=p.clone();return {distance:hit}}}
game.store={thing:()=>null}
game.walk={data:{x:20,y:10,z:50,vx:0,vz:0}}
const poolClaim=game.lamps.claim
let wick
game.lamps.claim=(name,...args)=>{const a=poolClaim(name,...args);if(name==='lantern')wick=a;return a}
const belongings=things(game,found),lantern=loose.get('lantern'),iron=game.find('lantern'),flame=game.find('lantern flame')
const frame=(n=1)=>{for(let i=0;i<n;i++){part.tick(1/60);belongings.tick(1/60)}}
// The actual things module with only the hand, events and store stubbed.
assert.equal(iron.parent,lantern.root)
assert.ok(iron.castShadow&&iron.receiveShadow)
assert.equal(iron.customDistanceMaterial,undefined)
assert.ok(![...names.keys()].some(k=>k.startsWith('lantern lid ')))
const pose=()=>{
 const p=flame.getWorldPosition(V())
 p.y+=.024*(.35+.65*flame.userData.u.power.value)
 close(wick.at.distanceTo(p),0,1e-8)
 close(game.find('lantern glow').getWorldPosition(V()).distanceTo(p),0,1e-8)
 close(wick.light.position.distanceTo(p),0,1e-8)
 const axis=V().setFromMatrixColumn(lantern.root.matrixWorld,1).normalize()
 close(axis.distanceTo(V().fromArray(light.dayWick.value)),0,1e-6)
 assert.equal(light.dayWick.value[3],points.indexOf(wick.light))
}
const hang=(i)=>{
 const [id]=first.nails[i],peg=pegs.find(p=>p.id===id)
 lantern.peg=peg;lantern.held=false
 lantern.root.rotation.set(0,peg.yaw,0);lantern.root.position.copy(peg.at).sub(lantern.hang)
}
const hold=(x,y,z)=>{
 lantern.peg=null;lantern.held=true
 lantern.root.position.set(x,y,z);lantern.root.rotation.set(0,0,0)
}
// Repeat the recorded order without letting the eye settle between 07 and 08.
Object.assign(now,{day:1,month:10,at:.04,hour:phone?10.70726920464367:10.707722331343268,season:'autumn',light:'morning'})
look(-.9,-.5152422954+1.635,-1.65,2.51,-.11);frame(180)
room();frame(49);const duringEntry=eye[0]
night();lantern.setLit(true);frame(12);assert.equal(wick.power,0)
frame(105);pose()
within(duringEntry,3,7);within(eye[0],22,28)
report('Arrival 07 and 08 eye at matched frame offsets',duringEntry,eye[0])
frame(180)
assert.equal(wick.room,-1);assert.equal(wick.light,points[0])
close(wick.at.x,-2.568);close(wick.at.z,-4.451);within(wick.at.y,.578,.585)
assert.equal(!!iron.customDistanceMaterial,!phone)
assert.equal(iron.customDepthMaterial,undefined)
const withOutsideLight=eye[0]
close(withOutsideLight,shutEye,.05)
assert.equal(light.dayLamp.value[0],-1)
for(let i=0;i<r.light.length;i++)close(r.light[i],panel[i],1e-6)
report('Closed winter eye with wick off and lit outside',shutEye,withOutsideLight)
const saved=lantern.keep()
assert.deepEqual(saved,{lit:true})
lantern.restore({lit:false});frame(3)
assert.equal(wick.light,null);assert.equal(light.dayWick.value[3],-1)
assert.equal(iron.customDistanceMaterial,undefined);assert.ok(points.every(l=>l.intensity===0))
lantern.restore(saved);frame(4);pose()
// A wick directly behind a closed door is also hidden. The same opening,
// unlatched, meters the flame. A wick beyond its jamb stays out of sight.
hold(-2.42,.37,-3.75);frame(90);pose()
close(eye[0],shutEye,.08)
d.mix(door,1);frame(110)
const visible=eye[0];assert.ok(visible<shutEye*.15)
hold(-2.42,.37,-5.5);frame(240)
assert.ok(eye[0]>shutEye*.65)
d.mix(door,0);hang(0);frame(90)
outside();frame(49);pose()
const outEye=eye[0],outLight=wick.light.intensity
within(outEye,.05,.19)
report('Wick seen through opening, eye outside, scaled intensity',visible,outEye,outLight)
// Simulate the actual order of ticks. No matrix refresh between the hand
// changing pose and things ticking. A tilted wick stays upright in its glass.
hold(-2.17,.40,-4.63)
const root=lantern.root,carrier=new T.Group();scene.add(carrier);carrier.add(root)
carrier.rotation.y=.18;carrier.position.set(.2,.1,-.1)
for(let i=0;i<96;i++){
 points[0].shadow.needsUpdate=false
 part.tick(dt)
 root.rotation.set(.55*Math.sin(i*.21),i*.03,.74*Math.cos(i*.14),'YXZ')
 root.position.x=-2.17+.19*Math.sin(i*.27)
 belongings.tick(dt);pose()
 assert.equal(wick.room,d.find(wick.at))
 assert.equal(light.dayLamp.value[0],wick.room)
 if(!phone&&i===0)assert.equal(points[0].shadow.needsUpdate,true)
}
assert.ok(aim)
scene.add(root);carrier.removeFromParent()
room();hold(-4.6,.2,-4.35);frame(210);pose()
assert.equal(wick.room,r.k)
assert.ok(eye[0]<shutEye*.07);assert.ok(floor()>cold*2,'the lamp now bounces in its own room')
const bright=()=>{let sum=0;for(let i=0;i<60;i++){frame();sum+=wick.light.intensity}return sum/60}
const free=bright();hit=.12;frame(210);const beside=bright()
assert.ok(beside<free*.5)
hang(2);frame(270);const down=bright()
assert.ok(down>.80*free)
report('Lamp free, shielded by a wall, on bed nail',free,beside,down)
// A different source wins the cube. The lantern body now occludes that
// light. Its own local contact must travel with it to the new slot.
const second=poolClaim('hearth',8);second.at.set(-4.9,.29,-3.85)
frame(2);pose()
assert.equal(second.light,points[0]);assert.notEqual(wick.light,points[0])
assert.equal(iron.customDistanceMaterial,undefined)
assert.equal(light.dayLamp.value[points.indexOf(wick.light)],r.k)
assert.equal(light.dayWick.value[3],1)
assert.ok(second.light.intensity>0)
second.free();frame(3);pose()
assert.equal(wick.light,points[0]);assert.equal(!!iron.customDistanceMaterial,!phone)
assert.equal(points.filter(l=>l.intensity>0).length,1)
const last=d.seen().lamp
for(let j=0;j<40;j++)frame()
assert.equal(d.seen().lamp,last,'a stationary wick must not keep refreshing the cube')
lantern.setLit(false);frame(240)
assert.equal(light.dayWick.value[3],-1);assert.ok(eye[0]>shutEye*.9)
assert.ok(points.every(l=>l.intensity===0));assert.equal(iron.customDistanceMaterial,undefined)
lantern.setLit(true);frame(100);pose();assert.ok(wick.light.intensity>0)
belongings.dispose();step(2)
assert.ok(points.every(l=>l.intensity===0))

// Evaluate only the two scalar response functions in Three's actual patch.
// This checks the arithmetic, not the GLSL compiler, PCF samples or pixels.
const {runInNewContext}=await import('node:vm')
const {CANDELA,flame:hue}=await import('../src/lamps.js')
const {glass}=await import('../src/daylight.js')
const source=T.ShaderChunk.lights_pars_begin,loop=T.ShaderChunk.lights_fragment_begin
const scalar=id=>{
 const at=source.indexOf('float '+id+'('),to=source.indexOf('\n}',at)
 assert.ok(at>=0&&to>at)
 const fn=source.slice(at,to+2).replace(/^float /,'function ').replace(/\(([^)]*)\)/,(_,s)=>'('+s.replaceAll('float ','')+')').replaceAll('float ','let ')
 return runInNewContext('('+fn+')',{max:Math.max,abs:Math.abs,sqrt:Math.sqrt,inversesqrt:v=>1/Math.sqrt(v),
  step:(e,x)=>+(x>=e),smoothstep:(a,b,x)=>T.MathUtils.smoothstep(x,a,b),mix:T.MathUtils.lerp})
}
const contact=scalar('dayIron'),diffuser=scalar('dayGlass')
assert.ok(loop.indexOf('getPointShadow(')>=0&&loop.indexOf('getPointShadow(')<loop.indexOf('dayGlass('))
assert.ok(loop.includes('if(dayWick.w==float(UNROLLED_LOOP_INDEX))'))
assert.match(loop,/if\(!receiveShadow\)\s*#endif\s*directLight\.color \*= dayPass\( dayLamp\[ i \] \)/)
assert.ok(loop.indexOf('dayPass( dayLamp[ i ] )')<loop.indexOf('dayGlass('))
assert.equal(T.UniformsUtils.clone(T.ShaderLib.standard.uniforms).dayWick.value,light.dayWick.value)
const fall=r=>FALL[0]/(r*r+FALL[1])
const direct=(r,energy)=>fall(r)*diffuser(r*r,energy)
close(contact(0,0),1)
within(contact(.137**2,-.137),.015,.10)
within(contact(.11**2,.11),.015,.14)
within(contact(.137**2+.16**2,-.137),.78,1)
within(contact(1.4**2,-1.4),.56,.61)
let variation=0
for(const h of [-1.4,-.52,-.137,.105,.264,.62]){
 let before=contact(h*h,h)
 for(let mm=1;mm<=700;mm++){
  const k=contact(h*h+(mm/1000)**2,h)
  within(k,0,1);assert.ok(k>=before-1e-8)
  variation=Math.max(variation,Math.abs(k-before));before=k
 }
}
assert.ok(variation<.033,'abrupt shadow edge')
for(const flux of [0,.05,1,8,50,300,2800]){
 let last=Infinity
 for(let d=0;d<=16000;d+=5){
  const r=d/1000,v=direct(r,flux)
  within(v,0,last);within(flux*v,0,6.25001);last=v
 }
}
const flux=outEye*outLight,near=.132
const red=.18/Math.PI*hue.r*flux
const previous=red*(fall(near)+glass(near)/(near*near))
const protectedRed=red*direct(near,flux)*(1+2*glass(near))
assert.ok(previous>1.35)
within(protectedRed,.32,.91)
assert.ok(near>0&&direct(near,flux)>direct(.65,flux)*1.04)
const metre=CANDELA*direct(1,0),two=CANDELA*direct(2,0)
within(metre,18,21);within(two,4.7,5.5)
report('Direct lux at 1 m and 2 m, max contact step per mm',metre,two,variation)
report('Modelled red on an 18% diffuse patch at 132 mm, before and after',previous,protectedRed)
part.dispose()
assert.equal(light.dayWick.value[3],-1)
console.log('PASS dayInside',phone?'phone':'desktop')
