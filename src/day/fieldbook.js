import {album,stones,closeTo,bearing} from './prints.js'
import {firstNotes,lampAt,towards} from './bearings.js'
import {icon,picture} from './ink.js'
import {first} from '../places.js'
import {audioStart} from '../sound.js'

const by=id=>document.getElementById(id)
const button=(id,glyph,label)=>'<button type="button" id="'+id+'" aria-label="'+label+'">'+icon(glyph)+'</button>'
const rose='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3L12 19L16 17L20 19Z" fill="currentColor"/><path fill="none" stroke="currentColor" d="M12 19L16 28L20 19L16 17Z"/></svg>'
const markup='<div id="edge" hidden>'+button('touchGrab','pin','Take or put down (G)')+button('touchUse','steady','Use (E)')+button('sleepHere','sleep','Sleep until morning')+button('printHere','camera','Retake this view')+button('openBook','book','Open the notebook (H)')+'</div>'+
 '<button hidden id="needle" aria-label="Put away the compass">'+rose+'</button><div id="signal" role="status" hidden></div>'+
 '<dialog id="leaflet" aria-label="Field notebook"><main><section id="left" aria-label="A suggestion">'+
 '<header>'+button('mute','sound','Mute')+button('steady','steady','Keep the head steady')+
 '<hr>'+button('share','share','Play together (2)')+button('flip','gallery','Turn the page')+button('shut','close','Close the notebook')+'</header>'+
 '<button id="sketch" aria-label="Show a bearing"></button><nav>'+button('prevGuide','prev','Previous sketch')+
 '<span id="dots" aria-hidden="true"></span><button id="compass" aria-label="Show a bearing"><span id="sketchDial">'+rose+'</span></button>'+
 button('nextGuide','next','Next sketch')+'</nav></section>'+
 '<section id="right" aria-label="Photographs and drawing"><header>'+
 button('returnLeaf','book','Show the sketches')+button('prints','gallery','Photographs')+button('paint','pencil','Draw')+
 '<hr>'+button('expose','camera','Photograph this view (P)')+button('shutOther','close','Close the notebook')+'</header>'+
 '<div id="album"><figure id="print" aria-label="A photograph"><span class="etch">'+picture('lamp')+'</span><img id="after" hidden alt=""><img id="before" hidden alt=""></figure>'+
 '<input id="range" hidden type="range" min="0" max="100" value="50" aria-label="Reveal the first photograph"></div>'+
 '<canvas id="pad" width="1200" height="900" tabindex="0" aria-label="Draw on this page"></canvas>'+
 '<nav>'+button('prevPhoto','prev','Previous photograph')+button('compare','earlier','Compare with the first photograph')+button('undo','undo','Undo the last stroke')+
 '<a id="savePrint" download aria-label="Save a copy">'+icon('download')+'</a>'+button('nextPhoto','next','Next photograph')+'</nav></section></main></dialog>'
const viewNames={flatStone:'The upper meadow',secondStone:'The lower meadow',cornerSole:'The tall house',cornerFaggio:'The beech house'}
function symbol(h){
 if(h.sketch)return h.sketch
 if(h.id==='road')return h.label.includes('coat')?'key':'crate'
 if(h.id==='table'&&/crop|soil|seed|garden|water the seed/i.test(h.label||''))return 'seed'
 return {company:'visit',dwelling:'hammer',table:'stove',path:'seed',winter:'stove',lamp:'lamp',rest:'lamp'}[h.id]||'lamp'
}
export function fieldbook(screen,canvas){
 const {daily,hands,walk,journey}=screen
 const prefs=daily.book('notebook',{muted:false,steady:walk.steady||false})
 const start=()=>audioStart(!!prefs.muted)
 // The light-weight contract fixture has no dialog or document tree.
 if(!document.body?.insertAdjacentHTML||typeof HTMLDialogElement==='undefined')return {start,frame(){},get open(){return false},key(){return false}}
 document.body.insertAdjacentHTML('beforeend',markup)
 const book=by('leaflet'),locker=album(daily),pad=by('pad'),ink=pad.getContext('2d'),sleep=by('sleepHere')
 const shutter=by('printHere'),edge=by('edge'),needle=by('needle'),signal=by('signal'),compass=by('sketchDial')
 let firstFrame=true,writing=false,stone=null,wait=0,flight=false,warning=false,chosen=null,tick=0,notice=0
 let selection=0,active=[],drawing=false,chosenPrint='',compare=false,stroke=null,pen=null,rev=0,urls=[]
 const shorten=(id,s)=>by(id).setAttribute('aria-label',s)
 const press=(id,flag)=>by(id).setAttribute('aria-pressed',String(flag))
 const toggle=(id,off)=>by(id).hidden=off
 const action=(id,f)=>by(id).addEventListener('click',f)
 function refresh(){
  walk.steady=!!prefs.steady
  document.documentElement.classList.toggle('still',walk.steady)
  press('steady',walk.steady)
  press('mute',!!prefs.muted);by('mute').innerHTML=icon(prefs.muted?'quiet':'sound')
  shorten('mute',prefs.muted?'Turn sound on (M)':'Mute (M)')
 }
 function quiet(){prefs.muted=!prefs.muted;start();daily.save();refresh()}
 function tell(name,alt){signal.innerHTML=icon(name);signal.setAttribute('aria-label',alt);notice=1.9;signal.hidden=false}
 refresh()
 function showHint(change=0){
  active=firstNotes(screen)
  const peg=hands.get('lantern')
  if(peg?.root&&journey.now.day<3){
   const bed=first.bed.lie,lit=peg.lit&&!peg.held,carry=peg.lit&&peg.held
   active.splice(lampAt(active,journey.now.light==='night'),0,{id:carry?'hang':lit?'rest':'lamp',sketch:lit?'cot':'lamp',label:carry?'Hang the lantern at the bed':lit?'Rest beside the lamp':peg.held?'Light the lantern':'Find the lantern',at:carry?first.nails.find(n=>n[0]==='nail bed')[1]:lit?[bed.x,bed.y,bed.z]:peg.root.position.toArray()})
  }
  if(active.length===0)active.push({id:'picture',at:[22,15,41],label:'Stand above the houses'})
  selection=(selection+change+active.length)%active.length
  const h=active[selection]
  by('sketch').innerHTML=picture(symbol(h))
  by('dots').innerHTML=active.map((_,i)=>'<i class="'+(i===selection?'on':'')+'"></i>').join('')
  for(const id of ['compass','sketch'])shorten(id,h.label+'. Show the direction')
  for(const id of ['prevGuide','nextGuide'])by(id).disabled=active.length<2
  compass.style.transform='rotate('+bearing(walk.data,towards(walk.data,h,hands)).angle+'rad)'
 }
 function steer(){
  const hints=firstNotes(screen)
  const h=hints.find(v=>v.id===chosen.id)
  if(h)chosen=h
  else if(chosen.id==='lamp'){
   const t=hands.get('lantern')
   if(!t||t.held||t.lit){chosen=null;needle.hidden=true;return}
   chosen.at=t.root.position.toArray()
  }else if(chosen.id==='hang'){
   if(hands.held?.id!=='lantern'){chosen=null;needle.hidden=true;return}
  }else if(chosen.id!=='picture'&&chosen.id!=='rest'){chosen=null;needle.hidden=true;return}
  const p=walk.data,at=towards(p,chosen,hands)
  const {angle,pitch,range}=bearing(p,at)
  needle.firstElementChild.style.transform='rotate('+angle+'rad)'
  needle.classList.toggle('near-down',range<2.5&&Math.abs(angle)<.4&&pitch<-.16)
  needle.classList.toggle('near-up',range<2.5&&Math.abs(angle)<.4&&pitch>.16)
  needle.hidden=range<1.95&&Math.abs(angle)<.4&&Math.abs(pitch)<.22
  if(needle.hidden&&at===chosen.at)chosen=null
 }
 function follow(){chosen=active[selection];close();steer()}
 function clean(){for(const url of urls)URL.revokeObjectURL(url);urls.length=0}
 function open(verso=false){
  if(book.open||hands.grip||firstFrame)return
  screen.tandem?.stop?.();walk.stop();hands.unuse?.()
  const wasId=chosen?.id
  book.classList.toggle('verso',verso)
  edge.hidden=true;showHint()
  if(wasId){
   const keep=active.findIndex(v=>v.id===wasId)
   if(keep>=0){selection=keep;showHint()}
  }
  book.showModal()
  const side=getComputedStyle(by('flip')).display!=='none'
  refreshAlbum()
  by(verso&&side?'prints':'sketch').focus({preventScroll:true})
 }
 function close(){
  if(!book.open)return
  book.close();edge.hidden=false;rev++;clean();canvas.focus({preventScroll:true})
 }
 function mount(blob){
  const url=URL.createObjectURL(blob);urls.push(url);return url
 }
 function wipe(){by('print').style.setProperty('--wipe',(100-Number(by('range').value))+'%')}
 async function refreshAlbum(delta=0){
  clean()
  const version=++rev,photos=locker.entries(),count=photos.length
  let i=photos.findIndex(v=>v.key===chosenPrint)
  if(count)i=((i<0?count-1:i)+delta+count)%count
  const now=photos[i],then=now?.view&&locker.pair(now.view)[0]
  const old=then&&then.key!==now.key
  if(!old)compare=false
  chosenPrint=now?.key||''
  toggle('pad',!drawing);toggle('album',drawing)
  for(const id of ['compare','prevPhoto','nextPhoto'])toggle(id,drawing)
  for(const id of ['prevPhoto','nextPhoto'])by(id).disabled=count<2
  by('compare').disabled=!old;press('compare',!!compare);press('paint',drawing);press('prints',!drawing)
  toggle('undo',!drawing);toggle('savePrint',!drawing&&!now)
  toggle('before',true);toggle('after',true);toggle('range',true)
  const save=by('savePrint')
  save.removeAttribute('href')
  if(drawing){
   drawPage();save.download='Casa-dAlpe-sketch.png'
   return
  }
  if(!now)return
  const image=await locker.read(now),first=compare?await locker.read(then):null
  if(rev!==version||!book.open)return
  if(!image){tell('warn','This photograph is unavailable');return}
  by('after').src=mount(image)
  by('after').alt=(viewNames[now.view]||'A photograph')+', day '+now.day
  toggle('after',false);save.href=by('after').src
  save.download='Casa-dAlpe-day-'+now.day+'-'+now.time+'.jpg'
  if(first){
   by('before').src=mount(first);by('before').alt='First view, day '+then.day
   toggle('before',false);toggle('range',false);wipe()
  }
 }
 // A pencil line is kept as a list of points. Nothing in the house save
 // depends on decoding a photograph or on the current screen size.
 function pencil(line){
  ink.beginPath();ink.moveTo(line[0],line[1])
  if(line.length===2)ink.lineTo(line[0]+1,line[1])
  for(let i=2;i<line.length;i+=2)ink.lineTo(line[i],line[i+1])
  ink.stroke()
 }
 function drawPage(){
  ink.fillStyle='#eee3c7';ink.fillRect(0,0,pad.width,pad.height)
  ink.strokeStyle='#474137';ink.lineWidth=4;ink.lineJoin=ink.lineCap='round'
  const lines=locker.lines()
  for(const v of lines)pencil(v)
  ink.strokeStyle='#795e48'
  if(stroke)pencil(stroke)
  by('undo').disabled=!lines.length
 }
 function spot(e){
  if(pen!==e.pointerId||!stroke)return
  // A long line goes on in the next one.
  if(stroke.length>=2048){
   const last=stroke.slice(-2)
   if(!locker.draw(stroke)){tell('warn','No more space on this page');pen=stroke=null;drawPage();return}
   stroke=last
  }
  const r=pad.getBoundingClientRect(),k=(v,m)=>Math.min(m,Math.max(0,Math.round(v*m)))
  const x=k((e.clientX-r.left)/r.width,pad.width),y=k((e.clientY-r.top)/r.height,pad.height)
  if(stroke.length&&Math.hypot(x-stroke.at(-2),y-stroke.at(-1))<3)return
  stroke.push(x,y);drawPage()
 }
 function finish(e){
  if(pen!==e.pointerId)return
  if(stroke.length&&!locker.draw(stroke))tell('warn','No more space on this page')
  pen=null;stroke=null;drawPage()
 }
 pad.addEventListener('pointerdown',e=>{
  if(pen!==null)return
  e.preventDefault();stroke=[];pen=e.pointerId;pad.setPointerCapture(pen);spot(e)
 })
 pad.addEventListener('pointermove',spot)
 for(const name of ['pointerup','lostpointercapture','pointercancel'])pad.addEventListener(name,finish)
 action('savePrint',()=>{if(drawing)by('savePrint').href=pad.toDataURL('image/png')})
 action('flip',()=>{book.classList.add('verso');by('prints').focus()})
 action('returnLeaf',()=>{book.classList.remove('verso');by('sketch').focus()})
 action('share',()=>{start();screen.tandem.toggle();close()})
 action('openBook',()=>{start();open()})
 action('touchUse',()=>{start();hands.use?.()||!hands.held&&hands.grab?.()})
 action('touchGrab',()=>{start();hands.grab?.()})
 action('needle',()=>{chosen=null;needle.hidden=true})
 action('shut',close);action('shutOther',close)
 action('nextGuide',()=>showHint(1));action('prevGuide',()=>showHint(-1))
 action('sketch',follow);action('compass',follow)
 action('nextPhoto',()=>refreshAlbum(1));action('prevPhoto',()=>refreshAlbum(-1))
 action('compare',()=>{compare=!compare;refreshAlbum()})
 action('undo',()=>{locker.draw(null);drawPage()})
 action('paint',()=>{drawing=true;refreshAlbum()})
 action('prints',()=>{drawing=false;refreshAlbum()})
 action('steady',()=>{prefs.steady=!prefs.steady;daily.save();refresh()})
 by('range').addEventListener('input',wipe)
 action('mute',quiet)
 daily.on('sleep',()=>{if(walk.seat?.lying&&!hands.held){writing=true;sleep.hidden=true}})
 action('sleepHere',()=>{start();daily.emit('sleep')})
 book.addEventListener('cancel',e=>{e.preventDefault();close()})
 book.addEventListener('click',e=>{
  if(e.target!==book)return
  const r=book.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 })
 // A deliberate P takes the view you see anywhere. On a sighting stone
 // the older view and the new one can be laid over each other exactly.
 // Crop freehand captures to centered 3:2 so the polaroid frame never pillarboxes.
 function snapView(){
  const w=canvas.width,h=canvas.height,target=1.5
  if(!w||!h||Math.abs(w/h-target)<.02)return new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.94))
  const cw=w/h>target?Math.round(h*target):w
  const ch=w/h>target?h:Math.round(w/target)
  const out=document.createElement('canvas');out.width=cw;out.height=ch
  out.getContext('2d').drawImage(canvas,(w-cw)>>1,(h-ch)>>1,cw,ch,0,0,cw,ch)
  return new Promise(ok=>out.toBlob(ok,'image/jpeg',.94))
 }
 async function expose(s,requested){
  flight=true
  const {day,season}=journey.now
  try{
   const blob=s?await screen.print(s):await snapView()
   const kept=await locker.keep(blob,s?.id||'',day,season)
   if(requested){
    chosenPrint=kept.key;compare=!!s&&!!locker.pair(s.id)[1];drawing=false
    if(!book.open)open(true);else refreshAlbum()
   }
   if(kept.temporary)tell('warn','Photo memory is temporary. Download to keep a copy')
  }catch{warning=true;tell('warn','Could not keep the photograph')}
  finally{flight=false}
 }
 let request=false
 function click(){if(flight||firstFrame)return;close();request=true;warning=false}
 action('printHere',click);action('expose',click)
 function key(e){
  const k=e.code
  if(k==='KeyJ'||k==='KeyH'||k==='KeyM'||k==='KeyP'){
   if(!e.repeat){
    start()
    if(k==='KeyM')quiet()
    else if(k==='KeyP')click()
    else if(book.open)close()
    else open()
   }
   e.preventDefault();return true
  }
  if(book.open){
   if(k==='Escape'){e.preventDefault();close()}
   return true
  }
  if(k==='Escape'&&chosen){needle.hidden=true;chosen=null;e.preventDefault();return true}
  if(e.target?.closest?.('button,a,input')&&(k==='Enter'||k==='Space'))return true
  return false
 }
 let lastPane,unsaved=null
 function fit(page){
  const style=document.body.style
  press('share',!!page)
  shorten('share',page?'Return to one player (2)':'Play together (2)')
  document.body.classList.toggle('paired',!!page)
  if(page){
   const side=page.w<innerWidth*.8
   document.body.classList.toggle('beside',side)
   style.setProperty('--host-w',side?page.w+'px':'100vw')
   style.setProperty('--host-h',side?'100dvh':page.h+'px')
  }else{
   document.body.classList.remove('beside')
   style.removeProperty('--host-w');style.removeProperty('--host-h')
  }
 }
 function frame(dt){
  if(screen.hostPane!==lastPane){lastPane=screen.hostPane;fit(lastPane)}
  if(firstFrame){firstFrame=false;edge.hidden=false}
  if(notice>0){notice-=dt;if(notice<=0)signal.hidden=true}
  // Said once, and again only after it has worked in between.
  const lost=screen.store?.trouble||null
  if(lost!==unsaved){unsaved=lost;if(lost){tell('warn','This browser does not keep the journey. It will be gone when the page is closed');notice=9}}
  if(!walk.seat?.lying)writing=false
  else if(journey.now.light==='night')writing=true
  sleep.hidden=writing||!walk.seat?.lying||!!hands.held
  if(chosen&&!(tick++%5))steer()
  const here=closeTo(walk.data)
  if(here!==stone){
   stone=here;warning=false;wait=0
   shutter.hidden=!stone
   if(stone)shorten('printHere','Photograph '+viewNames[stone.id])
  }
  if(request){
   request=false;expose(stone,true)
  }else if(stone&&wait<.23&&!warning&&!flight){
   wait+=dt
   if(wait>=.23&&!locker.pair(stone.id)[0])expose(stone,false)
  }
 }
 shutter.hidden=sleep.hidden=true
 return {start,key,frame,get open(){return book.open}}
}
