// node tests/day.mjs          holds the list of parts of the new entry to the contract
// node tests/day.mjs walk     one part alone in the stub world: light land walk hands night
// No browser and no graphics card. First every part stands alone in the stub
// world, then the whole list does, and then the page's own world is built and
// used with nothing drawn. What a part does by itself is asked in the test of
// its owner, dayLight dayLand dayWalk dayHands dayNight, and not in here.
import fs from 'node:fs'
import {T,c,stub,site,world,makers,assemble,check,done,list,things,deed,stage,alone,drawer,go,say,listeners} from './stub/day.mjs'
const only=process.argv[2],{abs}=Math
if(only){
 if(!makers[only]){console.log('There is no part called '+only+'. There are '+Object.keys(makers).join(', '));process.exit(2)}
 check(only+' alone in the stub world',alone(only));done('It keeps to the contract')
}

// ── Who builds what ───────────────────────────────────────────────────
{
 const wrong=[],{page,...lanes}=c.lanes,every=Object.values(c.lanes),files=every.flatMap(l=>l.files),gives=every.flatMap(l=>l.gives),n=(a,x)=>a.filter(y=>y===x).length
 for(const f of c.files.N)if(n(files,f)!==1)wrong.push(`${f}.js has ${n(files,f)} owners`)
 for(const f of files)if(!c.files.N.includes(f))wrong.push(f+'.js has an owner, but no class')
 for(const k of [...Object.keys(c.shared),...new Set(gives)])if(n(gives,k)!==1)wrong.push(`game.${k} is made by ${n(gives,k)} parts`)
 if(Object.keys(makers).join()!==Object.keys(lanes).join())wrong.push('world.js calls '+Object.keys(makers)+', the contract says '+Object.keys(lanes))
 for(const [k,l] of Object.entries(lanes)){
  if(!l.files.includes(l.make))wrong.push(k+' does not own '+l.make+'.js')
  if((await import(`../src/${l.make}.js`)).make!==makers[k])wrong.push(`${k} is not the make of ${l.make}.js`)
 }
 check('every file and every member has one owner',wrong,`${files.length} files, ${gives.length} members, ${Object.keys(lanes).length} parts`)
}

// ── In the stub world ─────────────────────────────────────────────────
for(const k in makers)check(k+' alone in the stub world',alone(k))
{
 // A list that notes who is asked when.
 const wrong=[],log=[],{g,set,game}=stage(),before=things(g.scene)
 const noted=Object.entries(makers).map(([k,make])=>(...a)=>{
  log.push('make '+k);const p=make(...a)
  return {tick(dt){log.push('tick '+k);p.tick(dt)},refresh(d,n){log.push('refresh '+k);if(d.thing!=='loose-plank'||n!==g.store.plan)wrong.push(k+' hears of another deed or plan');p.refresh(d,n)},dispose(){log.push('dispose '+k);p.dispose()}}})
 const all=assemble(game,g.store.plan,noted),order=Object.keys(makers),run=w=>order.map(k=>w+' '+k),want=[...run('make'),...run('tick'),...run('refresh'),...run('dispose').reverse()]
 all.tick(1/60);g.store.deed(deed);all.refresh(g.store.deeds.at(-1),g.store.plan);all.dispose()
 if(log.join()!==want.join())wrong.push('order: '+log.join(', '))
 if(list(new Set(set))!==list(Object.values(c.lanes).slice(1).flatMap(l=>l.gives)))wrong.push('together they put on game: '+list(new Set(set)))
 if(things(g.scene)!==before)wrong.push('something is left in the scene')
 check('the whole list in the stub world, in its order',wrong,order.join(', '))
}

// ── The page's own world ──────────────────────────────────────────────
{
 // One part more than the page has, which only listens.
 const heard=[];makers.ear=(game,plan)=>({tick(){},refresh(d,p){heard.push([d.n,d.thing,p===game.store.plan&&p!==plan])},dispose(){heard.push('gone')}})
 const box=drawer(),w=world(null,{box});delete makers.ear
 const wrong=[...c.faults(w,c.shared,'game'),...c.faults(w,c.page,'the page')]
 for(const k of c.lanes.page.gives)if(w[k]==null)wrong.push('game.'+k+' is missing')
 for(const k of c.walk)if(!(k in w.walk))wrong.push('walk.'+k+' is missing');for(const k in c.walkData)if(!(k in w.walk.data))wrong.push('walk.data.'+k+' is missing')
 for(const [k,names] of Object.entries(c.more)){const o=k==='ways'?w.walk.ways:w[k];for(const n of names)if(!(n in o))wrong.push(`${k}.${n} is missing`)}
 w.resize(390,844,2);go(w,1);w.render();if(abs(w.camera.aspect-390/844)>1e-9)wrong.push('the camera has another shape than the screen')
 check('world.js gives what is shared, and what the page needs',wrong)
 // A deed is told once, and all that was done and seen is there again.
 const lost=[]
 if(w.store.deed(deed)!==true)lost.push('the store refuses the deed');if(w.store.deed({by:1,do:'fly'})===true)lost.push('the store takes a wrong deed')
 w.store.put('cup',{kind:'cup',at:[8,site.ground(8,8),8],turn:[0,0,0,1],state:'lying'})
 w.walk.place(13,-6,1.2,-.1);document.hidden=true;say('visibilitychange');document.hidden=false
 const light=w.journey.now.at,at={...w.walk.data};w.dispose();if(JSON.stringify(heard)!=='[[1,"loose-plank",true],"gone"]')lost.push('told: '+JSON.stringify(heard));if(listeners())lost.push(listeners()+' go on listening')
 if(w.scene.children.length!==1)lost.push(w.scene.children.length-1+' things are left in the scene')
 const again=world(null,{box}),d=again.walk.data
 if(['x','y','z','yaw','pitch'].some(k=>abs(d[k]-at[k])>.002))lost.push(`another place: ${d.x} ${d.y} ${d.z}`)
 if(again.journey.now.at!==light||again.store.deeds.length!==1||!again.store.thing('cup'))lost.push('the light, the deed or the cup is gone')
 again.dispose();check('what is done, laid down and seen comes back',lost)
}
{
 // The example part of the contract, on the new slope.
 const {make}=await import('./stub/part.mjs'),wrong=[],w=world(null,{box:null}),part=make(w,w.store.plan),o=w.find('Loose plank')
 if(abs(o.position.y-site.ground(1,1)-.015)>1e-9)wrong.push('the plank does not lie on the slope of site.js')
 if(!w.hands.get('loose-plank'))wrong.push('the hands do not know it')
 part.dispose();if(w.hands.get('loose-plank'))wrong.push('the plank is still there')
 w.dispose();check('the example part of the contract finds its place',wrong)
}

// ── The page ──────────────────────────────────────────────────────────
{
 const wrong=[],at=p=>new URL('../'+p,import.meta.url),read=p=>fs.readFileSync(at(p),'utf8'),main=read('src/day/main.js')
 // A public entry must work from a clean build. Never send a camp save to
 // this page or accidentally load both games.
 const title=read('public/index.html')
 if(!title.includes('id="walk" href="./journey.html"'))wrong.push('the front page does not begin in the old houses')
 if(!read('public/camp.html').includes('src="./game.js"')||title.includes('game.js'))wrong.push('the camp is not on its own page')
 if(!main.includes("import './art.js'"))wrong.push('the offline loader is missing')
 if(!read('offline.mjs').includes('The-Old-Houses.html'))wrong.push('missing offline edition')
 if(/journey\.html/.test(fs.readdirSync(at('public')).join()))wrong.push('the journey has two page sources')
 if(fs.existsSync(at('dist'))){
  for(const f of ['index.html','front.js','front.css','camp.html','game.js','journey.html','journey.js','physics.js','together.html','together.js','assets/day-ground.webp','assets/house-schist-face.webp'])if(!fs.existsSync(at('dist/'+f)))wrong.push('missing '+f)
  if(!wrong.length){
   const page=read('dist/journey.html')
   if(page!==read('src/day/journey.html')||!page.includes('src="./journey.js"')||page.includes('src="./game.js"'))wrong.push('the wrong script is on the new page')
   if(read('dist/journey.js')!==read('dist-journey/journey.js'))wrong.push('unmatched bundles')
   if(!read('dist/index.html').includes('href="./journey.html"'))wrong.push('the built title has no journey link')
  }
 }
 check('the title, old houses, camp and table are delivered together',wrong)
}
{
 // main.js itself, with a canvas that remembers and a clock that is turned by
 // hand. A browser is needed only to see it.
 const wrong=[],on={},view=document.getElementById('view');let next
 view.addEventListener=(k,f)=>on[k]=f;globalThis.requestAnimationFrame=f=>{next=f;return 1};location.search='?review'
 // Sound is asked for with the first touch, and there is none here.
 const still=new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:still,set:()=>true,apply:()=>still,construct:()=>still});globalThis.AudioContext=still;globalThis.fetch=()=>new Promise(()=>{})
 await import('../src/day/main.js')
 for(let t=0;t<80;t+=16){next(t);await 0}
 // The masons work a little in every picture until all walls stand.
 let more=0;while(!window.app.ready&&more++<400){next(64);await 0}
 const {game}=window.app,{walk,hands}=game,d=walk.data,told=[],steps=[],tick=game.tick
 if(!window.app.ready)wrong.push('the page is not ready after four hundred pictures')
 game.tick=dt=>{steps.push(dt);tick(dt)};next(80);next(90000);next(90010);if(abs(steps[1]-.05)>1e-9||abs(steps[2]-.01)>1e-9)wrong.push('steps of time: '+steps)
 const fire=(k,id,x,y,pointerType='mouse')=>on['pointer'+k]({pointerId:id,clientX:x,clientY:y,pointerType,preventDefault(){}}),turned=f=>{const a=d.yaw;f();return +(d.yaw-a).toFixed(4)}
 // Looking at the page is not a stay yet. The first press is.
 const last=()=>localStorage.getItem('casa-dalpe.last');if(last())wrong.push('a stay is written before anybody has done anything')
 // Nothing to take hold of: a mouse pulls the view, a thumb the picture.
 fire('move',1,50,0);if(turned(()=>{fire('move',1,150,0)}))wrong.push('the head turns without a button')
 for(const [type,want] of [['mouse',-.44],['touch',.5]]){const by=turned(()=>{fire('down',1,300,300,type);fire('move',1,400,300,type);fire('up',1,400,300,type);fire('move',1,900,300,type)});if(by!==want)wrong.push(`a ${type} turns the head by ${by}`)}
 if(last()!=='casa-dalpe.journey.1')wrong.push('the stay is not remembered: '+last())
 // A hand takes the first finger. A second one may turn the head meanwhile.
 Object.assign(hands,{down:e=>(told.push('down '+e.pointerId),e.clientX<100),move:e=>(told.push('move '+e.pointerId),e.clientY>800?'look':false),up:(e,lost)=>told.push('up '+e.pointerId+(lost?' lost':'')),wheel:()=>true})
 if(turned(()=>{fire('down',1,50,300);fire('move',1,90,300)}))wrong.push('the head turns while the hand holds')
 if(turned(()=>{fire('down',2,500,300);fire('move',2,600,300);fire('move',1,95,300);fire('up',2,600,300)})!==-.44)wrong.push('the second finger does not turn the head')
 if(turned(()=>{fire('move',1,95,900);fire('move',1,195,900)})!==-.44)wrong.push('the hand gives the pull back, and the head does not take it')
 fire('up',1,0,0)
 // It may also be the other way round: one finger looks, the next one takes hold.
 fire('down',1,300,300);if(turned(()=>{fire('down',2,50,300);fire('move',2,90,300)}))wrong.push('the head follows the finger that took hold');if(turned(()=>fire('move',1,400,300))!==-.44)wrong.push('the head stops when another finger takes hold')
 fire('up',1,400,300);fire('up',2,90,300)
 // Low on the screen a short press of a thumb is for the hands, full or empty,
 // and any pull for the feet. The hands do not hear of that one.
 fire('down',3,50,700,'touch');fire('move',3,55,706,'touch');fire('up',3,55,706,'touch')
 fire('down',3,50,700,'touch');fire('move',3,50,760,'touch');if(!(walk.up?.({pointerId:3})))wrong.push('with a full hand the thumb cannot walk')
 fire('down',1,50,300);fire('cancel',1,50,300)
 if(told.join()!=='down 1,move 1,down 2,move 1,move 1,down 1,down 2,move 2,up 2,down 3,up 3,down 1,up 1 lost')wrong.push('the hands hear: '+told)
 let stopped=0;on.wheel({preventDefault(){stopped++}});if(!stopped)wrong.push('the page scrolls while the hand turns something')
 for(const f of [['keydown','KeyW'],['keydown','KeyS'],['keyup','KeyS']])say(f[0],{code:f[1]});if([...walk.keys].join()!=='KeyW')wrong.push('keys: '+[...walk.keys]);say('blur');if(walk.keys.size)wrong.push('a key stays down when the window is left')
 // The arrows walk and turn, and the hand is open only over what answers it.
 say('keydown',{code:'ArrowUp'});if([...walk.keys].join()!=='KeyW')wrong.push('the arrow up is '+[...walk.keys]);say('keyup',{code:'ArrowUp'});say('keydown',{code:'ArrowDown'});if([...walk.keys].join()!=='KeyS')wrong.push('the arrow down is '+[...walk.keys]);say('blur')
 let t0=100000;for(const [a,want] of [[null,'default'],['take','grab'],['seat','grab'],['pull','grabbing'],[null,'default']]){Object.defineProperty(hands,'answer',{value:a,configurable:true});for(let i=0;i<4;i++)next(t0+=16);if(!view.style.cursor.endsWith(want))wrong.push(`over ${a} the pointer is ${view.style.cursor.slice(-9)}`)}
 innerWidth=390;innerHeight=844;say('resize');if(abs(game.camera.aspect-390/844)>1e-9)wrong.push('the picture does not follow the window')
 game.dispose();check('the page: clock, pointer, keys and window',wrong)
}
done('The list of the new entry holds')
