// The day goes on, and what there is of it is kept. Whoever lies down in the
// blue hour or later sleeps, and it is the next morning.
//
// By itself the light takes a good quarter of an hour from the morning to the
// gold: slow enough that nothing is ever missed, and fast enough that no shadow
// stands still. Lying down it passes in a minute.
const OFTEN=5,CREEP=1/(60*16),REST=1/70,DUSK=1/40
// When the lids come down, how long it is dark, and when they open. In seconds
// after the head has come to rest.
const HEAVY=2.6,HALF=1.9,SHUT=2.6,NIGHT=1.2,DARK=3.4,SLIT=1.7,WAKE=3
export function make(game){
 const {journey,store,walk}=game;let since=0,lain=0,woke=false,sleep=null,lids=null
 const keep=()=>{store.days=journey.keep();store.walk=walk.data}
 // A page that is put away may never come back, so it is written at once.
 const away=()=>{if(document.hidden){keep();store.write()}},leave=()=>{keep();store.write()}
 document.addEventListener('visibilitychange',away);addEventListener('pagehide',leave)

 // ── Two lids ───────────────────────────────────────────────────────
 // Soft and bent as they are from inside. The page moves them by itself, and
 // nothing is made anew in the pictures between.
 function eye(open,time){
  if(!lids){
   if(open>=1)return
   lids=[0,1].map(i=>{const d=document.createElement('div');Object.assign(d.style,{position:'fixed',left:'-12%',width:'124%',height:'74%',[i?'bottom':'top']:'0',background:`linear-gradient(to ${i?'top':'bottom'},#040405 80%,rgba(4,4,5,.86) 90%,rgba(4,4,5,0))`,borderRadius:i?'50% 50% 0 0/26% 26% 0 0':'0 0 50% 50%/0 0 30% 30%',pointerEvents:'none',transform:`translateY(${i?104:-104}%)`});document.body.append(d);return d})
   // They have to be there once before they can move.
   void lids[0].offsetHeight
  }
  lids.forEach((d,i)=>{d.style.transition=`transform ${time}s cubic-bezier(.45,.05,.35,1)`;d.style.transform=`translateY(${(i?1:-1)*(open*104)}%)`})
 }
 // Sleep is always a choice, including on an empty stomach or a rainy
 // first afternoon in the car. Only closing both eyes commits a night.
 const stop=game.daily?.on?.('sleep',()=>{
  if(!walk.seat?.lying||woke||sleep||game.hands?.held)return
  sleep={i:0,t:0,dark:false}
 })
 const gone=()=>{lids?.forEach(d=>d.remove());lids=null}
 // One after the other. Until it is dark any step gets one up again.
 const steps=[
  [HEAVY,()=>eye(.52,HALF)],
  [HALF,()=>eye(.70,.9)],
  [.9,()=>eye(0,SHUT)],
  [SHUT,()=>{sleep.dark=true;game.hands?.get?.('lantern')?.setLit?.(false)}],
  [NIGHT,()=>{journey.night();woke=true;keep();store.write()}],
  [DARK,()=>eye(.34,SLIT)],
  [SLIT,()=>eye(.24,.5)],
  [.5,()=>{sleep.dark=false;eye(1,WAKE)}],
  [WAKE,()=>{gone();sleep=null}]]
 function night(dt){
  if(!sleep.dark&&!walk.seat&&sleep.i<5){eye(1,.5);sleep={i:steps.length-1,t:-1.4,dark:false}}
  if(sleep.dark)walk.stop()
  sleep.t+=dt
  while(sleep&&sleep.t>=steps[sleep.i][0]){sleep.t-=steps[sleep.i][0];const f=steps[sleep.i++][1];f()}
 }
 return {
  tick(dt){
   const lying=!!walk.seat?.lying;if(lying)lain+=dt;else{lain=0;if(!sleep)woke=false}
   const at=journey.now.at
   journey.tick(dt,{sitting:!!walk.seat&&!lying,rest:lying&&!woke&&lain>2?sleep?.2:at>=2?DUSK:REST:0,creep:CREEP})
   if(lying&&!woke&&!sleep&&at>=3&&lain>1.5)sleep={i:0,t:0,dark:false}
   if(sleep)night(dt)
   if((since+=dt)>OFTEN){since=0;keep()}
   store.tick(dt)
  },
  refresh(){},
  dispose(){stop?.();gone();document.removeEventListener('visibilitychange',away);removeEventListener('pagehide',leave)}
 }
}
