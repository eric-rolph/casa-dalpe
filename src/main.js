import {roe} from './roe.js'
import {songbirds} from './songbirds.js'
import {insects} from './insects.js'
import {arrivalKey,legacyKey,slotKey,newFarm,gatherDried,chooseRun,currentRun,roles,bookRoom,roomFor,hearthName,advanceFarm,complete,payoffs,levelOf,available,firstTask,required,suggested,positions} from './settlement.js'
import {addSites,refreshSites,taskName,development,workList,taskRow,gateText,site,stepAside,seeWork} from './arrivalView.js'
import {arrivalArt} from './arrivalArt.js'
import {herbRail} from './herbRail.js'
import {recipeDesk,present,stats,signatures} from './cookbook.js'
import {discover,missing} from './ricette.js'
import {recipeNotes,notePages} from './recipeNotes.js'
import {solarGlass} from './solarGlass.js'
import {espressoWalk} from './espresso.js'
import {rainbutt} from './rainbutt.js'
import {supperLine} from './supperGuest.js'
import {rowOf,basketName,nights,racks,families,seasonOf} from './seedling.js'
import {tarps} from './canopy.js'
import {picnic,neighbor,shareResult} from './table.js'
import {meadow} from './meadow.js'
import {photography} from './photo.js'
import {gardenName,patch,ripe,crops,suppers,hearth} from './orto.js'
import {catchRain,irrigate} from './runoff.js'
import {rig,prepareTools} from './rig.js'
const anchors={conserve:'basin',bowl:'sketch',share:'sketch',tarpA:'Aroof',tarpB:'Broof',pane:'bench',salvage:'slabs',melt:'cook',modelA:'sketch',modelB:'sketch',bread:'sketch'}
import {plots,byId,rowState,readBed,describeBed,reportBeds,takeFromCrate} from './terraces.js'
import {short,relishes} from './seedling.js'
import {washChoice} from './basin.js'
import {terraceView} from './terraceView.js'
let parting='',currentBed='garden',survey
let reveal=false,reviewTask=null,worksite=null,obstructions=[]
function returnView(){
 if(!reveal)return
 for(const o of obstructions)o.visible=true
 obstructions=[];game.renderer.shadowMap.needsUpdate=true
 parting='';reveal=false;$('note').hidden=true;lastPrompt=null;walk.draw();refresh()
}
import * as T from 'three'
import {world,ground,cabins} from './world.js'
import {fresh,key,sum,climate,skyNotes,hours,seasons,parts,kinds,labels,homes,visitors,visitor,harvest,recipes} from './life.js'
import {trailMap,showBearing} from './trailmap.js'
import {walker} from './walk.js'
import {installArt} from './keepsake.js'
import {audioStart,ambient,sound,audioEvents,fieldReport,soundReport} from './sound.js'
import {$,icon,row,button,tools,guide,weatherGlyph} from './ui.js'
const newVisit=()=>key===arrivalKey?{...fresh(),farm:newFarm()}:fresh()
const s=newVisit(),qa=new URLSearchParams(location.search).has('review')
let usingStorage=true
try{Object.assign(s,JSON.parse(localStorage.getItem(key)||'{}'))}catch{usingStorage=false}
let isTitle=true,screen='',cleanup=null,ready=false,sky=climate(s),hide=false,busy=false,focus=null,notice,startedAt=0,lastPrompt,shot=false,scale=1,errorLog=[],page=0
const fps=[],loadStart=performance.now(),pictures={}
window.addEventListener('error',e=>errorLog.push(e.message))
function toast(text,dur=3800){clearTimeout(notice);$('note').textContent=text;$('note').hidden=false;notice=setTimeout(()=>$('note').hidden=true,dur)}
function save(){
 try{localStorage.setItem(key,JSON.stringify(s));usingStorage=true}catch{usingStorage=false;toast('Storage is full. This session will stay open until you leave.',6400)}
}
function log(text){s.log.unshift([s.day,hours[s.hour],text]);s.log=s.log.slice(0,80);save()}
function fatal(){ $('loading').innerHTML='<div><em>Casa d’Alpe</em><p>The pass hasn’t loaded. A browser with WebGL 2 and hardware acceleration is needed.</p><br>'+button('retry','Try again')+'</div>';$('loading').querySelector('button').onclick=()=>location.reload() }
let game
try{
 T.DefaultLoadingManager.onProgress=(_,n,total)=>$('meter').style.width=(16+79*n/total)+'%'
 game=world($('view'),s)
 recipeNotes(game,s)
 document.documentElement.style.setProperty('--provisions','url("'+T.DefaultLoadingManager.resolveURL('./assets/pantry.webp')+'")')
 s.rainJar??=1
 game.solar=solarGlass(game,s,save,sound)
 game.cask=rainbutt(game,s)
 game.block(...game.cask.bounds,null,game.cask.root)
 game.spots.push({id:'draw',pos:new T.Vector3(...game.cask.position),label:'Rain barrel',verb:'Fill the garden jug'})
 game.spots.push({id:'meadow',pos:new T.Vector3(8.1,.4,8.42),label:'Wildflower meadow',verb:'Scatter seed by hand'})
 game.blooms=meadow(game,s)
 game.deer=roe(game,s);game.birds=songbirds(game,s);game.insects=insects(game,s)
 game.picnic=picnic(game,s)
 game.shelter=tarps(game,s)
 if(s.farm){
   addSites(game,s)
   game.arrival=arrivalArt(game,s)
   game.botany=herbRail(game,s)
 }
}catch(e){fatal();throw e}
const {spots,camera,renderer}=game,walk=walker(game)
const espresso=espressoWalk(game,s,save,sound)
const showPainting=installArt(game)
const desk=recipeDesk({s,open:()=>show('pot','Valle Maira','Mountain kitchen',''),close,save,sound,toast,classic:pantry,go:id=>id==='trail'?journal(2):go(id),start:startSupper})
const scraps=['At the range','On the carpenter’s bench','By the spring trough']
const guestRecipes=[17,4,26,18,12,27,11,7,5,10,13,3]
const photo=photography({game,walk,state:s,sound,toast,close,show})
if(s.lastPage!=null&&getDrawing(s.lastPage))game.hang(getDrawing(s.lastPage));
const lookup=id=>spots.find(a=>a.id===id)
const nameAt=id=>harvest[sky.index][+id.slice(4)]
const pages=['This place',s.farm?'Building':'Houses','Pantry','Sketches','Diary']
const sketches=['Roof from the path','A table for two','The spring catchment','Loft floor plan','A beech in mist','Windows for morning light','The chimney cap','A neighbor’s face','Tracks in the snow','The distant ridge','A shelf for preserves','A corner for reading']
function refresh(){
 sky=climate(s)
 if(catchRain(s,sky))save()
 game.apply();showPainting();game.blooms.sync(s,sky);game.shelter.sync();game.cask.sync();game.solar.sync()
 if(s.farm){refreshSites(game,s);game.arrival.sync();game.botany()}
 $('tools').hidden=hide||!!screen
 $('tools').innerHTML=tools(isTitle,s.muted)
 $('hud').hidden=hide||isTitle||!!screen;$('title').hidden=!isTitle
 $('walk').innerHTML=(s.started?'Continue':s.farm?'First arrival':'Begin journey')+icon('arrow')
 $('chapter').textContent=s.farm?(s.farm.camp>=2?'From the ruins · Day '+(s.day+1):'Two ruins, a canvas pack and a wood axe.'):'Established camp · Day '+(s.day+1)
 $('journey').innerHTML=icon('book')+(s.farm?'Established camp':'First arrival at the ruins')+' '+icon('arrow')
 $('guide').innerHTML=icon('book')+'Field guide'
 $('elevation').innerHTML=`<svg viewBox="0 0 60 27"><path d="M2 24 16 8l6 7L32 2l17 22M9 24l7-8 3 3m-3 5L29 6m-3 5 4 3 3-5 5 3m3 2 6-5 12 15M3 24h56"/></svg>Italian Alps &nbsp; / &nbsp; 1,640 m`
 $('watch').innerHTML=`${icon(weatherGlyph(sky))}<div><b>${seasons[sky.index]} · ${hours[s.hour]}</b><span>${sky.sky} &nbsp;·&nbsp; Day ${s.day+1}</span></div>`
 for(const sp of spots){
   if(byId[sp.id])sp.verb=describeBed(s,sp.id)
   if(sp.id==='basin')sp.verb=s.basinCrop!=null?'On the draining board':s.basinFitted?'Rinse the '+short[washChoice(s)].toLowerCase():'Fit the basin and tap'
   if(sp.id==='draw')sp.verb=s.rainJar?'Fill a jug · '+s.rainJar+' / 3':'Inspect the empty barrel'
   if(sp.id.startsWith('pick'))sp.label=nameAt(sp.id)
   if(sp.id==='guest'&&visitor(s)>=0)sp.label=visitors[visitor(s)][0]
   sp.node.querySelector('span').textContent=sp.label
   sp.node.setAttribute('aria-label',sp.label)
 }
 lastPrompt=null
}
for(const sp of spots){
 let n=document.createElement('button');n.dataset.do='go:'+sp.id;n.innerHTML='<i></i><span></span>';n.hidden=true;n.tabIndex=-1;$('hints').append(n);sp.node=n
}
function close(){
 cleanup?.();cleanup=null;screen='';$('modal').innerHTML='';$('modal').hidden=true;walk.stop();refresh()
}
function show(id,label,title,body,mark='book'){
 walk.stop();screen=id;$('note').hidden=true
 const m=$('modal');m.hidden=false;m.className='read'
 m.innerHTML=`<section class="sheet" role="dialog" aria-label="${title}"><header>${icon(mark)}<span class="tag">${label}</span></header><button aria-label="Close" class="x" data-do="back">${icon('close')}</button><h2>${title}</h2>${body}</section>`
 const paper=m.querySelector('.sheet')
 const scrollHint=()=>{paper.classList.toggle('more',paper.scrollHeight-paper.scrollTop>paper.clientHeight+15)}
 paper.onscroll=scrollHint;scrollHint()
 $('hud').hidden=true;$('tools').hidden=true
}
function launch(){
 $('loading').hidden=true
 isTitle=false;shot=false;s.started=true;save();startedAt=performance.now();close()
 if(visitor(s)>=0)toast('Someone’s waiting at the picnic table.')
 else if(s.farm&&!s.farm.clear)toast('The old path is under the brambles. Walk down or open the journal with J.',6500)
}
const taskLabel=(id,n=Math.min(7,s.build[id]))=>id==='Bhome'&&n===3?'The drying rack':parts[id.slice(1)][n]
function projects(h,at=false){
 const total=sum(s,h),f=s.farm
 if(f&&f.base[h]<8){
   const id=h+'entry',target=firstTask(s,id)
   return '<h3>'+roles[h]+' · '+homes[h]+'</h3>'+row('go:'+target,taskName(s,id),target===id?'From the footings up':'First · '+taskName(s,target),'house',f.base[h]+' / 8')
 }
 return `<h3>${homes[h]} &nbsp; <i>${total} / 40</i></h3>`+kinds.map((k,i)=>{
  const id=h+k,n=s.build[id];return row(`${at?'job':'go'}:${id}`,labels[i],(n==8?'Finished · practice again':taskLabel(id)),i>1?'tool':'house',n+' / 8')
 }).join('')+(s.build[h+'roof']<8||s.tarp?.[h]?row('go:tarp'+h,s.tarp?.[h]?'Roll back the canvas':'Cover the open roof','Weatherproof canvas · optional','tent'):'')+(total===40?button('night:'+h,'Sleep here tonight'):'')
}
function journal(tab=0){
 admiring=null
 let text='',index=visitor(s),n=0
 if(!tab){
  let points=[['coffee','Brew espresso','At the cast-iron range','coffee'],['bench','Choose a project','Carpenter’s bench','tool'],['slabs','Sort schist','By the pallets','house'],['barrow','Haul gravel','Wheelbarrow','tool'],['pipe','Gravity pipe',s.drawn===s.day?'Jug filled at the barrel':s.melt===s.day?'Jug filled with snowmelt':s.water===s.day?'Running clear':'Spring trough','pin'],['solar',game.solar.dirtyGlass()?'Brush the solar panel':s.aligned===s.day?'Check the solar panel':'Angle the panel',s.aligned===s.day?'Reading lamp charged':'East of the tent','sun'],['kindling','Split firewood','Beech trail · '+(s.wood||0)+' logs stacked','tool'],['fire','Lay a fire',s.wood?'From the drying rack':'The woodpile','fire'],['weather','Forecast','Brass barometer','cloud'],['cook','Cook supper','Mix ingredients · collect recipes','food'],['sketch','Draw a plan','Picnic table','feather'],['rest','Turn in','Canvas tent','tent'],['Aentry',homes.A,'Lintel dated 1875','house'],['Bentry',homes.B,'Lintel dated 1859','house']]
  points.splice(2,0,['tripod','Tripod supper',s.feast===s.day?'Two bowls by the embers':'A pot over the fire','fire'])
  points.splice(3,0,['draw','Rain barrel',s.rainJar?'Draw water · '+s.rainJar+' / 3':s.build.Agutter+s.build.Bgutter?'Waiting for rain':'Carve a gutter to collect rain','pin'])
  points.splice(2,0,['pane','Clean the window',s.pane?'Continue at the bench':'A reclaimed sash','sun'],
    ['meadow','Wildflower meadow','Sow a ribbon of flowers','leaf'])
  if(s.harvest[2]!==s.day)points.splice(4,0,['pick2',nameAt('pick2'),'Gather by hand at I Faggi','leaf'])
  points.splice(1,0,['bread','Bake a loaf',s.dough?'Continue the dough':'Wood fire & linen','food'],['salvage','Reclaim old slates',s.reclaim?'Pick up at the pallet':'Under the moss','tool'],['modelA','Cabins in miniature','Turn the model · preview repairs','house'])
  points.splice(1,0,['cat','Micio the cat','Take a seat by the fire','sun'],['garden','Kitchen garden',describeBed(s,'garden'),'leaf'],
    ...plots.slice(1).map(({id,name})=>[id,name,describeBed(s,id),'leaf']),
    ['basin','Spring washstand',s.basinCrop!=null?'On the draining board':s.basinFitted?'Rinse the '+short[washChoice(s)].toLowerCase():'Fit the basin and tap','pin'])
  if(s.basinCrop!=null)points.splice(1,0,['conserve','Put up a jar',relishes[s.basinCrop],'food'])
  if(sky.snow>.36)points.unshift(['melt','Melt fresh snow','Water for the terrace','snow'])
  if(sky.snow>.36)points.unshift(['snow','Clear the canvas','The snowy tent','snow'])
  if(s.feast===s.day&&s.bowlsDay!==s.day)points.unshift(['bowl','Share a bowl',s.supper,'food'])
  if(s.loaves)points.unshift(['share','Share a slice',neighbor(s)+' · '+s.loaves+' to share','food'])
  if(index>=0)points.unshift(['guest',visitors[index][0]+' is visiting','Picnic table','coffee'])
  if(s.farm){
    points=points.filter(([id])=>available(s,id)&&id!=='kindling'&&(!id.endsWith('entry')||complete(s.farm,id)))
    if(s.farm.heat===3)points.unshift(['Afire','Cook indoors','At the house stove','fire'])
    if(s.farm.base.B===8)points.unshift(['Bfire','Make an oak drawbore pin','Workshop · '+(s.pins||0)+' joints ready for the gutters','tool'])
  }
  text=(s.farm?development(s)+'<h3>Walk the property</h3>':'')+`<p class="sub">Choose a destination to walk there, or explore on foot. Move to take over.</p>${button('map','Trail map · L',true)}${available(s,'survey')?button('survey','Garden view · O',true):''}${button('camera','Camera · V',true)}${button('album','Photographs',true)}<div class="two">${points.map(([id,name,where,glyph])=>row('go:'+id,name,where,glyph)).join('')}</div>`
 }else if(tab==1){
  text=(s.farm?workList(s):'')+`<p class="sub">Choose a job to visit its place on the building. Progress survives every season.</p>${sum(s)===80?button('vista','Walk to the overlook'):''}${row('go:modelA','Cabins in miniature','Preview the work on the table','house')}${row('go:salvage','Reclaim old slates',(s.stock||0)+' saved · '+((s.reuse?.Aroof?.length||0)+(s.reuse?.Broof?.length||0))+' laid','tool')}${projects('A')}${projects('B')}`
 }else if(tab==2){
  text=(s.farm?'<p class="note">'+hearthName(s)+' · '+(s.farm.heat<2?'The outdoor range opens the recipe book.':bookRoom(s)+' of 40 recipe spaces')+'</p>'+(!complete(s.farm,'heat')?taskRow(s,firstTask(s,'heat')):'')+(!complete(s.farm,'herbs')&&available(s,'herbs')?taskRow(s,'herbs'):''):'')+`<p class="sub">${Object.keys(s.book).length} of 56 seasonal finds &nbsp; · &nbsp; ${Object.keys(s.plates).length} of ${recipes.length} classic meals made</p>${button('kitchen','Mix ingredients')}${button('cookbook','Recipe book · '+signatures(s)+'/40 · R',true)}${button('pot','Classic recipes',true)}${button('map','Trail map · L',true)}<h3>${seasons[sky.index]} on the beech trail</h3><p class="sub">Choose a patch to walk to it. Plants return each morning.</p><div class="two">${harvest[sky.index].map((item,i)=>row('go:pick'+i,item,s.harvest[i]===s.day?'Gathered today':'Patch '+(i+1),'leaf',s.pantry[item]?s.pantry[item]+' kept':'')).join('')}</div>`
  text+='<h3>Recipe scraps</h3>'+scraps.map((name,i)=>row('go:note'+i,name,s.ricette?.clues.includes(notePages[i])?'Read again':'Walk to this note','feather')).join('')
  text+=row('go:bread','Bake a loaf','Knead, cover and bake at the tripod','food')+row('go:garden','Kitchen garden',gardenName(s),'leaf')+row('go:tripod','Tripod supper','Garden harvest or a loaf of rye','fire',Object.keys(s.suppers||{}).length+' / '+suppers.length)
  text+=plots.slice(1).map(({id,name})=>row('go:'+id,name,describeBed(s,id),'leaf')).join('')+row('go:basin','Spring washstand',s.basinFitted?'Wash the harvest':'Fit the tap','pin')
  if(s.jars?.length)text+='<h3>The preserving shelf</h3><p>'+[...new Set(s.jars)].map(i=>relishes[i]+' × '+s.jars.filter(j=>i===j).length).join(' · ')+'</p><p class="sub">The newest jar goes on the next slice of bread you share.</p>'+button('go:'+(s.loaves?'share':'bread'),s.loaves?'Share a slice':'Bake a loaf')
  text+='<details class="seedBook"><summary>Seed notebook · '+Object.keys(s.grown||{}).length+' of 12 grown</summary><p class="sub">All varieties grow in every season. A star marks a local favorite this time of year. Cover the row to bring slower crops on in one night.</p>'
  families.forEach((group,n)=>{
    text+='<h3>'+racks[n]+'</h3>'
    for(const i of group){
     const nightsNeeded=nights(i)
     text+='<p><b>'+(seasonOf[i]===sky.index?'✶ ':'')+crops[i]+'</b> · '+nightsNeeded+(nightsNeeded===1?' night':' nights')+(s.grown?.[i]?' · picked':'')+'<br><small>'+suppers[i]+(s.suppers?.[i]?' ✓':'')+'</small></p>'
    }
  })
  text+='</details>'
  let stash=Object.entries(s.pantry).filter(([k,q])=>q>0).map(([k,q])=>k+' × '+q)
  if(stash.length)text+='<h3>On the shelf</h3><p>'+stash.join(' · ')+'</p>'
 }else if(tab==3){
  text=`<p class="sub">Twelve pages for sketches and floor plans.</p>${window.CASA_ART?'':button('together','Table for two · Shared screen',true)}${button('camera','Field camera · V',true)}${button('album','Photo album',true)}<div class="two">${sketches.map((name,i)=>row('draw:'+i,name,s.drawings[i]?'Open drawing':'Blank page '+(i+1),'feather')).join('')}</div>`
 }else{
  text=s.log.length?s.log.map(([d,h,t])=>`<small>Day ${d+1} &nbsp;·&nbsp; ${h}</small><p>${t}</p>`).join(''):'<p class="note">A year on the mountain. I’ll start by seeing what’s still standing.</p>'
 }
 show('journal','Valle Maira · Day '+(s.day+1),'Field journal',`<div class="tabs">${pages.map((t,i)=>`<button class="${i==tab?'on':''}" data-do="journal:${i}">${t}</button>`).join('')}</div>${text}`)
}
function almanac(rest=false){
 const winter=sky.index==1
 show('almanac',seasons[sky.index]+' · Day '+(s.day+1),rest?'Under canvas':'Mountain forecast',
 `<p class="note">${winter&&sum(s)<80?'Snow softens the open roofs. Your quilt is warm. All the work can wait until thaw.':skyNotes[sky.sky]}</p>
 <div class="two">${[0,1,2,3].map(n=>{const f=climate(s,n);return row('day:'+n,n===0?'Today':n===1?'Tomorrow':'Day '+(f.day+1),f.sky,weatherGlyph({...f,night:0}))}).join('')}</div>
 <h3>Take your time</h3><p class="sub">Choose the light. Only sleeping or skipping ahead changes the date.</p>
 ${hours.map((h,i)=>button('hour:'+i,h,i!==s.hour)).join('')}
 <div>${button('day:1','Sleep until morning')}${button('next',winter?'Wait for spring thaw':'Next season',true)}</div>
 <details><summary>Choose the weather</summary>${Object.keys(skyNotes).filter(n=>n!=='Fresh snow'||winter).map(n=>button('weather:'+n,n,true)).join('')}${button('weather:','Use forecast')}</details>`,rest?'tent':weatherGlyph(sky))
}
function advance(n=0,h=0,weather='',shelter=null){
 if(n>0&&s.farm?.camp<2)return explain('rest')
 if(busy)return;busy=true
 close();$('veil').style.opacity=1;walk.stop()
 setTimeout(()=>{
   s.day+=n;s.hour=h;s.weather=weather
   const dried=gatherDried(s)
   if(dried)log('A first harvest from the drying line. Three measures each of thyme and meadow sage.')
   refresh();save()
   if(shelter)walk.place(shelter.x,shelter.z,shelter.angle-1.79,-.338)
   else if(n)walk.place(6,1.8,Math.PI,-.28)
   sound(n?'bell':'paper',.55)
   setTimeout(()=>{
    busy=false;$('veil').style.opacity=0
    toast(dried?'The bundles are dry. Three measures each of thyme and meadow sage went into the pantry.':(sky.index===1&&sky.snow>.3?'Snow has settled on the canvas. ':hours[s.hour]+' · '+sky.sky+'. ')+(n>0&&visitor(s)>=0?visitors[visitor(s)][0]+' has come up for a visit.':''))
   },210)
 },315)
}
function pantry(){
 if(s.farm?.heat<2)return openBook()
 const edible=recipes.map(([dish,item],i)=>[dish,item,i]).filter(([dish,item,i])=>i<4||s.pantry[item]>0)
 const all=recipes.map(([dish,item],i)=>[dish,item,i]).filter(([dish,item,i])=>i>=4&&!(s.pantry[item]>0))
 const single=([dish,item,i])=>row('meal:'+i,dish,item+(i<4?' · staple':' × '+s.pantry[item]),'food',s.plates[dish]?'✓':'')
 show('pot','Kitchen · '+Object.keys(s.plates).length+' of 60','At the stove',`<p class="sub">There’s always flour, cheese and a sack of beans. A walk on the trail brings new recipes.</p><div class="two">${edible.map(single).join('')}</div>${button('go:bread','Bake a loaf',true)}${sky.snow>.36?button('go:melt','Melt fresh snow',true):''}${button('journal:2','Find ingredients',true)}<h3>Seasonal recipes</h3><div class="two">${all.map(([dish,item,i])=>row('journal:2',dish,item+' · '+seasons[Math.floor((i-4)/14)],'leaf',s.plates[dish]?'✓':'')).join('')}</div>`,'food')
}
function guest(){
 let i=visitor(s);if(i<0)return journal()
 const [who,job,line,gift,item]=visitors[i]
 show('guest','From the valley',who+' · '+job,`<div class="portrait" style="background-position:${(i%3)*50}% center"></div><p class="note">“${line}”</p><p>${gift}</p>${item?button('accept','Accept with thanks'):button('accept:A',homes.A)+button('accept:B',homes.B,true)}${button('chat','Stay for coffee',true)}${button('tip','Ask for a recipe',true)}`,'coffee')
}
function finishVisit(h){
 let i=visitor(s);if(i<0)return close()
 const [who,job,line,gift,item]=visitors[i];s.visits.push(s.day)
 if(who==='Teresa')s.metTeresa=true;
 if(item){s.pantry[item]=(s.pantry[item]||0)+1}
 else if(s.farm&&required(s,h+'beam')){s.lift=(s.lift||0)+1;s.help=h}
 else if(s.build[h+'beam']<8){s.build[h+'beam']++;s.help=h}
 else {s.pantry.Walnuts=(s.pantry.Walnuts||0)+1}
 let msg=who+(item?' left a gift of '+item.toLowerCase()+'.':s.help?(s.farm&&required(s,h+'beam')?' promised help with a future lift.':' helped set a beam at '+homes[h]+'.'):' brought walnuts for the pantry.')
 s.help=null;log(msg);close();toast(msg);sound('success',.63)
}
function startSupper(mix){
 if(s.farm?.heat<2)return explain('cook')
 if(!roomFor(s,mix.page))return desk.enter()
 const indoor=s.farm?.heat===3
 const stove=lookup(indoor?'Afire':'cook')
 const prepare=()=>{
   if(missing(s,mix.items).length)return desk.enter()
   activity('cook','From the basket',mix.items.join(' · '),0,()=>{
     discover(s,mix,spendCrop)
     return mix.name+' · packed for later.'
   },'','cook',0,[],mix)
 }
 if(camera.position.distanceTo(stove.pos)<3&&(!indoor||walk.data.location==='A'))return prepare()
 close()
 if(!walk.route(stove,prepare))toast('Follow the path to the stove.')
}
function activity(kind,title,detail,level,done,ingredient='',id=kind,to=0,practice=[],mix=null){
 close();hide=false;screen='work'
 $('note').hidden=$('tools').hidden=$('hud').hidden=true
 const repair=kinds.includes(kind)
 // Longer settling animations may be skipped. Commit the outcome on the
 // last physical contact and present the same result when motion finishes.
 let report
 const earn=result=>{
   if(report!==undefined)return
   s.activity[kind]=(s.activity[kind]||0)+1
   report=done(result)||title+' · finished'
   log(report)
 }
 const finish=result=>{
   if(!worksite)return
   worksite.close();cleanup=null;worksite=null
   earn(result);close()
   if(kind==='settle'||kind==='footing'){
     seeWork(game,walk,s,id)
     admiring={...walk.data}
   }
   if(mix){
     if(result==='eat')return desk.eat(mix.key)
     if(result==='book')return desk.enter('book',mix.key)
     return toast(report)
   }
   toast(report)
   if(['pipe','tripod','garden','bread','bedwork','basin','conserve'].includes(kind))aftercare(kind)
   if(kind==='tarp'){
    // The final camera is on the slope, facing the finished work.
    // Keep that view until the player chooses to go back on foot.
    reviewTask=null;parting='tarp';reveal=()=>true
   }
   if(kind==='share')toast(s.lastStory.name+' left '+s.lastStory.gift.toLowerCase()+' for you.')
   if(repair){
    if(game.blocked(walk.data.x,walk.data.z)){
     const plan=walk.plan(lookup(id[0]+'entry'))?.at(-1)
     if(plan)walk.place(...plan,walk.data.yaw,walk.data.pitch)
     else walk.place(-2.78,18.48,-.025,-.196)
    }
    reviewTask=id;reveal=true
    if(kind==='wall'||kind==='gutter'||kind==='home'&&level>=6){
      obstructions=[id[0]==='A'&&game.props.scaffold,game.scene.getObjectByName('Side scaffold '+id[0])].filter(o=>o&&o.visible)
      for(const o of obstructions)o.visible=false
      game.renderer.shadowMap.needsUpdate=true
    }
   }else if(['cook','solar','fire','snow'].includes(kind))aftercare(kind)
 }
 worksite=rig({game,state:s,save,mix,present,practice,site:site(s,id),indoor:!!mix&&s.farm?.heat===3,kind,title,detail,level,id,to,ingredient,sound,earn,finish,switchTool:()=>{s.rack=!s.rack;save();close();job(id,practice)},visit:target=>{close();go(target)},cancel:()=>{close();if(report!==undefined&&s.farm)stepAside(game,walk)},sketch:kind==='sketch'?getDrawing(level):null})
 cleanup=()=>{worksite?.close();worksite=null}
}
function job(id,practice=[]){
 if(s.farm&&required(s,id))return explain(id)
 const h=id[0],kind=id.slice(1),n=s.build[id],before=sum(s,h),bonus=n<7&&(kind==='wall'&&s.gravel>0||kind==='beam'&&s.lift>0||kind==='gutter'&&s.pins>0)
 activity(kind,taskLabel(id),homes[h]+'  ·  '+labels[kinds.indexOf(kind)]+'  ·  '+(n==8?'Practice':(n+1)+' of 8')+(bonus?'  ·  A second section is ready':''),Math.min(n,7),()=>{
  if(n==8)return 'A little practice at '+homes[h]+'.'
  if(kind==='roof'&&s.tarp)delete s.tarp[h]
  if(kind==='roof'&&s.slates)delete s.slates[id]
  if(kind==='gutter'&&s.spillways)delete s.spillways[id]
  if(id==='Bhome'&&n===3)delete s.dried
  s.build[id]=Math.min(8,n+(bonus?2:1));if(bonus)s[kind==='wall'?'gravel':kind==='gutter'?'pins':'lift']--
  if(kind==='wall'&&s.metTeresa&&!s.brassKey){
   s.brassKey=true;return 'In the old lime, Teresa’s lost key. It hangs by the door at Casa del Sole.'
  }
  if(id==='Bgutter'&&n===0&&s.runoff)return s.runoff==='garden'?'Workshop rain feeds the kitchen garden. Even slow crops ripen overnight in rain.':'Workshop rain goes to the barrel by the terrace.'
  if(kind==='roof'&&n===0&&s.rack==null){
   s.rack=true
   return 'First course seated. Your batten is ready for three at a time. Choose By hand for single slates.'
  }
  if(sum(s)==80)return 'Both houses are whole again. I think I’ll stay a while.'
  if(sum(s,h)===40)return homes[h]+' is restored. You can sleep here now.'
  return homes[h]+' · '+taskLabel(id,n)+(bonus?' and its neighbor':'')+' finished. '+s.build[id]+' / 8'
 },'',id,Math.min(8,n+(bonus?2:1)),practice)
}
function getDrawing(i){try{return pictures[i]||localStorage.getItem(key+'.page'+i)}catch{return pictures[i]}}
function draw(i){
 activity('sketch',sketches[i],'Pencil on paper · Page '+(i+1),i,url=>{
  if(typeof url!=='string'||!url.startsWith('data:image/'))return 'The page is still blank.'
  pictures[i]=url;game.hang(url);s.lastPage=i
  try{localStorage.setItem(key+'.page'+i,url);s.drawings[i]=true;return 'Saved a sketch of “'+sketches[i]+'”.'}catch{return 'Storage full. This sketch is available for this visit.'}
 })
}
function spendCrop(i){
 if(!s.pantry[crops[i]])return
 s.pantry[crops[i]]--
 takeFromCrate(s,i)
 if(s.rinsed?.[i]>0)s.rinsed[i]--
 if(s.basinCrop===i){
  const next=Object.keys(s.rinsed||{}).find(q=>s.rinsed[q]>0&&s.pantry[crops[q]])
  if(next!==undefined)s.basinCrop=+next
  else delete s.basinCrop
 }
}
function wash(index){
 const stock=crops.map((_,i)=>i).filter(i=>crops[i]&&s.pantry[crops[i]]>0)
 const dirty=stock.filter(i=>s.pantry[crops[i]]>(s.rinsed?.[i]||0))
 const clean=stock.filter(i=>s.rinsed?.[i]>0)
 if(index==null&&stock.length&&(stock.length>1||clean.length)){
  const items=clean.map(i=>row('jar:'+i,relishes[i],'Washed · put up a jar','food')).join('')
  const other=dirty.map(i=>row('wash:'+i,crops[i],'Rinse under the tap','leaf')).join('')
  return show('rinsed','The spring washstand','On the draining board',
   (items?'<h3>Ready to cook or preserve</h3>'+items+button('go:tripod','Cook over the fire'):'')+
   (other?'<h3>From the garden</h3>'+other:'')+button('back','Back to the mountain',true),'leaf')
 }
 const gift=!stock.length
 const selected=index??dirty[0]??washChoice(s)
 return activity('basin',gift?'A carrot from Teresa':s.basinFitted?'The spring wash':'A place to wash','By the spring',0,i=>{
   if(gift)s.pantry[crops[i]]=1
   s.rinsed??={}
   s.rinsed[i]=Math.min(s.pantry[crops[i]],(s.rinsed[i]||0)+1)
   s.washed=(s.washed||0)+1
   s.basinCrop=i
   return (gift?'Teresa’s carrot':short[i])+' rinsed in spring water. Ready for the pot or a jar.'
 },selected)
}
let cupHint='',admiring=null
function explain(id){
 const target=firstTask(s,id)
 if(target===id)return journal(0)
 return show('plan','At your own pace','Before you begin','<p class="note">'+gateText(s,id)+'</p>'+taskRow(s,target)+button('journal:1','See the whole property',true),'tool')
}
function establish(id){
 const f=s.farm,n=id==='path'?currentRun(f):levelOf(f,id),base=id.endsWith('entry'),title=taskName(s,id)
 return activity(base?'footing':'settle',title,base?roles[id[0]]:'The property',n,()=>{
   advanceFarm(s,id)
   const done=base?roles[id[0]]+' · '+title+' · '+(n+1)+' / 8':payoffs[id][n]
   return done
 },'',id)
}
function openBook(tab){
 if(s.farm?.heat<2){
   const first=firstTask(s,'heat')
   const overFire=s.farm.heat===1?button('go:tripod','Make a tripod supper'):''
   return show('plan','Cooking · '+hearthName(s),'Cooking at camp','<p>'+gateText(s,'cook')+'</p>'+overFire+taskRow(s,first)+button('journal:2','Seasonal ingredients',true),'food')
 }
 return desk.enter(tab)
}
function use(id){
 if(s.farm){
   if(required(s,id))return explain(id)
   if(positions[id]||id.endsWith('entry')&&!complete(s.farm,id)){
     if(!available(s,id))return journal()
     return establish(id)
   }
   if(id==='Afire')return openBook('mix')
   if(id==='Bfire')return activity('treenail','An oak drawbore pin','At the workshop vise',0,()=>{
     s.pins=(s.pins||0)+1
     return 'A pegged joint for the next gutter. Fit two sections in one visit. Joints ready · '+s.pins
   },'',id)
 }
 if(id==='cat')return activity('cat','Micio','On the firewood',0,()=>{
    s.pets=(s.pets||0)+1
    return ['Micio falls asleep with his chin on my sleeve.','Micio kept time with the fire, purring through every pop.','I found a little tuft of ginger fur on my cuff.'][(s.pets-1)%3]
 })
 if(id==='basin')return wash()
 if(id==='conserve'){
  const item=s.basinCrop
  if(item==null||!s.pantry[crops[item]])return wash()
  return activity('conserve',relishes[item],'At the spring',0,i=>{
    spendCrop(i)
    ;(s.jars??=[]).push(i)
    s.preserves??={};s.preserves[i]=(s.preserves[i]||0)+1
    return relishes[i]+'. A jar for the next loaf.'
  },item)
 }
 if(id==='bowl'&&s.feast===s.day&&s.bowlsDay!==s.day)return activity('bowl','A place at the table',s.supper,0,index=>{
   s.bowls=(s.bowls||0)+1
   s.bowlsDay=s.day;s.sharedDay=s.day;s.sharedWith=index
   return visitors[index][0]+' · “'+supperLine(s,index)+'”'
 })
 if(id==='share'&&s.loaves)return activity('share','A slice for '+neighbor(s),'At the picnic table',0,()=>shareResult(s))
 if(id==='tarpA'||id==='tarpB'){
  const h=id.at(-1),on=!s.tarp?.[h]
  return activity('tarp',on?'A roof for the rain':'Open to the sun',homes[h],0,()=>{
   ;(s.tarp??={})[h]=on
   return homes[h]+(on?' · Canvas secure. The work can wait.':' · The battens are open to the light.')
  },'',id)
 }

 if(id==='modelA'||id==='modelB')return activity('model','Cabins in miniature','Planning table',0,()=>'',null,id)
 if(id==='bread')return activity('bread','Bread for the table','Bread under the coals',0,()=>{
  s.loaves=(s.loaves||0)+1
  s.baked=s.day
  return 'The crust crackles as it cools. A loaf to share at the table.'
 })
 if(id==='draw'){
  if(!s.rainJar){
   const built=s.build.Agutter+s.build.Bgutter
   return show('cistern','The garden terrace','The barrel is empty',`<p class="note">${built?'The next rainy day will bring water from the roof. The garden can still be watered by hand.':'Carve a gutter on either house. The next shower will fill the barrel. There is always water in the can.'}</p>${built?button('almanac','Check the forecast'):button('go:Agutter','Work on the larch gutter')}${button('go:garden','Visit the garden',true)}`,'leaf')
  }
  return activity('draw','Rain from the eaves','The rain barrel',0,()=>{
    s.rainJar--;s.drawn=s.day;s.water=s.day;game.cask.sync()
    return 'A jug of rainwater for the kitchen garden.'
  })
 }
 if(id==='melt'&&sky.snow>.36)return activity('melt','A pan of snow','Winter water',0,()=>{
  s.melt=s.water=s.day
  return 'A full jug of snowmelt. Pour it over the roots in the garden.'
 })
 if(id==='salvage')return activity('salvage','Beneath the moss','At the old slate pallet',0,()=>{
  s.stock=(s.stock||0)+3
  return s.activity.salvage===1?'1875, cut into the stone. Three slates ready for either roof.':'Three more old stones, saved for the next course.'
 })

 if(id==='pane')return activity('pane','A window on the valley','Carpenter’s bench',0,()=>'Clear glass, ready for a new frame.')
 if(id==='meadow'){
  if(s.mark===id){s.mark='';save()}
  return activity('meadow','Wildflower meadow','Above the beech trail',0,()=>'Seeds tucked into the hillside.')
 }
 if(s.mark===id&&!id.startsWith('pick')){s.mark='';save()}
 walk.stop()
 if(/^[AB]/.test(id)){
  let h=id[0]
  if(id.endsWith('entry'))return show('house','Stone & timber',homes[h],projects(h,true),'house')
  if(id.endsWith('sketch'))return journal(3)
  if(id.endsWith('fire'))id='fire';else return job(id)
 }
 if(id.startsWith('pick')){
  const i=+id.slice(4),item=nameAt(id)
  if(s.harvest[i]===s.day)return toast('A few left for the birds. Try again tomorrow.')
  return activity('gather',item,seasons[sky.index]+' · Beech trail, patch '+(i+1),i,()=>{
   if(s.mark===id)s.mark=''
   const extra=s.ricette?.pick>0
   if(extra)s.ricette.pick--
   s.harvest[i]=s.day;s.pantry[item]=(s.pantry[item]||0)+(extra?2:1);s.book[item]=true
   return 'Gathered '+(extra?'two portions of ':'')+item.toLowerCase()+(s.farm?.heat<2?'. Saved for the camp kitchen.':'. The pot is ready for '+recipes[4+sky.index*14+i][0].toLowerCase()+'.')
  },item,id)
 }
 if(byId[id]){
  currentBed=id
  const {name,benefit}=byId[id],slot=rowState(s,id),state=readBed(s,id),p=patch(slot)
  if(id!=='garden'&&!slot.built)return activity('bedwork',name,'On the terrace',0,()=>name+' ready. '+benefit+'.','',id)
  if(p.sown!=null&&!ripe(state)){
   const row=rowOf(p).filter((_,i)=>!p.pickedIds?.includes(i))
   const left=Math.max(1,...row.map(i=>(p.covered||p.sheltered?1:nights(i))+p.sown-s.day))
   show('growing',name,basketName(row),`<p class="note">${left>1?'The slower plants need two nights. Tuck them under the striped cloth to have them ready in one.':id==='sunbed'?'The slate holds the last warmth of the sun. All three will be ready tomorrow.':'Come back after a night’s sleep. Ripe plants will wait as long as you like.'}</p>${button('day:1','Sleep until morning')}${id==='sunbed'?'':button('cover',p.covered?'Roll back the cover':'Cover the bed for the night',true)}${button('back','Stay a while',true)}<h3>Along the terrace</h3>${plots.filter(o=>o.id!==id).map(o=>rowLink(o)).join('')}`,'leaf')
   return
  }
  function rowLink(o){return row('go:'+o.id,o.name,describeBed(s,o.id),'leaf')}
  const picking=ripe(state)
  return activity('garden',picking?'The kitchen basket':name,'The terrace',0,()=>{
   const bed=patch(slot),row=rowOf(bed)
   if(!picking&&id==='garden'&&irrigate(s))return basketName(row)+' · Watered by the workshop roof. Ready tomorrow.'
   if(!picking)return basketName(row)+(id==='sunbed'?' · Warm slate. Ready tomorrow.':row.some(i=>nights(i)>1)?' · Cover the bed for an earlier crop.':' · Ready after a night’s sleep.')
   if(bed.picked<3)return 'The first harvest is ready to cook. Give the rest another night.'
   slot.lastBasket=row;slot.usedBasket=bed.spent||[]
   delete slot.patch
   const inCrate=row.filter(i=>!slot.usedBasket.includes(i))
   const next=inCrate.find(i=>s.pantry[crops[i]]>0)
   return next===undefined?'The harvest is in.':basketName(inCrate)+' · Try '+suppers[next].toLowerCase()+' at the tripod fire.'
  },'',id)
 }
 if(id==='tripod'){
  return activity('tripod','Supper over the fire','By the larches',0,i=>{
    if(i!==3){
     spendCrop(i)
    }
    s.suppers??={};s.suppers[i]=(s.suppers[i]||0)+1
    delete s.bowlsDay;s.feast=s.day;s.supper=suppers[i]
    return suppers[i]+'. Two bowls by the fire, one for a passing walker.'
  })
 }
 if(id==='kindling'){
  close();hide=false;screen='split'
  $('note').hidden=$('tools').hidden=$('hud').hidden=true
  cleanup=game.woodlot.start(camera,sound,()=>{
    s.activity.kindling=(s.activity.kindling||0)+1
    if(s.farm)s.farm.rounds=Math.max(0,s.farm.rounds-1)
    const extra=Math.max((s.wood||0)+3-12,0)
    s.wood=Math.min(12,(s.wood||0)+3)
    const msg=extra?'The rack is full. Left the spare logs for the neighbors.':'Dried larch stacked · '+s.wood+' logs for the stove.'
    log(msg);close();toast(msg)
  },close)
  return
 }
 if(id==='bench'||id==='slabs')return show(id,'Restoration',id==='bench'?'At the workbench':'The slate pallets',id==='bench'?row('go:modelA','Cabins in miniature','Preview the timber and stonework','house')+row('go:pane','Clean the window','Rub the mist off a salvaged pane','sun')+projects('A',true)+projects('B',true):row('go:salvage','Reclaim old slates',(s.stock||0)+' ready to lay','tool')+['A','B'].map(h=>row('job:'+h+'roof',homes[h],taskLabel(h+'roof'),'house',s.build[h+'roof']+' / 8')).join(''),'tool')
 if(id==='sketch')return journal(3)
 if(id==='cook')return openBook('mix')
 if(/^note[0-2]$/.test(id)){
   const i=+id.at(-1)
   return desk.read(notePages[i],scraps[i])
 }
 if(id==='guest')return guest()
 if(id==='weather'||id==='rest')return almanac(id==='rest')
 if(id==='solar'&&s.aligned===s.day){
   if(!game.solar.dirtyGlass())return toast('The glass is clear and the reading lamp is charged.')
   return activity('solar','Clear the glass','The lamp is charged.',0,()=>'The glass is clear. The lamp is still charged for tonight.')
 }
 if(id==='coffee')cupHint=coarse||innerWidth<640?'Fresh espresso · tap the cup to sip.':'Fresh espresso · tap the cup or press Q for a sip.'
 const data={
  'coffee':['Morning espresso','Grind the beans and brew a small moka.','brew',cupHint],
  'fire':['Tend the embers',s.wood?'Use a log from your drying rack.':'Birch bark and dry kindling.','fire','The stove crackles. The scent of resin fills the air.'],
  'pipe':['Spring water','Trace the pipe down from the hillside.','water','The spring runs clear. Water for the next pot.'],
  'solar':['Find the light',seasons[sky.index]+' sun over the south face.','aligned','Battery charged. The reading lamp will stay lit tonight.'],
  'snow':['Lighten the tent','Sweep away the last fall of snow.','cleared','The canvas springs back into shape.'],
  'barrow':['A load of gravel','Carry aggregate to the mixing place.','gravel','Gravel on hand. Your next mortar job will cover two sections.']
 }[id]
 if(!data)return
 let [title,desc,flag,result]=data
 activity(id,title,desc,s.activity[id]||0,()=>{
   if(id==='coffee')espresso.fresh()
   if(id==='fire'&&s.wood>0){
     s.wood--;s.longFire=s.day+1
     result='Larch smolders slowly. The stove will stay warm through tomorrow.'
   }
   s[flag]=id==='barrow'?(s.gravel||0)+1:s.day
   return result
 })
}

function go(id){
 close()
 if(s.farm){
   if(required(s,id))return explain(id)
   if(!available(s,id))return journal()
 }
 if(id.startsWith('pick')&&s.harvest[id.slice(4)]===s.day)return toast('Leave this patch to grow back overnight.')
 const sp=lookup(anchors[id]||id)
 if(!sp)return
 if(id!=='guest'&&!id.startsWith('pick')&&camera.position.distanceTo(sp.pos)<2.61&&(!id.match(/^[AB](home|fire|sketch)$/)||walk.data.location===id[0]))return use(id)
 if(!walk.route(sp,()=>use(id)))toast('Try approaching from the path.')
}
function doAction(a){
 if(!a||busy||!ready||screen==='work')return
 if(reveal){returnView();if(a==='again'&&reviewTask)return job(reviewTask);if(a==='act'||a==='resume')return}
 let [act,arg]=a.split(':')
 if(act==='full'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>toast('Use your browser’s full-screen command.'));return}
 if(act==='mute'){s.muted=!s.muted;audioStart(s.muted);save();refresh();return}
 audioStart(s.muted)
 if(act==='walk'){launch();return}
 if(act==='together'){save();location.assign('./together.html');return}
 if(act==='journey'){
   const alternate=s.farm?legacyKey:arrivalKey
   let old
   try{old=JSON.parse(localStorage.getItem(alternate)||'null')}catch{}
   const name=s.farm?'Established camp':'First arrival'
   const copy=s.farm?'Start with the canvas tent, stove, tools and both cabins standing.':'Cut a way through the brambles. Pitch your tent and bring the stone house and workshop up from their foundations.'
   return show('journeys','Two independent journeys',name,'<p class="note">'+copy+'</p><p>Each journey has its own saved work, photos, recipes and drawings. You can switch back from the title screen.</p>'+button('swap',old?.started?'Switch to day '+(old.day+1):'Switch to '+name)+button('back','Stay here',true))
 }
 if(act==='swap'){
   try{localStorage.setItem(slotKey,s.farm?legacyKey:arrivalKey);location.reload()}catch{toast('Enable browser storage to switch journeys.')}
   return
 }
 if(act==='sip'){
   if(!screen&&!photo.active()&&espresso.sip()&&$('note').textContent===cupHint)$('note').hidden=true
   return
 }
 if(act==='back'){close();return}
 if(act==='help'){
  show('help','Casa d’Alpe','Field guide',guide+button(isTitle?'walk':'back',isTitle?(s.started?'Continue':'Begin journey'):'Return to the mountain')+button('settings','Settings',true))
  return
 }
 if(act==='settings'){
  return show('settings','Options','On the mountain',row('quality','Graphics',scale===1?'Fine detail · click for lighter rendering':'Light · click for full detail','sun')+row('sound','Mountain sounds',s.muted?'Muted':'On','audio')+row('guidance','Tool guides',s.freehand?'Hidden · press G to restore':'Shown · press G to hide','tool')+row('rack','Setting batten',s.rack?'On · carry two or three slates together':'Off · place each slate by hand','tool')+row('return','Title view','Keep this season and your work','house')+row('reset','Begin a new year','Clear the local save after confirmation','time'),'sun')
 }
 if(act==='rack'){s.rack=!s.rack;save();doAction('settings');return}
 if(act==='guidance'){s.freehand=!s.freehand;save();doAction('settings');return}
 if(act==='quality'){scale=scale===1?.74:1;game.resize(scale);doAction('settings');return}
 if(act==='sound'){doAction('mute');doAction('settings');return}
 if(act==='return'){isTitle=true;close();return}
 if(act==='reset')return show('reset','New journey','Start again?',`<p>This clears the current journey, including its photographs and sketches. The other journey stays saved. You can also return to your current visit.</p>${button('erase','Clear my save')}${button('back','Keep my work',true)}`)
 if(act==='erase'){
  photo.reset()
  Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,newVisit());game.hang(null);try{sketches.forEach((_,i)=>{localStorage.removeItem(key+'.page'+i);delete pictures[i]})}catch{}save();walk.place(-2.78,18.48,-.025,-.196);isTitle=true;hide=false;close();return
 }
 if(isTitle)return
 if(act==='camera')return photo.open()
 if(act==='album')return photo.album()
 if(act==='act')return focus?go(focus.id):journal()
 sound('paper',.4)
 if(act==='journal')return journal(+(arg||0))
 if(act==='survey'){
  if(required(s,'survey'))return explain('survey')
  close();screen='survey';walk.stop()
  $('hud').hidden=$('tools').hidden=$('note').hidden=true
  survey=terraceView(game,s,go,close,sound)
  cleanup=()=>{survey.close();survey=null;camera.fov=60;camera.updateProjectionMatrix();walk.draw()}
  return
 }
 if(act==='map')return show('map',seasons[sky.index]+' · Sentiero dei Faggi','The beech trail',trailMap(walk.data,s,harvest[sky.index],spots),'pin')
 if(act==='mark'){
  s.mark=arg||'';hide=false;save();close()
  return
 }
 if(act==='vista'&&sum(s)===80){
  close()
  const hill={id:'vista',label:'The overlook',pos:new T.Vector3(-2.78,0,19.66)}
  const arrive=()=>{
   walk.place(-2.78,18.48,-.025,-.196)
   sound('bell',.38)
   toast('Two sound roofs. Tonight I can leave the rain outside.',6300)
  }
  if(!walk.route(hill,arrive))arrive()
  return
 }
 if(act==='wash'&&screen==='rinsed')return wash(+arg)
 if(act==='jar'&&screen==='rinsed'){s.basinCrop=+arg;save();return use('conserve')}
 if(act==='cover'&&screen==='growing'){
  return activity('garden','The frost cloth','Woven linen',0,on=>on?'The bed is tucked in. Roll it back at harvest.':'The leaves are open to the light.','cloth',currentBed)
 }
 if(act==='pave'&&s.farm&&available(s,'path')&&chooseRun(s.farm,+arg)){save();return go('path')}
 if(act==='go')return go(arg)
 if(act==='job')return job(arg)
 if(act==='almanac')return almanac()
 if(act==='pot')return s.farm?.heat<2?openBook():pantry()
 if(act==='cookbook')return openBook('book')
 if(act==='kitchen')return openBook('mix')
 if(act==='tip'){
   const i=visitor(s)
   if(i>=0)return desk.read(guestRecipes[i],visitors[i][0]+'’s note')
 }
 if(act==='hour')return advance(0,+arg,s.weather)
 if(act==='day')return +arg?advance(+arg):close()
 if(act==='next')return advance((8-((s.day+4)%8))+3)
 if(act==='night')return advance(1,0,'',cabins.find(h=>h.id===arg))
 if(act==='weather')return advance(0,s.hour,arg)
 if(act==='accept')return finishVisit(arg)
 if(act==='chat'){
   const who=visitors[visitor(s)]?.[0]
   activity('coffee','Coffee with '+who,'A second cup for the walk down.',0,()=>{s.visits.push(s.day);s.lift=(s.lift||0)+1;return who+' promised a hand with the next two beams.'});return
 }
 if(act==='meal'){
   if(s.farm?.heat<2)return openBook()
   const [dish,item]=recipes[+arg]
   if(+arg>=4&&!(s.pantry[item]>0))return pantry()
   const prepare=()=>activity('cook',dish,item+' · '+(s.water===s.day?(s.drawn===s.day?'Water from the rain barrel':s.melt===s.day?'Water from the snowpot':'Fresh spring water'):'Camp kitchen'),+arg,()=>{
    if(+arg>=4)s.pantry[item]--;s.plates[dish]=(s.plates[dish]||0)+1
    s.served=s.day;s.dish=dish;return ['Breakfast','Lunch','Supper','A late meal'][s.hour]+' by the range. '+dish+' for '+(s.day%2&&s.hour!==3?'two.':'one.')
   },item)
   const stove=lookup('cook')
   if(camera.position.distanceTo(stove.pos)<3)return prepare()
   close()
   if(!walk.route(stove,prepare))return prepare()
   return
 }
 if(act==='draw')return required(s,'sketch')?explain('sketch'):draw(+arg)
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-do]');if(el){el.blur();doAction(el.dataset.do)}else if(e.target===$('modal')&&screen!=='work')close()})
addEventListener('keydown',e=>{
 if(photo.active())return
 if(screen==='work'&&e.code==='Escape'){close();if(s.farm)stepAside(game,walk);return}
 if(!ready||busy||screen==='work'||e.ctrlKey||e.altKey||e.metaKey)return
 let k=e.code
 if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(k))return
 if(e.repeat)return
 if(reveal){returnView();if(['Escape','Enter','KeyE','Space'].includes(k))return}
 if(screen){if(k==='Escape'||k==='KeyO'&&screen==='survey'||k==='KeyL'&&screen==='map'||k==='KeyJ'&&screen==='journal'||k==='KeyT'&&screen==='almanac')close();return}
 if(k==='KeyM')return doAction('mute')
 if(k==='KeyF')return doAction('full')
 if(isTitle){if(k==='Enter'||k==='Space'||k==='KeyW')doAction('walk');return}
 if(k==='Escape'){if(hide){hide=false;refresh()}else if(walk.data.route)walk.stop();else doAction('help');return}
 if(k==='KeyR')return doAction('cookbook')
 if(k==='KeyQ')return doAction('sip')
 if(k==='KeyV')return doAction('camera')
 if(k==='KeyH'){hide=!hide;refresh();return}
 if(k==='KeyJ'||k==='Tab'){e.preventDefault();doAction('journal');return}
 if(k==='KeyO')return doAction('survey')
 if(k==='KeyL')return doAction('map')
 if(k==='KeyT')return doAction('almanac')
 if(['Space','KeyE','Enter'].includes(k)){e.preventDefault();if(walk.data.route)walk.stop();else doAction('act');return}
 if(k==='KeyP')return doAction('help')
 walk.keys.add(k)
})
addEventListener('keyup',e=>walk.keys.delete(e.code))
addEventListener('blur',walk.stop)
addEventListener('pagehide',()=>{if(ready&&!isTitle)save()})
addEventListener('resize',()=>game.resize(scale))
let drag=null
$('view').onpointerdown=e=>{
 if(isTitle||screen||busy)return
 if(reveal){returnView();return}
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0};$('view').setPointerCapture(e.pointerId)
}
$('view').onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||screen)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dist+=Math.abs(dx)+Math.abs(dy)
 drag.x=e.clientX;drag.y=e.clientY
 const f=e.pointerType==='touch'?-.005:.0044
 walk.aim(dx*f,dy*f)
}
$('view').onpointercancel=()=>drag=null
$('view').onpointerup=e=>{
 if(!drag)return
 const click=drag.dist<6;drag=null
 if(!click||isTitle||screen||busy||photo.active())return
 if(espresso.hit(e.clientX,e.clientY))return doAction('sip')
 const hit=spots.filter(p=>p.shown).sort((a,b)=>Math.hypot(e.clientX-a.u,e.clientY-a.v)-Math.hypot(e.clientX-b.u,e.clientY-b.v))[0]
 if(hit&&Math.hypot(e.clientX-hit.u,e.clientY-hit.v)<65)go(hit.id)
 else if(focus&&Math.hypot(e.clientX-innerWidth/2,e.clientY-innerHeight/2)<112)go(focus.id)
}
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.max(36,Math.hypot(x,y))
 walk.joy.x=x/d;walk.joy.y=y/d;stick.firstElementChild.style.transform=`translate(${x/d*32}px,${y/d*32}px)`
}
stick.onlostpointercapture=()=>{walk.joy.x=walk.joy.y=0;stick.firstElementChild.style.transform='none'}
const point=new T.Vector3()
const coarse=matchMedia('(pointer:coarse)').matches
function prompts(t){
 $('hints').hidden=$('aim').hidden=$('watch').hidden=false;const w=innerWidth,h=innerHeight,data=walk.data
 showBearing($('bearing'),s.mark&&lookup(s.mark),data)
 let sorted=[]
 for(const sp of spots){
  const {pos,id}=sp
  sp.shown=false
  if(!available(s,id))continue
  const d=pos.distanceTo(camera.position)
  if(d>13.8||d<.18||data.route||id==='guest'&&visitor(s)<0||id==='snow'&&(sky.snow<.36||s.cleared===s.day)||id.startsWith('pick')&&s.harvest[id.slice(4)]===s.day)continue
  if(data.location==='tent'&&id!=='rest'&&id!=='guest'&&id!=='camp')continue
  if(/^[AB](home|fire|sketch)$/.test(id)&&data.location!==id[0]||data.location&&data.location!=='tent'&&(id[0]!==data.location||!/home|fire|entry|sketch/.test(id)))continue
  if(data.location===''&&/^[AB]/.test(id)&&data.z<(id[0]==='A'?-1:-5.5))continue
  if(d>8.5&&!positions[id]&&!['bench','rest','coffee','sketch','barrow','slabs','Aentry','Bentry','guest'].includes(id)&&!id.startsWith('pick'))continue
  point.copy(pos).project(camera)
  if(point.z<0||point.z>=1||Math.abs(point.x)>.95||Math.abs(point.y)>.81)continue
  sp.u=(1+point.x)*.5*w;sp.v=(1-point.y)*.5*h;sp.d=d;sp.dist=Math.hypot(point.x*w/h,point.y)
  sorted.push(sp)
 }
 sorted.sort((a,b)=>a.dist+a.d*.045-b.dist-b.d*.045)
 focus=sorted.find(p=>p.id===s.mark&&p.dist<.5&&p.d<3)||sorted.find(p=>p.dist<(p.d<3?.49:.241))||null
 let seen=[]
 for(const sp of sorted){
  if(espresso.hit(sp.u,sp.v)||seen.length>=4||seen.some(a=>Math.hypot(sp.u-a.u,sp.v-a.v)<38))continue
  seen.push(sp);sp.shown=true;sp.node.classList.toggle('sel',focus===sp)
  sp.node.style.opacity=focus===sp||sp.node.matches(':hover')?1:Math.max(.33,Math.min(.84,1-sp.d*.06));sp.node.style.left=sp.u+'px';sp.node.style.top=sp.v+'px'
 }
 for(const sp of spots)sp.node.hidden=!sp.shown
 if(hide)return
 let hint=''
 if(admiring&&(data.route||Math.hypot(data.x-admiring.x,data.z-admiring.z)>.13||
     Math.abs(data.yaw-admiring.yaw)+Math.abs(data.pitch-admiring.pitch)>.13))admiring=null
 if(admiring)hint=''
 else if(data.route)hint=`<div>${icon('pin')} Walking to ${homes[data.route[0]]&&!walk.routeName.includes(homes[data.route[0]])?homes[data.route[0]]+' · ':''}${walk.routeName} <span><kbd>Esc</kbd> Stop</span></div>`
 else if(focus)hint=`<button class="prompt glass" data-do="act"><kbd>E</kbd><div><b>${focus.label}</b><span>${focus.d<2.61?data.location&&focus.id===data.location+'entry'?'Cabin projects':focus.verb:'Walk over · '+Math.round(focus.d)+' m'}</span></div></button>`
 else if(s.farm&&!espresso.visible&&suggested(s)){
   const next=suggested(s)
   hint='<button class="prompt glass" data-do="go:'+next+'">'+icon('pin')+'<div><b>'+taskName(s,next)+'</b><span>Walk there · J for other plans</span></div></button>'
 }
 else if(t-startedAt<19500&&!espresso.visible)hint=coarse||innerWidth<600?'<div>Left to walk · Swipe to look</div>':`<div><span><kbd>W A S D</kbd> Walk</span><span>Drag to look</span><span><kbd>E</kbd> Use</span><span><kbd>J</kbd> Journal</span><span><kbd>L</kbd> Trail</span></div>`
 if(hint!==lastPrompt){$('bottom').innerHTML=hint;lastPrompt=hint}
}
function gardenActions(){
 const a=rowState(s,currentBed)
 if(a.patch?.picked||a.lastBasket&&!a.patch)return '<button data-do="go:basin">Rinse the harvest</button><button data-do="go:tripod">Cook the harvest</button>'
 return '<button data-do="go:'+currentBed+'">Check growth</button>'
}
function aftercare(kind){
  parting=kind
  const poses={bread:[[5.41,1.354,6.535],[5.898,.972,6.052]],garden:[[-7.08,1.49,11.04],[-7.42,.432,9.813]],tripod:[[4.26,1.23,10.74],[3.81,.78,8.9]],cook:[[4.23,1.53,7.03],[4.57,1,5.98]],snow:[[8.32,2.34,5.93],[6.12,1.74,1.22]],solar:[[9.14,1.92,6.65],[8.63,.95,4]],pipe:[[-9.17,2.10,6.34],[-9.93,.974,5]],fire:[[3.72,1.14,4.34],[2.74,.71,3]]}
  if(kind==='garden'||kind==='bedwork'){
    const [x,z]=byId[currentBed].at
    poses[kind]=[[x+.34,1.49,z+1.5],[x,.432,z+.273]]
  }
  const jarX=-12.237+Math.min(2,(s.jars?.length||1)-1)*.201
  poses.conserve=[[jarX+.061,1.578,9.547],[jarX,1.369,8.922]]
  poses.basin=[[-11.14,1.65,10.63],[-11.43,.864,9.22]]
  const [eye,at]=poses[kind].map(p=>new T.Vector3(...p))
  reviewTask=null
  const start=performance.now()
  reveal=(t,force=false)=>{
    if(force)return false
    camera.position.copy(eye).lerp(at,-.052*Math.min(1,(t-start)/1900));camera.lookAt(at);camera.fov=60;camera.updateProjectionMatrix()
    return true
  }
 }
const finishPrep=prepareTools(game.scene)
let next=0,last=0,elapsed=0,frames=0
function frame(t){
 requestAnimationFrame(frame)
 if(document.hidden)return
 const d=(t-last)*.001;last=t
 if(d>0){fps.push(d*1000);if(fps.length>250)fps.shift()}
 const dt=Math.min(d,.099);elapsed+=dt
 if(screen&&!survey&&screen!=='work'&&screen!=='split'&&t-next<125)return
 next=t
 if(!screen&&!isTitle&&!busy&&!shot&&!reveal){
   let remain=dt
   while(remain>0){let h=Math.min(remain,1/120);walk.tick(h,sky,Number(s.brew===s.day)+Number(s.ricette?.walk>=s.day));remain-=h;if(screen)break}
 }
 game.solar.tick(dt,sky,available(s,'solar')&&!isTitle&&!busy&&!shot&&!reveal&&!photo.active()&&(!screen||screen==='work'&&worksite?.kind!=='solar'))
 game.blooms.tick(dt);game.picnic();game.shelter.tick(elapsed);game.cask.tick(elapsed)
 const player=walk.data,disturbance=worksite&&['beam','treenail','footing','barrow','wall','gutter','roof'].includes(worksite.kind)||screen==='split'?1:Math.min(.65,Math.hypot(player.vx,player.vz)*.14)
 for(const animals of [game.deer,game.birds,game.insects])animals.tick(dt,elapsed,sky,player,disturbance)
 if(worksite)worksite.tick(dt)
 if(reveal){
   if(typeof reveal==='function')reveal(t)
   $('hints').hidden=$('aim').hidden=$('watch').hidden=true
   if(lastPrompt!=='reveal'){
     $('bottom').innerHTML='<div><button data-do="resume">Back to the mountain</button>'+(parting==='bedwork'?'<button data-do="go:'+currentBed+'">Plant this bed</button>':parting==='conserve'?(s.loaves?'<button data-do="go:share">Share a slice</button>':'<button data-do="go:bread">Bake a loaf</button>'):parting==='basin'?'<button data-do="go:conserve">Put up a jar</button><button data-do="go:tripod">Cook the harvest</button>':parting==='garden'?gardenActions():'')+(parting==='tripod'&&s.bowlsDay!==s.day?'<button data-do="go:bowl">Share a bowl</button>':'')+(parting==='bread'?'<button data-do="go:share">Share with '+neighbor(s)+'</button>':'')+(sum(s)===80?'<button data-do="vista">Walk to the overlook</button>':'')+(reviewTask&&s.build[reviewTask]<8?'<span>·</span><button data-do="again">Next · '+taskLabel(reviewTask)+'</button>':'')+'</div>'
     lastPrompt='reveal'
   }
 }else if(survey)survey.tick(dt)
 // Warm the walking view under the opaque loader before the title panorama.
 else if(!shot&&screen!=='split'&&!worksite)walk.draw(isTitle&&frames!==0,elapsed)
 espresso.tick(dt,walk.data,!isTitle&&!shot&&!reveal&&!screen&&!worksite&&!busy&&!photo.active(),hide)
 if(photo.active())photo.draw()
 else if(!isTitle&&!screen&&!shot&&!reveal)prompts(t)
 const {x,z,location:walking}=walk.data
  const location=worksite?.interior||walking
  const fires=[]
  if(game.places.fire.lit.visible)fires.push(hearth)
  if(!s.farm||s.farm.heat>=2)fires.push([2.72,3.35])
  if(!s.farm||s.farm.heat>=3)fires.push([-5,-2])
  if(!s.farm)fires.push([-17.4,-10.2])
  const fireDistance=Math.min(99,...fires.map(([a,b])=>Math.hypot(x-a,z-b)))
  const water=worksite?.kind==='pipe'||(s.water===s.day&&s.drawn!==s.day&&s.melt!==s.day)
  ambient(sky,worksite?.interior&&(!s.farm||s.farm.heat===3&&location==='A')?2.45:fireDistance,!!location,dt,s.fire===s.day||s.longFire===s.day,location?(s.tarp?.[location]?6:s.build[location+'roof']||0):0,{camera,birds:game.birds,noise:disturbance,title:isTitle,working:!!worksite,
   fires,zone:location,pitched:!s.farm||s.farm.camp>=2,water,kind:worksite?.kind})
 game.render(elapsed,espresso.render);if(photo.active())photo.expose();frames++
 if(frames===1)finishPrep()
 if(frames===3){
  ready=true;refresh();$('meter').style.width='100%';$('loading').style.opacity=0
  setTimeout(()=>$('loading').hidden=true,480)
 }
}
function telemetry(){
 const dt=fps.slice().sort((a,b)=>a-b)
 const shoe=game.scene.getObjectByName('Fitted rain shoe')
 const outlet=shoe?.visible?shoe.children.find(o=>o.visible)?.name:null
 return {ready,frames,runoff:s.runoff,outlet,soakedDay:s.soakedDay,mix:soundReport(),fauna:{calls:fieldReport(),deer:game.deer.report(),birds:game.birds.report(),insects:game.insects.report()},farm:s.farm||null,proposal:suggested(s),wood:s.wood||0,pins:s.pins||0,recipeRoom:bookRoom(s),mark:s.doughMark,pattern:s.breadPattern,tarps:{...s.tarp},shared:s.shared||0,story:s.lastStory||null,stock:s.stock||0,reuse:s.reuse||{},dough:s.dough||0,loaves:s.loaves||0,melt:s.melt,water:s.water,reclaimed:s.reclaim||null,basket:s.lastBasket,bowls:s.bowls||0,bowlsDay:s.bowlsDay,rainJar:s.rainJar,drawn:s.drawn,meadowCount:s.meadow?.beds?.length||0,garden:{...patch(s),ripe:ripe(s)},beds:reportBeds(s),washed:s.washed||0,basinCrop:s.basinCrop,rinsed:s.rinsed||{},jars:s.jars||[],sharedJars:s.sharedJars||0,basinFitted:!!s.basinFitted,pets:s.pets||0,supper:s.supper,feast:s.feast,visitorAtTable:game.props.visitorAtTable,lamp:game.props.reading.intensity,canvasCovered:game.props.snowCap.visible,slates:s.slates,covers:s.covers,herbs:s.dryOrder,logs:s.wood||0,solar:game.solar.report(),espresso:espresso.report(),kitchen:stats(s),survey:survey?.report(),work:worksite?.report()||null,player:walk.data,bearing:s.mark||null,focus:focus?.id,review:!!reveal,screen:isTitle?'title':screen||'walk',sky,storage:usingStorage,day:s.day,hour:s.hour,repairs:{...s.build},pantry:{...s.pantry},meals:{...s.plates},activity:{...s.activity},pages:Object.keys(s.drawings).length,contacts:game.solids.length,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianFrameMs:dt[dt.length>>1],p95FrameMs:dt[Math.floor(dt.length*.95)],audio:audioEvents(),errors:errorLog.slice()}
}
const views={terrace:[-12.88,13.09,.196,-.51,1.09],washstand:[-11.17,10.66,.17,-.514],micio:[2.58,10.61,.219,-.318,.66],garden:[-7.07,11.51,.18,-.56],tripod:[4.08,11.09,.12,-.41],crosspiece:[-5.04,9.75,-.344,-.022,.414],guy:[7.31,4.91,.537,.163,1.036],stretcher:[-6.44,8.345,-1.43,-.757],tentjoin:[7.64,4.31,.679,-.17],bedroll:[5.83,2.38,-.822,-.65],writing:[5,6.442,0,-1.16],overlook:[-2.78,18.48,-.025,-.196],hearth:[-3.95,1.16,.34,-.14],pass:[.44,13.91,.26,-.069],late:[3.71,8.01,-.27,-.027],lantern:[5.855,4.96,Math.PI-.06,-.636],pivot:[6.675,5.715,1.577,-.681],yard:[.7,8.11,.81,-.264],boards:[-12.71,5.55,-.41,-.53],winter:[9.85,6.46,.61,-.07],stone:[-.3,7.71,.431,-.01],camp:[4.81,4.965,-.294,-.148],trail:[-1,25,1.964,-.107],interior:[-3.59,2.22,.13,-.115]}
window.app=Object.freeze({get ready(){return ready},get telemetry(){return telemetry()},...(qa?{
 setClayMode:game.setClayMode,espressoAudit:espresso.audit,view(id){shot=true;const [x,z,y,p,eye=1.635]=views[id];camera.position.set(x,ground(x,z)+eye,z);camera.rotation.set(p,y,0);camera.fov=id==='overlook'?48.94:62;camera.updateProjectionMatrix();$('hud').hidden=$('title').hidden=$('tools').hidden=true},
 routes:()=>spots.map(sp=>[sp.id,walk.plan(sp)?.at(-1)||null]),audit:()=>{
  let count=0,meshes=0,bad=0;game.scene.traverse(o=>{if(!o.isMesh)return;meshes++;const a=o.geometry?.attributes?.position?.array||[];count+=a.length/3;for(const x of a)if(!Number.isFinite(x))bad++});return {count,meshes,bad}
 }
}:{})})
T.DefaultLoadingManager.onLoad=()=>{renderer.shadowMap.needsUpdate=true;requestAnimationFrame(frame)}
T.DefaultLoadingManager.onError=url=>{errorLog.push(url);console.error('Asset unavailable',url)}
