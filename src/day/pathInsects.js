import * as T from 'three'
import {ground} from '../site.js'

const {cos,sin,PI,hypot,min,max}=Math,tau=PI*2

// Body, pollen baskets and articulated antennae from insects.js. Two
// pairs of cambered wings with contours and markings in the geometry.
// Models face local -Z. Dimensions below are millimetres.
function specimen(bee){
 const vertices=[],faces=[],color=new T.Color()
 function point(x,y,z,tint,hinge=0){
  color.setHex(tint)
  vertices.push({x:x*.001,y:y*.001,z:z*.001,r:color.r,g:color.g,b:color.b,hinge})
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

  function wing(rings,hind){
   const first=vertices.length,n=6
   for(let i=0;i<rings.length;i++){
    const [x,z,w,dye]=rings[i]
    for(let j=0;j<=n;j++){
     const b=j/n,y=1.4+sin(PI*b)*.86+sin(i/(rings.length-1)*PI)*.48+(hind?0:.75)
     point(sign*x,y,z+w*b,j===0?dark:dye,sign)
     if(i&&j){
      const k=first+i*(n+1)+j
      faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
     }
    }
   }
  }
  if(bee){
   wing([[2,-3,4,0xb8a581],[8,-4,9,0x998873],[14,-4,7,0xdbd1bc],[17,-3,2,0x997651]],true)
   wing([[2,-5,3,0xd1af80],[9,-9,8,0xe0d7be],[15,-11,6,0xbab4a1],[18,-10,2,0x847569]],false)
  }else{
   const red=0xdc4624,soot=0x2f2022
   wing([[1,0,9,soot],[8,-2,17,soot],[14,0,16,soot],[16,0,15,red],[19,0,12,red],[20,0,10,soot],[22,-2,9,soot],[23,1,4,soot]],true)
   wing([[1,-5,8,soot],[9,-11,16,soot],[13,-15,19,soot],[15,-17,20,red],[18,-19,20,red],[20,-20,19,soot],[26,-21,15,soot],[30,-20,7,soot],[31,-18,3,soot]],false)
   for(const [x,z,r] of [[21,-15,1.84],[25,-17,1.4],[27,-13,1.02],[24,-10,1.24],[22,-6,.84]]){
    const i=vertices.length
    for(let j=0;j<7;j++)point(sign*(x+r*cos(tau*j/7)),3.66,z+r*sin(tau*j/7),0xfff6e5,sign)
    for(let j=2;j<7;j++)faces.push(i,i+j-1,i+j)
   }
  }
 }
 return {vertices,faces}
}

export function pollinators(game,root,beds){
 const models=[specimen(false),specimen(true)],agents=[],rgb=[],matrix=new T.Object3D(),point=new T.Vector3()
 let count=0
 for(const bed of beds){
  if(!['thyme','bramble','mint','apple','quince','garlic','hip'].includes(bed.p.kind))continue
  const bee=bed.p.kind!=='bramble'&&bed.p.id!=='verge'&&bed.p.id!=='hedge'
  const form=models[+bee],offset=rgb.length/3
  agents.push({bed,bee,form,offset,indices:form.faces.map(i=>i+offset),index:0,p:new T.Vector3(),yaw:bed.p.a})
  count+=form.faces.length
  for(const v of form.vertices)rgb.push(v.r,v.g,v.b)
 }
 const geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(rgb.length),3).setUsage(T.DynamicDrawUsage)
 const index=new T.BufferAttribute(new Uint16Array(count),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index)
 const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.88})
 game.dress?.(mat)
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.visible=false;mesh.receiveShadow=true
 mesh.name='path.pollinators';mesh.userData.solid=false;mesh.userData.surface='turf'
 root.add(mesh)
 function land(a,at){
  a.to=at;a.p.fromArray(at);a.p.y+=.007;a.flight=null
 }
 function dawn(){
  for(const a of agents){
   a.near=false;a.visible=false;a.index=0;a.flight=null
   const {tips,nectar,ready}=a.bed
   a.to=ready&&tips[0]||nectar[0]
   if(a.to)land(a,a.to)
  }
 }
 function transfer(a){
  const {nectar}=a.bed
  if(!nectar.length){a.to=null;return}
  const next=nectar[(++a.index)%nectar.length]
  if(next===a.to)return
  const target=new T.Vector3().fromArray(next);target.y+=.007
  a.to=next
  a.yaw=Math.atan2(a.p.x-target.x,a.p.z-target.z)
  a.flight={from:a.p.clone(),target,part:0,length:.31+a.p.distanceTo(target)*.76}
 }
 function draw(a,t){
  const flying=!!a.flight
  const phase=t+a.bed.p.seed%43
  const angle=flying?(a.bee?.38+.64*sin(111*phase):.47+.82*sin(48*phase)):a.bee?.19:1.08+.16*sin(phase*1.73)
  const c=cos(angle),s=sin(angle)
  matrix.position.copy(a.p);matrix.rotation.set(flying?.09*sin(phase*6):0,a.yaw,flying?.17*sin(phase*4):0,'YXZ')
  matrix.updateMatrix()
  let i=a.offset
  for(const p of a.form.vertices){
   if(p.hinge)point.set(c*p.x-s*p.hinge*p.y,c*p.y+s*p.hinge*p.x,p.z)
   else point.set(p.x,p.y,p.z)
   point.applyMatrix4(matrix.matrix)
   pos.setXYZ(i++,point.x,point.y,point.z)
  }
  pos.addUpdateRange(a.offset*3,a.form.vertices.length*3)
 }
 function tick(dt,t,player,now){
  const warm=(now.season==='summer'||now.season==='spring')&&now.light!=='blue'&&now.light!=='night'&&now.hour>=7
  let n=0
  pos.clearUpdateRanges()
  for(const a of agents){
   a.visible=false
   if(!a.to||!warm)continue
   const d=hypot(player.x-a.p.x,player.z-a.p.z)
   if(d>6.8){a.near=false;continue}
   if(!a.near&&d<2.12&&!a.flight){a.near=true;transfer(a)}
   if(d>4.75)a.near=false
   if(!a.to)continue
   if(a.flight){
    const f=a.flight,u=f.part=min(1,f.part+dt/f.length)
    const arch=4*u*(1-u)
    a.p.lerpVectors(f.from,f.target,u*u*(3-2*u))
    a.p.x+=arch*.057*cos(a.yaw);a.p.z-=arch*.057*sin(a.yaw)
    a.p.y=max(ground(a.p.x,a.p.z)+.012,a.p.y+arch*(a.bee?.14:.28))
    if(u===1)land(a,a.to)
   }
   a.visible=true;draw(a,t)
   index.array.set(a.indices,n);n+=a.indices.length
  }
  mesh.visible=n>0;geo.setDrawRange(0,n)
  if(n){pos.needsUpdate=true;index.clearUpdateRanges();index.addUpdateRange(0,n);index.needsUpdate=true}
 }
 return {dawn,tick,
  picked(bed){
   for(const a of agents)if(a.bed===bed&&bed.tips.includes(a.to))transfer(a)
  },
  report:()=>agents.filter(a=>a.visible&&a.to).map(a=>({kind:a.bee?'bumblebee':'red admiral',mode:a.flight?'flight':'sip',id:a.bed.p.id,at:a.p.toArray(),flower:[...a.to]})),
  dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}
 }
}
