import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const V=(...p)=>new T.Vector3(...p), up=V(0,1,0), tau=PI*2

// Smooth cross sections in a transported frame. Dimensions below are metres.
// The radius narrows in the folds of the knuckles and broadens over the pads.
export function sweep(rows,stacks=48,sides=24){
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
 g.setIndex(ix)
 return finishRings(g,stacks,sides)
}

function finishRings(g,stacks,sides){
 g.computeVertexNormals()
 // Stitch the normals across the wrap without interpolating UVs backwards.
 const ns=g.attributes.normal
 for(let i=0;i<=stacks;i++){
   const a=i*(sides+1),b=a+sides
   const n=V().fromBufferAttribute(ns,a).add(V().fromBufferAttribute(ns,b)).normalize()
   ns.setXYZ(a,n.x,n.y,n.z);ns.setXYZ(b,n.x,n.y,n.z)
 }
 return g
}

const ramp=T.MathUtils.smoothstep
const bell=x=>Math.exp(-x*x)

// Keep all modelling in the local frame of the bent finger. This also
// works on the mirrored left hand and leaves the closing poses intact.
export function sculptDigit(g,sides,joints,n,grip){
 const {position:p,color:c}=g.attributes
 const width=sides+1,stacks=p.count/width-1
 const centers=[],q=V(),out=V(),across=V(),axis=V()
 const thumb=n===4,shaft=grip==='shaft'
 for(let i=0;i<=stacks;i++){
   const mid=V()
   for(let j=0;j<sides;j++)mid.add(q.fromBufferAttribute(p,i*width+j))
   centers.push(mid.divideScalar(sides))
 }
 for(let i=0;i<=stacks;i++){
   const t=i/stacks,mid=centers[i]
   axis.subVectors(centers[Math.min(stacks,i+1)],centers[Math.max(0,i-1)]).normalize()
   if(thumb)shaft?out.set(-.18,-.83,.57):out.set(-.23,.84,.56)
   else if(shaft)out.set(0,mid.y,mid.z)
   else out.set(-axis.z,0,axis.x)
   across.crossVectors(axis,out).normalize()
   out.crossVectors(across,axis).normalize()
   for(let j=0;j<=sides;j++){
     const k=i*width+j
     q.fromBufferAttribute(p,k).sub(mid)
     const radius=Math.max(.0001,q.length()),side=q.dot(across)/radius,d=q.dot(out)/radius
     const back=ramp(d,-.28,.74),inside=ramp(-d,.09,.91)
     const base=thumb?.34:.13
     const cuff=1-ramp(t,base-.08,base+.13)
     let crease=0,joint=0,ridge=0
     for(const f of joints){
       const v=t-f+.014*side+.011*side*side+.004*sin(side*6+n*2)
       const taper=1-.65*side*side
       crease+=taper*(bell(v/.010)+.48*bell((v+.028-.009*side)/.009))
       ridge+=taper*bell((v-.014)/.011)
       joint+=bell(v/.068)
     }
     // Subtle planes over the phalanges and flatter, paler pressure pads.
     const pad=inside*ramp(t,.33,.69)
     const plane=bell((side+.38)/.47)*back
     const bulge=.036*joint*back+.026*plane-.034*crease-.064*pad
     q.multiplyScalar(1+bulge)
     // The nail follows the last segment so it cannot drift during a grip.
     const end=shaft?.797:grip==='moka'?.806:.797
     const x=(t-end)/.092,y=(side+.065*x+.041*sin(3*n))/.68
     const edge=Math.pow(Math.abs(x)**3+Math.abs(y*(1-.1*x))**3,1/3)
     const plate=thumb?0:ramp(d,.56,.8)*(1-ramp(edge,.83,1.14))
     const cuticle=thumb?0:ramp(d,.55,.78)*bell((edge-1.09)/.17)
     const tip=plate*ramp(x,.45,.96)
     const moon=plate*(1-ramp(x+.3*y*y,-.81,-.38))
     q.addScaledVector(out,.00029*plate).add(mid)
     p.setXYZ(k,q.x,q.y,q.z)
     const contact=inside*(.14+.24*ramp(t,.29,.64))
     const web=Math.abs(side)**5*(.09+.15*(1-ramp(t,.61,.91)))
     const ao=(1-contact-web)*(1-.41*cuff)*(1-.27*crease-.21*cuticle)
     const warm=joint*.88+pad*.46+.27*bell((t-.9)/.13)
     const cool=back*bell((side-.52)/.46)+.81*crease
     const tone=ao*(.95+.13*plane+.10*ridge+.045*side+.022*sin(19*t+4*side+n))
     const glint=.29*tip+.12*moon+.053*plate*bell((y+.27)/.28)
     c.setXYZ(k,c.getX(k)*tone*(1+.038*warm-.097*cool+.145*plate+glint),
       c.getY(k)*tone*(.98-.144*warm+.04*cool+.23*plate+1.5*glint),
       c.getZ(k)*tone*(1-.094*warm+.168*cool+.45*plate+1.9*glint))
   }
 }
 return finishRings(g,stacks,sides)
}

// A shallow, tapered thumbnail with a cooler root and a worn ivory edge.
export function thumbnail(){
 const g=new T.SphereGeometry(1,36,22),p=g.attributes.position,col=[]
 for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getZ(i),h=p.getY(i)
   const rim=1-ramp(u-.13*v*v,-.82,-.65)
   const root=ramp(u-.29*v*v,.36,.77)
   const light=.80+.18*Math.abs(h)+.028*sin(27*v+u)+.045*v
   p.setXYZ(i,u+.047*v,h*(1-.19*u),v*(1-.15*u)+.045*u*u)
   col.push(light+.16*rim+.043*root,light+.39*rim+.12*root,light+.43*rim+.163*root)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 return g
}

// Gather the half glove into a narrow rolled edge behind the knuckles.
export function gatherWool(g,sides){
 const {position:p,uv,color}=g.attributes
 const stacks=p.count/(sides+1)-1
 for(let i=0;i<p.count;i++){
   const a=uv.getX(i)*tau,t=uv.getY(i)
   const crease=bell((t-.818+.036*sin(3*a)+.019*cos(5*a))/.045)
   const welt=bell((t-.91+.025*sin(3*a))/.043)
   const pleat=sin(7*a+4*t)*ramp(t,.22,.85)
   const shift=.00085*pleat-.00142*crease+.00103*welt
   const light=1-.28*crease+.105*welt+.09*pleat-.24*ramp(t,.94,1)
   p.setXYZ(i,p.getX(i)+shift*g.attributes.normal.getX(i),p.getY(i)+shift*g.attributes.normal.getY(i),p.getZ(i)+shift*g.attributes.normal.getZ(i))
   color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
   uv.setY(i,t+.009*pleat-.009*crease)
 }
 // Unroll the gathered surface by measured arc length. Elliptical
 // sections otherwise stretch stitches near the thumb and pinch at the hem.
 const v=V(),q=V(),distance=[]
 let length=0
 for(let i=0;i<=stacks;i++){
   const base=i*(sides+1)
   let girth=0
   for(let j=0;j<=sides;j++){
     const k=base+j
     v.fromBufferAttribute(p,k)
     if(j)girth+=v.distanceTo(q.fromBufferAttribute(p,k-1))
     if(i)length+=v.distanceTo(q.fromBufferAttribute(p,k-sides-1))/(sides+1)
     uv.setX(k,girth)
   }
   distance.push(length)
   for(let j=0;j<=sides;j++)uv.setX(base+j,uv.getX(base+j)/girth)
 }
 for(let i=0;i<=stacks;i++)for(let j=0;j<=sides;j++)uv.setY(i*(sides+1)+j,distance[i]/length)
 return finishRings(g,stacks,sides)
}

// A narrow jacquard repeat, painted one pair of interlocking stitches at a time.
const knitted=[]
export function yarn(rust=false){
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

export function cupHand(grip,rust=false,wrap=null){
 const skin=new T.MeshStandardMaterial({color:0xc6876c,vertexColors:true,roughness:.78})
 const nail=new T.MeshStandardMaterial({color:0xd9947d,vertexColors:true,roughness:.43})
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
 gatherWool(cover,72)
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
 if(wrap)wrap(root,skin)
 else for(let n=0;n<4;n++){
   const y=[.054,.027,.007,-.0094][n],r=[.0094,.0095,.009,.0076][n]
   const x=[.058,.052,.058,.07][n],tip=[.025,.028,.022,.013][n]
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
    line[i][1]+=t*[.004,-.001,.0015,.0065][n]
    line[i][2]-=t*t*[.004,.001,.005,.0085][n]
    if(n===3)line[i][0]+=.006*t
   }
   digits.push(sculptDigit(sweep(line,80,24),24,[.34,.585,.679],n,'cup'))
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
   [.072,.086,.006,.011,.011,1],[.067,.085,.004,.0087,.0094,.97],
   [.064,.084,.003,.0052,.0057,.93],[.062,.083,.002,.0001,.0001,.86]
 ],80,28)
 sculptDigit(finger,28,[.395,.599],4,'cup')
 const {position:fp,color:fc}=finger.attributes
 for(let i=0;i<fp.count;i++){
   const contact=Math.max(0,1-Math.hypot(fp.getX(i)-.067,fp.getY(i)-.074,fp.getZ(i))/.021)
   const shade=1-.55*contact
   fc.setXYZ(i,fc.getX(i)*shade,fc.getY(i)*shade,fc.getZ(i)*shade)
 }
 finger.translate(-thumb.position.x,-thumb.position.y,-thumb.position.z)
 thumb.add(new T.Mesh(finger,skin))
 // Knitted edging around the thumb opening.
 const welt=sweep([[.114,.04,.043,.018,.02,.65],[.11,.047,.042,.0193,.0197,.91],[.108,.051,.04,.0187,.0189,.88],[.107,.053,.038,.0176,.0184,.67],[.107,.054,.038,.015,.015,.51]],16,42)
 const welty=welt.attributes.uv
 for(let i=0;i<welty.count;i++)welty.setXY(i,welty.getX(i)*.5,.53+welty.getY(i)*.076)
 root.add(new T.Mesh(welt,knit))
 const tip=new T.Mesh(thumbnail(),nail)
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
 let pads
 // At the four pad heights the 16 mm tube in moka.js slopes inwards.
 // Work in the glove's scaled frame, behind the shaft then round its face.
 function wrap(root,skin){
   const digits=[],pressed=[]
   for(let n=0;n<4;n++){
     const x=([.150,.147,.1425,.139][n]-.046)/1.32
     const y=([.230,.207,.185,.165][n]-.239)/1.17+.049
     const r=[.0096,.00935,.00885,.0079][n],d=n===3?.0015:0
     const rows=[
       [.116,y+.008,.009,1.25,.82],[.112,y+.007,-.009,1.24,.91],
       [.101,y+.004,-.02,1.12,.97],[x+.01,y+.002,-.023,1.03,.97],
       [x-.004,y,-.023+d,.97,.8],[x-.016,y,-.016+d,1.01,.98],
       [x-.0215+d,y,-.003,.97,.94],[x-.02+d,y,.009,.93,.82],
       [x-.014,y+.0005,.017,.89,.98],[x-.006,y+.001,.021-d,.85,.86],
       [x+.001,y+.0015,.0215-d,.8,1],[x+.006,y+.002,.0205-d,.7,.97],
       [x+.01,y+.002,.019-d,.45,.91],[x+.0115,y+.002,.018-d,.012,.82]
     ]
     const digit=sweep(rows.map(([u,v,w,k,l])=>[u,v,w,k*r,k*r*1.03,l]),80,24)
     sculptDigit(digit,24,[.32,.546,.684],n,'moka')
     const {position:p,uv}=digit.attributes
     for(let i=0;i<p.count;i++){
       const pad=T.MathUtils.smoothstep(uv.getY(i),.55,.97)
       pressed.push(.0015*pad,.0007*pad,-.00145*pad)
     }
     digits.push(digit)
   }
   const geo=mergeGeometries(digits)
   digits.forEach(g=>g.dispose())
   geo.morphTargetsRelative=true
   geo.morphAttributes.position=[new T.Float32BufferAttribute(pressed,3)]
   pads=new T.Mesh(geo,skin);root.add(pads)
 }
 const {knit,wrist,thumb}=cupHand(grip,false,wrap)
 grip.scale.set(1.32,1.17,1.21)
 grip.position.set(.046,.239,0)
 // Keep the rolled edge inside the glove, then carry its tangent into
 // a bending forearm. Only the cuff crosses the jacquard band of the map.
 const N=56,K=52
 const cloth=sweep([[0,0,0,.04],[0,0,1,.062]],N,K)
 const sleeve=new T.Mesh(cloth,knit);stove.add(sleeve)
 sleeve.frustumCulled=false
 const {position:p,color,uv}=cloth.attributes
 const a=V(),b=V(),c=V(),end=V(.69,.17,.72)
 const path=new T.CubicBezierCurve3(a,b,c,end)
 const axis=V(),u=V(),v=V(),pt=V(),last=V(),q=V()
 const smooth=T.MathUtils.smoothstep
 const pose=()=>{
   grip.visible=sleeve.visible=!!pose.holding
   if(!pose.holding)return
   const lift=smooth(pot.position.y,.022,.256),tilt=smooth(pot.rotation.z,0,1.15)
   const pressure=.43*lift+.57*tilt
   pads.morphTargetInfluences[0]=pressure
   thumb.rotation.set(.032*lift,-.023*pressure,-.128+.041*pressure)
   stove.worldToLocal(grip.localToWorld(a.copy(wrist)))
   stove.worldToLocal(grip.localToWorld(b.set(.132,-.05,.182)))
   c.set(.539-.055*tilt,.166+.084*lift,.451)
   u.set(0,1,0).applyQuaternion(pot.quaternion)
   let dist=0
   for(let i=0;i<=N;i++){
     const t=i/N,f=t*(.29+.71*t)
     path.getPoint(f,pt);path.getTangent(f,axis)
     if(i)dist+=pt.distanceTo(last)
     last.copy(pt)
     v.crossVectors(axis,u).normalize();u.crossVectors(v,axis).normalize()
     const turn=smooth(dist,.009,.037),wool=smooth(dist,.077,.098)
     const fold=Math.exp(-((dist-.085)**2)/.000045)
     const radius=.03+.021*turn+.007*wool+.011*t-.0038*fold+.002*sin(71*dist)*wool
     // Reverse only at complete rings, so a turning UV never flattens
     // the stitches across one strip of triangles as the arm bends.
     const s=i/31
     const yarnV=i<=31?.255+1.265*s*(.4+.6*s):1.52-.065*Math.abs((i-24)%14-7)
     for(let j=0;j<=K;j++){
       const k=i*(K+1)+j,h=tau*j/K
       const rib=.019*cos(18*h)*(1-wool)+.026*sin(7*h+37*dist)*wool
       const r=radius*(1+rib)
       q.copy(pt).addScaledVector(u,r*cos(h)).addScaledVector(v,r*sin(h))
       const tone=(.51+.48*turn-.24*fold)*(1+rib)
       p.setXYZ(k,q.x,q.y,q.z);uv.setY(k,yarnV);color.setXYZ(k,tone,tone,tone)
     }
   }
   cloth.computeVertexNormals()
   p.needsUpdate=uv.needsUpdate=color.needsUpdate=true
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
