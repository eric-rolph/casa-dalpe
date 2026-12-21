// The two journeys have independent saves, sketchbooks and photo rolls.
export const arrivalKey='casa-dalpe.arrival.1',legacyKey='casa-dalpe.1',slotKey='casa-dalpe.visit'
export function chosenSlot(){
 try{
   const pick=localStorage.getItem(slotKey)
   if(pick===arrivalKey||pick===legacyKey)return pick
   return localStorage.getItem(legacyKey)?legacyKey:arrivalKey
 }catch{return arrivalKey}
}
export const newFarm=()=>({clear:0,camp:0,cargo:0,heat:0,herbs:0,path:0,rounds:0,base:{A:0,B:0}})
export const roles={A:'Stone house',B:'Workshop'}
export const defaultOrder=[0,1,2,3,4,5]
export const currentRun=f=>f.order?.[f.path]??f.path
export function chooseRun(f,run){
 const order=[...(f.order||defaultOrder)],at=order.indexOf(run)
 if(at<f.path)return false
 order.splice(at,1);order.splice(f.path,0,run);f.order=order
 return true
}
export const goals={clear:3,camp:3,cargo:3,path:6,heat:3,herbs:3,Aentry:8,Bentry:8}
export const hearthName=s=>['Cold hearth','Stone fire ring','Camp range','House stove'][s.farm?.heat??3]
export function bookRoom(s){
 const f=s.farm
 if(!f)return 40
 if(f.heat<2)return 0
 return 10+[0,6,8,12][f.herbs]+(f.heat===3?18:0)
}
// A little of each season stays available even in a small pantry.
const shelfOrder=[0,1,2,3,4,5,7,16,17,35,6,9,12,13,21,26,18,27,8,10,19,22,23,24,28,30,31,32,34,36,37,39,11,14,15,20,25,29,33,38]
// The stove, drying line, tied bouquets and spice shelf each bring their own recipes.
export function roomFor(s,i){
 const f=s.farm,n=shelfOrder.indexOf(i)
 if(!f||i<0)return true
 if(f.heat<2||n<0)return false
 if(n<10)return true
 if(n<16)return f.herbs>=1
 if(n<18)return f.herbs>=2
 return f.heat===3&&(n<36||f.herbs===3)
}
export function gatherDried(s){
 const f=s.farm
 if(!f||f.herbs<2||f.pickedDry||s.day-f.drying<3)return false
 for(const name of ['Mountain thyme','Meadow sage']){
   s.pantry[name]=(s.pantry[name]||0)+3
   s.book[name]=true
 }
 f.pickedDry=true
 return true
}
export function needsShelf(s,i){
 const n=shelfOrder.indexOf(i),f=s.farm
 if(roomFor(s,i))return ''
 if(f.heat<2)return 'Fit the outdoor range'
 if(f.herbs<2&&(n<18||n>=36&&f.heat===3))return f.herbs?'Hang the first herb bundles':'Build the drying rail'
 return f.heat<3?'Fit the house stove':'Add the indoor spice shelf'
}
export const levelOf=(f,id)=>id.endsWith('entry')?f.base[id[0]]:f[id]||0
export const complete=(f,id)=>goals[id]&&levelOf(f,id)>=goals[id]
const utilities=['sketch','pipe','weather','solar','garden','sunbed','springbed','basin','conserve','draw','share','bowl','cat','note2','survey','guest','bread','modelA','modelB']
export function required(s,id){
 const f=s.farm
 if(!f)return ''
 if(id==='clear'||id==='fell'||id.startsWith('pick')||id==='meadow')return ''
 if(id==='kindling')return f.rounds?'':'fell'
 if(id==='camp')return f.clear>=3?'':'clear'
 if(id==='cargo')return f.camp>=2?'':'camp'
 if(id==='heat'){
   if(f.clear<2)return 'clear'
   if(f.heat===1){
     if(f.camp<3)return 'camp'
     if(f.cargo<3)return 'cargo'
   }
   if(f.heat===2){
     if(f.base.A<8)return 'Aentry'
     if(s.build.Awall<2)return 'Awall'
     if(s.build.Abeam<2)return 'Abeam'
     if(s.build.Aroof<2)return 'Aroof'
   }
   return s.wood>0?'':'kindling'
 }
 if(id==='herbs')return f.heat<2||f.herbs===2&&f.heat<3?'heat':''
 if(id==='path'||['bench','barrow','slabs','pane','salvage'].includes(id))return f.cargo>=2?'':'cargo'
 if(id==='bread'&&f.heat<1)return 'heat'
 if(id==='tripod')return f.heat>=1?'':'heat'
 if(id==='snow'||id==='rest')return f.camp>=2?'':'camp'
 if(['coffee','cook','fire','melt','note0'].includes(id))return f.heat>=2?'':'heat'
 if((id==='note1'||id==='note2')&&f.heat<2)return 'heat'
 if(id==='note1')return f.cargo>=2?'':'cargo'
 if(utilities.includes(id))return f.cargo>=3?'':'cargo'
 if(id==='tarpA'||id==='tarpB')return f.base[id.at(-1)]===8?'':id.at(-1)+'entry'
 if(/^[AB]/.test(id)){
   const h=id[0],part=id.slice(1)
   if(part==='entry')return f.cargo>=2?'':'cargo'
   if(f.base[h]<8)return h+'entry'
   if(part==='beam'&&s.build[h+'wall']<2)return h+'wall'
   if(part==='roof'&&s.build[h+'beam']<2)return h+'beam'
   if(part==='gutter'&&s.build[h+'roof']<2)return h+'roof'
   if(part==='home'&&s.build[h+'roof']<2)return h+'roof'
   if(part==='fire'&&h==='A'&&f.heat<3)return 'heat'
 }
 return ''
}
export function firstTask(s,id){
 for(let i=0;i<12;i++){
   const before=required(s,id)
   if(!before)return id
   id=before
 }
 throw Error('Cycle in farm dependencies')
}
export function suggested(s){
 const f=s.farm
 if(!f)return ''
 if(f.clear<3)return 'clear'
 if(f.camp<3)return 'camp'
 if(f.heat===0)return firstTask(s,'heat')
 if(f.cargo<3)return 'cargo'
 if(f.heat===1)return firstTask(s,'heat')
 if(f.path<1)return 'path'
 if(f.herbs<2)return 'herbs'
 if(f.base.A<8)return 'Aentry'
 if(f.heat<3)return firstTask(s,'heat')
 if(f.herbs<3)return 'herbs'
 if(f.base.B<8)return 'Bentry'
 for(const k of ['wall','beam','roof'])if(s.build['B'+k]<2)return 'B'+k
 if(f.path<6)return 'path'
 // Beyond the first shelter, alternate houses as each trade progresses.
 for(let stage=1;stage<=8;stage++)for(const k of ['wall','beam','roof','gutter','home'])for(const h of ['A','B'])if(s.build[h+k]<stage)return h+k
 return ''
}
export function available(s,id){
 const f=s.farm
 if(!f)return true
 if(!id.endsWith('entry')&&complete(f,id))return false
 if(id==='fell'&&f.rounds>=3)return false
 if(id==='kindling'&&s.wood>=12)return false
 if(id==='guest'&&f.heat<2)return false
 return !required(s,id)
}
export const positions={
 clear:[[-1.22,11.45], [3.67,9.18], [5.81,3.32]],
 camp:[[6,3.15],[6,3.15],[6.15,3.27]],
 cargo:[[1.17,9],[1.17,9.22],[1.49,8.88]],
 path:[[0,11.84],[2.85,6.24],[.53,5.02],[-5.9,8.54],[-10.23,1.78],[8.02,4.83]],
 heat:[[3.84,8.89],[2.74,3.14],[-1.04,2.12]],
 herbs:[[2.2,2.12],[2.2,2.12],[-1.04,2.12]],
 fell:[[1.72,19.08]]
}
export function postAt(f,id){
 const line=positions[id]
 return line[Math.min(id==='path'?currentRun(f):f[id]||0,line.length-1)]
}
// Lay each run on an open part of the actual ground beside its destination.
export function siteAt(f,id){
 const stage=f[id]||0
 if(id==='cargo')return stage===2?[5,5.95]:[1.4,9.58]
 if(id==='camp')return [6,3.79]
 if(id==='heat')return [[3.84,8.89],[2.63,3.31],[.17,3.53]][stage]
 if(id==='herbs')return stage===2?[.12,3.45]:[1.38,3.15]
 if(id==='path'&&currentRun(f)===5)return [7.94,5.13]
 return postAt(f,id)
}
export function advanceFarm(s,id){
 const f=s.farm
 if(id.endsWith('entry')){f.base[id[0]]++;return}
 if(id==='fell'){f.rounds++;return}
 if(s.stoneSeats)delete s.stoneSeats[id]
 f[id]++
 if(id==='heat'){s.wood--;s.fire=s.day}
 if(id==='herbs'&&f.herbs===2)f.drying=s.day
}
export const payoffs={
 clear:['The old approach is open.','The hearth site is clear.','A level patch for the tent.'],
 camp:['Floorboards above the damp grass.','The canvas is up.','A warm bed and a lantern for the evenings.'],
 cargo:['The valley delivery is here.','The pallets and workbench are ready. Both sites can be surveyed.','The table, garden tools, solar panel and water fittings are in place.'],
 heat:['Hot coals for your first tripod supper.','The range is ready for espresso and your first ten recipes.','Eighteen more recipes. You can cook inside Casa del Sole.'],
 path:['Stone underfoot all the way to the meadow.','A dry approach to the tent.','A stone path to the house.','A firmer route past the workbench.','A path to the workshop.','The last stones lead to the solar stand.'],
 herbs:['Space for six more recipes on the drying rail.','Two more recipes. In three mornings, gather dried thyme and sage.','The spice shelf is stocked. All forty recipes now fit.'],
 fell:['A bundle of rounds for the splitting block.']
}
