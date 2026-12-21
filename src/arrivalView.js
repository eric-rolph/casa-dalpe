import * as T from 'three'
import {settlementNames} from './homesteading.js'
import {foundationNames} from './footings.js'
import {ground} from './world.js'
import {available,currentRun,defaultOrder,postAt,positions,goals,levelOf,roles,suggested,complete,required,siteAt} from './settlement.js'
import {icon} from './ui.js'
import {parts,homes} from './life.js'

const laneNames={clear:'Clearing',camp:'Tent',cargo:'Supplies',heat:'Hearth',path:'Stone paths',herbs:'Herbs',fell:'Firewood',kindling:'Woodpile',Aentry:'Stone house',Bentry:'Workshop'}
const whereabouts={
 clear:['Trail bend','Fire pit','Tent site'],
 camp:['Tent site','Centre pole and guy lines','Inside the tent'],
 cargo:['Trail bend','By the ruins','Beside the tent'],
 path:['Meadow','Tent','House','Workbench','Workshop','Solar panel'],
 heat:['Tripod fire','Coffee and 10 recipes','18 more recipes'],
 herbs:['6 more recipes','2 more recipes','4 more recipes']
}
export const taskName=(s,id)=>{
 if(!id)return 'Explore the property'
 const k=id==='path'?currentRun(s.farm):levelOf(s.farm,id)
 if(id.endsWith('entry'))return foundationNames[k]||roles[id[0]]
 if(id==='kindling')return 'Split the rounds'
 if(id==='fell')return 'Saw a fallen larch'
 if(id==='Bhome'&&s.build[id]===3)return 'The drying rack'
 if(/^[AB]/.test(id))return parts[id.slice(1)][s.build[id]]
 return settlementNames[id]?.[k]||laneNames[id]||id
}

function directions(s,id){
 const f=s.farm
 if(id==='fell')return 'Beech trail'
 if(id==='kindling')return '3 logs per bundle'
 if(/^[AB]/.test(id))return roles[id[0]]
 return whereabouts[id]?.[id==='path'?currentRun(f):levelOf(f,id)]||''
}
export function ledgerLine(s){
 const f=s.farm,items=[]
 if(f.rounds)items.push(f.rounds+(f.rounds===1?' bundle':' bundles'))
 if(s.wood)items.push(s.wood+(s.wood===1?' split log':' split logs'))
 if(f.herbs>=2&&!f.pickedDry){
  const days=Math.max(0,3-s.day+f.drying)
  items.push(days>1?'Herbs dry in '+days+' days':days?'Herbs dry tomorrow':'Herbs ready')
 }
 return items.length?'<p class="stores">'+items.map(t=>'<span>'+t+'</span>').join('')+'</p>':''
}
function line(action,title,note='',tally='',lead=false){
 return '<button class="jobLine'+(lead?' firstJob':'')+'" data-do="'+action+'">'+
   '<span><b>'+title+'</b>'+(note?'<i>'+note+'</i>':'')+'</span>'+
   (tally?'<em>'+tally+'</em>':lead?icon('arrow'):'')+'</button>'
}
export function taskRow(s,id,lead=false){
 return line('go:'+id,taskName(s,id),directions(s,id),'',lead)
}
function paths(f){
 if(f.cargo<2||f.path>=5)return ''
 const runs=(f.order||defaultOrder).slice(f.path)
 return '<details class="pathBook"><summary>Choose a stretch of path</summary>'+
   runs.map(i=>line('pave:'+i,whereabouts.path[i],settlementNames.path[i])).join('')+'</details>'
}
export function development(s){
 const f=s.farm,id=suggested(s)
 const choices=['clear','camp','heat','cargo','path','herbs','Aentry','Bentry','fell','kindling']
   .filter(n=>n!==id&&available(s,n)&&!complete(f,n))
 // Supper, visitors and rest already have places on this page.
 return (id?taskRow(s,id,true):'')+choices.map(n=>taskRow(s,n)).join('')+paths(f)+ledgerLine(s)
}
export function workList(s){
 const f=s.farm,active=[],later=[],finished=[]
 for(const id of Object.keys(goals)){
   if(id.endsWith('entry'))continue // Each house already has its own list below.
   if(complete(f,id)){finished.push(laneNames[id]);continue}
   const stage=levelOf(f,id)
   // Opening a future job asks the existing plan view for its prerequisite.
   // Several jobs often share one, especially before clearing the path.
   const item=line('go:'+id,laneNames[id],taskName(s,id),stage?stage+' / '+goals[id]:'')
   if(required(s,id))later.push(item)
   else active.push(item)
 }
 const waiting=later.length?'<details class="pathBook"><summary>Later</summary>'+later.join('')+'</details>':''
 const done=finished.length?'<details class="pathBook"><summary>Finished ('+finished.length+')</summary><p class="sub">'+finished.join(', ')+'</p></details>':''
 return '<h3>At camp</h3>'+active.join('')+paths(f)+waiting+done+ledgerLine(s)
}
export const gateText=(s,id)=>{
 const f=s.farm,need=required(s,id)
 if(id==='kindling')return 'The fallen larch on the beech trail has wood to split.'
 if(id==='cook'||id==='coffee')return f.heat?'Fit the range for coffee and the recipe book.':'Build a fire ring for supper. The range adds coffee and the recipe book.'
 if(id==='herbs')return f.herbs===2?'The spice shelf goes beside the house stove.':'The drying line hangs by the camp range.'
 if(id==='rest'||id==='snow')return 'Pitch the tent on the wooden platform first.'
 if(need==='kindling')return 'Set aside one split log for the fire.'
 if(need==='heat')return f.heat?'Fit the camp range first.':'Build the fire ring first.'
 if(need==='clear')return id==='heat'?'Clear a place for the fire.':'Clear a level spot for the tent.'
 if(need==='camp')return id==='cargo'?'Pitch the tent before the delivery arrives.':'Unpack the bedding before fitting the range.'
 if(need==='cargo')return ['path','bench','barrow','slabs','pane','salvage'].includes(id)||/^[AB]/.test(id)?'Stack the timber and slate first.':'Unpack the last delivery for the tools.'
 if(need.endsWith('entry'))return 'Finish the '+roles[need[0]].toLowerCase()+' walls and doorway first.'
 if(need.endsWith('wall'))return 'Point two sections of wall to support the beams.'
 if(need.endsWith('beam'))return 'Set two beams to carry the roof.'
 if(need.endsWith('roof'))return 'Lay two courses of roof stone first.'
 return 'Finish the job below first.'
}
export function addSites(game,s){
 const f=s.farm
 if(!f)return
 for(const id of Object.keys(positions)){
   game.spots.push({id,pos:new T.Vector3(),label:laneNames[id],verb:'Work here'})
 }
}
export function site(s,id){
 if(!s.farm||!positions[id])return
 const [x,z]=siteAt(s.farm,id)
 return new T.Vector3(x,ground(x,z),z)
}
export function refreshSites(game,s){
 const f=s.farm
 if(!f)return
 game.cask.root.visible=f.cargo>=3
 game.notes.forEach((m,i)=>m.visible=available(s,'note'+i))
 for(const sp of game.spots){
   const id=sp.id
   if(positions[id]){
     const [x,z]=postAt(f,id)
     sp.pos.set(x,ground(x,z)+(id==='herbs'?1.45:id==='camp'?.72:id==='cargo'?.82:.44),z)
     sp.label=taskName(s,id)
     sp.verb=directions(s,id)
   }else if(id.endsWith('entry')){
     const h=id[0],done=f.base[h]===8
     sp.pos.y=done?1.36:.62
     sp.label=homes[h]
     sp.verb=done?'Repairs':taskName(s,id)
   }else if(id==='Afire'){
     sp.label='House stove';sp.verb='Cook'
   }else if(id==='Bfire'){
     sp.label='Workshop bench';sp.verb='Make a drawbore pin'
   }
 }
}
// Return at standing height with the finished work and the next site in view.
export function seeWork(game,walk,s,id){
 const f=s.farm
 const views={
   camp:[[5.48,5.26,-.12,-.29],[5.22,5.45,-.17,-.18],[5.63,5.03,-.14,-.26]],
   clear:[[-1.93,13.26,-.71,-.22],[2.75,11.21,-.39,-.26],[5.18,6.71,-.16,-.29]],
   cargo:[[.59,11.75,-.22,-.36],[.75,11.35,-.07,-.31],[3.7,7.68,-.28,-.2]],
   heat:[[3.16,11.35,-.27,-.36],[2.07,5.03,-.23,-.29],[.38,4.13,.55,-.16]],
   herbs:[[2.15,4.66,0,-.17],[2.15,4.66,0,-.17],[.38,4.13,.55,-.16]]}
 const pose=views[id]?.[levelOf(f,id)-1]
 if((id==='heat'||id==='herbs')&&f[id]===3){
   // At the inside of the doorway, look across to the new stove or spice shelf.
   const room=game.scene.getObjectByName('Baita A'),p=room.localToWorld(new T.Vector3(.04,0,.56))
   walk.place(p.x,p.z,room.rotation.y+(id==='heat'?.94:.54),id==='heat'?-.24:-.06)
   stepAside(game,walk);return
 }
 if(pose)walk.place(...pose)
 else if(id.endsWith('entry')||id==='fell'){
   const {x,z,yaw,pitch}=walk.data
   walk.place(x,z,yaw,Math.max(id==='fell'?-.33:f.base[id[0]]>=6?-.12:-.33,pitch))
 }
 stepAside(game,walk)
}
// Re-evaluate collision after raising canvas or setting stone where the
// walker was standing. Move only as far as the nearest safe foothold.
export function stepAside(game,walk){
 const {x,z,yaw,pitch}=walk.data
 if(!game.blocked(x,z,.251))return
 for(let d=.12;d<6;d+=.12){
  for(let j=0;j<32;j++){
   const a=yaw+Math.ceil(j/2)*(j%2?1:-1)*Math.PI/16
   const u=x+Math.sin(a)*d,v=z+Math.cos(a)*d
   if(!game.blocked(u,v,.303)){walk.place(u,v,yaw,pitch);return}
  }
 }
}
