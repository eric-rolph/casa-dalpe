import * as T from 'three'

// Some of the older tasks have since grown real things: a barrow with handles,
// an axe that splits what stands under it. Where a hand can do the work, the
// task only shows the way there. It never lays out a second barrow, and what
// it used to earn is earned by the hands.
export const naps=['Micio falls asleep with his chin on my sleeve.','Micio kept time with the fire, purring through every pop.','I found a little tuft of ginger fur on my cuff.']
export function byHand({game,state:s,hands,log,save,basket}){
 const V=()=>new T.Vector3(),spot=id=>game.spots.find(o=>o.id===id),shown=id=>{const t=hands.get(id);return t?.shown?t:null}
 const p=V(),q=V(),aside=V().set(8.06,.9,5.66),block=spot('kindling')?.pos||V()
 const centre=(t,out)=>{if(!t.root)return out.copy(t.pos)
  t.root.getWorldPosition(out);return t.box?out.add(t.box.getCenter(q).applyQuaternion(t.root.quaternion)):out}
 const ropes=Array.from({length:8},(_,i)=>'guy rope '+i),bundle=[1,2,3,4].map(n=>['fir round '+n,'split half '+n+'a','split half '+n+'b'])
 const moved=t=>!!t&&(!!t.peg||t.held||t.root.position.distanceToSquared(t.home.p)>.01)
 // How much of a patch was taken by hand today, and what still hangs there.
 const patches=game.props.patches,tally=[0,0]
 function count(i){
  let some=0,left=0
  for(const {picked} of patches[i].parts){const list=picked.visible&&picked.userData.berries;if(list)for(const b of list)b.gone?some++:left++;else picked.visible?left++:some++}
  tally[0]=some;tally[1]=left;return some>0
 }
 const live={
  fire:()=>shown('range mouth'),
  barrow:()=>shown('wheelbarrow'),
  pipe:()=>shown('spring wheel'),
  // An empty barrel has a page of its own.
  draw:()=>s.rainJar?shown('rain butt wheel'):null,
  solar:()=>shown(game.solar.dirtyGlass()?'solar glass':'panel crank'),
  // From the yard the ropes are at hand. Under the canvas nobody reaches them,
  // and whoever wakes up there finds the pole, which does the same.
  snow(){const e=hands.camera.position,pole=shown('tent pole');if(pole&&Math.hypot(e.x-pole.root.position.x,e.z-pole.root.position.z)<2.4)return pole
   let best=null,near=1e9;for(const id of ropes){const t=shown(id);if(!t)continue;const d=centre(t,p).distanceToSquared(aside);if(d<near){near=d;best=t}}return best||pole},
  // On the first journey these two are the house stove's cookbook and the vise.
  Afire:()=>s.farm?null:shown('A stove door'),
  Bfire:()=>s.farm?null:shown('B stove door'),
  // Whoever has begun to fit the washstand by hand goes on by hand. A basin
  // that was carried off is not laid out twice either.
  basin(){const tub=shown('wash basin'),tap=shown('swan-neck tap');return !s.basinFitted&&!moved(tub)&&!moved(tap)?null:tub&&!tub.peg?tub:s.basinFitted?null:tap},
  // A pot that was carried off, or brewed by hand today, is not laid out twice.
  coffee(){const pot=shown('moka');return pot&&(s.poured===s.day||pot.root.position.distanceToSquared(pot.home.p)>.3)?pot:null},
  kindling:()=>shown('splitting axe'),
  cat:()=>shown('Micio')
 }
 // Fruit that a hand has begun to pick is not hung up again for the basket.
 const trail=Array.from({length:14},(_,i)=>spot('pick'+i));for(const [i,o] of trail.entries())live['pick'+i]=()=>s.harvest[i]!==s.day&&count(i)?o:null
 const dial=spot('weather');dial.home=dial.pos.clone()
 const find=id=>hands.lame?null:live[id]?.()||null
 // Prompts ask every frame, and the answer rarely changes.
 const now={}
 function look(){for(const id in live)now[id]=!!find(id)}
 // Where to walk for it. What is already in the hand needs no fetching.
 function way(id){
  const t=find(id);if(!t)return null
  const pos=id==='kindling'&&t.held?block.clone():centre(t,V())
  return {id:/fire$/.test(id)&&id!=='fire'?id:'hand',label:spot(id)?.label||'',pos}
 }

 // ── What the hands have earned ───────────────────────────────────────
 let stoke=null,wood=s.wood|0,gravel=s.gravel||0,run=1,wait=0,late=0
 const range=()=>hands.get('range damper')?.keep?.()?.[0]
 hands.on('use',(mine,t)=>{
  if(mine&&(t?.id==='range mouth'||t?.id==='range door')&&(mine.billet||mine.log||mine.split)){stoke=mine;late=2}
 })
 // The rounds at the block are the bundles that were carried up. Three logs
 // on the rack use one. A log taken back out does not count twice.
 function stack(d){
  s.split=(s.split||0)+d
  if(s.split<3){if(s.farm&&!s.farm.rounds)s.split=Math.min(s.split,2);return save()}
  s.split-=3;s.activity.kindling=(s.activity.kindling||0)+1
  if(s.farm)s.farm.rounds=Math.max(0,s.farm.rounds-1)
  log('Dried larch stacked · '+s.wood+' logs for the stove.')
 }
 // A fresh bundle stands at the block once the last of the wood there is gone.
 function restock(){
  if(!s.farm?.rounds||bundle.some(set=>set.some(shown)))return
  let any=false
  for(const [id] of bundle)if(s.things?.[id]?.length===1){s.things[id]=[s.day-1];any=true}
  if(any){hands.sync();save()}
 }
 // A patch that the hand has emptied is in the basket like any other. A good
 // handful of berries will do, and the rest stays on the canes for today.
 function gathered(){
  const e=hands.camera.position
  for(let i=0;i<14;i++){
   if(s.harvest[i]===s.day||Math.hypot(trail[i].pos.x-e.x,trail[i].pos.z-e.z)>4||!count(i))continue
   if(tally[1]&&!(patches[i].kind===3&&tally[0]>11))continue
   patches[i].begun=s.day;basket(i)
  }
 }
 // He is asked once each time he comes to purr.
 let purring=false
 function stroked(){
  const k=game.micio.act.affection
  if(k<.4)purring=false
  else if(k>.98&&!purring){purring=true;s.pets=(s.pets||0)+1;log(naps[(s.pets-1)%3])}
 }
 // Coffee from the pot on the range, drunk out of the little cup.
 let full=0
 function sipped(){
  const cup=shown('espresso cup'),left=cup?.vessel.level||0
  if(cup&&cup.held&&!cup.pouring&&cup.vessel.liquid==='coffee'&&full-left>.2&&full-left<.45&&s.poured!==s.day){
   s.poured=s.day
   if(s.brew===s.day)save()
   else{s.brew=s.day;s.espressoLeft=0;log('Brewed an espresso.')}
  }
  full=left
 }
 // Called after a finished scene, which has kept its own accounts.
 function rest(){wood=s.wood|0;gravel=s.gravel||0;look()}
 function tick(dt){
  if((wait-=dt)>0)return
  wait=.3;look()
  // The mark of the barrow goes where the barrow goes.
  const cart=now.barrow&&spot('barrow');if(cart)centre(shown('wheelbarrow'),cart.pos)
  const glass=shown('barometer');if(glass&&!glass.held)moved(glass)?centre(glass,dial.pos):dial.pos.copy(dial.home)
  if(hands.task||!hands.physics)return rest()
  gathered();stroked();sipped()
  if(stoke&&(late-=.3)<0)stoke=null
  if(stoke&&(stoke.gone!=null||!hands.get(stoke.id))){
   // A log keeps the fire in overnight, the thin splits beside it for today.
   const long=!stoke.split;stoke=null
   if(range()&&(long?s.longFire!==s.day+1:!s.farm&&s.fire!==s.day)){if(!s.farm)s.fire=s.day;if(long)s.longFire=s.day+1;log(long?'That log will last until tomorrow.':'The fire’s caught.')}
  }
  const w=s.wood|0,d=w-wood;wood=w;if(Math.abs(d)===1)stack(d)
  if((s.gravel||0)>gravel)log('Enough gravel for two sections.');gravel=s.gravel||0
  // Water that only ran into the grass is no jug of water. A can or a pail
  // that has filled under the tap is, long before a third of the barrel is gone.
  const tap=hands.get('rain butt wheel')
  if(tap?.jug){tap.jug=false;if(s.drawn!==s.day){s.drawn=s.water=s.day;log('A jug of rainwater for the kitchen garden.')}}
  const open=shown('spring wheel')?.value||0
  if(open>.6&&s.water!==s.day){s.water=s.day;if(run<=.6)log('The spring runs clear.');else save()}
  run=open
  restock()
 }
 look()
 return {find,way,tick,rest,has:id=>!!now[id]}
}
