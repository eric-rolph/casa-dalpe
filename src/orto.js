import {plots,byId,rowState,readBed} from './terraces.js'
import {siteFrame} from './bedwork.js'
import {supperGuest} from './supperGuest.js'
import {simmer} from './simmer.js'
import {topping} from './garnish.js'
import {seasonPot} from './finishing.js'
import {stir,scoop,serve,spoonStart,servingPoint,handle,shape} from './ladle.js'
import {dressGarden,paintGarden} from './new-texture.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A raised patch, a small open hearth and a shared set of working props.
// Positions are in metres relative to the centre of the frame or hearth.
import {vegetable,leaves,offsets,carrotCrown,snap} from './botanicals.js'
import {parterre} from './parterre.js'
import {tilth} from './tilth.js'
import {irrigate} from './irrigation.js'
import {patch,ripe,crops,suppers,broths,short,nights,families,racks,leafThrough,rootCrop,available,variety,rowOf,mature,picked as taken} from './seedling.js'
export {patch,ripe,crops,suppers,gardenName} from './seedling.js'
export const orto=byId.garden.at,hearth=[3.84,8.89]
const earth=0x563d2a, zinc=0x667670, copper=0xb36135, ash=0x372e2c, flax=0xd8b777
const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const move=(o,p)=>{o.position.set(...p);return o}
const fresh=()=>({prepared:false,count:0,fruit:-1,sown:null,picked:0})
export function larder(s){
 const stocked=crops.map((_,i)=>i).filter(i=>i!==3&&s.pantry[crops[i]]>0)
 const first=stocked.indexOf(s.basinCrop)
 if(first>0)stocked.unshift(...stocked.splice(first,1))
 return stocked.concat(3)
}

// A single continuous skin. The grooves twist into the hollow at the stem,
// where the last green pigment lies in streaks between the ripe shoulders.
function tomato(slot,random){
 const [r,h,ribs,red,turn]=[
  [.091,.068,8,0xda4123,.45],
  [.102,.062,10,0xc72c26,2.64],
  [.082,.073,6,0xe85525,4.75]
 ][slot]
 const mesh=new T.SphereGeometry(1,72,30)
 const p=mesh.attributes.position,tint=new T.BufferAttribute(new Float32Array(p.count*3),3)
 const skin=new T.Color(red),gold=new T.Color(0xff9b44),olive=new T.Color(0x899032)
 const wine=new T.Color(0x84212a),fleck=new T.Color(0xffda8e),c=new T.Color()
 const {sin,cos,exp}=Math,{smoothstep}=T.MathUtils
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),d=Math.hypot(x,z)
  const phase=a*ribs+turn+.85*sin(3*a+turn)+.51*y
  const groove=(.5+.5*cos(phase))**2
  const swell=1+.048*sin(3*a+turn)+.035*cos(2*a-turn)+.08*y
  const width=r*(swell-(.086+.061*y)*groove)
  const hollow=exp(-d*d*11)
  const rise=h*y*(1-(y>0?.34:.14)*hollow-.135*d*groove)
  p.setXYZ(i,x*width+.005*y*sin(turn),rise+.007*x*cos(turn)+.003*z,z*width*.954)
  const mottling=.08*sin(17*x+6*z)*cos(13*y+turn)+.04*sin(31*z-11*y)
  const sun=smoothstep(y*.62-.59*x+.38*z+mottling,.27,1.04)
  c.copy(skin).lerp(wine,.32*groove+.44*smoothstep(-y,.08,.94))
  c.lerp(gold,.36*sun*(1-.84*groove)+.14*smoothstep(y,.55,1))
  c.lerp(olive,.88*smoothstep(y+.17*groove+mottling,.84,1.14))
  const speck=random()
  if(speck>.946)c.lerp(fleck,.12+.34*random())
  if(speck<.036)c.lerp(wine,.42)
  c.multiplyScalar(.97+mottling+.12*random())
  tint.setXYZ(i,c.r,c.g,c.b)
 }
 mesh.setAttribute('color',tint)
 mesh.computeVertexNormals()
 return mesh
}

// Bake the hundreds of little leaves, stones and knots into shared
// materials. Only pieces handled independently need a separate transform.
export function kit(root){
 const standard=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide})
 dressGarden(standard)
 let seed=56701
 function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function group(p=[0,0,0],parent=root){
  const g=new T.Group();parent.add(g);return move(g,p)
 }
 function batch(parent,build){
  const parts=[]
  function put(geo,c,p=[0,0,0],rot=[0,0,0],size=[1,1,1]){
   const q=geo.index?geo.toNonIndexed():geo
   if(q!==geo)geo.dispose()
   q.scale(...size);q.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
   q.translate(...p)
   const color=new T.Color(c),n=q.attributes.position.count,col=new Float32Array(n*3)
   const base=.87+noise()*.22
   paintGarden(q,c,p,base)
   if(q.attributes.color){parts.push(q);return}
   for(let i=0;i<n;i++){
    const k=base*(.94+noise()*.115)
    col.set([color.r*k,color.g*k,color.b*k],i*3)
   }
   q.setAttribute('color',new T.BufferAttribute(col,3));parts.push(q)
  }
  function box(c,p,d,rot=[0,0,0],bevel=.004){
   put(new RoundedBoxGeometry(...d,1,bevel),c,p,rot)
  }
  function oval(c,p,d,rot=[0,0,0],n=10){put(new T.SphereGeometry(1,n,Math.ceil(n*.63)),c,p,rot,d)}
  function bar(c,a,b,r,rr=r,n=10){
   const va=V(...a),vb=V(...b)
   const q=new T.CylinderGeometry(rr,r,va.distanceTo(vb),n)
   q.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),vb.clone().sub(va).normalize()))
   put(q,c,va.lerp(vb,.5).toArray())
  }
  function arc(c,pts,r){
   put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),18,r,7),c)
  }
  function pot(c,x,z,y,r,h,foot=.73){
   const path=[[.01,0],[foot,.01],[.98,.88],[1,.95],[.96,1],[.9,.98],[.9,.90],[foot-.072,.08],[.01,.08]]
   put(new T.LatheGeometry(path.map(([u,v])=>new T.Vector2(u*r,v*h)),28),c,[x,y,z])
   put(new T.TorusGeometry(r*.956,.006,6,28),c,[x,y+h,z],[pi/2,0,0])
  }
  function leaf(c,base,a,l,w,bend,twist=0){
   const [x,y,z]=base
   const P=(t,i)=>{
    const tooth=twist?1+.17*Math.cos(pi*t*6)+.08*Math.sin(a+13*t+i):1
    const d=l*(t*.49+bend*t*t),v=w*Math.sin(pi*t)**.73*i*tooth
    const angle=a+.26*t*twist
    const lift=l*(t-(.7+.18*twist)*t*t)+.37*Math.abs(v)+twist*v*t
    return [x+d*Math.cos(angle)-v*Math.sin(angle),y+lift,z+d*Math.sin(angle)+v*Math.cos(angle)]
   }
   const pt=[]
   for(let j=0;j<6;j++)for(const i of [-1,1]){
    const t=j/6,f=(j+1)/6
    if(j>0)pt.push(...P(t,0),...P(t,i),...P(f,0))
    if(j<5)pt.push(...P(f,0),...P(t,i),...P(f,i))
   }
   const q=new T.BufferGeometry()
   q.setAttribute('position',new T.Float32BufferAttribute(pt,3));q.computeVertexNormals()
   put(q,c);bar(0xa3ab54,base,P(.43,0),.0023,.0009,5)
  }
  build({box,oval,bar,arc,leaf,pot,put})
  const mesh=new T.Mesh(mergeGeometries(parts),standard)
  mesh.castShadow=mesh.receiveShadow=true
  for(const g of parts)g.dispose()
  parent.add(mesh)
  return mesh
 }
 function crop(k,parent,slot=0){
  // Keep the same skin, flecks and calyx through picking and re-opening.
  const previous=seed
  seed=23772+slot*1971+k*317
  const result=batch(parent,tools=>{
   const {oval,leaf,bar,put,arc}=tools
   if(k>=4||k===2)return vegetable(k,slot,tools)
   if(k===0){
    put(tomato(slot,noise),0xdb4923)
    const y=[.053,.048,.057][slot],lean=[.012,-.017,.007][slot]
    bar(0x657338,[0,y-.013,0],[lean,.087,-.012],.009,.005)
    for(let j=0;j<6;j++){
     const a=j*pi/3+slot*.68+noise()*.29
     leaf(j%2?0x647b32:0x748d34,[0,y,0],a,.031+.019*noise(),.007+.006*noise(),.63)
    }
   }else if(k===1){
    // Keep the scars attached to the taper as each root bends differently.
    const bend=[.017,-.012,.008][slot],length=[.203,.194,.213][slot]
    function skin(t,a){
     const r=.005+.042*(1-t**1.46)+.0011*Math.sin(t*29+slot)*Math.sin(pi*t)
     return [bend*t*t+r*Math.cos(a),.048-length*t,r*Math.sin(a)]
    }
    const root=new T.CylinderGeometry(1,1,1,24,22,true)
    const p=root.attributes.position,tint=new T.BufferAttribute(new Float32Array(p.count*3),3)
    const gold=new T.Color(0xffac34),amber=new T.Color(0xe18421),soil=new T.Color(0x67381e),c=new T.Color()
    for(let i=0;i<p.count;i++){
     const t=.5-p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i))
     p.setXYZ(i,...skin(t,a))
     const dirt=T.MathUtils.smoothstep(t+.11*Math.sin(5*a+t*22)+.25*noise(),.6,1.13)
     c.copy(gold).lerp(amber,Math.min(1,2*t)).lerp(soil,dirt*.89)
     tint.setXYZ(i,c.r,c.g,c.b)
    }
    root.setAttribute('color',tint);root.computeVertexNormals();put(root,0xef9324)
    oval(0xffac34,[0,.046,0],[.047,.022,.047])
    for(let j=0;j<5;j++){
     const t=.1+j*.139+noise()*.045,a=.27+noise()*1.28,w=.22+noise()*.33
     arc(j%2?0xb15d20:0xc56c25,[skin(t,a-w),skin(t+.013,a),skin(t+.006,a+w)],.0018)
    }
    const y=.048-length
    bar(0xb86c2b,[bend,y+.002,0],[bend*.8,y-.018,.004],.005,.0025,7)
    bar(0x995125,[bend*.8,y-.018,.004],[bend*1.32,y-.035,-.001],.0025,.0004,6)
    carrotCrown(slot,tools)
   }else{
    // Low hearth loaf with a flat sole, three opened scores and flakes of rye.
    const crust=new T.SphereGeometry(1,42,24)
    const pos=crust.attributes.position
    function dome(x,z){
     const y=Math.sqrt(Math.max(0,1-x*x-z*z))
     return .079*Math.pow(y,.77)-.01+.003*Math.sin(x*6+z*4)*Math.cos(6*z)
    }
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
     pos.setXYZ(i,x*.129,y>=0?dome(x,z):Math.max(-.048,.074*y-.01),z*.089)
    }
    crust.computeVertexNormals();put(crust,0xb67133)
    for(let i=-1;i<=1;i++)for(let j=-5;j<=5;j++){
     const x=i*.369-j*.022,z=j*.107,d=.009-.000233*j*j
     oval(0xe0a159,[x*.129,dome(x,z),z*.089],[d,.004,.008],[-.09*j,0,-.14*i],8)
     if(Math.abs(j)<5)oval(0x8c471e,[x*.129+d,dome(x,z)+.001,z*.089],[.003,.004,.009])
    }
    for(let j=1;j<=48;j++){
     const a=j*2.4,d=.92*Math.sqrt(j/48),x=d*Math.cos(a),z=d*Math.sin(a)
     if(Math.abs((x+.204*z)/.369-Math.round((x+.204*z)/.369))>.32)
      oval(0xeec787,[x*.129,dome(x,z),z*.089],[.0019,.002,.004],[0,a,0],6)
    }
   }
  })
  seed=previous
  return result
 }
 function greens(k,parent,slot=0){
  return batch(parent,tools=>{
   if(k!==0)return leaves(k,slot,tools)
   const {leaf,bar,oval,arc}=tools
   if(k===0){
    const dx=[-.061,.037,.086][slot],top=[.304,.293,.324][slot]
    const stem=t=>[dx*t*t,top*t,-.048*t+.014*Math.sin(8*t)]
    arc(0x597337,[stem(0),stem(.36),stem(.75),stem(1)],.007)
    arc(0x748d34,[stem(.76),[dx*.41,.296,.016],[[.012,-.017,.007][slot],.281,.055]],.0045)
    // A spray of compound leaves on each side, with the upper shoots
    // reaching past the fruit toward the trellis.
    for(let i=0;i<10;i++){
     const t=.056+i*.102,base=stem(t)
     const a=i<4?2.4*i+.67*slot+noise()*.67:(i%2?pi:0)-.84+noise()*1.11
     const reach=(.088+.047*noise())*(1-.46*t)
     const tip=[base[0]+reach*Math.cos(a),base[1]+.011+.039*noise(),base[2]+reach*Math.sin(a)]
     bar(0x748d34,base,tip,.004,.0022,6)
     for(const side of [-1,0,1]){
      const l=side?.06+.033*noise():.084+.05*noise()
      const node=side?base.map((v,j)=>v+(tip[j]-v)*(.49+.18*noise())):tip
      const shade=[0x54823b,0x839b39,0x406d35,0x748d34,0x51782b][(i+side+1+slot)%5]
      leaf(shade,node,a+side*(.71+noise()*.6),l,l*(.21+.09*noise()),.43+.33*noise(),noise()*1.52-.67)
     }
    }
    for(let j=0;j<1+slot%2;j++){
     const start=stem(.78),x=dx+(j?-.103:.082),y=top-.03-j*.05
     bar(0x748d34,start,[x,y,0],.003,.0018,5)
     for(let n=0;n<5;n++){
      const a=2*pi*n/5+slot
      oval(0xfcc858,[x+.011*Math.cos(a),y+.008*Math.sin(a),.008*Math.sin(a)],[.014,.004,.006],[.75,0,a],6)
     }
     oval(0xd08521,[x,y+.003,.003],[.006,.006,.006],[],6)
    }
    return
   }
  })
 }
 return {group,batch,crop,greens,noise}
}

const rowX=[-.43,0,.43],fruitAt=[[0,.194,.067],[0,-.016,.01],[0,.084,0]]
Object.assign(fruitAt,offsets)
const plantedAt=i=>[rowX[i],.385,-.084]
// A roll of striped cloth on two hazel runners. Its position is shared by
// work and walking views. Closing the tool restores the last secured edge.
function frostCloth(k,root){
 const {group,batch}=k
 const frame=group()
 const rear=-.291,span=.59,y=.816
 batch(frame,({bar})=>{
  for(const x of [-.706,.706]){
   for(const z of [rear,rear+span])bar(0x73562c,[x,.36,z],[x,y,z],.014)
   bar(0xb07542,[x,y-.018,rear],[x,y-.018,rear+span],.014)
  }
  bar(0x73562c,[-.706,y,rear],[.706,y,rear],.014)
 })
 const cloth=group([0,y,rear],frame)
 batch(cloth,({put})=>{
  const q=new T.PlaneGeometry(1.403,span,78,16)
  q.rotateX(-pi/2);q.translate(0,0,span/2)
  const a=q.attributes.position
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i),wave=Math.sin(pi*z/span)
   a.setY(i,wave*(.011*Math.cos(24*x+z)-.03*(1-x*x*2.)))
  }
  q.computeVertexNormals()
  const strips=q.toNonIndexed()
  q.dispose()
  for(const [j,c] of [0xe1cb98,0xa34622].entries()){
   const points=[],pos=strips.attributes.position
   for(let i=0;i<pos.count;i+=3){
    const x=Math.abs((pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3)
    if(Number((x>.554&&x<.577)||(x>.606&&x<.657))===j)
     for(let n=i;n<i+3;n++)points.push(pos.getX(n),pos.getY(n),pos.getZ(n))
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.computeVertexNormals();put(g,c)
  }
  strips.dispose()
 })
 const roll=group([0,y+.024,rear],frame)
 batch(roll,({bar,arc})=>{
  bar(0xe1cb98,[-.7,0,0],[.7,0,0],.033)
  bar(0x87522c,[-.76,0,0],[.76,0,0],.017)
  for(const x of [-.62,.62])bar(0x974629,[x-.026,0,0],[x+.026,0,0],.034)
 })
 const tug=group([0,0,0],roll)
 batch(tug,({arc})=>arc(0xb86632,[[-.087,0,0],[-.065,.005,.067],[.062,.006,.067],[.087,0,0]],.011))
 function spread(t){
  cloth.scale.z=Math.max(.001,t)
  roll.position.z=rear+t*span
  roll.children[0].rotation.x=t*span/.033
 }
 return {frame,spread,from:[0,y+.026,rear+.067],to:[0,y+.026,rear+.067+span]}
}
function makeBed(k,root,id='garden'){
 const {group,batch,noise,greens,crop}=k
 batch(root,({box,bar,put,arc})=>{
  for(const sign of [-1,1]){
   for(let i=0;i<3;i++){
    const c=(id==='springbed'?[0x375854,0x537572,0x49706b]:id==='sunbed'?[0x843e2c,0xb86a42,0xb15936]:[0x985523,0xb37942,0xa56a36])[i]
    box(c,[0,.066+.135*i,sign*.39],[1.66,.133,.053])
    box(c,[sign*.793,.066+.135*i,0],[.053,.133,.744])
    for(const edge of [-1,1])bar(ash,[edge*.7,.064+.135*i,sign*.41],[edge*.7,.064+.135*i,sign*.424],.011)
    for(let j=0;j<12;j++){
     const x=noise()*1.28-.69,y=.032+i*.135+.063*noise()
     bar(j%2?0x67452d:0xca8d4f,[x,y,sign*.417],[x+.03+.12*noise(),y+.002,sign*.417],.0013,.0001,4)
    }
   }
   for(const s of [-1,1]){
    const x=sign*.846,z=s*.39,h=s>0?.5:id==='garden'?1.15:.603
    bar(0x87522c,[x,0,z],[x,h,z],.044,.037,8)
    bar(0xe2b681,[x,h,z],[x,h+.008,z],.036)
    for(let n=0;n<3;n++)put(new T.TorusGeometry(.045,.005,5,12),flax,[x,.357+.012*n,z],[pi/2,0,0])
   }
  }
  if(id==='garden')for(let j=-3;j<=3;j++){
   const x=j*.228
   bar(0x73562c,[x,.29,-.313],[x-.014,1.068+.073*noise(),-.4],.012,.007,7)
  }
  if(id==='garden')for(let j=0;j<5;j++)arc(flax,[[-.855,.536+j*.134,-.369],[0,.498+j*.134,-.35],[.855,.536+j*.134,-.37]],.004)
  box(earth,[0,.269,0],[1.525,.04,.734])
 })
 const shelves=group()
 batch(shelves,({box,bar})=>{
  box(0xaa713e,[0,.313,.57],[1.45,.038,.337])
  for(const x of [-.65,.65])bar(0x7b4926,[x,.085,.42],[x,.29,.67],.025)
 })
 const pots=rowX.map((x,i)=>{
  const tray=group([x,.332,.57])
  batch(tray,({pot,bar,put})=>{
   pot(copper,0,0,0,.117,.163);bar(earth,[0,.133,0],[0,.151,0],.104)
   bar(0xc97342,[0,.119,0],[0,.137,0],.119)
   for(let j=0;j<18;j++){
    const a=j*2.4,d=.102*Math.sqrt(j/18)
    put(new T.DodecahedronGeometry(.009),j%5?0x55301f:0xc9a87b,[d*Math.cos(a),.15,d*Math.sin(a)],[a,0,0])
   }
   for(let j=0;j<26;j++){
    const a=2*pi*j/26
    bar(j%2?0xffcc86:0x693422,[.116*Math.cos(a),.127,.116*Math.sin(a)],[.118*Math.cos(a+.029),.134,.118*Math.sin(a+.029)],.0023)
   }
  })
  const selection=new Map()
  function show(id){
    if(!selection.has(id)){
     const stand=group([0,0,0],tray),shoot=group([0,.15,0],stand)
     greens(id,shoot);shoot.scale.setScalar(.48)
     const sample=crop(id,stand,i)
     sample.scale.setScalar(.45)
     sample.rotation.z=crateAngle(id)
     restOn(sample,.01,.162,.064)
     selection.set(id,{stand,shoot})
    }
    for(const [key,f] of selection)f.stand.visible=key===id
    return selection.get(id).shoot
  }
  return {tray,show}
 })
 const snow=batch(root,({box})=>box(0xe2eafa,[0,.399,0],[1.51,.066,.728],[],.026))
 const plants=rowX.map((x,i)=>{
  const plant=group(plantedAt(i)),pool=new Map()
  return {plant,show(id){
   if(!pool.has(id)){
    const f=group([0,0,0],plant)
    const foliage=greens(id,f,i)
    if(id===1||id===2)foliage.rotation.y=2.4*i
    const fruit=move(crop(id,f,i),fruitAt[id])
    pool.set(id,{f,foliage,fruit})
   }
   for(const [key,item] of pool)item.f.visible=id===key
   return pool.get(id)
  }}
 })
 const cover=frostCloth(k,root)
 const soil=tilth(root,rowX)
 const edges=parterre(k,root,id)
 // Keep a record of the actual cut vegetables in their physical positions.
 const basket=group()
 crate(k,basket)
 const packed=rowX.map(()=>new Map())
 function pack(row,show,partial,spent){
   basket.visible=show
   if(show)for(let i=0;i<3;i++){
    const id=row[i],saved=packed[i]
    if(partial&&!taken(partial,i)||spent?.includes(id)){for(const o of saved.values())o.visible=false;continue}
    if(!saved.has(id)){
      const o=crop(id,basket,i);placeInCrate(o,id,i);saved.set(id,o)
    }
    for(const [key,o] of saved)o.visible=key===id
   }
 }
 const api={plants,pots,snow,soil,cover,basket,tick:edges.tick,
  display(page){
   pots.forEach((pot,i)=>{pot.shoot=pot.show(families[page][i])})
  },
  update(s,sky){
   const p=patch(s),row=rowOf(p)
   const partial=p.picked>0&&p.picked<3
   const saved=partial?row:s.lastBasket,show=partial||saved?.length===3&&!p.prepared
   pack(saved,!!show,partial?p:null,partial?p.spent:s.usedBasket)
   edges.update(s,sky)
   cover.frame.visible=!!p.covered
   cover.spread(p.covered?1:0)
   snow.visible=sky.snow>.44&&!p.prepared&&!show
   api.display(s.tray??0)
   const marks=[]
   for(let i=0;i<3;i++){
    const {plant}=plants[i],id=row[i],lost=taken(p,i)
    plant.visible=i<p.count
    pots[i].tray.visible=!show
    pots[i].shoot.visible=p.sown==null
    pots[i].shoot.parent.visible=p.sown==null
    marks[i]=(lost&&rootCrop(id))||(show&&!partial&&rootCrop(saved[i]))?1:p.prepared&&i>=p.count?.76:0
    if(!plant.visible)continue
    const {fruit,foliage}=plants[i].show(id)
    const grown=mature(p,i,s.day),young=p.sown!=null&&s.day>p.sown&&!grown
    plant.scale.setScalar(grown?1:young?.89:p.sown!=null?.74:.59)
    foliage.visible=!(lost&&(rootCrop(id)||id===2))
    fruit.visible=(grown||young)&&!lost
    fruit.scale.setScalar(grown?1:.52)
    // Keep the calyx attached to its pedicel as the fruit fills out.
    if(snap[id])fruit.position.set(...fruitAt[id].map((v,j)=>v+(1-fruit.scale.x)*snap[id][j]))
    if(id===12)fruit.position.y=fruitAt[id][1]*fruit.scale.y
    // A pepper is green on its first morning. Pumpkin and aubergine
    // skins color up on the second day. Leave the seed tray unchanged.
    if(id===7||id===8||id===10){
      const {geometry:g,userData:skin}=fruit
      if(young&&!skin.green){
       const color=skin.ripe=g.getAttribute('color')
       skin.green=color.clone()
       const fresh=new T.Color(id===7?0x86864c:0x799335),c=new T.Color()
       for(let j=0;j<color.count;j++){
        c.fromBufferAttribute(color,j)
        if(c.g<c.r*1.25||c.b>c.g){
          c.lerp(fresh,.77)
          skin.green.setXYZ(j,c.r,c.g,c.b)
        }
       }
      }
      if(skin.green)g.setAttribute('color',young?skin.green:skin.ripe)
    }
   }
   soil.set(p.prepared||show?1:0,marks,sky.rain||p.sown!=null||show?[1,1,1]:p.moist??[0,0,0])
  }}
 return api
}

function restOn(mesh,y,x,z){
 const rot=new T.Matrix4().makeRotationFromEuler(mesh.rotation).scale(mesh.scale)
 // Project the vertices so the tapered stems do not float on the bounding box.
 const a=mesh.geometry.attributes.position,m=rot.elements
 let floor=Infinity
 for(let i=0;i<a.count;i++)floor=Math.min(floor,m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i))
 mesh.position.set(x,y-floor,z)
}
const crateAngle=i=>i===1||i===12?1.51:rootCrop(i)?1.28:i===7?.96:0
function placeInCrate(mesh,id,i){
 mesh.rotation.z=crateAngle(id)
 mesh.rotation.y=[-.083,.1,-.041][i]
 restOn(mesh,.359,rowX[i]*.92,.57)
}
function crate(k,parent){
 k.batch(parent,({bar,box,arc})=>{
  for(let j=-1;j<=1;j++)box(0x96663e,[0,.344,.57+.093*j],[1.32,.024,.089])
  for(const f of [-1,1]){
   for(let j=0;j<2;j++){
    const y=.371+j*.038
    box(0xbf8750,[0,y,.57+f*.135],[1.347,.033,.015])
    box(0xa87342,[f*.657,y,.57],[.021,.036,.262])
    for(let t of [-1,1])bar(0x433936,[t*.625,y,.57+f*.14],[t*.625,y,.57+f*.146],.0041)
   }
   for(const t of [-1,1])box(0x96663e,[f*.625,.39,.57+t*.112],[.036,.103,.029])
   arc(flax,[[f*.64,.402,.491],[f*.685,.487,.52],[f*.685,.487,.62],[f*.64,.402,.65]],.008)
  }
  // Fine shavings cushion the harvest.
  for(let i=0;i<52;i++){
   const x=.55*Math.cos(i*7.14),z=.57+.068*Math.sin(i*13.7)
   const dx=.038+.022*Math.sin(i*5.17),dz=.041*Math.cos(i*2.13)
   bar(i%2?0xc58f4f:0xddbd79,[x-dx,.357,z-dz],[x+dx,.361+.003*Math.cos(i),z+dz],.0015,.0007,4)
  }
 })
}


function circleFire(k,root,scene){
 const {group,batch,noise}=k
 batch(root,({box,bar,arc,put})=>{
  for(let i=0;i<17;i++){
   const a=2*pi*i/17
   const x=.502*Math.cos(a),z=.502*Math.sin(a)
   const h=.073+.046*noise()
   put(new T.DodecahedronGeometry(.132),[0x705c4c,0x65594f,0x493c31,0x877563][i%4],[x,.049,z],[.12,-a,.08],[1.02,h*7.4,.899])
   if(i%3)put(new T.DodecahedronGeometry(.115),i%2?0x897869:0x5f5550,[x,.04+h,z],[.08,-a+.21,.14],[.99,.43,.84])
  }
  bar(0x382c27,[0,-.018,0],[0,.07,0],.51,.475,28)
  for(let i=0;i<10;i++){
   const a=i*2.4,h=.124+.012*i
   bar(i%2?0x35241a:0x653623,[Math.cos(a)*.344,h,Math.sin(a)*.344],[-.121*Math.cos(a),h+.07,.141],.049,.04)
  }
  for(const x of [-.71,.71])bar(ash,[x,-.018,.33],[-x*.14,1.86,-.03],.026,.018)
  bar(ash,[0,0,-.75],[0,1.86,.08],.026,.02)
  for(let j=0;j<6;j++)put(new T.TorusGeometry(.05,.008,6,16),[copper,ash][j%2],[0,1.59+.017*j,0],[pi/2,.12,0])
  for(let j=0;j<12;j++){
   const link=new T.TorusGeometry(.024,.0046,6,13)
   link.scale(.55,1,1);put(link,ash,[0,1.58-.04*j,0],[0,j%2*pi/2,0])
  }
  arc(ash,[[0,1.14,0],[.04,1.106,0],[.004,1.065,0],[-.038,1.098,0]],.008)
  // Splayed legs, pegged through split larch tops. The serving bowls
  // still sit on the same plane above the hearth.
  for(const x of [-.87,.87]){
   for(const s of [-1,1]){
    box(s*x>0?0xb27541:0xbf8750,[x+s*.093,.457,0],[.18,.064,.49],[0,0,0],.009)
    box(0x7b4926,[x,.402,s*.145],[.33,.053,.073],[0,0,0],.007)
    bar(0x755034,[x-.131,.153,s*.18],[x+.131,.153,s*.18],.018,.019)
    for(const t of [-1,1]){
     const u=x+t*.11,z=s*.145
     bar(0x755034,[x+t*.145,-.008,s*.2],[u,.424,z],.024,.036,9)
     bar(0x55301f,[u,.486,z],[u,.49,z],.019,.019,12)
     bar(0x925425,[u,.489,z],[u,.491,z],.016,.016,12)
     put(new T.BoxGeometry(.03,.0014,.004),0x35241a,[u,.491,z],[0,.62*s+t,0])
    }
   }
   bar(0x7b4926,[x,.153,-.183],[x,.153,.183],.016,.016)
  }
 })
 const pot=group()
 batch(pot,({pot,arc,bar,put})=>{
  pot(0x312e2a,0,0,.455,.308,.329,.64)
  put(new T.TorusGeometry(.304,.012,8,48),0x97938c,[0,.784,0],[pi/2,0,0])
  bar(0x221e1a,[0,.465,0],[0,.475,0],.2)
  for(let side of [-1,1])arc(ash,[[side*.294,.714,0],[side*.336,.747,0],[side*.222,.952,0],[0,1.079,0]],.012)
 })
 const soup=group([0,.734,0],pot)
 const finishes=new Map()
 function dress(id){
  if(!finishes.has(id)){
   const meal=group([0,0,0],soup)
   const main=topping(k,meal,id)
   for(let side of [-1,1]){
    const small=main.clone()
    small.position.set(.87*side,-.159,0)
    small.scale.setScalar(.41)
    if(side>0){small.position.y+=.734;small.userData.recipe=id;second.add(small)}
    else meal.add(small)
   }
   finishes.set(id,meal)
  }
  for(const [key,meal] of finishes)meal.visible=key===id
  for(const child of second.children)if(child.userData.recipe!=null)child.visible=child.userData.recipe===id
 }
 const lit=group()
 const flames=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{age:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 st; varying float seed;
  void main(){
    vec4 base=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    st=uv; seed=instanceMatrix[3].x*98.;
    base.xyz+=vec3(position.x*instanceMatrix[0][0],position.y*instanceMatrix[1][1],0.);
    gl_Position=projectionMatrix*base;
  }`,
  fragmentShader:`varying vec2 st; varying float seed; uniform float age;
  void main(){
    float phase=age*6.1+seed;
    float y=st.y*(1.28+.23*sin(phase)+.12*cos(phase*1.81));
    float x=abs(st.x-.5+.14*y*sin(phase-y*6.)+.073*sin(phase*1.4-y*8.));
    float heat=1.-smoothstep(.0,1.,x*2.2+pow(y,1.53));
    vec3 gold=mix(vec3(1.,.109,.005),vec3(1.,.73,.178),heat*heat);
    float edge=(1.-smoothstep(.32,.5,abs(st.x-.5)))*(1.-smoothstep(.69,1.,st.y));
    gl_FragColor=vec4(gold,heat*.78*smoothstep(.0,.22,y)*edge);
  }`
 }),44)
 for(let i=0;i<44;i++){
  const a=i*2.4,d=.32*Math.sqrt(noise()),h=.14+.24*noise()
  const m=new T.Matrix4().makeScale(.08+noise()*.21,h,1)
  flames.setMatrixAt(i,m.setPosition(Math.cos(a)*d,h*.5-.04,Math.sin(a)*d))
 }
 lit.add(flames)
 lit.position.y=.164
 const lamp=new T.PointLight(0xff7c26,0,3.72);lamp.position.set(0,.39,.26);root.add(lamp)
 const sparks=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(16*3),3)
 sparks.setAttribute('position',points)
 const motes=new T.Points(sparks,new T.PointsMaterial({size:.011,color:0xffca66}));motes.frustumCulled=false;lit.add(motes)
 // Keep the guest's crock, spoon, broth and garnish together when the
 // serving leaves the right stool. The other portion stays by the hearth.
 const serve=group(),second=group([0,0,0],serve)
 for(const x of [-.87,.87]){
  batch(x>0?second:serve,({pot,bar})=>{
   pot(x>0?0x55736f:0xc8824e,x,0,.49,.14,.102,.53)
   bar(flax,[x,.548,0],[x+.126,.698,-.051],.01)
  })
 }
 const liquid=batch(serve,({bar})=>{
  bar(0xffffff,[-.87,.56,0],[-.87,.574,0],.114)
  bar(0xffffff,[0,.683,0],[0,.733,0],.263,.268,42)
 })
 liquid.material=new T.MeshStandardMaterial({roughness:.28})
 batch(second,({bar})=>bar(0xffffff,[.87,.56,0],[.87,.574,0],.114)).material=liquid.material
 return {root,lit,pot,soup,serve,second,update(s){
   serve.visible=s.feast===s.day
   lit.visible=serve.visible||!!(s.farm?.heat&&s.fire===s.day)
   second.visible=s.bowlsDay!==s.day
   soup.visible=serve.visible
   if(serve.visible)dress(Math.max(0,suppers.indexOf(s.supper)))
   liquid.material.color.set(broths[suppers.indexOf(s.supper)]??0xb16b29)
  },tick(t){
   lamp.intensity=lit.visible?1.8+.22*Math.sin(t*12)+.15*Math.sin(21*t):0
   if(!lit.visible)return
   flames.material.uniforms.age.value=t
   for(let i=0;i<points.count;i++){
    const f=(t*.43+i*.18)%1
    points.setXYZ(i,.35*Math.cos(i*17+f*.81),.1+.71*f,.31*Math.sin(i*17)+.083*f)
   }
   points.needsUpdate=true
  }}
}
export function homestead({scene,block,spot}){
 const base=([x,z],name)=>{
  const g=new T.Group();g.position.set(x,0,z);g.name=name;scene.add(g);return g
 }
 const bed=base(orto,'Orto · kitchen garden'),pit=base(hearth,'Supper on the meadow')
 block(orto[0]-.90,orto[1]-.44,orto[0]+.90,orto[1]+.74,null,bed)
 block(hearth[0]-.69,hearth[1]-.73,hearth[0]+.69,hearth[1]+.55,null,pit)
 for(let k of [-.87,.87])block(hearth[0]+k-.178,hearth[1]-.23,hearth[0]+k+.178,hearth[1]+.24,null,pit)
 spot('garden',orto[0],.58,orto[1],'Kitchen garden','Tend the raised bed')
 spot('tripod',hearth[0],.87,hearth[1],'The tripod fire','Cook by the embers')
 const plot=makeBed(kit(bed),bed),fire=circleFire(kit(pit),pit,scene)
 const rows={garden:{plot,bed}}
 for(const {at:[x,z],id,name} of plots.slice(1)){
   spot(id,x,.56,z,name,'Finish the raised bed')
   const frame=base([x,z],name)
   block(x-.9,z-.46,x+.9,z+.74,null,frame)
   const k=kit(frame)
   const timber=siteFrame(k,frame,id)
   const bed=k.group()
   rows[id]={bed,timber}
 }
 return {bed,plot,rows,fire,update(s,sky){
   bed.visible=!s.farm||s.farm.cargo>=3
   pit.visible=!s.farm||s.farm.heat>=1
   plot.update(s,sky);fire.update(s)
   for(const {id} of plots.slice(1)){
    const row=rows[id],slot=readBed(s,id)
    row.bed.parent.visible=bed.visible
    row.timber.display(slot)
    row.bed.visible=!!slot.built
    if(slot.built){
      row.plot??=makeBed(kit(row.bed),row.bed,id)
      row.plot.update(slot,sky)
    }
   }
 },tick(t){
   fire.tick(t);plot.tick(t)
   for(const {id} of plots.slice(1)){
    const row=rows[id]
    if(row.bed.visible)row.plot.tick(t)
    row.timber.tick(t)
   }
 }}
}
function slide(o,a,b,p,d,h=.14){
 o.position.lerpVectors(V(...a),V(...b),p)
 o.position.y+=Math.sin(p*pi)*h
 if(d)o.position.add(d)
}
function garden(r){
 const s=r.state,row=rowState(s,r.id),p=row.patch??=fresh()
 const {plot}=r.game.places.rows[r.id],k=kit(r.root)
 const [x,z]=byId[r.id].at
 const warm=r.id==='sunbed',ripening=i=>warm?1:nights(i)
 r.root.position.set(x,0,z)
 const look=()=>r.view([.035,1.96,1.821],[0,.406,.128],ripe(readBed(s,r.id))?40:44)
 look();if(!r.offsetCover)r.light([-.55,1.38,.7],.87,2.95)
 const update=()=>{plot.update(readBed(s,r.id),r.game.weather());r.save()}
 const done=()=>r.tween(.48,null,()=>r.finish(p.fruit))
 if(r.ingredient==='cloth'||p.covered){
  const laying=!p.covered,cover=plot.cover
  cover.frame.visible=true
  // Include the three harvest gestures when lifting the cover on a ripe bed.
  if(r.ingredient==='cloth')r.total=1
  else {r.offset=p.picked;r.total=4-p.picked}
  r.step({from:laying?cover.from:cover.to,to:laying?cover.to:cover.from,
   hint:laying?'Unroll the cloth over the tender leaves':'Roll the cloth back toward the trellis',
   fx:'leaves',surface:'wool',move:t=>cover.spread(laying?t:1-t),done(){
    if(p.covered&&s.day>p.sown)p.sheltered=true
    p.covered=laying;update()
    if(r.ingredient==='cloth')r.finish(laying)
    else {r.offsetCover=1;garden(r)}
   }})
  return
 }
 const ready=available(p,s.day)
 if(ready.length){
  r.hide(plot.basket)
  crate(k,r.root)
  for(const pot of plot.pots)r.hide(pot.tray)
  r.inspectBed=true
  const harvest=[]
  for(let i=0;i<3;i++){
   const id=variety(p,i)
   if(!taken(p,i)&&!ready.includes(i))continue
   const o=k.crop(id,r.root,i)
   placeInCrate(o,id,i)
   if(taken(p,i)){o.visible=!p.spent?.includes(id);continue}
   const dest=o.position.toArray(),rot=o.rotation.clone()
   const {fruit,foliage}=plot.plants[i].show(id)
   r.hide(fruit)
   const start=V(...plantedAt(i)).add(V(...fruitAt[id])).toArray()
   move(o,start);o.rotation.set(0,0,0)
   const root=rootCrop(id),cut=id===2||id===9||id===10
   const resetLeaves=()=>{foliage.rotation.z=0;foliage.scale.y=1}
   r.cleanup(resetLeaves)
   // A small hooked pruning blade follows the cut across the crown. The
   // direction follows the hand so either end of the bed is accessible.
   const hook=cut?k.group(start):null
   if(hook){
    hook.visible=false
    k.batch(hook,({put,bar,oval})=>{
     const shape=new T.Shape()
     shape.moveTo(-.068,.002)
     shape.bezierCurveTo(-.054,.057,.012,.062,.052,.019)
     shape.quadraticCurveTo(.032,.028,.005,.013)
     shape.lineTo(-.068,-.007);shape.closePath()
     put(new T.ExtrudeGeometry(shape,{depth:.004,bevelSize:.0016,bevelThickness:.0012,bevelSegments:2}),0xc7ccc4,[0,0,0],[-.83,0,.18])
     bar(0x91542b,[-.193,-.016,0],[-.063,0,0],.016,.012,18)
     oval(0x8b4b23,[-.191,-.016,0],[.018,.018,.018])
     bar(0xd7a953,[-.079,-.002,0],[-.059,0,0],.016,.015,16)
     for(const x of [-.102,-.181])oval(0xf3c975,[x,(x+.073)*.127+.008,.011],[.0037,.004,.004])
    })
   }
   const verb=root?'Pull up':cut?'Sweep across the stem of':'Roll sideways to pick'
   const label=verb+' the '+short[id].toLowerCase()+' · or drag to the crate'
   let roll=0
   harvest.push({i,id,root,cut,foliage,from:start,to:dest,label,
    flex(t,side=0){
     roll=side
     if(hook){
       hook.scale.set(1,1,1)
       hook.visible=!!side&&t>0
       hook.scale.x=side||1
       const neck=id===9?.126:id===10?.082:-.024
       hook.position.set(start[0]+(t-.52)*.17*side,start[1]+neck+.026*t,start[2]+.021)
       hook.rotation.z=side*(.31-.52*t)
     }
     if(root)plot.soil.pull(i,.47*t)
     o.position.set(...start)
     const flex=Math.sin(pi*t)
     // A little give before the soil breaks, and a recoil in the bent stem.
     const strain=(root?.096:cut?.024:.056)*flex
     foliage.rotation.z=(side||1)*(root?.21:cut?-.14:-.32)*flex
     foliage.scale.y=1+(root?.24:cut?-.12:.13)*flex
     o.scale.set(1-strain,1+strain,1-strain)
     o.position.y+=(root?.054:.041)*t+(root?.063:.04)*t**4
     if(root)o.position.x+=.013*Math.sin(8*t)*flex
     o.rotation.z=(root?.225:.12)*Math.sin(t*4.6);o.rotation.y=root?0:t*.9
     if(side){
      o.position.x+=side*(cut?.068:.03)*t
      o.rotation.z-=side*(cut?.25:.52)*t
      o.rotation.y=side*(cut?.24:1.56)*t
      if(cut)o.position.y-=.024*t
     }
    },move(t,d){
     resetLeaves()
     o.scale.setScalar(1)
     slide(o,start,this.to,t,d,root?.286:.208)
     const sway=Math.sin(t*pi)
     o.rotation.z=rot.z*t+.27*sway
     o.rotation.y=rot.y*t+(root?.07:.88)*sway
     if(hook){
       hook.visible=!!roll&&!!d&&t<.27
       hook.scale.y=hook.scale.z=1-Math.min(1,t/.27)
       if(!hook.visible)hook.scale.set(1,1,1)
     }
     if(roll&&d){
       const back=(1-t)**4
       o.position.x+=roll*(cut?.068:.03)*back
       o.rotation.z-=roll*(cut?.25:.52)*back
       o.rotation.y+=roll*(cut?.24:1.56)*back
     }
     if(!d)roll=0
    },
    settle(t){
     o.position.set(...dest)
     o.position.y+=.016*Math.sin(t*pi*2)**2*(1-t)
     o.rotation.z=rot.z+.057*Math.sin(t*pi*2)*(1-t)
    }})
  }
  const crumbs=Array.from({length:15},(_,j)=>{
   const o=r.mesh(new T.DodecahedronGeometry(.004+.006*k.noise()),r.mat([earth,0x906441,0x654322][j%3]))
   o.visible=false;return o
  })
  function scatter(i){
   r.tween(.46,t=>crumbs.forEach((o,j)=>{
    o.visible=t<.95
    const f=t*(.78+j%4*.14),a=j*2.4
    o.position.set(rowX[i]+(.037+.086*f)*Math.cos(a),.419+.14*Math.sin(pi*f)-f*.105,-.084+(.023+f*.097)*Math.sin(a))
    o.rotation.set(j+t*5,a,t*7)
   }))
  }
  r.offset=0
  r.total=harvest.length+(r.offsetCover||0)
  const collect=()=>{
   let pulled=false,loose=false,q=harvest[0]
   const lift=up=>{
    if(pulled===up)return
    pulled=up
    if(up){
      r.sound(q.root?'root':q.cut?'snip':'leaves',q.root?.81:.57,{pan:rowX[q.i],wet:1})
      if(q.root)scatter(q.i)
    }
    if(q.root||q.id===2)q.foliage.visible=!up
    if(q.root)plot.soil.pull(q.i,up?1:0)
    r.game.renderer.shadowMap.needsUpdate=true
   }
   r.step({mode:'place',from:q.from,to:q.to,grips:true,
    choices:()=>harvest,choose:item=>{q=item},
    hint:harvest.length===1?q.label:harvest.every(o=>o.root)?'Lift a ripe root or drag it into the crate':
     harvest.every(o=>!o.root&&!o.cut)?'Roll fruit sideways or drag it into the crate':
     harvest.every(o=>!o.root)?'Sweep sideways across the stem or drag into the crate':
     'Pull up roots · sweep fruit sideways · or drag to the crate',
    sideways:()=>!q.root,
    tug(t,side){q.flex(t,side);if(t>=1){loose=true;lift(true)}},
    move(t,d){
     if(loose)return
     q.move(t,d)
     if(t>.16)lift(true)
     if(t===0&&!d){lift(false);if(q.root)plot.soil.pull(q.i,0)}
    },
    done(){
     harvest.splice(harvest.indexOf(q),1)
     p.pickedIds??=Array.from({length:p.picked},(_,i)=>i)
     p.pickedIds.push(q.i);p.picked++
     // Credit each variety on the first lift, even in an old partial save.
     p.credited??=[]
     s.recentRow=r.id
     s.grown??={}
     for(const slot of p.pickedIds){
       const id=variety(p,slot)
       if(p.credited.includes(id))continue
       p.credited.push(id)
       const veg=crops[id]
       s.pantry[veg]=(s.pantry[veg]||0)+1;s.grown[id]=(s.grown[id]||0)+1
     }
     if(!harvest.length)r.earn(p.fruit)
     else r.save()
     const putAway=()=>{
      r.sound('crate',q.id===10?.8:.53,{pan:rowX[q.i]})
      r.tween(.23,t=>q.settle(t))
      if(harvest.length)collect()
      else {r.hint(p.picked===3?'The basket is full':'The smaller plants can stay a little longer');done()}
     }
     if(!loose)return putAway()
     r.tween(.47,t=>q.move(t*t*(3-2*t),V(0,.107*(1-t)+.026*Math.sin(pi*t),0)),putAway)
    }})
  }
  collect()
  return
 }
 r.offset=(p.prepared?1:0)+p.count
 const auto=r.id==='springbed'||r.game.weather().rain||s.water===s.day&&s.melt!==s.day&&s.drawn!==s.day
 r.total=(auto?4:5)-r.offset
 const labels=[],cache=new Map()
 let removeTray,changeTray,selected=[],page=row.tray??0
 const toScreen=new T.Vector3()
 const labelAt=(j,point,label)=>{
   const b=labels[j]??document.createElement('div')
   if(!labels[j]){b.className='shelfName';r.layer.append(b);labels[j]=b}
   b.textContent=label
   toScreen.set(...point)
   r.root.localToWorld(toScreen).project(r.camera)
   b.style.transform='translate(-50%,0) translate('+Math.round((toScreen.x+1)*innerWidth*.5)+'px,'+Math.round((1-toScreen.y)*innerHeight*.5)+'px)'
 }
 function display(){
  plot.display(page)
  if(!cache.has(page))cache.set(page,families[page].map((id,j)=>{
   const from=[rowX[j],.49,.57],sprout=k.group(from)
   k.greens(id,sprout);sprout.scale.setScalar(.49)
   k.batch(sprout,({bar,arc})=>{
    bar(earth,[0,-.14,0],[0,0,0],.073,.113)
    for(let n=0;n<13;n++){
      const a=n*2.4
      arc(n%3?0xc29d67:0xf0d997,[[.109*Math.sin(a),-.005,.109*Math.cos(a)],[.097*Math.sin(a+.23),-.055,.097*Math.cos(a+.23)],[.069*Math.sin(a),-.149,.069*Math.cos(a)]],.0015)
    }
   })
   return {id,j,from,sprout}
  }))
  for(const [key,set] of cache)for(const q of set){
    q.sprout.visible=key===page
    if(key===page){move(q.sprout,q.from);plot.pots[q.j].shoot.visible=false}
  }
  selected=cache.get(page)
 }
 function plant(){
  if(p.count===3){
   removeTray?.();labels.forEach(b=>b.remove());selected=[]
   for(const pot of plot.pots)pot.shoot.visible=false
   const water=()=>{
     p.sown=s.day
     if(warm)p.sheltered=true
     p.moist=[1,1,1];update();done()
   }
   if(r.id==='springbed'){
    r.hint('A little rain under every leaf')
    const {timber}=r.game.places.rows[r.id]
    timber.drops.visible=true
    r.sound('water',.67)
    r.tween(1.27,t=>plot.soil.wet([t,t,t]),water)
   }
   else if(auto){r.sound('water',.61);water()}
   else irrigate(r,k,plot,p,water)
   return
  }
  const n=p.count,to=plantedAt(n)
  let choices=[],current
  function load(){
   display()
   choices=selected.map(({id,j,from,sprout})=>({
    i:id,from,to,sprout,label:crops[id]+' · '+ripening(id)+(ripening(id)===1?' night':' nights'),
    move(t,d){slide(sprout,from,to,t,d,.244)}
   }))
   // The last variety stays nearest the player's hand for single rows.
   const keep=choices.findIndex(q=>q.i===p.row?.at(-1))
   if(keep>0)choices.unshift(...choices.splice(keep,1))
   current=choices[0]
  }
  load()
  changeTray=i=>{page=row.tray=i;r.save();load();r.regrip(current)}
  if(!removeTray){
   removeTray=leafThrough(r,families,page,i=>racks[i],i=>changeTray(i))
   r.update(()=>{
    selected.forEach(({id,j})=>labelAt(j,[rowX[j],.319,.727],short[id]+(innerWidth<630?'\n':'  ·  ')+ripening(id)+(ripening(id)===1?' night':' nights')))
   })
  }
  r.step({mode:'place',grips:true,choices:()=>choices,choose:q=>{current=q},
   from:current.from,to,hint:n?'Plant another seedling · mix the row as you like':'Choose a pot · turn the tray for more varieties',
   move:(t,d)=>current.move(t,d),done(){
    for(const c of choices)c.sprout.visible=false
    p.row??=rowOf(p)
    p.row.push(current.i)
    p.count++;p.fruit=p.row[0];update()
    r.sound('soil',.65,{pan:rowX[n]})
    r.tween(.168,null,plant)
   }})
 }


 if(p.prepared)plant()
 else{
  plot.basket.visible=false
  for(const pot of plot.pots)pot.tray.visible=true
  const snow=r.game.weather().snow>.44;plot.snow.visible=snow
  const fork=k.group()
  k.batch(fork,({bar,box})=>{
   bar(0xb07542,[0,.056,0],[.082,.311,.23],.02,.024)
   bar(copper,[0,.049,0],[.015,.108,.045],.023)
   box(zinc,[0,.056,0],[.174,.024,.029])
   for(let j=-2;j<=2;j++)bar(0x433936,[j*.038,.057,0],[j*.038,-.032,-.027],.007,.004)
   if(snow)box(zinc,[0,.026,0],[.238,.095,.016])
  })
  const dirt=[0x72472b,0x55351f,0x6d4c38].map(c=>r.mat(snow?0xf4ffff:c))
  const tilth=Array.from({length:36},(_,j)=>{
   const o=r.mesh(new T.DodecahedronGeometry(.018+k.noise()*.017),dirt[j%3],[-.59+.033*j,.38,-.1])
   o.rotation.set(j*.7,j*.42,j)
   o.scale.y=.52
   return o
  })
  let last=0
  r.step({from:[-.59,.44,-.08],to:[.58,.44,-.08],hint:snow?'Push back the snow to expose the soil':'Draw a furrow across the dark soil',surface:'gravel',move(t){
   plot.soil.till(t)
   fork.position.set(-.59+t*1.17,.39+.006*Math.sin(t*86),-.085)
   if(t>last+.14){last=t;r.sound(snow?'snow':'soil',.51,{pan:t-.5})}
   for(const [j,m] of tilth.entries()){
    const f=Math.min(1,Math.max(0,t*36-j))
    m.position.y=.364+f*.017+.041*Math.sin(f*pi)
    m.position.z=-.1+((j%2?.105:-.081)+.042*Math.cos(j*1.72))*f
   }
   if(snow){plot.snow.scale.x=Math.max(.001,1-t);plot.snow.position.x=.76*t}
  },done(){
   fork.visible=false;p.prepared=true;plot.snow.visible=false
   plot.snow.scale.x=1;plot.snow.position.x=0;update();plant()
  }})
 }
}

function stew(r){
 const s=r.state,fire=r.game.places.fire
 const k=kit(r.root)
 r.root.position.set(hearth[0],0,hearth[1])
 r.view([-.014,2.014,2.09],[0,.49,.355],52)
 r.light([-.338,1.46,.45],.85,2.6)
 r.hide(fire.serve);r.hide(fire.soup)
 const ingredients=larder(s)
 k.batch(r.root,({box,bar})=>{
  box(0xaf7742,[0,.347,.766],[1.28,.052,.327])
  for(const x of [-.475,.475])bar(0x724d30,[x,-.021,.77],[x,.338,.77],.09,.078)
 })
 const pot=r.mat(0xad6926,{roughness:.24})
 const broth=r.mesh(new T.CylinderGeometry(.264,.25,.038,38),pot,[0,.627,0])
 const herbs=k.group()
 herbs.visible=false
 const fireWas=fire.lit.visible
 fire.lit.visible=true
 r.cleanup(()=>fire.lit.visible=fireWas)
 // A knotted wooden spoon and the matching serving bowl.
 const spoon=k.batch(r.root,({bar,oval})=>{
  oval(0x925425,[0,0,0],shape,[0,0,0],20)
  bar(0xa46732,...handle,.013,.019,16)
  bar(0xd19149,[0,.38,.321],handle[1],.021,.02,16)
 })
 spoon.visible=false
 const base=k.group([.423,.374,.76])
 k.batch(base,({pot})=>pot(0x527571,0,0,0,.156,.11,.54))
 const serving=r.mesh(new T.CylinderGeometry(.137,.092,.06,36),pot,[0,.073,0],base)
 serving.visible=false
 // The board holds three actual ingredients at once. A larger pantry
 // uses additional boards without overlapping the bowl or changing the grips.
 const groups=[]
 for(let a=0;a<ingredients.length;a+=3)groups.push(ingredients.slice(a,a+3))
 const options=groups.map(ids=>ids.map((i,j)=>{
  const dest=[0,.72,0],food=k.crop(i,r.root)
  food.rotation.z=crateAngle(i)
  food.scale.setScalar([1,4,5,6,9,11,12].includes(i)?.75:.92)
  restOn(food,.375,-.462+j*.292,.757)
  const start=food.position.toArray(),size=food.scale.x
  food.visible=false
  return {from:start,to:dest,i,food,label:suppers[i],move(t,d){
   slide(food,start,dest,t,d,.372)
   food.rotation.y=t*pi;food.scale.setScalar(size*(1-.94*Math.max(0,(t-.89)/.11)))
  }}
 }))
 let active,current,choosing=true
 const labels=Array.from({length:3},()=>{
   const b=document.createElement('span')
   b.className='shelfName recipe';r.layer.append(b);return b
 })
 const point=new T.Vector3()
 const intro=()=>active.length===1&&active[0].i===3?'Break the rye bread into the pot':'Choose a supper · slide an ingredient into the pot'
 r.update(()=>{
   if(!choosing)return
   active.forEach((q,j)=>{
     point.set(q.from[0],.366,.941)
     r.root.localToWorld(point).project(r.camera)
     labels[j].style.transform='translate(-50%, 0) translate('+Math.round((point.x+1)*innerWidth*.5)+'px,'+Math.round((1-point.y)*innerHeight*.5)+'px)'
   })
 })

 function load(page){
   if(active)for(const opt of active)opt.food.visible=false
   active=options[page];current=active[0]
   for(const opt of active)opt.food.visible=true
   labels.forEach((b,j)=>{
     b.hidden=!active[j]
     if(!b.hidden)b.textContent=innerWidth<670?short[active[j].i]:active[j].label
   })
   r.total=current.i>=4?4:3
 }
 load(0)
 const putBack=groups.length>1?leafThrough(r,groups,0,()=>'Pantry',page=>{load(page);r.regrip(current);r.refreshCount();r.hint(intro())}):()=>{}
 // Thin backlit curls follow the soup surface as the spoon lifts it.
 const steam=r.mesh(new T.PlaneGeometry(.57,.53),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{age:{value:0}},
  vertexShader:`varying vec2 st;
  void main(){
    st=uv;
    vec4 view=modelViewMatrix*vec4(0.,0.,0.,1.);
    view.xy+=position.xy;
    gl_Position=projectionMatrix*view;
  }`,
  fragmentShader:`varying vec2 st; uniform float age;
  void main(){
    float t=age*1.61;
    float y=st.y,x=st.x-.5;
    float a=0.;
    for(int i=0;i<6;i++){
     float phase=float(i)*3.46+t;
     float q=x+.091*(float(i)-2.5)+y*.102*sin(phase-8.*y)+.035*sin(1.3*phase-4.*y);
     float band=q/(.018+.067*y);
     a+=exp(-band*band)*(.65+.35*cos(phase-11.*y));
    }
    float fade=smoothstep(.0,.16,y)*(1.-smoothstep(.1,1.,y));
    gl_FragColor=vec4(1.,.929,.821,.19*a*fade);
  }`
 }),[0,.9,0])
 let swirl=0,drift
 r.update(t=>{
  herbs.rotation.y=swirl
  steam.material.uniforms.age.value=t
  steam.position.y=broth.position.y+.26
 })
 r.step({mode:'place',grips:true,from:current.from,to:current.to,
   hint:intro(),choices:()=>active,choose:q=>{current=q;r.total=q.i>=4?4:3;r.refreshCount()},move:(t,d)=>current.move(t,d),done:()=>{
   choosing=false;labels.forEach(b=>b.remove())
   const q=current
   putBack()
   for(const o of active)o.food.visible=false
   const color=broths[q.i]
   pot.color.set(color);herbs.visible=q.i<4
   if(q.i<4)topping(k,herbs,q.i)
   else drift=simmer(k,herbs,q.i)
   const garnish=k.group([0,.115,0],base)
   garnish.scale.setScalar(.5);garnish.visible=false
   topping(k,garnish,q.i)
   r.garnish=garnish
   herbs.position.y=.646
   if(q.i>=4){
     r.total=4
     seasonPot(r,k,q.i,()=>{
       r.view([-.014,1.97,1.98],[0,.55,.222],51,r.root,.39)
       r.tween(.41,null,()=>stirIn(q))
     })
   }else stirIn(q)
 }})
 function stirIn(q){
  spoon.visible=herbs.visible=true
  herbs.position.y=broth.position.y+.019
  r.sound('water',.64)
  let lap=0
  r.step({mode:'turn',turns:1.45,from:[0,.75,0],hint:q.i<4?'Stir the '+short[q.i].toLowerCase()+' soup':q.i<=6?'Fold the crushed greens into the broth':q.i<=9?'Stir until the cheese melts':'Swirl the chives through the soup',fx:'simmer',move(t){
   const a=t*pi*3.5
   swirl=-a*.92
   if(t>lap+.24){r.sound('stir',.55,{pan:.23*Math.sin(a)});lap=t}
   broth.position.y=.635+.078*t
   herbs.position.y=broth.position.y+.019
   drift?.(t)
   stir(spoon,t)
  },done(){
   const ladle=r.sphere(pot,[0,.015,0],[.049,.009,.058],spoon)
   const flow=r.mesh(new T.CylinderGeometry(1,.74,1,12),pot)
   flow.visible=false
   r.step({mode:'place',from:spoonStart,to:servingPoint,hint:'Lift a spoonful into the teal bowl',fx:'water',move(t,d){
    scoop(spoon,t,d)
   },done(){
    let sounded=false
    r.tween(1.72,t=>{
     const {fill,stream,length,rotation,center}=serve(spoon,t)
     flow.visible=stream>.01&&length>.001
     flow.position.copy(center)
     flow.quaternion.copy(rotation)
     flow.scale.set(.012*stream,length,.012*stream)
     ladle.visible=fill<.97
     ladle.scale.set(.049*(1-fill),.009,.058*(1-fill))
     serving.visible=fill>0
     const plate=T.MathUtils.smoothstep(fill,.73,1)
     r.garnish.visible=plate>0
     r.garnish.position.y=.012+.0818*fill
     r.garnish.scale.setScalar(.5*Math.sqrt(plate))
     serving.scale.set(.55+.42*fill,1.36*fill,.55+.42*fill)
     serving.position.y=.012+.041*fill
     if(!sounded&&fill>.02){sounded=true;r.sound('stir',.56,{pan:.34})}
    },()=>{
     spoon.visible=false;r.sound('bowl',.65,{pan:.36})
     r.view([.184,.896,1.117],[.418,.475,.76],40,r.root,.47)
     r.hint(suppers[q.i]);r.earn(q.i)
     r.tween(1.36,null,()=>r.finish(q.i))
    })
   }})
  }})
 }
}
export function outside(r){
 if(r.kind==='bowl')return supperGuest(r,kit,topping)
 if(r.kind==='garden'){
  const {plot}=r.game.places.rows[r.id]
  r.cleanup(()=>{
   plot.snow.scale.x=1;plot.snow.position.x=0
   plot.update(readBed(r.state,r.id),r.game.weather())
  })
  garden(r)
 }else stew(r)
}
