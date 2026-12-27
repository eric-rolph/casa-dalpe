import {place} from '../places.js'

// Map what is actually sitting on what. A half-filled or already hot pot
// should never send a visitor back to the start of an illustrated recipe.
export function brewNote(hands){
 const get=id=>hands.get(id),crate=get('coffee crate'),r=crate?.report?.()
 if(!r?.cups||crate.held)return null
 const base=get('moka base'),top=get('moka jug'),gas=get('gas ring')
 const rests=(thing,on)=>thing?.peg?.seat?.host?.thing===on
 if(!base||!top||!gas)return null
 const {pot,jug,cups}=r
 const reach=(sketch,label,target)=>{
  const t=get(target)
  if(!t?.root)return null
  const p=t.root.position.clone()
  if(t.box?.getCenter)t.root.localToWorld(t.box.getCenter(p))
  return {id:'coffee',sketch,label,at:p.toArray()}
 }
 const cup=i=>'coffee cup '+(i+1)
 const full=cups.findIndex(c=>c.ml>1)
 if(full>=0)return reach('sip',get(cup(full))?.held?'Lift the cup for a sip':'Take a warm cup',cup(full))
 if(r.drunk||cups.some(c=>c.drunk>0)&&jug.ml<1)return null
 if(rests(gas,crate))return reach('unpack','Lift the stove by the pot','moka jug')
 if(gas.held){
  const b=place('bench')
  return {id:'coffee',sketch:'unpack',label:'Set the stove down on a level surface',at:[b.x,b.y,b.z]}
 }
 if(jug.ml>1&&(pot.water<=5||!r.ring.lit)){
  const i=cups[0].drunk>0?1:0
  return reach('pour','Pour the coffee into a cup',base.held||top.held?cup(i):'moka base')
 }
 if(r.ring.lit&&pot.water>5&&rests(top,base)&&rests(base,gas))
  return reach('steam','Listen for the first drops','moka jug')
 if(pot.used)return null
 if(rests(top,base)&&(pot.water<20||pot.coffee<.2))
  return reach('openPot','Lift off the top of the moka','moka jug')
 if(!rests(top,base)){
  if(pot.water<20&&r.canister>0)return reach('water','Pour water into the lower half',get('canister')?.held?'moka base':'canister')
  if(pot.water<20)return null
  if(pot.coffee<.98&&(r.tin>0||r.spoon>0))
   return reach('grounds','Fill the filter with three spoonfuls',get('coffee spoon')?.held?'moka base':'coffee spoon')
  if(pot.coffee<.2)return null
  return reach('joinPot','Set the top back on the pot',top.held?'moka base':'moka jug')
 }
 if(!rests(base,gas))return reach('unpack','Set the pot on the burner',base.held?'gas ring':'moka base')
 if(!r.ring.lit&&r.matches>0)return reach('match','Light the stove with a match',get('matches')?.held?'gas ring':'matches')
 return null
}

// A delivery counts as soon as the crate reaches the yard. Leave a bearing
// to the bench until the last few steps of that same carry.
export function firstNotes(game){
 const {hands,daily}=game,notes=daily.hints()
 const crate=hands.get('coffee crate')
 const {carried:delivered,firstDoor}=game.road?.report?.()||{}
 // Whoever came in without the crate is not sent up to the car first. What is
 // near stands before it, and the crate is still in the book.
 const up=notes.findIndex(x=>x.id==='road')
 if(up>=0&&firstDoor&&!delivered&&!crate?.held)notes.push({...notes.splice(up,1)[0],later:true})
 if(delivered&&crate?.held&&!notes.some(x=>x.id==='road')){
  const b=place('bench')
  notes.unshift({id:'road',label:'Set the crate on the bench',at:[b.x,b.y+.18,b.z]})
 }
 if(delivered||crate?.report&&!hands.get('gas ring')?.peg?.seat?.host){
  const coffee=brewNote(hands)
  if(coffee)notes.splice(notes[0]?.id==='road'?1:0,0,coffee)
 }
 return notes
}

// Where the lantern and the bed stand among them: after the way that somebody is
// on, and at night before the coffee.
export function lampAt(notes,night){
 const i=notes.findIndex(t=>(t.id!=='road'||t.later)&&(t.id!=='coffee'||night))
 return i<0?notes.length:i
}

// From the car the next mark is the bend in the path. A bearing for the
// distant bench alone would lead a new player straight over the bank.
const trail=[[22,41.22],[10,34.5],[4,31.5],[9,26],[20,19],[23,15.5],[17,11],[9,6.5],[3,2]]
function bend(position,at,path=trail){
 let best=Infinity,goal=at
 for(let i=0;i<path.length-1;i++){
  const [x,z]=path[i],a=path[i+1][0]-x,b=path[i+1][1]-z
  const t=Math.min(1,Math.max(0,((position.x-x)*a+(position.z-z)*b)/(a*a+b*b)))
  const d=Math.hypot(position.x-x-a*t,position.z-z-b*t)
  if(d>=best)continue
  best=d
  const p=path[i+(t>.84?2:1)]
  goal=p?[p[0],position.y+1.25,p[1]]:at
 }
 return goal
}

// The landing is reached from the foot of the split steps. Don't point
// someone at the far side of two thick walls from the outdoor bench.
const passage=[[2.3,1.42],[-.95,1.19],[-1.12,-1.2],[-1.88,-2.52],[-1.87,-3.76]]
export function towards(p,note,hands){
 const {at,id}=note
 if(id==='road'&&hands.held?.id==='coffee crate')return bend(p,at)
 if(id!=='lamp'&&id!=='hang'&&id!=='rest')return at
 if(at[0]>-2||at[2]>-2||at[2]<-5.1||p.room==='F.up'||p.z<-6||p.x<-3.6)return at
 if(p.z>4)return bend(p,passageGoal)
 if(p.z>1.65||p.x>-.25||p.z>-2.7)return bend(p,at,passage)
 if(id==='lamp')return at
 if(Math.abs(hands.get('hinge F.pass.door')?.value??2)<.62)return [-3.23,.25,-3.96]
 return [-4.45,.36,-3.74]
}
const passageGoal=[2.3,1.15,1.42]
