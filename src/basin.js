import * as T from 'three'
import {kit} from './orto.js'
import {readBed} from './terraces.js'
import {ground} from './landscape.js'
import {runoff} from './sound.js'
import {crops,rootCrop,short} from './seedling.js'

export const basinAt=[-11.43,9.22]
const {sin,cos,PI,sqrt}=Math,tau=2*PI
const V=(...v)=>new T.Vector3(...v)
const ease=T.MathUtils.smoothstep
const brass=0xcc9042,bronze=0x7c4627,iron=0x433936,cream=0xffefd2,glaze=0x27576a
const deck=.87
const seat=[0,deck,0],socket=[0,deck,-.345],loose=[.853,.958,-.039]
const polar=(a,y,r)=>[r*sin(a),y,r*cos(a)]

export function washChoice(s){
 const bed=readBed(s,s.recentRow||'garden')
 const stored=i=>!!crops[i]&&s.pantry?.[crops[i]]>0
 for(const row of [bed.patch?.credited?.filter(i=>!bed.patch.spent?.includes(i)),
     bed.lastBasket?.filter(i=>!bed.usedBasket?.includes(i)),crops.map((_,i)=>i)]){
   const ids=row?.filter(stored)
   if(ids?.length)return ids.find(rootCrop)??ids[0]
 }
 return 1
}

// The waist of the round counter opening follows each plank separately.
// The upper face and fresh, curved end grain are both visible while fitting.
function bench(k,base){
 k.batch(base,({put,box,bar,oval,arc})=>{
   for(const x of [-.77,.77]){
    for(const z of [-.309,.309]){
     box(0x705c4c,[x,.017,z],[.205,.166,.195],[],.024)
     box(0x755034,[x,.445,z],[.107,.703,.101])
     for(const y of [.25,.722])bar(iron,[x,y,z-.055],[x,y,z+.055],.009)
    }
    box(0xa87342,[x,.765,0],[.119,.082,.791])
   }
   for(const z of [-.328,.328]){
    box(0x96663e,[0,.739,z],[1.66,.102,.05])
    for(const x of [-.77,.77]){
     bar(0x755034,[x,.39,z],[x*.59,.703,z],.043,.047,6)
     bar(brass,[x,.746,z],[x,.746,z*1.092],.011,.011,8)
    }
   }
   for(let i=0;i<5;i++){
    const z=-.394+i*.159,h=.156
    for(const side of [-1,1]){
     const S=new T.Shape()
     S.moveTo(.923*side,-z);S.lineTo(.923*side,-z-h)
     for(let j=28;j>=0;j--){
      const w=z+h*j/28
      S.lineTo(side*sqrt(Math.max(0,.269**2-w*w)),-w)
     }
     S.closePath()
     const board=new T.ExtrudeGeometry(S,{depth:.060,bevelThickness:.0018,bevelSize:.0016,bevelSegments:2})
     put(board.rotateX(-PI/2),[0xaf7742,0xbf8750,0xb27541,0xb37942,0xaf7742][i],[0,deck-.0618,0])
     for(const t of [.03,.122])bar(iron,[side*.765,deck-.003,z+t],[side*.765,deck+.001,z+t],.0058)
    }
   }
   // The pipes are visible through the stand, on the opposite side of the rail.
   bar(0xb36135,[0,-.16,-.346],[0,deck+.011,-.346],.024)
   bar(0x667670,[0,-.081,0],[0,deck-.152,0],.036)
   for(const y of [.143,.59,.705,.862])bar(bronze,[0,y,-.346],[0,y+.015,-.346],.031)
   for(const y of [.043,.624])bar(iron,[0,y,0],[0,y+.034,0],.042)
   bar(0x372e2c,[0,deck+.01,-.346],[0,deck+.015,-.346],.019)
   // Use the anisotropic mip chain for long grain along each slat.
   // The end-grain shader's fine rings alias on a receding horizontal face.
   for(let i=-4;i<=4;i++){
    const plank=[0xbf8750,0xb37942,0xaf7742,0xb27541][(i+4)%4]
    box(plank,[-.591+.062*i,deck+.011,.012],[.056,.022,.59],[],.004)
   }
   for(const side of [-1,1])box(0x985523,[-.591,deck+.012,.317*side+.012],[.555,.022,.021],[],.004)
   for(const i of [0,1,2,3]){
    const x=-.77+i*.114
    arc(0x6b4727,[[x-.036,.807,.391],[x-.034,.73,.416],[x,.697,.422],[x+.035,.729,.413],[x+.037,.807,.391]],.006)
   }
   // A check-weave linen hanging over the front edge.
   const linen=new T.PlaneGeometry(.337,.436,28,26)
   const p=linen.attributes.position,cols=new T.BufferAttribute(new Float32Array(3*p.count),3)
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),t=.218-p.getY(i),u=t/.436
    const y=deck-.002-.425*u+.0018*sin(30*x+u*7)
    p.setXYZ(i,x-.602+.015*sin(18*u+x*7)*u,y,.409+.011*sin(x*84+u*3)+.014*u*u)
    const a=i%29,b=Math.floor(i/29)
    const red=(a%7===1?1:0)+(b%7===2?1:0)
    const c=new T.Color([0xf4d8a0,0xb8644a,0x903428][red])
    cols.setXYZ(i,c.r,c.g,c.b)
   }
   linen.computeVertexNormals();linen.setAttribute('color',cols);put(linen,cream)
   for(let j=0;j<14;j++){
    const x=-.765+j*.025
    bar(j%4===1?0xbd643a:0xeddbb3,[x,.448,.421],[x+.003*sin(j),.423+.006*cos(j),.426],.002)
   }
   for(const x of [-.731,-.5])oval(0x985523,[x,.866,.392],[.014,.023,.027])
 })
}

function enamelBasin(k,base){
 const tub=k.group(seat,base)
 const pan=k.batch(tub,({put,oval,bar})=>{
   const profile=[[.021,-.154],[.157,-.154],[.184,-.149],[.202,-.139],[.218,-.121],
     [.238,-.089],[.251,-.035],[.258,-.005],[.267,.003],[.281,.005],[.285,.009],
     [.284,.014],[.278,.016],[.262,.014],[.251,.011],[.244,.002],[.236,-.042],
     [.226,-.083],[.21,-.112],[.191,-.13],[.153,-.143],[.025,-.143],[.021,-.154]]
   put(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),88),0xe2eee3)
   for(const [r,y,w,c] of [[.282,.013,.006,glaze],[.258,.014,.0018,glaze],[.238,-.029,.0026,glaze],[.228,-.068,.0016,0x669b9d],[.046,-.142,.003,glaze]]){
    put(new T.TorusGeometry(r,w,8,76).rotateX(PI/2),c,[0,y,0])
   }
   // Forget-me-nots cluster around the lip of the old enamel.
   for(let j=0;j<18;j++){
    const a=j*tau/18
    for(let i=0;i<5;i++){
     const b=i*tau/5
     oval(j%2?glaze:0x589ba7,polar(a+.024*cos(b),-.049+.006*sin(b),.232+.0016*sin(b)),[.0034,.0052,.0035],[],7)
    }
    oval(0xdbae42,polar(a,-.049,.231),[.004,.004,.004],[],7)
   }
   bar(0x65594f,[0,-.153,0],[0,-.142,0],.033,.033,25)
   for(let i=-2;i<=2;i++)bar(0xbcae96,[-.021,-.141,.009*i],[.021,-.141,.009*i],.002)
 })
 pan.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,side:T.DoubleSide})
 return tub
}

function faucet(k,base){
 const tap=k.group(socket,base),wheel=k.group([0,.465,.043],tap)
 const post=k.batch(tap,({arc,bar,put,oval})=>{
   bar(0xc97342,[0,0,0],[0,.368,0],.025)
   for(const [y,r] of [[.003,.042],[.025,.035],[.292,.031],[.319,.036]]){
    bar(y===.025?0x548776:bronze,[0,y,0],[0,y+.023,0],r,r,y<.29?8:15)
    put(new T.TorusGeometry(r,.0028,7,30).rotateX(PI/2),brass,[0,y+.02,0])
   }
   oval(brass,[0,.364,.031],[.045,.048,.057])
   bar(bronze,[0,.366,.043],[0,.426,.043],.032,.027,8)
   bar(brass,[0,.413,.043],[0,.467,.043],.011)
   arc(brass,[[0,.367,.049],[0,.37,.133],[0,.423,.241],[0,.403,.309],[0,.355,.341],[0,.314,.344]],.022)
   for(const y of [.303,.335])bar(bronze,[0,y,.344],[0,y+.014,.344],.031)
   bar(0x291810,[0,.299,.344],[0,.306,.344],.022)
   for(let j=0;j<8;j++){
    const a=j*PI/4
    bar(brass,polar(a,.301,.029).map((v,i)=>v+(i===2?.344:0)),polar(a,.349,.029).map((v,i)=>v+(i===2?.344:0)),.003)
   }
 })
 const enamel=k.batch(wheel,({bar,put})=>{
   put(new T.TorusGeometry(.066,.011,10,40).rotateX(PI/2),0xbb3b1b)
   for(let j=0;j<5;j++)bar(0xad361a,[0,0,0],polar(j*tau/5,0,.065),.008,.009)
   bar(0xb43519,[0,-.014,0],[0,.014,0],.022)
   bar(brass,[0,.013,0],[0,.025,0],.014,.013,6)
 })
 post.material=enamel.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.34})
 return {tap,wheel}
}

// Each willow rod alternates over and under the uprights, turning around
// the narrow ends. The tall handles leave a clear landing in the centre.
function trug(k,base){
 const basket=k.group([.607,deck,.204],base)
 k.batch(basket,({put,bar,oval,arc})=>{
   const point=(a,y,d=0)=>V((.192+y*.39+d)*sin(a),y,(.125+y*.32+d)*cos(a))
   oval(0x774328,[0,.011,0],[.201,.015,.129],[],30)
   for(let j=0;j<32;j++){
    const a=tau*j/32
    bar(0xb37942,point(a,.008).toArray(),point(a,.12).toArray(),.0057)
   }
   for(let j=0;j<10;j++){
    const path=Array.from({length:128},(_,i)=>{
     const a=i*tau/128
     return point(a,.015+.011*j,.007*cos(16*a+j*PI))
    })
    put(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),128,j===9?.008:.0056,5,true),[0xdb9a50,0xc47a35,0xf2b565][j%3])
   }
   for(const d of [-1,1])arc(0x985523,[[.223*d,.093,.046],[.238*d,.16,.051],[.248*d,.197,0],[.236*d,.174,-.047],[.223*d,.093,-.053]],.009)
 })
 return basket
}

const basinRest=[-.591,deck+.177,.012]
const deckHeight=deck+.022
const wheelAt=[0,deck+.465,-.302]
const faucetTilt=new T.Quaternion().setFromEuler(new T.Euler(0,PI,-PI*.5))
const upright=new T.Quaternion()
function sit(obj,wet=false){
 const rot=new T.Matrix4().makeRotationFromEuler(obj.rotation)
 const p=obj.geometry.attributes.position
 const bounds=new T.Box3(),v=V()
 for(let i=0;i<p.count;i++)bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(rot))
 const size=bounds.getSize(V()),mid=bounds.getCenter(V())
 const scale=Math.min(1,.365/size.x,.221/size.z,.255/size.y)
 obj.scale.setScalar(scale)
 const x=wet?.607:-.591,y=wet?deck+.027:deckHeight,z=wet?.204:.015
 obj.position.set(x-mid.x*scale,y-bounds.min.y*scale,z-mid.z*scale)
 return obj
}

function picked(k,base,id,wet){
 const fruit=k.crop(id,base)
 fruit.rotation.z=id===1||id===12?1.51:rootCrop(id)?1.28:id===7||id===9?1.18:0
 fruit.rotation.y=wet?-.14:.11
 return sit(fruit,wet)
}

export function washstand({scene,block,spot}){
 const [x,z]=basinAt,y=ground(x,z)
 const base=new T.Group()
 scene.add(base);base.position.set(x,y,z);base.name='At the spring · outdoor washstand'
 block(x-.932,z-.405,x+.932,z+.442)
 spot('basin',x,y+.95,z+.25,'Spring washstand','Fit the enamel basin')
 const k=kit(base)
 bench(k,base)
 const tub=enamelBasin(k,base),{tap,wheel}=faucet(k,base)
 const basket=trug(k,base)
 // The two-piece saddle holds the loose spout level until the union is fitted.
 const saddle=k.batch(base,({box})=>{
   for(const x of [.789,.633])box(0x96663e,[x,deck+.0315,-.039],[.038,.063,.116])
 })
 let shown=-1,clean=null
 function update(s){
   const seated=!!(s.basinSeated||s.basinFitted)
   tub.position.fromArray(seated?seat:basinRest);tub.rotation.set(0,0,0)
   tap.position.fromArray(s.basinFitted?socket:loose)
   tap.quaternion.copy(s.basinFitted?upright:faucetTilt)
   wheel.rotation.y=0;saddle.visible=!s.basinFitted
   const id=s.basinCrop
   const image=crops[id]&&s.pantry?.[crops[id]]>0?id:-1
   if(image!==shown){
     if(clean){clean.removeFromParent();clean.geometry.dispose();clean=null}
     shown=image
     if(image>=0){
       clean=picked(k,base,image,true)
       if(image===1)soil(clean,image)(1)
     }
   }
   if(clean)clean.visible=true
 }
 update({})
 return {base,tub,tap,wheel,saddle,basket,update,tick(){},hidePortion(){if(clean)clean.visible=false}}
}

// The jet tapers as the water accelerates. Thin travelling glints, concentric
// rings and ballistic droplets give the stream a changing silhouette.
function spring(r){
 const wet=r.group(),audio=runoff(-.06)
 const surface=r.mat(0x85c8cf,{opacity:.46,transparent:true,depthWrite:false,roughness:.14,metalness:.06})
 const stream=r.mat(0xb9e8ee,{opacity:.62,transparent:true,depthWrite:false,roughness:.12,emissive:0x1a3640})
 const foam=new T.MeshBasicMaterial({color:0xe3f8f7,transparent:true,opacity:.54,depthWrite:false})
 const pool=r.mesh(new T.RingGeometry(.0001,1,68,12).rotateX(-PI/2),surface,[0,0,0],wet)
 const jet=r.mesh(new T.CylinderGeometry(.013,.008,1,13,21,true),stream,[0,0,0],wet)
 const drops=r.mesh(new T.SphereGeometry(1,8,5),foam,[0,0,0],wet)
 const splashes=new T.InstancedMesh(drops.geometry,drops.material,58)
 splashes.frustumCulled=false;wet.add(splashes);drops.visible=false
 r.cleanup(()=>{splashes.dispose();audio.stop()})
 // Partial wind-ruffled highlights avoid a bright opaque ring viewed edge-on.
 const rings=Array.from({length:3},(_,i)=>{
   const g=new T.TorusGeometry(1,.0065,6,72).rotateX(PI/2)
   const p=g.attributes.position,tint=new T.BufferAttribute(new Float32Array(4*p.count),4)
   for(let j=0;j<p.count;j++){
     const x=p.getX(j),z=p.getZ(j),a=Math.atan2(z,x)
     const warp=1+.018*sin(6*a+i*4.3)+.022*cos(3*a+i*1.7)
     const crest=.45+.28*sin(3*a+i*2.1)+.24*cos(7*a+i*.71)
     p.setXYZ(j,x*warp,p.getY(j),z*warp)
     tint.setXYZW(j,.88,1,.98,Math.max(.06,crest))
   }
   g.setAttribute('color',tint)
   const accent=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
   return r.mesh(g,accent,[0,0,0],wet)
 })
 const stamp=new T.Object3D()
 const spray=(i,x,y,z,a,b)=>{
   stamp.position.set(x,y,z);stamp.scale.set(a,b,a);stamp.updateMatrix()
   splashes.setMatrixAt(i,stamp.matrix)
 }
 const jp=jet.geometry.attributes.position,original=jp.clone(),wp=pool.geometry.attributes.position
 const radii=Array.from({length:wp.count},(_,i)=>Math.hypot(wp.getX(i),wp.getZ(i)))
 const flow={open:0,fill:0,touch:0,clean:0,closed:false}
 r.update((t,dt)=>{
   const {open,touch,closed,clean}=flow
   flow.fill=T.MathUtils.clamp(flow.fill+dt*(open*.58-(closed?.92:0)),0,1)
   const fill=flow.fill
   const level=.735+fill*.089
   const bottom=level+touch*Math.max(0,.95-level)
   const top=deck+.299
   wet.visible=open>.025||fill>.01
   if(!wet.visible)return
   if(open>.03)audio.move(.13+.19*open+.17*fill+.43*clean)
   else audio.stop()
   pool.visible=fill>.013
   pool.scale.set(.168+.063*sqrt(fill),1,.168+.063*sqrt(fill))
   pool.position.y=level
   for(let j=0;j<wp.count;j++)wp.setY(j,.0038*sin(radii[j]*25-t*11)*(1-radii[j]))
   wp.needsUpdate=true;pool.geometry.computeVertexNormals()
   const length=top-bottom
   jet.visible=open>.025
   jet.position.y=(top+bottom)/2;jet.scale.y=length
   for(let i=0;i<jp.count;i++){
    const v=.5-original.getY(i),a=28*v-17*t
    const size=sqrt(open)*(1+.131*sin(a)+.083*cos(1.7*a))
    jp.setXYZ(i,original.getX(i)*size+.002*v*sin(a*.7),original.getY(i),original.getZ(i)*size+.0018*v*cos(a))
   }
   jp.needsUpdate=true;jet.geometry.computeVertexNormals()
   splashes.visible=jet.visible
   for(let i=0;i<58;i++){
    const u=(t*(3.37+.19*sin(i))+i*.628)%1,a=i*2.4+t*.6
    if(i<18){
      const w=.011*sqrt(open)*(1-.32*u)
      spray(i,w*sin(a),top-length*u*u,w*cos(a),.0013,.002+.012*u)
    }else{
      const d=(.03+.102*(.5+.5*cos(i*9.4)))*u+.01
      const h=.24*(.4+.6*sin(i)**2)*u-.32*u*u
      const y=bottom+h+(level-bottom)*u*u
      const size=(.0013+.002*cos(i)**2)*open*(1-ease(u,.53,.93))
      spray(i,d*sin(a),Math.max(y,level-.004),d*cos(a),size,size*(1.4+u))
    }
   }
   splashes.instanceMatrix.needsUpdate=true
   for(let i=0;i<rings.length;i++){
    const ring=rings[i],u=(t*.84+i/rings.length)%1
    ring.visible=fill>.04
    const distance=.012+(.123+.071*fill)*u
    ring.material.opacity=.51*ease(u,0,.18)*(1-ease(u,.32,1))*ease(fill,0,.38)
    ring.position.y=level+.001+.0038*sin(distance*25/pool.scale.x-t*11)*(1-distance/pool.scale.x)
    ring.rotation.y=.28*sin(t*.64+i)
    ring.scale.set(distance,.086*(1-u),distance*.96)
   }
 })
 return flow
}

// Mud on the actual vegetable is stored independently at each vertex. A
// soft advancing boundary clears spots in sequence as the root rolls over.
function soil(fruit,id){
 const {position:p,color:c}=fruit.geometry.attributes
 const clean=c.clone(),stain=new T.Color(0x603820),v=new T.Color()
 const patches=[],tips=id===1,carrot=new T.Color(0xec841d)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const f=sin(80*x+40*z)*sin(112*y-19*x)+.43*sin(131*z+81*x+60*y)+.24*cos(217*z+237*x+221*y)
   v.fromBufferAttribute(c,i)
   if(tips&&y<-.039&&v.r>v.g*1.3){
    v.lerp(carrot,.5*ease(-y,.037,.15))
    clean.setXYZ(i,v.r,v.g,v.b)
   }
   const leaf=v.g>1.4*v.r&&id!==9
   const coat=(leaf?.39:.9)*ease(f,-.87,.5)
   if(coat>.02)patches.push([i,.51+.22*sin(8*y+14*x)+.116*f,coat])
 }
 return progress=>{
  for(const [i,spot,coat] of patches){
   const amount=coat*(1-ease(progress,spot-.13,spot+.09))
   v.fromBufferAttribute(clean,i).lerp(stain,amount)
   c.setXYZ(i,v.r,v.g,v.b)
  }
  c.needsUpdate=true
 }
}

export function basinWork(r){
 const {state:s,root}=r
 const station=r.game.washstand
 const {base,tub,tap,wheel,saddle}=station
 root.position.copy(base.position)
 station.update(s);station.hidePortion()
 const id=Number.isInteger(r.ingredient)&&crops[r.ingredient]?r.ingredient:washChoice(s)
 const name=short[id].toLowerCase()
 const water=spring(r),k=kit(root)
 const fitted=!!s.basinFitted,seated=!!s.basinSeated||fitted
 const food=picked(k,root,id,false),start=food.position.clone()
 const rz=food.rotation.z,stroke=soil(food,id)
 let clean=0
 stroke(0)
 food.visible=fitted
 r.cleanup(()=>station.update(s))
 r.detailStatus=()=>({washedCrop:id,soilRemoved:clean,basinFitted:!!s.basinFitted,basinSeated:!!s.basinSeated,stream:water.open})
 r.total=4+Number(!seated)+Number(!fitted)
 r.light([-.29,1.67,.52],.8,2.28)
 const overview=()=>r.view([.012,2.05,1.35],[0,.913,-.018],43,root,.001)
 const panel=()=>r.view([-.137,1.995,1.02],[-.191,.94,-.048],42,root,.38)
 function travel(obj,a,b,t,d,h){
   obj.position.lerpVectors(a,b,t)
   obj.position.y+=h*sin(PI*t)
   if(d)obj.position.add(d)
 }
 function fitBowl(){
   const start=V(...basinRest),end=V(...seat)
   r.step({mode:'place',from:start.toArray(),to:end.toArray(),hint:'Lower the enamel bowl into the round opening',surface:'steel',
     move(t,d){
       travel(tub,start,end,t,d,.235)
       tub.rotation.z=-.12*sin(PI*t)
     },done(){
       s.basinSeated=true;r.save()
       r.sound('enamel',.6);fitTap()
     }})
 }
 function fitTap(){
   const start=V(...loose),end=V(...socket)
   r.step({mode:'place',from:[.64,.958,-.039],to:[0,.96,-.345],hint:'Seat the brass tap on the copper pipe',surface:'steel',
     move(t,d){
       travel(tap,start,end,t,d,.205)
       tap.quaternion.slerpQuaternions(faucetTilt,upright,t)
       saddle.visible=t<.55
     },done(){
       r.sound('metal',.51)
       s.basinFitted=s.basinSeated=true;r.save()
       food.visible=true
       r.tween(.32,t=>{
         food.position.copy(start)
         food.position.x-=.292*(1-ease(t,0,1))
         food.position.y+=.054*sin(PI*t)
       },openTap)
     }})
 }
 function openTap(){
   r.step({mode:'turn',turns:.75,from:wheelAt,hint:'Turn the red wheel to let in spring water',surface:'steel',
     move(t){
       wheel.rotation.y=-1.5*PI*t
       water.open=ease(t,.11,.84)
     },done(){
       r.sound('water',.48)
       panel()
       r.tween(.41,null,rinse)
     }})
 }
 const dip=V(-.092,.977,.017)
 function rinse(){
   r.step({mode:'place',from:start.toArray(),to:dip.toArray(),hint:'Lift the '+name+' into the stream',surface:'leaves',
     move(t,d){
       travel(food,start,dip,t,d,.094)
       water.touch=ease(t,.87,1)
     },done(){
      r.sound('sprinkle',.66)
      r.view([.145,1.55,.58],[0,.947,.009],39,root,.41)
      r.tween(.44,null,scrub)
     }})
 }
 function scrub(){
   let beat=0
   r.step({mode:'scrub',passes:3,from:dip.toArray(),to:[.092,.977,.017],surface:'sprinkle',
     hint:'Roll the '+name+' back and forth to wash away the soil',seconds:2.2,
     move(t){
       food.position.x=-.092*cos(t*PI*3)
       food.position.y=.977+.012*sin(6*PI*t)
       food.rotation.x=.46*sin(PI*4*t)
       food.rotation.z=rz+.245*sin(PI*3*t)
       food.rotation.y=.11+.33*sin(PI*2*t)
       water.touch=.48+.52*sin(t*PI*3)**2
       water.clean=clean=t
       stroke(t)
       if(t>beat+.22){beat=t;r.sound('stir',.32)}
     },done(){
       water.closed=true
       r.sound('metal',.23)
       r.view([.288,1.88,1.02],[.246,.922,.042],41,root,.41)
       r.tween(.46,t=>{
         wheel.rotation.y=-1.5*PI*(1-ease(t,0,.81))
         water.open=1-ease(t,0,.66)
       },pack)
     }})
 }
 function pack(){
   const from=food.position.clone()
   food.rotation.set(0,-.14,rz)
   const to=sit(food,true).position.clone()
   r.step({mode:'place',from:from.toArray(),to:to.toArray(),hint:'Set the clean '+name+' in the willow basket',surface:'leaves',
     move(t,d){
       travel(food,from,to,t,d,.157)
       food.rotation.set(.22*sin(PI*t),.11-.25*t,rz+.21*sin(t*PI))
     },done(){
       r.sound('crate',.45)
       s.basinCrop=id
       r.earn(id)
       station.hidePortion()
       r.hint('Fresh from the spring')
       r.tween(.61,t=>{
         food.position.y=to.y+.021*sin(PI*t*3)**2*(1-t)**3
       },()=>r.finish(id))
     }})
 }
 overview()
 if(!seated)fitBowl()
 else if(!fitted)fitTap()
 else openTap()
}
