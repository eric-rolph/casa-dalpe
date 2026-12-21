import {stir,scoop,serve,spoonStart,servingPoint,handle,shape} from './ladle.js'
import {dressGarden,paintGarden} from './new-texture.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A raised patch, a small open hearth and a shared set of working props.
// Positions are in metres relative to the centre of the frame or hearth.
export const crops=['Ribbed tomatoes','Golden carrots','Red chicory']
export const suppers=['Tomato and bread soup','Carrots with mountain thyme','Radicchio and beans','Rye and toma soup']
export const orto=[-7.42,9.54],hearth=[3.84,8.89]
const broths=[0xb64419,0xd1842b,0x913a32,0xbf8a4b]
const colors=[0xd7451d,0xf7a32c,0x9c2b48,0xd9974e]
const earth=0x563d2a, zinc=0x667670, copper=0xb36135, ash=0x372e2c, flax=0xd8b777
const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const move=(o,p)=>{o.position.set(...p);return o}
const fresh=()=>({prepared:false,count:0,fruit:-1,sown:null,picked:0})
// Older gardens stored only a count and were always picked left to right.
const taken=(p,i)=>p.pickedIds?.includes(i)??(i<p.picked)
export function patch(s){return s.patch||fresh()}
export function ripe(s){const p=patch(s);return p.sown!=null&&s.day>p.sown}
export function gardenName(s){
 const p=patch(s)
 if(ripe(s)&&p.covered)return 'Uncover the harvest'
 if(ripe(s))return 'Pick '+crops[p.fruit].toLowerCase()
 if(p.sown!=null)return 'Growing · sleep to harvest'
 if(p.count===3)return 'Water the roots'
 if(p.count)return 'Plant the next seedling'
 return p.prepared?'Choose a seedling':'Plant the kitchen garden'
}
export function larder(s){
 return [0,1,2,3].filter(i=>i===3||(s.pantry[crops[i]]||0)>0)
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
function kit(root){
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
  if(k===0||k===1)seed=23772+slot*1971
  const result=batch(parent,({oval,leaf,bar,put,arc})=>{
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
    for(let i=0;i<6;i++)leaf(i%2?0x4c7334:0x7a9738,[0,.06,0],i*1.04,.133,.018,.06)
   }else if(k===2){
    oval(0x87203c,[0,.021,0],[.077,.079,.077])
    for(let i=0;i<12;i++){
     const a=i*2.4,x=Math.cos(a),z=Math.sin(a)
     oval(i%2?0x9f3651:0xb33751,[x*.062,.019,z*.062],[.039,.076,.048],[0,-a,-.37])
     bar(0xebc6a7,[x*.074,-.022,z*.074],[x*.11,.073,z*.11],.007,.001)
    }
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
  if(k===0||k===1)seed=previous
  return result
 }
 function greens(k,parent,slot=0){
  return batch(parent,({leaf,bar,oval,arc})=>{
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
   for(let j=0;j<9;j++){
    const a=j*2.4,l=.165+.083*noise()
    leaf([0x54823b,0x839b39,0x406d35,0x748d34][j%4],[0,.006,0],a,l,k===1?.029:.054,.34+noise()*.5)
   }
  })
 }
 return {group,batch,crop,greens,noise}
}

const rowX=[-.43,0,.43],fruitAt=[[0,.194,.067],[0,.019,.01],[0,.084,0]]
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
function makeBed(k,root){
 const {group,batch,noise,greens,crop}=k
 batch(root,({box,bar,put,arc})=>{
  for(const sign of [-1,1]){
   for(let i=0;i<3;i++){
    const c=[0x985523,0xb37942,0xa56a36][i]
    box(c,[0,.066+.135*i,sign*.39],[1.66,.133,.053])
    box(c,[sign*.793,.066+.135*i,0],[.053,.133,.744])
    for(const edge of [-1,1])bar(ash,[edge*.7,.064+.135*i,sign*.41],[edge*.7,.064+.135*i,sign*.424],.011)
    for(let j=0;j<12;j++){
     const x=noise()*1.28-.69,y=.032+i*.135+.063*noise()
     bar(j%2?0x67452d:0xca8d4f,[x,y,sign*.417],[x+.03+.12*noise(),y+.002,sign*.417],.0013,.0001,4)
    }
   }
   for(const s of [-1,1]){
    const x=sign*.846,z=s*.39,h=s>0?.5:1.15
    bar(0x87522c,[x,0,z],[x,h,z],.044,.037,8)
    bar(0xe2b681,[x,h,z],[x,h+.008,z],.036)
    for(let n=0;n<3;n++)put(new T.TorusGeometry(.045,.005,5,12),flax,[x,.357+.012*n,z],[pi/2,0,0])
   }
  }
  for(let j=-3;j<=3;j++){
   const x=j*.228
   bar(0x73562c,[x,.29,-.313],[x-.014,1.068+.073*noise(),-.4],.012,.007,7)
  }
  for(let j=0;j<5;j++)arc(flax,[[-.855,.536+j*.134,-.369],[0,.498+j*.134,-.35],[.855,.536+j*.134,-.37]],.004)
  box(earth,[0,.301,0],[1.544,.147,.741])
  for(let i=0;i<520;i++)put(new T.DodecahedronGeometry(.01+noise()*.019),[0x764527,0x55301f,0x85583a,0x41312d,0x564134][i%5],[noise()*1.49-.745,.372,noise()*.68-.34],[noise(),noise(),0],[1,.57,1])
  for(let i=0;i<3;i++)for(let j=0;j<28;j++){
   const a=j*2.4,t=.052+.126*noise(),x=rowX[i]+Math.cos(a)*t
   put(new T.DodecahedronGeometry(.011+noise()*.027),j%3?earth:0x41312d,[x,.376,-.084+Math.sin(a)*t],[a,a,0],[1,.45+noise()*.36,.88])
  }
 })
 const shelves=group()
 batch(shelves,({box,bar})=>{
  box(0xaa713e,[0,.313,.57],[1.45,.038,.337])
  for(const x of [-.65,.65])bar(0x7b4926,[x,.085,.42],[x,.29,.67],.025)
 })
 const pots=rowX.map((x,i)=>{
  const tray=group([x,.332,.57])
  batch(tray,({pot,bar})=>{
   pot(copper,0,0,0,.117,.163);bar(earth,[0,.133,0],[0,.151,0],.104)
   bar(0xc97342,[0,.119,0],[0,.137,0],.119)
  })
  const shoot=group([0,.15,0],tray)
  greens(i,shoot);shoot.scale.setScalar(.49)
  const sample=crop(i,tray)
  sample.scale.setScalar(.56);sample.position.set(.157,i===1?.054:.038,.058)
  if(i===1)sample.rotation.z=.98
  return {tray,shoot}
 })
 const snow=batch(root,({box})=>box(0xe2eafa,[0,.392,0],[1.53,.055,.737],[],.018))
 const plants=rowX.map((x,i)=>{
  const plant=group(plantedAt(i))
  const foliage=[0,1,2].map(j=>{
   const leaves=greens(j,plant,i)
   if(j===0)return leaves
   leaves.rotation.y=2.4*i
   leaves.scale.set(.96+.042*i,1.08-.065*i,.97+.02*i)
   return leaves
  })
  const fruit=[0,1,2].map(j=>move(crop(j,plant,i),fruitAt[j]))
  const hollow=batch(root,({oval,put})=>{
   oval(0x201510,[x,.384,-.074],[.053,.005,.049])
   for(let n=0;n<13;n++){
    const a=n*2.4+i,r=.052+.006*Math.sin(3*a)
    put(new T.DodecahedronGeometry(.013+.005*Math.cos(a*7)),n%3?0x55301f:earth,
     [x+r*Math.cos(a),.386,-.074+r*Math.sin(a)],[a,0,a],[1,.65,1])
   }
  })
  hollow.visible=false
  return {plant,fruit,foliage,hollow}
 })
 const wet=rowX.map((x,i)=>batch(root,({put})=>{
  // Water follows the furrow, feathering into dry earth among the clods.
  const damp=new T.PlaneGeometry(.49,.426,24,18).rotateX(-pi/2)
  const p=damp.attributes.position,col=new T.BufferAttribute(new Float32Array(p.count*3),3)
  const dry=new T.Color(earth),moist=new T.Color(0x31211a),c=new T.Color()
  for(let j=0;j<p.count;j++){
   const u=p.getX(j),v=p.getZ(j),d=Math.hypot(u*.79,v+.04*Math.sin(u*17+i))
   const edge=d+.022*Math.cos(37*u+48*v)+.037*noise()
   const strength=1-T.MathUtils.smoothstep(edge,.066,.197)
   p.setY(j,.371+.011*strength+.004*noise()*strength)
   c.copy(dry).lerp(moist,strength)
   col.setXYZ(j,c.r,c.g,c.b)
  }
  damp.computeVertexNormals();damp.setAttribute('color',col)
  put(damp,0x31211a,[x,0,-.084])
 }))
 const cover=frostCloth(k,root)
 return {plants,pots,snow,wet,cover,update(s,sky){
  const p=patch(s),grown=ripe(s)
  cover.frame.visible=!!p.covered
  cover.spread(p.covered?1:0)
  snow.visible=sky.snow>.44&&!p.prepared
  for(let i=0;i<3;i++){
   const {plant,fruit,foliage,hollow}=plants[i]
   const picked=grown&&taken(p,i)
   hollow.visible=picked&&p.fruit===1
   plant.visible=i<p.count
   plant.scale.setScalar(grown?1:p.sown!=null?.7:.49)
   pots[i].shoot.visible=!p.count
   wet[i].visible=p.sown!=null||sky.rain
   for(let j=0;j<3;j++){
    foliage[j].visible=p.fruit===j&&!(picked&&j===1)
    fruit[j].visible=grown&&p.fruit===j&&!picked
   }
  }
 }}
}

function garnish(i,a,d,h,box,oval){
 const p=[d*Math.cos(a),h+.002*Math.cos(i),d*Math.sin(a)]
 const turn=[.34*Math.sin(i),a,.2*Math.cos(i*.72)]
 if(i%7===0||i%7===4)box(i%2?0xeeac5b:0xc58036,p,[.036,.025,.027],turn,.005)
 else if(i%3===0)oval(0x7b8629,p,[.011,.005,.026],turn)
 else oval(i%2?0xcb4c24:0xf6da96,p,[.009+.005*Math.cos(i),.008,.016],turn,10)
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
 const soup=batch(pot,({box,oval})=>{
  for(let i=0;i<82;i++){
   const a=i*2.4,d=Math.sqrt(noise())*.234
   garnish(i,a,d,.733,box,oval)
  }
 })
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
 const serve=group()
 batch(serve,({pot,bar,oval})=>{
  for(const x of [-.87,.87]){
   pot(x>0?0x55736f:0xc8824e,x,0,.49,.14,.102,.53)
   oval(0x7a8634,[x,.576,0],[.021,.004,.038])
   bar(flax,[x,.548,0],[x+.126,.698,-.051],.01)
  }
 })
 const liquid=batch(serve,({bar})=>{
  for(const x of [-.87,.87])bar(0xffffff,[x,.56,0],[x,.574,0],.114)
  bar(0xffffff,[0,.683,0],[0,.733,0],.263,.268,42)
 })
 liquid.material=new T.MeshStandardMaterial({roughness:.28})
 return {root,lit,pot,soup,serve,update(s){
   lit.visible=serve.visible=s.feast===s.day
   soup.visible=lit.visible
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
 block(orto[0]-.90,orto[1]-.44,orto[0]+.90,orto[1]+.74)
 block(hearth[0]-.69,hearth[1]-.73,hearth[0]+.69,hearth[1]+.55)
 for(let k of [-.87,.87])block(hearth[0]+k-.178,hearth[1]-.23,hearth[0]+k+.178,hearth[1]+.24)
 spot('garden',orto[0],.58,orto[1],'Kitchen garden','Tend the raised bed')
 spot('tripod',hearth[0],.87,hearth[1],'The tripod fire','Cook by the embers')
 const plot=makeBed(kit(bed),bed),fire=circleFire(kit(pit),pit,scene)
 return {bed,plot,fire,update(s,sky){plot.update(s,sky);fire.update(s)},tick:fire.tick}
}
function pickStep(r,choices,hint,fn,mode='place'){
 let current=choices[0]
 r.step({mode,grips:true,choices:()=>choices,choose:q=>{current=q},hint,...current,
   move:(p,d)=>current.move(p,d),done:()=>fn(current)})
}
function slide(o,a,b,p,d,h=.14){
 o.position.lerpVectors(V(...a),V(...b),p)
 o.position.y+=Math.sin(p*pi)*h
 if(d)o.position.add(d)
}
function garden(r){
 const s=r.state,p=s.patch??=fresh()
 const {plot}=r.game.places,k=kit(r.root)
 r.root.position.set(orto[0],0,orto[1])
 const look=()=>r.view([.035,1.87,1.689],[0,.395,.142],43)
 look();r.light([-.55,1.38,.7],.74,2.95)
 const update=()=>{plot.update(s,r.game.weather());r.save()}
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
    p.covered=laying;update()
    if(r.ingredient==='cloth')r.finish(laying)
    else {r.offsetCover=1;garden(r)}
   }})
  return
 }
 if(ripe(s)){
  k.batch(r.root,({bar,box})=>{
   box(0x96663e,[0,.344,.57],[1.237,.024,.287])
   for(let f of [-1,1]){
    box(0xbf8750,[0,.388,.57+f*.125],[1.247,.093,.02])
    box(0xa87342,[f*.612,.388,.57],[.021,.094,.24])
   }
  })
  for(const pot of plot.pots)r.hide(pot.tray)
  const harvest=[]
  const dest=i=>[rowX[i],[.419,.402,.411][p.fruit],.57]
  for(let i=0;i<3;i++){
   const o=k.crop(p.fruit,r.root,i)
   r.hide(plot.plants[i].fruit[p.fruit])
   const start=V(...plantedAt(i)).add(V(...fruitAt[p.fruit])).toArray()
   if(taken(p,i)){
    move(o,dest(i))
    if(p.fruit===1)o.rotation.z=1.5
    continue
   }
   move(o,start)
   harvest.push({i,from:start,to:dest(i),label:['Tug the tomato up','Pull the carrot up','Lift the chicory'][p.fruit]+' or drag it into the crate',
   flex(t){
    o.position.set(...start)
    o.position.y+=.025*t+.045*t**4
    o.rotation.z=.12*Math.sin(t*4.6)
   },move(t,d){
    slide(o,start,this.to,t,d,.21);o.rotation.z=p.fruit===1?1.5*t:.33*Math.sin(t*pi)
   }})
  }
  r.offset=p.picked
  r.total=3-p.picked+(r.offsetCover||0)
  const collect=()=>{
   let pulled=false,loose=false,q=harvest[0]
   const lift=up=>{
    if(pulled===up)return
    pulled=up
    if(up)r.sound('root',.83,{pan:rowX[q.i]})
    if(p.fruit!==1)return
    const bed=plot.plants[q.i]
    bed.foliage[1].visible=!up
    bed.hollow.visible=up
    r.game.renderer.shadowMap.needsUpdate=true
   }
   r.step({mode:'place',from:q.from,to:q.to,fx:'leaves',grips:true,
   choices:()=>harvest,choose:item=>{q=item},
   hint:harvest.length===1?q.label:'Pull up any ripe crop or drag it into the crate',
   tug(t){
    q.flex(t)
    if(t>=1){loose=true;lift(true)}
   },move(t,d){
    if(loose)return
    q.move(t,d)
    if(t>.18)lift(true)
    if(t===0&&!d)lift(false)
   },
    done(){
     harvest.splice(harvest.indexOf(q),1)
     p.pickedIds??=Array.from({length:p.picked},(_,i)=>i)
     p.pickedIds.push(q.i)
     p.picked++
     if(p.picked===3)r.earn(p.fruit)
     else r.save()
     const putAway=()=>{
      r.sound('crate',.57,{pan:rowX[q.i]})
      if(p.picked===3)done()
      else collect()
     }
     if(!loose)return putAway()
     r.tween(.46,t=>{
      const u=t*t*(3-2*t)
      q.move(u,V(0,.07*(1-t)+.045*Math.sin(pi*t),0))
     },putAway)
    }})
  }
  if(p.picked===3)done();else collect()
  return
 }
 r.offset=(p.prepared?1:0)+p.count
 r.total=(r.game.weather().rain||s.water===s.day?4:5)-r.offset
 const can=()=>{
  r.view([.26,1.86,1.98],[.054,.643,.05],47,r.root,.001)
  const vessel=k.group(),stream=r.group()
  k.batch(vessel,({bar,arc,pot})=>{
   pot(zinc,0,0,0,.126,.24,.94)
   bar(zinc,[-.091,.038,0],[-.265,.243,0],.042,.018)
   bar(copper,[-.265,.243,0],[-.295,.279,0],.02,.045)
   arc(zinc,[[.087,.039,0],[.198,.08,0],[.201,.181,0],[.094,.215,0]],.013)
   arc(zinc,[[0,.21,-.11],[0,.346,-.08],[0,.346,.077],[0,.21,.11]],.012)
   bar(0x456d76,[0,.21,0],[0,.216,0],.109)
  })
  const water=r.mat(0xa8dded,{transparent:true,opacity:.68})
  const drops=Array.from({length:64},()=>r.sphere(water,[0,0,0],[.005,.027,.005],stream))
  let t=0
  const pour=()=>{
   vessel.rotation.z=.24+Math.min(1,t*9,(1-t)*8)*1.31
   vessel.position.set(-.183+t*.89,1.088,-.045)
   const tip=V(-.295,.279,0).applyQuaternion(vessel.quaternion).add(vessel.position)
   stream.visible=t>.038&&t<.955
   if(t>0)for(let i=0;i<3;i++)if(t>.07+i*.33)plot.wet[i].visible=true
   return tip
  }
  r.update(time=>{
   const tip=pour()
   drops.forEach((o,i)=>{
    const f=(time*2.7+i*.461)%1
    o.position.set(tip.x-.079*f+.077*Math.cos(i*2.21)*f,tip.y-(tip.y-.385)*f*f,tip.z+.075*Math.sin(i*2.21)*f)
   })
  })
  let audio=-1
  r.step({mode:'drag',from:[-.19,1.1,0],to:[.642,1.1,0],hint:'Sweep the can slowly across the three roots',move(v){
    t=v;pour()
    if(t>0&&Math.min(2,Math.floor(t*3))>audio){audio=Math.min(2,Math.floor(t*3));r.sound('sprinkle',.66,{pan:t-.5})}
   },done(){p.sown=s.day;update();done()}})
 }
 function plant(){
  if(p.count===3){
   if(r.game.weather().rain||s.water===s.day){p.sown=s.day;update();r.sound('water',.61);done()}
   else can()
   return
  }
  const n=p.count
  const choices=(n?[p.fruit]:[0,1,2]).map(i=>{
   const from=[rowX[i],.49,.57],to=plantedAt(n)
   const sprout=k.group(from)
   k.greens(i,sprout);sprout.scale.setScalar(.49)
   k.batch(sprout,({bar})=>bar(earth,[0,-.14,0],[0,0,0],.073,.113))
   r.hide(plot.pots[i].shoot)
   return {from,to,label:crops[i]+' · set the roots in the soil',i,sprout,move(t,d){slide(sprout,from,to,t,d,.255)}}
  })
  pickStep(r,choices,n?'Set the next '+['tomato','carrot','chicory'][p.fruit]+' seedling':'Choose a pot · tomatoes, carrots or red chicory',q=>{
   for(const c of choices)c.sprout.visible=false
   p.count++;p.fruit=q.i;update();r.sound('soil',.65,{pan:rowX[n]})
   r.tween(.183,null,plant)
  })
 }
 if(p.prepared)plant()
 else{
  const snow=plot.snow.visible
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
   plot.snow.scale.x=1;plot.snow.position.x=0;r.save();plant()
  }})
 }
}

function stew(r){
 const s=r.state,fire=r.game.places.fire
 const k=kit(r.root)
 r.root.position.set(hearth[0],0,hearth[1])
 r.view([-.014,1.97,1.98],[0,.55,.222],51)
 r.light([-.338,1.46,.45],.85,2.6)
 r.hide(fire.serve);r.hide(fire.soup)
 const ingredients=larder(s)
 const board=k.batch(r.root,({box,bar})=>{
  box(0xaf7742,[0,.347,.766],[1.28,.052,.327])
  for(const x of [-.475,.475])bar(0x724d30,[x,-.021,.77],[x,.338,.77],.09,.078)
 })
 const pot=r.mat(0xad6926,{roughness:.24})
 const broth=r.mesh(new T.CylinderGeometry(.264,.25,.038,38),pot,[0,.627,0])
 const herbs=k.batch(r.root,({box,oval})=>{
  for(let i=0;i<88;i++){
   const a=i*2.4,d=Math.sqrt(k.noise())*.231
   garnish(i,a,d,0,box,oval)
  }
 })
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
 const options=ingredients.map((i,j)=>{
  const start=[-.478+j*.235,[.439,.432,.429,.421][i],.762]
  const dest=[0,.72,0],food=k.crop(i,r.root)
  move(food,start);if(i===1)food.rotation.z=1.2
  return {from:start,to:dest,i,food,label:suppers[i],move(t,d){
   slide(food,start,dest,t,d,.372)
   food.rotation.y=t*pi;food.scale.setScalar(1-.94*Math.max(0,(t-.89)/.11))
  }}
 })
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
 let swirl=0
 r.update(t=>{
  herbs.rotation.y=swirl
  steam.material.uniforms.age.value=t
  steam.position.y=broth.position.y+.26
 })
 r.total=3
 pickStep(r,options,options.length>1?'Choose a supper · bring a harvest or the bread to the pot':'Break the rye bread into the pot',q=>{
  q.food.visible=false
  pot.color.set(broths[q.i]);herbs.visible=true
  spoon.visible=true
  r.sound('water',.64)
  let lap=0
  r.step({mode:'turn',turns:1.45,from:[0,.75,0],hint:'Stir to draw the herbs through the broth',fx:'simmer',move(t){
   const a=t*pi*3.5
   swirl=-a*.92
   if(t>lap+.24){r.sound('stir',.55,{pan:.23*Math.sin(a)});lap=t}
   broth.position.y=.635+.078*t
   herbs.position.y=broth.position.y+.019
   stir(spoon,t)
  },done(){
   const ladle=r.sphere(pot,[0,.015,0],[.049,.009,.058],spoon)
   const flow=r.mesh(new T.CylinderGeometry(1,.74,1,12),pot)
   flow.visible=false
   r.step({mode:'place',from:spoonStart,to:servingPoint,hint:'Lift a spoonful into the green bowl',fx:'water',move(t,d){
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
     serving.scale.set(.55+.42*fill,1.36*fill,.55+.42*fill)
     serving.position.y=.012+.041*fill
     if(!sounded&&fill>.02){sounded=true;r.sound('stir',.56,{pan:.34})}
    },()=>{
     spoon.visible=false;r.sound('bowl',.65,{pan:.36})
     r.tween(.45,null,()=>r.finish(q.i))
    })
   }})
  }})
 })
}
export function outside(r){
 if(r.kind==='garden'){
  const {plot}=r.game.places
  r.cleanup(()=>{
   plot.snow.scale.x=1;plot.snow.position.x=0
   plot.update(r.state,r.game.weather())
  })
  garden(r)
 }else stew(r)
}
