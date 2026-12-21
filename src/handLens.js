// An off-axis view through the current camera. The patch and the basket
// stay at their real scale, including cuttings already in the basket.
export function handLens(r,focus){
 const {layer,camera}=r
 const button=document.createElement('button'),note=document.createElement('div')
 button.type='button';button.className='switchTool glass loupe'
 button.title='Look closer (Z) or hold the right mouse button'
 note.className='lensNote';note.textContent='Drag to look around'
 layer.append(button,note)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 let open=false,drag=null,zoom=1,u=.5,v=.5,x=.5,y=.5,strength=3
 const on=(target,type,fn)=>{
   target.addEventListener(type,fn,true)
   r.cleanup(()=>target.removeEventListener(type,fn,true))
 }
 function paint(){
   button.innerHTML='<kbd>Z</kbd>'+(open?'Back':'Look closer')
   button.setAttribute('aria-pressed',String(open))
 }
 paint()
 function toggle(at){
   if(!open&&(layer.classList.contains('held')||!focus()))return
   if(!open){
     const pt=at||focus()
     u=pt.x/innerWidth;v=pt.y/innerHeight
     strength=innerWidth<innerHeight?3.6:3
   }else drag=null
   open=!open
   layer.classList.toggle('examining',open)
   paint()
 }
 button.onclick=()=>{button.blur();toggle()}
 on(window,'keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   const key=e.code
   if(key==='KeyZ'||open&&['Escape','Space','Enter','KeyE'].includes(key)){
     e.preventDefault();e.stopImmediatePropagation()
     if(!e.repeat)toggle()
   }else if(open&&key.startsWith('Arrow')){
     e.preventDefault();e.stopImmediatePropagation()
     u+=.16*((key==='ArrowRight')-(key==='ArrowLeft'))/strength
     v+=.16*((key==='ArrowDown')-(key==='ArrowUp'))/strength
   }
 })
 on(layer,'contextmenu',e=>{if(!e.target.closest('button'))e.preventDefault()})
 on(layer,'pointerdown',e=>{
   if(e.target.closest('button')||(!open&&e.button!==2))return
   e.preventDefault();e.stopImmediatePropagation()
   if(drag)return
   const peek=!open
   if(peek)toggle({x:e.clientX,y:e.clientY})
   if(!open)return
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,peek}
   layer.setPointerCapture(drag.id)
 })
 on(layer,'pointermove',e=>{
   if(drag?.id!==e.pointerId)return
   e.stopImmediatePropagation()
   u-=(e.clientX-drag.x)/(innerWidth*strength);v-=(e.clientY-drag.y)/(innerHeight*strength)
   drag.x=e.clientX;drag.y=e.clientY
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])on(layer,type,e=>{
   if(drag?.id!==e.pointerId)return
   e.stopImmediatePropagation()
   if(drag.peek)toggle()
   drag=null
 })
 on(layer,'wheel',e=>{
   if(!open||e.ctrlKey)return
   e.preventDefault();e.stopImmediatePropagation()
   strength=clamp(strength*Math.exp(-.0015*e.deltaY),1.65,5)
 })
 on(window,'blur',()=>{if(open)toggle()})
 r.cleanup(()=>{if(zoom!==1)camera.clearViewOffset()})
 return dt=>{
   if(!open&&zoom===1)return
   const ease=reduce.matches?1:1-Math.exp(-dt*18)
   const width=innerWidth,height=innerHeight
   const pad=.5/strength
   u=clamp(u,pad,1-pad);v=clamp(v,pad,1-pad)
   x+=((open?u:.5)-x)*ease;y+=((open?v:.5)-y)*ease
   zoom+=((open?strength:1)-zoom)*ease
   if(!open&&zoom<1.01){
     zoom=1;x=y=.5;camera.clearViewOffset()
   }else{
     const d=.5/zoom
     camera.setViewOffset(width,height,width*clamp(x-d,0,1-2*d),height*clamp(y-d,0,1-2*d),width/zoom,height/zoom)
   }
   if(r.shears)r.shears.visible=!open
 }
}
