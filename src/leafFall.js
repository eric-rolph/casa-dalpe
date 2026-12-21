import {climate} from './life.js'

// The clock runs in active mountain time. Keep the calendar high-water mark
// separate: choosing an earlier light for a photo cannot repeat a leaf fall.
export const capacity=32
const stamp=s=>4*s.day+s.hour
function scatter(fall,day,season){
 const id=fall.next++
 let seed=Math.imul(id+1,0x9e3779b1)^0x172b83
 const roll=()=>((seed=Math.imul(seed^seed>>>16,0x45d9f3b)>>>0)/4294967296)
 // Wind carries some leaves across the full face. Most slide downwards.
 let x,y
 for(let k=0;k<16;k++){
   x=-.885+1.81*roll()
   y=-.583+1.15*roll()**1.78
   if(fall.leaves.every(l=>Math.hypot(l.x-x,l.y-y)>.129))break
 }
 const leaf={id,day,season,x,y,spin:roll()*Math.PI*2,size:.72+.53*roll(),pigment:Math.floor(roll()*6)}
 // A new leaf behind the last stroke becomes the next starting point.
 if(fall.edge!=null)fall.edge=Math.max(-1.012,Math.min(fall.edge,x-.124))
 fall.leaves.push(leaf)
 return leaf
}
function rate(sky){
 if(sky.flakes||sky.index===1)return 0
 const exposure=sky.index===0?1:sky.index===2?.09:.19
 return exposure*(sky.rain?1.34:sky.fog?.8:1)
}
function accumulate(fall,sky,amount){
 if(fall.leaves.length>=capacity)return
 fall.progress+=amount*rate(sky)
 let arrived
 while(fall.progress>=1&&fall.leaves.length<capacity){
   fall.progress--
   arrived=scatter(fall,sky.day,sky.index)
 }
 if(fall.leaves.length===capacity)fall.progress=0
 return arrived
}

export function panelState(s){
 if(s.leafFall)return s.leafFall
 const sky=climate(s)
 // Older saves know which day the lamp was charged, but not the last sweep.
 const fall=s.leafFall={stamp:stamp(s),next:s.day*41,progress:0,leaves:[],swept:[]}
 const initial=s.aligned===s.day?0:[13,0,1,3][sky.index]
 if(initial&&sky.index===0)fall.progress=.62
 for(let i=0;i<initial;i++)scatter(fall,s.day,sky.index)
 return fall
}
export function passTime(s){
 const fall=panelState(s)
 const end=stamp(s)
 if(end<=fall.stamp)return false
 while(fall.stamp<end){
   const slot=++fall.stamp,day=Math.floor(slot/4),morning=slot%4===0
   const sky=climate(s,day-s.day)
   if(morning)fall.swept=[]
   // Sliding snow carries a few old leaves off the inclined glass.
   if(morning&&sky.index===1)fall.leaves.splice(0,Math.ceil(fall.leaves.length*.26))
   if(!fall.leaves.length)delete fall.edge
   accumulate(fall,sky,morning?4.2:1.65)
 }
 return true
}
export function drift(s,sky,dt){
 const fall=panelState(s)
 const interval=54+16*Math.sin(fall.next*4.421)
 return accumulate(fall,sky,dt/interval)
}
