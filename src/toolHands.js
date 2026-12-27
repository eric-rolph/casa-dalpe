import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sweep,yarn,cupHand,sculptDigit,thumbnail,gatherWool} from './sleeve.js'

const V=(...v)=>new T.Vector3(...v)
const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
const C=(rows,stacks=35,sides=22)=>sweep(rows,stacks,sides)
function join(group,mat,pieces){
 const mesh=new T.Mesh(mergeGeometries(pieces),mat)
 mesh.receiveShadow=mesh.castShadow=true
 group.add(mesh)
 for(const piece of pieces)piece.dispose()
 return mesh
}

// Repeat thirty complete rows of stockinette, cut on stitch boundaries.
// One material change after the wrist keeps the embroidered band unique.
const plainMaps=new WeakMap()
export function stockinette(map){
 if(plainMaps.has(map))return plainMaps.get(map)
 const c=document.createElement('canvas')
 c.width=map.image.width;c.height=map.image.height/2
 c.getContext('2d').drawImage(map.image,0,25*c.height/30,c.width,c.height,0,0,c.width,c.height)
 const plain=new T.CanvasTexture(c)
 plain.colorSpace=map.colorSpace
 plain.wrapS=plain.wrapT=T.RepeatWrapping
 plain.anisotropy=map.anisotropy
 plain.repeat.y=2
 plainMaps.set(map,plain)
 return plain
}

// A short turn at the cuff blends a tool-fixed wrist into an elbow
// outside the view. Rebuild rings in a parallel-transported frame after
// the tool and camera have moved, keeping the stitch pitch in metres.
function arm(r,hand,knit,wrist,tangent,side=1){
 const N=54,K=40,position=[],uv=[],color=[],idx=[]
 for(let i=0;i<=N;i++){
   const t=i/N
   for(let j=0;j<=K;j++){
     const k=i*(K+1)+j
     position.push(0,0,0);uv.push(j/K,t)
     color.push(1,1,1)
     if(i&&j)idx.push(k-K-2,k-K-1,k,k-K-2,k,k-1)
   }
 }
 const g=new T.BufferGeometry()
 for(const [id,a,n] of [['position',position,3],['uv',uv,2],['color',color,3]])g.setAttribute(id,new T.Float32BufferAttribute(a,n))
 g.setIndex(idx)
 const map=stockinette(knit.map)
 const plain=r.mat(0xffffff,{map,bumpMap:map,bumpScale:knit.bumpScale,vertexColors:true,side:T.DoubleSide,roughness:knit.roughness})
 g.addGroup(0,0,0);g.addGroup(0,idx.length,1)
 const sleeve=r.mesh(g,[knit,plain])
 sleeve.name='Knitted sleeve';sleeve.frustumCulled=false
 const {position:p,uv:st,color:tone}=g.attributes
 const a=V(),b=V(),c=V(),end=V(),mid=V(),axis=V(),u=V(),v=V(),pt=V(),prev=V()
 const path=new T.CubicBezierCurve3(a,b,c,end)
 const readout={name:hand.name,side,active:false}
 ;(r.grips??=[]).push(readout)
 return ()=>{
   let live=hand
   while(live&&live.visible)live=live.parent
   readout.active=sleeve.visible=!live
   if(!sleeve.visible)return
   const cam=r.camera
   r.root.worldToLocal(hand.localToWorld(a.copy(wrist)))
   r.root.worldToLocal(hand.localToWorld(b.copy(tangent)))
   axis.subVectors(b,a).normalize()
   const h=Math.max(.15,-cam.worldToLocal(r.root.localToWorld(pt.copy(a))).z)
   // Keep the elbow near the torso, even when looking up at the rafters.
   // Projecting it out along the viewing cone can put it through the wall.
   const elbow=side*(.187+Math.min(.11,h*.127))
   end.set(elbow,-.344,-.085)
   c.set(elbow*1.31,-.161-.138*Math.min(1,h),-.118-h*.275)
   r.root.worldToLocal(cam.localToWorld(end))
   r.root.worldToLocal(cam.localToWorld(c))
   const len=a.distanceTo(end)
   // The handle turns in the fingers as the water empties. Let the
   // elbow take part of that turn before the sleeve leaves the cuff.
   if(hand.name==='Enamel mug grip'){
     axis.lerp(pt.subVectors(end,a).normalize(),.6).normalize()
     c.lerp(a,.29)
   }
   b.copy(a).addScaledVector(axis,Math.min(.152,len*.33))
   // Use the glove's transverse direction to avoid flipping the pattern
   // when the palm rotates past vertical. Sample scale in the rig frame.
   r.root.worldToLocal(hand.localToWorld(u.copy(wrist).add(pt.set(0,1,0))))
   u.sub(a)
   const scale=T.MathUtils.clamp(u.length(),.60,1.55)
   u.normalize()
   let dist=0,split=0
   for(let i=0;i<=N;i++){
     const t=i/N,f=t*(.31+.69*t)
     path.getPoint(f,mid)
     if(i)dist+=mid.distanceTo(prev)
     prev.copy(mid);path.getTangent(f,axis)
     v.crossVectors(axis,u).normalize();u.crossVectors(v,axis).normalize()
     // Tuck the first ring inside the palm, then turn back a rounded lip.
     const d=dist/scale,turn=smooth(d,.001,.017),wool=smooth(d,.076,.108)
     const drape=.0025*sin(81*dist)+.0017*sin(137*dist+.45)+.0028*cos(43*dist)
     const cuff=scale*(.023+.020*turn+.0022*Math.exp(-(((d-.019)/.006)**2)))
     const body=.055+.014*smooth(dist,.115,.39)+.015*(scale-1)+drape
     const radius=T.MathUtils.lerp(cuff,body,wool)
     const yarnV=.627+dist*3.74
     if(yarnV<1)split=(i+1)*K*6
     for(let j=0;j<=K;j++){
       const k=i*(K+1)+j,angle=j/K*2*PI
       const rib=.018*cos(16*angle)*(1-wool)+wool*(.031*sin(7*angle+dist*47)+.014*cos(13*angle+dist*78)+.032*sin(3*angle+dist*46))
       const crease=Math.exp(-(((d-.084+.003*sin(angle*3))/.008)**2))
       const rad=radius*(1+rib)-.0032*crease
       pt.copy(mid).addScaledVector(u,rad*cos(angle)).addScaledVector(v,rad*sin(angle))
       p.setXYZ(k,pt.x,pt.y,pt.z)
       const light=(.49+.49*turn-.28*crease)*(.91+.09*cos(angle))
       tone.setXYZ(k,light,light,light)
       st.setY(k,yarnV)
     }
   }
   split=Math.min(split,idx.length)
   g.groups[0].count=g.groups[1].start=split
   g.groups[1].count=idx.length-split
   g.computeVertexNormals()
   const n=g.attributes.normal
   for(let i=0;i<=N;i++){
     const l=i*(K+1),h=l+K
     u.fromBufferAttribute(n,l).add(v.fromBufferAttribute(n,h)).normalize()
     n.setXYZ(l,u.x,u.y,u.z);n.setXYZ(h,u.x,u.y,u.z)
   }
   p.needsUpdate=st.needsUpdate=tone.needsUpdate=true
   // Compare the centre of the rendered wrist ring with the socket.
   pt.set(0,0,0)
   for(let i=0;i<K;i++)pt.add(mid.fromBufferAttribute(p,i))
   readout.gap=pt.divideScalar(K).distanceTo(a)
   readout.x=a.x;readout.y=a.y;readout.z=a.z
 }
}

// Local origin is the axis of the open trough. The four pads follow
// the OUTSIDE of its staves, which end 105.5 mm from this axis.
export function troughPads(){
 const pads=[]
 for(let i=0;i<4;i++){
   const rows=[],width=[.0113,.0114,.0105,.0096][i]
   for(let j=0;j<=12;j++){
     const t=j/12,a=.924-[.785,.884,.79,.62][i]*t
     const w=width*(1-.18*t)*(j===12?.012:j===11?.7:1)
     const radius=.1076+w+.008*(1-t)**3
     rows.push([(-.032+i*.0216)*(1-.11*t),-radius*cos(a),radius*sin(a),w,w,.86+.13*cos(t*PI*5)])
   }
   pads.push(sculptDigit(C(rows,48,24),24,[.27,.565],i,'shaft'))
 }
 return pads
}

export function supportRim(r,tool,x,side){
 if(!r.afterPose)return
 const hand=r.group([x,-.012*x,0],tool)
 hand.name='Trough'
 hand.scale.x=side
 hand.rotation.z=-.012
 const map=yarn()
 const knit=r.mat(0xffffff,{map,bumpMap:map,bumpScale:.0018,vertexColors:true,side:T.DoubleSide,roughness:.94})
 const skin=r.mat(0xc6886e,{vertexColors:true,roughness:.75})
 const palm=C([[.009,-.098,.197,.032,.031,.72],[.003,-.083,.161,.035,.039,.91],
   [-.002,-.062,.131,.032,.045,1],[0,-.054,.122,.022,.05,.96],
   [0,-.062,.11,.015,.049,.88],[0,-.074,.101,.012,.046,.75]],48,48)
 gatherWool(palm,48)
 const uv=palm.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,.54+uv.getY(i)*.41)
 join(hand,knit,[palm])
 join(hand,skin,troughPads())
 // Oppose the pads with the thumb on the upper face of the rim.
 const thumb=r.group([0,0,0],hand)
 const arc=C([[-.031,-.063,.132,.01,.01,.65],[-.042,-.046,.129,.018,.017,.88],
   [-.05,-.021,.125,.015,.016,1],[-.051,0,.12,.014,.014,.92],
   [-.048,.013,.108,.013,.013,1],[-.037,.016,.092,.012,.013,.97],
   [-.027,.015,.084,.009,.01,.89],[-.023,.015,.081,.001,.001,.72]],56,28)
 join(thumb,skin,[sculptDigit(arc,28,[.35,.58],4,'shaft')])
 const nail=join(thumb,r.mat(0xd69882,{vertexColors:true,roughness:.51}),[thumbnail()])
 nail.scale.set(.009,.0018,.0065);nail.rotation.y=.76;nail.position.set(-.035,.027,.091)
 const update=arm(r,hand,knit,V(.004,-.088,.174),V(.015,-.108,.238),side)
 r.afterPose(()=>{
   const open=tool.userData.unhook||0
   thumb.rotation.x=-.21*open
   thumb.position.z=.025*open
   update()
 })
}

// Build a power grip around the shaft's actual centreline. The little
// finger closes farthest, the thumb bears across the first two pads.
export function shaftHand(r,tool,at,direction,diameter,side,name){
 if(!r.afterPose)return
 const base=r.group(at,tool),hand=r.group([0,0,0],base)
 hand.name=name
 base.quaternion.setFromUnitVectors(V(1,0,0),V(...direction).normalize())
 hand.scale.setScalar(diameter/.062)
 hand.scale.x*=side
 const map=yarn()
 const knit=r.mat(0xffffff,{map,bumpMap:map,bumpScale:.0017,vertexColors:true,side:T.DoubleSide,roughness:.94})
 const skin=r.mat(0xc9876c,{vertexColors:true,roughness:.68})
 const glove=C([[.018,-.018,.119,.035,.032,.66],[.013,-.009,.089,.04,.04,.85],
   [.004,.022,.059,.0355,.048,.94],[.002,.047,.024,.022,.052,1],
   [.001,.049,-.002,.018,.05,.97],[0,.04,-.025,.016,.049,.94],
   [0,.035,-.032,.014,.048,.72]],56,44)
 // For the wrist's final rings the sweep's second radius spans the knuckles.
 gatherWool(glove,44)
 const uv=glove.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setY(j,.06+uv.getY(j)*.41)
 join(hand,knit,[glove])
 const fingers=[]
 const release=['Jack','Winch','Prop','Haul strap','Brace'].includes(name)
 for(let i=0;i<4;i++){
   const x=[-.035,-.011,.013,.035][i],w=[.0118,.012,.0113,.0098][i],rows=[]
   const span=[3.35,3.61,3.49,3.22][i]
   for(let j=0;j<=10;j++){
     const t=j/10,angle=.55+(span-.55)*t
     const pad=1.13-.31*t+.06*cos(t*PI*5)
     const skinRadius=w*pad
     const d=.0303+skinRadius+.0035*cos(PI*t*3)**4
     rows.push([x*(1.05-.17*t),cos(angle)*d,-sin(angle)*d,
       skinRadius,skinRadius*(1.02+.10*cos(3*t)),.86+.13*cos(PI*t*6)])
   }
   const last=rows.at(-1)
   rows.push([last[0],last[1]+.001,last[2]+.006,w*.63,w*.63,.79],
     [last[0],last[1]+.002,last[2]+.009,.0001,.0001,.64])
   const digit=sculptDigit(C(rows,72,24),24,[.26,.548,.67],i,'shaft')
   if(release){
     // Roll the distal phalanges out along the tangent instead of
     // rotating the whole fist through the core of the cylinder.
     const straight=rows.map((row,j)=>{
       const [x,y,z,...radii]=row
       const angle=.55+(span-.55)*Math.min(1,j/10)
       const bend=1.58+i*.034
       if(angle<=bend)return row
       const distance=.042*(angle-bend)+Math.max(0,j-10)*.0045
       return [x,.042*cos(bend)-distance*sin(bend),-.042*sin(bend)-distance*cos(bend),...radii]
     })
     const opened=sculptDigit(C(straight,72,24),24,[.26,.548,.67],i,'shaft')
     digit.morphAttributes.position=[opened.attributes.position]
     digit.morphAttributes.normal=[opened.attributes.normal]
     opened.dispose()
   }
   fingers.push(digit)
 }
 const knuckles=join(hand,skin,fingers)
 const thumb=C([[-.023,.016,.069,.012,.016,.81],[-.041,.013,.055,.017,.019,.92],
   [-.047,.004,.041,.016,.016,1],[-.044,-.017,.033,.014,.015,.93],
   [-.037,-.031,.024,.013,.014,.96],[-.027,-.037,.016,.012,.012,.96],
   [-.019,-.04,.013,.008,.008,.86],[-.017,-.041,.011,.0001,.0001,.68]],72,26)
 sculptDigit(thumb,26,[.29,.547],4,'shaft')
 const pad=join(hand,skin,[thumb])
 const nail=new T.Mesh(thumbnail(),r.mat(0xd99577,{vertexColors:true,roughness:.43}))
 nail.position.set(-.028,-.046,.023)
 nail.scale.set(.009,.003,.006)
 hand.add(nail)
 nail.rotation.x=-.75;nail.rotation.z=-.3
 const update=arm(r,hand,knit,V(.013,-.013,.097),V(.027,-.032,.145),side)
 const dir=V()
 let roll,pressure=0
 const tip=nail.position.clone(),grip={open:0,release}
 ;(tool.userData.handles??=[]).push(grip)
 r.afterPose((dt,held,fraction)=>{
   let parent=tool
   while(parent&&parent.visible)parent=parent.parent
   if(!parent&&roll===undefined){
     // Choose a wrist roll once at pickup. Stay locked to the handle
     // through the swing and recoil rather than swivelling at impact.
     base.worldToLocal(r.camera.localToWorld(dir.set(side*.22,-.37,-.08)))
     roll=Math.atan2(-dir.y,dir.z)+(name==='Chisel'?side*.98:0)
   }
   if(!parent){
     // The thumb bears down first, then the last two fingers tighten.
     // Roll only around the shaft, preserving the centre of contact.
     pressure+=((held?1:0)-pressure)*(1-Math.exp(-dt*(held?23:12)))
     hand.rotation.x=roll+side*pressure*(.071+.075*sin(fraction*PI))
     const open=grip.open
     pad.rotation.x=.094*pressure-.32*open
     hand.position.y=open*.016
     nail.position.copy(tip).applyEuler(pad.rotation)
     nail.rotation.x=pad.rotation.x-.75
     if(release)knuckles.morphTargetInfluences[0]=open
     knuckles.rotation.x=.06*pressure
     knuckles.scale.z=1+.038*(1-pressure)
   }
   update()
 })
 return grip
}

export function pouringGrip(r,mug){
 if(!r.afterPose)return
 const hand=r.group([-.027,.001,0],mug)
 const {knit,wrist,thumb}=cupHand(hand)
 hand.name='Enamel mug grip'
 hand.scale.set(-1.19,1.05,1.08)
 const update=arm(r,hand,knit,wrist.clone().add(V(.005,0,.012)),V(.138,-.048,.148),-1)
 r.afterPose(()=>{
   thumb.rotation.y=mug.rotation.x*.041
   hand.rotation.x=-.12-.39*mug.rotation.x
   update()
 })
}
