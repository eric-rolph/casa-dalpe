import * as T from 'three'
import {world} from './world.js'
import {fresh} from './life.js'
import {songbirds} from './songbirds.js'
import {sound,ambient,audioStart,audioEvents} from './sound.js'
import {$,icon} from './ui.js'
import {artKey,loadArt,board,mounting} from './keepsake.js'
import {PALETTES,TOOLS,PAPERS,STAMPS,FRAMES,PROMPTS,TONES,MOODS,critiquePainting} from './paintMedia.js'
import {paint} from './paint.js'
import {stones} from './stones.js'
import {ritual} from './ritual.js'

if(window.CASA_ART)T.DefaultLoadingManager.setURLModifier(u=>window.CASA_ART[u]||u)
const state=fresh()
for(const key in state.build)state.build[key]=8
const view=$('view'),game=world(view,state,{clearTable:true}),{scene,camera,renderer}=game
game.props.tableInUse=true
const notebook=scene.getObjectByName('Old notebook')
notebook.visible=false
const birds=songbirds(game,state),sky=game.weather()
const table=new T.Group()
table.position.set(5.105,.889,6.018);scene.add(table)
const light=new T.PointLight(0xffedd1,.36,2.5)
light.position.set(5.33,1.64,6.27);scene.add(light)
const art=loadArt(),work=board(),saved=board(),frames={}
for(const place of ['A','B','tent']){
 frames[place]=mounting(game,place,saved.texture,art.hung?.frameStyle||art.frameStyle||'larch')
 frames[place].visible=false
}
const names={A:'House',B:'Workshop',tent:'Tent'}
const groups={},games={},pointers=new Set(),ray=new T.Raycaster()
let current='paint',timer,last=0,elapsed=0,muted=false,started=false,paintUI,ready=false,solved=false
let clinked=false,turned=false,pending='',status='',errors=[]
let studioOpen=false,portfolioOpen=false,lastCritique=null,cheersFlash=0
let curMood='dusk',replaying=false,replayTimer=null
state.hour=2
const isReview=new URLSearchParams(location.search).has('review')

const toolIcons={
 brush:'M18 3a2.5 2.5 0 0 1 3 3L11 16l-4 1 1-4z M5 19c1-1.5 2.5-2 4-2',
 wash:'M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z',
 knife:'M3 20l6-6 M9 14l9-9 2 2-9 9-4 2z',
 charcoal:'M4 20l14-14 2 2-14 14H4z M14 6l4 4',
 blend:'M12 4c4.4 0 8 3 8 7.5S16.4 20 12 20 4 16 4 11.5 7.6 4 12 4z M9 10h.01 M14 12h.01 M11 15h.01'
}

function caption(message,trail){
 clearTimeout(timer);status=message
 const complete=message==='Together'
 $('notice').classList.toggle('quiet',complete)
 $('notice').textContent=complete?'The path reaches the house.':message
 timer=setTimeout(()=>$('notice').textContent='',2100)
 if(message==='Salute!'){clinked=true;cheersFlash=1;$('hint').textContent=''}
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
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="'+width+'" d="'+path+'"/></svg>'
}
function updatePaint(data){paintUI=data;if(current==='paint')buttons()}
for(const [id,make] of Object.entries({paint,stones,ritual})){
 const root=groups[id]=new T.Group();table.add(root);root.visible=false
 games[id]=make({
  root,sound,caption,work,art,controls:updatePaint,save,
  onChange(){if(current==='stones')buttons()}
 })
}
const modes={paint:'Paint',stones:'The way home',ritual:'Coffee'}

function makeThumb(canvas){
 try{
  const c=document.createElement('canvas');c.width=160;c.height=100
  c.getContext('2d').drawImage(canvas,0,0,160,100)
  return c.toDataURL('image/jpeg',.72)
 }catch{return ''}
}
function archiveCurrent(canvas){
 if(!art.strokes.length)return
 const crit=critiquePainting(canvas,art)
 const entry={
  id:Date.now(),
  title:crit.title,
  who:crit.who,
  note:crit.note,
  paper:art.paper||'hills',
  blank:!!art.blank,
  palette:art.palette||'autumn',
  frameStyle:art.frameStyle||'larch',
  trail:art.trail||null,
  strokes:structuredClone(art.strokes),
  thumb:makeThumb(canvas)
 }
 art.gallery=Array.isArray(art.gallery)?art.gallery:[]
 // Deduplicate if identical stroke count & last point already archived
 const top=art.gallery[0]
 if(top&&JSON.stringify(top.strokes)===JSON.stringify(entry.strokes))return
 art.gallery.unshift(entry)
 if(art.gallery.length>8)art.gallery.length=8
}

function renderPromptPill(){
 const pill=$('promptPill')
 const show=current==='paint'&&art.prompt&&!paintUI?.frame
 pill.hidden=!show
 if(!show)return
 pill.innerHTML='<span>“'+art.prompt+'”</span>'+
  btn('nextPrompt',mark('M21 12a9 9 0 1 1-3-6.7L21 8 M21 3v5h-5'),'','New prompt')+
  btn('clearPrompt','×','','Dismiss prompt')
}

function renderStudioDrawer(){
 const drawer=$('studioDrawer')
 const show=current==='paint'&&studioOpen&&!paintUI?.frame
 drawer.hidden=!show
 if(!show)return
 const palHtml=PALETTES.map(p=>{
  const dots='<span class="swatches">'+p.colors.slice(0,4).map(h=>'<i style="background:'+h+'"></i>').join('')+'</span>'
  return '<button class="chip" data-action="palette:'+p.id+'" aria-pressed="'+String(paintUI.palette===p.id)+'">'+dots+p.name+'</button>'
 }).join('')
 const toneHtml=TONES.map(t=>
  '<button class="chip" data-action="tone:'+t.id+'" aria-pressed="'+String(paintUI.tone===t.id)+'">'+t.name+'</button>'
 ).join('')
 const moodHtml=MOODS.map(m=>
  '<button class="chip" data-action="mood:'+m.id+'" aria-pressed="'+String(curMood===m.id)+'">'+m.name+'</button>'
 ).join('')
 const papHtml=PAPERS.map(p=>
  '<button class="chip" data-action="paper:'+p.id+'" aria-pressed="'+String(paintUI.paper===p.id)+'">'+p.name+'</button>'
 ).join('')
 const stampHtml=STAMPS.map(s=>
  '<button class="chip" data-action="stamp:'+s.id+'" aria-pressed="'+String(paintUI.stamp===s.id)+'">'+s.name+'</button>'
 ).join('')+(art.trail?btn('unstamp','Remove trail','chip'):art.solvedTrail?btn('stamp','Trail stamp','chip'):'')
 drawer.innerHTML=
  '<div class="studioRow"><span class="studioLabel">Palette</span>'+palHtml+'</div>'+
  '<div class="studioRow"><span class="studioLabel">Tone</span>'+toneHtml+btn('mirror','Mirror (X)','chip')+'</div>'+
  '<div class="studioRow"><span class="studioLabel">Mood</span>'+moodHtml+'</div>'+
  '<div class="studioRow"><span class="studioLabel">Paper</span>'+papHtml+'</div>'+
  '<div class="studioRow"><span class="studioLabel">Stamps</span>'+stampHtml+'</div>'+
  '<div class="studioRow"><span class="studioLabel">Studio</span>'+
   btn('nextPrompt',art.prompt?'Another prompt':'Draw a prompt','chip')+
   btn('rinse','Rinse brush','chip')+
   (art.strokes.length?btn('fresh','New sheet','chip'):'')+
  '</div>'
 drawer.querySelector('[data-action="mirror"]')?.setAttribute('aria-pressed',String(!!paintUI.mirror))
}

function renderCritique(){
 const card=$('critiqueCard')
 const show=(current==='paint'&&paintUI?.frame&&paintUI.locks.every(Boolean))||
  (current==='look'&&lastCritique)
 card.hidden=!show
 if(!show)return
 const c=lastCritique||critiquePainting(work.sheet,art)
 lastCritique=c
 card.innerHTML=
  '<div class="ctitle"><span>“'+c.title+'”</span><span class="cwho">— '+c.who+'</span></div>'+
  '<p class="cnote">'+c.note+'</p>'
}

function renderPortfolio(){
 const strip=$('portfolioStrip')
 const list=art.gallery||[]
 const show=portfolioOpen&&list.length>0&&(current==='paint'||current==='look')
 strip.hidden=!show
 if(!show)return
 strip.innerHTML=list.map((g,i)=>
  '<button class="thumbBtn" data-action="loadArt:'+i+'" title="Load '+g.title+'">'+
   (g.thumb?'<img src="'+g.thumb+'" alt="'+g.title+'">':'')+
   '<span>'+g.title+'</span></button>'
 ).join('')
}

function buttons(){
 let text='',items=''
 const viewButton=()=>btn('view',mark('M2 4h20v16H2z M5 16l4-5 3 3 3-4 4 6 M16 7h1'),'tool','View the hanging picture')
 if(current==='stones'){
  const st=games.stones.info()
  if(!st.won&&!turned)text='Turn the stones to light the house. (Arrows + Space)'
  items='<span class="badge">Path '+st.level+' / '+st.total+' · '+st.moves+'</span>'+
   (st.moves?btn('stoneUndo',mark('M9 5 3 11l6 6 M4 11h10c5 0 7 2 7 8'),'tool','Undo stone turn (Z)'):'')+
   (!st.won?btn('stoneHint','Hint','','Highlight a tile to turn'):'')+
   btn('stoneReset','Reset','','Reset this path')+
   btn('next','Another path')+
   (art.solvedTrail?btn('stamp',art.trail?'Change stamp':'Stamp painting','main'):'')
 }else if(current==='ritual'){
  if(!clinked)text='Slide the cups together, or tap a spoon to stir crema.'
  items=btn('raise0','A','cupSeat')+btn('raise1','L','cupSeat')+
   '<div class="ritualStirBar">'+
    btn('stir0','Stir left','','Stir left espresso (S)')+
    btn('stir1','Stir right','','Stir right espresso (J)')+
   '</div>'
 }else if(current==='look'){
  items=(art.gallery?.length?btn('togglePortfolio','Portfolio ('+art.gallery.length+')'):'')+
   (art.hung?.strokes?.length?btn('replay',replaying?'Replaying…':'Replay','','Replay painting time-lapse'):'')+
   btn('print','Save print')+
   btn('fresh','New sheet')+
   btn('return','Back to table','main')
 }else{
  const {frame,active,width,locks,colors:seatColors,tool:curTool,stamp,eyedropper,frameStyle,canRedo}=paintUI
  if(frame){
   studioOpen=false
   portfolioOpen=false
   if(!locks.every(Boolean)){
    text='Slide both sides in (or press A and L). Pick a frame finish below.'
    for(let i=0;i<2;i++){
     const side=i?'right':'left',key=i?'L':'A'
     items+=btn('grip'+i,locks[i]?mark('M4 12l5 5 11-11'):'<kbd>'+key+'</kbd>'+icon('arrow'),'railGrip',
      locks[i]?'The '+side+' side is in place':'Fit the '+side+' side ('+key+')')
    }
    items+=FRAMES.map(f=>btn('frameStyle:'+f.id,f.name,'',f.name+' frame')).join('')
   }else{
    lastCritique=critiquePainting(work.sheet,art)
    text=pending?'Replace the picture in the '+names[art.hung.place].toLowerCase()+'?':'Where should it hang?'
    items=pending?btn('cancel','Keep')+btn('confirm','Replace','main'):
     Object.entries(names).map(([k,v])=>btn('hang'+k,v,'main','Hang in the '+v.toLowerCase())).join('')
   }
   items=btn('edit','Edit')+items+(art.hung&&!pending?viewButton():'')
  }else{
   const hasStrokes=art.strokes.length>0
   if(!hasStrokes)text='Pick a color, then drag on the paper. Try the mixing well or tool rack.'
   else if(active.filter(Boolean).length===1&&!paintUI.soloWarned)text='Use both brushes — or click Frame twice to frame solo.'
   else if(stamp)text='Tap the paper to place a '+stamp+' woodblock stamp.'
   else if(eyedropper)text='Tap the paper to sample a color.'
   for(let i=0;i<2;i++){
    const side=camera.aspect<.77?(i?'Bottom':'Top'):(i?'Right':'Left'),key=i?'L':'A'
    items+='<span class="merge">'+btn('brush'+i,'<i class="dot" style="background:'+seatColors[i]+'"></i><span class="key">'+key+'</span>','',side+' brush ('+key+')')
    if(active[i])items+=btn('undo'+i,mark('M9 5 3 11l6 6 M4 11h10c5 0 7 2 7 8'),'tool','Undo '+side.toLowerCase()+' stroke (Z)')
    if(canRedo?.[i])items+=btn('redo'+i,mark('M15 5l6 6-6 6 M20 11H10c-5 0-7 2-7 8'),'tool','Redo '+side.toLowerCase()+' stroke (Y)')
    items+='</span>'
   }
   items+='<span class="toolsGroup">'
   for(const t of TOOLS){
    items+=btn('tool:'+t.id,mark(toolIcons[t.id],1.7),'tool',t.name+' ('+t.key+') — '+t.tip)
   }
   const nib=width>=44?'Broad':width>=20?'Medium':'Fine'
   items+=btn('size',mark('M4 16 Q11 9 20 8',width*.14+1),'tool',nib+' size. Change ([ / ])')
   items+=btn('eyedropper',mark('M19 5l-3-3-3 3 3 3z M13 5l-8 8-2 5 5-2 8-8'),'tool','Eyedropper (E)')
   items+='</span>'
   items+=btn('toggleStudio','Studio','','Palettes, papers, stamps & prompts')
   if(art.gallery?.length)items+=btn('togglePortfolio','Saved','wide','Saved paintings portfolio')
   if(hasStrokes)items+=btn('frame','Frame','main')
   if(art.hung)items+=viewButton()
   if(hasStrokes)items+=btn('print',mark('M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4'),'tool wide','Save print')
  }
 }
 if($('hint').textContent!==text)$('hint').textContent=text
 const focused=document.activeElement?.dataset.action
 $('actions').innerHTML=items
 if(current==='paint'&&paintUI){
  for(const el of $('actions').querySelectorAll('button[data-action^=brush]'))el.setAttribute('aria-pressed',String(el.dataset.action==='brush'+paintUI.focus))
  for(const el of $('actions').querySelectorAll('button[data-action^="frameStyle:"]'))el.setAttribute('aria-pressed',String(el.dataset.action==='frameStyle:'+paintUI.frameStyle))
  for(const el of $('actions').querySelectorAll('button[data-action^="tool:"]')){
   el.setAttribute('aria-pressed',String(!paintUI.stamp&&!paintUI.eyedropper&&el.dataset.action==='tool:'+paintUI.tool))
  }
  $('actions').querySelector('[data-action="eyedropper"]')?.setAttribute('aria-pressed',String(!!paintUI.eyedropper))
  $('actions').querySelector('[data-action="toggleStudio"]')?.setAttribute('aria-pressed',String(studioOpen))
  $('actions').querySelector('[data-action="togglePortfolio"]')?.setAttribute('aria-pressed',String(portfolioOpen))
 }
 renderPromptPill()
 renderStudioDrawer()
 renderCritique()
 renderPortfolio()
 railButtons()
 if(focused)$('actions').querySelector('[data-action="'+focused+'"]')?.focus({preventScroll:true})
}
function railButtons(){
 for(const el of $('actions').querySelectorAll('.railGrip')){
  const i=+el.dataset.action.at(-1),side=i?1:-1
  el.disabled=!!paintUI.locks[i]
  const anchor=new T.Vector3(side*(el.disabled?.423:.55),.045,.293).add(table.position).project(camera)
  el.style.left=Math.max(34,Math.min(innerWidth-34,(1+anchor.x)*innerWidth/2))+'px'
  el.style.top=Math.min(innerHeight-58,(1-anchor.y)*innerHeight/2+27)+'px'
 }
}
function seatButtons(layout=false){
 if(current!=='ritual')return
 const portrait=camera.aspect<.77
 for(let i=0;i<2;i++){
  const key=i?'L':'A',side=i?1:-1
  const button=$('actions').children[i]
  if(!button||!button.classList.contains('cupSeat'))continue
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
  button.style.top=Math.max(86,Math.min(innerHeight-76,y))+'px'
 }
}
function stopReplay(){
 if(replayTimer){clearInterval(replayTimer);replayTimer=null}
 if(replaying){replaying=false;if(art.hung)saved.draw(art.hung)}
}
function startReplay(){
 if(!art.hung?.strokes?.length)return
 stopReplay()
 replaying=true;buttons()
 const all=art.hung.strokes
 const base={...art.hung,strokes:[],trail:null}
 saved.draw(base)
 let idx=0
 const stepMs=Math.max(85,Math.min(360,Math.floor(4200/all.length)))
 replayTimer=setInterval(()=>{
  if(current!=='look'||idx>=all.length){
   stopReplay();buttons();return
  }
  base.strokes.push(all[idx++])
  if(idx===all.length)base.trail=art.hung.trail
  saved.draw(base)
  sound('brush',.18)
 },stepMs)
}
function mode(next){
 stopReplay()
 for(const id of pointers)games[current]?.up(id,true)
 pointers.clear();pending='';studioOpen=false;portfolioOpen=false
 current=next
 $('pair').dataset.scene=view.dataset.scene=next
 view.setAttribute('aria-label',next==='look'?'Painting in the '+names[art.hung.place].toLowerCase():modes[next]+'. Open How to play for controls.')
 for(const [id,g] of Object.entries(groups))g.visible=next===id
 for(const [id,g] of Object.entries(frames))g.visible=next==='look'&&id===art.hung?.place
 if(next==='look'){
  saved.draw(art.hung)
  frames[art.hung.place]?.userData.setStyle?.(art.hung.frameStyle||'larch')
  lastCritique=critiquePainting(saved.sheet,art.hung)
 }else{
  lastCritique=null
 }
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
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.56,.62/aspect)/.926))
 }else{
  const near=innerHeight<520,portrait=aspect<.77
  games.paint.portrait(portrait)
  const along=portrait&&current!=='paint'
  // Slightly wider framing on desktop in paint mode so the top tool rack & water jar breathe
  camera.position.copy(table.position).add(
   along?new T.Vector3(.26,1.42,0):
   portrait?new T.Vector3(0,1.46,.22):
   new T.Vector3(0,1.32,.70)
  )
  camera.lookAt(table.position.clone().add(new T.Vector3(0,0,current==='paint'&&!portrait?-.045:0)))
  const boardHeight=current==='stones'&&innerHeight<700?.84:.80
  const half=portrait?Math.max(along?boardHeight:.66,(along?.406:paintUI?.frame?.655:.50)/aspect):Math.max(near?.55:.535,.755/aspect)
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(half/1.445))
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 seatButtons(true);railButtons()
}
function print(){
 const src=(current==='look'?saved:work).sheet
 const out=document.createElement('canvas')
 out.width=src.width;out.height=src.height
 const ctx=out.getContext('2d')
 ctx.drawImage(src,0,0)
 // Subtle hand-signed corner mark on exported print
 ctx.save()
 ctx.font='italic 500 20px Georgia, serif'
 ctx.fillStyle='rgba(58,40,26,0.58)'
 ctx.textAlign='right'
 ctx.fillText('Casa d’Alpe · '+new Date().toLocaleDateString('en-US',{month:'short',year:'numeric'}),out.width-28,out.height-22)
 ctx.restore()
 const a=document.createElement('a')
 a.href=out.toDataURL('image/png');a.download='Casa-dAlpe-'+Date.now()+'.png';a.click()
}
function hang(place){
 const before=art.hung
 const crit=critiquePainting(work.sheet,art)
 art.hung={
  strokes:structuredClone(art.strokes),
  blank:art.blank,
  paper:art.paper||'hills',
  palette:art.palette||'autumn',
  frameStyle:art.frameStyle||'larch',
  prompt:art.prompt||'',
  trail:art.trail,
  place,
  title:crit.title
 }
 archiveCurrent(work.sheet)
 if(!save()){art.hung=before;return}
 sound('hammer',.68);mode('look')
}
function command(a){
 if(!a)return
 if(games[a]){sound('paper',.54);mode(a);return}
 if(a==='view')return mode('look')
 if(a==='return')return mode('paint')
 if(a==='print')return print()
 if(a==='toggleStudio'){studioOpen=!studioOpen;portfolioOpen=false;buttons();return}
 if(a==='togglePortfolio'){portfolioOpen=!portfolioOpen;studioOpen=false;buttons();return}
 if(a==='replay'){startReplay();return}
 if(a.startsWith('mood:')){
  const m=MOODS.find(x=>x.id===a.slice(5))
  if(m){curMood=m.id;state.hour=m.hour;game.apply();notebook.visible=false;sound('paper',.32);buttons()}
  return
 }
 if(a==='stoneHint'){if(!games.stones.hint())caption('Every stone is already aligned.');return}
 if(a==='nextPrompt'){
  const idx=PROMPTS.indexOf(art.prompt)
  art.prompt=PROMPTS[(idx+1)%PROMPTS.length]
  sound('paper',.34);save();buttons();return
 }
 if(a==='clearPrompt'){art.prompt='';save();buttons();return}
 if(a.startsWith('loadArt:')){
  const entry=art.gallery?.[+a.slice(8)]
  if(!entry)return
  art.strokes=structuredClone(entry.strokes||[])
  art.paper=entry.paper||(entry.blank?'plain':'hills')
  art.blank=art.paper==='plain'
  art.palette=entry.palette||'autumn'
  art.frameStyle=entry.frameStyle||'larch'
  art.trail=entry.trail||null
  art.locks=[0,0]
  portfolioOpen=false;games.paint.reset();save();sound('paper',.48)
  mode('paint');caption('Loaded “'+entry.title+'”');return
 }
 if(a==='stamp'||a==='unstamp'){
  art.trail=a==='stamp'?art.solvedTrail:null
  work.draw(art);save();sound('wood',.65);mode('paint');return
 }
 if(a==='fresh'){
  if(current==='look'){
   archiveCurrent(saved.sheet)
  }else if(art.strokes.length&&JSON.stringify(art.hung?.strokes)!==JSON.stringify(art.strokes)&&pending!=='fresh'){
   pending='fresh';caption('Choose New sheet again to save & start fresh.');return
  }else{
   archiveCurrent(work.sheet)
  }
  art.strokes=[];art.trail=null;art.locks=[0,0];art.frameStyle='larch';pending=''
  studioOpen=false;portfolioOpen=false
  games.paint.reset();save();return mode('paint')
 }
 if(a==='next'){games.stones.reset();solved=false;buttons();sound('schist',.6);return}
 if(a==='stoneUndo'){games.stones.undo();buttons();return}
 if(a==='stoneReset'){games.stones.restart();solved=false;buttons();sound('schist',.48);return}
 if(a==='stir0'||a==='stir1'){games.ritual.stir(+a.at(-1));return}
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
 if(current==='paint'){
  pending=''
  if(a.startsWith('stamp:')||a==='rinse')studioOpen=false
  games.paint.action(a);position()
 }
}
$('back').insertAdjacentHTML('afterbegin',icon('arrow').replace('<svg ','<svg style="transform:rotate(180deg)" '))
if(window.CASA_ART)$('back').hidden=true
$('act').innerHTML=Object.entries(modes).map(([id,name])=>btn(id,name)).join('')
$('music').innerHTML=icon('audio')
$('how').innerHTML=icon('help')
$('how').onclick=()=>{
 $('topic').textContent=modes[current]||'Your painting'
 const tips={
  paint:[
   'Pick from 5 tools on the top wooden rack or dock (keys 1–5): Bristle brush, Watercolor Wash, Impasto Palette Knife, Alpine Charcoal, and Blending Sponge.',
   'Click a paint pot to load it. Click a porcelain mixing well to blend custom pigments together, or tap the glass water jar to rinse clean.',
   'Open Studio for 4 seasonal alpine palettes, 5 paper underdrawings, carved woodblock stamps, and sketchbook prompts. E picks any color straight from the paper.',
   'Z undoes and Y redoes for the active brush. Click Frame (both hands or solo on second click) to pick Larch, Chestnut, Gilded, or Linen mat framing and read a neighbor’s note.'
  ],
  look:[
   'Your finished painting hangs inside the building or tent with natural woven canvas lighting. Choose Save print to download a signed PNG.',
   'New sheet archives this work into your Portfolio strip so you can revisit and re-load past paintings anytime.'
  ],
  ritual:[
   'Slide a cup to the middle to wait for the other cup, or press A and L.',
   'Tap a spoon (or press S / J) to stir the espresso crema. Tap a cup to sip or a tart for a bite.'
  ],
  stones:[
   'Tap a stone to turn it, or navigate with Arrow keys / WASD and press Space. Z undoes the last turn.',
   'Connect the tent to the stone house to light the windows and start the chimney smoke, then stamp the trail onto your painting.'
  ]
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
 if(studioOpen){studioOpen=false;buttons()}
 const p=point(e);if(!p)return
 if(current==='stones'&&!turned&&Math.abs(p.x)<.37&&Math.abs(p.z)<.24){
  turned=true;$('hint').textContent=''
 }
 pointers.add(e.pointerId);view.setPointerCapture(e.pointerId);games[current].down(e.pointerId,p.x,p.z,e.pressure,e.pointerType==='touch')
}
view.onpointermove=e=>{
 const p=point(e);if(!p)return
 if(!pointers.has(e.pointerId)){
  games[current]?.hover?.(p.x,p.z)
  return
 }
 games[current]?.move(e.pointerId,p.x,p.z,e.pressure)
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
 if(pointers.delete(e.pointerId))games[current]?.up(e.pointerId,e.type!=='pointerup')
}
window.addEventListener('keydown',e=>{
 if(!ready||e.repeat||$('guideBook').open)return
 const k=e.key.toLowerCase()
 if(k==='m')return $('music').click()
 if(k==='?')return $('how').click()
 if(k==='escape'){if(studioOpen||portfolioOpen){studioOpen=portfolioOpen=false;buttons()}else mode('paint');return}
 if((e.ctrlKey||e.metaKey)&&k==='z'&&current==='paint'){e.preventDefault();start();games.paint.key(e.shiftKey?'y':'z',true);return}
 if((e.ctrlKey||e.metaKey)&&k==='y'&&current==='paint'){e.preventDefault();start();games.paint.key('y',true);return}
 if(['a','l','1','2','3','4','5','e','x','z','y','[',']','s','j','w','d',' ','enter','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
  if(current==='stones'&&['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault()
  start();games[current]?.key(k,true)
 }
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
 if(cheersFlash>0)cheersFlash=Math.max(0,cheersFlash-dt*1.8)
 // Living warm alpine lantern flicker modulated by selected atelier lighting mood
 const baseLamp=MOODS.find(m=>m.id===curMood)?.lamp??.36
 light.intensity=baseLamp+.03*Math.sin(elapsed*5.7)*Math.cos(elapsed*3.3)+.14*cheersFlash
 games[current]?.tick?.(dt,elapsed)
 if(notebook.visible)notebook.visible=false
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
 get telemetry(){return {
  ready,current,cups:games.ritual.report(),strokes:art.strokes.map(s=>s.seat),
  locks:art.locks,hung:art.hung?.place,solved,errors,status,audio:audioEvents(),
  tool:paintUI?.tool,palette:paintUI?.palette,paper:paintUI?.paper,
  frameStyle:paintUI?.frameStyle,galleryCount:art.gallery?.length||0
 }},
 command,
 project(x,z,y=0){const p=new T.Vector3(x,y,z).add(table.position).project(camera);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]},
 clay:game.setClayMode
}
T.DefaultLoadingManager.onLoad=()=>{if(!ready)requestAnimationFrame(frame)}
