import {gardenName,patch,ripe} from './seedling.js'

// Old saves keep the original row in place. New rows own their soil,
// shelves, tray and current crop while the calendar and larder are shared.
export const plots=[
 {id:'garden',name:'Kitchen garden',at:[-7.42,9.54],tray:0},
 {id:'sunbed',name:'Sun bed',at:[-13.91,9.3],tray:2,benefit:'Warm stones · one night to ripen'},
 {id:'springbed',name:'Spring bed',at:[-16.43,8.95],tray:1,benefit:'A copper pipe waters every row'}
]
export const byId=Object.fromEntries(plots.map(x=>[x.id,x]))
export function rowState(s,id){
 if(id==='garden')return s
 const rows=s.beds??={}
 return rows[id]??={tray:byId[id].tray,stage:0}
}
export function readBed(s,id){
 const slot=rowState(s,id)
 return s===slot?s:{...slot,day:s.day}
}
export function describeBed(s,id){
 const row=readBed(s,id)
 if(id!=='garden'&&!row.built)return row.stage?'Continue building · '+row.stage+' / 5':id==='sunbed'?'Build a warm bed with slate':'Build a self-watering bed'
 if(id!=='garden'&&!row.patch?.prepared)return byId[id].benefit
 return gardenName(row)
}
export const reportBeds=s=>Object.fromEntries(plots.map(({id})=>{
 const slot=readBed(s,id)
 return [id,{...patch(slot),ripe:ripe(slot),built:id==='garden'||!!slot.built,stage:slot.stage,tray:slot.tray,lastBasket:slot.lastBasket,spent:slot.usedBasket}]
}))
export function takeFromCrate(s,i){
 const order=[...new Set([s.recentRow||'garden',...plots.map(p=>p.id)])]
 for(const id of order){
  const row=rowState(s,id)
  if(row.patch?.credited?.includes(i)&&!row.patch.spent?.includes(i)){
    ;(row.patch.spent??=[]).push(i);return
  }
  if(!row.patch?.prepared&&row.lastBasket?.includes(i)&&!row.usedBasket?.includes(i)){
    ;(row.usedBasket??=[]).push(i);return
  }
 }
}
