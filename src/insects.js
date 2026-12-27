import * as T from 'three'
import {ground} from './landscape.js'

const {cos,sin,PI,hypot}=Math, tau=2*PI, V=T.Vector3
const names=['Red admiral','Small tortoiseshell','Bumblebee','Carpet moth']

// One atlas. Each tile shows a right wing with the leading edge at the top.
// Mirroring the geometry keeps the vein pattern continuous through the stroke.
function scales(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=512
 const c=cv.getContext('2d')
 function patch(color,path){
  c.fillStyle=color;c.fill(new Path2D(path))
 }
 function spot(color,x,y,w,h=w,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
 }
 for(let k=0;k<4;k++){
  c.save();c.translate(k%2*256,Math.floor(k/2)*256)
  const edge=new Path2D([
   'M8 119 Q126 22 213 18 L238 23 L232 42 Q242 54 232 63 Q236 83 222 92 L219 104 L201 121 L168 142 Q174 159 161 174 Q161 192 141 199 Q134 213 116 213 Q104 228 84 221 Q72 230 54 219 Q34 225 19 205 L6 158Z',
   'M8 119 Q139 19 207 18 L235 24 L227 42 L237 57 L230 66 L231 81 L221 90 L218 105 L204 113 L197 130 L165 144 L168 165 L155 173 L154 191 L136 194 L126 213 L108 210 L96 224 L76 217 L56 223 L42 213 L24 213 L7 178Z',
   'M9 116 Q167 38 225 76 Q254 108 204 132 L147 141 Q118 187 70 164 L8 138Z',
   'M8 117 Q128 76 232 60 Q230 105 195 131 Q200 143 184 147 L132 151 Q143 176 114 192 Q53 205 13 165Z'
  ][k])
  c.fillStyle=['#21191a','#291825','#c1af8d','#eddcaa'][k];c.fill(edge);c.clip(edge)
  if(k===0){
   patch('#ef421b','M130 37 Q125 96 69 154 L102 152 Q145 113 169 32Z')
   patch('#ff5318','M11 184 Q106 217 161 149 L168 183 Q88 257 10 205Z')
   for(const [x,y,r] of [[174,55,9],[196,47,7],[215,40,5],[188,71,5],[201,83,4],[213,92,4],[198,106,4]])
    spot('#fff6db',x,y,r,r*.78,-.4)
   spot('#8ec2db',37,206,9,5)
  }else if(k===1){
   patch('#ff7b1d','M6 121 L181 19 Q211 107 154 131 L138 176 L100 197 L34 197 L5 162Z')
   for(const [x,y] of [[67,77],[123,48],[178,30]])spot('#ffcd5b',x,y,23,30,.13)
   for(const [x,y] of [[54,85],[104,56],[157,35]])spot('#24181c',x,y,15,30,-.39)
   patch('#3e201c','M5 117 Q45 114 84 170 Q38 184 9 181Z')
   spot('#261b17',95,117,18,14);spot('#281817',145,96,9);spot('#281817',164,112,8)
   spot('#ffecc5',192,45,13,9,-.61)
   for(let j=0;j<5;j++)spot('#6aa7ea',220-7*j,55+16*j,6,4,-.92)
  }else if(k===2){
   patch('#f6edd6','M12 117 Q175 49 222 87 L120 114 L221 99 L209 128 L10 133Z')
  }else{
   for(const x of [35,49,148,164,183,208]){
    c.fillStyle='#806146';c.fill(new Path2D('M'+x+' 20 l16 84 -12 13 7 15 -20 25 -14 48 7 0 13 -44 19 -25 -5 -17 13 -14Z'))
   }
   spot('#532f1e',119,114,8,6)
  }
  for(let j=0;j<11;j++){
   const a=j*.15-.41
   c.beginPath();c.moveTo(11,128);c.quadraticCurveTo(87,125+23*a,18+240*cos(a),128+182*sin(a))
   c.strokeStyle=k===2?'#614e3890':'#291a1575';c.lineWidth=k===2?3:1.3;c.stroke()
   if(k<2&&j<6)spot(k?'#6ca2e9':'#27151b',34+22*j,206-j*j*1.38,6,4,-j*.13)
  }
  c.strokeStyle='#231817bd';c.lineWidth=5;c.stroke(edge);c.restore()
 }
 // The opaque centre of the bee wing doubles as the body colour swatch.
 c.fillStyle='white';c.fillRect(106,360,24,24)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
 return map
}

// Models face local -Z. Dimensions below are millimetres.
function specimen(kind){
 const bee=kind===2, vertices=[],faces=[],color=new T.Color()
 function point(x,y,z,tint,hinge=0,u=118,v=372){
  color.setHex(tint)
  vertices.push({x:x*.001,y:y*.001,z:z*.001,r:color.r,g:color.g,b:color.b,hinge,u:u/512,v:1-v/512})
 }
 function plumage(z,w,h,l,tint,x=0,y=0){
  const first=vertices.length
  for(let j=0;j<=4;j++)for(let i=0;i<7;i++){
   const a=i*tau/7,b=j*PI/4
   point(x+w*cos(a)*sin(b),y+h*sin(a)*sin(b),z-l*cos(b),tint)
   if(j){
    const p=first+j*7+i,q=first+j*7+(i+1)%7
    faces.push(p-7,p,q,q,q-7,p-7)
   }
  }
 }
 const dark=0x251920
 plumage(-3,bee?6:2.6,bee?6:2.8,bee?6:5,dark)
 plumage(-9,bee?4:2,bee?4:2,3,dark)
 plumage(6,bee?5.9:2,bee?5.5:2,bee?8:10,0x382a26)
 if(bee){
  plumage(-5,6.1,6.1,2.8,0xf2ae24)
  plumage(4,6.2,5.8,3.1,0xffbe24)
  plumage(11,4.8,4.4,4.1,0xfff0ce)
 }
 for(const sign of [-1,1]){
  function stroke(x,y,z,X,Y,Z,w,tint=dark){
   const i=vertices.length
   point(sign*x,y-w,z,tint);point(sign*x,y+w,z,tint)
   point(sign*X,Y+w,Z,tint);point(sign*X,Y-w,Z,tint)
   faces.push(i,i+1,i+2,i,i+2,i+3)
  }
  const reach=bee?6:9,tip=bee?-15:-23
  stroke(1,1,-10,reach,5,tip,.34)
  stroke(reach-1,4.5,tip+2,reach,5,tip,.78)
  for(let i=0;i<3;i++){
   const z=i*4-6
   stroke(1,0,z,reach,-2,z,.48)
   stroke(reach,-2,z,reach-2,-7,2*z,.42)
  }
  if(bee)plumage(4,1.8,2,2.3,0xe38913,sign*6,-3)
  const span=[42,34,21,25][kind],chord=span*(bee?.83:1.06)
  const first=vertices.length
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   point(sign*(1+i*span*.5),1+(i===1?1.8:0),(j-.5)*chord,0xffffff,sign,kind%2*256+2+i*126,Math.floor(kind/2)*256+2+j*252)
   if(i&&j){
    const n=first+i*2+j
    faces.push(n-3,n-2,n,n-3,n,n-1)
   }
  }
 }
 return {vertices,faces}
}

// Only moving positions and the indices of nearby specimens change. The whole
// population, including the lamp visitor, shares one material and draw call.
function flock(scene,agents){
 const forms=names.map((_,i)=>specimen(i))
 const uv=[],rgb=[],geo=new T.BufferGeometry()
 let count=0
 for(const a of agents){
  const form=forms[a.k],offset=rgb.length/3
  a.points=form.vertices;a.first=offset
  a.indices=form.faces.map(i=>i+offset);count+=a.indices.length
  for(const p of a.points){uv.push(p.u,p.v);rgb.push(p.r,p.g,p.b)}
 }
 const pos=new T.BufferAttribute(new Float32Array(rgb.length),3).setUsage(T.DynamicDrawUsage)
 const index=new T.BufferAttribute(new Uint16Array(count),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({
  map:scales(),vertexColors:true,side:T.DoubleSide,flatShading:true,alphaTest:.44,roughness:.87
 }))
 mesh.frustumCulled=false;mesh.visible=false;mesh.name='Pollinators';scene.add(mesh)
 const pose=new T.Object3D(),point=new V()
 return t=>{
  let n=0
  pos.clearUpdateRanges()
  for(const a of agents){
   if(!a.visible)continue
   const u=t+a.phase
   const flap=a.sip?.72+.59*sin(u*2.3):a.k===2?.42+.71*sin(103*u):a.k===3?.49+.85*sin(81*u):
    sin(3*u)>.7?.22+.08*sin(12*u):.44+.88*sin(44*u)
   const c=cos(flap),s=sin(flap)
   pose.position.copy(a.p);pose.rotation.set(a.sip?-.13:.08*sin(6*u),a.yaw,a.sip?0:.23*sin(5*u),'YXZ')
   pose.updateMatrix()
   let i=a.first
   for(const p of a.points){
    if(p.hinge)point.set(c*p.x-s*p.hinge*p.y,c*p.y+s*p.hinge*p.x,p.z)
    else point.set(p.x,p.y,p.z)
    point.applyMatrix4(pose.matrix)
    pos.setXYZ(i++,point.x,point.y,point.z)
   }
   pos.addUpdateRange(a.first*3,a.points.length*3)
   index.array.set(a.indices,n);n+=a.indices.length
  }
  mesh.visible=n>0;geo.setDrawRange(0,n)
  if(n){pos.needsUpdate=true;index.clearUpdateRanges();index.addUpdateRange(0,n);index.needsUpdate=true}
 }
}

export function insects(game,s){
 const {scene,camera,blocked}=game
 const bed=scene.getObjectByName('Prato · Wildflowers')
 const stems=bed?.children.filter(m=>m.isInstancedMesh&&m.instanceMatrix.usage===T.DynamicDrawUsage)||[]
 const matrix=new T.Matrix4()
 // Follow each instanced stem in the wind, right up to the pollen dome.
 function bloom(a,p){
  if(a.patch)return a.patch.nectar?.includes(a.target)&&p.copy(a.target)
  const f=stems[a.species]
  if(a.beds!==s.meadow?.beds||!f||a.target>=f.count||!bed.visible)return false
  f.getMatrixAt(a.target,matrix)
  p.set(.048,[.438,.521,.346][a.species],0).applyMatrix4(matrix).add(bed.position)
  return p.y>.22
 }
 const agents=[]
 function add(k,area,x,z,patch){
  const i=agents.length
  const a={k,area,patch,home:new V(x,0,z),p:new V(),to:new V(),from:new V(),yaw:0,
   phase:i*1.342,seed:3481+i*717,sip:false,active:false,visible:false}
  a.random=()=>((a.seed=Math.imul(a.seed,1664525)+1013904223>>>0)/4294967296)
  agents.push(a)
 }
 add(0,'arrival',-2.96,15.65)
 add(1,'meadow',8.1,8.42)
 add(2,'meadow',8.1,8.42)
 add(3,'lantern',5.9,5.73)
 game.props.patches.forEach((patch,i)=>add(i%3===1?0:i%3===2?1:2,'trail '+(i+1),0,0,patch))
 const draw=flock(scene,agents)
 const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z)
 function chooseFlower(a,player){
  for(let j=0;j<6;j++){
   if(a.patch){
    const list=a.patch.nectar
    a.target=list[Math.floor(list.length*a.random())]
   }else{
    if(!stems.length)return false
    a.species=Math.floor(stems.length*a.random());a.beds=s.meadow?.beds
    a.target=Math.floor(stems[a.species].count*a.random())
   }
   if(bloom(a,a.to)&&distance(a.to,player)>.68&&!blocked(a.to.x,a.to.z,.07))return true
  }
  return false
 }
 function airborne(a,player,escape){
  const h=a.home,moth=a.k===3
  for(let j=0;j<9;j++){
   const angle=escape?Math.atan2(a.p.z-player.z,a.p.x-player.x)+a.random()*2-1:a.random()*tau
   const r=moth?.17+a.random()*.41:escape?1.64:a.area==='arrival'?1.35+a.random()*.95:.3+a.random()*.97
   const origin=escape?a.p:h
   const x=origin.x+cos(angle)*r,z=origin.z+sin(angle)*r*.72,lamp=moth&&game.lures?.light
   if(!lamp&&blocked(x,z,.12)||hypot(x-player.x,z-player.z)<(lamp?.3:.78))continue
   a.to.set(x,lamp?lamp.y-.12+a.random()*.44:moth?1.14+a.random()*.42:ground(x,z)+(a.area==='arrival'?1.23:.59)+a.random()*.51,z)
   return true
  }
  return false
 }
 function depart(a,player,escape=false){
  a.from.copy(a.p);a.sip=false;a.elapsed=0
  a.landing=!escape&&a.k!==3&&a.area!=='arrival'&&a.random()<(a.k===2?.79:.52)&&chooseFlower(a,player)
  if(!a.landing&&!airborne(a,player,escape)){a.active=false;return}
  a.duration=.35+a.from.distanceTo(a.to)/(escape?2.6:a.k===3?.89:a.k===2?1.36:1.02)
  a.arc=(a.k===3?.09:a.k===2?.16:.31)*(.7+a.random())
 }
 function tick(dt,t,sky,player,noise=0){
  const warm=sky.index!==1&&(sky.snow||0)<.15&&!sky.rain&&!sky.flakes
  for(const a of agents){
   const moth=a.k===3,bee=a.k===2
   a.visible=false
   const enabled=warm&&(moth?sky.night&&!sky.fog&&(!s.farm||s.farm.cargo>=3):
    !sky.night&&(!sky.fog||bee)&&!(sky.index===0&&s.hour===2&&a.area==='meadow'&&bee&&!s.meadow?.beds?.length))
   if(!enabled||a.patch&&!a.patch.nectar?.length){a.active=false;continue}
   if(a.patch)a.home.copy(a.patch.nectar[0])
   // The moth goes to whatever lantern burns out of doors.
   if(moth){a.base??=a.home.clone();const lamp=game.lures?.light;a.home.set(lamp?lamp.x:a.base.x,0,lamp?lamp.z:a.base.z)}
   if(distance(a.home,camera.position)>(bee?7:13)){a.active=false;continue}
   if(!a.active){
    if(a.area==='arrival')a.p.set(-3.97,ground(-3.97,15.7)+1.59,15.7)
    else if(airborne(a,player,false))a.p.copy(a.to)
    else continue
    a.active=true;a.flee=0;depart(a,player)
    if(a.area==='arrival'){
     a.to.set(-1.6,ground(-1.6,15.3)+1.5,15.3);a.duration=3.55
    }
    a.yaw=Math.atan2(a.p.x-a.to.x,a.p.z-a.to.z)
   }
   const d=distance(a.p,player)
   a.flee-=dt
   // A flower held out quite still is as good as one that grows.
   const offered=!moth&&!bee&&game.lures?.bloom
   if(offered&&!a.held&&a.flee<=0&&distance(a.p,offered)<6.5&&a.random()<dt*.6){a.held=true;a.from.copy(a.p);a.sip=false;a.elapsed=0;a.landing=true;a.to.copy(offered);a.duration=.8+a.from.distanceTo(a.to)/1.15;a.arc=.24}
   if(a.held&&!offered){a.held=false;a.flee=1.2;depart(a,player,true)}
   if(a.held)a.to.copy(offered)
   else if(a.flee<=0&&d<(bee?.52:.74)+noise*2.3){
    a.flee=1.65;depart(a,player,true)
   }else if(a.landing){
    if(!bloom(a,a.to))depart(a,player)
    else a.to.y+=.008
   }
   if(!a.active)continue
   a.elapsed+=dt
   if(a.sip){
    a.p.copy(a.to)
    if(a.elapsed>a.duration+(a.held?9:0)){a.held=false;a.flee=6;depart(a,player)}
   }else{
    const f=Math.min(1,a.elapsed/a.duration),arc=sin(f*PI)
    const heading=Math.atan2(a.from.x-a.to.x,a.from.z-a.to.z)-a.yaw
    a.yaw+=Math.atan2(sin(heading),cos(heading))*Math.min(1,dt*9)
    a.p.lerpVectors(a.from,a.to,f*f*(3-2*f))
    a.p.y+=arc*(a.arc+.046*sin(9*t+a.phase))
    a.p.x+=arc*(bee?.04:.12)*sin(5*t+a.phase)
    a.p.y=Math.max(a.p.y,ground(a.p.x,a.p.z)+.044)
    if(f>=1){
     if(a.landing||a.held){a.sip=true;a.elapsed=0;a.duration=1.6+3.7*a.random()}
     else depart(a,player)
    }
   }
   if(!a.held&&blocked(a.p.x,a.p.z,.064)){a.active=false;continue}
   a.visible=a.active&&(a.held||distance(a.p,player)>.27&&a.p.distanceToSquared(camera.position)>.15)
  }
  draw(t)
 }
 function report(){
  return agents.filter(a=>a.visible).map(a=>({
   species:names[a.k],area:a.area,held:!!a.held,state:a.sip?'sipping':a.flee>0?'fleeing':a.landing?'approaching':'flying',
   x:a.p.x,y:a.p.y,z:a.p.z
  }))
 }
 return {tick,report}
}
