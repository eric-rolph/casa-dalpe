import * as T from 'three'
import {settlementNames} from './homesteading.js'
import {foundationNames} from './footings.js'
import {ground} from './world.js'
import {available,firstTask,bookRoom,currentRun,defaultOrder,postAt,positions,goals,hearthName,levelOf,roles,suggested,complete,required,siteAt} from './settlement.js'
import {row,icon,button} from './ui.js'
import {parts,homes,visitor,visitors} from './life.js'

const laneNames={clear:'Clearing',camp:'Shelter',cargo:'Supplies',heat:'Fire & kitchen',path:'Stone paths',herbs:'Herbs & spices',fell:'Woodland',kindling:'Woodpile',Aentry:'House shell',Bentry:'Workshop shell'}
const glyphs={camp:'tent',clear:'leaf',cargo:'tool',heat:'fire',path:'pin',herbs:'leaf',fell:'tool',kindling:'tool'}
const whereabouts={
 clear:['At the bend below the cabins','On the hearth site','On the tent terrace'],
 camp:['Lay the canvas kit out on level ground','Seat the centre pole and tension the guy lines','Unpack the blankets and light a candle'],
 cargo:['Meet the pack delivery by the trail','Stage stone and timber near the ruins','Set out the kitchen and connect the utilities'],
 path:['Meadow approach','To the tent','To the house','Along the workbench','Up to the workshop','To the solar stand'],
 heat:['A tripod for outdoor suppers','Stovetop espresso and ten mountain recipes','Space for eighteen more recipes'],
 herbs:['Make room for six more recipes','Sage, lavender and thyme · two more recipes','Four final recipes beside the stove']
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
export const ledgerLine=s=>{
 const f=s.farm
 return '<p class="sub">'+hearthName(s)+' &nbsp; · &nbsp; '+f.rounds+' bundles &nbsp; · &nbsp; '+(s.wood||0)+' split logs'+(f.heat>1?' &nbsp; · &nbsp; '+bookRoom(s)+' recipe spaces':'')+(f.herbs>=2&&!f.pickedDry?' &nbsp; · &nbsp; Drying herbs · '+Math.max(0,3-s.day+f.drying)+' mornings left':'')+'</p>'
}
export function taskRow(s,id){
 const f=s.farm,k=levelOf(f,id),g=goals[id]
 let where=whereabouts[id]?.[id==='path'?currentRun(f):k]||laneNames[id]||roles[id[0]]
 if(id==='fell')where='Beech trail · '+f.rounds+' bundles on hand'
 if(id==='kindling')where='Beech trail · one bundle yields three logs'
 return row('go:'+id,taskName(s,id),where,glyphs[id]||'house',g?k+' / '+g:'')
}
function paths(f){
 if(f.cargo<2||f.path>=5)return ''
 const runs=(f.order||defaultOrder).slice(f.path)
 return '<details><summary>Choose a stretch of path · '+f.path+' / 6</summary><div class="two">'+runs.map(i=>row('pave:'+i,whereabouts.path[i],settlementNames.path[i],'pin')).join('')+'</div></details>'
}
function atDusk(s){
 const f=s.farm
 if(s.hour<2||f.camp<2)return ''
 const caller=visitor(s)
 if(caller>=0)return row('go:guest','Have coffee with '+visitors[caller][0],'By the table before moonrise','coffee')
 if(f.heat>0&&s.served!==s.day&&s.feast!==s.day)
   return row(f.heat===3?'go:Afire':f.heat>1?'go:cook':'go:tripod',f.heat===3?'Supper in the house':'Supper outside','A quiet end to the day','food')
 if(f.herbs>=2&&!f.pickedDry)return row('go:rest','Turn in by candlelight','Let the bundles dry overnight','tent')
 return ''
}
export function development(s){
 const f=s.farm,id=suggested(s)
 const choices=['clear','camp','heat','cargo','path','herbs','Aentry','Bentry','fell','kindling'].filter(n=>available(s,n)&&!complete(f,n))
 const head=id?'<button class="nextDay" data-do="go:'+id+'"><span><small>'+icon(glyphs[id]||'house')+' '+(laneNames[id]||roles[id[0]])+' · A suggestion</small><strong>'+taskName(s,id)+'</strong></span>'+icon('arrow')+'</button>':''
 return head+ledgerLine(s)+paths(f)+atDusk(s)+'<div class="two">'+choices.filter(n=>n!==id).map(n=>taskRow(s,n)).join('')+'</div>'
}
export function workList(s){
 const f=s.farm
 const explain=id=>{
  let n=firstTask(s,id)
  const k=levelOf(f,id)
  return row('go:'+n,laneNames[id],complete(f,id)?'Finished':(id===n?'Next · ':'First · ')+taskName(s,n),glyphs[id]||'house',k+' / '+goals[id])
 }
 return '<h3>The property</h3>'+ledgerLine(s)+paths(f)+'<div class="two">'+Object.keys(goals).map(id=>complete(f,id)?
   '<div class="laid">'+icon(glyphs[id]||'house')+laneNames[id]+' · Complete</div>':explain(id)).join('')+'</div>'
}
export const gateText=(s,id)=>{
 const f=s.farm
 if(id==='kindling')return 'Bring a bundle of rounds from the fallen larch to the splitting block.'
 if(id==='heat'&&f.heat===2)return 'For a stove indoors, raise the house shell, point two wall sections, set two beams and lay two roof courses. Set aside one split log.'
 if(id==='heat')return f.heat?'Finish furnishing camp and unpack the last supplies. Keep one split log for the first fire in the range.':'Clear the hearth and split a bundle of fallen wood for the first fire.'
 if(id==='cook'||id==='coffee')return 'Tripod suppers begin at the fire ring. The range adds espresso and a recipe book. Drying herbs and moving indoors each open up more dishes.'
 if(id==='herbs')return 'String a line by the outdoor range. After the house stove is in, the spice shelf can go up beside it.'
 if(id==='rest')return 'Raise the canvas on the wooden platform before sleeping here. You can change the light whenever you like.'
 if(id==='cargo'||id==='camp')return 'Clear the tent terrace, lay out the groundsheet and raise the canvas before taking the first delivery.'
 if(/^[AB]/.test(id)){
  if(f.base[id[0]]<8)return 'Stage the supplies, then mark out the old corners and raise the foundations of the '+roles[id[0]].toLowerCase()+'.'
  return 'Point two wall sections before setting the beams. Two beams support the first roof stones. Two courses shelter the joinery and gutters.'
 }
 return 'The next delivery brings the tools and fittings for this part of the property.'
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
     sp.verb=whereabouts[id]?.[id==='path'?currentRun(f):f[id]]||'Gather three logs'
   }else if(id.endsWith('entry')){
     const h=id[0],done=f.base[h]===8
     sp.pos.y=done?1.36:.62
     sp.label=roles[h]+' · '+homes[h]
     sp.verb=done?'Open projects':taskName(s,id)
   }else if(id==='Afire'){
     sp.label='House stove';sp.verb='Cook in the kitchen'
   }else if(id==='Bfire'){
     sp.label='Workshop bench';sp.verb='Make an oak drawbore pin'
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
