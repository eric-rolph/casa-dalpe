import {soundMap} from './soundMap.js'
import {muffle,escaping} from './leaves.js'

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const range=(a,b)=>a+Math.random()*(b-a)
const adapt=(param,x,t,k=.09)=>param.setTargetAtTime(x,t,k)
const series=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+i)
const boots={grass:series('bootgrass',5),wood:series('bootwood',5),water:series('bootwater',5),
 trail:series('boottrail',6),stone:series('bootstone',6),snow:series('bootsnow',6),
 gravel:['stepgravel','stepgravel2','stepgravel3','stepgravel4']}
const originals={
 hammer:['hammer','hammer2','hammer3','hammer4'],axe:['split','split2','axe'],wood:['timber','timber2'],
 rock:['stone','stone2','stone3'],gravel:['grit','grit2','grit3'],cloth:['leather','leather2'],
 rope:['hemp','hemp2','hemp4'],knead:['knead','knead2'],ceramic:['cup','cup2'],
 paper:['page0','page1'],snip:['shears0','shears1'],chop:['chop','chop2','chop3'],
 metal:['clink','pot','pot2'],creak:['creak','creak2'],sip:['sip','sip2'],
 scrapeStone:['scrape2','scrape3','scrape'],sawStroke:['saw3','saw4']
}
// Each moving tool has a recorded texture under its small, pressure-driven contacts.
const glide={
 fibre:['leather2',.14],leaves:['leaves',.125],snow:['bootsnow3',.17],herb:['leaves',.054],
 soil:['grit',.14],batten:['slide2',.073],hardwood:['slide',.072],steel:['scrape2',.069],
 slate:['rockdrag',.17],lime:['scrape3',.16],moss:['leaves',.079],mortar:['knead2',.12],stir:['stir',.21],
 dough:['knead',.135],crust:['leaves',.066],basalt:['rockdrag2',.12],sprinkle:['pour',.18],
 gravel:['gravel',.173],knife:['knifeScrape',.109],spoon:['spoon',.091],saw:['saw2',.23],hemp:['hemp3',.145],grain:['grit',.12],trowel:['rockdrag',.105]
}
export function foley(ac,bus){
 const clips=new Map(),beds=new Map(),history=[],errors=[],last={},pending={},counts={}
 // Build a fresh palette for this context. Only add alternatives once their
 // entire recording is ready. Existing clips remain usable on a failed fetch.
 const voices={...originals,pencil:['pencil'],stir:['stir'],chisel:originals.hammer,crate:originals.wood}
 let herdAt=-Infinity,herdLength=0,bellTake='cowbells'
 let running=0,loaded=0,poll=0,quietUntil=0,sipUntil=0,muted=false,activity=''
 const now=()=>ac.currentTime
 const output=ac.createGain(),feet=ac.createGain()
 feet.connect(output);output.connect(bus)
 function log(key){
  counts[key]=(counts[key]||0)+1
  history.push([key,+now().toFixed(2)])
  if(history.length>20)history.shift()
 }
 function chain(key,loop,destination=output){
  const {buffer,start,length}=clips.get(key)
  const src=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner(),lp=ac.createBiquadFilter()
  src.buffer=buffer;lp.frequency.value=14400;lp.Q.value=-2.7;g.gain.value=0
  // Keep the breath and upper pulses audible on speakers without deep bass.
  const filters=[]
  if(key==='purr'){
   for(const [type,hz,db] of [['lowshelf',116,-7.3],['peaking',257,4.7],['highshelf',815,3.1]]){
    const eq=ac.createBiquadFilter()
    eq.type=type;eq.frequency.value=hz;eq.gain.value=db;eq.Q.value=.84
    filters.push(eq)
   }
  }
  filters.reduce((output,f)=>output.connect(f),src).connect(lp).connect(pan).connect(g).connect(destination)
  if(loop){
   src.loop=true;src.loopStart=start;src.loopEnd=start+length
  }
  src.onended=()=>{running--;for(const n of [src,...filters,lp,pan,g])n.disconnect()}
  running++
  return {src,g,lp,pan,start,length,key}
 }
 async function load(name){
  const path='./assets/alpe-'+name+'.mp3'
  try{
   const response=await fetch(window.CASA_ART?.[path]||path)
   if(!response.ok)throw Error(response.status)
   const buffer=await ac.decodeAudioData(await response.arrayBuffer())
   const ready=[]
   for(const [k,[start,len,trim=1]] of Object.entries(soundMap[name])){
    const length=Math.min(buffer.duration-start,len)
    if(length<len-.045)throw Error(k+' short')
    ready.push([k,{buffer,start,length,trim}])
   }
   for(const [key,clip] of ready){
    clips.set(key,clip)
    if(key.startsWith('extra_')){
     const family=key.split('_')[1]
     voices[family]=[...voices[family],key]
    }
   }
   loaded++
  }catch(err){errors.push(name+' '+err.message)}
 }
 for(const name of Object.keys(soundMap))load(name)
 // Draw each available axe strike once per cycle without repeating a boundary.
 let rounds=[]
 function choose(id,list){
  if(id==='axe'){
   if(!rounds.length)rounds=[...list]
   list=rounds
  }
  const choices=list.filter(k=>k!==last[id])
  const key=choices[Math.floor(range(0,choices.length))]||list[0]
  if(id==='axe')rounds.splice(rounds.indexOf(key),1)
  return last[id]=key
 }
 // A short release belongs to every slice, including sounds interrupted
 // by the next movement. Guard bands prevent neighbouring takes leaking in.
 function one(id,amount,pan=0,rate=1,span=99,offset=0,delay=0,cutoff=13500,destination=output){
  const available=voices[id]?.filter(k=>clips.has(k))
  if(available&&!available.length)return false
  const key=available?choose(id,available):id
  if(!clips.has(key))return false
  if(running>31)return true
  const {src,g,lp,pan:p,start,length}=chain(key,false,destination)
  const t=now()+delay,speed=clamp(rate*range(.965,1.03),.55,1.5)
  const a=offset<0?range(0,Math.max(0,length-span*speed)):Math.min(offset,length*.63)
  const d=Math.min(span,(length-a)/speed),r=Math.min(d*.24,.047)
  const v=amount*clips.get(key).trim*range(.91,1.045)*(key==='pot2'?.78:1)
  lp.frequency.value=cutoff;p.pan.value=clamp(pan,-1,1)
  src.playbackRate.value=speed
  g.gain.setValueAtTime(0,t).linearRampToValueAtTime(v,t+.002).setValueAtTime(v,t+d-r).linearRampToValueAtTime(0,t+d)
  src.start(t,start+a);src.stop(t+d)
  log(key)
  if(v>.145)quietUntil=t+.27
  return true
 }
 function step({surface,foot,speed,wet,depth=0},v){
  if(!clips.has('bootwood0'))return 1
  const side=foot%2,pan=side?.115:-.115
  const rate=(side?.972:1.02)*clamp(.845+speed*.072,.88,1.16)
  const hit=(mat,mul,cut=10500,delay=0)=>{
   const pool=boots[mat]
   const split=['stone','trail'].includes(mat),set=split?pool.slice(side*3,side*3+3):pool
   one(choose(split?mat+side:mat,set),v*mul,pan,rate,.57,0,delay,cut,feet)
  }
  const crunch=clamp(.164+.014*speed+.018*depth+.012*Math.sin(foot*2.47),.14,.219)
  const gain={snow:crunch,leaves:.2,trail:.21,stone:.215,wood:.25,grass:.25,gravel:.26,water:.2}
  hit(surface==='leaves'?'grass':surface,gain[surface]??.2,surface==='water'?8200:wet?4600:surface==='snow'?10800-3600*depth+650*Math.sin(foot):11600)
  if(surface==='leaves'&&Math.random()>.16)one('leaves',v*(wet?.066:.113),pan*2,range(.79,1.07),range(.17,.39),-1,range(0,.085),wet?3500:8200,feet)
  if(surface==='trail'&&foot%3!==2)hit('gravel',.083,5200,.038)
  if(surface==='wood'&&foot%6===2)one('creak',v*.044,-pan,.86,.44,-1,.066,2950)
  // Gravel shifts under the sole on the bed of the brook.
  if(surface==='water')hit('gravel',.07,3100,.05)
  else if(wet&&surface!=='wood'&&surface!=='snow')hit('water',surface==='stone'?.063:.124,7300,.032)
  log('walk-'+surface)
  return .075
 }
 // Return the remaining share of the physical model. Its resonances depend on
 // the size of the actual timber, schist or pot under the cursor.
 function hit(type,v,p,c){
  if(c?.surface&&c.foot!=null)return step(c,v)
  const t=now(),task=c?.kind||activity,hint=c?.hint||''
  function play(id,amp=.19,speed=1,d=.57,offset=0,gap=.067,base=.14,filter=12300){
   if(t<(pending[id]||0))return .035
   if(!one(id,v*amp,p,speed,d,offset,0,filter))return 1
   pending[id]=t+gap
   return base
  }
  const cooking=['cook','tripod','bowl','conserve','bread','kitchen','supper'].includes(task)
  switch(type){
   case 'axe':return play('axe',.29,range(.86,.96),.25,0,.25,.33,3350)
   case 'hammer':case 'pin':return play('hammer',.245,.97,.57)
   case 'chisel':case 'chiselHit':return play('chisel',.215,1.18,.24,0,.078,.31)
   case 'saw':return play('sawStroke',.156,1,.29)
   case 'tooth':return play('clink',.056,1.23,.078,0,.061,.16)
   case 'pluck':return play('leaves',.09,1.23,.098,-1,.062,.2)
   case 'chop':return play('chop',.221,1,.31)
   case 'floor':{
    // The recorded chop has a bounce baked in. Cut before it, then play
    // each landing at the moment the falling halves actually hit the ground.
    if(!clips.has('timber'))return 1
    const roll=last.axe==='split2'
    one(roll?'timber2':'timber',v*range(.198,.254),p,range(.77,1.06),roll?.46:.2,0,0,roll?6300:4400)
    if(last.axe!=='axe')one('timber',v*.121,-p,range(.89,1.19),.15,0,range(.061,.174),2910)
    return .146
   }
   case 'strain':return play('creak',.125,.95,.47,-1,.2)
   case 'wood':
    if(/tap|hammer|drive|nail|mallet|beat /i.test(hint))return play('hammer',.235,.91,.53)
    return play('wood',.179,.9,.51,0,.09,.31)
   case 'pallet':case 'lath':case 'crate':return play('crate',.18,.82,.65,0,.13,.32)
   case 'schistLift':return play('rockdrag2',.175,.93,.29,-1)
   case 'schist':case 'stone':case 'basalt':
    if(c?.weight>.56||/boulder|cornerstone|foundation/i.test(hint))return play('rocksettle',.224,.97,.83)
    return play('rock',.224,clamp(1.27-(c?.width||.34),.72,1.08),.42,0,.08,.29)
   case 'gravel':return play('gravel',.183,.91,.57,-1,.14)
   case 'spill':return play('gravel',.32,range(.86,1.14),.81,-1,.19,.21)
   case 'soil':case 'root':return play('gravel',.193,.79,.375,-1,.09,.3,4350)
   case 'snow':return play(choose('bank',boots.snow),.18,1,.5,0,.18,.21)
   case 'mortar':return play('knead',.175,.89,.374,-1,.093,.28)
   case 'tie':return play('rope',.174,1,.52,0,.1)
   case 'cloth':return play('cloth',.15,.87,.43,-1,.092)
   case 'pencil':return play('pencil',.138,.96,.17,-1,.093)
   case 'leaves':return play('leaves',.16,1,.26,-1,.073,.2)
   case 'brush':return play('cloth',.154,1.1,.32,-1,.093,.21)
   case 'snip':return cooking?play('chop',.224,1,.28):play('snip',.171,1,.35)
   case 'ceramic':return play('ceramic',.166,.96,.47,0,.12,.12,8900)
   case 'metal':return task==='solar'?play('clink',.099,.81,.177):play('metal',.141,1,.4,0,.1,.21)
   case 'ironLid':case 'enamel':return play('pot',.151,.86,.83,0,.15,.23)
   case 'dough':return play('knead',.18,.92,.265,-1,.083,.25)
   case 'crust':return play('leaves',.11,1.04,.155,-1,.087,.43)
   case 'sip':{
    sipUntil=t+1.16
    feet.gain.cancelScheduledValues(t)
    adapt(feet.gain,.63,t,.021);adapt(feet.gain,1,sipUntil,.146)
    const result=play('sip',.139,c?.last?.94:1.12,c?.last?.94:1.03,c?.last?.19:.05,.55,.038,5200)
    if(c?.last)one('swallow',v*.074,0,.93,.38,0,.967,3450)
    return result
   }
   case 'kitchenTaste':return c?.form==='tea'?play('sip',.122,1.13,.83):play('clink',.121,.94,.24,0,.21,.43)
   case 'sprinkle':return play('pour',.156,1.29,.31,-1,.192,.15,3020)
   case 'water':return play('pour',.235,.99,.59,-1,.292,.18)
   case 'coffee':return play('gravel',.161,1.25,.151,-1,.081,.18,5300)
   case 'stir':return play(task==='tripod'?'soupStir':'stir',.182,1,.32,-1,.168,.2)
   case 'simmer':return play(task==='melt'||task==='conserve'?'boil':'simmer',.221,.96,.91,-1,.61,.15)
   case 'fire':return play('fire',.107,1,.68,-1,.26,.13,5600)
   case 'bowl':return play('ceramic',.14,.85,.43,0,.12,.29)
   case 'basketIn':return play('bootgrass2',.107,.78,.3,0,.08,.49)
   case 'potDrop':return play('soupDip',.24,1,.412,-1,.08,.4)
   case 'recipePage':case 'paper':return play('paper',.28,1,.6,0,.15,type==='recipePage'?.39:.075)
   default:return 1
  }
 }
 function bed(key,amp,pan,cutoff,speed=1){
  if(!clips.has(key))return
  let voice=beds.get(key)
  if(!voice){
   if(amp<=.0001||muted)return
   voice=chain(key,true);beds.set(key,voice)
   // Distant bells always fade out before the end of the excerpt.
   voice.src.start(now(),voice.start+Math.random()*(key.startsWith('cowbells')?2:voice.length));log(key)
  }
  const t=now()
  if(amp<.0001&&voice.g.gain.value<.00005){
   voice.src.stop();beds.delete(key);return
  }
  adapt(voice.g.gain,amp,t,key==='rain'||key==='tent'?.47:.27)
  adapt(voice.pan.pan,pan,t,.147)
  adapt(voice.lp.frequency,cutoff,t,.17)
  adapt(voice.src.playbackRate,speed,t,1.12)
 }
 function herd(){
  if(!clips.has('cowbells'))return false
  bellTake=choose('herd',['cowbellsFar','cowbells'])
  herdAt=now()
  herdLength=range(4.7,8.2)
  return true
 }
 function tick(sky,inside,roof,l,mute,near,extra){
  const t=now()
  if(t<poll)return
  poll=t+.097
  activity=l.kind
  const off=!!(l.title||mute)
  if(muted!==off){muted=off;adapt(output.gain,off?0:1,t,.066)}
  const {camera,zone}=l,m=camera.matrixWorld.elements,{x,z}=camera.position
  const pan=(a,b)=>clamp(((a-x)*m[0]+(b-z)*m[2])/Math.max(1.9,Math.hypot(a-x,b-z)),-.84,.84)
  const canvas=zone==='tent',shelter=canvas?.41:inside?.58+.065*roof:0
  // Shut the door and shutters and the weather draws back. Throw a window
  // open and it comes in.
  const cover=(1-.812*shelter)*muffle(inside&&!canvas&&zone),blanket=1-.43*sky.snow
  const duck=(sipUntil>t?.62:quietUntil>t?.69:1)*(l.working?.84:1)
  const bells=clamp(Math.min(t-herdAt,herdAt+herdLength-t)/1.94)
  const audible=bells&&!sky.night&&!sky.rain&&!sky.flakes&&sky.index!==1
  bed(bellTake,audible?.065*bells*cover*duck:0,pan(-72,36),inside?1160:2300,.986)
  const gust=.93+.146*Math.sin(.286*t)+.118*Math.sin(.61*t+1.57)+.09*Math.sin(.153*t)
  const filter=sky.night||sky.snow>.35?1550:sky.fog?3650:10300
  bed('wind',.052*duck*cover*gust*(sky.night?.67:1)*blanket,.18*Math.sin(.21*t),filter*cover,.95+.048*gust)
  bed('rain',sky.rain?.085*duck*cover:0,.118*Math.sin(t*.18),13000*cover)
  const tent=Math.hypot(x-6,z-1)
  const canvasRain=canvas?.103:inside?.009:.053*clamp((5.6-tent)/3.55)
  bed('tent',sky.rain&&l.pitched?canvasRain*duck:0,canvas?0:pan(6,1),inside&&!canvas?2300:9900)
  let distance=Infinity,side=0,walls=1
  for(const [a,b] of l.fires){
   const d=Math.hypot(x-a,z-b)
   if(d<distance){side=pan(a,b);distance=d;walls=escaping(a,b,zone)}
  }
  const heat=(extra?.119:.084)*clamp((6.7-Math.min(near,distance))/5.6)**2
  bed('fire',heat*duck*(inside&&zone!=='A'?.5:1)*walls,side,(inside?3480:6100)*walls,.963+.029*Math.sin(t*.079))
  const spring=Math.hypot(x+10,z-5)
  bed('spring',l.water?.078*cover*clamp((5.8-spring)/4.7):0,pan(-10,5),inside?2280:9880)
 }
 function moving(key,rate=1,random=true){
  if(!clips.has(key))return
  const v=chain(key,true),{src,g,lp,pan,start,length}=v
  src.playbackRate.value=rate
  src.start(now(),start+(random?range(0,length*.61):0))
  log(key)
  return {
   set(volume,side,speed,cutoff=12500,tail=.052){
    const t=now()
    g.gain.cancelScheduledValues(t)
    adapt(g.gain,volume,t,.018);adapt(g.gain,0,t+tail,.039)
    adapt(pan.pan,clamp(side,-1,1),t,.044)
    adapt(lp.frequency,cutoff,t,.043)
    adapt(src.playbackRate,speed,t,.044)
   },
   stop(){
    const t=now()
    g.gain.cancelScheduledValues(t);adapt(g.gain,0,t,.017)
    src.stop(t+.13)
   }
  }
 }
 function friction(material){
  const [key,amp]=glide[material]||[]
  const v=key&&moving(key)
  if(!v)return
  return {stop:v.stop,move(speed,pressure,power,side,wet){
   v.set(amp*power,side*.47,.81+.18*clamp(speed,0,2.6)+pressure*.088,wet?4150:10400)
  }}
 }
 return {hit,tick,herd,moving,friction,ready:id=>clips.has(id),
  report:()=>({loaded,expected:Object.keys(soundMap).length,errors,history,counts,running,beds:Object.fromEntries([...beds].map(([key,v])=>[key,[+v.g.gain.value.toFixed(4),+v.pan.pan.value.toFixed(2)]]))})}
}
