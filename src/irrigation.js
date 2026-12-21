import * as T from 'three'
import {paintedJug} from './melt.js'
import {runoff} from './sound.js'

const {sin,cos,PI}=Math
const V=(...a)=>new T.Vector3(...a)
const smooth=T.MathUtils.smoothstep
const row=[-.43,0,.43],bed=.392,reach=.536
const spout=V(-.305,.248,0),beak=V(-.164,.238,0)
const aim=(v)=>reach*(2*v-1)
const rose=Array.from({length:7},(_,i)=>{
 const a=i*PI/3
 return i?[.029*cos(a),.029*sin(a)]:[0,0]
})

function wateringCan(k,vessel){
 const zinc=0x667670,steel=0x97938c,brass=0xc28b45
 k.batch(vessel,({put,bar,arc})=>{
  const profile=[[.001,0],[.115,0],[.122,.009],[.124,.19],[.122,.212],[.113,.222],[.03,.222],[.03,.208]]
  put(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),48),zinc)
  for(const y of [.012,.046,.171,.199])
   put(new T.TorusGeometry(.123,.004,6,40),y===.046||y===.171?steel:zinc,[0,y,0],[PI/2,0,0])
  // Rolled edges, a brass filler cap and a braze along the foot of the pipe.
  bar(brass,[0,.214,0],[0,.233,0],.041,.038,32)
  bar(0x433936,[0,.233,0],[0,.242,0],.023,.022,24)
  bar(zinc,[-.087,.04,0],[-.264,.207,0],.043,.019,20)
  bar(brass,[-.142,.092,0],[-.151,.101,0],.039,.036,20)
  bar(steel,[-.118,.179,0],[-.219,.158,0],.006,.006,8)
  bar(brass,[-.254,.197,0],spout.toArray(),.023,.051,28)
  put(new T.TorusGeometry(.05,.0034,6,30),brass,spout.toArray(),[-PI/2,-PI/4,0])
  for(const [u,v] of rose){
   const x=spout.x+u*Math.SQRT1_2,y=spout.y+u*Math.SQRT1_2
   bar(0x312e2a,[x+.001,y-.001,v],[x-.001,y+.001,v],.004,.004,9)
  }
  arc(zinc,[[.108,.042,0],[.192,.069,0],[.202,.14,0],[.189,.198,0],[.105,.203,0]],.012)
  bar(0x925425,[.198,.084,0],[.198,.179,0],.02,.021,16)
  for(const y of [.083,.179])bar(brass,[.198,y-.006,0],[.198,y+.006,0],.021,.021,16)
  arc(steel,[[0,.19,-.119],[0,.291,-.104],[0,.316,0],[0,.291,.104],[0,.19,.119]],.009)
  for(const d of [-1,1])bar(brass,[0,.19,d*.114],[0,.19,d*.135],.016,.014,12)
 })
}

// The free surface stays horizontal in the tilted jug and is clipped to
// the inside of its foot. The vessel itself is the one from the stove.
function snowWater(r,vessel){
 const jug=paintedJug(r)
 jug.rotation.y=PI;vessel.add(jug)
 const g=new T.PlaneGeometry(1,1,24,8),p=g.attributes.position
 const o=r.mesh(g,r.mat(0x90c2d0,{roughness:.12,transparent:true,opacity:.82,side:T.DoubleSide}),[0,0,0],vessel)
 o.frustumCulled=false
 return (angle,fraction)=>{
  const slope=Math.tan(angle),radius=.091
  const level=Math.min(.019+.161*fraction,.194-radius*slope)
  const right=Math.min(radius,(level-.017)/Math.max(.001,slope))
  o.visible=fraction>.004
  for(let i=0;i<=24;i++){
   const x=-radius+(right+radius)*(.0001+.9998*i/24)
   const span=Math.sqrt(Math.max(0,radius*radius-x*x))
   for(let j=0;j<=8;j++)p.setXYZ(25*j+i,x,level-x*slope,(j/4-1)*span)
  }
  p.needsUpdate=true;g.computeVertexNormals()
 }
}

function shower(r,jug){
 const water=r.mat(0xacdfea,{roughness:.115,emissive:0x285c70,emissiveIntensity:.39,
  transparent:true,opacity:.77,depthWrite:false})
 const pearl=r.mat(0xe4f9ff,{roughness:.081,emissive:0x5d93ab,emissiveIntensity:.53,
  transparent:true,opacity:.86,depthWrite:false})
 const group=r.group(),jets=[]
 function jet(u,v,radius,light=false){
  const g=new T.CylinderGeometry(1,1,1,8,15,true)
  const o=r.mesh(g,light?pearl:water,[0,0,0],group)
  o.frustumCulled=false
  const p=g.attributes.position
  jets.push({u,v,radius,g,p,base:p.array.slice(),light})
 }
 if(jug){jet(0,0,.012);jet(0,0,.0023,true)}
 else for(const [u,v] of rose)jet(u,v,(u||v)?.0029:.0036)
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,7,4),pearl,54)
 drops.frustumCulled=false;group.add(drops)
 const m=new T.Matrix4()
 group.visible=false
 return (x,tip,angle,t,on)=>{
  group.visible=on
  if(!on)return
  // Use the same landing point for the ballistic arcs, soil and spray.
  // The seven perforations fan out, while meltwater leaves in one thread.
  const fan=angle+Math.PI/4,fall=tip.y-bed
  for(const {u,v,radius,p,base,g,light} of jets){
   const sx=tip.x+u*cos(fan),sy=tip.y+u*sin(fan)
   const end=x-u*2
   for(let j=0;j<p.count;j++){
    const f=.5-base[3*j+1],wave=sin(40*t-23*f+u*96)
    const a=radius*(1-.41*f+.093*wave)
    p.setXYZ(j,
     sx+(end-sx)*f+base[3*j]*a+(light?-.004:0),
     sy+(bed-sy)*(.39*f+.61*f*f),
     tip.z+v*(1+1.35*f)+a*base[3*j+2]+wave*.001*f+(light?.01-.004*f:0))
   }
   p.needsUpdate=true;g.computeVertexNormals()
  }
  for(let j=0;j<drops.count;j++){
   const f=(t*(3.3+.21*(j%6))+j*.618)%1,a=j*2.4
   const d=.0019+.0014*(1+sin(j*7))
   if(j<28){
    const w=(jug?.008:.029)*(1+1.61*f)
    m.makeScale(d,d*(1.7+2*f),d)
    m.setPosition(tip.x+(x-tip.x)*f+w*cos(a),tip.y-fall*(.39*f+.61*f*f),tip.z+w*sin(a))
   }else{
    const w=(jug?.012:.035)+(.071+.025*cos(j))*f
    m.makeScale(d,d*(1.25+Math.abs(1-2*f)),d)
    m.setPosition(x+w*cos(a),bed+.004+(.15+.094*sin(j))*f*(1-f),tip.z+w*sin(a))
   }
   drops.setMatrixAt(j,m)
  }
  drops.instanceMatrix.needsUpdate=true
 }
}

export function irrigate(r,k,plot,p,done){
 r.view([.038,2.064,1.946],[.019,.742,.012],43,r.root,.001)
 const jug=r.state.melt===r.state.day||r.state.drawn===r.state.day,vessel=k.group()
 const surface=jug?snowWater(r,vessel):null
 if(!jug)wateringCan(k,vessel)
 const water=shower(r,jug),audio=runoff()
 const moist=p.moist??=[0,0,0]
 const track=r.layer.querySelector('.track b')
 const meter=()=>{track.style.width=(100*(moist[0]+moist[1]+moist[2])/3)+'%'}
 plot.soil.wet(moist)
 const first=moist.findIndex(n=>n<1)
 // Re-enter just before the first unfinished root, leaving room to pick
 // the handle back up. Save actual absorption, never a gesture duration.
 const start=first<0?.78:Math.max(0,(row[first]-.115+reach)/(2*reach))
 let target=start,shown=start,finished=false,closing=false,dirty=false
 let pouring=false,lastSave=-1,lean=0
 const save=()=>{if(dirty){r.save();dirty=false}}
 const angle=jug?1.32:1.89,mouth=jug?beak:spout
 const handle=jug?V(.178,.128,0):V(.198,.132,0)
 const grip=handle.clone().sub(mouth).applyAxisAngle(V(0,0,1),angle)
 grip.add(V(.103,.804,-.007))
 const gripAt=t=>V(aim(t)+grip.x,grip.y,grip.z)
 const pose=()=>{
  const theta=(jug?.074:.34)*(1-lean)+angle*lean
  vessel.rotation.z=theta
  vessel.position.copy(gripAt(shown)).sub(handle.clone().applyQuaternion(vessel.quaternion))
  if(surface)surface(theta,1-(moist[0]+moist[1]+moist[2])/3)
  return mouth.clone().applyQuaternion(vessel.quaternion).add(vessel.position)
 }
 // Integrate overlap with each root zone along the complete segment, so
 // even a quick pass with only a handful of pointer samples soaks all three.
 function soak(from,to,dt){
  const left=aim(Math.min(from,to)),right=aim(Math.max(from,to))
  let changed=false
  for(let i=0;i<3;i++){
   if(moist[i]>=1)continue
   const x=row[i]
   const overlap=Math.max(0,Math.min(right,x+.099)-Math.max(left,x-.099))
   const still=1-smooth(Math.abs(aim(to)-x),.036,.108)
   const amount=overlap/.181+dt*still*2.34
   if(amount<=0)continue
   const was=moist[i]
   moist[i]=Math.min(1,was+amount)
   changed=dirty=true
   if(!was||moist[i]===1)r.sound('sprinkle',was?.46:.64,{pan:x*1.16})
  }
  if(changed)plot.soil.wet(moist)
 }
 pose()
 r.cleanup(()=>{
  audio.stop()
  if(!finished&&target!==shown)soak(shown,target,0)
  save()
 })
 r.update((time,dt)=>{
  // Finish the segment already drawn on a quick release, then stop.
  // A stationary handle contributes only while the player holds it.
  const active=!closing&&(finished||target!==shown||r.layer.classList.contains('held'))
  if(!active&&pouring){audio.stop();save()}
  pouring=active
  const was=lean
  lean=T.MathUtils.clamp(lean+(active?1:-1)*dt*7,0,1)
  if(lean!==was)r.game.renderer.shadowMap.needsUpdate=true
  const flowing=active&&lean===1
  if(flowing){
   const previous=shown
   shown+=T.MathUtils.clamp(target-shown,-dt*1.48,dt*1.48)
   if(Math.abs(shown-target)<.00001)shown=target
   soak(previous,shown,dt)
   if(time-lastSave>.16&&dirty){save();lastSave=time}
   audio.move(.221+.661*shown)
   r.game.renderer.shadowMap.needsUpdate=true
  }
  meter()
  if(!flowing&&lean===0&&was===0)return
  const tip=pose()
  water(aim(shown),tip,vessel.rotation.z,time,flowing)
  if(finished&&!closing&&shown===1&&moist.every(n=>n===1)){
   closing=true;audio.stop();save();done()
  }
 })
 r.step({mode:'drag',releaseAt:.955,resumeDrag:true,seconds:1.91,
  from:()=>gripAt(shown),to:gripAt(1),surface:'sprinkle',
  hint:jug?r.state.drawn===r.state.day?'Pour the rainwater across all three roots':'Pour the snowmelt across all three roots':'Sweep the can across all three roots',
  move(v){target=start+(1-start)*v},
  done(){target=1;finished=true}
 })
}
