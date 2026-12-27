import * as T from 'three'
import {ground} from '../site.js'
import {voices} from './pathVoice.js'

const {cos,sin,PI,max,min,hypot,atan2}=Math
const {lerp:mix,smoothstep:smooth}=T.MathUtils
const v=(...xyz)=>new T.Vector3(...xyz)
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const soil=(x,z)=>v(x,ground(x,z)+.002,z)

// Articulated r141 songbirds, scaled to a 14 cm robin and 25 cm blackbird.
// Body, throat, bill, tail and the individual flight feathers share one
// instanced draw per bird. The pose hierarchy only computes local transforms.
const plumage={
 robin:    [0x947051,0xf4dfbc,0xf47324,0x735039,0x533d33,0x332326,.055],
 blackbird:[0x302f35,0x38353a,0x2d2c32,0x24232a,0x191923,0xffad22,.087]
}
function model(scene,species,round,material){
 const [back,belly,bib,wing,quill,bill,size]=plumage[species],tit=species==='greatTit',black=species==='blackbird'
 const feathers=[]
 function joint(parent,x=0,y=0,z=0){
  const g=new T.Object3D()
  g.position.set(x,y,z)
  parent?.add(g)
  return g
 }
 function oval(parent,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const g=new T.Object3D()
  g.position.set(x,y,z);g.rotation.set(rx,ry,rz);g.scale.set(w,h,d)
  g.updateMatrix()
  feathers.push([parent,color,g.matrix.elements])
  return g
 }
 const root=joint(),body=joint(root,0,.79),tail=joint(body,0,.025,-.5)
 const head=joint(body,0,.423,.495),lower=joint(head,0,-.043,.31)
 const chest=joint(body,0,.03,.4),feet=joint(root,0,.425),wings=[]
 oval(body,back,0,0,0,.43,.534,.759)
 oval(body,belly,0,-.112,.09,.417,.473,.663)
 oval(chest,bib,0,.018,.057,tit?.12:.392,.42,.334,-.17)
 if(tit)oval(body,bib,0,-.403,.286,.085,.146,.405,-.52)
 oval(head,tit?0x19202a:back,0,0,0,.386,.401,.408)
 if(!tit&&!black)oval(head,bib,0,-.056,.104,.372,.358,.345)
 const beak=black?.22:.163
 for(let j=0;j<3;j++){
  const width=1-.32*j,z=beak*(.46+.52*j),len=beak*(.82-.16*j)
  oval(head,bill,0,-.024-.007*j,.354+z,.072*width,.057*width,len,.12)
  oval(lower,bill,0,-.038+.007*j,.037+z,.057*width,.036*width,len*.93,-.08)
 }
 for(let i=-2;i<=2;i++){
  const len=(black?.621:.488)-.012*Math.abs(i)
  oval(tail,i%2?wing:quill,i*.059,0,-len,.082,.037,len,.02,-i*.035)
 }
 for(const side of [-1,1]){
  if(tit)oval(head,0xfffae4,side*.319,-.104,.048,.082,.158,.23,-.23)
  oval(head,black?0xef951d:0x433122,side*.312,.054,.19,.064,.092,.091)
  oval(head,0x0c0a0b,side*.324,.055,.195,.066,.074,.076)
  oval(head,0xfffdf0,side*.378,.086,.218,.014,.016,.016)
  const leg=side*.135
  oval(feet,0x633d28,leg,-.117,-.004,.024,.173,.024,-.41)
  oval(feet,0x553628,leg,-.316,.014,.019,.119,.021,.59)
  for(const toe of [-1,1])oval(feet,0x5a3528,leg+.031*toe,-.412,.108,.015,.018,.136,0,.31*toe)
  oval(feet,0x583627,leg,-.412,-.005,.016,.015,.082)
  const arm=joint(body,side*.391,.101,.268)
  arm.rotation.order='YZX';wings.push(arm)
  for(let j=0;j<8;j++){
   const span=.34+.028*j-.009*(j-5)**2
   oval(arm,j%2?quill:wing,side*(.397+span*.72),0,-.414+.08*j,span,.04,.087,0,side*(.39-.047*j))
  }
  oval(arm,wing,side*.403,.024,-.088,.52,.14,.39)
  oval(arm,wing,side*.189,-.037,-.024,.266,.111,.272)
  if(tit)oval(arm,0xfef6dc,side*.549,-.096,-.102,.047,.022,.264,0,side*-.12)
 }
 const mesh=new T.InstancedMesh(round,material,feathers.length)
 mesh.name='path.'+species;mesh.scale.setScalar(size);mesh.receiveShadow=true
 mesh.userData.solid=false;mesh.userData.surface='turf'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.boundingSphere=new T.Sphere(v(0,1,0),3)
 feathers.forEach(([,color],i)=>mesh.setColorAt(i,new T.Color(color)))
 scene.add(mesh)
 function pose(t,spread,flap,pitch,peck,look,song,rest){
  const breath=.012*sin(5*t),sound=song
  body.position.y=.79+breath-.16*peck-.15*rest
  body.rotation.x=mix(-.215,0,spread)+pitch+peck*1.09-.115*song
  head.rotation.set(.142+.051*sin(3.7*t)+.82*peck-.27*song,look,.107*sin(t*2.1))
  lower.rotation.x=.71*sound
  chest.scale.setScalar(1+breath+.135*sound)
  tail.rotation.x=.07+.42*max(0,sin(2.11*t))**16+.17*spread
  feet.rotation.x=-1.48*spread
  for(let i=0;i<2;i++){
   const a=wings[i],side=i?1:-1
   a.rotation.set(-1.36*(1-spread),side*mix(1.413,.134,spread),side*spread*flap,'YZX')
   a.scale.set(1+.65*spread,1,.79+.44*spread)
  }
  root.updateMatrixWorld(true)
  // The bird has nine moving joints and many rigid feathers. Compose
  // each feather directly into the same instanced buffer as setMatrixAt.
  const out=mesh.instanceMatrix.array
  for(let i=0;i<feathers.length;i++){
   const f=feathers[i],a=f[0].matrixWorld.elements,b=f[2]
   for(let j=0;j<16;j+=4){
    const x=b[j],y=b[j+1],z=b[j+2],o=i*16+j
    out[o]=a[0]*x+a[4]*y+a[8]*z+(j===12?a[12]:0)
    out[o+1]=a[1]*x+a[5]*y+a[9]*z+(j===12?a[13]:0)
    out[o+2]=a[2]*x+a[6]*y+a[10]*z+(j===12?a[14]:0)
    out[o+3]=j===12?1:0
   }
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 return {mesh,pose}
}

// Nothing is attached to a painted tree. Each roost comes from a fork in
// an actual stool or fruit tree, and feeding sites sit on the sloping turf.
export function birds(game,root,book){
 const round=new T.SphereGeometry(1,10,7),mat=new T.MeshLambertMaterial()
 game.dress?.(mat)
 const voice=voices(game,book),flock=[],probe=v()
 let flights=0
 for(const species of ['robin','blackbird']){
  const b={...model(root,species,round,mat),species,look:0,flight:null,asleep:false}
  b.mesh.visible=false;flock.push(b)
 }
 function dawn(now,patch){
  voice.hush()
  const perch=id=>({id,pos:v(...patch(id).perch)})
  const turf=(id,dx,dz)=>{const {x,z}=patch(id).p;return {id,pos:soil(x+dx,z+dz),ground:true}}
  for(const b of flock){
   const robin=b===flock[0]
   b.sites=robin?[perch('coppice'),turf('beech',-.42,.52),turf('rill',1.1,.27),turf('coppice',-.24,1.79)]:
    [perch('crab'),perch('cotogno'),perch('shell'),turf('crab',-.54,1.21),turf('hedge',-.5,-.31)]
   b.flight=b.returnTo=null;b.asleep=false;b.look=0;b.air=0
   const spot=book.birdsDay===now.day?book.birds[b.species]:0
   b.site=Number.isInteger(spot)&&b.sites[spot]||b.sites[0]
   b.mesh.position.copy(b.site.pos);b.mesh.rotation.set(0,robin?1.8:-.56,0)
   b.pose(now.day,0,0,0,0,0,0,0)
  }
 }
 function arc(p,f,u){
  const t=u*u*(3-2*u),bend=4*t*(1-t)
  p.lerpVectors(f.from,f.end,t)
  p.x+=bend*f.dx;p.z+=bend*f.dz;p.y+=f.height*sin(PI*u)
  return p
 }
 function fly(b,to){
  const from=b.mesh.position.clone(),end=to.pos,length=from.distanceTo(end)
  if(length<.18)return false
  const f={from,end,angle:b.mesh.rotation.y,part:0,duration:.39+length/6.5}
  for(const bend of [.12,-.17,.28,-.31,0]){
   f.dx=(end.z-from.z)*bend;f.dz=(from.x-end.x)*bend
   f.height=.85+.111*length+Math.abs(bend)*1.45
   let clear=true
   for(let i=1,n=Math.ceil(length/.31);i<n;i++){
    const {x,y,z}=arc(probe,f,i/n)
    if(y<ground(x,z)+.04||min(i,n-i)>1&&game.blocked?.(x,y,z,.12)){clear=false;break}
   }
   if(!clear)continue
   b.site=to;b.flight=f;flights++
   if(voice.report().singing===b.species)voice.hush()
   return true
  }
  return false
 }
 function remember(b){
  const day=game.journey.now.day
  if(book.birdsDay!==day){book.birdsDay=day;book.birds={}}
  book.birds[b.species]=b.sites.indexOf(b.site)
  game.daily.save()
 }
 function scatter(b,player){
  const options=b.sites.filter(q=>q!==b.site&&distance(q.pos,player)>3.4)
  options.sort((a,c)=>distance(a.pos,b.mesh.position)-distance(c.pos,b.mesh.position))
  for(const q of options)if(fly(b,q)){
   remember(b)
   game.sound('leaves',.16)
   return
  }
 }
 function rustle(p){
  // A robin checks the turned litter after the walker has moved on.
  const b=flock[0]
  if(!b.asleep&&b.sites&&p.kind==='cep'&&p.id==='beech'){
   const spot=b.sites[1]
   if(spot!==b.site)b.returnTo=spot
  }
 }
 function tick(dt,t,player,now){
  const night=now.light==='night'||now.light==='blue'
  const caller=(now.season==='spring'||now.season==='summer')?flock[1]:flock[0]
  for(const b of flock){
   const m=b.mesh,p=m.position,dist=distance(p,player),soil=b.site.ground
   const threat=dist<(soil?2.16:1.83)+min(1.58,hypot(player.vx||0,player.vz||0)*.46+(game.hands.din||0))
   m.visible=dist<25
   if(night!==b.asleep){
    b.asleep=night
    if(night&&soil&&fly(b,b.sites[0]))remember(b)
   }
   if(!b.flight&&!night){
    if(threat)scatter(b,player)
    else if(b.returnTo&&distance(b.returnTo.pos,player)>4.3){
     if(fly(b,b.returnTo))remember(b)
     b.returnTo=null
    }
   }
   if(!b.flight&&!m.visible)continue
   let spread=0,flap=0,pitch=0,peck=0
   const phase=t+(b===flock[0]?1.43:0)
   if(b.flight){
    const f=b.flight,u=f.part=min(1,f.part+dt/f.duration),h=4*u*(1-u)
    const dir=atan2(f.end.x-f.from.x+4*(1-2*smooth(u,0,1))*f.dx,f.end.z-f.from.z+4*(1-2*smooth(u,0,1))*f.dz)
    m.rotation.y=f.angle+atan2(sin(dir-f.angle),cos(dir-f.angle))*smooth(u,0,.18)
    m.rotation.z=.34*h*Math.sign(f.dx||f.dz)
    arc(p,f,u)
    const beat=sin(f.duration*u*(b.species==='blackbird'?39:55))
    const glide=smooth(u,.21,.36)*(1-smooth(u,.62,.76))
    spread=smooth(u,0,.095)*(1-smooth(u,.87,1));flap=.19+beat*(1.01-.94*glide)
    pitch=(-.61*cos(PI*u)-.31*smooth(u,.8,1))*spread
    p.y+=.021*h*beat*(1-glide)
    if(u>=1){b.flight=null;p.copy(f.end);m.rotation.z=0}
   }else{
    const turn=atan2(player.x-p.x,player.z-p.z)-m.rotation.y
    const look=dist<6?T.MathUtils.clamp(atan2(sin(turn),cos(turn)),-1.13,1.13):.44*sin(1.57*phase+.68*sin(.44*t))
    b.look=mix(b.look,look,1-Math.exp(-dt*9))
    if(soil&&!night&&!voice.note(b))peck=max(0,sin(phase*3.42+sin(phase*2.31)))**8*max(0,sin(.78*phase))
   }
   if(!b.flight&&dist>10&&Math.floor(t*9)===Math.floor((t-dt)*9))continue
   b.pose(phase,spread,flap,pitch,peck,b.asleep?2.42:b.look*(1-spread),voice.note(b),b.asleep?1:0)
  }
  voice.tick(!night&&!caller.flight&&!caller.site.ground?caller:null,now)
 }
 return {tick,dawn,rustle,fieldCall:voice.fieldCall,report:()=>({flights,...voice.report(),birds:flock.map(b=>({
  species:b.species,at:b.mesh.position.toArray(),site:b.site.id,aim:b.site.pos.toArray(),
  mode:b.flight?'flight':b.asleep?'roost':b.site.ground?'forage':'perch'
 }))}),
 dispose(){voice.dispose();for(const b of flock){b.mesh.removeFromParent();b.mesh.dispose()}round.dispose();mat.dispose()}}
}
