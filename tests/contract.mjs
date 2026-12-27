// node tests/contract.mjs          holds the code against src/contract.js
// node tests/contract.mjs who X    which files use the member, name or file X
// Needs Node 22.15 or later. No browser and no graphics card. The last part builds the running game
// twice in processes of its own, with nothing drawn.
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import * as c from '../src/contract.js'
import {read,members,aliases} from './stub/read.mjs'
import {swap} from './stub/swap.mjs'

const src=new URL('../src/',import.meta.url),t0=performance.now()
const all=await read(src),files=Object.keys(all),kept=files.filter(c.kept)
const words=s=>s.split(' '),list=v=>[...v].sort().join(' '),bad=[],notes=[]
const line=(ok,what,more='')=>console.log((ok?'ok    ':'FAILS ')+what+(more?'  '+more:''))
// One line for each subject, and below it whatever broke the promise.
function check(what,wrong,more){
 line(!wrong.length,what,more)
 for(const w of wrong){console.log('        '+w);bad.push(w)}
}
// Files where the word means something else: the drawn hands in the corner of
// the screen, the world of the physics, and walk.data under a shorter name.
const other={game:[],hands:['reach','feel'],world:['bodies','reach','grasp','elements'],walk:['espresso']}
const uses=(f,what)=>{
 if(other[what]?.includes(f))return new Set()
 const m=members(all[f].text,what,{own:what==='world'});return new Set([...m.read,...m.written,...what==='game'?aliases(all[f].text,what):[]])
}

// walk.data.x, and w.x after const w=walk.data.
const position=t=>aliases(t,'walk.data')

if(process.argv[2]==='who'){
 const x=process.argv.slice(3).join(' ')
 for(const what of ['game','props','hands','world','walk','walk.data']){
  const who=files.filter(f=>what==='walk.data'?x in c.walkData&&position(all[f].text).has(x):uses(f,what).has(x))
  if(who.length)console.log(what+'.'+x+': '+who.map(f=>c.classOf(f)+':'+f).join(' '))
 }
 const named=files.filter(f=>all[f].names.has(x));if(named.length)console.log('name "'+x+'": '+named.join(' '))
 for(const f of files)if(all[f].takes[x])console.log(f+' takes '+all[f].takes[x].join(', ')+' from '+x)
 process.exit(0)
}

// ── What is written in the files ──────────────────────────────────────
console.log('Files')
{
 const twice=Object.values(c.files).flat().filter((f,i,a)=>a.indexOf(f)!==i)
 check('every file has one class',[...files.filter(f=>!c.classOf(f)).map(f=>f+'.js is in no class. Enter it in contract.js'),...twice.map(f=>f+' has two classes'),
  ...Object.entries(c.files).filter(([k])=>k!=='N').flatMap(([,v])=>v).filter(f=>!all[f]).map(f=>f+' has a class, but there is no such file')],Object.entries(c.files).map(([k,v])=>k+' '+v.length).join(', '))
 const wrong=[],seen=new Set()
 for(const f of kept)for(const [from,names] of Object.entries(all[f].takes)){
  const a=c.classOf(f),b=c.classOf(from)
  if(a===b||a==='B'&&b==='A'||b==='N')continue
  if(b==='D'&&!names.length)wrong.push(`${f}.js (${a}) loads ${from}.js, which stays behind`)
  for(const n of names){
   seen.add(from+'.'+n+'.'+f)
   if(!c.needed(from,n).includes(f))wrong.push(`${f}.js (${a}) takes ${n} from ${from}.js (${b}), which is not in needs`)
  }
 }
 const spare=Object.entries(c.needs).flatMap(([from,o])=>Object.keys(o).flatMap(n=>c.needed(from,n).filter(f=>!seen.has(from+'.'+n+'.'+f)).map(f=>from+'.'+n+' for '+f)))
 if(spare.length)notes.push('in needs, but no longer used: '+spare.join(', '))
 const across=k=>new Set([...seen].map(s=>s.split('.')).filter(([from,,f])=>k(c.classOf(f),c.classOf(from))).map(s=>s[2])).size
 check('imports between the classes',wrong,`${across((a,b)=>a==='A'&&b==='B')} files A from B, ${across((a,b)=>a==='A'&&'CD'.includes(b))} A from C or D, ${across((a,b)=>a==='B'&&b==='C')} B from C, ${across((a,b)=>a==='B'&&b==='D')} B from D`)
 const gone=Object.entries(c.needs).flatMap(([from,o])=>Object.keys(o).filter(n=>all[from]&&!all[from].gives.has(n)).map(n=>from+'.js does not export '+n))
 check('they are exported',gone)
}

console.log('\nMembers')
{
 const table={game:Object.keys(c.game).concat(Object.keys(c.shared)),props:Object.keys(c.props),hands:c.hands,world:c.world,walk:c.walk}
 for(const [what,listed] of Object.entries(table)){
  const wrong=[],used=new Set()
  for(const f of kept)for(const k of uses(f,what)){
   used.add(k)
   if(!listed.includes(k)&&!((what+'.'+k) in c.silent))wrong.push(`${f}.js uses ${what}.${k}`)
  }
  const old=(what==='game'?Object.keys(c.game):listed).filter(k=>!used.has(k))
  if(old.length)notes.push(`${what}: listed, but used by no kept file: ${old.join(' ')}`)
  // Who reads it stands beside each member. Reading one more is no fault, but the list should say so.
  if(what==='game')for(const [k,[,maker,by]] of Object.entries(c.game)){
   const who=kept.filter(f=>uses(f,'game').has(k)&&!maker.split(' ').includes(f)),many=by.match(/^(\w+) and (\d+) others$/)
   if(by==='see props')continue
   if(many?who.length!==1+ +many[2]:who.some(f=>!words(by).includes(f)))notes.push(`game.${k} is read by ${who.length} files: ${who.length<20?who.join(' '):'count them again'}`)
  }
  check(what+' in the kept files',wrong,used.size+' members')
 }
 const wrong=[]
 for(const f of kept)for(const k of position(all[f].text))if(!(k in c.walkData))wrong.push(f+'.js uses walk.data.'+k)
 check('walk.data',wrong)
}

console.log('\nNames, solid, shadows, shaders')
{
 const wrong=[]
 for(const f of kept){
  for(const n of all[f].names)if(!c.names[n]&&!c.ownNames[f]?.includes(n))wrong.push(`${f}.js looks for "${n}"`)
  for(const n of all[f].built)if(!c.builtNames[f]?.includes(n))wrong.push(`${f}.js puts a name together: ${n}`)
  if(all[f].tests.size&&!c.nameTests[f])wrong.push(`${f}.js tries a pattern on names: ${list(all[f].tests)}`)
 }
 check('scene names',wrong,Object.keys(c.names).length+' listed')
 // houses.js puts its names together out of a word and the letter of a cabin.
 const writes=(f,n)=>all[f]?.text.includes(JSON.stringify(n))||f==='houses'&&all[f].text.includes(JSON.stringify(n.slice(0,-1)))||n==='A/larch'
 check('each name is given where the list says',Object.entries(c.names).filter(([n,[maker]])=>maker&&!writes(maker,n)).map(([n,[maker]])=>`"${n}" is not in ${maker}.js`))
 // The two expressions live in bodies.js until every maker has spoken.
 const has=re=>all.bodies.text.includes(String(re))
 check('the rule by name is the one of bodies.js',[c.airy,...c.stuff.map(s=>s[0])].filter(re=>!has(re)).map(re=>'not in bodies.js any more: '+re.source.slice(0,60)))
 // The new files have a slope and a light of their own and do not count here.
 const old=files.filter(f=>c.classOf(f)!=='N'),sum=key=>old.reduce((n,f)=>n+all[f][key],0)
 const more=(key,known)=>[...old.filter(f=>all[f][key]&&!known.includes(f)).map(f=>f+'.js is not in the list'),...sum(key)>c.most[key]?[sum(key)+' places, and the contract allows '+c.most[key]]:[]]
 check('files that patch a material',more('patches',c.patches),old.filter(f=>all[f].patches).length+' files, '+sum('patches')+' places')
 check('files that redraw the shadows',more('redraws',c.redraws),old.filter(f=>all[f].redraws).length+' files, '+sum('redraws')+' places')
 const asks=kept.filter(f=>all[f].asks.blocked.some(a=>a.length<4&&!a.some(x=>x.startsWith('...'))))
 check('files that ask blocked without a height',asks.filter(f=>!c.shortBlocked.includes(f)).map(f=>f+'.js is not in the list'),asks.length+' files')
 const n=(k,of=old)=>of.reduce((n,f)=>n+all[f].asks[k].length,0)
 line(true,`ground is asked ${n('ground')} times in ${old.filter(f=>all[f].asks.ground.length).length} files (${['A','B','C','D'].map(k=>k+' '+n('ground',c.files[k].filter(f=>all[f]))).join(', ')}), blocked ${n('blocked')} times in ${old.filter(f=>all[f].asks.blocked.length).length}`)
}

// The deed that the example part listens for.
const example={by:1,do:'put',thing:'loose-plank',at:[1,1],rule:1}
// Files written against the contract keep the stricter half of it.
{
 const wrong=[],fresh=files.filter(f=>c.classOf(f)==='N'&&f!=='contract'),missing=c.files.N.filter(f=>!all[f])
 if(missing.length)notes.push('new files that are not there yet: '+missing.join(' '))
 for(const f of fresh)for(const n of c.gives[f]||[])if(!all[f].gives.has(n))wrong.push(`${f}.js does not export ${n}`)
 for(const f of fresh){
  const a=all[f],game=[...uses(f,'game')].filter(k=>!(k in c.game)&&!(k in c.shared)&&!(f.startsWith('works/')&&k in c.bench)&&!(f==='day/main'&&k in c.page))
  for(const k of game)wrong.push(`${f}.js uses game.${k}`)
  for(const [from,names] of Object.entries(a.takes)){
   if(c.classOf(from)==='D')wrong.push(`${f}.js takes something from ${from}.js, which stays behind`)
   // On the new page this is the file in day/, if there is one.
   const own=all['day/'+from]
   if(c.classOf(from)==='C'&&!own)wrong.push(`${f}.js takes something from ${from}.js, which belongs to the old game`)
   if(own&&f!=='day/'+from)for(const n of names)if(!own.gives.has(n))wrong.push(`${f}.js takes ${n} from ${from}.js, and day/${from}.js does not give it`)
  }
  // One file draws the shadows and dresses the materials. All others ask it.
  for(const [key,member] of [['redraws','shadow'],['patches','dress']])if(a[key]&&!Object.values(c.lanes).some(l=>l.gives.includes(member)&&l.files.includes(f)))wrong.push(`${f}.js ${key==='redraws'?'draws the shadows again by itself. shadow.ask':'changes a material by itself. game.dress'} does that`)
  if(/getObjectByName|getObjectsByProperty/.test(a.text))wrong.push(`${f}.js searches the scene. game.find(name) does that`)
  if(a.asks.blocked.some(x=>x.length<4&&!x.some(y=>y.startsWith('...'))))wrong.push(`${f}.js asks blocked without a height`)
 }
 // The ones that need no picture are asked, not only read.
 const take=f=>all[f]?import(new URL('../src/'+f+'.js',import.meta.url)):null
 const [site,plans,places,store,journey]=await Promise.all(['site','plans','places','store','journey'].map(take))
 if(plans){
  wrong.push(...c.planFaults(plans.apply(plans.found,[])))
  if(list(plans.kinds)!==list(c.deedKinds))wrong.push('plans.js and the contract know different deeds')
  // A yes is true and nothing else, a no is a word.
  if(plans.may(plans.found,example)!==true)wrong.push('may refuses the deed of the example part: '+plans.may(plans.found,example))
  if(!c.is.text(plans.may(plans.found,{by:1,do:'fly'})))wrong.push('may gives no reason')
 }
 if(site){
  const {x:[x0,x1],z:[z0,z1]}=site.limits||{x:[-34,14],z:[-14,38]},heard=new Set(),buried=new Map()
  for(let x=x0;x<=x1;x+=.25)for(let z=z0;z<=z1;z+=.25)for(const y of [-2.5,0,2.5]){
   heard.add(site.standing(x,y,z).surface)
   // Asked from far below, standing answers with the lowest thing there is.
   if(!y){const low=site.standing(x,-99,z),d=site.earth(x,z)-low.y;if(d>1e-6&&d>(buried.get(low.id)?.d||0))buried.set(low.id,{d,x,z})}
  }
  for(const [id,{d,x,z}] of buried)wrong.push(`earth lies ${d.toFixed(2)} m above ${id} at ${x} ${z}`)
  for(const s of heard)if(!c.surfaces.includes(s)&&!c.heardAs[s])wrong.push('standing gives '+s+', and nobody knows how that sounds')
 }
 if(places?.spots)for(const id in places.spots)wrong.push(...c.faults(places.place(id),c.place,'the place '+id))
 if(store){
  // What a hand writes down has to come back in the form of a thing.
  const s=store.openStore({box:null});wrong.push(...c.faults(s,c.shared.store,'the store'))
  if(s.put&&s.thing)for(const state of c.holds){
   const t=s.put('cup',{kind:'cup',at:[1,.4,.2],turn:[0,0,0,1],state,held:state==='held'?1:null,by:'peg'})
   wrong.push(...c.thingFaults(t));if(t?.state!==state)wrong.push(`the store keeps a ${state} thing as ${t?.state}`)
  }
  if(s.deed&&s.deed({...example})!==true)wrong.push('the store refuses the deed of the example part')
 }
 if(journey){const j=journey.startJourney();wrong.push(...c.faults(j,c.shared.journey,'the journey'),...c.faults(j.now,{day:'number',month:'number',hour:'number'},'journey.now'))}
 check('new files',wrong.slice(0,20),fresh.length+' of them')
 check('knock.js has a sound for every surface',[...c.surfaces,...Object.values(c.heardAs)].filter(s=>!new RegExp(`\\b${s}: \\{`).test(all.knock.text)))
}

// ── The test has to be able to fail ───────────────────────────────────
{
 const {members:m}=await import('./stub/read.mjs')
 const text='export function x({game,hands}) {\n  const { scene, nonsense } = game;\n  r.game.other?.();\n  game.third = 1;\n}\n'
 const got=m(text,'game'),seen=[...got.read,...got.written].filter(k=>!(k in c.game))
 check('a member that is not listed is seen',list(seen)==='nonsense other third'?[]:['found only: '+list(seen)])
}

// ── Loading against the stub world ────────────────────────────────────
console.log('\nLoading against the stub world')
swap({stub:true})
const w=await import('./stub/world.mjs')
// hands and world are missing in it until somebody builds them.
const {hands:_,world:__,...shares}=c.shared
check('the stub keeps the contract',[...c.gameFaults(w.world(null)),...c.faults(w.world(null),shares,'game'),...c.planFaults(w.plan)])
// Entry pages, which build everything the moment they are loaded.
const pages={together:'is a page of its own and builds the whole world when it loads'}
for(const k of ['A','B']){
 const wrong=[];let fine=0
 for(const f of c.files[k])try{await import(new URL(f+'.js',src));fine++}catch(e){
  if(pages[f])console.log(`      ${f}.js does not load: ${pages[f]}`);else wrong.push(`${f}.js does not load: ${e.message}`)
 }
 check('class '+k,wrong,`${fine} of ${c.files[k].length} load`)
}

console.log('\nBuilding parts in the stub world')
{
 // These need a piece that only a real house, camp or spring has.
 const later={touchBasics:'the spring',touchOpenings:'the walls of a cabin',touchRooms:'both cabins',touchCamp:'the camp stove',touchYard:'the spring',touchWild:'the gravel of the brook',touchArrival:'the crates of the delivery'}
 const get=f=>import(new URL(f+'.js',src)),T=await import('./stub/blind.mjs'),k=w.kit(),none=()=>{}
 const hands=(await get('reach')).reach(k),world=(await get('elements')).elements({game:k.game,state:k.state,hands});hands.elements=world
 const {adopt,carve,lift}=await get('carve'),kit={...k,hands,world,adopt,carve,lift:(box,o)=>lift(k.game.scene,new T.Box3(new T.Vector3(...box.slice(0,3)),new T.Vector3(...box.slice(3))),o),close:none,show:none}
 const g=k.game,s=k.state,wrong=[],fine=['reach','elements']
 const makers=[['rainbutt','rainbutt',g,s],['songbirds','songbirds',g,s],['insects','insects',g,s],['roe','roe',g,s],['herbRail','herbRail',g,s],['solarGlass','solarGlass',g,s,none,none],['table','picnic',g,s],
  ['keepsake','installArt',g],['espresso','espressoWalk',g,s,none,none],['photo','photography',kit],['carry','riding',kit],['grasp','grasp',kit],['sward','sward',kit],['settled','settled',kit],['northside','northside',kit],
  ['touchBasics','vesselsAndLight',kit],['touchOpenings','openings',kit],['touchRooms','rooms',kit],['touchCamp','camp',kit],['touchYard','yard',kit],['touchWild','woodland',kit],['touchArrival','arrival',kit]]
 for(const [f,name,...a] of makers)try{(await get(f))[name](...a);fine.push(f)}catch(e){
  if(/is not in the contract/.test(e.message)||!later[f])wrong.push(`${f}.js: ${e.message}`);else console.log(`      ${f}.js wants ${later[f]}: ${e.message}`)
 }
 check('parts that run without the hillside',wrong,fine.length+': '+fine.join(' '))

}
{
 // What the works of the hands are handed, in the room where they are tried.
 const {room}=await import('./toys/room.js'),{looseWorld}=await import('./toys/loose.js'),R=room({loose:await looseWorld()});R.tick(1/60)
 check('the works of the hands get their bag',c.faults(R.game,c.bench,'the bag'),Object.keys(c.bench).join(' '))
}
{
 // The example of docs/contract.md, from its first line to its last.
 const {make}=await import('./stub/part.mjs'),k=w.kit(),g=k.game,wrong=[]
 g.hands=(await import(new URL('reach.js',src))).reach(k)
 const part=make(g,w.plan),done=g.store.deed(example),deed=g.store.deeds.at(-1)
 if(done!==true||g.store.deed({by:1,do:'fly'})===true)wrong.push('the store takes a wrong deed, or refuses a right one')
 wrong.push(...c.partFaults(part));part.tick(1/60);part.refresh(deed)
 if(!g.find('Loose plank')||g.asks.shadow.length!==1)wrong.push('the plank is not found, or its shadow was not asked for')
 if(g.find('Loose plank')?.position.y!==.015)wrong.push('the plank does not lie on the grass')
 part.dispose();if(g.hands.get('loose-plank'))wrong.push('the plank is still there')
 check('the example part',wrong)
}
{
 // A cup above the grass and one above the box, let go and left alone.
 const get=f=>import(new URL(f+'.js',src)),T=await import('./stub/blind.mjs'),k=w.kit(),hands=(await get('reach')).reach(k)
 await get('physicsEntry');await window.CASA_PHYSICS
 const cup=(id,x,y,z)=>{
  const root=new T.Group();root.add(new T.Mesh(new T.CylinderGeometry(.04,.035,.09,20),new T.MeshStandardMaterial()));root.position.set(x,y,z);k.game.scene.add(root)
  return hands.loose(id,root,{material:'ceramic',mass:.28,shape:R=>[R.ColliderDesc.cylinder(.045,.0375)]})
 }
 const cups=[[cup('cup on the grass',.6,.3,.4),.045],[cup('cup on the box',w.BOX.x-.3,w.BOX.h+.3,w.BOX.z),w.BOX.h+.045]];let time=0
 const go=async n=>{for(let i=0;i<n;i++){hands.tick(1/60,time+=1/60,true,{});if(!hands.physics)await new Promise(setImmediate)}}
 k.walk.place(1.4,.2,0,0);await go(60)
 for(const [t] of cups)hands.physics.rest(t)
 await go(600)
 const off=cups.map(([t,y])=>[t,1000*(t.root.position.y-y)])
 check('two cups fall and come to rest',off.filter(([t,d])=>!(Math.abs(d)<5)||!t.body.isSleeping()).map(([t,d])=>`${t.id}: ${d.toFixed(1)} mm off, asleep ${t.body.isSleeping()}`),off.map(([t,d])=>`${t.id} ${d.toFixed(1)} mm off`).join(', '))
}

// ── The game as it runs today ─────────────────────────────────────────
console.log('\nThe running game')
const run=arg=>new Promise((yes,no)=>execFile(process.execPath,[fileURLToPath(new URL('./stub/whole.mjs',import.meta.url)),arg],{maxBuffer:1e8},(e,out,err)=>{
 if(e)return no(new Error((err||e.message).split('\n').filter(l=>/Error|\/src\//.test(l)).slice(0,3).join(' ')));yes(JSON.parse(out.slice(out.indexOf('{'))))}))
const [camp,ruins]=await Promise.allSettled([run('camp'),run('ruins')]).then(a=>a.map(r=>r.value||{error:r.reason.message}))
for(const [what,o] of [['camp',camp],['empty site',ruins]]){
 if(o.error){check(what,['does not build: '+o.error]);continue}
 check(what+': game has every member',o.game)
 // Set by other parts during the first frame.
 const soon=['task','stride']
 check(what+': hands, world and walk too',[...o.hands.map(k=>'hands.'+k),...o.world.map(k=>'world.'+k),...o.walk.map(k=>'walk.'+k),...o.data.map(k=>'walk.data.'+k)].filter(k=>!soon.includes(k.split('.').at(-1))).map(k=>k+' is missing'))
 check(what+': nothing else is read from walk.data',o.feet)
 check(what+': weights and materials of loose things',o.wrong.map(id=>id+' has no weight or an unknown material'),o.loose+' of '+o.things+' things are loose')
 check(what+': the rule for solid and sound answers like bodies.js',o.differs,o.filed+' meshes')
}
if(!camp.error&&!ruins.error){
 const there=new Set([...camp.names,...ruins.names].filter(n=>n.found).map(n=>n.name))
 const lost=new Map([...camp.names,...ruins.names].filter(n=>n.kept.length&&!there.has(n.name)).map(n=>[n.name,n.kept]))
 check('names that are looked for are there',[...lost].filter(([n])=>c.names[n]?.[0]!=='').map(([n,by])=>`"${n}", wanted by ${by.join(' ')}`),there.size+' found')
 const s=ruins.count
 console.log('\nWho says what is solid, on the empty site ('+ruins.meshes+' meshes)')
 console.log('      '+Object.entries(s.solid).map(([k,n])=>k+' '+n).join(', '))
 console.log('      surface: '+Object.entries(s.surface).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n).join(', '))
}
if(notes.length)console.log('\nNotes\n      '+notes.join('\n      '))
console.log(`\n${bad.length?bad.length+' promises broken':'The contract holds'}, ${((performance.now()-t0)/1000).toFixed(1)} s`)
process.exit(bad.length?1:0)
