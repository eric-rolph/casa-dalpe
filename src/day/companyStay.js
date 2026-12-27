// A promise, an address and somewhere to sleep are different things.
// Keep the chosen way through an empty house, roof work or a garden.
// Closing a hinged door for the night does not remove a bed.
const passable=o=>o&&['hole','old','plank','glass'].includes(o.leaf)&&o.size[0]>=.62&&o.size[1]>=1.35
const overlaps=(a,b)=>b&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
export function requested(plan,way){
 const one=plan.site?.home||'faggio'
 return way==='valley'?'valley':way==='two'?(one==='sole'?'faggio':'sole'):one
}
export function shelter(plan,home){
 if(home==='valley'||home==='beech')return null
 const c=plan[home],roof=c?.roof
 if(!c||c.fill)return 'garden'
 if(!roof||roof.state==='gone'||roof.off||roof.on||
    !['mended','new'].includes(roof.state)&&roof.under!=='boards')return 'roof'
 if(!c.beds?.length)return 'bed'
 for(const b of c.beds){
  const r=c.rooms?.[b.room],a=b.at,q=r?.box
  if(!q||!a||b.kind==='none'||!r.floor||!Number.isFinite(c.floors[r.level])||
    a[0]<q[0]||a[1]<q[1]||a[2]>q[2]||a[3]>q[3]||overlaps(a,r.gap))continue
  if(c.fires?.some(f=>f.room===b.room&&overlaps(a,f.at)))continue
  const room=b.room==='view'?'hill':b.room
  if(b.room==='view'&&!passable(c.cross?.open?.['S.in.door']))continue
  for(const id in c.open){
   const o=c.open[id]
   if(o.room===room&&/\.(door|stable(?:-\d)?)$/.test(id)&&passable(o))return null
  }
 }
 return 'access'
}
export function lodging(plan,way){
 const home=requested(plan,way),reason=shelter(plan,home)
 return {home,stay:reason?'valley':home,visit:reason?'beech':home,pending:!!reason,reason}
}
