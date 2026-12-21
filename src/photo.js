import {key,climate,hours,seasons,sum} from './life.js'
import {icon} from './ui.js'

const storage=key+'.photos',capacity=10
const pad=n=>String(n).padStart(2,'0')
const label=p=>`Day ${p.day+1} · ${seasons[p.season]} · ${hours[p.hour]}`
const mounts=[1,1.5,2,3]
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

// Copy the viewfinder rectangle immediately after the final WebGL pass. The HUD
// and framing guides live in the DOM and never appear on the print.
function print(canvas,frame){
 const c=canvas.getBoundingClientRect(),f=frame.getBoundingClientRect()
 const x=canvas.width/c.width,y=canvas.height/c.height
 const w=f.width*x,h=f.height*y
 const paper=document.createElement('canvas')
 let scale=Math.min(1,1200/Math.max(w,h))
 // Leave room for the game save and sketches, even for high-detail foliage.
 for(const quality of [.86,.8,.75,.7,.65,.58]){
  paper.width=Math.max(1,Math.round(w*scale))
  paper.height=Math.max(1,Math.round(h*scale))
  const ctx=paper.getContext('2d',{alpha:false})
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(canvas,(f.left-c.left)*x,(f.top-c.top)*y,w,h,0,0,paper.width,paper.height)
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
  <header><div><small>Valle Maira</small><b></b></div>
   <button class="glass" data-photo="grid" aria-label="Composition grid" title="Composition grid" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M8 3v18m8-18v18M3 8h18M3 16h18"/></svg></button>
   <button class="glass" data-photo="exit" aria-label="Put away camera" title="Put away camera (V)"><span>Put away</span>${icon('close')}</button>
  </header>
  <div class="finder-frame"><i></i><i></i><i></i><i></i><div class="finder-center"></div></div>
  <footer>
   <div class="lens-bank glass" role="group" aria-label="Optical zoom">${mounts.map((m,i)=>`<button data-photo="lens" data-lens="${i}" aria-label="Zoom ${m} times">${m}×</button>`).join('')}</div>
   <button class="trip" data-photo="trip" aria-label="Take photo" title="Take photo (Space)"></button>
   <button class="glass roll" data-photo="album">${imageTag}<img alt="" hidden><span>Album <b></b></span></button>
  </footer>
  <div class="finder-hint">Drag to frame &nbsp; · &nbsp; Space to take a photo</div>`
 document.body.append(finder)
 const get=q=>finder.querySelector(q)
 const frame=get('.finder-frame')
 const hud=[document.getElementById('hud'),document.getElementById('tools')]
 let roll=readRoll(),stored=true,pending=false,lens=0,baseZoom=1,previous=[]
 const active=()=>!finder.hidden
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
 function count(){
  get('.roll b').textContent=pad(roll.length)+' / '+capacity
  const thumb=get('.roll img')
  thumb.hidden=!roll.length
  if(roll.length)thumb.src=roll.at(-1).src
  else thumb.removeAttribute('src')
  get('.roll svg').style.display=roll.length?'none':''
  get('.finder-hint').textContent=roll.length===capacity?'Album full · Remove a print to make room':'Drag to frame · Space to take a photo'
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
  count();zoom(lens)
 }
 function exit(){
  if(!active())return
  pending=false
  finder.hidden=true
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
  try{src=print(renderer.domElement,frame)}
  catch{return toast('The shutter jammed. Try framing the scene again.')}
  roll.push({day:state.day,hour:state.hour,season:climate(state).index,jobs:sum(state),lens,src})
  save();count()
  sound('snip',.94)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   frame.animate([{backgroundColor:'#0e1515d9'},{backgroundColor:'transparent'}],{duration:230})
   get('.roll img').animate([{transform:'scale(1.7) rotate(-9deg)'},{transform:'scale(1) rotate(0)'}],{duration:310})
  }
 }
 finder.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  btn.blur()
  switch(btn.dataset.photo){
   case 'exit':return exit()
   case 'trip':return trip()
   case 'album':return album()
   case 'grid':return btn.setAttribute('aria-pressed',String(frame.classList.toggle('thirds')))
   case 'lens':return zoom(+btn.dataset.lens)
  }
 }
 window.addEventListener('keydown',e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Tab'||(finder.contains(e.target)&&['Enter','Space'].includes(e.code)))return
  if(!['KeyV','Escape','Space','Enter','Equal','Minus','NumpadAdd','NumpadSubtract','KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyZ','KeyX'].includes(e.code))return
  e.stopImmediatePropagation()
  e.preventDefault()
  if(e.repeat)return
  switch(e.code){
   case 'KeyV':case 'Escape':return exit()
   case 'Space':case 'Enter':return trip()
   case 'Equal':case 'NumpadAdd':return zoom(lens+1)
   case 'Minus':case 'NumpadSubtract':return zoom(lens-1)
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
   return `<figure><img alt="Valle Maira, ${label(p)}" src="${p.src}">
    <figcaption><b>${label(p)}</b><span>${p.jobs} / 80 repairs &nbsp; · &nbsp; ${mounts[p.lens]}×</span></figcaption></figure>`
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
     ${p?`<a href="${p.src}" download="${file}">Download${pin>=0?' '+pad(selected+1):''}</a><button data-act="remove">Remove${pin>=0?' '+pad(selected+1):''}</button>`:''}`}
    </div>
    <div class="print-foot">${roll.length} / ${capacity} &nbsp; · &nbsp; ${stored?'Saved in this browser':'Changes for this visit only'}${pin>=0?' · Comparing '+pad(pin+1)+' with '+pad(selected+1)+'. Choose a print for the right side.':''}</div>`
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
  roll=[];lens=0
  save();count()
 }
 return {open,active,exit,draw,expose,album,reset}
}
