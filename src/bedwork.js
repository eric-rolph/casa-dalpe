import * as T from 'three'
import {byId,rowState} from './terraces.js'

const {sin,cos,PI}=Math
const ease=T.MathUtils.smoothstep
const brass=0xc8904b, flint=0x494549, bark=0x86552e, dark=0x573920
const frameColors=id=>id==='springbed'?[0x375854,0x537572,0x49706b]:[0x843e2c,0xb86a42,0xb15936]
const v=(x,y,z)=>new T.Vector3(x,y,z)

// The same boards, earth and fittings stay in the world when tools are put away.
export function siteFrame(k,root,id){
 const spring=id==='springbed',initial=k.group(),wood=frameColors(id)
 const parts=(parent,fn)=>k.batch(parent,fn)
 parts(initial,({box,bar,put})=>{
  box(dark,[0,.021,0],[1.55,.04,.72])
  for(let i=0;i<3;i++){
   const y=.066+.135*i
   box(wood[i],[0,y,-.39],[1.66,.133,.053])
   for(const sign of [-1,1]){
    box(wood[i],[sign*.794,y,0],[.053,.133,.744])
    bar(0x38352f,[.82*sign,y,.285],[.827*sign,y,.285],.011)
   }
  }
  for(const sign of [-1,1]){
   bar(0x87522c,[sign*.856,0,-.39],[sign*.856,.59,-.39],.044,.037,8)
   for(let n=0;n<4;n++)put(new T.TorusGeometry(.042,.006,6,12),0xe9d5a4,[sign*.856,.34+.013*n,-.39],[PI/2,0,0])
  }
  for(let j=0;j<36;j++){
   const a=j*2.4,d=.051+.007*j
   put(new T.DodecahedronGeometry(.022),j%2?0x514139:0x71432a,[d*cos(a)*2,.05,d*sin(a)],[j,.3,0],[1,.56,1])
  }
 })
 const panel=k.group([0,.02,.773],initial)
 parts(panel,({box,bar})=>{
  for(let i=0;i<3;i++){
   const y=.066+.135*i
   box(wood[i],[0,y,0],[1.66,.133,.053])
   for(let j=0;j<13;j++){
    const x=-.71+k.noise()*1.28,b=y-.052+.1*k.noise()
    bar(j%2?0x533925:0xba935c,[x,b,.027],[x+.055+.073*k.noise(),b+.003,.027],.0012,.0004,4)
   }
  }
  for(const sign of [-1,1]){
   box(0x754125,[sign*.717,.202,.044],[.08,.409,.049])
   for(let j=0;j<3;j++)bar(brass,[sign*.717,.073+.13*j,.072],[sign*.717,.073+.13*j,.061],.009)
  }
 })
 const key=k.group([0,.5,.395],initial)
 parts(key,({box,bar})=>{
   for(const x of [-.716,.716]){
    box(0xbd844b,[x,0,0],[.031,.133,.044])
    bar(0xd6a45f,[x,.05,-.018],[x,.05,.059],.029,.029,10)
   }
 })
 const surface=new T.PlaneGeometry(1.534,.729,56,71)
 surface.rotateX(-PI/2)
 const p=surface.attributes.position,tones=new T.BufferAttribute(new Float32Array(p.count*3),3)
 const grain=Float32Array.from({length:p.count},()=>k.noise())
 for(let i=0;i<p.count;i++){
   const c=new T.Color(0x603820).multiplyScalar(.63+grain[i]*.69+.14*sin(p.getX(i)*29+p.getZ(i)*14))
   tones.setXYZ(i,c.r,c.g,c.b)
 }
 surface.setAttribute('color',tones)
 const bed=new T.Mesh(surface,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}))
 bed.castShadow=bed.receiveShadow=true;initial.add(bed)
 let fill=-1,swept=-1
 function earth(t,f){
  if(t===fill&&swept===f)return
  fill=t;swept=f
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   const pile=.077+.48*Math.exp(-((x+.29)**2*3.94+(z-.013)**2*8))
   const track=1-ease(x,-.81+1.72*f,-.66+1.72*f)
   const rake=.355+.004*cos(x*15+z*19)-.018*Math.max(0,cos((z-.012)*2*PI/.049))**2
   p.setY(i,.036+t*(pile*(1-track)+rake*track)+.019*grain[i])
  }
  p.needsUpdate=true;surface.computeVertexNormals()
 }
 const rail=k.group([0,0,0],root)
 const accent=spring?0x406f65:0x954a2b
 const fitting=k.group()
 if(spring){
  parts(rail,({bar,arc,put,box})=>{
   for(const x of [-.71,.71])bar(0x534338,[x,0,-.442],[x,.587,-.442],.038)
   arc(0xa4643c,[[.95,.015,-.413],[.944,.55,-.433],[.86,.603,-.44],[.773,.603,-.44]],.026)
   put(new T.TorusGeometry(.073,.009,7,22),0xb8341e,[.9,.682,-.433],[PI/2,0,0])
   bar(brass,[.9,.57,-.433],[.9,.698,-.433],.019)
   for(let i=0;i<3;i++){
    const a=i*2.094
    bar(0xb7351f,[.9,.682,-.433],[.9+.072*cos(a),.682,-.433+.072*sin(a)],.007)
   }
  })
  parts(fitting,({bar,arc})=>{
   bar(0xb97542,[-.799,0,0],[.799,0,0],.023)
   for(const x of [-.73,-.43,0,.43,.73])bar(brass,[x-.027,0,0],[x+.027,0,0],.031)
   for(const x of [-.43,0,.43]){
    arc(0xab6642,[[x,0,0],[x,0,.144],[x,-.021,.178],[x,-.055,.178]],.014)
    bar(brass,[x,-.046,.178],[x,-.064,.178],.017)
   }
  })
 }else{
  parts(rail,({put,box,bar})=>{
   for(let j=-4;j<=4;j++){
    const x=.179*j
    box(j%2?0x594b43:0x5f5e54,[x,.387,-.426],[.178,.217+.047*cos(j*3),.092],[0,.024*sin(j),.032*cos(j)],.015)
    for(let i=0;i<4;i++)box(i%2?0x666056:0x847665,[x,.366+i*.028,-.379],[.145,.004,.008],[0,0,.05*sin(j+i)],.001)
   }
   // Dark slate faces the sun, held clear of the leafy shoots.
   for(let j=-2;j<=2;j++)bar(0x62351c,[.308*j,.316,-.468],[.308*j,.71,-.468],.023)
  })
  parts(fitting,({box,bar})=>{
   for(let j=-4;j<=4;j++){
    const x=.182*j
    box(j%3?0x454347:0x54504d,[x,0,0],[.18,.3,.041],[-.127,0,.02*sin(j)],.009)
    for(let n=0;n<6;n++)bar(n%2?0x746965:0x28282c,[x-.068,.042*n-.102,.035-n*.0054],[x+.052,.042*n-.098,.035-n*.0054],.0017,.0004)
    bar(brass,[x,-.077,.022],[x,-.077,.04],.009)
   }
  })
 }
 const sign=k.group([-.738,.648,-.446])
 parts(sign,({box,bar})=>{
  bar(bark,[0,-.55,0],[0,.256,0],.023)
  box(accent,[0,.238,.035],[.355,.126,.028],[],.01)
  for(const x of [-.155,.155])bar(brass,[x,.238,.047],[x,.238,.055],.006)
 })
 const paper=document.createElement('canvas');paper.width=512;paper.height=148
 const ctx=paper.getContext('2d')
 ctx.font='bold 79px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff2c9';ctx.fillText(spring?'Fontana':'Al sole',256,92)
 const label=new T.CanvasTexture(paper);label.colorSpace=T.SRGBColorSpace
 const ink=new T.Mesh(new T.PlaneGeometry(.302,.101),new T.MeshBasicMaterial({map:label,transparent:true,depthWrite:false}))
 ink.position.set(0,.238,.051);sign.add(ink)
 const dock=spring?[0,.602,-.44]:[0,.572,-.451]
 const holder=spring?[0,.489,.678]:[0,.435,.698]
 const drops=new T.InstancedMesh(new T.SphereGeometry(.0049,6,4),new T.MeshStandardMaterial({color:0xc8e7e4,transparent:true,opacity:.81,roughness:.12}),42)
 drops.frustumCulled=false;root.add(drops);drops.visible=false
 const mat=new T.Matrix4()
 function tick(t){
  if(!drops.visible)return
  for(let i=0;i<42;i++){
   const f=(i*.331+1.64*t)%1
   mat.makeScale(1,1+f*3,1)
   mat.setPosition((i%3-1)*.43+.004*sin(i*4),.54-.176*f*f,-.262+.072*f)
   drops.setMatrixAt(i,mat)
  }
  drops.instanceMatrix.needsUpdate=true
 }
 function display(row){
   const n=row.stage||0
   initial.visible=!row.built
   panel.position.set(0,n?.005:.023,n?.39:.747)
   panel.rotation.x=n?0:PI*.37
   key.visible=n>=1
   key.position.y=n>=2?.354:.522
   earth(n>=3?1:0,n>=4?1:0)
   fitting.visible=n>=4;fitting.position.set(...(row.built?dock:holder))
   drops.visible=!!(spring&&row.built&&row.patch?.sown!=null&&row.patch?.picked!==3)
 }
 return {panel,key,holder,dock,fitting,earth,display,tick,drops}
}

export function buildBed(r){
 const id=r.id,s=r.state,row=rowState(s,id),{at:[x,z]}=byId[id]
 const parts=r.game.places.rows[id].timber
 const {panel,key,holder,dock,fitting,earth}=parts
 const spring=id==='springbed'
 r.root.position.set(x,0,z)
 r.light([-.5,1.55,.63],1.05,2.8)
 r.view([.116,1.974,2.084],[0,.281,.192],46)
 r.offset=row.stage||0;r.total=5-r.offset
 const timber=r.wood(),handle=r.wood(0x794125),iron=r.metal(0x535253),clay=r.mat(0x8f5637)
 const mallet=r.group()
 r.rod(handle,[0,0,0],[.29,.07,.13],.013,.019,mallet)
 r.box(timber,[0,0,0],[.105,.18,.094],.013,mallet)
 r.box(iron,[0,-.046,0],[.106,.016,.096],.002,mallet)
 // Pivot the cart at the axle. Its mouth points across the bed. The
 // double-sided tray and the shrinking load rotate with the handles.
 const cart=r.group([-.34,.57,.461])
 const axle=r.group([0,0,0],cart)
 const enamel=r.mat(0x426e6b,{roughness:.58,side:T.DoubleSide})
 r.box(enamel,[0,.067,.185],[.386,.027,.53],.008,axle)
 for(const u of [-1,1]){
   r.box(enamel,[.222*u,.158,.19],[.022,.212,.575],.006,axle).rotation.z=-u*.31
   r.rod(handle,[.139*u,.002,-.054],[.183*u,.032,.86],.023,.021,axle)
   r.rod(timber,[.18*u,.03,.756],[.183*u,.032,.883],.027,.027,axle)
 }
 r.box(enamel,[0,.158,.457],[.479,.213,.02],.005,axle).rotation.x=.23
 r.box(enamel,[0,.15,-.104],[.458,.186,.02],.005,axle).rotation.x=-.35
 const tyre=r.mesh(new T.TorusGeometry(.115,.032,9,32),r.mat(0x352f27),[0,0,0],cart)
 tyre.rotation.y=PI/2
 r.rod(iron,[-.172,0,0],[.172,0,0],.018,.018,cart)
 for(let i=0;i<9;i++)r.rod(iron,[0,0,0],[0,.114*sin(i*.698),.114*cos(i*.698)],.006,.007,cart)
 const heap=r.group([0,.08,.18],axle)
 const crown=new T.PlaneGeometry(.404,.517,31,26)
 crown.rotateX(-PI/2)
 const cp=crown.attributes.position,cc=new T.BufferAttribute(new Float32Array(cp.count*3),3)
 for(let j=0;j<cp.count;j++){
  const x=cp.getX(j),z=cp.getZ(j)
  const noise=.5+.5*sin(457*j)
  const rise=Math.max(0,(1-(x/.205)**2)*(1-(z/.26)**2))**.72
  cp.setY(j,.144+.129*rise+.017*noise)
  const c=new T.Color(0x66351b).multiplyScalar(.57+.8*noise)
  cc.setXYZ(j,c.r,c.g,c.b)
 }
 crown.setAttribute('color',cc);crown.computeVertexNormals()
 r.mesh(crown,r.mat(0xffffff,{vertexColors:true,side:T.DoubleSide}),[0,0,0],heap)
 for(const sign of [-1,1]){
   r.rod(iron,[.249*sign,.255,-.147],[.249*sign,.255,.48],.009,.009,axle)
   for(const z of [-.137,.477])r.rod(iron,[.189*sign,.071,z*.91],[.249*sign,.255,z],.01,.01,axle)
   r.rod(iron,[-.249,.255,sign===1?.477:-.137],[.249,.255,sign===1?.477:-.137],.008,.008,axle)
 }
 const lumps=[clay,r.mat(0x462a1c),r.mat(0x6e5038)]
 const grains=Array.from({length:47},(_,i)=>{
   const x=.193*cos(i*2.4)*Math.sqrt(i/47),z=.24*sin(i*2.4)*Math.sqrt(i/47)
   r.mesh(new T.DodecahedronGeometry(.011+.017*sin(i)**2),lumps[i%3],[x,.15+.129*((1-(x/.205)**2)*(1-(z/.26)**2))**.72,z],heap)
   return r.mesh(new T.DodecahedronGeometry(.023+.013*sin(i)**2),lumps[i%3])
 })
 const rake=r.group()
 const steel=r.metal(0xadb2ab),ferrule=r.metal(0xcf8b33)
 r.box(steel,[0,.041,0],[.046,.056,.536],.008,rake)
 r.box(iron,[-.02,.05,0],[.028,.051,.522],.005,rake)
 r.rod(timber,[0,.043,0],[-.283,.454,.578],.022,.027,rake)
 r.rod(ferrule,[0,.043,0],[-.06,.13,.122],.032,.026,rake)
 for(const s of [-1,1]){
   r.rod(steel,[-.06,.13,.122],[0,.048,.208*s],.009,.009,rake)
   r.rod(ferrule,[.019,.045,.21*s],[.028,.045,.21*s],.012,.012,rake)
 }
 for(let j=-5;j<=5;j++){
   const z=.049*j
   r.rod(steel,[.014,.046,z],[.067,.014,z],.011,.008,rake)
   r.rod(steel,[.067,.014,z],[.096,-.088,z],.008,.003,rake)
 }
 let bang=row.stage===2?1:row.stage===3?2:0
 function step(){
   const stage=row.stage||0
   if(stage===2)r.view([.173,2.23,2.382],[0,.45,.316],48,r.root,.24)
   else if(stage===3)r.view([.116,1.974,2.084],[0,.281,.192],46,r.root,.24)
   mallet.visible=stage===1;cart.visible=stage===2;rake.visible=stage===3
   grains.forEach(o=>o.visible=false)
   const done=()=>{
    row.stage=stage+1
    if(stage===2)bang=2
    if(row.stage===5){
     row.built=true
     parts.display(row);r.earn()
     r.hint(spring?'Water from the spring':'Slate holds the afternoon warmth')
     r.tween(.4,null,()=>r.finish())
     return
    }
    parts.display(row);r.save()
    r.tween(.24,null,step)
   }
   const tasks=[
    {mode:'place',hint:'Ease the larch boards between the two posts',from:[0,.102,.924],to:[0,.214,.39],fx:'wood',surface:'hardwood',move(t,d){
      panel.position.set(0,.023-.018*t+.202*sin(t*PI),.747-.357*t)
      if(d)panel.position.add(d)
      panel.rotation.x=PI*.37*(1-t)
    }},
    {hint:'Seat both pegs with the mallet',from:[-.716,.557,.39],to:[.716,.42,.39],surface:'hardwood',fx:'wood',move(t){
     const u=ease(t,.12,.82)
     const tap=ease(t,0,.115)+ease(t,.83,1)
     key.position.y=.522-.084*tap
     mallet.position.set(-.716+1.432*u,key.position.y+.173+.176*(1-tap%1)*(.5+.5*cos(PI*t)),.403)
     mallet.rotation.z=.45*sin(PI*t)
     if(t>.112&&!bang){bang++;r.sound('wood',.84)}
    }},
    {hint:'Lift the handles to tip in the compost',from:[-.155,.602,1.304],to:[-.155,1.066,.205],surface:'gravel',fx:'soil',move(t){
     const a=t*1.89
     axle.rotation.x=-a
     cart.position.z=.421-.197*t
     const load=ease(t,.21,.941)
     heap.scale.setScalar(1-.992*load)
     earth(load,0)
     if(t>.24&&bang<2){bang=2;r.sound('gravel',.64)}
     grains.forEach((o,i)=>{
       const f=(t-.18-i*.011)/.278
       o.visible=f>=0&&f<1
       if(!o.visible)return
       o.position.set(-.335+.204*sin(i*2.4)+.13*f*sin(i*7),.754+.066*sin(i)*f-.236*f*f,.159-.234*f+.101*cos(i*3))
       o.rotation.set(i+f*3,f,i)
     })
    }},
    {hint:'Draw the rake from the mound to the far corner',from:[-.684,.476,0],to:[.701,.416,0],surface:'gravel',fx:'soil',resumeDrag:true,move(t){
     earth(1,t)
     const x=-.684+t*1.385
     const mound=.178+.48*Math.exp(-((x+.386)**2*3.94))
     rake.position.set(x,Math.max(.466,mound)+.009*sin(34*t),.024*sin(PI*t))
     rake.rotation.z=.092*sin(PI*t)
     if(t>0&&t>(bang-2)*.19){r.sound('soil',.46);bang++}
    }},
    {mode:'place',hint:spring?'Seat the perforated copper feed in the collars':'Set the dark slate facing the afternoon sun',surface:spring?'steel':'stone',from:holder,to:dock,fx:spring?'metal':'schistLift',move(t,d){
     fitting.position.lerpVectors(v(...holder),v(...dock),t)
     fitting.position.y+=.258*sin(PI*t)
     if(d)fitting.position.add(d)
    }}
   ]
   const task=tasks[stage]
   task.move(0);r.step({...task,done})
 }
 step()
}
