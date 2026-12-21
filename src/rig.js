import {notebook} from './notebook.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ground} from './world.js'
import {setup as restoration} from './restoration.js'
import {setup as kitchen} from './kitchen.js'
import {setup as upkeep} from './utilities.js'

const v=p=>p?.isVector3?p.clone():new T.Vector3(...p)
const clamp=x=>Math.max(0,Math.min(x,1))
let grain
function woodgrain(){
 if(!grain){
  const c=document.createElement('canvas');c.width=512;c.height=256
  const q=c.getContext('2d')
  q.fillStyle='#f4e8d2';q.fillRect(0,0,512,256)
  let seed=27431;const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<1550;i++){
    const y=roll()*256,x=roll()*916-444
    q.beginPath();q.moveTo(x,y)
    q.bezierCurveTo(x+116,y+roll()*7,x+227,y-6,x+439,y+3)
    q.strokeStyle=i%2?'#6b371226':'#fffad973';q.lineWidth=roll()+.3;q.stroke()
  }
  grain=new T.CanvasTexture(c);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.colorSpace=T.SRGBColorSpace;grain.anisotropy=4
 }
 return grain
}

export function rig(settings){
 const {game,kind,title,sound,finish,cancel}=settings
 const {scene,camera,renderer}=game
 const root=new T.Group();scene.add(root)
 const dispose=[],listeners=[],updates=[],tweens=new Set(),materials=new Set()
 let dead=false,step=null,count=0,gesture=null,elapsed=0,from,to,phase=0,nextStep=0
 const layer=document.createElement('div')
 layer.id='worksite'
 layer.innerHTML=`<div class="vignette"></div><header><small></small><h2></h2></header>
    <button type="button" aria-label="Leave work" class="leave">×</button>
    <svg class="line"><defs><marker id="tip" viewBox="0 0 8 10" refX="5" refY="5" markerWidth="5" markerHeight="6" orient="auto"><path d="M 0 0 L 8 5 L 0 10" fill="#ffe3a8"/></marker></defs><path marker-end="url(#tip)" d=""/></svg>
    <div class="contact"></div><div class="landing"></div>
    <footer><div class="instruction" aria-live="polite"></div><div class="track"><b></b></div></footer>`
 document.body.append(layer)
 const el=q=>layer.querySelector(q)
 const start=el('.contact'),end=el('.landing'),guide=el('svg.line>path'),progress=el('b')
 el('h2').textContent=title
 el('.leave').onclick=cancel
 const entered={p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov}
 let shot=null
 function frameCamera(t){
   if(!shot)return
   const x=matchMedia('(prefers-reduced-motion:reduce)').matches?1:clamp((t-shot.when)/shot.duration),f=x*x*(3-2*x)
   camera.position.lerpVectors(shot.from.p,shot.pose,f)
   camera.quaternion.slerpQuaternions(shot.from.q,shot.rot,f)
   const lens=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(shot.fov)*.5)*Math.max(1,Math.min(2.7,1.47/camera.aspect))))
   camera.fov=shot.from.f+(Math.min(lens,110)-shot.from.f)*f
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function view(eye,aim,fov=48,parent=root,seconds){
   const pose=parent.localToWorld(v(eye)),target=parent.localToWorld(v(aim))
   const mock=camera.clone();mock.position.copy(pose);mock.lookAt(target)
   const distance=camera.position.distanceTo(pose)
   const old=shot?{p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov}:entered
   const duration=seconds||((distance<2&&distance>.03)?.315:.001)
   shot={pose,rot:mock.quaternion.clone(),fov,when:elapsed,duration,from:old}
   frameCamera(elapsed+.00085)
 }
 function projected(pt){
   const p=(step.parent||root).localToWorld(v(typeof pt==='function'?pt():pt)).project(camera)
   const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2
   return {x:T.MathUtils.clamp(x,26,innerWidth-26),y:T.MathUtils.clamp(y,40,innerHeight-67),raw:[Math.round(x),Math.round(y)],z:p.z}
 }
 function anchors(){
   if(!step)return
   from=projected(step.from);to=step.to?projected(step.to):null
   if(to&&Math.hypot(to.x-from.x,to.y-from.y)<42){
     const delta=from.x<innerWidth*.65?90:-90
     to={...to,x:from.x+delta,y:from.y}
   }
 }
 function locate(){
   start.hidden=!step;end.hidden=!step?.to;guide.style.display=step?.to?'':'none'
   if(!step)return
   if(!gesture)anchors()
   const at=(o,p)=>o.style.transform='translate(-50%, -50%) translate('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px)'
   at(start,from)
   if(to){
    at(end,to)
    const dx=to.x-from.x,dy=to.y-from.y,s=Math.min(.36,19/Math.hypot(dx,dy))
    guide.setAttribute('d','M '+(from.x+s*dx)+' '+(from.y+s*dy)+' L '+(to.x-s*dx)+' '+(to.y-s*dy))
   }
 }
 function mat(color,opts={}){const m=new T.MeshStandardMaterial({color,roughness:.78,...opts});materials.add(m);return m}
 function mesh(g,m,pos=[0,0,0],parent=root){
   const o=new T.Mesh(g,typeof m==='number'?mat(m):m);o.position.copy(v(pos));parent.add(o);o.castShadow=o.receiveShadow=!o.material.transparent;return o
 }
 const r={...settings,layer,game,scene,camera,root,ground,view,mesh,mat,
   wood(color=0xb47d46){return mat(color,{map:woodgrain(),bumpMap:grain,bumpScale:.008})},
   metal(color=0x98958c){return mat(color,{metalness:.45,roughness:.43})},
   group(pos=[0,0,0],parent=root){const o=new T.Group();o.position.copy(v(pos));parent.add(o);return o},
   box(m,pos,size,round=.008,parent=root){return mesh(round?new RoundedBoxGeometry(...size,1,round):new T.BoxGeometry(...size),m,pos,parent)},
   sphere(m,pos,size,parent=root){const o=mesh(new T.SphereGeometry(1,18,11),m,pos,parent);o.scale.copy(v(size));return o},
   rod(m,a,b,ra,rb=ra,parent=root,n=12){
     const A=v(a),B=v(b),o=mesh(new T.CylinderGeometry(rb,ra,A.distanceTo(B),n),m,A.clone().lerp(B,.5),parent)
     o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o
   },
   light(pos,p=1.1,d=3,parent=root){
     const l=new T.PointLight(0xffdda8,p,d);l.position.copy(v(pos));parent.add(l);r.cleanup(()=>l.removeFromParent());return l
   },
   cleanup(fn){dispose.push(fn)},
   update(fn){updates.push(fn)},
   hide(o){if(!o)return;const was=o.visible;o.visible=false;dispose.push(()=>o.visible=was)},
   tween(seconds,move,done){tweens.add({when:elapsed,seconds:Math.max(.001,seconds),move,done})},
   hint(t){el('.instruction').textContent=t},
   step(s){
     if(dead)return
     count++;gesture=null;phase=0;step={mode:s.to?'drag':'tap',...s};nextStep=elapsed
     el('small').textContent=(settings.detail?.split('·')[0]?.trim()||'CASA D’ALPE')+'   /   '+String(count).padStart(2,'0')+(r.total?' OF '+r.total:'')
     layer.dataset.mode=step.mode;layer.dataset.step=count;layer.classList.remove('held')
     progress.style.width='0%';r.hint(step.hint);step.move?.(0);anchors();locate()
   },
   finish(...args){if(!dead)finish(...args)}
 }
 function set(p){
   const s=step;if(!s)return
   phase=clamp(p);s.move?.(phase)
   progress.style.width=(phase*100)+'%'
   if(phase<.99999||s!==step)return
   if(s.fx)sound(s.fx,.86)
   step=null;gesture=null;layer.classList.remove('held');locate()
   if(s.done)s.done();else r.finish()
 }
 function listen(on,name,fn){on.addEventListener(name,fn);listeners.push(()=>on.removeEventListener(name,fn))}
 function stop(){gesture=null;layer.classList.remove('held')}
 function down(e){
   if(!step||gesture||e.target.closest('button'))return
   const x=e.clientX,y=e.clientY
   const dist=Math.hypot(x-from.x,y-from.y)
   let comfort=Math.max(44,(step.radius||74)*Math.min(1.4,innerHeight/720))
   if(step.mode==='turn')comfort=Math.max(comfort,Math.min(innerWidth,innerHeight)*.35)
   if(dist>comfort){start.animate([{boxShadow:'0 0 0 16px #ffedbfab'},{boxShadow:'0 0 0 1px #fff2'}],{duration:470});return}
   layer.setPointerCapture(e.pointerId)
   gesture={id:e.pointerId,x,y,lastX:x,lastY:y,prev:Math.atan2(y-from.y,x-from.x),p:phase}
   layer.classList.add('held')
   if(step.mode==='tap')set(1)
 }
 function move(e){
   const g=gesture
   if(!step||!g||g.id!==e.pointerId)return
   const x=e.clientX,y=e.clientY
   let p=phase
   if(step.mode==='turn'){
     const angle=Math.atan2(y-from.y,x-from.x),diff=angle-g.prev
     if(Math.hypot(x-from.x,y-from.y)>11)p+=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))/(Math.PI*2*(step.turns||1))
     g.prev=angle
   }else if(to){
     const a=to.x-from.x,b=to.y-from.y,l=a*a+b*b
     if(step.mode==='scrub'){
       p+=Math.abs((x-g.lastX)*a+(y-g.lastY)*b)/(l*(step.passes||3))
     }else p=Math.max(0,g.p+((x-g.x)*a+(y-g.y)*b)/l)
   }
   g.lastX=x;g.lastY=y
   if(p!==phase)set(p>.961?1:p)
 }
 function up(e){
   if(gesture?.id!==e.pointerId)return
   move(e);if(step?.mode==='drag'&&phase>.69)set(1);stop()
 }
 listen(layer,'pointerdown',down);listen(layer,'pointermove',move);listen(layer,'pointerup',up);listen(layer,'pointercancel',stop)
 listen(window,'blur',stop)
 listen(window,'keydown',e=>{
   if(!step||!['KeyE','Space','Enter'].includes(e.code)||e.repeat||gesture||e.target.tagName==='BUTTON')return
   e.preventDefault();layer.classList.add('held');gesture={key:e.code}
   if(step.mode==='tap')set(1)
 })
 listen(window,'keyup',e=>{if(e.code===gesture?.key)stop()})
 function tick(dt){
   if(dead)return
   elapsed+=dt
   for(const fn of updates)fn(elapsed,dt)
   for(const item of [...tweens]){
     const u=clamp((elapsed-item.when)/item.seconds)
     item.move?.(u)
     if(u>=1){tweens.delete(item);item.done?.()}
     if(dead)return
   }
   if(step&&gesture&&(gesture.key||step.mode==='hold'))set(phase+dt/(step.seconds||.86))
   if(dead)return
   frameCamera(elapsed);locate()
   if((gesture||tweens.size||elapsed<.35)&&elapsed-nextStep>.053){renderer.shadowMap.needsUpdate=true;nextStep=elapsed}
 }
 function close(){
   if(dead)return
   dead=true
   for(const fn of listeners)fn()
   for(const fn of dispose.reverse())fn()
   root.traverse(o=>{
     if(o.userData.borrowed)return
     o.geometry?.dispose()
     if(o.material)for(const m of [o.material].flat())materials.add(m)
   })
   for(const m of materials)m.dispose()
   root.removeFromParent();layer.remove();renderer.shadowMap.needsUpdate=true
 }
 try{
   const setup=kind==='sketch'?notebook:['beam','home','wall','roof','gutter'].includes(kind)?restoration:['coffee','cook'].includes(kind)?kitchen:upkeep
   setup(r);tick(.001);renderer.shadowMap.needsUpdate=true
 }catch(e){close();throw e}
 return {tick,close,report:()=>({id:r.id,kind,step:count,total:r.total,mode:step?.mode,hint:step?.hint,from,to,phase,turns:step?.turns,passes:step?.passes,ready:!!step&&!dead})}
}

