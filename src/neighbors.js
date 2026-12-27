import * as T from 'three'
const {sin,cos,PI,sqrt,exp}=Math,V=(...a)=>new T.Vector3(...a)
const mix=(c,k)=>new T.Color(c).multiplyScalar(k)
// One shared fabric atlas. The lower swatch is plain linen and the upper is
// the carpenter's woven check. Mipmaps keep the weave quiet at walking distance.
function cloth(){
 const size=512,pixels=new Uint8Array(size*size*4)
 let seed=4519
 for(let i=0;i<size*size;i++){
   const x=i%size,y=Math.floor(i/size)
   const dye=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
   const thread=.87+.126*dye+.021*cos(PI*x)+.022*sin(y*2.1)
   const band=k=>k%32<11?.55:k%32<14?.84:k%32===18?.22:0
   const a=y>255?1-(1-band(x))*(1-band(y)):0
   for(let j=0;j<3;j++)pixels[4*i+j]=Math.min(255,Math.round(244*thread*(1-a*[.71,.94,.965][j])))
   pixels[i*4+3]=255
 }
 const map=new T.DataTexture(pixels,size,size)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return new T.MeshStandardMaterial({roughness:.92,vertexColors:true,map})
}
let surface
function build(which){
 surface??=cloth()
 const lady=which===0,man=which===1,girl=which===2
 let seed=221+which,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const at=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const coat=[0xecab42,0xe8b98e,0x8b985e][which],lining=[0xa96828,0x732e26,0x455c4b][which]
 const warm=[0x405640,0x68362a,0xb94d31][which],wool=[0x687351,0xb06743,0xe67342][which]
 const hair=[0xf5e6cf,0x837263,0x964b22][which],root=[0x8e7867,0x463631,0x48261d][which]
 const skin=[0xf6b183,0xd78d61,0xf5bc88][which],lip=0x813928,ink=0x331f18,brass=0xc38a4a
 let positions=[],colors=[],normals=[],indices=[],uvs=[],checks=false
 const g=new T.Group()
 function push(shape,col,xf=null,paint){
  const base=positions.length/3
  if(xf)shape.applyMatrix4(xf)
  const vc=new T.Color(col)
  let a=shape.attributes
  for(let i=0;i<a.position.count;i++){
   let x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i),ny=a.normal.getY(i)
   // Axis tilt avoids stretched grain on the folds at the sides.
   if(checks)uvs.push((x+z*.54)*1.21,.535+(y-.45)*.625)
   else uvs.push(x*.85+z*.43,.218+.11*y+.063*z)
   positions.push(x,y,z);normals.push(a.normal.getX(i),ny,a.normal.getZ(i))
   const c=paint?paint(x,y,z,vc.clone()):vc
   let val=.946+.167*ny+.129*rand()+.036*cos(x*123+y*26-z*55)
   colors.push(c.r*val,c.g*val,c.b*val)
  }
  for(let i of shape.index.array)indices.push(i+base)
 }
 function finish(name){
  let geo=new T.BufferGeometry()
  for(let [id,a] of [['uv',uvs],['color',colors],['position',positions],['normal',normals]])geo.setAttribute(id,new T.Float32BufferAttribute(a,id==="uv"?2:3))
  geo.setIndex(indices);let m=new T.Mesh(geo,surface)
  m.name=name;m.castShadow=m.receiveShadow=true;g.add(m)
  positions=[];colors=[];normals=[];indices=[];uvs=[]
  return m
 }
 function egg(c,x,y,z,w,h,d,rot=0,n=12){
   const q=new T.Quaternion().setFromEuler(new T.Euler(0,0,rot))
   push(new T.SphereGeometry(1,n,Math.max(6,n*.61|0)),c,new T.Matrix4().compose(V(x,y,z),q,V(w,h,d)))
 }
 function rod(c,a,b,r,R=r,n=14){
   const delta=V(...b).sub(V(...a)),len=delta.length(),Q=new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize())
   push(new T.CylinderGeometry(R,r,len,n),c,new T.Matrix4().compose(V(...at(a,b,.5)),Q,V(1,1,1)))
 }
 function line(c,r,...a){
   push(new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p=>V(...p))),a.length*3,r,6,false),c)
 }
 // Horizontal sections [elevation, radius X, radius Z, center Z, center X].
 function loft(c,levels,paint,n=32,fold=0){
   const geo=new T.BufferGeometry(),pos=[],ix=[]
   for(let j=0;j<levels.length;j++){
    const [y,w,d,z=0,x=0]=levels[j]
    for(let k=0;k<n;k++){
     let a=k/n*PI*2,u=1+fold*sin(a*11+y*5)
     pos.push(x+w*sin(a)*u,y,z+d*cos(a)*u)
     if(j){
       const i=j*n+k,l=j*n+(k+1)%n
       ix.push(i-n,l-n,i,l-n,l,i)
     }
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals()
   push(geo,c,null,paint)
 }
 // Swept cloth and hair use sections perpendicular to the local centreline.
 // Carry the transverse frame through the bend to keep the panel seams aligned.
 function sweep(c,path,n=12,paint,wrinkle=0,up=V(0,1,0)){
   const xyz=[],idx=[],shades=[],geo=new T.BufferGeometry()
   const P=path.map(([x,y,z])=>V(x,y,z)),closed=P[0].distanceTo(P.at(-1))<1e-5
   for(let j=0;j<P.length;j++){
     const [,,,w,h=w]=path[j]
     const fore=j===P.length-1?(closed?1:j):j+1,back=j===0?(closed?P.length-2:j):j-1
     if(closed)up=V(0,1,0)
     const tangent=P[fore].clone().sub(P[back]).normalize()
     if(Math.abs(tangent.dot(up))>.996)up=V(0,0,1)
     const across=up.clone().cross(tangent).normalize()
     up=tangent.clone().cross(across)
     for(let k=0;k<n;k++){
       const a=k*2*PI/n,u=closed?j%(P.length-1):j,fold=1+wrinkle*(sin(5*a+u*.41)+.53*sin(8*a-u*.66))
       const p=P[j].clone().addScaledVector(across,cos(a)*w*fold).addScaledVector(up,sin(a)*h*fold)
       xyz.push(p.x,p.y,p.z)
       if(paint)shades.push(paint(j,a,new T.Color(c)))
       const i=j*n+k,l=j*n+(k+1)%n
       if(j)idx.push(i-n,l-n,i,l-n,l,i)
     }
   }
   // Close the turned edges, including the small fingertips visible through the loop.
   if(!closed){
     const end=(P.length-1)*n
     for(let k=1;k<n-1;k++)idx.push(0,k+1,k,end,end+k,end+k+1)
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(idx);geo.computeVertexNormals()
   let cursor=0
   push(geo,c,null,paint?()=>shades[cursor++]:null)
 }
 function ring(c,x,y,z,w,d,r,tilt=0){
   let m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(PI/2,tilt,0)),V(1,d/w,1))
   push(new T.TorusGeometry(w,r,7,32),c,m)
 }
 const leather=0x563522,jeans=man?0x344047:0x504a3f,glove=man?0x9b5634:lady?0x964632:0x854831
 for(let s of [-1,1]){
  let foot=s*(man?.165:.12),z=-.41+s*.064
  // Rugged boots, felt cuffs and crossed laces
  egg(0x251b14,foot,.027,z-.054,.083,.027,.154,0,16)
  egg(leather,foot,.071,z-.058,.081,.056,.147,0,16)
  rod(leather,[foot,.069,z],[foot,.196,z+.015],.078,.068)
  ring(mix(leather,1.4),foot,.103,z+.005,.076,.073,.007)
  rod(0x877057,[foot,.177,z+.016],[foot,.212,z+.017],.073,.075)
  for(let j=0;j<3;j++){
    let y=.118+j*.019
    for(let f of [-1,1])rod(0xbd9052,[foot-.041,y,z-.049],[foot+.041,y+f*.016,z-.048],.0026)
  }
  const knee=[s*(man?.16:.103),.527,-.358]
  rod(jeans,[s*.11,.565,-.16],knee,.086,.088);egg(jeans,...knee,.088,.092,.089)
  rod(jeans,[foot,.197,z+.015],knee,.068,.09)
  for(let j=0;j<3;j++)egg(jeans,...at([foot,.197,z+.015],knee,.102+j*.056),.078,.02,.072,j*.163-.2)
 }

 // Travel satchel folded on the bench
 const bag=0x82512c
 loft(bag,[[.478,.123,.07,.005,-.451],[.5,.146,.095,.005,-.451],[.691,.152,.081,.002,-.451],[.743,.129,.033,0,-.451],[.748,.13,.003,0,-.451]])
 egg(0x996336,-.451,.675,-.077,.155,.073,.035)
 for(let s of [-1,1]){
  let x=-.451+.079*s
  rod(leather,[x,.535,-.091],[x,.686,-.1],.014)
  egg(brass,x,.624,-.12,.01,.011,.004)
 }
 line(leather,.011,[-.586,.62,0],[-.657,.495,-.106],[-.47,.493,-.194],[-.299,.528,-.175],[-.308,.634,.012])
 // Buckles and the turnover of an oiled leather flap face the path.
 line(leather,.012,[-.558,.716,.016],[-.52,.78,.024],[-.437,.789,.025],[-.369,.762,.026],[-.347,.718,.019])
 loft(0xa06132,[[.614,.122,.017,.084,-.451],[.633,.143,.024,.082,-.451],[.683,.148,.025,.074,-.451],[.732,.139,.022,.031,-.451],[.747,.131,.015,.006,-.451],[.752,.126,.001,0,-.451]])
 for(let s of [-1,1]){
   const x=-.451+.085*s
   sweep(0x63371e,[[x,.55,.089,.017,.005],[x,.566,.1,.019,.007],[x,.623,.112,.018,.006],[x,.705,.099,.017,.009],[x,.753,.025,.017,.007],[x,.75,-.018,.017,.006]],10,null,0,V(0,0,1))
   line(brass,.003,[x-.02,.597,.113],[x+.02,.597,.113],[x+.02,.622,.119],[x-.02,.622,.119],[x-.02,.597,.113])
   egg(brass,x,.566,.107,.006,.006,.004)
 }
 const body=finish('Neighbor · boots and satchel')
 // Shape the lap to the thighs. A compressed, flat hem lies on the bench
 // at 478 mm. The inner edge ends under the skirt, clear of the rear panel.
 const linen=0xffe2b1
 const panel=[
  [.478,.147,.117,-.014],[.478,.197,.141,-.025],[.487,.223,.173,-.041],
  [.501,.233,.199,-.059],[.514,.236,.217,-.076],[.52,.239,.22,-.077],
  [.533,.241,.219,-.077],[.552,.243,.213,-.069],[.589,.244,.204,-.067],
  [.627,.243,.204,-.068],[.653,.237,.212,-.074],[.675,.233,.202,-.071],
  [.691,.229,.193,-.06],[.704,.22,.18,-.045],[.723,.221,.176,-.039],
  [.736,.227,.178,-.039],[.748,.222,.172,-.041],[.761,.21,.168,-.045],
  [.785,.211,.163,-.05],[.806,.214,.163,-.054],[.841,.211,.162,-.06],
  [.875,.216,.163,-.066],[.912,.227,.163,-.074],[.952,.233,.157,-.078],
  [.996,.232,.149,-.082],[1.024,.229,.135,-.086],[1.049,.206,.123,-.087],
  [1.073,.161,.117,-.089],[1.091,.125,.102,-.087],[1.109,.08,.082,-.08]]
 checks=man
 loft(coat,panel,(x,y,z,c)=>{
   if(y<.518)c.lerp(new T.Color(lining),.68)
   if(y<.537&&y>.532)c.lerp(new T.Color(linen),.3)
   // Occlusion in compressed folds and under the yoke.
   const shade=.69+.31*Math.min(1,Math.max(0,(y-.478)*1.68))
   return c.multiplyScalar(shade*(y<.49?.48:y>.738&&y<.763?.76:y>.602&&y<.643?.85:1))
 },52,.026)
 checks=false
 // A short back yoke, raised piping and turned seams.
 const edge=(y,a,s=1)=>{
   let j=panel.findIndex(row=>row[0]>=y)
   let b=panel[j],u=panel[j-1]
   let [,w,d,z]=at(u,b,(y-u[0])/(b[0]-u[0]))
   const drape=s*(1+.026*sin(11*a+5*y))
   return [w*sin(a)*drape,y,z+d*cos(a)*drape]
 }
 for(let s of [-1,1]){
  const seam=[.516,.608,.688,.723,.736,.76,.812,.91,.96].map((y,i)=>edge(y,s*(.82-.19*sin(i*.314)),1.009))
  line(mix(lining,1.41),.0029,...seam)
  if(man){
    const braces=[.692,.737,.761,.843,.952,1.024,1.055,1.083].map((y,i)=>[...edge(y,s*(.43+.06*i),1.025),.022,.009])
    sweep(leather,braces,12,null,0,V(0,0,1))
    egg(brass,...edge(.795,s*.56,1.085),.025,.023,.009)
  }
 }
 line(lining,.004,...Array.from({length:21},(_,i)=>edge(.519,(i-10)*.21,1.004)))
 for(let y=.719;y<1.055;y+=.083){
   const p=edge(y,PI,1.03)
   egg(leather,...p,.016,.016,.007)
   egg(brass,p[0],p[1],p[2]-.006,.011,.011,.005)
 }
 // Record the rings from each elbow through the cuff and its mitten.
 // The whole coat still draws in one pass, even during the handoff.
 const mugX=.056,mugZ=-.643,arms=[]
 for(let s of [-1,1]){
   const e=s*(man?.277:.26),h=mugX+.109*s
   const forward=s>0?.008:-.018
   const sleeve=[
    [.079*s,1.011,-.072,.057,.064],[.126*s,1.004,-.073,.098,.087],
    [.171*s,.996,-.091,.109,.092],[.203*s,.985,-.128,.105,.093],
    [.222*s,.968,-.161,.095,.091],[.227*s,.958,-.18,.097,.092],
    [.234*s,.947,-.202,.093,.086],[.239*s,.935,-.227,.083,.081],
    [.246*s,.925,-.247,.088,.088],[.25*s,.917,-.266,.084,.083],
    [e,.906,-.302+forward,.079,.077],[e+.005*s,.911,-.331+forward,.083,.078],
    [e,.935,-.358+forward,.084,.078],[e-.007*s,.955,-.381+forward,.081,.074],
    [e-.018*s,.963,-.405+forward,.083,.069],[e-.024*s,.964,-.42+forward,.072,.065],
    [e-.033*s,.965,-.434+forward,.079,.072],[e-.043*s,.96,-.451+forward,.076,.07]]
   const start=sleeve.at(-1).slice(0,3),end=[h,.951,-.579]
   for(let [t,w] of [[.21,.069],[.34,.071],[.43,.065],[.54,.062],[.56,.067],[.71,.065],[.72,.065],[.76,.065],[.77,.065],[.85,.063],[.88,.061],[.89,.058],[.98,.057],[1,.052],[1.03,.039],[1.045,.016]]){
     sleeve.push([...at(start,end,t),w,w*.947])
   }
   const elbow=positions.length/3+10*24
   checks=man
   sweep(coat,sleeve,24,(j,a,c)=>{
     if(j>=22)c.set(j===24||j===25?linen:j<29?lining:man?leather:warm)
     if(j===6||j===15||j===20)c.multiplyScalar(.77)
     return c.multiplyScalar(.91+.09*cos(a*3-j*.3))
   },.027)
   checks=false
   const hand=positions.length/3
   // Wrap the palm along the wall, with fingers turned forward and a
   // separately modelled thumb hooked along the higher part of the taper.
   const grip=(a,y,r,w,d)=>{
     const reach=r-(s<0?.00084:.00049)
     return [mugX+s*reach*cos(a),y,mugZ+reach*sin(a),w,d]
   }
   const mitten=[
    [h,.951,-.565,.037,.043],grip(.49,.947,.103,.034,.047),
    grip(.23,.945,.096,.034,.05),grip(-.06,.941,.092,.032,.049),
    grip(-.31,.938,.09,.031,.046),grip(-.59,.937,.086,.027,.041),
    grip(-.78,.935,.082,.024,.032),grip(-.94,.936,.081,.017,.021),
    grip(-1.02,.937,.081,.003,.004)]
   sweep(glove,mitten,18,(j,a,c)=>c.multiplyScalar(.85+.17*sin(a)+.14*cos(j*1.3)),.011)
   sweep(mix(glove,1.25),[
    grip(.68,.965,.11,.014,.018),grip(.56,.98,.098,.022,.021),
    grip(.44,.989,.089,.022,.021),grip(.22,.994,.084,.021,.02),
    grip(-.026,.994,.082,.017,.017),grip(-.133,.992,.081,.008,.01),
    grip(-.159,.992,.081,.003,.003)
   ],14)
   line(mix(glove,1.53),.0018,...[[.39,.133],[.22,.128],[0,.124],[-.31,.121],[-.59,.113],[-.78,.106],[-.94,.097]].map(([a,r])=>grip(a,.944,r).slice(0,3)))
   arms.push({elbow,hand,end:positions.length/3,h,s})
   if(man){
     sweep(leather,[[s*.112,1.082,-.12,.023,.009],[s*.125,1.054,-.185,.023,.009],[s*.107,.963,-.224,.023,.009],[s*.1,.88,-.222,.023,.009],[s*.099,.841,-.214,.022,.009]],10,null,0,V(0,0,1))
     egg(brass,s*.1,.891,-.236,.019,.019,.009)
   }
 }
 rod(skin,[0,1.047,-.089],[0,1.253,-.12],.078,.073)
 // Folded hood over the back. Two loops of scarf cross beneath the chin.
 const hood=man?lining:coat
 const drape=[
  [-.137,1.052,-.192,.019,.023],[-.166,1.066,-.128,.045,.043],[-.18,1.062,-.062,.053,.049],
  [-.155,1.04,.013,.057,.057],[-.121,1.019,.07,.055,.059],[-.056,.984,.094,.052,.061],
  [0,.973,.103,.051,.064],[.066,.993,.094,.053,.057],[.128,1.024,.059,.055,.055],
  [.16,1.056,.016,.054,.052],[.175,1.072,-.068,.043,.045],[.159,1.065,-.135,.038,.041],[.131,1.021,-.195,.019,.025]]
 if(!man){
  sweep(hood,drape,24,(j,a,c)=>c.multiplyScalar(.93+.22*sin(a*3+.35)+.084*cos(a*6+j*.1)),.052)

 }
 const wrap=man?0x7e3625:lady?0xd4882d:warm
 for(let j=0;j<2;j++){
   const scarf=[]
   for(let k=0;k<=28;k++){
     const a=k*PI/14
     scarf.push([sin(a)*(.136-j*.013),1.086+j*.044+.017*sin(a+j*2.75)-.017*cos(a),-.101-.123*cos(a),.029+.008*sin(a+1),.05-j*.006])
   }
   sweep(j?mix(wrap,1.3):wrap,scarf,24,(i,a,c)=>{
     if(Math.abs(cos(a)-.866)<.01)c.lerp(new T.Color(linen),.44)
     return c.multiplyScalar(.93+.17*cos(3*a+.145*i))
   },.048)
 }
 if(!man){
   sweep(wrap,[[-.061,1.099,-.237,.038,.02],[-.088,1.038,-.259,.047,.019],[-.08,.974,-.254,.045,.018],[-.117,.914,-.246,.046,.014],[-.118,.886,-.246,.045,.014]],16,null,.05,V(0,0,1))
   for(let j=0;j<9;j++)rod(lady?lining:wool,[-.158+j*.01,.89,-.246],[-.154+j*.01,.854+.014*rand(),-.25],.0027)
 }
 const torso=finish('Neighbor · wool overcoat')
 // Enamel beaker with recessed coffee and an open loop facing away
 // from the hands. The contrasting edge remains above both thumbs.
 const enamel=[0x206365,0x30505b,0x274f4c][which]
 const cup=[[.883,.049],[.886,.051],[.893,.052],[.896,.055],[.99,.061],[1.019,.063],[1.025,.064],[1.025,.058],[1.011,.057]]
 loft(enamel,cup.map(([y,r])=>[y,r,r,mugZ,mugX]),(x,y,z,c)=>c.multiplyScalar(y<.895?.6:1),36)
 ring(linen,mugX,1.025,mugZ,.061,.061,.0045)
 ring(linen,mugX,1.005,mugZ,.062,.062,.002)
 ring(0x122f31,mugX,.89,mugZ,.052,.052,.0027)
 rod(0x341a12,[mugX,1.008,mugZ],[mugX,1.014,mugZ],.059,.059,36)
 ring(0x995326,mugX,1.014,mugZ,.055,.055,.0017)
 const loop=(r,y)=>[mugX+.22*r,y,mugZ-.976*r]
 line(enamel,.009,loop(.055,.991),loop(.097,.992),loop(.116,.98),loop(.115,.941),loop(.098,.923),loop(.051,.919))
 const mug=finish('Neighbor · cup at rest')
 const {position,normal}=torso.geometry.attributes
 for(const arm of arms){
   const {elbow,hand,end}=arm
   arm.xyz=position.array.slice(3*elbow,3*end)
   arm.nrm=normal.array.slice(3*elbow,3*end)
   arm.weights=Array.from({length:(hand-elbow)/24},(_,j)=>T.MathUtils.smoothstep(j,0,21))
 }
 const upper=arms[0].elbow-8*24
 const yoke=position.array.slice(3*upper,3*arms[0].elbow)
 const joint=V(man?-.277:-.26,.906,-.32)
 const forearm=V(-.038,.945,-.644).sub(joint)
 const vertex=V(),shade=V()
 let moving=false
 function receive(lift,reach,pull,spoon){
   if(!moving&&!lift&&!reach&&!spoon)return
   moving=!!(lift||reach||spoon)
   mug.position.set(.037*lift,.074*lift,.044*lift)
   const shift=V()
   // Allow the elbow to open away from the ribs. Blend the motion from
   // the shoulder, then rotate the forearm about the new elbow position.
   if(spoon){
     const {grab,raise,grip}=spoon
     const elbow=V(-.417+.033*raise,.927+.047*raise,-.28+.061*raise)
     const aim=g.worldToLocal(grip).sub(elbow)
     shift.subVectors(elbow,joint).multiplyScalar(grab)
     shift.y+=.054*sin(PI*grab)
     spoon.turn=new T.Quaternion().setFromUnitVectors(forearm.clone().normalize(),aim.clone().normalize())
     spoon.adjust=aim.sub(forearm.clone().applyQuaternion(spoon.turn))
   }
   for(let i=upper;i<arms[0].elbow;i++){
     const w=T.MathUtils.smoothstep(Math.floor((i-upper)/24),0,8)
     vertex.fromArray(yoke,3*(i-upper)).addScaledVector(shift,w)
     position.setXYZ(i,vertex.x,vertex.y,vertex.z)
   }
   position.addUpdateRange(3*upper,yoke.length)
   for(const {s,h,elbow,hand,end,xyz,nrm,weights} of arms){
     const f=s<0?reach:0
     const dx=mug.position.x*(1-f)+(-.091+.018*pull)*f
     const dy=mug.position.y*(1-f)+.021*f+.043*sin(PI*f)
     const dz=mug.position.z*(1-f)+(.004+.049*pull)*f
     // Roll the wrist out of its two-handed grip toward the rim.
     let a=1,b=0
     for(let i=elbow;i<end;i++){
       const n=i-elbow,j=3*n,w=i>=hand?1:weights[(n/24)|0]
       if(i<hand&&n%24===0){
         const turn=.69*f*T.MathUtils.smoothstep(n/24,15,23)
         a=cos(turn);b=sin(turn)
       }
       const x=xyz[j]-h,z=xyz[j+2]+.579
       position.setXYZ(i,h+x*a+z*b+dx*w,xyz[j+1]+dy*w,-.579+z*a-x*b+dz*w)
       normal.setXYZ(i,nrm[j]*a+nrm[j+2]*b,nrm[j+1],nrm[j+2]*a-nrm[j]*b)
       if(s<0&&spoon){
         const {turn,grab,adjust}=spoon
         const blend=grab*T.MathUtils.smoothstep(i<hand?n/24:24,0,9)
         vertex.fromArray(xyz,j).sub(joint).applyQuaternion(turn).add(joint)
         vertex.addScaledVector(adjust,w)
         const orig=shade.fromBufferAttribute(position,i)
         vertex.lerp(orig,1-blend).add(shift)
         position.setXYZ(i,vertex.x,vertex.y,vertex.z)
         vertex.fromArray(nrm,j).applyQuaternion(turn).lerp(shade.fromBufferAttribute(normal,i),1-blend).normalize()
         normal.setXYZ(i,vertex.x,vertex.y,vertex.z)
       }
     }
     for(const attr of [position,normal])attr.addUpdateRange(3*elbow,3*(end-elbow))
   }
   position.needsUpdate=normal.needsUpdate=true
 }

 // A gently tapered cheek profile, using the same surface to lay in facial features.
 const cheeks=[
 [-.125,.014,.024,-.045],[-.118,.048,.057,-.034],[-.101,.071,.076,-.026],[-.087,.089,.088,-.018],
 [-.069,.103,.104,-.011],[-.047,.114,.113,-.006],[-.032,.119,.12,0],[-.017,.122,.12,.001],
 [0,.122,.118,.002],[.018,.122,.118,.002],[.044,.123,.123,.003],[.069,.122,.125,.004],
 [.094,.111,.117,.005],[.122,.087,.094,.011],[.139,.051,.065,.013],[.145,.006,.006,.012]]
 function contour(x,y){
  const i=Math.max(1,cheeks.findIndex(k=>k[0]>y))
  const a=cheeks[i-1],b=cheeks[i]
  let [_,w,d,z]=at(a,b,(y-a[0])/(b[0]-a[0]))
  return z-d*sqrt(Math.max(0,1-x*x/(w*w)))
 }
 const pt=(x,y,d=.002)=>[x,y,contour(x,y)-d]
 const rosiness=new T.Color(0xef7051),stubble=new T.Color(0x735547)
 loft(skin,cheeks,(x,y,z,c)=>{
  let f=exp(-(((Math.abs(x)-.066)/.034)**2+((y+.041)/.031)**2))
  if(z<0)c.lerp(rosiness,.66*f)
  if(man&&y<-.062)c.lerp(stubble,.2)
  if(y>.04)c.multiplyScalar(.96-(y-.04)*3.8)
  return c
 },56)
 const lipsAt=positions.length/3
 const smile=man?-.075:-.074
 const crease=man?0xa1583f:0xb76447
 line(lip,.0028,pt(-.037,smile+.013),pt(-.024,smile+.004),pt(0,smile),pt(.021,smile+.003),pt(.037,smile+.011))
 line(0xcf7458,.0036,pt(-.014,smile-.003),pt(0,smile-.005),pt(.017,smile-.002))
 const lipsEnd=positions.length/3
 for(let s of [-1,1]){
   egg(skin,s*.118,-.026,.001,.022,.035,.023,s*.17)
   egg(0xcd785b,s*.128,-.028,-.013,.009,.024,.007)
   if(!man){
    const m=new T.Matrix4().compose(V(.128*s,-.059,-.011),new T.Quaternion().setFromEuler(new T.Euler(0,.8*s,0)),V(1,1.24,1))
    push(new T.TorusGeometry(.011,.0027,6,14),brass,m)
   }
   const eye=(x,y,d)=>pt(x*s,y,d)
   // Warm whites, shaded irises, one pin light, asymmetrical brows.
   const lift=(s>0?.003:0)+(girl?.0015:0)
   const lid=(x,y,d=.003)=>eye(x,y+lift,d)
   sweep(0xffe8c4,[[...lid(.022,-.009),.001,.001],[...lid(.032,-.007),.002,.0075],[...lid(.046,-.006),.003,.0095],[...lid(.057,-.006),.003,.008],[...lid(.066,-.006),.002,.004],[...lid(.07,-.006),.001,.001]],12)
   const iris=lid(.046-.0007*s,-.006,.006)
   egg(man?0x3d4943:0x583521,...iris,.009,.0093,.004,0,14)
   egg(ink,iris[0],iris[1]+.001,iris[2]-.003,.0059,.0065,.002)
   egg(0xfff7dd,iris[0]-.0025,iris[1]+.005,iris[2]-.005,.0026,.0026,.001,0,8)
   line(ink,.0025,lid(.022,-.009),lid(.033,.001,.005),lid(.046,.004,.007),lid(.059,.002,.005),lid(.071,-.005))
   line(crease,.00135,lid(.025,-.013),lid(.044,-.016,.004),lid(.061,-.013))
   if(!girl){
    line(crease,.0014,eye(.071,-.007),eye(.084,-.004),eye(.088,0))
    line(crease,.001,eye(.072,-.012),eye(.087,-.014))
    line(crease,.0016,eye(.029,-.047),eye(.04,-.057),eye(.044,-.071))
    line(crease,.00094,eye(.036,.015),eye(.051,.016),eye(.068,.011))
   }else for(let k=0;k<7;k++)egg(0xba6b46,...eye(.045+rand()*.043,-.027-rand()*.02,.001),.0017,.0014,.0014,0,7)
   const brow=man?.0065:.0045
   sweep(girl?0x5a3525:man?0x543b2c:0x826354,[
    [...eye(.017,.027+lift),.002],[...eye(.026,.032+lift),brow],[...eye(.05,.035+lift*1.5),brow],
    [...eye(.066,.03+lift),brow*.78],[...eye(.084,.019+lift),.0005]
   ],10)
   if(girl){
    const m=new T.Matrix4().compose(V(.051*s,-.004,-.132),new T.Quaternion().setFromEuler(new T.Euler(.072,-.214*s,0)),V(1,.965,1))
    push(new T.TorusGeometry(.041,.0028,8,32),0x563520,m)
    line(0x482a1b,.0025,[.09*s,.003,-.124],[.109*s,.004,-.078],[.12*s,.001,-.017])
    egg(brass,.091*s,0,-.124,.004,.005,.004)
   }
 }
 if(girl)line(brass,.0025,[-.012,-.004,-.133],[0,.001,-.14],[.012,-.004,-.133])
 loft(skin,[[-.046,.009,.008,-.124],[-.04,.02,.014,-.123],[-.032,man?.025:.019,man?.023:.018,-.126],[-.023,.015,.018,-.119],[-.006,.011,.012,-.114],[.018,.008,.008,-.109]],(x,y,z,c)=>c.lerp(new T.Color(0xe28060),y<-.022?.54:.03),20)
 for(let s of [-1,1])egg(lip,s*.01,-.04,-.134,.0035,.002,.003)
 // Individually tapered locks carry a warm band on the raised ridge.
 function lock(color,r,points){
   const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
   const N=points.length*2
   sweep(color,curve.getPoints(N).map((p,i)=>{
    const f=i/N,taper=.89+.16*sin(f*PI)-.87*f**4
    return [...p.toArray(),r*taper,r*taper*.82]
   }),10,(j,a,c)=>c.multiplyScalar(.85+.22*cos(a*3+j*.18)+.21*sin(a+.15*j)),.042)
 }
 egg(root,0,.018,.039,.126,.135,.106,0,24)
 if(man){
   // A scalloped beard grows out of the cheek and curls under the jaw.
   for(let j=-10;j<=10;j++){
    const f=j/10,x=f*.105,start=-.091+Math.abs(f)**3*.058
    const a=pt(x,start,-.001)
    lock(mix(hair,.77+.64*rand()),.013,[a,[x*.94,start-.021,a[2]-.01],[x*.77,-.132+.039*f*f,-.096+.037*f*f],[x*.68,-.151+.052*f*f+.01*rand(),-.071+.038*f*f]])
   }
   for(let s of [-1,1]){
    for(let j=0;j<3;j++)lock(mix(hair,.95-j*.14),.008,[[s*.0002,-.05-.004*j,-.121],[s*.019,-.054-.004*j,-.127],[s*.039,-.056-.003*j,-.12],[s*.054,-.064-.003*j,-.109],[s*.061,-.06-.003*j,-.098]])
    lock(hair,.023,[[.106*s,.067,-.019],[.116*s,.031,-.034],[.111*s,-.026,-.031],[.097*s,-.061,-.041]])
   }
   for(let j=-7;j<=7;j++){
     const a=j*.243
     const p=(r,t,y)=>[sin(a+t)*r,y,.02+cos(a+t)*r]
     lock(mix(root,1.1+rand()),.025,[p(.115,.1,.065),p(.123,0,.025),p(.117,-.09,-.024),p(.116,.01,-.058+rand()*.022),p(.121,.09,-.071+.018*rand())])
   }
   const red=0xb6371d
   loft(red,[[.05,.126,.143,.015],[.057,.145,.154,.011],[.081,.145,.148,.017],[.122,.14,.141,.024],[.15,.122,.119,.034],[.168,.104,.095,.058],[.182,.068,.068,.074],[.19,.036,.04,.086],[.194,.001,.001,.09]],(x,y,z,c)=>c.multiplyScalar(.9+.13*sin(32*Math.atan2(x,z-.02))),96,.023)
   loft(0xd45434,[[.046,.134,.145,.017],[.051,.149,.157,.015],[.068,.151,.159,.015],[.085,.148,.156,.015],[.094,.137,.146,.015]],(x,y,z,c)=>c.multiplyScalar(.84+.2*cos(32*Math.atan2(x,z-.015))),96,.016)
   for(let j=0;j<32;j++){
     const a=2*PI*j/32
     const p=(w,y,d)=>[sin(a)*w,y,.015+cos(a)*d]
     line(mix(red,.87),.0026,p(.143,.05,.15),p(.153,.068,.161),p(.145,.089,.155))
   }

 }else if(lady){
   // Full kerchief tied behind the ear, with embroidered chestnut sprigs.
   const bonnet=[[-.091,.043,.041,.071],[-.072,.084,.064,.082],[-.034,.125,.087,.075],[.014,.14,.112,.065],[.045,.151,.131,.045],[.068,.148,.146,.033],[.097,.14,.144,.029],[.131,.124,.133,.023],[.153,.102,.116,.024],[.174,.061,.079,.022],[.181,.009,.01,.022]]
   loft(warm,bonnet,(x,y,z,c)=>c.multiplyScalar(.99+.15*cos(y*52+Math.atan2(x,z-.026)*7)),56,.038)
   for(let s of [-1,1]){
     for(let j=0;j<5;j++){
       const a=.065+j*.25
       const p=(r,k,y)=>[s*sin(a+k)*r,y,-cos(a+k)*r]
       lock(mix(hair,.77+.23*rand()),.019,[p(.102,-.24,.093),p(.12,-.13,.084),p(.124,.10,.066-.009*j),p(.13,.24,.061-.013*j),p(.133,.31,.065-.017*j),p(.132,.29,.072-.017*j)])
     }
     lock(hair,.012,[[s*.111,.041,-.058],[s*.128,.018,-.044],[s*.122,-.015,-.037],[s*.133,-.031,-.033],[s*.136,-.02,-.026]])
     lock(warm,.035,[[0,-.029,.144],[s*.043,-.051,.167],[s*.084,-.094,.178],[s*.085,-.128,.153]])
   }
   egg(wool,0,-.044,.162,.043,.034,.035)
   function embroidery(a,y){
     const j=bonnet.findIndex(v=>v[0]>=y)
     const u=bonnet[j-1],v=bonnet[j]
     const [,w,d,z]=at(u,v,(y-u[0])/(v[0]-u[0]))
     const k=1.005+.038*sin(a*11+y*5)
     return [k*w*sin(a),y,z+k*d*cos(a)]
   }
   for(let i=-2;i<=2;i++){
     const a=i*.49,y=.063+.018*sin(3*a)
     line(0xcf9855,.0025,embroidery(a-.093,y-.019),embroidery(a,y),embroidery(a+.11,y+.024))
     for(let s of [-1,1]){
       const v=embroidery(a,y)
       sweep(0xe6b961,[[...v,.002],[...embroidery(a+s*.065,y+.011),.007],[...embroidery(a+s*.1,y+.023),.0007]],8)
     }
   }
   for(let j=0;j<8;j++){
    let a=PI*j/4
    egg(0xf9b937,-.108+cos(a)*.02,.103+sin(a)*.021,-.087,.009,.014,.009,a,9)
   }
   egg(0x9a541e,-.108,.103,-.098,.013,.013,.009)
 }else{
   // Loose centre part and two twisted sections interleaving down the back.
   egg(mix(hair,.79),0,.108,-.022,.08,.05,.088,0,20)
   for(let s of [-1,1]){
     for(let j=0;j<8;j++){
      const a=-.82+j*.295
      const p=(r,k,y)=>[s*r*cos(a+k),y,.021+r*sin(a+k)]
      lock(mix(hair,.65+rand()*.59),.031,[[s*.015,.151,.018+j*.003],p(.091,0,.12),p(.127,.026,.064),p(.124,.22,.013),p(.113,.47,-.033),p(.087,.7,-.08)])
     }
     for(let j=0;j<4;j++)lock(mix(hair,.71+.15*j),.017,[[s*.006,.107+j*.016,-.1+j*.024],[s*.039,.102+j*.013,-.106+j*.013],[s*.103,.062+j*.016,-.078+j*.013],[s*.133,.035,-.047+j*.01],[s*.134,.014,-.011]])
     lock(hair,.006,[[s*.096,.068,-.08],[s*.124,.027,-.066],[s*.115,-.017,-.061],[s*.131,-.051,-.05],[s*.124,-.075,-.071],[s*.113,-.068,-.076]])
     const plait=[]
     for(let j=0;j<=26;j++){
      const a=j*PI/3,f=j/26
      plait.push([-.067*f+s*.016*sin(a),-.048-.363*f,.104+.137*sin(f*2.29)+s*.014*cos(a),.029-.01*f])
     }
     sweep(mix(hair,s===1?.77:1.06),plait,11,(i,a,c)=>c.multiplyScalar(.88+.16*sin(a*3+i*.36)))
   }
   rod(warm,[-.068,-.422,.205],[-.067,-.39,.227],.026,.029)
   lock(hair,.028,[[-.066,-.416,.214],[-.056,-.445,.195],[-.043,-.465,.166],[-.049,-.47,.15]])
 }

 const head=finish('Neighbor · '+['Teresa','Aldo','Viola'][which])
 head.position.set(0,man?1.304:1.276,-.122)
 g.position.set(5.55,0,6.927)
 // Pucker only the lip curves. Follow the cheek contour as the smile
 // narrows and relax back to the original, unmodified vertices after sipping.
 const face=head.geometry.attributes.position
 const rest=face.array.slice(lipsAt*3,lipsEnd*3)
 let expression=0
 function sip(t){
  if(t===expression)return
  expression=t
  for(let i=lipsAt;i<lipsEnd;i++){
   const j=3*(i-lipsAt),x=rest[j],y=rest[j+1],z=rest[j+2]
   const f=x*(1-.63*t),h=y-.011*t*(x/.037)**2
   face.setXYZ(i,f,h,z+contour(f,h)-contour(x,y)-.006*t)
  }
  face.needsUpdate=true
 }
 return {g,head,torso,body,receive,sip}
}
export function guests(scene){
 const people=[]
 let prev=-1
 return (index,t)=>{
   if(index!==prev){
    if(people[prev])people[prev].g.visible=false
    if(index>=0){
      if(!people[index]){people[index]=build(index);scene.add(people[index].g)}
      people[index].g.visible=true
    }
    prev=index
   }
   const p=people[index];if(!p)return null
   let phase=t*1.53+index,breath=sin(phase),nod=exp(-((((t%13)-3)*4)**2))
   const visit=scene.userData.breadVisit
   const sec=visit?.seconds??-1
   const ease=(a,b)=>T.MathUtils.smoothstep(sec,a,b)
   const sliding=T.MathUtils.smoothstep(visit?.slide||0,.12,.92)
   const lift=.34*sliding+.66*ease(0,.44)-ease(1.65,2.4)
   const reach=ease(.06,.78)-ease(1.4,2.14)
   // Follow the bread first, then meet the other diner's gaze and nod.
   let pitch=-.064+.026*breath-.117*nod,yaw=.18+.142*sin(.47*t)
   let roll=.043*sin(.612*t+index),lean=0
   if(visit){
     const look=ease(.64,1.28)
     const thanks=ease(1.28,1.59)-ease(1.59,2.02)
     lean=.038*reach+.014*thanks
     // Lean toward the scent of the bowl, then look back up at the cook.
     if(visit.soup)lean+=.045*(ease(.03,.51)-ease(.8,1.43))
     pitch=-.225-.144*sliding+.44*look-.216*thanks+.016*breath-(visit.soup?.14*(ease(.1,.48)-ease(.73,1.12)):0)
     yaw=.32+.17*sliding+.117*look+.029*sin(.89*t+index)
     roll=.026*breath-.054*thanks-.037*look
     if(visit.taste){
       const focus=ease(1.21,1.83)-ease(3.72,4.48)
       const savor=ease(3.98,4.29)-ease(4.29,4.82)
       pitch-=.36*focus+.17*savor
       yaw+=.15*(ease(1.31,1.81)-ease(1.83,2.6))-.095*focus
       lean+=.064*focus+.028*savor
     }
   }
   // Touched on the arm: a look round and a nod for whoever stands there.
   const hi=scene.userData.greet
   if(hi&&!visit){const u=T.MathUtils.smoothstep(hi.age,0,.45)-T.MathUtils.smoothstep(hi.age,1.8,2.6);yaw=T.MathUtils.lerp(yaw,hi.yaw,u);pitch=T.MathUtils.lerp(pitch,.12,u)-.2*exp(-(((hi.age-1.05)*5)**2))}
   p.head.position.set(-.39*lean,(index===1?1.304:1.276)+breath*.0033-.32*lean,-.122-lean)
   p.head.rotation.set(pitch,yaw,roll,'YXZ')
   p.sip(visit?.taste?ease(3.07,3.38)-ease(3.77,4.11):0)
   const spoon=visit?.taste?.(sec,p.head.localToWorld(V(0,-.078,index===1?-.153:-.139)))
   p.receive(lift,reach,ease(.8,1.19),spoon)
   return p.g.visible?index:null
 }
}
