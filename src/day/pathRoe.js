// The r141 roe sculpt and continuous leg skin, re-rigged for this slope.
// A single draw for the coat, with a soft footprint under each animal.
import * as T from 'three'
import {ground} from '../site.js'
import {spots} from '../places.js'

const {PI,cos,sin,hypot,atan2,min,max,abs,exp}=Math, tau=PI*2
const {clamp,lerp,smoothstep}=T.MathUtils
const angle=a=>atan2(sin(a),cos(a))
const ink=0x251d21, soot=0x49312d, cream=0xffe8bf, amber=0xc87842, tawny=0xad592d
const color=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),clamp(f,0,1))

// Cross-sections run tail to nose along local Z, or up the neck and ears.
// Bake the coat and markings directly into each articulated surface.
function sculpture(parent,material,name,build){
 const points=[],indices=[],tints=[]
 function rings(n,rows,sample,vertical=false){
  for(let j=0;j<=rows;j++){
   const start=points.length/3
   for(let i=0;i<n;i++){
    const [x,y,z,c]=sample(sin(i*tau/n),cos(i*tau/n),j/rows,j)
    points.push(x,y,z)
    const shade=new T.Color(c).multiplyScalar(1+.046*sin(117*x-295*y+38*z)*cos(185*z+21*y))
    tints.push(shade.r,shade.g,shade.b)
    if(!j)continue
    const a=start+i,b=start+(i+1)%n
    if(vertical)indices.push(a-n,b-n,a,b-n,b,a)
    else indices.push(a-n,a,b-n,b-n,a,b)
   }
  }
 }
 function oval(x,y,z,w,h,d,c,n=10){
  rings(n,7,(u,v,t)=>{
   const r=sin(PI*t)
   return [x+w*u*r,y+h*v*r,z-d*cos(t*PI),c]
  })
 }
 function loft(profile,n,shade,up=false){
  rings(n,profile.length-1,(x,y,t,j)=>{
   const [z,center,w,h]=profile[j],v=center+y*h,c=shade(x,y,z,t)
   return up?[x*w,z,v,c]:[x*w,v,z,c]
  },up)
 }
 build(rings,loft,oval)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,material)
 mesh.name=name
 // The sun uses a cached shadow map. A separate moving shadow follows the feet.
 mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}

function animal(scene,young,spotted){
 const root=new T.Group(),size=young?.745:1.085
 root.name=young?'path.fawn':'path.doe'
 root.scale.setScalar(size)
 scene.add(root)
 const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.93})
 const spine=new T.Group()
 root.add(spine)
 const mantle=[
   [-.494,.003,0,0],[-.477,.008,.077,.091],[-.433,.013,.131,.148],
   [-.368,.011,.156,.179],[-.289,.012,.158,.187],[-.21,.005,.144,.178],
   [-.129,-.003,.134,.169],[-.031,-.016,.142,.179],[.075,-.024,.151,.194],
   [.174,-.023,.154,.207],[.26,-.012,.148,.214],[.326,-.005,.134,.191],
   [.389,.007,.094,.143],[.421,.015,.05,.084],[.438,.021,0,0]]
 const body=sculpture(spine,fur,'Chestnut mantle',(_,loft,oval)=>{
  loft(mantle,36,(x,y,z)=>{
   const back=smoothstep(y,.43,1)
   const coat=color(young?0xdd8a49:amber,0x84422a,back*.8+.14)
   coat.lerp(new T.Color(cream),smoothstep(-y,.59,.99)*.74)
   return color(coat,cream,smoothstep(-z-.081*y-.021*abs(x),.403,.459))
  })
  oval(0,.056,-.481,.043,.073,.023,0xffeac8)
 })
 if(spotted) sculpture(body,fur,'Summer spots',(_,loft,oval)=>{
  // Paired broken rows following the actual cross section of the barrel.
  // Match the same centreline, with the markings flush against the coat.
  for(const side of [-1,1])for(let row=0;row<3;row++){
   for(let i=3;i<=10-row;i++){
    const [z,y,w,h]=mantle[i]
    const a=.58+.392*row+.067*sin(2*i+row*7),r=.014+.005*cos(i*5+row)
    oval(side*w*sin(a),y+h*cos(a),z+row*.01,r*.68,r,r*1.38,cream,7)
   }
  }
 })
 const neck=sculpture(spine,fur,'Throat bib',(_,loft)=>{
  loft([[-.119,0,0,0],[-.052,0,.116,.14],[.056,0,.129,.151],[.134,.01,.112,.122],
   [.235,.015,.088,.096],[.327,.008,.073,.084],[.398,-.006,.069,.081],
   [.459,0,.066,.072],[.51,0,0,0]],24,(x,z,y)=>{
    const shade=color(0x85452c,amber,.5+.6*z)
    return color(shade,cream,smoothstep(z,.44,.94)*smoothstep(y,.07,.37))
  },true)
 })
 neck.position.set(0,.009,.301)
 const head=sculpture(neck,fur,'Mask and muzzle',(_,loft,oval)=>{
  loft([[-.109,.003,0,0],[-.096,.003,.053,.061],[-.077,.009,.073,.087],
   [-.035,.005,.089,.104],[.013,.002,.094,.107],[.053,-.005,.089,.096],
   [.087,-.011,.078,.081],[.125,-.018,.065,.06],[.176,-.022,.054,.047],
   [.2,-.024,.048,.042],[.224,-.023,.041,.033],[.239,-.022,0,0]],28,(x,y,z)=>{
    const blaze=color(0xd28a52,0x814028,smoothstep(y,.1,.98))
    const stripe=smoothstep(z,.064,.192)*smoothstep(y,-.36,.27)
    return color(color(blaze,soot,stripe),cream,smoothstep(-y,.34,.79))
   })
  oval(0,-.016,.224,.045,.032,.026,ink,16)
  oval(0,-.049,.199,.042,.005,.026,soot)
  for(const side of [-1,1]){
   oval(.083*side,.009,.048,.014,.029,.042,0xf9d89e,16)
   oval(.084*side,.019,.051,.016,.022,.035,soot,16)
   oval(.093*side,.016,.051,.011,.019,.025,0x1b1516,16)
   oval(.103*side,.023,.059,.003,.0046,.005,0xfffbeb)
   oval(.022*side,-.014,.244,.009,.005,.006,0x100f11)
  }
 })
 head.position.y=.461
 if(young)head.scale.setScalar(1.101)
 const ears=[-1,1].map(side=>{
  const ear=sculpture(head,fur,'Listening ear',rings=>{
   rings(24,15,(u,v,t)=>{
    const r=sin(PI*t)**.72,x=.054*u*r
    const z=.021*v*r-.023*t*t-(v>0?.019*v*v*r:0)
    const inner=color(0x653b32,0xe4b287,smoothstep(t,.16,.76))
    const rim=color(amber,soot,smoothstep(t,.58,.97))
    const c=v>.53&&t<.92?inner:v>.05?cream:rim
    return [x,t*.197,z,c]
   },true)
  })
  ear.position.set(.049*side,.074,-.039)
  return ear
 })
 const legs=[]
 for(const front of [1,-1])for(const side of [1,-1]){
  // Thigh, stifle, hock, cannon, fetlock and hoof. Repose the rings as
  // one continuous skin so joints never gap when the deer bounds.
  const radii=front>0?
   [[.05,.05],[.067,.108],[.055,.081],[.032,.046],[.021,.026],[.022,.027],
    [.014,.017],[.018,.022],[.016,.018],[.022,.027],[.025,.036],[.023,.035],[0,0]]:
   [[.05,.05],[.077,.133],[.073,.126],[.052,.085],[.029,.048],[.022,.032],
    [.016,.019],[.018,.022],[.016,.018],[.022,.027],[.025,.036],[.023,.035],[0,0]]
  const leg=sculpture(root,fur,'Cleft hoof',rings=>{
   rings(10,radii.length-1,(u,v,t,j)=>{
    const c=j>8?color(soot,ink,t):color(tawny,0xe4a974,.17+.66*t-.19*v)
    return [u*radii[j][0],-t,-v*radii[j][1],c]
   },true)
  })
  const p=leg.geometry.attributes.position
  leg.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.55,0),1.15)
  legs.push({leg,p,rest:p.array.slice(),front,side})
 }
 const shade=sculpture(root,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
  depthWrite:false,side:T.DoubleSide}),'Soft ground shadow',rings=>{
   rings(16,4,(x,z,t)=>[x*t*.53,0,z*t*.81,0x291b12],true)
  })
 const g=shade.geometry,rgba=[]
 for(let i=0;i<g.attributes.color.count;i++)rgba.push(.024,.013,.009,.42*(1-(Math.floor(i/16)/4)**2)**2)
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 const coat=combine(root,spine,legs,fur)
 return {root,spine,body,neck,head,ears,legs,shade,fur,size,young,coat,yy:new Float64Array(13),zz:new Float64Array(13)}
}

// Only the legs change shape. Their rings always have three distinct
// indices per triangle, including at the hoof. Accumulate into the existing
// attribute in face order so the moving normals match the resting mesh.
function legNormals(g){
 const {normal,position}=g.attributes,p=position.array,n=normal.array,ix=g.index.array
 n.fill(0)
 for(let k=0;k<ix.length;k+=3){
  const a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3
  const ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2]
  const vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2]
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  n[a]+=x;n[a+1]+=y;n[a+2]+=z
  n[b]+=x;n[b+1]+=y;n[b+2]+=z
  n[c]+=x;n[c+1]+=y;n[c+2]+=z
 }
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],q=1/(Math.sqrt(x*x+y*y+z*z)||1)
  n[i]=x*q;n[i+1]=y*q;n[i+2]=z*q
 }
 normal.needsUpdate=true
}

function pose(d,t,winter){
 const {x,z,yaw,root,spine,body,neck,head,shade,size,phase,graze,watch}=d
 const y=ground(x,z),c=cos(yaw),s=sin(yaw)
 const floor=(u,v)=>(ground(x+size*(u*c+v*s),z+size*(v*c-u*s))-y)/size
 root.position.set(x,y,z)
 root.rotation.y=yaw
 const slope=(floor(0,.4)-floor(0,-.4))/.8,roll=(floor(.18,0)-floor(-.18,0))/.36
 const p=shade.geometry.attributes.position
 if(x!==d.printX||z!==d.printZ||yaw!==d.printYaw){
  for(let i=0;i<p.count;i++)p.setY(i,.019+floor(p.getX(i),p.getZ(i)))
  p.needsUpdate=true;d.printX=x;d.printZ=z;d.printYaw=yaw
 }
 const run=smoothstep(d.speed,.9,3.4),step=d.step
 const leap=run*max(0,sin(phase))
 shade.material.opacity=1-.62*leap
 const pitch=-Math.atan(slope)*.85-run*.087*cos(phase)
 const height=.682+.177*leap+.012*step*cos(2*phase)-.026*graze
 spine.position.y=height
 spine.rotation.x=pitch
 body.scale.x=1+.015*sin(t*2.6)
 d.fur.color.setRGB(winter?.62:1,winter?.84:1,winter?.99:1)
 // Set the neck angle from the forage height at the nose. The head
 // counter-rotates to keep the muzzle facing downhill through the bend.
 const dip=1.13+.033*sin(6*t),snout=head.scale.x
 const base=height+.009*cos(pitch)-.301*sin(pitch)
 const nose=snout*(.224*sin(dip)+.016*cos(dip)+.034)
 let bend=2.43
 for(let k=0;k<4;k++){
  const reach=.461*sin(bend)+snout*(.224*cos(dip)-.016*sin(dip))
  const forage=floor(.055*reach*sin(t*1.25),.301*cos(pitch)+reach)+.036
  bend=lerp(bend,Math.acos(clamp((forage+nose-base)/.461,-.975,.86)),.66)
 }
 const lift=lerp(.62-.31*watch+.06*sin(t*1.31)+run*.24,bend+.012*sin(6*t),graze)
 neck.rotation.order='YXZ'
 neck.rotation.y=d.look*.34
 neck.rotation.x=lift-pitch
 head.rotation.order='YXZ'
 head.rotation.y=d.look*.66
 head.rotation.x=lerp(.33-.18*watch+.048*sin(t*2.51),dip,graze)-lift
 head.rotation.z=.048*sin(t*1.69)
 d.ears.forEach((ear,i)=>{
  const tick=Math.pow(max(0,sin(2.2*t+i*3.1+.9*sin(.71*t))),20)
  ear.rotation.set(.09-.52*tick+.31*graze,(i?1:-1)*(.34+.53*tick),
   (i?-1:1)*(.62-.29*watch+.11*sin(1.85*t+i)+.32*tick))
 })
 for(const {leg,p,rest,front,side} of d.legs){
  const hind=front<0,u=side*(hind?.091:.088),v=hind?-.295:.259
  const hipZ=v*cos(pitch),hipY=height-v*sin(pitch)
  const a=phase+(side<0?PI:0)+(hind?1.65:0)
  const b=phase+(hind?1.9:-.36)+side*.34
  const flex=lerp(max(0,cos(a)),max(0,cos(b)),run)*step
  const stride=lerp(.147*sin(a),.294*sin(b),run)*step
  const footZ=hipZ+stride+side*(hind?-.048:.042)*(1-step)+(hind?-.031:.019)
  const groundY=floor(u,footZ+.018),footY=groundY+flex*lerp(.093,.204,run)+.127*leap
  const joint=hipZ+(hind?.092:-.058)+.32*stride+(hind?.097:-.029)*flex
  const knee=lerp(hipZ,footZ,.61)+(hind?-.093:.012)+(hind?-.072:.119)*flex
  const {yy,zz}=d,hh=hipY-footY
  zz[0]=zz[1]=hipZ;zz[2]=lerp(hipZ,joint,.55);zz[3]=joint;zz[4]=lerp(joint,knee,.72);zz[5]=knee
  zz[6]=lerp(knee,footZ,.65);zz[7]=footZ-.011;zz[8]=footZ;zz[9]=footZ+.004;zz[10]=footZ+.013;zz[11]=zz[12]=footZ+.018
  yy[0]=hipY+.071;yy[1]=hipY;yy[2]=hipY-.141*hh;yy[3]=hipY-.314*hh;yy[4]=hipY-.502*hh;yy[5]=hipY-.59*hh
  yy[6]=footY+.166;yy[7]=footY+.098;yy[8]=footY+.063;yy[9]=footY+.048;yy[10]=footY+.028;yy[11]=footY+.004;yy[12]=footY+.003
  for(let i=0;i<p.count;i++){
   const j=Math.floor(i/10),px=rest[i*3]+u,pz=rest[i*3+2]+zz[j]
   // The two bottom rings lie flat even on a cross slope.
   p.setXYZ(i,px,yy[j]+(j>=11?roll*(px-u)+slope*(pz-footZ-.018):0),pz)
  }
  p.needsUpdate=true
  legNormals(leg.geometry)
 }
 d.coat.move()
}

// The original joints are only a local pose graph. Keep static colours and
// indices on the card and update just the positions and normals in one pass.
function combine(root,spine,legs,fur){
 const bones=new T.Group(),parts=[],colors=[],index=[],norm=new T.Matrix3()
 bones.add(spine,...legs.map(l=>l.leg))
 bones.traverse(o=>{
  if(!o.isMesh)return
  const {attributes,index:ix}=o.geometry,first=colors.length/3
  parts.push(o)
  for(const val of attributes.color.array)colors.push(val)
  for(const j of ix.array)index.push(first+j)
 })
 const g=new T.BufferGeometry(),dynamic=()=>new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage)
 const points=dynamic(),normals=dynamic()
 g.setIndex(index);g.setAttribute('position',points);g.setAttribute('normal',normals);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.boundingSphere=new T.Sphere(new T.Vector3(0,.69,.15),1.5)
 const mesh=new T.Mesh(g,fur)
 mesh.name=root.name+'.coat';mesh.receiveShadow=true;root.add(mesh)
 function move(){
  bones.updateMatrixWorld(true)
  const P=points.array,N=normals.array
  let i=0
  for(const o of parts){
   const m=o.matrixWorld.elements,r=norm.getNormalMatrix(o.matrixWorld).elements
   const p=o.geometry.attributes.position.array,n=o.geometry.attributes.normal.array
   for(let j=0;j<p.length;j+=3,i+=3){
    const x=p[j],y=p[j+1],z=p[j+2],u=n[j],v=n[j+1],w=n[j+2]
    P[i]=m[0]*x+m[4]*y+m[8]*z+m[12];P[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];P[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
    N[i]=r[0]*u+r[3]*v+r[6]*w;N[i+1]=r[1]*u+r[4]*v+r[7]*w;N[i+2]=r[2]*u+r[5]*v+r[8]*w
   }
  }
  points.needsUpdate=normals.needsUpdate=true
 }
 return {move,dispose(){for(const o of parts)o.geometry.dispose();g.dispose();fur.dispose()}}
}

// Pockets of cover on the slope. The west edge of the clearing is open
// above the spring. There is a pile of field stones below the lone boulder.
const cover=[[-16.2,25.3],[-24.4,27.4],[-26.6,32],[-17.1,35.8],[-9.4,35.7],[-2.6,33],[-3.5,18.3],[-12.75,16.9],[-6.45,28.8]]
const distance=(d,p)=>hypot(d.x-p.x,d.z-p.z)
const gap=(x,z)=>min(hypot(x+9.6,z-27.5)-1.74,hypot(x+11.6,z-21.8)-2.37,
 hypot(x-spots.spring[0],z-spots.spring[1])-2.5,x< -18?z-21:10)
const offset=(to,young)=>young?[to[0]-1.48,to[1]+1.24]:to
const toward=(d,x,z)=>atan2(x-d.x,z-d.z)
const ease=(a,b,rate,dt)=>a+(b-a)*(1-exp(-rate*dt))
const start=(now,site)=>{
 if(site?.meadow==='grazed'||site?.meadow==='mown')return cover[0]
 if(site?.water?.ends?.some(t=>t.runs)&&now.day%2===0)return cover[7]
 return [[-3.6,27.9],[-12.9,30.15],[-6.35,21.5],[-15.3,23.9]][(now.day-1)%4]
}

export function roe(game,root,book){
 const herd=[]
 let day=-1,winter=false,goal=null,flushes=0
 function release(d){
  d.root.removeFromParent();d.coat.dispose();d.shade.geometry.dispose();d.shade.material.dispose()
 }
 function dawn(now,site){
  day=now.day;winter=now.season==='winter'
  const young=now.season==='summer'||now.season==='autumn'&&now.month<=10.5
  const spots=now.season==='summer'&&now.month<8
  const at=book.coverDay===day&&Number.isInteger(book.cover)&&cover[book.cover]||start(now,site)
  goal=null
  if(herd[1]&&(!young||spots!==herd[1].spotted))release(herd.pop())
  for(let i=0;i<(young?2:1);i++){
   if(!herd[i]){
    const d=animal(root,!!i,i&&spots)
    d.spotted=!!spots;game.dress?.(d.fur)
    d.root.userData.solid=false;d.root.userData.surface='turf'
    d.shade.name=d.root.name+'.shade';herd.push(d)
   }
   const d=herd[i],[x,z]=offset(at,i)
   Object.assign(d,{x,z,yaw:i?.88:1.85,look:0,step:0,phase:i*1.6,speed:0,graze:1,watch:0,mode:'graze',moving:false,heading:0})
   pose(d,day+i,winter)
  }
 }
 function obstructed(x,z){
  if(gap(x,z)<.4)return true
  const y=ground(x,z)
  return game.walk?.ways?.blocked?.(x,y,z,.4)??game.blocked?.(x,y,z,.4)
 }
 // Choose once per encounter. Prefer breaking away from the visitor
 // without crossing their line or the boulders. Never outrun the fawn.
 function retreat(from){
  const lead=herd[0],away=toward(lead,from.x,from.z)+PI
  let best=-Infinity,choice=-1
  for(let i=0;i<cover.length;i++){
   const [x,z]=cover[i],length=hypot(x-lead.x,z-lead.z)
   if(length<7||hypot(x-from.x,z-from.z)<9||obstructed(x,z))continue
   const heading=toward(lead,x,z)
   let score=8*cos(heading-away)+cos(heading-lead.yaw)-.18*abs(length-14)+(x< -15?1.8:0)
   for(let j=1;j<length;j++){
    const u=j/length,bx=lerp(lead.x,x,u),bz=lerp(lead.z,z,u)
    if(gap(bx,bz)<1||hypot(bx-from.x,bz-from.z)<2)score-=3
   }
   if(score>best){best=score;choice=i}
  }
  if(choice<0)return
  goal=cover[choice];flushes++
  for(const d of herd){
   d.moving=true;d.mode='bound';d.heading=d.yaw;d.run=0
   const [x,z]=offset(goal,d.young);d.gx=x;d.gz=z
  }
  // Keep the safe destination, never a half-finished stride, across saves.
  book.coverDay=day;book.cover=choice;game.daily.save()
 }
 function steer(d,friend,player,dist){
  const bearing=toward(d,d.gx,d.gz)
  let best=-Infinity
  for(const turn of [0,.42,-.42,.91,-.91,1.48,-1.48,2.25,-2.25,PI]){
   const a=bearing+turn,u=sin(a),v=cos(a),reach=min(1.65,dist)
   let score=4*cos(turn)+1.2*cos(a-d.heading)
   for(const h of [.53,reach]){
    const x=d.x+u*h,z=d.z+v*h
    if(gap(x,z)<.58||hypot(x-player.x,z-player.z)<1.2)score-=10
    if(friend)score-=max(0,1.43-hypot(x-friend.x,z-friend.z))*3
   }
   if(score<=best||obstructed(d.x+u*.68,d.z+v*.68))continue
   best=score;d.heading=a
   if(score>5.12)break
  }
  d.run=.53
 }
 function walk(d,friend,player,dt){
  const dist=hypot(d.gx-d.x,d.gz-d.z)
  if(dist<.28)d.moving=false
  if(d.moving&&d.run<=0)steer(d,friend,player,dist)
  const turn=angle(d.heading-d.yaw)
  if(d.moving)d.yaw=angle(d.yaw+clamp(turn,-7.5*dt,7.5*dt))
  const edge=distance(d,player)
  const want=d.moving?min(5.75,dist*1.55)*max(0,cos(turn)):0
  d.speed=ease(d.speed,want,8.4,dt)
  if(d.speed<.025&&!d.moving)d.speed=0
  const stride=dt*d.speed,x=d.x+sin(d.yaw)*stride,z=d.z+cos(d.yaw)*stride
  const near=friend&&hypot(x-friend.x,z-friend.z)
  if(stride>0&&(obstructed(x,z)||near<.99&&friend&&near<distance(d,friend)||edge<1.25&&hypot(x-player.x,z-player.z)<edge)){
   d.speed=0;d.run=0
  }else{
   d.x=x;d.z=z;d.run-=stride
  }
  d.step=ease(d.step,min(1,d.speed*2.35+min(1,abs(turn))*(d.moving?.48:0)),12,dt)
  d.phase+=tau*dt*(.41*d.step+.74*min(1,d.speed)+.26*d.speed)
 }
 function tick(dt,t,player,now){
  const noise=min(1,hypot(player.vx||0,player.vz||0)*.26+(game.hands.din||0))
  const lead=herd[0]
  if(!lead)return
  const distanceToHerd=distance(lead,player)
  if(!goal&&distanceToHerd>43){for(const d of herd){d.root.visible=false;d.redraw=true}return}
  if(!goal&&herd.some(d=>distance(d,player)<4.6+2.3*noise))retreat(player)
  for(let i=0;i<herd.length;i++){
   const d=herd[i],dist=distance(d,player)
   if(goal||d.step>.0001)walk(d,herd[1-i],player,dt)
   d.root.visible=dist<43
   if(!d.root.visible){d.redraw=true;continue}
   const near=dist<10.8+noise*3,move=d.moving||d.speed>.15
   const gaze=near||(!i&&now.light==='evening')
   d.mode=move?(d.speed>1.4?'bound':'step'):gaze?'watch':'graze'
   const watch=d.mode==='watch',graze=d.mode==='graze'
   d.watch=ease(d.watch,+watch,3.7,dt)
   d.graze=ease(d.graze,+graze,graze?1.8:6,dt)
   const to=near?toward(d,player.x,player.z)-d.yaw:0
   d.look=ease(d.look,watch?clamp(angle(to),-1.26,1.26):0,4.6,dt)
   // Light breathing at rest. At range sample the bones less often.
   const rate=dist<16||move?0:dist<26?14:6
   if(!rate||Math.floor(t*rate)!==Math.floor((t-dt)*rate)||d.redraw)pose(d,t+2.87*i,winter)
   d.redraw=false
  }
  if(goal&&herd.every(d=>!d.moving&&d.speed<.1))goal=null
 }
 return {
  dawn,tick,
  rustle(x,z){if(!goal&&herd.some(d=>hypot(x-d.x,z-d.z)<8.2))retreat({x,z})},
  report:()=>({flushes,cover:book.coverDay===day?book.cover:null,herd:herd.map(d=>({
   kind:d.young?'fawn':'doe',at:d.root.position.toArray(),yaw:d.yaw,mode:d.mode,speed:d.speed,visible:d.root.visible,
   feet:d.legs.map(l=>{
    const i=l.p.count-1,x=l.p.getX(i)*d.size,z=l.p.getZ(i)*d.size
    const px=d.x+x*cos(d.yaw)+z*sin(d.yaw),pz=d.z+z*cos(d.yaw)-x*sin(d.yaw)
    return [px,d.root.position.y+l.p.getY(i)*d.size,pz]
   })
  }))}),
  dispose(){herd.forEach(release);herd.length=0}
 }
}
