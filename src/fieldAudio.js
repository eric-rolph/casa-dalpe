import {muffle} from './leaves.js'
// Dry mono sources. See public/assets/valle-recordings.txt for locations and licences.
const counts={robin:2,blackbird:3,greatTit:2,crickets:2,owl:1,wolf:1,marmot:1,buzzard:1}
const between=(a,b)=>a+Math.random()*(b-a)
export function soundscape(ac,bus){
 const bank=new Map(),live=new Set(),errors=[],recent=[],last={}
 let next=0,bed=0,far=0,previous='',check=0,quiet=false
 async function load(key){
  const path='./assets/valle-'+key+'.mp3'
  try{
   const file=await fetch(window.CASA_ART?.[path]||path)
   if(!file.ok)throw Error(file.status)
   bank.set(key,await ac.decodeAudioData(await file.arrayBuffer()))
  }catch{errors.push(key)}
 }
 for(const [species,count] of Object.entries(counts))for(let i=1;i<=count;i++)load(species+'-'+i)
 function play(site,strength,loop=false){
  const {species}=site,t=ac.currentTime
  const names=Array.from({length:counts[species]},(_,i)=>species+'-'+(i+1)).filter(k=>bank.has(k))
  if(!names.length)return 0
  const choices=names.length===1?names:names.filter(k=>k!==last[species])
  const key=last[species]=choices[Math.floor(Math.random()*choices.length)],buffer=bank.get(key)
  const source=ac.createBufferSource(),gain=ac.createGain(),fade=ac.createGain(),pan=ac.createStereoPanner(),lp=ac.createBiquadFilter()
  const end=t+buffer.duration,ramp=loop?2.2:.055
  source.buffer=buffer
  gain.gain.value=0
  fade.gain.setValueAtTime(0,t).linearRampToValueAtTime(1,t+ramp).setValueAtTime(1,end-ramp).linearRampToValueAtTime(0,end)
  source.connect(lp).connect(pan).connect(gain).connect(fade).connect(bus)
  const voice={site,source,strength,gain,pan,lp,loop,stopping:false}
  live.add(voice)
  source.onended=()=>{live.delete(voice);for(const node of [source,lp,pan,gain,fade])node.disconnect()}
  source.start()
  recent.push({key,at:+t.toFixed(2),id:site.id});if(recent.length>16)recent.shift()
  return buffer.duration
 }
 function tick(sky,inside,roof,{camera,birds,noise,title,working,zone},mute){
  const open=muffle(inside&&zone!=='tent'&&zone)
  const t=ac.currentTime
  if(t<check)return
  check=t+.075
  const wet=!!(sky.rain||sky.flakes),winter=sky.index===1,night=!!sky.night,dawn=sky.daylight===.57
  const silent=!!(mute||title||document.hidden||wet)
  const warm=!silent&&sky.snow<.06&&!sky.fog&&(sky.index===3||sky.index===0&&(sky.day%32<=1||sky.day%32>=28))
  const chorus=warm&&!dawn&&(sky.daylight<1||sky.index===3)
  const mood=[silent,night,winter,dawn].join('/')
  if(mood!==previous){
   next=t+between(1.8,3.6);far=t+(night?between(5,13):between(22,47))
   previous=mood
  }
  quiet=silent
  const perched=birds.singers(),{x,z}=camera.position
  if(!chorus)bed=0
  else if(t>=bed)bed=t+Math.max(1,play({species:'crickets',x:8,z:9},.036,true)-2.2)
  if(!silent&&!night&&noise<.6&&t>=next){
   // Give near perches preference without letting a single bird dominate the morning.
   const ranked=perched.map(p=>({p,cost:Math.hypot(x-p.x,z-p.z)+between(0,13)+(last.id===p.id?12:0)}))
   ranked.sort((a,b)=>a.cost-b.cost)
   const p=ranked[0]?.p,d=p&&play(p,p.species==='greatTit'?.184:.158)
   if(d){birds.sing(p.id,d);last.id=p.id}
   next=t+(d?d+(winter?between(21,41):dawn?between(5,12):between(11,24)):1)
  }
  if(!silent&&t>=far&&noise<.6){
   if(night){
    const wolf=Math.random()<(winter?.43:.18)
    play(wolf?{species:'wolf',x:-55,z:-61}:{species:'owl',x:36,z:-24},wolf?.14:.113)
   }else if(!winter&&!sky.fog&&sky.daylight>0&&next>t+4){
    const marmot=sky.daylight===1&&sky.index!==0&&Math.random()<.61
    play(marmot?{species:'marmot',x:-35,z:41}:{species:'buzzard',x:42,z:-58},.115)
   }
   far=t+between(52,112)
  }
  const m=camera.matrixWorld.elements,span=Math.hypot(m[0],m[2])||1
  for(const v of live){
   if(v.stopping)continue
   const p=v.site
   if(silent||(v.loop?!chorus:p.id!=null?!perched.some(q=>q.id===p.id):night!==['wolf','owl'].includes(p.species)||(!night&&winter))){
    v.stopping=true;v.gain.gain.setTargetAtTime(0,t,.066);v.source.stop(t+.36);continue
   }
   const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
   const distance=p.id!=null?1/(1+(d/13)**1.65):v.loop?1/(1+(d/21)**2):.78
   const volume=v.strength*distance*(inside?.38/(1+.1*roof)*open:1)*(working?.68:1)*(1-.54*noise)*(sky.fog?.74:1)
   v.gain.gain.setTargetAtTime(volume,t,.095)
   v.pan.pan.setTargetAtTime((dx*m[0]+dz*m[2])/(span*Math.max(2,d))*(v.loop?.34:.83),t,.095)
   v.lp.frequency.setTargetAtTime(inside?2350*open:v.loop?7200:Math.max(3250,9400-d*127),t,.14)
  }
 }
 return {tick,report:()=>({loaded:bank.size,errors,quiet,recent,active:[...live].filter(v=>!v.stopping).map(v=>[v.site.species,+v.gain.gain.value.toFixed(4),+v.pan.pan.value.toFixed(2)])})}
}
