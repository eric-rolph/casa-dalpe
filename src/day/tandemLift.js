// The sole join in dwelling.js is the addition of
// cooperate:lifting(game,w,handles,p=>{dirty=true;shadow(p,1.5)}).
// Keep all spending, notch limits and the final peg in the workshop.
export function lifting(game,w,handles,changed){
 let working=false
 const point=new Array(3)
 let probe
 return function cooperate(hit){
  const t=hit?.thing,i=hit?.intent,key=t?.dwellingJoint
  const camera=game.tandem?.camera
  if(working||!camera||hit?.player!==2||hit.day!==game.journey.now.day||!t||t.dwellingEnd!==1||
    !key||t.id!=='dw.1.'+key||handles.get(t.id)!==t||game.hands.get(t.id)!==t||
    t.shown===false||t.held||t.root.visible===false||i?.id!==t.id||i.end!==1)return false
  const d=hit.distance,q=hit.point
  if(!q||!Number.isFinite(d)||d<0||d>Math.min(2.71,t.reach??2.71))return false
  // A sling is a .235 × .203 × .092 m cuboid in its own frame.
  probe??=t.root.position.clone()
  camera.getWorldDirection(probe).multiplyScalar(d).add(camera.position)
  if(probe.distanceToSquared(q)>.000004)return false
  t.root.worldToLocal(probe.copy(q)).toArray(point)
  if(!point.every(Number.isFinite)||Math.abs(point[0])>.121||
    Math.abs(point[1])>.105||Math.abs(point[2])>.05)return false
  const p=w.find(key),j=w.s.work[key]
  // The other player may have lifted the opposite end in this frame.
  // Only this notch must still be where we saw it. Never let this call
  // fall through into stroke's final deed or a helper's mirrored lift.
  if(!p||!j?.ends||j.mark!==i.mark||j.ends[1]!==i.notch||
    ![0,1].includes(i.notch)||i.notch>j.ends[0]||w.help()||!w.check(p,j))return false
  working=true
  try{
   if(!w.stroke(p,1))return false
   j.helper=2
   game.daily.save();changed(p)
   game.daily.emit('lifted',{home:p.home,id:key,player:2,end:1,notch:j.ends[1]})
   return true
  }finally{working=false}
 }
}
