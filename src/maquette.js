import * as T from 'three'
import {kinds,labels,homes,sum} from './life.js'

// A real miniature of the two construction meshes. The miniature owns its
// draw ranges. The mountain, its collisions and the player's save stay intact.
export function maquette(r){
 const {state,layer}=r
 r.hide(r.scene.getObjectByName('Old notebook'))
 layer.classList.add('modelStudy')
 const {PI,sin,cos}=Math,limit=T.MathUtils.clamp
 const small=layer.querySelector('small'),heading=layer.querySelector('h2')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 r.root.position.set(5,.883,6.005)
 const turntable=r.group()
 const rim=r.wood(0x754131),brass=r.metal(0xcf9c52),felt=r.mat(0x505736)
 function disk(m,y,r1,r2,h,count=84){
   return r.mesh(new T.CylinderGeometry(r1,r2,h,count),m,[0,y,0],turntable)
 }
 disk(rim,.018,.442,.424,.036)
 disk(brass,.026,.443,.444,.003)
 disk(r.wood(0xb98448),.043,.421,.442,.016)
 disk(felt,.051,.414,.415,.009)
 const collar=r.mesh(new T.TorusGeometry(.416,.0015,7,112),brass,[0,.054,0],turntable)
 collar.rotation.x=PI/2
 // Little layers of hand-torn, dyed paper, warm grit and broken paving.
 let seed=30801
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const facets=[]
 function chip(x,y,z,w,h,d,tint,a=0){
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,a,0)),new T.Vector3(w,h,d))
  facets.push([m,new T.Color(tint).multiplyScalar(.75+rng()*.4)])
 }
 for(let j=0;j<1300;j++){
   const a=rng()*2*PI,d=Math.sqrt(rng())*.397,x=d*sin(a),z=d*cos(a)
   if(Math.abs(x)<.257&&Math.abs(z)<.179)continue
   if(z>.17&&Math.abs(x)<.046)continue
   const w=.004+rng()*.016
   chip(x,.055,z,w,.003+rng()*.007,w*.7,[0x9e9b58,0x6a733a,0x82744b,0xb29a5e,0x7e8a44][j%5],a)
 }
 for(let j=0;j<8;j++)chip(.008*sin(j*1.1),.056,.19+j*.027,.034,.005,.015,0xb9a188,rng()*.5)
 for(const [x,z,h] of [[-.309,-.082,.23],[-.315,-.014,.175],[.306,-.15,.197],[.346,-.099,.13],[.29,.16,.105],[-.297,.129,.096]]){
  chip(x,.055+h*.28,z,.005,h*.35,.005,0x865331)
  for(let i=0;i<8;i++){
   const w=h*(.21-i*.018)
   chip(x,.055+h*(.38+i*.077),z,w,h*.122,w,i<4?0x314733:0x64713c,i*2)
  }
 }
 const garden=new T.InstancedMesh(new T.DodecahedronGeometry(1),r.mat(0xffffff),facets.length)
 facets.forEach(([m,c],i)=>{garden.setMatrixAt(i,m);garden.setColorAt(i,c)})
 garden.castShadow=garden.receiveShadow=true;turntable.add(garden);r.cleanup(()=>garden.dispose())
 r.light([-.49,.72,.52],.71,1.48)
 const models={}
 function build(id){
  const source=r.scene.getObjectByName('Baita '+id)
  const mini=r.group([0,.056,0],turntable)
  mini.scale.setScalar(.072)
  const tracks=[]
  for(const o of source.children){
    if(!o.isMesh||!o.name.startsWith(id)||!o.name.includes('/'))continue
    const key=o.name.slice(1).split('/')[0],levels=o.userData.sections
    const whole=o.geometry.userData.whole,g=levels||whole?o.geometry.clone():o.geometry
    // The model keeps the furniture that can now be picked up in the rooms.
    if(whole)g.setAttribute('position',new T.BufferAttribute(whole.slice(),3))
    const mesh=new T.Mesh(g,o.material)
    mesh.userData.borrowed=true;mesh.castShadow=o.castShadow;mesh.receiveShadow=true
    mesh.name='Model '+o.name
    mini.add(mesh)
    if(levels||whole)r.cleanup(()=>g.dispose())
    if(levels){
      tracks.push({g,key:key==='creels'?'beam':key,levels})
    }
  }
  const loose=r.scene.getObjectByName('Inlaid '+id)?.children[0]
  let inlay
  if(loose?.visible){
   inlay=new T.Mesh(loose.geometry,loose.material);inlay.userData.borrowed=true
   inlay.receiveShadow=true;mini.add(inlay)
  }
  const todo=[]
  for(const k of kinds)for(let i=state.build[id+k];i<8;i++)todo.push(k)
  return {mini,todo,show(n){
   const step=Object.fromEntries(kinds.map(k=>[k,state.build[id+k]]))
   for(const k of todo.slice(0,n))step[k]++
   for(const {g,key,levels} of tracks)g.setDrawRange(0,levels[step[key]]??g.attributes.position.count)
   if(inlay)inlay.visible=step.roof===state.build[id+'roof']
  }}
 }
 let id=r.id==='modelB'?'B':'A',n=0,angle=-.58,tilt=.36,distance=1.185
 let yaw=angle,alt=tilt,len=distance,time=0,noise=-1
 const contacts=new Map()
 const panel=document.createElement('div')
 panel.className='modelControls'
 panel.innerHTML='<div class="modelSlider"><button data-edge="today">Today</button><input type="range" min="0" step="1" aria-label="Preview remaining repairs"><button data-edge="whole">Restored</button></div><div class="modelRow"><button class="other"></button><select aria-label="Project">'+labels.map((s,i)=>'<option value="'+kinds[i]+'">'+s+'</option>').join('')+'</select><button class="visit">Walk there ↗</button></div>'
 layer.append(panel)
 const select=panel.querySelector('select'),slider=panel.querySelector('input'),other=panel.querySelector('.other')
 function show(count,chime=true){
   const m=models[id]
   n=limit(count,0,m.todo.length);slider.value=n
   m.show(n)
   const k=m.todo[n-1]
   if(chime&&k)select.value=k
   small.textContent=(n+sum(state,id))+' of 40 repairs'
   if(chime&&time-noise>.085){r.sound(k==='roof'?'schist':'wood',.19);noise=time}
   r.game.renderer.shadowMap.needsUpdate=true
 }
 function choose(h){
  if(models[id])models[id].mini.visible=false
  id=h
  const m=models[id]??=build(id)
  m.mini.visible=true
  other.textContent=h==='A'?'Faggio ⇄':'Sole ⇄'
  other.title='Switch to '+homes[h==='A'?'B':'A']
  slider.max=m.todo.length
  slider.disabled=!m.todo.length
  select.value=m.todo[0]||'roof'
  heading.textContent=homes[h]
  show(0,false)
 }
 choose(id)
 slider.oninput=()=>show(+slider.value)
 panel.querySelector('[data-edge=today]').onclick=()=>show(0)
 panel.querySelector('[data-edge=whole]').onclick=()=>show(models[id].todo.length)
 other.onclick=()=>{choose(id==='A'?'B':'A');r.sound('paper',.5)}
 panel.querySelector('.visit').onclick=()=>r.visit(id+select.value)
 select.onchange=()=>{
  const end=models[id].todo.lastIndexOf(select.value)
  if(end>=0)show(end+1)
 }
 const hint=matchMedia('(pointer:coarse)').matches?'Swipe to turn · Pinch to zoom':'Drag to turn · Scroll to zoom'
 r.hint(hint)
 function view(){
   const d=distance*limit(1.1/r.camera.aspect,1,1.08)
   turntable.rotation.y=angle
   r.view([0,.19+d*sin(tilt),d*cos(tilt)],[0,.132,0],44,r.root,.001)
 }
 view()
 const on=(obj,ev,fn,options)=>{obj.addEventListener(ev,fn,options);r.cleanup(()=>obj.removeEventListener(ev,fn,options))}
 const control=e=>e.target.closest?.('button,input,select,.modelControls')
 on(layer,'pointerdown',e=>{
  if(control(e)||contacts.size>=2)return
  e.preventDefault();layer.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,[e.clientX,e.clientY]);layer.classList.add('held')
 })
 on(layer,'pointermove',e=>{
   const p=contacts.get(e.pointerId)
   if(!p)return
   const x=e.clientX,y=e.clientY
   if(contacts.size===1){
     yaw+=(x-p[0])*.009
     alt=limit(alt+(y-p[1])*.006,.12,1.33)
   }else{
     const q=[...contacts.values()].find(a=>a!==p)
     const d=Math.hypot(x-q[0],y-q[1])
     if(d>12)len=limit(len*Math.hypot(p[0]-q[0],p[1]-q[1])/d,.58,1.39)
   }
   contacts.set(e.pointerId,[x,y])
 })
 const up=e=>{contacts.delete(e.pointerId);if(!contacts.size)layer.classList.remove('held')}
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(layer,ev,up)
 on(layer,'wheel',e=>{if(control(e))return;e.preventDefault();len=limit(len*Math.exp(e.deltaY*(e.deltaMode?.04:.001)),.58,1.39)},{passive:false})
 on(window,'keydown',e=>{
  if(control(e))return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')yaw+=e.key==='ArrowRight'?.24:-.24
  if(e.key==='ArrowUp'||e.key==='ArrowDown')alt=limit(alt+(e.key==='ArrowUp'?.1:-.1),.12,1.33)
  if(['+','=','-'].includes(e.key))len=limit(len*(e.key==='-'?1.08:.92),.58,1.39)
 })
 r.detailStatus=()=>({mode:'maquette',ready:true,hint,house:id,proposed:n,angle,tilt,distance,remaining:models[id].todo.length})
 let aspect=r.camera.aspect
 r.update((t,dt)=>{
   time=t
   if(aspect===r.camera.aspect&&Math.abs(angle-yaw)+Math.abs(tilt-alt)+Math.abs(len-distance)<.0001)return
   aspect=r.camera.aspect
   const f=reduce?1:1-Math.exp(-dt*17)
   angle+=(yaw-angle)*f;tilt+=(alt-tilt)*f;distance+=(len-distance)*f
   view();r.game.renderer.shadowMap.needsUpdate=true
 })
}
