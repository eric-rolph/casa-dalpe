// A hot stove belongs to a particular hearth. Moving the stove returns
// unburnt wood to the rack and leaves the warmth where the stones were.
import {wallHead} from '../site.js'
const {max,min}=Math
const homes=['sole','faggio']
const covers=(b,x,z)=>b&&x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]
function signature(f){return [f.kind,f.base,...f.at].join(',')}
function sameHouse(c,x,y,z){
 const b=c.box,t=c.wall
 return x>=b[0]+t&&x<=b[2]-t&&z>=b[1]+t&&z<=b[3]-t&&y>=c.floors[0]-.01
}
function strength(h){return h.fire===2?1:h.fire===1?.45:0}

export function firesides(game,plan){
 const {daily:d}=game,book=d.book('embers',{places:{}}),grates=new Map()
 const floors=[0,1]
 const any=()=>{for(const g of grates.values())if(g.connected&&g.s.fire)return true;return false}
 let active=false
 function sync(next){
  plan=next
  if(!book.places||typeof book.places!=='object'||Array.isArray(book.places)){book.places={};d.save()}
  const keep=new Set(),states=book.places
  let refund=0,changed=false
  for(const home of homes){
   const c=plan[home],flue=c.flue
   for(const f of c.fires){
    if(home==='sole'&&f.room==='low')continue
    const r=c.rooms[f.room],id=(home==='sole'?'S.':'F.')+f.room,sig=signature(f)
    if(!r||!floors.includes(r.level))continue
    const at=f.at
    let s=states[id]
    if(s?.sig!==sig){
     if(s?.loaded===true&&s.fire===0)refund++
     s=states[id]={sig,fire:0,loaded:false,soot:0}
     changed=true
    }
    if(![0,1,2].includes(s.fire)||typeof s.loaded!=='boolean'||s.fire&&s.loaded||
     !Number.isInteger(s.soot)||s.soot>9||s.soot<0){
     Object.assign(s,{fire:0,loaded:false,soot:0});changed=true
    }
    const bare=flue.state==='none'
    // A shaft starting upstairs cannot draw the smoke from a lower fire.
    const connected=bare?!r.level&&(f.kind==='ring'||f.kind==='hearth'):!!r.level||flue.from==='down'
    const g={home,id,c,r,s,f,bare,connected,x:(at[0]+at[2])*.5,z:(at[1]+at[3])*.5,y:c.floors[r.level]}
    grates.set(id,g);keep.add(id)
   }
  }
  for(const id of grates.keys())if(!keep.has(id))grates.delete(id)
  for(const id of Object.keys(states))if(!keep.has(id)){
   if(states[id]?.loaded===true&&states[id]?.fire===0&&/^(S\.(hill|view)|F\.(up|down))$/.test(id))refund++
   delete states[id];changed=true
  }
  if(refund)d.give('wood',refund)
  if(changed)d.save()
  active=any()
 }
 function bank(){
  let changed=false
  for(const g of grates.values())if(g.s.fire===2){g.s.fire=1;changed=true}
  return changed
 }
 function radiant(g,x,y,z){
  const {c,r}=g
  if(!g.connected||!g.s.fire||!sameHouse(c,x,y,z))return 0
  const up=y>=c.floors[1]-.01
  if(up?y>wallHead(c,x,z):y>=c.floors[1]-c.deck)return 0
  const d=(x-g.x)**2+(z-g.z)**2
  const direct=+up===r.level&&covers(r.box,x,z)
  const blanket=c.winter
  const lined=blanket?.state==='stands'&&covers(blanket.box,x,z)&&c.rooms[blanket.room].level===+up
  const retained=lined?.36:.24
  if(direct)return strength(g.s)*(retained+(1-retained)/(1+.62*(d+(y-g.y-.42)**2)))
  // The other side of a masonry stove stays warm. No direct light or
  // radiant heat gets through the wall. A narrow steel pipe stores less.
  if(g.bare)return 0
  const crossing=c.cross&&r.level&&up&&(r===c.rooms.view?covers(c.rooms.hill.box,x,z):covers(c.rooms.view.box,x,z))
  const above=up&&!r.level&&covers(r.box,x,z)
  if(!above&&!crossing)return 0
  const b=c.flue.box,sq=(x-(b[0]+b[2])*.5)**2+(z-(b[1]+b[3])*.5)**2
  const stone=c.flue.state!=='pipe'
  return strength(g.s)*(stone?.73:.34)*(retained+.24/(1+sq))
 }
 function heatAt(x,y,z){
  if(!active)return 0
  let heat=0
  for(const g of grates.values())heat=max(heat,radiant(g,x,y,z))
  return min(heat,1)
 }
 function draught(home){
  let high=0
  if(active)for(const g of grates.values())if(g.home===home&&g.connected&&!g.bare)high=max(high,g.s.fire)
  return high
 }
 function report(){
  const out={}
  for(const g of grates.values())out[g.id]={...g.s,home:g.home,kind:g.f.kind,at:[...g.f.at],connected:g.connected}
  return out
 }
 sync(plan)
 return {grates,sync,bank,heatAt,draught,report,get warm(){return active},changed(){active=any()}}
}
