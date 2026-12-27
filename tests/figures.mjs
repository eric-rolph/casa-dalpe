// Run with Node 22.15+ from the outbox or the merged checkout.
// No DOM, renderer, network, image library, or file writes.
import assert from 'node:assert/strict'
import * as modules from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {inventory,sheets} from './figuresInventory.mjs'
import {exercise} from './figuresMotion.mjs'

const folder=new URL('../src/day/',import.meta.url)
const disk=file=>readFileSync(new URL('../public/assets/day-figure-'+file,import.meta.url))
const path=name=>'./assets/day-figure-'+name
const calls=[],faces=new Set(),outfits=new Set(),heads=new Set(),gestures=new Set()
const hash=data=>createHash('sha256').update(data).digest('hex')
let decoding=0,opened=0,closed=0,corrupt='',failed=false
const restore={fetch:globalThis.fetch,createImageBitmap:globalThis.createImageBitmap,art:globalThis.CASA_ART}
const light={day:1,month:10,hour:10.5,light:'morning',at:0,season:'autumn',year:1}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),shadows=[]
const game={scene,camera,journey:{now:light},shadow:{ask(p,r){assert.ok(p.length===3&&p.every(Number.isFinite)&&r>0);shadows.push(p)}},dress}

// Mirror only the public named hooks used here. Run these against the
// installed Three shader templates without building or drawing a scene.
const materials=new WeakMap()
function dress(m,o){
 const keys=['name','uniforms','before','head','shape','color','relief','light']
 assert.ok(!Object.hasOwn(m,'onBeforeCompile'))
 assert.ok(Object.keys(o).every(k=>keys.includes(k)))
 materials.set(m,o)
 return m
}
function hooks(m,s){
 const o=materials.get(m)
 if(!o)return
 Object.assign(s.uniforms,o.uniforms)
 s.vertexShader=(o.before||'')+'\n'+s.vertexShader
 s.fragmentShader=(o.head||'')+'\n'+s.fragmentShader
 for(const [name,chunk] of Object.entries({shape:'begin_vertex',color:'color_fragment',relief:'normal_fragment_maps',light:'lights_fragment_end'})){
  if(!o[name])continue
  const stage=name==='shape'?'vertexShader':'fragmentShader'
  const token='#include <'+chunk+'>'
  assert.ok(s[stage].includes(token))
  s[stage]=s[stage].replace(token,token+'\n'+o[name])
 }
}
let total=0,triangles=0,texels=0,maps=0,joints=0,meshes=0

function webp(b){
 assert.equal(b.toString('ascii',0,4),'RIFF')
 assert.equal(b.readUInt32LE(4)+8,b.length)
 assert.equal(b.toString('ascii',8,12),'WEBP')
 const mode=b.toString('ascii',12,16)
 let w,h
 if(mode==='VP8 '){w=b.readUInt16LE(26)&0x3fff;h=b.readUInt16LE(28)&0x3fff}
 else if(mode==='VP8X'){w=b.readUIntLE(24,3)+1;h=b.readUIntLE(27,3)+1}
 else if(mode==='VP8L'){w=(b.readUInt32LE(21)&0x3fff)+1;h=((b.readUInt32LE(21)>>14)&0x3fff)+1}
 assert.ok(w>0&&h>0&&w<=3072&&h<=3072)
 return [w,h]
}
async function local(url){
 if(url.startsWith('data:')){
  const [mime,data]=url.split(',')
  assert.match(mime,/^data:(image\/webp|model\/gltf-binary);base64$/)
  calls.push('embedded')
  return new Response(Buffer.from(data,'base64'))
 }
 assert.match(url,/^\.\/assets\/day-figure-[a-z]+\.(glb|webp)$/)
 calls.push(url)
 if(corrupt===url)return new Response(Uint8Array.of(0,1,2))
 return new Response(disk(url.slice(path('').length)))
}
async function fakeImage(blob){
 assert.equal(blob.type,'image/webp')
 decoding++
 const data=Buffer.from(await blob.arrayBuffer()),[width,height]=webp(data)
 decoding--
 if(failed){failed=false;throw Error('test decode interruption')}
 opened++
 let live=true
 return {width,height,close(){assert.ok(live,'double close');closed++;live=false}}
}
function container(id){
 const b=disk(id+'.glb'),header=b.readUInt32LE(12),base=header+28
 total+=b.length
 const g=JSON.parse(b.toString('utf8',20,20+header))
 assert.equal(g.nodes[0].extras.id,id)
 assert.deepEqual(g.nodes[0].extras.base,[0,.97,0])
 assert.equal(g.buffers.length,1)
 assert.equal(g.buffers[0].byteLength,b.length-base)
 assert.deepEqual(g.extensionsRequired,['KHR_mesh_quantization','EXT_texture_webp'])
 assert.ok(g.images.every(i=>!i.uri&&i.mimeType==='image/webp'))
 assert.ok(!g.buffers[0].uri)
 let pixels=0
 function block(i){
  const v=g.bufferViews[i],a=base+v.byteOffset
  assert.equal(v.byteOffset%4,0)
  assert.ok(a+v.byteLength<=b.length)
  return b.subarray(a,a+v.byteLength)
 }
 for(const image of g.images){
  const [w,h]=webp(block(image.bufferView))
  pixels+=w*h;maps++
 }
 texels+=pixels
 for(const name of ['skin','cloth']){
  const d=g.materials.find(m=>m.name===name)
  const map=d.pbrMetallicRoughness.baseColorTexture.index
  const digest=hash(block(g.images[map].bufferView))
  ;(name==='skin'?faces:outfits).add(digest)
 }
 const a=g.nodes[0].extras
 assert.ok(a.age>=19&&a.age<=80)
 assert.ok(b.length+sheets.strands[0]+(['viola','zaira'].includes(id)?sheets.locks[0]:0)<4000000)
 for(const x of g.accessors)if(x.sparse){
  const s=x.sparse,n=block(s.indices.bufferView)
  let old=-1
  for(let k=0;k<s.count;k++){
   const i=n.readUInt16LE(k*2)
   assert.ok(i>old&&i<x.count,'unordered or out of range sparse delta')
   old=i
  }
 }
 return [a.age,Math.round(a.stature*100),g.skins[0].joints.length,b.length,pixels]
}
function checkShader(m,uniforms){
 const s={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
 hooks(m,s)
 for(const u of Object.values(s.uniforms))uniforms.push(u)
 assert.ok(s.fragmentShader.includes('#include <opaque_fragment>'))
 assert.ok(s.vertexShader.includes('#include <skinning_vertex>'))
 for(const src of [s.fragmentShader,s.vertexShader]){
  assert.ok(!src.includes('undefined'))
  for(const match of src.matchAll(/#include <(\w+)>/g))assert.ok(T.ShaderChunk[match[1]],match[1])
 }
 if(m.name==='fig-eyes')assert.ok(s.fragmentShader.includes('irisP')&&s.uniforms.irisState)
 if(m.name.startsWith('fig-skin')){
  assert.ok(s.uniforms.skinState&&m.roughnessMap&&m.normalMap)
  if(s.uniforms.foldMap){
   assert.ok(s.fragmentShader.includes('mapN.xy+='))
   assert.ok(s.fragmentShader.indexOf('mapN.xy+=')>s.fragmentShader.indexOf('#include <normal_fragment_maps>'))
  }
 }
 if(m.name.startsWith('fig-cloth'))assert.ok(s.fragmentShader.includes('threadP')&&s.uniforms.fabricState)
 if(/^fig-(strand|locks)/.test(m.name)){
  assert.ok(s.vertexShader.includes('skinMatrix')&&s.fragmentShader.includes('threadGlint'))
  assert.ok(m.vertexColors&&s.vertexShader.indexOf('mat3(skinMatrix)')>s.vertexShader.indexOf('#include <skinnormal_vertex>'))
  assert.ok(s.fragmentShader.indexOf('diffuseColor.a=cover')<s.fragmentShader.indexOf('#include <alphatest_fragment>'))
  assert.equal(m.map.colorSpace,T.NoColorSpace)
  assert.ok(m.alphaTest>0&&!m.transparent)
 }else if(m.map)assert.equal(m.map.colorSpace,T.SRGBColorSpace)
 if(m.normalMap){
  assert.equal(m.normalMap.colorSpace,T.NoColorSpace)
  assert.ok(m.normalScale.y<0&&m.normalScale.x>0)
 }
}
function inspect(f,id){
 const expected=container(id),counts=[0,0,0],draws=[0,0,0],seen=new Set(),uniforms=[]
 const p=new T.Vector3(),q=p.clone(),r=p.clone(),N=p.clone()
 const rig=f.root.getObjectByName('skin').skeleton
 assert.equal(rig.bones.length,expected[2])
 assert.equal(new Set(rig.bones.map(b=>b.name)).size,rig.bones.length)
 assert.ok(rig.bones.length>=56&&rig.bones.length<=75)
 joints+=rig.bones.length
 for(const s of ['l','r']){
  for(const name of ['eye','thigh','calf','foot','ball','upperarm','lowerarm','hand'])assert.ok(rig.getBoneByName(name+'_'+s))
  for(const digit of ['thumb','index','middle','ring','pinky'])for(const k of [1,2,3])assert.ok(rig.getBoneByName(digit+'_0'+k+'_'+s))
 }
 assert.ok(f.root.getObjectByName('hair'))
 const skin=f.root.getObjectByName('skin')
 heads.add(hash(skin.geometry.attributes.position.array))
 for(const k of ['blinkL','blinkR','smileL','smileR','squintL','squintR','browUp','browDown','jawOpen','lookUp','lookDown'])
  assert.ok(Object.hasOwn(skin.morphTargetDictionary,k),id+' expression '+k)
 assert.ok(skin.geometry.morphAttributes.normal.length>=11)
 if(['aldo','viola','zaira'].includes(id))assert.ok(Object.keys(f.root.getObjectByName('cloth').morphTargetDictionary).length>=18)
 if(id==='viola')for(const k of ['trim_glasses','trim_lens','trim_jewel','detail'])assert.ok(f.root.getObjectByName(k))
 if(id==='aldo'||id==='viola'){
  const trim=f.root.getObjectByName('trim')
  assert.ok(trim.geometry.attributes.uv.array.some(v=>v>1))
  assert.equal(trim.material.map.wrapT,T.RepeatWrapping)
 }
 if(id==='aldo')for(const k of ['cap','beard','detail'])assert.ok(f.root.getObjectByName(k))
 if(id==='teresa')for(const k of ['cloth_fringe','trim','detail'])assert.ok(f.root.getObjectByName(k))
 f.root.traverse(m=>{
  assert.ok(!m.isLight&&!m.isSprite)
  if(!m.isMesh)return
  meshes++
  assert.ok(m.isSkinnedMesh&&m.skeleton===rig)
  const g=m.geometry,A=g.attributes,I=g.index.array,n=A.position.count,k=m.userData.level
  assert.equal(I.length%3,0)
  counts[k]+=I.length/3;draws[k]++;triangles+=I.length/3
  for(const a of Object.values(A))assert.equal(a.count,n)
  if(A.uv)assert.ok(A.uv.array.every(Number.isFinite))
  if(/^cloth(_mid|_far)?$/.test(m.name)){
   const w=m.morphTargetDictionary.seatFold
   const folds=g.morphAttributes.normal[w]
   assert.ok(folds&&folds.array.some(x=>x!==0),id+' seating normals')
  }
  for(const list of Object.values(g.morphAttributes))for(const a of list)assert.equal(a.count,n)
  assert.equal(A.normal.normalized,true)
  assert.equal(A.skinWeight.normalized,true)
  for(let i=0;i<n;i++){
   p.fromBufferAttribute(A.position,i)
   if(!Number.isFinite(p.lengthSq())||p.y<-.001||p.y>2.01)assert.fail(id+' '+m.name+' invalid position')
   N.fromBufferAttribute(A.normal,i)
   if(Math.abs(1-N.lengthSq())>.021)assert.fail(id+' '+m.name+' non-unit normal at '+i)
   let sum=0
   for(let c=0;c<4;c++){
    sum+=A.skinWeight.array[i*4+c]
    if(A.skinIndex.array[i*4+c]>=rig.bones.length)assert.fail('bad joint '+m.name)
   }
   if(sum!==255)assert.fail(id+' '+m.name+' weight sum '+sum)
  }
  for(let j=0;j<I.length;j+=3){
   const a=I[j],b=I[j+1],c=I[j+2]
   if(a>=n||b>=n||c>=n)assert.fail(id+' '+m.name+' out of range index')
   p.fromBufferAttribute(A.position,a);q.fromBufferAttribute(A.position,b).sub(p)
   r.fromBufferAttribute(A.position,c).sub(p)
   if(q.cross(r).lengthSq()<1e-20)assert.fail(id+' '+m.name+' degenerate triangle')
   N.fromBufferAttribute(A.normal,a).add(p.fromBufferAttribute(A.normal,b)).add(r.fromBufferAttribute(A.normal,c))
   if(q.normalize().dot(N.normalize())<-.004)assert.fail(id+' '+m.name+' winding disagrees with normals')
  }
  if(m.material.map)assert.ok(A.uv)
  if(/^fig-(strand|locks)/.test(m.material.name))assert.ok(A.hairAlong&&A.hairCare&&A.color)
  if(!seen.has(m.material)){seen.add(m.material);checkShader(m.material,uniforms)}
 })
 assert.deepEqual([...expected,...counts,...draws],inventory[id],id+' inventory')
 assert.ok(counts[0]<=45000&&counts[1]<=12000&&counts[2]<=3000)
 assert.ok(draws[0]<=14&&draws[1]<=10&&draws[2]<=7)
 return uniforms
}

async function lifecycle(figure){
 await assert.rejects(figure(game,'../aldO'),/Unknown neighbour/)
 assert.deepEqual(calls,[])
 const [a,b,c]=await Promise.all(['viola','viola','zaira'].map(id=>figure(game,id)))
 assert.equal(calls.filter(u=>u===path('viola.glb')).length,1)
 for(const name of ['strands','locks'])assert.equal(calls.filter(u=>u===path(name+'.webp')).length,1)
 const mesh=(f,n)=>f.root.getObjectByName(n)
 const g=mesh(a,'skin'),copy=mesh(b,'skin')
 assert.equal(g.geometry,copy.geometry)
 assert.notEqual(g.skeleton,copy.skeleton)
 assert.notEqual(g.material,copy.material)
 assert.equal(g.material.map,copy.material.map)
 assert.equal(mesh(c,'hair').material.map,mesh(b,'hair').material.map)
 let retired=0,texture=0,sheet=0
 g.geometry.addEventListener('dispose',()=>retired++)
 g.material.map.addEventListener('dispose',()=>texture++)
 mesh(a,'hair').material.map.addEventListener('dispose',()=>sheet++)
 a.tick(.05,{action:'greet'})
 assert.ok(g.morphTargetInfluences.some(v=>v!==0)&&copy.morphTargetInfluences.every(v=>v===0))
 a.dispose();a.dispose();a.tick(.01)
 assert.equal(retired+texture+sheet,0)
 b.dispose()
 await Promise.resolve()
 assert.deepEqual([retired,texture,sheet],[1,1,0])
 c.dispose()
 await Promise.resolve();await Promise.resolve()
 assert.equal(sheet,1)
 assert.equal(opened,closed)
 corrupt=path('aldo.glb')
 await assert.rejects(figure(game,'aldo'),/Invalid figure pack/)
 corrupt=''
 failed=true
 await assert.rejects(figure(game,'aldo'),/test decode interruption/)
 await Promise.resolve();await Promise.resolve()
 assert.equal(decoding,0)
 assert.equal(opened,closed)
 // The same keys and MIME types as offline.mjs. No network even on failure.
 globalThis.CASA_ART={}
 for(const file of ['aldo.glb','strands.webp']){
  const mime=file.endsWith('.glb')?'model/gltf-binary':'image/webp'
  globalThis.CASA_ART[path(file)]='data:'+mime+';base64,'+disk(file).toString('base64')
 }
 const retry=await figure(game,'aldo')
 assert.deepEqual(calls.slice(-2),['embedded','embedded'])
 retry.dispose()
 await Promise.resolve();await Promise.resolve()
 assert.equal(opened,closed)
 globalThis.CASA_ART=undefined
}
async function checkCompany(figure,cast){
 const {assembly}=await import('./companyFixture.mjs')
 const {ids,people}=await import('../src/day/companyLife.js')
 assert.deepEqual(cast,ids)
 for(const id of ids)assert.equal(inventory[id][0],people[id].age,id+' age')
 const pending=[],visitors=[],actions=new Set()
 function load(g,id){
  const p=figure(g,id).then(f=>{visitors.push(f);return f})
  pending.push(p)
  return p
 }
 async function arrive(a){
  await a.flush()
  await Promise.all(pending)
  await a.walkIn()
  for(let i=0;i<20;i++){
   a.part.tick(.1)
   for(const w of a.rep().walkers){
    assert.equal(w.error,null)
    actions.add(w.action)
   }
  }
  a.scene.updateMatrixWorld(true)
  for(const f of visitors){
   if(f.report().disposed)continue
   assert.ok(f.root.parent===a.scene)
   assert.equal(f.root.name,'co.walker.'+f.report().id)
   assert.ok(f.report().palms.flat().every(Number.isFinite))
  }
 }
 const a=assembly(null,load)
 await a.go('sheet');await arrive(a)
 assert.equal(a.rep().walkers[0].id,'teresa')
 assert.equal(visitors[0].report().action,'greet')
 await a.go('hello.teresa');await a.go('gift.teresa');await arrive(a)
 await a.go('meal');await a.go('row');await arrive(a)
 await a.go('row');await arrive(a)
 assert.equal(a.daily.count('apple'),2)
 const save=a.save()
 a.close()
 assert.ok(visitors.every(v=>v.report().disposed))
 const b=assembly(save,load)
 await arrive(b)
 assert.equal(b.daily.count('apple'),2)
 await b.go('bench');await arrive(b)
 assert.ok(visitors.at(-1).report().seated)
 b.close()
 assert.ok(visitors.every(v=>v.report().disposed))
 // Closing the visitor lane while a request is still in flight is legal.
 const c=assembly(null,load)
 await c.go('sheet')
 c.close()
 await Promise.all(pending)
 await Promise.resolve();await Promise.resolve()
 assert.ok(visitors.every(v=>v.report().disposed))
 console.log('Company roster, ages, real Teresa visit, saved visit, bench, late release',Array.from(actions))
}

try{
 globalThis.fetch=local
 globalThis.CASA_ART=undefined
 globalThis.createImageBitmap=fakeImage
 // The staging outbox sits below a commonjs package, the destination is ESM.
 // Set the format only for these four source files during this import.
 const hook=modules.registerHooks?.({load(url,context,next){
  if(url.startsWith(folder.href)&&/^figures(?:Assets|Motion|Surface)?\.js$/.test(url.slice(folder.href.length)))
   return next(url,{...context,format:'module'})
  return next(url,context)
 }})
 const {figure,cast}=await import('../src/day/figures.js').finally(()=>hook?.deregister())
 assert.deepEqual(cast,Object.keys(inventory))
 assert.equal(cast.length,19)
 for(const [name,spec] of Object.entries(sheets)){
  const b=disk(name+'.webp');assert.deepEqual([b.length,...webp(b)],spec);total+=b.length
 }
 await lifecycle(figure)
 const peak={}
 for(const id of cast){
  camera.position.set(0,1.6,2)
  calls.length=0
  const f=await figure(game,id)
  assert.ok(!f.root.parent&&/^fig-[a-z]+$/.test(f.root.name))
  assert.equal(calls[0],path(id+'.glb'))
  assert.equal(calls.length,['viola','zaira'].includes(id)?3:2)
  const uniforms=inspect(f,id)
  scene.add(f.root)
  const states=Object.assign({},...['eyes','skin','cloth','hair'].map(name=>materials.get(f.root.getObjectByName(name).material).uniforms))
  exercise(f,id,game,uniforms,inventory[id][1],peak,states,gestures)
  f.dispose();f.dispose()
  await Promise.resolve();await Promise.resolve()
  assert.equal(scene.children.length,0)
  assert.equal(decoding,0)
  assert.equal(opened,closed,'unreleased texture on '+id)
 }
 for(const x of [faces,outfits,heads,gestures])assert.equal(x.size,19)
 assert.ok(shadows.length>0&&shadows.length<cast.length*32)
 if(process.argv.includes('--company')){
  await checkCompany(figure,cast)
  await Promise.resolve();await Promise.resolve()
  assert.equal(opened,closed)
 }
 console.log('19 adult rigs, all eight actions, three distances, five light phases')
 console.log({total,triangles,meshes,joints,maps,texels,opened,closed,...peak})
 console.log('Passed local and embedded paths, shared lifetime, retry and disposal.')
}finally{
 for(const [k,v] of Object.entries({fetch:restore.fetch,createImageBitmap:restore.createImageBitmap,CASA_ART:restore.art})){
  if(v===undefined)delete globalThis[k]
  else globalThis[k]=v
 }
}
