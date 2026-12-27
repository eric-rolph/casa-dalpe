// Exercise the real Three shader hooks and draw-time data without WebGL.
import assert from 'node:assert/strict'
import * as T from 'three'
import {batch,palette,estate,overnight,tokens} from '../src/day/roadArt.js'

const near=(a,b)=>assert(abs(a-b)<1e-5,a+' vs '+b)
const {cos,sin,abs}=Math
function uniforms(wall){
 const {vertexShader,fragmentShader}=T.ShaderLib.standard
 const s={vertexShader,fragmentShader,uniforms:{}}
 wall.onBeforeCompile(s)
 assert(s.vertexShader.includes('roadSkin=finish;'))
 assert(s.vertexShader.includes('roadP=position;'))
 for(const k of ['color_fragment','roughnessmap_fragment','metalnessmap_fragment']){
  assert.equal(s.fragmentShader.split('#include <'+k+'>').length,2)
 }
 assert(s.fragmentShader.includes('roughnessFactor=clamp(roadSkin.x'))
 assert(s.fragmentShader.includes('metalnessFactor=roadSkin.y'))
 for(let i=0;i<5;i++){
  assert(s.fragmentShader.includes('roadFoot['+i+']'))
  assert(s.fragmentShader.includes('roadLoad['+i+']'))
 }
 assert(!s.fragmentShader.includes('sampler2D road'))
 return s.uniforms
}
const scene=new T.Scene(),park=new T.Group(),p=palette()
const {body,door,glass}=estate(p),{key,basket,board}=tokens(p),{clock,roll}=overnight(p)
const parts=[key,basket,board,clock,roll]
scene.add(park,key,basket,board);park.add(body,door,glass,clock,roll)
const u=uniforms(p.wall),weights=u.roadLoad.value,foot=u.roadFoot.value
const view={info:{render:{frame:0}}}
const draw=()=>{
 scene.updateMatrixWorld(true);view.info.render.frame++
 // Loose keepsakes and the moving door can be submitted before the car.
 for(const m of [key,door,body])p.wall.onBeforeRender(view,scene,null,m.geometry,m)
}
const weight=(...values)=>values.forEach((w,i)=>near(weights[i],w))
const pad=(i,x,z,yaw)=>{
 const j=i*4
 near(foot[j],x);near(foot[j+1],z);near(foot[j+2],cos(yaw));near(foot[j+3],sin(yaw))
}
// All poses in car space, with loose things in the scene just as in road.js.
park.position.set(23.55,14.614,49.60);park.rotation.y=.24
park.updateMatrixWorld(true)
function loose(o,x,y,z,yaw){
 o.position.set(x,y,z).applyMatrix4(park.matrixWorld)
 o.rotation.set(0,yaw+park.rotation.y,0)
}
loose(key,-.149,.764,.373,-.14)
loose(basket,.055,.764,.268,.09)
loose(board,.27,.764,.377,.066)
clock.position.set(.658,.907,.062);roll.position.set(-.82,.853,0)
draw();weight(1,1,1,1,1)
pad(0,-.149,.373,-.14);pad(1,.055,.268,.09);pad(2,.27,.377,.066)
pad(3,.658,.062,0);pad(4,-.82,0,0)
assert.equal(uniforms(p.wall).roadLoad.value,weights,'shader recompilation retains live weights')

// The hand turns off casting before changing the pose. No old contact at
// the pickup point. A lifted or hung item can cast again far from the coat.
key.castShadow=false;draw();weight(0,1,1,1,1)
key.castShadow=true;key.position.y+=.12;draw();weight(0,1,1,1,1)
basket.visible=false;draw();weight(0,0,1,1,1)
board.removeFromParent();draw();weight(0,0,0,1,1)
scene.add(board);board.rotation.x=Math.PI/2;draw();weight(0,0,0,1,1)
loose(board,-.055,.764,.305,1.7);draw();weight(0,0,1,1,1);pad(2,-.055,.305,1.7)
loose(key,.16,.764,.25,-1.13);draw();weight(1,0,1,1,1);pad(0,.16,.25,-1.13)
basket.visible=true;basket.position.y+=.025;draw()
assert(weights[1]>0&&weights[1]<1,'fade above the seat')
basket.position.y-=.025;clock.rotation.y=1.57;draw();weight(1,1,1,1,1)
pad(3,.658,.062,1.57)
park.visible=false;draw();weight(0,0,0,0,0)
park.visible=true;roll.visible=false;draw();weight(1,1,1,1,0)
const hook=new T.Group()
scene.add(hook);hook.attach(key);hook.visible=false;draw();weight(0,1,1,1,0)
hook.visible=true;draw();weight(1,1,1,1,0)
hook.removeFromParent();draw();weight(0,1,1,1,0)
scene.add(hook);draw();weight(1,1,1,1,0)

// New saves re-enter with a new palette, even when a WebGL program is shared.
const other=palette(),another=uniforms(other.wall)
assert.equal(p.wall.customProgramCacheKey(),other.wall.customProgramCacheKey())
assert.notEqual(another.roadFoot.value,foot)
assert(another.roadLoad.value.every(x=>x===0))
other.dispose()

// All of the existing batch operations used by roadGifts share the same
// vertex contract. A newly attached notch must not steal the map contact.
const b=batch(p.wall)
assert.deepEqual(Object.keys(b).sort(),['add','ball','box','done','line','ring','rod'])
b.box(0xddc987,0,0,0,.1,.01,.15,.002)
b.rod(0x993827,[.027,.015,.056],[.031,.015,.063],.0011)
b.ball(0x715333,.01,.015,.012,.004,.002,.003,5)
b.line(0x976e41,[[.01,0,0],[0,.04,0],[-.01,0,0]],.001,4,6)
b.ring(0x45413c,0,.02,0,.014,.002)
b.add(new T.BoxGeometry(.013,.014,.019),0x695c48,[.03,0,0])
const gift=b.done('Test fitting')
assert.equal(gift.material,p.wall)
assert.equal(gift.geometry.attributes.finish.count,gift.geometry.attributes.position.count)
key.add(gift);draw();weight(1,1,1,1,0)
const seen=[]
for(const m of [p.wall,p.glass])m.addEventListener('dispose',()=>seen.push(m))
for(const o of [body,door,glass,...parts,gift])o.geometry.dispose()
p.dispose()
assert.equal(new Set(seen).size,2)
console.log('Estate contact transforms, pickup, visibility, return, shader hooks and gift batches passed.')
