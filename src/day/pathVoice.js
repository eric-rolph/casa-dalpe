import {soundBus} from '../sound.js'
import {excerpt} from './pathRecordings.js'

// The landscape owns wind, water and the distant animals. This is a single
// encounter at an actual perch, once per household day. Both routes end at
// the game's master, including its reverb, compressor and visibility mute.
const calls=/^(?:robin[12]|tit[12]|buzzard|jay[012])$/
export function voices(game,book,bus=soundBus){
 const cache=new Map(),fading=new Set(),field=new Map()
 let live=null,pending=null,closed=false

 // Optional handoff at place-sound.play, before source.start(). The first
 // singer finishes its phrase. Never claim the source's onended handler.
 function fieldCall(key,source){
  if(closed||!calls.test(key))return true
  if(live||pending||fading.size)return false
  const end=()=>field.delete(source)
  source.addEventListener('ended',end,{once:true})
  field.set(source,end)
  return true
 }
 function free(v){
  if(live===v)live=null
  fading.delete(v)
  v.source.onended=null
  for(const node of [v.source,v.gain,v.pan,v.cut])node.disconnect()
 }
 function hush(){
  pending=null
  if(!live)return
  const v=live,t=v.ac.currentTime
  fading.add(v);live=null
  v.gain.gain.setTargetAtTime(0,t,.012)
  v.source.stop(t+.06)
 }
 function place(v){
  const p=v.bird.mesh.position,c=game.camera,dx=p.x-c.position.x,dz=p.z-c.position.z
  const d=Math.hypot(dx,dz),t=v.ac.currentTime,m=c.matrixWorld.elements
  const side=(m[0]*dx+m[2]*dz)/(Math.hypot(m[0],m[2])||1)/Math.max(1.5,d)
  const back=Math.max(0,(m[8]*dx+m[10]*dz)/Math.max(1,d))
  // Match the landscape's low pass as the listener crosses the threshold.
  // The blackbird excerpt measures roughly 3 dB louder than the robin.
  const room=!!game.walk.data.room,base=v.bird.species==='robin'?.155:.111
  const loud=base*(room?.34/.72:1)/(1+(d/8)**1.72)
  const cut=room?950:Math.max(3500,11900-d*405)*(1-.35*back)
  v.pan.pan.setTargetAtTime(side*.81,t,.055)
  v.gain.gain.setTargetAtTime(loud,t,.075)
  v.cut.frequency.setTargetAtTime(cut,t,.09)
 }
 function eligible(bird,day){
  const now=game.journey.now
  if(closed||!bird||bird.flight||bird.asleep||now.at>=2.6||book.called===day||now.day!==day)return false
  if(globalThis.document?.hidden||game.walk.data.room||game.hands.active===false||field.size||fading.size)return false
  const d2=game.camera.position.distanceToSquared(bird.mesh.position)
  return d2>2.9**2&&d2<=8.8**2
 }
 async function sing(bird,day,out){
  const token=pending={bird,day},kind=bird.species,ac=out.context
  try{
   if(!cache.has(kind)){
    const bytes=Uint8Array.from(atob(excerpt[kind]),c=>c.charCodeAt(0))
    cache.set(kind,ac.decodeAudioData(bytes.buffer))
   }
   const buffer=await cache.get(kind)
   if(!buffer||token!==pending||!eligible(bird,day)||ac.state!=='running')return
   const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner(),cut=ac.createBiquadFilter()
   source.buffer=buffer;gain.gain.value=0;cut.type='lowpass'
   source.connect(cut).connect(pan).connect(gain).connect(out)
   const v=live={source,gain,pan,cut,bird,ac,day,start:ac.currentTime,samples:buffer.getChannelData(0)}
   source.onended=()=>free(v)
   place(v);source.start()
  }catch{
   // An unsupported codec leaves the perch quiet.
   if(!closed)cache.set(kind,null)
   if(live?.bird===bird)free(live)
   return
  }finally{
   if(pending===token)pending=null
  }
  book.called=day;game.daily.save()
 }
 function tick(bird,now){
  if(pending&&(pending.bird!==bird||!eligible(bird,pending.day)))pending=null
  if(live){
   if(live.bird!==bird||live.bird.flight||live.bird.asleep||live.day!==now.day||now.at>=2.6||globalThis.document?.hidden)hush()
   else place(live)
  }else if(bird&&!pending&&cache.get(bird.species)!==null&&eligible(bird,now.day)){
   const out=bus()
   if(out?.context?.state==='running')sing(bird,now.day,out)
  }
 }
 // Follow the actual phrases in the waveform. A rest closes the bill.
 function note(bird){
  if(!live||live.bird!==bird)return 0
  const {source,samples,start,ac}=live
  const k=Math.floor((ac.currentTime-start)*source.buffer.sampleRate)
  let sum=0
  for(let j=Math.max(0,k-88);j<Math.min(samples.length,k+240);j+=5)sum+=samples[j]*samples[j]
  return Math.min(1,Math.sqrt(sum)*1.85)
 }
 return {tick,note,hush,fieldCall,
  report:()=>({singing:live?.bird.species||null,lastDay:book.called||0,fieldCalls:field.size}),
  dispose(){
   closed=true;pending=null;cache.clear()
   for(const [s,end] of field)s.removeEventListener('ended',end)
   field.clear()
   if(live){live.source.stop();free(live)}
   for(const v of fading)free(v)
  }
 }
}
