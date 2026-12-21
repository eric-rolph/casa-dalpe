import * as T from 'three'
import {byId,describeBed,readBed} from './terraces.js'
import {ripe,short} from './seedling.js'

const {clamp}=T.MathUtils
const {sin,cos}=Math
const ids=['springbed','sunbed','basin','draw','garden']
export function terraceView(game,s,go,close,sound){
 const {camera}=game
 const host=document.createElement('div')
 host.id='terraceView'
 const info=id=>{
   if(byId[id])return [byId[id].name,describeBed(s,id),ripe(readBed(s,id))]
   if(id==='draw')return ['Rain barrel',s.rainJar?s.rainJar+(s.rainJar===1?' jug left':' jugs left'):s.build.Agutter+s.build.Bgutter?'Waiting for rain':'Fit a roof gutter',false]
   return ['Spring washstand',s.basinCrop!=null?short[s.basinCrop]+' on the draining board':s.basinFitted?'Rinse a vegetable':'Fit the basin and tap',s.basinCrop!=null]
 }
 const sites=ids.map((id,i)=>{
  const [name,caption,ready]=info(id)
  const pos=game.spots.find(o=>o.id===id).pos.clone()
  pos.y=id==='basin'?1.68:id==='draw'?1.52:id==='garden'?1.38:1.01
  return {id,pos,name,caption,ready,i}
 })
 const count=sites.filter(p=>p.ready&&byId[p.id]).length
 const headline=count===1?'One bed ready to pick':count?count+' beds ready to pick':'Garden terrace'
 host.role='dialog'
 host.setAttribute('aria-label','Garden terrace, day '+(s.day+1))
 host.innerHTML=`<button class="x leaveGarden" aria-label="Close terrace view">×</button>
  <div class="pins">${sites.map(o=>`<button data-site="${o.id}" class="${o.ready?'ripe':''}" aria-label="Inspect ${o.name}, ${o.caption}"><span aria-hidden="true">${o.name}</span><i></i></button>`).join('')}</div>
  <div class="lens"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button></div>
  <footer><div class="moves"><button aria-label="Previous station">‹</button><section aria-live="polite" aria-atomic="true"><b></b><span></span></section><button aria-label="Next station">›</button></div>
    <div class="choices"><button class="wide">All beds</button><button class="visit">Walk here</button></div>
  </footer>`
 document.body.append(host)
 const get=q=>host.querySelector(q)
 const pins=[...host.querySelectorAll('.pins button')]
 const ctl=new AbortController(),on=(o,n,fn)=>o.addEventListener(n,fn,{signal:ctl.signal,passive:false})
 const wide=()=>innerWidth/innerHeight>=1.12
 let selected=-1,angle=.025,pitch=.69,zoom=1,spread=1,swivel=angle,tilt=pitch
 let pan=0
 const target=new T.Vector3(-11.93,.45,9.38),orbit=target.clone(),point=new T.Vector3()
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 function choose(i,announce=true){
  const site=sites[i]
  selected=i;pan=0;zoom=1
  if(announce)sound('paper',.36)
  get('section b').textContent=site?.name||headline
  get('section span').textContent=site?.caption||'Drag to turn'
  get('.visit').hidden=get('.wide').hidden=!site
  get('.choices').hidden=!site
  pins.forEach((p,j)=>{
    p.classList.toggle('selected',j===i)
    p.setAttribute('aria-pressed',String(j===i))
    p.setAttribute('aria-label',(j===i?'Walk to ':'Inspect ')+sites[j].name+', '+sites[j].caption)
  })
  if(!site){angle=.025;pitch=.69}
 }
 function cycle(d){choose(selected===-1?(d>0?0:sites.length-1):(selected+d+sites.length)%sites.length)}
 function visit(){if(selected>=0)go(sites[selected].id)}
 function magnify(m){zoom=clamp(zoom*m,.56,1.28)}
 pins.forEach((p,i)=>on(p,'click',()=>i===selected?visit():choose(i)))
 on(get('.leaveGarden'),'click',close)
 on(get('.wide'),'click',()=>choose(-1))
 on(get('.visit'),'click',visit)
 const pair=get('.moves').querySelectorAll('button')
 on(pair[0],'click',()=>cycle(-1));on(pair[1],'click',()=>cycle(1))
 on(get('.lens button'),'click',()=>magnify(.76))
 on(get('.lens button:last-child'),'click',()=>magnify(1.32))
 on(host,'wheel',e=>{e.preventDefault();magnify(Math.exp(.001*e.deltaY))})
 on(window,'keydown',e=>{
   if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return
   if(e.code==='ArrowLeft')cycle(-1)
   if(e.code==='ArrowRight')cycle(1)
   if(e.code==='ArrowUp'||e.code==='Equal')magnify(.85)
   if(e.code==='ArrowDown'||e.code==='Minus')magnify(1.18)
   if(e.code==='Home')choose(-1)
   if(e.code==='Enter'||e.code==='KeyE')visit()
 })
 const touches=new Map()
 const width=()=>{const [a,b]=touches.values();return Math.hypot(b.x-a.x,b.y-a.y)}
 on(host,'pointerdown',e=>{
   if(e.target.closest('button'))return
   host.setPointerCapture(e.pointerId)
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 })
 on(host,'pointermove',e=>{
   const was=touches.get(e.pointerId)
   if(!was)return
   const old=touches.size===2?width():0
   const x=e.clientX,y=e.clientY
   touches.set(e.pointerId,{x,y})
   if(old){magnify(old/Math.max(1,width()));return}
   if(e.shiftKey)pan=clamp(pan-(x-was.x)*.01,-2.4,2.4)
   else angle=clamp(angle-(x-was.x)*.006,-1.45,1.45)
   pitch=clamp(pitch+(y-was.y)*.004,.44,1.25)
 })
 for(const n of ['pointerup','pointercancel','lostpointercapture'])on(host,n,e=>touches.delete(e.pointerId))
 let reach=7.4
 function tick(dt,init=false){
  const snap=init||reduced,alpha=snap?1:1-Math.exp(-9*dt)
  const site=sites[selected]
  const narrow=!wide()
  if(site)target.set(site.pos.x,site.id==='basin'?.94:.49,site.pos.z)
  else target.set(-11.93,.37,9.29)
  target.x+=pan
  orbit.lerp(target,alpha)
  swivel+=(angle-swivel)*alpha
  tilt+=(pitch-tilt)*alpha
  spread+=(zoom-spread)*alpha
  const wanted=site?(narrow?4.4:2.71):narrow?Math.min(18,11/camera.aspect):Math.max(8.42,14.28/camera.aspect)
  reach+=(wanted-reach)*alpha
  const distance=reach*spread
  camera.position.set(orbit.x+sin(swivel)*cos(tilt)*distance,orbit.y+sin(tilt)*distance,orbit.z+cos(swivel)*cos(tilt)*distance)
  camera.fov=narrow?65:48
  camera.lookAt(orbit)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  const boxes=[]
  const priority=site?[site,...sites.filter(o=>o!==site)]:sites
  for(const o of priority){
   point.copy(o.pos).project(camera)
   const el=pins[o.i],x=(point.x+1)*innerWidth*.5,y=(1-point.y)*innerHeight*.5
   const visible=point.z<1&&y>70&&y<innerHeight-(innerWidth<=760&&site?150:98)&&x>22&&x<innerWidth-22
   const blank=boxes.some(b=>Math.abs(b.x-x)<44&&Math.abs(b.y-y)<44)
   el.hidden=!visible||blank
   if(el.hidden)continue
   // Keep the target on the planting row. Only its hover label moves at the edges.
   el.style.setProperty('--shift',Math.max(75-x,Math.min(0,innerWidth-75-x))+'px')
   el.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`
   boxes.push({x,y})
  }
 }
 choose(wide()?-1:4,false)
 tick(0,true)
 return {tick,report:()=>({selected:sites[selected]?.id,zoom,angle,pitch,count}),close(){ctl.abort();host.remove()}}
}
