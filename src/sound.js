// Only synthesized sources. Each strike has a transient, a material and a tail.
let ac,dry,buf,level,room,wind,rain,wood,fireGain=0,moon=false,muted=false,nextCall=0,master,events=[],bird=0
const hits={}
let raining=false
const rand=(a,b)=>a+Math.random()*(b-a)
function env(source,gain,duration,delay=0,attack=.006,pan=0,fx){
 const t=ac.currentTime+delay,g=ac.createGain(),p=ac.createStereoPanner()
 p.pan.value=pan;g.gain.value=0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(Math.max(.00002,gain),t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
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
  ac=new AudioContext();master=ac.createDynamicsCompressor();master.threshold.value=-13;master.ratio.value=5;master.connect(ac.destination)
  dry=ac.createGain();dry.gain.value=muted?0:1.39;dry.connect(master)
  const reverb=ac.createConvolver(),response=ac.createBuffer(2,ac.sampleRate*1.7,ac.sampleRate)
  for(let c=0;c<2;c++){let arr=response.getChannelData(c);for(let j=0;j<arr.length;j++)arr[j]=rand(-1,1)*Math.exp(-j/12000)}
  reverb.buffer=response;room=ac.createGain();room.gain.value=.15;dry.connect(reverb).connect(room).connect(master)
  buf=[0,1].map(i=>{const b=ac.createBuffer(1,ac.sampleRate*7,ac.sampleRate);const ch=b.getChannelData(0);for(let n=0;n<ch.length;n++)ch[n]=rand(-1,1);return b})
  wind=[layer(200,.048,.62,.083,-.23),layer(1540,.012,.81,.128,.4),layer(4250,.008,.66,.19,-.74)]
  rain=[layer(5300,.018,.45,.125,.6),layer(1190,.021,.73,.07,-.57)]
  wood=layer(227,.095,.48,.32,-.1);nextCall=ac.currentTime+6
 }else dry.gain.setTargetAtTime(muted?0:1.39,ac.currentTime,.03)
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
export function sound(type,vol=1,contact){
 if(!ac||muted)return
 const stamp=ac.currentTime
 const sharp=['wood','stone','metal','leaves','gravel'].includes(type)
 if(stamp-(hits[type]??-1)<(sharp?.052:.034))return
 hits[type]=stamp
 let v=Math.min(1.5,Math.max(.01,+vol||1)),p=rand(-.15,.15),r=rand(.89,1.1)
 events.push([type,Math.round(performance.now()),ac.state]);if(events.length>64)events.shift()
 if(type==='leaves'){
  rustle(860*r,.15*v,.19,0,1,p)
  for(let i=0;i<5;i++)rustle(rand(2050,5500),rand(.07,.15)*v,rand(.048,.125),rand(0,.077),1.6,p)
  return
 }
 if(type==='coffee'){rustle(610,.25*v,.267,0,.83,p);for(let i=0;i<6;i++)rustle(rand(1700,3200),.078*v,.061,i*.022,2,p);return}
 switch(type){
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
   ring(191*r,.19*v,.184,0,119*r,p,.002);ring(523*r,.098*v,.089,0,460*r,p,.001)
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
 case 'tooth':
   ring(829*r,v*.131,.032,0,537*r,p,.001)
   ring(1483*r,v*.052,.053,.001,1150*r,p,.001)
   rustle(2510,v*.302,.032,0,1.7,p)
   rustle(367,v*.22,.078,.013,.97,p)
   break
 case 'strain':
   rustle(374,v*.231,.135,0,.78,p)
   ring(192*r,v*.061,.154,.006,228*r,p)
   break
 case 'wood':{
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
 case 'gravel':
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
 case 'howl':
   for(let k=0;k<4;k++){
    let o=ac.createOscillator(),t=ac.currentTime+(k%2)*1.75,kf=(k<2?1:2)*(k%2?.847:1)
    for(let [d,h] of [[0,284],[.44,421],[1.39,426],[1.86,387],[2.67,308],[3.62,267]])o.frequency.linearRampToValueAtTime(h*kf,t+d)
    env(o,(k<2?.038:.008)*v,4.3,t-ac.currentTime,.843,k%2?-.6:.61)
   }break
 case 'bell':case 'success':
   ;(type==='bell'?[392,587.33]:[329.628,493.88]).forEach((h,i)=>{
    ring(h,.028*v,1.69,i*.183,h,p,.025);ring(h*2.003,.012*v,1.36,i*.183,h*2,p,.013)
   });break
 default:rustle(1650,.113*v,.13)
 }
}
export const audioEvents=()=>events.slice()
export function ambient(sky,near,inside,dt,extra,roof=0){
 raining=!!sky.rain
 if(!ac||muted)return
 let time=ac.currentTime
 if(sky.night&&!moon)nextCall=time+1.3
 moon=!!sky.night
 fireGain=Math.max(.01,Math.min(1,(extra?1.65:1)*(1-near/5)))
 if(Math.random()<dt*(fireGain*4.5))rustle(rand(800,5900),rand(.023,.21)*fireGain,.03+Math.random()*.19,0,.73,rand(-.6,.6))
 if(sky.rain&&Math.random()<dt*(inside?2:9))rustle(rand(500,4000),rand(.007,.031),rand(.041,.23),0,1.46,rand(-.9,.9))
 if(time>nextCall){
  if(moon)sound('howl',.61)
  else if(!sky.rain&&!sky.flakes){
   const f=rand(1780,2910);for(let i=0;i<4;i++)ring(f*(1+.061*i),.013,.235,i*.147,rand(1.1,1.47)*f,.61,.028)
  }nextCall=time+(moon?rand(47,85):rand(13,32))
 }
 if(time-bird<.13)return
 bird=time
 room.gain.setTargetAtTime(inside?.26:.096,time,.21)
 wind.forEach((n,i)=>n.setTargetAtTime(inside?[.41,.18,.07][i]:1,time,.328))
 for(let n of rain)n.setTargetAtTime(sky.rain?(inside?.73-.073*roof:1):0,time,.39)
 wood.setTargetAtTime(fireGain,time,.16)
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
 let voices=[],last=-1,texture,speed=0,travel=0,nextKnock=.054,knocked=-1
 function stop(){
  for(const {s,g} of voices){
   const t=ac.currentTime
   g.gain.cancelScheduledValues(t)
   const release=texture==='fibre'?.038:.013
   g.gain.setTargetAtTime(0,t,release)
   s.stop(t+release*10)
  }
  voices=[];last=-1;speed=0;travel=0;nextKnock=.054
 }
 function slide(hint,distance,side=0,pressure=.5,surface=kind){
  if(!ac||muted||distance<.00005)return
  const material=contactMaterial(surface,hint),t=ac.currentTime
  const soft=isFibre(material)
  if(material!==texture)stop()
  texture=material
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
   timber(rand(135,164),power*rand(.38,.67),side*.45)
   knocked=t;nextKnock=travel+rand(.112,.201)
  }
  const wool=material==='fibre',wet=wool&&raining
  for(const {s,g,f,p,hz,edge,level} of voices){
   if(edge)s.playbackRate.setTargetAtTime(soft?.58+.35*speed:.48+.56*speed,t,.024)
   f.frequency.setTargetAtTime(hz*(.71+.18*speed+.16*force)*(wet?.62:1),t,.022)
   p.pan.setTargetAtTime(.52*Math.max(-1,Math.min(1,side)),t,.04)
   // A parked pointer may never send another move. Fade on the audio clock.
   g.gain.cancelScheduledValues(t)
   const fold=wool?1+.25*Math.sin(15*travel)+.12*Math.sin(32*travel):1
   g.gain.setTargetAtTime(level*power*fold*(edge?.58+.84*force:1),t,wool?.033:.009)
   g.gain.setTargetAtTime(0,t+(soft?.036:.056),wool?.038:soft?.012:.022)
  }
  last=t
 }
 return {stop,slide}
}

// The stream follows the hand. A released hold can resume at the same phase.
export function runoff(){
 let voices=[],previous=0,nextDrop=.23
 const sat=x=>Math.max(0,Math.min(1,x))
 function stop(){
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
  const travel=sat((phase-.22)/.773),pan=-.62+1.34*travel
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
  voices.forEach(({f,g,p,hz},i)=>{
   p.pan.setTargetAtTime(pan,t,.023)
   f.frequency.setTargetAtTime(hz*(.9+.26*travel+.09*Math.sin(phase*57+i)-.35*fall),t,.017)
   g.gain.cancelScheduledValues(t)
   g.gain.setTargetAtTime(amount*(i?.094+.067*fall:.215-.065*fall),t,.016)
   g.gain.setTargetAtTime(0,t+.079,.022)
  })
  if(previous<.22&&phase>=.22){
   rustle(1200,.28,.25,0,.94,pan)
   for(let i=0;i<8;i++){
    const h=rand(355,1430)
    ring(h,.035,.115,rand(0,.11),h*1.66,pan,.002)
   }
  }
  if(phase>=nextDrop&&phase<.966){
   const hz=rand(410,1170)*(1-.34*fall)
   ring(hz,rand(.011,.029),rand(.055,.113),0,hz*rand(1.28,1.77),pan,.002)
   nextDrop=phase+rand(.012,.033)
  }
  if(previous<.9&&phase>=.9){
   rustle(2540,.132,.149,0,1.35,pan)
   ring(368,.055,.144,.025,725,pan)
   ring(754,.033,.088,.108,1205,.71)
  }
  previous=phase
 }
 return {move,stop}
}
