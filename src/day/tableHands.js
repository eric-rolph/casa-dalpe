// A completed hand movement, from either side of one shared table.
// The owner of the session orders inputs and checks the person's reach.
// A view describes a particular piece of work, never permission to write
// a bag, a position, an arbitrary event or a recipe.
export function handwork(life,journey){
 const targets=new Map(),held=new WeakMap(),{s}=life
 let busy=false
 const place=id=>id.startsWith('row.')||id.startsWith('cover.')?id:
  id.startsWith('starts.')?'seed':['eat','share','guest','pass'].includes(id)?'serving':
  ['invite','shade','parcel','can','handle'].includes(id)?id:'board'
 function view(t,slot){
  const {id,zone}=t
  const v=[journey.now.day,s.hands[zone]||0]
  if(zone==='board'){
   v.push(s.board,s.cuts,s.heat,s.smoke,s.spoon,s.cooked)
   if(id==='spoon'||id==='board'&&!s.board.length)v.push(life.remembered())
   if(id==='harvest'){
    const key=life.tray()[slot]||''
    v.push(key,key?life.count(key):0)
   }
   if(id==='wood')v.push(life.count('wood'))
  }else if(zone==='serving'){
   const p=life.plate()
   v.push(p?.key,p?.items,p?.n,s.cooked,s.eaten,s.shared,!!s.offered)
  }else if(id.startsWith('row.')){
   const i=Number(id.slice(4)),p=s.rows[i],phase=life.stage(i).phase
   v.push(p,phase)
   if(!p.seed)v.push(s.seed)
   else if(phase!=='ripe')v.push(s.can,s.rain,life.count('water'),s.mulch)
  }else if(id==='can')v.push(s.can,s.rain,life.count('water'),s.rows.map(p=>[p.seed,p.wet,p.ripe]))
  else if(id==='handle')v.push(life.tray())
  else if(id==='parcel')v.push(s.parcel)
  else if(id==='shade'||id==='invite')v.push(s.cloth,s.invited,s.guest,s.joined)
  return JSON.stringify(v)
 }
 function intent(id,slot=0,stroke=false){
  const t=targets.get(id)
  if(!t||!Number.isInteger(slot)||slot<0||slot>=t.slots||typeof stroke!=='boolean')return null
  return {id,slot,stroke,view:view(t,slot)}
 }
 function use(input,player=1){
  if(!input||busy||(player!==1&&player!==2))return false
  const {id,slot,stroke}=input,t=targets.get(id)
  if(!t||!Number.isInteger(slot)||slot<0||slot>=t.slots||typeof stroke!=='boolean'||input.view!==view(t,slot))return false
  busy=true
  try{return life.withHand(player,t.zone,()=>t.commit(slot,stroke))}
  finally{busy=false}
 }
 // The hit object from pointer-down lives through the gesture in holding.
 // The keyboard makes the same request at the moment of use.
 function bind(id,slots,commit){
  const key='ta.'+id
  targets.set(key,{id,slots,zone:place(id),commit})
  function grab(hit,slot){if(hit)held.set(hit,{ledger:s.hands,input:intent(key,slot)})}
  function press(hit,slot,stroke){
   const grip=held.get(hit)
   if(hit)held.delete(hit)
   // The store reuses each open book but replaces its contents on load.
   // A finger still down on the previous household must be lifted first.
   if(grip&&grip.ledger!==s.hands)return false
   const input=grip?.input||intent(key,slot)
   return !!input&&use({...input,stroke},1)
  }
  return {grab,press}
 }
 return {bind,intent,use,dispose(){targets.clear()}}
}
