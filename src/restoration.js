// Work in the cabin's coordinates. Each moving assembly is a slice of the same
// non-indexed, vertex-coloured batch that will take its place when we commit.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const pt=v=>v.isVector3?v.clone():V(...v)
const offset=(a,b)=>pt(a).add(pt(b))
const mix=(a,b,u)=>pt(a).lerp(pt(b),u)
const sat=u=>Math.max(0,Math.min(1,u))
const ease=u=>u*u*(3-2*u)
const wave=u=>Math.sin(Math.PI*u)
const sweep=(u,n)=>1-Math.abs((u*n%2)-1)

const BAR=84, FLAT=36, SLATE=150, POT=792

export function setup(r){
 const id=r.id[0],cabin=r.scene.getObjectByName('Baita '+id),site=r.group()
 site.position.copy(cabin.position)
 site.quaternion.copy(cabin.quaternion)
 const parts=cabin.children.filter(m=>m.isMesh&&m.name.startsWith(r.id+'/'))
 const saved=r.state.build[r.id],show=n=>r.game.preview(id,r.kind,n)
 r.cleanup(()=>show(saved))
 const cuts=n=>{
  show(n)
  return Object.fromEntries(parts.map(o=>[o.name.split('/')[1],o.geometry.drawRange.count]))
 }
 const start=cuts(r.level),end=cuts(r.level+1),pieces=[]
 show(r.level)
 const count=key=>end[key]-start[key]
 function piece(key,first=0,n=count(key)-first,parent=site){
  const o=parts.find(o=>o.name.endsWith('/'+key))
  const geo=new T.BufferGeometry(),s=start[key]+first
  for(const [name,attr] of Object.entries(o.geometry.attributes)){
   const k=attr.itemSize
   geo.setAttribute(name,new T.BufferAttribute(attr.array.slice(s*k,(s+n)*k),k))
  }
  const m=r.mesh(geo,o.material,[0,0,0],parent)
  m.userData.borrowed=true
  r.cleanup(()=>geo.dispose())
  return m
 }
 function bundle(...ranges){
  const group=r.group([0,0,0],site)
  for(const item of ranges){
   const [key,i=0,n=count(key)-i]=typeof item==='string'?[item]:item
   piece(key,i,n,group)
  }
  return group
 }
 const stages=[]
 function step(spec,enter,exit){stages.push({spec,enter,exit})}
 function next(){
  if(!stages.length){
   if(r.to>r.level+1){
    for(const m of pieces)m.visible=false
    show(r.to)
    r.sound(r.kind==='wall'?'mortar':'wood',.66)
   }
   r.finish()
   return
  }
  const {spec,enter,exit}=stages.shift()
  enter?.()
  const {done,...params}=spec
  r.step({parent:site,...params,done(){
   const pass=()=>{exit?.();next()}
   if(done)done(pass)
   else pass()
  }})
 }
 // A drag picks the model up at the actual grip. Its resting transform is
 // identity, so the final frame matches the static cabin down to the last peg.
 function fit(model,hint,delta,grip,sound='wood',lift=.055,after){
  const target=pt(grip),shift=pt(delta)
  model.visible=false
  step({hint,from:offset(target,shift),to:target,fx:'brush',
   move(p){model.position.copy(shift).multiplyScalar(1-p);model.position.y+=lift*wave(p)},
   done(pass){r.sound(sound,.82);if(after)after(pass);else pass()}
  },()=>{model.visible=true})
 }
 function view(eye,aim,fov=48,base=site){
  r.view(eye,aim,fov,base)
  r.light(mix(eye,aim,.22),Math.max(.34,pt(eye).distanceTo(pt(aim))**2*.54),4,base)
 }
 const shared={r,id,site,step,view,piece,count,bundle,fit}
 ;({roof,wall,beam,gutter,home})[r.kind](shared)
 pieces.push(...site.children)
 r.total=stages.length
 next()
}

// Mallet face sits at local z=0 at impact. The handle projects out to one
// side, leaving the contact patch visible even in the narrow gable shots.
function strike({r,step,site},at,normal,hint,fx,hit,scale=1){
 const base=r.group(at,site),tool=r.group([0,0,0],base)
 base.quaternion.setFromUnitVectors(V(0,0,1),pt(normal).normalize())
 base.scale.setScalar(scale)
 const oak=r.wood(0xaf753e),face=r.wood(0x754025),brass=r.metal(0xb78146)
 r.box(oak,[0,0,.088],[.103,.11,.151],.012,tool)
 for(const z of [.01,.17])r.box(face,[0,0,z],[.102,.108,.02],.006,tool)
 for(const z of [.032,.144])r.box(brass,[0,0,z],[.106,.113,.012],.003,tool)
 r.rod(face,[-.062,0,.09],[.395,-.089,.121],.019,.027,tool)
 r.rod(oak,[.177,-.046,.106],[.384,-.087,.12],.031,.033,tool)
 r.rod(brass,[.178,-.046,.106],[.199,-.051,.108],.033,.033,tool)
 base.visible=false
 step({hint,mode:'tap',from:at,done(pass){
  let struck=false
  r.tween(.38,p=>{
   if(!struck&&p>=.42){struck=true;r.sound(fx,.97);hit?.()}
   const swing=p<.42?1-(p/.42)**2:.46*ease((p-.42)/.58)
   tool.position.z=swing*.156
   tool.rotation.y=swing*.45
  },pass)
 }},()=>{base.visible=true;tool.position.z=.156;tool.rotation.y=.45},()=>{base.visible=false})
}

function roof(w){
 const {r,id,site,piece,count,step,view}=w
 const slope=Math.atan(.687),up=V(0,Math.sin(slope),-Math.cos(slope)),out=V(0,Math.cos(slope),Math.sin(slope))
 const all=[]
 for(let i=0;i<count('schist');i+=SLATE){
  const m=piece('schist',i,SLATE)
  m.geometry.computeBoundingBox()
  const box=m.geometry.boundingBox,c=box.getCenter(V())
  all.push({m,c,width:box.max.x-box.min.x})
  m.visible=false
 }
 // Select neighbours on the longest unfilled course. A small patch in the
 // beech house really does have only two slates on some days.
 let row=all
 if(all.length>3){
  const rows=new Map()
  for(const s of all){
   const k=Math.round((s.c.y-5.52)*up.y/.2544+s.c.z*up.z/.2544-.38)
   if(!rows.has(k))rows.set(k,[])
   rows.get(k).push(s)
  }
  row=[...rows.values()].sort((a,b)=>b.length-a.length)[0]
  const begin=Math.max(0,Math.floor((row.length-3)/2)+(r.level%3)-1)
  row=row.slice(begin,begin+3)
 }
 const aim=row.reduce((a,s)=>a.add(s.c),V()).divideScalar(row.length).addScaledVector(up,.214)
 const eye=aim.clone().addScaledVector(out,1.63).addScaledVector(up,-.95)
 eye.x+=id==='A'?.22:-.22
 view(eye,aim,51)
 const extras=all.filter(s=>!row.includes(s)).sort((a,b)=>Math.abs(a.c.x-aim.x)-Math.abs(b.c.x-aim.x))
 // A fan of loose schist on the battens. Sort by actual measured width,
 // widest to narrowest. Separate bedding is visible only after placement.
 row.sort((a,b)=>b.width-a.width)
 const order=row.length===3?[1,0,2]:[1,0]
 row.forEach(({m,c},i)=>{
  const tray=aim.clone().addScaledVector(up,.28).addScaledVector(out,.112)
  tray.x+=(order[i]-(row.length-1)/2)*.533
  const d=tray.clone().sub(c)
  const bank=(order[i]-.82)*.10
  const face=c.clone().addScaledVector(out,.047)
  m.visible=true;m.geometry.setDrawRange(FLAT,SLATE-FLAT)
  function set(p){
   const q=1-p
   m.quaternion.setFromAxisAngle(out,bank*q)
   m.position.copy(c).sub(c.clone().applyQuaternion(m.quaternion)).addScaledVector(d,q).addScaledVector(out,.128*wave(p))
   if(p===1){
    m.geometry.setDrawRange(0,SLATE)
    if(i===row.length-1)m.position.addScaledVector(out,.025)
   }
  }
  set(0)
  const name=i===0?'widest':i===row.length-1?'narrowest':'middle'
  step({hint:'Slide the '+name+' slate into its gap',from:offset(face,d),to:face,fx:'gravel',move:set,
   done(pass){
    r.sound('stone',.87)
    const follow=extras.filter((_,j)=>j%row.length===i)
    if(!follow.length)return pass()
    r.tween(.38,t=>follow.forEach(({m},j)=>{
     const p=sat(t*2-j/follow.length)
     m.visible=p>0
     m.position.copy(out).multiplyScalar((1-ease(p))*.11)
    }),pass)
   }})
 })
 const last=row.at(-1)
 const final=last.c.clone().addScaledVector(out,.067)
 strike(w,final,out,'Tap the raised edge flush','stone',()=>last.m.position.set(0,0,0),.86)
}

function beam(w){
 const {r,site,piece,bundle,step,fit,view}=w
 const tie=piece('larch',0,BAR)
 tie.geometry.computeBoundingBox()
 const x=tie.geometry.boundingBox.getCenter(V()).x
 const side=[1,1,1,-1,-1,-1,-1,-1][r.level],z=r.level%2===0?1:-1
 const target=[x,3.43,z*1.76]
 view([x+side*(r.level===0||r.level===7?.65:1.45),2.37,z*.21],target,54)
 const rest=bundle(['larch',BAR,2*BAR]),front=bundle(['larch',3*BAR,2*BAR])
 const near=z>0?front:rest,far=z>0?rest:front
 far.visible=false
 fit(tie,'Hoist the tie into the wall pocket',[0,-.62,0],[x,3.46,z*1.87],'wood',0)
 const joint=V(x+side*.074,3.45,z*(side>0?1.62:2.19))

 const chisel=r.group(joint,site)
 chisel.rotation.y=side*Math.PI/2
 chisel.rotation.x=.22
 const steel=r.metal(0x817f72),grip=r.wood(0x9b4d2b),ring=r.metal(0xb9843f)
 r.box(steel,[0,0,.078],[.081,.018,.154],.003,chisel)
 r.box(0xe4d8bf,[0,0,.007],[.081,.009,.014],.002,chisel)
 r.rod(steel,[0,0,.123],[0,0,.204],.018,.014,chisel)
 r.rod(grip,[0,0,.194],[0,0,.362],.033,.043,chisel)
 for(const z of [.192,.345])r.rod(ring,[0,0,z],[0,0,z+.021],z>.3?.044:.036,z>.3?.044:.036,chisel)
 const shavings=[]
 for(let i=0;i<11;i++){
  const bit=r.box(0xe2af71,joint,[.022,.011,.031+.008*(i%4)],.002,site)
  bit.visible=false;shavings.push(bit)
 }
 chisel.visible=false
 let last=0
 step({hint:'Hold to pare the shoulder for the brace',mode:'hold',from:joint,seconds:1.07,
  move(p){
   const beat=p*4
   chisel.position.y=joint.y+.073-p*.126
   chisel.position.x=joint.x+side*.08*(1-sat((beat%1)*1.4))
   chisel.rotation.z=.39+.18*wave(beat)
   const hit=Math.floor(beat+.35)
   if(hit>last){r.sound('chisel',.63);last=hit}
   shavings.forEach((bit,i)=>{
    const a=sat((p-.12-i*.065)*4)
    bit.visible=a>0&&a<1
    bit.position.copy(joint).add(V(side*(.025+.192*a),.04+.049*wave(a)-a*a*.43,(i%3-1)*.17*a))
    bit.rotation.set(i+a*6,4*a,i)
   })
  }
 },()=>{chisel.visible=true},()=>{chisel.visible=false;shavings.forEach(o=>o.visible=false)})
 fit(near,'Slide the braces under the purlin',[side*.149,-.557,-z*.021],[x,3.81,z*1.74],
  'wood',.02,pass=>{far.visible=true;r.tween(.27,t=>{far.position.y=(ease(t)-1)*.29},pass)})
 strike(w,[joint.x+side*.05,joint.y,joint.z],[side,0,0],'Tap the heel of the brace home','wood',null,1.23)
}


// Follow the slight waviness of the actual horizontal bed joint, avoiding
// window hardware, scaffolding and door lintels. Coordinates are wall-local.
function wall(w){
 const {r,id,site,piece,step,view}=w
 const [face,x,y,reach]=[
  [0,-1.93,.458,.611],[0,1.018,1.744,.104],[0,1.87,2.712,.582],
  [1,2.202,1.975,.585],[2,.663,1.427,.604],[2,-1.178,4,.475],
  [3,1.781,1.427,.364],[3,-1.06,4.25,.415]
 ][r.level]
 const parent=r.group([[0,0,2.8],[0,0,-2.8],[-4,0,0],[4,0,0]][face],site)
 const yaw=[0,Math.PI,-Math.PI/2,Math.PI/2][face]
 parent.rotation.y=yaw
 if(face===2)r.hide(r.scene.getObjectByName('Side scaffold '+id))
 const dir=r.level%2? -1:1
 const b=t=>x+(2*t-1)*reach*dir
 const jointX=t=>b(t)
 const jointY=t=>y+(y>=3.5?0:.019*Math.sin(b(t)*3.9+y*10)+.01*Math.cos(b(t)*6.52-y*5.13))
 const at=(t,z=.027)=>V(jointX(t),jointY(t),z)
 const standoff=Math.max(.64,2.03*reach)
 view([x+.119,y+(y>3?-.106:.12),standoff],[x,y,.006],49,parent)
 // Grow the lime bedding across the stage by clipping the bar ends in local
 // masonry coordinates. Original buffers remain intact throughout the pass.
 const beds=piece('schist'),pos=beds.geometry.attributes.position
 beds.frustumCulled=false;beds.visible=false
 const axis=face<2?'X':'Z',sign=(face===1||face===3?-1:1)*dir
 const values=Array.from({length:pos.count},(_,i)=>pos['get'+axis](i)*sign)
 const spread=p=>{
  for(let i=0;i<values.length;i++)pos['set'+axis](i,Math.min(values[i],p)*sign)
  pos.needsUpdate=true
 }
 const handle=r.wood(0x984f2f),metal=r.metal(0x696359),brass=r.metal(0xc48c48)
 const scraper=r.group([0,0,0],parent)
 r.box(metal,[0,0,.095],[.036,.015,.19],.003,scraper)
 r.box(0xd2cab9,[0,0,.009],[.039,.018,.012],.001,scraper)
 r.rod(brass,[0,0,.161],[0,0,.191],.023,.028,scraper)
 r.rod(handle,[0,0,.187],[0,0,.329],.031,.036,scraper)
 r.sphere(handle,[0,0,.329],[.036,.036,.03],scraper)
 const grit=Array.from({length:22},(_,i)=>{
  const stone=r.mesh(new T.DodecahedronGeometry(.006+.002*(i%4)),i%2?0x9f8c6b:0xc9ac87,at(i/22),parent)
  stone.visible=false
  return stone
 })
 let passNo=0
 step({parent,hint:'Scrape back and forth along the loose joint',mode:'scrub',passes:2,from:at(0),to:at(1),
  move(p){
   const t=sweep(p,2)
   scraper.position.copy(at(t,.021))
   scraper.rotation.set(.36,-dir*(.45+.214*Math.sin(t*15)),0)
   const n=Math.ceil(p*5)
   if(n>passNo){passNo=n;r.sound('gravel',.47)}
   grit.forEach((chip,i)=>{
    const u=sat((p-.77*i/22)*5.1)
    chip.visible=u>0&&u<1
    chip.position.copy(at(sweep(.77*i/22,2))).add(V(.058*Math.cos(i*27)*u,-u*u*.549,.016+.103*u))
    chip.rotation.set(u*11+i,3*u,i)
   })
  }
 },null,()=>{scraper.visible=false;grit.forEach(o=>o.visible=false)})
 // A tapered pointing trowel with an offset shank. Its point follows the
 // joint while the hand grip clears the protruding faces of the schist.
 const trowel=r.group([0,0,0],parent)
 const blade=new T.Shape()
 blade.moveTo(0,0);blade.lineTo(-.067,.144);blade.lineTo(-.055,.194)
 blade.lineTo(.054,.194);blade.lineTo(.067,.144);blade.closePath()
 const foil=new T.ExtrudeGeometry(blade,{depth:.006,bevelEnabled:true,bevelSize:.002,bevelThickness:.001,bevelSegments:1})
 foil.rotateX(Math.PI/2)
 r.mesh(foil,r.metal(0xc0bcae),[0,0,0],trowel)
 r.rod(metal,[0,0,.175],[0,.052,.21],.011,.013,trowel)
 r.rod(brass,[0,.052,.21],[0,.052,.246],.019,.027,trowel)
 r.rod(handle,[0,.052,.242],[0,.052,.376],.026,.033,trowel)
 r.rod(brass,[0,.052,.37],[0,.052,.389],.034,.031,trowel)
 const wet=r.sphere(0xddc9a1,[0,.015,.097],[.039,.023,.078],trowel)
 trowel.visible=false
 const lime=new T.CatmullRomCurve3(Array.from({length:38},(_,i)=>at(i/37,.012+Math.sin(i*24)*.002)))
 const bead=r.mesh(new T.TubeGeometry(lime,72,.017,7,false),0xe7d6b6,[0,0,0],parent)
 bead.visible=false
 step({parent,hint:'Draw the trowel across to press in fresh lime',from:at(0),to:at(1),fx:'mortar',
  move(p){
   trowel.position.copy(at(p))
   trowel.rotation.set(.47,-dir*.54,-.18*dir)
   wet.scale.y=.023*(1-.83*p)
   bead.geometry.setDrawRange(0,42*Math.floor(p*72))
   spread(dir*b(p))
  }
 },()=>{trowel.visible=beds.visible=bead.visible=true})
 step({parent,hint:'Pull the edge back to smooth the seam',from:at(1),to:at(0),fx:'brush',
  move(p){
   trowel.position.copy(at(1-p,.022))
   trowel.rotation.set(.21,.56*dir,dir*1.12)
   bead.geometry.setDrawRange(0,42*Math.floor((1-p)*72))
   spread(dir*b(1)+p*8)
  }
 },()=>{wet.visible=false},()=>{trowel.visible=false})
}

function gutter(w){
 const {r,site,piece,fit,step,view}=w
 const back=piece('larch',0,4*FLAT),lip=piece('larch',4*FLAT),pin=piece('iron')
 back.geometry.computeBoundingBox()
 const x=back.geometry.boundingBox.getCenter(V()).x,y=3.295-.012*x
 const trough=r.group([0,0,0],site)
 trough.add(back,lip)
 const side=r.level%2?1:-1
 view([x+.144*side,y+.308,4.747],[x,y-.141,3.63],46)
 const hold=V(0,-.236,.251)
 trough.position.copy(hold)
 const near=V(x-.412*side,y-.063,3.497).add(hold),far=near.clone().add(V(side*.824,-.0099*side,0))
 const tool=r.group(near,site),iron=r.metal(0x6e6c61),beech=r.wood(0x995330)
 // Bent drawknife straddles the trough, including the curved cutting edge.
 for(let i=0;i<8;i++){
  const pt=j=>[0,.115*(1-Math.cos((j-4)*.335)),.102*Math.sin((j-4)*.335)]
  r.rod(iron,pt(i),pt(i+1),.011,.011,tool)
 }
 for(const k of [-1,1]){
  r.rod(iron,[0,.088,k*.098],[0,.101,k*.156],.009,.011,tool)
  r.rod(beech,[0,.102,k*.147],[0,.122,k*.269],.02,.028,tool)
  r.rod(r.metal(0xc59a58),[0,.102,k*.147],[0,.104,k*.168],.021,.022,tool)
 }
 const curls=[]
 for(let i=0;i<9;i++){
  const curl=r.mesh(new T.TorusGeometry(.019,.004,4,14,5.25),0xf1c382,[0,0,0],site)
  curl.visible=false;curls.push(curl)
 }
 const passes=r.level%2?3:2
 let soundAt=0
 step({hint:'Shave the hollow with the drawknife',mode:'scrub',passes,from:near,to:far,
  move(p){
   const u=sweep(p,passes)
   tool.position.copy(mix(near,far,u));tool.rotation.z=.14*Math.cos(Math.PI*p*passes)
   if(p>soundAt){r.sound('brush',.68);soundAt=p+.255}
   curls.forEach((curl,i)=>{
    const t=sat((p-.09*i-.026)*4.1)
    curl.visible=t>0&&t<1
    curl.position.copy(mix(near,far,sweep((.09*i+.026)*passes,1))).add(V(.05*t,.122*wave(t)-.187*t*t,.152*t))
    curl.rotation.set(t*5,2*t,i+t)
   })
  }
 },null,()=>{tool.visible=false;curls.forEach(o=>o.visible=false)})
 step({hint:r.level?'Lift the trough to meet the last length':'Lift the trough into the iron hooks',
  from:offset([x,y-.044,3.578],hold),to:[x,y-.044,3.578],fx:'wood',
  move(p){trough.position.copy(hold).multiplyScalar(1-p);trough.position.y+=.051*wave(p)}
 })
 const end=V(x+.499,y-.096,3.605)
 fit(pin,'Thread the tie pin through the trough',[.084,-.105,.179],end,'metal',0,
  pass=>{pin.position.z=.037;pass()})
 strike(w,end,[0,0,1],'Tap the iron pin flush','metal',()=>pin.position.z=0,.73)
}


// The first and sixth furnishings share the carpenter's trestle construction.
// Leave the slats out of the base so they can actually be lowered onto it.
function trestle(w,cot){
 const {bundle,piece,fit}=w
 const frame=bundle(['larch',0,6*BAR],['larch',10*BAR,7*BAR],'iron')
 const slats=piece('larch',6*BAR,4*BAR)
 const x=cot?2.981:-3.146,y=cot?.407:.638,z=cot?.656:.73
 fit(frame,cot?'Set the bed frame by the window':'Stand the trestle under the copper pans',
  [cot?-.675:.679,.236,-.271],[x,y-.165,z-.22])
 fit(slats,cot?'Lower the slats onto the rails':'Lower the top across both trestles',
  [cot?-.136:.149,.422,.098],[x,y,z])
}

function home(w){
 const {r,site,piece,bundle,count,fit,step,view}=w
 switch(r.level){
 case 0:{
  view([.53,1.802,1.623],[2.91,.59,.63],49)
  trestle(w,true)
  const ends=piece('larch',17*BAR)
  fit(ends,'Slot both end boards between the posts',[-.067,.393,-.009],[2.93,.527,1.723])
  const bedding=piece('plain',0,count('plain')-348)
  fit(bedding,'Lay the ticking and bolster on the slats',[-.44,.367,-.167],[2.92,.591,.525],'brush')
  const quilt=piece('plain',count('plain')-348)
  step({hint:'Pull the wool cover up to the pillow',from:[2.96,.697,1.28],to:[2.96,.697,.238],fx:'brush',
   move(p){
    quilt.scale.z=.216+.784*p
    quilt.position.z=1.652*(1-quilt.scale.z)
    quilt.scale.y=1.54-.54*p
    quilt.position.y=.544*(1-quilt.scale.y)
   }
  },()=>{quilt.visible=true})
  quilt.visible=false
  break
 }
 case 1:{
  view([.717,2.65,1.667],[.41,.178,.307],52)
  const rug=piece('plain',0,3*FLAT),fringe=piece('plain',3*FLAT,52*FLAT)
  const roll=r.group([0,0,0],site)
  r.rod(0x803d2d,[0,0,-.861],[0,0,.861],.108,.108,roll,24)
  for(const side of [-1,1]){
   for(let i=0;i<4;i++){
    const radius=.096-.022*i
    r.mesh(new T.TorusGeometry(radius,.006,6,26),0xd69452,[0,0,.865*side],roll)
   }
   r.rod(0xd3a462,[0,0,.686*side],[0,0,.709*side],.111,.111,roll,24)
  }
  step({hint:'Unroll the wool rug across the floor',from:[-.683,.237,.312],to:[1.702,.237,.312],fx:'brush',
   move(p){
    roll.position.set(-.683+2.385*p,.231-.078*p,.312)
    roll.rotation.z=-p*24
    roll.scale.x=roll.scale.y=1-.8*p
    rug.scale.x=fringe.scale.x=.073+.927*p
    rug.position.x=fringe.position.x=-.872*(1-rug.scale.x)
   }
  },null,()=>{roll.visible=false})
  const shuttle=r.group([0,0,0],site)
  const spindle=r.wood(0x754028)
  r.sphere(spindle,[0,0,0],[.056,.022,.162],shuttle)
  r.box(0x381e11,[0,.016,0],[.063,.017,.19],.007,shuttle)
  r.rod(0xe2bf78,[0,.031,-.077],[0,.031,.077],.026,.026,shuttle)
  for(let j=0;j<8;j++)r.rod(0xc19454,[0,.031,-.07+j*.02],[0,.031,-.066+j*.02],.027,.027,shuttle)
  for(let side of [-1,1]){
   const diamonds=piece('plain',(55+(side===1?14:0))*FLAT,14*FLAT)
   diamonds.visible=false
   const a=V(-.641,.169,.31+side*.273),b=V(1.437,.169,a.z)
   step({hint:side<0?'Weave the first row of diamonds':'Pass the shuttle along the second row',
    from:a,to:b,fx:'brush',move(p){
     shuttle.position.copy(mix(a,b,p));shuttle.position.z+=.173*Math.sin(14*p*Math.PI)
     shuttle.rotation.y=1.571+.53*Math.cos(p*14*Math.PI)
     diamonds.geometry.setDrawRange(0,FLAT*Math.round(p*14))
    }
   },()=>{diamonds.visible=shuttle.visible=true},()=>{shuttle.visible=false})
  }
  break
 }
 case 2:{
  view([1.617,1.925,-.131],[1.915,1.832,-2.191],49)
  for(let j=0;j<2;j++){
   const height=1.57+j*.54
   const support=piece('larch',(3*j+1)*BAR,2*BAR)
   const board=piece('larch',3*j*BAR,BAR)
   fit(support,j?'Line the upper brackets up with the lower pair':'Set the two corbels against the stone',
    [j?.298:-.291,.016,.317],[1.909,height-.139,-2.206])
   fit(board,j?'Fit the high shelf beneath the herbs':'Rest the low shelf on its brackets',
    [0,.235,.297],[1.912,height,-2.084])
  }
  break
 }
 case 3:{
  view([1.914,1.968,-.427],[1.875,1.97,-2.164],46)
  const pottery=piece('plain',0,POT*5),books=piece('plain',POT*5,BAR*5)
  const candle=bundle(['plain',POT*5+BAR*5],'iron'),flame=piece('glow')
  flame.visible=false
  fit(pottery,'Slide the jars onto the lower shelf',[.087,.152,.431],[1.882,1.65,-2.12],'stone')
  fit(books,'Stand the notebooks upright',[.292,-.238,.304],[1.37,2.262,-2.14],'paper')
  fit(candle,'Set the brass saucer by the books',[.448,-.209,.224],[2.055,2.187,-2.162],'metal')
  const match=r.group([2.061,2.37,-2.161],site)
  r.rod(0xd9ba7c,[.015,.012,0],[.196,-.061,.047],.007,.007,match)
  r.sphere(0x5d2c1e,[.01,.011,0],[.014,.016,.014],match)
  r.sphere(new T.MeshBasicMaterial({color:0xffb756}),[.011,.033,0],[.013,.034,.013],match)
  const glow=r.light([2.05,2.413,-2.074],0,1.28,site)
  match.visible=false
  step({hint:'Hold the match to the wick',from:[2.061,2.37,-2.161],mode:'hold',seconds:.84,fx:'fire',
   move(p){
    match.position.x=2.061+.199*(1-p)**3
    flame.visible=p>.6
    glow.intensity=.21*p*p
   }
  },()=>{match.visible=true},()=>{match.visible=false})
  break
 }
 case 4:{
  view([-1.12,1.53,-.267],[-2.594,1.135,-1.814],56)
  const ledge=piece('larch',0,BAR)
  fit(ledge,'Slip the mantel behind the stovepipe',[.482,.14,0],[-2.849,1.655,-2.069])
  for(let j=0;j<3;j++){
   const poker=bundle(['larch',BAR+96*j,96],['iron',180*j,180])
   fit(poker,['Stand the first iron by the stove','Nest the next tool alongside it','Fit the last handle in the rack'][j],
    [.378-.033*j,.301,.244],[-2.31+.117*j,1.041,-1.923],'metal')
  }
  break
 }
 case 5:{
  view([-.942,1.558,.193],[-3.072,.589,.731],51)
  trestle(w,false)
  for(let j=0;j<2;j++){
   const jars=piece('plain',2*POT*j,2*POT)
   fit(jars,j?'Set down the two remaining jugs':'Set the first pair under the pans',
    [.279,.304,j?-.284:.279],[-3.222,.718,.33+j*.738],'stone')
  }
  break
 }
 default:planters(w)
 }
}

function planters(w){
 const {r,site,view,step,fit,piece}=w
 const planting=r.level===7
 const cam=x=>[x+.193,1.575,4.846],aim=x=>[x,planting?1.327:1.124,3.11]
 view(cam(-2.38),aim(-2.38),46)
 r.light([2.224,1.72,4.056],1.15,3,site)
 let cursor=0
 function pan(pass){
  r.view(cam(2.38),aim(2.38),46,site,.88)
  r.tween(.93,()=>{},pass)
 }
 for(const sign of [-1,1]){
  const x=2.38*sign,after=sign<0?pan:null
  if(!planting){
   const first=sign<0?0:BAR*3
   const brackets=piece('larch',first+BAR,BAR*2)
   const box=piece('larch',first,BAR)
   fit(brackets,'Seat the two supports beneath the sill',[.289,-.174,.219],[x,.922,3.148])
   fit(box,'Lower the larch box onto its supports',[-.054,.392,.196],[x,1.106,3.135],'wood',.03,after)
   continue
  }
  const bed=piece('plain',cursor)
  const a=bed.geometry.attributes.position
  let n=0
  while(n<a.count&&a.getX(n)*sign>0)n++
  bed.geometry.setDrawRange(0,n)
  cursor+=n
  bed.visible=false
  const soil=r.group([x,1.149,3.097],site)
  for(let i=0;i<26;i++){
   const seed=r.mesh(new T.IcosahedronGeometry(.042+.007*(i%3),0),i%2?0x5a3522:0x714531,[-.537+.043*i,.011,(i%2-.5)*.086],soil)
   seed.scale.y=.62;seed.rotation.y=i
  }
  soil.visible=false
  step({hint:'Pack the soil along the window box',from:[x-.54,1.16,3.105],to:[x+.54,1.16,3.105],fx:'gravel',
   move(p){soil.scale.x=.036+.964*p;soil.position.x=x-.54*(1-soil.scale.x)}
  },()=>{soil.visible=true})
  fit(bed,'Tuck the flowering herbs into the soil',[.113,.312,.097],[x,1.311,3.162],'leaves',.02,after)
 }
}
