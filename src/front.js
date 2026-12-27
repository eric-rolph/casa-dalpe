import {doorstep} from './stays.js'

// The front page. All ways lie in the page itself as links and work without
// this file. In here they only get their day, and the first line gets its word.
const $=id=>document.getElementById(id),first=$('walk'),more=$('others'),cards=$('stays')
const cardOf=id=>cards.querySelector('[data-stay="'+id+'"]')
const told=k=>k?.day?'Day '+k.day+(k.season?' · '+k.season:''):''
let door,fetched=''
function look(){
 door=doorstep()
 document.body.classList.remove('leaving')
 for(const s of door.all){
  const card=cardOf(s.id);card.classList.toggle('kept',!!s.kept);card.querySelector('small').textContent=told(s.kept)
 }
 first.textContent=door.say
 first.href=cardOf((door.go||door.all[0]).id).getAttribute('href')
 $('chapter').textContent=door.go?.kept?[cardOf(door.go.id).querySelector('b').textContent,told(door.go.kept)].filter(Boolean).join(' · '):''
}
// Asked for the last stay, the sheet shows only those that somebody has begun.
function open(ask){
 cards.classList.toggle('asked',ask)
 if(!cards.open)cards.showModal()
}
first.addEventListener('click',e=>{if(!door.go&&!(e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();open(true)}})
more.addEventListener('click',()=>open(false))
cards.addEventListener('click',e=>{if(e.target===cards||e.target.closest('button'))cards.close()})
// The next page takes a moment. The words go at once and the picture stays, for
// the old houses open on the same one.
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.closest('a[href]'))return
 if(cards.open)cards.close()
 document.body.classList.add('leaving')
})
addEventListener('keydown',e=>{if(e.key==='Enter'&&document.activeElement===document.body&&!e.repeat)first.click()})
// Somebody comes back with the arrow of the browser, or plays in another tab.
addEventListener('pageshow',e=>{if(e.persisted)look()})
addEventListener('storage',look)
look()
// The game behind the first line is fetched meanwhile, and nothing of it runs.
function ahead(){
 const file=!door.go||navigator.connection?.saveData?'':(door.go.id==='journey'?'journey':'game')+'.js'
 if(!file||fetched===file)return
 fetched=file
 const link=document.createElement('link');link.rel='prefetch';link.as='script';link.href='./'+file;document.head.append(link)
}
if(document.readyState==='complete')ahead();else addEventListener('load',ahead)
