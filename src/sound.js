import {soundscape} from './fieldAudio.js'
export const fieldReport=()=>field?.report()
import {foley} from './foley.js'
import {muffle} from './leaves.js'
let takes
export const soundReport=()=>takes?.report()
export const recordedPurr=()=>takes?.moving('purr')
export const recordedBrook=()=>takes?.moving('spring')
// Recorded transients sit on a quieter physical model, also used during loading.
let ac,dry,buf,level,room,wind,rain,wood,fireGain=0,field,muted=false,master,events=[],bird=0
export const soundBus=()=>dry
let morning=false,nextHerd=Infinity
const hits={}
let raining=false
const rand=(a,b)=>a+Math.random()*(b-a)
function env(source,gain,duration,delay=0,attack=.006,pan=0,fx){
 const t=ac.currentTime+delay,g=ac.createGain(),p=ac.createStereoPanner()
 p.pan.value=Math.max(-1,Math.min(1,pan));g.gain.value=0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(Math.max(.00002,gain),t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
 g.gain.linearRampToValueAtTime(0,t+duration+.01)
 if(fx)source.connect(fx).connect(g);else source.connect(g)
 g.connect(p).connect(dry)
 if(source.buffer)source.start(t,rand(0,source.buffer.duration));else source.start(t)
 source.stop(t+duration+.015)
}
function ring(freq,vol,dur,delay=0,to=freq,pan=0,attack=.004){
 const o=ac.createOscillator();o.frequency.value=freq;o.frequency.setValueAtTime(freq,ac.currentTime+delay);o.frequency.exponentialRampToValueAtTime(to,ac.currentTime+delay+dur*.56)
 env(o,vol,dur,delay,attack,pan)
}
function noise(freq,q=.7,buffer){const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=buffer||buf[Math.random()<.5?0:1];s.loop=true;s.playbackRate.value=rand(.824,1.16);f.type='bandpass';f.frequency.value=freq;f.Q.value=q;return [s,f]}
function rustle(hz,vol,dur,delay=0,q=.7,pan=0){const [s,f]=noise(hz,q);env(s,vol,dur,delay,.008,pan,f)}
// The long beam and the bearing edge ring at different, well damped modes.
function timber(hz,v,p,delay=0){
 ring(hz,.185*v,.31,delay,hz*.94,p,.004)
 ring(hz*2.68,.113*v,.183,delay+.001,hz*2.62,p,.003)
 ring(hz*4.79,.046*v,.098,delay,hz*4.73,p,.002)
 rustle(hz*5.6,.23*v,.095,delay,1.4,p)
}
function layer(hz,amount,q,rate,pan){
 const [s,f]=noise(hz,q),p=ac.createStereoPanner(),g=ac.createGain(),h=ac.createGain()
 p.pan.value=pan;g.gain.value=amount;h.gain.value=0
 s.connect(f).connect(g).connect(h).connect(p).connect(dry);s.start()
 let osc=ac.createOscillator(),scale=ac.createGain();scale.gain.value=.42*amount
 osc.frequency.value=rate;osc.connect(scale).connect(g.gain);osc.start();return h.gain
}
export function audioStart(m){
 muted=m
 if(!ac){
  ac=new AudioContext();master=ac.createDynamicsCompressor();master.threshold.value=-13;master.ratio.value=5
  // Mute after the room return, so echoes and dry contacts fade together.
  level=ac.createGain();level.gain.value=muted?0:1;master.connect(level).connect(ac.destination)
  dry=ac.createGain();dry.gain.value=1.39;dry.connect(master)
  const reverb=ac.createConvolver(),response=ac.createBuffer(2,ac.sampleRate*1.7,ac.sampleRate)
  for(let c=0;c<2;c++){let arr=response.getChannelData(c);for(let j=0;j<arr.length;j++)arr[j]=rand(-1,1)*Math.exp(-j/12000)}
  reverb.buffer=response;room=ac.createGain();room.gain.value=.15;dry.connect(reverb).connect(room).connect(master)
  buf=[0,1].map(i=>{const b=ac.createBuffer(1,ac.sampleRate*7,ac.sampleRate);const ch=b.getChannelData(0);for(let n=0;n<ch.length;n++)ch[n]=rand(-1,1);return b})
  wind=[layer(200,.048,.62,.083,-.23),layer(1540,.012,.81,.128,.4),layer(4250,.008,.66,.19,-.74)]
  rain=[layer(5300,.018,.45,.125,.6),layer(1190,.021,.73,.07,-.57)]
  wood=layer(227,.095,.48,.32,-.1);field=soundscape(ac,dry);takes=foley(ac,dry)
  document.addEventListener('visibilitychange',()=>{
    const t=ac.currentTime
    level.gain.cancelScheduledValues(t)
    level.gain.setTargetAtTime(document.hidden||muted?0:1,t,.019)
  })
 }else{
  const t=ac.currentTime
  level.gain.cancelScheduledValues(t)
  level.gain.setTargetAtTime(muted?0:1,t,muted?.004:.025)
  if(muted)level.gain.setValueAtTime(0,t+.045)
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
// Loose clods scatter a little farther when dry. The low thud is the plug
// hitting the bed. A lifted root leaves a tighter scrape and a delayed patter.
function crumbs(v,p,delay,wet){
 for(let i=0;i<8;i++){
  const t=delay+rand(.003,.018)+i*i*rand(.002,.004)
  rustle(rand(490,3450)*(1-.51*wet),v*rand(.05,.123)*(1-.061*i),rand(.031,.087),t,1.47,p+rand(-.13,.13)*(1-.62*wet))
 }
}
function droplets(v,p,delay,spread){
 for(let i=0;i<7;i++){
  const h=rand(520,1650),offset=p+rand(-.085,.085)
  const t=delay+spread*(i+Math.random())/7
  ring(h,rand(.011,.028)*v,rand(.044,.085),t,h*rand(1.19,1.65),offset,.0015)
  if(i%2===0)rustle(h*2.3,.067*v,.051,t,2,offset)
 }
}
// The two strings of a mandolin course speak a few milliseconds apart.
// Let the pick and the upper partials fade well ahead of the soundboard.
function pluck(hz,v,t,p,tail=.66){
 rustle(2240,.046*v,.052,t,1.4,p)
 for(const [multiple,amp,length,offset] of [[1,.054,1,0],[1.0034,.029,.89,.004],[2.002,.026,.58,.001],[3.011,.011,.43,.003],[4.017,.005,.31,0]]){
   const h=hz*multiple
   ring(h*1.004,v*amp,tail*length,t+offset,h,p,.0025)
 }
}
// Each preparation has a tuning and a little turn of its own. The two
// short lid rattles lead into the run. The plate lands at 1.18 seconds.
const supperTunes={
 soup:    [196,     7, 4, 9, 7,12],
 pasta:   [220,     4, 9, 7,12,16],
 risotto: [174.614, 7,12, 9,14,16],
 pancake: [246.942, 4, 7,14,12, 7],
 tart:    [261.626, 9, 7, 4,14,12],
 skillet: [164.814, 7, 4,12,14, 7],
 tea:     [293.665, 2, 7, 4, 9,12],
 jam:     [261.626, 7,14,12, 9,16],
 gnocchi: [196,     4, 9,12, 7,16],
 polenta: [174.614, 9, 7, 4, 2, 7],
 cake:    [233.082, 4,12, 9,14,12],
 salad:   [220,     2, 9, 4, 7,14]
}
function supperSong(form,v,p){
 const [base,...notes]=supperTunes[form]||supperTunes.soup
 const bright=base>=230
 for(const [t,h,amp] of [[0,188,.39],[.104,246,.24],[.61,173,.18]]){
   timber(h,v*amp,p-.14,t)
   ring(base*4,.059*v*amp,.24,t+.011,base*4,p+.18,.002)
 }
 pluck(base,.87*v,.083,p-.2)
 const rhythm=[.236,.409,.597,.878,1.021]
 notes.forEach((step,i)=>pluck(base*2**(step/12),v*(i===2?.93:.68),rhythm[i],p+.13*(i%2?1:-1),.51))
 // Arpeggiate a soft major sixth, then let one small bell shimmer over it.
 for(const [step,t,amp] of [[0,1.18,1],[7,1.197,.73],[16,1.214,.58],[21,1.241,.36]])
   pluck(base*2**(step/12),amp*v,t,p+.01*(step-10),.97)
 const top=base*4
 for(const [ratio,amp,d] of [[1,.031,1.1],[1.006,.013,.91],[2.73,.008,.48]]){
   const h=top*ratio
   ring(h,v*amp*(bright?1:.68),d,1.2,h,p+.12,.008)
 }
}
// Keep the drink close to the listener. A narrow trickle runs underneath
// the breath, then stops a little before the swallow.
function sip(v,pan,last){
 const pitch=rand(.955,1.045),pause=rand(.445,.477)
 function flow(from,to,q,gain,delay,duration,shape){
   const [s,filter]=noise(from*pitch,q),g=ac.createGain(),p=ac.createStereoPanner()
   const t=ac.currentTime+delay
   filter.frequency.setValueAtTime(from*pitch,t)
   filter.frequency.exponentialRampToValueAtTime(to*pitch,t+duration)
   p.pan.value=Math.max(-1,Math.min(1,pan))
   g.gain.setValueAtTime(0,t)
   for(const [at,level] of shape)g.gain.linearRampToValueAtTime(v*gain*level,t+at*duration)
   g.gain.linearRampToValueAtTime(0,t+duration)
   s.connect(filter).connect(g).connect(p).connect(dry)
   s.start(t,rand(0,s.buffer.duration));s.stop(t+duration+.01)
 }
 flow(880,1620,1.7,.141,0,pause,[[.14,.54],[.32,1],[.46,.76],[.61,.94],[.84,.56]])
 flow(2910,2050,1.25,.043,.03,pause-.05,[[.17,.6],[.48,.82],[.56,.57],[.68,1],[.9,.33]])
 for(let i=0;i<5;i++){
   const t=.076+i*.064+rand(-.019,.019),h=rand(525,1360)
   ring(h,rand(.006,.015)*v,rand(.041,.067),t,h*rand(1.15,1.52),pan,.003)
   rustle(h*1.4,.052*v,.065,t,2.1,pan)
 }
 flow(432,205,1.91,.235,pause,.155,[[.16,.49],[.39,1],[.63,.4]])
 ring(179*pitch,.026*v,.109,pause+.036,107*pitch,pan,.013)
 if(last){
   const release=[[.21,1],[.39,.87],[.66,.34]]
   flow(792,479,1.22,.12,.668,.57,release)
   flow(1715,1300,1.48,.039,.69,.44,release)
 }
}
export function sound(type,vol=1,contact){
 if(!ac||muted)return
 const stamp=ac.currentTime
 const sharp=['wood','stone','metal','leaves','gravel','soil','root','stir','sprinkle','basalt','bowl'].includes(type)
 if(stamp-(hits[type]??-1)<(sharp?.052:.034))return
 hits[type]=stamp
 let v=Math.min(1.5,Math.max(.01,+vol||1)),p=contact?.pan??rand(-.15,.15),r=rand(.89,1.1)
 events.push([type,Math.round(performance.now()),ac.state]);if(events.length>64)events.shift()
 v*=takes?.hit(type,v,p,contact)??1
 if(type==='leaves'){
  rustle(860*r,.15*v,.19,0,1,p)
  for(let i=0;i<5;i++)rustle(rand(2050,5500),rand(.07,.15)*v,rand(.048,.125),rand(0,.077),1.6,p)
  return
 }
 if(type==='coffee'){rustle(610,.25*v,.267,0,.83,p);for(let i=0;i<6;i++)rustle(rand(1700,3200),.078*v,.061,i*.022,2,p);return}
 switch(type){
 case 'basketIn':case 'potDrop':{
   const i=Math.max(0,Math.min(4,contact?.index|0))
   const h=[196,220,246.942,293.665,329.628][i]
   if(type==='basketIn'){
     // Wicker flex and a small woody rebound as the basket fills.
     rustle(970*r,.134*v,.119,0,1.3,p)
     rustle(3120*r,.069*v,.079,.021,1.86,p)
     timber(162*r,.29*v,p,.017)
     pluck(h*2,.49*v,.027,p,.32)
   }else{
     // A pocket of air closes over the ingredient, then the rim ticks.
     rustle(355*r,.26*v,.143,0,1.17,p)
     ring(h*.72,.079*v,.129,.004,h*1.52,p,.004)
     rustle(1810*r,.099*v,.152,.013,1.32,p)
     ring(h*3,.026*v,.164,.017,h*3,p,.002)
     for(let j=0;j<3;j++){
       const hz=rand(480,1020)
       ring(hz,.016*v,.063,.032+.019*j,hz*1.46,p+rand(-.1,.1),.002)
     }
   }
   break
 }
 case 'supperSong':
   supperSong(contact?.form,v,p)
   break
 case 'recipePage':{
   // A flick of paper and the brief, padded knock of the date stamp.
   rustle(1670*r,.138*v,.29,0,1.26,p-.14)
   rustle(3580*r,.091*v,.18,.064,1.01,p+.1)
   timber(185*r,.46*v,p,.16)
   ring(131*r,.072*v,.111,.162,88*r,p,.006)
   rustle(950*r,.11*v,.102,.19,1.44,p)
   break
 }
 case 'kitchenTaste':{
   const form=contact?.form
   if(form==='tea'){sip(v*.82,p,true);break}
   // Spoon on glaze, a light bite, then a quiet release of breath.
   ring(1188*r,.036*v,.27,0,1188*r,p,.002)
   ring(2740*r,.011*v,.116,.007,2740*r,p,.001)
   const crisp=['tart','salad','skillet','cake'].includes(form)
   for(let i=0;i<5;i++){
     const hz=rand(570,1350)*(crisp?2.15:1)
     rustle(hz,v*rand(.057,.099),rand(.052,.13),.136+.021*i,1.5,p)
   }
   ring(163*r,.027*v,.163,.287,105*r,p,.014)
   const [s,f]=noise(638*r,1.26)
   env(s,.111*v,.51,.414,.114,p,f)
   break
 }
 case 'sip':
   sip(v,contact?.pan??0,contact?.last)
   break
 case 'ceramic':{
   // The unglazed foot slides a few millimetres before the rim rings.
   rustle(585*r,.16*v,.144,0,1.22,p)
   rustle(1760*r,.067*v,.094,.018,1.55,p)
   const h=rand(1055,1085)
   for(const [ratio,a,d] of [[1,.083,.297],[1.019,.039,.184],[2.46,.033,.162],[3.91,.012,.092]])
     ring(h*ratio,a*v,d,.045,h*ratio,p,.0016)
   ring(245*r,.055*v,.101,.043,169*r,p,.004)
   break
  }
 case 'dough':
   // Yielding dough loads the board, then pulls away with a small tack.
   ring(143*r,.142*v,.13,0,82*r,p,.007)
   rustle(329*r,.26*v,.15,0,1.04,p)
   rustle(1035*r,.088*v,.202,.035,1.41,p)
   ring(386*r,.027*v,.052,.088,210*r,p,.006)
   break
 case 'crust':
   // The serrations catch in brief, asymmetric clusters.
   rustle(1540*r,.151*v,.16,0,.92,p)
   for(let i=0;i<6;i++){
    const gap=rand(.011,.017)*i
    rustle(rand(940,3870),v*rand(.064,.151),rand(.023,.068),gap,1.34,p+rand(-.08,.08))
   }
   break
 case 'ironLid':case 'enamel':{
   const iron=type==='ironLid',base=(iron?651:862)*r
   rustle(495*r,.232*v,.125,0,.88,p)
   ring(166*r,.109*v,.152,0,116*r,p,.003)
   for(const [ratio,a,d] of [[1,.071,.51],[2.09,.032,.312],[3.88,.021,.186],[5.22,.012,.164]])
    ring(base*ratio,a*v,d*(iron?1.18:.94),0,base*ratio,p,.0017)
   const knock=rand(.061,.095)
   rustle(1630*r,.071*v,.056,knock,.83,p)
   ring(base*1.013,.033*v,.18,knock,base,p,.002)
   break
  }
 case 'lath':
   // A nail yields in little slips before the wood recoils.
   for(let i=0;i<4;i++){
    const hz=(215+i*22)*r
    const t=i*.041+rand(0,.025)
    ring(hz,.037*v,.107,t,hz*1.095,p)
    rustle(rand(510,1390)*r,.19*v,.115,t,.96,p)
   }
   timber(138*r,v*.28,p,.185)
   break
 case 'pallet':
   // Only the first slab settles on timber. Later stones ring together.
   timber(143*r,.71*v,p)
   rustle(415*r,.213*v,.19,0,.86,p)
   ring(379*r,.053*v,.144,.012,363*r,p,.002)
   crumbs(.45*v,p,.039,0)
   break
 case 'schistLift':
   rustle(570*r,.15*v,.083,0,.92,p)
   rustle(1850*r,.08*v,.055,.021,1.2,p)
   ring(311*r,.026*v,.11,.006,239*r,p,.002)
   break
 case 'crate':
   ring(182*r,.124*v,.16,0,99*r,p,.002)
   rustle(460*r,.13*v,.099,.013,.75,p)
   ring(277*r,.048*v,.092,.076,173*r,p)
   break
 case 'soil':case 'root':{
   const pull=type==='root',wet=contact?.wet??(raining?1:0)
   const release=pull?rand(.049,.081):0
   if(pull){
    rustle(1140*r,.26*v,.17,0,1.4,p)
    rustle(3610*r,.18*v,.09,release,.93,p)
    ring(475*r,.05*v,.069,release,223*r,p,.001)
   }
   ring((pull?216:128)*r,.113*v,.149,release,86*r,p,.005)
   rustle(251*r,.32*v,.23,release,.77,p)
   rustle(775*r*(1-.25*wet),.25*v,.162,release+.014,1.01,p)
   crumbs(v,p,release+(pull?.061:.009),wet)
   break
  }
 case 'sprinkle':{
   const [s,f]=noise(2370*r,.89)
   env(s,.116*v,.46,0,.057,p,f)
   rustle(607*r,.153*v,.29,.021,.76,p)
   droplets(v,p,.012,.33)
   break
  }
 case 'stir':{
   // Soup pushes ahead of the spoon and folds back behind the bowl.
   const [s,f]=noise(317*r,1.17),t=ac.currentTime
   f.frequency.setValueAtTime(317*r,t)
   f.frequency.exponentialRampToValueAtTime(744*r,t+.113)
   f.frequency.exponentialRampToValueAtTime(246*r,t+.354)
   env(s,.31*v,.434,0,.082,p,f)
   rustle(1340*r,.11*v,.271,.059,1.19,p)
   for(let i=0;i<4;i++){
    const hz=rand(273,594)
    ring(hz,.029*v,.105,rand(.014,.236),hz*rand(1.26,1.74),p,.003)
   }
   if(Math.random()<.61)timber(238*r,.21*v,p,.103)
   break
  }
 case 'bowl':{
   // A full glazed bowl damps the lower wall mode. The lip still rings.
   const h=rand(785,815)
   timber(168*r,.37*v,p)
   rustle(2670*r,.106*v,.057,.011,1.73,p)
   for(const [ratio,a,d] of [[1,.079,.32],[1.034,.035,.194],[2.54,.038,.229],[4.31,.017,.127]])
    ring(h*ratio,a*v,d,.011,h*ratio,p,.001)
   ring(h,.023*v,.144,rand(.074,.113),h,p,.002)
   break
  }
 case 'basalt':{
   const weight=Math.max(0,Math.min(1,((contact?.width??.37)-.2)/.35))
   const h=(434-202*weight)*r
   ring(148*r,.168*v,.208,0,77*r,p,.002)
   rustle(215*r,.32*v,.248,.006,.67,p)
   rustle(1490*r,.243*v,.089,0,1.1,p)
   for(const [ratio,a,d] of [[1,.097,.143],[2.31,.06,.098],[4.07,.036,.082]])
    ring(h*ratio,a*v,d,0,h*ratio*.967,p,.001)
   crumbs(v*.74,p,.02,raining?1:0)
   break
  }
 case 'pencil':rustle(2810,.159*v,.168,0,1.35,p);rustle(1180,.193*v,.123,.012,1.02,p);break
 case 'brush':
   rustle(1250,.25*v,.61,0,.73,p);rustle(4980,.151*v,.53,.037,1.18,p);rustle(362,.192*v,.381,.011,.9,p);break
 case 'tie':
   // The last turn tightens against the stalks, then the spindle settles.
   rustle(475*r,.21*v,.091,0,2.1,p)
   ring(310*r,.041*v,.075,.009,221*r,p,.003)
   rustle(985*r,.105*v,.044,.041,2.8,p);break
 case 'cloth':
   // A broad puff as the fold settles, followed by a lighter trailing edge.
   for(const [hz,vol,dur,delay,attack] of [[421,.38,.55,0,.079],[1680,.15,.49,.043,.102]]){
    const [s,f]=noise(hz*r*(raining?.67:1),.91)
    env(s,v*vol,dur,delay,attack,p,f)
   }break
 case 'snip':
   rustle(4080*r,.24*v,.081,0,1.7,p);rustle(1240*r,.27*v,.074,.024,1,p)
   ring(2230*r,.04*v,.074,.027,2010*r,p,.001);break
 case 'simmer':
   rustle(2880,.132*v,1.02,0,.76,p);rustle(583,.174*v,.79,0,1.5,p)
   for(let i=0;i<15;i++){const a=rand(370,780);ring(a,v*.028,.123,rand(.016,.98),a*.58,p)}break
 case 'chisel':case 'chiselHit':
   // Wood takes the blow. The shaving tears just after the blade bites.
   ring(2070*r,.24*v,.145,.006,1950*r,p,.001)
   ring(191*r,.13*v,.184,0,119*r,p,.002);ring(523*r,.098*v,.089,0,460*r,p,.001)
   rustle(1070*r,.38*v,.139,0,.76,p)
   for(let i=0;i<4;i++)rustle(rand(1500,3450),(.19-.026*i)*v,rand(.04,.091),.014*i+rand(.006,.016),1.5,p)
   break
 case 'pin':
   rustle(3100*r,.215*v,.069,0,1.38,p)
   ring(285*r,.124*v,.106,.002,189*r,p,.002)
   for(const [hz,amp,tail] of [[1460,.092,.32],[3590,.048,.206],[5260,.024,.12]])
    ring(hz*r,amp*v,tail,0,hz*r,p,.001)
   break
 case 'metal':
   rustle(3800,.19*v,.099,0,1,p);ring(242*r,.15*v,.125,0,133,p);[1080,2073,3400].forEach((a,i)=>ring(a*r,v*.06/(i+1),.248+i*.093,.004,a*r,p));break
 case 'pluck':case 'saw':case 'tooth':
   ring(829*r,v*.131,.032,0,537*r,p,.001)
   ring(1483*r,v*.052,.053,.001,1150*r,p,.001)
   rustle(2510,v*.302,.032,0,1.7,p)
   rustle(367,v*.22,.078,.013,.97,p)
   break
 case 'strain':
   rustle(374,v*.231,.135,0,.78,p)
   ring(192*r,v*.061,.154,.006,228*r,p)
   break
 case 'axe':{
   const base=rand(105,129)
   timber(base,v,p)
   // The fibres tear after the edge hits, away from the chisel's steel ring.
   rustle(830*r,.36*v,.15,.041,.74,p)
   break
  }
 case 'chop':case 'hammer':case 'wood':{
   const base=rand(139,177)
   timber(base,v,p)
   timber(base*1.11,.44*v,p+.083,rand(.069,.104))
   break
  }
 case 'floor':
   {
    const body=rand(91,119)
    ring(body*r,v*.158,.215,.004,.64*body*r,p)
    ring(body*2.32*r,v*.054,.128,.009,body*1.83,p)
    rustle(body*5.42,.19*v,.145,0,.94,p)
   }break
 case 'schist':{
   // Mass changes the length and pitch of the ringing stone. A neighbouring
   // tile rattles back on the opposite side of the contact.
   const width=contact?.width||.346
   const mass=Math.max(.05,Math.min(1,(width-.29)/.235))
   const base=rand(569,741)*(1-.52*mass)*r,tail=rand(.16,.29)-.093*mass
   p=contact?.pan??p
   rustle(2440*r,.21*v,.047,0,.71,p)
   // A brittle high attack, then the two slabs resonate together.
   ring(base*3.77,.094*v,.087,0,base*3.47,p,.001)
   ring(base*5.16,.039*v,.041,.001,base*4.95,p,.001)
   ring(rand(140,189),v*(.054+.035*mass),.090,.002,102,p)
   if(contact?.stack)for(let j=1;j<contact.stack;j++){
    rustle(rand(701,1850),.213*v,.106,.039*j,.94,-p)
    ring(base*rand(.7,1.17),.064*v,.123,.037*j,.74*base,-p)
   }
   ring(base,.084*v,tail,0,base*.975,p)
   ring(2.59*base,.043*v,.18,.003,2.518*base,p)
   rustle(910*r,.16*v,.068,0,1.9,p)
   rustle(189*r,(.07+.11*mass)*v,.123,.014,.77,p)
   if(contact&&mass<.78)ring(2.04*base,.034*v,.165,rand(.044,.095),1.98*base,p*.54-.217)
   if(mass>.53)rustle(490*r,.166*v,.137,rand(.034,.081),1.48,p+.19)
   break
  }
 case 'stone':
   ring(125*r,.185*v,.26,.001,82*r,p);rustle(727,.141*v,.33,.052,.87,p);rustle(1440,.178*v,.132);ring(468*r,v*.118,.181,.006,438*r,p);ring(1168*r,v*.085,.154,0,775*r,p);rustle(280,.318*v,.323,.03);rustle(3640,.103*v,.109,.012,1.3,p);break
 case 'snow':
   // Compression, then the higher creak as weight comes off the boot.
   rustle(rand(266,383),.28*v,.414,0,.43,p)
   rustle(rand(930,1410),.182*v,.232,.056,.86,p)
   rustle(rand(2150,2790),.096*v,.207,.138,1.42,p);break
 case 'step':
   rustle(rand(97,155),.32*v,.162,0,.62,p)
   rustle(rand(317,680),.224*v,rand(.145,.27),rand(.044,.073),.81,p)
   for(let i=0;i<6;i++)rustle(rand(1190,4110),rand(.025,.083)*v,rand(.033,.15),rand(.013,.18),1.6,p);break
 case 'spill':case 'gravel':
   rustle(187,.285*v,.264,0,.52,p)
   for(let i=0;i<13;i++)rustle(rand(500,3450),rand(.03,.11)*v,rand(.033,.135),rand(0,.103),1.1,p);break
 case 'paper':
   rustle(3270,.137*v,.44,0,.84,p);rustle(6600,.087*v,.34,.022,1,p);break
 case 'mortar':
   rustle(282*r,.37*v,.23,0,.67,p);rustle(835*r,.162*v,.148,.012,.98,p)
   for(let i=0;i<3;i++)ring(rand(255,428),rand(.032,.061)*v,.089,.025*i,rand(100,176),p)
   break
 case 'fire':
   for(let i=0;i<8;i++)rustle(rand(710,5100),.16*v,.041+Math.random()*.083,.38*Math.random(),.63,p);break
 case 'water':case 'coffee':
   rustle(1730,.114*v,.544);for(let i=0;i<11;i++){const a=rand(347,1433);ring(a,v*.027,.13,rand(0,.31),a*1.86,p)}break
 case 'bell':case 'success':
   pluck(type==='bell'?392:329.628,.38*v,.026,p,.72)
   if(type==='success')pluck(493.88,.29*v,.168,p,.84)
   break
 default:rustle(1650,.113*v,.13)
 }
}
export const audioEvents=()=>events.slice()
// Two plain voices for the loose things: a damped mode and a breath of noise.
const live=()=>ac&&!muted&&ac.state==='running'
export const tone=(...a)=>{if(live())ring(...a)}
export const breath=(...a)=>{if(live())rustle(...a)}
export const heard=name=>{if(live())events.push([name,Math.round(performance.now()),ac.state]);if(events.length>64)events.shift()}
// Two grazing animals on the same slope. Their bells have fixed, slightly
// split modes. A head movement can give the clapper a quieter return hit.
function herd(gain){
 if(takes?.herd())return
 const side=Math.random()<.5?-1:1
 function clank(h,p,v,t){
  rustle(1210,.011*v,.103,t,1.2,p)
  for(const [ratio,a,d] of [[1,.0047,1.63],[1.023,.0029,1.12],[1.817,.0022,.94],[3.151,.0011,.64]])
   ring(h*ratio,a*v,d,t,h*ratio,p,.012)
 }
 const h=Math.random()<.5?386:479,p=side*rand(.37,.64)
 clank(h,p,gain,0)
 if(Math.random()<.69)clank(h,p,.57*gain,rand(.19,.46))
 if(Math.random()<.4)clank(h===386?479:386,p*.62,.53*gain,rand(.79,1.68))
}
export function ambient(sky,near,inside,dt,extra,roof=0,listener){
 if(listener){
  field?.tick(sky,inside,roof,listener,muted)
  takes?.tick(sky,inside,roof,listener,muted,near,extra)
 }
 raining=!!sky.rain
 if(!ac||muted)return
 let time=ac.currentTime
 const dawn=!sky.night&&sky.daylight>0&&sky.daylight<1
 const open=muffle(inside&&listener?.zone!=='tent'&&listener?.zone)
 const exposed=(inside?.22/(1+.13*roof):1)*open
 const distant=exposed*(sky.fog?.63:1)*(1-.58*(sky.snow||0))
 if(dawn!==morning){
  morning=dawn
  nextHerd=dawn?time+rand(9,18):Infinity
 }
 if(time>nextHerd){
  if(!sky.rain&&!sky.flakes&&sky.index!==1)herd(distant)
  nextHerd=time+rand(49,87)
 }
 fireGain=Math.max(0,Math.min(1,(extra?1.65:1)*(1-near/5)))
 if(!takes.ready('fire')&&Math.random()<dt*(fireGain*4.5))rustle(rand(800,5900),rand(.023,.21)*fireGain,.03+Math.random()*.19,0,.73,rand(-.6,.6))
 if(sky.rain&&!takes.ready('rain')&&Math.random()<dt*(inside?2:9))rustle(rand(500,4000),rand(.007,.031),rand(.041,.23),0,1.46,rand(-.9,.9))
 if(time-bird<.13)return
 bird=time
 room.gain.setTargetAtTime(inside?.16:.043,time,.21)
 wind.forEach((n,i)=>n.setTargetAtTime((takes.ready('wind')?.06:1)*(inside?[.41,.18,.07][i]*open:1),time,.328))
 for(let n of rain)n.setTargetAtTime(sky.rain?(takes.ready('rain')?.04:1)*(inside?(.73-.073*roof)*open:1):0,time,.39)
 wood.setTargetAtTime(takes.ready('fire')?0:fireGain,time,.16)
}

// A continuous body under short irregular contacts. The last two columns
// describe how often individual grains, fibres or leaves catch at unit speed
// and how long each contact lasts in seconds.
const surfaces={
 //          body Hz, edge Hz, body gain, edge gain, catches/s, length
 snow:       [ 460, 2580, .32, .23,  67,.011],
 fibre:      [ 790, 1790, .251, .214,  39,.076],
 thyme:      [ 570, 2100, .059, .068,  24,.021],
 sage:       [ 485, 1690, .061, .059,  16,.034],
 fennel:     [ 670, 2510, .053, .072,  34,.015],
 lime:       [ 830, 4240, .28, .24, 119,.006],
 mortar:     [ 290,  970, .39, .21,  26,.024],
 slate:      [ 813, 3790, .20, .41,  42,.008],
 batten:     [ 191,  518, .19, .15,  16,.026],
 hardwood:   [ 244, 1310, .33, .21,  91,.009],
 steel:      [1550, 4810, .16, .11,  82,.013],
 soil:       [ 364, 1680, .21, .19,  43,.023],
 sprinkle:   [ 651, 2830, .09, .11,  86,.015],
 stir:       [ 437, 1190, .17, .09,  31,.029],
 dough:      [ 297,  923, .095,.096,  23,.036],
 crust:      [ 694, 2180, .072,.186,  99,.013],
 moss:       [ 523, 2060, .091,.17,   51,.024],
 basalt:     [ 308, 2380, .23, .26,  39,.013],
 leaves:     [1120, 4370, .18, .23,  17,.045]
}
const grainBuffers=new Map()
function grains(material){
 if(grainBuffers.has(material))return grainBuffers.get(material)
 const [,edge,,,density,length]=surfaces[material],rate=ac.sampleRate
 const soft=isFibre(material)
 const buffer=ac.createBuffer(1,rate*2,rate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i+=Math.ceil(rate*rand(.35,1.65)/density)){
  const count=Math.ceil(rate*length*rand(.55,1.45)),weight=rand(.44,1)
  const pitch=rand(.62,1.12)*edge*2*Math.PI/rate
  let grain=0
  for(let j=0;j<count;j++){
   const u=j/count
   // A snag stretches the thread and releases it with a tiny pitched flick.
   grain=soft?.7*grain+rand(-.34,.34):rand(-1,1)
   const flick=soft?.018*Math.sin(pitch*j*(1-.18*u)):0
   data[(i+j)%data.length]+=(grain+flick)*weight*Math.min(1,u*12)*(1-u)
  }
 }
 grainBuffers.set(material,buffer)
 return buffer
}
const isFibre=material=>/^(fibre|thyme|sage|fennel)$/.test(material)
function contactMaterial(kind,hint){
 if(kind==='garden'||kind==='gravel'){
  if(/snow/i.test(hint))return 'snow'
  if(/sweep the can/i.test(hint))return 'sprinkle'
  if(/soil|carrot free/i.test(hint))return 'soil'
  if(kind==='garden')return 'leaves'
 }
 if(/wheel the gravel|tip the load/i.test(hint))return 'soil'
 if(/stir|spoon|whisk|draw the rice|sauce|swirl/i.test(hint))return 'stir'
 if(/dough|crush the fruit/i.test(hint))return 'dough'
 if(/bruise the leaves|toss them together/i.test(hint))return 'leaves'
 if(kind==='tripod')return /stir|spoonful/i.test(hint)?'stir':'leaves'
 if(kind==='batten'||(kind==='roof'&&/\bbatten\b/i.test(hint)))return 'batten'
 const herb=/\b(thyme|sage|fennel)\b/i.exec(hint)
 if(herb)return herb[1].toLowerCase()
 if(kind==='snow')return 'snow'
 if(kind==='wall')return /scrape|loose|rake/i.test(hint)?'lime':'mortar'
 if(kind==='roof'||kind==='barrow')return 'slate'
 if(kind==='gather'||/leaves/i.test(hint))return 'leaves'
 if(/cloth|pillow|rug|wool|bolster|weav|ticking|shuttle|cover|loom|warp/i.test(hint))return 'fibre'
 if(/pin|screw|valve|crank|wheel|iron door|pail|cut/i.test(hint))return 'steel'
 return surfaces[kind]?kind:'hardwood'
}

export function friction(kind){
 let voices=[],take,textureKey,last=-1,texture,speed=0,travel=0,nextKnock=.054,knocked=-1
 function stop(){
  for(const {s,g} of voices){
   const t=ac.currentTime
   g.gain.cancelScheduledValues(t)
   const release=texture==='fibre'?.038:.013
   g.gain.setTargetAtTime(0,t,release)
   s.stop(t+release*10)
  }
  take?.stop();take=null
  voices=[];last=-1;speed=0;travel=0;nextKnock=.054
 }
 function slide(hint,distance,side=0,pressure=.5,surface=kind){
  if(!ac||muted||distance<.00005)return
  const material=contactMaterial(surface,hint),t=ac.currentTime
  const soft=isFibre(material)
  const key=/wheel the gravel|tip the load/i.test(hint)?'gravel':/knife/i.test(hint)?'knife':
    /around the rim|spatula/i.test(hint)?'spoon':/saw/i.test(hint)?'saw':/rope|guy|tension/i.test(hint)?'hemp':
    /trowel/i.test(hint)?'trowel':soft&&material!=='fibre'?'herb':material
  if(key!==textureKey||material!==texture)stop()
  texture=material;textureKey=key
  take??=takes?.friction(key)
  const [body,edge,bodyGain,edgeGain]=surfaces[material]
  if(!voices.length){
   voices=[body,edge].map((hz,index)=>{
    const [s,f]=noise(hz,soft?(index?2.3:1.47):(index?1.65:.88),index?grains(material):null),g=ac.createGain(),p=ac.createStereoPanner()
    g.gain.value=0
    s.connect(f)
    if(soft){
     const rolloff=ac.createBiquadFilter()
     rolloff.type='lowpass';rolloff.frequency.value=hz*1.6;rolloff.Q.value=.48
     f.connect(rolloff).connect(g)
    }else f.connect(g)
    g.connect(p).connect(dry)
    s.start(t,rand(0,s.buffer.duration))
    return {s,f,p,g,hz,edge:index,level:index?edgeGain:bodyGain}
   })
   events.push([soft?'fibre':material,Math.round(performance.now()),ac.state]);if(events.length>64)events.shift()
  }
  const fresh=last<0||t-last>.12
  const dt=fresh?.022:Math.max(.004,t-last)
  const velocity=Math.min(3,distance/dt)
  speed=fresh?velocity:speed+(velocity-speed)*(1-Math.exp(-dt/.025))
  const force=Math.max(0,Math.min(1,pressure))
  const power=Math.min(1.35,Math.sqrt(speed))*(.49+.82*force)
  // Catch the beam on successive supports by distance, never on a timer.
  travel+=distance
  if(material==='batten'&&travel>=nextKnock&&t-knocked>.066){
   timber(rand(135,164),power*rand(.25,.45),side*.45)
   knocked=t;nextKnock=travel+rand(.112,.201)
  }
  const wool=material==='fibre',wet=(wool||material==='soil')&&raining
  take?.move(speed,force,power,side,wet)
  for(const {s,g,f,p,hz,edge,level} of voices){
   if(edge)s.playbackRate.setTargetAtTime(soft?.58+.35*speed:.48+.56*speed,t,.024)
   f.frequency.setTargetAtTime(hz*(.71+.18*speed+.16*force)*(wet?.62:1),t,.022)
   p.pan.setTargetAtTime(.52*Math.max(-1,Math.min(1,side)),t,.04)
   // A parked pointer may never send another move. Fade on the audio clock.
   g.gain.cancelScheduledValues(t)
   const stroke=material==='dough'||material==='crust'
   const fold=wool?1+.25*Math.sin(15*travel)+.12*Math.sin(32*travel):
     stroke?.56+.56*Math.abs(Math.sin(Math.PI*travel*(material==='dough'?4:3))):
     material==='moss'?.88+.13*Math.sin(47*travel)+.19*Math.sin(18*travel):1
   g.gain.setTargetAtTime(level*(take?.19:1)*power*fold*(edge?.58+.84*force:1),t,wool?.033:stroke?.019:.009)
   g.gain.setTargetAtTime(0,t+(soft?.036:.056),wool?.038:soft?.012:.022)
  }
  last=t
 }
 return {stop,slide}
}

// Lazy start keeps a paused hand silent and tolerates delayed decoding.
export function recordedMotion(key){
 let live
 return {
  move(gain,side,speed){
   if(!ac||muted)return false
   live??=takes?.moving(key,1,false)
   live?.set(gain,side,speed,11000,.105)
   return !!live
  },
  stop(){live?.stop();live=null}
 }
}

// The stream follows the hand. A released hold can resume at the same phase.
export function runoff(jugPan=null){
 const pouring=recordedMotion('pourPot')
 let voices=[],previous=0,nextDrop=.23
 const sat=x=>Math.max(0,Math.min(1,x))
 function stop(){
  pouring.stop()
  for(const {s,g} of voices){
   const t=ac.currentTime
   g.gain.cancelScheduledValues(t)
   g.gain.setTargetAtTime(0,t,.009)
   s.stop(t+.055)
  }
  voices=[]
 }
 function move(phase){
  if(phase<previous){stop();previous=0;nextDrop=.23}
  if(phase>=.993){stop();previous=phase;return}
  if(!ac||muted||phase<.123){previous=phase;return}
  const t=ac.currentTime
  const travel=sat((phase-.22)/.773),pan=jugPan??(-.62+1.34*travel)
  const fall=sat((phase-.83)/.1)
  if(!voices.length){
   voices=[415,1850].map((hz,i)=>{
    const [s,f]=noise(hz,i?1.56:.93),g=ac.createGain(),p=ac.createStereoPanner()
    g.gain.value=0;p.pan.value=pan
    s.connect(f).connect(g).connect(p).connect(dry)
    s.start(t,rand(0,s.buffer.duration))
    return {s,f,g,p,hz}
   })
   events.push(['water',Math.round(performance.now()),ac.state]);if(events.length>64)events.shift()
  }
  const amount=sat((phase-.123)/.094)*sat((.993-phase)/.104)
  const residue=pouring.move(.23*amount,pan,.88+travel*.19)?.14:1
  voices.forEach(({f,g,p,hz},i)=>{
   p.pan.setTargetAtTime(pan,t,.023)
   // A filling jug has less and less space for the air to resonate in.
   const pitch=jugPan===null?.9+.26*travel-.35*fall:.83+.64*travel
   f.frequency.setTargetAtTime(hz*(pitch+.09*Math.sin(phase*57+i)),t,.017)
   g.gain.cancelScheduledValues(t)
   const stream=jugPan===null?1:(.62-.31*travel)*(1+.11*Math.sin(phase*51))
   g.gain.setTargetAtTime(residue*stream*amount*(i?.094+.067*fall:.215-.065*fall),t,.016)
   g.gain.setTargetAtTime(0,t+.079,.022)
  })
  if(residue===1&&previous<.22&&phase>=.22){
   rustle(1200,.28,.25,0,.94,pan)
   for(let i=0;i<8;i++){
    const h=rand(355,1430)
    ring(h,.035,.115,rand(0,.11),h*1.66,pan,.002)
   }
  }
  if(phase>=nextDrop&&phase<.966){
   const hz=rand(410,1170)*(1-.34*fall)
   ring(hz,residue*rand(.011,.029),rand(.055,.113),0,hz*rand(1.28,1.77),pan,.002)
   nextDrop=phase+rand(.012,.033)
  }
  if(residue===1&&previous<.9&&phase>=.9){
   rustle(2540,.132,.149,0,1.35,pan)
   ring(368,.055,.144,.025,725,pan)
   ring(754,.033,.088,.108,1205,jugPan??.71)
  }
  previous=phase
 }
 return {move,stop}
}
