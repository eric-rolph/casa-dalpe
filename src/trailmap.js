import {plots as beds} from './terraces.js'
import {orto,hearth} from './orto.js'
import {trail} from './landscape.js'
import {landmarks,station} from './waymarks.js'
import {button} from './ui.js'

// North is -Z. Use the same metre scale on both axes and the actual plant positions.
const xy=(x,z)=>[282+x*8,106+z*8].join(' ')
export function trailMap(p,s,items,spots){
 const dots=items.map((item,i)=>{
   const pos=spots.find(n=>n.id==='pick'+i).pos, active=s.mark==='pick'+i
   return `<circle cx="${282+pos.x*8}" cy="${106+pos.z*8}" r="${active?7:3.7}" fill="${s.harvest[i]===s.day?'#c2bba2':active?'#bf3d18':'#705134'}" stroke="#fff4cc"/>`
 }).join('')
 const plots=landmarks.map(([j],i)=>`<g transform="translate(${xy(...trail[j])})"><circle r="11" fill="#2d5146" stroke="#f8eece" stroke-width="2"/><text y="5" fill="#ffefc5">${i+1}</text></g>`).join('')
 const trees=[[41,195],[67,228],[36,218],[108,100],[330,317],[315,332],[332,348],[232,225],[213,211],[206,232],[177,184],[160,181],[172,165],[38,68],[60,58],[76,66],[110,355],[93,364]]
 const wood=trees.map(([x,y])=>`<use href="#fir" x="${x}" y="${y}"/>`).join('')
 const svg=`<svg class="hike" viewBox="0 0 400 396" role="img" aria-label="The trail loops south from the overlook and returns from the west. The red arrow is your position.">
  <defs><path id="fir" stroke="#596f53" d="M0 5V-21m-5 8 5-7 5 7m-12 6 7-9 7 9M-9 0l9-10L9 0"/></defs>
  <g stroke="#937c46" opacity=".21" stroke-width="1.1">${Array.from({length:32},(_,i)=>`<path transform="translate(0 ${i*15-52})" d="M0 0Q90 -48 177 15T400 8"/>`).join('')}</g>
  ${wood}
  <path stroke="#aa8d5b" stroke-width="6" opacity=".28" d="M${trail.map(v=>xy(...v)).join(' L')}"/>
  <path stroke="#86442a" stroke-width="2.1" stroke-dasharray="4 4" d="M${trail.map(v=>xy(...v)).join(' L')}"/>
  <path stroke="#836842" stroke-dasharray="2 3" d="M162 42l-5 115m106 9 70-46m-77-19 8 68"/>
  <g fill="#664324"><text x="136" y="77">1859</text><text x="217" y="110">1875</text><text x="336" y="147">Camp</text><text x="358" y="30">N</text></g>
  <g stroke="#503f2a" fill="#ae8053"><path d="M145 49V34l16-11 17 11v15z M241 119V99l17-13 17 13v20zM310 126l24-32 20 32zM355 67l3-30 5 30-5-6z"/><path fill="#f1deb1" d="M244 118l14-20 12 20zM326 126l8-21 5 21zM155 49V36h9v13z"/></g>
  ${beds.slice(1).map(o=>`<g transform="translate(${xy(...o.at)})" fill="${s.mark===o.id?'#b23220':o.id==='sunbed'?'#975328':'#316357'}" stroke="#fff2cb"><rect x="-8" y="-5" width="16" height="10" rx="2"/><path d="M-4-3V3M0-3V3M4-3V3"/></g>`).join('')}
  <g transform="translate(${xy(...orto)})" stroke="#f8eece" stroke-width="1.55">
   <circle r="11" fill="${s.mark==='garden'?'#b23220':'#49664e'}"/>
   <path d="M0 7V0Q-7 1-6-5Q0-5 0 0Q0-7 6-7Q7 0 0 1" fill="#e3c877"/>
  </g>
  <g transform="translate(${xy(...hearth)})" stroke="#f8eece" stroke-width="1.55">
   <circle r="11" fill="${s.mark==='tripod'?'#b23220':'#915332'}"/>
   <path d="M-6 6 1-7M6 6-1-7M0-5V0M-4 0H4Q3 6 0 5Q-3 6-4 0" fill="#f0ae48"/>
  </g>
  ${plots}${dots}
  <g transform="translate(${xy(p.x,p.z)}) rotate(${-p.yaw*180/Math.PI})"><path d="M0-15 9 9 0 6-9 9Z" fill="#b23220" stroke="#fff5ce" stroke-width="2"/></g>
 </svg>`
 const rows=landmarks.map((l,i)=>{
  const finds=items.map((name,k)=>station(k)!==l?'':s.harvest[k]===s.day?`<s>${name}</s>`:`<button data-do="mark:pick${k}">${name}</button>`).filter(Boolean)
  return `<div><b>${i+1} · ${l[1]}</b><div>${finds.join(' · ')||l[2]}</div></div>`
 }).join('')
 return `<p class="sub">The red arrow shows your heading. Pick a find for a compass bearing, then follow the timber signs on foot.</p><div class="routeSheet"><div>${svg}${button('mark:coffee','Camp',true)}${button('mark:bench','Bench',true)}${button('mark:garden','Garden',true)}${button('mark:sunbed','Sun bed',true)}${button('mark:springbed','Spring bed',true)}${button('survey','Garden view',true)}${button('mark:tripod','Hearth',true)}${s.mark?button('mark:','Unpin',true):''}</div><div class="gazetteer">${rows}</div></div>${button('journal:2','Pantry & recipes',true)}`
}
export function showBearing(el,spot,p){
 el.hidden=!spot||!!p.route
 if(el.hidden)return
 const a=spot.pos.x-p.x,b=spot.pos.z-p.z,d=Math.hypot(a,b)
 const bearing=Math.atan2(a,-b)+p.yaw
 el.children[0].style.transform=`rotate(${bearing}rad)`
 const text=spot.label+' · '+(d<1.8?'Here':Math.round(d)+' m')
 if(el.children[1].textContent!==text)el.children[1].textContent=text
}
