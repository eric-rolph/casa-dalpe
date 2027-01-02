import * as T from 'three'
import {world} from './world.js'
import {fresh} from './life.js'
import {songbirds} from './songbirds.js'
import {sound,ambient,audioStart,audioEvents} from './sound.js'
import {$,icon} from './ui.js'
import {artKey,colors,loadArt,board,mounting} from './keepsake.js'
import {paint} from './paint.js'
import {stones} from './stones.js'
import {ritual} from './ritual.js'

if(window.CASA_ART)T.DefaultLoadingManager.setURLModifier(u=>window.CASA_ART[u]||u)
const state=fresh()
for(const key in state.build)state.build[key]=8
const view=$('view'),game=world(view,state,{clearTable:true}),{scene,camera,renderer}=game
game.props.tableInUse=true
scene.getObjectByName('Old notebook').visible=false
const birds=songbirds(game,state),sky=game.weather()
const table=new T.Group()
table.position.set(5.105,.889,6.018);scene.add(table)
const light=new T.PointLight(0xffedd1,.36,2.3)
light.position.set(5.33,1.64,6.27);scene.add(light)
const art=loadArt(),work=board(),saved=board(),frames={}
for(const place of ['A','B','tent']){
 frames[place]=mounting(game,place,saved.texture)
 frames[place].visible=false
}
const names={A:'House',B:'Workshop',tent:'Tent'}
const groups={},games={},pointers=new Set(),ray=new T.Raycaster()
let current='paint',timer,last=0,elapsed=0,muted=false,started=false,paintUI,ready=false,solved=false
let clinked=false,turned=false,pending='',status='',errors=[]
const isReview=new URLSearchParams(location.search).has('review')
function caption(message,trail){
 clearTimeout(timer);status=message
 // The window and the lit path show the result. Announce it to screen readers too.
 const complete=message==='Together'
 $('notice').classList.toggle('quiet',complete)
 $('notice').textContent=complete?'The path reaches the house.':message
 timer=setTimeout(()=>$('notice').textContent='',1900)
 if(message==='Salute!'){clinked=true;$('hint').textContent=''}
 if(complete){solved=true;art.solvedTrail=trail;save();buttons()}
}
function save(){
 try{localStorage.setItem(artKey,JSON.stringify(art))}
 catch{caption('Couldn’t save here. Download a print instead.');return false}
 return true
}
function start(){
 if(!started){audioStart(muted);started=true}
}
function btn(act,label,cls='',accessible=''){
 return '<button data-action="'+act+'" class="'+cls+'" '+(accessible?'aria-label="'+accessible+'" title="'+accessible+'"':'')+'>'+label+'</button>'
}
function mark(path,width=1.7){
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="'+width+'" d="'+path+'"/></svg>'
}
function updatePaint(data){paintUI=data;if(current==='paint')buttons()}
for(const [id,make] of Object.entries({paint,stones,ritual})){
 const root=groups[id]=new T.Group();table.add(root);root.visible=false
 games[id]=make({root,sound,caption,work,art,controls:updatePaint,save})
}
const modes={paint:'Paint',stones:'The way home',ritual:'Coffee'}
function buttons(){
 let text='',items=''
 const viewButton=()=>btn('view',mark('M2 4h20v16H2z M5 16l4-5 3 3 3-4 4 6 M16 7h1'),'tool','View the hanging picture')
 if(current==='stones'){
  if(!solved&&!turned)text='Turn the stones to light the house.'
  items=btn('next','Another path')
  if(art.solvedTrail)items+=btn('stamp',art.trail?'Change stamp':'Stamp painting','main')
 }else if(current==='ritual'){
  if(!clinked)text='Slide the cups together.'
  items=btn('raise0','A','cupSeat')+btn('raise1','L','cupSeat')
 }else if(current==='look'){
  items=btn('print','Save print')+btn('fresh','New sheet')+btn('return','Back to table','main')
 }else{
  const {frame,active,width,locks,inks}=paintUI
  if(frame){
   if(!locks.every(Boolean)){
    text=''
    for(let i=0;i<2;i++){
     const side=i?'right':'left',key=i?'L':'A'
     items+=btn('grip'+i,locks[i]?mark('M4 12l5 5 11-11'):'<kbd>'+key+'</kbd>'+icon('arrow'),'railGrip',
      locks[i]?'The '+side+' side is in place':'Fit the '+side+' side ('+key+')')
    }
   }else{
    text=pending?'Replace the picture in the '+names[art.hung.place].toLowerCase()+'?':'Where should it hang?'
    items=pending?btn('cancel','Keep')+btn('confirm','Replace','main'):
     Object.entries(names).map(([k,v])=>btn('hang'+k,v,'main','Hang in the '+v.toLowerCase())).join('')
   }
   items=btn('edit','Edit')+items+(art.hung&&!pending?viewButton():'')
  }else{
   const both=active.every(Boolean)
   if(!art.strokes.length)text='Pick a color, then drag on the paper.'
   else if(art.strokes.length===1)text='Use both brushes to frame it.'
   for(let i=0;i<2;i++){
    const side=camera.aspect<.77?(i?'Bottom':'Top'):(i?'Right':'Left'),key=i?'L':'A'
    items+='<span class="merge">'+btn('brush'+i,'<i class="dot" style="background:'+colors[inks[i]]+'"></i><span class="key">'+key+'</span>','',side+' brush ('+key+')')
    if(active[i])items+=btn('undo'+i,mark('M9 5 3 11l6 6 M4 11h10c5 0 7 2 7 8'),'tool','Undo '+side.toLowerCase()+' stroke')
    items+='</span>'
   }
   const nib=width===45?'Broad':width===20?'Medium':'Fine'
   items+=btn('size',mark('M4 16 Q11 9 20 8',width*.17+1),'tool',nib+' brush. Change size')
   if(both)items+=btn('frame','Frame','main')
   else items+=btn('paper',art.blank?'Hills':'Plain', '',art.blank?'Show the mountains':'Use plain paper')
   if(art.hung)items+=viewButton()
   if(art.trail)items+=btn('unstamp',mark('M4 5h16v14H4z M7 12h10'),'tool','Remove stamp')
   if(art.strokes.length)items+=btn('print',mark('M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4'),'tool wide','Save print')
  }
 }
 if($('hint').textContent!==text)$('hint').textContent=text
 const focused=document.activeElement?.dataset.action
 $('actions').innerHTML=items
 for(const el of $('actions').querySelectorAll('button[data-action^=brush]'))el.setAttribute('aria-pressed',String(el.dataset.action==='brush'+paintUI.focus))
 railButtons()
 if(focused)$('actions').querySelector('[data-action="'+focused+'"]')?.focus({preventScroll:true})
}
function railButtons(){
 for(const el of $('actions').querySelectorAll('.railGrip')){
  const i=+el.dataset.action.at(-1),side=i?1:-1
  el.disabled=!!paintUI.locks[i]
  const anchor=new T.Vector3(side*(el.disabled?.423:.55),.045,.293).add(table.position).project(camera)
  el.style.left=Math.max(34,Math.min(innerWidth-34,(1+anchor.x)*innerWidth/2))+'px'
  el.style.top=Math.min(innerHeight-41,(1-anchor.y)*innerHeight/2+27)+'px'
 }
}
function seatButtons(layout=false){
 if(current!=='ritual')return
 const portrait=camera.aspect<.77
 for(let i=0;i<2;i++){
  const key=i?'L':'A',side=i?1:-1
  const button=$('actions').children[i]
  const ready=String(games.ritual.raised(i))
  if(layout||button.getAttribute('aria-pressed')!==ready){
   button.setAttribute('aria-pressed',ready)
   const touch=portrait||matchMedia('(pointer:coarse)').matches
   button.innerHTML=ready==='true'?mark('M4 12l5 5 11-11'):touch?icon('arrow'):key
   button.style.setProperty('--direction',(ready==='true'?0:portrait?-side*90:i*180)+'deg')
   button.title=(ready==='true'?'Lower':'Raise')+' the '+(i?'terracotta':'teal')+' cup ('+key+')'
   button.setAttribute('aria-label',button.title)
  }
  if(!layout)continue
  const anchor=new T.Vector3(side*(portrait?.447:.592),0,portrait?-.292:-.086).add(table.position).project(camera)
  const x=(1+anchor.x)*innerWidth/2,y=(1-anchor.y)*innerHeight/2
  button.style.left=Math.max(32,Math.min(innerWidth-32,x))+'px'
  button.style.top=Math.max(86,Math.min(innerHeight-70,y))+'px'
 }
}
function mode(next){
 for(const id of pointers)games[current]?.up(id,true)
 pointers.clear();pending=''
 current=next
 $('pair').dataset.scene=view.dataset.scene=next
 view.setAttribute('aria-label',next==='look'?'Painting in the '+names[art.hung.place].toLowerCase():modes[next]+'. Open How to play for controls.')
 for(const [id,g] of Object.entries(groups))g.visible=next===id
 for(const [id,g] of Object.entries(frames))g.visible=next==='look'&&id===art.hung?.place
 if(next==='look')saved.draw(art.hung)
 for(const el of $('act').children)el.setAttribute('aria-pressed',String(el.dataset.action===next))
 renderer.shadowMap.needsUpdate=true
 $('notice').textContent=''
 buttons();position()
}
function position(){
 const aspect=camera.aspect
 if(current==='look'){
  const f=frames[art.hung.place]
  camera.position.copy(f.localToWorld(new T.Vector3(0,0,.926)))
  camera.lookAt(f.localToWorld(new T.Vector3()))
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.492,.565/aspect)/.926))
 }else{
  const near=innerHeight<520,portrait=aspect<.77
  games.paint.portrait(portrait)
  const along=portrait&&current!=='paint'
  camera.position.copy(table.position).add(along?new T.Vector3(.26,1.42,0):portrait?new T.Vector3(0,1.422,.25):new T.Vector3(0,1.24,.74))
  camera.lookAt(table.position)
  const boardHeight=current==='stones'&&innerHeight<700?.84:.78
  const half=portrait?Math.max(along?boardHeight:.61,(along?.406:paintUI.frame?.655:.469)/aspect):Math.max(near?.527:.492,.728/aspect)
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(half/1.445))
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 seatButtons(true);railButtons()
}
function print(){
 const a=document.createElement('a')
 a.href=(current==='look'?saved:work).sheet.toDataURL();a.download='Casa-dAlpe-'+Date.now()+'.png';a.click()
}
function hang(place){
 const before=art.hung
 art.hung={strokes:structuredClone(art.strokes),blank:art.blank,trail:art.trail,place}
 if(!save()){art.hung=before;return}
 sound('hammer',.68);mode('look')
}
function command(a){
 if(!a)return
 if(games[a]){sound('paper',.54);mode(a);return}
 if(a==='view')return mode('look')
 if(a==='return')return mode('paint')
 if(a==='print')return print()
 if(a==='stamp'||a==='unstamp'){
  art.trail=a==='stamp'?art.solvedTrail:null
  work.draw(art);save();sound('wood',.65);mode('paint');return
 }
 if(a==='fresh'){
  if(art.strokes.length&&JSON.stringify(art.hung.strokes)!==JSON.stringify(art.strokes)&&pending!=='fresh'){
   pending='fresh';caption('Choose New sheet again to discard your draft.');return
  }
  art.strokes=[];art.trail=null;art.blank=true;art.locks=[0,0];games.paint.reset();save();return mode('paint')
 }
 if(a==='next'){games.stones.reset();solved=false;buttons();sound('schist',.6);return}
 if(a==='cancel'){pending='';buttons();return}
 if(a==='confirm')return hang(pending)
 if(a.startsWith('hang')){
  const place=a.slice(4)
  if(art.hung){pending=place;buttons();return}
  return hang(place)
 }
 if(a.startsWith('raise')){
  const k=a==='raise0'?'a':'l'
  games.ritual.key(k,true);games.ritual.key(k,false);return
 }
 if(current==='paint'){pending='';games.paint.action(a);position()}
}
$('back').insertAdjacentHTML('afterbegin',icon('arrow').replace('<svg ','<svg style="transform:rotate(180deg)" '))
if(window.CASA_ART)$('back').hidden=true
$('act').innerHTML=Object.entries(modes).map(([id,name])=>btn(id,name)).join('')
$('music').innerHTML=icon('audio')
$('how').innerHTML=icon('help')
$('how').onclick=()=>{
 $('topic').textContent=modes[current]||'Your painting'
 const tips={
  paint:['Use two fingers at once or share a mouse. Pick a color, then drag on the paper (or drag straight from a pot). A and L switch brushes. Each arrow undoes one painter’s last stroke.',
   'Once you’ve both painted, choose Frame. Slide the sides in or press A and L, then pick a spot to hang it.'],
  look:['This browser keeps one hanging picture and your draft. Choose Save print to download a copy.',
   'It’ll appear in your journey when the building or tent is ready. You can edit the draft without changing this picture until you choose Replace.'],
  ritual:['Slide a cup to the middle. It waits there for the other cup. A and L work too.',
   'Tap a cup to sip or a tart to take a bite. Tap again when it’s empty for more.'],
  stones:['Tap a stone to turn it. Start at the tent and the house, then join the paths.',
   'When the windows light up, you can stamp the path on your painting.']
 }[current]
 $('explain').replaceChildren(...tips.map(tip=>{
  const p=document.createElement('p');p.textContent=tip;return p
 }))
 $('guideBook').showModal()
}
$('music').onclick=()=>{
 muted=!muted;audioStart(muted);started=true;$('music').innerHTML=icon(muted?'muted':'audio')
 $('music').setAttribute('aria-label',muted?'Unmute':'Mute')
 $('music').title=(muted?'Unmute':'Mute')+' (M)'
}
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-action]')?.dataset.action
 if(a){start();command(a)}
})
function point(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-table.position.y-(current==='paint'?.022:0)),new T.Vector3())
 return p?p.sub(table.position):null
}
view.onpointerdown=e=>{
 if(!ready||e.button!==0||!games[current])return
 start()
 const p=point(e);if(!p)return
 if(current==='stones'&&!turned&&Math.abs(p.x)<.37&&Math.abs(p.z)<.24){
  turned=true;$('hint').textContent=''
 }
 pointers.add(e.pointerId);view.setPointerCapture(e.pointerId);games[current].down(e.pointerId,p.x,p.z,e.pressure,e.pointerType==='touch')
}
view.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return
 const p=point(e);if(p)games[current]?.move(e.pointerId,p.x,p.z,e.pressure)
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
 if(pointers.delete(e.pointerId))games[current]?.up(e.pointerId,e.type!=='pointerup')
}
window.addEventListener('keydown',e=>{
 if(!ready||e.repeat||$('guideBook').open)return
 const k=e.key.toLowerCase()
 if(k==='m')return $('music').click()
 if(k==='?')return $('how').click()
 if(k==='escape')return mode('paint')
 if(['a','l'].includes(k)){start();games[current]?.key(k,true)}
})
window.addEventListener('keyup',e=>games[current]?.key(e.key.toLowerCase(),false))
window.addEventListener('blur',()=>{
 for(const id of pointers)games[current]?.up(id,true)
 pointers.clear();for(const k of ['a','l'])games[current]?.key(k,false)
})
window.addEventListener('resize',()=>{game.resize();position()})
function frame(t){
 requestAnimationFrame(frame)
 if(document.hidden)return
 const dt=Math.min(.1,(t-last)/1000);last=t;elapsed+=dt
 games[current]?.tick?.(dt,elapsed)
 seatButtons()
 const place=current==='look'?art.hung.place:''
 birds.tick(dt,elapsed,sky,camera.position,0)
 if(started)ambient(sky,place?3.4:3.9,!!place,dt,false,place?8:0,{camera,zone:place,birds,noise:0,title:false,working:false,fires:[[2.72,3.35],[-5,-2]],pitched:true})
 game.render(elapsed)
 if(!ready){ready=true;$('pair').hidden=false;$('loading').hidden=true}
}
window.addEventListener('error',e=>errors.push(e.message))
mode('paint')
if(isReview)window.pairQA={
 get telemetry(){return {ready,current,cups:games.ritual.report(),strokes:art.strokes.map(s=>s.seat),locks:art.locks,hung:art.hung?.place,solved,errors,status,audio:audioEvents()}},
 project(x,z,y=0){const p=new T.Vector3(x,y,z).add(table.position).project(camera);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]},
 clay:game.setClayMode
}
T.DefaultLoadingManager.onLoad=()=>{if(!ready)requestAnimationFrame(frame)}
