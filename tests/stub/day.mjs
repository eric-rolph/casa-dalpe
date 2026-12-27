// What the tests of the new entry share: its files with the stand-ins, a page
// that remembers who listens to it, and a stage in the stub world for one
// part. Import this first and nothing from src/ before it.
import * as c from '../../src/contract.js'
import {swap} from './swap.mjs'
swap({day:true})
const heard=new Map()
for(const o of [document,globalThis]){o.addEventListener=(k,f)=>{heard.set(k,(heard.get(k)||new Set()).add(f))};o.removeEventListener=(k,f)=>heard.get(k)?.delete(f)}
export const say=(k,e={})=>{for(const f of heard.get(k)||[])f(e)},listeners=()=>[...heard.values()].reduce((n,s)=>n+s.size,0)

export const T=await import('./blind.mjs'),stub=await import('./world.mjs'),site=await import('../../src/site.js'),{found}=await import('../../src/foundState.js')
const {daily}=await import('../../src/day/daily.js'),{openStore}=await import('../../src/store.js')
const {startJourney}=await import('../../src/journey.js')
export const {world,makers,assemble}=await import('../../src/day/world.js')
export {c}
const t0=performance.now(),bad=[]
export function check(what,wrong,more=''){
 console.log((wrong.length?'FAILS ':'ok    ')+what+(more&&'  '+more));for(const w of wrong){console.log('        '+w);bad.push(w)}
}
export function done(what){
 console.log(`\n${bad.length?bad.length+' things are wrong':what}, ${((performance.now()-t0)/1000).toFixed(1)} s`);process.exit(bad.length?1:0)
}
export const list=v=>[...v].sort().join(' '),things=s=>{let n=0;s.traverse(()=>n++);return n}
// A deed that changes no house.
export const deed={by:1,do:'put',thing:'loose-plank',at:[1,1],rule:1}
// The stub's game, with a note of every member that somebody sets.
export function stage(){
 const g=stub.world(null),set=[],targets=new Map()
 // The house can be altered by its first part. Always pass the live plan to
 // the next one, including its rooms, load-bearing joints and fittings.
 g.store=openStore({box:null});g.daily=daily(g.store);g.journey=startJourney()
 const target=(id,root,opts)=>{const t={...opts,id,root};targets.set(id,t);return t}
 g.hands={shadow(){},get:k=>targets.get(k),press:target,hinge:target,remove:k=>targets.delete(k),on:()=>()=>{},things:[]}
 g.world={emit(){}}
 return {g,set,game:c.guard(new Proxy(g,{set(o,k,v){set.push(k);o[k]=v;return true}}))}
}
// Everything a part has to keep to when nobody else is there.
export function alone(k,make=makers[k],gives=c.lanes[k].gives){
 const wrong=[],{g,set,game}=stage(),before=things(g.scene),ears=listeners()
 try{
  const part=make(game,g.store.plan);wrong.push(...c.partFaults(part))
  if(list(new Set(set))!==list(gives))wrong.push(`puts on game: ${list(new Set(set))||'nothing'}. The contract says: ${list(gives)||'nothing'}`)
  for(const n of gives)wrong.push(...c.faults(g[n],c.shared[n]||c.game[n][0],'game.'+n))
  for(let i=0;i<120;i++)part.tick(1/60)
  if(g.store.deed(deed)!==true)wrong.push('the stub refuses the deed')
  part.refresh(g.store.deeds.at(-1),g.store.plan);part.tick(1/60);part.dispose()
  if(things(g.scene)!==before)wrong.push(`leaves ${things(g.scene)-before} things in the scene`)
  if(listeners()!==ears)wrong.push('goes on listening to the page')
 }catch(e){wrong.push(e.stack.split('\n').slice(0,3).join(' '))}
 return wrong
}
// A drawer for a save, and a while in the page's own world.
export const drawer=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
// Every door open and square to its wall, also where the hands hold it by its
// pin. Pushed farther, the one of the small cabin shuts off a corner.
export function openDoors(w){
 w.tick(0)
 w.scene.traverse(o=>{
  const h=o.userData.hinge;if(!h)return
  const a=Math.max(h.min,-Math.PI/2)||Math.min(h.max,Math.PI/2),t=w.hands?.get?.('hinge '+h.id);if(t){t.value=a;t.v=0;t.pose(a)}else o.rotation.y=a
 })
}
// Everything the light waits for has happened.
export const onward=w=>{for(const k of ['gold','evening','blue'])w.journey.wait(k,()=>true)}
export const go=(w,s,step=1/60)=>{for(let i=0,n=Math.round(s/step);i<n;i++)w.tick(step)}
