import {icon} from './ui.js'

// Small pen drawing for the flyleaf. Leave some bare paper between the
// ridge and the eaves, even on a narrow page.
const peaks='<path d="M1 55 24 42l6 1 17-13 7 3 28-19 5 5 9 1 7 7 18-12 9 2 14-13 13 12 5 1 12 14 7-3 7 4 16-12 8 5 12-2 21 20 7-1 34 16M51 49l20-17 11-18-4 16-5 4-2 10m30-5 16-12 13-10-5 12-7 2-6 9m3 3 18-13 11-26-3 20 6-3 3 5 11 5 15 12m33-4-5-19-5 13-9 5m20-8 9 8 7 1 12 11" />'
const pine=(x,y,h)=>'<path transform="translate('+x+' '+y+') scale('+h+')" d="M0 0l.3-30m-.6 3-3 8 3-3 4 4-4-7m0 6-5 8 5-3 5 3-5-7m0 6-7 9 7-4 7 3-7-7" />'
const trees=[[10,67,.75],[20,65,1.1],[29,66,.64],[48,60,.76],[59,58,.49],[168,62,.56],[174,62,.92],[183,61,.69],[236,68,.66],[244,69,1.1],[256,72,1.5],[270,73,.84]]
const baita='<path d="M70 56 88 38l33-4 18 15-34 4-17-15m-14 16v14l29 1 32-6V50m-32 4v15m-19-1V56h8v12m20-10v5l5-1v-6zm12-2v4l5-1v-5zm-19-20v-7h6v6m-32 15 34-4m-20-2 33-4m-27 11 35-4M180 69l20-27 17 26-17-5-14 6m14-27 12 3 18 20-13 3m-17-26v21m-3-23 23 33m-17-33-29 35"/>'
export const flyleaf='<svg aria-hidden="true" class="flyleaf" viewBox="0 0 286 83" stroke-width="1.12">'+peaks+trees.map(t=>pine(...t)).join('')+baita+'<path d="M6 71q32-8 68-5m-44 6 27-2m44 6q22-6 38-6t20-2l27 1m9 5 43-5 40 6M129 81q22-5 16-10t12-7M77 73l12-1m137 4 28-1"/></svg>'

// Each page keeps one route to each place. A row is the action itself.
// Show details only when a state change makes them useful.
const areas=[
 ['At camp','tent',['guest','cat','coffee','rest','weather','snow','solar','sketch','modelA','Aentry','Bentry']],
 ['By the fire','fire',['Afire','fire','cook','tripod','bread','bowl','share','conserve','melt']],
 ['Stone yard','tool',['bench','Bfire','slabs','salvage','pane','barrow']],
 ['Terrace','leaf',['garden','sunbed','springbed','basin','draw','pipe']],
 ['Beech trail','leaf',['meadow','pick2','kindling']]
]
const shortNames={cat:'Micio',coffee:'Brew espresso',modelA:'Cabin model',bench:'Workbench',kindling:'Split logs',slabs:'Sort schist',pane:'Clean the window',meadow:'Sow wildflowers',sketch:'Sketchbook',conserve:'Make preserves',weather:'Barometer',basin:'Washstand',Bfire:'Carve a peg',salvage:'Reclaim slates'}
export function destinations(points){
 const links=new Map(points.map(p=>[p[0],p]))
 return '<div class="itinerary">'+areas.map(([area,glyph,ids],index)=>{
   const here=ids.filter(id=>links.has(id))
   if(index===areas.length-1)for(const id of links.keys())if(!here.includes(id))here.push(id)
   if(!here.length)return ''
   const list=here.map(id=>{
     const [,name,note]=links.get(id)
     links.delete(id)
     const label=shortNames[id]||name
     const show=['garden','sunbed','springbed','draw','basin','pipe','Bfire','share','bowl','conserve'].includes(id)
     const detail=show&&note&&note!==label?'<small>'+note+'</small>':''
     return '<button data-do="go:'+id+'" title="'+[name,note].filter(Boolean).join('. ')+'"><span>'+label+'</span>'+detail+'</button>'
   }).join('')
   return '<section><h3>'+icon(glyph)+area+'</h3>'+list+'</section>'
 }).join('')+'</div>'
}

export const link=(cmd,name,glyph,key='')=>'<button data-do="'+cmd+'" class="inkLink"'+(key?' aria-keyshortcuts="'+key+'"':'')+'>'+icon(glyph)+name+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
export const toolshelf=items=>'<div class="toolshelf">'+items.join('')+'</div>'

// Pencil elevations at the bench. Each repair points at a part of the drawing.
export function elevation(h){
 const house=h==='A',ridge=house?8:18,eave=house?39:46
 return `<svg class="elevation" viewBox="0 0 220 90" aria-hidden="true">
  <path d="M4 79q22-4 49-2m-36 5 23-2m49 3q56-5 92-3l34 3m-59 1 28 1M21 73l-6-7m8 6 1-9m172 13 6-7m-3 6 13-4"/>
  ${house?pine(193,78,1.94)+pine(206,79,1.08):pine(26,78,1.73)+pine(13,80,.91)}
  <g class="wall"><path d="M39 77V${eave}L72 ${ridge}l34 ${eave-ridge}v38zm67 0h76V${eave}l-76 1"/>
   <path d="M40 72h19m-20-6h10v6m42-20 14-1m-9 0v6h-7m11 2v6h5m-7 6h17m-76-17 13 1v5H40m6-6v-4m122 19h14m-6 0v7m-65-14h10m49-11h11m-8 0v5h8M44 74l2 3m38-7h9v6"/>
  </g>
  <g class="beam"><path d="M31 ${eave+2}L72 ${ridge-2}l42 ${eave-ridge+4}M37 ${eave+1} 72 ${ridge+2}l36 ${eave-ridge-1}M72 ${ridge+3}V${eave+2}M46 ${eave-3}h54M42 ${eave+1}h62"/></g>
  <g class="roof" transform="translate(72,${ridge}) scale(1,${(eave-ridge)/30})">
   <path fill="#a5734025" d="M0-2 79-1 119 31 41 32z"/>
   <path d="M9 4h76M16 10l77-1M24 16l75-2M31 21l75-1M38 27l75-1M23 5l-6-6m10 11-5-5m12 6 6 5m-1 5 6 6M52 4l8 6m-2 6 5 4m6 0 7 7m4-23 6 5m-2 5 6 6m2 0 7 6"/>
   ${house?'<path fill="#f3e5c4" d="M43 11V-5h12v15zM41-5h16l-4-2h-9z"/>':''}
  </g>
  <path class="gutter" d="M109 ${eave+3}l80-1m-81 4 78-1m-5 0q1 5-4 6v${65-eave}q0 3 6 3"/>
  <g class="home">${house?
    '<path d="M61 76V52h21v25M58 52v-3h27v3zM65 54v20m5-18v20m6-21v20m43-22h13v14h-13zM125 54v11m26-13h15v13h-15zM158 54v10M66 28h11v7H66z"/>':
    '<path d="M52 77V51h41v26M48 52v-4h48v4zM55 53v24m35-24v24M56 54l12 14m21-14L76 68M63 77V67h20v10M117 54h47v18h-47zm2 17 17-16m-1 16 16-16m-10 0v16m8-15 14 14"/>'}
  </g>
 </svg>`
}
