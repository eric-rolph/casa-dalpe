export const crops=['Ribbed tomatoes','Golden carrots','Red chicory',null,'Striped beets','Purple turnips','Breakfast radishes','Aubergines','Yellow peppers','Striped courgettes','Fluted pumpkins','Florence fennel','Winter leeks']
export const short=['Tomato','Carrot','Chicory','Rye','Beet','Turnip','Radish','Aubergine','Pepper','Courgette','Pumpkin','Fennel','Leek']
export const suppers=['Tomato and bread soup','Carrots with mountain thyme','Radicchio and beans','Rye and toma soup','Beetroot and sour cream','Turnip and sage potage','Radish leaf broth','Smoky aubergine stew','Roasted pepper soup','Courgette and mint soup','Pumpkin and chestnut soup','Fennel and lemon broth','Leek and barley soup']
export const broths=[0xb64419,0xd1842b,0x913a32,0xbf8a4b,0x992141,0xe2ba89,0x6a863a,0x784435,0xeda427,0x729233,0xe98217,0xddec92,0x9da64a]
export const families=[[0,1,2],[4,5,6],[7,8,9],[10,11,12]]
export const racks=['Cottage','Roots','Sun lovers','Late harvest']
export const relishes=['Tomato and basil relish','Carrot and cumin spread','Sweet chicory chutney',null,'Beet and apple relish','Turnip and sage relish','Peppery radish spread','Smoked aubergine spread','Roasted pepper relish','Courgette and mint chutney','Pumpkin mostarda','Fennel and lemon relish','Leek and thyme spread']
export const rootCrop=i=>[1,4,5,6,11,12].includes(i)
export const seasonOf=[3,0,0,0,0,1,2,3,3,3,0,2,1]
export const nights=i=>[5,7,8,10,12].includes(i)?2:1
export const variety=(p,j)=>p.row?.[j]??p.fruit
export const rowOf=p=>Array.from({length:p.count},(_,i)=>variety(p,i))
export const picked=(p,j)=>p.pickedIds?.includes(j)??(j<p.picked)
export const mature=(p,j,day)=>p.sown!=null&&day-p.sown>=(p.sheltered||p.covered?1:nights(variety(p,j)))
export const available=(p,day)=>rowOf(p).map((_,j)=>j).filter(j=>!picked(p,j)&&mature(p,j,day))
export const basketName=ids=>[...new Set(ids)].map(i=>short[i]).join(' · ')
export function patch(s){return s.patch||{count:0,fruit:-1,prepared:false,picked:0,sown:null}}
export const ripe=s=>available(patch(s),s.day).length>0
export function gardenName(s){
 const p=patch(s)
 const ready=available(p,s.day)
 const names=ids=>[...new Set(ids.map(i=>crops[i].split(' ').at(-1).toLowerCase()))].join(', ')
 if(ready.length)return p.covered?'Roll back the cloth':'Pick '+names(ready.map(j=>variety(p,j)))
 if(p.sown!=null)return 'Growing '+names(rowOf(p).filter((_,j)=>!picked(p,j)))
 if(p.count===3)return 'Water the roots'
 return p.prepared?'Plant a seedling':'Prepare the soil'
}

// The two arrows advance real pots on the shelf. No crop is pre-selected.
export function leafThrough(r,groups,start,caption,change){
 let page=start,until=0
 const dom=document.createElement('div')
 dom.className='trayBar'
 dom.innerHTML='<button type="button" aria-label="Previous tray">‹</button><span aria-live="polite"></span><button type="button" aria-label="Next tray">›</button>'
 r.layer.append(dom)
 const update=()=>{
   const label=dom.children[1]
   label.textContent=caption(page)
   const number=document.createElement('i')
   number.textContent=(page+1)+'/'+groups.length
   label.append(' ',number)
 }
 const turn=direction=>{
   if(!r.canBrowse()||r.layer.classList.contains('held')||!dom.isConnected)return
   const i=(page+direction+groups.length)%groups.length
   page=i;update();change(page,direction);r.sound('wood',.36)
   r.game.renderer.shadowMap.needsUpdate=true
 }
 const controller=new AbortController(),opts={signal:controller.signal}
 const key=e=>{if(e.code==='BracketLeft'||e.code==='BracketRight'){e.preventDefault();turn(e.code==='BracketLeft'?-1:1)}}
 window.addEventListener('keydown',key,opts)
 r.layer.addEventListener('wheel',e=>{
   if(e.ctrlKey||!e.deltaY||performance.now()<until)return
   e.preventDefault();until=performance.now()+310;turn(Math.sign(e.deltaY))
 },{...opts,passive:false})
 dom.children[0].onclick=()=>turn(-1)
 dom.children[2].onclick=()=>turn(1)
 update()
 function remove(){controller.abort();dom.remove()}
 r.cleanup(remove)
 return remove
}
