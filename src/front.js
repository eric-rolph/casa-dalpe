import {doorstep} from './stays.js'

// The front page. All ways lie in the page itself as links and work without
// this file. In here they only get their day, live studio count, and atmosphere.
const $=id=>document.getElementById(id),first=$('walk'),more=$('others'),cards=$('stays')
const cardOf=id=>cards.querySelector('[data-stay="'+id+'"]')
const told=k=>k?.day?'Day '+k.day+(k.season?' · '+k.season:''):''
const placeNames={A:'House',B:'Workshop',tent:'Tent'}
let door,fetched=''

function tableSummary(){
 try{
  const a=JSON.parse(localStorage.getItem('casa-dalpe.together.v1')||'null')
  if(!a)return ''
  const count=Array.isArray(a.gallery)?a.gallery.length:0
  if(count>0)return count+' painting'+(count===1?'':'s')+' saved'
  if(a.hung?.place&&placeNames[a.hung.place])return 'Painting hung in '+placeNames[a.hung.place]
  if(Array.isArray(a.strokes)&&a.strokes.length)return '1 draft on table'
 }catch{}
 return ''
}

function look(){
 door=doorstep()
 document.body.classList.remove('leaving')
 for(const s of door.all){
  const card=cardOf(s.id);card.classList.toggle('kept',!!s.kept);card.querySelector('small').textContent=told(s.kept)
 }
 const tCard=cardOf('table'),tNote=tableSummary()
 if(tCard){
  tCard.classList.toggle('kept',!!tNote)
  tCard.querySelector('small').textContent=tNote
 }
 first.textContent=door.say
 first.href=cardOf((door.go||door.all[0]).id).getAttribute('href')
 $('chapter').textContent=door.go?.kept?[cardOf(door.go.id).querySelector('b').textContent,told(door.go.kept)].filter(Boolean).join(' · '):''
}
function open(ask){
 cards.classList.toggle('asked',ask)
 if(!cards.open)cards.showModal()
}
first.addEventListener('click',e=>{if(!door.go&&!(e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();open(true)}})
more.addEventListener('click',()=>open(false))
cards.addEventListener('click',e=>{if(e.target===cards||e.target.closest('button'))cards.close()})
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.closest('a[href]'))return
 if(cards.open)cards.close()
 document.body.classList.add('leaving')
})
addEventListener('keydown',e=>{if(e.key==='Enter'&&document.activeElement===document.body&&!e.repeat)first.click()})
addEventListener('pageshow',e=>{if(e.persisted)look()})
addEventListener('storage',look)
look()

// Drifting golden alpine pollen motes & tumbling larch needles + subtle parallax
const reduced=matchMedia?.('(prefers-reduced-motion: reduce)').matches
const view=$('view'),atmo=$('atmo')
if(!reduced&&view){
 addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return
  const px=((e.clientX/innerWidth)-.5)*-18
  const py=((e.clientY/innerHeight)-.5)*-12
  view.style.setProperty('--px',px.toFixed(1)+'px')
  view.style.setProperty('--py',py.toFixed(1)+'px')
 },{passive:true})
}
if(!reduced&&atmo?.getContext){
 const ctx=atmo.getContext('2d')
 let w=1,h=1,last=0
 const fit=()=>{const dpr=Math.min(devicePixelRatio||1,1.5);w=innerWidth;h=innerHeight;atmo.width=w*dpr;atmo.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
 fit();addEventListener('resize',fit)
 const motes=Array.from({length:36},(_,i)=>({
  x:Math.random(),y:Math.random(),r:1+Math.random()*2.2,
  vx:.004+Math.random()*.007,vy:-.003-Math.random()*.006,
  phase:i*1.7+Math.random()*6.28,alpha:.18+Math.random()*.32
 }))
 const needles=Array.from({length:10},(_,i)=>({
  x:Math.random(),y:Math.random(),len:6+Math.random()*7,
  vx:.012+Math.random()*.016,vy:.009+Math.random()*.012,
  ang:Math.random()*6.28,spin:.4+Math.random()*.9,hue:i%2?'#d98d35':'#b85f27'
 }))
 function tick(t){
  requestAnimationFrame(tick)
  if(document.hidden){last=t;return}
  const dt=Math.min(.06,(t-(last||t))/1000);last=t
  ctx.clearRect(0,0,w,h)
  for(const m of motes){
   m.x=(m.x+m.vx*dt+1)%1;m.y=(m.y+m.vy*dt+1)%1
   const sway=Math.sin(t*.0008+m.phase)*10
   const pulse=.65+.35*Math.sin(t*.0018+m.phase)
   const gx=m.x*w+sway,gy=m.y*h
   ctx.fillStyle=`rgba(255,232,168,${(m.alpha*pulse).toFixed(3)})`
   ctx.beginPath();ctx.arc(gx,gy,m.r,0,Math.PI*2);ctx.fill()
  }
  for(const n of needles){
   n.x=(n.x+n.vx*dt+1)%1;n.y=(n.y+n.vy*dt+1)%1;n.ang+=n.spin*dt
   const nx=n.x*w,ny=n.y*h
   ctx.save();ctx.translate(nx,ny);ctx.rotate(n.ang)
   ctx.globalAlpha=.46;ctx.strokeStyle=n.hue;ctx.lineWidth=1.5;ctx.lineCap='round'
   ctx.beginPath();ctx.moveTo(-n.len*.5,0);ctx.lineTo(n.len*.5,0);ctx.stroke()
   ctx.restore()
  }
 }
 requestAnimationFrame(tick)
}

function ahead(){
 const file=!door.go||navigator.connection?.saveData?'':(door.go.id==='journey'?'journey':'game')+'.js'
 if(!file||fetched===file)return
 fetched=file
 const link=document.createElement('link');link.rel='prefetch';link.as='script';link.href='./'+file;document.head.append(link)
}
if(document.readyState==='complete')ahead();else addEventListener('load',ahead)
