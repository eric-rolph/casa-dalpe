// One local seat. Only edges operate a hand. A browser can expose a pad
// for the first time *on* Start, and can reuse its slot on reconnect.
const {abs,hypot,min,max}=Math
const controls=new Set(['KeyI','KeyJ','KeyK','KeyL','ArrowLeft','ArrowRight','ArrowUp','ArrowDown',
 'Enter','Slash','Period','Comma','Semicolon','NumpadEnter','Numpad0'])
const actions={Enter:'touch',NumpadEnter:'touch',Slash:'draw',Numpad0:'draw',Period:'wave'}
const axis=x=>Number.isFinite(x)?max(-1,min(1,x)):0
function stick(out,k,a,b,bow){
 const x=axis(a),y=axis(b),r=hypot(x,y),m=r>.16?(min(1,(r-.16)/.82)**bow)/r:0
 out[k]=m*x;out[k+1]=m*y
}
const button=b=>b===1||b===true||b?.pressed===true||axis(b?.value)>.54
const bit=(p,i)=>button(p.buttons?.[i])
const ignored=e=>e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||
 /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target?.tagName)
const zero={x:0,z:0,turn:0,nod:0,duck:false,fine:false}
export function input(active,toggle,act,cancel){
 const keys=new Set(),drain=new Set(),pads=new Map(),u={...zero},v=new Float32Array(4)
 let owner=null,round=0,guard=false,hidden=false,wasClosed=false
 function disarm(){
  guard=true;Object.assign(u,zero)
  for(const p of pads.values()){p.ready=false;p.start=true}
 }
 function stop(){
  keys.clear();drain.clear();disarm();cancel()
 }
 function reset(){
  // Keep the join key captured until its real release. A held key must
  // never leave and immediately join again, or escape into the host.
  for(const k of keys)if(k!=='Digit2'){drain.add(k);keys.delete(k)}
  owner=null;disarm()
 }
 function event(e,down){
  if(!e||typeof down!=='boolean')return false
  if(e.type==='blur'||e.type==='pagehide'){stop();return false}
  const k=e.code
  if(!down)return keys.delete(k)||drain.delete(k)
  if(keys.has(k)||drain.has(k))return true
  if(hidden||globalThis.document?.hidden||ignored(e)||k!=='Digit2'&&(!active()||!controls.has(k)))return false
  if(e.repeat)return k==='Digit2'||active()
  keys.add(k)
  if(k==='Digit2')toggle()
  else if(actions[k])act(actions[k],'keys')
  return true
 }
 function drop(p){
  pads.delete(p.index)
  if(owner===p){
   owner=null;Object.assign(u,zero);cancel('pad')
   // A different connected controller must come to rest before taking over.
   for(const q of pads.values())q.ready=false
  }
 }
 function unplug(e){
  const p=pads.get(e.gamepad?.index)
  if(p&&(!e.gamepad.id||p.id===e.gamepad.id))drop(p)
 }
 function poll(){
  const closed=!!globalThis.document?.hidden
  if(closed||hidden){
   if(!wasClosed)stop()
   wasClosed=true
   return u
  }
  wasClosed=false
  let list
  try{list=globalThis.navigator?.getGamepads?.()}catch{/* Permissions may change while playing. */}
  const n=Number.isSafeInteger(list?.length)?min(list.length,16):0
  Object.assign(u,zero);round++
  let change=null,which=null
  for(let i=0;i<n;i++){
   const g=list[i]
   if(!g||g.connected===false||g.mapping&&g.mapping!=='standard'||!g.buttons)continue
   const index=g.index??i
   if(!Number.isSafeInteger(index)||index<0||index>63)continue
   let p=pads.get(index)
   if(p?.round===round)continue
   if(p&&p.id!==g.id){drop(p);p=null}
   if(!p){
    p={index,id:g.id,ready:false,start:guard||active(),mask:0}
    pads.set(index,p)
   }
   p.round=round
   const start=bit(g,9),edge=start&&!p.start
   p.start=start
   if(!change&&edge&&(!owner||p===owner))change=p
   if(!active()||owner&&p!==owner)continue
   const a=g.axes
   stick(v,0,a?.[0],a?.[1],1.3);stick(v,2,a?.[2],a?.[3],1.72)
   const mask=+bit(g,0)|bit(g,2)<<1|bit(g,3)<<2
   const duck=bit(g,1),fine=bit(g,6)||bit(g,4)
   const still=!mask&&!duck&&!fine&&!start&&!(abs(v[0])+abs(v[1])+abs(v[2])+abs(v[3]))
   const pressed=mask&~p.mask
   p.mask=mask
   if(!p.ready){if(still)p.ready=true;continue}
   if(!owner&&!still&&!start)owner=p
   if(owner!==p)continue
   u.x=v[0];u.z=v[1];u.turn=v[2];u.nod=v[3];u.duck=duck;u.fine=fine
   if(pressed)which=pressed&1?'touch':pressed&2?'draw':'wave'
  }
  guard=false
  for(const p of pads.values())if(p.round!==round)drop(p)
  if(change){
   toggle()
   if(active()){owner=change;change.ready=false}
   return u
  }
  if(!active())return u
  if(which&&owner)act(which,'pad')
  const k=a=>+keys.has(a)
  u.x=axis(u.x+k('KeyL')-k('KeyJ'));u.z=axis(u.z+k('KeyK')-k('KeyI'))
  u.turn=axis(u.turn+k('ArrowRight')-k('ArrowLeft'))
  u.nod=axis(u.nod+k('ArrowDown')-k('ArrowUp'))
  u.duck||=keys.has('Comma');u.fine||=keys.has('Semicolon')
  return u
 }
 const blur=()=>{hidden=true;stop()},focus=()=>{hidden=false}
 const cover=()=>{if(globalThis.document?.hidden)stop()}
 const events=[['blur',blur],['focus',focus],['pagehide',blur],['pageshow',focus],['gamepaddisconnected',unplug]]
 for(const [name,f] of events)globalThis.addEventListener?.(name,f)
 globalThis.document?.addEventListener?.('visibilitychange',cover)
 return {event,poll,reset,stop,get index(){return owner?.index??null},
  dispose(){
   for(const [name,f] of events)globalThis.removeEventListener?.(name,f)
   globalThis.document?.removeEventListener?.('visibilitychange',cover)
   keys.clear();drain.clear();pads.clear();owner=null
  }}
}
