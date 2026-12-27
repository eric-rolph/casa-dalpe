import {wallHead} from '../site.js'

// A flue has one accessible cleaning eye on each floor it can start from.
// At floor level a separate iron dog marks the front of the hearthstone.
// The two remain reachable with a stove standing on the slab.
export function firePlaces(c,id,y,add){
 const small=id==='S.view',sole=id[0]==='S',room=id.slice(2)
 if(id==='S.low'||id==='S.deep')return
 const [x,z,u,v]=small?c.stove2:c.flue.box
 const old=c.fires.find(f=>f.room===room)
 const down=id==='F.down',sign=small?-1:1
 if(!small)add('stack',id,[x-.19,y+1.24,z+.105],0)
 if(id==='F.up'){
  const b=c.rooms.up.box
  // Keep the pry point on the joist that remains beside the well.
  add('loft',id,[b[0]+2.24,y+.034,b[1]+2.66],0,{foot:true})
 }
 const wide=old?.at||[x,z,u,v]
 const lip=small?wide[1]-.17:wide[3]+.17
 const center=sole?(x+u)/2:x-.05
 const soot=old?.kind==='hearth'&&down
 if(!soot)add('grate',id,[center,y+.038,lip],small?Math.PI:0,{foot:true})
 if(down&&(!old||soot)){
  // The blackened stones under the old loft. Only a real opening
  // under the poles allows this hearth to draw without a chimney.
  const [a,b]=c.rooms.down.box
  add('smoke',id,[a+.95,y+.038,b+2.52],0,{foot:true})
 }
}
function coversGap(c){
 const r=c.rooms.up,a=c.rooms.down.box,g=r.gap
 return g&&g[0]<=a[0]+.45&&g[1]<=a[1]+1.35&&g[2]>=a[0]+1.45&&g[3]>=a[1]+2.35
}
const near=x=>Math.round(x*1000)/1000
const touches=(a,b)=>a&&b&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
export function firing(c,p,m,side){
 const {home,id:room}=p,r=c.rooms[room.slice(2)],old=c.fires.find(f=>f.room===room.slice(2))
 const stack=c.flue
 if(p.kind==='loft'){
  const [a,b,u,v]=r.box,gap=[a,b,near(a+(u-a)/2+.05),v]
  if(c.fill||c.roof.under!=='poles'||c.levels.some(l=>l.at))return null
  if(!r.gap&&m==='iron')return {kind:'loft',n:4,deeds:[{do:'floor',room,kind:r.floor,gap}]}
  if(m==='larch'&&gap.every((n,i)=>r.gap?.[i]===n))return {kind:'floor',n:4,deeds:[{do:'floor',room,kind:r.floor}]}
  return null
 }
 if(p.kind==='stack'){
  if(c.fill&&!r.level||c.fires.some(f=>f.kind==='hearth'&&!c.rooms[f.room].level)&&stack.state==='none')return null
  const kind=m==='slate'?'piers':m==='lime'?'stump':m==='iron'?stack.state==='none'?'pipe':'none':null
  if(!kind)return null
  if(kind==='none')return c.fires.length?null:{kind:'release',n:3,deeds:[{do:'flue',home,kind}]}
  const from=!r.level||c.fires.some(f=>!c.rooms[f.room].level)?'down':'up'
  if(stack.state===kind&&stack.from===from)return null
  const [a,b,u,v]=c.box,top=Math.ceil((wallHead(c,(a+u)/2,(b+v)/2)+.6)*10)/10
  return {kind:'stack',n:kind==='pipe'?3:5,deeds:[{do:'flue',home,kind,from,top}]}
 }
 const under=p.kind==='smoke',small=room==='S.view'
 if(old&&m==='iron')return {kind:'release',n:3,deeds:[{do:'fire',room,kind:'none'}]}
 const kind=under?(m==='slate'?'hearth':null):
  m==='iron'?'little':small?null:m==='lime'?'cook':m==='slate'?(r.level?'hearth':'oven'):null
 if(!kind||old?.kind===kind)return null
 if(!under&&(stack.state==='none'||!r.level&&stack.from!=='down'))return null
 if(under&&!coversGap(c))return null
 if(under&&stack.state!=='none')return null
 const base=!r.level?'ground':kind==='little'?'slabs':'pier'
 const [x,z,u,v]=small?c.stove2:stack.box
 let at=[x,z,u,v]
 if(under){
  const [a,b]=r.box
  at=[a+.45,b+1.35,a+1.45,b+2.35]
 }else if(kind==='cook'){
  // The light sheet stove has a single plate. The double range needs
  // two more hands of room and a load-bearing stone base.
  if(!r.level)at=[u-.85,z,u,z+.65]
  // The stack of the small cabin stands in its corner, so there they grow
  // away from the wall, and stop short of the stair.
  else if(home==='faggio')at=[u-.9,z,u-.05,z+.65]
  else if(stack.state!=='pipe'||side<0)at=[x+.05,z,x+.9,z+.65]
 }else if(kind==='hearth')at=home==='faggio'?[u-1.03,z,u-.05,z+.85]:[x+.05,z,x+1.15,z+.85]
 else if(kind==='oven')at=[u-1,z,u,z+1]
 at=at.map(near)
 if(touches(r.gap,at)||c.fill&&!r.level)return null
 return {kind:'grate',n:kind==='little'?3:5,deeds:[{do:'fire',room,kind,base,at}]}
}
