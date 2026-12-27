import * as T from 'three'
import {audioStart} from '../../src/sound.js'
import {looseWorld} from './loose.js'
import {room} from './room.js'
import {dusty} from './dust.js'

// The page round the three toys: a canvas, a pointer, and dust.
const canvas=document.querySelector('canvas'),names=[...document.querySelectorAll('button')],{min,max,atan2,PI}=Math
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const loose=await looseWorld(),R=room({loose,renderer,aspect:innerWidth/innerHeight})
let sharp=min(devicePixelRatio||1,2)
const size=()=>{const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(sharp);renderer.setSize(w,h,false);R.resize(w/h)}
size();addEventListener('resize',size)
const dust=dusty(R)

// ── One pointer, and a second finger that turns ──────────────────────────
const at=new Map();let first=null,angle=0
const uv=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]}
const between=()=>{const [a,b]=[...at.values()];return atan2(b[1]-a[1],b[0]-a[0])},px=e=>[e.clientX,e.clientY]
canvas.addEventListener('pointerdown',e=>{
 // The right button turns over what is in the hands.
 if(e.pointerType==='mouse'&&e.button){if(e.button===2)R.flip();return}
 audioStart(false);try{canvas.setPointerCapture(e.pointerId)}catch{}at.set(e.pointerId,px(e));e.preventDefault()
 if(at.size===1){first=e.pointerId;R.press(...uv(e),e.pointerType!=='mouse')}
 else if(at.size===2){angle=between();if(R.hold==='toy'&&R.toy.held)R.rest()}
})
canvas.addEventListener('pointermove',e=>{
 if(!at.has(e.pointerId)){if(e.pointerType==='mouse')R.point(...uv(e));return}
 at.set(e.pointerId,px(e))
 if(at.size===2){const a=between();let d=a-angle;d-=2*PI*Math.round(d/(2*PI));angle=a;R.turn(-d);return}
 if(e.pointerId!==first)return
 // Every step of the hand counts, also those between two pictures.
 for(const c of e.getCoalescedEvents?.().slice(-6)||[])R.point(...uv(c),e.pointerType!=='mouse')
 R.point(...uv(e),e.pointerType!=='mouse')
})
const gone=e=>{if(!at.delete(e.pointerId))return;if(e.pointerId===first){first=null;R.release()}}
canvas.addEventListener('pointerup',gone);canvas.addEventListener('pointercancel',gone);canvas.addEventListener('lostpointercapture',gone)
canvas.addEventListener('contextmenu',e=>e.preventDefault())
// A notch is a quarter turn. A trackpad sends many small ones: enough of them
// make one, and as long as they run on without a rest no second one follows.
let rolled=0,lately=-1e9,seen=-1e9,spent=false
canvas.addEventListener('wheel',e=>{
 e.preventDefault();const d=(e.deltaY||e.deltaX)*(e.deltaMode?33:1),t=e.timeStamp||performance.now();if(!R.toy.quarter){R.turn(max(-.6,min(.6,-d*.0031)));return}
 const runs=t-seen<140;seen=t;if(!runs){spent=false;rolled=0}
 if(spent&&Math.abs(d)<60||t-lately<90)return;if(rolled*d<0)rolled=0;rolled+=d;if(Math.abs(rolled)>=60){R.quarter(rolled>0?-1:1);rolled=0;lately=t;spent=true}
},{passive:false})
const keys=new Set(),steps={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}
const feet=()=>{let x=0,z=0;for(const k of keys){x+=steps[k][0];z+=steps[k][1]}const l=Math.hypot(x,z)||1;R.me.walk.x=x/l;R.me.walk.z=z/l}
addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='KeyF')&&e.target?.tagName!=='BUTTON'){if(!e.repeat)R.flip();e.preventDefault();return}if(steps[e.code]&&!e.ctrlKey&&!e.metaKey){keys.add(e.code);feet();e.preventDefault()}})
addEventListener('keyup',e=>{if(keys.delete(e.code))feet()})
const still=()=>{keys.clear();feet();at.clear();if(first!==null){first=null;R.release()}}
addEventListener('blur',still);document.addEventListener('visibilitychange',still)
for(const b of names)b.addEventListener('click',e=>{if(e.detail)b.blur?.();audioStart(false);still();R.go(b.dataset.to);for(const o of names)o.setAttribute('aria-pressed',o===b)})

// ── What a press would do here ───────────────────────────────────────────
const SHAPES={take:'grab',turn:'move',hold:'grabbing'};let was=''
const shape=()=>{const s=SHAPES[R.shape]||'default';if(s!==was)canvas.style.cursor=was=s}

// ── Pictures ─────────────────────────────────────────────────────────────
let before=performance.now(),slow=0;const took=[]
function frame(now){
 // The clock was read after the picture had begun: the first step may be
 // negative.
 const dt=max(0,min(.05,(now-before)/1000));before=now;R.tick(dt);dust();shape();renderer.render(R.scene,R.camera)
 // Rather a little softer than late.
 took.push(dt*1000);if(took.length>90){const m=took.sort((a,b)=>a-b)[45];took.length=0;slow=m>20?slow+1:0;if(slow>1&&sharp>1){sharp=max(1,sharp*.8);slow=0;size()}}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
window.toys={R,renderer}
