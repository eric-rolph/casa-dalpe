import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const V=(...p)=>new T.Vector3(...p), up=V(0,1,0), tau=PI*2

// Smooth cross sections in a transported frame. Dimensions below are metres.
// The radius narrows in the folds of the knuckles and broadens over the pads.
function sweep(rows,stacks=48,sides=24){
 const curve=new T.CatmullRomCurve3(rows.map(p=>V(p[0],p[1],p[2])))
 const radii=new T.CatmullRomCurve3(rows.map(p=>V(p[3],p[4]??p[3],p[5]??1)))
 const xyz=[],rgb=[],ix=[],uv=[]
 const normal=V(0,1,0),binormal=V()
 for(let i=0;i<=stacks;i++){
  const t=i/stacks,center=curve.getPoint(t),axis=curve.getTangent(t),r=radii.getPoint(t)
  if(!i&&Math.abs(axis.y)>.91)normal.set(1,0,0)
  binormal.crossVectors(axis,normal).normalize()
  normal.crossVectors(binormal,axis).normalize()
  for(let j=0;j<=sides;j++){
   const a=tau*j/sides
   const q=center.clone().addScaledVector(normal,cos(a)*r.x).addScaledVector(binormal,sin(a)*r.y)
   xyz.push(q.x,q.y,q.z)
   const light=r.z*(.93+.06*cos(a)+.012*sin(a*8+t*15))
   rgb.push(light,light*((1-r.z)*-.23+1),light*((1-r.z)*-.29+1))
   uv.push(j/sides,t)
   if(!i||j===sides)continue
   const width=sides+1,a0=(i-1)*width+j,b=a0+1
   ix.push(a0,b,b+width,a0,b+width,a0+width)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 // Stitch the normals across the wrap without interpolating UVs backwards.
 const ns=g.attributes.normal
 for(let i=0;i<=stacks;i++){
   const a=i*(sides+1),b=a+sides
   const n=V().fromBufferAttribute(ns,a).add(V().fromBufferAttribute(ns,b)).normalize()
   ns.setXYZ(a,n.x,n.y,n.z);ns.setXYZ(b,n.x,n.y,n.z)
 }
 return g
}

// A narrow jacquard repeat, painted one pair of interlocking stitches at a time.
const knitted=[]
function yarn(rust=false){
 const slot=Number(rust)
 if(knitted[slot])return knitted[slot]
 const c=document.createElement('canvas');c.width=768;c.height=768
 const q=c.getContext('2d')
 let seed=4917
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 q.fillStyle=rust?'#5e2d21':'#243d3a';q.fillRect(0,0,768,768)
 const star=['0001000','0101010','0011100','1110111','0011100','0101010','0001000']
 q.lineCap='round'
 for(let i=0;i<72;i++)for(let j=-1;j<60;j++){
   const x=(i+.5)*768/72,y=j*12.8
   const band=j===7||j===19||j===21||j===5
   const gold=j===13&&i%9===3||j===9&&i%3===0||j===17&&i%3===0
   const motif=star[j-10]?.[i%9]==='1'
   const paint=gold?'#bd642b':band||motif?'#f3d7a0':j<4||j>22?(rust?'#8b4330':'#37584d'):(rust?'#592d27':'#203d38')
   for(const d of [-1,1]){
    q.beginPath();q.moveTo(x+d*3.85,y-2);q.quadraticCurveTo(x+d*4,y+4,x+d*.83,y+10)
    q.globalAlpha=.9;q.strokeStyle='#14201a';q.lineWidth=6;q.stroke()
    q.strokeStyle=paint;q.lineWidth=4.78;q.stroke()
    q.globalAlpha=.12+rand()*.17;q.strokeStyle='#fff1cc';q.lineWidth=2;q.stroke()
   }
 }
 for(let i=0;i<32000;i++){
  const x=rand()*768,y=rand()*768
  q.globalAlpha=.13*rand();q.fillStyle=i%2?'#fff2ce':'#110c00';q.fillRect(x,y,1.2,1+rand()*7)
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 knitted[slot]=map
 return map
}

function cupHand(grip,rust=false){
 const skin=new T.MeshStandardMaterial({color:0xc98768,vertexColors:true,roughness:.79})
 const nail=new T.MeshStandardMaterial({color:0xd9947d,roughness:.48})
 const root=new T.Group();grip.add(root)
 root.position.set(0,-.049,0)
 const wrist=V(.119,.015,.077).add(root.position)
 const map=yarn(rust)
 const knit=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.002,roughness:.96,side:T.DoubleSide,vertexColors:true})
 const palm=sweep([
   [.123,.014,.093,.029,.026,.61],[.121,.018,.078,.034,.028,.87],
   [.116,.026,.053,.039,.027,.93],[.113,.032,.024,.043,.025,1],
   [.111,.032,.0,.041,.022,.99],[.103,.032,-.015,.036,.019,.88],
   [.095,.031,-.024,.014,.004,.76],[.094,.03,-.025,.0001,.0001,.74]
 ])
 // A woollen half glove surrounds the palm and ends behind the knuckles.
 const cover=sweep([
   [.125,.01,.109,.031,.033,.77],[.122,.017,.089,.036,.033,.81],
   [.118,.023,.069,.037,.033,.94],[.117,.026,.049,.042,.033,1],
   [.115,.031,.022,.047,.031,1],[.114,.031,.003,.047,.026,1],
   [.11,.032,-.006,.045,.024,.99],[.108,.032,-.009,.043,.022,.95],
   [.106,.032,-.012,.041,.02,.8],[.105,.033,-.013,.039,.016,.6]
 ],48,72)
 const uvCover=cover.attributes.uv
 for(let i=0;i<uvCover.count;i++)uvCover.setY(i,.53+uvCover.getY(i)*.43)
 root.add(new T.Mesh(cover,knit))
 // The covered part of the palm must stay beneath the moving knit.
 for(let i=0;i<palm.attributes.position.count;i++){
   const p=palm.attributes.position
   p.setX(i,.116+.75*(p.getX(i)-.116));p.setY(i,.028+.76*(p.getY(i)-.028))
 }
 const digits=[palm]
 // Index threads the handle. The other fingers curl under the lower joint.
 for(let n=0;n<4;n++){
   const y=[.054,.027,.007,-.0094][n],r=[.0094,.0095,.009,.0076][n]
   const x=[.058,.055,.057,.066][n],tip=[.025,.025,.021,.016][n]
   const z=-.022+.003*n
   const line=[[.117,y+.004,.008,r*1.24,r*1.23,.91],[.11,y+.005,z+.016,r*1.31,r*1.27,.92],
    [.099,y+.003,z,r*1.15,r*1.21,.97],[.088,y+.002,z-.006,r*1.04,r*1.14,1],
    [.073,y+.001,z-.004,r*.97,r*1.04,.72],[x+.002,y+.001,z+.009,r*.99,r*1.06,.96],
    [x,y,.005,r*.91,r*.96,n?.91:.71],
    [x+.005,y-.001,tip-.006,r*.96,r*.99,.87],
    [x+.009,y,tip-.002,r*.84,r*.88,.78],
    [x+.015,y+.001,tip,r*.77,r*.8,.91],
    [x+.021,y+.001,tip-.001,r*.73,r*.72,.86],
    [x+.024,y+.001,tip-.002,r*.54,r*.55,.78],
    [x+.026,y+.001,tip-.003,.00008,.00008,.72]]
   // Curl the shorter fingers back into the palm. Set each distal joint
   // separately so the fingertips meet the handle at different heights.
   for(let i=7;i<line.length;i++){
    const t=(i-7)/(line.length-8)
    line[i][1]+=t*[.004,.0025,.002,.005][n]
    line[i][2]-=t*t*[.004,.001,.005,.0085][n]
    if(n===3)line[i][0]+=.006*t
   }
   const digit=sweep(line,72,22)
   const {position:p,color:c}=digit.attributes
   for(let i=0;i<p.count;i++){
     const t=Math.floor(i/23)/72
     const fold=Math.exp(-((t-.583)**2)/.00032)+.67*Math.exp(-((t-.745)**2)/.00024)
     const line=.616+.008*sin(p.getY(i)*220)
     const crease=Math.exp(-((t-line)**2)/.000104)+.6*Math.exp(-((t-line-.14)**2)/.000126)
     const shade=1-.2*fold-.16*crease-.13*Math.max(0,(.015-p.getZ(i))/.05)
     p.setY(i,y+(p.getY(i)-y)*(1-.032*crease))
     c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade)
   }
   digits.push(digit)
 }
 const joined=mergeGeometries(digits)
 root.add(new T.Mesh(joined,skin));digits.forEach(g=>g.dispose())
 const thumb=new T.Group()
 root.add(thumb);thumb.position.set(.121,.032,.053)
 const finger=sweep([
   [.118,.019,.054,.005,.005,.82],[.115,.032,.046,.013,.014,.88],
   [.11,.046,.04,.018,.017,.97],[.104,.061,.036,.015,.016,1],
   [.099,.071,.032,.013,.014,.99],[.092,.077,.019,.0128,.014,.97],
   [.086,.08,.014,.0118,.013,.88],[.079,.084,.01,.0125,.013,1],
   [.072,.086,.006,.0115,.012,1],[.066,.086,.003,.008,.009,.98],
   [.063,.086,.002,.0001,.0001,.9]
 ],60,24)
 const {position:fp,color:fc}=finger.attributes
 for(let i=0;i<fp.count;i++){
   const t=Math.floor(i/25)/60
   const contact=Math.max(0,1-Math.hypot(fp.getX(i)-.067,fp.getY(i)-.074,fp.getZ(i))/.021)
   const shade=1-.38*contact-.16*Math.exp(-((t-.55)**2)/.00022)
   fc.setXYZ(i,fc.getX(i)*shade,fc.getY(i)*shade,fc.getZ(i)*shade)
 }
 finger.translate(-thumb.position.x,-thumb.position.y,-thumb.position.z)
 thumb.add(new T.Mesh(finger,skin))
 // Knitted edging around the thumb opening.
 const welt=sweep([[.114,.04,.043,.018,.02,.65],[.11,.047,.042,.0193,.0197,.91],[.108,.051,.04,.0187,.0189,.88],[.107,.053,.038,.0176,.0184,.67],[.107,.054,.038,.015,.015,.51]],16,42)
 const welty=welt.attributes.uv
 for(let i=0;i<welty.count;i++)welty.setXY(i,welty.getX(i)*.5,.53+welty.getY(i)*.076)
 root.add(new T.Mesh(welt,knit))
 const tip=new T.Mesh(new T.SphereGeometry(1,28,16),nail)
 tip.scale.set(.0095,.0025,.0076)
 tip.position.set(.074,.095,.0125).sub(thumb.position);tip.rotation.set(.61,-.53,-.2,'YXZ')
 thumb.add(tip)
 // The cloth starts at the wrist. The ribbing and the wider patterned
 // section share the same centre line, moving with the solved forearm.
 return {map,knit,wrist,thumb,skin,nail}
}

function forearm(scene,knit){
 const sleeve=new T.Group();scene.add(sleeve)

 const points=[[.024,-.013],[.035,-.014],[.038,-.012],[.039,-.008],[.038,.012],[.04,.018],[.04,.024],[.039,.029],[.047,.033],[.05,.041],[.048,.052],[.049,.088],[.051,.109],[.054,.115],[.051,.125],[.05,.139],[.057,.15],[.058,.159],[.056,.169],[.064,.216],[.061,.231],[.06,.283],[.063,.296]]
 const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),112)
 const {position,uv}=geo.attributes,colors=[]
 for(let i=0;i<position.count;i++){
   const a=uv.getX(i)*tau,y=position.getY(i)
   const rib=y<.029?.027*cos(a*28):.021*sin(11*a+133*y)+.016*sin(8*a-11*y)
   const tone=(i%points.length<2?.39:y>.02&&y<.034?.58:.98)+rib*3
   colors.push(tone,tone,tone)
   position.setXYZ(i,position.getX(i)*(1+rib),y+.0017*sin(a*6+35*y),position.getZ(i)*(1+rib))
   uv.setY(i,.57-(y+.013)*3.72)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 sleeve.add(new T.Mesh(geo,knit))
 return sleeve
}

export function tableHand(cup,side){
 const grip=new T.Group()
 cup.add(grip)
 const {knit,thumb,skin,nail}=cupHand(grip,side===1)
 // Enter the glove through its woven opening. Bend the sleeve out to
 // each seat after the welt rather than stretching the wrist with it.
 const cuff=sweep([
   [.12,-.031,.08,.025,.025,.51],[.123,-.034,.089,.033,.032,.69],
   [.125,-.038,.099,.039,.037,.95],[.126,-.039,.106,.04,.039,1],
   [.127,-.04,.12,.038,.037,.91],[.13,-.04,.127,.039,.038,.64],
   [.134,-.04,.135,.046,.043,.82],[.151,-.039,.159,.046,.045,1],
   [.195,-.033,.19,.052,.049,.99],[.271,-.016,.225,.055,.053,.98],
   [.292,-.011,.233,.059,.056,1],[.312,-.006,.24,.056,.054,.88],
   [.373,.006,.261,.06,.057,.98],[.523,.044,.313,.063,.061,1],
   [.728,.086,.384,.065,.062,1],[1.02,.148,.498,.068,.065,1]
 ],112,72)
 const {uv,position}=cuff.attributes
 let travel=0
 for(let i=0;i<position.count;i+=73){
   if(i)travel+=V().fromBufferAttribute(position,i).distanceTo(V().fromBufferAttribute(position,i-73))
   for(let j=0;j<=72;j++)uv.setY(i+j,.57-travel*3.68)
 }
 grip.add(new T.Mesh(cuff,knit))
 // The two people sit on opposite sides of the table. The thumbs face
 // the cup rims and the wool cuffs follow each handle through the tilt.
 if(side===1){
   nail.color.set(0xaa6f5e)
   skin.color.set(0x965d43)
 }
 grip.scale.set(1.79,1.39,1.53)
 let reach=0
 grip.visible=false
 return (dt,active,lift)=>{
   reach=T.MathUtils.clamp(reach+(active?7:-5)*dt,0,1)
   grip.visible=reach>0
   if(!grip.visible)return
   const t=1-T.MathUtils.smoothstep(reach,0,1)
   grip.position.set(.004+.78*t,.072+.121*t,.048*t)
   grip.rotation.x=-.26-.21*t
   thumb.rotation.set(-.04*t,-.07*lift,.15*t+.04*lift)
 }
}

// The same glove closes on the moka handle. Keep the sleeve in the
// stove frame so the wrist can rotate while the elbow stays off-camera.
export function mokaHand(pot,stove){
 const grip=new T.Group()
 pot.add(grip)
 const {knit,wrist,thumb}=cupHand(grip)
 grip.scale.set(1.32,1.17,1.21)
 const sleeve=forearm(stove,knit)
 const point=V(),axis=V()
 const pose=()=>{
   grip.visible=sleeve.visible=!!pose.holding
   if(!pose.holding)return
   grip.position.set(.046,.239,0)
   grip.rotation.x=-.14
   thumb.rotation.y=-.082*pot.rotation.z
   grip.localToWorld(point.copy(wrist))
   stove.worldToLocal(point)
   axis.set(.69,.23,.72).sub(point).normalize()
   sleeve.position.copy(point).addScaledVector(axis,-.018)
   sleeve.quaternion.setFromUnitVectors(up,axis)
   sleeve.scale.set(1.32,3.4,1.24)
 }
 pose()
 return pose
}

export function rightArm(scene,grip){
 const {map,knit,wrist,thumb}=cupHand(grip)
 const sleeve=forearm(scene,knit)
 const upper=new T.Mesh(new T.CapsuleGeometry(.061,.186,6,20),new T.MeshStandardMaterial({map,roughness:1}))
 scene.add(upper)
 const shoulder=V(.172,-.224,.062),pole=V(.68,-1,.12),arm=V(),elbow=V(),across=V(),axis=V(),joint=V()
 const fore=.261,humerus=.296
 let bend=0
 function pose(lift,sway){
   thumb.rotation.set(.035*sway,-.058*lift,.049*lift)
   grip.localToWorld(joint.copy(wrist))
   // Circle of possible elbow positions for two fixed bone lengths. The
   // elbow pole points down and out, never across the player's chest.
   arm.subVectors(joint,shoulder)
   const d=arm.length();arm.normalize()
   const u=(humerus*humerus-fore*fore+d*d)/(2*d)
   across.copy(pole).addScaledVector(arm,-pole.dot(arm)).normalize()
   elbow.copy(shoulder).addScaledVector(arm,u).addScaledVector(across,Math.sqrt(Math.max(0,humerus*humerus-u*u)))
   axis.subVectors(elbow,joint)
   bend=Math.acos(T.MathUtils.clamp(axis.dot(across.subVectors(elbow,shoulder))/(fore*humerus),-1,1))
   sleeve.position.copy(joint)
   sleeve.quaternion.setFromUnitVectors(up,axis.normalize())
   sleeve.rotateY(.21+.52*lift+sway*.028)
   upper.position.lerpVectors(elbow,shoulder,.5)
   upper.quaternion.setFromUnitVectors(up,axis.subVectors(shoulder,elbow).normalize())
 }
 return {pose,report:()=>({forearm:joint.distanceTo(elbow),upper:elbow.distanceTo(shoulder),wrist:joint.toArray(),elbow:elbow.toArray(),bend})}
}
