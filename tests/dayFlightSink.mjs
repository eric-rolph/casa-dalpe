// Local Node-only art sink. Keep stock, hands, furniture, floors and real
// stair fixtures. No terrain mesh, weather renderer, or physics world.
import {Group} from 'three'
import {dice} from '../src/day/dwellingCraft.js'
export * from '../src/day/dwellingCraft.js'
export const snowAt=()=>0
export const shop=()=>({dispose(){}})
export function batch(seed){
 let n=0
 const piece=()=>{n++}
 return {r:dice(seed),wood:piece,rod:piece,box:piece,pane:piece,stone:piece,loop:piece,quad:piece,
  within:(p,f)=>f(),show(root){if(n)root.add(new Group());return root}}
}
