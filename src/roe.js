import * as T from 'three'
import {ground} from './landscape.js'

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

function animal(scene,young){
 const root=new T.Group(),size=young?.745:1.085
 root.name=young?'Capriolo · fawn':'Capriolo · doe'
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
 const spots=young&&sculpture(body,fur,'Summer spots',(_,loft,oval)=>{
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
 return {root,spine,body,spots,neck,head,ears,legs,shade,fur,size,young}
}

function pose(d,t,sky){
 const {x,z,yaw,root,spine,body,neck,head,shade,size,phase,graze,watch}=d
 const y=ground(x,z),c=cos(yaw),s=sin(yaw)
 const floor=(u,v)=>(ground(x+size*(u*c+v*s),z+size*(v*c-u*s))-y)/size
 root.position.set(x,y,z)
 root.rotation.y=yaw
 const slope=(floor(0,.4)-floor(0,-.4))/.8,roll=(floor(.22,0)-floor(-.22,0))/.44
 const p=shade.geometry.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,.022+roll*p.getX(i)+slope*p.getZ(i))
 p.needsUpdate=true
 const run=smoothstep(d.speed,.9,3.4),step=d.step
 const leap=run*max(0,sin(phase))
 shade.material.opacity=1-.62*leap
 const pitch=-Math.atan(slope)*.85-run*.087*cos(phase)
 const height=.682+.177*leap+.012*step*cos(2*phase)-.026*graze
 spine.position.y=height
 spine.rotation.x=pitch
 body.scale.x=1+.015*sin(t*2.6)
 if(d.spots)d.spots.visible=sky.index===3||sky.day%32>=18&&sky.day%32<=19
 d.fur.color.setRGB(1-.28*(sky.snow||0),1-.08*(sky.snow||0),1)
 // Set the neck angle from the forage height at the nose. The head
 // counter-rotates to keep the muzzle facing downhill through the bend.
 // At the salt block the muzzle comes level and stays at the height of the stone.
 const salt=d.salt||0,dip=lerp(1.13,.62,salt)+(.055+.05*salt)*sin(6*t),snout=head.scale.x
 const base=height+.009*cos(pitch)-.301*sin(pitch)
 const nose=snout*(.224*sin(dip)+.016*cos(dip)+.034)
 let bend=2.43
 for(let k=0;k<4;k++){
  const reach=.461*sin(bend)+snout*(.224*cos(dip)-.016*sin(dip))
  const forage=lerp(floor(.055*reach*sin(t*1.25),.301*cos(pitch)+reach)+.019,((d.saltY??y)-y)/size,salt)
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
  const tick=Math.pow(max(0,sin(3.7*t+i*3.1)),14)
  ear.rotation.set(.09-.52*tick+.31*graze,(i?1:-1)*(.34+.53*tick),
   (i?-1:1)*(.62-.29*watch+.11*sin(1.85*t+i)+.32*tick))
 })
 for(const {leg,p,rest,front,side} of d.legs){
  const hind=front<0,u=side*(hind?.091:.088),v=hind?-.295:.259
  const hipZ=v*cos(pitch),hipY=height-v*sin(pitch)
  const a=phase+(side<0?PI:0)+(hind?1.65:0)
  const b=phase+(hind?1.9:-.36)+side*.34
  const flex=lerp(max(0,cos(a)),max(0,cos(b)),run)*step
  const stride=lerp(.145*sin(a),.287*sin(b),run)*step
  const footZ=hipZ+stride+side*(hind?-.048:.042)*(1-step)+(hind?-.031:.019)
  const footY=floor(u,footZ)+flex*lerp(.093,.204,run)+.127*leap
  const joint=hipZ+(hind?.092:-.058)+.32*stride+(hind?.097:-.029)*flex
  const knee=lerp(hipZ,footZ,.61)+(hind?-.093:.012)+(hind?-.072:.119)*flex
  const zz=[hipZ,hipZ,lerp(hipZ,joint,.55),joint,lerp(joint,knee,.72),knee,
   lerp(knee,footZ,.65),footZ-.011,footZ,footZ+.004,footZ+.013,footZ+.018,footZ+.018]
  const hh=hipY-footY
  const yy=[hipY+.071,hipY,hipY-.141*hh,hipY-.314*hh,hipY-.502*hh,
   hipY-.59*hh,footY+.166,footY+.098,footY+.063,footY+.048,footY+.028,footY+.004,footY+.003]
  for(let i=0;i<p.count;i++){
   const j=Math.floor(i/10)
   p.setXYZ(i,rest[i*3]+u,yy[j],rest[i*3+2]+zz[j])
  }
  p.needsUpdate=true
  leg.geometry.computeVertexNormals()
 }
}

// Keep a clear route above the terrace plots, widening into the beech
// grove to the west. Check the world as well for rocks and trunks.
function range(x,z){
 return min(x+19,-5.04-x+2.44*smoothstep(z,12.5,13.57),z-11.12,
  17.77-1.93*smoothstep(-x,12,14.8)-z,hypot(x+7.4,z-14.7)-1.22)
}
// When chased, arc along the forest edge instead of reversing in a
// tight corner. Commit to the same direction until the danger passes.
const arc=(x,z)=>atan2((z-14.27)/2.76,(x+10.85)/7.45)
// At dusk they come up out of the wood to the salt behind the north fence.
// Startled there, they are over the edge in three bounds and gone for a while.
const ledge=(x,z,deep)=>min(x+9.3,1.6-x,-10.02-z,z+(deep?18.4:12.7))
export function roe(game,s){
 const herd=[false,true].map((young,i)=>{
  const x=young?-8.46:-6.54,z=young?11.58:11.37
  return {...animal(game.scene,young),x,z,home:x,target:x,level:z,
   yaw:young?1.71:1.41,look:young?0:-.86,speed:0,step:0,phase:0,
   graze:i,watch:1-i,wait:young?9:12,flight:0,decide:0,leg:0,heading:1.41,
   mode:young?'graze':'watch',flights:0,direction:-1,salt:0}
 })
 let north=false,hour=null
 const walled=(x,z,r)=>north?hypot(x-game.lick.home.x,z-game.lick.home.z)<r+.02:game.blocked(x,z,r)
 const room=(d,x,z)=>north?ledge(x,z,d.flight>0||d.z<-12.5):range(x,z)
 // Where one stands to reach the stone: the doe on one side, the fawn on the other.
 const beside=d=>{const q=game.lick.ok()&&game.lick.at;return q&&ledge(q.x,q.z)>.05?[q.x+(d.young?-.68:1.13),q.z-(d.young?.3:.22),q]:null}
 // The hour only changes behind the veil, so nobody sees them move over.
 function settle(player){
  north=s.hour===2&&!!game.lick?.here()
  for(const d of herd){
   const young=d.young;d.speed=d.flight=d.step=d.salt=0;d.decide=0;d.lick=null
   if(north){
    const p=beside(d),shy=hypot(player.x-game.lick.home.x,player.z-game.lick.home.z)<8;d.leg=1
    if(shy){d.x=young?-3.6:-5.2;d.z=young?-16.6:-17.2;d.wait=young?15:11}
    else if(p&&!young){[d.x,d.z,d.lick]=p;d.wait=26}
    else{d.x=-4.9;d.z=-10.9;d.wait=13}
    d.yaw=d.heading=young?-1.3:-1.45
   }else{d.x=young?-8.46:-6.54;d.z=young?11.58:11.37;d.yaw=young?1.71:1.41;d.heading=1.41;d.wait=young?9:12}
   d.target=d.x;d.level=d.z
  }
 }
 function update(d,friend,dt,t,sky,player,noise){
  const dx=player.x-d.x,dz=player.z-d.z,distance=hypot(dx,dz)
  // Somebody who keeps still is half forgotten. A thud in the leaves is not.
  const calm=min(1,(game.still||0)/7),scare=game.startled?.(d.x,d.z)||0,heard=game.heardAt
  const danger=distance<3.9-1.4*calm+noise*2.6||scare>.66
  const near=distance<7.7-3.5*calm+noise*2.3||scare>.14
  const treat=d.flight||near?null:game.lures?.fruit?.find(o=>(o.by==null||o.by===d)&&room(d,o.x,o.z)>.05&&hypot(o.x-player.x,o.z-player.z)>4&&hypot(o.x-d.x,o.z-d.z)<13)
  if(d.treat&&d.treat!==treat)d.treat.by=null
  d.treat=treat;if(treat){
   treat.by=d;const ux=treat.x-d.x,uz=treat.z-d.z,far=hypot(ux,uz)||1,reach=.74*d.size
   d.target=treat.x-ux/far*reach;d.level=treat.z-uz/far*reach;d.wait=4
  }
  const ease=(from,to,k)=>lerp(from,to,1-exp(-k*dt))
  d.flight=max(0,d.flight-dt)
  if(danger||friend.flight>1.28&&hypot(friend.x-d.x,friend.z-d.z)<4.4&&distance<7){
   if(!d.flight){
    d.flights++;d.decide=0
    d.direction=friend.flight?friend.direction:(angle(arc(d.x,d.z)-arc(player.x,player.z))>0?1:-1)
   }
   d.flight=danger?1.72:max(d.flight,1.2)
   d.wait=4.6
   d.target=d.home
   d.level=11.61
   if(north){if(d.z>-14)d.flight=max(d.flight,1.6);d.wait=d.young?31:24;d.target=d.x;d.level=-17.6;d.leg=1;d.lick=null}
  }
  const flee=d.flight>0
  if(!flee&&!near&&(d.wait-=dt)<=0){
   const waypoints=[[-2.72,12.57],[-1.74,11.57],[-4.97,12.39],[.12,11.45]]
   const [mx,mz]=waypoints[d.leg++%waypoints.length]
   d.target=d.home+mx
   d.level=mz+(d.young?.48:0)
   d.wait=12+2.5*cos(t)
   if(north){
    const p=d.leg%2?null:beside(d);d.lick=p?.[2]||null
    if(p){[d.target,d.level]=p;d.wait=24+5*cos(t)}
    else{d.target=[-2.6,-4.9,-.9,-3.8][(d.leg>>1)%4]+(d.young?1.5:0);d.level=d.young?-10.75:-11.1}
   }
  }
  // Somebody took the stone away while they were at it.
  if(d.lick&&!(game.lick.ok()&&hypot(d.lick.x-d.target,d.lick.z-d.level)<1.4))d.lick=null
  const goal=hypot(d.target-d.x,d.level-d.z)
  const walking=!flee&&!near&&goal>.24
  if((flee||walking)&&(d.decide-=dt)<=0){
   d.decide=flee?.082:.245
   let best=-Infinity
   const ahead=arc(d.x,d.z)+d.direction*.54
   const tx=-10.85+7.45*cos(ahead),tz=min(14.27+2.76*sin(ahead),17.1-1.93*smoothstep(-tx,12,14.8))
   const wish=flee&&north?atan2(d.direction*2.2,-4):flee?atan2(tx-d.x,tz-d.z):atan2(d.target-d.x,d.level-d.z)
   for(let i=0;i<32;i++){
    const a=wish+i*tau/32
    let score=cos(a-wish)*(flee?3.4:2)+.34*cos(a-d.yaw)
    for(const length of [.48,1,1.85]){
     const x=d.x+sin(a)*length,z=d.z+cos(a)*length
     const margin=room(d,x,z),gap=hypot(x-friend.x,z-friend.z)
     if(margin<0||gap<1.19||walled(x,z,.4)){score-=5/length;break}
     score+=.14*min(margin,1)-max(0,1.55-gap)*1.8
     if(flee)score-=max(0,2.6-hypot(x-player.x,z-player.z))
     if(!flee&&length>=goal)break
    }
    if(score>best){best=score;d.heading=a}
   }
  }
  const settle=sin(d.yaw)>0?1.45:-1.45
  const bait=treat||d.lick,feast=bait&&!walking&&!flee&&!near,taste=feast?angle(atan2(bait.x-d.x,bait.z-d.z)-d.yaw):0
  const turn=feast?taste:walking||flee?angle(d.heading-d.yaw):near||abs(cos(d.yaw))<.19?0:angle(settle-d.yaw)
  const limit=dt*(flee?12:2.1)
  d.yaw=angle(d.yaw+clamp(turn,-limit,limit))
  const speed=flee?(6.4+1.9*(1-smoothstep(distance,1,4)))*smoothstep(d.flight,0,.52):walking?min(.63,goal*1.42):0
  d.speed=ease(d.speed,speed*max(0,cos(turn)),flee?10:6)
  const X=d.x+dt*d.speed*sin(d.yaw),Z=d.z+dt*d.speed*cos(d.yaw)
  if((room(d,X,Z)>0||north&&room(d,X,Z)>room(d,d.x,d.z))&&!walled(X,Z,.39)&&hypot(X-friend.x,Z-friend.z)>1.05){
   d.x=X;d.z=Z
  }else{d.speed=0;d.decide=0}
  d.step=ease(d.step,min(1,d.speed*2.8+abs(turn)*.7),12)
  d.phase+=tau*dt*(.4*d.step+.74*min(1,d.speed)+.253*d.speed)
  if(treat&&feast&&abs(taste)<.2&&d.graze>.8&&(d.chew=(d.chew||0)+dt)>1.35){d.chew=0;treat.eat?.()}
  const listen=near||abs(turn)>.15||!(treat&&feast)&&sin(.57*t+(d.young?2.64:.46))>(feast?.55:0)
  d.mode=flee?'bound':walking?'amble':listen?'watch':'graze'
  if(d.lick)d.saltY=d.lick.y+.075
  d.salt=ease(d.salt,feast&&!treat?1:0,2.4)
  d.watch=ease(d.watch,d.mode==='watch'?1:0,4)
  d.graze=ease(d.graze,d.mode==='graze'?1:0,listen||flee?5:1.8)
  const bearing=clamp(angle((scare>.14&&heard?atan2(heard.x-d.x,heard.z-d.z):atan2(dx,dz))-d.yaw),-1.3,1.3)
  d.look=ease(d.look,d.mode==='watch'?bearing:.11*sin(1.25*t)+.12*turn,3.4)
  pose(d,t,sky)
 }
 herd.forEach(d=>pose(d,0,{}))
 return {
  tick(dt,t,sky,player,noise=0){
   if(hour!==s.day*4+s.hour){hour=s.day*4+s.hour;if(north||s.hour===2&&game.lick?.here())settle(player)}
   for(let i=0;i<2;i++)update(herd[i],herd[1-i],min(dt,.06),t+i*2.87,sky,player,noise)
  },
  report:()=>herd.map(({young,x,z,yaw,mode,speed,flights})=>({kind:young?'fawn':'doe',x,z,yaw,mode,speed,flights}))
 }
}
