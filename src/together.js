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
let clinked=false,pending='',status='',errors=[]
const isReview=new URLSearchParams(location.search).has('review')
function caption(message,trail){
 clearTimeout(timer);$('notice').textContent=message;status=message
 timer=setTimeout(()=>$('notice').textContent='',1900)
 if(message==='Salute!'){clinked=true;$('hint').textContent='Tap to sip or taste'}
 if(message==='Together'){solved=true;art.solvedTrail=trail;save();buttons()}
}
function save(){
 try{localStorage.setItem(artKey,JSON.stringify(art))}
 catch{caption('Storage full · Save a print');return false}
 return true
}
function start(){
 if(!started){audioStart(muted);started=true}
}
function btn(act,label,cls='',accessible=''){
 return '<button data-action="'+act+'" class="'+cls+'" '+(accessible?'aria-label="'+accessible+'" title="'+accessible+'"':'')+'>'+label+'</button>'
}
function updatePaint(data){paintUI=data;if(current==='paint')buttons()}
for(const [id,make] of Object.entries({paint,stones,ritual})){
 const root=groups[id]=new T.Group();table.add(root);root.visible=false
 games[id]=make({root,sound,caption,work,art,controls:updatePaint,save})
}
const modes=[['paint','feather','Paint'],['stones','map','The way home'],['ritual','coffee','Coffee']]
function buttons(){
 let text='',items=''
 if(current==='stones'){
  text=solved?'A light in the window':'Turn the stones. Link tent to house.'
  items=btn('next',solved?'Play again':'Another path')
  if(art.solvedTrail)items+=btn('stamp',art.trail?'Change stamp':'Stamp painting','main')
 }else if(current==='ritual'){
  text=clinked?'Tap to sip or taste':'Bring the cups together'
  items=btn('raise0','A · Raise','cupSeat')+btn('raise1','L · Raise','cupSeat')
 }else if(current==='look'){
  text=art.hung.place==='tent'?'Under canvas':names[art.hung.place]+' · On the wall'
  items=btn('print','Save print')+btn('fresh','New sheet')+btn('return','Table','main')
 }else{
  const {frame,active,width,locks,focus,inks}=paintUI
  if(frame){
   if(!locks.every(Boolean)){
    text='Slide both rails inward'
    for(let i=0;i<2;i++)items+=btn('grip'+i,locks[i]?'✓':i?'←  L':'A  →','',i?'Seat right rail':'Seat left rail')
   }else{
    text=pending?'Replace the hanging picture?':'Hang in…'
    items=pending?btn('cancel','Keep')+btn('confirm','Replace','main'):
     Object.entries(names).map(([k,v])=>btn('hang'+k,v,'main')).join('')
   }
   items=btn('edit','Edit')+items+(art.hung&&!pending?btn('view','View'):'')
  }else{
   const both=active.every(Boolean)
   text=both?'A picture for two':active.some(Boolean)?'Add the other brush':'Dip a brush. Paint together.'
   for(let i=0;i<2;i++){
    const side=i?'Right':'Left'
    items+='<span class="merge">'+btn('brush'+i,'<i class="dot" style="background:'+colors[inks[i]]+'"></i>'+(i?'L':'A'),'',side+' brush')
    if(active[i])items+=btn('undo'+i,'↶','round','Undo '+side.toLowerCase()+' stroke')
    items+='</span>'
   }
   items+=btn('size',icon('feather')+'<i class="dot" style="background:currentColor;width:'+(width*.36+4)+'px;height:'+(width*.36+4)+'px"></i>','size','Brush size · '+width)
   if(both)items+=btn('frame','Frame','main')
   else items+=btn('paper',art.blank?'Hills':'Plain')
   if(art.hung)items+=btn('view','View')
   if(art.trail)items+=btn('unstamp','− ◈','','Remove stamp')
   if(art.strokes.length)items+=btn('print','↓','round wide','Save print')
  }
 }
 $('hint').textContent=text
 $('actions').innerHTML=items
 for(const el of $('actions').querySelectorAll('button[data-action^=brush]'))el.setAttribute('aria-pressed',String(el.dataset.action==='brush'+paintUI.focus))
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
   if(portrait||matchMedia('(pointer:coarse)').matches)button.innerHTML=icon('coffee')+(ready==='true'?' ✓':' Tap')
   else button.textContent=key+(ready==='true'?'  ✓':' · Raise')
   button.setAttribute('aria-label',(i?'Terracotta':'Teal')+' cup · '+(ready==='true'?'Ready, lower':'Raise')+' ('+key+')')
  }
  if(!layout)continue
  const anchor=new T.Vector3(side*(portrait?.447:.592),0,portrait?-.292:-.086).add(table.position).project(camera)
  const x=(1+anchor.x)*innerWidth/2,y=(1-anchor.y)*innerHeight/2
  button.style.left=Math.max(47,Math.min(innerWidth-47,x))+'px'
  button.style.top=Math.max(125,Math.min(innerHeight-84,y))+'px'
 }
}
function mode(next){
 for(const id of pointers)games[current]?.up(id,true)
 pointers.clear();pending=''
 current=next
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
  const half=portrait?Math.max(along?.78:.61,(along?.406:paintUI.frame?.655:.469)/aspect):Math.max(near?.527:.492,.728/aspect)
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(half/1.445))
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 seatButtons(true)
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
   pending='fresh';caption('Tap again to clear the draft');return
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
$('act').innerHTML=modes.map(([id,svg,name])=>btn(id,icon(svg)+name)).join('')
$('music').innerHTML=icon('audio')
$('how').innerHTML=icon('help')
$('how').onclick=()=>{
 $('explain').textContent={
  paint:'Share a screen. Use two fingers at once, or take turns with one mouse. Pick up paint from a well on either side. A and L choose a brush. Each curved arrow undoes just that painter’s last stroke. Use both brushes to unlock the frame. Join the two rails and pick a wall. The painting stays in this browser and appears in your journeys when the building is ready.',
  look:'Your painting hangs here in this browser. Save a print to keep a copy. Return to the table to edit the draft or move the frame. A previous picture only changes when you choose Replace.',
  ritual:'Slide a cup to the middle and leave it there. Your partner can join whenever they like. A and L also lift the cups. Tap to take one of three sips, then tap again for a refill. Taste a little tart. The drinks here belong to this table.',
  stones:'Work from opposite ends. Tap a stone to turn it. The light travels along the path from the tent. Bring it to the cabin window. Choose another path to try a different arrangement.'
 }[current]
 $('guideBook').showModal()
}
$('music').onclick=()=>{
 muted=!muted;audioStart(muted);started=true;$('music').innerHTML=icon(muted?'muted':'audio')
 $('music').setAttribute('aria-label',muted?'Unmute':'Mute')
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
