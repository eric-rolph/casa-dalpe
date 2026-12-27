// CPU only. node --expose-gc tests/slopeSeasons.mjs [phone]
// Shader source and scalar fixtures, no canvas, image decoding or draw.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {compileFunction} from 'node:vm'
import * as T from 'three'
const phone=process.argv.includes('phone')
globalThis.casaPhone=phone
const {skins,shared,plants,place,phone:coarse,blade,dice,heap,CARD}=await import('../src/day/skins.js')
const {startJourney}=await import('../src/journey.js')
const {farPictures}=await import('../src/day/trees.js')
const {turf,stoneWeather,hillside}=await import('../src/day/slopeSeasons.js')
const {abs,min,max,hypot}=Math,C=T.ShaderChunk,L=T.ShaderLib
const near=(a,b,eps=1e-6)=>assert.ok(abs(a-b)<eps,a+' differs from '+b)
const digest=a=>createHash('sha256').update(a).digest('hex')
const skin=skins(),{weather,prepare}=skin,water=shared.landWeather.value,year=shared.landYear.value
const snapshot=()=>[...water,...year]
const dry=Array(8).fill(0)
assert.equal(phone,coarse)
assert.deepEqual(snapshot(),dry)
const mats=Object.values(skin).filter(m=>m.isMaterial)
assert.deepEqual(mats.map(m=>Object.keys(m.defines)[1]),['DAY_TURF','DAY_SKIN','DAY_WATER','DAY_HILL','DAY_LEAF','DAY_GRASS','DAY_DRIFT'])
const keys=mats.map(m=>[m.uuid,m.version,m.customProgramCacheKey()])
assert.equal(digest(shared.landTall.value[0].image.data),'908b4fb754c0efe4ec439a123b9ebfabc092091ed47697fcd4f7e0ad40494fb4')
// dcd3143, including the B14 root colour and silver ends.
const grass=C.color_fragment.match(/#ifdef DAY_GRASS\n\{\n float l=[\s\S]*?#endif\n/)[0]
assert.equal(digest(grass),'01df76e2aca4f55c27a640ad58cf76a5369a2fc2e14534c7aa6d13c5d48b7609')
const winter={month:1,season:'winter',day:12,snow:1,wet:0,rain:0,flakes:.6}
const wet={month:10,day:6,snow:0,wet:.9,rain:.8,flakes:0}

// The game updates one complete record with both terrain draws registered.
// Measure it before sending the defensive checks' disparate short fixtures.
{
 const g=new T.BufferGeometry(),far=new T.BufferGeometry()
 const p=new T.Float32BufferAttribute([0,0,0,1,0,0,0,0,1,1,0,1],3)
 const b=new T.Float32BufferAttribute(new Float32Array(8),2)
 for(const geo of [g,far]){
  geo.setAttribute('position',p);geo.setAttribute('bank',b)
  prepare(new T.Mesh(geo,skin.turf))
 }
 const a=g.attributes.landSlope
 assert.equal(far.attributes.landSlope,a)
 // Snowpack fills the bank only once the trees have registered.
 b.array.set([.5,.02,.53,.05,.42,.07,.21,.1])
 const w={day:12,season:'winter',snow:.8,month:1.1,wet:.6,rain:.01,flakes:.5}
 weather(w);near(a.getX(0),.03);near(a.getZ(0),.05)
 assert.equal(weather(w),false)
 b.setY(0,0);b.needsUpdate=true
 assert.equal(weather(w),true)
 near(a.getY(0),0);near(a.getX(0),.05);near(a.getZ(0),.07)
 const version=a.version
 if(globalThis.gc){
  function daily(n){
   for(let i=0;i<n;i++){w.rain=(i&255)/255;w.month=1+(i%1199)*.01;weather(w)}
  }
  daily(120000)
  let best=Infinity
  for(let i=0;i<5;i++){
   globalThis.gc()
   const start=process.memoryUsage().heapUsed
   daily(10000)
   best=min(best,(process.memoryUsage().heapUsed-start)/10000)
  }
  console.log('Weather update heap delta',best.toFixed(3),'bytes/call')
  assert.ok(best<1)
 }
 assert.equal(a.version,version)
 g.dispose();far.dispose()
 weather()
}
for(const w of [undefined,null,{},startJourney().now,{...winter,day:1},{...wet,day:1}]){
 weather(winter)
 assert.equal(weather(w),true)
 assert.deepEqual(snapshot(),dry)
 assert.equal(weather(w),false)
}
assert.equal(weather(wet),false)
assert.equal(weather({...wet,snow:.7}),true)
assert.equal(weather({...wet,snow:.7,wet:0}),false)
assert.equal(weather({...winter,snow:.7}),true)
weather({snow:Infinity,wet:-3,rain:12,month:NaN,flakes:NaN})
assert.deepEqual(snapshot(),[0,1,0,0,0,0,0,0])
for(const [season,month] of [['winter',1],['spring',5],['summer',7],['autumn',10]]){
 weather({season})
 const a=snapshot()
 weather({month});assert.deepEqual(snapshot(),a)
}
const months=[]
let worst=0,prev
for(let i=0;i<=1200;i++){
 weather({month:1+i/100})
 assert.ok(snapshot().every(x=>x>=0&&x<=1))
 if(i%100===0)months.push([...year])
 if(i)for(let j=0;j<4;j++)worst=max(worst,abs(prev[j]-year[j]))
 prev=[...year]
}
assert.ok(worst<.031)
assert.deepEqual(months[0],months[12])
assert.equal(new Set(months.map(m=>m.join())).size,12)
assert.ok(months[3][0]<.25&&months[4][1]>.9&&months[5][0]>.9&&months[6][0]>months[7][0])
assert.deepEqual(months[9],[0,0,0,0])
weather({month:10.5});assert.equal(year[3],1)
assert.ok(months[10][2]>.80&&months[11][2]>.95)
const trip=startJourney()
trip.drive()
const date=trip.now
assert.equal(date.season,'winter')
const record=Object.freeze({...winter,...date})
weather(record)
const fromCar=snapshot()
const loaded=startJourney({kept:JSON.parse(JSON.stringify(trip.keep()))})
weather(wet);weather({...winter,...loaded.now})
assert.deepEqual(snapshot(),fromCar)
console.log('Dry B14, 12 months, saved winter return, largest 0.01-month step',worst.toFixed(5))

// Every pass reads the same typed uniform after Three clones its library.
// Colour moves before world coordinates and shadow bias see the position.
for(const lib of [L.standard,L.physical,L.depth,L.distanceRGBA]){
 const u=T.UniformsUtils.clone(lib.uniforms)
 assert.equal(u.landWeather.value,water);assert.equal(u.landYear.value,year)
}
const lift='transformed.y += bank.y * 0.95 * landWeather.x;'
for(const s of [C.begin_vertex,L.depth.vertexShader,L.distanceRGBA.vertexShader]){
 assert.equal(s.split(lift).length,2)
 assert.ok(s.indexOf(lift)<s.indexOf(s===C.begin_vertex?'landAt=':'#include <project_vertex>'))
}
assert.ok(C.beginnormal_vertex.includes('objectNormal.xz-=objectNormal.y*landSlope.xz*(.95*landWeather.x)'))
assert.ok(C.color_pars_fragment.includes('bool landChange()'))
for(const s of [L.depth.vertexShader,L.distanceRGBA.vertexShader]){
 assert.ok(s.includes('#ifdef USE_MAP\nattribute vec4 sway;')&&!s.includes('USE_ALPHATEST'))
 assert.ok(s.includes('landLost(uv*2048.,sway)'))
 assert.ok(s.includes('vec2 bank=vec2(0.,max(0.,-landSlope.y))'))
 assert.ok(!s.includes('landWind')&&!s.includes('landFoot'))
}
assert.ok(L.distanceRGBA.vertexShader.indexOf(lift)<L.distanceRGBA.vertexShader.indexOf('#include <worldpos_vertex>'))
assert.ok(!L.depth.fragmentShader.includes('landWeather'))
assert.ok(!L.distanceRGBA.fragmentShader.includes('landWeather'))

// Two index lists cut from the same nonuniform grid. Height is a plane,
// so an independent cross product supplies an exact normal at every point.
const xs=[-1,-.4,0,.15,1],zs=[-2,-1,0,2],pos=[],bank=[],rgb=[],norm=[]
const normalize=a=>a.map(v=>v/hypot(...a))
for(const z of zs)for(const x of xs){
 pos.push(x,2+.19*x+.35*z,z);bank.push(.5+x*.44,.075+.035*x-.02*z)
 rgb.push(.2,.4,.8);norm.push(...normalize([-.19,1,-.35]))
}
const mesh=(material,indices,withBank=true)=>{
 const g=new T.BufferGeometry()
 for(const [name,array,k] of [['position',pos,3],['color',rgb,3],['normal',norm,3],['bank',bank,2]]){
  if(name!=='bank'||withBank)g.setAttribute(name,new T.Float32BufferAttribute(array,k))
 }
 g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere()
 return new T.Mesh(g,material)
}
const front=mesh(skin.turf,[0,5,6,0,6,1]),back=mesh(skin.turf,[13,18,19,13,19,14])
const legacy=mesh(skin.turf,[0,5,6],false),other=mesh(skin.skin,[0,5,6])
assert.equal(prepare(legacy),legacy);assert.ok(!legacy.geometry.attributes.landSlope)
assert.equal(prepare(other),other);assert.ok(!other.geometry.attributes.landSlope)
assert.deepEqual(skin.turf.defaultAttributeValues.bank,[0,0])
assert.deepEqual(skin.turf.defaultAttributeValues.landSlope,[0,0,0])
const fingerprint=g=>['position','normal','color','bank'].map(k=>digest(g.attributes[k].array)).concat(digest(g.index.array))
for(const o of [front,back]){
 const g=o.geometry,a=fingerprint(g),radius=g.boundingSphere.radius,top=g.boundingBox.max.y
 assert.equal(prepare(o),o)
 const {bank:b,landSlope:d,position:p,normal:n}=g.attributes
 assert.equal(d.count,b.count);assert.equal(d.itemSize,3)
 prepare(o);assert.equal(g.attributes.landSlope,d)
 near(g.boundingSphere.radius-radius,.1425);near(g.boundingBox.max.y-top,.1425)
 assert.equal(o.customDepthMaterial,undefined);assert.equal(o.customDistanceMaterial,undefined)
 for(const snow of [0,.25,.84,1,.2,0]){
  weather({...winter,snow})
  const k=.95*water[0],tx=[1,.19+.035*k,0],tz=[0,.35-.02*k,1]
  for(let i=0;i<p.count;i++){
   near(d.getX(i),.035);near(d.getZ(i),-.02)
   const y=p.getY(i)+k*b.getY(i),cast=p.getY(i)+k*max(0,-d.getY(i))
   near(y,cast,1e-12)
   assert.ok(y>=p.getY(i)&&y-p.getY(i)<=.142501)
   const s=normalize([n.getX(i)-n.getY(i)*d.getX(i)*k,n.getY(i),n.getZ(i)-n.getY(i)*d.getZ(i)*k])
   for(const t of [tx,tz])near(s[0]*t[0]+s[1]*t[1]+s[2]*t[2],0)
   assert.ok(s[1]>0)
  }
 }
 assert.deepEqual(fingerprint(g),a)
}
assert.deepEqual(front.geometry.attributes.landSlope.array,back.geometry.attributes.landSlope.array)
for(const o of [front,back,other,legacy])o.geometry.dispose()
console.log('Near/far slope, dry mesh, 142.5 mm rise, caster and receiver normals passed')

// Run the shipped scalar GLSL expressions with JS numbers. Components
// are independent after the luminance and up-vector have been measured.
// Only these fixed, imported pieces are used. No GLSL compiler is needed.
const inner=(s,name)=>s.match(new RegExp('(?:bool|float|vec3) '+name+'\\([^)]*\\)\\{([^{}]+)\\}'))[1]
const input=a=>({x:a[0],y:a[1],z:a[2],w:a[3]})
const smoothstep=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)
const mix=(a,b,v)=>a*(1-v)+b*v
const scalar=(args,s,i=0)=>{
 const body=s.replace(/\b(?:float|vec3) /g,'let ').replace(/vec3\(([.\d,]+)\)/g,(_,numbers)=>{
  const values=numbers.split(',');return values[values.length===1?0:i]
 })
 const f=compileFunction(body,['landYear','landWeather','max','min','clamp','mix','step','smoothstep',...args.split(',')])
 return (...q)=>f(input(year),input(water),max,min,T.MathUtils.clamp,mix,(a,b)=>+(b>=a),smoothstep,...q)
}
const soak=scalar('capacity',inner(C.color_pars_fragment,'landSoak'))
const snowCover=scalar('depth,worn,crest,up',inner(C.color_pars_fragment,'landMantle'))
const channels=[0,1,2]
const meadow=channels.map(i=>scalar('c,live,damp,landLightness',inner(C.color_pars_fragment,'landMeadow'),i))
const changed=s=>s.slice(s.indexOf('if(landChange()){')+'if(landChange()){'.length,s.lastIndexOf('}'))
const field=channels.map(i=>scalar('landBank,up,w,n,big,la,lb,soft,wet,diffuseColor,landSoak,landMantle',
 'let landWet,landRough,landRise=.005;'+changed(turf).replace(/float up=[^;]*;/,'')+
 'return [diffuseColor.rgb,landRough,landWet,landRise]',i))
const stone=channels.map(i=>scalar('landSkinAt,up,a,landLightness,landSoak',
 'let landWet=.28,landRough,landRise=.005,diffuseColor={},vColor={rgb:1};'+changed(stoneWeather)+
 'return [diffuseColor.rgb,landRough,landWet,landRise]',i))
const hill=channels.map(i=>scalar('high,n,m,s,rock,tree,w,l,open_,landLightness,landSoak',
 'let c;'+changed(hillside)+'return c',i))
const earth=(moisture,depth,path=0,up=1,tuft=0)=>field.map(f=>f({x:moisture,y:depth},up,{r:path,a:.95},tuft,1,1,1,{x:0},.15,{rgb:.105},soak,snowCover))
const schist=(up,layer=4)=>stone.map(f=>f({z:layer,w:.12},up,.112,()=>.112,soak))
const range=(high,tree,crag=0)=>hill.map((f,i)=>f(high,.22,.11,crag,.25,tree,[.11,.082,.053][i],.086,.14,a=>a,soak))
const sward=()=>meadow.map((f,i)=>f([.205,.172,.092][i],.82,.66,()=>.173))
weather(winter)
const cold=sward(),deep=earth(.66,.15),rim=earth(.66,.024),track=earth(.66,.024,1)
assert.ok(cold[0]>cold[1])
assert.ok(deep[0][0]>.60&&deep[2][0]>deep[0][0]&&deep[2][0]<.85)
assert.ok(rim[0][1]>.45&&rim[0][1]<.85&&track[0][1]<.01)
assert.ok(earth(.66,.024,0,1,.9)[0][1]<rim[0][1])
assert.ok(earth(.66,.024,0,.55)[0][1]<rim[0][1])
assert.ok(earth(.66,.15,1)[0][0]<deep[0][0])
near(earth(.66,0)[0][0],.105)
assert.ok(deep[0][3]>0&&deep[0][3]<rim[0][3])
assert.ok(rim[0][2]>deep[0][2])
near(schist(0)[0][0],.112)
assert.ok(schist(1)[0][1]>.84&&schist(1,6)[0][1]<schist(1)[0][1])
const high=range(.84,.04),trees=range(.84,.94)
assert.ok(high[2]>.37&&trees[2]<high[2]*.50)
const snowless={...winter,snow:0}
weather(snowless);near(earth(.66,.15)[0][0],.105)
weather(wet)
assert.ok(soak(.9)>soak(.1));near(earth(0,0,1)[0][0],.105)
const soaked=earth(1,0,1)[0],drained=earth(.03,0,1)[0]
assert.ok(soaked[0]<drained[0]&&drained[0]<.105&&soaked[2]>drained[2]&&soaked[2]>.95)
assert.ok(schist(1)[0][0]<schist(0)[0][0]&&schist(1)[0][2]>schist(0)[0][2])
weather({...wet,rain:0});assert.ok(soak(0)<.2&&soak(1)>.85)
weather({month:7})
const warm=sward()
assert.ok(warm[1]>warm[0]&&warm[1]/warm[0]>cold[1]/cold[0])
assert.ok(range(.18,1)[1]>range(.18,1)[0])
assert.ok(range(.84,.04)[2]<high[2]*.45)
const fan=range(.84,0,1)
near(fan[0],fan[2])
for(const snow of [0,.04,.2,.5,1])for(const rain of [0,.1,1])for(const month of [1,4.5,7,10,10.35,11]){
 weather({month,snow,rain,wet:.4,flakes:.7})
 for(const worn of [0,1]){
  let prior=0
  for(let mm=0;mm<=150;mm++){
   const q=earth(.72,mm*.001,worn,.95)
   for(const v of q)assert.ok(v.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
   assert.ok(q[0][1]>=prior);prior=q[0][1]
  }
 }
}
console.log('Coverage at 24 mm, tussock / track',rim[0][1].toFixed(4),track[0][1].toFixed(4),
 'wet track albedo / sky weight',soaked[0].toFixed(4),soaked[2].toFixed(4))

// Check every true card corner, including interior rows. A partly
// discarded card would leave a triangle pointing back to the origin.
weather(winter)
const v=C.color_pars_vertex
const isSpruce=scalar('p',inner(v,'landSpruce'))
const lost=scalar('p,twig,landSpruce',inner(v,'landLost'))
for(const lib of [L.depth,L.distanceRGBA])for(const name of ['landSpruce','landLost']){
 assert.equal(inner(lib.vertexShader,name),inner(v,name))
}
const hides=(p,y,z=0,w=0)=>lost(p,{y,z,w},isSpruce)
let sprays=0
for(const name of ['stalk','fern','birch','beech','hazel','larch','spruce']){
 for(const rect of plants[name]){
  const put=heap(CARD),ix=[]
  blade(put,ix,[0,1,0],[0,1,0],[1,0,0],[1],rect,{parts:4,beat:.38,sway:.15})
  const g=put.done(ix),{uv,sway}=g.attributes
  for(let i=0;i<uv.count;i++){
   const p={x:uv.getX(i)*2048,y:uv.getY(i)*2048}
   assert.equal(isSpruce(p),name==='spruce')
   assert.equal(hides(p,sway.getY(i)),['birch','beech','hazel','larch'].includes(name),name)
   assert.equal(hides(p,.97),false)
   assert.equal(hides(p,.38,0,1),false)
   assert.equal(hides(p,0),false)
  }
  sprays++;g.dispose()
 }
}
const labels=['farBirch','farLarch','farBeech','farSpruce','farBare']
const far=farPictures(labels.map((n,i)=>[20+i,-41,0,4,0,plants[n][0]]),dice(701))
const {uv,sway}=far.attributes
assert.equal(uv.count,labels.length*6)
const atlas=Array.from(C.begin_vertex.matchAll(/if\((\(p.x>=[^;]*?\))\)src=vec4\(([^)]+)\);/g),m=>[scalar('p','return '+m[1]),m[2].split(',').map(Number)])
assert.equal(atlas.length,3)
const dest=C.begin_vertex.match(/vec4 dest=vec4\(([^)]+)\)/)[1].split(',').map(Number)
assert.deepEqual(dest,plants.farBare[0])
const [x0,y0,x1,y1]=place(dest)
for(let i=0;i<uv.count;i++){
 const name=labels[Math.floor(i/6)],p={x:uv.getX(i)*2048,y:uv.getY(i)*2048}
 const src=atlas.filter(([match])=>match(p))
 assert.equal(hides(p,sway.getY(i),sway.getZ(i)),false)
 assert.equal(isSpruce(p),name==='farSpruce')
 if(name==='farSpruce'||name==='farBare')assert.equal(src.length,0)
 else{
  assert.equal(src.length,1)
  const [x,y,w,h]=src[0][1]
  assert.deepEqual([x,y,w,h],plants[name][0])
  const u=(dest[0]+dest[2]*(p.x-x)/w)/2048,t=(dest[1]+dest[3]*(p.y-y)/h)/2048
  assert.ok(u===x0||u===x1)
  near(t,y1-(y1-y0)*(Math.floor(i/2)%3)/2)
 }
}
far.dispose()
weather({month:7});assert.equal(hides({x:1100,y:1050},.01),false)
console.log('Consistent loss and retention across',sprays,'sprays and',labels.length,'tree-line pictures')

assert.deepEqual(mats.map(m=>[m.uuid,m.version,m.customProgramCacheKey()]),keys)
assert.equal(water,shared.landWeather.value)
assert.equal(year,shared.landYear.value)
assert.equal(digest(shared.landTall.value[0].image.data),'908b4fb754c0efe4ec439a123b9ebfabc092091ed47697fcd4f7e0ad40494fb4')
skin.dispose()
assert.deepEqual(snapshot(),dry)
const restored=skins()
restored.weather(record);assert.deepEqual(snapshot(),fromCar)
restored.dispose()
assert.deepEqual(snapshot(),dry)

// Optional on a tree with Galileo's F04. Only the ground recipe is called.
// No game, tree generation or physics world is needed.
if(process.argv.includes('terrain')){
 const {terrain}=await import('../src/day/landscape.js')
 const {turfAt,BEARS}=await import('../src/day/snowpack.js')
 const {apply,may,found}=await import('../src/plans.js')
 const {near:a,far:b,pack}=terrain()
 const earth=skins()
 earth.prepare(new T.Mesh(a,earth.turf));earth.prepare(new T.Mesh(b,earth.turf))
 const field=pack(found,[])
 const {bank,position,landSlope}=a.attributes
 assert.equal(bank,b.attributes.bank);assert.equal(landSlope,b.attributes.landSlope)
 assert.equal(BEARS,.95)
 const read=[0,0]
 function compare(){
  for(let i=0;i<bank.count;i++){
   assert.equal(bank.getY(i),-landSlope.getY(i))
   assert.ok(abs(landSlope.getX(i))<.0961&&abs(landSlope.getZ(i))<.0961)
  }
  // Interior points of both indexed sets on the actual diagonals.
  let hits=0
  for(const g of [a,b]){
   const ids=g.index.array
   for(let i=0;i<ids.length;i+=3*23){
    let x=0,z=0,y=0
    for(let j=0;j<3;j++){
     const k=ids[i+j],f=[.27,.51,.22][j]
     x+=f*position.getX(k);z+=f*position.getZ(k)
     y+=f*(position.getY(k)-landSlope.getY(k)*.95*water[0])
    }
    turfAt(x,z,read)
    near(y,read[0]+BEARS*read[1]*water[0],.00001)
    hits++
   }
  }
  return hits
 }
 earth.weather(winter)
 const hits=compare(),initial=landSlope.array.slice(),v=landSlope.version
 assert.ok(hits>500)
 for(const snow of [0,.17,.8,1]){
  earth.weather({...winter,snow});compare()
  assert.equal(landSlope.version,v)
 }
 for(const home of ['sole','faggio']){
  const deed={do:'strip',by:1,home}
  assert.equal(may(found,deed),true)
  const open=apply(found,[deed])
  assert.equal(field.refresh(open),true)
  assert.equal(earth.weather(winter),true)
  compare()
  let changed=0
  for(let i=1;i<initial.length;i+=3)if(landSlope.array[i]<initial[i])changed++
  assert.ok(changed>0)
  assert.equal(earth.weather(winter),false)
  assert.equal(field.refresh(found),true);assert.equal(earth.weather(winter),true)
  assert.deepEqual(landSlope.array,initial)
  console.log('F04',home,'lifted roof exposed',changed,'additional vertices, restored')
 }
 console.log('F04',bank.count,'vertices,',hits,'interior samples per state,',landSlope.array.byteLength,'shared bytes')
 field.dispose();a.dispose();b.dispose();earth.dispose()
}
console.log('PASS slopeSeasons',phone?'phone':'desktop',Math.ceil(process.resourceUsage().maxRSS/1024),'MiB peak RSS')
