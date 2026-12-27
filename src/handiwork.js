import * as T from 'three'
import {reach} from './reach.js'
import {elements} from './elements.js'
import {feel} from './feel.js'
import {adopt,carve,lift} from './carve.js'
import {sward} from './sward.js'
import {settled} from './settled.js'
import {vesselsAndLight} from './touchBasics.js'
import {openings} from './touchOpenings.js'
import {rooms} from './touchRooms.js'
import {camp} from './touchCamp.js'
import {yard} from './touchYard.js'
import {woodland} from './touchWild.js'
import {northside} from './northside.js'
import {arrival} from './touchArrival.js'
import {grasp} from './grasp.js'
import {$} from './ui.js'

// Everything on the hillside that can be picked up, pushed, lit or filled.
// Each part of the place registers its own things below. The first few change
// what the valley shows from afar. The others are made behind the title.
const front=[sward,settled,vesselsAndLight,openings],behind=[rooms,camp,yard,woodland,northside,arrival,grasp]
export function handiwork(kit){
 const {game,state,save,sound,walk}=kit
 const hands=reach({game,state,save,sound,walk})
 const world=elements({game,state,hands})
 hands.elements=world
 const place={...kit,hands,world,adopt,carve,lift:(box,o)=>lift(game.scene,new T.Box3(new T.Vector3(...box.slice(0,3)),new T.Vector3(...box.slice(3))),o)}
 for(const part of front)part(place)
 let day=state.day,sense
 // One piece with every call, always in the same order.
 hands.making=function*(){
  for(const part of behind){const steps=part(place);if(steps?.next)yield* steps;yield}
  sense=feel(hands,{view:$('view'),hud:$('hud')})
 }
 hands.frame=(dt,t,on,view={})=>{
  world.lend(!view.work);hands.task=view.task||null
  hands.tick(dt,t,on,{busy:view.busy,hide:view.work||view.title||view.away,work:view.task})
  sense.tick(dt,view.near)
  if(day!==state.day){const from=day;day=state.day;for(const o of hands.things)o.dawn?.(day-from,state);hands.sward?.dawn(day-from)}
 }
 Object.defineProperty(hands,'sign',{get:()=>sense?.sign})
 return hands
}
