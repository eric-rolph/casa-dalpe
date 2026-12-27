import * as T from 'three'
import {organ,radial,lerp} from './flora.js'
import {ground as turf,trail,snowAt} from './landscape.js'

const {sin,cos,atan2,hypot,PI,min,max}=Math
const v=(...xyz)=>new T.Vector3(...xyz)
const mix=T.MathUtils.lerp, smooth=T.MathUtils.smoothstep
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
// Small feet stand on the snow, not under it.
const ground=(x,z)=>turf(x,z)+snowAt(x,z)
const groundPoint=(x,z)=>v(x,ground(x,z)+.012,z)

// The fork of an arching Rosa canina cane is the robin's perch.
// Compound leaves and clusters of two or three five-petalled flowers.
// https://www.wildlifetrusts.org/wildlife-explorer/trees-and-shrubs/dog-rose
function rose(scene){
 let seed=332799
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const frame=organ(rand),green=organ(rand),bloom=organ(rand),fruit=organ(rand)
 const x=-4.26,z=16.27,y=ground(x,z)
 const at=(dx,h,dz)=>[x+dx,y+h,z+dz]
 const cane=[at(0,-.12,0),at(.08,.6,.03),at(.03,1.19,-.11),at(.16,1.76,-.18),at(.36,2.05,-.22),at(.69,2.07,-.2)]
 for(let i=1;i<cane.length;i++)frame.rod(cane[i-1],cane[i],.034-.004*i,0x795239,.03-.004*i,9)
 for(let i=0;i<12;i++){
   const start=lerp(cane[1+i%4],cane[i%4],(i%3)*.21)
   const a=i*2.4+.29,mid=radial(start,a,.26,.25),tip=radial(mid,a,.22,.09+.11*sin(i))
   frame.rod(start,mid,.009,0x805036,.005)
   frame.rod(mid,tip,.005,0x8b4532,.0028)
   for(let j=0;j<5;j++){
     const d=a+(j%2?1:-1)*1.24
     const base=lerp(start,mid,.11+.17*j),hook=radial(base,d,.017,.002)
     frame.rod(base,hook,.0041,0xa2684d,.002)
     frame.rod(hook,radial(hook,d,.005,-.011),.002,0x5c3020,.0001)
   }
   for(let j=0;j<5;j++){
     const d=a+(j%2?1:-1)*1.19+.22*rand()
     const base=j<2?lerp(start,mid,.41+j*.31):lerp(mid,tip,.13+(j-2)*.355)
     const end=radial(base,d,.086+.035*rand(),.038*rand()+.009)
     green.rod(base,end,.00155,0x80843d,.00075)
     const pairs=(i+j)%2?2:3
     const tone=[0x669048,0x8b993a,0x496632,0x607c41][(3*i+j)%4]
     for(let n=0;n<pairs;n++)for(const side of [-1,1]){
       const node=lerp(base,end,.25+n*.65/pairs)
       green.leaf(node,d+side*1.08,.035+.009*rand(),.014,.02*rand()-.006,tone,'rose',.15)
     }
     green.leaf(end,d,.044,.016,.006,tone,'rose',.14)
   }
   for(let j=0;j<(i%3?2:3);j++){
     const d=a+j*2.4
     const end=radial(tip,d,.029+.007*j,.036+.015*rand())
     frame.rod(tip,end,.0018,0x787237,.0011)
     const center=radial(end,d,0,.011),scar=radial(end,d,0,.026)
     fruit.bulb(center,.0095,.0148,0xffffff,12,9,'pear',d)
     fruit.bulb(scar,.0036,.0019,0x512b1a,7,3)
     bloom.flower(end,d,.027+.004*rand(),j===0?0xffcfdf:0xffede3,5,0xedb335)
     for(let n=0;n<8;n++){
       const pollen=radial(end,d+n*.785,.009,.006+rand()*.003)
       bloom.rod(end,pollen,.00045,0xffc432,.00035,3)
       bloom.bulb(pollen,.0013,.0014,0xe8a328,5,3)
     }
   }
 }
 function plant(part,name){
   const m=new T.Mesh(part.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
   m.name='Rosa canina · '+name;m.receiveShadow=true;scene.add(m)
   return m
 }
 plant(frame,'canes')
 const leaves=plant(green,'leaflets'),flowers=plant(bloom,'flowers'),hips=plant(fruit,'hips')
 let previous=-1
 function season(sky){
   const day=sky.day%32
   if(day===previous)return
   previous=day
   leaves.visible=sky.index!==1
   leaves.material.color.set(sky.index===0?0xffbc6d:0xffffff)
   flowers.visible=day>=16&&day<=22
   hips.visible=day>=23||day<12
   hips.material.color.set(day>=23&&day<28?0xa0a03b:sky.index===1?0x992920:0xe83515)
 }
 return {season,point:v(...lerp(cane[4],cane[5],.51)).add(v(0,.013,0))}
}

// Body, throat, bill, tail and the individual flight feathers share one
// instanced draw per bird. The pose hierarchy only computes local transforms.
const plumage={
 robin:    [0x947051,0xf4dfbc,0xf47324,0x735039,0x533d33,0x332326,.096],
 blackbird:[0x302f35,0x38353a,0x2d2c32,0x24232a,0x191923,0xffad22,.121],
 greatTit: [0x828134,0xffd03d,0x20232a,0x52647b,0x303542,0x332f31,.09]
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
  g.updateMatrix();g.matrixAutoUpdate=false;parent.add(g)
  feathers.push([g,color])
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
 mesh.name='Songbird · '+species;mesh.scale.setScalar(size);mesh.receiveShadow=true
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.boundingSphere=new T.Sphere(v(0,1,0),3)
 feathers.forEach(([,color],i)=>mesh.setColorAt(i,new T.Color(color)))
 scene.add(mesh)
 function pose(t,spread,flap,pitch,peck,look,song,rest){
  const breath=.012*sin(5*t),sound=song*(.61+.39*sin(39*t))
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
  for(let i=0;i<feathers.length;i++)mesh.setMatrixAt(i,feathers[i][0].matrixWorld)
  mesh.instanceMatrix.needsUpdate=true
 }
 return {mesh,pose}
}

// Match the offset and lean of the red and white trail posts in waymarks.js.
function marker(i,side){
 const [x,z]=trail[i],[a,b]=trail[i-1],[u,w]=trail[i+1]
 const angle=atan2(u-a,w-b),d=side*(i===1?1.56:1.04)
 const X=x+d*cos(angle),Z=z-d*sin(angle)
 return v(X+.026*1.26,ground(X,Z)+1.26,Z-.012*1.26)
}

export function songbirds(game,s){
 const {scene}=game,{point,season}=rose(scene)
 const round=new T.SphereGeometry(1,16,12),mat=new T.MeshLambertMaterial()
 const flock=[]
 let seed=70911,night=false,flights=0,flushes=0
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const stage=(key,n)=>()=>!s.farm||s.farm[key]>=n
 const perch=(name,pos,active=()=>true)=>({name,pos,active})
 const path=(x,z,active)=>({...perch('path',groundPoint(x,z),active),soil:true})
 const saddle=perch('La Sella',marker(1,1)),beech=perch('I Faggi',marker(3,1))
 const sign=perch('bramble marker',v(-1.85,1.24,11.41),()=>!!s.farm&&s.farm.clear===0)
 const bench=perch('bench',v(3.99,.478,6.927),stage('cargo',3))
 const finial=perch('finial',v(6,3.858,1),stage('camp',2))
 const log=perch('workbench',v(-5.224,1.174,7.674),stage('cargo',2))
 const home=perch('dog rose',point)
 const campPath=path(2.77,7.15),fork=path(-.13,13.93)
 function add(species,sites,angle,roost){
  const site=sites.find(q=>q.active())
  const bird={...model(scene,species,round,mat),species,id:flock.length,sites,site,angle,roost,
   idle:0,wait:(site===home?34:12)+random()*10,retry:0,look:0,turn:.62,song:0,offset:random()*12,age:0,flight:null}
  bird.mesh.position.copy(site.pos);bird.mesh.rotation.y=angle
  bird.pose(0,0,0,0,0,0,0,0);flock.push(bird)
 }
 add('robin',[home,sign,log,fork,path(.52,17.38),saddle],.95,v(-7,6.57,14.87))
 add('greatTit',[bench,sign,campPath,finial,path(.7,5.02),path(8.86,7.25),fork],-1.16,v(6.52,5.81,13))
 add('blackbird',[perch('Le Baite',marker(13,1)),log,path(-7.19,8.2,stage('clear',1)),path(-15.52,6.1),perch('Il Prato',marker(11,-1))],1.1,v(-15.56,7.48,17.07))
 add('greatTit',[saddle,beech,path(-1,25),path(-4.74,26.53),path(.41,18.17)],-1.89,v(-7.58,6.92,14.73))

 // The birds stay outside the house footprints. Approach the tent only from
 // above its ridge. On longer flights test the curved route against trunks.
 function arc(out,f,u){
  const t=u*u*(3-2*u),bend=4*t*(1-t)
  out.lerpVectors(f.start,f.end,t)
  out.x+=bend*f.dx;out.z+=bend*f.dz
  out.y+=f.height*sin(PI*u)
  return out
 }
 const sample=v()
 function clear(f){
  const steps=Math.ceil(f.length/.26)
  for(let j=1;j<steps;j++){
   const {x,y,z}=arc(sample,f,j/steps)
   if(z<5.62&&x<1.89)return false
   if(hypot(x-6,z-1)<2.65&&y<3.85-.89*hypot(x-6,z-1))return false
   const floor=ground(x,z)
   if(y<floor+.04&&min(j,steps-j)>1)return false
   if(distance(sample,f.start)<.51||distance(sample,f.end)<.51)continue
   if(game.crowded?.(x,z,.19)||y<floor+1.43&&game.blocked(x,z,.16))return false
  }
  return true
 }
 function travel(b,player,alarm,lure){
  const p=b.mesh.position
  const options=lure?[lure]:b.sites.filter(q=>q!==b.site&&q.active()&&distance(q.pos,player)>2.8&&
    !flock.some(o=>o!==b&&distance(o.site.pos,q.pos)<.83))
  const first=Math.floor(random()*options.length)
  for(let i=0;i<options.length;i++){
   const q=options[(first+i)%options.length],end=q.pos,d=distance(p,end)
   if(q.soil&&game.blocked(end.x,end.z,.2))continue
   if(q.soil&&!q.lure)end.y=ground(end.x,end.z)+.012
   const f={start:p.clone(),end,length:d,age:0,duration:.63+d/(alarm?6.25:4.84),
    height:min(3.7,.92+.17*d+.37*Math.abs(p.y-end.y)),angle:b.mesh.rotation.y}
   for(const bend of [.116,-.145,0]){
    f.dx=(end.z-p.z)*bend;f.dz=(p.x-end.x)*bend
    if(!clear(f))continue
    b.flight=f;b.site=q;b.song=0;b.idle=0;flights++
    if(alarm)flushes++
    return
   }
  }
  b.retry=.65
 }
 // A change of light can interrupt a foraging flight. Depart from the
 // last visible pose and try several arcs towards the canopy or the trail.
 function commute(b,end){
  const start=b.mesh.position.clone(),length=start.distanceTo(end)
  if(length<.012){b.flight=null;return}
  const f={start,end,length,age:0,duration:.76+length/5.3,angle:b.mesh.rotation.y}
  for(const height of [.72,1.84,3.45]){
   f.height=height+.077*length
   for(const bend of [.09,-.17,.24,0]){
    f.dx=(end.z-start.z)*bend;f.dz=(start.x-end.x)*bend
    if(clear(f)){b.flight=f;flights++;return}
   }
  }
  // The roost is itself inside a crown. Fly over the verge before the
  // steep final descent if the trunk test excluded every approach.
  b.flight=f;flights++
 }
 function tick(dt,t,sky,player,noise=0){
  const sleep=sky.night>.5
  season(sky)
  for(const b of flock){
   const m=b.mesh,p=m.position,phase=t+b.offset
   if(night!==sleep){
    b.flight=null;b.song=0;b.idle=0;b.wait=8+6*random()
    if(!sleep)b.site=b.sites.find(q=>q.active()&&!flock.some(o=>o!==b&&o.site===q))||b.site
    commute(b,sleep?b.roost:b.site.pos)
   }
   if(sleep&&!b.flight){
    if(b.idle<1){
     b.idle=min(1,b.idle+dt*2.1)
     const tuck=smooth(b.idle,0,1)
     b.pose(phase,0,0,0,0,2.5*tuck,0,tuck)
    }
    continue
   }
   const d=distance(p,player)
   b.song=max(0,b.song-dt)
   b.wait-=dt;b.turn-=dt;b.age+=dt;b.retry-=dt
   // Crumbs and turned earth bring a bird close to anyone who stands still.
   const treat=!b.flight&&!b.site.lure&&game.lures?.ground?.find(o=>o.takes.includes(b.species)&&(o.by==null||o.by===b.id)&&distance(o.pos,player)>1.15&&distance(o.pos,p)<19)
   if(treat&&b.retry<=0&&(b.dare=(b.dare||1.4+2*random())-dt)<0){b.dare=0;travel(b,player,false,treat);if(b.site===treat)treat.by=b.id}
   if(b.site.lure&&!b.flight&&b.site.active())b.wait=max(b.wait,1.2)
   const bold=b.site.lure?.62*min(1,(game.still||0)/2):0
   const alarm=d<(b.site.soil?2.02:1.47)*(1-bold)+noise*5.8||game.startled?.(p.x,p.z)>.34
   if(!b.flight&&b.retry<=0&&(!b.site.active()||alarm||b.wait<=0&&!b.song))travel(b,player,alarm)
   let spread=0,flap=0,pitch=0,peck=0
   if(b.flight){
    const f=b.flight
    f.age+=dt
    const u=min(1,f.age/f.duration),a=4*u*(1-u)
    const heading=atan2(f.end.x-f.start.x+4*(1-2*smooth(u,0,1))*f.dx,
     f.end.z-f.start.z+4*(1-2*smooth(u,0,1))*f.dz)
    m.rotation.y=f.angle+atan2(sin(heading-f.angle),cos(heading-f.angle))*smooth(u,0,.18)
    m.rotation.z=.33*a*Math.sign(f.dx||f.dz)
    arc(p,f,u)
    const beat=sin(f.age*(b.species==='blackbird'?35:44))
    const glide=smooth(u,.19,.37)*(1-smooth(u,.62,.77))
    spread=smooth(u,0,.073)*(1-smooth(u,.88,1))
    flap=.19+beat*(1.01-.92*glide)
    pitch=(-.59*cos(PI*u)-.31*smooth(u,.8,1))*spread
    p.y+=.025*a*beat*(1-glide)
    if(u>=1){
     b.flight=null;b.wait=6+random()*13;b.turn=.25;b.idle=0
    }
   }else{
    b.idle+=dt
    if(b.turn<=0){b.turn=.42+random()*1.11;b.target=(random()-.5)*1.75}
    b.look=mix(b.look,b.target||0,1-Math.exp(-dt*19))
    if(b.site.soil){
     const beat=b.idle%3.76
     if(!b.song&&beat>.45&&beat<1.25)peck=sin((beat-.45)*PI/.4)**4
     if(b.site.lure&&beat>.62&&b.bite!==Math.floor(b.idle/3.76)){b.bite=Math.floor(b.idle/3.76);b.site.eat?.(b.species)}
     const stride=smooth(beat,2.55,2.79),side=Math.floor(b.idle/3.76)%2?-1:1
     const hop=(side<0?1-stride:stride)*.16
     p.x=b.site.pos.x+hop*sin(m.rotation.y);p.z=b.site.pos.z+hop*cos(m.rotation.y)
     p.y=ground(p.x,p.z)+.012+.082*sin(stride*PI)
    }
   }
   // Keep location and sound current at range, sample the skeleton less often.
   if(d<9||b.flight||b.age>(d<19?.072:.22)){
    b.pose(phase,spread,flap,pitch,peck,b.look*(1-spread),min(1,b.song*8),0)
    b.age=0
   }
  }
  night=sleep
 }
 function pointOf(b){
  const {x,y,z}=b.mesh.position
  return {species:b.species,x,y:y+.132,z,id:b.id}
 }
 function singers(){return night?[]:flock.filter(b=>!b.flight&&b.site.active()).map(pointOf)}
 function sing(id,seconds){
  const b=flock[id]
  if(b&&!night&&!b.flight)b.song=max(b.song,seconds)
 }
 function report(){
  return {night,flights,flushes,perched:singers().length,birds:flock.map(b=>({...pointOf(b),
   state:b.flight?'flight':night?'roost':b.song?'song':b.site.soil?'forage':'perch',site:b.site.name}))}
 }
 return {tick,season,report,singers,sing}
}
