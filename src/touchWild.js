import {brook} from './brook.js'
import {weather,rockMap} from './wildModels.js'
import {landmarks} from './waymarks.js'
import {trail,gatheringSites,path,ground,stand} from './landscape.js'
import {underfoot} from './touchGround.js'
import {trailside} from './touchTrail.js'
import {boughs} from './touchBoughs.js'
import {forage} from './touchForage.js'
import {waterside} from './touchBrook.js'
import {neighbours} from './touchAnimals.js'

// Trail, stones, leaves, fruit, snow and the animals that notice.
// Each part below keeps to its own ground and reaches the others through `wild`.
export function* woodland({game,state:s,save,sound,walk,hands,world,carve,lift}){
 const {scene}=game;rockMap.value=scene.getObjectByName('Lichened gneiss').material.map
 const water=brook({scene}),wild={game,s,save,sound,walk,hands,world,scene,water,carve,lift,pathAt:path,mem:()=>s.wild??={}}
 game.brook=water;hands.walk=walk;hands.wild=wild
 const posts=landmarks.map(([j])=>trail[j])
 // The trees a hand can reach. Old coppice stools lean and split, so their
 // real skin is measured at chest height from the drawn wood.
 wild.trees=stand.filter(t=>t.x>-30&&t.x<9&&t.z>-12&&t.z<36&&path(t.x,t.z)<(t.kind==='beech'?3.4:6.7)).map(t=>({...t,x0:t.x,z0:t.z,y:ground(t.x,t.z),conifer:t.kind!=='beech'})).sort((a,b)=>path(a.x,a.z)-path(b.x,b.z))
 {const p=scene.getObjectByName('Larches · Beech · Split rails').geometry.attributes.position.array,stools=wild.trees.filter(t=>t.stools).map(t=>({t,x:0,z:0,n:0,list:[]}))
  for(let i=0;i<p.length;i+=3)for(const o of stools){const dx=p[i]-o.t.x0,dz=p[i+2]-o.t.z0,h=p[i+1]-o.t.y;if(dx>.8||dx<-.8||dz>.8||dz<-.8||h<.75||h>1.9)continue;o.x+=p[i];o.z+=p[i+2];o.n++;o.list.push(p[i],p[i+2])}
  for(const o of stools)if(o.n>8){const t=o.t;t.x=o.x/o.n;t.z=o.z/o.n;const far=[];for(let i=0;i<o.list.length;i+=2)far.push(Math.hypot(o.list[i]-t.x,o.list[i+1]-t.z));t.r=far.reduce((a,b)=>a+b)/o.n;t.skin=far.sort((a,b)=>a-b)[Math.floor(o.n*.8)]}}
 // Kept clear for things that need room of their own.
 wild.crowds=(x,z,r)=>gatheringSites.some(([a,b])=>Math.hypot(a-x,b-z)<r+.42)||posts.some(([a,b])=>Math.hypot(a-x,b-z)<r+1.25)||wild.trees.some(t=>Math.hypot(t.x-x,t.z-z)<r+.36)
 wild.snowy=hit=>hit.normal.y>.55&&hit.surface!=='water'&&!world.inside(hit.point)&&world.exposed(hit.point)
 // Snow lies on what nobody has touched today, and falls off in the hand.
 const cold=[];let glance=0
 wild.rime=(t,mesh,plain,white)=>{const was=t.taken;cold.push({t,mesh,plain,white});t.taken=(...a)=>{was?.(...a);if(mesh.material===white){mesh.material=plain;world.emit('snow',{at:t.root.position,n:7,speed:.4,spread:.9,size:.9})}t.bareOn=s.day}}
 world.rules.push((dt,t)=>{
  const sky=world.sky();weather.wet.value+=((sky.rain?1:0)-weather.wet.value)*Math.min(1,dt*.7);weather.snow.value=sky.snow
  if((glance-=dt)<0){glance=.6;for(const o of cold){const on=sky.snow>.38&&o.t.bareOn!==s.day&&!world.inside(o.t.root.position),m=on?o.white:o.plain;if(o.mesh.material!==m)o.mesh.material=m}}
  water.sync(sky);water.tick(dt,t,sky)
  const w=walk.data;water.reflect(dt,sky,!w.location&&Math.hypot(w.x-water.pool.x,w.z-water.pool.z)<17,game.renderer)
 })
 for(const part of [underfoot,trailside,boughs,forage,waterside,neighbours]){part(wild);yield}
}
