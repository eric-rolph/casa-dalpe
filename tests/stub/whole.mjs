// The game as it runs today, built in Node in the order of main.js, without a
// picture and without a page. About ten seconds. It shows whether the running
// code keeps the contract, and lets a test ask the real hillside for numbers.
//   node tests/stub/whole.mjs          prints what it found as JSON
//   node tests/stub/whole.mjs ruins    the same with an empty site
import {swap} from './swap.mjs'
import {pathToFileURL} from 'node:url'

export async function whole({ruins=false,physics=false}={}){
 swap()
 const src=f=>import('../../src/'+f+'.js'),T=await import('./blind.mjs')
 // Who asks for which name, and is it there.
 const asked=new Map(),find=T.Object3D.prototype.getObjectByName
 let deep=0
 T.Object3D.prototype.getObjectByName=function(name){
  if(deep)return find.call(this,name)
  deep++;const got=find.call(this,name);deep--
  const who=new Error().stack.split('\n').map(l=>l.match(/\/src\/([\w-]+)\.js/)?.[1]).find(Boolean)
  const row=asked.get(name)||{by:new Set(),found:false};row.by.add(who);row.found||=!!got;asked.set(name,row)
  return got
 }
 if(physics){await src('physicsEntry');await globalThis.CASA_PHYSICS}
 const state=(await src('life')).fresh(),none=()=>{}
 if(ruins)state.farm=(await src('settlement')).newFarm()
 const touched=new Set(),real=(await src('world')).world({},state)
 const game=new Proxy(real,{get(o,k){if(typeof k==='string')touched.add(k);return o[k]},set(o,k,v){touched.add(k);o[k]=v;return true}})
 const run=async(file,name,...a)=>(await src(file))[name](...a)
 await run('recipeNotes','recipeNotes',game,state)
 state.rainJar??=1
 game.solar=await run('solarGlass','solarGlass',game,state,none,none)
 game.cask=await run('rainbutt','rainbutt',game,state)
 game.block(...game.cask.bounds,null,game.cask.root)
 game.spots.push({id:'draw',pos:new T.Vector3(...game.cask.position)},{id:'meadow',pos:new T.Vector3(8.1,.4,8.42)})
 game.blooms=await run('meadow','meadow',game,state)
 for(const [k,f] of [['deer','roe'],['birds','songbirds'],['insects','insects']])game[k]=await run(f,f,game,state)
 game.picnic=await run('table','picnic',game,state)
 game.shelter=await run('canopy','tarps',game,state)
 if(ruins){
  await run('arrivalView','addSites',game,state)
  game.arrival=await run('arrivalArt','arrivalArt',game,state);game.botany=await run('herbRail','herbRail',game,state)
 }
 const steps=await run('walk','walker',game),feet=new Set()
 // The parts see the feet through a glass that remembers what they looked at.
 const walk=new Proxy(steps,{get:(o,k)=>k==='data'?new Proxy(o.data,{get(d,n){if(typeof n==='string')feet.add(n);return d[n]}}):o[k]})
 await run('espresso','espressoWalk',game,state,none,none);await run('keepsake','installArt',game)
 const hands=await run('handiwork','handiwork',{game,state,save:none,sound:none,walk,toast:none,visitor:()=>-1,busy:()=>false})
 for(const _ of hands.making()){}
 T.Object3D.prototype.getObjectByName=find
 let time=0
 const frames=async n=>{for(let i=0;i<n;i++){hands.frame(1/60,time+=1/60,true,{});if(i%30===0)await new Promise(setImmediate)}}
 return {T,state,game:real,walk,hands,asked,touched,feet,frames}
}

async function report(ruins){
 const {game,walk,hands,asked,touched,feet,frames}=await whole({ruins,physics:true}),c=await import('../../src/contract.js'),{materials}=await import('../../src/reach.js')
 // Two seconds on the grass, so that whatever is only asked for later is seen.
 hands.sync();await frames(120)
 const absent=(o,list)=>list.filter(k=>!(k in o)),count={solid:{},surface:{}},guessed={}
 let meshes=0
 game.scene.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position||o.isSkinnedMesh)return
  meshes++
  const s=c.solidOf(o),put=(t,k)=>t[k]=(t[k]||0)+1
  put(count.solid,(s.is?'solid ':'not solid ')+s.by)
  if(!s.is)return
  const f=c.surfaceOf(o);put(count.surface,f.by+' '+f.is)
  if(f.by==='look')put(guessed,o.name||'(no name)')
 })
 // The rule in the contract has to give the same answer as bodies.js itself.
 const filed=new Map((hands.physics?.sources||[]).map(q=>[q.mesh,q.kind])),differs=[]
 for(const [o,kind] of filed){
  const s=c.solidOf(o),f=c.surfaceOf(o)
  if(!s.is||f.is!==kind)differs.push(`${o.name||o.parent?.name||'(no name)'}: ${kind} there, ${s.is?f.is:'not solid'} here`)
 }
 const loose=hands.things.filter(t=>t.kind==='loose')
 console.log(JSON.stringify({
  game:c.gameFaults(game),
  extra:[...touched].filter(k=>!(k in c.game)),
  hands:absent(hands,c.hands),world:absent(hands.elements,c.world),walk:absent(walk,c.walk),data:absent(walk.data,c.walkDataToday),feet:[...feet].filter(k=>!(k in c.walkData)),
  names:[...asked].map(([name,{by,found}])=>({name,found,by:[...by],kept:[...by].filter(f=>c.kept(f))})),
  meshes,count,guessed,filed:filed.size,differs,things:hands.things.length,loose:loose.length,wrong:loose.filter(t=>c.looseFaults(t,materials).length).map(t=>t.id),
  lights:(()=>{let n=0;game.scene.traverse(o=>n+=!!o.isPointLight);return n})()
 }))
 process.exit(0)
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)await report(process.argv[2]==='ruins')
