import {tone,breath,heard} from './sound.js'

// What a thing sounds like depends on what it is made of, how big it is and
// what it landed on. Each material rings at a few modes of its own. The one
// underneath decides how much of that ring survives.
const rand=(a,b)=>a+Math.random()*(b-a)
//        base Hz at 0.3 m, partials [ratio, gain, seconds], noise [Hz, gain, seconds]
const body={
 wood:{hz:330,modes:[[1,.19,.13],[2.71,.1,.075],[4.9,.04,.04]],noise:[1500,.2,.045]},
 bark:{hz:235,modes:[[1,.15,.085],[2.3,.06,.05]],noise:[900,.27,.07]},
 stone:{hz:690,modes:[[1,.1,.07],[2.37,.075,.05],[4.2,.04,.035]],noise:[2500,.27,.05]},
 slate:{hz:980,modes:[[1,.09,.17],[1.83,.065,.12],[3.42,.04,.08]],noise:[3300,.19,.05]},
 iron:{hz:520,modes:[[1,.085,.55],[2.76,.06,.38],[5.4,.035,.22],[8.9,.016,.12]],noise:[3100,.12,.03]},
 brass:{hz:860,modes:[[1,.08,.95],[2.41,.05,.7],[4.16,.034,.42],[6.8,.015,.2]],noise:[4200,.06,.02]},
 tin:{hz:640,modes:[[1,.075,.24],[1.57,.06,.2],[2.9,.05,.13],[5.1,.03,.09]],noise:[2700,.18,.05]},
 ceramic:{hz:1120,modes:[[1,.09,.16],[2.32,.05,.11],[3.9,.028,.07]],noise:[3900,.1,.025]},
 glass:{hz:1580,modes:[[1,.075,.34],[2.32,.045,.24],[4.25,.022,.12]],noise:[5200,.07,.018]},
 bone:{hz:820,modes:[[1,.13,.06],[2.6,.06,.04]],noise:[2300,.12,.03]},
 wax:{hz:260,modes:[[1,.1,.05]],noise:[700,.18,.06]},
 wicker:{hz:410,modes:[[1,.05,.05]],noise:[1850,.24,.12]},
 fruit:{hz:170,modes:[[1,.19,.07],[2.1,.06,.04]],noise:[620,.16,.05]},
 bread:{hz:215,modes:[[1,.12,.05]],noise:[1200,.2,.07]},
 cloth:{hz:120,modes:[],noise:[640,.24,.18]},wool:{hz:110,modes:[],noise:[430,.2,.16]},
 paper:{hz:300,modes:[],noise:[3100,.2,.11]},snow:{hz:90,modes:[],noise:[820,.3,.13]},
 gravel:{hz:150,modes:[[1,.05,.04]],noise:[1750,.34,.085]},
 turf:{hz:95,modes:[[1,.14,.07]],noise:[380,.26,.09]},water:{hz:310,modes:[[1.4,.08,.13]],noise:[1200,.32,.2]}
}
const soft={turf:.27,gravel:.4,cloth:.12,wool:.08,snow:.07,leaves:.2,paper:.5,bread:.4,wax:.55,fruit:.5,water:.3,bark:.6}
const hard=new Set(['iron','stone','slate','glass','ceramic','brass','tin'])

export function knock(a,b='wood',vol=.4,size=.3,pan=0,near=1){
 const v=Math.min(1,vol)*near
 if(v<.012)return
 const damp=Math.min(soft[b]??1,1),scale=(.3/Math.max(.05,size))**.62
 heard('knock:'+a+'/'+b,v)
 const speak=(name,level,hush,delay=0)=>{
  const m=body[name]||body.wood,hz=Math.min(5200,Math.max(62,m.hz*scale))*rand(.965,1.035)
  // A harder blow excites the upper partials.
  for(const [i,[ratio,gain,len]] of m.modes.entries()){
   const g=gain*level*(i?.45+.75*v:1)*(hush<1?hush**(.6+i*.45):1)
   if(g>.0014)tone(hz*ratio,g,len*(.35+.65*hush)*rand(.9,1.1),delay,hz*ratio*(name==='wood'||name==='bark'||name==='fruit'?.93:1),pan,.0015)
  }
  const [f,g,len]=m.noise
  breath(f*rand(.85,1.15)*(.7+.5*v),g*level*(.5+.6*v),len,delay,.9,pan)
 }
 speak(a,v,damp)
 // Two hard things click, then each keeps its own voice.
 if(hard.has(a)&&hard.has(b))breath(5600,.11*v,.012,0,.8,pan)
 // Grit scatters: a few small stones after the blow.
 if(b==='gravel')for(let i=0,n=1+Math.round(v*4);i<n;i++)breath(rand(2100,4200),.07*v*rand(.4,1),.014,rand(.02,.13),2.4,pan)
 if(b!==a)speak(b==='leaves'?'paper':b,v*(soft[b]?.85:.5),1)
}
// Follow the actual seats. A cup can ride a board and the pot can ride the
// stove. Lifting either tray out of the crate takes its sounds with it.
function packed(crate,item){
 for(let i=0;item&&i<5;i++){
  const host=item.peg?.seat?.host
  item=host?.thing||host
  if(item===crate)return true
 }
 return false
}

// The wood lands first. A loose rim answers a little later. Nothing keeps
// playing on a timer and an empty box has only its wooden contact.
export function kitSound(crate,things,power,pan=0){
 if(crate?.id!=='coffee crate'||power<.02)return
 const left=packed(crate,things.get('coffee cup 1')),right=packed(crate,things.get('coffee cup 2'))
 const pot=packed(crate,things.get('moka jug'))||packed(crate,things.get('moka base'))
 if(!left&&!right&&!pot)return
 const v=Math.min(1,power),lag=rand(.022,.047)
 if(pot){
  breath(1550,.042*v,.043,lag,1.6,pan-.12)
  tone(627,.023*v,.085,lag,608,pan-.12,.002)
 }
 if(left||right){
  const p=pan+(left&&right?.11:right?.19:.04),t=lag+rand(.014,.029)
  const hz=(left?1865:1990)*rand(.986,1.014)
  breath(3690,.035*v,.019,t,1.2,p)
  tone(hz,.015*v,.118,t,hz*.993,p,.0015)
  if(left&&right)tone(3037,.008*v,.06,t+.009,3021,p-.08,.002)
 }
 heard(pot?(left||right?'kit:full':'kit:pot'):'kit:cup')
}

// A firmer footfall rocks the load. The gait supplies the clock, so
// stopping, standing, or reaching towards the handle cannot make it rattle.
export function kitStep(hands,foot,speed,fall){
 const crate=hands?.held
 if(crate?.id!=='coffee crate'||crate.fetch||crate.travel||!crate.carried)return
 const jolt=speed*.25+fall*1.4-.23+.16*Math.sin(foot*2.39)
 if(jolt<.19)return
 kitSound(crate,hands,Math.min(.4,jolt*.64),foot%2?.075:-.075)
}

export function closeGrip(t,things,pan,sound){
 if(t.sort==='keepsake')sound('cloth',.23,{pan})
 if(t.id==='coffee crate'){
  sound('strain',.28,{pan})
  kitSound(t,things,.58,pan)
 }
 knock(t.material,'cloth',.22,t.size,pan)
}

// Dry hinges, dragged feet and drawers. Short pieces, one per bit of travel.
export function scrape(kind='wood',vol=.3,size=.6,pan=0,near=1){
 const v=vol*near
 if(v<.01)return
 heard('scrape:'+kind,v)
 if(kind==='iron'||kind==='brass'){
  const f=rand(610,1240);tone(f,.02*v,.11,0,f*rand(1.04,1.17),pan,.02);tone(f*2.41,.008*v,.08,.006,f*2.5,pan,.02);breath(2900,.03*v,.07,0,2.2,pan)
 }else if(kind==='creak'){
  // Timber on an iron pin sticks and slips a few times per centimetre.
  const f=rand(150,270)
  for(let i=0;i<4;i++){const t=i*rand(.018,.031);tone(f*rand(.95,1.07),.055*v,.034,t,f*1.12,pan,.004);breath(f*5.2,.04*v,.024,t,3,pan)}
 }else if(kind==='cloth')breath(760,.13*v,.2,0,.8,pan)
 else if(kind==='rope'){const f=rand(320,520);tone(f,.012*v,.12,0,f*.8,pan,.03);breath(980,.06*v,.13,0,2.2,pan)}
 else if(kind==='stone'||kind==='slate')breath(rand(700,1500),.24*v,.13,0,1.1,pan)
 else if(kind==='glass'||kind==='ceramic')breath(4300,.035*v,.05,0,3,pan)
 else breath(rand(420,820),.13*v,.12,0,1.5,pan),tone(rand(120,190),.03*v,.08,0,110,pan,.01)
}
// A struck vessel or bell. Tuned jars, triangle, pot lids and cowbells.
export function chime(hz,vol=.3,kind='glass',pan=0,near=1){
 const v=vol*near
 if(v<.008)return
 heard('chime:'+kind,v)
 const parts={glass:[[1,.1,.9],[2.32,.034,.5],[4.25,.013,.25]],bell:[[1,.09,1.3],[1.52,.06,1],[2.67,.045,.7],[4.3,.02,.35]],pan:[[1,.09,.6],[1.57,.05,.5],[2.9,.04,.3],[5.1,.02,.16]],string:[[1,.1,1.4],[2,.05,.9],[3,.025,.5],[4,.012,.3]]}[kind]
 for(const [r,g,t] of parts)tone(hz*r,g*v,t*rand(.92,1.08),0,hz*r,pan,.0015)
 breath(kind==='string'?2200:hz*3.1,.05*v,.018,0,1,pan)
}
