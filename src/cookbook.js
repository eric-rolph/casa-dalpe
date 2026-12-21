import {pages,produce,staples,stored,unpack,keyFor,missing,found,cupboard,benefit,comforts,source,resolve,taste} from './ricette.js'
import {roomFor,needsShelf,hearthName,bookRoom} from './settlement.js'
import {whispers,letters,ledger,active,linenNames} from './kitchenLore.js'
import {swatch} from './linen.js'
import {icon,$} from './ui.js'
import {dishArt} from './dishArt.js'
import {seasons,climate} from './life.js'

const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9Z"/></svg>'
const food=n=>{
 const i=produce.indexOf(n)
 return '<i aria-hidden="true" class="produce" style="background-position:'+((i%10)*100/9)+'% '+(Math.floor(i/10)*12.5)+'%"></i>'
}
const quantity=(n,word)=>n+' '+word+(n===1?'':'s')
const nums=i=>String(i+1).padStart(2,'0')
const art=m=>dishArt(m.form,m.color,m.items)
const label=(s,m)=>m.page>=0?'Nº '+nums(m.page):m.pairing||'Improvised'
const hintOf=b=>pages[b.pin]||pages.find(p=>!b.pages[p.i]&&b.clues.includes(p.i))||pages.find(p=>!b.pages[p.i])
const known=(s,key)=>Object.values(s.ricette?.pages||{}).some(p=>p.variations[key])
const addition=m=>m.extra.length?' with '+m.extra.join(' & ').toLowerCase():''
const noteOpen=(b,i)=>i===0||b.clues.includes(i)||b.pages[i]||b.peek?.includes(i)
const clothIcon=i=>'<i class="sample" style="background-image:'+swatch(i).replaceAll('"',"'")+'"></i>'
export const signatures=s=>pages.filter(p=>found(s,p)).length
export const stats=s=>{
 const b=s.ricette
 if(!b)return null
 return {basket:b.basket.slice(),pages:signatures(s),entries:Object.values(b.pages).reduce((a,p)=>a+Object.keys(p.variations).length,0),
   last:b.last,packed:{...b.packed},stars:[...b.stars],clues:[...b.clues],pin:b.pin,linen:b.linen||0,pick:b.pick,walk:b.walk}
}
function btn(id,text,cls='',props=''){
 return '<button type="button" class="'+cls+'" data-k="'+id+'" '+props+'>'+text+'</button>'
}
function finishLabel(s,m){
 if(known(s,m.key))return 'From your book'
 if(m.page>=0)return found(s,pages[m.page])?'New variation':'New mountain recipe'
 return 'New improvisation'
}

export function present(r){
 if(r.mealReady)return
 r.mealReady=true
 const s=r.state,b=cupboard(s),m=r.mix,key=m.key
 const labelText=finishLabel(s,m),fresh=!known(s,key)
 const before=ledger(s)
 r.earn()
 const gifts=ledger(s).goals.filter(g=>g.unlocked&&!before.goals[g.i].unlocked)
 r.layer.querySelector('.leave').setAttribute('aria-label','Pack and leave')
 const wrap=document.createElement('div')
 r.layer.classList.add('plated')
 r.layer.append(wrap)
 wrap.className='plating'
 if(fresh)r.sound('recipePage',.58)
 function fill(){
   const starred=b.stars.includes(key)
   const [name]=comforts[m.perk],effect=benefit(m)
   wrap.innerHTML='<div class="dishTitle"><span>'+labelText+' &nbsp; · &nbsp; '+label(s,m)+'</span><h2>'+m.name+addition(m)+'</h2><p>'+m.items.join(' &nbsp;·&nbsp; ')+'</p>'+gifts.map(g=>'<span class="gift">'+clothIcon(g.i)+' New table linen · '+g.name+'</span>').join('')+'</div>'+
     '<div class="serveChoice"><p><b>'+name+'</b> &nbsp;·&nbsp; '+effect+'</p><div>'+
     btn('eat','Taste now','tasteNow')+btn('pack','Pack for later')+btn('book',icon('book')+'<span>Recipe book</span>','','aria-label="Recipe book"')+
     btn('star',star,starred?'starred':'','aria-label="Favourite" aria-pressed="'+starred+'"')+'</div></div>'
   wrap.querySelectorAll('button').forEach(el=>el.onclick=()=>{
     const id=el.dataset.k
     if(id==='star'){toggleStar(b,key);r.sound('paper',.5);r.save();fill();return}
     r.finish(id)
   })
 }
 fill()
}
function toggleStar(b,key){
 const j=b.stars.indexOf(key)
 if(j<0)b.stars.unshift(key)
 else b.stars.splice(j,1)
}
export function recipeDesk({s,open,close,save,go,start,sound,toast,classic}){
 let tab='mix',shelf=0,filter='',selected=null,group='all',drag=null
 const modal=$('modal')
 function enter(where='mix',key){
   const b=cupboard(s)
   b.basket=b.basket.filter((n,i,a)=>produce.includes(n)&&stored(s,n)>a.slice(0,i).filter(q=>q===n).length)
   tab=where;shelf=0;filter='';group='all';selected=key||(b.pin!=null?keyFor(pages[b.pin].items):null)
   open()
   modal.className='read recipeDesk'
   paint()
 }
 function read(i,who){
   const b=cupboard(s),p=pages[i]
   if(!b.clues.includes(i)){b.clues.push(i);sound('recipePage',.6);if(b.clues.length===3)b.plateGift=i}
   if(!found(s,p))b.pin=i
   b.from??={};b.from[i]=who;save()
   enter('book',keyFor(p.items))
 }
 function eat(key){
   const m=taste(s,key)
   if(!m)return
   s.served=s.day;s.dish=m.name
   sound('kitchenTaste',.84,{form:m.form});save()
   close();toast(m.name+' · '+benefit(m)+'.')
 }
 function paint(keep=false,focus,justAdded=false){
   const b=cupboard(s),a=b.basket,pin=hintOf(b)
   const packed=Object.keys(b.packed).reverse()
   const record=ledger(s),boosts=active(s)
   const total=Object.values(b.packed).reduce((x,y)=>x+y,0)
   const written=Object.entries(b.pages).flatMap(([id,p])=>Object.keys(p.variations).map(key=>({id,key,...p.variations[key]})))
   const prev=keep?(modal.querySelector('.kScroll')?.scrollTop||0):0
   const nav=(id,t)=>btn('tab-'+id,t,tab===id?'on':'')
   let body='',aside='',choice
   if(tab==='mix'){
     const present=produce.filter(n=>stored(s,n)>0)
     const stock=present.filter(n=>shelf===0||shelf===1&&staples.includes(n)||shelf===2&&produce.indexOf(n)>=staples.length)
     const card=n=>{
       const i=produce.indexOf(n),held=a.filter(k=>k===n).length,left=stored(s,n)-held
       return btn('add-'+i,food(n)+'<strong>'+n+'</strong>'+(isFinite(left)?'<span>×'+left+'</span>':'')+
         (held?'<b>'+held+'</b>':''), 'ingredient'+(held?' picked':''), 'aria-label="Add '+n+'" '+(!left||a.length===5?'disabled':''))
     }
     body='<div class="kFilter">'+['At hand','Staples','Gathered'].map((t,i)=>btn('shelf-'+i,t,i===shelf?'on':'')).join('')+'</div>'+
       '<div class="kScroll"><div class="larder">'+stock.map(card).join('')+'</div>'+
       (!stock.length?'<p class="kEmpty">Pick something on the beech trail or harvest a garden row.'+btn('forage','Find ingredients','link')+'</p>':'')+
       '<div class="classicLine">'+btn('classic','60 classic recipes '+icon('arrow'),'link')+btn('linens',clothIcon(b.linen||0)+'Table linen','link')+btn('bread','Bake bread','link')+'</div></div>'
     const result=a.length?resolve(a):null,seen=result&&known(s,result.key)
     const need=result&&needsShelf(s,result.page)
     const matching=pin&&a.every((n,i)=>pin.items.filter(q=>q===n).length>a.slice(0,i).filter(q=>q===n).length)
     const hint=pin?'<div class="kHint"><small>'+icon('feather')+' '+(b.from?.[pin.i]||'Kitchen note')+' · '+nums(pin.i)+'</small><p>'+(noteOpen(b,pin.i)?pin.hint:whispers[pin.i])+'</p>'+btn('inspect-'+pin.i,'Read the note '+icon('arrow'),'link')+'</div>':''
     aside='<div class="basketTop"><h3>Your basket</h3><small>'+a.length+' / 5</small></div>'+
       '<div class="kBasket">'+Array.from({length:5},(_,j)=>a[j]?btn('remove-'+j,food(a[j]),'filled'+(justAdded&&j===a.length-1?' added':''),'aria-label="Remove '+a[j]+'" title="Remove '+a[j]+'"'):'<i>+</i>').join('')+'</div>'+
       '<p class="kSmall">'+(a.length?a.join(' · '):'Tap or drag in up to five ingredients.')+'</p>'+
       (a.length?'<div class="kLinks">'+btn('clear','Clear basket','link')+btn('related','Recipes with '+a[0],'link')+'</div>':'')+
       (need?'<div class="kHint"><small>'+icon('fire')+' More room needed</small><p>'+need+' to make this dish. Your basket will keep.</p></div>':!a.length||matching&&!seen&&a.length<pin.items.length?hint:seen?'<div class="kMemory">'+art(result)+'<b>'+result.name+addition(result)+'</b></div>':
         '<div class="kHint"><small>'+icon('fire')+' '+(result.page>=0?'A familiar aroma':result.pairing?'A perfect pairing':'A new combination')+'</small><p>'+(result.page>=0?'The ingredients match a mountain recipe. Lift the lid to discover its name.':comforts[result.perk][0]+' · '+benefit(result)+'.')+'</p></div>')+
       (need?btn('expand',need,'kMain'):btn('start',icon('fire')+(seen?'Cook again':s.farm?.heat===3?'Cook in the house':'Cook at the range'),'kMain',!a.length?'disabled':''))
   }else if(tab==='linen'){
     const cloth=b.linen||0
     body='<div class="kScroll"><div class="clothRack">'+record.goals.map(g=>
       btn('cloth-'+g.i,clothIcon(g.i)+'<strong>'+g.name+'</strong><span>'+(g.unlocked?(g.i===cloth?'On the table':'Set the table'):g.hint+' · '+g.n+'/'+g.total)+'</span>','linen'+(g.i===cloth?' on':''),g.unlocked?'':'disabled')).join('')+'</div></div>'
     aside='<div class="basketTop"><small>The linen drawer · '+record.goals.filter(g=>g.unlocked).length+' / 6</small></div>'+
       '<div class="clothPreview">'+clothIcon(cloth)+'</div><h3>'+linenNames[cloth]+'</h3>'+
       '<p class="hand">This cloth will be waiting when you serve your next dish.</p>'+
       '<p class="kSmall">'+quantity(record.recipes,'mountain recipe')+' · '+quantity(record.variations,'variation')+' · '+quantity(record.freestyle,'improvisation')+'</p>'+
       btn('tab-mix','Back to the kitchen','kMain')
   }else{
     const book=tab==='book'
     const entries=pages.map(p=>{
       const v=b.pages[p.i]?.variations
       const keys=[...new Set([keyFor(p.items),...Object.keys(v||{})])]
       return {page:p,keys,seen:!!v}
     })
     for(const {key,id} of written)if(isNaN(+id))entries.push({keys:[key],seen:true})
     const all=book?entries:packed.map(key=>({keys:[key],seen:true,page:pages[resolve(unpack(key)).page]}))
     const pairs=new Map()
     for(const {key,id} of written)if(isNaN(+id)){
       const pair=resolve(unpack(key)).pairing
       if(pair)pairs.set(key,pair)
     }
     const pairCount=new Set(pairs.values()).size
     const pick=all.map(e=>{
       const keep=e.keys.filter(key=>(!filter||unpack(key).includes(filter))&&
        (group==='all'||group==='stars'&&b.stars.includes(key)||group==='ready'&&roomFor(s,e.page?.i??-1)&&!missing(s,unpack(key)).length||group==='pairs'&&pairs.has(key)||group==='notes'&&b.clues.includes(e.page?.i)||group==='made'&&known(s,key)))
       return {...e,keys:keep}
     }).filter(e=>e.keys.length)
     choice=pick.find(e=>e.keys.includes(selected))||pick.find(e=>e.keys.includes(b.last))||pick[0]
     if(choice&&!choice.keys.includes(selected))selected=choice.keys[0]
     const options=produce.filter(n=>n===filter||all.some(e=>e.keys.some(k=>unpack(k).includes(n))))
     const select='<select aria-label="Filter by ingredient"><option value="">All ingredients</option>'+options.map(n=>'<option '+(n===filter?'selected':'')+'>'+n+'</option>').join('')+'</select>'
     const noteCount=quantity(b.clues.length,'note')+' of '+Object.keys(letters).length+' · '+(b.clues.length<3?'Collect three to earn the painted gentian plate.':'Painted gentian plate earned · served at every meal')
     const tabs=[['all','All'],['made','Found'],['ready','Ready'],['notes','Notes'],['pairs','Pairs'],['stars',star]]
     body=(book?'<div class="kFilter">'+tabs.map(([id,t])=>btn('group-'+id,t,group===id?'on':'',id==='stars'?'aria-label="Favourites"':'')).join('')+select+'</div>':'')+
       '<div class="kScroll">'+(group==='pairs'?'<p class="noteCount">'+pairCount+' of 12 pairings · These improvisations give two benefits.</p>':group==='notes'?'<p class="noteCount">'+noteCount+'</p>':'')+'<div class="recipeTiles">'+pick.map(e=>{
         const k=e===choice?selected:e.keys[0],m=resolve(unpack(k)),p=e.page
         const clue=!e.seen&&p&&b.clues.includes(p.i)
         return btn('select-'+k,'<span>'+(book?p?'Nº '+nums(p.i):pairs.get(k)||'Freestyle':'× '+b.packed[k])+'</span>'+
           (b.stars.includes(k)?star:'')+(e.seen?art(m):'<div class="secret">'+food(p.items[0])+'<b>?</b></div>')+
           '<strong>'+(e.seen?m.name+(!book?addition(m):''):clue?'Collected note':p.items[0]+' …')+'</strong>'+
           (book&&e.keys.length>1?'<em>'+e.keys.length+' versions</em>':''),'kTile'+(choice===e?' on':'')+(e.seen?'':' secretTile'))
       }).join('')+'</div>'+(!pick.length?'<p class="kEmpty">'+(book?'No matching recipe yet.':'Cook a meal to pack it for another walk.')+btn('tab-mix','Choose ingredients','link')+'</p>':'')+'</div>'
     if(choice){
       const m=resolve(unpack(selected)),p=choice.page,seen=choice.seen,keys=choice.keys
       const lost=missing(s,m.items),first=lost[0],src=first&&source(s,first),starred=b.stars.includes(selected)
       const detail=seen?b.pages[m.page<0?m.form:m.page].variations[selected]:null
       const order=seen?m.items:p.items,open=seen||noteOpen(b,p.i)
       const personal=seen&&m.extra.length
       const pin=p?btn('pin-'+p.i,b.pin===p.i?'Unpin note':'Pin this note','link'):''
       const keepsake=p&&b.clues.includes(p.i)?'<p class="letter"><b>'+b.from[p.i]+'</b>'+letters[p.i]+'</p>':''
       const heading=seen?label(s,m)+(detail?' · Made '+detail.count+'×':' · Base recipe'):keepsake?'Collected note · '+nums(p.i):'Kitchen note · '+nums(p.i)
       const hint=seen?benefit(m):open?p.hint:whispers[p.i]
       const detailItems=open?order:order.slice(0,1)
       const bits=detailItems.map((n,i)=>'<span class="'+(missing(s,order.slice(0,i+1)).length>missing(s,order.slice(0,i)).length?'need':'')+'">'+food(n)+n+'</span>').join('')
       const upgrade=needsShelf(s,m.page)
       const missingItem=first&&detailItems.includes(first)
       const location=missingItem?'<p class="kWarn">Missing '+first+' · '+src.text+'</p>'+(src.to?btn('find-'+src.to,src.to==='garden'?'Visit garden':'Walk to patch','kMain'):''):''
       aside='<div class="basketTop"><small>'+heading+'</small>'+
         (detail?btn('star',star,starred?'starred':'','aria-label="Favourite" aria-pressed="'+starred+'"'):'')+'</div>'+
         (b.plateGift===p?.i&&keepsake?'<small>Gift · A painted gentian plate</small>':'')+(seen?art(m):'')+'<h3>'+(seen?m.name+(personal?addition(m):''):'A recipe to try')+'</h3>'+
         '<p class="'+(seen?'kSmall':'hand')+'">'+hint+'</p>'+
         keepsake+'<div class="kRecipe">'+bits+(!open?'<span class="unknown">+ '+(order.length-1)+' more</span>':'')+'</div>'+
         (keys.length>1?'<div class="variations">'+btn('prev','‹','','aria-label="Previous version"')+'Version '+(keys.indexOf(selected)+1)+' of '+keys.length+btn('next','›','','aria-label="Next version"')+'</div>':'')+
         (!book?btn('taste','Eat one · '+b.packed[selected]+' packed','kMain')+btn('history','See recipe','link'):
           upgrade?'<p class="kWarn">'+hearthName(s)+' · Room for '+bookRoom(s)+' of 40 recipes</p>'+btn('expand',upgrade,'kMain')+pin:
           location+(!open?btn('reveal-'+p.i,'Reveal ingredients',missingItem&&src.to?'link':'kMain'):!first?btn('load','Fill basket','kMain'):'')+
           (!seen||first?pin:''))
     }else if(filter&&group==='all'){
       const i=produce.indexOf(filter)
       const pair=resolve([filter]),add=pair.perk==='pick'?'Honey':pair.perk==='beam'?'Toma':'Butter'
       aside='<h3>Try your own pairing</h3><p class="hand">Start with '+filter.toLowerCase()+' and a little '+add.toLowerCase()+'. Your first version will earn a page of its own.</p>'+
        (stored(s,filter)?btn('pair-'+i,'Try this pairing','kMain'):'<p class="kSmall">'+source(s,filter).text+'</p>')
     }else aside='<h3>Keep a recipe</h3><p class="hand">'+(group==='pairs'?'Try a wedge of toma with orchard fruit, some herbs with mushrooms or a little butter on rye.':group==='notes'?'Find a scrap at the range, on the carpenter’s bench or by the spring trough. Neighbours share recipes too.':'Mark a favourite with a star. Pack a dish to enjoy when you set out.')+'</p>'
     if(!book&&boosts)body+='<p class="kActive">'+boosts+'</p>'
   }
   modal.innerHTML='<section class="kDesk" role="dialog" aria-label="Mountain kitchen"><div class="kHead"><div><small>'+(s.farm?hearthName(s)+' · '+bookRoom(s)+' recipes':'VALLE MAIRA &nbsp; / &nbsp; '+seasons[climate(s).index])+'</small><h2>Mountain kitchen</h2></div>'+
     '<nav>'+nav('mix','Cook')+nav('book','Recipe book · '+signatures(s)+'/40')+nav('pack','Packed · '+total)+'</nav>'+
     btn('close',icon('close'),'kClose','aria-label="Leave kitchen"')+'</div>'+
     '<div class="kBody"><div class="kLeft">'+body+'</div><aside>'+aside+'</aside></div></section>'
   modal.querySelector('.kScroll').scrollTop=prev
   const sel=modal.querySelector('select')
   if(sel)sel.onchange=()=>{filter=sel.value;selected=null;paint()}
   if(selected&&tab!=='mix'&&!keep)modal.querySelector('.kTile.on')?.scrollIntoView({block:'center'})
   const desk=modal.querySelector('.kDesk')
   if(focus)desk.querySelector('[data-k="'+focus+'"]')?.focus({preventScroll:true})
   desk.onclick=e=>{
     const pick=e.target.closest('[data-k]')
     if(!pick||pick.disabled)return
     const cmd=pick.dataset.k,[action,value]=cmd.split('-')
     if(action==='linens'){tab='linen';return paint()}
     if(action==='cloth'&&record.goals[+value]?.unlocked){b.linen=+value;sound('recipePage',.56);save();return paint(true)}
     if(action==='reveal'){(b.peek??=[]).push(+value);sound('recipePage',.54);save();return paint(true)}
     if(action==='close')return close()
     if(action==='pair'){
       const n=produce[+value],m=resolve([n])
       b.basket=[n,m.perk==='pick'?'Honey':m.perk==='beam'?'Toma':'Butter']
       sound('basketIn',.8,{index:1});save();return enter('mix')
     }
     if(action==='forage')return go('trail')
     if(action==='classic')return classic()
     if(action==='bread')return go('bread')
     if(action==='expand'){
       const m=tab==='mix'?resolve(a):resolve(unpack(selected))
       if(m.page>=0)b.pin=m.page
       save();return go(/stove|range/.test(needsShelf(s,m.page))?'heat':'herbs')
     }
     if(action==='start'&&a.length)return start(resolve(a))
     if(action==='find'){if(choice?.page&&!choice.seen)b.pin=choice.page.i;save();return go(value)}
     if(action==='taste')return eat(selected)
     if(action==='add'){
       const n=produce[+value]
       if(a.length<5&&stored(s,n)>a.filter(v=>v===n).length){a.push(n);sound('basketIn',.8,{index:a.length-1})}
     }else if(action==='remove'){a.splice(+value,1);sound('paper',.4)}
     else if(action==='clear')a.length=0
     else if(action==='shelf')shelf=+value
     else if(action==='tab'){tab=value;filter='';group='all';selected=b.pin!=null?keyFor(pages[b.pin].items):null}
     else if(action==='group'){group=value;selected=null}
     else if(action==='select')selected=value
     else if(action==='related'){tab='book';group='all';filter=a[0];selected=null}
     else if(action==='history'){tab='book';group='all';filter=''}
     else if(action==='inspect'){tab='book';filter='';group='all';selected=keyFor(pages[+value].items)}
     else if(action==='pin'){if(b.pin===+value)delete b.pin;else b.pin=+value;tab='mix'}
     else if(action==='load'){
       if(choice.page&&!choice.seen)b.pin=choice.page.i
       b.basket=unpack(selected);tab='mix';shelf=0;sound('basketIn',.8,{index:b.basket.length-1})
     }else if(action==='star')toggleStar(b,selected)
     else if(action==='next'||action==='prev'){
       const keys=choice.keys
       selected=keys[(keys.indexOf(selected)+(action==='next'?1:keys.length-1))%keys.length]
     }
     if(!['add','remove','load'].includes(action))sound('paper',.46)
     save();paint(['add','remove','select','next','prev','star'].includes(action),e.detail===0?cmd:null,action==='add')
   }
   desk.querySelectorAll('.ingredient:not(:disabled)').forEach(el=>{
     el.onpointerdown=e=>{
       if(e.button||drag||e.pointerType==='touch')return
       drag={x:e.clientX,y:e.clientY,id:e.pointerId}
       el.setPointerCapture(e.pointerId)
     }
     el.onpointermove=e=>{
       if(!drag||drag.id!==e.pointerId)return
       if(!drag.icon&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return
       if(!drag.icon){drag.icon=el.firstElementChild.cloneNode(true);drag.icon.classList.add('flying');desk.append(drag.icon)}
       drag.icon.style.left=e.clientX+'px';drag.icon.style.top=e.clientY+'px'
       desk.querySelector('.kBasket').classList.add('drop')
     }
     el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
       if(!drag||drag.id!==e.pointerId)return
       const ghost=drag.icon
       drag=null
       if(ghost){
         ghost.remove()
         const area=desk.querySelector('aside').getBoundingClientRect()
         desk.querySelector('.kBasket').classList.remove('drop')
         if(e.type==='pointerup'&&e.clientX>area.left-35&&e.clientX<area.right+35&&e.clientY>area.top-36&&e.clientY<area.bottom+36)el.click()
         else {const block=e=>e.stopPropagation();el.addEventListener('click',block,{once:true});setTimeout(()=>el.removeEventListener('click',block),0)}
       }
     }
   })
 }
 return {enter,eat,read}
}
