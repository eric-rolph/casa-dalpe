import './art.js'
import * as T from 'three'
import {world} from './world.js'
import {audioEvents} from '../sound.js'
import {pointerAt} from './panes.js'
import {fieldbook} from './fieldbook.js'
import {ready} from './stone.js'
import {journeyKey,remember} from '../stays.js'

// The page of the new entry: a canvas, the clock and the pointer. What there
// is to see and to do stands in the list of world.js.
const view=document.getElementById('view'),{hypot,min}=Math
let game,last=0,frames=0,busy=false
// Pictures of surfaces are fetched by whoever needs them, and three counts them.
Object.assign(T.DefaultLoadingManager,{onStart(){busy=true},onLoad(){busy=false}})
game=world(view)
game.road.arrive()
const {walk,hands}=game,book=fieldbook(game,view)

// As sharp as the old game draws it, and no sharper.
const fit=()=>game.resize(innerWidth,innerHeight,min(devicePixelRatio,1.55,2050/innerWidth))
addEventListener('resize',fit);fit()

// The hands are asked first. A finger or a button that finds nothing to take
// hold of turns the head. That goes for every finger, also while another one
// looks about.
let drag=null,press=null,pane=null
const from=e=>drag={id:e.pointerId,x:e.clientX,y:e.clientY}
// On a telephone the lower part of the picture is mostly ground, and a thumb
// that comes down there cannot know what it covers. So nothing is taken before
// it is clear what it wants: a short press is for the hands, and any pull of
// more than a few points for the feet. That goes for full hands as well.
const LOW=.62,PULL=10,SHORT=700
const plain=e=>({pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType,button:0,timeStamp:e.timeStamp})
// A touch on the other side can receive implicit pointer capture. Only a
// press that began in the host's view can drag right across the fold.
const mine=new Set()
// The front page leads back here once somebody has put a hand to something.
let stayed=false
const stay=()=>{if(!stayed){stayed=true;remember(journeyKey)}}
const place=e=>pointerAt(e,game.hostPane,innerWidth,innerHeight,mine.has(e.pointerId))
view.addEventListener('pointerdown',raw=>{
 const e=pointerAt(raw,game.hostPane,innerWidth,innerHeight)
 if(!e||!frames)return
 mine.add(e.pointerId);book.start();stay()
 view.setPointerCapture(e.pointerId)
 if(e.pointerType==='touch'&&e.clientY>=innerHeight*LOW&&!press){press=plain(e);return}
 if(!hands.down?.(e)&&!drag)from(e)
})
view.addEventListener('pointermove',raw=>{
 if(!frames||raw.buttons&&!mine.has(raw.pointerId))return
 const e=place(raw);if(!e)return
 if(press?.pointerId===e.pointerId){
  if(hypot(e.clientX-press.clientX,e.clientY-press.clientY)<=PULL)return
  const p=press;press=null
  // Where another thumb walks already, this one looks.
  if(!walk.down?.(p)){if(!drag)from(e);return}
 }
 if(walk.move?.(e))return
 // Another finger may hold something meanwhile. With a thing in the hand every
 // press is one to set it down, until it moves. Then it is one to look.
 if(drag?.id!==e.pointerId){if(hands.move?.(e)==='look'&&!drag)from(e);return}
 const k=e.pointerType==='touch'?-.005:.0044
 walk.aim((e.clientX-drag.x)*k,(e.clientY-drag.y)*k);from(e)
})
const release=(raw,lost)=>{
 if(!mine.has(raw.pointerId))return
 const e=place(raw);mine.delete(raw.pointerId)
 if(press?.pointerId===e.pointerId){const p=press;press=null;if(!lost&&!(e.timeStamp-p.timeStamp>SHORT)&&hands.down?.(p))hands.up?.(p,false);return}
 if(drag?.id===e.pointerId)drag=null;else if(!walk.up?.(e))hands.up?.(e,lost)
}
view.addEventListener('pointerup',e=>release(e,false))
view.addEventListener('pointercancel',e=>release(e,true))
view.addEventListener('lostpointercapture',e=>release(e,true))
view.addEventListener('wheel',raw=>{const e=place(raw);if(e&&hands.wheel?.(e))raw.preventDefault()},{passive:false})
view.addEventListener('contextmenu',e=>e.preventDefault())
// Up and down go, left and right turn. The head nods with the two keys above
// them. E uses what is in the hand or under it, G takes and puts down.
const KEYS={ArrowUp:'KeyW',ArrowDown:'KeyS',PageUp:'ArrowUp',PageDown:'ArrowDown'},name=e=>KEYS[e.code]||e.code
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!frames)return
 stay()
 if(!book.open&&game.tandem.event(e,true)){e.preventDefault();if(!e.repeat)book.start();return}
 if(book.key(e))return
 if(!e.repeat)book.start()
 if((e.code==='KeyE'||e.code==='Space')&&walk.seat?.lying&&!hands.held){
  e.preventDefault();if(!e.repeat)game.daily.emit('sleep')
  return
 }
 walk.keys.add(name(e));if(e.repeat)return
 if(e.code==='KeyE')hands.use?.()||!hands.held&&hands.grab?.();else if(e.code==='KeyG')hands.grab?.()
})
addEventListener('keyup',e=>{
 if(game.tandem.event(e,false))e.preventDefault()
 walk.keys.delete(name(e))
})
addEventListener('blur',()=>{
 for(const pointerId of mine)release({pointerId,clientX:0,clientY:0},true)
 walk.stop();game.tandem.stop()
})

// The sound takes half a second to make, and the first press would stand still
// for it. So it is made here and sleeps until then.
book.start()
// ── The pointer ──────────────────────────────────────────────────────
// An open hand is a promise: here something answers. Everywhere else there is a
// small dot, and while something is pulled the hand is shut.
const fingers='M11 15.5V7.2a1.9 1.9 0 0 1 3.8 0V6a1.9 1.9 0 0 1 3.8 0v1a1.9 1.9 0 0 1 3.7 0v2.3a1.8 1.8 0 0 1 3.6 0v9.2c0 5.4-3 8.7-7.9 8.7-3.7 0-5.7-1.5-7.6-4.8l-3.3-5.6c-.6-1.1-.2-2.2.7-2.7 1-.5 1.9-.2 2.6.7z',fist='M10.2 14.6c0-1.6 1-2.6 2.3-2.6.5-1.3 3-1.6 3.8-.4 1-.9 3-.7 3.6.5 1.3-.6 3 .1 3.1 1.5 1.5-.1 2.6.8 2.6 2.4v3.6c0 4.6-2.8 7.6-7.5 7.6-4.2 0-6-1.8-7.3-4.7l-1.7-3.5c-.7-1.7-.4-3.6 1.1-4.4z'
const drawn=(d,x,y,or)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">${d}</svg>`)}") ${x} ${y},${or}`
const outline=d=>`<path d="${d}" fill="#f7f3ea" stroke="#2b2723" stroke-width="1.5" stroke-linejoin="round"/>`
const shapes={dot:drawn('<circle cx="16" cy="16" r="3" fill="#f7f3ea" fill-opacity=".92" stroke="#2b2723" stroke-opacity=".55" stroke-width="1"/>',16,16,'default'),open:drawn(outline(fingers),17,14,'grab'),shut:drawn(outline(fist),17,17,'grabbing')}
let shape=''
const reticle=document.getElementById('reticle')
function pointer(){
 const a=hands.answer,want=a==='pull'?'shut':a==='take'||a==='seat'?'open':'dot'
 if(want!==shape){shape=want;view.style.cursor=shapes[want];if(reticle)reticle.dataset.state=want==='dot'?'':want}
}

function frame(t){
 requestAnimationFrame(frame)
 if(book.open||!game.open(!busy&&ready())){last=t;return}
 if(!frames&&view.style){view.style.opacity=1;document.getElementById('coming')?.classList?.add('gone')}
 // Behind another page time stands still. Coming back is one short step.
 const dt=T.MathUtils.clamp((t-last)/1000,0,.05);last=t
 game.tick(dt)
 // Subtle kinetic FOV widening while sprinting
 const sprinting=(walk.keys.has('ShiftLeft')||walk.keys.has('ShiftRight'))&&hypot(walk.data.vx||0,walk.data.vz||0)>2.5
 const wantFov=sprinting?63:60
 if(Math.abs(game.camera.fov-wantFov)>.02){
  game.camera.fov+=(wantFov-game.camera.fov)*Math.min(1,dt*7)
  game.camera.updateProjectionMatrix()
 }
 // With the picture divided, or whole again, the same finger is somewhere else.
 // It has to come down anew, or the head would spin.
 if(game.hostPane!==pane){pane=game.hostPane;for(const pointerId of [...mine])release({pointerId,clientX:0,clientY:0},true)}
 game.render();book.frame(dt);if(!(frames++&3))pointer()
}
requestAnimationFrame(t=>{last=t;frame(t)})
// For the tests, as in the old game.
window.app=Object.freeze({get ready(){return frames>2&&ready()},...(new URLSearchParams(location.search).has('review')?{game,audioEvents}:{})})
