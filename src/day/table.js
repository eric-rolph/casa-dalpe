import * as T from 'three'
import {handwork} from './tableHands.js'
import {tableLife} from './tableLife.js'
import {studio} from './tableArt.js'
import {garden} from './tableGarden.js'
import {kitchen} from './tableKitchen.js'
import {food,steps,crocks} from './tableRecipes.js'

const {min,max,round,hypot,abs}=Math
const stock=[...new Set([...Object.keys(food),...Object.keys(steps),'water','wood'])]
const prefix='ta.'
const field=new Set(['day','field','pick','wet','can','seeds'])
const note={mill:'Grind the rye',measure:'Turn the spoon in the cup',chop:'Prepare the next ingredient',ladle:'Lift out the soup',stir:'Turn the spoon',
 knead:'Press the rye dough',fold:'Fold it over',score:'Draw the knife across',bake:'Cover the embers',
 toss:'Toss the bowl',sizzle:'Warm the pan',pour:'Tilt the jug',turn:'Turn it over',jar:'Fill a jar',
 roll:'Roll it out',cut:'Cut the dough',toast:'Toast the rice',fan:'Lay the slices',press:'Crush the fruit',
 tear:'Tear the leaves',steep:'Lift out the herbs'}

// A tap and a deliberate stroke end at the same saved joint. Keyboard use
// calls act directly, a finger turns the tool before it crosses that joint.
// Nothing is spent by grabbing something and then letting go.
export function make(game,plan){
 const {scene,hands,journey,daily}=game
 const root=new T.Group(),name='ta.orto'
 root.name=name;root.userData.solid=false
 scene.add(root);game.name?.(name,root)
 const controls=[],byId=new Map(),points={},art=studio(game,root),seen=new Float64Array(stock.length)
 let beds,work,alive=true,previous=journey.now.day,near=false,redress=true
 function inventory(){
  let dirty=false
  for(let i=0;i<stock.length;i++){
   const v=daily.bag[stock[i]]||0
   if(v!==seen[i]){seen[i]=v;dirty=true}
  }
  return dirty
 }
 function changed(area,sound){
  if(!alive)return
  redress=true
  if(sound)game.sound?.(sound,.58)
  if(field.has(area))beds?.draw()
  if(inventory()||!['seeds','can','wet'].includes(area))work?.draw()
  game.shadow?.ask?.([10,.4,.35],3.65)
 }
 const life=tableLife(game,changed),shared=handwork(life,journey)
 function aim(id,at){points[id]=at.slice()}
 function touch(id,at,size,material,act,options={}){
  const o=new T.Group(),key=prefix+id
  o.position.set(...at);o.name=key;root.add(o)
  const box=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(...size))
  const t={root:o,motion:0,gesture:'',active:false}
  const {axis='x',n=1,gesture=()=>'tap',watered}=options,k=axis==='z'?2:0
  const slot=hit=>min(n-1,max(0,round(((hit?.point?.[axis]??at[k])-at[k])*n/size[k]+(n-1)/2)))
  const {grab,press}=shared.bind(id,n,(j,stroke)=>{
   const g=gesture(),index=life.s.cuts
   if(!alive||act(j,null,stroke)===false)return false
   t.gesture=g;t.index=index;t.motion=1;t.active=true
   return true
  })
  const perform=(hit,rub=false)=>press(hit,slot(hit),rub)
  function rub(dx,dy,grip){
   const stroke=grip.table??={dx:0,dy:0,length:0,start:gesture(),done:false}
   if(stroke.done)return
   const mode=stroke.start
   stroke.dx+=dx;stroke.dy+=dy
   const x=abs(stroke.dx),y=abs(stroke.dy)
   stroke.length+=hypot(dx,dy)
   const reach=max(32,min(78,(globalThis.innerHeight||720)*.062))
   const length=mode==='stir'||mode==='knead'||mode==='mill'?stroke.length*.67:
    mode==='pick'?y+.58*x:mode==='chop'||mode==='score'?max(x,y)+.36*min(x,y):hypot(x,y)
   t.motion=min(1,length/reach);t.active=true;t.gesture=mode;t.index=life.s.cuts
   if(t.motion<1)return
   stroke.done=true
   if(!perform(grip.hit,true)){t.motion=0;return}
   if(mode==='chop'&&gesture()==='chop'){
    stroke.length=stroke.dx=stroke.dy=0;stroke.done=false;grab(grip.hit,slot(grip.hit))
   }
  }
  const how={material,brief:true,box,shape:options.round?'can':'box',small:max(...size)<.41,
   size:max(...size),grabbed:hit=>grab(hit,slot(hit)),act:hit=>perform(hit),rub,sign:'turn'}
  if(watered){
   const dry=()=>{
    const i=Number(id.slice(4)),p=life.s.rows[i]
    return p?.seed&&!p.wet&&life.stage(i).phase!=='ripe'
   }
   // The second shape is for leaves only. It can be picked from
   // above, but never holds a dropped cup up in the air.
   const half={x:.211,y:.011,z:.202},offset={x:0,y:-.04,z:0}
   how.shape=R=>[R.ColliderDesc.cuboid(size[0]/2,.021,size[2]/2).setTranslation(0,-.072,0),
    R.ColliderDesc.cuboid(half.x,half.y,half.z).setTranslation(0,offset.y,0).setSensor(true)]
   t.grow=height=>{
    const y=max(.011,(height-.025)*.5)
    if(y===half.y)return
    half.y=y;offset.y=-.051+y
    const leaves=t.handle.colliders?.[1]
    if(leaves){
     leaves.setHalfExtents(half);leaves.setTranslationWrtParent(offset)
     hands.physics?.touch?.()
    }
   }
   Object.assign(how,{watered,accepts:other=>other?.id==='bucket'&&dry()&&life.count('water')?'pour':null,
    accept:()=>!!dry()&&perform()})
  }
  t.handle=hands.press(key,o,how);t.slots=n;t.axis=axis;t.size=size
  byId.set(key,{t,slot});controls.push(t);aim(id,at)
  return t
 }
 const kit={game,touch,life,art,aim}
 beds=garden(kit);work=kitchen(kit)
 let ledger=life.s.hands
 function redraw(){
  if(ledger!==life.s.hands){
   ledger=life.s.hands
   for(const t of controls){t.active=false;t.motion=0;t.gesture=''}
  }
  beds.draw();work.draw();inventory();previous=journey.now.day;redress=true
  beds.tick();work.tick()
 }
 redraw();art.mount()
 const hint=(id,label)=>({at:[...points[id]],label})
 function guide(){
  const {s}=life,next=life.next()
  const add=life.suggestion()
  if(add){
   const i=life.tray().indexOf(add)
   if(i>=6)return hint('handle','Turn the basket')
   return hint(crocks.includes(add)?'crock.'+add:'harvest.'+i,'Add '+food[add].toLowerCase())
  }
  if(next)return hint(next==='chop'?'board':'pan',note[life.gesture()])
  if(s.offered?.human)return hint('guest','Take the bowl on the other side')
  if(life.plate())return s.invited?hint('share','Set a second bowl'):hint('eat','Taste the meal')
  if(s.parcel.length)return hint('parcel','Open the returned basket')
  if(life.tray().length)return hint('harvest.0','Bring a handful to the board')
  for(let i=0;i<s.rows.length;i++)if(life.stage(i).phase==='ripe')return hint('row.'+i,'Pick the ripe crop')
  const vacant=s.rows.findIndex(p=>!p.seed)
  if(vacant!==-1)return hint('row.'+vacant,'Sow in the loose soil')
  const dry=s.rows.findIndex(p=>!p.wet)
  if(dry!==-1&&(s.can||s.rain||life.count('water')))return hint('row.'+dry,'Water the seeds')
  return hint('crock.potato','Lift a potato to the board')
 }
 const removeGuide=daily.guide('table',guide)
 const report=()=>({...life.report(),
  targets:controls.map(t=>({id:t.handle.id,at:t.root.position.toArray(),size:[...t.size],slots:t.slots,axis:t.axis})),
  at:Object.fromEntries(Object.entries(points).map(([id,p])=>[id,p.slice()]))})
 // The same world-space hit convention as company. For a delayed
 // hand-off, attach the intent seen on the other screen at pointer-down.
 function cooperate(hit){
  const h=hit?.thing,entry=byId.get(h?.id),d=hit?.distance
  if(!alive||!entry||(hit.player??hit.by)!==2||h!==entry.t.handle||hands.get(h.id)!==h||h.shown===false)return false
  if(!Number.isFinite(d)||d<0||d>(h.reach??2.75)||hit.day!=null&&hit.day!==journey.now.day)return false
  if(hit.point){
   const {x,y,z}=hit.point,{size,root}=entry.t,p=root.position
   if(![x,y,z].every(Number.isFinite))return false
   const r=h.shape==='can'?max(size[0],size[2])*.5:0
   if(abs(x-p.x)>(r||size[0]*.5)+.005||abs(z-p.z)>(r||size[2]*.5)+.005)return false
   // Crop rays may hit a ripe head well above the little box of soil.
   if(typeof h.shape!=='function'&&abs(y-p.y)>size[1]*.5+.005)return false
  }else if(entry.t.slots>1)return false
  const i=entry.slot(hit),input=hit.intent??shared.intent(h.id,i,!!hit.stroke)
  return input?.id===h.id&&input.slot===i&&(hit.stroke==null||input.stroke===hit.stroke)&&shared.use(input,2)
 }
 const api=game.table=Object.freeze({report,cooperate,intent:shared.intent,use:shared.use,rainTop:beds.rainTop})
 function tick(dt){
  if(!alive)return
  if(ledger!==life.s.hands)redraw()
  const day=journey.now.day
  if(previous!==day){previous=day;life.dawn()}
  life.shower(game.weather?.(),points)
  const camera=game.camera?.position||game.walk?.data
  const other=game.tandem?.camera?.position
  const near2=min(camera?(camera.x-10)**2+camera.z**2:0,other?(other.x-10)**2+other.z**2:Infinity)
  art.distance(near2)
  const close=near2<64
  if(!close&&!near)return
  if(close&&inventory()){work.draw();redress=true}
  for(let i=0;i<controls.length;i++){
   const t=controls[i];if(!t.active)continue
   redress=true
   if(!close)t.motion=0
   else if(hands.grip?.thing!==t.handle)t.motion=T.MathUtils.damp(t.motion,0,t.gesture==='pour'?3.4:7.5,dt)
   if(t.motion<.004){t.motion=0;t.active=false}
  }
  if(redress||near!==close){beds.tick();work.tick(dt);redress=false}
  else work.simmer()
  near=close
 }
 return {tick,refresh(){redraw();game.shadow?.ask?.([10,.4,.35],3.65)},dispose(){
  if(!alive)return
  alive=false;removeGuide();shared.dispose();byId.clear();life.dispose();work.dispose?.()
  for(const t of controls)hands.remove(t.handle.id,true)
  art.dispose();game.name?.(name,null)
  if(game.table===api)delete game.table
 }}
}
