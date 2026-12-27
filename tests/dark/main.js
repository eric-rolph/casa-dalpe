import {plain,without} from './before.js'
import * as T from 'three'
import {finish} from 'cut:finish'
import {make,light,eye,EYE,phone} from '../../src/daylight.js'
import {ground,sun,tile} from '../../src/site.js'
import {CANDELA} from '../../src/lamps.js'
import {found} from '../../src/foundState.js'
import {vault} from '../../src/vault.js'
import {daylight as painted} from '../../src/hours.js'
import {enamelMug} from '../../src/tableware.js'
import {lanternBody} from '../../src/lantern.js'
import {micio} from '../../src/micio.js'
import {arms} from '../toys/arms.js'
import {poses} from '../../src/hand.js'
import {cabins} from './house.js'
import {dice} from './slabs.js'
import {turf,wood,wick,halo,lid} from './stuff.js'
import {moments} from './moments.js'

// The trial page of the light. No controls: a script walks through the moments
// that matter, takes a picture of each and reads the brightness back from it.
const V=(...a)=>new T.Vector3(...a),{min,max,abs,floor,round,hypot,sqrt}=Math,canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true}),gl=renderer.getContext()
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.NoToneMapping;renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.info.autoReset=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.043,240);camera.rotation.order='YXZ';scene.add(camera)
const now={month:10,hour:10.5},game={scene,camera,renderer,journey:{now},name(){},find(){}},part=make(game,found)
for(let i=0;i<7;i++)part.tick(1/60)

// ── Outside ──
{
 const {at,index}=tile(-26,-22,22,20,.5),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(at,3));g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals()
 const uv=new Float32Array(at.length/3*2);for(let i=0;i<uv.length/2;i++){uv[2*i]=at[3*i]*.42;uv[2*i+1]=at[3*i+2]*.42}g.setAttribute('uv',new T.BufferAttribute(uv,2))
 const m=new T.Mesh(g,turf());m.receiveShadow=true;m.castShadow=true;m.name='slope';scene.add(m)
 const b=found.faggio.terrace.box,t=new T.Mesh(new T.BoxGeometry(b[2]-b[0],2,b[3]-b[1]).translate((b[0]+b[2])/2,found.faggio.terrace.top-1,(b[1]+b[3])/2),new T.MeshStandardMaterial({color:0x7d7466,roughness:1}));t.receiveShadow=true;scene.add(t)
}
const dome=vault(scene),L=painted();dome.material.uniforms.dayEye=light.dayEye
dome.material.fragmentShader=dome.material.fragmentShader.replace('uniform sampler2D art',eye+'uniform sampler2D art').replace(/vec4\(pow\(max\(rgb,0\.\),vec3\(2\.2\)\),1\.\)/,'vec4(dayShow(pow(max(rgb,0.),vec3(2.2))),1.)')
const house=cabins({scene,game,found})

// ── Things in the rooms ──
const add=(g,m,o)=>{const x=new T.Mesh(g,m);x.receiveShadow=true;x.castShadow=true;Object.assign(x,o);scene.add(x);return x}
const r=dice(5),q=(a,b)=>a+(b-a)*r(),table=[]
// A crate with the cup on it, where at noon one of the gaps throws its light.
{const [x,y,z]=[-4.93,-.75,-5.42];for(const s of [-1,1]){for(const h of [.075,.2,.325])house.beam(table,[x,y+h,z+s*.155],[.46,.11,.014],{tone:[.34,.28,.19]});for(const h of [.075,.2,.325])house.beam(table,[x+s*.223,y+h,z],[.014,.11,.296],{tone:[.34,.28,.19]})}
 for(let i=0;i<3;i++)house.beam(table,[x,y+.388,z-.11+i*.11],[.48,.016,.104],{tone:[.37,.31,.21]})}
for(const g of table)add(g,house.wood)
const mug=enamelMug();mug.position.set(-4.93,-.354,-5.44);mug.rotation.y=2.4;mug.castShadow=mug.receiveShadow=true;scene.add(mug)
const cat=micio({scene:new T.Group(),block(){},spot(){}}),puss=new T.Group();puss.add(cat.cat);cat.cat.position.set(0,0,0);puss.position.set(-6.02,-.75,-5.6);puss.rotation.y=1.15;puss.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});scene.add(puss)
// Hay: a heap in the corner of the long room, and straws on both floors.
{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3])
 const n=15000,hay=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide}),n),m=new T.Matrix4(),Q=new T.Quaternion(),c=new T.Color(),heap=(x,z)=>.95*Math.exp(-((x-3.15)**2/.95+(z+1.25)**2/1.2))+.05*Math.sin(x*7)*Math.sin(z*6)
 for(let i=0;i<n;i++){
  const pile=i<13800,x=pile?min(3.9,max(1.2,3.15+(q(-1,1)+q(-1,1))*1.0)):i%2?q(.7,3.8):q(-7.1,-3.4),z=pile?min(-.62,max(-3.2,-1.25+(q(-1,1)+q(-1,1))*1.1)):i%2?q(-5.1,-.7):q(-6.5,-2.9),h=pile?max(0,heap(x,z))*q(.9,1.04)+.006:.004,y=(x>0?0:-.75)+h
  if(pile&&h<.05&&r()<.6)m.makeScale(0,0,0);else{Q.setFromEuler(new T.Euler(q(-.5,.5)*(pile?1:.06)-Math.PI/2,q(0,6.3),0,'YXZ'));m.compose(V(x,y,z),Q,V(q(.003,.006),q(.1,.34),1))}
  hay.setMatrixAt(i,m);const k=q(.55,1.15);hay.setColorAt(i,c.setRGB(.42*k,.33*k,.17*k))
 }
 hay.receiveShadow=true;hay.frustumCulled=false;scene.add(hay)
 const s=new T.PlaneGeometry(3.4,4.6,40,50).rotateX(-Math.PI/2).translate(2.25,0,-2.87),p=s.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,heap(p.getX(i),p.getZ(i))-.2);s.computeVertexNormals()
 add(s,new T.MeshStandardMaterial({color:0x5a4a2c,roughness:1,side:T.DoubleSide}))
}
// The lantern, and an arm that can carry it.
const lamp=new T.Group(),parts=lanternBody(5);lamp.add(...parts.parts);const flame=wick(),glow=halo();lamp.add(flame,glow);flame.position.set(.001,.113,0);glow.position.set(.001,.13,0);scene.add(lamp)
lamp.traverse(o=>{if(o.isMesh){o.castShadow=false;if(o.material.transparent)o.material.depthWrite=false}})
// Its roof and its foot keep the light from the hand above and from the spot it
// stands on. The body itself would put the flame into the dark.
for(const [y,r] of [[.205,.052],[.03,.052]]){const m=new T.Mesh(new T.CircleGeometry(r,20).rotateX(Math.PI/2).translate(0,y,0),lid());m.castShadow=true;lamp.add(m)}
const claim=game.lamps.claim('lantern',1),two=arms({scene,camera,renderer}),hold={on:false},limb=new T.Matrix4()
let clock=0
// Held out a little, so that one sees the glass, the flame and one's own hand,
// and never looks at the lid from above.
const at=V(),HELD=[.34,-.52,-.78]
function carry(dt){
 lamp.updateMatrixWorld(true)
 if(hold.on){
  camera.updateMatrixWorld();at.set(...HELD).applyMatrix4(camera.matrixWorld);lamp.position.copy(at);const yaw=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y;lamp.rotation.set(0,yaw+hold.turn,0);parts.bail.rotation.x=0;lamp.updateMatrixWorld(true)
  // The wire lies in the bend of the fingers, the back of the hand is up.
  const top=V(0,.2395+.1463,0).applyMatrix4(lamp.matrixWorld),Q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw+Math.PI/2+.12,-.12,'YXZ')),grip=V(.083,-.031,0).applyQuaternion(Q);limb.compose(top.sub(grip),Q,V(1,1,1))
  two.step(dt,{right:{m:limb,a:[...poses.fist,.62],key:'lantern'}})
 }else two.step(dt,null)
 lamp.visible=hold.shown;claim.power=hold.shown?hold.power*(1+.03*Math.sin(clock*13)*Math.sin(clock*7.3)):0
 V(.001,.137,0).toArray(tmp);claim.at.set(...tmp).applyMatrix4(lamp.matrixWorld)
 glow.userData.power.value=hold.shown?hold.power:0;flame.userData.clock.value=clock;parts.candle.material.emissiveIntensity=hold.shown?.10:0
}
const tmp=[0,0,0];hold.shown=false;hold.power=1;hold.turn=.3

// ── The picture ──
const target=new T.WebGLRenderTarget(1280,720,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1280,720),samples:4}),last=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const curved=new T.ShaderMaterial({uniforms:{frame:{value:target.texture},dep:{value:target.depthTexture},pixel:{value:new T.Vector2(1/1280,1/720)},plain:{value:0}},vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:finish})
last.add(new T.Mesh(new T.PlaneGeometry(2,2),curved));renderer.setPixelRatio(1);renderer.setSize(1280,720,false)
const draw=()=>{renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(last,ortho)}
function behind(){
 // What one sees through a hole between the stones: the sky or the slope from
 // inside, the lit room from outside.
 const h=game.daylight.hour(),u=house.shine.userData,room=game.daylight.rooms()[where.room],s=now.sun||sun(now.month,now.hour)
 u.outside.value.setRGB(...h.skyHue).multiplyScalar(h.sky*.24);u.inside.value.setRGB(0,0,0)
 if(room?.last){const E=room.at(claim.at,V(0,1,0));u.inside.value.setRGB(...E).multiplyScalar(.10);if(hold.shown){const k=claim.power*20/h.lux/3.4*.075;u.inside.value.r+=k;u.inside.value.g+=k*.54;u.inside.value.b+=k*.2}}
}
const where={room:1}
function step(dt,rest=true){clock+=dt;carry(dt);if(!rest)return;cat.tick(clock);part.tick(dt);behind()}
const settle=(s=3.5)=>{for(let i=0,n=round(s*60);i<n;i++)step(1/60)}
function look(from,to,fov=60){camera.position.set(...from);camera.lookAt(...to);if(camera.fov!==fov){camera.fov=fov}camera.updateProjectionMatrix();camera.updateMatrixWorld(true)}
function hour(month,h,paint=1){now.month=month;now.hour=h;L.read({hour:paint,season:1,snow:0,rain:false,flakes:false,fog:false});const s=sun(month,h);if(paint!==3){L.to.set(...s.dir);if(L.to.y<.02)L.to.y=.02}dome.userData.set(L,{hour:paint,season:1,snow:0});dome.position.copy(camera.position)}

// ── Reading back ──
// Brightness on the screen, 0 black to 100 white. A box is given in pixels from
// the top left, `leave` are boxes that do not count.
const px=new Uint8Array(1280*720*4)
function read(box=[0,0,1280,720],leave=[]){
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1280,720,gl.RGBA,gl.UNSIGNED_BYTE,px)
 let sum=0,n=0,rgb=[0,0,0];const all=new Uint32Array(256),[x0,y0,x1,y1]=box.map(round)
 for(let y=max(0,y0);y<min(720,y1);y++)for(let x=max(0,x0);x<min(1280,x1);x++){
  if(leave.some(b=>x>=b[0]&&x<b[2]&&y>=b[1]&&y<b[3]))continue
  const i=((719-y)*1280+x)*4,l=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];sum+=l;n++;all[round(l)]++;for(let j=0;j<3;j++)rgb[j]+=px[i+j]
 }
 const at=p=>{let c=0;for(let i=0;i<256;i++)if((c+=all[i])>=n*p)return +(i/2.55).toFixed(1)}
 let white=0,black=0;for(let i=230;i<256;i++)white+=all[i];for(let i=0;i<3;i++)black+=all[i]
 return {mean:+(sum/n/2.55).toFixed(2),low:at(.02),mid:at(.5),high:at(.98),top:at(.9995),over90:+(100*white/n).toFixed(3),under1:+(100*black/n).toFixed(2),rgb:rgb.map(v=>round(v/n)),box:box.map(round)}
}
// The smallest box on the screen round some places in the world.
const frame=(...pts)=>{const b=[1e9,1e9,-1e9,-1e9];for(const p of pts){const v=V(...p).project(camera),x=(v.x+1)*640,y=(1-v.y)*360;b[0]=min(b[0],x);b[1]=min(b[1],y);b[2]=max(b[2],x);b[3]=max(b[3],y)}return b}
const hole=(id,o=house.leaves[id]?.o||game.daylight.rooms().flatMap(r=>r.openings).find(o=>o.id===id))=>frame(...[-1,1].flatMap(a=>[-1,1].flatMap(b=>[o.in,o.out].map(p=>o.axis?[o.at+a*o.hu,o.y+b*o.hv,p]:[p,o.y+b*o.hv,o.at+a*o.hu]))))
const shot=()=>canvas.toDataURL('image/jpeg',.94)

// How much a material gives back: the picture before the curve, once as it is and
// once with an even grey of 18 percent in its place.
function grey(name){
 const o=scene.getObjectByName(name),was=o.material,flat=new T.MeshStandardMaterial({color:new T.Color(.18,.18,.18),roughness:1}),t=new T.WebGLRenderTarget(320,180,{type:T.FloatType}),sum=[[0,0,0],[0,0,0]],eye=light.dayEye.value,e=eye[0]
 const see=m=>{o.material=m;renderer.setRenderTarget(t);renderer.render(scene,camera);const a=new Float32Array(320*180*4);renderer.readRenderTargetPixels(t,0,0,320,180,a);return a}
 // Not so bright that anything of it is cut off.
 eye[0]=min(e,2);const a=see(was),b=see(flat),black=see(new T.MeshBasicMaterial({color:0}));eye[0]=e;o.material=was;renderer.setRenderTarget(null);t.dispose();let n=0
 for(let i=0;i<a.length;i+=4)if(abs(b[i]-black[i])>1e-6){n++;for(let j=0;j<3;j++){sum[0][j]+=a[i+j];sum[1][j]+=b[i+j]}}
 return {points:n,share:sum[0].map((v,j)=>+(.18*v/sum[1][j]).toFixed(3))}
}

// ── What it costs ──
const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
async function cost(n=40,each){
 const one=new Uint8Array(4),wall=[],card=[]
 for(let i=0;i<n;i++){
  each?.(i);const Q=timer&&gl.createQuery(),t0=performance.now();if(Q)gl.beginQuery(timer.TIME_ELAPSED_EXT,Q)
  draw();if(Q)gl.endQuery(timer.TIME_ELAPSED_EXT);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one);wall.push(performance.now()-t0)
  if(Q){for(let k=0;k<200&&!gl.getQueryParameter(Q,gl.QUERY_RESULT_AVAILABLE);k++)await new Promise(r=>setTimeout(r,1));if(gl.getQueryParameter(Q,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(timer.GPU_DISJOINT_EXT))card.push(gl.getQueryParameter(Q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(Q)}
 }
 const mid=a=>a.length?+[...a].sort((x,y)=>x-y)[a.length>>1].toFixed(3):null
 return {wall:mid(wall),card:mid(card),n:card.length}
}
// Draw one of the three shadows again: near, far, lamp.
const again=i=>{const l=[...scene.children.filter(o=>o.isDirectionalLight),game.scene.children.find(o=>o.isPointLight)][i];if(!l)return;l.shadow.needsUpdate=renderer.shadowMap.needsUpdate=true}
// Someone walks up and down with the lantern.
const stroll=(i,rest)=>{const t=i/60;camera.position.set(-5.3+1.2*Math.sin(t*1.1),.86+.02*Math.sin(t*9),-4.1+.3*Math.cos(t*.7));camera.rotation.set(-.2,1.2+.5*Math.sin(t*.8),0);step(1/60,rest)}
// The time of the tick itself, without drawing.
// The same walk five times, and of every step the shortest: other programs on
// the same computer stop this one for up to a third of a second.
function ticks(n=600){const a=Array(n).fill(1e9);for(let k=0;k<5;k++)for(let i=0;i<n;i++){stroll(i,false);const t=performance.now();part.tick(1/60);a[i]=Math.min(a[i],performance.now()-t)}a.sort((x,y)=>x-y);return {mean:+(a.reduce((s,v)=>s+v)/n).toFixed(3),mid:+a[n>>1].toFixed(3),worst:+a[n-1].toFixed(2)}}
// How many pictures each program really looks at, asked of the card.
function units(){
 const kinds={[gl.SAMPLER_2D]:'2D',[gl.SAMPLER_3D]:'3D',[gl.SAMPLER_CUBE]:'cube',[gl.SAMPLER_2D_SHADOW]:'2D'},out={}
 for(const p of renderer.info.programs){const list=[];let n=0;for(let i=0,e=gl.getProgramParameter(p.program,gl.ACTIVE_UNIFORMS);i<e;i++){const u=gl.getActiveUniform(p.program,i);if(kinds[u.type]){n+=u.size;list.push(u.name.replace('[0]','')+(u.size>1?' x'+u.size:''))}}out[p.name+' '+(p.cacheKey||'').slice(0,40)+' #'+p.id]=[n,list.join(', ')]}
 return {most:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),varyings:gl.getParameter(gl.MAX_VARYING_VECTORS),uniforms:gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS),programs:out}
}
// The same place without this light: one sun with one shadow and an even sky.
if(plain){without();for(const o of [...scene.children])if(o.isPointLight||o.isDirectionalLight&&o.color.getHex()===0)scene.remove(o)}
const api={candela:CANDELA,found,grey,T,V,game,part,scene,camera,renderer,gl,now,light,EYE,phone,house,mug,puss,lamp,claim,hold,where,step,settle,look,hour,draw,read,frame,hole,shot,cost,units,again,stroll,ticks,plain,ground,dome,parts,curved,rooms:game.daylight.rooms}
// Without one of its pictures a wall is darker than it should be, and nobody
// would see why. So the page is ready when all of them are there, and says
// which are not.
const missing=[],all=Object.assign(api,moments(api),{missing})
T.DefaultLoadingManager.onError=url=>missing.push(url)
T.DefaultLoadingManager.onLoad=()=>{window.dark=all}
