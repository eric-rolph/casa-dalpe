import * as T from 'three'
import {key,climate,hours,seasons,sum} from './life.js'
import {icon} from './ui.js'

const storage=key+'.photos',capacity=18
const pad=n=>String(n).padStart(2,'0')
const label=p=>`Day ${p.day+1} · ${seasons[p.season]} · ${hours[p.hour]}`
const mounts=[1,1.5,2,3]
const FILMS=[
 {id:'natural',name:'Natural',css:''},
 {id:'golden',name:'Golden',css:'sepia(0.24) saturate(1.26) contrast(1.06) brightness(1.03)'},
 {id:'mist',name:'Mist',css:'saturate(0.76) contrast(0.92) brightness(1.06) hue-rotate(-6deg)'},
 {id:'postcard',name:'Postcard',css:'sepia(0.46) contrast(1.08) saturate(0.92) brightness(0.99)'},
 {id:'silver',name:'Silver B&W',css:'grayscale(1) contrast(1.22) brightness(1.03)'}
]
const EV_STEPS=[-1,0,1]
const EV_CSS=['brightness(0.86)','','brightness(1.15)']
const imageTag='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 4h20v16H2zM2 16l5-5 4 4 5-7 6 8M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0"/></svg>'
function valid(p){
 return p&&[p.day,p.hour,p.season,p.jobs,p.lens].every(n=>Number.isSafeInteger(n)&&n>=0)
   &&hours[p.hour]&&seasons[p.season]&&mounts[p.lens]&&typeof p.src==='string'
   &&p.src.length<195000&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(p.src)
}
function readRoll(){
 try{return JSON.parse(localStorage.getItem(storage)||'[]').filter(valid).slice(0,capacity)}
 catch{return []}
}
const combineFilter=(filmIdx,evIdx)=>[FILMS[filmIdx]?.css,EV_CSS[evIdx]].filter(Boolean).join(' ')

// Copy the viewfinder rectangle immediately after the final WebGL pass with active film filter.
function print(canvas,frame,cssFilter=''){
 const c=canvas.getBoundingClientRect(),f=frame.getBoundingClientRect()
 const x=canvas.width/c.width,y=canvas.height/c.height
 const w=f.width*x,h=f.height*y
 const paper=document.createElement('canvas')
 let scale=Math.min(1,1200/Math.max(w,h))
 for(const quality of [.86,.8,.75,.7,.65,.58]){
  paper.width=Math.max(1,Math.round(w*scale))
  paper.height=Math.max(1,Math.round(h*scale))
  const ctx=paper.getContext('2d',{alpha:false})
  ctx.imageSmoothingQuality='high'
  ctx.filter=cssFilter||'none'
  ctx.drawImage(canvas,(f.left-c.left)*x,(f.top-c.top)*y,w,h,0,0,paper.width,paper.height)
  ctx.filter='none'
  const src=paper.toDataURL('image/jpeg',quality)
  if(src.startsWith('data:image/jpeg;')&&src.length<195000)return src
  scale*=.8
 }
 throw new Error('No JPEG available')
}

export function photography({game,walk,sound,state,toast,close,show}){
 const {camera,renderer}=game
 const finder=document.createElement('section')
 finder.id='viewfinder'
 finder.hidden=true
 finder.setAttribute('aria-label','Field camera')
 finder.innerHTML=`
  <header><div><b></b></div>
   <button class="glass ev-btn" data-photo="ev" aria-label="Exposure trim" title="Exposure ([ / ])">EV 0</button>
   <button class="glass" data-photo="grid" aria-label="Composition grid" title="Composition guide (G)" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M8 3v18m8-18v18M3 8h18M3 16h18"/></svg></button>
   <button class="glass" data-photo="exit" aria-label="Put away camera" title="Put away camera (V)">${icon('close')}</button>
  </header>
  <div class="finder-frame"><i></i><i></i><i></i><i></i><div class="finder-center"></div></div>
  <footer>
   <div class="finder-controls">
    <div class="lens-bank glass" role="group" aria-label="Optical zoom">${mounts.map((m,i)=>`<button data-photo="lens" data-lens="${i}" aria-label="Zoom ${m} times">${m}×</button>`).join('')}</div>
    <div class="film-bank glass" role="group" aria-label="Film stock">${FILMS.map((f,i)=>`<button data-photo="film" data-film="${i}" aria-label="${f.name} film">${f.name}</button>`).join('')}</div>
   </div>
   <button class="trip" data-photo="trip" aria-label="Take photo" title="Take photo (Space)"></button>
   <button class="glass roll" data-photo="album">${imageTag}<img alt="" hidden><span>Album <b></b></span></button>
  </footer>
  <div class="finder-hint">Space to shoot · F film · [ ] EV</div>`
 document.body.append(finder)
 const get=q=>finder.querySelector(q)
 const frame=get('.finder-frame')
 const hud=[document.getElementById('hud'),document.getElementById('tools')]
 let roll=readRoll(),stored=true,pending=false,lens=0,film=0,evIdx=1,guideMode=0,baseZoom=1,previous=[]
 const active=()=>!finder.hidden
 const fwd=new T.Vector3(),toVec=new T.Vector3(),wp=new T.Vector3()
 function detectSubject(){
  camera.getWorldDirection(fwd)
  const candidates=[]
  if(game.micio?.root?.visible)candidates.push({obj:game.micio.root,name:'Micio',maxD:14})
  const mapNames={
   Aentry:'Casa del Sole',Bentry:'Casa del Faggio',rest:'Bell tent',
   meadow:'Wildflower meadow',tripod:'Hearth fire',garden:'Kitchen garden'
  }
  for(const sp of game.spots||[]){
   if(sp.id==='guest'&&game.props?.visitorAtTable>=0)candidates.push({pos:sp.pos,name:'Neighbor at table',maxD:16})
   else if(mapNames[sp.id])candidates.push({pos:sp.pos,name:mapNames[sp.id],maxD:24})
  }
  let best=null,bestScore=.86
  for(const c of candidates){
   const p=c.obj?c.obj.getWorldPosition(wp):c.pos
   const d=p.distanceTo(camera.position)
   if(d>.4&&d<c.maxD){
    const dot=toVec.copy(p).sub(camera.position).normalize().dot(fwd)
    if(dot>bestScore){bestScore=dot;best=c.name}
   }
  }
  return best||'Valle Maira ridge'
 }
 function syncFilter(){
  if(active())renderer.domElement.style.filter=combineFilter(film,evIdx)
 }
 function save(){
  try{if(roll.length)localStorage.setItem(storage,JSON.stringify(roll))
   else localStorage.removeItem(storage)
   stored=true
  }catch{stored=false}
  if(!stored)toast('Storage is unavailable. Changes to the album last only for this visit.',4800)
 }
 function zoom(i){
  lens=Math.min(mounts.length-1,Math.max(0,i))
  finder.querySelectorAll('[data-lens]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===lens)))
 }
 function setFilm(i){
  film=(i+FILMS.length)%FILMS.length
  finder.querySelectorAll('[data-film]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===film)))
  syncFilter()
 }
 function setEv(i){
  evIdx=Math.min(2,Math.max(0,i))
  const v=EV_STEPS[evIdx]
  get('.ev-btn').textContent='EV '+(v>0?'+1':v)
  syncFilter()
 }
 function cycleGuide(){
  guideMode=(guideMode+1)%3
  frame.classList.toggle('thirds',guideMode===1)
  frame.classList.toggle('golden',guideMode===2)
  get('[data-photo="grid"]').setAttribute('aria-pressed',String(guideMode>0))
 }
 function count(){
  get('.roll b').textContent=pad(roll.length)+' / '+capacity
  const thumb=get('.roll img')
  thumb.hidden=!roll.length
  if(roll.length)thumb.src=roll.at(-1).src
  else thumb.removeAttribute('src')
  get('.roll svg').style.display=roll.length?'none':''
  get('.finder-hint').textContent=roll.length===capacity?'Album full. Remove a print.':'Space to shoot · F film · [ ] EV'
 }
 function open(){
  if(active())return
  if(!document.getElementById('modal').hidden)close()
  walk.stop()
  previous=hud.map(el=>el.hidden)
  hud.forEach(el=>el.hidden=true)
  document.getElementById('note').hidden=true
  baseZoom=camera.zoom
  finder.hidden=false
  get('header b').textContent=label({day:state.day,hour:state.hour,season:climate(state).index})
  count();zoom(lens);setFilm(film);setEv(evIdx)
 }
 function exit(){
  if(!active())return
  pending=false
  finder.hidden=true
  renderer.domElement.style.filter=''
  hud.forEach((el,i)=>el.hidden=previous[i])
  camera.zoom=baseZoom
  camera.updateProjectionMatrix()
  walk.stop()
 }
 function draw(){
  if(!active()||camera.zoom===baseZoom*mounts[lens])return
  camera.zoom=baseZoom*mounts[lens]
  camera.updateProjectionMatrix()
 }
 function trip(){
  if(roll.length>=capacity)return toast('The album is full. Open it and remove a print to make room.',3200)
  pending=true
 }
 function expose(){
  if(!pending||!active())return
  pending=false
  let src
  const css=combineFilter(film,evIdx)
  try{src=print(renderer.domElement,frame,css)}
  catch{return toast('The shutter jammed. Try framing the scene again.')}
  const subject=detectSubject()
  roll.push({day:state.day,hour:state.hour,season:climate(state).index,jobs:sum(state),lens,film,subject,src})
  save();count()
  sound('snip',.94)
  toast('Captured '+subject+' · '+FILMS[film].name,2100)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   frame.animate([{backgroundColor:'#fff6e0e0'},{backgroundColor:'transparent'}],{duration:220})
   get('.roll img').animate([{transform:'scale(1.7) rotate(-9deg)'},{transform:'scale(1) rotate(0)'}],{duration:310})
  }
 }
 function downloadPostcard(p,idx){
  const img=new Image()
  img.onload=()=>{
   const cv=document.createElement('canvas');cv.width=1280;cv.height=960
   const ctx=cv.getContext('2d')
   ctx.fillStyle='#f6ecd4';ctx.fillRect(0,0,1280,960)
   ctx.strokeStyle='#b59467';ctx.lineWidth=3;ctx.strokeRect(24,24,1232,912)
   const padX=68,padY=64,pw=1144,ph=740
   const ratio=img.width/img.height
   let sx=0,sy=0,sw=img.width,sh=img.height
   if(ratio>pw/ph){sw=img.height*(pw/ph);sx=(img.width-sw)*.5}
   else{sh=img.width/(pw/ph);sy=(img.height-sh)*.5}
   ctx.drawImage(img,sx,sy,sw,sh,padX,padY,pw,ph)
   ctx.strokeStyle='#5a422c44';ctx.lineWidth=2;ctx.strokeRect(padX,padY,pw,ph)
   ctx.fillStyle='#2a261e';ctx.font='italic 500 34px Georgia, serif';ctx.textAlign='left'
   ctx.fillText((p.subject||'Valle Maira ridge')+' · Valle Maira',padX,868)
   ctx.fillStyle='#786349';ctx.font='500 22px Georgia, serif';ctx.textAlign='right'
   ctx.fillText(label(p)+' · '+mounts[p.lens]+'×'+(FILMS[p.film]?.name?' · '+FILMS[p.film].name:''),1280-padX,866)
   const a=document.createElement('a')
   a.href=cv.toDataURL('image/png');a.download=`Casa-dAlpe-Postcard-${pad(idx+1)}.png`;a.click()
  }
  img.src=p.src
 }
 finder.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  btn.blur()
  switch(btn.dataset.photo){
   case 'exit':return exit()
   case 'trip':return trip()
   case 'album':return album()
   case 'grid':return cycleGuide()
   case 'lens':return zoom(+btn.dataset.lens)
   case 'film':return setFilm(+btn.dataset.film)
   case 'ev':return setEv((evIdx+1)%3)
  }
 }
 window.addEventListener('keydown',e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Tab'||(finder.contains(e.target)&&['Enter','Space'].includes(e.code)))return
  if(!['KeyV','Escape','Space','Enter','Equal','Minus','NumpadAdd','NumpadSubtract','KeyF','KeyG','BracketLeft','BracketRight','KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyZ','KeyX'].includes(e.code))return
  e.stopImmediatePropagation()
  e.preventDefault()
  if(e.repeat)return
  switch(e.code){
   case 'KeyV':case 'Escape':return exit()
   case 'Space':case 'Enter':return trip()
   case 'Equal':case 'NumpadAdd':return zoom(lens+1)
   case 'Minus':case 'NumpadSubtract':return zoom(lens-1)
   case 'KeyF':return setFilm(film+1)
   case 'KeyG':return cycleGuide()
   case 'BracketLeft':return setEv(evIdx-1)
   case 'BracketRight':return setEv(evIdx+1)
   default:walk.keys.add(e.code)
  }
 },true)
 function album(){
  exit()
  sound('paper',.55)
  let selected=roll.length-1,pin=-1,removing=false
  show('album','Valle Maira','Photo album','<div id="prints"></div>')
  const book=document.getElementById('prints')
  function page(i){
   const p=roll[i]
   const extra=[p.subject,FILMS[p.film]?.name].filter(Boolean).join(' · ')
   return `<figure><img alt="Valle Maira, ${label(p)}" src="${p.src}">
    <figcaption><b>${extra||label(p)}</b><span>${label(p)} · ${p.jobs} / 80 · ${mounts[p.lens]}×</span></figcaption></figure>`
  }
  function paint(){
   const p=roll[selected]
   const file=p?`Casa-dAlpe-Day-${p.day+1}-${pad(selected+1)}.jpg`:''
   book.innerHTML=`${!p?`<p class="note">Take the first photograph from the overlook, then return when the roofs are finished.</p>`:`
    <div class="photo-mat">${pin>=0?page(pin):''}${page(selected)}</div>
    <div class="negatives" role="group" aria-label="Choose a print">${roll.map((shot,i)=>`<button data-frame="${i}" aria-label="Print ${i+1}, ${label(shot)}" aria-pressed="${i===selected}" ${pin===i?'disabled':''}><img alt="" src="${shot.src}"><span>${pad(i+1)}</span></button>`).join('')}</div>`}
    <div class="print-tools">
     ${removing?`Remove print ${pad(selected+1)}?<button class="action" data-act="keep">Keep</button><button data-act="delete">Yes, remove</button>`:`
     <button class="action" data-act="open">Field camera</button>
     ${roll.length>1?`<button data-act="compare" aria-pressed="${pin>=0}">${pin>=0?'Single view':'Compare'}</button>`:''}
     ${p?`<button data-act="postcard">Postcard PNG</button><a href="${p.src}" download="${file}">Download${pin>=0?' '+pad(selected+1):''}</a><button data-act="remove">Remove${pin>=0?' '+pad(selected+1):''}</button>`:''}`}
    </div>
    <div class="print-foot">${roll.length} / ${capacity} &nbsp; · &nbsp; ${stored?'Saved in this browser':'Changes for this visit only'}${pin>=0?' · Choose a print to compare with '+pad(pin+1):''}</div>`
   const strip=book.querySelector('.negatives')
   if(strip)strip.scrollLeft=strip.children[selected].offsetLeft-(strip.clientWidth-strip.children[selected].clientWidth)/2
   book.closest('.sheet').onscroll?.()
  }
  book.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   if(btn.dataset.frame!=null)selected=Number(btn.dataset.frame)
   removing=btn.dataset.act==='remove'
   switch(btn.dataset.act){
    case 'open':return open()
    case 'postcard':if(roll[selected])downloadPostcard(roll[selected],selected);return
    case 'compare':
     if(pin>=0)pin=-1
     else {
      pin=selected===roll.length-1?0:selected
      selected=roll.length-1
     }
     break
    case 'delete':
     roll.splice(selected,1)
     pin=-1;selected=Math.min(selected,roll.length-1)
     save();count()
     break
   }
   paint()
  }
  paint()
 }
 function reset(){
  exit()
  roll=[];lens=0;film=0;evIdx=1
  save();count()
 }
 return {open,active,exit,draw,expose,album,reset}
}
