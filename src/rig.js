import {treenail} from './treenail.js'
import {homesteading} from './homesteading.js'
import {footing} from './footings.js'
import {drawWater} from './barrel.js'
import {share} from './table.js'
import {cover} from './canopy.js'
import {maquette} from './maquette.js'
import {melt} from './melt.js'
import {bake} from './bread.js'
import {salvage} from './salvage.js'
import {wipe} from './pane.js'
import {preserve} from './conserva.js'
import {basinWork} from './basin.js'
import {petCat} from './micio.js'
import {buildBed} from './bedwork.js'
import {outside} from './orto.js'
import {friction} from './sound.js'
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

// Compile the tool surfaces under the same lighting, fog and render
// target as the game while the loading screen still covers the canvas.
// Retain the three programs when the last working tool is put away.
export function prepareTools(scene){
 const t=woodgrain()
 const geometry=new T.BoxGeometry(.1,.1,.1)
 const fixtures=new T.Group()
 for(const settings of [{},{map:t,bumpMap:t,bumpScale:.008},{map:t}]){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial(settings))
  m.frustumCulled=false;m.receiveShadow=true
  m.position.set(0,-47,0)
  fixtures.add(m)
 }
 scene.add(fixtures)
 return ()=>{fixtures.removeFromParent();geometry.dispose()}
}

import {handLens} from './handLens.js'
export function rig(settings){
 const {game,kind,title,sound,finish,cancel}=settings
 const {scene,camera,renderer,workLights}=game
 let lightCount=0
 const touch=friction(kind)
 const root=new T.Group();scene.add(root)
 const dispose=[],listeners=[],updates=[],poses=[],tweens=new Set(),materials=new Set()
 let dead=false,step=null,count=0,gesture=null,elapsed=0,from,to,phase=0,nextStep=0
 let glide=null,lens=null
 const layer=document.createElement('div')
 layer.id='worksite'
 layer.setAttribute('role','group')
 layer.classList.toggle('freehand',!!settings.state.freehand)
 layer.innerHTML=`<div class="vignette"></div><header><small></small><h2></h2></header>
    <button type="button" aria-label="Leave work" class="leave">×</button>
    <svg class="line"><defs><marker id="tip" viewBox="0 0 8 10" refX="5" refY="5" markerWidth="5" markerHeight="6" orient="auto"><path d="M 0 0 L 8 5 L 0 10" fill="#ffe3a8"/></marker></defs><path marker-end="url(#tip)" d=""/></svg>
    <div class="contact"></div><div class="landing"></div>
    <footer><div class="instruction" aria-live="polite"></div><div class="track"><b></b></div></footer>`
 document.body.append(layer)
 const el=q=>layer.querySelector(q)
 const start=el('.contact'),end=el('.landing'),guide=el('svg.line>path'),progress=el('b')
 el('h2').textContent=title
 el('.leave').title='Leave work (Esc)'
 el('.leave').onclick=cancel
 if(kind==='roof'){
   const toggle=document.createElement('button')
   toggle.className='switchTool glass';toggle.type='button'
   const guided=!settings.state.freehand&&!settings.state.rack
   toggle.innerHTML='<kbd>B</kbd>'+(settings.state.rack?'By hand':'Use batten')
   const swap=()=>{if(!gesture&&step&&!dead)settings.switchTool()}
   if(guided){
    toggle.classList.add('battenTip')
    toggle.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 36 22" style="width:34px;color:#f6d198"><path fill="currentColor" fill-opacity=".22" d="M2 15 4 5l8-1-1 11zm11 0 1-11 8 1 1 10zm12 0L24 4l8 1 2 10z"/><path stroke-width="3" d="M2 18h32"/></svg>')
    toggle.title='Carry two or three stones together'
   }
   toggle.onclick=swap;layer.append(toggle)
   listen(window,'keydown',e=>{if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyB')swap()})
 }
 const entered={p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov}
 let shot=null
 function frameCamera(t){
   if(!shot)return
   const x=shot.duration<=.001||matchMedia('(prefers-reduced-motion:reduce)').matches?1:clamp((t-shot.when)/shot.duration),f=x*x*(3-2*x)
   camera.position.lerpVectors(shot.from.p,shot.pose,f)
   camera.quaternion.slerpQuaternions(shot.from.q,shot.rot,f)
   const lens=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(shot.fov)*.5)*Math.max(1,Math.min(settings.id==='clear'?3.26:2.7,1.47/camera.aspect))))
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
 const gripMarks=[]
 function refreshGrips(){
   for(const o of gripMarks)o.remove()
   gripMarks.length=0
   if(!step.grips)return
   const count=step.choices().length
   for(let i=1;i<count;i++){
     const o=document.createElement('i')
     o.className=step.equalGrips?'contact':'gripMark'
     layer.append(o)
     gripMarks.push(o)
   }
 }
 function locate(){
   start.hidden=!step;end.hidden=!step?.to;guide.style.display=step?.to?'':'none'
   if(kind==='gutter')layer.classList.toggle('lowGrip',!!step&&step.mode==='scrub'&&to?.y>innerHeight*.77)
   if(!step){gripMarks.forEach(o=>o.hidden=true);return}
   if(!gesture)anchors()
   const at=(o,p)=>o.style.transform='translate(-50%, -50%) translate('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px)'
   at(start,from)
   for(const [i,o] of gripMarks.entries()){
    const pt=step.choices?.().filter((q,k)=>k!==(step.choiceIndex??0))[i]
    o.hidden=!!gesture||!pt
    if(pt)at(o,projected(pt.from))
   }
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
 let details=false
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
     const l=workLights[lightCount++]
     l.position.copy(v(pos));l.intensity=p;l.distance=d
     parent.add(l)
     r.cleanup(()=>{l.intensity=0;scene.add(l)})
     return l
   },
   cleanup(fn){dispose.push(fn)},
   update(fn){updates.push(fn)},
   afterPose(fn){poses.push(fn)},
   battenReady(){
     const toggle=el('.switchTool')
     toggle.innerHTML='<kbd>B</kbd>By hand'
     toggle.title='Lay single slates'
     toggle.classList.remove('battenTip')
     r.hide(game.props.scaffold)
     r.hide(scene.getObjectByName('Side scaffold '+settings.id[0]))
   },
   // Out of sight, not gone. What stands on it stays where it is.
   hide(o){if(!o)return;const was=o.visible,off=o.userData.offstage;o.visible=false;o.userData.offstage=off||was;dispose.push(()=>{o.visible=was;o.userData.offstage=off})},
   tween(seconds,move,done){tweens.add({when:elapsed,seconds:Math.max(.001,seconds),move,done})},
   hint(t){
     const box=el('.instruction')
     const held=step?.mode==='hold'
     const label=step?.cue&&step.hint===t?step.cue:t
     const full=held&&label&&!label.startsWith('Hold')?'Hold to '+label[0].toLowerCase()+label.slice(1):label
     if(box.textContent!==full||box.childElementCount)box.textContent=full
     layer.classList.toggle('noCue',!full)
     if(step?.brief&&step.hint===t){
       const help=document.createElement('button')
       help.className='moreHint'
       help.type='button'
       help.textContent=details?full:step.brief
       help.title=full
       help.setAttribute('aria-label',full)
       help.setAttribute('aria-expanded',String(details))
       help.onclick=()=>{details=!details;r.hint(t)}
       box.replaceChildren(help)
     }
   },
   step(s){
     if(dead)return
     count++;gesture=null;phase=clamp(s.initialPhase??0);step={mode:s.to?'drag':'tap',...s};nextStep=elapsed
     if(!step.rowKey||glide?.row!==step.rowKey)glide=null
     layer.classList.remove('magnetic','tugging')
     layer.classList.toggle('slate',!!step.rowKey)
     layer.classList.toggle('gliding',!!glide)
     r.refreshCount=()=>{
       const tally=el('small'),n=count+(r.offset||0),total=(r.total||0)+(r.offset||0)
       // Keep the useful roof tally. Other tasks have no quota on screen.
       tally.textContent=r.slateCount?r.slateCount():''
       layer.setAttribute('aria-label',title+(total?', step '+n+' of '+total:''))
     }
     r.refreshCount()
     refreshGrips()
     guide.getAnimations().forEach(a=>a.cancel())
     if(step.to&&!settings.state.freehand&&!(kind==='gather'&&!r.state.activity.gather))guide.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:1830})
     layer.dataset.mode=step.mode;layer.dataset.step=count;layer.classList.remove('held')
     progress.style.width=(phase*100)+'%';r.hint(glide?'Glide to the next slate':step.hint);step.move?.(phase);anchors();locate()
   },
   canBrowse:()=>!!step&&!gesture&&!dead,
   regrip(q){
     if(!step||gesture)return
     step.from=q.from;step.to=q.to;step.choiceIndex=0
     phase=0;progress.style.width='0%'
     refreshGrips()
     anchors();locate()
   },
   linger(label,destination){
    const button=document.createElement('button')
    button.className='returnWalk'
    button.textContent='Done'
    button.onclick=()=>r.finish()
    el('footer').append(button)
    if(destination){
     const more=document.createElement('button')
     more.className='returnWalk nextWalk'
     more.textContent=label
     more.onclick=()=>r.visit(destination)
     el('footer').append(more)
    }
    listen(window,'keydown',e=>{if(!e.repeat&&e.target.tagName!=='BUTTON'&&['Space','Enter','KeyE'].includes(e.code)){e.preventDefault();r.finish()}})
   },
   finish(...args){if(!dead)finish(...args)}
 }
 function set(p,delta){
   const s=step;if(!s)return
   if((s.mode==='place'||s.mode==='drag'||s.mode==='scrub'||s.mode==='turn')&&kind!=='coffee'&&(kind!=='cook'||/knife|dough|spatula|stir|grind|swirl/i.test(s.hint))){
    const x=to?from.x+(to.x-from.x)*p:from.x
    touch.slide(s.contactHint?.()||s.hint,Math.abs(phase-p),x/innerWidth*2-1,gesture?.pressure||.5,s.surface||kind)
   }
   phase=clamp(p);s.move?.(phase,delta)
   progress.style.width=(phase*100)+'%'
   if(phase<.99999||s!==step)return
   touch.stop()
   if(s.fx)sound(s.fx,.86,{hint:s.hint,kind,pan:((to||from)?.x/innerWidth-.5||0)*.94})
   step=null;gesture=null;layer.classList.remove('held','magnetic','tugging');locate()
   if(s.done)s.done();else r.finish()
 }
 function listen(on,name,fn){on.addEventListener(name,fn);listeners.push(()=>on.removeEventListener(name,fn))}
 function stop(){
   touch.stop()
   if(step?.mode==='pour')step.pause?.()
   if(glide&&!gesture&&step)r.hint(step.hint)
   glide=null
   layer.classList.remove('gliding','magnetic','tugging')
   if(gesture&&step?.mode==='place'){
    guide.getAnimations().forEach(a=>a.cancel())
    phase=0;progress.style.width='0%';step.move?.(0)
    if(r.slateCount){
     sound('brush',.19)
     const load=step.surface==='batten'?'the grip':'the stone'
     r.hint(r.state.freehand?'Still loose · drag '+load+' until the slate seats':
       'Drag '+load+' into the far ring until it clicks')
    }else r.hint(step.hint)
    renderer.shadowMap.needsUpdate=true
   }
   gesture=null;layer.classList.remove('held')
 }
 function focusGrip(choice,index){
   step.choiceIndex=index
   step.choose(choice)
   step.from=choice.from
   step.to=choice.to
   anchors();locate()
 }
 function down(e){
   if(!step||gesture||e.target.closest('button')||e.button>0||glide&&glide.id!==e.pointerId)return
   const x=e.clientX,y=e.clientY
   if(step.choices){
    const distance=p=>Math.hypot(x-p.x,y-p.y)
    const closest=step.choices().map(q=>[q,distance(projected(q.from))]).sort((a,b)=>a[1]-b[1])[0]
    if(closest&&closest[1]<Math.max(60,innerHeight*.166)){
     focusGrip(closest[0],step.choices().indexOf(closest[0]))
     r.hint(closest[0].label)
    }
   }
   const dist=Math.hypot(x-from.x,y-from.y)
   let comfort=Math.max(44,(step.radius||74)*Math.min(1.4,innerHeight/720))
   if(settings.mix)comfort=Math.max(comfort,innerHeight*.16)
   if(step.mode==='place')comfort=Math.max(comfort,innerHeight*.166)
   if(step.mode==='turn')comfort=Math.max(comfort,Math.min(innerWidth,innerHeight)*.35)
   if(dist>comfort){guide.getAnimations().forEach(a=>a.cancel());start.animate([{boxShadow:'0 0 0 16px #ffedbfab'},{boxShadow:'0 0 0 1px #fff2'}],{duration:470});return}
   layer.setPointerCapture(e.pointerId)
   if(step.rowKey)glide={id:e.pointerId,row:step.rowKey,x,y}
   gesture={id:e.pointerId,x,y,lastX:x,lastY:y,prev:Math.atan2(y-from.y,x-from.x),p:phase}
   if(step.mode==='pour')gesture.autoAt=elapsed+.35
   if(step.rowKey){
     sound('schistLift',.53,{pan:x/innerWidth*2-1})
     step.mark()
     const where=r.state.freehand?'Seat the slate against its neighbours':'Set it in its chalk outline'
     r.hint(where+(e.pointerType==='touch'?'':' · Wheel to turn'))
   }
   layer.classList.add('held')
   if(step.mode==='tap')set(1)
 }
 function move(e){
   // Preview the seat under the pointer without lifting or committing a stone.
   if(step?.rowKey&&!gesture&&!glide&&!e.buttons&&e.pointerType==='mouse'&&!r.state.freehand){
     const choices=step.choices()
     let index=-1,nearest=Math.max(30,Math.min(76,innerHeight*.095))
     for(const [i,q] of choices.entries()){
       const p=projected(q.from),distance=Math.hypot(e.clientX-p.x,e.clientY-p.y)
       if(distance<nearest){index=i;nearest=distance}
     }
     if(index>=0&&index!==(step.choiceIndex??0)){
       focusGrip(choices[index],index)
       step.mark(true)
     }
     return
   }
   // Transfer the same press only after crossing a new physical grip on
   // the current trestle. Never carry it across a change of view or tool.
   if(!gesture&&glide?.id===e.pointerId&&step?.rowKey===glide.row){
    if(!(e.buttons&1)){stop();return}
    const radius=Math.max(26,Math.min(58,innerHeight*.075))
    const dx=e.clientX-glide.x,dy=e.clientY-glide.y,len=dx*dx+dy*dy
    let first=Infinity
    for(const c of step.choices()){
      const p=projected(c.from)
      const t=clamp(((p.x-glide.x)*dx+(p.y-glide.y)*dy)/(len||1))
      if(Math.hypot(glide.x+t*dx-p.x,glide.y+t*dy-p.y)<=radius)first=Math.min(first,t)
    }
    if(first===Infinity){glide.x=e.clientX;glide.y=e.clientY;return}
    down({clientX:glide.x+first*dx,clientY:glide.y+first*dy,button:0,pointerId:e.pointerId,pointerType:e.pointerType,target:layer})
    if(gesture&&first<1)move(e)
    return
   }
   const g=gesture
   if(!step||!g||g.id!==e.pointerId)return
   const x=e.clientX,y=e.clientY
   if(glide){glide.x=x;glide.y=y}
   g.pressure=e.pressure||.5
   let p=phase
   if(step.mode==='place'){
     // Lift the grip into the camera plane at its current depth. Free motion
     // follows both axes, even when moving away from the intended seat.
     const dx=to.x-from.x,dy=to.y-from.y,span=Math.hypot(dx,dy)
     const travel=Math.hypot(x-g.x,y-g.y)
     // Preserve the initial grip. Blend out its offset so an off-centre
     // pickup can still be aimed with the pointer itself.
     const grip=1-clamp(travel/Math.max(24,span*.55))
     let u=x+(from.x-g.x)*grip,w=y+(from.y-g.y)*grip
     const side=step.sideways?.()&&Math.abs(x-g.x)>Math.max(12,1.65*Math.abs(y-g.y))
     if(step.tug&&(side||g.y-y>12&&g.y-y>Math.abs(x-g.x)*.7)){
       const length=side?Math.abs(x-g.x):g.y-y
       const amount=clamp((length-12)/Math.max(29,Math.min(72,innerHeight*.092,innerWidth*.113)))
       step.tug(amount,side?Math.sign(x-g.x):0)
       layer.classList.add('tugging')
       layer.classList.remove('magnetic')
       progress.style.width=amount*100+'%'
       g.lastX=x;g.lastY=y;g.distance=Infinity
       if(amount===1)set(1)
       return
     }
     if(step.tug)layer.classList.remove('tugging')
     const dist=Math.hypot(to.x-u,to.y-w)
     const snap=Math.min(span*.27,Math.max(21,Math.min(43,innerHeight*.053)))
     const reach=Math.min(span*.48,snap*2.15)
     const pull=T.MathUtils.smoothstep(reach-dist,0,reach-snap)
     layer.classList.toggle('magnetic',pull>.03)
     if(dist<snap&&travel>Math.min(14,span*.19)){set(1);return}
     u+=(to.x-u)*pull*.8;w+=(to.y-w)*pull*.8
     const t=clamp(((u-from.x)*dx+(w-from.y)*dy)/(span*span))
     const at=v(step.from).lerp(v(step.to),t)
     const parent=step.parent||root
     const clip=parent.localToWorld(at.clone()).project(camera)
     const world=new T.Vector3(2*u/innerWidth-1,1-2*w/innerHeight,clip.z).unproject(camera)
     const delta=parent.worldToLocal(world).sub(at)
     g.lastX=x;g.lastY=y;g.distance=dist
     set(Math.min(.958,t),delta);return
   }
   if(step.mode==='turn'){
     const angle=Math.atan2(y-from.y,x-from.x),diff=angle-g.prev
     if(Math.hypot(x-from.x,y-from.y)>11)p+=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))/(Math.PI*2*(step.turns||1))
     g.prev=angle
   }else if(to){
     const a=to.x-from.x,b=to.y-from.y,l=a*a+b*b
     if(step.mode==='pour'){
       // Once lifted, the hand alone controls the angle. Regrip without
       // rewinding poured water. A steady hold is the accessible alternative.
       const motion=((x-g.x)*a+(y-g.y)*b)/l
       if(Math.hypot(x-g.x,y-g.y)>6)g.autoAt=Infinity
       p=Math.max(phase,g.p+motion*(1-g.p))
     }else if(step.mode==='scrub'){
       p+=Math.abs((x-g.lastX)*a+(y-g.lastY)*b)/(l*(step.passes||3))
     }else p=Math.max(0,g.p+((x-g.x)*a+(y-g.y)*b)/l*(step.resumeDrag?1-g.p:1))
   }
   g.lastX=x;g.lastY=y
   if(p!==phase)set(p>.961?1:p)
 }
 function up(e){
   if(glide?.id===e.pointerId&&!gesture){stop();return}
   if(gesture?.id!==e.pointerId)return
   move(e)
   if(step?.mode==='place'&&gesture?.distance<Math.min(56,.29*Math.hypot(to.x-from.x,to.y-from.y)))set(1)
   if(step?.mode==='drag'&&phase>(step.releaseAt??.69))set(1)
   stop()
 }
 listen(layer,'pointerdown',down);listen(layer,'pointermove',move);listen(layer,'pointerup',up);listen(layer,'pointercancel',stop)
 listen(layer,'lostpointercapture',e=>{if(gesture?.id===e.pointerId||glide?.id===e.pointerId)stop()})
 listen(layer,'wheel',e=>{
   if(!step?.turnInHand||!gesture||gesture.key||e.ctrlKey||!e.deltaY)return
   e.preventDefault()
   step.turnInHand(Math.sign(e.deltaY))
   move({clientX:gesture.lastX,clientY:gesture.lastY,pointerId:gesture.id,pressure:gesture.pressure})
   renderer.shadowMap.needsUpdate=true
 })
 listen(window,'blur',stop)
 listen(window,'keydown',e=>{
   if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
    settings.state.freehand=layer.classList.toggle('freehand')
    settings.save()
    return
   }
   if(step?.equalGrips&&!gesture&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&['ArrowLeft','ArrowRight'].includes(e.code)){
     e.preventDefault()
     const choices=step.choices()
     const index=e.code==='ArrowLeft'?0:1
     focusGrip(choices[index],index)
     r.hint(choices[index].label+' · Enter to choose')
     return
   }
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
   if(step&&gesture&&(gesture.key||step.mode==='hold'||step.mode==='pour'&&elapsed>gesture.autoAt))set(phase+dt/(step.seconds||.86))
   if(dead)return
   frameCamera(elapsed)
   for(const pose of poses)pose(dt,!!gesture||!step,phase)
   lens?.(dt);locate()
   if((gesture||tweens.size||elapsed<.35)&&elapsed-nextStep>.053){renderer.shadowMap.needsUpdate=true;nextStep=elapsed}
 }
 function close(){
   if(dead)return
   dead=true;touch.stop()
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
   if(kind==='pane'||kind==='meadow'){
    layer.classList.add(kind)
    el('small').textContent=settings.detail
   }
   if(['beam','roof','gutter'].includes(kind)){
    game.props.roofInUse=settings.id[0];game.shelter.sync()
    r.cleanup(()=>{delete game.props.roofInUse;game.shelter.sync()})
   }
   const setup=({settle:homesteading,footing,treenail,conserve:preserve,cat:petCat,basin:basinWork,bedwork:buildBed,draw:drawWater,bread:bake,share,tarp:cover,melt,salvage,model:maquette})[kind]??(kind==='pane'?wipe:kind==='meadow'?game.blooms.paint:kind==='garden'||kind==='tripod'||kind==='bowl'?outside:kind==='sketch'?notebook:['beam','home','wall','roof','gutter'].includes(kind)?restoration:['coffee','cook'].includes(kind)?kitchen:upkeep)
   if(kind==='wall'||kind==='gutter'||kind==='home'&&settings.level>=6||kind==='roof'&&r.state.rack){
    if(settings.id[0]==='A')r.hide(game.props.scaffold)
    r.hide(scene.getObjectByName('Side scaffold '+settings.id[0]))
   }
   // The picnic table is shared by all three visitors and the kitchen.
   // Give them room to step away for the board, then restore the visit
   // on cancellation, completion or switching tools.
   if(['coffee','cook','sketch','model','bread'].includes(kind)){
    game.props.tableInUse=true
    r.cleanup(()=>{game.props.tableInUse=false})
   }
   if(kind==='settle')game.arrival.hide(r)
   setup(r)
   if(kind==='gather'||r.inspectBed)lens=handLens(r,()=>gesture||tweens.size?null:r.berryReport?.().from||(r.lensHeight&&step?projected(v(step.from).add(new T.Vector3(0,r.lensHeight,0))):from))
   if(r.berryReport)layer.classList.add("berrySweep");tick(.001);renderer.shadowMap.needsUpdate=true
 }catch(e){close();throw e}
 return {tick,close,kind,interior:kind==='treenail'?'B':settings.indoor?'A':kind==='home'&&settings.level<6?r.id[0]:null,report:()=>({id:r.id,kind,step:count,total:r.total,grips:r.grips?.filter(g=>g.active),mode:step?.mode,hint:step?.hint,choices:step?.choices?.().map(s=>({from:projected(s.from),to:s.to?projected(s.to):null,label:s.label})),from,to,phase,plated:!!r.mealReady,settled:!shot||elapsed>=shot.when+shot.duration,turns:step?.turns,passes:step?.passes,ready:!!step&&!dead,...r.detailStatus?.(),...r.berryReport?.()})}
}
